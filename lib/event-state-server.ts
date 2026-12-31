import {
  DEFAULT_EVENT_STATE,
  normalizeEventState,
  type EventState,
} from "@/lib/event-hub";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

const EVENT_STATE_COLUMNS =
  "view, ticker, raffle_name, raffle_number, sponsors_paused, sponsor_index";

export async function readEventState(): Promise<EventState> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from("event_state")
    .select(EVENT_STATE_COLUMNS)
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    if (error) {
      console.error("Could not read event state", error);
    }
    return { ...DEFAULT_EVENT_STATE };
  }

  return normalizeEventState(data);
}

export async function writeEventState(
  patch: Partial<{
    view: EventState["view"];
    ticker: string;
    raffle_name: string | null;
    raffle_number: string | null;
    sponsors_paused: boolean;
    sponsor_index: number;
  }>,
): Promise<EventState> {
  const supabase = getSupabaseAdminClient();
  const current = await readEventState();
  const next = {
    id: 1,
    view: patch.view ?? current.view,
    ticker: patch.ticker ?? current.ticker,
    raffle_name:
      patch.raffle_name === undefined ? current.raffleName : patch.raffle_name,
    raffle_number:
      patch.raffle_number === undefined
        ? current.raffleNumber
        : patch.raffle_number,
    sponsors_paused: patch.sponsors_paused ?? current.sponsorsPaused,
    sponsor_index: patch.sponsor_index ?? current.sponsorIndex,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("event_state")
    .upsert(next)
    .select(EVENT_STATE_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Could not update event state.");
  }

  return normalizeEventState(data);
}
