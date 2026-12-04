import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  buildStudentMushafMap,
  formatMinutesRemaining,
  getNoteCategoryMeta,
  getRiwayahLabel,
  getSessionAccessState,
  getSurahMeta,
  getTajweedRuleMeta,
  RIWAYAT_LIST,
  t,
  type RiwayahCode,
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
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'mushaf'>('upcoming');
  const [selectedRiwayah, setSelectedRiwayah] = useState<RiwayahCode>('HAFS');
  const [mushafFilter, setMushafFilter] = useState<'all' | 'started' | 'unstarted'>('all');
  const [selectedSurahNum, setSelectedSurahNum] = useState<number | null>(null);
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
  const mushafMap = useMemo(
    () => buildStudentMushafMap(sessions, selectedRiwayah),
    [sessions, selectedRiwayah],
  );
  const activeRiwayahLabel = getRiwayahLabel(selectedRiwayah, locale);
  const filteredSurahs = useMemo(
    () =>
      mushafMap.surahs.filter((s) => {
        if (mushafFilter === 'started') return s.sessionsCount > 0;
        if (mushafFilter === 'unstarted') return s.sessionsCount === 0;
        return true;
      }),
    [mushafMap.surahs, mushafFilter],
  );
  const selectedSurah = useMemo(
    () =>
      selectedSurahNum !== null
        ? mushafMap.surahs.find((s) => s.surahNumber === selectedSurahNum) ?? null
        : null,
    [mushafMap.surahs, selectedSurahNum],
  );

  return (
    <View style={styles.container}>
      {activeTab !== 'mushaf' && tajweedMap && tajweedMap.topThreeRules.length > 0 && (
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
        <TouchableOpacity
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'mushaf' }}
          onPress={() => setActiveTab('mushaf')}
          style={[styles.tabBtn, activeTab === 'mushaf' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, activeTab === 'mushaf' && styles.tabTextActive]}>
            {locale === 'ar' ? `المصحف (${mushafMap.surahsStarted}/114)` : `Mushaf (${mushafMap.surahsStarted}/114)`}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.emerald} style={{ marginTop: 40 }} />
      ) : activeTab === 'mushaf' ? (
        <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
          {/* Riwayah Switcher */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {RIWAYAT_LIST.map((r) => {
              const isActive = selectedRiwayah === r.code;
              const cnt = mushafMap.riwayahSurahCounts[r.code] ?? 0;
              return (
                <TouchableOpacity
                  key={r.code}
                  onPress={() => setSelectedRiwayah(r.code)}
                  style={[
                    styles.mushafFilterPill,
                    { borderWidth: 1, borderColor: isActive ? Colors.emerald : Colors.parchmentBorder },
                    isActive && styles.mushafFilterPillActive,
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: isActive ? '#FFF' : Colors.emeraldDark }}>
                    {r[locale]}
                    {cnt > 0 ? ` (${cnt})` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.mushafSummaryCard}>
            <Text style={styles.mushafSummaryTitle}>
              {locale === 'ar'
                ? `رواية ${activeRiwayahLabel}: ${mushafMap.surahsStarted} / 114 سورة`
                : `${activeRiwayahLabel}: ${mushafMap.surahsStarted} / 114 Surahs`}
            </Text>
            <Text style={styles.mushafSummarySub}>
              {locale === 'ar'
                ? `حفظ وتسميع: ${mushafMap.surahsHifz} • تلاوة وتجويد: ${mushafMap.surahsTilawahOrTajweed} • ختمة إجازة: ${mushafMap.surahsIjazahTrack}`
                : `Hifz: ${mushafMap.surahsHifz} • Tilawah/Tajweed: ${mushafMap.surahsTilawahOrTajweed} • Ijazah: ${mushafMap.surahsIjazahTrack}`}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
              {(
                [
                  { k: 'all', ar: 'الكل (114)', en: 'All (114)' },
                  { k: 'started', ar: `بدأت فيها (${mushafMap.surahsStarted})`, en: `Started (${mushafMap.surahsStarted})` },
                  { k: 'unstarted', ar: `لم تبدأ (${114 - mushafMap.surahsStarted})`, en: `Open (${114 - mushafMap.surahsStarted})` },
                ] as const
              ).map((f) => (
                <TouchableOpacity
                  key={f.k}
                  onPress={() => setMushafFilter(f.k)}
                  style={[
                    styles.mushafFilterPill,
                    mushafFilter === f.k && styles.mushafFilterPillActive,
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: mushafFilter === f.k ? '#FFF' : Colors.emeraldDark,
                    }}
                  >
                    {f[locale]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {selectedSurah && (
            <View style={styles.selectedSurahCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.selectedSurahTitle}>
                  #{selectedSurah.surahNumber} {locale === 'ar' ? `سورة ${selectedSurah.nameAr}` : selectedSurah.nameEn}
                </Text>
                <TouchableOpacity onPress={() => setSelectedSurahNum(null)}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.textSecondary }}>
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>
              {/* Selected Riwayah Reminder Capsule */}
              <View style={styles.riwayahReminderPill}>
                <Text style={styles.riwayahReminderText}>
                  {locale === 'ar'
                    ? `📖 الرواية المختارة الآن: ${activeRiwayahLabel}`
                    : `📖 Selected Riwayah: ${activeRiwayahLabel}`}
                </Text>
              </View>
              <Text style={styles.surahMeta}>
                {locale === 'ar'
                  ? `الإتقان: ${selectedSurah.masteryPercent}% (${selectedSurah.completedTracksCount}/5 مسارات) • الآيات: ${selectedSurah.ayahsCovered}/${selectedSurah.ayahCount}`
                  : `Mastery: ${selectedSurah.masteryPercent}% (${selectedSurah.completedTracksCount}/5 tracks) • Ayahs: ${selectedSurah.ayahsCovered}/${selectedSurah.ayahCount}`}
              </Text>
              <View style={styles.tajweedRow}>
                {[
                  { done: selectedSurah.tracks.hifz, label: locale === 'ar' ? 'تسميع وحفظ' : 'Hifz' },
                  { done: selectedSurah.tracks.revision, label: locale === 'ar' ? 'مراجعة' : 'Revision' },
                  { done: selectedSurah.tracks.tilawah, label: locale === 'ar' ? 'تلاوة' : 'Tilawah' },
                  { done: selectedSurah.tracks.tajweed, label: locale === 'ar' ? 'تجويد' : 'Tajweed' },
                  { done: selectedSurah.tracks.ijazah, label: locale === 'ar' ? 'ختمة إجازة' : 'Ijazah' },
                ].map((tr) => (
                  <View
                    key={tr.label}
                    style={[
                      styles.tajweedPill,
                      { backgroundColor: tr.done ? Colors.emerald : Colors.parchment },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: tr.done ? '#FFF' : Colors.textSecondary }}>
                      {tr.done ? '✓ ' : ''}
                      {tr.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.mushafGrid}>
            {filteredSurahs.map((s) => {
              const started = s.sessionsCount > 0;
              const isSelected = selectedSurahNum === s.surahNumber;
              return (
                <TouchableOpacity
                  key={s.surahNumber}
                  onPress={() => setSelectedSurahNum(s.surahNumber)}
                  style={[
                    styles.surahTile,
                    started && styles.surahTileStarted,
                    (s.tracks.ijazah || s.masteryPercent === 100) && styles.surahTileGold,
                    isSelected && { borderColor: Colors.emeraldDark, borderWidth: 2 },
                  ]}
                >
                  <Text style={styles.surahTileNum}>{s.surahNumber}</Text>
                  <Text style={styles.surahTileName} numberOfLines={1}>
                    {locale === 'ar' ? s.nameAr : s.nameEn}
                  </Text>
                  <Text style={styles.surahTileMeta}>
                    {started ? `${s.masteryPercent}% (${s.completedTracksCount}/5)` : `${s.ayahCount} ${locale === 'ar' ? 'آية' : 'v'}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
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
  mushafSummaryCard: {
    backgroundColor: Colors.emeraldDark,
    borderRadius: 16,
    padding: 14,
  },
  mushafSummaryTitle: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  mushafSummarySub: { fontSize: 11, color: Colors.gold, marginTop: 4 },
  mushafFilterPill: {
    backgroundColor: '#FFF',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  mushafFilterPillActive: {
    backgroundColor: Colors.emerald,
  },
  selectedSurahCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.emerald,
    gap: 8,
  },
  selectedSurahTitle: { fontSize: 15, fontWeight: '800', color: Colors.emeraldDark },
  riwayahReminderPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.goldSoft,
    borderColor: Colors.gold,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  riwayahReminderText: { fontSize: 11, fontWeight: '800', color: Colors.emeraldDark },
  mushafGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  surahTile: {
    width: '31%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    gap: 2,
  },
  surahTileStarted: {
    backgroundColor: Colors.emeraldSoft,
    borderColor: Colors.emerald,
  },
  surahTileGold: {
    borderColor: Colors.gold,
    borderWidth: 1.5,
  },
  surahTileNum: { fontSize: 10, fontWeight: '800', color: Colors.textSecondary },
  surahTileName: { fontSize: 12, fontWeight: '800', color: Colors.emeraldDark },
  surahTileMeta: { fontSize: 10, fontWeight: '700', color: Colors.emerald },
});
