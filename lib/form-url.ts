export function getFormUrl(appUrl: string): string {
  const trimmed = appUrl.trim().replace(/\/+$/, "");
  if (!trimmed) {
    throw new Error("NEXT_PUBLIC_APP_URL is empty.");
  }
  return `${trimmed}/form`;
}
