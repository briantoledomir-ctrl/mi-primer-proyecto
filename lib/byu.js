import { safeFetch } from "./safe-fetch.js";

export const BYU_HOST = "speeches.byu.edu";
export const BYU_IDAHO_HOST = "www.byui.edu";
const HOST = `https://${BYU_HOST}`;

function clean(html) {
  return String(html || "")
    .replace(/<sup[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([,.;:?!’”)])/g, "$1")
    .trim();
}

// Devuelve lo que hay dentro del <div> que empieza en `start`, con sus divs anidados.
function divBody(html, start) {
  const open = html.indexOf(">", start) + 1;
  let depth = 1;
  for (const tag of html.slice(open).matchAll(/<(\/?)div\b/gi)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return html.slice(open, open + tag.index);
  }
  return html.slice(open);
}

function readParagraphs(region) {
  const paragraphs = [];
  for (const [, , inner] of region.matchAll(/<(p|h[2-5]|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    if (/^\s*\[\d{1,2}\]/.test(clean(inner))) continue; // Nota al pie.
    const text = clean(inner).replace(/ ?\[\d{1,2}\]/g, "");
    if (!text) continue;
    // Lo que sigue son derechos, notas y la ficha del discursante.
    if (/^(©|copyright|(end)?notes?:?$)/i.test(text)) break;
    if (/(address|devotional|speech|talk|fireside)\b.*\b(was|is) (given|delivered)/i.test(text) && text.length < 400) continue;
    paragraphs.push(text);
  }
  return paragraphs;
}

// Lee una página de speeches.byu.edu: el texto y el audio oficial.
export function parseByuTalk(html) {
  const start = html.search(/class="?individual-speech__content"?>/);
  return {
    title: clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]),
    speaker: clean(html.match(/class="?individual-speech__speaker-name[^>]*>([\s\S]*?)<\/a>/i)?.[1]),
    paragraphs: start < 0 ? [] : readParagraphs(divBody(html, start)),
    audio: html.match(/https:\/\/speeches\.byu\.edu\/wp-content\/uploads\/[^"'\s]+\.mp3/i)?.[0] || null,
  };
}

// Lo mismo para las páginas de discursos de BYU-Idaho.
export function parseByuIdahoTalk(html) {
  const start = html.search(/class="RichTextArticleBody-body[^"]*"/);
  return {
    title: clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]),
    speaker: "",
    paragraphs: start < 0 ? [] : readParagraphs(divBody(html, start)),
    audio: html.match(/https:\/\/byuidevo\.s3\.us-west-2\.amazonaws\.com\/audio\/[^"'\s&<>]+\.mp3/i)?.[0] || null,
  };
}

export async function loadByuPage(url) {
  const parse = new URL(url).hostname === BYU_IDAHO_HOST ? parseByuIdahoTalk : parseByuTalk;
  return parse((await safeFetch(url, { maxBytes: 2_500_000 })).text);
}

// Lista de discursos de una persona, para scripts/fuentes/byu.mjs.
export async function listByuTalks(speaker) {
  const slug = speaker
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, "-");
  const page = await safeFetch(`${HOST}/speakers/${slug}/`, { maxBytes: 2_500_000 });
  return page.text
    .split(/<article\s+class="?individual-speaker__speech-card"?/)
    .slice(1)
    .map((card) => ({
      path: card.match(/\/talks\/([a-z0-9-]+\/[^/"]+)/i)?.[1],
      title: clean(card.match(/individual-speaker__speech-link[^>]*>([\s\S]*?)<\/a>/)?.[1]),
      date: clean(card.match(/individual-speaker__speech-date[^>]*>([^<]*)/)?.[1]),
    }))
    .filter((item) => item.path && item.title && item.date);
}
