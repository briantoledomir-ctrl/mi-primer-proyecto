import { allowRequest, requestKey } from "../../../lib/limit.js";
import { lookupWordMeanings, translateLines, translateSentence, translateText } from "../../../lib/talk.js";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "No se pudo leer el texto." }, { status: 400 });
  }

  try {
    const langpair = body?.langpair === "es|en" ? "es|en" : "en|es";
    if (body?.mode === "lines") {
      const lines = Array.isArray(body.lines) ? body.lines.map((line) => String(line || "").trim()) : [];
      if (!lines.length || lines.length > 30 || lines.some((line) => !line || line.length > 450)) {
        return Response.json({ error: "No se pudo leer el texto." }, { status: 400 });
      }
      if (!allowRequest(`translate:lines:${requestKey(request)}`, 60)) {
        return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
      }
      return Response.json({ lines: await translateLines(lines, langpair) });
    }

    const mode =
      body?.mode === "sentence" ? "sentence" : body?.mode === "lookup" ? "lookup" : "word";
    // Keep separate budgets so sentence prefetch does not starve word lookups.
    const limit = mode === "sentence" ? 90 : 60;
    if (!allowRequest(`translate:${mode}:${requestKey(request)}`, limit)) {
      return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
    }

    if (mode === "lookup") {
      const lookup = await lookupWordMeanings(body?.text, langpair);
      return Response.json({
        spanish: langpair === "en|es" ? lookup.literal : undefined,
        english: langpair === "es|en" ? lookup.literal : undefined,
        literal: lookup.literal,
        senses: lookup.senses,
        meaning: lookup.meaning,
      });
    }

    const wordIndex = Number.isFinite(Number(body?.wordIndex)) ? Number(body.wordIndex) : 0;
    const translated =
      mode === "sentence"
        ? await translateSentence(body?.text, langpair)
        : await translateText(body?.text, langpair, body?.context || "", wordIndex, body?.parallel || "");
    return Response.json({
      spanish: langpair === "en|es" ? translated : undefined,
      english: langpair === "es|en" ? translated : undefined,
      meaning: translated,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo traducir.";
    return Response.json({ error: message }, { status: 400 });
  }
}
