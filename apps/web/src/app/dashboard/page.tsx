'use client';

import React from 'react';
import { useApp } from '@/lib/context';
import { StudentSessionsView } from '@/components/StudentSessionsView';

export default function DashboardPage() {
  const { user } = useApp();
  return <StudentSessionsView mode={user?.role === 'TEACHER' ? 'TEACHER' : 'STUDENT'} />;
}
