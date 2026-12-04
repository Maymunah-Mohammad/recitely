import type { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import type {
  MushafSyncState,
  SessionChatMessage,
  SessionDTO,
  SessionNoteDTO,
} from '@recitly/shared';
import { verifyAuthToken } from './auth';
import { prisma } from './db';

let ioInstance: SocketServer | null = null;
const sessionMushafState = new Map<string, MushafSyncState>();

export function initRealtime(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.headers.authorization?.replace('Bearer ', '') as string | undefined);
    if (token) {
      const payload = verifyAuthToken(token);
      if (payload) {
        socket.data.userId = payload.userId;
        socket.data.role = payload.role;
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      socket.join(`user:${userId}`);
    }

    socket.on('session:join', ({ sessionId }: { sessionId: string }) => {
      if (!sessionId) return;
      socket.join(`session:${sessionId}`);
      socket.to(`session:${sessionId}`).emit('session:peer_joined', {
        sessionId,
        userId: socket.data.userId || socket.id,
      });

      // Level-1 QA: Record first room join timestamp for Teacher & Student punctuality tracking
      const joiningUserId = socket.data.userId as string | undefined;
      if (joiningUserId) {
        const now = new Date();
        prisma.session
          .findUnique({
            where: { id: sessionId },
            select: { teacherId: true, studentId: true, teacherJoinedAt: true, studentJoinedAt: true },
          })
          .then((sess) => {
            if (!sess) return;
            if (sess.teacherId === joiningUserId && !sess.teacherJoinedAt) {
              return prisma.session.update({
                where: { id: sessionId },
                data: { teacherJoinedAt: now },
              });
            }
            if (sess.studentId === joiningUserId && !sess.studentJoinedAt) {
              return prisma.session.update({
                where: { id: sessionId },
                data: { studentJoinedAt: now },
              });
            }
          })
          .catch(() => {
            // Non-blocking QA telemetry
          });
      }

      const currentMushaf = sessionMushafState.get(sessionId);
      if (currentMushaf) {
        socket.emit('mushaf:sync', currentMushaf);
      }
    });

    socket.on('session:leave', ({ sessionId }: { sessionId: string }) => {
      if (!sessionId) return;
      socket.leave(`session:${sessionId}`);
      socket.to(`session:${sessionId}`).emit('session:peer_left', {
        sessionId,
        userId: socket.data.userId || socket.id,
      });
    });

    socket.on('mushaf:sync', (state: MushafSyncState) => {
      if (!state?.sessionId) return;
      sessionMushafState.set(state.sessionId, state);
      socket.to(`session:${state.sessionId}`).emit('mushaf:sync', state);
    });

    socket.on('chat:message', (msg: Omit<SessionChatMessage, 'id' | 'createdAt'>) => {
      if (!msg?.sessionId || !msg.text?.trim()) return;
      const cleanText = msg.text.trim();
      const full: SessionChatMessage = {
        ...msg,
        text: cleanText,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      io.to(`session:${msg.sessionId}`).emit('chat:message', full);

      // Level-1 QA: Persist text chat messages for quality audit when a report is reviewed
      prisma.sessionChatLog
        .create({
          data: {
            sessionId: msg.sessionId,
            senderId: msg.senderId || (socket.data.userId as string) || 'unknown',
            senderName: msg.senderName || 'مستخدم',
            text: cleanText,
          },
        })
        .catch(() => {
          // Non-blocking log persistence
        });
    });

    // WebRTC peer-to-peer signaling
    socket.on('webrtc:ready', ({ sessionId }: { sessionId: string }) => {
      if (!sessionId) return;
      socket.to(`session:${sessionId}`).emit('webrtc:ready', {
        sessionId,
        fromUserId: socket.data.userId || socket.id,
      });
    });

    socket.on(
      'webrtc:offer',
      ({ sessionId, sdp }: { sessionId: string; sdp: unknown }) => {
        if (!sessionId) return;
        socket.to(`session:${sessionId}`).emit('webrtc:offer', {
          sessionId,
          sdp,
          fromUserId: socket.data.userId || socket.id,
        });
      },
    );

    socket.on(
      'webrtc:answer',
      ({ sessionId, sdp }: { sessionId: string; sdp: unknown }) => {
        if (!sessionId) return;
        socket.to(`session:${sessionId}`).emit('webrtc:answer', {
          sessionId,
          sdp,
          fromUserId: socket.data.userId || socket.id,
        });
      },
    );

    socket.on(
      'webrtc:ice-candidate',
      ({ sessionId, candidate }: { sessionId: string; candidate: unknown }) => {
        if (!sessionId) return;
        socket.to(`session:${sessionId}`).emit('webrtc:ice-candidate', {
          sessionId,
          candidate,
          fromUserId: socket.data.userId || socket.id,
        });
      },
    );
  });

  ioInstance = io;
  return io;
}

export function emitTeacherStatusChanged(
  teacherId: string,
  isOnline: boolean,
  isInActiveSession?: boolean,
) {
  ioInstance?.emit('teacher:status_changed', {
    teacherId,
    isOnline,
    ...(isInActiveSession !== undefined ? { isInActiveSession } : {}),
  });
}

export function emitIncomingCall(teacherId: string, session: SessionDTO) {
  ioInstance?.to(`user:${teacherId}`).emit('call:incoming', { session });
}

export function emitSessionUpdated(session: SessionDTO) {
  ioInstance?.to(`user:${session.studentId}`).emit('session:updated', { session });
  ioInstance?.to(`user:${session.teacherId}`).emit('session:updated', { session });
  ioInstance?.to(`session:${session.id}`).emit('session:updated', { session });
}

export function emitSessionNoteAdded(sessionId: string, note: SessionNoteDTO) {
  ioInstance?.to(`session:${sessionId}`).emit('note:added', { sessionId, note });
}

export function emitSessionNoteUpdated(sessionId: string, note: SessionNoteDTO) {
  ioInstance?.to(`session:${sessionId}`).emit('note:updated', { sessionId, note });
}

export function emitSessionNoteDeleted(sessionId: string, noteId: string) {
  ioInstance?.to(`session:${sessionId}`).emit('note:deleted', { sessionId, noteId });
}

export function emitMushafSync(state: MushafSyncState) {
  const prev = sessionMushafState.get(state.sessionId);
  const merged: MushafSyncState = {
    sessionId: state.sessionId,
    surahNumber: state.surahNumber ?? prev?.surahNumber ?? 1,
    activeAyah: state.activeAyah ?? prev?.activeAyah ?? 1,
    hideAyahsForStudent: state.hideAyahsForStudent,
    revealedAyahs: state.revealedAyahs ?? [],
  };
  sessionMushafState.set(state.sessionId, merged);
  ioInstance?.to(`session:${state.sessionId}`).emit('mushaf:sync', merged);
}
