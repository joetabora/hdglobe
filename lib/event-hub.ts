export const EVENT_VIEWS = ["globe", "sponsors", "raffle"] as const;

export type EventView = (typeof EVENT_VIEWS)[number];

export type EventState = {
  view: EventView;
  ticker: string;
  raffleName: string | null;
  raffleNumber: string | null;
  sponsorsPaused: boolean;
  sponsorIndex: number;
};

export type Sponsor = {
  name: string;
  logoUrl: string;
  tagline: string | null;
  durationSeconds: number;
};

export const DEFAULT_EVENT_STATE: EventState = {
  view: "globe",
  ticker: "",
  raffleName: null,
  raffleNumber: null,
  sponsorsPaused: false,
  sponsorIndex: 0,
};

export const DEFAULT_SPONSOR_SECONDS = 75;
export const MIN_SPONSOR_SECONDS = 60;
export const MAX_SPONSOR_SECONDS = 90;
export const TICKER_MAX = 120;
export const RAFFLE_NAME_MAX = 80;
export const RAFFLE_NUMBER_MAX = 20;

export function isEventView(value: unknown): value is EventView {
  return EVENT_VIEWS.includes(value as EventView);
}

export function normalizeEventState(value: unknown): EventState {
  if (!value || typeof value !== "object") {
    return { ...DEFAULT_EVENT_STATE };
  }

  const row = value as Record<string, unknown>;
  const sponsorIndex =
    typeof row.sponsor_index === "number"
      ? row.sponsor_index
      : typeof row.sponsorIndex === "number"
        ? row.sponsorIndex
        : 0;

  return {
    view: isEventView(row.view) ? row.view : "globe",
    ticker: typeof row.ticker === "string" ? row.ticker : "",
    raffleName:
      typeof row.raffle_name === "string"
        ? row.raffle_name
        : typeof row.raffleName === "string"
          ? row.raffleName
          : null,
    raffleNumber:
      typeof row.raffle_number === "string"
        ? row.raffle_number
        : typeof row.raffleNumber === "string"
          ? row.raffleNumber
          : null,
    sponsorsPaused: Boolean(
      row.sponsors_paused ?? row.sponsorsPaused ?? false,
    ),
    sponsorIndex: Number.isFinite(sponsorIndex) ? Math.max(0, sponsorIndex) : 0,
  };
}

export function clampSponsorDuration(value: unknown): number {
  const seconds =
    typeof value === "number" && Number.isFinite(value)
      ? value
      : DEFAULT_SPONSOR_SECONDS;
  return Math.min(MAX_SPONSOR_SECONDS, Math.max(MIN_SPONSOR_SECONDS, seconds));
}

export function parseSponsors(value: unknown): Sponsor[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }

    const row = item as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    const logoUrl = typeof row.logoUrl === "string" ? row.logoUrl.trim() : "";
    if (!name || !logoUrl) {
      return [];
    }

    const tagline =
      typeof row.tagline === "string" && row.tagline.trim()
        ? row.tagline.trim()
        : null;

    return [
      {
        name,
        logoUrl,
        tagline,
        durationSeconds: clampSponsorDuration(row.durationSeconds),
      },
    ];
  });
}

export function nextSponsorIndex(current: number, count: number): number {
  if (count <= 0) {
    return 0;
  }
  return (Math.max(0, current) + 1) % count;
}

export function validateTicker(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const ticker = value.trim();
  return ticker.length <= TICKER_MAX ? ticker : null;
}

export function validateWinner(payload: unknown):
  | { ok: true; name: string; number: string }
  | { ok: false; error: string } {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Enter a winner name and raffle number." };
  }

  const body = payload as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const number = typeof body.number === "string" ? body.number.trim() : "";

  if (!name) {
    return { ok: false, error: "Enter the winner name." };
  }
  if (!number) {
    return { ok: false, error: "Enter the raffle number." };
  }
  if (name.length > RAFFLE_NAME_MAX) {
    return { ok: false, error: `Winner name must be ${RAFFLE_NAME_MAX} characters or fewer.` };
  }
  if (number.length > RAFFLE_NUMBER_MAX) {
    return {
      ok: false,
      error: `Raffle number must be ${RAFFLE_NUMBER_MAX} characters or fewer.`,
    };
  }

  return { ok: true, name, number };
}
