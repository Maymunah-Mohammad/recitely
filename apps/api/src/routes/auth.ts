import crypto from 'crypto';
import { Router, type Request } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  completeOAuthOnboardingSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateUserLanguagesSchema,
} from '@recitly/shared';
import { getBusyTeacherIds, getUserFreeTrialState, prisma, serializeUser } from '../db';
import { requireAuth, signAuthToken } from '../auth';
import { sendPasswordResetEmail } from '../notifications';

const OAUTH_STATE_SECRET =
  process.env.JWT_SECRET || 'recitly-dev-jwt-secret-change-in-production-2026';

function resolveWebOrigin(requested?: string): string {
  const fallback = (process.env.WEB_URL || 'http://localhost:3001').replace(/\/+$/, '');
  if (!requested) return fallback;
  try {
    const parsed = new URL(requested);
    const allowedHosts = new Set([
      'localhost',
      '127.0.0.1',
      new URL(fallback).hostname,
    ]);
    if (
      allowedHosts.has(parsed.hostname) ||
      parsed.hostname.endsWith('.up.railway.app')
    ) {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    // fall through
  }
  return fallback;
}

function resolveGoogleCallbackUrl(req: Request): string {
  if (process.env.GOOGLE_REDIRECT_URI) {
    return process.env.GOOGLE_REDIRECT_URI;
  }
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:4000';
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  return `${proto}://${host}/api/auth/google/callback`;
}

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return res.status(400).json({
      error: firstIssue || 'Invalid input',
      details: parsed.error.flatten(),
    });
  }

  const data = parsed.data;
  const email = data.email.toLowerCase().trim();

  if (data.role === 'TEACHER' && (!data.spokenLanguages || data.spokenLanguages.length === 0)) {
    return res.status(400).json({
      error: 'يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب قبل إنشاء وتفعيل صفحة المعلم',
    });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const userSpokenLanguages =
    data.spokenLanguages && data.spokenLanguages.length > 0
      ? data.spokenLanguages
      : [data.preferredLocale === 'en' ? 'en' : 'ar'];

  const user = await prisma.user.create({
    data: {
      name: data.name.trim(),
      email,
      passwordHash,
      role: data.role,
      gender: data.gender,
      preferredLocale: data.preferredLocale,
      spokenLanguagesJson: JSON.stringify(userSpokenLanguages),
      teacherProfile:
        data.role === 'TEACHER'
          ? {
              create: {
                country: data.country || 'السعودية',
                hasIjazah: data.hasIjazah ?? false,
                ijazahDetails: data.ijazahDetails || null,
                ijazahCertName: data.hasIjazah ? data.ijazahCertName || null : null,
                ijazahCertData: data.hasIjazah ? data.ijazahCertData || null : null,
                ijazahRiwayatJson: JSON.stringify(
                  data.hasIjazah && data.ijazahRiwayat?.length ? data.ijazahRiwayat : [],
                ),
                riwayatJson: JSON.stringify(
                  Array.from(
                    new Set([
                      ...(data.hasIjazah && data.ijazahRiwayat ? data.ijazahRiwayat : []),
                      ...(data.riwayat?.length ? data.riwayat : ['HAFS']),
                    ]),
                  ),
                ),
                specialtiesJson: JSON.stringify(
                  (data.specialties?.length
                    ? data.specialties
                    : ['TILAWAH_CORRECTION', 'HIFZ_TASMEE']
                  ).filter((s) => data.hasIjazah || s !== 'IJAZAH'),
                ),
                spokenLanguagesJson: JSON.stringify(data.spokenLanguages),
                headlineAr: 'معلم قرآن كريم وتجويد',
                headlineEn: 'Quran & Tajweed Teacher',
                bioAr: data.bioAr || 'معلم قرآن كريم لتصحيح التلاوة والتسميع ومتابعة الحفظ.',
                bioEn:
                  data.bioEn ||
                  'Certified Quran teacher for recitation correction, Hifz, and Tajweed.',
                isOnline: false,
                availabilitySlots: {
                  create: [
                    { dayOfWeek: 0, startTime: '17:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
                    { dayOfWeek: 2, startTime: '17:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
                    { dayOfWeek: 4, startTime: '16:00', endTime: '20:00', timezone: 'Asia/Riyadh' },
                  ],
                },
              },
            }
          : undefined,
    },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  const token = signAuthToken({
    userId: user.id,
    role: user.role as 'STUDENT' | 'TEACHER',
    email: user.email,
  });

  return res.status(201).json({ token, user: serializeUser(user) });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid credentials format' });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.isSuspended) {
    return res.status(403).json({
      error: 'تم تعليق هذا الحساب مؤقتاً من قِبل إدارة المنصة، يرجى التواصل مع الدعم',
    });
  }

  const token = signAuthToken({
    userId: user.id,
    role: user.role as 'STUDENT' | 'TEACHER' | 'ADMIN',
    email: user.email,
  });

  const trialState = await getUserFreeTrialState(user.id);
  return res.json({ token, user: serializeUser(user, false, trialState) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const [busySet, trialState] = await Promise.all([
    user.role === 'TEACHER' ? getBusyTeacherIds([user.id]) : Promise.resolve(new Set<string>()),
    getUserFreeTrialState(user.id),
  ]);
  return res.json({ user: serializeUser(user, busySet.has(user.id), trialState) });
});

authRouter.patch('/me/languages', requireAuth, async (req, res) => {
  const parsed = updateUserLanguagesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'يجب اختيار لغة واحدة على الأقل',
      details: parsed.error.flatten(),
    });
  }

  const user = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: { spokenLanguagesJson: JSON.stringify(parsed.data.spokenLanguages) },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  const busySet = user.role === 'TEACHER' ? await getBusyTeacherIds([user.id]) : new Set<string>();
  return res.json({ user: serializeUser(user, busySet.has(user.id)) });
});

// Check which OAuth providers are enabled on this server
authRouter.get('/providers', (_req, res) => {
  return res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    apple: Boolean(
      process.env.APPLE_CLIENT_ID &&
        process.env.APPLE_TEAM_ID &&
        process.env.APPLE_KEY_ID &&
        process.env.APPLE_PRIVATE_KEY,
    ),
    huawei: Boolean(process.env.HUAWEI_CLIENT_ID && process.env.HUAWEI_CLIENT_SECRET),
  });
});

