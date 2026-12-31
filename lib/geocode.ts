import type { GeocodeResult } from "@/lib/types";

type NominatimPlace = {
  lat?: unknown;
  lon?: unknown;
  display_name?: unknown;
};

const DEFAULT_GEOCODING_API_URL = "https://nominatim.openstreetmap.org/search";

const cache = new Map<string, GeocodeResult>();
let lastRequestAt = 0;

export function parseNominatimResults(payload: unknown): GeocodeResult | null {
  if (!Array.isArray(payload) || payload.length === 0) {
    return null;
  }

  const first = payload[0] as NominatimPlace | undefined;
  if (!first || typeof first !== "object") {
    return null;
  }

  const lat = Number(first.lat);
  const lng = Number(first.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return {
    lat,
    lng,
    displayName: typeof first.display_name === "string" ? first.display_name : "",
  };
}

export function getGeocodingConfig(): {
  apiUrl: string;
  userAgent: string;
  referer: string;
} {
  const apiUrl = process.env.GEOCODING_API_URL?.trim() || DEFAULT_GEOCODING_API_URL;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://hdglobe.vercel.app";
  const userAgent =
    process.env.GEOCODING_USER_AGENT?.trim() ||
    `HarleyGlobe/1.0 (${appUrl})`;

  return {
    apiUrl,
    userAgent,
    referer: appUrl,
  };
}

function cacheKey(query: string): string {
  return query.trim().toLowerCase();
}

async function waitForRateLimit(): Promise<void> {
  const elapsed = Date.now() - lastRequestAt;
  const waitMs = 1100 - elapsed;
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  lastRequestAt = Date.now();
}

export async function geocodeLocation(query: string): Promise<GeocodeResult | null> {
  const key = cacheKey(query);
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }

  const { apiUrl, userAgent, referer } = getGeocodingConfig();

  await waitForRateLimit();

  const url = new URL(apiUrl);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": userAgent,
      Referer: referer,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Geocoding request failed with status ${response.status}.`);
  }

  const payload: unknown = await response.json();
  const result = parseNominatimResults(payload);
  if (result) {
    cache.set(key, result);
  }
  return result;
}
