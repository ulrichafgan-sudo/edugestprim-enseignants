// Numéros de téléphone : mêmes règles que domain.telephone.normaliser_telephone (PC).

const SEPARATEURS = /\s*(?:\/|;|,|\||\n|\bou\b|\bor\b|\bet\b|\band\b)\s*/gi;

export function separerTelephones(texte) {
  return String(texte).trim().split(SEPARATEURS).filter((m) => m.trim());
}

// « 6 77 12 34 56 » → « +237677123456 » ; lève une Error si le numéro est douteux.
export function normaliserTelephone(texte) {
  const brut = String(texte ?? "").trim();
  if (separerTelephones(brut).length > 1) throw new Error(`« ${brut} » contient plusieurs numéros.`);
  const international = brut.startsWith("+") || brut.startsWith("00");
  let chiffres = brut.replace(/\D/g, "");
  if (chiffres.startsWith("00")) chiffres = chiffres.slice(2);
  if (chiffres.length === 12 && chiffres.startsWith("237")) chiffres = chiffres.slice(3);
  if (!international && chiffres.length === 10 && chiffres[0] === "0" && "62".includes(chiffres[1])) {
    chiffres = chiffres.slice(1);
  }
  if (chiffres.length === 9 && "62".includes(chiffres[0])) return "+237" + chiffres;
  if (!international && (chiffres.length === 10 || chiffres.length === 11) && "62".includes(chiffres[0])) {
    throw new Error(`« ${brut} » : un chiffre de trop pour un numéro camerounais.`);
  }
  if (chiffres.length >= 8) return "+" + chiffres;
  throw new Error(`« ${brut} » n'est pas un numéro de téléphone valide.`);
}

// Le numéro tel que la base en ligne le garde : chiffres seuls, indicatif compris.
export function chiffresTelephone(texte) {
  return normaliserTelephone(texte).slice(1);
}
