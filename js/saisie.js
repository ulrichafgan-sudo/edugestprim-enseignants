// Écrans « Saisie » (notes ou compétences) et « Moyennes » d'une classe.
import {
  afficher,
  api,
  bandeauHorsLigne,
  ecranClasses,
  ecrireCache,
  el,
  enregistrerEcranClasse,
  entete,
  etat,
  icone,
  lireCache,
  messageErreur,
  retenirEcran,
} from "./app.js";
import { cleDe, creerFile, envoiUnique } from "./file.js";
import { afficherNote, lireNote } from "./notes.js";
import { langueActuelle, t } from "./textes.js";

export const file = creerFile();
const choix = { periode: null, matiere: null };
let dernierRapport = { refusees: [], horsLigne: false, reessayer: false };
let affiche = { eleves: [], evaluations: [] }; // pour nommer l'élève d'une note refusée
let surFile = null; // rappel de l'écran affiché quand la file change

// --- envoi de la file ---
export const envoyerFile = envoiUnique(
  async () => {
    // Sans session (déconnecté, jeton refusé), rien ne part : la file attend la reconnexion.
    if (!file.taille() || !api.session()) return;
    const rapport = await file.vider((table, lignes) => {
      const cle = table === "notes" ? "eleve_id,evaluation_id,matiere_id" : "eleve_id,periode_id,matiere_id";
      return api.ecrire(table, lignes, cle);
    });
    dernierRapport = rapport;
    etat.horsLigne = rapport.horsLigne;
  },
  () => surFile && surFile(),
);

window.addEventListener("online", () => envoyerFile());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") envoyerFile();
});
setInterval(() => envoyerFile(), 30_000);
envoyerFile(); // ce qui restait de la dernière fois part dès l'ouverture

// --- données de la classe (gardées pour l'usage hors ligne) ---
async function lireOuCache(cle, lecture) {
  try {
    const donnees = await lecture();
    ecrireCache(cle, donnees);
    return donnees;
  } catch (e) {
    const garde = lireCache(cle);
    if (e && e.horsLigne && garde) {
      etat.horsLigne = true;
      return garde;
    }
    throw e;
  }
}

function chargerClasse(classe) {
  const niveau = `eq.${classe.niveau_code}`;
  return lireOuCache(`classe.${classe.id}`, async () => {
    const [periodes, matieres, modes, evaluations, eleves, releves] = await Promise.all([
      api.lire("periodes", { order: "numero.asc" }),
      api.lire("matieres", { niveau_code: niveau, order: "ordre.asc" }),
      api.lire("modes", { niveau_code: niveau }),
      api.lire("evaluations", { order: "ordre.asc" }),
      api.lire("eleves", { classe_id: `eq.${classe.id}`, actif: "eq.true", order: "nom.asc,prenoms.asc" }),
      api.lire("releves", { classe_id: `eq.${classe.id}` }),
    ]);
    return { periodes, matieres, modes, evaluations, eleves, releves };
  });
}

function periodeDuJour(periodes) {
  const aujourd = new Date().toISOString().slice(0, 10);
  return (
    periodes.find((p) => p.debut <= aujourd && aujourd <= p.fin) ||
    [...periodes].reverse().find((p) => p.debut <= aujourd) ||
    periodes[0] ||
    null
  );
}

function nomMatiere(m) {
  return langueActuelle() === "en" && m.nom_en ? m.nom_en : m.nom;
}

function modeDe(donnees, periodeId) {
  const m = donnees.modes.find((x) => x.periode_id === periodeId);
  return m ? m.mode : "NOTES";
}

function releveDe(donnees, matiereId, periodeId) {
  return donnees.releves.find((r) => r.matiere_id === matiereId && r.periode_id === periodeId) || null;
}

// --- bandeau d'état de la file ---
function raisonRefus(r) {
  if (r.code === "42501") return t("refus_droits");
  if (r.code === "23514") return t("refus_bareme");
  return t("refus_autre", { message: r.message });
}

function ligneRefusee(r) {
  const l = r.ligne;
  const eleve = affiche.eleves.find((e) => e.id === l.eleve_id);
  const evaluation = affiche.evaluations.find((e) => e.id === l.evaluation_id);
  const qui = [eleve ? `${eleve.nom} ${eleve.prenoms}` : t("eleve"), evaluation ? evaluation.libelle : null].filter(Boolean).join(", ");
  const valeur = l.table === "notes" ? afficherNote(l.valeur, l.code) || "—" : l.niveau ? t(`niveau_${l.niveau}`) : "—";
  return el("p", { classe: "alerte alerte--erreur" }, t("refusee", { qui, valeur, raison: raisonRefus(r) }));
}

