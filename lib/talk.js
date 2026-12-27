import { assertAllowedUrl, safeFetch, safeFetchJson } from "./safe-fetch.js";
import {
  cuesFromPlainText,
  parseVtt,
  parseYoutubeJson3,
  resegmentCuesByPunctuation,
} from "./captions.js";
import { BYU_HOST, loadByuPage } from "./byu.js";
import { loadTimedCues } from "./timings.js";

const MONTHS = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
  enero: "01",
  febrero: "02",
  marzo: "03",
  abril: "04",
  mayo: "05",
  junio: "06",
  julio: "07",
  agosto: "08",
  septiembre: "09",
  setiembre: "09",
  octubre: "10",
  noviembre: "11",
  diciembre: "12",
};

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const CHURCH_HOSTS = new Set(["www.churchofjesuschrist.org", "churchofjesuschrist.org"]);
const YOUTUBE_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
]);

function decodeEntities(value) {
  return String(value || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

function stripTags(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function churchLang(url) {
  const lang = url.searchParams.get("lang") || "eng";
  return lang.toLowerCase().startsWith("spa") ? "spa" : "eng";
}

function withLang(rawUrl, lang) {
  const url = new URL(rawUrl);
  url.searchParams.set("lang", lang);
  return url.toString();
}

function extractYoutubeId(url) {
  if (url.hostname === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] || "";
    return YOUTUBE_ID.test(id) ? id : null;
  }
  const fromQuery = url.searchParams.get("v");
  if (fromQuery && YOUTUBE_ID.test(fromQuery)) return fromQuery;
  const parts = url.pathname.split("/").filter(Boolean);
  const marker = parts.findIndex((part) => ["embed", "shorts", "live", "v"].includes(part));
  if (marker >= 0 && YOUTUBE_ID.test(parts[marker + 1] || "")) return parts[marker + 1];
  return null;
}

export function extractChurchVideo(html) {
  const asset =
    html.match(/binary-lookup\.churchofjesuschrist\.org\/v1\/assets\/([a-z0-9]+)/i)?.[1] ||
    html.match(/<video[^>]*data-asset-id="([a-z0-9]+)"/i)?.[1] ||
    html.match(/data-asset-id=\\"([a-z0-9]+)\\"/)?.[1] ||
    null;
  const mp4 =
    html.match(/https:\/\/binary-lookup\.churchofjesuschrist\.org\/v1\/assets\/[a-z0-9]+\/720\/default\.mp4/i)?.[0] ||
    html.match(/https:\/\/binary-lookup\.churchofjesuschrist\.org\/v1\/assets\/[a-z0-9]+\/360\/default\.mp4/i)?.[0] ||
    (asset ? `https://binary-lookup.churchofjesuschrist.org/v1/assets/${asset}/720/default.mp4` : null);
  const mp4High =
    html.match(/https:\/\/binary-lookup\.churchofjesuschrist\.org\/v1\/assets\/[a-z0-9]+\/1080\/default\.mp4/i)?.[0] || null;
  const durationMs = Number(
    html.match(/data-duration="(\d+)"/)?.[1] || html.match(/data-duration=\\"(\d+)\\"/)?.[1] || 0,
  );
  return {
    asset,
    mp4,
    mp4High,
    vtt: asset ? `https://binary-lookup.churchofjesuschrist.org/v1/assets/${asset}/default/default.vtt` : null,
    duration: durationMs > 1000 ? durationMs / 1000 : durationMs,
  };
}

function extractChurchMeta(html) {
  const title =
    stripTags(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || "") ||
    stripTags(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "") ||
    "Discurso";
  const speaker = stripTags(html.match(/class="author-name"[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "");
  return { title, speaker };
}

export function extractChurchParagraphs(html) {
  const bodyMatch = html.match(/<div class="body"[^>]*>([\s\S]*?)<footer/i);
  const region = bodyMatch ? bodyMatch[1] : html;
  const withoutHeader = region.replace(/<header[\s\S]*?<\/header>/i, " ");
  const blocks = [];
  const pattern = /<(p|h2)([^>]*)>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = pattern.exec(withoutHeader))) {
    const text = stripTags(match[3]);
    if (!text) continue;
    if (/^\d+:\d+$/.test(text)) continue;
    blocks.push(text);
  }
  return blocks;
}

async function loadCaptions(vttUrl) {
  if (!vttUrl) return [];
  try {
    const result = await safeFetch(vttUrl, { maxBytes: 1_500_000 });
    return resegmentCuesByPunctuation(parseVtt(result.text));
  } catch {
    return [];
  }
}

async function loadChurchTalk(pageUrl) {
  const url = new URL(pageUrl);
  const lang = churchLang(url);
  const primaryUrl = withLang(url.toString(), lang);
  const otherLang = lang === "spa" ? "eng" : "spa";
  const otherUrl = withLang(url.toString(), otherLang);

  const primary = await safeFetch(primaryUrl, { maxBytes: 2_500_000 });
  let otherHtml = "";
  try {
    otherHtml = (await safeFetch(otherUrl, { maxBytes: 2_500_000 })).text;
  } catch {
    otherHtml = "";
  }

  const primaryVideo = extractChurchVideo(primary.text);
  const meta = extractChurchMeta(primary.text);
  const spanishMeta = lang === "eng" && otherHtml ? extractChurchMeta(otherHtml) : null;
  const paragraphs = extractChurchParagraphs(primary.text);

  const spokenCues = await loadCaptions(primaryVideo.vtt);
  // Do not use Church Spanish captions for the teleprompter: they paraphrase
  // and drift from the spoken English. Spanish is Google-translated client-side.
  let englishCues = lang === "eng" ? spokenCues : [];
  if (lang === "spa") {
    const otherVideo = otherHtml ? extractChurchVideo(otherHtml) : { vtt: null };
    englishCues = await loadCaptions(otherVideo.vtt);
  }

  const timedCues =
    spokenCues.length === 0 && lang === "eng" ? await loadTimedCues(primary.url, paragraphs.join(" ")) : [];
  const cues =
    spokenCues.length > 0
      ? spokenCues
      : timedCues.length > 0
        ? timedCues
        : cuesFromPlainText(paragraphs.join(" "), primaryVideo.duration || 0);

  if (!cues.length) {
    throw new Error("Esta página no tiene el texto del discurso.");
  }

  const spokenLanguage = lang === "spa" ? "es" : "en";
  return {
    title: spanishMeta?.title || meta.title,
    speaker: spanishMeta?.speaker || meta.speaker,
    sourceLabel: "Página de la Iglesia",
    spokenLanguage,
    video: primaryVideo.mp4
      ? { type: "mp4", src: primaryVideo.mp4, srcHigh: primaryVideo.mp4High }
      : null,
    cues,
    spanishCues: spokenLanguage === "es" ? cues : [],
    englishCues: englishCues.length ? englishCues : spokenLanguage === "en" ? cues : [],
    needsTranslation: spokenLanguage === "en",
    // Sin subtítulos ni tiempos sacados de la voz, los tiempos se reparten según
    // el largo del texto, así que el avance es aproximado.
    approximateTiming: spokenCues.length === 0 && timedCues.length === 0,
  };
}

// Los discursos de BYU se oyen desde el audio oficial de speeches.byu.edu.
async function loadByuTalk(pageUrl) {
  const page = await loadByuPage(pageUrl);
  const text = page.paragraphs.join(" ");
  if (!page.audio || !text) {
    throw new Error("Este discurso de BYU no tiene el texto y el audio publicados.");
  }
  const timedCues = await loadTimedCues(pageUrl, text);
  const cues = timedCues.length ? timedCues : cuesFromPlainText(text, 0);
  return {
    title: page.title || "Discurso",
    speaker: page.speaker,
    sourceLabel: "BYU Speeches",
    sourceUrl: pageUrl,
    spokenLanguage: "en",
    video: { type: "mp4", src: page.audio, audioOnly: true },
    cues,
    spanishCues: [],
    englishCues: cues,
    needsTranslation: true,
    approximateTiming: timedCues.length === 0,
  };
}

async function fetchYoutubeOembed(videoId) {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`,
  )}&format=json`;
  const result = await safeFetchJson(url, { maxBytes: 50_000 });
  return result.json;
}

async function fetchYoutubePlayer(videoId) {
  // Public InnerTube client key embedded by youtube.com itself (not a project secret).
  const YOUTUBE_INNERTUBE_CLIENT_KEY = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";

  const clients = [
    {
      clientName: "ANDROID",
      clientVersion: "20.10.38",
      userAgent: "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip",
      clientId: "3",
      extra: { androidSdkVersion: 34 },
    },
    {
      clientName: "ANDROID_VR",
      clientVersion: "1.60.19",
      userAgent: "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L) gzip",
      clientId: "28",
      extra: { androidSdkVersion: 32, deviceMake: "Oculus", deviceModel: "Quest 3" },
    },
  ];

  for (const client of clients) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(
          `https://www.youtube.com/youtubei/v1/player?key=${YOUTUBE_INNERTUBE_CLIENT_KEY}&prettyPrint=false`,
          {
            method: "POST",
            redirect: "error",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "User-Agent": client.userAgent,
              "X-YouTube-Client-Name": client.clientId,
              "X-YouTube-Client-Version": client.clientVersion,
            },
            body: JSON.stringify({
              context: {
                client: {
                  clientName: client.clientName,
                  clientVersion: client.clientVersion,
                  hl: "en",
                  gl: "US",
                  ...client.extra,
                },
              },
              videoId,
              contentCheckOk: true,
              racyCheckOk: true,
            }),
          },
        );
        if (!response.ok) continue;
        const json = await response.json();
        if (json?.playabilityStatus?.status === "OK" && json.videoDetails) {
          return json;
        }
      } catch {
        // Try the next client. YouTube sometimes asks this server to sign in.
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return null;
}

function pickCaptionTrack(player) {
  const tracks = player?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  if (!tracks.length) return null;
  const rank = (track) => {
    const lang = String(track.languageCode || "").toLowerCase();
    const asr = track.kind === "asr" ? 1 : 0;
    if (lang.startsWith("en")) return asr;
    if (lang.startsWith("es")) return 2 + asr;
    return 4 + asr;
  };
  return [...tracks].sort((a, b) => rank(a) - rank(b))[0];
}

async function loadYoutubeCaptions(player) {
  const track = pickCaptionTrack(player);
  if (!track?.baseUrl) return { cues: [], language: "" };
  let captionUrl;
  try {
    captionUrl = new URL(track.baseUrl);
  } catch {
    return { cues: [], language: "" };
  }
  if (captionUrl.protocol !== "https:" || !YOUTUBE_HOSTS.has(captionUrl.hostname)) {
    return { cues: [], language: "" };
  }
  captionUrl.searchParams.set("fmt", "json3");
  try {
    const result = await safeFetchJson(captionUrl.toString(), {
      maxBytes: 1_500_000,
      headers: { "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip" },
    });
    return {
      cues: resegmentCuesByPunctuation(parseYoutubeJson3(result.json)),
      language: String(track.languageCode || "").toLowerCase(),
    };
  } catch {
    return { cues: [], language: String(track.languageCode || "").toLowerCase() };
  }
}

function conferenceFromTitle(title) {
  const match = String(title || "").match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+((?:19|20)\d{2})\b/i,
  );
  if (!match) return null;
  const month = MONTHS[match[1].toLowerCase()];
  if (!month) return null;
  return { year: match[2], month };
}

