import type { GuardEvent } from '@/services/risk-service';
import { getSupabaseClient } from '@/services/supabase-client';

const TABLE = 'guard_events';
const DEFAULT_LIMIT = 80;
const MAX_BUFFER = 160;

type GuardEventRow = {
  id: string;
  device_id: string;
  hostname: string;
  url: string;
  category: string | null;
  occurred_at: string;
  source: string | null;
  metadata: Record<string, unknown> | null;
};

function toCategory(raw: string | null): GuardEvent['category'] {
  if (!raw) {
    return 'Unknown';
  }
  switch (raw.toLowerCase()) {
    case 'explicit':
      return 'Explicit';
    case 'piracy':
      return 'Piracy';
    case 'gambling':
      return 'Gambling';
    case 'self-harm':
    case 'selfharm':
      return 'Self-harm';
    default:
      return 'Unknown';
  }
}

function fromRow(row: GuardEventRow): GuardEvent {
  return {
    id: row.id,
    hostname: row.hostname,
    url: row.url,
    occurredAt: new Date(row.occurred_at).getTime(),
    category: toCategory(row.category),
    source: (row.source as GuardEvent['source']) ?? 'extension',
    metadata: row.metadata,
  };
}

export async function fetchRecentGuardEvents(
  deviceId: string,
  limit: number = DEFAULT_LIMIT
): Promise<GuardEvent[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from<GuardEventRow>(TABLE)
    .select('id, device_id, hostname, url, category, occurred_at, source, metadata')
    .eq('device_id', deviceId)
    .order('occurred_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.warn('[guard] Failed to fetch guard events', error);
    return [];
  }

  return (data ?? []).map(fromRow).reverse();
}

export function subscribeToGuardEvents(params: {
  deviceId: string;
  onEvent: (event: GuardEvent) => void;
}): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return () => undefined;
  }

  const channel = supabase.channel(`guard_events_${params.deviceId}`);

  channel.on(
    'postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: TABLE,
      filter: `device_id=eq.${params.deviceId}`,
    },
    (payload) => {
      const row = payload.new as GuardEventRow | null;
      if (!row) {
        return;
      }
      params.onEvent(fromRow(row));
    }
  );

  channel.subscribe((status) => {
    if (status === 'SUBSCRIPTION_ERROR') {
      console.warn('[guard] Subscription error for guard events channel');
    }
  });

  return () => {
    channel.unsubscribe().catch((error) => {
      console.warn('[guard] Failed to unsubscribe from guard events', error);
    });
  };
}

export function appendGuardEvent(buffer: GuardEvent[], event: GuardEvent): GuardEvent[] {
  const next = [...buffer, event];
  if (next.length <= MAX_BUFFER) {
    return next;
  }
  return next.slice(next.length - MAX_BUFFER);
}