function bandeauFile() {
  const n = file.lister().length;
  const texte = !n ? t("file_vide") : n === 1 ? t("file_une") : t("file_attente", { n });
  const genre = n ? "attente" : "ok";
  const horsLigne = n && (etat.horsLigne || !navigator.onLine);
  const enPause = n && !horsLigne && dernierRapport.reessayer;
  const refusees = file.refusees();
  return el(
    "div",
    { classe: "etat-file", role: "status" },
    el("p", { classe: `etat-file__ligne etat-file__ligne--${genre}` }, icone(genre === "ok" ? "cloud-check" : "cloud-arrow-up"), texte),
    horsLigne ? el("p", { classe: "etat-file__ligne etat-file__ligne--attente" }, icone("wifi-slash"), t("file_hors_ligne")) : null,
    enPause ? el("p", { classe: "etat-file__ligne etat-file__ligne--attente" }, icone("arrows-clockwise"), t("file_en_pause")) : null,
    refusees.map(ligneRefusee),
    refusees.length
      ? el("button", { type: "button", classe: "bouton bouton--lien", onclick: () => { file.oublierRefusees(); if (surFile) surFile(); } }, t("refus_compris"))
      : null,
  );
}

// --- écran : saisie ---
async function ecranSaisie(classe) {
  retenirEcran(() => ecranSaisie(classe));
  surFile = null;
  afficher(entete(classe.nom, ecranClasses), el("p", { classe: "chargement" }, t("chargement")));
  let donnees;
  try {
    donnees = await chargerClasse(classe);
  } catch (e) {
    return afficher(entete(classe.nom, ecranClasses), el("main", { classe: "contenu" }, el("p", { classe: "alerte alerte--erreur" }, messageErreur(e))));
  }
  if (!donnees.periodes.some((p) => p.id === choix.periode)) choix.periode = periodeDuJour(donnees.periodes)?.id ?? null;
  if (!donnees.matieres.some((m) => m.matiere_id === choix.matiere)) choix.matiere = donnees.matieres[0]?.matiere_id ?? null;
  const periode = donnees.periodes.find((p) => p.id === choix.periode);
  const matiere = donnees.matieres.find((m) => m.matiere_id === choix.matiere);
  const selecteurs = el(
    "div",
    { classe: "selecteurs" },
    el(
      "label",
      { classe: "champ" },
      el("span", { classe: "champ__libelle" }, t("periode")),
      el(
        "select",
        { onchange: (ev) => { choix.periode = ev.target.value; ecranSaisie(classe); } },
        donnees.periodes.map((p) => el("option", { value: p.id, selected: p.id === choix.periode }, p.libelle)),
      ),
    ),
    el(
      "label",
      { classe: "champ" },
      el("span", { classe: "champ__libelle" }, t("matiere")),
      el(
        "select",
        { onchange: (ev) => { choix.matiere = ev.target.value; ecranSaisie(classe); } },
        donnees.matieres.map((m) => el("option", { value: m.matiere_id, selected: m.matiere_id === choix.matiere }, nomMatiere(m))),
      ),
    ),
  );
  if (!periode || !matiere) {
    return afficher(entete(classe.nom, ecranClasses), el("main", { classe: "contenu" }, selecteurs, el("p", { classe: "aide" }, t("rien_a_saisir"))));
  }
  const competences = modeDe(donnees, periode.id) === "COMPETENCES";
  const evaluations = donnees.evaluations.filter((e) => e.periode_id === periode.id);
  const releve = releveDe(donnees, matiere.matiere_id, periode.id);
  const verrouille = Boolean(releve && releve.statut !== "BROUILLON");
  let saisies;
  try {
    saisies = competences
      ? await lireOuCache(`acq.${classe.id}.${periode.id}.${matiere.matiere_id}`, () =>
          api.lire("acquisitions", { periode_id: `eq.${periode.id}`, matiere_id: `eq.${matiere.matiere_id}` }))
      : await lireOuCache(`notes.${classe.id}.${periode.id}.${matiere.matiere_id}`, () =>
          evaluations.length
            ? api.lire("notes", { matiere_id: `eq.${matiere.matiere_id}`, evaluation_id: `in.(${evaluations.map((e) => e.id).join(",")})` })
            : Promise.resolve([]));
  } catch (e) {
    saisies = [];
    etat.horsLigne = Boolean(e && e.horsLigne);
  }
  // Les cases encore dans la file priment sur ce que la base a renvoyé.
  const valeurs = new Map();
  for (const s of saisies) valeurs.set(cleDe({ table: competences ? "acquisitions" : "notes", ...s }), s);
  for (const l of file.lister()) valeurs.set(cleDe(l), l);

  const contexte = { classe, periode, matiere, verrouille, valeurs, eleves: donnees.eleves };
  affiche = { eleves: donnees.eleves, evaluations: donnees.evaluations };
  const grille = competences ? grilleCompetences(contexte) : grilleNotes(contexte, evaluations);
  const zoneFile = el("div", {}, bandeauFile());
  surFile = () => zoneFile.replaceChildren(bandeauFile());
  const actions = el(
    "div",
    { classe: "actions" },
    !verrouille
      ? el("button", { type: "button", classe: "bouton bouton--primaire", onclick: () => remettre(classe, periode, matiere) }, icone("paper-plane-tilt"), t("remettre"))
      : null,
    !competences
      ? el("button", { type: "button", classe: "bouton", onclick: () => ecranMoyennes(classe, periode, donnees) }, t("voir_moyennes"))
      : null,
  );
  afficher(
    entete(classe.nom, ecranClasses),
    bandeauHorsLigne(),
    el(
      "main",
      { classe: "contenu" },
      selecteurs,
      zoneFile,
      verrouille
        ? el("p", { classe: "alerte alerte--info" }, icone("lock-simple"), releve.statut === "VALIDE" ? t("releve_valide") : t("releve_soumis"))
        : null,
      grille,
      actions,
    ),
  );
  envoyerFile();
}

