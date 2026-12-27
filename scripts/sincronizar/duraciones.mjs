// Guarda cuánto dura cada discurso, en segundos, para mostrarlo en las tarjetas.
// Uso: node scripts/sincronizar/duraciones.mjs data/durations.json [año-mes...]
import { readFile, writeFile } from "node:fs/promises";
import { listConferences, loadConference } from "../../lib/conference.js";
import { extractChurchVideo } from "../../lib/talk.js";
import { safeFetch } from "../../lib/safe-fetch.js";

const [file, ...only] = process.argv.slice(2);
const durations = await readFile(file, "utf8").then(JSON.parse, () => ({}));
const { years } = await listConferences();
const keys = only.length ? only : years.flatMap((item) => item.sessions.map(({ year, month }) => `${year}-${month}`));

for (const key of keys) {
  const { talks } = await loadConference(...key.split("-"));
  const queue = talks.filter((talk) => !durations[talk.id]);
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (queue.length) {
        const talk = queue.shift();
        try {
          const page = await safeFetch(talk.url, { maxBytes: 2_500_000 });
          const seconds = Math.round(extractChurchVideo(page.text).duration);
          if (seconds > 0) durations[talk.id] = seconds;
        } catch (error) {
          console.log(talk.id, error.message);
        }
      }
    }),
  );
  await writeFile(file, `${JSON.stringify(durations, Object.keys(durations).sort().reverse(), 0)}\n`);
  console.log(key, Object.keys(durations).length);
}
