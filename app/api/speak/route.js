import { allowRequest, requestKey } from "../../../lib/limit.js";
import { speakAudio } from "../../../lib/talk.js";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  if (!allowRequest(`speak:${requestKey(request)}`, 90)) {
    return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "No se pudo leer el texto." }, { status: 400 });
  }

  try {
    const lang = body?.lang === "es" ? "es" : "en";
    const audio = await speakAudio(body?.text, lang);
    return new Response(audio, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar la voz.";
    return Response.json({ error: message }, { status: 400 });
  }
}
