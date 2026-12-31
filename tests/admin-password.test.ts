import { afterEach, describe, expect, it } from "vitest";
import { getAdminPassword, isAdminPasswordValid } from "@/lib/admin-password";

describe("admin password", () => {
  const originalAdmin = process.env.ADMIN_PASSWORD;
  const originalReset = process.env.RESET_PASSWORD;

  afterEach(() => {
    if (originalAdmin === undefined) {
      delete process.env.ADMIN_PASSWORD;
    } else {
      process.env.ADMIN_PASSWORD = originalAdmin;
    }
    if (originalReset === undefined) {
      delete process.env.RESET_PASSWORD;
    } else {
      process.env.RESET_PASSWORD = originalReset;
    }
  });

  it("uses ADMIN_PASSWORD when it is set", () => {
    process.env.ADMIN_PASSWORD = "hub-staff";
    expect(getAdminPassword()).toBe("hub-staff");
    expect(isAdminPasswordValid("hub-staff")).toBe(true);
  });

  it("falls back to the reset password", () => {
    delete process.env.ADMIN_PASSWORD;
    process.env.RESET_PASSWORD = "museum2026";
    expect(getAdminPassword()).toBe("museum2026");
  });
});
