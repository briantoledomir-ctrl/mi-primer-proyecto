// Primera Presidencia y Cuórum de los Doce Apóstoles desde 1971.
// Cada tramo dice desde qué conferencia (año-mes) la persona habló con ese
// llamamiento. Los tramos salen del llamamiento publicado en cada discurso.
// Antes del primer tramo la persona no era apóstol, así que no se incluye.

export const CALLINGS = {
  P: "Presidente de la Iglesia",
  C1: "Primer Consejero de la Primera Presidencia",
  C2: "Segundo Consejero de la Primera Presidencia",
  C: "Consejero de la Primera Presidencia",
  Q: "Presidente del Cuórum de los Doce Apóstoles",
  A: "Presidente en Funciones del Cuórum de los Doce Apóstoles",
  T: "Cuórum de los Doce Apóstoles",
};

// Última conferencia revisada para esta tabla. Para las siguientes se lee el
// llamamiento en la página de cada discurso, por si hay cambios.
export const VERIFIED_THROUGH = "2026-10";

export const LEADERS = {
  "Joseph Fielding Smith": [["1971-04", "P"]],
  "Harold B. Lee": [["1971-04", "C1"], ["1972-10", "P"]],
  "Spencer W. Kimball": [["1971-04", "A"], ["1972-10", "Q"], ["1974-04", "P"]],
  "Ezra Taft Benson": [["1971-04", "T"], ["1974-04", "Q"], ["1986-04", "P"]],
  "Howard W. Hunter": [["1971-04", "T"], ["1986-04", "A"], ["1988-10", "Q"], ["1994-10", "P"]],
  "Gordon B. Hinckley": [["1971-04", "T"], ["1981-10", "C"], ["1983-04", "C2"], ["1986-04", "C1"], ["1995-04", "P"]],
  "Thomas S. Monson": [["1971-04", "T"], ["1986-04", "C2"], ["1995-04", "C1"], ["2008-04", "P"]],
  "Russell M. Nelson": [["1984-04", "T"], ["2015-10", "Q"], ["2018-04", "P"]],
  "Dallin H. Oaks": [["1984-10", "T"], ["2018-04", "C1"], ["2025-10", "Q"], ["2026-04", "P"]],
  "N. Eldon Tanner": [["1971-04", "C2"], ["1972-10", "C1"]],
  "Marion G. Romney": [["1971-04", "T"], ["1972-10", "C2"], ["1983-04", "C1"]],
  "James E. Faust": [["1978-10", "T"], ["1995-04", "C2"]],
  "Henry B. Eyring": [["1995-04", "T"], ["2007-10", "C2"], ["2008-04", "C1"], ["2018-04", "C2"], ["2025-10", "T"], ["2026-04", "C1"]],
  "Dieter F. Uchtdorf": [["2004-10", "T"], ["2008-04", "C2"], ["2018-04", "T"], ["2026-04", "A"]],
  "D. Todd Christofferson": [["2008-04", "T"], ["2026-04", "C2"]],
  "Boyd K. Packer": [["1971-04", "T"], ["1994-10", "A"], ["2008-04", "Q"]],
  "M. Russell Ballard": [["1985-10", "T"], ["2018-04", "A"]],
  "Mark E. Petersen": [["1971-04", "T"]],
  "Delbert L. Stapley": [["1971-04", "T"]],
  "LeGrand Richards": [["1971-04", "T"]],
  "Hugh B. Brown": [["1971-04", "T"]],
  "Richard L. Evans": [["1971-04", "T"]],
  "Bruce R. McConkie": [["1972-10", "T"]],
  "Marvin J. Ashton": [["1972-04", "T"]],
  "L. Tom Perry": [["1974-04", "T"]],
  "David B. Haight": [["1976-04", "T"]],
  "Neal A. Maxwell": [["1981-10", "T"]],
  "Joseph B. Wirthlin": [["1986-10", "T"]],
  "Richard G. Scott": [["1988-10", "T"]],
  "Robert D. Hales": [["1994-04", "T"]],
  "Jeffrey R. Holland": [["1994-10", "T"]],
  "David A. Bednar": [["2004-10", "T"]],
  "Quentin L. Cook": [["2007-10", "T"]],
  "Neil L. Andersen": [["2009-04", "T"]],
  "Ronald A. Rasband": [["2015-10", "T"]],
  "Gary E. Stevenson": [["2015-10", "T"]],
  "Dale G. Renlund": [["2015-10", "T"]],
  "Gerrit W. Gong": [["2018-04", "T"]],
  "Ulisses Soares": [["2018-04", "T"]],
  "Patrick Kearon": [["2024-04", "T"]],
  "Gérald Caussé": [["2026-04", "T"]],
  "Clark G. Gilbert": [["2026-04", "T"]],
};

