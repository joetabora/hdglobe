import { afterEach, describe, expect, it } from "vitest";
import { getResetPassword, isResetPasswordValid } from "@/lib/reset-password";

describe("reset password", () => {
  const original = process.env.RESET_PASSWORD;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.RESET_PASSWORD;
    } else {
      process.env.RESET_PASSWORD = original;
    }
  });

  it("uses the environment variable when it is set", () => {
    process.env.RESET_PASSWORD = "staff-only";
    expect(getResetPassword()).toBe("staff-only");
    expect(isResetPasswordValid("staff-only")).toBe(true);
    expect(isResetPasswordValid("museum2026")).toBe(false);
  });

  it("falls back to the museum default when unset", () => {
    delete process.env.RESET_PASSWORD;
    expect(getResetPassword()).toBe("museum2026");
    expect(isResetPasswordValid("museum2026")).toBe(true);
  });
});
