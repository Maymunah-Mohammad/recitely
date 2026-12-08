import { Router } from 'express';
import {
  createSupportTicketSchema,
  replySupportTicketSchema,
  type SupportCategory,
  type SupportTicketDTO,
  type SupportTicketStatus,
} from '@recitly/shared';
import { prisma } from '../db';
import { requireAdmin, requireAuth, verifyAuthToken } from '../auth';

export const supportRouter = Router();

function serializeTicket(t: {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  role: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  adminReply: string | null;
  repliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): SupportTicketDTO {
  const validCategories: SupportCategory[] = [
    'BOOKING',
    'BILLING',
    'PAYOUT',
    'TECHNICAL',
    'TEACHER_APPLY',
    'GENERAL',
  ];
  const category: SupportCategory = validCategories.includes(t.category as SupportCategory)
    ? (t.category as SupportCategory)
    : 'GENERAL';
  const status: SupportTicketStatus =
    t.status === 'RESOLVED' || t.status === 'IN_PROGRESS' ? t.status : 'OPEN';
  const role: SupportTicketDTO['role'] =
    t.role === 'STUDENT' || t.role === 'TEACHER' || t.role === 'ADMIN' ? t.role : 'VISITOR';

  return {
    id: t.id,
    userId: t.userId,
    name: t.name,
    email: t.email,
    role,
    category,
    subject: t.subject,
    message: t.message,
    status,
    adminReply: t.adminReply,
    repliedAt: t.repliedAt ? t.repliedAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

// Create a support ticket (open to both logged-in users and guests)
supportRouter.post('/tickets', async (req, res) => {
  const parsed = createSupportTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'يرجى التأكد من إدخال جميع البيانات المطلوبة بشكل صحيح',
      details: parsed.error.flatten(),
    });
  }

  let userId: string | null = null;
  let role: SupportTicketDTO['role'] = 'VISITOR';
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const decoded = verifyAuthToken(authHeader.slice(7));
    if (decoded) {
      userId = decoded.userId;
      role = decoded.role;
    }
  }

  const created = await prisma.supportTicket.create({
    data: {
      userId,
      role,
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'OPEN',
    },
  });

  return res.status(201).json({ ticket: serializeTicket(created) });
});

// Logged-in user: view my submitted support tickets and admin replies
supportRouter.get('/my-tickets', requireAuth, async (req, res) => {
  const tickets = await prisma.supportTicket.findMany({
    where: {
      OR: [
        { userId: req.auth!.userId },
        { email: req.auth!.email.toLowerCase() },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return res.json({ tickets: tickets.map(serializeTicket) });
});

// Admin: list all support tickets
supportRouter.get('/admin/tickets', requireAuth, requireAdmin, async (_req, res) => {
  const tickets = await prisma.supportTicket.findMany({
    orderBy: [{ createdAt: 'desc' }],
    take: 100,
  });

  return res.json({ tickets: tickets.map(serializeTicket) });
});

// Admin: reply and update status of a support ticket
supportRouter.patch('/admin/tickets/:id', requireAuth, requireAdmin, async (req, res) => {
  const parsed = replySupportTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid reply payload', details: parsed.error.flatten() });
  }

  const existing = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: 'Support ticket not found' });
  }

  const updated = await prisma.supportTicket.update({
    where: { id: req.params.id },
    data: {
      status: parsed.data.status,
      ...(parsed.data.adminReply !== undefined
        ? {
            adminReply: parsed.data.adminReply || null,
            repliedAt: parsed.data.adminReply ? new Date() : existing.repliedAt,
          }
        : {}),
    },
  });

  return res.json({ ticket: serializeTicket(updated) });
});
