"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  DEFAULT_EVENT_STATE,
  normalizeEventState,
  type EventState,
  type EventView,
} from "@/lib/event-hub";

async function postAdmin(body: Record<string, unknown>): Promise<EventState> {
  const response = await fetch("/api/admin/state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as { error?: string; state?: unknown };
  if (!response.ok) {
    throw new Error(payload.error ?? "Could not update the event display.");
  }
  return normalizeEventState(payload.state ?? DEFAULT_EVENT_STATE);
}

export default function AdminPanel() {
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [state, setState] = useState<EventState>(DEFAULT_EVENT_STATE);
  const [ticker, setTicker] = useState("");
  const [winnerName, setWinnerName] = useState("");
  const [winnerNumber, setWinnerNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const load = async () => {
      const session = await fetch("/api/admin/session");
      const sessionBody = (await session.json()) as { ok?: boolean };
      setUnlocked(Boolean(sessionBody.ok));

      const eventResponse = await fetch("/api/event-state", { cache: "no-store" });
      const eventBody = (await eventResponse.json()) as { state?: unknown };
      const next = normalizeEventState(eventBody.state ?? DEFAULT_EVENT_STATE);
      setState(next);
      setTicker(next.ticker);
      setWinnerName(next.raffleName ?? "");
      setWinnerNumber(next.raffleNumber ?? "");
      setReady(true);
    };

    void load();
  }, []);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error ?? "Admin password is incorrect.");
        return;
      }
      setUnlocked(true);
      setPassword("");
    } catch {
      setError("Could not sign in.");
    } finally {
      setPending(false);
    }
  };

  const run = async (body: Record<string, unknown>) => {
    setPending(true);
    setError(null);
    try {
      const next = await postAdmin(body);
      setState(next);
      setTicker(next.ticker);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update the event display.");
    } finally {
      setPending(false);
    }
  };

  if (!ready) {
    return <div className="admin-page">Loading admin…</div>;
  }

  if (!unlocked) {
    return (
      <main className="form-page">
        <form className="entry-form" onSubmit={login}>
          <p className="globe-kicker">Event control</p>
          <h1>Admin</h1>
          <p className="form-lead">Enter the staff password to control the display.</p>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" disabled={pending}>
            {pending ? "Checking…" : "Unlock admin"}
          </button>
        </form>
      </main>
    );
  }

  const setView = (view: EventView) => {
    void run({ action: "setView", view });
  };

  return (
    <main className="admin-page">
      <header className="admin-header">
        <p className="globe-kicker">Harley-Davidson Museum</p>
        <h1>Event Admin</h1>
        <p>Current view: {state.view}</p>
      </header>

      <section className="admin-section">
        <h2>Display</h2>
        <div className="admin-actions">
          <button type="button" disabled={pending} onClick={() => setView("globe")}>
            Show Globe
          </button>
          <button type="button" disabled={pending} onClick={() => setView("sponsors")}>
            Show Sponsors
          </button>
          <button type="button" disabled={pending} onClick={() => setView("raffle")}>
            Show Raffle
          </button>
        </div>
      </section>

      <section className="admin-section">
        <h2>Sponsors</h2>
        <p>{state.sponsorsPaused ? "Carousel paused" : "Carousel running"}</p>
        <div className="admin-actions">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              void run({
                action: "setSponsorsPaused",
                paused: !state.sponsorsPaused,
              })
            }
          >
            {state.sponsorsPaused ? "Resume carousel" : "Pause carousel"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void run({ action: "nextSponsor" })}
          >
            Next sponsor
          </button>
        </div>
      </section>

      <section className="admin-section">
        <h2>Raffle</h2>
        <form
          className="admin-form"
          onSubmit={(event) => {
            event.preventDefault();
            void run({
              action: "setWinner",
              name: winnerName,
              number: winnerNumber,
            });
          }}
        >
          <label>
            Winner name
            <input
              value={winnerName}
              onChange={(event) => setWinnerName(event.target.value)}
              maxLength={80}
            />
          </label>
          <label>
            Raffle number
            <input
              value={winnerNumber}
              onChange={(event) => setWinnerNumber(event.target.value)}
              maxLength={20}
            />
          </label>
          <div className="admin-actions">
            <button type="submit" disabled={pending}>
              Show winner
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setWinnerName("");
                setWinnerNumber("");
                void run({ action: "clearWinner" });
              }}
            >
              Clear Winner
            </button>
          </div>
        </form>
      </section>

      <section className="admin-section">
        <h2>Ticker</h2>
        <form
          className="admin-form"
          onSubmit={(event) => {
            event.preventDefault();
            void run({ action: "setTicker", ticker });
          }}
        >
          <label>
            Message
            <input
              value={ticker}
              onChange={(event) => setTicker(event.target.value)}
              maxLength={120}
              placeholder="8:00 Ride Out  •  9:30 Raffle"
            />
          </label>
          <button type="submit" disabled={pending}>
            Update ticker
          </button>
        </form>
      </section>

      {error ? <p className="form-error">{error}</p> : null}
    </main>
  );
}
