import { allowRequest, requestKey } from "../../../lib/limit.js";
import { translateToSpanish } from "../../../lib/talk.js";

export const runtime = "nodejs";

export async function POST(request) {
  if (!allowRequest(`translate:${requestKey(request)}`, 80)) {
    return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "No se pudo leer el texto." }, { status: 400 });
  }

  try {
    const spanish = await translateToSpanish(body?.text);
    return Response.json({ spanish });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo traducir.";
    return Response.json({ error: message }, { status: 400 });
  }
}
