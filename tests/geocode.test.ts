import { afterEach, describe, expect, it } from "vitest";
import { getGeocodingConfig, parseNominatimResults } from "@/lib/geocode";

// Fixture copied from a live Nominatim response for "Milwaukee, WI".
const milwaukeeResponse = [
  {
    place_id: 367753869,
    licence: "Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright",
    osm_type: "relation",
    osm_id: 251075,
    lat: "43.0386475",
    lon: "-87.9090751",
    category: "boundary",
    type: "administrative",
    place_rank: 16,
    importance: 0.6750164529833192,
    addresstype: "city",
    name: "Milwaukee",
    display_name: "Milwaukee, Milwaukee County, Wisconsin, United States",
    boundingbox: ["42.9208160", "43.1949437", "-88.0710611", "-87.8627124"],
  },
];

describe("parseNominatimResults", () => {
  it("reads latitude and longitude from a Nominatim search result", () => {
    expect(parseNominatimResults(milwaukeeResponse)).toEqual({
      lat: 43.0386475,
      lng: -87.9090751,
      displayName: "Milwaukee, Milwaukee County, Wisconsin, United States",
    });
  });

  it("returns null when Nominatim finds no match", () => {
    expect(parseNominatimResults([])).toBeNull();
  });

  it("returns null for coordinates outside Earth bounds", () => {
    expect(
      parseNominatimResults([{ lat: "120", lon: "-87.9", display_name: "Invalid" }]),
    ).toBeNull();
  });
});

describe("getGeocodingConfig", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("falls back to the public Nominatim endpoint when geocoding env vars are unset", () => {
    delete process.env.GEOCODING_API_URL;
    delete process.env.GEOCODING_USER_AGENT;
    process.env.NEXT_PUBLIC_APP_URL = "https://hdglobe.vercel.app";

    expect(getGeocodingConfig()).toEqual({
      apiUrl: "https://nominatim.openstreetmap.org/search",
      userAgent: "HarleyGlobe/1.0 (https://hdglobe.vercel.app)",
      referer: "https://hdglobe.vercel.app",
    });
  });
});
