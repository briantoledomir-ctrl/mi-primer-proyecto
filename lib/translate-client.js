// Traducción desde el navegador. Se pide directo a Google porque Google frena a
// los servidores compartidos. El servidor queda de respaldo.
const DIRECT = [
  "https://translate.googleapis.com/translate_a/t?client=gtx",
  "https://clients5.google.com/translate_a/t?client=dict-chrome-ex",
];
const CACHE_KEY = "discurso-traducciones";
const CACHE_TALKS = 40;

export const GROUP_SIZE = 30;

function complete(result, lines) {
  return (
    Array.isArray(result) &&
    result.length === lines.length &&
    result.every((line) => typeof line === "string" && line.trim())
  );
}

async function askDirect(url, lines, from, to) {
  const body = new URLSearchParams({ sl: from, tl: to });
  for (const line of lines) body.append("q", line);
  const response = await fetch(url, { method: "POST", body, signal: AbortSignal.timeout(10000) });
  return response.json();
}

async function askServer(lines, from, to) {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "lines", lines, langpair: `${from}|${to}` }),
  });
  return (await response.json()).lines;
}

// Devuelve una traducción por línea, o null si ningún camino respondió bien.
export async function translateLines(lines, from = "en", to = "es") {
  const ways = [...DIRECT.map((url) => () => askDirect(url, lines, from, to)), () => askServer(lines, from, to)];
  for (const ask of ways) {
    try {
      const result = await ask();
      if (complete(result, lines)) return result.map((line) => line.trim());
    } catch {
      // Se prueba el siguiente camino.
    }
  }
  return null;
}

// Significado de una palabra: el principal y hasta tres del diccionario. Devuelve
// null si Google no responde.
export async function lookupWord(word, from, to) {
  const params = new URLSearchParams({ sl: from, tl: to, q: word });
  for (const url of DIRECT) {
    try {
      const response = await fetch(`${url.replace("/t?", "/single?")}&dt=t&dt=bd&${params}`, {
        signal: AbortSignal.timeout(8000),
      });
      const [translated, dictionary] = await response.json();
      const literal = (translated || []).map((part) => part[0] || "").join("").trim();
      if (!literal) continue;
      const terms = [literal, ...(dictionary || []).flatMap(([, meanings]) => (meanings || []).slice(0, 3))];
      const senses = [...new Map(terms.map((term) => [term.toLowerCase(), term])).values()].slice(0, 3);
      return { literal, senses, meaning: literal };
    } catch {
      // Se prueba el siguiente camino.
    }
  }
  return null;
}

// Las traducciones de los últimos discursos se guardan en el dispositivo. La
// huella cambia si cambian las líneas.
export function fingerprint(lines) {
  let hash = 5381;
  for (const line of lines) {
    for (let at = 0; at < line.length; at += 1) hash = ((hash * 33) ^ line.charCodeAt(at)) >>> 0;
  }
  return `${lines.length}-${hash.toString(36)}`;
}

function readCache() {
  try {
    return JSON.parse(window.localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

export function loadTranslations(id) {
  return readCache()[id]?.lines || {};
}

export function saveTranslations(id, lines) {
  try {
    const all = Object.entries({ ...readCache(), [id]: { at: Date.now(), lines } });
    const kept = all.sort((a, b) => b[1].at - a[1].at).slice(0, CACHE_TALKS);
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Sin espacio en el dispositivo, se vuelve a traducir la próxima vez.
  }
}