function nomEleve(e) {
  return el("th", { scope: "row", classe: "grille__eleve" }, el("span", { classe: "grille__nom" }, e.nom), " ", e.prenoms);
}

function grilleNotes({ periode, matiere, verrouille, valeurs, eleves }, evaluations) {
  if (!evaluations.length) return el("p", { classe: "aide" }, t("aucune_evaluation"));
  const etablissement = etat.profil.etablissement.id;
  const message = el("p", { classe: "alerte alerte--erreur grille__message", hidden: true, role: "alert" });
  const corps = eleves.map((eleve) =>
    el(
      "tr",
      {},
      nomEleve(eleve),
      evaluations.map((ev) => {
        const ligne = { table: "notes", eleve_id: eleve.id, evaluation_id: ev.id, matiere_id: matiere.matiere_id };
        const actuelle = valeurs.get(cleDe(ligne));
        const champ = el("input", {
          classe: "case",
          value: actuelle ? afficherNote(actuelle.valeur, actuelle.code) : "",
          inputmode: "decimal",
          autocomplete: "off",
          disabled: verrouille,
          "aria-label": `${eleve.nom} ${eleve.prenoms} — ${ev.libelle}`,
        });
        champ.dataset.precedente = champ.value;
        const valider = () => {
          if (champ.value === champ.dataset.precedente) return;
          const lu = lireNote(champ.value, matiere.note_max);
          if (lu.erreur) {
            message.textContent = t(`note_${lu.erreur}`, { max: afficherNote(String(matiere.note_max), null) });
            message.hidden = false;
            champ.classList.add("case--erreur");
            champ.value = champ.dataset.precedente;
            return;
          }
          message.hidden = true;
          champ.classList.remove("case--erreur");
          champ.value = afficherNote(lu.valeur, lu.code);
          champ.dataset.precedente = champ.value;
          // saisi_le : heure de la frappe, pour que le PC repère une note tapée hors ligne
          // avant une correction de la direction (simple avertissement).
          file.ajouter({ ...ligne, etablissement_id: etablissement, valeur: lu.valeur, code: lu.code || "", saisi_le: new Date().toISOString() });
          if (surFile) surFile();
          envoyerFile();
        };
        champ.addEventListener("blur", valider);
        champ.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            valider();
            const cases = [...document.querySelectorAll(".case:not(:disabled)")];
            cases[cases.indexOf(champ) + 1]?.focus();
          }
        });
        return el("td", {}, champ);
      }),
    ),
  );
  return el(
    "div",
    { classe: "grille" },
    message,
    el("p", { classe: "aide" }, t("note_sur", { max: afficherNote(String(matiere.note_max), null), periode: periode.libelle })),
    el(
      "div",
      { classe: "grille__defilement" },
      el(
        "table",
        { classe: "grille__table" },
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, t("eleve")), evaluations.map((ev) => el("th", { scope: "col" }, ev.libelle)))),
        el("tbody", {}, corps),
      ),
    ),
  );
}

