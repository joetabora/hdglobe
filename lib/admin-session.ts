import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdminPasswordValid } from "@/lib/admin-password";

export async function hasAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  return isAdminPasswordValid(cookieStore.get(ADMIN_COOKIE)?.value);
}
