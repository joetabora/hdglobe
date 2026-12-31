"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import ResetForm from "@/components/ResetForm";
import {
  AUTO_ROTATE_SPEED,
  CAMERA_HOME_CHECK_MS,
  CAMERA_HOME_RETURN_MS,
  HARLEY_ORANGE,
  LABEL_MS,
  MILWAUKEE_VIEW,
  PULSE_MS,
  arrivalLabelCity,
  shouldReturnCameraHome,
} from "@/lib/arrival";
import {
  playArrivalCue,
  readMutedPreference,
  unlockArrivalAudio,
  writeMutedPreference,
} from "@/lib/arrival-sound";
import {
  getSupabaseBrowserClient,
  hasSupabaseBrowserConfig,
} from "@/lib/supabase-browser";
import {
  formatRecentArrival,
  hasDealership,
  recentArrivals,
} from "@/lib/recent-arrivals";
import type { GlobeEntry } from "@/lib/types";
import { isGlobeEntry } from "@/lib/validation";

type LabelEntry = GlobeEntry & { city: string };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function ringColor() {
  return (t: number) => `rgba(255, 107, 0, ${Math.max(0, 1 - t)})`;
}

function createLabelElement(item: object) {
  const entry = item as LabelEntry;
  const el = document.createElement("div");
  el.className = "globe-name-label";

  const name = document.createElement("strong");
  name.textContent = entry.name;
  el.appendChild(name);

  if (entry.city) {
    const city = document.createElement("span");
    city.textContent = entry.city;
    el.appendChild(city);
  }

  return el;
}

function hideOrShowLabel(el: HTMLElement, isVisible: boolean) {
  el.style.visibility = isVisible ? "visible" : "hidden";
}