function talkTitleFromYoutube(title) {
  return String(title || "")
    .split("|")[0]
    .replace(/\s+/g, " ")
    .trim();
}

function churchUrlFromDescription(description) {
  const match = String(description || "").match(
    /https:\/\/(?:www\.)?churchofjesuschrist\.org\/study\/[^\s]+/i,
  );
  if (!match) return null;
  try {
    const url = new URL(match[0].replace(/[),.;]+$/, ""));
    if (!CHURCH_HOSTS.has(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function findChurchTalkUrl(youtubeTitle) {
  const conference = conferenceFromTitle(youtubeTitle);
  const talkTitle = talkTitleFromYoutube(youtubeTitle);
  if (!conference || !talkTitle) return null;
  const indexUrl = `https://www.churchofjesuschrist.org/study/general-conference/${conference.year}/${conference.month}?lang=eng`;
  const index = await safeFetch(indexUrl, { maxBytes: 2_500_000 });
  const tiles = [
    ...index.text.matchAll(
      /href="(\/study\/general-conference\/[^"]+)"[\s\S]*?eden-horizontal-tiles-body__title">([^<]+)</gi,
    ),
  ];
  const wanted = talkTitle.toLowerCase();
  const found = tiles.find((tile) => decodeEntities(tile[2]).trim().toLowerCase() === wanted);
  if (!found) return null;
  return `https://www.churchofjesuschrist.org${found[1]}`;
}

async function loadYoutubeTalk(videoId) {
  const oembed = await fetchYoutubeOembed(videoId);
  const player = await fetchYoutubePlayer(videoId);
  const description = player?.videoDetails?.shortDescription || "";
  const title = player?.videoDetails?.title || oembed?.title || "Discurso";
  const speaker = player?.videoDetails?.author || oembed?.author_name || "";

  const churchUrl = churchUrlFromDescription(description) || (await findChurchTalkUrl(title).catch(() => null));
  if (churchUrl) {
    const church = await loadChurchTalk(churchUrl);
    return {
      ...church,
      sourceLabel: "YouTube y página de la Iglesia",
      youtubeId: videoId,
      video: church.video || { type: "youtube", youtubeId: videoId },
    };
  }

  const captions = player ? await loadYoutubeCaptions(player) : { cues: [], language: "" };
  if (!captions.cues.length) {
    throw new Error(
      "No pude leer las palabras de este video de YouTube. Prueba el enlace de la página de la Iglesia del mismo discurso.",
    );
  }

  const spanish = captions.language.startsWith("es");
  return {
    title: talkTitleFromYoutube(title) || title,
    speaker,
    sourceLabel: "YouTube",
    spokenLanguage: spanish ? "es" : "en",
    video: { type: "youtube", youtubeId: videoId },
    youtubeId: videoId,
    cues: captions.cues,
    spanishCues: spanish ? captions.cues : [],
    englishCues: spanish ? [] : captions.cues,
    needsTranslation: !spanish,
  };
}

export async function loadTalk(rawUrl) {
  const input = String(rawUrl || "").trim();
  if (!input || input.length > 500) {
    throw new Error("Pega un enlace de YouTube o de la página de la Iglesia.");
  }
  const url = new URL(input.startsWith("http") ? input : `https://${input}`);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("El enlace no es válido.");
  }
  url.protocol = "https:";

  if (CHURCH_HOSTS.has(url.hostname)) {
    if (!url.pathname.startsWith("/study/") && !url.pathname.startsWith("/media/")) {
      throw new Error("Abre el enlace del discurso en la página de la Iglesia.");
    }
    return loadChurchTalk(url.toString());
  }

  if (url.hostname === BYU_HOST) {
    const path = url.pathname.match(/^\/talks\/[a-z0-9-]+\/[a-z0-9-]+/)?.[0];
    if (!path) throw new Error("Abre el enlace del discurso en speeches.byu.edu.");
    return loadByuTalk(`https://${BYU_HOST}${path}/`);
  }

  if (YOUTUBE_HOSTS.has(url.hostname)) {
    const videoId = extractYoutubeId(url);
    if (!videoId) throw new Error("Ese enlace de YouTube no tiene un video.");
    return loadYoutubeTalk(videoId);
  }

  throw new Error("Solo se aceptan enlaces de YouTube o de la página de la Iglesia.");
}

function foldKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function appearsInText(haystack, needle) {
  const h = foldKey(haystack);
  const n = foldKey(needle);
  if (!n || n.length < 2) return false;
  if (h.includes(n)) return true;
  // Match common plurals / conjugations: preocupacion ↔ preocupaciones
  if (n.length >= 5 && h.includes(n.slice(0, -1))) return true;
  if (n.length >= 6 && h.includes(n.slice(0, -2))) return true;
  return false;
}

function looksLikeProperNounJunk(value, sourceWord) {
  const text = String(value || "").trim();
  if (!text) return true;
  // "Río Cares", place names, and other dictionary noise for short English words
  if (/^(r[ií]o|rio|lago|monte|san|santa)\b/i.test(text) && foldKey(text) !== foldKey(sourceWord)) {
    return true;
  }
  if (/^[A-ZÁÉÍÓÚÑ]/.test(text) && text.includes(" ") && foldKey(text) !== foldKey(sourceWord)) {
    return true;
  }
  return false;
}

async function googleTranslatePayload(
  query,
  sourceLang,
  targetLang,
  { dictionary = false, alternatives = false } = {},
) {
  const params = new URLSearchParams({
    client: "gtx",
    sl: sourceLang,
    tl: targetLang,
    dt: "t",
    q: query,
  });
  if (dictionary) params.append("dt", "bd");
  if (alternatives) params.append("dt", "at");
  const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;
  const result = await safeFetchJson(url, { maxBytes: 120_000, timeoutMs: 10000 });
  return result.json;
}

