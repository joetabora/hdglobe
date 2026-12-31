import { cityFromLocation } from "@/lib/arrival";
import type { GlobeEntry } from "@/lib/types";

export const RECENT_ARRIVAL_LIMIT = 4;

export function recentArrivals(
  entries: GlobeEntry[],
  limit: number = RECENT_ARRIVAL_LIMIT,
): GlobeEntry[] {
  return [...entries]
    .sort((left, right) => right.created_at.localeCompare(left.created_at))
    .slice(0, limit);
}

export function formatRecentArrival(entry: GlobeEntry): string {
  const city = cityFromLocation(entry.location);
  return city ? `${entry.name} — ${city}` : entry.name;
}

export function hasDealership(entry: Pick<GlobeEntry, "dealership">): boolean {
  return Boolean(entry.dealership?.trim());
}
