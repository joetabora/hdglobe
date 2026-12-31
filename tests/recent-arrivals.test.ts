import { describe, expect, it } from "vitest";
import {
  formatRecentArrival,
  hasDealership,
  recentArrivals,
} from "@/lib/recent-arrivals";
import type { GlobeEntry } from "@/lib/types";

function entry(
  overrides: Partial<GlobeEntry> & Pick<GlobeEntry, "id" | "name" | "created_at">,
): GlobeEntry {
  return {
    location: "Milwaukee, WI",
    lat: 43.04,
    lng: -87.91,
    dealership: null,
    ...overrides,
  };
}

describe("recentArrivals", () => {
  it("returns the four newest entries first", () => {
    const rows = [
      entry({ id: "1", name: "Ann", created_at: "2026-12-30T10:00:00.000Z" }),
      entry({ id: "2", name: "Ben", created_at: "2026-12-30T11:00:00.000Z" }),
      entry({ id: "3", name: "Cam", created_at: "2026-12-30T12:00:00.000Z" }),
      entry({ id: "4", name: "Dee", created_at: "2026-12-30T13:00:00.000Z" }),
      entry({ id: "5", name: "Eve", created_at: "2026-12-30T14:00:00.000Z" }),
    ];

    expect(recentArrivals(rows).map((row) => row.name)).toEqual([
      "Eve",
      "Dee",
      "Cam",
      "Ben",
    ]);
  });
});

describe("formatRecentArrival", () => {
  it("formats name and city", () => {
    expect(
      formatRecentArrival(
        entry({
          id: "1",
          name: "Sarah",
          location: "Chicago, IL",
          created_at: "2026-12-30T10:00:00.000Z",
        }),
      ),
    ).toBe("Sarah — Chicago");
  });
});

describe("hasDealership", () => {
  it("treats a filled dealership as distinct", () => {
    expect(hasDealership({ dealership: "House of Harley-Davidson" })).toBe(true);
    expect(hasDealership({ dealership: "  " })).toBe(false);
    expect(hasDealership({ dealership: null })).toBe(false);
  });
});
