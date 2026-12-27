import { allowRequest, requestKey } from "../../../lib/limit.js";
import { loadTalk } from "../../../lib/talk.js";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  if (!allowRequest(`talk:${requestKey(request)}`, 20)) {
    return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "No se pudo leer el enlace." }, { status: 400 });
  }

  try {
    const talk = await loadTalk(body?.url);
    return Response.json(talk);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo cargar el discurso.";
    return Response.json({ error: message }, { status: 400 });
  }
}
