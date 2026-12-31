"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import {
  getSupabaseBrowserClient,
  hasSupabaseBrowserConfig,
} from "@/lib/supabase-browser";
import type { GlobeEntry } from "@/lib/types";
import { isGlobeEntry } from "@/lib/validation";

const HARLEY_ORANGE = "#FF6600";
const LABEL_MS = 6000;

type LabelEntry = GlobeEntry & { text: string };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function GlobeCanvas() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const configured = hasSupabaseBrowserConfig();
  const [entries, setEntries] = useState<GlobeEntry[]>([]);
  const [visibleLabelIds, setVisibleLabelIds] = useState<string[]>([]);
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const [status, setStatus] = useState<string | null>(
    configured
      ? null
      : "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
  );

  useEffect(() => {
    const updateSize = () => {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let cancelled = false;

    const showLabel = (id: string) => {
      setVisibleLabelIds((current) =>
        current.includes(id) ? current : [...current, id],
      );
      window.setTimeout(() => {
        setVisibleLabelIds((current) => current.filter((labelId) => labelId !== id));
      }, LABEL_MS);
    };

    const loadEntries = async () => {
      const { data, error } = await supabase
        .from("globe_entries")
        .select("id, name, location, lat, lng, dealership, created_at")
        .order("created_at", { ascending: true });

      if (cancelled) {
        return;
      }
      if (error) {
        setStatus("Could not load globe entries from Supabase.");
        return;
      }

      const rows = (data ?? []).filter(isGlobeEntry);
      setEntries(rows);
      setStatus(null);
      rows.slice(-3).forEach((entry) => showLabel(entry.id));
    };

    void loadEntries();

    const channel = supabase
      .channel("globe-entries")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "globe_entries" },
        (payload) => {
          if (!isGlobeEntry(payload.new)) {
            return;
          }
          const entry = payload.new;
          setEntries((current) =>
            current.some((row) => row.id === entry.id)
              ? current
              : [...current, entry],
          );
          showLabel(entry.id);
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [configured]);

  const labels: LabelEntry[] = useMemo(
    () =>
      entries
        .filter((entry) => visibleLabelIds.includes(entry.id))
        .map((entry) => ({ ...entry, text: entry.name })),
    [entries, visibleLabelIds],
  );

  const handleReady = () => {
    const globe = globeRef.current;
    if (!globe) {
      return;
    }
    globe.pointOfView({ lat: 18, lng: -30, altitude: 2.2 }, 0);
    const controls = globe.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
  };

  return (
    <div className="globe-shell">
      {size.width > 0 && size.height > 0 ? (
        <Globe
          ref={globeRef}
          width={size.width}
          height={size.height}
          backgroundColor="#000000"
          backgroundImageUrl="/globe/night-sky.png"
          globeImageUrl="/globe/earth-night.jpg"
          bumpImageUrl="/globe/earth-topology.png"
          atmosphereColor={HARLEY_ORANGE}
          atmosphereAltitude={0.18}
          pointsData={entries}
          pointLat="lat"
          pointLng="lng"
          pointColor={() => HARLEY_ORANGE}
          pointAltitude={0.012}
          pointRadius={0.42}
          pointResolution={16}
          pointsMerge={false}
          pointsTransitionDuration={800}
          pointLabel={(point) => {
            const entry = point as GlobeEntry;
            const dealership = entry.dealership
              ? `<div>${escapeHtml(entry.dealership)}</div>`
              : "";
            return `<div class="globe-tooltip"><strong>${escapeHtml(entry.name)}</strong><div>${escapeHtml(entry.location)}</div>${dealership}</div>`;
          }}
          ringsData={entries}
          ringLat="lat"
          ringLng="lng"
          ringColor={() => HARLEY_ORANGE}
          ringMaxRadius={2.4}
          ringPropagationSpeed={1.2}
          ringRepeatPeriod={1400}
          htmlElementsData={labels}
          htmlLat="lat"
          htmlLng="lng"
          htmlAltitude={0.04}
          htmlElement={(item) => {
            const entry = item as LabelEntry;
            const el = document.createElement("div");
            el.className = "globe-name-label";
            el.textContent = entry.name;
            return el;
          }}
          htmlElementVisibilityModifier={(el, isVisible) => {
            el.style.opacity = isVisible ? "1" : "0";
          }}
          onGlobeReady={handleReady}
        />
      ) : null}

      <header className="globe-hud">
        <p className="globe-kicker">Harley-Davidson</p>
        <h1>Harley Globe</h1>
        <p className="globe-count">
          {entries.length} {entries.length === 1 ? "rider" : "riders"} on the map
        </p>
        {status ? <p className="globe-status">{status}</p> : null}
      </header>
    </div>
  );
}