// Fecha de llamamiento al apostolado, en orden de antigüedad, y foto de cada uno.
// Los cargos actuales se revisaron en las páginas oficiales de la Iglesia en
// diciembre de 2026. Las fotos se eligieron a mano, porque algunos discursos de
// presidentes enfermos traen la foto de quien los leyó.
const APOSTLES = [
  { name: "Joseph Fielding Smith", since: "1910-04-07", former: true, asset: "c0e03bfeca2a0501d1fc541979d6d71397930dbe" },
  { name: "Harold B. Lee", since: "1941-04-10", former: true, asset: "0f5d2fd5b2385d736ed6c21bf660facf9ed89f2b" },
  { name: "Spencer W. Kimball", since: "1943-10-07", former: true, asset: "bedf3231a4d2e9ddd981e506472ab6bf8f92fd5c" },
  { name: "Ezra Taft Benson", since: "1943-10-07", former: true, asset: "f1707bb119afba273453b707d8f52f1e1cb7b5a5" },
  { name: "Mark E. Petersen", since: "1944-04-20", former: true, asset: "9663ee985d7eeb3143614d5e3b2b86ff13bad825" },
  { name: "Delbert L. Stapley", since: "1950-10-05", former: true, asset: "c196b21909f9d75f2ed55de72e1c6ebab660b834" },
  { name: "Marion G. Romney", since: "1951-10-11", former: true, asset: "86dd002eb026b80ceb61ece41deadee6c0993289" },
  { name: "LeGrand Richards", since: "1952-04-10", former: true, asset: "2eb8479419d691123a3d5081e5171ee25e892bec" },
  { name: "Richard L. Evans", since: "1953-10-08", former: true, asset: "9fd316c17e1b14bce9b01549f54e374e1bbb234c" },
  { name: "Hugh B. Brown", since: "1958-04-10", former: true, asset: "23066b20af91f0299d505dea63135031c2b330ee" },
  { name: "Howard W. Hunter", since: "1959-10-15", former: true, asset: "16e5a0b1cc369fb7785dea63ed1be6138c6c5a57" },
  { name: "Gordon B. Hinckley", since: "1961-10-05", former: true, asset: "9595f560dccb582115f074748598470d0d0173d5" },
  { name: "N. Eldon Tanner", since: "1962-10-11", former: true, asset: "1c0ac1a5b2ed3f7783054e198dd530a55e27dbe6" },
  { name: "Thomas S. Monson", since: "1963-10-10", former: true, asset: "3d5f459f4eb57b1f4bc8676c6738372fe793f6ee" },
  { name: "Boyd K. Packer", since: "1970-04-09", former: true, asset: "740353b1e7ecd162dc57a50c12a2893505dd1d1e" },
  { name: "Marvin J. Ashton", since: "1971-12-02", former: true, asset: "75fc0f449b3696f6c3ca5a26f301bfe6df40e698" },
  { name: "Bruce R. McConkie", since: "1972-10-12", former: true, asset: "bc0e3d17806c4034a18add5a11c3efb1fde4206f" },
  { name: "L. Tom Perry", since: "1974-04-11", former: true, asset: "c3204944f561869b30148e6ba58f062abf31c5f6" },
  { name: "David B. Haight", since: "1976-01-08", former: true, asset: "f0fb874054a34122b47c001f0f1e37a1aabebd16" },
  { name: "James E. Faust", since: "1978-10-01", former: true, asset: "1079ac8548cb05534820fc39badb063db2075df8" },
  { name: "Neal A. Maxwell", since: "1981-07-23", former: true, asset: "3e2ae083ca4cf3523dc9902d6760afe41dd68c66" },
  { name: "Russell M. Nelson", since: "1984-04-12", former: true, asset: "28775be7351f78e41360c4efeeb471281796796f" },
  { name: "Dallin H. Oaks", since: "1984-05-03", asset: "zqwc0bef0te4p9vpyqsl6iz0petobt4qqqu6eebf" },
  { name: "M. Russell Ballard", since: "1985-10-10", former: true, asset: "6d7973ee6749201961be9950688487a9571b443c" },
  { name: "Joseph B. Wirthlin", since: "1986-10-09", former: true, asset: "2ffb44f595ab80f72446850475adff180e5dd242" },
  { name: "Richard G. Scott", since: "1988-10-06", former: true, asset: "7f5b9e2dc2bcda1f169762e4f3001c2921c15020" },
  { name: "Robert D. Hales", since: "1994-04-07", former: true, asset: "166c52ac74ae3a8b3abeacbd0a37f1c082bf8b52" },
  { name: "Jeffrey R. Holland", since: "1994-06-23", former: true, asset: "2173b4e314747dfc088254a3545e56484441a148" },
  { name: "Henry B. Eyring", since: "1995-04-06", asset: "604286cd61d3e299b66abc1ebd1e3e9111e03693" },
  { name: "Dieter F. Uchtdorf", since: "2004-10-07", asset: "u995avdh830m32qrgpicjtd4qle6ngf4ulr0kwvv" },
  { name: "David A. Bednar", since: "2004-10-07", asset: "vj885yy3parnhlv5moyd771cpwt48zvi48c2ziku" },
  { name: "Quentin L. Cook", since: "2007-10-11", asset: "lueo36yb85l2147tk4d0v79c1uvyyxckbq1uvkw4" },
  { name: "D. Todd Christofferson", since: "2008-04-10", asset: "txqeomq62nwbwudau19xvj4bblfatemcb6433p66" },
  { name: "Neil L. Andersen", since: "2009-04-09", asset: "sbidhv7clzobaikdb80pjh3znzmrbj5nzny4vzmh" },
  { name: "Ronald A. Rasband", since: "2015-10-08", asset: "d5mdahkbt9iy43lzgyw8zrg7bk3kd4p9nnwja01w" },
  { name: "Gary E. Stevenson", since: "2015-10-08", asset: "4b5utix6yu5fr75fb3zdvvposqayrvavmf1dv262" },
  { name: "Dale G. Renlund", since: "2015-10-08", asset: "jpqrdgvpp99wnllcsylkjl3hqw0z5dovsgmg0gf9" },
  { name: "Gerrit W. Gong", since: "2018-04-05", asset: "dyyxwat4y9llj75szsedz1jfp94dvfkt25ll03j7" },
  { name: "Ulisses Soares", since: "2018-04-05", asset: "nfpww4884omd59415p5uc3ca3l6d4sc81x68qcno" },
  { name: "Patrick Kearon", since: "2023-12-07", asset: "uyqg7hvi75v79i7hi5qghe6dhjskbdfwtifs1je6" },
  { name: "Gérald Caussé", since: "2025-11-06", asset: "5a3ecwy7trqugcedjaymukrws2b45brymd54uygp" },
  { name: "Clark G. Gilbert", since: "2026-02-12", asset: "j0vwgu442szfuomk3t85sj1dwz7ek3jj0015cajq" },
];