// Forgot Password — generates secure 30-min token & sends reset email
authRouter.post('/forgot-password', async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'الرجاء إدخال بريد إلكتروني صحيح' });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return ok to avoid email enumeration in production
  if (!user) {
    return res.json({
      ok: true,
      message: 'إذا كان البريد الإلكتروني مسجلاً لدينا، فقد أرسلنا رابط إعادة تعيين كلمة المرور.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 60_000);

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const webOrigin = resolveWebOrigin(
    typeof req.body?.webOrigin === 'string' ? req.body.webOrigin : undefined,
  );
  const resetUrl = `${webOrigin}/auth?reset_token=${encodeURIComponent(rawToken)}`;

  const mailResult = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
    locale: user.preferredLocale === 'en' ? 'en' : 'ar',
  });

  return res.json({
    ok: true,
    message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.',
    // In local dev without Resend configured, return the token so the flow can be tested immediately
    ...(mailResult.provider === 'console' && process.env.NODE_ENV !== 'production'
      ? { devResetToken: rawToken }
      : {}),
  });
});

// Reset Password with token
authRouter.post('/reset-password', async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'الرابط غير صالح أو كلمة المرور قصيرة (6 أحرف على الأقل)' });
  }

  const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ error: 'رابط إعادة التعيين منتهي الصلاحية أو مستخدم مسبقاً' });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return res.json({ ok: true, message: 'تم تحديث كلمة المرور بنجاح — يمكنك تسجيل الدخول الآن.' });
});

