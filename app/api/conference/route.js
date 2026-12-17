import { allowRequest, requestKey } from "../../../lib/limit.js";
import { listConferences, loadConference, loadLatestConference } from "../../../lib/conference.js";

export const runtime = "nodejs";

export async function GET(request) {
  if (!allowRequest(`conference:${requestKey(request)}`, 40)) {
    return Response.json({ error: "Espera un momento y vuelve a intentarlo." }, { status: 429 });
  }

  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("list") === "1") {
      const list = await listConferences();
      return Response.json(list);
    }

    const year = searchParams.get("year");
    const month = searchParams.get("month");
    if (year && month) {
      if (!/^20\d{2}$/.test(year) || !/^(04|10)$/.test(month)) {
        return Response.json({ error: "Elige una sesión válida de conferencia." }, { status: 400 });
      }
      const conference = await loadConference(year, month);
      return Response.json(conference);
    }

    const conference = await loadLatestConference();
    return Response.json(conference);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudieron cargar los discursos.";
    return Response.json({ error: message }, { status: 400 });
  }
}
