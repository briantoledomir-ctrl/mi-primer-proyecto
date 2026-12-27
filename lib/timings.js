import { cuesFromPlainText } from "./captions.js";

// Tiempos sacados de la voz para los discursos sin subtítulos oficiales. Hay un
// archivo por conferencia en data/timings, hecho con scripts/sincronizar.
// Cada discurso guarda dos números por línea, en décimas de segundo: cuánto
// pasó desde el inicio de la línea anterior y cuánto dura. Un -1 marca texto
// publicado que no se dijo en la grabación, y esa línea no se muestra.
export function applyTimings(lines, entry) {
  if (!entry || entry.length !== lines.length * 2) return [];
  const cues = [];
  let start = 0;
  lines.forEach((line, index) => {
    const step = entry[index * 2];
    if (step < 0) return;
    start += step;
    cues.push({ start: start / 10, end: (start + entry[index * 2 + 1]) / 10, text: line.text });
  });
  return cues;
}

export async function loadTimedCues(pageUrl, text) {
  const match = new URL(pageUrl).pathname.match(/\/general-conference\/(\d{4})\/(\d{2})\/([a-z0-9-]+)$/);
  if (!match) return [];
  const [, year, month, slug] = match;
  try {
    const file = await import(`../data/timings/${year}-${month}.json`);
    // Si la Iglesia cambia el texto, el número de líneas ya no coincide y se
    // vuelve al avance aproximado.
    return applyTimings(cuesFromPlainText(text, 0), file.default[slug]);
  } catch {
    return [];
  }
}
