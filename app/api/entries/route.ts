import { geocodeLocation } from "@/lib/geocode";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { validateEntryInput } from "@/lib/validation";

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Could not save your entry. Try again.";
}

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
      const missingTable =
        error.code === "PGRST205" ||
        error.message.toLowerCase().includes("globe_entries");
      return Response.json(
        {
          error: missingTable
            ? "The globe_entries table is missing. Run the SQL migration in Supabase."
            : "Could not save your entry to Supabase. Check SUPABASE_SECRET_KEY and the SQL migration.",
        },
        { status: 500 },
      );
    }

    return Response.json({ entry: data }, { status: 201 });
  } catch (error) {
    console.error("Globe entry submission failed", error);
    const message = errorMessage(error);

    if (message.includes("SUPABASE_SECRET_KEY") || message.includes("NEXT_PUBLIC_SUPABASE_URL")) {
      return Response.json(
        {
          error:
            "Supabase server credentials are missing. Set SUPABASE_SECRET_KEY in Vercel and redeploy.",
        },
        { status: 500 },
      );
    }

    if (message.startsWith("Geocoding request failed")) {
      return Response.json(
        {
          error:
            "Location lookup failed. Check GEOCODING_USER_AGENT in Vercel, then redeploy.",
        },
        { status: 502 },
      );
    }

    return Response.json(
      { error: "Could not save your entry. Try again." },
      { status: 500 },
    );
  }
}
