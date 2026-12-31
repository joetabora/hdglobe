const DEFAULT_RESET_PASSWORD = "museum2026";

export function getResetPassword(): string {
  const configured = process.env.RESET_PASSWORD?.trim();
  return configured || DEFAULT_RESET_PASSWORD;
}

export function isResetPasswordValid(value: unknown): boolean {
  return typeof value === "string" && value === getResetPassword();
}
