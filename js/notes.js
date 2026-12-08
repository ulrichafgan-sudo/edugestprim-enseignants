// Lecture d'une note tapée au téléphone : mêmes règles que domain.notes.lire_note (PC).
// La valeur reste une chaîne (jamais de nombre flottant) : elle part telle quelle en ligne.

const CODES = ["ABS", "ABN", "DISP"];
const NOMBRE = /^-?\d+(?:\.\d+)?$/;

function centiemes(texte) {
  const [entier, fraction = ""] = String(texte).replace("-", "").split(".");
  return Number(entier) * 100 + Number((fraction + "00").slice(0, 2));
}

export function lireNote(texte, noteMax) {
  const propre = String(texte ?? "").trim();
  if (!propre) return { valeur: null, code: null };
  if (CODES.includes(propre.toUpperCase())) return { valeur: null, code: propre.toUpperCase() };
  const nombre = propre.replace(",", ".");
  if (!NOMBRE.test(nombre)) return { erreur: "illisible" };
  if (nombre.startsWith("-") && centiemes(nombre) > 0) return { erreur: "negative" };
  const [entier, fraction] = nombre.replace(/^-/, "").split(".");
  if (fraction !== undefined && fraction.length > 2) return { erreur: "decimales" };
  if (centiemes(nombre) > centiemes(noteMax)) return { erreur: "trop_grande" };
  const valeur = entier.replace(/^0+(?=\d)/, "") + (fraction !== undefined ? "." + fraction : "");
  return { valeur, code: null };
}

// Ce que montre la case : « 12,5 », « ABS », ou rien.
export function afficherNote(valeur, code) {
  if (code) return code;
  if (valeur === null || valeur === undefined || valeur === "") return "";
  return String(valeur).replace(".", ",");
}
