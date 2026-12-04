import { getSurahMeta } from '@recitly/shared';
import { prisma } from './db';
import { sendSessionReminderEmail } from './notifications';

let reminderInterval: NodeJS.Timeout | null = null;

async function checkAndSend15MinReminders() {
  const now = Date.now();
  const windowStart = new Date(now + 10 * 60_000);
  const windowEnd = new Date(now + 18 * 60_000);

  try {
    const dueSessions = await prisma.session.findMany({
      where: {
        status: 'SCHEDULED',
        reminder15SentAt: null,
        scheduledAt: {
          gte: windowStart,
          lte: windowEnd,
        },
      },
      include: {
        student: { select: { id: true, name: true, email: true, preferredLocale: true } },
        teacher: { select: { id: true, name: true, email: true, preferredLocale: true } },
      },
      take: 25,
    });

    if (dueSessions.length === 0) return;

    const webBase = (process.env.WEB_URL || 'http://localhost:3001').replace(/\/+$/, '');

    for (const s of dueSessions) {
      // Mark first so duplicate runs never double-send
      await prisma.session.update({
        where: { id: s.id },
        data: { reminder15SentAt: new Date() },
      });

      const surah = getSurahMeta(s.surahNumber);
      const minsLeft = s.scheduledAt
        ? Math.max(1, Math.round((s.scheduledAt.getTime() - Date.now()) / 60_000))
        : 15;
      const sessionUrl = `${webBase}/session/${s.id}`;

      await Promise.allSettled([
        sendSessionReminderEmail({
          to: s.student.email,
          recipientName: s.student.name,
          peerName: s.teacher.name,
          surahNameAr: surah.nameAr,
          sessionUrl,
          minutesBefore: minsLeft,
          locale: s.student.preferredLocale === 'en' ? 'en' : 'ar',
        }),
        sendSessionReminderEmail({
          to: s.teacher.email,
          recipientName: s.teacher.name,
          peerName: s.student.name,
          surahNameAr: surah.nameAr,
          sessionUrl,
          minutesBefore: minsLeft,
          locale: s.teacher.preferredLocale === 'en' ? 'en' : 'ar',
        }),
      ]);
    }
  } catch (err) {
    console.error('[ReminderScheduler] Error checking reminders:', err);
  }
}

export function startReminderScheduler() {
  if (reminderInterval) return;
  // Run once 15s after boot, then every 60 seconds
  setTimeout(() => {
    checkAndSend15MinReminders().catch(() => {});
  }, 15_000);
  reminderInterval = setInterval(() => {
    checkAndSend15MinReminders().catch(() => {});
  }, 60_000);
}
