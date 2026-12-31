import { createClient } from "@supabase/supabase-js";
import { geocodeLocation } from "../lib/geocode";

const SAMPLE_ENTRIES = [
  {
    name: "Alex R.",
    location: "Milwaukee, WI",
    dealership: "Demo Dealership Milwaukee",
  },
  {
    name: "Jordan M.",
    location: "Los Angeles, CA",
    dealership: null,
  },
  {
    name: "Kenji S.",
    location: "Tokyo, Japan",
    dealership: null,
  },
] as const;

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secret) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local before seeding.",
    );
  }

  const supabase = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  for (const sample of SAMPLE_ENTRIES) {
    const { data: existing, error: lookupError } = await supabase
      .from("globe_entries")
      .select("id")
      .eq("name", sample.name)
      .eq("location", sample.location)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }
    if (existing) {
      console.log(`Skipping existing sample: ${sample.name} (${sample.location})`);
      continue;
    }

    const geocoded = await geocodeLocation(sample.location);
    if (!geocoded) {
      throw new Error(`Could not geocode sample location: ${sample.location}`);
    }

    const { error: insertError } = await supabase.from("globe_entries").insert({
      name: sample.name,
      location: sample.location,
      lat: geocoded.lat,
      lng: geocoded.lng,
      dealership: sample.dealership,
    });

    if (insertError) {
      throw insertError;
    }

    console.log(
      `Seeded ${sample.name} at ${sample.location} (${geocoded.lat}, ${geocoded.lng})`,
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