function parseGoogleDirect(payload) {
  if (!Array.isArray(payload?.[0])) return "";
  return payload[0]
    .map((chunk) => (Array.isArray(chunk) ? chunk[0] : ""))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function parseGoogleSenses(payload) {
  const block = payload?.[1];
  if (!Array.isArray(block)) return [];
  const senses = [];
  for (const entry of block) {
    if (!Array.isArray(entry)) continue;
    const pos = String(entry[0] || "").trim();
    const detailed = Array.isArray(entry[2]) ? entry[2] : [];
    for (const row of detailed) {
      if (!Array.isArray(row)) continue;
      const term = String(row[0] || "").trim();
      const score = typeof row[3] === "number" ? row[3] : 0;
      if (!term) continue;
      senses.push({ pos, term, score });
    }
    // Fallback list without scores
    if (!detailed.length && Array.isArray(entry[1])) {
      for (const term of entry[1]) {
        const clean = String(term || "").trim();
        if (clean) senses.push({ pos, term: clean, score: 0 });
      }
    }
  }
  return senses;
}

function parseGoogleAlternatives(payload) {
  const block = payload?.[5];
  if (!Array.isArray(block)) return [];
  const terms = [];
  for (const entry of block) {
    if (!Array.isArray(entry)) continue;
    const options = Array.isArray(entry[2]) ? entry[2] : [];
    for (const option of options) {
      const term = String(Array.isArray(option) ? option[0] : option || "").trim();
      if (term) terms.push(term);
    }
  }
  return terms;
}

function uniqueMeaningTerms(terms, sourceWord = "") {
  const seen = new Set();
  const source = foldKey(sourceWord);
  const out = [];
  for (const raw of terms) {
    const term = String(raw || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!term || looksLikeProperNounJunk(term, sourceWord)) continue;
    const key = foldKey(term);
    if (!key || key === source || seen.has(key)) continue;
    seen.add(key);
    out.push(term);
  }
  return out;
}

function guessRelatedLemma(word, sourceLang) {
  const clean = cleanToken(word).toLowerCase();
  if (!clean || sourceLang !== "en") return "";
  if (clean.endsWith("ational") && clean.length > 9) return `${clean.slice(0, -7)}ation`;
  if (clean.endsWith("al") && clean.length > 5) return clean.slice(0, -2);
  if (clean.endsWith("ous") && clean.length > 5) return clean.slice(0, -3);
  if (clean.endsWith("ive") && clean.length > 5) return clean.slice(0, -3);
  if (clean.endsWith("ing") && clean.length > 5) return clean.slice(0, -3);
  if (clean.endsWith("ed") && clean.length > 4) return clean.slice(0, -2);
  if (clean.endsWith("ly") && clean.length > 4) return clean.slice(0, -2);
  return "";
}

/**
 * Dictionary lookup for a tapped word: literal translation + up to 3 senses.
 * Does not align against the surrounding sentence or parallel captions.
 */
export async function lookupWordMeanings(text, langpair = "en|es") {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) {
    return { literal: "", senses: [], meaning: "" };
  }
  if (clean.length > 80) {
    throw new Error("La palabra es demasiado larga para buscarla.");
  }
  const pair = ["en|es", "es|en"].includes(langpair) ? langpair : "en|es";
  const [sourceLang, targetLang] = pair.split("|");

  const collectFromPayload = (payload) => {
    const direct = parseGoogleDirect(payload);
    const ranked = [...parseGoogleSenses(payload)].sort((a, b) => (b.score || 0) - (a.score || 0));
    const alts = parseGoogleAlternatives(payload);
    return {
      direct,
      terms: uniqueMeaningTerms(
        [direct, ...ranked.map((sense) => sense.term), ...alts],
        clean,
      ),
    };
  };

  let literal = "";
  let terms = [];
  try {
    const payload = await googleTranslatePayload(clean, sourceLang, targetLang, {
      dictionary: true,
      alternatives: true,
    });
    const parsed = collectFromPayload(payload);
    literal = parsed.direct;
    terms = parsed.terms;
  } catch {
    /* fall through */
  }

  if (terms.length < 3) {
    const lemma = guessRelatedLemma(clean, sourceLang);
    if (lemma && foldKey(lemma) !== foldKey(clean)) {
      try {
        const related = await googleTranslatePayload(lemma, sourceLang, targetLang, {
          dictionary: true,
          alternatives: true,
        });
        const parsed = collectFromPayload(related);
        if (!literal) literal = parsed.direct;
        terms = uniqueMeaningTerms([...terms, ...parsed.terms], clean);
      } catch {
        /* ignore */
      }
    }
  }

  if (!literal && !terms.length) {
    try {
      const fallback = await translateWithMyMemory(clean, pair);
      literal = fallback;
      terms = uniqueMeaningTerms([fallback], clean);
    } catch {
      return { literal: "", senses: [], meaning: "" };
    }
  }

  if (!literal) literal = terms[0] || "";
  const senses = uniqueMeaningTerms([literal, ...terms], clean).slice(0, 3);
  if (literal && !senses.some((sense) => foldKey(sense) === foldKey(literal))) {
    senses.unshift(literal);
  }
  return {
    literal,
    senses: senses.slice(0, 3),
    meaning: literal || senses[0] || "",
  };
}

