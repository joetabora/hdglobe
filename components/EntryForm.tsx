"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

export default function EntryForm() {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [dealership, setDealership] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    nameInputRef.current?.focus();
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, location, dealership }),
      });
      const body = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(body.error ?? "The check-in could not be saved. Try again.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("The check-in could not be saved. Try again.");
    } finally {
      setPending(false);
    }
  };

  if (submitted) {
    return (
      <div className="form-success">
        <p className="globe-kicker">Harley-Davidson Museum</p>
        <h1>You’re on the globe</h1>
        <p>{name}</p>
      </div>
    );
  }

  return (
    <form className="entry-form" onSubmit={onSubmit}>
      <p className="globe-kicker">Harley-Davidson Museum</p>
      <h1>Visitor Check-In</h1>
      <p className="form-lead">
        Enter your name and location. Your light will appear on the Live Rider
        Map.
      </p>

      <label>
        Name
        <input
          ref={nameInputRef}
          name="name"
          autoComplete="name"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={80}
        />
      </label>

      <label>
        City and state, or country
        <input
          name="location"
          autoComplete="address-level2"
          placeholder="Milwaukee, WI"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          required
          maxLength={120}
        />
      </label>

      <label>
        <span>
          Harley-Davidson dealership <span>(optional)</span>
        </span>
        <input
          name="dealership"
          value={dealership}
          onChange={(event) => setDealership(event.target.value)}
          maxLength={120}
        />
      </label>

      {error ? <p className="form-error">{error}</p> : null}

      <button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Submit check-in"}
      </button>

      <p className="form-attribution">
        Location lookup uses OpenStreetMap data via Nominatim.
      </p>
    </form>
  );
}
