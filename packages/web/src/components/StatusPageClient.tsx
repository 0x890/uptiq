'use client';

import { useSSE } from '@/hooks/useSSE';
import { useRouter } from 'next/navigation';

/**
 * Invisible client component — listens to SSE events and refreshes the
 * server-rendered status page when incidents or components change.
 */
export default function StatusPageClient() {
  const router = useRouter();

  useSSE((event) => {
    const refreshEvents = [
      'incident.created',
      'incident.updated',
      'component.updated',
      'component.created',
      'component.deleted',
    ];
    if (refreshEvents.includes(event)) {
      router.refresh();
    }
  });

  return null;
}