function splitSourceWords(text) {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean);
}

function cleanToken(word) {
  return String(word || "")
    .replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+$/g, "")
    .trim();
}

const FUNCTION_WORDS = new Set(
  [
    "a",
    "al",
    "el",
    "la",
    "los",
    "las",
    "un",
    "una",
    "unos",
    "unas",
    "de",
    "del",
    "y",
    "o",
    "en",
    "con",
    "por",
    "para",
    "que",
    "se",
    "su",
    "sus",
    "lo",
    "le",
    "les",
    "mi",
    "tu",
    "es",
    "son",
    "fue",
    "ser",
    "the",
    "an",
    "of",
    "to",
    "in",
    "on",
    "and",
    "or",
    "for",
    "is",
    "are",
    "was",
    "were",
    "be",
    "at",
    "by",
    "with",
    "from",
    "as",
    "it",
    "he",
    "she",
    "they",
    "we",
    "you",
    "i",
    "did",
    "do",
    "does",
    "had",
    "has",
    "have",
    "will",
    "would",
    "could",
    "should",
    "may",
    "might",
    "can",
    "not",
    "no",
    "yes",
    "why",
    "how",
    "what",
    "when",
    "where",
    "who",
    "whom",
    "which",
    "this",
    "that",
    "these",
    "those",
    "hace",
    "hay",
    "como",
    "más",
    "mas",
    "muy",
    "ya",
    "si",
    "sí",
  ].map(foldKey),
);

