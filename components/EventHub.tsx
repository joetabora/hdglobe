"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import GlobeLoader from "@/components/GlobeLoader";
import sponsorsJson from "@/config/sponsors.json";
import {
  playArrivalCue,
  readMutedPreference,
  unlockArrivalAudio,
} from "@/lib/arrival-sound";
import {
  DEFAULT_EVENT_STATE,
  nextSponsorIndex,
  normalizeEventState,
  parseSponsors,
  type EventState,
} from "@/lib/event-hub";
import {
  getSupabaseBrowserClient,
  hasSupabaseBrowserConfig,
} from "@/lib/supabase-browser";

const sponsors = parseSponsors(sponsorsJson);

async function fetchEventState(): Promise<EventState> {
  const response = await fetch("/api/event-state", { cache: "no-store" });
  const body = (await response.json()) as { state?: unknown };
  return normalizeEventState(body.state ?? DEFAULT_EVENT_STATE);
}

export default function EventHub() {
  const [state, setState] = useState<EventState>(DEFAULT_EVENT_STATE);
  const [localSponsorIndex, setLocalSponsorIndex] = useState(0);
  const previousWinner = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const next = await fetchEventState();
        if (!cancelled) {
          setState(next);
          setLocalSponsorIndex(next.sponsorIndex);
        }
      } catch {
        // Keep the globe as the default view if event state is unavailable.
      }
    };

    void load();
    const poll = window.setInterval(() => {
      void load();
    }, 3000);

    if (!hasSupabaseBrowserConfig()) {
      return () => {
        cancelled = true;
        window.clearInterval(poll);
      };
    }

    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel("event-state")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "event_state" },
        (payload) => {
          const next = normalizeEventState(payload.new);
          setState(next);
          setLocalSponsorIndex(next.sponsorIndex);
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (state.view !== "sponsors" || state.sponsorsPaused || sponsors.length === 0) {
      return;
    }

    const current = sponsors[localSponsorIndex] ?? sponsors[0];
    const timer = window.setTimeout(() => {
      setLocalSponsorIndex((index) => nextSponsorIndex(index, sponsors.length));
    }, current.durationSeconds * 1000);

    return () => window.clearTimeout(timer);
  }, [localSponsorIndex, state.sponsorsPaused, state.view]);

  useEffect(() => {
    const winnerKey =
      state.raffleName && state.raffleNumber
        ? `${state.raffleNumber}:${state.raffleName}`
        : null;

    if (winnerKey && winnerKey !== previousWinner.current && state.view === "raffle") {
      void unlockArrivalAudio();
      void playArrivalCue(readMutedPreference());
    }

    previousWinner.current = winnerKey;
  }, [state.raffleName, state.raffleNumber, state.view]);

  const sponsor = useMemo(() => {
    if (sponsors.length === 0) {
      return null;
    }
    return sponsors[localSponsorIndex % sponsors.length] ?? sponsors[0];
  }, [localSponsorIndex]);

  return (
    <div className="hub-shell">
      {state.ticker ? <div className="event-ticker">{state.ticker}</div> : null}

      <div
        className={`hub-view ${state.view === "globe" ? "is-active" : ""}`}
        aria-hidden={state.view !== "globe"}
      >
        <GlobeLoader />
      </div>

      <div
        className={`hub-view hub-panel ${state.view === "sponsors" ? "is-active" : ""}`}
        aria-hidden={state.view !== "sponsors"}
      >
        {sponsor ? (
          <div className="sponsor-slide">
            {/* Sponsor logos are configured as local or remote URLs. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sponsor.logoUrl} alt={sponsor.name} />
            {sponsor.tagline ? <p>{sponsor.tagline}</p> : null}
          </div>
        ) : (
          <div className="sponsor-slide">
            <p className="globe-kicker">Sponsors</p>
            <h1>No sponsors configured</h1>
          </div>
        )}
      </div>

      <div
        className={`hub-view hub-panel ${state.view === "raffle" ? "is-active" : ""}`}
        aria-hidden={state.view !== "raffle"}
      >
        <div className="raffle-slide">
          <p className="globe-kicker">Raffle</p>
          {state.raffleName && state.raffleNumber ? (
            <>
              <p className="raffle-number">{state.raffleNumber}</p>
              <h1>{state.raffleName}</h1>
            </>
          ) : (
            <h1>Waiting for the draw</h1>
          )}
        </div>
      </div>
    </div>
  );
}