export const PHOTOS = Object.fromEntries(
  APOSTLES.map(({ name, asset }) => [name, `https://www.churchofjesuschrist.org/imgs/${asset}/full/!400,/0/default`]),
);

// Orden de la página de discursantes: la Primera Presidencia, los Doce, los
// presidentes que ya murieron y los demás apóstoles, por fecha de llamamiento.
export const SPEAKER_GROUPS = (() => {
  const people = APOSTLES.map(({ name, since, former = false }) => ({
    name,
    former,
    code: LEADERS[name].at(-1)[1],
    calling: former ? `Apóstol desde ${since.slice(0, 4)}` : CALLINGS[LEADERS[name].at(-1)[1]],
    photo: PHOTOS[name],
  }));
  const current = people.filter((person) => !person.former);
  const former = people.filter((person) => person.former);
  return [
    {
      name: "Primera Presidencia",
      people: ["P", "C1", "C2"].map((code) => current.find((person) => person.code === code)).filter(Boolean),
    },
    { name: "Cuórum de los Doce Apóstoles", people: current.filter((person) => ["Q", "A", "T"].includes(person.code)) },
    { name: "Presidentes de la Iglesia anteriores", people: former.filter((person) => person.code === "P") },
    { name: "Apóstoles anteriores", people: former.filter((person) => person.code !== "P") },
  ];
})();

