import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { teachersRouter } from './routes/teachers';
import { sessionsRouter } from './routes/sessions';
import { adminRouter } from './routes/admin';
import { billingRouter } from './routes/billing';
import { supportRouter } from './routes/support';
import { initRealtime } from './realtime';
import { startReminderScheduler } from './reminders';
import { getStorageStatus } from './storage';

const app = express();
app.set('trust proxy', 1);
const port = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'recitly-api',
    timestamp: new Date().toISOString(),
    storage: getStorageStatus(),
    livekit: Boolean(
      process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET,
    ),
    payments: {
      moyasar: Boolean(process.env.MOYASAR_SECRET_KEY),
    },
  });
});

app.use('/api/auth', authRouter);
app.use('/api/teachers', teachersRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/billing', billingRouter);
app.use('/api/support', supportRouter);
app.use('/api/admin', adminRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);
initRealtime(server);
startReminderScheduler();

server.listen(port, '0.0.0.0', () => {
  console.log(`Recitely (اتلُ) API & Realtime server running on http://0.0.0.0:${port}`);
});
