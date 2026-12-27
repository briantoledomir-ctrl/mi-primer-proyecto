// Temporal: prepara una parte de la cola. node preparar.mjs <parte> <total> <carpeta>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadByuPage } from "./lib/byu.js";
import { cuesFromPlainText } from "./lib/captions.js";
import { safeFetch } from "./lib/safe-fetch.js";
import { extractChurchParagraphs } from "./lib/talk.js";

const [part, total, folder] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const queue = JSON.parse(readFileSync("cola.json", "utf8")).filter((_, index) => index % total === Number(part));
const count = { listos: 0, distintos: 0, errores: 0 };

async function lines(url) {
  const paragraphs = url.includes("churchofjesuschrist.org")
    ? extractChurchParagraphs((await safeFetch(url, { maxBytes: 2_500_000 })).text)
    : (await loadByuPage(url)).paragraphs;
  return cuesFromPlainText(paragraphs.join(" "), 0).map((cue) => cue.text);
}

for (const item of queue) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const text = await lines(item.url);
      if (text.length !== item.count) {
        count.distintos += 1;
        console.log("distinto", item.url, text.length, item.count);
      } else {
        writeFileSync(`${folder}/${item.file}`, JSON.stringify({ key: item.key, slug: item.slug, audio: item.audio, lines: text }));
        count.listos += 1;
      }
      break;
    } catch (error) {
      if (attempt === 3) {
        count.errores += 1;
        console.log("error", item.url, error.message);
      }
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
}
console.log(part, JSON.stringify(count));
