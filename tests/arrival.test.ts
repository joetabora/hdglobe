import { describe, expect, it } from "vitest";
import {
  arrivalLabelCity,
  cityFromLocation,
  longitudeDeltaDegrees,
  shouldReturnCameraHome,
} from "@/lib/arrival";

describe("cityFromLocation", () => {
  it("uses the city before the first comma", () => {
    expect(cityFromLocation("Milwaukee, WI")).toBe("Milwaukee");
    expect(cityFromLocation("Los Angeles, CA")).toBe("Los Angeles");
    expect(cityFromLocation("Tokyo, Japan")).toBe("Tokyo");
  });

  it("keeps a location that has no comma", () => {
    expect(cityFromLocation("Japan")).toBe("Japan");
  });

  it("returns an empty string for blank input", () => {
    expect(cityFromLocation("   ")).toBe("");
  });
});

describe("arrivalLabelCity", () => {
  it("returns the city used on the temporary globe label", () => {
    expect(arrivalLabelCity("Milwaukee, WI")).toBe("Milwaukee");
  });
});

describe("camera home bias", () => {
  it("measures the shortest longitude distance", () => {
    expect(longitudeDeltaDegrees(-87.91, -87.91)).toBe(0);
    expect(longitudeDeltaDegrees(170, -170)).toBe(20);
  });

  it("returns home after the Milwaukee view drifts too far", () => {
    expect(shouldReturnCameraHome(-87.91)).toBe(false);
    expect(shouldReturnCameraHome(-50)).toBe(true);
  });
});
