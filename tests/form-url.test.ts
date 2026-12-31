import { describe, expect, it } from "vitest";
import { getFormUrl } from "@/lib/form-url";

describe("getFormUrl", () => {
  it("builds one static form URL from the app URL", () => {
    expect(getFormUrl("https://harley-globe.example")).toBe(
      "https://harley-globe.example/form",
    );
  });

  it("strips a trailing slash so the QR code stays a single URL", () => {
    expect(getFormUrl("http://localhost:3000/")).toBe("http://localhost:3000/form");
  });
});
