import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import {
  BOOKING_NOTICE_UNITS,
  DAYS_OF_WEEK,
  formatBookingNotice,
  formatMinutesRemaining,
  getSessionAccessState,
  getSurahMeta,
  LANGUAGES_LIST,
  t,
  type AvailabilitySlotDTO,
  type BookingNoticeUnit,
  type LanguageCode,
  type SessionDTO,
} from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function TeacherHubMobileScreen() {
  const { locale, user, api, refreshUser, socket, announce } = useMobileApp();
  const router = useRouter();
  const navigation = useNavigation();
  const [isOnline, setIsOnline] = useState(Boolean(user?.teacherProfile?.isOnline));
  const [noticeValue, setNoticeValue] = useState(
    String(user?.teacherProfile?.bookingNoticeValue ?? 2),
  );
  const [noticeUnit, setNoticeUnit] = useState<BookingNoticeUnit>(
    user?.teacherProfile?.bookingNoticeUnit ?? 'HOURS',
  );
  const [slots, setSlots] = useState<AvailabilitySlotDTO[]>(
    user?.teacherProfile?.availabilitySlots ?? [],
  );
  const [acceptedLangs, setAcceptedLangs] = useState<LanguageCode[]>(
    user?.teacherProfile?.spokenLanguages ?? [],
  );
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    if (!user || user.role !== 'TEACHER') return;
    setIsOnline(Boolean(user.teacherProfile?.isOnline));
    setNoticeValue(String(user.teacherProfile?.bookingNoticeValue ?? 2));
    setNoticeUnit(user.teacherProfile?.bookingNoticeUnit ?? 'HOURS');
    setSlots(user.teacherProfile?.availabilitySlots ?? []);
    setAcceptedLangs(user.teacherProfile?.spokenLanguages ?? []);
    const res = await api.listMySessions();
    setSessions(res.sessions);
  }, [api, user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    socket.on('call:incoming', load);
    socket.on('session:updated', load);
    return () => {
      socket.off('call:incoming', load);
      socket.off('session:updated', load);
    };
  }, [socket, load]);

  const savedLangs = user?.teacherProfile?.spokenLanguages ?? [];
  const isPageActivated = savedLangs.length > 0;

  const toggleOnline = async (next: boolean) => {
    if (next && !isPageActivated) {
      Alert.alert(
        locale === 'ar' ? 'تفعيل صفحة المعلم' : 'Activate Teacher Page',
        locale === 'ar'
          ? 'يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب قبل تفعيل صفحة المعلم.'
          : 'Please pick and save at least one student language before activating your page.',
      );
      return;
    }
    setIsOnline(next);
    await api.toggleTeacherOnline(next);
    await refreshUser();
    announce(
      next
        ? locale === 'ar'
          ? 'أنت الآن متصل لاستقبال المكالمات الفورية'
          : 'You are now online for instant calls'
        : locale === 'ar'
          ? 'تم إيقاف التوفر الفوري'
          : 'You are now offline',
    );
  };

  const saveAcceptedLangs = async () => {
    if (acceptedLangs.length === 0) {
      Alert.alert(
        locale === 'ar' ? 'مطلوب' : 'Required',
        locale === 'ar'
          ? 'يجب اختيار لغة واحدة على الأقل تقبلها من الطلاب.'
          : 'Select at least one accepted student language.',
      );
      return;
    }
    await api.updateTeacherProfile({ spokenLanguages: acceptedLangs });
    await refreshUser();
    Alert.alert(
      locale === 'ar' ? 'تم الحفظ' : 'Saved',
      locale === 'ar' ? 'تم حفظ اللغات المقبولة من الطلاب بنجاح' : 'Accepted student languages saved',
    );
  };

  const saveBookingNotice = async () => {
    const val = Math.max(0, Math.min(365, Math.floor(Number(noticeValue) || 0)));
    await api.updateTeacherProfile({
      bookingNoticeValue: val,
      bookingNoticeUnit: noticeUnit,
    });
    await refreshUser();
    Alert.alert(
      locale === 'ar' ? 'تم الحفظ' : 'Saved',
      locale === 'ar'
        ? `مهلة الحجز المسبق: ${formatBookingNotice(val, noticeUnit, 'ar')}`
        : `Advance notice: ${formatBookingNotice(val, noticeUnit, 'en')}`,
    );
  };

  const toggleDay = (dayOfWeek: number, enabled: boolean, dayName: string) => {
    if (enabled) {
      setSlots((prev) => [
        ...prev,
        { dayOfWeek, startTime: '16:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
      ]);
      announce(locale === 'ar' ? `تم تفعيل يوم ${dayName}` : `${dayName} enabled`);
    } else {
      setSlots((prev) => prev.filter((s) => s.dayOfWeek !== dayOfWeek));
      announce(locale === 'ar' ? `تم إلغاء تفعيل يوم ${dayName}` : `${dayName} disabled`);
    }
  };

  const saveWeeklySlots = async () => {
    const res = await api.updateAvailability(slots);
    setSlots(res.slots);
    await refreshUser();
    Alert.alert(
      locale === 'ar' ? 'تم الحفظ' : 'Saved',
      locale === 'ar' ? 'تم حفظ أوقاتك المتاحة بنجاح' : 'Your open times were saved',
    );
  };

  const normalizeSlots = (list: AvailabilitySlotDTO[]) =>
    [...list]
      .map((s) => `${s.dayOfWeek}:${s.startTime}-${s.endTime}`)
      .sort()
      .join('|');

  const savedNoticeVal = String(user?.teacherProfile?.bookingNoticeValue ?? 2);
  const savedNoticeUnit = user?.teacherProfile?.bookingNoticeUnit ?? 'HOURS';
  const isNoticeDirty =
    Boolean(user?.teacherProfile) &&
    (noticeValue !== savedNoticeVal || noticeUnit !== savedNoticeUnit);
  const isSlotsDirty =
    Boolean(user?.teacherProfile) &&
    normalizeSlots(slots) !== normalizeSlots(user?.teacherProfile?.availabilitySlots ?? []);
  const hasUnsaved = isNoticeDirty || isSlotsDirty;

  const saveAllMobileChanges = useCallback(async () => {
    if (isNoticeDirty) {
      const val = Math.max(0, Math.min(365, Math.floor(Number(noticeValue) || 0)));
      await api.updateTeacherProfile({ bookingNoticeValue: val, bookingNoticeUnit: noticeUnit });
    }
    if (isSlotsDirty) {
      const res = await api.updateAvailability(slots);
      setSlots(res.slots);
    }
    await refreshUser();
  }, [api, isNoticeDirty, isSlotsDirty, noticeValue, noticeUnit, slots, refreshUser]);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (!hasUnsaved) return;
      e.preventDefault();
      const bullets: string[] = [];
      if (isNoticeDirty) {
        bullets.push(locale === 'ar' ? '• عدّلت وقت الحجز قبل الدرس' : '• Changed booking notice');
      }
      if (isSlotsDirty) {
        bullets.push(locale === 'ar' ? '• عدّلت أوقات المعلم المتاحة' : '• Changed open times');
      }
      Alert.alert(
        locale === 'ar' ? 'لديك تعديلات لم تُحفظ بعد' : 'Unsaved Changes',
        bullets.join('\n'),
        [
          {
            text: locale === 'ar' ? 'حفظ والمغادرة' : 'Save & Leave',
            onPress: async () => {
              await saveAllMobileChanges();
              navigation.dispatch(e.data.action);
            },
          },
          { text: locale === 'ar' ? 'رجوع' : 'Go Back', style: 'cancel' },
          {
            text: locale === 'ar' ? 'تجاهل التغييرات والمغادرة' : 'Discard & Leave',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ],
      );
    });
    return unsub;
  }, [navigation, hasUnsaved, isNoticeDirty, isSlotsDirty, locale, saveAllMobileChanges]);

  const ringing = sessions.filter((s) => s.status === 'RINGING');
  const activeList = sessions.filter((s) => s.status === 'ACTIVE');
  const isInActiveSession = activeList.length > 0 || ringing.length > 0;
  const upcoming = sessions.filter((s) => s.status === 'SCHEDULED' || s.status === 'ACTIVE');

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={styles.heroCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroKicker}>{t(locale, 'teacherHub')}</Text>
          <Text style={styles.heroTitle}>{user?.name}</Text>
          <Text style={styles.heroSub}>
            {isInActiveSession
              ? locale === 'ar'
                ? '⏸ في جلسة حالية — استقبال المكالمات متوقف مؤقتاً'
                : '⏸ In a Session — Incoming calls paused'
              : isOnline
                ? t(locale, 'onlineNow')
                : t(locale, 'offline')}
          </Text>
        </View>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel={locale === 'ar' ? 'التوفر للتسميع الفوري' : 'Available for instant calls'}
          accessibilityState={{ checked: isOnline }}
          value={isOnline}
          onValueChange={toggleOnline}
          trackColor={{ false: '#4B5563', true: Colors.online }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* Accepted Student Languages (Required to Activate Teacher Page) */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          {locale === 'ar' ? 'اللغات التي تقبلها من الطلاب *' : 'Accepted Student Languages *'}
        </Text>
        <Text style={styles.muted}>
          {locale === 'ar'
            ? 'لن يتمكن الطالب من التسجيل معك إلا إذا كان يتحدث لغة واحدة على الأقل من اللغات المحددة هنا.'
            : 'Only students speaking at least one selected language can register with you.'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {LANGUAGES_LIST.map((l) => {
            const active = acceptedLangs.includes(l.code);
            return (
              <TouchableOpacity
                key={l.code}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() =>
                  setAcceptedLangs((prev) =>
                    prev.includes(l.code) ? prev.filter((c) => c !== l.code) : [...prev, l.code],
                  )
                }
                style={[styles.langChip, active && styles.unitChipActive]}
              >
                <Text style={[styles.unitChipText, active && { color: '#FFF' }]}>
                  {active ? '✓ ' : ''}
                  {l[locale]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.acceptBtn}
          onPress={saveAcceptedLangs}
        >
          <Text style={[styles.btnText, { textAlign: 'center' }]}>
            {locale === 'ar' ? 'حفظ اللغات المقبولة' : 'Save Accepted Languages'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Advance Booking Notice Card (Number + Unit) */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          {locale === 'ar' ? 'مهلة الحجز المسبق' : 'Advance Booking Notice'}
        </Text>
        <Text style={styles.muted}>
          {locale === 'ar'
            ? `يمكن الحجز قبل الموعد بـ ${formatBookingNotice(Number(noticeValue) || 0, noticeUnit, 'ar')}`
            : `Minimum notice: ${formatBookingNotice(Number(noticeValue) || 0, noticeUnit, 'en')}`}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            accessibilityLabel={locale === 'ar' ? 'عدد مهلة الحجز' : 'Booking notice amount'}
            keyboardType="number-pad"
            value={noticeValue}
            onChangeText={setNoticeValue}
            style={styles.numInput}
          />
          <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
            {BOOKING_NOTICE_UNITS.map((u) => (
              <TouchableOpacity
                key={u.code}
                accessibilityRole="radio"
                accessibilityState={{ selected: noticeUnit === u.code }}
                accessibilityLabel={u[locale]}
                onPress={() => setNoticeUnit(u.code)}
                style={[styles.unitChip, noticeUnit === u.code && styles.unitChipActive]}
              >
                <Text
                  style={[
                    styles.unitChipText,
                    noticeUnit === u.code && { color: '#FFF' },
                  ]}
                >
                  {u[locale]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={locale === 'ar' ? 'حفظ مهلة الحجز المسبق' : 'Save booking notice'}
          style={styles.acceptBtn}
          onPress={saveBookingNotice}
        >
          <Text style={[styles.btnText, { textAlign: 'center' }]}>
            {locale === 'ar' ? 'حفظ المهلة' : 'Save Notice'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* All 7 Days Enable / Disable Availability Schedule */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t(locale, 'availabilitySchedule')}
        </Text>
        <Text style={styles.muted}>
          {locale === 'ar'
            ? 'فعّل الأيام التي يمكنك التدريس فيها أو أوقف أيام الإجازة.'
            : 'Turn on the days you can teach or turn off your days off.'}
        </Text>
        {DAYS_OF_WEEK.map((d) => {
          const daySlotIdx = slots.findIndex((s) => s.dayOfWeek === d.day);
          const enabled = daySlotIdx >= 0;
          const daySlot = enabled ? slots[daySlotIdx] : null;
          return (
            <View key={d.day} style={styles.dayRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{d[locale]}</Text>
                <Text style={styles.itemMeta}>
                  {enabled && daySlot
                    ? `${daySlot.startTime} – ${daySlot.endTime}`
                    : locale === 'ar'
                      ? 'غير مفعّل (إجازة)'
                      : 'Off'}
                </Text>
              </View>
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={`${d[locale]} — ${enabled ? 'مفعّل' : 'غير مفعّل'}`}
                accessibilityState={{ checked: enabled }}
                value={enabled}
                onValueChange={(val) => toggleDay(d.day, val, d[locale])}
                trackColor={{ false: '#CBD5E1', true: Colors.emerald }}
                thumbColor="#FFFFFF"
              />
            </View>
          );
        })}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t(locale, 'saveSchedule')}
          style={styles.acceptBtn}
          onPress={saveWeeklySlots}
        >
          <Text style={[styles.btnText, { textAlign: 'center' }]}>{t(locale, 'saveSchedule')}</Text>
        </TouchableOpacity>
      </View>

      {ringing.length > 0 && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t(locale, 'incomingCall')}</Text>
          {ringing.map((call) => {
            const surah = getSurahMeta(call.surahNumber);
            return (
              <View key={call.id} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{call.student?.name}</Text>
                  <Text style={styles.itemMeta}>
                    {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={async () => {
                    await api.acceptSession(call.id);
                    router.push(`/session/${call.id}`);
                  }}
                >
                  <Text style={styles.btnText}>{t(locale, 'acceptCall')}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t(locale, 'upcomingSessions')}</Text>
        {upcoming.length === 0 ? (
          <Text style={styles.muted}>
            {locale === 'ar' ? 'لا توجد جلسات مجدولة حالياً.' : 'No upcoming sessions yet.'}
          </Text>
        ) : (
          upcoming.map((s) => {
            const surah = getSurahMeta(s.surahNumber);
            const access = getSessionAccessState(s, nowMs);
            const isLockedEarly =
              s.status === 'SCHEDULED' && !access.canJoin && access.reason === 'TOO_EARLY';
            return (
              <View key={s.id} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{s.student?.name}</Text>
                  <Text style={styles.itemMeta}>
                    {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} • {s.status}
                  </Text>
                </View>
                {isLockedEarly ? (
                  <View
                    accessible
                    accessibilityRole="button"
                    accessibilityState={{ disabled: true }}
                    style={styles.lockedBtn}
                  >
                    <Text style={styles.lockedBtnText}>
                      {locale === 'ar'
                        ? `🔒 متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                        : `🔒 In ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.acceptBtn}
                    onPress={() => router.push(`/session/${s.id}`)}
                  >
                    <Text style={styles.btnText}>{t(locale, 'joinRoom')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.parchment },
  heroCard: {
    backgroundColor: Colors.emeraldDark,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroKicker: { color: Colors.gold, fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFF', fontSize: 18, fontWeight: '800', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  sectionCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.emeraldDark },
  muted: { fontSize: 13, color: Colors.textSecondary },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.parchment,
    borderRadius: 12,
    padding: 12,
  },
  itemName: { fontSize: 14, fontWeight: '700', color: Colors.emeraldDark },
  itemMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  acceptBtn: {
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.emerald,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  lockedBtn: {
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  lockedBtnText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '700' },
  btnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  numInput: {
    width: 72,
    minHeight: Colors.minTouchTarget,
    backgroundColor: Colors.parchment,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  unitChip: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    backgroundColor: Colors.parchment,
    alignItems: 'center',
  },
  unitChipActive: { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
  unitChipText: { fontSize: 12, fontWeight: '700', color: Colors.emeraldDark },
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
  dayRow: {
    minHeight: Colors.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.parchment,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
