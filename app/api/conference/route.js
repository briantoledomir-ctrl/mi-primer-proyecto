import { allowRequest, requestKey } from "../../../lib/limit.js";
import { isSource, loadSource } from "../../../lib/sources.js";
import { listConferences, loadConference, loadDecade, loadLatestConference } from "../../../lib/conference.js";

export const runtime = "nodejs";
export const maxDuration = 60;

// Las conferencias pasadas casi no cambian: la nube guarda la respuesta un día
// y la renueva sola, para que abrir la app sea rápido para todos.
const CACHED = { "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800" };

export async function GET(request) {
  if (!allowRequest(`conference:${requestKey(request)}`, 40)) {
    return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
  }

  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("list") === "1") {
      const list = await listConferences();
      return Response.json(list, { headers: CACHED });
    }

    const source = searchParams.get("source");
    if (source) {
      if (!isSource(source)) return Response.json({ error: "Elige una fuente válida." }, { status: 400 });
      return Response.json(await loadSource(source), { headers: CACHED });
    }

    const decade = searchParams.get("decade");
    if (decade) {
      if (!/^(19[7-9]0|20\d0)$/.test(decade)) {
        return Response.json({ error: "Elige una década válida." }, { status: 400 });
      }
      const data = await loadDecade(Number(decade));
      return Response.json(data, { headers: data.failed ? { "Cache-Control": "no-store" } : CACHED });
    }

    const year = searchParams.get("year");
    const month = searchParams.get("month");
    if (year && month) {
      if (!/^(19[7-9]\d|20\d{2})$/.test(year) || !/^(04|10)$/.test(month)) {
        return Response.json({ error: "Elige una sesión válida de conferencia." }, { status: 400 });
      }
      const conference = await loadConference(year, month);
      return Response.json(conference, { headers: CACHED });
    }

    const conference = await loadLatestConference();
    return Response.json(conference, { headers: CACHED });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudieron cargar los discursos.";
    return Response.json({ error: message }, { status: 400 });
  }
}
