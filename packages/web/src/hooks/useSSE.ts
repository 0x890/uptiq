'use client';

import { useEffect, useRef, useCallback } from 'react';

type SSECallback = (event: string, data: unknown) => void;

export function useSSE(onEvent: SSECallback) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const reconnectDelay = useRef(1000);
  const esRef = useRef<EventSource | null>(null);

  const connect = useCallback(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const es = new EventSource(`${apiUrl}/sse`);
    esRef.current = es;

    const handleEvent = (eventName: string) => (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data as string);
        onEventRef.current(eventName, data);
      } catch {}
    };

    const events = [
      'connected',
      'incident.created',
      'incident.updated',
      'incident.update_added',
      'component.created',
      'component.updated',
      'component.deleted',
    ];

    for (const evt of events) {
      es.addEventListener(evt, handleEvent(evt) as EventListener);
    }

    es.onopen = () => {
      reconnectDelay.current = 1000;
    };

    es.onerror = () => {
      es.close();
      esRef.current = null;
      const delay = Math.min(reconnectDelay.current, 30_000);
      reconnectDelay.current = delay * 2;
      setTimeout(connect, delay);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      esRef.current?.close();
      esRef.current = null;
    };
  }, [connect]);
}
