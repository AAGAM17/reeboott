import type { AppState } from '@/providers/AppDataProvider';
import { getSupabaseClient } from '@/services/supabase-client';

const TABLE = 'user_states';

export type RemoteStateRow = {
  user_id: string;
  state: AppState & { version: number };
  updated_at: string;
};

export async function fetchRemoteState(userId: string): Promise<RemoteStateRow | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from(TABLE)
    .select('user_id, state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.warn('[supabase] Fetch remote state failed', error);
    return null;
  }

  return (data as RemoteStateRow | null) ?? null;
}

export async function upsertRemoteState(
  userId: string,
  state: AppState & { version: number }
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return;
  }

  const payload: RemoteStateRow = {
    user_id: userId,
    state,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from(TABLE).upsert(payload, { onConflict: 'user_id' });
  if (error) {
    console.warn('[supabase] Upsert remote state failed', error);
  }
}
