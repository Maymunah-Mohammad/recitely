import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LANGUAGES_LIST, t, type LanguageCode } from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function ProfileScreen() {
  const { locale, toggleLocale, user, api, setAuth, refreshUser, logout, apiUrl, setApiUrl } =
    useMobileApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverDraft, setServerDraft] = useState(apiUrl);
  const [myLangs, setMyLangs] = useState<LanguageCode[]>(['ar']);
  const [providers, setProviders] = useState<{
    google: boolean;
    apple: boolean;
    huawei: boolean;
  }>({
    google: true,
    apple: false,
    huawei: false,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .getAuthProviders()
      .then((res) => setProviders(res))
      .catch(() => {});
  }, [api]);

  useEffect(() => {
    if (user?.spokenLanguages?.length) {
      setMyLangs(user.spokenLanguages);
    }
  }, [user]);

  const saveMyLangs = async () => {
    if (myLangs.length === 0) return;
    await api.updateMyLanguages(myLangs);
    await refreshUser();
    Alert.alert(
      locale === 'ar' ? 'تم الحفظ' : 'Saved',
      locale === 'ar' ? 'تم حفظ لغاتك بنجاح' : 'Your languages were saved',
    );
  };

  const handleLogin = async (targetEmail: string, targetPass: string) => {
    setBusy(true);
    try {
      const res = await api.login(targetEmail, targetPass);
      await setAuth(res.token, res.user);
    } catch (err) {
      Alert.alert('Login failed', err instanceof Error ? err.message : 'Check credentials & API URL');
    } finally {
      setBusy(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'apple' | 'huawei') => {
    try {
      const providers = await api.getAuthProviders();
      if (provider === 'apple' && !providers.apple) {
        Alert.alert(
          locale === 'ar' ? 'الدخول بحساب Apple' : 'Sign in with Apple',
          locale === 'ar'
            ? 'زر الدخول بحساب Apple جاهز — سيتم تفعيله فور إضافة مفاتيح Apple Developer.'
            : 'Sign in with Apple is ready and waiting for Apple Developer keys.',
        );
        return;
      }
      if (provider === 'huawei' && !providers.huawei) {
        Alert.alert(
          locale === 'ar' ? 'الدخول بحساب Huawei' : 'Sign in with Huawei ID',
          locale === 'ar'
            ? 'الدخول بحساب Huawei (Account Kit) جاهز — أضف HUAWEI_CLIENT_ID و HUAWEI_CLIENT_SECRET من AppGallery Connect لتفعيله.'
            : 'Huawei ID login is ready — add HUAWEI_CLIENT_ID and HUAWEI_CLIENT_SECRET from AppGallery Connect.',
        );
        return;
      }
      if (provider === 'google' && !providers.google) {
        Alert.alert(
          locale === 'ar' ? 'الدخول بحساب Google' : 'Sign in with Google',
          locale === 'ar'
            ? 'الدخول عبر Google غير مفعّل بعد على هذا الخادم.'
            : 'Google Sign-In is not enabled on this server yet.',
        );
        return;
      }
      const cleanBase = apiUrl.replace(/\/+$/, '');
      const mobileParam =
        provider === 'huawei' ? `?mobileRedirect=${encodeURIComponent('recitely://auth')}` : '';
      await Linking.openURL(`${cleanBase}/api/auth/${provider}${mobileParam}`);
    } catch (err) {
      Alert.alert(
        locale === 'ar' ? 'تعذّر فتح رابط الدخول' : 'Unable to start sign-in',
        err instanceof Error ? err.message : 'Check API URL',
      );
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16 }}>
      {user ? (
        <View style={styles.card}>
          <Text style={styles.title}>{user.name}</Text>
          <Text style={styles.sub}>{user.email}</Text>
          <Text style={styles.roleBadge}>{user.role}</Text>

          <Text style={styles.label}>
            {locale === 'ar' ? 'لغاتك للتواصل مع المعلمين:' : 'Your Spoken Languages:'}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {LANGUAGES_LIST.map((l) => {
              const active = myLangs.includes(l.code);
              return (
                <TouchableOpacity
                  key={l.code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() =>
                    setMyLangs((prev) =>
                      prev.includes(l.code)
                        ? prev.length > 1
                          ? prev.filter((c) => c !== l.code)
                          : prev
                        : [...prev, l.code],
                    )
                  }
                  style={[
                    styles.langChip,
                    active && { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFF' : Colors.emeraldDark }}>
                    {active ? '✓ ' : ''}
                    {l[locale]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={saveMyLangs}>
            <Text style={styles.primaryBtnText}>
              {locale === 'ar' ? 'حفظ لغاتي' : 'Save My Languages'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutText}>{t(locale, 'logout')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.title}>{t(locale, 'login')}</Text>
          <Text style={styles.sub}>{t(locale, 'brandTagline')}</Text>

          <TouchableOpacity
            style={styles.googleBtn}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={locale === 'ar' ? 'المتابعة بحساب Google' : 'Continue with Google'}
            onPress={() => handleSocialLogin('google')}
          >
            <Text style={styles.googleBtnText}>
              G  {locale === 'ar' ? 'المتابعة بحساب Google' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.huaweiBtn}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={locale === 'ar' ? 'المتابعة بحساب Huawei' : 'Continue with Huawei ID'}
            onPress={() => handleSocialLogin('huawei')}
          >
            <Text style={styles.huaweiBtnText}>
              HUAWEI  {locale === 'ar' ? 'المتابعة بحساب Huawei' : 'Continue with Huawei ID'}
            </Text>
          </TouchableOpacity>

          {providers.apple && (
            <TouchableOpacity
              style={styles.appleBtn}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={locale === 'ar' ? 'المتابعة بحساب Apple' : 'Continue with Apple'}
              onPress={() => handleSocialLogin('apple')}
            >
              <Text style={styles.appleBtnText}>
                  {locale === 'ar' ? 'المتابعة بحساب Apple' : 'Continue with Apple'}
              </Text>
            </TouchableOpacity>
          )}

          <Text style={styles.dividerText}>
            {locale === 'ar' ? '— أو بالبريد الإلكتروني وكلمة المرور —' : '— Or with Email & Password —'}
          </Text>

          <View style={styles.demoRow}>
            <TouchableOpacity
              style={styles.demoBtn}
              disabled={busy}
              onPress={() => handleLogin('student@recitly.app', 'password123')}
            >
              <Text style={styles.demoBtnText}>{t(locale, 'demoStudent')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.demoBtn, styles.demoGold]}
              disabled={busy}
              onPress={() => handleLogin('teacher@recitly.app', 'password123')}
            >
              <Text style={[styles.demoBtnText, { color: Colors.emeraldDark }]}>
                {t(locale, 'demoTeacher')}
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            style={styles.input}
          />
          <TouchableOpacity
            style={styles.primaryBtn}
            disabled={busy}
            onPress={() => handleLogin(email, password)}
          >
            <Text style={styles.primaryBtnText}>{busy ? '...' : t(locale, 'login')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Language & Server Settings */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          {locale === 'ar' ? 'الإعدادات والربط بالخادم' : 'Language & Server Settings'}
        </Text>

        <TouchableOpacity style={styles.secondaryBtn} onPress={toggleLocale}>
          <Text style={styles.secondaryBtnText}>
            {locale === 'ar' ? 'Switch to English (LTR)' : 'التبديل إلى العربية (RTL)'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>
          {locale === 'ar' ? 'عنوان خادم API (للربط من جهاز حقيقي استخدم IP الشبكة)' : 'API Server URL'}
        </Text>
        <TextInput
          value={serverDraft}
          onChangeText={setServerDraft}
          autoCapitalize="none"
          style={styles.input}
        />
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => {
            setApiUrl(serverDraft);
            Alert.alert('Saved', `Connected to ${serverDraft}`);
          }}
        >
          <Text style={styles.primaryBtnText}>
            {locale === 'ar' ? 'حفظ عنوان الخادم' : 'Save API URL'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.parchment },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '800', color: Colors.emeraldDark },
  sub: { fontSize: 13, color: Colors.textSecondary },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.emeraldSoft,
    color: Colors.emerald,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    fontSize: 11,
    fontWeight: '700',
  },
  demoRow: { flexDirection: 'row', gap: 8, marginVertical: 4 },
  demoBtn: {
    flex: 1,
    backgroundColor: Colors.emerald,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  demoGold: { backgroundColor: Colors.goldSoft, borderWidth: 1, borderColor: Colors.gold },
  demoBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  input: {
    backgroundColor: Colors.parchment,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    backgroundColor: Colors.emeraldSoft,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.emerald, fontWeight: '700', fontSize: 13 },
  logoutBtn: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 6,
  },
  logoutText: { color: Colors.danger, fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.emeraldDark },
  label: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  langChip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    backgroundColor: Colors.parchment,
  },
  googleBtn: {
    minHeight: 48,
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D6D3D1',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  googleBtnText: { color: '#1C1917', fontWeight: '700', fontSize: 14 },
  appleBtn: {
    minHeight: 48,
    backgroundColor: '#0C0A09',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  appleBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  huaweiBtn: {
    minHeight: 48,
    backgroundColor: '#CE0E2D',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  huaweiBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  dividerText: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSecondary,
    marginVertical: 2,
  },
});
