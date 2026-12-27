import { safeFetch } from "./safe-fetch.js";
import { translateLines } from "./talk.js";
import { CALLINGS, VERIFIED_THROUGH, callingCodeFor, callingCodeFromRole } from "./leaders.js";

const MONTHS_ES = {
  "01": "enero",
  "02": "febrero",
  "03": "marzo",
  "04": "abril",
  "05": "mayo",
  "06": "junio",
  "07": "julio",
  "08": "agosto",
  "09": "septiembre",
  "10": "octubre",
  "11": "noviembre",
  "12": "diciembre",
};

const BASE = "https://www.churchofjesuschrist.org/study/general-conference";
const FIRST_YEAR = 1971;
// La Iglesia publica las conferencias en español desde abril de 1990.
const FIRST_SPANISH_YEAR = 1990;

let listCache = null;
const conferenceCache = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;

function clean(value) {
  return String(value || "")
    .replace(/&nbsp;/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function photoFromAsset(assetId) {
  if (!assetId) return null;
  return `https://www.churchofjesuschrist.org/imgs/${assetId}/full/!400,/0/default`;
}

function conferenceKey(year, month) {
  return `${year}-${month}`;
}

function labelFor(year, month) {
  const name = MONTHS_ES[month] || month;
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

// Lee las tarjetas de una conferencia. El sitio marca cada una como discurso o
// asunto administrativo solo en algunos idiomas, así que `business` se usa
// únicamente cuando viene.
export function parseTalks(html, year, month) {
  const pieces = String(html || "").split(/(?=<article class="eden-horizontal-tiles)/i);
  const talks = [];
  for (let index = 1; index < pieces.length; index += 1) {
    const before = pieces[index - 1].slice(-200);
    const block = pieces[index].split(/<\/article>/i)[0];
    const slug = block.match(new RegExp(`/study/general-conference/${year}/${month}/([a-z0-9-]+)`, "i"))?.[1];
    const speaker = clean(block.match(/eden-horizontal-tiles-body__meta--primary[^>]*>([^<]*)</)?.[1]);
    const title = clean(
      (block.match(/eden-horizontal-tiles-body__title[^>]*>([\s\S]*?)<\/(?:h\d|p|span|div)>/)?.[1] || "").replace(
        /<[^>]+>/g,
        "",
      ),
    );
    const assetId = block.match(/data-asset-id="([a-z0-9]+)"/i)?.[1] || null;
    if (!slug || !title) continue;
    talks.push({
      slug,
      speaker,
      title,
      business: /data-content-type="general-conference-business">\s*$/i.test(before),
      photo: photoFromAsset(assetId),
      url: `${BASE}/${year}/${month}/${slug}?lang=eng`,
    });
  }
  return talks;
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  const runners = Array.from({ length: Math.min(limit, items.length) }, () => run());
  await Promise.all(runners);
  return results;
}

async function fetchCallingCode(talk) {
  const page = await safeFetch(talk.url, { maxBytes: 2_500_000, timeoutMs: 10000 });
  return callingCodeFromRole(clean(page.text.match(/class="author-role"[^>]*>([^<]+)</i)?.[1]));
}

// Llamamiento tal como aparece en la página en español del discurso.
async function fetchSpanishCalling(talk) {
  try {
    const page = await safeFetch(talk.url.replace("lang=eng", "lang=spa"), { maxBytes: 2_500_000, timeoutMs: 10000 });
    return clean(page.text.match(/class="author-role"[^>]*>([^<]+)</i)?.[1]);
  } catch {
    return "";
  }
}

// Duración de cada discurso, hecha con scripts/sincronizar/duraciones.mjs.
async function loadDurations() {
  try {
    return (await import("../data/durations.json")).default;
  } catch {
    return {};
  }
}

async function newestConference() {
  const index = await safeFetch(`${BASE}?lang=eng`, { maxBytes: 2_500_000 });
  const found = [...index.text.matchAll(/\/study\/general-conference\/(\d{4})\/(04|10)\b/g)].map((match) =>
    conferenceKey(match[1], match[2]),
  );
  if (!found.length) throw new Error("No encontré la última conferencia.");
  return found.sort().at(-1);
}

export async function listConferences() {
  if (listCache && Date.now() - listCache.at < CACHE_MS) return listCache.data;

  // El índice del sitio solo enlaza las conferencias recientes. De ahí sale la
  // última, y las demás son abril y octubre de cada año desde 1971.
  const newest = await newestConference();
  const years = [];
  for (let year = Number(newest.slice(0, 4)); year >= FIRST_YEAR; year -= 1) {
    const sessions = ["10", "04"]
      .filter((month) => conferenceKey(year, month) <= newest)
      .map((month) => ({
        year: String(year),
        month,
        label: labelFor(year, month),
        season: month === "04" ? "Abril" : "Octubre",
      }));
    years.push({ year: String(year), sessions });
  }

  const data = { latest: years[0].sessions[0], years };
  listCache = { at: Date.now(), data };
  return data;
}

// Para los discursos sin título en español (los anteriores a 1990 y algunos
// sueltos) se traduce el título. Si falla, queda el título en inglés.
async function translateMissingTitles(talks) {
  const missing = talks.filter((talk) => !talk.titleSpanish);
  if (!missing.length) return;
  try {
    const translated = await translateLines(missing.map((talk) => talk.titleEnglish));
    missing.forEach((talk, index) => {
      talk.titleSpanish = translated[index];
    });
  } catch {
    /* se muestra el título en inglés */
  }
}

// La conferencia más reciente va completa, con todos los discursantes. Las
// anteriores muestran solo a la Primera Presidencia y a los apóstoles.
export async function loadConference(year, month) {
  const key = conferenceKey(year, month);
  const cached = conferenceCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;

  const { latest } = await listConferences();
  const complete = key === conferenceKey(latest.year, latest.month);

  const [english, spanish] = await Promise.all([
    safeFetch(`${BASE}/${year}/${month}?lang=eng`, { maxBytes: 2_500_000 }),
    // Si falta el español, la conferencia igual se muestra.
    Number(year) >= FIRST_SPANISH_YEAR
      ? safeFetch(`${BASE}/${year}/${month}?lang=spa`, { maxBytes: 2_500_000 }).catch(() => null)
      : null,
  ]);

  const englishTalks = parseTalks(english.text, year, month).filter((talk) => !talk.business && talk.speaker);
  if (!englishTalks.length) throw new Error("No pude leer los discursos de esa conferencia.");
  const spanishBySlug = new Map(
    parseTalks(spanish?.text, year, month).map((talk) => [talk.slug, talk.title]),
  );

  const codes = await mapPool(englishTalks, 6, async (talk) => {
    const known = callingCodeFor(talk.speaker, year, month);
    if (key <= VERIFIED_THROUGH) return known;
    try {
      return await fetchCallingCode(talk);
    } catch {
      return known;
    }
  });

  const callings = await mapPool(englishTalks, 6, async (talk, index) =>
    CALLINGS[codes[index]] || (complete ? fetchSpanishCalling(talk) : ""),
  );

  const talks = englishTalks
    .map((talk, index) => ({
      id: `${year}/${month}/${talk.slug}`,
      slug: talk.slug,
      year,
      month,
      conferenceLabel: labelFor(year, month),
      speaker: talk.speaker,
      titleEnglish: talk.title,
      titleSpanish: spanishBySlug.get(talk.slug) || "",
      photo: talk.photo,
      url: talk.url,
      calling: callings[index],
    }))
    .filter((talk, index) => complete || codes[index]);
  const durations = await loadDurations();
  talks.forEach((talk) => {
    talk.duration = durations[talk.id] || 0;
  });
  await translateMissingTitles(talks);

  const data = {
    year,
    month,
    label: labelFor(year, month),
    talks: talks.map(({ titleSpanish, ...talk }) => ({ ...talk, title: titleSpanish || talk.titleEnglish })),
  };
  conferenceCache.set(key, { at: Date.now(), data });
  return data;
}

export async function loadLatestConference() {
  const list = await listConferences();
  return loadConference(list.latest.year, list.latest.month);
}

// Todos los discursos de una década, para buscar y para ver por discursante.
export async function loadDecade(decade) {
  const list = await listConferences();
  const sessions = list.years
    .filter((item) => Math.floor(Number(item.year) / 10) * 10 === decade)
    .flatMap((item) => item.sessions);
  let failed = 0;
  const loaded = await mapPool(sessions, 6, async (session) => {
    try {
      return await loadConference(session.year, session.month);
    } catch {
      failed += 1;
      return null;
    }
  });
  if (sessions.length && failed === sessions.length) throw new Error("No se pudieron cargar los discursos.");
  return { decade, failed, talks: loaded.flatMap((conference) => conference?.talks || []) };
}
