import { DEFAULT_EVENT_STATE } from "@/lib/event-hub";
import { readEventState } from "@/lib/event-state-server";

export async function GET() {
  try {
    const state = await readEventState();
    return Response.json({ state });
  } catch (error) {
    console.error("Event state request failed", error);
    return Response.json({ state: DEFAULT_EVENT_STATE });
  }
}
