'use client';

import React, { Suspense } from 'react';
import { StudentBillingPanel } from '@/components/StudentBillingPanel';

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-stone-500">...</div>}>
      <StudentBillingPanel returnPath="/billing" />
    </Suspense>
  );
}
