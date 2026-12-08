// Enfants à afficher : on retire null, undefined et false (écrans construits avec « cond ? x : null »).
export function presents(liste) {
  return liste.flat().filter((n) => n !== null && n !== undefined && n !== false);
}
