import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  formatMinutesRemaining,
  getNoteCategoryMeta,
  getSessionAccessState,
  getSurahMeta,
  getTajweedRuleMeta,
  t,
  type SessionDTO,
  type StudentTajweedMapDTO,
} from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function SessionsScreen() {
  const { locale, user, api, socket } = useMobileApp();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [tajweedMap, setTajweedMap] = useState<StudentTajweedMapDTO | null>(null);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const loadSessions = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [res, mapRes] = await Promise.all([
        api.listMySessions(),
        api.getMyTajweedMap().catch(() => null),
      ]);
      setSessions(res.sessions);
      if (mapRes) setTajweedMap(mapRes);
    } finally {
      setLoading(false);
    }
  }, [api, user]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (!socket) return;
    socket.on('session:updated', loadSessions);
    return () => {
      socket.off('session:updated', loadSessions);
    };
  }, [socket, loadSessions]);

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>
          {locale === 'ar' ? 'سجّل الدخول لعرض جلساتك' : 'Sign in to view your sessions'}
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

  const upcomingList = sessions.filter(
    (s) => s.status === 'ACTIVE' || s.status === 'RINGING' || s.status === 'SCHEDULED',
  );
  const pastList = sessions.filter((s) => s.status === 'COMPLETED');
  const displayedSessions = activeTab === 'upcoming' ? upcomingList : pastList;

  return (
    <View style={styles.container}>
      {tajweedMap && tajweedMap.topThreeRules.length > 0 && (
        <View style={styles.tajweedCard}>
          <Text style={styles.tajweedTitle}>
            {locale === 'ar'
              ? 'خريطة أخطاء التجويد (أكثر 3 أحكام للتدريب)'
              : 'Personal Tajweed Map (Top 3 Focus Rules)'}
          </Text>
          <View style={styles.tajweedRow}>
            {tajweedMap.topThreeRules.map((r, i) => {
              const m = getTajweedRuleMeta(r.ruleCode);
              return (
                <View key={r.ruleCode} style={[styles.tajweedPill, { backgroundColor: m.bg }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: m.color }}>
                    {i + 1}. {m[locale]} ({r.totalCount})
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      <View style={styles.tabBar} accessibilityRole="tablist">
        <TouchableOpacity
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'upcoming' }}
          onPress={() => setActiveTab('upcoming')}
          style={[styles.tabBtn, activeTab === 'upcoming' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
            {t(locale, 'upcomingSessions')} ({upcomingList.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'past' }}
          onPress={() => setActiveTab('past')}
          style={[styles.tabBtn, activeTab === 'past' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}>
            {t(locale, 'pastSessions')} ({pastList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.emerald} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={displayedSessions}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ padding: 14, gap: 12 }}
          onRefresh={loadSessions}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptySub}>
                {activeTab === 'upcoming'
                  ? locale === 'ar'
                    ? 'لا توجد جلسات قادمة حالياً.'
                    : 'No upcoming sessions.'
                  : locale === 'ar'
                    ? 'لم تكمل أي جلسة بعد.'
                    : 'No completed sessions yet.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const surah = getSurahMeta(item.surahNumber);
            const peerName =
              user.id === item.studentId ? item.teacher?.name : item.student?.name;
            const access = getSessionAccessState(item, nowMs);
            const isLockedEarly =
              item.status === 'SCHEDULED' && !access.canJoin && access.reason === 'TOO_EARLY';
            const canJoin = access.canJoin;

            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.peerName}>{peerName}</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>{item.status}</Text>
                  </View>
                </View>

                <Text style={styles.surahMeta}>
                  {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                  {item.durationMinutes} {t(locale, 'minutes')} • {item.mode}
                </Text>

                {item.teacherSummary && (
                  <Text style={styles.summary}>{item.teacherSummary}</Text>
                )}

                {item.notes && item.notes.length > 0 && (
                  <View style={styles.notesWrap}>
                    {item.notes.slice(0, 2).map((n) => {
                      const meta = getNoteCategoryMeta(n.category);
                      return (
                        <View
                          key={n.id}
                          style={[styles.noteChip, { backgroundColor: meta.bg }]}
                        >
                          <Text style={[styles.noteChipText, { color: meta.color }]}>
                            {meta[locale]} ({t(locale, 'ayah')} {n.ayahNumber}): {n.text}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {isLockedEarly ? (
                  <View
                    accessible
                    accessibilityRole="button"
                    accessibilityState={{ disabled: true }}
                    style={styles.lockedBtn}
                  >
                    <Text style={styles.lockedBtnText}>
                      {locale === 'ar'
                        ? `🔒 تفتح وقت الجلسة • متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                        : `🔒 Opens at lesson time • in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                    </Text>
                  </View>
                ) : (
                  canJoin && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.joinBtn}
                      onPress={() => router.push(`/session/${item.id}`)}
                    >
                      <Text style={styles.primaryBtnText}>{t(locale, 'joinRoom')}</Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.parchment },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.emeraldDark, marginBottom: 14 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  peerName: { fontSize: 15, fontWeight: '700', color: Colors.emeraldDark },
  statusPill: {
    backgroundColor: Colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  statusText: { fontSize: 11, fontWeight: '700', color: Colors.emerald },
  surahMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
  summary: {
    marginTop: 8,
    fontSize: 12,
    color: Colors.textPrimary,
    backgroundColor: Colors.parchment,
    padding: 10,
    borderRadius: 10,
  },
  notesWrap: { marginTop: 8, gap: 6 },
  noteChip: { borderRadius: 8, padding: 8 },
  noteChipText: { fontSize: 11, fontWeight: '600' },
  joinBtn: {
    marginTop: 12,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  lockedBtn: {
    marginTop: 12,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.parchment,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  lockedBtnText: { color: Colors.textSecondary, fontWeight: '700', fontSize: 12 },
  primaryBtn: {
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.parchmentBorder,
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  tabBtnActive: {
    backgroundColor: Colors.emerald,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.emeraldDark,
  },
  tabTextActive: {
    color: '#FFF',
  },
  emptyCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    alignItems: 'center',
  },
  emptySub: { fontSize: 13, color: Colors.textSecondary },
  tajweedCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.emerald,
    gap: 8,
  },
  tajweedTitle: { fontSize: 12, fontWeight: '800', color: Colors.emeraldDark },
  tajweedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tajweedPill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
});
