import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getSurahMeta, t } from '@recitly/shared';
import { MobileAppProvider, useMobileApp } from '@/context';
import { Colors } from '@/theme';

function IncomingCallModal() {
  const { incomingCall, clearIncomingCall, api, locale } = useMobileApp();
  const router = useRouter();

  if (!incomingCall) return null;
  const surah = getSurahMeta(incomingCall.surahNumber);

  return (
    <Modal transparent animationType="slide" visible>
      <View style={styles.backdrop} accessibilityViewIsModal>
        <View style={styles.card} accessibilityLiveRegion="assertive">
          <Text style={styles.kicker} accessibilityRole="header">
            {t(locale, 'incomingCall')}
          </Text>
          <Text style={styles.caller}>{incomingCall.student?.name}</Text>
          <Text style={styles.meta}>
            {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} • {incomingCall.mode}
          </Text>
          <View style={styles.row}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${t(locale, 'acceptCall')} — ${incomingCall.student?.name ?? ''}`}
              style={[styles.btn, styles.acceptBtn]}
              onPress={async () => {
                await api.acceptSession(incomingCall.id);
                clearIncomingCall();
                router.push(`/session/${incomingCall.id}`);
              }}
            >
              <Text style={styles.btnText}>{t(locale, 'acceptCall')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t(locale, 'declineCall')}
              style={[styles.btn, styles.declineBtn]}
              onPress={async () => {
                await api.declineSession(incomingCall.id);
                clearIncomingCall();
              }}
            >
              <Text style={styles.btnText}>{t(locale, 'declineCall')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function RootLayout() {
  return (
    <MobileAppProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.parchment },
          headerTintColor: Colors.emeraldDark,
          contentStyle: { backgroundColor: Colors.parchment },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="session/[id]"
          options={{
            title: 'اتلُ • Recitely Live',
            headerTitleStyle: { color: '#B2831D', fontWeight: '800' },
            headerBackTitle: 'Back',
          }}
        />
      </Stack>
      <IncomingCallModal />
    </MobileAppProvider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    padding: 20,
  },
  card: {
    backgroundColor: Colors.emeraldDark,
    borderRadius: 24,
    padding: 22,
    borderWidth: 2,
    borderColor: Colors.emeraldLight,
  },
  kicker: { color: Colors.gold, fontSize: 12, fontWeight: '700' },
  caller: { color: '#FFF', fontSize: 20, fontWeight: '800', marginTop: 6 },
  meta: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 },
  row: { flexDirection: 'row', gap: 10, marginTop: 18 },
  btn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  acceptBtn: { backgroundColor: Colors.emeraldLight },
  declineBtn: { backgroundColor: Colors.danger },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
});
