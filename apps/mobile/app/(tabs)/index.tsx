import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  estimateSessionDuration,
  formatBookingNotice,
  formatCalendarDay,
  formatTimeSlotLabel,
  FREE_TRIAL_DURATION_MINUTES,
  generateTimeSlotsForDay,
  getBookingNoticeMinutes,
  getLanguageLabel,
  getRiwayahLabel,
  getSurahMeta,
  getUpcomingDates,
  hasCommonLanguage,
  isTimeSlotEligible,
  LANGUAGES_LIST,
  MAX_FREE_TRIALS_PER_STUDENT,
  RIWAYAT_LIST,
  SESSION_GOAL_PRESETS,
  SURAHS,
  t,
  type CalendarSystem,
  type Gender,
  type LanguageCode,
  type RecitationUnit,
  type RiwayahCode,
  type SessionMode,
  type SessionType,
  type TeacherCardDTO,
} from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function DiscoverTeachersScreen() {
  const { locale, api, user, onlineOverrides, busyOverrides } = useMobileApp();
  const router = useRouter();

  const [teachers, setTeachers] = useState<TeacherCardDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [genders, setGenders] = useState<Gender[]>([]);
  const [riwayat, setRiwayat] = useState<RiwayahCode[]>([]);
  const [languages, setLanguages] = useState<LanguageCode[]>([]);
  const [hasIjazah, setHasIjazah] = useState(false);
  const [kidsOnly, setKidsOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);

  // Booking modal state
  const [modalTeacher, setModalTeacher] = useState<TeacherCardDTO | null>(null);
  const [modalType, setModalType] = useState<SessionType>('INSTANT');
  const [mode, setMode] = useState<SessionMode>('AUDIO');
  const [isFreeTrial, setIsFreeTrial] = useState(false);
  const [surahNumber, setSurahNumber] = useState<number>(1);
  const [recitationUnit, setRecitationUnit] = useState<RecitationUnit>('AWJUH');
  const [awjuhCount, setAwjuhCount] = useState<number>(1);
  const [ayahFrom, setAyahFrom] = useState<number>(1);
  const [ayahTo, setAyahTo] = useState<number>(7);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['TILAWAH']);
  const [customGoal, setCustomGoal] = useState('');
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>(
    locale === 'ar' ? 'hijri' : 'gregorian',
  );
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const selectedDate = upcomingDates[selectedDayIdx] ?? upcomingDates[0];
  const selectedSurah = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);

  const minNoticeValue = modalTeacher?.profile.bookingNoticeValue ?? 2;
  const minNoticeUnit = modalTeacher?.profile.bookingNoticeUnit ?? 'HOURS';
  const minNoticeMinutes = getBookingNoticeMinutes(minNoticeValue, minNoticeUnit);

  const safeAyahFrom = Math.max(1, Math.min(selectedSurah.ayahCount, ayahFrom));
  const safeAyahTo = Math.max(safeAyahFrom, Math.min(selectedSurah.ayahCount, ayahTo));
  const safeAyahCount = safeAyahTo - safeAyahFrom + 1;
  const isFullSurah = safeAyahFrom === 1 && safeAyahTo === selectedSurah.ayahCount;
  const autoDurationMinutes = useMemo(
    () =>
      estimateSessionDuration({
        goalCodes: selectedGoals,
        unit: recitationUnit,
        quantity: recitationUnit === 'AWJUH' ? awjuhCount : safeAyahCount,
      }),
    [selectedGoals, recitationUnit, awjuhCount, safeAyahCount],
  );

  const { times: allDayTimes } = useMemo(
    () =>
      generateTimeSlotsForDay(
        modalTeacher?.profile.availabilitySlots,
        selectedDate.getDay(),
      ),
    [modalTeacher?.profile.availabilitySlots, selectedDate],
  );
  const availableTimes = useMemo(
    () => allDayTimes.filter((tm) => isTimeSlotEligible(selectedDate, tm, minNoticeMinutes)),
    [allDayTimes, selectedDate, minNoticeMinutes],
  );
  const [selectedTime, setSelectedTime] = useState(availableTimes[0] ?? '18:00');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!modalTeacher || modalType !== 'SCHEDULED') return;
    const firstEligibleIdx = upcomingDates.findIndex((d) => {
      const { times } = generateTimeSlotsForDay(
        modalTeacher.profile.availabilitySlots,
        d.getDay(),
      );
      return times.some((tm) => isTimeSlotEligible(d, tm, minNoticeMinutes));
    });
    if (firstEligibleIdx >= 0) setSelectedDayIdx(firstEligibleIdx);
  }, [modalTeacher, modalType, upcomingDates, minNoticeMinutes]);

  useEffect(() => {
    if (!availableTimes.includes(selectedTime)) {
      setSelectedTime(availableTimes[0] ?? '18:00');
    }
  }, [availableTimes, selectedTime]);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listTeachers({
        search: search.trim() || undefined,
        gender: genders.length > 0 ? genders : undefined,
        riwayah: riwayat.length > 0 ? riwayat : undefined,
        specialty: kidsOnly ? ['KIDS'] : undefined,
        language: languages.length > 0 ? languages : undefined,
        hasIjazah: hasIjazah || undefined,
        onlineOnly: onlineOnly || undefined,
      });
      setTeachers(res.teachers);
    } catch {
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, [api, search, genders, riwayat, kidsOnly, languages, hasIjazah, onlineOnly]);

  useEffect(() => {
    const timer = setTimeout(loadTeachers, 150);
    return () => clearTimeout(timer);
  }, [loadTeachers]);

  const openModal = (teacher: TeacherCardDTO, type: SessionType) => {
    if (!user) {
      router.push('/(tabs)/profile');
      return;
    }
    setModalTeacher(teacher);
    setModalType(type);
    setMode('AUDIO');
    setIsFreeTrial(false);
    setSurahNumber(1);
    setRecitationUnit('AWJUH');
    setAwjuhCount(1);
    setAyahFrom(1);
    setAyahTo(7);
    setSelectedGoals(['TILAWAH']);
    setCustomGoal('');
    setCalendarSystem(locale === 'ar' ? 'hijri' : 'gregorian');
    setSelectedDayIdx(0);
  };

  const toggleGoal = (code: string) => {
    setSelectedGoals((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const confirmSession = async () => {
    if (!modalTeacher) return;
    setSubmitting(true);
    try {
      const presetLabels = selectedGoals
        .map((c) => SESSION_GOAL_PRESETS.find((g) => g.code === c)?.[locale])
        .filter(Boolean) as string[];
      const amountText =
        recitationUnit === 'AWJUH'
          ? locale === 'ar'
            ? `${awjuhCount} وجه`
            : `${awjuhCount} Pages`
          : isFullSurah
            ? locale === 'ar'
              ? `السورة كاملة (${selectedSurah.ayahCount} آية)`
              : `Full Surah (${selectedSurah.ayahCount} Ayahs)`
            : locale === 'ar'
              ? `من آية ${safeAyahFrom} إلى آية ${safeAyahTo} (${safeAyahCount} آيات)`
              : `Ayah ${safeAyahFrom}–${safeAyahTo} (${safeAyahCount} Ayahs)`;

      const parts: string[] = [];
      if (presetLabels.length > 0) parts.push(presetLabels.join(' • '));
      parts.push(locale === 'ar' ? `المقدار: ${amountText}` : `Amount: ${amountText}`);
      if (customGoal.trim()) parts.push(customGoal.trim());
      const studentGoal = parts.join(' — ').slice(0, 295);

      let scheduledAt: string | undefined;
      if (modalType === 'SCHEDULED') {
        const [hh, mm] = selectedTime.split(':').map(Number);
        const dt = new Date(selectedDate);
        dt.setHours(hh || 18, mm || 0, 0, 0);
        scheduledAt = dt.toISOString();
      }

      const effectiveDuration = isFreeTrial ? FREE_TRIAL_DURATION_MINUTES : autoDurationMinutes;
      const res = await api.createSession({
        teacherId: modalTeacher.id,
        type: modalType,
        mode,
        isFreeTrial,
        durationMinutes: effectiveDuration,
        surahNumber,
        ayahFrom: recitationUnit === 'AYAHS' ? safeAyahFrom : 1,
        ayahTo: recitationUnit === 'AYAHS' ? safeAyahTo : undefined,
        studentGoal,
        goalCodes: selectedGoals,
        scheduledAt,
      });

      const bookedName = modalTeacher.name;
      setModalTeacher(null);
      if (modalType === 'INSTANT') {
        router.push(`/session/${res.session.id}`);
      } else {
        Alert.alert(
          locale === 'ar' ? 'تم الحجز بنجاح' : 'Session Booked',
          locale === 'ar'
            ? `تم حجز جلسة (${effectiveDuration} دقيقة${isFreeTrial ? ' • تجربة مجانية' : ''}) مع ${bookedName}`
            : `Scheduled a ${effectiveDuration} min${isFreeTrial ? ' free trial' : ''} session with ${bookedName}`,
        );
        router.push('/(tabs)/sessions');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterBox}>
        <TextInput
          accessibilityLabel={t(locale, 'searchPlaceholder')}
          value={search}
          onChangeText={setSearch}
          placeholder={t(locale, 'searchPlaceholder')}
          placeholderTextColor="#57534E"
          style={styles.searchInput}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <TouchableOpacity
            onPress={() => setOnlineOnly(!onlineOnly)}
            style={[styles.chip, onlineOnly && styles.chipActive]}
          >
            <Text style={[styles.chipText, onlineOnly && styles.chipTextActive]}>
              ● {t(locale, 'onlineNow')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setHasIjazah(!hasIjazah)}
            style={[styles.chip, hasIjazah && styles.chipGold]}
          >
            <Text style={[styles.chipText, hasIjazah && styles.chipTextActive]}>
              ★ {t(locale, 'filterIjazahOnly')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: kidsOnly }}
            onPress={() => setKidsOnly(!kidsOnly)}
            style={[styles.chip, kidsOnly && styles.chipActive]}
          >
            <Text style={[styles.chipText, kidsOnly && styles.chipTextActive]}>
              {kidsOnly ? '✓ ' : ''}
              {locale === 'ar' ? 'تعليم الأطفال' : 'Kids Lessons'}
            </Text>
          </TouchableOpacity>

          {(['MALE', 'FEMALE'] as const).map((g) => {
            const active = genders.includes(g);
            return (
              <TouchableOpacity
                key={g}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
                onPress={() =>
                  setGenders((prev) =>
                    prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g],
                  )
                }
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {active ? '✓ ' : ''}
                  {g === 'MALE' ? t(locale, 'male') : t(locale, 'female')}
                </Text>
              </TouchableOpacity>
            );
          })}

          {RIWAYAT_LIST.map((r) => {
            const active = riwayat.includes(r.code);
            return (
              <TouchableOpacity
                key={r.code}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
                onPress={() =>
                  setRiwayat((prev) =>
                    prev.includes(r.code) ? prev.filter((x) => x !== r.code) : [...prev, r.code],
                  )
                }
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {active ? '✓ ' : ''}
                  {r[locale]}
                </Text>
              </TouchableOpacity>
            );
          })}

          {LANGUAGES_LIST.map((l) => {
            const active = languages.includes(l.code);
            return (
              <TouchableOpacity
                key={l.code}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
                onPress={() =>
                  setLanguages((prev) =>
                    prev.includes(l.code) ? prev.filter((x) => x !== l.code) : [...prev, l.code],
                  )
                }
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {active ? '✓ ' : ''}
                  {l[locale]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.emerald} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={teachers.filter((tc) => !user || tc.id !== user.id)}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>{t(locale, 'noTeachersFound')}</Text>
          }
          renderItem={({ item }) => {
            const isOnline =
              onlineOverrides[item.id] !== undefined
                ? onlineOverrides[item.id]
                : item.profile.isOnline;
            const isBusy =
              busyOverrides[item.id] !== undefined
                ? busyOverrides[item.id]
                : Boolean(item.profile.isInActiveSession);
            const langMatch = user
              ? hasCommonLanguage(user.spokenLanguages, item.profile.spokenLanguages)
              : { compatible: true, commonLanguages: [] };
            const isLanguageMismatch = Boolean(user && !langMatch.compatible);
            const acceptedLangsStr = item.profile.spokenLanguages
              .map((l) => getLanguageLabel(l, locale))
              .join(locale === 'ar' ? '، ' : ', ');

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {item.name.replace(/^(الشيخ|الأستاذة)\s+/, '').charAt(0)}
                    </Text>
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor:
                            isOnline && isBusy
                              ? '#D97706'
                              : isOnline
                                ? Colors.online
                                : '#CBD5E1',
                        },
                      ]}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.teacherName}>{item.name}</Text>
                    <Text style={styles.headline} numberOfLines={1}>
                      {locale === 'ar' ? item.profile.headlineAr : item.profile.headlineEn}
                    </Text>
                    <Text style={styles.subMeta} numberOfLines={1}>
                      ★ {item.profile.ratingAvg.toFixed(1)} • {item.profile.country}
                    </Text>
                  </View>
                </View>

                <View style={styles.badgesRow}>
                  {item.profile.hasIjazah && (
                    <View style={styles.ijazahBadge}>
                      <Text style={styles.ijazahText}>{t(locale, 'ijazahCertified')}</Text>
                    </View>
                  )}
                  {item.profile.riwayat[0] && (
                    <View style={styles.riwayahBadge}>
                      <Text style={styles.riwayahText}>
                        {getRiwayahLabel(item.profile.riwayat[0], locale)}
                        {item.profile.riwayat.length > 1
                          ? ` +${item.profile.riwayat.length - 1}`
                          : ''}
                      </Text>
                    </View>
                  )}
                  {item.profile.acceptsFreeTrial !== false && (
                    <View style={styles.riwayahBadge}>
                      <Text style={styles.riwayahText}>
                        {locale === 'ar' ? '🎁 تجربة 10 د مجاناً' : '🎁 10m Free Trial'}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.actionsRow}>
                  {isLanguageMismatch ? (
                    <View
                      accessible
                      accessibilityRole="button"
                      accessibilityState={{ disabled: true }}
                      style={styles.mismatchBtn}
                    >
                      <Text style={styles.mismatchBtnText} numberOfLines={1}>
                        {locale === 'ar'
                          ? `🔒 يقبل فقط: ${acceptedLangsStr}`
                          : `🔒 Accepts only: ${acceptedLangsStr}`}
                      </Text>
                    </View>
                  ) : (
                    <>
                      {isOnline &&
                        (isBusy ? (
                          <View
                            accessible
                            accessibilityRole="button"
                            accessibilityState={{ disabled: true }}
                            accessibilityLabel={
                              locale === 'ar'
                                ? `${item.name} في جلسة حالية الآن — المكالمات متوقفة مؤقتاً`
                                : `${item.name} is in a session — instant calls paused`
                            }
                            style={styles.pausedBtn}
                          >
                            <Text style={styles.pausedBtnText}>
                              {locale === 'ar' ? '⏸ في جلسة حالية' : '⏸ In a Session'}
                            </Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={
                              locale === 'ar' ? `اتصل الآن بـ ${item.name}` : `Call ${item.name} now`
                            }
                            style={styles.primaryBtn}
                            onPress={() => openModal(item, 'INSTANT')}
                          >
                            <Text style={styles.primaryBtnText}>{t(locale, 'callNow')}</Text>
                          </TouchableOpacity>
                        ))}
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={
                          locale === 'ar'
                            ? `احجز موعداً مع ${item.name}`
                            : `Book session with ${item.name}`
                        }
                        style={[styles.secondaryBtn, !isOnline && styles.primaryBtn]}
                        onPress={() => openModal(item, 'SCHEDULED')}
                      >
                        <Text style={[styles.secondaryBtnText, !isOnline && styles.primaryBtnText]}>
                          {t(locale, 'bookSession')}
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Goal Capsules + Awjuh/Ayahs Radio + Auto Duration + Hijri/Gregorian Modal */}
      <Modal
        visible={Boolean(modalTeacher)}
        transparent
        animationType="slide"
        onRequestClose={() => setModalTeacher(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalKicker}>
                    {modalType === 'INSTANT' ? t(locale, 'callNow') : t(locale, 'bookSession')}
                  </Text>
                  <Text style={styles.modalTitle}>{modalTeacher?.name}</Text>
                </View>
                <TouchableOpacity onPress={() => setModalTeacher(null)}>
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>

              {modalTeacher &&
                modalTeacher.profile.acceptsFreeTrial !== false &&
                (user?.freeTrialsRemaining ?? MAX_FREE_TRIALS_PER_STUDENT) > 0 &&
                !user?.freeTrialTeacherIds?.includes(modalTeacher.id) && (
                  <TouchableOpacity
                    accessibilityRole="switch"
                    accessibilityState={{ checked: isFreeTrial }}
                    onPress={() => setIsFreeTrial((v) => !v)}
                    style={[styles.modeBtn, isFreeTrial && styles.modeBtnActive]}
                  >
                    <Text style={[styles.modeBtnText, isFreeTrial && styles.chipTextActive]}>
                      {isFreeTrial
                        ? locale === 'ar'
                          ? `✓ جلسة تجريبية مجانية (${FREE_TRIAL_DURATION_MINUTES} دقائق)`
                          : `✓ Free Trial (${FREE_TRIAL_DURATION_MINUTES} min)`
                        : locale === 'ar'
                          ? `🎁 اجعلها تجريبية مجانية (${FREE_TRIAL_DURATION_MINUTES} دقائق)`
                          : `🎁 Book as ${FREE_TRIAL_DURATION_MINUTES}-min Free Trial`}
                    </Text>
                  </TouchableOpacity>
                )}

              {/* Audio vs Video */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === 'AUDIO' && styles.modeBtnActive]}
                  onPress={() => setMode('AUDIO')}
                >
                  <Text style={[styles.modeBtnText, mode === 'AUDIO' && styles.chipTextActive]}>
                    {t(locale, 'audioOnly')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === 'VIDEO' && styles.modeBtnActive]}
                  onPress={() => setMode('VIDEO')}
                >
                  <Text style={[styles.modeBtnText, mode === 'VIDEO' && styles.chipTextActive]}>
                    {t(locale, 'videoCall')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Session Goals Capsules */}
              <View style={{ gap: 8 }}>
                <Text style={styles.sectionLabel}>
                  {locale === 'ar' ? 'أهداف الجلسة' : 'Session Goals'}
                </Text>
                <View style={styles.wrapRow}>
                  {SESSION_GOAL_PRESETS.map((g) => {
                    const orderIdx = selectedGoals.indexOf(g.code);
                    const active = orderIdx >= 0;
                    return (
                      <TouchableOpacity
                        key={g.code}
                        onPress={() => toggleGoal(g.code)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {active ? `${orderIdx + 1}. ` : ''}
                          {g[locale]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TextInput
                  value={customGoal}
                  onChangeText={setCustomGoal}
                  placeholder={
                    locale === 'ar' ? 'ملاحظة إضافية اختيارية...' : 'Optional note...'
                  }
                  placeholderTextColor="#9CA3AF"
                  style={styles.searchInput}
                />
              </View>

              {/* Surah + Radio: Awjuh vs Ayahs */}
              <View style={{ gap: 10 }}>
                <Text style={styles.sectionLabel}>
                  {locale === 'ar' ? 'السورة والمقدار' : 'Surah & Amount'}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {[1, 2, 18, 36, 67, 78, 93, 94, 112].map((num) => {
                    const s = SURAHS.find((x) => x.number === num)!;
                    const active = surahNumber === num;
                    return (
                      <TouchableOpacity
                        key={num}
                        onPress={() => {
                          setSurahNumber(num);
                          setAyahFrom(1);
                          setAyahTo(Math.min(10, s.ayahCount));
                        }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {locale === 'ar' ? s.nameAr : s.nameEn}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Radio Buttons */}
                <View style={styles.actionsRow} accessibilityRole="radiogroup">
                  <TouchableOpacity
                    accessibilityRole="radio"
                    accessibilityState={{ selected: recitationUnit === 'AWJUH' }}
                    accessibilityLabel={locale === 'ar' ? 'عدد الأوجه' : 'Pages (Awjuh)'}
                    style={[
                      styles.radioCard,
                      recitationUnit === 'AWJUH' && styles.radioCardActive,
                    ]}
                    onPress={() => setRecitationUnit('AWJUH')}
                  >
                    <View style={styles.radioOuter}>
                      {recitationUnit === 'AWJUH' && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.radioLabel}>
                      {locale === 'ar' ? 'أوجه (صفحات)' : 'Pages (Awjuh)'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="radio"
                    accessibilityState={{ selected: recitationUnit === 'AYAHS' }}
                    accessibilityLabel={locale === 'ar' ? 'التحديد بالآيات' : 'Specify Ayahs'}
                    style={[
                      styles.radioCard,
                      recitationUnit === 'AYAHS' && styles.radioCardActive,
                    ]}
                    onPress={() => setRecitationUnit('AYAHS')}
                  >
                    <View style={styles.radioOuter}>
                      {recitationUnit === 'AYAHS' && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.radioLabel}>
                      {locale === 'ar' ? 'آيات' : 'Ayahs'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {recitationUnit === 'AWJUH' ? (
                  <View style={{ gap: 8 }}>
                    <View>
                      <Text style={styles.daySmall}>
                        {locale === 'ar' ? 'عدد الأوجه' : 'Number of Pages (Awjuh)'}
                      </Text>
                      <TextInput
                        keyboardType="decimal-pad"
                        value={String(awjuhCount)}
                        onChangeText={(txt) => {
                          const parsed = Number(txt);
                          if (!Number.isNaN(parsed) && parsed > 0) {
                            setAwjuhCount(Math.max(0.5, Math.min(20, parsed)));
                          }
                        }}
                        style={styles.searchInput}
                      />
                    </View>
                    <View style={styles.wrapRow}>
                      {[0.5, 1, 2, 3, 5].map((n) => (
                        <TouchableOpacity
                          key={n}
                          onPress={() => setAwjuhCount(n)}
                          style={[styles.chip, awjuhCount === n && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, awjuhCount === n && styles.chipTextActive]}>
                            {n === 0.5 && locale === 'ar'
                              ? 'نصف وجه'
                              : `${n} ${locale === 'ar' ? 'وجه' : 'p'}`}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    <View style={styles.actionsRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.daySmall}>{t(locale, 'fromAyah')}</Text>
                        <TextInput
                          keyboardType="number-pad"
                          value={String(safeAyahFrom)}
                          onChangeText={(txt) => {
                            const next = Math.max(
                              1,
                              Math.min(selectedSurah.ayahCount, Number(txt) || 1),
                            );
                            setAyahFrom(next);
                            if (next > ayahTo) setAyahTo(next);
                          }}
                          style={styles.searchInput}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.daySmall}>{t(locale, 'toAyah')}</Text>
                        <TextInput
                          keyboardType="number-pad"
                          value={String(safeAyahTo)}
                          onChangeText={(txt) => {
                            const next = Math.max(
                              safeAyahFrom,
                              Math.min(selectedSurah.ayahCount, Number(txt) || safeAyahFrom),
                            );
                            setAyahTo(next);
                          }}
                          style={styles.searchInput}
                        />
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => {
                        setAyahFrom(1);
                        setAyahTo(selectedSurah.ayahCount);
                      }}
                      style={[styles.chip, isFullSurah && styles.chipActive, { alignSelf: 'flex-start' }]}
                    >
                      <Text style={[styles.chipText, isFullSurah && styles.chipTextActive]}>
                        {isFullSurah ? '✓ ' : ''}
                        {locale === 'ar'
                          ? `تسميع السورة كاملة (${selectedSurah.ayahCount} آية)`
                          : `Recite Full Surah (${selectedSurah.ayahCount} Ayahs)`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Auto Duration Pill */}
                <View style={styles.autoDurationBox}>
                  <Text style={styles.autoDurationLabel}>
                    {locale === 'ar' ? 'المدة تلقائياً حسب الأهداف:' : 'Auto Duration:'}
                  </Text>
                  <Text style={styles.autoDurationValue}>
                    {autoDurationMinutes} {t(locale, 'minutes')}
                  </Text>
                </View>
              </View>

              {/* Hijri / Gregorian Date & Time Capsules */}
              {modalType === 'SCHEDULED' && (
                <View style={{ gap: 10 }}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.sectionLabel}>{t(locale, 'selectSlot')}</Text>
                    <View style={styles.calToggle}>
                      <TouchableOpacity
                        onPress={() => setCalendarSystem('hijri')}
                        style={[
                          styles.calBtn,
                          calendarSystem === 'hijri' && styles.calBtnActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calBtnText,
                            calendarSystem === 'hijri' && styles.chipTextActive,
                          ]}
                        >
                          {locale === 'ar' ? 'هجري' : 'Hijri'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setCalendarSystem('gregorian')}
                        style={[
                          styles.calBtn,
                          calendarSystem === 'gregorian' && styles.calBtnActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calBtnText,
                            calendarSystem === 'gregorian' && styles.chipTextActive,
                          ]}
                        >
                          {locale === 'ar' ? 'ميلادي' : 'Gregorian'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {minNoticeMinutes > 0 && (
                    <Text style={styles.daySmall}>
                      {locale === 'ar'
                        ? `مهلة الحجز المسبق: قبل الموعد بـ ${formatBookingNotice(minNoticeValue, minNoticeUnit, locale)}`
                        : `Advance notice: ${formatBookingNotice(minNoticeValue, minNoticeUnit, locale)}`}
                    </Text>
                  )}

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {upcomingDates.map((d, idx) => {
                      const fmt = formatCalendarDay(d, calendarSystem, locale);
                      const { times: dayTimes } = generateTimeSlotsForDay(
                        modalTeacher?.profile.availabilitySlots,
                        d.getDay(),
                      );
                      const disabled = !dayTimes.some((tm) =>
                        isTimeSlotEligible(d, tm, minNoticeMinutes),
                      );
                      const active = idx === selectedDayIdx && !disabled;
                      return (
                        <TouchableOpacity
                          key={fmt.isoDate}
                          disabled={disabled}
                          onPress={() => setSelectedDayIdx(idx)}
                          style={[
                            styles.dayCapsule,
                            active && styles.dayCapsuleActive,
                            disabled && { opacity: 0.4 },
                          ]}
                        >
                          <Text style={[styles.daySmall, active && { color: Colors.gold }]}>
                            {idx === 0
                              ? locale === 'ar'
                                ? 'اليوم'
                                : 'Today'
                              : idx === 1
                                ? locale === 'ar'
                                  ? 'غداً'
                                  : 'Tomorrow'
                                : fmt.weekday}
                          </Text>
                          <Text style={[styles.dayNum, active && { color: '#FFF' }]}>
                            {fmt.dayNumber}
                          </Text>
                          <Text style={[styles.daySmall, active && { color: '#E5E7EB' }]}>
                            {fmt.monthShort}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  <View style={styles.wrapRow}>
                    {availableTimes.map((tm) => {
                      const active = selectedTime === tm;
                      return (
                        <TouchableOpacity
                          key={tm}
                          onPress={() => setSelectedTime(tm)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {formatTimeSlotLabel(tm, locale)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 4 }]}
                disabled={submitting}
                onPress={confirmSession}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting
                    ? '...'
                    : modalType === 'INSTANT'
                      ? `${t(locale, 'callNow')} (${autoDurationMinutes} ${t(locale, 'minutes')})`
                      : `${t(locale, 'confirmBooking')} (${autoDurationMinutes} ${t(locale, 'minutes')})`}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.parchment },
  filterBox: {
    backgroundColor: '#FFF',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.parchmentBorder,
  },
  searchInput: {
    minHeight: Colors.minTouchTarget,
    backgroundColor: Colors.parchment,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  chipsRow: { gap: 8, paddingTop: 10 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    backgroundColor: Colors.parchment,
  },
  chipActive: { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
  chipGold: { backgroundColor: Colors.gold, borderColor: Colors.gold },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textPrimary },
  chipTextActive: { color: '#FFF' },
  emptyText: { textAlign: 'center', marginTop: 40, color: Colors.textSecondary },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  cardHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.gold, fontSize: 20, fontWeight: '800' },
  statusDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  teacherName: { fontSize: 16, fontWeight: '700', color: Colors.emeraldDark },
  headline: { fontSize: 12, fontWeight: '600', color: Colors.emerald, marginTop: 2 },
  subMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 3 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  ijazahBadge: {
    backgroundColor: Colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  ijazahText: { color: Colors.goldText, fontSize: 11, fontWeight: '700' },
  riwayahBadge: {
    backgroundColor: Colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  riwayahText: { color: Colors.emerald, fontSize: 11, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  primaryBtn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  pausedBtn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#D97706',
  },
  pausedBtnText: { color: '#92400E', fontWeight: '700', fontSize: 13 },
  mismatchBtn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#D6D3D1',
  },
  mismatchBtnText: { color: '#44403C', fontWeight: '700', fontSize: 12 },
  secondaryBtn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.emeraldSoft,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.emerald,
  },
  secondaryBtnText: { color: Colors.emerald, fontWeight: '700', fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '90%',
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalKicker: { fontSize: 11, fontWeight: '700', color: Colors.emerald },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.emeraldDark, marginTop: 2 },
  closeText: { fontSize: 18, color: Colors.textSecondary, padding: 6 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: Colors.emeraldDark },
  modeBtn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    backgroundColor: Colors.parchment,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modeBtnActive: { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
  modeBtnText: { fontSize: 12, fontWeight: '700', color: Colors.emeraldDark },
  radioCard: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    backgroundColor: Colors.parchment,
  },
  radioCardActive: { borderColor: Colors.emerald, backgroundColor: Colors.emeraldSoft },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: { width: 9, height: 9, borderRadius: 5, backgroundColor: Colors.emerald },
  radioLabel: { fontSize: 12, fontWeight: '700', color: Colors.emeraldDark },
  autoDurationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.goldSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  autoDurationLabel: { fontSize: 12, fontWeight: '700', color: Colors.emeraldDark },
  autoDurationValue: { fontSize: 14, fontWeight: '800', color: Colors.emerald },
  calToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.parchment,
    borderRadius: 99,
    padding: 2,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  calBtn: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99 },
  calBtnActive: { backgroundColor: Colors.emerald },
  calBtnText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  dayCapsule: {
    minWidth: 72,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    backgroundColor: Colors.parchment,
    alignItems: 'center',
  },
  dayCapsuleActive: { backgroundColor: Colors.emerald, borderColor: Colors.emerald },
  daySmall: { fontSize: 10, fontWeight: '600', color: Colors.textSecondary },
  dayNum: { fontSize: 17, fontWeight: '800', color: Colors.emeraldDark, marginVertical: 2 },
});
