# Recitly — Live 1-on-1 Quran Recitation & Tajweed Platform

A Cambly-style full-stack platform for 1-on-1 Quran recitation (**Tasmee'**), Tilawah correction, Hifz tracking, and Tajweed — built as a unified TypeScript Monorepo connecting **Web (Next.js)** and **Native Mobile (React Native / Expo for iOS & Android)** to the same **Node.js + Express + Prisma + Socket.io** backend.

## Architecture

- `packages/shared` (`@recitly/shared`): Shared TypeScript types, Zod validation schemas, bilingual Arabic (RTL) & English (LTR) dictionary, 114-Surah metadata + verified built-in Quran verses, and typed API SDK.
- `apps/api` (`@recitly/api`): Express REST API + Prisma ORM (SQLite for zero-config local dev, PostgreSQL-ready) + JWT Auth + Socket.io real-time teacher presence, instant call dispatch, WebRTC signaling, and live Mushaf sync.
- `apps/web` (`@recitly/web`): Bilingual (AR/EN, RTL/LTR) Next.js web application with Cambly-style teacher discovery, instant & scheduled booking, WebRTC audio/video room with privacy-first Audio-Only mode, synchronized Mushaf, and real-time Tajweed/Hifz notes.
- `apps/mobile` (`@recitly/mobile`): Native iOS & Android Expo Router app connected to the exact same backend API & Socket.io realtime server.

## Quick Start

```bash
# 1. Install all workspace dependencies
npm install

# 2. Build shared package & initialize database with sample teachers & sessions
npm run build:shared
npm run db:push
npm run db:seed

# 3. Run API server (http://localhost:4000)
npm run dev:api

# 4. Run Web app (http://localhost:3000)
npm run dev:web

# 5. Run Native Mobile app (Expo Go / iOS Simulator / Android Emulator)
npm run dev:mobile
```

## Demo Accounts (Password: `password123`)

- **Student**: `student@recitly.app` (سارة العتيبي)
- **Teacher (Online)**: `teacher@recitly.app` (الشيخ عبد الرحمن المنصور)
- **Female Teacher (Online)**: `fatima@recitly.app` (الأستاذة فاطمة الزهراني)
