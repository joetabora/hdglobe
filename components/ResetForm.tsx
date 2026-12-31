"use client";

import { FormEvent, useState } from "react";

type ResetFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

export default function ResetForm({ onSuccess, onCancel }: ResetFormProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(body.error ?? "Could not reset the globe.");
        return;
      }

      setDone(true);
      onSuccess?.();
    } catch {
      setError("Could not reset the globe.");
    } finally {
      setPending(false);
    }
  };

  if (done) {
    return (
      <div className="form-success">
        <p className="globe-kicker">Harley-Davidson Museum</p>
        <h1>Globe reset</h1>
        <p>All rider check-ins have been cleared.</p>
      </div>
    );
  }

  return (
    <form className="entry-form" onSubmit={onSubmit}>
      <p className="globe-kicker">Event control</p>
      <h1>Reset globe</h1>
      <p className="form-lead">
        Enter the staff password to clear every check-in from the Live Rider Map.
      </p>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <button type="submit" disabled={pending}>
        {pending ? "Resetting…" : "Clear all entries"}
      </button>
      {onCancel ? (
        <button type="button" className="reset-cancel" onClick={onCancel}>
          Cancel
        </button>
      ) : null}
    </form>
  );
}
