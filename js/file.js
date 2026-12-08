// File d'attente des cases saisies : gardée sur le téléphone, envoyée dès que le réseau revient.
// Une case = une entrée (la dernière valeur saisie gagne).

const CLE = "edugestprim.file";

export function cleDe(ligne) {
  return [ligne.table, ligne.eleve_id, ligne.evaluation_id ?? ligne.periode_id, ligne.matiere_id].join("|");
}

function sansTable({ table, ...reste }) {
  return reste;
}

export function creerFile(stockage = globalThis.localStorage) {
  const lire = () => {
    try {
      return JSON.parse(stockage.getItem(CLE)) || {};
    } catch {
      return {};
    }
  };
  const ecrire = (entrees) => stockage.setItem(CLE, JSON.stringify(entrees));

  // Retire les lignes envoyées, sauf si la case a été retouchée entre-temps.
  function retirerSiInchangees(lignes) {
    const entrees = lire();
    for (const ligne of lignes) {
      const cle = cleDe(ligne);
      if (JSON.stringify(entrees[cle]) === JSON.stringify(ligne)) delete entrees[cle];
    }
    ecrire(entrees);
  }

  return {
    ajouter(ligne) {
      const entrees = lire();
      delete entrees[cleDe(ligne)];
      entrees[cleDe(ligne)] = ligne;
      ecrire(entrees);
    },
    lister() {
      return Object.values(lire());
    },
    retirer(cles) {
      const entrees = lire();
      for (const cle of cles) delete entrees[cle];
      ecrire(entrees);
    },
    taille() {
      return Object.keys(lire()).length;
    },
    // envoyer(table, lignes) → Promise ; renvoie {envoyees, refusees: [{ligne, message}], horsLigne}.
    async vider(envoyer) {
      const rapport = { envoyees: 0, refusees: [], horsLigne: false };
      const parTable = new Map();
      for (const ligne of Object.values(lire())) {
        if (!parTable.has(ligne.table)) parTable.set(ligne.table, []);
        parTable.get(ligne.table).push(ligne);
      }
      for (const [table, lignes] of parTable) {
        try {
          await envoyer(table, lignes.map(sansTable));
          retirerSiInchangees(lignes);
          rapport.envoyees += lignes.length;
          continue;
        } catch (e) {
          if (!e || e.horsLigne) {
            rapport.horsLigne = true;
            continue;
          }
        }
        // Paquet refusé : une ligne à la fois, pour ne garder que les vraies erreurs.
        for (const ligne of lignes) {
          try {
            await envoyer(table, [sansTable(ligne)]);
            rapport.envoyees += 1;
          } catch (e) {
            if (!e || e.horsLigne) {
              rapport.horsLigne = true;
              continue;
            }
            rapport.refusees.push({ ligne, message: e.message || "" });
          }
          retirerSiInchangees([ligne]);
        }
      }
      return rapport;
    },
  };
}

// Un seul envoi à la fois : un appel pendant un envoi en cours reçoit la même promesse.
// Le verrou est levé après coup (finally), même quand il n'y avait rien à envoyer.
export function envoiUnique(envoyer, apres = () => {}) {
  let enCours = null;
  return function lancer() {
    if (!enCours) {
      enCours = Promise.resolve()
        .then(envoyer)
        .finally(() => {
          enCours = null;
          apres();
        });
    }
    return enCours;
  };
}
