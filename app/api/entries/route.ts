import { geocodeLocation } from "@/lib/geocode";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { validateEntryInput } from "@/lib/validation";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send the form as JSON." }, { status: 400 });
  }

  const parsed = validateEntryInput(payload);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const geocoded = await geocodeLocation(parsed.value.location);
    if (!geocoded) {
      return Response.json(
        {
          error:
            "Could not find that location. Try city and state, or city and country.",
        },
        { status: 422 },
      );
    }

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("globe_entries")
      .insert({
        name: parsed.value.name,
        location: parsed.value.location,
        lat: geocoded.lat,
        lng: geocoded.lng,
        dealership: parsed.value.dealership,
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to insert globe entry", error);
      return Response.json(
        { error: "Could not save your entry. Try again." },
        { status: 500 },
      );
    }

    return Response.json({ entry: data }, { status: 201 });
  } catch (error) {
    console.error("Globe entry submission failed", error);
    return Response.json(
      { error: "Could not save your entry. Try again." },
      { status: 500 },
    );
  }
}
