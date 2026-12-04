import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  DAYS_OF_WEEK,
  formatMinutesRemaining,
  getSessionAccessState,
  getSurahMeta,
  t,
  type SessionDTO,
} from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function getSessionDate(session: SessionDTO): Date {
  return new Date(session.scheduledAt ?? session.startedAt ?? session.createdAt);
}

export default function ScheduleMobileScreen() {
  const { locale, user, api, socket, announce } = useMobileApp();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(() => todayKey);
  const scrollViewRef = useRef<ScrollView | null>(null);
  const detailsYRef = useRef<number>(0);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.listMySessions();
      setSessions(res.sessions);
    } finally {
      setLoading(false);
    }
  }, [api, user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    socket.on('session:updated', load);
    socket.on('call:incoming', load);
    return () => {
      socket.off('session:updated', load);
      socket.off('call:incoming', load);
    };
  }, [socket, load]);

  const isFemale = user?.gender === 'FEMALE';
  const teachingShort = locale === 'ar' ? (isFemale ? 'معلمة' : 'معلم') : 'Teach';
  const learningShort = locale === 'ar' ? 'عند معلم' : 'Learn';

  const validSessions = useMemo(
    () => sessions.filter((s) => s.status !== 'CANCELLED' && s.status !== 'DECLINED'),
    [sessions],
  );

  const sessionsByDay = useMemo(() => {
    const map = new Map<
      string,
      { teaching: SessionDTO[]; learning: SessionDTO[]; all: SessionDTO[] }
    >();
    for (const s of validSessions) {
      const isTeaching = Boolean(user && s.teacherId === user.id);
      const key = toLocalDateKey(getSessionDate(s));
      let bucket = map.get(key);
      if (!bucket) {
        bucket = { teaching: [], learning: [], all: [] };
        map.set(key, bucket);
      }
      if (isTeaching) bucket.teaching.push(s);
      else bucket.learning.push(s);
      bucket.all.push(s);
    }
    for (const bucket of map.values()) {
      bucket.all.sort((a, b) => getSessionDate(a).getTime() - getSessionDate(b).getTime());
    }
    return map;
  }, [validSessions, user]);

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = first.getDay();
    const start = new Date(viewYear, viewMonth, 1 - startOffset);
    const list = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      d.setHours(0, 0, 0, 0);
      const dateKey = toLocalDateKey(d);
      list.push({
        date: d,
        dateKey,
        inMonth: d.getMonth() === viewMonth && d.getFullYear() === viewYear,
        isToday: dateKey === todayKey,
      });
    }
    return list;
  }, [viewYear, viewMonth, todayKey]);

  const monthLabel = useMemo(() => {
    const mid = new Date(viewYear, viewMonth, 15);
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
      month: 'long',
      year: 'numeric',
    }).format(mid);
  }, [viewYear, viewMonth, locale]);

  const selectedBucket = sessionsByDay.get(selectedDateKey) ?? {
    teaching: [],
    learning: [],
    all: [],
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>
          {locale === 'ar' ? 'سجّل الدخول لعرض جدولك الشهري' : 'Sign in to view your schedule'}
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <Text style={styles.primaryBtnText}>{t(locale, 'login')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.container}
      contentContainerStyle={{ padding: 14, gap: 14 }}
    >
      {/* Two-Color Legend */}
      <View style={styles.legendRow}>
        <View style={[styles.legendPill, styles.teachingPill]}>
          <Text style={styles.teachingText}>
            🎓 {locale === 'ar' ? (isFemale ? 'جلسات كمعلمة' : 'جلسات كمعلم') : 'As Teacher'}
          </Text>
        </View>
        <View style={[styles.legendPill, styles.learningPill]}>
          <Text style={styles.learningText}>
            📖 {locale === 'ar' ? 'عند معلم/معلمة أخرى' : 'With Another Teacher'}
          </Text>
        </View>
      </View>

      {/* Month Switcher + 7-Column Grid */}
      <View style={styles.gridCard}>
        <View style={styles.monthBar}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={locale === 'ar' ? 'الشهر السابق' : 'Previous month'}
            style={styles.navBtn}
            onPress={() => {
              if (viewMonth === 0) {
                setViewYear((y) => y - 1);
                setViewMonth(11);
              } else {
                setViewMonth((m) => m - 1);
              }
            }}
          >
            <Text style={styles.navBtnText}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.monthTitle}>{monthLabel}</Text>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={locale === 'ar' ? 'الشهر التالي' : 'Next month'}
            style={styles.navBtn}
            onPress={() => {
              if (viewMonth === 11) {
                setViewYear((y) => y + 1);
                setViewMonth(0);
              } else {
                setViewMonth((m) => m + 1);
              }
            }}
          >
            <Text style={styles.navBtnText}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Weekday Headers */}
        <View style={styles.weekRow}>
          {DAYS_OF_WEEK.map((d) => (
            <View key={d.day} style={styles.weekCell}>
              <Text style={styles.weekText}>{d[locale].slice(0, 3)}</Text>
            </View>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator color={Colors.emerald} style={{ marginVertical: 30 }} />
        ) : (
          <View style={styles.daysGrid}>
            {cells.map((cell) => {
              const bucket = sessionsByDay.get(cell.dateKey);
              const tCount = bucket?.teaching.length ?? 0;
              const lCount = bucket?.learning.length ?? 0;
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <TouchableOpacity
                  key={cell.dateKey}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${cell.date.getDate()} — ${tCount} ${teachingShort}, ${lCount} ${learningShort}`}
                  onPress={() => {
                    setSelectedDateKey(cell.dateKey);
                    announce(`${cell.date.getDate()}: ${tCount + lCount}`);
                    scrollViewRef.current?.scrollTo({
                      y: Math.max(0, detailsYRef.current - 12),
                      animated: true,
                    });
                  }}
                  style={[
                    styles.dayCell,
                    !cell.inMonth && { opacity: 0.4 },
                    isSelected && styles.dayCellSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNum,
                      cell.isToday && styles.dayNumToday,
                    ]}
                  >
                    {cell.date.getDate()}
                  </Text>
                  <View style={styles.cellBadges}>
                    {tCount > 0 && (
                      <View style={styles.miniTeach}>
                        <Text style={styles.miniTeachText}>{tCount}</Text>
                      </View>
                    )}
                    {lCount > 0 && (
                      <View style={styles.miniLearn}>
                        <Text style={styles.miniLearnText}>{lCount}</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Selected Day Sessions List */}
      <View
        style={styles.detailsCard}
        onLayout={(e) => {
          detailsYRef.current = e.nativeEvent.layout.y;
        }}
      >
        <Text style={styles.detailsTitle}>
          {locale === 'ar'
            ? `جلسات يوم ${selectedDateKey} (${selectedBucket.all.length})`
            : `Sessions on ${selectedDateKey} (${selectedBucket.all.length})`}
        </Text>

        {selectedBucket.all.length === 0 ? (
          <Text style={styles.muted}>
            {locale === 'ar' ? 'لا توجد جلسات في هذا اليوم.' : 'No sessions on this day.'}
          </Text>
        ) : (
          selectedBucket.all.map((s) => {
            const isTeaching = Boolean(user && s.teacherId === user.id);
            const surah = getSurahMeta(s.surahNumber);
            const peerName = isTeaching ? s.student?.name : s.teacher?.name;
            const access = getSessionAccessState(s, nowMs);
            const isLockedEarly =
              s.status === 'SCHEDULED' && !access.canJoin && access.reason === 'TOO_EARLY';

            return (
              <View
                key={s.id}
                style={[
                  styles.sessionCard,
                  isTeaching ? styles.sessionTeachCard : styles.sessionLearnCard,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text
                    style={[
                      styles.rolePillText,
                      { color: isTeaching ? Colors.emeraldDark : '#312E81' },
                    ]}
                  >
                    {isTeaching
                      ? locale === 'ar'
                        ? isFemale
                          ? '🎓 كمعلمة'
                          : '🎓 كمعلم'
                        : '🎓 Teaching'
                      : locale === 'ar'
                        ? '📖 عند معلم آخر'
                        : '📖 Learning'}
                  </Text>
                  <Text style={styles.timeText}>
                    {getSessionDate(s).toLocaleTimeString(locale === 'ar' ? 'ar-SA' : 'en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>

                <Text style={styles.peerName}>{peerName}</Text>
                <Text style={styles.muted}>
                  {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                  {s.durationMinutes} {t(locale, 'minutes')}
                </Text>

                {s.status !== 'COMPLETED' &&
                  (isLockedEarly ? (
                    <View style={styles.lockedBtn}>
                      <Text style={styles.lockedBtnText}>
                        {locale === 'ar'
                          ? `🔒 تفتح وقت الجلسة • متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                          : `🔒 Opens at lesson time • in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[
                        styles.joinBtn,
                        !isTeaching && { backgroundColor: '#4338CA' },
                      ]}
                      onPress={() => router.push(`/session/${s.id}`)}
                    >
                      <Text style={styles.primaryBtnText}>{t(locale, 'joinRoom')}</Text>
                    </TouchableOpacity>
                  ))}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.emeraldDark, marginBottom: 14 },
  primaryBtn: {
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  legendRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  legendPill: {
    flex: 1,
    minWidth: 140,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  teachingPill: { backgroundColor: '#ECFDF5', borderColor: '#047857' },
  teachingText: { color: '#064E3B', fontSize: 12, fontWeight: '800' },
  learningPill: { backgroundColor: '#EEF2FF', borderColor: '#4338CA' },
  learningText: { color: '#312E81', fontSize: 12, fontWeight: '800' },
  gridCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthTitle: { fontSize: 16, fontWeight: '800', color: Colors.emeraldDark },
  navBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.parchment,
  },
  navBtnText: { fontSize: 20, fontWeight: '800', color: Colors.emeraldDark },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekCell: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  weekText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.28%',
    minHeight: 62,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F3F0E7',
    padding: 4,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayCellSelected: {
    borderColor: Colors.emerald,
    borderWidth: 2,
    backgroundColor: '#ECFDF5',
  },
  dayNum: { fontSize: 12, fontWeight: '700', color: Colors.emeraldDark },
  dayNumToday: {
    backgroundColor: Colors.emerald,
    color: '#FFF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 99,
    overflow: 'hidden',
  },
  cellBadges: { flexDirection: 'row', gap: 3, marginTop: 2 },
  miniTeach: {
    backgroundColor: '#047857',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  miniTeachText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  miniLearn: {
    backgroundColor: '#4338CA',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  miniLearnText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  detailsCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    gap: 10,
  },
  detailsTitle: { fontSize: 15, fontWeight: '800', color: Colors.emeraldDark },
  muted: { fontSize: 12, color: Colors.textSecondary },
  sessionCard: { borderRadius: 14, padding: 12, borderWidth: 1.5, gap: 4 },
  sessionTeachCard: { backgroundColor: '#ECFDF5', borderColor: '#047857' },
  sessionLearnCard: { backgroundColor: '#EEF2FF', borderColor: '#4338CA' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rolePillText: { fontSize: 11, fontWeight: '800' },
  timeText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  peerName: { fontSize: 14, fontWeight: '800', color: Colors.emeraldDark },
  joinBtn: {
    marginTop: 8,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.emerald,
    borderRadius: 10,
  },
  lockedBtn: {
    marginTop: 8,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  lockedBtnText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
});
