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

export function callingCodeFor(speaker, year, month) {
  const when = `${year}-${month}`;
  let code = null;
  for (const [from, value] of LEADERS[speaker] || []) {
    if (when >= from) code = value;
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
