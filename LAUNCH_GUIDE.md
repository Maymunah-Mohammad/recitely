# دليل إطلاق منصة Recitly على الإنتاج والمتاجر (Launch Playbook)

هذا الدليل يلخّص كل المفاتيح والأوامر الجاهزة لتفعيل **الدفع الحي، الصوت الإنتاجي، الإيميلات، الدخول بحساب هواوي، والنشر على Railway وApp Store وGoogle Play وHuawei AppGallery**.

---

## 1) تفعيل بوابات الدفع (مُيسّر + Stripe)
1. **مُيسّر (Moyasar — مدى • Apple Pay • STC Pay • Visa/MC)**:
   - أنشئي حساب تاجر في [moyasar.com](https://moyasar.com) (بوثيقة عمل حر أو سجل تجاري).
   - أضيفي متغيرات البيئة في Railway (`@recitly/api`):
     - `MOYASAR_SECRET_KEY=sk_live_...`
     - `MOYASAR_WEBHOOK_SECRET=...`
   - أضيفي رابط الـ Webhook في لوحة مُيسّر: `https://<your-api-domain>/api/billing/moyasar/webhook`
2. **Stripe (للمشتركين خارج الخليج)**:
   - أضيفي `STRIPE_SECRET_KEY=sk_live_...`
   - أضيفي رابط الـ Webhook في Stripe: `https://<your-api-domain>/api/billing/stripe/webhook` لحدث `checkout.session.completed`.

---

## 2) تفعيل الصوت والفيديو الإنتاجي + التسجيل السحابي (LiveKit Cloud)
- أنشئي مشروعاً في [cloud.livekit.io](https://cloud.livekit.io) وأضيفي في Railway:
  - `LIVEKIT_URL=wss://your-project.livekit.cloud`
  - `LIVEKIT_API_KEY=...`
  - `LIVEKIT_API_SECRET=...`
- فور إضافتها ينتقل مسار `POST /api/sessions/:id/media-token` تلقائياً من WebRTC المباشر إلى **LiveKit HD** (ويعمل بسلاسة على الويب وiOS وAndroid وأجهزة هواوي بدون Google Play Services!).

---

## 3) تفعيل البريد الإلكتروني (استعادة كلمة المرور + تذكير قبل الجلسة بـ 15 دقيقة + الإيصالات)
- أنشئي حساباً مجانياً في [resend.com](https://resend.com) ووثّقي الدومين، ثم أضيفي في Railway:
  - `RESEND_API_KEY=re_...`
  - `EMAIL_FROM=Recitly <noreply@recitly.app>`

---

## 4) تفعيل الدخول بحساب هواوي (Huawei ID OAuth 2.0)
1. افتحي [AppGallery Connect](https://developer.huawei.com/consumer/en/console) (حساب مطوّر هواوي مجاني).
2. أنشئي تطبيقاً بمعرّف الحزمة `app.recitly.mobile` وفعّلي **Account Kit**.
3. أضيفي رابط العودة المصرّح به (Callback URL):
   - `https://<your-api-domain>/api/auth/huawei/callback`
4. أضيفي المتغيرات في Railway:
   - `HUAWEI_CLIENT_ID=...`
   - `HUAWEI_CLIENT_SECRET=...`
   - `HUAWEI_REDIRECT_URI=https://<your-api-domain>/api/auth/huawei/callback`

---

## 5) النشر على Railway + PostgreSQL
1. في مشروع Railway (`distinguished-wonder`) أضيفي خدمة **PostgreSQL** واربطي `DATABASE_URL` بخدمة `@recitly/api`.
2. اضبطي أمر البناء والتشغيل في `@recitly/api` إلى:
   - Build: `npm run build:shared && npm run build:prod --workspace=@recitly/api`
   - Start: `npm run start:prod --workspace=@recitly/api`
3. أضيفي متغيرات **Cloudflare R2 / Railway Bucket** (`S3_ENDPOINT`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`) لتخزين شهادات الإجازة والتسجيلات الصوتية المستقبلية.

---

## 6) بناء ورفع تطبيق الجوال (App Store + Google Play + Huawei AppGallery)
من داخل مجلد `apps/mobile`:
```bash
npm install -g eas-cli
eas login
```
1. **Apple App Store (iOS)**:
   ```bash
   eas build --platform ios --profile production
   eas submit --platform ios --profile production
   ```
2. **Google Play Store (Android AAB)**:
   ```bash
   eas build --platform android --profile production
   eas submit --platform android --profile production
   ```
3. **Huawei AppGallery (حزمة APK موقّعة مستقلة بدون اعتماد على GMS)**:
   ```bash
   eas build --platform android --profile huawei-appgallery
   ```
   ثم ارفعي ملف `.apk` الناتج مباشرةً في **Huawei AppGallery Connect → Release Management → Upload Package** (مرفقاً بروابط الخصوصية والشروط الجاهزة في `/legal/privacy` و`/legal/terms`).
