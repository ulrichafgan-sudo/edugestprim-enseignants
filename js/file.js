// File d'attente des cases saisies : gardée sur le téléphone, envoyée dès que le réseau revient.
// Une case = une entrée (la dernière valeur saisie gagne).

const CLE = "edugestprim.file";
const CLE_REFUSEES = "edugestprim.refusees";

// Erreur passagère : pas de réseau, pas de session, serveur indisponible ou saturé, réponse
// illisible. La note n'a pas été jugée : on la garde. Un refus définitif a un statut 4xx.
export function estPassagere(e) {
  if (!e || e.horsLigne || e.sansSession || typeof e.statut !== "number") return true;
  return e.statut === 401 || e.statut === 408 || e.statut === 429 || e.statut >= 500;
}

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
  const lireRefusees = () => {
    try {
      const liste = JSON.parse(stockage.getItem(CLE_REFUSEES));
      return Array.isArray(liste) ? liste : [];
    } catch {
      return [];
    }
  };
  const ecrireRefusees = (liste) => stockage.setItem(CLE_REFUSEES, JSON.stringify(liste));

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
    // Notes refusées par la base : gardées (et affichées) jusqu'à ce que l'enseignant les mette de côté.
    refusees() {
      return lireRefusees();
    },
    oublierRefusees() {
      stockage.removeItem(CLE_REFUSEES);
    },
    // envoyer(table, lignes) → Promise ; renvoie {envoyees, refusees: [{ligne, message, code}],
    // horsLigne, reessayer}. Seul un vrai refus de la donnée retire une ligne : sans réseau, sans
    // session ou quand le serveur a un souci passager, tout reste dans la file pour le prochain essai.
    async vider(envoyer) {
      const rapport = { envoyees: 0, refusees: [], horsLigne: false, reessayer: false };
      const parTable = new Map();
      for (const ligne of Object.values(lire())) {
        if (!parTable.has(ligne.table)) parTable.set(ligne.table, []);
        parTable.get(ligne.table).push(ligne);
      }
      const attendre = (e) => {
        rapport.reessayer = true;
        if (e && e.horsLigne) rapport.horsLigne = true;
      };
      for (const [table, lignes] of parTable) {
        try {
          await envoyer(table, lignes.map(sansTable));
          retirerSiInchangees(lignes);
          rapport.envoyees += lignes.length;
          continue;
        } catch (e) {
          if (estPassagere(e)) {
            attendre(e);
            continue;
          }
        }
        // Paquet refusé : une ligne à la fois, pour ne garder que les vraies erreurs.
        for (const ligne of lignes) {
          try {
            await envoyer(table, [sansTable(ligne)]);
            rapport.envoyees += 1;
          } catch (e) {
            if (estPassagere(e)) {
              attendre(e);
              break;
            }
            const refus = { ligne, message: e.message || "", code: e.code || "" };
            rapport.refusees.push(refus);
            ecrireRefusees([...lireRefusees(), refus].slice(-50));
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