// Start Sign in with Google (OAuth 2.0 Authorization Code Flow)
authRouter.get('/google', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const webOrigin = resolveWebOrigin(
    typeof req.query.webOrigin === 'string' ? req.query.webOrigin : undefined,
  );

  if (!clientId || !clientSecret) {
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent('الدخول عبر Google غير مفعّل بعد على الخادم')}`,
    );
  }

  const redirectUri = resolveGoogleCallbackUrl(req);
  const state = jwt.sign(
    {
      webOrigin,
      redirectUri,
      nonce: crypto.randomBytes(12).toString('hex'),
    },
    OAUTH_STATE_SECRET,
    { expiresIn: '10m' },
  );

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
    access_type: 'online',
  });

  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

// Handle Google OAuth Callback
authRouter.get('/google/callback', async (req, res) => {
  const fallbackWeb = resolveWebOrigin();
  const errorParam = typeof req.query.error === 'string' ? req.query.error : null;
  const code = typeof req.query.code === 'string' ? req.query.code : null;
  const stateRaw = typeof req.query.state === 'string' ? req.query.state : null;

  if (errorParam || !code || !stateRaw) {
    return res.redirect(
      `${fallbackWeb}/auth?oauth_error=${encodeURIComponent('تم إلغاء تسجيل الدخول بحساب Google')}`,
    );
  }

  let webOrigin = fallbackWeb;
  let redirectUri = resolveGoogleCallbackUrl(req);
  try {
    const decoded = jwt.verify(stateRaw, OAUTH_STATE_SECRET) as {
      webOrigin?: string;
      redirectUri?: string;
    };
    webOrigin = resolveWebOrigin(decoded.webOrigin);
    if (decoded.redirectUri) redirectUri = decoded.redirectUri;
  } catch {
    return res.redirect(
      `${fallbackWeb}/auth?oauth_error=${encodeURIComponent('انتهت صلاحية جلسة التحقق، حاول مرة أخرى')}`,
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent('مفاتيح Google غير مهيأة على الخادم')}`,
    );
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text();
      console.error('[Google OAuth] token exchange failed:', errBody);
      return res.redirect(
        `${webOrigin}/auth?oauth_error=${encodeURIComponent('تعذّر التحقق من حساب Google — تأكد من رابط العودة في Google Cloud')}`,
      );
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      throw new Error('Missing Google access_token');
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      throw new Error('Failed to fetch Google userinfo');
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    const email = profile.email?.toLowerCase().trim();
    if (!email || profile.email_verified === false) {
      return res.redirect(
        `${webOrigin}/auth?oauth_error=${encodeURIComponent('يجب استخدام حساب Google ببريد إلكتروني موثّق')}`,
      );
    }

    let user = await prisma.user.findUnique({
      where: { email },
      include: { teacherProfile: { include: { availabilitySlots: true } } },
    });

    let needsOnboarding = false;

    if (!user) {
      const randomPassword = crypto.randomBytes(24).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      user = await prisma.user.create({
        data: {
          name: (profile.name || email.split('@')[0]).trim(),
          email,
          passwordHash,
          role: 'STUDENT',
          gender: 'MALE',
          preferredLocale: 'ar',
          spokenLanguagesJson: JSON.stringify(['ar']),
          authProvider: 'GOOGLE',
          providerId: profile.sub || null,
          onboardingCompleted: false,
          avatarUrl: profile.picture || null,
        },
        include: { teacherProfile: { include: { availabilitySlots: true } } },
      });
      needsOnboarding = true;
    } else {
      if (!user.providerId && profile.sub) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            providerId: profile.sub,
            avatarUrl: user.avatarUrl || profile.picture || null,
          },
          include: { teacherProfile: { include: { availabilitySlots: true } } },
        });
      }
      needsOnboarding = !user.onboardingCompleted;
    }

    if (user.isSuspended) {
      return res.redirect(
        `${webOrigin}/auth?oauth_error=${encodeURIComponent('تم تعليق هذا الحساب مؤقتاً من قِبل الإدارة')}`,
      );
    }

    const token = signAuthToken({
      userId: user.id,
      role: user.role as 'STUDENT' | 'TEACHER' | 'ADMIN',
      email: user.email,
    });

    const redirectParams = new URLSearchParams({ oauth_token: token });
    if (needsOnboarding) redirectParams.set('needs_onboarding', '1');
    return res.redirect(`${webOrigin}/auth?${redirectParams.toString()}`);
  } catch (err) {
    console.error('[Google OAuth] callback error:', err);
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent('حدث خطأ أثناء تسجيل الدخول عبر Google')}`,
    );
  }
});

// Start Sign in with Apple (ready once Apple Developer keys are configured)
authRouter.get('/apple', (req, res) => {
  const webOrigin = resolveWebOrigin(
    typeof req.query.webOrigin === 'string' ? req.query.webOrigin : undefined,
  );
  if (
    !process.env.APPLE_CLIENT_ID ||
    !process.env.APPLE_TEAM_ID ||
    !process.env.APPLE_KEY_ID ||
    !process.env.APPLE_PRIVATE_KEY
  ) {
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent('الدخول عبر Apple بانتظار إضافة مفاتيح Apple Developer')}`,
    );
  }

  const redirectUri =
    process.env.APPLE_REDIRECT_URI || `${webOrigin}/api/auth/apple/callback`;
  const state = jwt.sign(
    { webOrigin, nonce: crypto.randomBytes(12).toString('hex') },
    OAUTH_STATE_SECRET,
    { expiresIn: '10m' },
  );

  const params = new URLSearchParams({
    client_id: process.env.APPLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    response_mode: 'form_post',
    scope: 'name email',
    state,
  });

  return res.redirect(`https://appleid.apple.com/auth/authorize?${params.toString()}`);
});

