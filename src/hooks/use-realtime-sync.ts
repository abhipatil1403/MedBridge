'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/**
 * Reusable Supabase Realtime hook that listens to postgres_changes across specified tables.
 * Debounces incoming events (300ms) and calls router.refresh() + optional onUpdate callback.
 * Cleanly unmounts and removes the channel on teardown.
 */
export function useRealtimeSync(tables: string[], onUpdate?: () => void) {
  const router = useRouter();
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (!tables || tables.length === 0) return;

    const supabase = createClient();
    const channelName = `medbridge-live-${tables.sort().join('-')}-${Math.random().toString(36).slice(2, 7)}`;
    let debounceTimer: NodeJS.Timeout | null = null;

    let channel = supabase.channel(channelName);

    // Attach postgres_changes listener for each table
    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
        },
        () => {
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            router.refresh();
            if (onUpdateRef.current) {
              onUpdateRef.current();
            }
          }, 300);
        }
      );
    }

    channel.subscribe();

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [tables.sort().join(','), router]);
}
