// Prepara los discursos sin subtítulos: escribe un JSON por discurso con el
// enlace del audio y las líneas del teleprompter.
// Uso: node scripts/sincronizar/paginas.mjs <carpeta> <año-mes>... [--todos]
import { mkdir, writeFile, access } from "node:fs/promises";
import { loadConference } from "../../lib/conference.js";
import { cuesFromPlainText, parseVtt } from "../../lib/captions.js";
import { extractChurchParagraphs, extractChurchVideo } from "../../lib/talk.js";
import { safeFetch } from "../../lib/safe-fetch.js";

const args = process.argv.slice(2);
const includeCaptioned = args.includes("--todos");
const [folder, ...keys] = args.filter((item) => item !== "--todos");
await mkdir(folder, { recursive: true });

async function prepare(talk) {
  const file = `${folder}/${talk.year}-${talk.month}__${talk.slug}.json`;
  if (await access(file).then(() => true, () => false)) return "listo";
  const page = await safeFetch(talk.url, { maxBytes: 2_500_000 });
  const video = extractChurchVideo(page.text);
  if (!video.mp4) return "sin video";
  const captions = await safeFetch(video.vtt, { maxBytes: 1_500_000 }).then((result) => parseVtt(result.text), () => []);
  if (captions.length && !includeCaptioned) return "con subtítulos";
  const audio = page.text.match(/https:\/\/binary-lookup\.churchofjesuschrist\.org\/v1\/assets\/[^"\\ ]*default\.mp3/)?.[0];
  if (!audio) return "sin audio";
  const lines = cuesFromPlainText(extractChurchParagraphs(page.text).join(" "), 0).map((cue) => cue.text);
  await writeFile(file, JSON.stringify({ key: `${talk.year}-${talk.month}`, slug: talk.slug, audio, lines, captions }));
  return "preparado";
}

for (const key of keys) {
  const [year, month] = key.split("-");
  const { talks } = await loadConference(year, month);
  const queue = [...talks];
  const count = {};
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (queue.length) {
        const talk = queue.shift();
        const result = await prepare(talk).catch((error) => `error: ${error.message}`);
        count[result] = (count[result] || 0) + 1;
      }
    }),
  );
  console.log(key, JSON.stringify(count));
}
