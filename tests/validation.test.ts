import { describe, expect, it } from "vitest";
import { isGlobeEntry, validateEntryInput } from "@/lib/validation";

describe("validateEntryInput", () => {
  it("accepts a complete visitor entry", () => {
    const result = validateEntryInput({
      name: "  Alex R.  ",
      location: " Milwaukee, WI ",
      dealership: " Demo Dealership ",
    });

    expect(result).toEqual({
      ok: true,
      value: {
        name: "Alex R.",
        location: "Milwaukee, WI",
        dealership: "Demo Dealership",
      },
    });
  });

  it("treats a blank dealership as optional", () => {
    const result = validateEntryInput({
      name: "Jordan M.",
      location: "Los Angeles, CA",
      dealership: "   ",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.dealership).toBeNull();
    }
  });

  it("rejects a missing name", () => {
    const result = validateEntryInput({
      name: "",
      location: "Tokyo, Japan",
    });

    expect(result).toEqual({ ok: false, error: "Enter your name." });
  });

  it("rejects a missing location", () => {
    const result = validateEntryInput({
      name: "Kenji S.",
      location: "",
    });

    expect(result).toEqual({
      ok: false,
      error: "Enter your city and state, or country.",
    });
  });
});

describe("isGlobeEntry", () => {
  it("accepts a stored globe row", () => {
    expect(
      isGlobeEntry({
        id: "11111111-1111-1111-1111-111111111111",
        name: "Alex R.",
        location: "Milwaukee, WI",
        lat: 43.0386475,
        lng: -87.9090751,
        dealership: null,
        created_at: "2026-12-30T00:00:00.000Z",
      }),
    ).toBe(true);
  });

  it("rejects a row with a non-numeric latitude", () => {
    expect(
      isGlobeEntry({
        id: "11111111-1111-1111-1111-111111111111",
        name: "Alex R.",
        location: "Milwaukee, WI",
        lat: "43.0386475",
        lng: -87.9090751,
        dealership: null,
        created_at: "2026-12-30T00:00:00.000Z",
      }),
    ).toBe(false);
  });
});
