import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  formatMinutesRemaining,
  getActiveGoalStep,
  getNoteCategoryMeta,
  getSessionAccessState,
  getSurahMeta,
  loadSurahAyahs,
  NOTE_CATEGORIES,
  REPORT_REASONS_LIST,
  shouldHideMushafForSteps,
  TAJWEED_RULES_LIST,
  t,
  type AyahItem,
  type MushafSyncState,
  type NoteCategory,
  type ReportReason,
  type SessionDTO,
  type SessionGoalStepDTO,
  type SessionNoteDTO,
  type TajweedRuleCode,
} from '@recitly/shared';
import { useMobileApp } from '@/context';
import { Colors } from '@/theme';

export default function MobileSessionRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionId = id ?? '';
  const router = useRouter();
  const { locale, user, api, socket, announce } = useMobileApp();

  const [session, setSession] = useState<SessionDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [surahNumber, setSurahNumber] = useState(1);
  const [activeAyah, setActiveAyah] = useState(1);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [notes, setNotes] = useState<SessionNoteDTO[]>([]);
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('TAJWEED');
  const [noteText, setNoteText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [editingNoteCategory, setEditingNoteCategory] = useState<NoteCategory>('TAJWEED');
  const [micOn, setMicOn] = useState(true);
  const [goalSteps, setGoalSteps] = useState<SessionGoalStepDTO[]>([]);
  const [hideAyahsForStudent, setHideAyahsForStudent] = useState(false);
  const [revealedAyahs, setRevealedAyahs] = useState<number[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('AUDIO_TECH_ISSUE');
  const [reportDetails, setReportDetails] = useState('');
  const [tajweedCounts, setTajweedCounts] = useState<Partial<Record<TajweedRuleCode, number>>>({});
  const [teacherSummary, setTeacherSummary] = useState('');
  const [nextHomework, setNextHomework] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    api
      .getSession(sessionId)
      .then((res) => {
        setSession(res.session);
        const steps = res.session.goalSteps ?? [];
        setGoalSteps(steps);
        setSurahNumber(res.session.surahNumber);
        setActiveAyah(res.session.ayahFrom || 1);
        setNotes(res.session.notes ?? []);
        setHideAyahsForStudent(shouldHideMushafForSteps(steps, res.session.studentGoal));
        setRevealedAyahs([]);
      })
      .finally(() => setLoading(false));
  }, [api, sessionId]);

  useEffect(() => {
    loadSurahAyahs(surahNumber).then(setAyahs);
  }, [surahNumber]);

  useEffect(() => {
    if (!socket || !sessionId) return;
    socket.emit('session:join', { sessionId });

    const onUpdated = ({ session: updated }: { session: SessionDTO }) => {
      if (updated.id === sessionId) {
        setSession(updated);
        if (updated.goalSteps) setGoalSteps(updated.goalSteps);
      }
    };
    const onMushaf = (state: MushafSyncState) => {
      if (state.sessionId === sessionId) {
        setSurahNumber(state.surahNumber);
        setActiveAyah(state.activeAyah);
        if (state.hideAyahsForStudent !== undefined) {
          setHideAyahsForStudent((prev) => {
            if (prev !== state.hideAyahsForStudent) {
              announce(
                state.hideAyahsForStudent
                  ? locale === 'ar'
                    ? 'تم تفعيل وضع التسميع الغيبي وإخفاء الآيات'
                    : 'Blind Hifz mode active, verses hidden'
                  : locale === 'ar'
                    ? 'تم تفعيل وضع القراءة وإظهار الآيات'
                    : 'Reading mode active, verses visible',
              );
            }
            return state.hideAyahsForStudent!;
          });
        }
        if (state.revealedAyahs !== undefined) {
          setRevealedAyahs(state.revealedAyahs);
        }
      }
    };
    const onNote = ({ note }: { sessionId: string; note: SessionNoteDTO }) => {
      setNotes((prev) => {
        if (prev.some((n) => n.id === note.id)) return prev;
        const meta = getNoteCategoryMeta(note.category);
        announce(
          locale === 'ar'
            ? `ملاحظة ${meta.ar} جديدة على الآية ${note.ayahNumber}: ${note.text}`
            : `New ${meta.en} note on Ayah ${note.ayahNumber}: ${note.text}`,
        );
        return [...prev, note];
      });
    };
    const onNoteUpdated = ({ note }: { sessionId: string; note: SessionNoteDTO }) => {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)));
    };
    const onNoteDeleted = ({ noteId }: { sessionId: string; noteId: string }) => {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setEditingNoteId((curr) => (curr === noteId ? null : curr));
    };

    socket.on('session:updated', onUpdated);
    socket.on('mushaf:sync', onMushaf);
    socket.on('note:added', onNote);
    socket.on('note:updated', onNoteUpdated);
    socket.on('note:deleted', onNoteDeleted);

    return () => {
      socket.emit('session:leave', { sessionId });
      socket.off('session:updated', onUpdated);
      socket.off('mushaf:sync', onMushaf);
      socket.off('note:added', onNote);
      socket.off('note:updated', onNoteUpdated);
      socket.off('note:deleted', onNoteDeleted);
    };
  }, [socket, sessionId]);

  const syncAyah = (
    nextSurah: number,
    nextAyah: number,
    nextHide = hideAyahsForStudent,
    nextRevealed = revealedAyahs,
  ) => {
    setSurahNumber(nextSurah);
    setActiveAyah(nextAyah);
    setHideAyahsForStudent(nextHide);
    setRevealedAyahs(nextRevealed);
    socket?.emit('mushaf:sync', {
      sessionId,
      surahNumber: nextSurah,
      activeAyah: nextAyah,
      hideAyahsForStudent: nextHide,
      revealedAyahs: nextRevealed,
    } satisfies MushafSyncState);
  };

  const addNote = async (targetAyahNumber = activeAyah) => {
    if (!noteText.trim() || !session) return;
    const res = await api.addSessionNote(session.id, {
      surahNumber,
      ayahNumber: targetAyahNumber,
      category: noteCategory,
      text: noteText.trim(),
    });
    setNotes((prev) => (prev.some((n) => n.id === res.note.id) ? prev : [...prev, res.note]));
    setNoteText('');
    announce(
      locale === 'ar'
        ? `تم حفظ الملاحظة على الآية ${targetAyahNumber}`
        : `Note saved for Ayah ${targetAyahNumber}`,
    );
  };

  const startEditingNote = (note: SessionNoteDTO) => {
    setEditingNoteId(note.id);
    setEditingNoteText(note.text);
    setEditingNoteCategory(note.category);
  };

  const saveNoteEdit = async (noteId: string) => {
    if (!session || !editingNoteText.trim()) return;
    const res = await api.updateSessionNote(session.id, noteId, {
      category: editingNoteCategory,
      text: editingNoteText.trim(),
    });
    setNotes((prev) => prev.map((n) => (n.id === res.note.id ? res.note : n)));
    setEditingNoteId(null);
    setEditingNoteText('');
    announce(
      locale === 'ar'
        ? `تم تحديث الملاحظة على الآية ${res.note.ayahNumber}`
        : `Updated note on Ayah ${res.note.ayahNumber}`,
    );
  };

  const removeNote = async (note: SessionNoteDTO) => {
    if (!session) return;
    await api.deleteSessionNote(session.id, note.id);
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    if (editingNoteId === note.id) {
      setEditingNoteId(null);
      setEditingNoteText('');
    }
    announce(
      locale === 'ar'
        ? `تم حذف الملاحظة من الآية ${note.ayahNumber}`
        : `Deleted note from Ayah ${note.ayahNumber}`,
    );
  };

  const toggleGoalStep = async (idx: number) => {
    if (!session) return;
    const nextSteps = goalSteps.map((st, i) =>
      i === idx ? { ...st, completed: !st.completed } : st,
    );
    setGoalSteps(nextSteps);
    const res = await api.updateSessionGoals(session.id, nextSteps);
    setSession(res.session);
    setGoalSteps(res.session.goalSteps);
    setHideAyahsForStudent(res.hideAyahsForStudent);
    setRevealedAyahs([]);
  };

  const toggleTajweedRule = (code: TajweedRuleCode, delta = 1) => {
    setTajweedCounts((prev) => {
      const current = prev[code] ?? 0;
      const next = current + delta;
      const copy = { ...prev };
      if (next <= 0) {
        delete copy[code];
      } else {
        copy[code] = Math.min(20, next);
      }
      return copy;
    });
  };

  const endSession = async () => {
    if (!session) return;
    const tajweedErrors = (Object.entries(tajweedCounts) as Array<[TajweedRuleCode, number]>)
      .filter(([, count]) => count > 0)
      .map(([ruleCode, count]) => ({ ruleCode, count }));
    await api.completeSession(session.id, {
      surahNumber,
      ayahFrom: session.ayahFrom || 1,
      ayahTo: activeAyah,
      teacherSummary: teacherSummary.trim() || undefined,
      nextHomework: nextHomework.trim() || undefined,
      tajweedErrors,
    });
    router.back();
  };

  const submitReport = async () => {
    if (!session) return;
    await api.reportSessionIssue(session.id, {
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setShowReportBox(false);
    setReportDetails('');
    Alert.alert(
      locale === 'ar' ? 'تم استلام البلاغ' : 'Report Sent',
      locale === 'ar'
        ? 'تم إرسال بلاغك لإدارة ضبط الجودة بنجاح.'
        : 'Your report has been sent to Quality Assurance.',
    );
  };

  const blockStudent = () => {
    if (!session) return;
    Alert.alert(
      locale === 'ar' ? 'حظر الطالب' : 'Block Student',
      locale === 'ar'
        ? 'سيتم إنهاء الجلسة ومنع هذا الطالب من الحجز أو الاتصال بك مجدداً وإبلاغ الإدارة.'
        : 'This will end the session, block future bookings with you, and notify QA.',
      [
        { text: locale === 'ar' ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: locale === 'ar' ? 'حظر' : 'Block',
          style: 'destructive',
          onPress: async () => {
            await api.blockStudentFromSession(session.id);
            router.back();
          },
        },
      ],
    );
  };

  if (loading || !session) {
    return <ActivityIndicator color={Colors.emerald} style={{ marginTop: 60 }} />;
  }

  const surah = getSurahMeta(surahNumber);
  const isTeacher = user?.id === session.teacherId;
  const peerName = isTeacher ? session.student?.name : session.teacher?.name;
  const activeGoal = getActiveGoalStep(goalSteps);
  const sessionAccess = getSessionAccessState(session, nowMs);

  if (
    session.status === 'SCHEDULED' &&
    !sessionAccess.canJoin &&
    sessionAccess.reason === 'TOO_EARLY'
  ) {
    return (
      <View style={styles.lockedScreen}>
        <Text style={styles.lockedIcon}>🔒</Text>
        <Text style={styles.lockedTitle}>
          {locale === 'ar' ? 'لم يحن وقت الجلسة بعد' : "It's not lesson time yet"}
        </Text>
        <Text style={styles.lockedPeer}>
          {peerName} — {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
        </Text>
        <View style={styles.lockedBadge}>
          <Text style={styles.lockedBadgeText}>
            {locale === 'ar'
              ? `المتبقي حتى وقت الجلسة: ${formatMinutesRemaining(sessionAccess.minutesUntilOpen, 'ar')}`
              : `Time until lesson: ${formatMinutesRemaining(sessionAccess.minutesUntilOpen, 'en')}`}
          </Text>
        </View>
        <Text style={styles.lockedDesc}>
          {locale === 'ar'
            ? 'الغرفة غير متاحة قبل موعد الدرس. تفتح الغرفة تلقائياً قبل وقت الجلسة بـ 5 دقائق.'
            : 'The lesson room is closed until lesson time. It opens automatically 5 minutes before the lesson starts.'}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.lockedBackBtn}
          onPress={() => router.back()}
        >
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>
            {locale === 'ar' ? 'رجوع' : 'Go Back'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, gap: 14 }}>
      {/* Live Audio Banner */}
      <View style={styles.callCard}>
        <View>
          <Text style={styles.roleTag}>
            {isTeacher
              ? locale === 'ar'
                ? 'واجهة المعلم'
                : 'Teacher View'
              : locale === 'ar'
                ? 'واجهة الطالب'
                : 'Student View'}
          </Text>
          <Text style={styles.callTitle}>{peerName}</Text>
          <Text style={styles.callSub}>
            {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} • {session.status}
          </Text>
        </View>
        <View style={styles.callActions}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              micOn
                ? locale === 'ar'
                  ? 'كتم الميكروفون'
                  : 'Mute microphone'
                : locale === 'ar'
                  ? 'تفعيل الميكروفون'
                  : 'Unmute microphone'
            }
            accessibilityState={{ selected: !micOn }}
            style={[styles.ctrlBtn, !micOn && { backgroundColor: Colors.danger }]}
            onPress={() => {
              const next = !micOn;
              setMicOn(next);
              announce(
                next
                  ? locale === 'ar'
                    ? 'تم تفعيل الميكروفون'
                    : 'Microphone unmuted'
                  : locale === 'ar'
                    ? 'تم كتم الميكروفون'
                    : 'Microphone muted',
              );
            }}
          >
            <Text style={styles.ctrlText}>{micOn ? 'Mic ON' : 'Muted'}</Text>
          </TouchableOpacity>
          {isTeacher && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                hideAyahsForStudent
                  ? locale === 'ar'
                    ? 'إظهار الآيات للطالب'
                    : 'Reveal Ayahs to student'
                  : locale === 'ar'
                    ? 'إخفاء الآيات للطالب'
                    : 'Hide Ayahs for student'
              }
              style={[styles.ctrlBtn, { backgroundColor: Colors.gold }]}
              onPress={() =>
                syncAyah(surahNumber, activeAyah, !hideAyahsForStudent, [])
              }
            >
              <Text style={[styles.ctrlText, { color: Colors.emeraldDark }]}>
                {hideAyahsForStudent
                  ? locale === 'ar'
                    ? 'إظهار الآيات للطالب'
                    : 'Reveal Ayahs'
                  : locale === 'ar'
                    ? 'إخفاء الآيات للطالب'
                    : 'Hide Ayahs'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={locale === 'ar' ? 'الإبلاغ عن مشكلة' : 'Report issue'}
            style={[styles.ctrlBtn, { backgroundColor: '#B45309' }]}
            onPress={() => setShowReportBox((v) => !v)}
          >
            <Text style={styles.ctrlText}>{locale === 'ar' ? 'إبلاغ' : 'Report'}</Text>
          </TouchableOpacity>
          {isTeacher && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={locale === 'ar' ? 'حظر الطالب' : 'Block student'}
              style={[styles.ctrlBtn, { backgroundColor: '#7F1D1D' }]}
              onPress={blockStudent}
            >
              <Text style={styles.ctrlText}>{locale === 'ar' ? 'حظر' : 'Block'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              isTeacher ? t(locale, 'endSession') : locale === 'ar' ? 'مغادرة الجلسة' : 'Leave session'
            }
            style={[styles.ctrlBtn, { backgroundColor: Colors.danger }]}
            onPress={endSession}
          >
            <Text style={styles.ctrlText}>
              {isTeacher ? t(locale, 'endSession') : locale === 'ar' ? 'مغادرة' : 'Leave'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {showReportBox && (
        <View style={styles.notesCard}>
          <Text style={styles.sectionTitle}>
            {locale === 'ar' ? 'الإبلاغ عن مشكلة لإدارة الجودة' : 'Report Issue to Quality Team'}
          </Text>
          <View style={styles.catRow}>
            {REPORT_REASONS_LIST.map((r) => (
              <TouchableOpacity
                key={r.code}
                accessibilityRole="button"
                onPress={() => setReportReason(r.code)}
                style={[
                  styles.catPill,
                  {
                    backgroundColor: reportReason === r.code ? Colors.emerald : Colors.parchment,
                    borderWidth: 1,
                    borderColor: Colors.parchmentBorder,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: reportReason === r.code ? '#FFF' : Colors.emeraldDark,
                  }}
                >
                  {r[locale]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={reportDetails}
            onChangeText={setReportDetails}
            placeholder={
              locale === 'ar' ? 'تفاصيل إضافية (اختياري)...' : 'Additional details (optional)...'
            }
            style={styles.input}
          />
          <View style={styles.noteEditActions}>
            <TouchableOpacity style={styles.noteSaveSmallBtn} onPress={submitReport}>
              <Text style={styles.ctrlText}>
                {locale === 'ar' ? 'إرسال البلاغ' : 'Submit Report'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.noteCancelSmallBtn}
              onPress={() => setShowReportBox(false)}
            >
              <Text style={styles.noteCancelText}>{locale === 'ar' ? 'إلغاء' : 'Cancel'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {(goalSteps.length > 0 || session.studentGoal) && (
        <View style={styles.goalCard}>
          <Text style={styles.goalTitle}>
            {isTeacher
              ? locale === 'ar'
                ? 'أهداف الجلسة بالترتيب (اضغط ✓ عند الإتمام):'
                : 'Ordered Goals (Tap ✓ when done):'
              : locale === 'ar'
                ? 'خطة أهداف الجلسة بالترتيب:'
                : 'Ordered Session Goals:'}
          </Text>
          {goalSteps.map((step, idx) => {
            const isActive = activeGoal?.code === step.code && !step.completed;
            return (
              <TouchableOpacity
                key={`${step.code}-${idx}`}
                disabled={!isTeacher}
                accessibilityRole={isTeacher ? 'checkbox' : 'text'}
                accessibilityState={isTeacher ? { checked: step.completed } : undefined}
                accessibilityLabel={`${locale === 'ar' ? step.labelAr : step.labelEn} — ${
                  step.requiresHiddenMushaf
                    ? locale === 'ar'
                      ? 'إخفاء الآيات'
                      : 'Hide Ayahs'
                    : locale === 'ar'
                      ? 'إظهار الآيات'
                      : 'Show Ayahs'
                }`}
                onPress={() => toggleGoalStep(idx)}
                style={[
                  styles.goalStepRow,
                  isActive && { borderColor: Colors.emerald, borderWidth: 1.5 },
                ]}
              >
                <Text
                  style={[
                    styles.goalText,
                    step.completed && { textDecorationLine: 'line-through', opacity: 0.6 },
                  ]}
                >
                  {step.completed ? '✓' : `${idx + 1}.`}{' '}
                  {locale === 'ar' ? step.labelAr : step.labelEn} (
                  {step.requiresHiddenMushaf
                    ? locale === 'ar'
                      ? 'تختفي الآيات هنا'
                      : 'Ayahs hidden'
                    : isTeacher
                      ? locale === 'ar'
                        ? 'تظهر الآيات هنا'
                        : 'Ayahs shown'
                      : locale === 'ar'
                        ? 'الآيات ظاهرة الآن'
                        : 'Ayahs visible now'}
                  )
                </Text>
              </TouchableOpacity>
            );
          })}
          {session.studentGoal && <Text style={styles.goalSub}>{session.studentGoal}</Text>}
        </View>
      )}

      {/* Synced Mushaf */}
      <View style={styles.mushafCard}>
        <Text style={styles.mushafHeader}>
          {t(locale, 'mushafSynced')} — سورة {surah.nameAr}
        </Text>
        <Text style={styles.modeNote}>
          {hideAyahsForStudent
            ? locale === 'ar'
              ? 'وضع التسميع الغيبي (تلقائي حسب الهدف — الإظهار بيد المعلم فقط)'
              : 'Blind Hifz Mode (Teacher controls visibility)'
            : locale === 'ar'
              ? 'وضع القراءة (تلقائي حسب الهدف)'
              : 'Reading Mode (Based on session goal)'}
        </Text>

        {ayahs.map((a) => {
          const active = a.numberInSurah === activeAyah;
          const isRevealed = revealedAyahs.includes(a.numberInSurah);
          const hidden = !isTeacher && hideAyahsForStudent && !isRevealed;
          const ayahNotes = notes.filter(
            (n) => n.surahNumber === surahNumber && n.ayahNumber === a.numberInSurah,
          );
          return (
            <View
              key={a.numberInSurah}
              style={[styles.ayahBox, active && styles.ayahBoxActive]}
            >
              {hidden ? (
                <Text style={styles.hiddenPlaceholder}>
                  {locale === 'ar'
                    ? `آية ﴿${a.numberInSurah}﴾ — مخفية للتسميع الغيبي •••`
                    : `Ayah ${a.numberInSurah} — Hidden for Hifz •••`}
                </Text>
              ) : (
                <TouchableOpacity
                  disabled={!isTeacher}
                  accessibilityRole={isTeacher ? 'button' : 'text'}
                  accessibilityLabel={
                    isTeacher
                      ? locale === 'ar'
                        ? `الآية ${a.numberInSurah}: ${a.text} — اضغط لكتابة ملاحظة`
                        : `Ayah ${a.numberInSurah}: ${a.text} — tap to write a note`
                      : a.text
                  }
                  onPress={() => syncAyah(surahNumber, a.numberInSurah)}
                >
                  <Text style={styles.ayahText}>
                    {a.text} ﴿{a.numberInSurah}﴾
                  </Text>
                </TouchableOpacity>
              )}

              {isTeacher && hideAyahsForStudent && (
                <TouchableOpacity
                  style={styles.hintBtn}
                  onPress={() => {
                    const next = isRevealed
                      ? revealedAyahs.filter((x) => x !== a.numberInSurah)
                      : [...revealedAyahs, a.numberInSurah];
                    syncAyah(surahNumber, activeAyah, hideAyahsForStudent, next);
                  }}
                >
                  <Text style={styles.hintBtnText}>
                    {isRevealed
                      ? locale === 'ar'
                        ? 'إخفاء التلميح'
                        : 'Hide Hint'
                      : locale === 'ar'
                        ? 'إظهار للطالب'
                        : 'Show Hint'}
                  </Text>
                </TouchableOpacity>
              )}

              {ayahNotes.length > 0 && (
                <View style={styles.inlineNotesList}>
                  {ayahNotes.map((n) => {
                    const meta = getNoteCategoryMeta(n.category);
                    const isEditingThis = isTeacher && editingNoteId === n.id;

                    if (isEditingThis) {
                      return (
                        <View key={n.id} style={styles.inlineEditBox}>
                          <View style={styles.catRow}>
                            {NOTE_CATEGORIES.map((c) => (
                              <TouchableOpacity
                                key={c.code}
                                accessibilityRole="button"
                                onPress={() => setEditingNoteCategory(c.code)}
                                style={[
                                  styles.catPill,
                                  {
                                    backgroundColor: c.bg,
                                    opacity: editingNoteCategory === c.code ? 1 : 0.6,
                                    borderWidth: editingNoteCategory === c.code ? 1.5 : 0,
                                    borderColor: Colors.emerald,
                                  },
                                ]}
                              >
                                <Text style={{ color: c.color, fontSize: 11, fontWeight: '700' }}>
                                  {c[locale]}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                          <TextInput
                            value={editingNoteText}
                            onChangeText={setEditingNoteText}
                            style={styles.input}
                          />
                          <View style={styles.noteEditActions}>
                            <TouchableOpacity
                              accessibilityRole="button"
                              style={styles.noteSaveSmallBtn}
                              onPress={() => saveNoteEdit(n.id)}
                            >
                              <Text style={styles.ctrlText}>
                                {locale === 'ar' ? 'حفظ' : 'Save'}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityRole="button"
                              style={styles.noteCancelSmallBtn}
                              onPress={() => setEditingNoteId(null)}
                            >
                              <Text style={styles.noteCancelText}>
                                {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    }

                    return (
                      <View
                        key={n.id}
                        style={[styles.inlineNoteChip, { backgroundColor: meta.bg }]}
                      >
                        <Text style={{ color: meta.color, fontSize: 11, fontWeight: '700', flexShrink: 1 }}>
                          {meta[locale]}: {n.text}
                        </Text>
                        {isTeacher && (
                          <View style={styles.noteActionBtns}>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={
                                locale === 'ar' ? 'تعديل الملاحظة' : 'Edit note'
                              }
                              onPress={() => startEditingNote(n)}
                              style={styles.noteMiniBtn}
                            >
                              <Text style={styles.noteMiniEditText}>
                                {locale === 'ar' ? 'تعديل' : 'Edit'}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={
                                locale === 'ar' ? 'حذف الملاحظة' : 'Delete note'
                              }
                              onPress={() => removeNote(n)}
                              style={[styles.noteMiniBtn, styles.noteMiniDelBtn]}
                            >
                              <Text style={styles.noteMiniDelText}>
                                {locale === 'ar' ? 'حذف' : 'Delete'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Inline Teacher Note Box directly under the tapped/selected Ayah */}
              {isTeacher && active && (
                <View style={styles.inlineComposer}>
                  <Text style={styles.inlineComposerTitle}>
                    {locale === 'ar'
                      ? `اكتب ملاحظة على الآية ${a.numberInSurah}`
                      : `Write a note on Ayah ${a.numberInSurah}`}
                  </Text>
                  <View style={styles.catRow}>
                    {NOTE_CATEGORIES.map((c) => (
                      <TouchableOpacity
                        key={c.code}
                        accessibilityRole="button"
                        accessibilityState={{ selected: noteCategory === c.code }}
                        onPress={() => setNoteCategory(c.code)}
                        style={[
                          styles.catPill,
                          {
                            backgroundColor: c.bg,
                            opacity: noteCategory === c.code ? 1 : 0.6,
                            borderWidth: noteCategory === c.code ? 1.5 : 0,
                            borderColor: Colors.emerald,
                          },
                        ]}
                      >
                        <Text style={{ color: c.color, fontSize: 11, fontWeight: '700' }}>
                          {c[locale]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.inputRow}>
                    <TextInput
                      accessibilityLabel={
                        locale === 'ar'
                          ? `اكتب ملاحظة على الآية ${a.numberInSurah}`
                          : `Write a note on Ayah ${a.numberInSurah}`
                      }
                      value={noteText}
                      onChangeText={setNoteText}
                      placeholder={
                        locale === 'ar'
                          ? `اكتب ملاحظة على الآية ${a.numberInSurah}...`
                          : `Write a note on Ayah ${a.numberInSurah}...`
                      }
                      style={styles.input}
                    />
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.saveBtn}
                      onPress={() => addNote(a.numberInSurah)}
                    >
                      <Text style={styles.ctrlText}>{t(locale, 'saveNote')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Live In-Session Teacher Evaluation Card (Always in front of the teacher during recitation) */}
      {isTeacher && (
        <View style={styles.liveCard}>
          <View style={styles.noteHeaderRow}>
            <Text style={styles.sectionTitle}>
              {locale === 'ar'
                ? '⚡ بطاقة الجلسة المباشرة (أثناء التلاوة)'
                : '⚡ Live Session Card (While Listening)'}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
            {locale === 'ar'
              ? 'اضغط على أي حكم تجويد لإضافته فوراً (+1) لتحديث خريطة الطالب تلقائياً عند الإنهاء.'
              : 'Tap any Tajweed rule (+1) to auto-update the student’s Personal Tajweed Map on completion.'}
          </Text>
          <View style={styles.catRow}>
            {TAJWEED_RULES_LIST.map((rule) => {
              const count = tajweedCounts[rule.code] ?? 0;
              const active = count > 0;
              return (
                <View
                  key={rule.code}
                  style={[
                    styles.tajweedPillWrap,
                    active ? styles.tajweedPillActive : styles.tajweedPillIdle,
                  ]}
                >
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => toggleTajweedRule(rule.code, 1)}
                    style={{ paddingHorizontal: 10, paddingVertical: 6 }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: active ? '#FFF' : Colors.emeraldDark,
                      }}
                    >
                      {rule[locale]}
                      {active ? ` (${count})` : ''}
                    </Text>
                  </TouchableOpacity>
                  {active && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => toggleTajweedRule(rule.code, -1)}
                      style={styles.tajweedMinusBtn}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>−</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
          <TextInput
            value={teacherSummary}
            onChangeText={setTeacherSummary}
            placeholder={
              locale === 'ar'
                ? 'ملخص سريع للتلاوة (اختياري)...'
                : 'Quick recitation summary (optional)...'
            }
            style={styles.input}
          />
          <TextInput
            value={nextHomework}
            onChangeText={setNextHomework}
            placeholder={
              locale === 'ar'
                ? 'الواجب القادم (اختياري)...'
                : 'Next homework (optional)...'
            }
            style={styles.input}
          />
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.saveBtn, { paddingVertical: 10, alignItems: 'center' }]}
            onPress={endSession}
          >
            <Text style={styles.ctrlText}>
              {locale === 'ar' ? 'اعتماد البطاقة وإنهاء الجلسة' : 'Save Card & Complete Session'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Role-specific Notes History Panel */}
      <View style={styles.notesCard}>
        <Text style={styles.sectionTitle}>
          {isTeacher
            ? locale === 'ar'
              ? `ملاحظات الجلسة المحفوظة (${notes.length})`
              : `Saved Session Notes (${notes.length})`
            : locale === 'ar'
              ? `ملاحظات المعلم المباشرة (${notes.length})`
              : `Live Teacher Feedback (${notes.length})`}
        </Text>

        {notes.length === 0 ? (
          <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
            {isTeacher
              ? locale === 'ar'
                ? 'اضغط على أي آية في المصحف لتكتب ملاحظتك تحتها مباشرة.'
                : 'Tap any Ayah in the Mushaf to write a note right underneath it.'
              : locale === 'ar'
                ? 'ستظهر هنا ملاحظات المعلم لحظياً أثناء التسميع.'
                : 'Your teacher’s live notes will appear here.'}
          </Text>
        ) : (
          notes.map((n) => {
            const meta = getNoteCategoryMeta(n.category);
            const isEditingThis = isTeacher && editingNoteId === n.id;
            return (
              <View key={n.id} style={[styles.noteItem, { backgroundColor: meta.bg }]}>
                <View style={styles.noteHeaderRow}>
                  <Text style={{ color: meta.color, fontWeight: '700', fontSize: 11 }}>
                    {meta[locale]} • {t(locale, 'ayah')} {n.ayahNumber}
                  </Text>
                  {isTeacher && !isEditingThis && (
                    <View style={styles.noteActionBtns}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => startEditingNote(n)}
                        style={styles.noteMiniBtn}
                      >
                        <Text style={styles.noteMiniEditText}>
                          {locale === 'ar' ? 'تعديل' : 'Edit'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => removeNote(n)}
                        style={[styles.noteMiniBtn, styles.noteMiniDelBtn]}
                      >
                        <Text style={styles.noteMiniDelText}>
                          {locale === 'ar' ? 'حذف' : 'Delete'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
                {isEditingThis ? (
                  <View style={{ marginTop: 6, gap: 6 }}>
                    <View style={styles.catRow}>
                      {NOTE_CATEGORIES.map((c) => (
                        <TouchableOpacity
                          key={c.code}
                          accessibilityRole="button"
                          onPress={() => setEditingNoteCategory(c.code)}
                          style={[
                            styles.catPill,
                            {
                              backgroundColor: c.bg,
                              opacity: editingNoteCategory === c.code ? 1 : 0.6,
                              borderWidth: editingNoteCategory === c.code ? 1.5 : 0,
                              borderColor: Colors.emerald,
                            },
                          ]}
                        >
                          <Text style={{ color: c.color, fontSize: 11, fontWeight: '700' }}>
                            {c[locale]}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      value={editingNoteText}
                      onChangeText={setEditingNoteText}
                      style={styles.input}
                    />
                    <View style={styles.noteEditActions}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.noteSaveSmallBtn}
                        onPress={() => saveNoteEdit(n.id)}
                      >
                        <Text style={styles.ctrlText}>{locale === 'ar' ? 'حفظ' : 'Save'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.noteCancelSmallBtn}
                        onPress={() => setEditingNoteId(null)}
                      >
                        <Text style={styles.noteCancelText}>
                          {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <Text style={{ color: Colors.textPrimary, fontSize: 12, marginTop: 2 }}>
                    {n.text}
                  </Text>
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
  callCard: {
    backgroundColor: Colors.emeraldDark,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  roleTag: { color: Colors.gold, fontSize: 11, fontWeight: '800', marginBottom: 2 },
  callTitle: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  callSub: { color: Colors.gold, fontSize: 12, marginTop: 2 },
  callActions: { flexDirection: 'row', gap: 8 },
  ctrlBtn: {
    flex: 1,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.emeraldLight,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  ctrlText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  goalCard: {
    backgroundColor: Colors.goldSoft,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  goalTitle: { fontSize: 12, fontWeight: '800', color: Colors.emeraldDark, marginBottom: 6 },
  goalStepRow: {
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 6,
  },
  goalText: { fontSize: 12, fontWeight: '700', color: Colors.emeraldDark },
  goalSub: { fontSize: 11, color: Colors.textSecondary, marginTop: 4 },
  mushafCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    gap: 8,
  },
  mushafHeader: { fontSize: 14, fontWeight: '800', color: Colors.emeraldDark, textAlign: 'center' },
  modeNote: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', marginBottom: 4 },
  ayahBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.parchment,
  },
  ayahBoxActive: {
    backgroundColor: Colors.emeraldSoft,
    borderWidth: 1.5,
    borderColor: Colors.emerald,
  },
  ayahText: {
    fontSize: 20,
    lineHeight: 36,
    textAlign: 'right',
    color: Colors.emeraldDark,
  },
  hiddenPlaceholder: {
    fontSize: 13,
    textAlign: 'right',
    color: Colors.textSecondary,
    paddingVertical: 6,
  },
  hintBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  hintBtnText: { fontSize: 11, fontWeight: '700', color: Colors.emerald },
  inlineNotesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  inlineNoteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  inlineEditBox: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.emerald,
    padding: 8,
    gap: 6,
  },
  noteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  noteActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  noteMiniBtn: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  noteMiniDelBtn: {
    backgroundColor: '#FEE2E2',
  },
  noteMiniEditText: { fontSize: 10, fontWeight: '700', color: Colors.emeraldDark },
  noteMiniDelText: { fontSize: 10, fontWeight: '700', color: Colors.danger },
  noteEditActions: {
    flexDirection: 'row',
    gap: 8,
  },
  noteSaveSmallBtn: {
    backgroundColor: Colors.emerald,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  noteCancelSmallBtn: {
    backgroundColor: Colors.parchment,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  noteCancelText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  inlineComposer: {
    marginTop: 10,
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.emerald,
    padding: 10,
    gap: 8,
  },
  inlineComposerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.emeraldDark,
  },
  liveCard: {
    backgroundColor: Colors.emeraldSoft,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.emerald,
    gap: 10,
  },
  tajweedPillWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 99,
    overflow: 'hidden',
    borderWidth: 1,
  },
  tajweedPillActive: {
    backgroundColor: Colors.emerald,
    borderColor: Colors.emeraldDark,
  },
  tajweedPillIdle: {
    backgroundColor: '#FFF',
    borderColor: Colors.parchmentBorder,
  },
  tajweedMinusBtn: {
    backgroundColor: Colors.emeraldDark,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  notesCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    gap: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: Colors.emeraldDark },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: Colors.parchment,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.parchmentBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  saveBtn: {
    backgroundColor: Colors.emerald,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  noteItem: { padding: 10, borderRadius: 10 },
  lockedScreen: {
    flex: 1,
    backgroundColor: Colors.parchment,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  lockedIcon: { fontSize: 40 },
  lockedTitle: { fontSize: 20, fontWeight: '800', color: Colors.emeraldDark, textAlign: 'center' },
  lockedPeer: { fontSize: 14, fontWeight: '700', color: Colors.emerald, textAlign: 'center' },
  lockedBadge: {
    backgroundColor: '#FFFBEB',
    borderColor: '#D97706',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  lockedBadgeText: { fontSize: 14, fontWeight: '800', color: '#92400E', textAlign: 'center' },
  lockedDesc: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  lockedBackBtn: {
    marginTop: 8,
    minHeight: Colors.minTouchTarget,
    justifyContent: 'center',
    backgroundColor: Colors.emerald,
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
});