function isFunctionWord(term) {
  return FUNCTION_WORDS.has(foldKey(term));
}

function contentTargetWords(targetText) {
  return splitSourceWords(targetText)
    .map(cleanToken)
    .filter((token) => token && !isFunctionWord(token));
}

// Prefer dictionary senses that appear in the translated sentence.
// Position ratio is only a last resort, and never returns function words.
export function alignWordMeaning(sourceText, targetText, wordIndex, senses = [], direct = "") {
  const sourceWords = splitSourceWords(sourceText);
  const targetWords = contentTargetWords(targetText);
  if (!sourceWords.length || !targetWords.length) return "";

  const rankedSenses = [...senses]
    .filter((sense) => sense?.term && !looksLikeProperNounJunk(sense.term, sourceWords[0] || ""))
    .sort((a, b) => (b.score || 0) - (a.score || 0));

  for (const sense of rankedSenses) {
    if (appearsInText(targetText, sense.term)) return sense.term;
  }

  if (direct && !looksLikeProperNounJunk(direct, sourceWords[0] || "") && appearsInText(targetText, direct)) {
    return direct;
  }

  // Align by content-word rank so "He saw …" maps to "Vio …", not "mujer".
  const index = Math.max(0, Math.min(sourceWords.length - 1, Number(wordIndex) || 0));
  let contentRank = 0;
  for (let i = 0; i < index; i += 1) {
    const token = cleanToken(sourceWords[i]);
    if (token && !isFunctionWord(token)) contentRank += 1;
  }
  const positional = targetWords[Math.min(targetWords.length - 1, contentRank)] || "";
  if (positional && !isFunctionWord(positional)) return positional;
  return "";
}

