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

let cache = null;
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

async function latestConference() {
  const index = await safeFetch("https://www.churchofjesuschrist.org/study/general-conference?lang=eng", {
    maxBytes: 2_500_000,
  });
  const found = [...index.text.matchAll(/\/study\/general-conference\/(20\d{2})\/(\d{2})/g)].map((match) => ({
    year: match[1],
    month: match[2],
  }));
  found.sort((a, b) => `${b.year}${b.month}`.localeCompare(`${a.year}${a.month}`));
  if (!found.length) throw new Error("No encontré la última conferencia.");
  return found[0];
}

export async function loadLatestConference() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;

  const { year, month } = await latestConference();
  const base = `https://www.churchofjesuschrist.org/study/general-conference/${year}/${month}`;
  const [english, spanish] = await Promise.all([
    safeFetch(`${base}?lang=eng`, { maxBytes: 2_500_000 }),
    safeFetch(`${base}?lang=spa`, { maxBytes: 2_500_000 }),
  ]);

  const englishTalks = parseTalks(english.text, year, month);
  const spanishTalks = parseTalks(spanish.text, year, month);
  const spanishBySlug = new Map(spanishTalks.map((talk) => [talk.slug, talk]));

  const talks = englishTalks.map((talk) => {
    const translated = spanishBySlug.get(talk.slug);
    return {
      slug: talk.slug,
      speaker: translated?.speaker || talk.speaker,
      title: translated?.title || talk.title,
      titleEnglish: talk.title,
      speakerEnglish: talk.speaker,
      photo: talk.photo || translated?.photo || null,
      url: talk.url,
    };
  });

  if (!talks.length) throw new Error("No pude leer los discursos de la última conferencia.");

  const data = {
    year,
    month,
    label: `${MONTHS_ES[month] || month} ${year}`,
    talks,
  };
  cache = { at: Date.now(), data };
  return data;
}
