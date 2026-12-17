import { allowRequest, requestKey } from "../../../lib/limit.js";
import { loadLatestConference } from "../../../lib/conference.js";

export const runtime = "nodejs";

export async function GET(request) {
  if (!allowRequest(`conference:${requestKey(request)}`, 30)) {
    return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
  }

  try {
    const conference = await loadLatestConference();
    return Response.json(conference);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudieron cargar los discursos.";
    return Response.json({ error: message }, { status: 400 });
  }
}