export function callingCodeFor(speaker, year, month) {
  const when = `${year}-${month}`;
  let code = null;
  for (const [from, value] of LEADERS[speaker] || []) {
    if (when >= from) code = value;
  }
  return code;
}

// Fecha real de los cambios que en LEADERS aparecen con la primera conferencia
// siguiente. Sirve para discursos dados fuera de una conferencia.
const CHANGED_ON = {
  "1971-04": "1970-01",
  "1972-10": "1972-07",
  "1974-04": "1973-12",
  "1981-10": "1981-07",
  "1983-04": "1982-12",
  "1986-04": "1985-11",
  "1988-10": "1988-06",
  "1994-10": "1994-06",
  "1995-04": "1995-03",
  "2008-04": "2008-02",
  "2015-10": "2015-07",
  "2018-04": "2018-01",
  "2026-04": "2025-10",
};

// Cargos anteriores a la primera conferencia de la tabla, además de apóstol.
const BEFORE_1971 = {
  "Joseph Fielding Smith": [["1951-04", "Q"]],
  "Hugh B. Brown": [["1961-06", "C"], ["1970-01", "T"]],
  "N. Eldon Tanner": [["1963-10", "C2"]],
};

// Llamamiento en una fecha (año-mes), o null si todavía no era apóstol.
export function callingCodeOn(speaker, date) {
  const since = APOSTLES.find((person) => person.name === speaker)?.since.slice(0, 7);
  if (!since || date < since) return null;
  let code = "T";
  for (const [from, value] of [...(BEFORE_1971[speaker] || []), ...LEADERS[speaker]]) {
    if (date >= (CHANGED_ON[from] || from)) code = value;
  }
  return code;
}

// Lee el llamamiento en inglés de la página de un discurso.
export function callingCodeFromRole(role) {
  const text = String(role || "");
  if (/assistant/i.test(text)) return null;
  if (/first counselor in the first presidency/i.test(text)) return "C1";
  if (/second counselor in the first presidency/i.test(text)) return "C2";
  if (/counselor in the first presidency/i.test(text)) return "C";
  if (/acting president of the (quorum|council) of the twelve/i.test(text)) return "A";
  if (/president of the (quorum|council) of the twelve/i.test(text)) return "Q";
  if (/(quorum|council) of the twelve/i.test(text)) return "T";
  if (/^\s*president of the church/i.test(text)) return "P";
  return null;
}
