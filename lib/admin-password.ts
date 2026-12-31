import { getResetPassword } from "@/lib/reset-password";

export const ADMIN_COOKIE = "harley_admin";

export function getAdminPassword(): string {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  return configured || getResetPassword();
}

export function isAdminPasswordValid(value: unknown): boolean {
  return typeof value === "string" && value === getAdminPassword();
}