export default function GlobeCanvas() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(readMutedPreference());
  const cameraTimersRef = useRef<number[]>([]);
  const configured = hasSupabaseBrowserConfig();
  const [entries, setEntries] = useState<GlobeEntry[]>([]);
  const [visibleLabelIds, setVisibleLabelIds] = useState<string[]>([]);
  const [pulseIds, setPulseIds] = useState<string[]>([]);
  const [muted, setMuted] = useState(() => readMutedPreference());
  const [resetOpen, setResetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen] = useState(() => document.fullscreenEnabled);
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
    const syncFullscreen = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      setSize({ width: window.innerWidth, height: window.innerHeight });
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  useEffect(() => {
    const unlock = () => {
      void unlockArrivalAudio();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    const pressed = new Set<string>();

    const onKeyDown = (event: KeyboardEvent) => {
      pressed.add(event.key.toLowerCase());
      if (
        event.shiftKey &&
        pressed.has("r") &&
        pressed.has("e") &&
        !(event.target instanceof HTMLInputElement) &&
        !(event.target instanceof HTMLTextAreaElement)
      ) {
        setResetOpen(true);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      pressed.delete(event.key.toLowerCase());
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const presentArrival = useCallback((entry: GlobeEntry) => {
    setPulseIds((current) =>
      current.includes(entry.id) ? current : [...current, entry.id],
    );
    setVisibleLabelIds((current) =>
      current.includes(entry.id) ? current : [...current, entry.id],
    );

    window.setTimeout(() => {
      setPulseIds((current) => current.filter((id) => id !== entry.id));
    }, PULSE_MS);

    window.setTimeout(() => {
      setVisibleLabelIds((current) => current.filter((id) => id !== entry.id));
    }, LABEL_MS);

    void playArrivalCue(mutedRef.current);
  }, []);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let cancelled = false;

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

      setEntries((data ?? []).filter(isGlobeEntry));
      setStatus(null);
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
          presentArrival(entry);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "globe_entries" },
        () => {
          void loadEntries();
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [configured, presentArrival]);

  const labels: LabelEntry[] = useMemo(
    () =>
      entries
        .filter((entry) => visibleLabelIds.includes(entry.id))
        .map((entry) => ({ ...entry, city: arrivalLabelCity(entry.location) })),
    [entries, visibleLabelIds],
  );

  const pulses = useMemo(
    () => entries.filter((entry) => pulseIds.includes(entry.id)),
    [entries, pulseIds],
  );

  const arrivals = useMemo(() => recentArrivals(entries), [entries]);

  const handleReady = () => {
    const globe = globeRef.current;
    if (!globe) {
      return;
    }

    cameraTimersRef.current.forEach((timer) => {
      window.clearInterval(timer);
      window.clearTimeout(timer);
    });
    cameraTimersRef.current = [];

    globe.pointOfView(MILWAUKEE_VIEW, 0);
    const controls = globe.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = AUTO_ROTATE_SPEED;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    const homeTimer = window.setInterval(() => {
      const current = globeRef.current;
      if (!current) {
        return;
      }

      const pov = current.pointOfView();
      if (!shouldReturnCameraHome(pov.lng)) {
        return;
      }

      const currentControls = current.controls();
      currentControls.autoRotate = false;
      current.pointOfView(MILWAUKEE_VIEW, CAMERA_HOME_RETURN_MS);
      const resumeTimer = window.setTimeout(() => {
        const latest = globeRef.current;
        if (latest) {
          latest.controls().autoRotate = true;
        }
      }, CAMERA_HOME_RETURN_MS + 200);
      cameraTimersRef.current.push(resumeTimer);
    }, CAMERA_HOME_CHECK_MS);

    cameraTimersRef.current.push(homeTimer);
  };

  useEffect(() => {
    return () => {
      cameraTimersRef.current.forEach((timer) => {
        window.clearInterval(timer);
        window.clearTimeout(timer);
      });
      cameraTimersRef.current = [];
    };
  }, []);

  const toggleFullscreen = async () => {
    const shell = shellRef.current;
    if (!shell || !document.fullscreenEnabled) {
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await shell.requestFullscreen();
      }
    } catch {
      setToast("Fullscreen is not available in this browser.");
    }
  };

  const toggleMuted = async () => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    writeMutedPreference(nextMuted);
    if (!nextMuted) {
      await unlockArrivalAudio();
    }
  };

  return (
    <div className="globe-shell" ref={shellRef}>
      {size.width > 0 && size.height > 0 ? (
        <Globe
          ref={globeRef}
          width={size.width}
          height={size.height}
          backgroundColor="#050505"
          backgroundImageUrl="/globe/night-sky.png"
          globeImageUrl="/globe/earth-night.jpg"
          bumpImageUrl="/globe/earth-topology.png"
          atmosphereColor={HARLEY_ORANGE}
          atmosphereAltitude={0.14}
          pointsData={entries}
          pointLat="lat"
          pointLng="lng"
          pointColor={(point) =>
            hasDealership(point as GlobeEntry) ? "#FF8F3D" : HARLEY_ORANGE
          }
          pointAltitude={0.012}
          pointRadius={(point) =>
            hasDealership(point as GlobeEntry) ? 0.48 : 0.38
          }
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
          ringsData={pulses}
          ringLat="lat"
          ringLng="lng"
          ringColor={ringColor}
          ringMaxRadius={3}
          ringPropagationSpeed={2.5}
          ringRepeatPeriod={0}
          htmlElementsData={labels}
          htmlLat="lat"
          htmlLng="lng"
          htmlAltitude={0.045}
          htmlElement={createLabelElement}
          htmlElementVisibilityModifier={hideOrShowLabel}
          onGlobeReady={handleReady}
        />
      ) : null}

      <header className="globe-hud">
        <p className="globe-kicker">Harley-Davidson Museum</p>
        <h1>Harley Globe</h1>
        <p className="globe-subtitle">Live Rider Map</p>
        <p className="globe-count">
          <span>{entries.length}</span>
          {entries.length === 1 ? " rider" : " riders"}
        </p>
        {status ? <p className="globe-status">{status}</p> : null}
      </header>

      <div className="globe-controls">
        {canFullscreen ? (
          <button
            type="button"
            className="globe-mute"
            onClick={() => {
              void toggleFullscreen();
            }}
            aria-pressed={fullscreen}
          >
            {fullscreen ? "Exit full screen" : "Full screen"}
          </button>
        ) : null}
        <button
          type="button"
          className="globe-mute"
          onClick={() => {
            void toggleMuted();
          }}
          aria-pressed={muted}
        >
          {muted ? "Sound off" : "Sound on"}
        </button>
      </div>

      {arrivals.length > 0 ? (
        <aside className="recent-arrivals" aria-label="Recent arrivals">
          <p>Recent arrivals</p>
          <ul>
            {arrivals.map((entry) => (
              <li key={entry.id}>{formatRecentArrival(entry)}</li>
            ))}
          </ul>
        </aside>
      ) : null}

      {resetOpen ? (
        <div className="reset-overlay">
          <ResetForm
            onSuccess={() => {
              setEntries([]);
              setVisibleLabelIds([]);
              setPulseIds([]);
              setResetOpen(false);
              setToast("Globe reset. All check-ins were cleared.");
            }}
            onCancel={() => setResetOpen(false)}
          />
        </div>
      ) : null}

      {toast ? <p className="globe-toast">{toast}</p> : null}
    </div>
  );
}
