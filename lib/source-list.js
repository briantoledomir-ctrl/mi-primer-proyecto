// Lugares de donde salen los discursos. Los demás, aparte de las conferencias,
// tienen su lista en data/sources.
export const SOURCES = [
  {
    id: "conferencias",
    name: "Conferencias Generales",
    detail: "Desde 1971. La última va completa.",
  },
  {
    id: "iglesia",
    name: "Devocionales de la Iglesia",
    detail: "Mensajes a jóvenes adultos, desde 2001.",
    kind: "Devocional",
  },
  {
    id: "byu",
    name: "Universidad Brigham Young",
    detail: "Discursos en BYU, desde 1961. Solo audio.",
    kind: "BYU",
  },
  {
    id: "byui",
    name: "BYU-Idaho",
    detail: "Discursos en BYU-Idaho, desde 2001. Solo audio.",
    kind: "BYU-Idaho",
  },
];