function resolveHuaweiCallbackUrl(req: Request): string {
  if (process.env.HUAWEI_REDIRECT_URI) {
    return process.env.HUAWEI_REDIRECT_URI;
  }
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:4000';
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  return `${proto}://${host}/api/auth/huawei/callback`;
}

// Start Sign in with Huawei ID (Huawei Account Kit OAuth 2.0 Authorization Code Flow)
authRouter.get('/huawei', (req, res) => {
  const clientId = process.env.HUAWEI_CLIENT_ID;
  const clientSecret = process.env.HUAWEI_CLIENT_SECRET;
  const webOrigin = resolveWebOrigin(
    typeof req.query.webOrigin === 'string' ? req.query.webOrigin : undefined,
  );
  const mobileRedirect =
    typeof req.query.mobileRedirect === 'string' &&
    (req.query.mobileRedirect.startsWith('recitely://') ||
      req.query.mobileRedirect.startsWith('recitly://'))
      ? req.query.mobileRedirect
      : undefined;

  if (!clientId || !clientSecret) {
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent(
        'الدخول بحساب Huawei جاهز — يرجى إضافة HUAWEI_CLIENT_ID و HUAWEI_CLIENT_SECRET في إعدادات الخادم',
      )}`,
    );
  }

  const redirectUri = resolveHuaweiCallbackUrl(req);
  const state = jwt.sign(
    {
      webOrigin,
      redirectUri,
      mobileRedirect,
      nonce: crypto.randomBytes(12).toString('hex'),
    },
    OAUTH_STATE_SECRET,
    { expiresIn: '10m' },
  );

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    state,
  });

  return res.redirect(
    `https://oauth-login.cloud.huawei.com/oauth2/v3/authorize?${params.toString()}`,
  );
});

