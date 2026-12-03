'use client';

import { useRealtimeSync } from '@/hooks/use-realtime-sync';

export function RealtimeAutoSync({
  tables,
  onUpdate,
}: {
  tables: string[];
  onUpdate?: () => void;
}) {
  useRealtimeSync(tables, onUpdate);
  return null;
}
