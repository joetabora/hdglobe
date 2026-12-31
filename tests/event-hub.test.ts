import { describe, expect, it } from "vitest";
import {
  clampSponsorDuration,
  nextSponsorIndex,
  normalizeEventState,
  parseSponsors,
  validateTicker,
  validateWinner,
} from "@/lib/event-hub";

describe("normalizeEventState", () => {
  it("defaults to the globe view", () => {
    expect(normalizeEventState(null).view).toBe("globe");
  });

  it("reads a stored event row", () => {
    expect(
      normalizeEventState({
        view: "raffle",
        ticker: "8:00 Ride Out",
        raffle_name: "Sarah",
        raffle_number: "214",
        sponsors_paused: true,
        sponsor_index: 2,
      }),
    ).toEqual({
      view: "raffle",
      ticker: "8:00 Ride Out",
      raffleName: "Sarah",
      raffleNumber: "214",
      sponsorsPaused: true,
      sponsorIndex: 2,
    });
  });
});

describe("parseSponsors", () => {
  it("keeps valid sponsors and clamps duration", () => {
    expect(
      parseSponsors([
        {
          name: "Museum Partner",
          logoUrl: "/sponsors/partner.png",
          tagline: "Thank you",
          durationSeconds: 20,
        },
        { name: "", logoUrl: "/sponsors/missing.png" },
      ]),
    ).toEqual([
      {
        name: "Museum Partner",
        logoUrl: "/sponsors/partner.png",
        tagline: "Thank you",
        durationSeconds: 60,
      },
    ]);
  });
});

describe("carousel and raffle helpers", () => {
  it("wraps to the first sponsor", () => {
    expect(nextSponsorIndex(2, 3)).toBe(0);
  });

  it("uses the default duration when unset", () => {
    expect(clampSponsorDuration(undefined)).toBe(75);
  });

  it("accepts a ticker within the length limit", () => {
    expect(validateTicker("  9:30 Raffle  ")).toBe("9:30 Raffle");
    expect(validateTicker("x".repeat(121))).toBeNull();
  });

  it("requires a winner name and number", () => {
    expect(validateWinner({ name: "Alex", number: "18" })).toEqual({
      ok: true,
      name: "Alex",
      number: "18",
    });
    expect(validateWinner({ name: "", number: "18" }).ok).toBe(false);
  });
});
