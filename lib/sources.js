import { CALLINGS, PHOTOS, callingCodeOn } from "./leaders.js";

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const LOADERS = {
  iglesia: () => import("../data/sources/iglesia.json"),
  byu: () => import("../data/sources/byu.json"),
  byui: () => import("../data/sources/byui.json"),
};

const PAGES = {
  iglesia: (path) => `https://www.churchofjesuschrist.org/study/${path}?lang=eng`,
  byu: (path) => `https://speeches.byu.edu/talks/${path}/`,
  byui: (path) => `https://www.byui.edu/speeches/${path}`,
};

export function isSource(id) {
  return Object.hasOwn(LOADERS, id);
}

// Discursos de una fuente, con la misma forma que los de conferencia. Solo se
// incluyen los que la persona dio siendo apóstol o de la Primera Presidencia.
export async function loadSource(id) {
  const items = (await LOADERS[id]()).default;
  const talks = [];
  for (const item of items) {
    const code = callingCodeOn(item.speaker, item.date);
    if (!code) continue;
    const [year, month] = item.date.split("-");
    talks.push({
      id: `${id}/${item.path}`,
      slug: item.path.split("/").at(-1),
      source: id,
      year,
      month,
      conferenceLabel: `${MONTHS[Number(month) - 1]} ${year}`,
      speaker: item.speaker,
      title: item.title,
      titleEnglish: item.titleEnglish,
      photo: item.asset
        ? `https://www.churchofjesuschrist.org/imgs/${item.asset}/full/!400,/0/default`
        : PHOTOS[item.speaker],
      url: PAGES[id](item.path),
      calling: CALLINGS[code],
      duration: item.duration || 0,
    });
  }
  return { source: id, talks };
}