function grilleCompetences({ periode, matiere, verrouille, valeurs, eleves }) {
  const etablissement = etat.profil.etablissement.id;
  return el(
    "ul",
    { classe: "competences" },
    eleves.map((eleve) => {
      const ligne = { table: "acquisitions", eleve_id: eleve.id, periode_id: periode.id, matiere_id: matiere.matiere_id };
      const actuelle = valeurs.get(cleDe(ligne)) || { niveau: "", observation: "" };
      const niveau = el(
        "select",
        { disabled: verrouille, "aria-label": `${eleve.nom} — ${t("niveau")}` },
        ["", "A", "EC", "NA"].map((n) => el("option", { value: n, selected: n === actuelle.niveau }, n ? t(`niveau_${n}`) : "—")),
      );
      const observation = el("input", {
        value: actuelle.observation || "",
        maxlength: "200",
        disabled: verrouille,
        placeholder: t("observation"),
        "aria-label": `${eleve.nom} — ${t("observation")}`,
      });
      const enregistrer = () => {
        file.ajouter({
          ...ligne,
          etablissement_id: etablissement,
          niveau: niveau.value,
          observation: observation.value.trim().replace(/\s+/g, " ").slice(0, 200),
        });
        if (surFile) surFile();
        envoyerFile();
      };
      niveau.addEventListener("change", enregistrer);
      observation.addEventListener("change", enregistrer);
      return el("li", { classe: "competence" }, el("p", { classe: "grille__eleve" }, el("span", { classe: "grille__nom" }, eleve.nom), " ", eleve.prenoms), niveau, observation);
    }),
  );
}

async function remettre(classe, periode, matiere) {
  if (!window.confirm(t("remettre_confirmer", { matiere: nomMatiere(matiere), periode: periode.libelle }))) return;
  await envoyerFile();
  if (file.lister().some((l) => l.matiere_id === matiere.matiere_id)) {
    return window.alert(t("remettre_hors_ligne"));
  }
  try {
    await api.rpc("soumettre_releve", { p_classe: classe.id, p_matiere: matiere.matiere_id, p_periode: periode.id });
  } catch (e) {
    return window.alert(messageErreur(e));
  }
  ecranSaisie(classe);
}

// --- écran : moyennes ---
async function ecranMoyennes(classe, periode, donnees) {
  retenirEcran(() => ecranMoyennes(classe, periode, donnees));
  surFile = null;
  const retour = () => ecranSaisie(classe);
  afficher(entete(t("moyennes"), retour), el("p", { classe: "chargement" }, t("chargement")));
  let moyennes;
  try {
    moyennes = await lireOuCache(`moy.${classe.id}.${periode.id}`, () => api.lire("moyennes", { periode_id: `eq.${periode.id}` }));
  } catch (e) {
    return afficher(entete(t("moyennes"), retour), el("main", { classe: "contenu" }, el("p", { classe: "alerte alerte--erreur" }, messageErreur(e))));
  }
  const parCase = new Map(moyennes.map((m) => [`${m.eleve_id}|${m.matiere_id}`, m.moyenne]));
  const dates = moyennes.map((m) => m.modifie_le).filter(Boolean).sort();
  const date = dates.length ? new Date(dates.at(-1)).toLocaleString(langueActuelle() === "en" ? "en-GB" : "fr-FR") : "—";
  afficher(
    entete(`${t("moyennes")} — ${periode.libelle}`, retour),
    bandeauHorsLigne(),
    el(
      "main",
      { classe: "contenu" },
      el("p", { classe: "aide" }, t("moyennes_source", { date })),
      el(
        "div",
        { classe: "grille__defilement" },
        el(
          "table",
          { classe: "grille__table" },
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, t("eleve")), donnees.matieres.map((m) => el("th", { scope: "col" }, nomMatiere(m))))),
          el(
            "tbody",
            {},
            donnees.eleves.map((e) =>
              el("tr", {}, nomEleve(e), donnees.matieres.map((m) => el("td", { classe: "moyenne" }, parCase.get(`${e.id}|${m.matiere_id}`) || "—"))),
            ),
          ),
        ),
      ),
    ),
  );
}

enregistrerEcranClasse((classe) => ecranSaisie(classe));
