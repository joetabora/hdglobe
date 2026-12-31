import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { isResetPasswordValid } from "@/lib/reset-password";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send the reset request as JSON." }, { status: 400 });
  }

  const password =
    payload && typeof payload === "object" && "password" in payload
      ? (payload as { password: unknown }).password
      : undefined;

  if (!isResetPasswordValid(password)) {
    return Response.json({ error: "Reset password is incorrect." }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { error } = await supabase
      .from("globe_entries")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (error) {
      console.error("Failed to reset globe entries", error);
      return Response.json(
        { error: "Could not reset globe entries." },
        { status: 500 },
      );
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Globe reset failed", error);
    return Response.json(
      { error: "Could not reset globe entries." },
      { status: 500 },
    );
  }
}
