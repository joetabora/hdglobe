import type { EntryInput } from "@/lib/types";

const NAME_MAX = 80;
const LOCATION_MAX = 120;
const DEALERSHIP_MAX = 120;

export type ValidationResult =
  | { ok: true; value: EntryInput }
  | { ok: false; error: string };

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateEntryInput(payload: unknown): ValidationResult {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Submit a name and location." };
  }

  const body = payload as Record<string, unknown>;
  const name = asTrimmedString(body.name);
  const location = asTrimmedString(body.location);
  const dealershipRaw = asTrimmedString(body.dealership);

  if (!name) {
    return { ok: false, error: "Enter your name." };
  }
  if (name.length > NAME_MAX) {
    return { ok: false, error: `Name must be ${NAME_MAX} characters or fewer.` };
  }
  if (!location) {
    return { ok: false, error: "Enter your city and state, or country." };
  }
  if (location.length < 2) {
    return { ok: false, error: "Location is too short to look up." };
  }
  if (location.length > LOCATION_MAX) {
    return {
      ok: false,
      error: `Location must be ${LOCATION_MAX} characters or fewer.`,
    };
  }
  if (dealershipRaw.length > DEALERSHIP_MAX) {
    return {
      ok: false,
      error: `Dealership must be ${DEALERSHIP_MAX} characters or fewer.`,
    };
  }

  return {
    ok: true,
    value: {
      name,
      location,
      dealership: dealershipRaw ? dealershipRaw : null,
    },
  };
}

export function isGlobeEntry(value: unknown): value is import("@/lib/types").GlobeEntry {
  if (!value || typeof value !== "object") {
    return false;
  }

  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === "string" &&
    typeof entry.name === "string" &&
    typeof entry.location === "string" &&
    typeof entry.lat === "number" &&
    Number.isFinite(entry.lat) &&
    typeof entry.lng === "number" &&
    Number.isFinite(entry.lng) &&
    (entry.dealership === null || typeof entry.dealership === "string") &&
    typeof entry.created_at === "string"
  );
}
