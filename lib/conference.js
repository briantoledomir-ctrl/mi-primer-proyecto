import { safeFetch } from "./safe-fetch.js";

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

let listCache = null;
const conferenceCache = new Map();
const callingCache = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;

function clean(value) {
  return String(value || "")
    .replace(/&nbsp;/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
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

function parseTalks(html, year, month) {
  const items = [...html.matchAll(/<li data-content-type="general-conference-talk">([\s\S]*?)<\/li>/gi)];
  const talks = [];
  for (const item of items) {
    const block = item[1];
    const href = block.match(new RegExp(`/study/general-conference/${year}/${month}/([a-z0-9-]+)`, "i"))?.[1];
    const speaker = clean(block.match(/eden-horizontal-tiles-body__meta--primary">([^<]*)</)?.[1]);
    const title = clean(block.match(/eden-horizontal-tiles-body__title">([^<]*)</)?.[1]);
    const assetId = block.match(/data-asset-id="([a-z0-9]+)"/i)?.[1] || null;
    if (!href || !title) continue;
    talks.push({
      slug: href,
      speaker,
      title,
      photo: photoFromAsset(assetId),
      url: `https://www.churchofjesuschrist.org/study/general-conference/${year}/${month}/${href}?lang=eng`,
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

async function fetchCalling(year, month, slug) {
  const key = `${year}/${month}/${slug}`;
  if (callingCache.has(key)) return callingCache.get(key);
  try {
    const page = await safeFetch(
      `https://www.churchofjesuschrist.org/study/general-conference/${year}/${month}/${slug}?lang=spa`,
      { maxBytes: 1_800_000, timeoutMs: 10000 },
    );
    const calling = clean(page.text.match(/class="author-role"[^>]*>([^<]+)</i)?.[1] || "");
    callingCache.set(key, calling);
    return calling;
  } catch {
    callingCache.set(key, "");
    return "";
  }
}

export async function listConferences() {
  if (listCache && Date.now() - listCache.at < CACHE_MS) return listCache.data;

  const index = await safeFetch("https://www.churchofjesuschrist.org/study/general-conference?lang=eng", {
    maxBytes: 2_500_000,
  });
  const found = [...index.text.matchAll(/\/study\/general-conference\/(20\d{2})\/(\d{2})/g)].map((match) => ({
    year: match[1],
    month: match[2],
  }));
  const unique = [...new Map(found.map((item) => [conferenceKey(item.year, item.month), item])).values()];
  unique.sort((a, b) => conferenceKey(b.year, b.month).localeCompare(conferenceKey(a.year, a.month)));

  const byYear = new Map();
  for (const item of unique) {
    if (!byYear.has(item.year)) byYear.set(item.year, []);
    byYear.get(item.year).push({
      year: item.year,
      month: item.month,
      label: labelFor(item.year, item.month),
      season: item.month === "04" ? "Abril" : item.month === "10" ? "Octubre" : labelFor(item.year, item.month),
    });
  }

  const years = [...byYear.entries()].map(([year, sessions]) => ({
    year,
    sessions: sessions.sort((a, b) => b.month.localeCompare(a.month)),
  }));

  const data = {
    latest: unique[0] || null,
    years,
    sessions: unique.map((item) => ({
      year: item.year,
      month: item.month,
      label: labelFor(item.year, item.month),
    })),
  };
  listCache = { at: Date.now(), data };
  return data;
}

export async function loadConference(year, month) {
  const key = conferenceKey(year, month);
  const cached = conferenceCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;

  const base = `https://www.churchofjesuschrist.org/study/general-conference/${year}/${month}`;
  const [english, spanish] = await Promise.all([
    safeFetch(`${base}?lang=eng`, { maxBytes: 2_500_000 }),
    safeFetch(`${base}?lang=spa`, { maxBytes: 2_500_000 }),
  ]);

  const englishTalks = parseTalks(english.text, year, month);
  const spanishTalks = parseTalks(spanish.text, year, month);
  const spanishBySlug = new Map(spanishTalks.map((talk) => [talk.slug, talk]));

  const talksBase = englishTalks.map((talk) => {
    const translated = spanishBySlug.get(talk.slug);
    return {
      slug: talk.slug,
      speaker: translated?.speaker || talk.speaker,
      title: translated?.title || talk.title,
      titleEnglish: talk.title,
      speakerEnglish: talk.speaker,
      photo: talk.photo || translated?.photo || null,
      url: talk.url,
      calling: "",
    };
  });

  if (!talksBase.length) throw new Error("No pude leer los discursos de esa conferencia.");

  const talks = await mapPool(talksBase, 6, async (talk) => ({
    ...talk,
    calling: await fetchCalling(year, month, talk.slug),
  }));

  const data = {
    year,
    month,
    label: labelFor(year, month),
    talks,
  };
  conferenceCache.set(key, { at: Date.now(), data });
  return data;
}

export async function loadLatestConference() {
  const list = await listConferences();
  if (!list.latest) throw new Error("No encontré la última conferencia.");
  return loadConference(list.latest.year, list.latest.month);
}
