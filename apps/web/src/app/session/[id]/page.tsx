'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Award,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Flag,
  GraduationCap,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  NotebookPen,
  Pencil,
  PhoneOff,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trash2,
  Video,
  VideoOff,
  X,
  Zap,
} from 'lucide-react';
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
  SURAHS,
  TAJWEED_RULES_LIST,
  t,
  type AyahItem,
  type MushafSyncState,
  type NoteCategory,
  type ReportReason,
  type SessionChatMessage,
  type SessionDTO,
  type SessionGoalStepDTO,
  type SessionNoteDTO,
  type TajweedRuleCode,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

export default function SessionRoomPage() {
  const params = useParams<{ id: string }>();
  const sessionId = params?.id ?? '';
  const router = useRouter();
  const { locale, user, api, socket, announce } = useApp();
  const noteInputRef = useRef<HTMLInputElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  const [session, setSession] = useState<SessionDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Synced Mushaf state
  const [surahNumber, setSurahNumber] = useState<number>(1);
  const [activeAyah, setActiveAyah] = useState<number>(1);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [loadingAyahs, setLoadingAyahs] = useState(false);

  // Ordered session goal steps + Teacher-controlled Mushaf visibility
  const [goalSteps, setGoalSteps] = useState<SessionGoalStepDTO[]>([]);
  const [updatingGoal, setUpdatingGoal] = useState(false);
  const [hideAyahsForStudent, setHideAyahsForStudent] = useState(false);
  const [revealedAyahs, setRevealedAyahs] = useState<number[]>([]);

  // Notes & Chat
  const [notes, setNotes] = useState<SessionNoteDTO[]>([]);
  const [chatMessages, setChatMessages] = useState<SessionChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [sideTab, setSideTab] = useState<'notes' | 'chat'>('notes');

  // Teacher-only Note composer & edit/delete state
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('TAJWEED');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteScope, setEditingNoteScope] = useState<'inline' | 'sidebar'>('inline');
  const [editingNoteText, setEditingNoteText] = useState('');
  const [editingNoteCategory, setEditingNoteCategory] = useState<NoteCategory>('TAJWEED');
  const [updatingNote, setUpdatingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);

  // Media / WebRTC & LiveKit Cloud state
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<'idle' | 'ready' | 'connected' | 'fallback'>('idle');
  const [mediaEngine, setMediaEngine] = useState<'livekit' | 'webrtc-p2p'>('webrtc-p2p');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const micOnRef = useRef<boolean>(true);
  const hideAyahsRef = useRef<boolean>(false);

  useEffect(() => {
    micOnRef.current = micOn;
  }, [micOn]);

  useEffect(() => {
    hideAyahsRef.current = hideAyahsForStudent;
  }, [hideAyahsForStudent]);

  // Live Teacher Evaluation Card (visible during session + pre-fills End Session Modal)
  const [showEndModal, setShowEndModal] = useState(false);
  const [showLiveCard, setShowLiveCard] = useState(true);
  const [ayahTo, setAyahTo] = useState<number>(7);
  const [teacherSummary, setTeacherSummary] = useState('');
  const [nextHomework, setNextHomework] = useState('');
  const [tajweedCounts, setTajweedCounts] = useState<Partial<Record<TajweedRuleCode, number>>>({});
  const [draftHydrated, setDraftHydrated] = useState(false);

  // Persist teacher's live in-session card draft in sessionStorage so refreshes never lose tallies
  useEffect(() => {
    if (!sessionId || typeof window === 'undefined') return;
    try {
      const raw = window.sessionStorage.getItem(`recitly_live_card_${sessionId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          tajweedCounts?: Partial<Record<TajweedRuleCode, number>>;
          teacherSummary?: string;
          nextHomework?: string;
        };
        if (parsed.tajweedCounts && typeof parsed.tajweedCounts === 'object') {
          setTajweedCounts(parsed.tajweedCounts);
        }
        if (typeof parsed.teacherSummary === 'string') setTeacherSummary(parsed.teacherSummary);
        if (typeof parsed.nextHomework === 'string') setNextHomework(parsed.nextHomework);
      }
    } catch {
      // ignore storage errors
    } finally {
      setDraftHydrated(true);
    }
  }, [sessionId]);

  useEffect(() => {
    if (!draftHydrated || !sessionId || typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        `recitly_live_card_${sessionId}`,
        JSON.stringify({ tajweedCounts, teacherSummary, nextHomework }),
      );
    } catch {
      // ignore storage errors
    }
  }, [draftHydrated, sessionId, tajweedCounts, teacherSummary, nextHomework]);

  // Student Leave & Rating Modal
  const [studentRating, setStudentRating] = useState<number>(5);
  const [studentReviewComment, setStudentReviewComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Level-1 QA: Report Issue Modal (available to Student & Teacher)
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('AUDIO_TECH_ISSUE');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSubmittedMsg, setReportSubmittedMsg] = useState<string | null>(null);
  const [blockingStudent, setBlockingStudent] = useState(false);

  const fetchSession = useCallback(async () => {
    if (!sessionId) return;
    try {
      const res = await api.getSession(sessionId);
      setSession(res.session);
      const steps = res.session.goalSteps ?? [];
      setGoalSteps(steps);
      setSurahNumber(res.session.surahNumber);
      setActiveAyah(res.session.ayahFrom || 1);
      setNotes(res.session.notes ?? []);
      setCamOn(res.session.mode === 'VIDEO');
      setHideAyahsForStudent(shouldHideMushafForSteps(steps, res.session.studentGoal));
      setRevealedAyahs([]);
      if (res.session.ayahTo) setAyahTo(res.session.ayahTo);
    } catch {
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, [api, sessionId]);

  useEffect(() => {
    if (user) fetchSession();
  }, [user, fetchSession]);

  useEffect(() => {
    setLoadingAyahs(true);
    loadSurahAyahs(surahNumber)
      .then((list) => {
        setAyahs(list);
        if (list.length > 0 && !session?.ayahTo) setAyahTo(list.length);
      })
      .finally(() => setLoadingAyahs(false));
  }, [surahNumber, session?.ayahTo]);

  useEffect(() => {
    if (session?.status !== 'ACTIVE') return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [session?.status]);

  // Socket room + WebRTC signaling
  useEffect(() => {
    if (!socket || !sessionId || !user) return;

    socket.emit('session:join', { sessionId });

    const onSessionUpdated = ({ session: updated }: { session: SessionDTO }) => {
      if (updated.id === sessionId) {
        setSession(updated);
        if (updated.goalSteps) {
          setGoalSteps(updated.goalSteps);
        }
        if (updated.status === 'COMPLETED' && user.id === updated.studentId) {
          setShowEndModal(true);
        }
      }
    };

    const onMushafSync = (state: MushafSyncState) => {
      if (state.sessionId === sessionId) {
        setSurahNumber(state.surahNumber);
        setActiveAyah(state.activeAyah);
        if (state.hideAyahsForStudent !== undefined) {
          const prevHidden = hideAyahsRef.current;
          setHideAyahsForStudent(state.hideAyahsForStudent);
          if (prevHidden !== state.hideAyahsForStudent) {
            announce(
              state.hideAyahsForStudent
                ? locale === 'ar'
                  ? 'تم الانتقال إلى وضع التسميع الغيبي وإخفاء الآيات'
                  : 'Switched to blind Hifz mode, verses are now hidden'
                : locale === 'ar'
                  ? 'تم الانتقال إلى وضع القراءة وإظهار الآيات'
                  : 'Switched to reading mode, verses are now visible',
              'assertive',
            );
          }
        }
        if (state.revealedAyahs !== undefined) {
          setRevealedAyahs(state.revealedAyahs);
        }
      }
    };

    const onNoteAdded = ({ note }: { sessionId: string; note: SessionNoteDTO }) => {
      setNotes((prev) => (prev.some((n) => n.id === note.id) ? prev : [...prev, note]));
      const meta = getNoteCategoryMeta(note.category);
      announce(
        locale === 'ar'
          ? `ملاحظة ${meta.ar} جديدة على الآية ${note.ayahNumber}: ${note.text}`
          : `New ${meta.en} note on Ayah ${note.ayahNumber}: ${note.text}`,
        'polite',
      );
    };

    const onNoteUpdated = ({ note }: { sessionId: string; note: SessionNoteDTO }) => {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)));
    };

    const onNoteDeleted = ({ noteId }: { sessionId: string; noteId: string }) => {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setEditingNoteId((curr) => (curr === noteId ? null : curr));
    };

    const onChatMessage = (msg: SessionChatMessage) => {
      setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      if (msg.senderId !== user.id) {
        announce(
          locale === 'ar'
            ? `رسالة جديدة من ${msg.senderName}: ${msg.text}`
            : `New message from ${msg.senderName}: ${msg.text}`,
          'polite',
        );
      }
    };

    const ensurePeerConnection = () => {
      if (pcRef.current) return pcRef.current;
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('webrtc:ice-candidate', { sessionId, candidate: e.candidate });
        }
      };

      pc.ontrack = (e) => {
        if (remoteVideoRef.current && e.streams[0]) {
          remoteVideoRef.current.srcObject = e.streams[0];
          setMediaStatus('connected');
        }
      };

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      pcRef.current = pc;
      return pc;
    };

    const onWebRTCReady = async () => {
      try {
        const pc = ensurePeerConnection();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:offer', { sessionId, sdp: offer });
      } catch {
        // Fallback audio UI remains active
      }
    };

    const onWebRTCOffer = async ({ sdp }: { sdp: RTCSessionDescriptionInit }) => {
      try {
        const pc = ensurePeerConnection();
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', { sessionId, sdp: answer });
        setMediaStatus('connected');
      } catch {
        // Ignore if no media device
      }
    };

    const onWebRTCAnswer = async ({ sdp }: { sdp: RTCSessionDescriptionInit }) => {
      try {
        if (pcRef.current) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
          setMediaStatus('connected');
        }
      } catch {
        // Ignore
      }
    };

    const onIceCandidate = async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      try {
        if (pcRef.current && candidate) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch {
        // Ignore
      }
    };

    socket.on('session:updated', onSessionUpdated);
    socket.on('mushaf:sync', onMushafSync);
    socket.on('note:added', onNoteAdded);
    socket.on('note:updated', onNoteUpdated);
    socket.on('note:deleted', onNoteDeleted);
    socket.on('chat:message', onChatMessage);
    socket.on('webrtc:ready', onWebRTCReady);
    socket.on('webrtc:offer', onWebRTCOffer);
    socket.on('webrtc:answer', onWebRTCAnswer);
    socket.on('webrtc:ice-candidate', onIceCandidate);

    return () => {
      socket.emit('session:leave', { sessionId });
      socket.off('session:updated', onSessionUpdated);
      socket.off('mushaf:sync', onMushafSync);
      socket.off('note:added', onNoteAdded);
      socket.off('note:updated', onNoteUpdated);
      socket.off('note:deleted', onNoteDeleted);
      socket.off('chat:message', onChatMessage);
      socket.off('webrtc:ready', onWebRTCReady);
      socket.off('webrtc:offer', onWebRTCOffer);
      socket.off('webrtc:answer', onWebRTCAnswer);
      socket.off('webrtc:ice-candidate', onIceCandidate);
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, [socket, sessionId, user]);

  useEffect(() => {
    if (session?.status !== 'ACTIVE') return;
    let cancelled = false;

    async function startMedia() {
      // Request LiveKit Cloud production media token first (falls back cleanly to WebRTC P2P when keys aren't configured)
      try {
        const tokenRes = await api.getSessionMediaToken(sessionId);
        if (!cancelled) {
          setMediaEngine(tokenRes.provider);
        }
      } catch {
        if (!cancelled) setMediaEngine('webrtc-p2p');
      }

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setMediaStatus('fallback');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: session?.mode === 'VIDEO',
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        setMediaStatus('ready');
        socket?.emit('webrtc:ready', { sessionId });
      } catch {
        setMediaStatus('fallback');
      }
    }

    startMedia();

    return () => {
      cancelled = true;
      localStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    };
  }, [session?.status, session?.mode, sessionId, socket]);

  const toggleMic = useCallback(() => {
    const next = !micOnRef.current;
    micOnRef.current = next;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((tr) => {
      tr.enabled = next;
    });
    const msg = next
      ? locale === 'ar'
        ? 'تم تفعيل الميكروفون'
        : 'Microphone unmuted'
      : locale === 'ar'
        ? 'تم كتم الميكروفون'
        : 'Microphone muted';
    setLiveStatusHint(msg);
    announce(msg, 'polite');
  }, [announce, locale]);

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    localStreamRef.current?.getVideoTracks().forEach((tr) => {
      tr.enabled = next;
    });
    announceSession(
      next
        ? locale === 'ar'
          ? 'تم تشغيل الكاميرا'
          : 'Camera turned on'
        : locale === 'ar'
          ? 'تم إغلاق الكاميرا'
          : 'Camera turned off',
      'polite',
    );
  };

  // Keyboard shortcuts for blind Teachers & Students: Alt+M (Mic), Alt+N (Notes/Chat), Alt+Up/Down (Ayahs), Esc (Modal)
  const [liveStatusHint, setLiveStatusHint] = useState<string>('');

  const announceSession = useCallback(
    (msg: string, politeness: 'polite' | 'assertive' = 'polite') => {
      setLiveStatusHint(msg);
      announce(msg, politeness);
    },
    [announce],
  );
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showEndModal) {
        setShowEndModal(false);
        return;
      }
      if (!e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'm') {
        e.preventDefault();
        toggleMic();
      } else if (key === 'n') {
        e.preventDefault();
        if (user?.id === session?.teacherId) {
          setSideTab('notes');
          setTimeout(() => noteInputRef.current?.focus(), 50);
        } else {
          setSideTab('chat');
          setTimeout(() => chatInputRef.current?.focus(), 50);
        }
      } else if (
        (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
        user?.id === session?.teacherId &&
        ayahs.length > 0
      ) {
        e.preventDefault();
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const nextNum = Math.max(1, Math.min(ayahs.length, activeAyah + delta));
        const target = ayahs.find((a) => a.numberInSurah === nextNum);
        setActiveAyah(nextNum);
        socket?.emit('mushaf:sync', {
          sessionId,
          surahNumber,
          activeAyah: nextNum,
          hideAyahsForStudent,
          revealedAyahs,
        } satisfies MushafSyncState);
        if (target) {
          announce(
            locale === 'ar'
              ? `الآية ${target.numberInSurah}: ${target.text}`
              : `Ayah ${target.numberInSurah}: ${target.text}`,
            'polite',
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showEndModal,
    toggleMic,
    user?.id,
    session?.teacherId,
    ayahs,
    activeAyah,
    socket,
    sessionId,
    surahNumber,
    hideAyahsForStudent,
    revealedAyahs,
    announce,
    locale,
  ]);

  const syncMushaf = (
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

  const toggleTeacherHideForStudent = () => {
    const nextHide = !hideAyahsForStudent;
    const nextRevealed = nextHide ? [] : revealedAyahs;
    syncMushaf(surahNumber, activeAyah, nextHide, nextRevealed);
  };

  const toggleTeacherRevealAyah = (ayahNum: number) => {
    const exists = revealedAyahs.includes(ayahNum);
    const nextRevealed = exists
      ? revealedAyahs.filter((a) => a !== ayahNum)
      : [...revealedAyahs, ayahNum];
    syncMushaf(surahNumber, activeAyah, hideAyahsForStudent, nextRevealed);
  };

  const handleToggleGoalStep = async (stepIndex: number) => {
    if (!session || updatingGoal) return;
    const nextSteps = goalSteps.map((step, idx) =>
      idx === stepIndex ? { ...step, completed: !step.completed } : step,
    );
    setUpdatingGoal(true);
    setGoalSteps(nextSteps);
    try {
      const res = await api.updateSessionGoals(session.id, nextSteps);
      setSession(res.session);
      setGoalSteps(res.session.goalSteps);
      setHideAyahsForStudent(res.hideAyahsForStudent);
      setRevealedAyahs([]);
      const nextActive = getActiveGoalStep(res.session.goalSteps);
      announce(
        nextActive
          ? locale === 'ar'
            ? `تم تحديث الهدف. الهدف الحالي الآن: ${nextActive.labelAr} — ${res.hideAyahsForStudent ? 'وضع التسميع الغيبي وإخفاء الآيات للطالب' : 'وضع القراءة وإظهار الآيات للطالب'}`
            : `Goal updated. Active goal: ${nextActive.labelEn} — ${res.hideAyahsForStudent ? 'Blind Hifz mode' : 'Reading mode'}`
          : locale === 'ar'
            ? 'تم إتمام جميع أهداف الجلسة بنجاح'
            : 'All session goals completed',
        'assertive',
      );
    } finally {
      setUpdatingGoal(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent, targetAyahNumber = activeAyah) => {
    e.preventDefault();
    if (!noteText.trim() || !session) return;
    setSavingNote(true);
    try {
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
        'polite',
      );
    } finally {
      setSavingNote(false);
    }
  };

  const startEditingNote = (note: SessionNoteDTO, scope: 'inline' | 'sidebar') => {
    setEditingNoteId(note.id);
    setEditingNoteScope(scope);
    setEditingNoteText(note.text);
    setEditingNoteCategory(note.category);
  };

  const cancelEditingNote = () => {
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const handleSaveNoteEdit = async (e: React.FormEvent, noteId: string) => {
    e.preventDefault();
    if (!session || !editingNoteText.trim() || updatingNote) return;
    setUpdatingNote(true);
    try {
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
        'polite',
      );
    } finally {
      setUpdatingNote(false);
    }
  };

  const handleDeleteNote = async (note: SessionNoteDTO) => {
    if (!session || deletingNoteId) return;
    setDeletingNoteId(note.id);
    try {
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
        'polite',
      );
    } finally {
      setDeletingNoteId(null);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || !user || !socket) return;
    socket.emit('chat:message', {
      sessionId,
      senderId: user.id,
      senderName: user.name,
      text: chatText.trim(),
    });
    setChatText('');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || submittingReport) return;
    setSubmittingReport(true);
    try {
      await api.reportSessionIssue(session.id, {
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setShowReportModal(false);
      setReportDetails('');
      const msg =
        locale === 'ar'
          ? 'تم إرسال بلاغك لإدارة الجودة بنجاح، وستتم مراجعته قريباً.'
          : 'Your report has been sent to Quality Assurance for review.';
      setReportSubmittedMsg(msg);
      announce(msg, 'polite');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleTeacherBlockStudent = async () => {
    if (!session || blockingStudent) return;
    const confirmed = window.confirm(
      locale === 'ar'
        ? `هل أنت متأكد من حظر "${peerName}"؟ سيتم إنهاء الجلسة ومنع هذا الطالب من الحجز أو الاتصال بك مجدداً وإبلاغ إدارة الجودة.`
        : `Block "${peerName}"? This will end the session, prevent future bookings with you, and notify Quality Assurance.`,
    );
    if (!confirmed) return;
    setBlockingStudent(true);
    try {
      await api.blockStudentFromSession(session.id);
      announce(
        locale === 'ar' ? 'تم حظر الطالب وإبلاغ إدارة الجودة' : 'Student blocked and QA notified',
        'assertive',
      );
      router.push('/teacher');
    } finally {
      setBlockingStudent(false);
    }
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

  const handleTeacherCompleteSession = async () => {
    if (!session) return;
    const tajweedErrors = (Object.entries(tajweedCounts) as Array<[TajweedRuleCode, number]>)
      .filter(([, count]) => count > 0)
      .map(([ruleCode, count]) => ({ ruleCode, count }));

    await api.completeSession(session.id, {
      surahNumber,
      ayahFrom: session.ayahFrom || 1,
      ayahTo,
      teacherSummary: teacherSummary.trim() || undefined,
      nextHomework: nextHomework.trim() || undefined,
      tajweedErrors,
    });
    try {
      window.sessionStorage.removeItem(`recitly_live_card_${session.id}`);
    } catch {
      // ignore storage errors
    }
    setShowEndModal(false);
    router.push('/teacher');
  };

  const handleStudentFinishAndReview = async (skipReview = false) => {
    if (!session) return;
    setSubmittingReview(true);
    try {
      if (session.status !== 'COMPLETED') {
        await api.completeSession(session.id, {
          surahNumber,
          ayahFrom: session.ayahFrom || 1,
          ayahTo: session.ayahTo ?? activeAyah,
        });
      }
      if (!skipReview) {
        await api.submitReview(session.id, {
          rating: studentRating,
          comment: studentReviewComment.trim(),
        });
      }
      setShowEndModal(false);
      router.push('/dashboard');
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-stone-500">
        {locale === 'ar' ? 'جاري تجهيز غرفة التسميع...' : 'Preparing live recitation room...'}
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-emerald-950">
          {locale === 'ar' ? 'الجلسة غير متاحة' : 'Session not found'}
        </p>
      </div>
    );
  }

  const surah = getSurahMeta(surahNumber);
  const isTeacher = user?.id === session.teacherId;
  const peerName = isTeacher ? session.student?.name : session.teacher?.name;
  const teacherHasIjazah = Boolean(session.teacher?.teacherProfile?.hasIjazah);
  const activeGoal = getActiveGoalStep(goalSteps);
  const sessionAccess = getSessionAccessState(session, nowMs);
  const totalTajweedTracked = Object.values(tajweedCounts).reduce((sum, n) => sum + (n ?? 0), 0);
  const hasLiveDraft =
    totalTajweedTracked > 0 || teacherSummary.trim().length > 0 || nextHomework.trim().length > 0;

  // Room Time-Gating: Scheduled sessions are locked until 5 minutes before scheduledAt
  if (
    session.status === 'SCHEDULED' &&
    !sessionAccess.canJoin &&
    sessionAccess.reason === 'TOO_EARLY'
  ) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
        <div
          aria-hidden="true"
          className="flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-400/60 bg-amber-50 text-amber-800 shadow-sm"
        >
          <Lock className="h-9 w-9" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-emerald-950">
          {locale === 'ar' ? 'لم يحن وقت الجلسة بعد' : "It's not lesson time yet"}
        </h1>
        <p className="mt-2 text-sm font-semibold text-emerald-900">
          {peerName} — {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
        </p>

        {session.scheduledAt && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-parchment-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-950 shadow-sm">
            <Clock aria-hidden="true" className="h-4 w-4 text-emerald-800" />
            <span>
              {new Date(session.scheduledAt).toLocaleString(
                locale === 'ar' ? 'ar-SA' : 'en-US',
                { dateStyle: 'full', timeStyle: 'short' },
              )}
            </span>
          </div>
        )}

        <div
          role="status"
          aria-live="polite"
          className="mt-4 rounded-2xl border border-amber-400/60 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-950"
        >
          {locale === 'ar'
            ? `المتبقي حتى وقت الجلسة: ${formatMinutesRemaining(sessionAccess.minutesUntilOpen, 'ar')}`
            : `Time until lesson: ${formatMinutesRemaining(sessionAccess.minutesUntilOpen, 'en')}`}
        </div>

        <p className="mt-3 max-w-md text-xs leading-relaxed text-stone-700">
          {locale === 'ar'
            ? 'الغرفة غير متاحة قبل موعد الدرس. تفتح الغرفة تلقائياً قبل وقت الجلسة بـ 5 دقائق.'
            : 'The lesson room is closed until lesson time. It opens automatically 5 minutes before the lesson starts.'}
        </p>

        <button
          type="button"
          onClick={() => router.push(isTeacher ? '/teacher' : '/dashboard')}
          className="mt-6 min-h-[46px] rounded-2xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
        >
          {isTeacher
            ? locale === 'ar'
              ? 'العودة إلى لوحة المعلم'
              : 'Back to Teacher Hub'
            : locale === 'ar'
              ? 'العودة إلى جلساتي'
              : 'Back to My Sessions'}
        </button>
      </div>
    );
  }

  // Ringing / Waiting state for instant call
  if (session.status === 'RINGING') {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-800 text-gold-400 shadow-xl animate-pulse">
          <BookOpen className="h-10 w-10" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-emerald-950">
          {isTeacher ? t(locale, 'incomingCall') : t(locale, 'ringingTeacher')}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {peerName} — {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
        </p>
        <p className="mt-1 text-xs text-stone-500">{t(locale, 'waitingForTeacher')}</p>

        <div className="mt-8 flex items-center gap-3">
          {isTeacher ? (
            <button
              onClick={() => api.acceptSession(session.id)}
              className="rounded-2xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-900"
            >
              {t(locale, 'acceptCall')}
            </button>
          ) : (
            <button
              onClick={() => api.startSession(session.id)}
              className="rounded-2xl border border-emerald-800 bg-emerald-50 px-5 py-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              {locale === 'ar' ? 'دخول الغرفة للمعاينة الآن' : 'Enter Room Preview Now'}
            </button>
          )}
          <button
            onClick={async () => {
              await api.cancelSession(session.id);
              router.push('/teachers');
            }}
            className="rounded-2xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700"
          >
            {t(locale, 'cancelCall')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      {/* Top Session Bar — distinctly labeled for Student vs Teacher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-950 px-5 py-3.5 text-white shadow-md">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-green-400 animate-pulse" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  isTeacher
                    ? 'bg-gold-500 text-emerald-950'
                    : 'bg-emerald-700/80 text-emerald-100'
                }`}
              >
                <GraduationCap className="h-3 w-3" />
                {isTeacher
                  ? locale === 'ar'
                    ? 'واجهة المعلم'
                    : 'Teacher View'
                  : locale === 'ar'
                    ? 'واجهة الطالب'
                    : 'Student View'}
              </span>
              <h1 className="text-sm font-bold sm:text-base">
                {isTeacher
                  ? locale === 'ar'
                    ? `تسميع: ${peerName}`
                    : `Student: ${peerName}`
                  : locale === 'ar'
                    ? `مع ${peerName}`
                    : `With ${peerName}`}
              </h1>
              {!isTeacher && teacherHasIjazah && (
                <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-gold-400 sm:inline-flex">
                  <Award className="h-3 w-3" />
                  {t(locale, 'ijazahCertified')}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-white/75">
              {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
              {session.ayahTo ? ` (${session.ayahFrom}–${session.ayahTo})` : ''} •{' '}
              {session.durationMinutes} {t(locale, 'minutes')} •{' '}
              {session.mode === 'AUDIO' ? t(locale, 'audioOnly') : t(locale, 'videoCall')}
              {session.isFreeTrial
                ? locale === 'ar'
                  ? ' • 🎁 جلسة تجريبية مجانية'
                  : ' • 🎁 Free Trial'
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-bold text-gold-400">
            {formatTimer(elapsedSeconds)}
          </span>

          {session.status === 'SCHEDULED' && (
            <button
              onClick={() => api.startSession(session.id)}
              className="rounded-xl bg-green-500 px-3.5 py-2 text-xs font-bold text-emerald-950 hover:bg-green-400"
            >
              {locale === 'ar' ? 'بدء الجلسة' : 'Start Session'}
            </button>
          )}

          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={!micOn}
            aria-label={
              micOn
                ? locale === 'ar'
                  ? 'كتم الميكروفون (Alt+M)'
                  : 'Mute microphone (Alt+M)'
                : locale === 'ar'
                  ? 'إلغاء كتم الميكروفون (Alt+M)'
                  : 'Unmute microphone (Alt+M)'
            }
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2.5 transition ${
              micOn ? 'bg-white/15 hover:bg-white/25' : 'bg-red-600 text-white'
            }`}
          >
            {micOn ? (
              <Mic aria-hidden="true" className="h-4 w-4" />
            ) : (
              <MicOff aria-hidden="true" className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleCam}
            aria-pressed={camOn}
            aria-label={
              camOn
                ? locale === 'ar'
                  ? 'إيقاف الكاميرا'
                  : 'Turn camera off'
                : locale === 'ar'
                  ? 'تشغيل الكاميرا'
                  : 'Turn camera on'
            }
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2.5 transition ${
              camOn ? 'bg-white/15 hover:bg-white/25' : 'bg-white/10 text-white/80'
            }`}
          >
            {camOn ? (
              <Video aria-hidden="true" className="h-4 w-4" />
            ) : (
              <VideoOff aria-hidden="true" className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            aria-label={locale === 'ar' ? 'الإبلاغ عن مشكلة في الجلسة' : 'Report a session issue'}
            title={locale === 'ar' ? 'إبلاغ عن مشكلة' : 'Report Issue'}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/35"
          >
            <Flag aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">
              {locale === 'ar' ? 'إبلاغ' : 'Report'}
            </span>
          </button>

          {isTeacher && (
            <button
              type="button"
              disabled={blockingStudent}
              onClick={handleTeacherBlockStudent}
              aria-label={locale === 'ar' ? 'حظر الطالب فوراً' : 'Block student'}
              title={locale === 'ar' ? 'حظر الطالب وإبلاغ الإدارة' : 'Block student & notify QA'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-900/60 px-3 py-2 text-xs font-bold text-red-100 transition hover:bg-red-800 disabled:opacity-50"
            >
              <Ban aria-hidden="true" className="h-4 w-4" />
              <span className="hidden md:inline">
                {locale === 'ar' ? 'حظر' : 'Block'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowEndModal(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            <PhoneOff aria-hidden="true" className="h-4 w-4" />
            {isTeacher
              ? t(locale, 'endSession')
              : locale === 'ar'
                ? 'مغادرة الجلسة'
                : 'Leave Session'}
          </button>
        </div>
      </div>

      {/* Accessible Keyboard Shortcuts Bar for Screen Reader & Keyboard Users */}
      <div
        role="note"
        aria-label={locale === 'ar' ? 'اختصارات لوحة المفاتيح للوصولية' : 'Accessibility Keyboard Shortcuts'}
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-parchment-300 bg-white/80 px-4 py-2 text-[11px] font-medium text-stone-700"
      >
        <span className="font-bold text-emerald-900">
          {locale === 'ar' ? 'أزرار سريعة:' : 'Quick Keys:'}
        </span>
        <span>
          <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-mono text-[10px]">Alt+M</kbd>{' '}
          {locale === 'ar' ? 'كتم أو فتح الصوت' : 'Mute / Unmute'}
        </span>
        <span>
          <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-mono text-[10px]">Alt+N</kbd>{' '}
          {isTeacher
            ? locale === 'ar'
              ? 'كتابة ملاحظة'
              : 'Write a Note'
            : locale === 'ar'
              ? 'الذهاب للدردشة'
              : 'Go to Chat'}
        </span>
        {isTeacher && (
          <span>
            <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-mono text-[10px]">
              Alt+↑/↓
            </kbd>{' '}
            {locale === 'ar' ? 'الآية السابقة أو التالية' : 'Previous / Next Ayah'}
          </span>
        )}
        <span
          id="session-live-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="ms-auto font-bold text-emerald-800"
        >
          {liveStatusHint}
        </span>
      </div>

      {/* QA Notice & Report Confirmation */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-800/15 bg-emerald-50/70 px-4 py-2 text-[11px] font-medium text-emerald-950">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-800" />
          {locale === 'ar'
            ? 'لضبط الجودة وتحسين التجربة: تتابع المنصة جودة الجلسات والالتزام بالمواعيد والملاحظات.'
            : 'Quality Assurance: The platform monitors session quality, punctuality, and teacher feedback.'}
        </span>
        {reportSubmittedMsg && (
          <span
            role="status"
            className="rounded-full bg-emerald-800 px-3 py-0.5 text-[11px] font-bold text-white"
          >
            ✓ {reportSubmittedMsg}
          </span>
        )}
      </div>

      {/* Main Split Workspace: Mushaf (Left/Center) + Video/Audio & Role-specific Sidebar */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Synchronized Mushaf Panel */}
        <div className="rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-parchment-200 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold-500" />
              <h2 className="text-sm font-bold text-emerald-950">
                {isTeacher
                  ? locale === 'ar'
                    ? 'المصحف التفاعلي (تحكم المعلم)'
                    : 'Interactive Mushaf (Teacher Control)'
                  : locale === 'ar'
                    ? 'مصحف التسميع المتزامن'
                    : 'Live Recitation Mushaf'}
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                {t(locale, 'ayah')} {activeAyah}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isTeacher ? (
                <>
                  {/* ONLY Teacher can show/hide Ayahs for the student */}
                  <button
                    type="button"
                    onClick={toggleTeacherHideForStudent}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      hideAyahsForStudent
                        ? 'border-gold-500 bg-gold-50 text-emerald-950 hover:bg-gold-400/30'
                        : 'border-emerald-800 bg-emerald-800 text-white hover:bg-emerald-900'
                    }`}
                  >
                    {hideAyahsForStudent ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-800" />
                        {locale === 'ar'
                          ? 'إظهار الآيات للطالب'
                          : 'Reveal Ayahs to Student'}
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        {locale === 'ar'
                          ? 'إخفاء الآيات للطالب (تسميع غيبي)'
                          : 'Hide Ayahs for Student (Hifz)'}
                      </>
                    )}
                  </button>

                  <select
                    value={surahNumber}
                    onChange={(e) => syncMushaf(Number(e.target.value), 1, hideAyahsForStudent, [])}
                    className="rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-1.5 text-xs font-semibold text-emerald-950"
                  >
                    {SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.nameAr} — {s.nameEn}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                /* Student sees read-only status badge — cannot reveal Ayahs */
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                    hideAyahsForStudent
                      ? 'border-gold-400/60 bg-gold-50 text-gold-600'
                      : 'border-emerald-800/20 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {hideAyahsForStudent ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      {activeGoal
                        ? locale === 'ar'
                          ? `${activeGoal.labelAr} • وضع التسميع الغيبي`
                          : `${activeGoal.labelEn} • Blind Hifz Mode`
                        : locale === 'ar'
                          ? 'وضع التسميع الغيبي (تلقائي حسب هدفك)'
                          : 'Blind Hifz Mode (Set by Goal)'}
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      {activeGoal
                        ? locale === 'ar'
                          ? `${activeGoal.labelAr} • وضع القراءة`
                          : `${activeGoal.labelEn} • Reading Mode`
                        : locale === 'ar'
                          ? 'وضع القراءة (تلقائي حسب هدفك)'
                          : 'Reading Mode (Set by Goal)'}
                    </>
                  )}
                </span>
              )}
            </div>
          </div>

          <p className="mt-3 text-xs text-stone-700">
            {isTeacher
              ? hideAyahsForStudent
                ? locale === 'ar'
                  ? 'الآيات مخفية الآن عن الطالب ليسمّع من حفظه. يمكنك إظهار آية واحدة أو إظهار المصحف كله في أي وقت.'
                  : 'Ayahs are hidden so the student can recite from memory. You can show one Ayah or all Ayahs anytime.'
                : locale === 'ar'
                  ? 'الآيات ظاهرة الآن للطالب. اضغط على أي آية لتحديدها وكتابة ملاحظة عليها.'
                  : 'Ayahs are visible to the student. Click any Ayah to highlight it and add a tip.'
              : hideAyahsForStudent
                ? locale === 'ar'
                  ? 'الآيات مخفية الآن لتسمّع من حفظك. المعلم فقط يمكنه إظهار آية لك إذا احتجت مساعدة.'
                  : 'Ayahs are hidden so you can recite from memory. Only your teacher can show a hint if you need help.'
                : locale === 'ar'
                  ? 'اقرأ بهدوء، وستظهر ملاحظات معلمك والآية الحالية هنا مباشرة.'
                  : 'Read calmly. Your teacher’s tips and current Ayah will show right here.'}
          </p>

          <div
            dir="rtl"
            className="mt-4 max-h-[540px] overflow-y-auto rounded-2xl border border-parchment-200 bg-parchment-50 p-5"
          >
            <div className="mb-4 text-center">
              <span className="inline-block rounded-full border border-gold-400/50 bg-gold-50 px-5 py-1.5 font-quran text-xl font-bold text-emerald-950">
                سورة {surah.nameAr}
              </span>
            </div>

            {loadingAyahs ? (
              <div className="py-16 text-center text-sm text-stone-400">...</div>
            ) : ayahs.length > 0 ? (
              <div className="space-y-3">
                {ayahs.map((ayah) => {
                  const isSelected = ayah.numberInSurah === activeAyah;
                  const isRevealedHint = revealedAyahs.includes(ayah.numberInSurah);
                  const isHiddenForStudent =
                    !isTeacher && hideAyahsForStudent && !isRevealedHint;
                  const isInTargetRange =
                    Boolean(session.ayahTo) &&
                    ayah.numberInSurah >= session.ayahFrom &&
                    ayah.numberInSurah <= (session.ayahTo ?? 0);
                  const ayahNotes = notes.filter(
                    (n) => n.surahNumber === surahNumber && n.ayahNumber === ayah.numberInSurah,
                  );

                  return (
                    <div
                      key={ayah.numberInSurah}
                      className={`block w-full rounded-2xl border px-4 py-3 text-right transition ${
                        isSelected
                          ? 'border-emerald-700 bg-emerald-50/90 shadow-sm ring-2 ring-emerald-700/20'
                          : isInTargetRange
                            ? 'border-gold-400/40 bg-white'
                            : 'border-transparent bg-white/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        {isHiddenForStudent ? (
                          <div className="flex flex-1 items-center justify-between py-1.5">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gold-50 font-sans text-xs font-bold text-gold-600">
                                {ayah.numberInSurah}
                              </span>
                              <span className="font-sans text-xs font-medium text-stone-600">
                                {locale === 'ar'
                                  ? 'آية مخفية للتسميع الغيبي •••'
                                  : 'Hidden for Hifz recitation •••'}
                              </span>
                            </div>
                            <span className="rounded-full bg-parchment-200 px-2.5 py-0.5 font-sans text-[10px] font-semibold text-stone-700">
                              {locale === 'ar' ? 'يظهرها المعلم فقط' : 'Teacher reveals only'}
                            </span>
                          </div>
                        ) : isTeacher ? (
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-current={isSelected ? 'true' : undefined}
                            aria-label={
                              locale === 'ar'
                                ? `الآية ${ayah.numberInSurah}: ${ayah.text} — اضغط لكتابة ملاحظة`
                                : `Ayah ${ayah.numberInSurah}: ${ayah.text} — click to write a note`
                            }
                            onClick={() => {
                              syncMushaf(surahNumber, ayah.numberInSurah);
                              announce(
                                locale === 'ar'
                                  ? `تم تحديد الآية ${ayah.numberInSurah}. يمكنك كتابة ملاحظة تحتها الآن.`
                                  : `Selected Ayah ${ayah.numberInSurah}. You can write a note underneath.`,
                              );
                            }}
                            className="quran-text flex-1 cursor-pointer rounded-xl text-right text-2xl text-emerald-950 transition hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-800"
                          >
                            {ayah.text}{' '}
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gold-50 font-sans text-xs font-bold text-gold-600">
                              {ayah.numberInSurah}
                            </span>
                          </button>
                        ) : (
                          <p className="quran-text flex-1 text-2xl text-emerald-950">
                            {ayah.text}{' '}
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gold-50 font-sans text-xs font-bold text-gold-600">
                              {ayah.numberInSurah}
                            </span>
                          </p>
                        )}

                        {/* Teacher-only per-Ayah Hint reveal button when Hifz mode is active */}
                        {isTeacher && hideAyahsForStudent && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTeacherRevealAyah(ayah.numberInSurah);
                            }}
                            className={`shrink-0 rounded-full px-2.5 py-1 font-sans text-[11px] font-bold transition ${
                              isRevealedHint
                                ? 'bg-emerald-800 text-white'
                                : 'border border-parchment-300 bg-parchment-50 text-emerald-900 hover:bg-emerald-50'
                            }`}
                          >
                            {isRevealedHint
                              ? locale === 'ar'
                                ? 'إخفاء التلميح'
                                : 'Hide Hint'
                              : locale === 'ar'
                                ? 'إظهار للطالب'
                                : 'Show Hint'}
                          </button>
                        )}
                      </div>

                      {!isTeacher && hideAyahsForStudent && isRevealedHint && (
                        <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 font-sans text-[10px] font-bold text-emerald-800">
                          {locale === 'ar' ? 'تلميح مُظهَر من المعلم' : 'Hint revealed by teacher'}
                        </span>
                      )}

                      {ayahNotes.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 font-sans">
                          {ayahNotes.map((n) => {
                            const meta = getNoteCategoryMeta(n.category);
                            const isEditingThis =
                              isTeacher && editingNoteId === n.id && editingNoteScope === 'inline';

                            if (isEditingThis) {
                              return (
                                <form
                                  key={n.id}
                                  dir={locale === 'ar' ? 'rtl' : 'ltr'}
                                  onSubmit={(e) => handleSaveNoteEdit(e, n.id)}
                                  className="rounded-xl border border-emerald-700/40 bg-white p-2.5 shadow-sm"
                                >
                                  <div className="flex flex-wrap items-center gap-1">
                                    {NOTE_CATEGORIES.map((cat) => (
                                      <button
                                        key={cat.code}
                                        type="button"
                                        aria-pressed={editingNoteCategory === cat.code}
                                        onClick={() => setEditingNoteCategory(cat.code)}
                                        className={`min-h-[30px] rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                                          editingNoteCategory === cat.code
                                            ? 'ring-2 ring-emerald-800'
                                            : 'opacity-70 hover:opacity-100'
                                        }`}
                                        style={{ backgroundColor: cat.bg, color: cat.color }}
                                      >
                                        {cat[locale]}
                                      </button>
                                    ))}
                                  </div>
                                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <label htmlFor={`edit-inline-note-${n.id}`} className="sr-only">
                                      {locale === 'ar' ? 'تعديل نص الملاحظة' : 'Edit note text'}
                                    </label>
                                    <input
                                      id={`edit-inline-note-${n.id}`}
                                      value={editingNoteText}
                                      onChange={(e) => setEditingNoteText(e.target.value)}
                                      className="min-h-[38px] flex-1 rounded-lg border border-parchment-300 bg-parchment-50 px-2.5 py-1.5 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
                                    />
                                    <button
                                      type="submit"
                                      disabled={updatingNote || !editingNoteText.trim()}
                                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
                                    >
                                      <Check aria-hidden="true" className="h-3.5 w-3.5" />
                                      {locale === 'ar' ? 'حفظ' : 'Save'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={cancelEditingNote}
                                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-parchment-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-parchment-100"
                                    >
                                      <X aria-hidden="true" className="h-3.5 w-3.5" />
                                      {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                                    </button>
                                  </div>
                                </form>
                              );
                            }

                            return (
                              <div
                                key={n.id}
                                className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold me-1.5"
                                style={{ backgroundColor: meta.bg, color: meta.color }}
                              >
                                <span>
                                  {meta[locale]}: {n.text}
                                </span>
                                {isTeacher && (
                                  <span className="inline-flex items-center gap-1 border-s border-current/20 ps-1.5">
                                    <button
                                      type="button"
                                      onClick={() => startEditingNote(n, 'inline')}
                                      aria-label={
                                        locale === 'ar'
                                          ? `تعديل الملاحظة على الآية ${n.ayahNumber}`
                                          : `Edit note on Ayah ${n.ayahNumber}`
                                      }
                                      title={locale === 'ar' ? 'تعديل الملاحظة' : 'Edit note'}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/75 text-emerald-900 transition hover:bg-white"
                                    >
                                      <Pencil aria-hidden="true" className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deletingNoteId === n.id}
                                      onClick={() => handleDeleteNote(n)}
                                      aria-label={
                                        locale === 'ar'
                                          ? `حذف الملاحظة من الآية ${n.ayahNumber}`
                                          : `Delete note on Ayah ${n.ayahNumber}`
                                      }
                                      title={locale === 'ar' ? 'حذف الملاحظة' : 'Delete note'}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/75 text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                                    >
                                      <Trash2 aria-hidden="true" className="h-3 w-3" />
                                    </button>
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Inline Teacher Note Box directly under the clicked/selected Ayah */}
                      {isTeacher && isSelected && (
                        <form
                          dir={locale === 'ar' ? 'rtl' : 'ltr'}
                          onSubmit={(e) => handleAddNote(e, ayah.numberInSurah)}
                          className="mt-3 rounded-2xl border border-emerald-800/25 bg-white p-3.5 font-sans shadow-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                              <NotebookPen aria-hidden="true" className="h-3.5 w-3.5 text-emerald-800" />
                              {locale === 'ar'
                                ? `اكتب ملاحظة على الآية ${ayah.numberInSurah}`
                                : `Write a note on Ayah ${ayah.numberInSurah}`}
                            </span>
                            <div
                              role="group"
                              aria-label={locale === 'ar' ? 'نوع الملاحظة' : 'Note type'}
                              className="flex flex-wrap gap-1"
                            >
                              {NOTE_CATEGORIES.map((cat) => (
                                <button
                                  key={cat.code}
                                  type="button"
                                  aria-pressed={noteCategory === cat.code}
                                  onClick={() => setNoteCategory(cat.code)}
                                  className={`min-h-[34px] rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                                    noteCategory === cat.code
                                      ? 'ring-2 ring-emerald-800'
                                      : 'opacity-75 hover:opacity-100'
                                  }`}
                                  style={{ backgroundColor: cat.bg, color: cat.color }}
                                >
                                  {cat[locale]}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                            <label htmlFor={`inline-note-ayah-${ayah.numberInSurah}`} className="sr-only">
                              {locale === 'ar'
                                ? `اكتب ملاحظة على الآية ${ayah.numberInSurah}`
                                : `Write a note on Ayah ${ayah.numberInSurah}`}
                            </label>
                            <input
                              ref={noteInputRef}
                              id={`inline-note-ayah-${ayah.numberInSurah}`}
                              value={noteText}
                              onChange={(e) => setNoteText(e.target.value)}
                              placeholder={
                                locale === 'ar'
                                  ? `اكتب ملاحظة على الآية ${ayah.numberInSurah}...`
                                  : `Write a note on Ayah ${ayah.numberInSurah}...`
                              }
                              className="min-h-[44px] flex-1 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
                            />
                            <button
                              type="submit"
                              disabled={savingNote || !noteText.trim()}
                              className="min-h-[44px] shrink-0 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
                            >
                              {t(locale, 'saveNote')}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-emerald-950">
                  {locale === 'ar'
                    ? `تتبع الآيات متاح (١ إلى ${surah.ayahCount})`
                    : `Ayah tracker available (1 to ${surah.ayahCount})`}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {Array.from({ length: Math.min(surah.ayahCount, 30) }, (_, i) => i + 1).map(
                    (num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => syncMushaf(surahNumber, num)}
                        className={`h-9 w-9 rounded-full text-xs font-bold ${
                          activeAyah === num
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white border border-parchment-300 text-emerald-950'
                        }`}
                      >
                        {num}
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Audio/Video Stage + Goal Card + Role-specific Notes/Chat */}
        <div className="space-y-4 lg:col-span-4">
          {/* Audio/Video Privacy Stage */}
          <div className="rounded-3xl border border-parchment-300 bg-emerald-950 p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-white/75">
              <span>{peerName}</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                {mediaEngine === 'livekit' ? 'LiveKit HD • ' : ''}
                {mediaStatus === 'connected'
                  ? locale === 'ar'
                    ? 'الصوت متصل'
                    : 'Audio Connected'
                  : mediaStatus === 'ready'
                    ? locale === 'ar'
                      ? 'الصوت جاهز'
                      : 'Audio Ready'
                    : locale === 'ar'
                      ? 'جلسة مباشرة'
                      : 'Live Session'}
              </span>
            </div>

            {camOn ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="aspect-video w-full rounded-xl bg-black/50 object-cover"
                />
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="aspect-video w-full rounded-xl bg-black/40 object-cover"
                />
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-center gap-4 rounded-2xl bg-white/5 py-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700/60 text-xl font-bold text-gold-400 ring-4 ring-emerald-500/20">
                  {peerName?.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold">{peerName}</p>
                  <p className="text-xs text-emerald-300">
                    {micOn
                      ? locale === 'ar'
                        ? 'مكالمة صوتية نشطة (خصوصية كاملة)'
                        : 'Audio-only active (Privacy mode)'
                      : locale === 'ar'
                        ? 'الميكروفون مكتوم'
                        : 'Microphone muted'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Ordered Session Goals Checklist (Teacher checks off -> Auto-switches Mushaf visibility!) */}
          {(goalSteps.length > 0 || session.studentGoal) && (
            <div className="rounded-3xl border border-gold-400/50 bg-gold-50/90 p-4 text-xs shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                  <Target className="h-4 w-4 text-gold-600" />
                  {isTeacher
                    ? locale === 'ar'
                      ? 'أهداف الجلسة بالترتيب (ضع ✓ عند الإتمام)'
                      : 'Ordered Session Goals (Check ✓ when done)'
                    : locale === 'ar'
                      ? 'خطة أهداف الجلسة بالترتيب'
                      : 'Ordered Session Goals'}
                </div>
                {goalSteps.length > 0 && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {goalSteps.filter((g) => g.completed).length}/{goalSteps.length}
                  </span>
                )}
              </div>

              {isTeacher && goalSteps.length > 0 && (
                <p className="mt-1 text-[11px] text-stone-600">
                  {locale === 'ar'
                    ? 'عند وضع ✓ على الهدف الحالي يتم إظهار أو إخفاء الآيات تلقائياً وفقاً للهدف التالي.'
                    : 'Checking ✓ off a goal automatically updates Mushaf visibility for the next goal.'}
                </p>
              )}

              {goalSteps.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  {goalSteps.map((step, idx) => {
                    const isActiveStep = activeGoal?.code === step.code && !step.completed;
                    const RowTag = isTeacher ? 'button' : 'div';
                    return (
                      <RowTag
                        key={`${step.code}-${idx}`}
                        {...(isTeacher
                          ? {
                              type: 'button' as const,
                              role: 'checkbox',
                              'aria-checked': step.completed,
                              'aria-label':
                                locale === 'ar'
                                  ? `${step.labelAr} (${step.requiresHiddenMushaf ? 'إخفاء الآيات' : 'إظهار الآيات'}) — ${step.completed ? 'مكتمل' : 'اضغط لتحديد الإتمام'}`
                                  : `${step.labelEn} — ${step.completed ? 'Completed' : 'Click to mark done'}`,
                              onClick: () => handleToggleGoalStep(idx),
                            }
                          : {})}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start transition ${
                          isTeacher ? 'cursor-pointer hover:border-emerald-700' : ''
                        } ${
                          step.completed
                            ? 'border-emerald-200 bg-emerald-50/70 opacity-85'
                            : isActiveStep
                              ? 'border-emerald-800 bg-white shadow-sm ring-1 ring-emerald-800/20'
                              : 'border-parchment-300 bg-white/70'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold ${
                              step.completed
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : isActiveStep
                                  ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                                  : 'border-stone-400 bg-white text-stone-600'
                            }`}
                          >
                            {step.completed ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
                          </span>
                          <div>
                            <p
                              className={`font-bold ${
                                step.completed
                                  ? 'text-emerald-900/75 line-through'
                                  : 'text-emerald-950'
                              }`}
                            >
                              {locale === 'ar' ? step.labelAr : step.labelEn}
                            </p>
                            {isActiveStep && (
                              <span className="text-[10px] font-bold text-emerald-800">
                                {locale === 'ar' ? '● الهدف الحالي الآن' : '● Active Goal Now'}
                              </span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            step.requiresHiddenMushaf
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {step.requiresHiddenMushaf ? (
                            <>
                              <EyeOff aria-hidden="true" className="h-3 w-3" />
                              {locale === 'ar' ? 'تختفي الآيات هنا' : 'Ayahs hidden'}
                            </>
                          ) : (
                            <>
                              <Eye aria-hidden="true" className="h-3 w-3" />
                              {isTeacher
                                ? locale === 'ar'
                                  ? 'تظهر الآيات هنا'
                                  : 'Ayahs shown'
                                : locale === 'ar'
                                  ? 'الآيات ظاهرة الآن'
                                  : 'Ayahs visible now'}
                            </>
                          )}
                        </span>
                      </RowTag>
                    );
                  })}
                </div>
              )}

              {session.studentGoal && (
                <p className="mt-2.5 border-t border-gold-400/30 pt-2 text-[11px] leading-relaxed text-stone-600">
                  {session.studentGoal}
                </p>
              )}
            </div>
          )}

          {/* Live In-Session Teacher Evaluation Card (Always in front of the teacher so nothing is forgotten) */}
          {isTeacher && (
            <section
              aria-label={
                locale === 'ar'
                  ? 'بطاقة التقييم المباشر أثناء الجلسة'
                  : 'Live In-Session Evaluation Card'
              }
              className="rounded-3xl border border-emerald-800/25 bg-gradient-to-br from-emerald-50/90 via-white to-parchment-50 p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-800 text-white">
                    <Zap aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h2 className="text-xs font-extrabold text-emerald-950">
                      {locale === 'ar'
                        ? 'بطاقة الجلسة المباشرة'
                        : 'Live Session Card'}
                    </h2>
                    <p className="text-[10px] text-stone-600">
                      {locale === 'ar'
                        ? 'رصد فوري أثناء التلاوة — تُحفظ تلقائياً عند الإنهاء'
                        : 'Tap live while listening — auto-fills end report'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {totalTajweedTracked > 0 && (
                    <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      {totalTajweedTracked}{' '}
                      {locale === 'ar' ? 'مرصود' : 'logged'}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-expanded={showLiveCard}
                    onClick={() => setShowLiveCard((prev) => !prev)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-parchment-300 bg-white text-emerald-900 hover:bg-parchment-100"
                    title={
                      showLiveCard
                        ? locale === 'ar'
                          ? 'طي البطاقة'
                          : 'Collapse card'
                        : locale === 'ar'
                          ? 'فتح البطاقة'
                          : 'Expand card'
                    }
                  >
                    {showLiveCard ? (
                      <ChevronUp aria-hidden="true" className="h-4 w-4" />
                    ) : (
                      <ChevronDown aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {showLiveCard && (
                <div className="mt-3 space-y-3">
                  {/* Instant 1-Tap Tajweed Error Counter Pills */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-emerald-900">
                      {locale === 'ar'
                        ? 'أحكام التجويد (نقرة واحدة = +1 خطأ):'
                        : 'Tajweed Rules (1 tap = +1 error):'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TAJWEED_RULES_LIST.map((rule) => {
                        const count = tajweedCounts[rule.code] ?? 0;
                        const active = count > 0;
                        return (
                          <div
                            key={rule.code}
                            className={`inline-flex items-center overflow-hidden rounded-full border text-[11px] font-bold transition ${
                              active
                                ? 'border-emerald-800 bg-emerald-800 text-white shadow-xs'
                                : 'border-parchment-300 bg-white text-emerald-950 hover:border-emerald-700 hover:bg-emerald-50/60'
                            }`}
                          >
                            <button
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleTajweedRule(rule.code, 1)}
                              title={
                                locale === 'ar'
                                  ? `إضافة ملاحظة في ${rule.ar}`
                                  : `Log ${rule.en} mistake`
                              }
                              className="min-h-[32px] px-2.5 py-1"
                            >
                              {rule[locale]}
                              {active ? ` (${count})` : ''}
                            </button>
                            {active && (
                              <button
                                type="button"
                                aria-label={
                                  locale === 'ar'
                                    ? `إنقاص ${rule.ar}`
                                    : `Decrease ${rule.en}`
                                }
                                onClick={() => toggleTajweedRule(rule.code, -1)}
                                className="flex min-h-[32px] items-center justify-center border-s border-white/25 bg-emerald-900 px-2 text-xs font-extrabold hover:bg-emerald-950"
                              >
                                −
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Live Summary & Homework Draft Inputs */}
                  <div className="grid grid-cols-1 gap-2 border-t border-emerald-800/10 pt-2.5">
                    <div>
                      <label
                        htmlFor="live-teacher-summary"
                        className="mb-1 block text-[10px] font-bold text-stone-600"
                      >
                        {locale === 'ar' ? 'ملخص سريع للتلاوة (اختياري)' : 'Quick Recitation Summary (Optional)'}
                      </label>
                      <input
                        id="live-teacher-summary"
                        value={teacherSummary}
                        onChange={(e) => setTeacherSummary(e.target.value)}
                        placeholder={
                          locale === 'ar'
                            ? 'مثال: أداء ممتاز في الحفظ مع التركيز على الغنة...'
                            : 'e.g., Great memorization, focus on Ghunnah...'
                        }
                        className="min-h-[38px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-1.5 text-xs text-emerald-950 focus:border-emerald-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="live-next-homework"
                        className="mb-1 block text-[10px] font-bold text-stone-600"
                      >
                        {locale === 'ar' ? 'الواجب القادم (اختياري)' : 'Next Homework (Optional)'}
                      </label>
                      <input
                        id="live-next-homework"
                        value={nextHomework}
                        onChange={(e) => setNextHomework(e.target.value)}
                        placeholder={
                          locale === 'ar'
                            ? 'مثال: مراجعة سورة الأعلى وتطبيق المد اللازم'
                            : 'e.g., Review Al-Ala and practice Madd Lazim'
                        }
                        className="min-h-[38px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-1.5 text-xs text-emerald-950 focus:border-emerald-700"
                      />
                    </div>
                  </div>

                  {/* Quick Confirm & End Session Shortcut */}
                  <button
                    type="button"
                    onClick={() => setShowEndModal(true)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-900"
                  >
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    {locale === 'ar'
                      ? 'اعتماد البطاقة وإنهاء الجلسة'
                      : 'Review Card & Complete Session'}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Notes & Chat Tabs */}
          <div className="rounded-3xl border border-parchment-300 bg-white p-4 shadow-sm">
            <div
              role="tablist"
              aria-label={locale === 'ar' ? 'الملاحظات والمحادثة' : 'Notes and Chat'}
              className="grid grid-cols-2 rounded-xl bg-parchment-200 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'notes'}
                onClick={() => setSideTab('notes')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  sideTab === 'notes' ? 'bg-white text-emerald-950 shadow-sm' : 'text-stone-700'
                }`}
              >
                <NotebookPen aria-hidden="true" className="h-3.5 w-3.5" />
                {isTeacher
                  ? locale === 'ar'
                    ? `تدوين الملاحظات (${notes.length})`
                    : `Pin Notes (${notes.length})`
                  : locale === 'ar'
                    ? `ملاحظات المعلم (${notes.length})`
                    : `Teacher Feedback (${notes.length})`}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'chat'}
                onClick={() => setSideTab('chat')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  sideTab === 'chat' ? 'bg-white text-emerald-950 shadow-sm' : 'text-stone-700'
                }`}
              >
                <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                {t(locale, 'liveChat')}
              </button>
            </div>

            {sideTab === 'notes' ? (
              <div className="mt-3">
                {/* Inline note composer now lives directly under each clicked Ayah in the Mushaf */}
                {isTeacher ? (
                  <div className="rounded-2xl border border-emerald-800/20 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                    <p className="font-bold">
                      {locale === 'ar'
                        ? `الملاحظة المباشرة على الآية (${surah.nameAr} : ${activeAyah})`
                        : `Direct note on Ayah (${surah.nameEn} : ${activeAyah})`}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-stone-700">
                      {locale === 'ar'
                        ? 'اضغط على أي آية في المصحف ليظهر صندوق كتابة الملاحظة تحتها مباشرة. وتُحفظ كل ملاحظاتك هنا للطالب.'
                        : 'Click any Ayah in the Mushaf to open the note box right underneath it. All saved notes appear here.'}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-emerald-800/15 bg-emerald-50/60 p-3 text-xs text-emerald-900">
                    {locale === 'ar'
                      ? 'تظهر هنا تلقائياً ملاحظات المعلم وتصحيحات التجويد والحفظ أثناء تسميعك، وتُحفظ في سجلك بعد الجلسة.'
                      : 'Your teacher’s live Tajweed and Hifz corrections will appear here automatically and stay saved in your history.'}
                  </div>
                )}

                {/* Live Notes Feed */}
                <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                  {notes.length === 0 ? (
                    <p className="py-6 text-center text-xs text-stone-400">
                      {isTeacher
                        ? locale === 'ar'
                          ? 'لم تُضف ملاحظات بعد — اختر آية ودوّن ملاحظتك أعلاه.'
                          : 'No notes yet — select an Ayah and pin feedback above.'
                        : locale === 'ar'
                          ? 'بانتظار ملاحظات المعلم أثناء التلاوة...'
                          : 'Waiting for teacher feedback during your recitation...'}
                    </p>
                  ) : (
                    notes.map((n) => {
                      const meta = getNoteCategoryMeta(n.category);
                      const isEditingThis =
                        isTeacher && editingNoteId === n.id && editingNoteScope === 'sidebar';
                      return (
                        <div
                          key={n.id}
                          className="rounded-xl border border-parchment-200 bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                              style={{ backgroundColor: meta.bg, color: meta.color }}
                            >
                              {meta[locale]}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold text-stone-500">
                                {t(locale, 'ayah')} {n.ayahNumber}
                              </span>
                              {isTeacher && !isEditingThis && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEditingNote(n, 'sidebar')}
                                    aria-label={
                                      locale === 'ar'
                                        ? `تعديل الملاحظة في القائمة للآية ${n.ayahNumber}`
                                        : `Edit sidebar note on Ayah ${n.ayahNumber}`
                                    }
                                    title={locale === 'ar' ? 'تعديل' : 'Edit'}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-parchment-300 bg-parchment-50 text-emerald-900 transition hover:bg-emerald-50"
                                  >
                                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingNoteId === n.id}
                                    onClick={() => handleDeleteNote(n)}
                                    aria-label={
                                      locale === 'ar'
                                        ? `حذف الملاحظة في القائمة للآية ${n.ayahNumber}`
                                        : `Delete sidebar note on Ayah ${n.ayahNumber}`
                                    }
                                    title={locale === 'ar' ? 'حذف' : 'Delete'}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                                  >
                                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {isEditingThis ? (
                            <form
                              onSubmit={(e) => handleSaveNoteEdit(e, n.id)}
                              className="mt-2 space-y-2"
                            >
                              <div className="flex flex-wrap gap-1">
                                {NOTE_CATEGORIES.map((cat) => (
                                  <button
                                    key={cat.code}
                                    type="button"
                                    aria-pressed={editingNoteCategory === cat.code}
                                    onClick={() => setEditingNoteCategory(cat.code)}
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                                      editingNoteCategory === cat.code
                                        ? 'ring-2 ring-emerald-800'
                                        : 'opacity-70 hover:opacity-100'
                                    }`}
                                    style={{ backgroundColor: cat.bg, color: cat.color }}
                                  >
                                    {cat[locale]}
                                  </button>
                                ))}
                              </div>
                              <input
                                value={editingNoteText}
                                onChange={(e) => setEditingNoteText(e.target.value)}
                                className="min-h-[38px] w-full rounded-lg border border-parchment-300 bg-parchment-50 px-2.5 py-1.5 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="submit"
                                  disabled={updatingNote || !editingNoteText.trim()}
                                  className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-800 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
                                >
                                  <Check aria-hidden="true" className="h-3.5 w-3.5" />
                                  {locale === 'ar' ? 'حفظ التعديل' : 'Save'}
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEditingNote}
                                  className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-parchment-300 bg-white px-3 py-1 text-[11px] font-bold text-stone-700 hover:bg-parchment-100"
                                >
                                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="mt-1.5 text-stone-700">{n.text}</p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl bg-parchment-50 p-3">
                  {chatMessages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-stone-400">
                      {locale === 'ar' ? 'ابدأ المحادثة النصية هنا...' : 'Start chatting here...'}
                    </p>
                  ) : (
                    chatMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl px-3 py-2 text-xs ${
                          m.senderId === user?.id
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white border border-parchment-200 text-emerald-950'
                        }`}
                      >
                        <p className="text-[10px] font-bold opacity-75">{m.senderName}</p>
                        <p className="mt-0.5">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSendChat} className="mt-2 flex gap-1.5">
                  <label htmlFor="session-chat-input" className="sr-only">
                    {locale === 'ar' ? 'اكتب رسالة في المحادثة' : 'Type a chat message'}
                  </label>
                  <input
                    ref={chatInputRef}
                    id="session-chat-input"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={locale === 'ar' ? 'اكتب رسالة...' : 'Type a message...'}
                    className="min-h-[44px] flex-1 rounded-xl border border-parchment-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    aria-label={t(locale, 'send')}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-emerald-800 px-3 py-2 text-white hover:bg-emerald-900"
                  >
                    <Send aria-hidden="true" className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* End Session Modal — Accessible ARIA Dialog */}
      {showEndModal && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEndModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          {isTeacher ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="end-session-dialog-title"
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-parchment-300 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center gap-2 text-emerald-950">
                <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-emerald-700" />
                <h2 id="end-session-dialog-title" className="text-lg font-bold">
                  {t(locale, 'completeSession')}
                </h2>
              </div>

              <div className="mt-4 space-y-3.5">
                {/* 10-Second Post-Session Tajweed Rule Tagger (auto-generates Student's Personal Tajweed Error Map) */}
                <div className="rounded-2xl border border-emerald-800/20 bg-emerald-50/60 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-emerald-950">
                      {locale === 'ar'
                        ? '⚡ بطاقة ما بعد الجلسة — أحكام التجويد التي تحتاج تدريباً'
                        : '⚡ Post-Session Card — Tajweed Rules to Practice'}
                    </p>
                    {hasLiveDraft && (
                      <span className="rounded-full bg-emerald-800/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                        {locale === 'ar'
                          ? '✓ منقول تلقائياً من بطاقة الجلسة'
                          : '✓ Auto-filled from live card'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-stone-600">
                    {locale === 'ar'
                      ? 'راجع أو عدّل ما رصدته أثناء الجلسة لتُحدَّث خريطة أخطاء التجويد الشخصية للطالب تلقائياً.'
                      : 'Review or adjust what you logged live to auto-update the student’s Personal Tajweed Error Map.'}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {TAJWEED_RULES_LIST.map((rule) => {
                      const count = tajweedCounts[rule.code] ?? 0;
                      const active = count > 0;
                      return (
                        <div
                          key={rule.code}
                          className={`inline-flex items-center overflow-hidden rounded-full border text-[11px] font-bold transition ${
                            active
                              ? 'border-emerald-800 bg-emerald-800 text-white shadow-xs'
                              : 'border-parchment-300 bg-white text-emerald-950 hover:bg-parchment-50'
                          }`}
                        >
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleTajweedRule(rule.code, 1)}
                            className="min-h-[34px] px-3 py-1"
                          >
                            {rule[locale]}
                          </button>
                          {active && (
                            <span className="inline-flex items-center gap-0.5 border-s border-white/25 bg-emerald-900 px-1.5 py-0.5">
                              <button
                                type="button"
                                aria-label={
                                  locale === 'ar'
                                    ? `إنقاص ${rule.ar}`
                                    : `Decrease ${rule.en}`
                                }
                                onClick={() => toggleTajweedRule(rule.code, -1)}
                                className="h-5 w-5 rounded-full bg-white/15 text-xs font-extrabold hover:bg-white/30"
                              >
                                −
                              </button>
                              <span className="min-w-[16px] text-center text-[11px]">{count}</span>
                              <button
                                type="button"
                                aria-label={
                                  locale === 'ar'
                                    ? `زيادة ${rule.ar}`
                                    : `Increase ${rule.en}`
                                }
                                onClick={() => toggleTajweedRule(rule.code, 1)}
                                className="h-5 w-5 rounded-full bg-white/15 text-xs font-extrabold hover:bg-white/30"
                              >
                                +
                              </button>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    {t(locale, 'toAyah')} ({surah.nameAr})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={surah.ayahCount}
                    value={ayahTo}
                    onChange={(e) => setAyahTo(Number(e.target.value))}
                    className="w-full rounded-xl border border-parchment-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    {t(locale, 'summary')}
                  </label>
                  <textarea
                    rows={3}
                    value={teacherSummary}
                    onChange={(e) => setTeacherSummary(e.target.value)}
                    placeholder={
                      locale === 'ar'
                        ? 'ملخص مستوى التلاوة والحفظ في هذه الجلسة...'
                        : 'Summary of recitation quality and progress...'
                    }
                    className="w-full rounded-xl border border-parchment-300 p-3 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    {t(locale, 'nextHomework')}
                  </label>
                  <input
                    value={nextHomework}
                    onChange={(e) => setNextHomework(e.target.value)}
                    placeholder={
                      locale === 'ar'
                        ? 'مثال: مراجعة سورة الأعلى وتسميع سورة الغاشية'
                        : 'e.g., Review Al-Ala and memorize Al-Ghashiyah'
                    }
                    className="w-full rounded-xl border border-parchment-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setShowEndModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-stone-600"
                >
                  {locale === 'ar' ? 'متابعة الجلسة' : 'Stay in Room'}
                </button>
                <button
                  onClick={handleTeacherCompleteSession}
                  className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  {t(locale, 'completeSession')}
                </button>
              </div>
            </div>
          ) : (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-review-dialog-title"
              className="w-full max-w-md rounded-2xl border border-parchment-300 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center gap-2 text-emerald-950">
                <Star aria-hidden="true" className="h-5 w-5 fill-amber-400 text-amber-500" />
                <h2 id="student-review-dialog-title" className="text-lg font-bold">
                  {locale === 'ar'
                    ? `قيّم جلستك مع ${peerName}`
                    : `Rate Your Session with ${peerName}`}
                </h2>
              </div>

              {session.teacherSummary && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-950">
                  <p className="font-bold text-emerald-800">{t(locale, 'summary')}:</p>
                  <p className="mt-1">{session.teacherSummary}</p>
                  {session.nextHomework && (
                    <p className="mt-1.5 font-semibold text-emerald-900">
                      {t(locale, 'nextHomework')}: {session.nextHomework}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-4">
                <p id="rating-group-label" className="text-xs font-bold text-stone-700">
                  {locale === 'ar'
                    ? 'كيف كانت تجربتك في التسميع اليوم؟'
                    : 'How was your recitation session today?'}
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="rating-group-label"
                  className="mt-2 flex items-center justify-center gap-2"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={studentRating === star}
                      aria-label={
                        locale === 'ar' ? `${star} من 5 نجوم` : `${star} out of 5 stars`
                      }
                      onClick={() => setStudentRating(star)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-1 transition hover:scale-110"
                    >
                      <Star
                        aria-hidden="true"
                        className={`h-7 w-7 ${
                          star <= studentRating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-stone-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={studentReviewComment}
                onChange={(e) => setStudentReviewComment(e.target.value)}
                placeholder={
                  locale === 'ar'
                    ? 'اكتب رأيك أو ملاحظتك عن الجلسة (اختياري)...'
                    : 'Share feedback about your session (optional)...'
                }
                className="mt-3 w-full rounded-xl border border-parchment-300 p-3 text-xs"
              />

              <div className="mt-5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowEndModal(false)}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-stone-600"
                >
                  {locale === 'ar' ? 'العودة للجلسة' : 'Return'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submittingReview}
                    onClick={() => handleStudentFinishAndReview(true)}
                    className="rounded-xl border border-parchment-300 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-parchment-100"
                  >
                    {locale === 'ar' ? 'مغادرة بدون تقييم' : 'Skip'}
                  </button>
                  <button
                    type="button"
                    disabled={submittingReview}
                    onClick={() => handleStudentFinishAndReview(false)}
                    className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
                  >
                    {t(locale, 'submitReview')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Level-1 QA: Report Session Issue Modal */}
      {showReportModal && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingReport) setShowReportModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-session-dialog-title"
            className="w-full max-w-md rounded-2xl border border-parchment-300 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-950">
                <Flag aria-hidden="true" className="h-5 w-5 text-amber-600" />
                <h2 id="report-session-dialog-title" className="text-base font-bold">
                  {locale === 'ar' ? 'الإبلاغ عن مشكلة في الجلسة' : 'Report a Session Issue'}
                </h2>
              </div>
              <button
                type="button"
                aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
                onClick={() => setShowReportModal(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-parchment-100"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-xs text-stone-600">
              {locale === 'ar'
                ? 'سيصل بلاغك مباشرة لإدارة ضبط الجودة مع سجل الملاحظات والوقت لمراجعته بسرية تامة.'
                : 'Your report goes directly to our Quality Assurance team with session timing and notes for confidential review.'}
            </p>

            <form onSubmit={handleSubmitReport} className="mt-4 space-y-3">
              <div>
                <label htmlFor="report-reason" className="mb-1 block text-xs font-bold text-stone-700">
                  {locale === 'ar' ? 'سبب البلاغ' : 'Issue Reason'}
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-950 focus:border-emerald-700"
                >
                  {REPORT_REASONS_LIST.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r[locale]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-details" className="mb-1 block text-xs font-bold text-stone-700">
                  {locale === 'ar' ? 'تفاصيل إضافية (اختياري)' : 'Additional Details (Optional)'}
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder={
                    locale === 'ar'
                      ? 'اشرح بإيجاز ما حدث لتساعدنا على تحسين الجودة...'
                      : 'Briefly describe what happened...'
                  }
                  className="w-full rounded-xl border border-parchment-300 p-3 text-xs text-emerald-950 focus:border-emerald-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={submittingReport}
                  onClick={() => setShowReportModal(false)}
                  className="min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold text-stone-600 hover:bg-parchment-100"
                >
                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="min-h-[42px] rounded-xl bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-50"
                >
                  {submittingReport
                    ? '...'
                    : locale === 'ar'
                      ? 'إرسال البلاغ للإدارة'
                      : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