function findWordIndex(sourceText, word, preferredIndex) {
  const sourceWords = splitSourceWords(sourceText);
  const wanted = foldKey(cleanToken(word));
  if (!wanted || !sourceWords.length) return 0;
  const preferred = Number.isFinite(preferredIndex) ? preferredIndex : -1;
  if (preferred >= 0 && preferred < sourceWords.length) {
    if (foldKey(cleanToken(sourceWords[preferred])) === wanted) return preferred;
  }
  const found = sourceWords.findIndex((token) => foldKey(cleanToken(token)) === wanted);
  return found >= 0 ? found : Math.max(0, preferred);
}

function pickLiteralMeaning(sourceWord, context, direct, senses, sentenceTranslation, aligned) {
  const usable = senses.filter((sense) => !looksLikeProperNounJunk(sense.term, sourceWord));
  const topSense = usable.length ? [...usable].sort((a, b) => b.score - a.score)[0].term : "";

  // 1) Exact dictionary sense that appears in this sentence (wife → esposa).
  if (sentenceTranslation && usable.length) {
    const matched = usable
      .filter((sense) => appearsInText(sentenceTranslation, sense.term))
      .sort((a, b) => b.score - a.score);
    if (matched.length) return matched[0].term;
  }

  // 2) Direct single-word translation when it shows up in the sentence.
  if (
    direct &&
    !looksLikeProperNounJunk(direct, sourceWord) &&
    sentenceTranslation &&
    appearsInText(sentenceTranslation, direct)
  ) {
    return direct;
  }

  // 3) Exact dictionary meaning of the tapped word (prefer learning the word itself).
  if (topSense && !isFunctionWord(topSense)) {
    const topMissingFromSentence =
      Boolean(sentenceTranslation) && !appearsInText(sentenceTranslation, topSense);
    // Conjugation mismatch (saw → sierra vs Vio): keep the sentence alignment.
    if (
      topMissingFromSentence &&
      aligned &&
      !isFunctionWord(aligned) &&
      foldKey(aligned) !== foldKey(sourceWord) &&
      !looksLikeProperNounJunk(aligned, sourceWord)
    ) {
      return aligned;
    }
    return topSense;
  }

  // 4) Aligned content word from the sentence.
  if (
    aligned &&
    !isFunctionWord(aligned) &&
    foldKey(aligned) !== foldKey(sourceWord) &&
    !looksLikeProperNounJunk(aligned, sourceWord)
  ) {
    return aligned;
  }

  // 5) Direct headword.
  if (direct && !looksLikeProperNounJunk(direct, sourceWord) && !isFunctionWord(direct)) {
    return direct;
  }

  if (senses.length) return senses[0].term;
  return direct || "";
}

async function translateWithGoogle(word, langpair, context, wordIndex = 0, parallel = "") {
  const [sourceLang, targetLang] = langpair.split("|");
  const sentence = String(context || "").replace(/\s+/g, " ").trim().slice(0, 220);
  const parallelText = String(parallel || "").replace(/\s+/g, " ").trim().slice(0, 220);
  const index = findWordIndex(sentence || word, word, wordIndex);

  const [wordPayload, sentencePayload] = await Promise.all([
    googleTranslatePayload(word, sourceLang, targetLang, { dictionary: true }),
    sentence && foldKey(sentence) !== foldKey(word)
      ? googleTranslatePayload(sentence, sourceLang, targetLang, { dictionary: false })
      : Promise.resolve(null),
  ]);

  const direct = parseGoogleDirect(wordPayload);
  const senses = parseGoogleSenses(wordPayload);
  const sentenceTranslation = sentencePayload ? parseGoogleDirect(sentencePayload) : "";
  const alignedFromParallel =
    parallelText && parallelText !== "…"
      ? alignWordMeaning(sentence || word, parallelText, index, senses, direct)
      : "";
  const alignedFromSentence = sentenceTranslation
    ? alignWordMeaning(sentence || word, sentenceTranslation, index, senses, direct)
    : "";
  const aligned = alignedFromParallel || alignedFromSentence;

  return pickLiteralMeaning(word, sentence, direct, senses, sentenceTranslation || parallelText, aligned);
}

