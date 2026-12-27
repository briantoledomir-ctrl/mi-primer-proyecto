// Muestra los discursos de BYU dados por apóstoles y la Primera Presidencia que
// tienen texto y audio y todavía no están en data/sources/byu.json. Falta
// agregarles a mano el título en español y la duración.
// Uso: node scripts/fuentes/byu.mjs
import { readFile } from "node:fs/promises";
import { listByuTalks, loadByuPage } from "../../lib/byu.js";
import { SPEAKER_GROUPS, callingCodeOn } from "../../lib/leaders.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const known = JSON.parse(await readFile(new URL("../../data/sources/byu.json", import.meta.url), "utf8"));
const seen = new Set(known.map((item) => item.path));

for (const { name } of SPEAKER_GROUPS.flatMap((group) => group.people)) {
  const talks = await listByuTalks(name).catch((error) => {
    console.error(name, error.message);
    return [];
  });
  for (const talk of talks) {
    const [, month, year] = talk.date.match(/^\d+ (\w{3})\w* (\d{4})$/) || [];
    const date = `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, "0")}`;
    if (!year || seen.has(talk.path) || !callingCodeOn(name, date)) continue;
    seen.add(talk.path);
    const page = await loadByuPage(`https://speeches.byu.edu/talks/${talk.path}/`).catch(() => null);
    if (!page?.audio || page.paragraphs.join(" ").split(" ").length < 300) continue;
    console.log(JSON.stringify({ path: talk.path, date, speaker: name, titleEnglish: talk.title }));
  }
}