// Handle Huawei ID OAuth 2.0 Callback
authRouter.get('/huawei/callback', async (req, res) => {
  const fallbackWeb = resolveWebOrigin();
  const errorParam = typeof req.query.error === 'string' ? req.query.error : null;
  const code = typeof req.query.code === 'string' ? req.query.code : null;
  const stateRaw = typeof req.query.state === 'string' ? req.query.state : null;

  if (errorParam || !code || !stateRaw) {
    return res.redirect(
      `${fallbackWeb}/auth?oauth_error=${encodeURIComponent('تم إلغاء تسجيل الدخول بحساب Huawei')}`,
    );
  }

  let webOrigin = fallbackWeb;
  let redirectUri = resolveHuaweiCallbackUrl(req);
  let mobileRedirect: string | undefined;
  try {
    const decoded = jwt.verify(stateRaw, OAUTH_STATE_SECRET) as {
      webOrigin?: string;
      redirectUri?: string;
      mobileRedirect?: string;
    };
    webOrigin = resolveWebOrigin(decoded.webOrigin);
    if (decoded.redirectUri) redirectUri = decoded.redirectUri;
    if (
      decoded.mobileRedirect?.startsWith('recitely://') ||
      decoded.mobileRedirect?.startsWith('recitly://')
    ) {
      mobileRedirect = decoded.mobileRedirect;
    }
  } catch {
    return res.redirect(
      `${fallbackWeb}/auth?oauth_error=${encodeURIComponent('انتهت صلاحية جلسة التحقق من Huawei، حاول مجدداً')}`,
    );
  }

  const clientId = process.env.HUAWEI_CLIENT_ID;
  const clientSecret = process.env.HUAWEI_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent('مفاتيح Huawei غير مهيأة على الخادم')}`,
    );
  }

  try {
    const tokenRes = await fetch('https://oauth-login.cloud.huawei.com/oauth2/v3/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }).toString(),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text();
      console.error('[Huawei OAuth] token exchange failed:', errBody);
      return res.redirect(
        `${webOrigin}/auth?oauth_error=${encodeURIComponent('تعذّر التحقق من حساب Huawei — تأكد من رابط العودة في AppGallery Connect')}`,
      );
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string; id_token?: string };
    if (!tokenJson.access_token) {
      throw new Error('Missing Huawei access_token');
    }

    const profileRes = await fetch(
      'https://account.cloud.huawei.com/rest.php?nsp_svc=GOpen.User.getInfo',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          access_token: tokenJson.access_token,
          getNickName: '1',
        }).toString(),
      },
    );

    const profile = (profileRes.ok ? await profileRes.json() : {}) as {
      openID?: string;
      unionID?: string;
      email?: string;
      displayName?: string;
      headPictureURL?: string;
    };

    // Also decode id_token payload as fallback for email/sub
    let idSub: string | undefined;
    let idEmail: string | undefined;
    let idName: string | undefined;
    if (tokenJson.id_token) {
      const decodedId = jwt.decode(tokenJson.id_token) as {
        sub?: string;
        email?: string;
        display_name?: string;
        name?: string;
      } | null;
      idSub = decodedId?.sub;
      idEmail = decodedId?.email;
      idName = decodedId?.display_name || decodedId?.name;
    }

    const providerId = profile.unionID || profile.openID || idSub || null;
    const rawEmail = (profile.email || idEmail)?.toLowerCase().trim();
    const email =
      rawEmail || (providerId ? `huawei_${providerId.slice(0, 16)}@users.recitly.app` : null);

    if (!email) {
      return res.redirect(
        `${webOrigin}/auth?oauth_error=${encodeURIComponent('تعذّر الحصول على بيانات حساب Huawei')}`,
      );
    }

    let user = await prisma.user.findUnique({
      where: { email },
      include: { teacherProfile: { include: { availabilitySlots: true } } },
    });

    let needsOnboarding = false;

    if (!user) {
      const randomPassword = crypto.randomBytes(24).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      user = await prisma.user.create({
        data: {
          name: (profile.displayName || idName || email.split('@')[0]).trim(),
          email,
          passwordHash,
          role: 'STUDENT',
          gender: 'MALE',
          preferredLocale: 'ar',
          spokenLanguagesJson: JSON.stringify(['ar']),
          authProvider: 'HUAWEI',
          providerId,
          emailVerified: Boolean(rawEmail),
          onboardingCompleted: false,
          avatarUrl: profile.headPictureURL || null,
        },
        include: { teacherProfile: { include: { availabilitySlots: true } } },
      });
      needsOnboarding = true;
    } else {
      if (!user.providerId && providerId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            providerId,
            avatarUrl: user.avatarUrl || profile.headPictureURL || null,
          },
          include: { teacherProfile: { include: { availabilitySlots: true } } },
        });
      }
      needsOnboarding = !user.onboardingCompleted;
    }

    if (user.isSuspended) {
      return res.redirect(
        `${webOrigin}/auth?oauth_error=${encodeURIComponent('تم تعليق هذا الحساب مؤقتاً من قِبل الإدارة')}`,
      );
    }

    const token = signAuthToken({
      userId: user.id,
      role: user.role as 'STUDENT' | 'TEACHER' | 'ADMIN',
      email: user.email,
    });

    const redirectParams = new URLSearchParams({ oauth_token: token });
    if (needsOnboarding) redirectParams.set('needs_onboarding', '1');
    if (mobileRedirect) {
      return res.redirect(`${mobileRedirect}?${redirectParams.toString()}`);
    }
    return res.redirect(`${webOrigin}/auth?${redirectParams.toString()}`);
  } catch (err) {
    console.error('[Huawei OAuth] callback error:', err);
    return res.redirect(
      `${webOrigin}/auth?oauth_error=${encodeURIComponent('حدث خطأ أثناء تسجيل الدخول عبر Huawei')}`,
    );
  }
});

// Complete first-time onboarding for new Google/Apple users (choose Student/Teacher, gender, languages)
authRouter.post('/complete-onboarding', requireAuth, async (req, res) => {
  const parsed = completeOAuthOnboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return res.status(400).json({
      error: firstIssue || 'Invalid onboarding details',
      details: parsed.error.flatten(),
    });
  }

  const d = parsed.data;
  const existing = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    include: { teacherProfile: true },
  });
  if (!existing) {
    return res.status(404).json({ error: 'User not found' });
  }

  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: {
      role: existing.role === 'ADMIN' ? 'ADMIN' : d.role,
      gender: d.gender,
      spokenLanguagesJson: JSON.stringify(d.spokenLanguages),
      onboardingCompleted: true,
      ...(d.role === 'TEACHER' && !existing.teacherProfile
        ? {
            teacherProfile: {
              create: {
                country: d.country || 'السعودية',
                hasIjazah: d.hasIjazah ?? false,
                ijazahDetails: d.ijazahDetails || null,
                ijazahCertName: d.hasIjazah ? d.ijazahCertName || null : null,
                ijazahCertData: d.hasIjazah ? d.ijazahCertData || null : null,
                ijazahRiwayatJson: JSON.stringify(
                  d.hasIjazah && d.ijazahRiwayat?.length ? d.ijazahRiwayat : [],
                ),
                riwayatJson: JSON.stringify(
                  Array.from(
                    new Set([
                      ...(d.hasIjazah && d.ijazahRiwayat ? d.ijazahRiwayat : []),
                      ...(d.riwayat?.length ? d.riwayat : ['HAFS']),
                    ]),
                  ),
                ),
                specialtiesJson: JSON.stringify(
                  (d.specialties?.length
                    ? d.specialties
                    : ['TILAWAH_CORRECTION', 'HIFZ_TASMEE']
                  ).filter((s) => d.hasIjazah || s !== 'IJAZAH'),
                ),
                spokenLanguagesJson: JSON.stringify(d.spokenLanguages),
                headlineAr: 'معلم قرآن كريم وتجويد',
                headlineEn: 'Quran & Tajweed Teacher',
                bioAr: 'معلم قرآن كريم لتصحيح التلاوة والتسميع ومتابعة الحفظ.',
                bioEn: 'Quran teacher for recitation correction, Hifz, and Tajweed.',
                isOnline: false,
                availabilitySlots: {
                  create: [
                    { dayOfWeek: 0, startTime: '17:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
                    { dayOfWeek: 2, startTime: '17:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
                    { dayOfWeek: 4, startTime: '16:00', endTime: '20:00', timezone: 'Asia/Riyadh' },
                  ],
                },
              },
            },
          }
        : {}),
    },
    include: { teacherProfile: { include: { availabilitySlots: true } } },
  });

  const token = signAuthToken({
    userId: updated.id,
    role: updated.role as 'STUDENT' | 'TEACHER' | 'ADMIN',
    email: updated.email,
  });

  return res.json({ token, user: serializeUser(updated) });
});
