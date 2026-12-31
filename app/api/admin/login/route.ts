import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdminPasswordValid } from "@/lib/admin-password";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send the login request as JSON." }, { status: 400 });
  }

  const password =
    payload && typeof payload === "object" && "password" in payload
      ? (payload as { password: unknown }).password
      : undefined;

  if (!isAdminPasswordValid(password)) {
    return Response.json({ error: "Admin password is incorrect." }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, String(password), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return Response.json({ ok: true });
}