async function translateWithMyMemory(text, langpair) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`;
  const result = await safeFetchJson(url, { maxBytes: 40_000, timeoutMs: 10000 });
  const translated = result.json?.responseData?.translatedText;
  if (!translated || result.json?.responseStatus !== 200) {
    throw new Error("No se pudo traducir esta frase.");
  }
  return decodeEntities(translated).replace(/\s+/g, " ").trim();
}

export async function translateText(text, langpair = "en|es", context = "", wordIndex = 0, parallel = "") {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length > 450) {
    throw new Error("El texto es demasiado largo para traducirlo.");
  }
  const pair = ["en|es", "es|en"].includes(langpair) ? langpair : "en|es";
  const sentence = String(context || "").replace(/\s+/g, " ").trim().slice(0, 220);
  const parallelText = String(parallel || "").replace(/\s+/g, " ").trim().slice(0, 220);

  try {
    const meaning = await translateWithGoogle(clean, pair, sentence, wordIndex, parallelText);
    if (meaning) return meaning;
  } catch {
    // Fall through to MyMemory.
  }

  // Fallback: translate the word alone only when we have no sentence context.
  if (sentence) {
    try {
      const again = await translateWithGoogle(clean, pair, sentence, wordIndex, parallelText);
      if (again) return again;
    } catch {
      /* ignore */
    }
  }
  return translateWithMyMemory(clean, pair);
}

export async function translateSentence(text, langpair = "en|es") {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length > 450) {
    throw new Error("El texto es demasiado largo para traducirlo.");
  }
  const pair = ["en|es", "es|en"].includes(langpair) ? langpair : "en|es";
  const [sourceLang, targetLang] = pair.split("|");

  try {
    const payload = await googleTranslatePayload(clean, sourceLang, targetLang, {
      dictionary: false,
    });
    const direct = parseGoogleDirect(payload);
    if (direct) return direct;
  } catch {
    // Fall through to MyMemory.
  }

  return translateWithMyMemory(clean, pair);
}

/** Traduce varias líneas cortas en pocas peticiones y devuelve el mismo número de líneas. */
export async function translateLines(lines) {
  const out = [];
  for (let start = 0; start < lines.length; start += 15) {
    const group = lines.slice(start, start + 15).map((line) => line.replace(/\s+/g, " ").trim());
    const payload = await googleTranslatePayload(group.join("\n"), "en", "es");
    const translated = (payload?.[0] || [])
      .map((chunk) => (Array.isArray(chunk) ? chunk[0] || "" : ""))
      .join("")
      .split("\n")
      .map((line) => line.trim());
    if (translated.length !== group.length || translated.some((line) => !line)) {
      throw new Error("La traducción no coincide con las líneas.");
    }
    out.push(...translated);
  }
  return out;
}

export async function translateToSpanish(text) {
  return translateSentence(text, "en|es");
}

export async function speakAudio(text, lang = "en") {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) throw new Error("No hay palabra para pronunciar.");
  if (clean.length > 80) {
    throw new Error("La palabra es demasiado larga para pronunciarla.");
  }

  const tl = lang === "es" ? "es" : "en";
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(clean)}`;
  assertAllowedUrl(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let response;
  try {
    response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
        Accept: "audio/mpeg,audio/*;q=0.9,*/*;q=0.8",
      },
    });
  } catch (error) {
    clearTimeout(timer);
    if (error?.name === "AbortError") {
      throw new Error("La voz tardó demasiado en responder.");
    }
    throw new Error("No se pudo generar la voz.");
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new Error("No se pudo generar la voz.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 200) {
    throw new Error("No se pudo generar la voz.");
  }
  return buffer;
}
