import { hasAdminSession } from "@/lib/admin-session";
import {
  isEventView,
  nextSponsorIndex,
  parseSponsors,
  validateTicker,
  validateWinner,
} from "@/lib/event-hub";
import { readEventState, writeEventState } from "@/lib/event-state-server";
import sponsorsJson from "@/config/sponsors.json";

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin login required." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send the admin request as JSON." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return Response.json({ error: "Send an admin action." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const action = body.action;

  try {
    if (action === "setView") {
      if (!isEventView(body.view)) {
        return Response.json({ error: "Choose Globe, Sponsors, or Raffle." }, { status: 400 });
      }
      return Response.json({ state: await writeEventState({ view: body.view }) });
    }

    if (action === "setTicker") {
      const ticker = validateTicker(body.ticker);
      if (ticker === null) {
        return Response.json(
          { error: "Ticker text must be 120 characters or fewer." },
          { status: 400 },
        );
      }
      return Response.json({ state: await writeEventState({ ticker }) });
    }

    if (action === "setWinner") {
      const winner = validateWinner(body);
      if (!winner.ok) {
        return Response.json({ error: winner.error }, { status: 400 });
      }
      return Response.json({
        state: await writeEventState({
          raffle_name: winner.name,
          raffle_number: winner.number,
          view: "raffle",
        }),
      });
    }

    if (action === "clearWinner") {
      return Response.json({
        state: await writeEventState({
          raffle_name: null,
          raffle_number: null,
        }),
      });
    }

    if (action === "setSponsorsPaused") {
      return Response.json({
        state: await writeEventState({
          sponsors_paused: Boolean(body.paused),
        }),
      });
    }

    if (action === "nextSponsor") {
      const current = await readEventState();
      const sponsors = parseSponsors(sponsorsJson);
      return Response.json({
        state: await writeEventState({
          sponsor_index: nextSponsorIndex(current.sponsorIndex, sponsors.length),
        }),
      });
    }

    return Response.json({ error: "Unknown admin action." }, { status: 400 });
  } catch (error) {
    console.error("Admin state update failed", error);
    return Response.json(
      { error: "Could not update the event display. Run the event hub SQL migration." },
      { status: 500 },
    );
  }
}
