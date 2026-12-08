// Site enseignants : écrans rendus sans framework, une fonction par écran.
import { CONFIG } from "../config.js";
import { creerApi } from "./api.js";
import { creerFile } from "./file.js";
import { ICONES } from "./icones.js";
import { presents } from "./presents.js";
import { chiffresTelephone } from "./telephone.js";
import { choisirLangue, langueActuelle, langueMemorisee, t } from "./textes.js";

export const api = creerApi(CONFIG);
const racine = document.getElementById("app");
const CLE_RELIE = "edugestprim.relie";
const CLE_CACHE = "edugestprim.cache.";
export const etat = { profil: lireCache("profil"), classes: lireCache("classes") || [], horsLigne: false };
const ecrans = { classe: null };

// --- petits outils ---
export function el(tag, attributs = {}, ...enfants) {
  const noeud = document.createElement(tag);
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (valeur === false || valeur === null || valeur === undefined) continue;
    if (nom.startsWith("on")) noeud.addEventListener(nom.slice(2), valeur);
    else if (nom === "classe") noeud.className = valeur;
    else noeud.setAttribute(nom, valeur === true ? "" : valeur);
  }
  for (const enfant of presents(enfants)) {
    noeud.append(enfant instanceof Node ? enfant : document.createTextNode(String(enfant)));
  }
  return noeud;
}

export function icone(nom) {
  const span = el("span", { classe: "icone", "aria-hidden": "true" });
  span.innerHTML = ICONES[nom] || ""; // fichiers SVG du projet, jamais de texte saisi
  return span;
}

export function lireCache(cle) {
  try {
    return JSON.parse(localStorage.getItem(CLE_CACHE + cle));
  } catch {
    return null;
  }
}

export function ecrireCache(cle, valeur) {
  localStorage.setItem(CLE_CACHE + cle, JSON.stringify(valeur));
}

function viderCaches() {
  for (const cle of Object.keys(localStorage)) {
    if (cle.startsWith(CLE_CACHE)) localStorage.removeItem(cle);
  }
}

export function afficher(...noeuds) {
  racine.replaceChildren(...presents(noeuds));
  window.scrollTo(0, 0);
}

export function messageErreur(e) {
  if (e && e.horsLigne) return t("hors_ligne");
  return t("erreur_serveur", { message: (e && e.message) || String(e) });
}

function alerte(texte, genre = "erreur") {
  return el("p", { classe: `alerte alerte--${genre}`, role: "alert" }, texte);
}

function couleur(valeur, defaut) {
  return /^#[0-9A-Fa-f]{6}$/.test(valeur || "") ? valeur : defaut;
}

function texteSur(fond) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.4 ? "#111827" : "#FFFFFF";
}

function appliquerTheme(profil) {
  const e = (profil && profil.etablissement) || {};
  const primaire = couleur(e.couleur_primaire, "#012763");
  const style = document.documentElement.style;
  style.setProperty("--c-primaire", primaire);
  style.setProperty("--c-sur-primaire", texteSur(primaire));
  style.setProperty("--c-secondaire", couleur(e.couleur_secondaire, "#FEB201"));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", primaire);
  if (!langueMemorisee() && (e.langue === "fr" || e.langue === "en")) choisirLangue(e.langue, false);
  document.title = e.nom ? `${t("titre")} — ${e.nom}` : t("titre");
}

export function entete(titre, retour = null) {
  const e = (etat.profil && etat.profil.etablissement) || {};
  return el(
    "header",
    { classe: "entete" },
    retour
      ? el("button", { type: "button", classe: "bouton-icone", "aria-label": "←", onclick: retour }, icone("arrow-left"))
      : null,
    el("div", { classe: "entete__titres" }, el("p", { classe: "entete__ecole" }, e.nom || "EduGestPrim"), el("h1", {}, titre)),
    el(
      "button",
      {
        type: "button",
        classe: "bouton-langue",
        onclick: () => {
          choisirLangue(langueActuelle() === "fr" ? "en" : "fr");
          rafraichirEcran();
        },
      },
      icone("translate"),
      t("langue"),
    ),
  );
}

export function bandeauHorsLigne() {
  return etat.horsLigne || !navigator.onLine
    ? el("p", { classe: "bandeau-hors-ligne", role: "status" }, icone("wifi-slash"), t("bandeau_hors_ligne"))
    : null;
}

let ecranCourant = () => demarrer();
export function rafraichirEcran() {
  ecranCourant();
}
export function retenirEcran(fonction) {
  ecranCourant = fonction;
}

function champ(nom, libelle, attributs = {}) {
  return el(
    "label",
    { classe: "champ" },
    el("span", { classe: "champ__libelle" }, libelle),
    el("input", { name: nom, required: true, ...attributs }),
  );
}

function verrouiller(formulaire, occupe) {
  for (const n of formulaire.querySelectorAll("button, input")) n.disabled = occupe;
}

// --- écran : rejoindre l'école avec un code ---
function ecranRejoindre(code = "", erreur = "") {
  retenirEcran(() => ecranRejoindre(code));
  const formulaire = el(
    "form",
    { classe: "formulaire", novalidate: true },
    el("p", { classe: "aide" }, t("rejoindre_aide")),
    erreur ? alerte(erreur) : null,
    champ("code", t("code"), { value: code, autocomplete: "off", autocapitalize: "characters" }),
    champ("telephone", t("telephone"), { type: "tel", inputmode: "tel", autocomplete: "tel" }),
    champ("mdp", t("mot_de_passe"), { type: "password", autocomplete: "new-password", minlength: "8" }),
    champ("mdp2", t("mot_de_passe_encore"), { type: "password", autocomplete: "new-password" }),
    el("button", { type: "submit", classe: "bouton bouton--primaire" }, icone("check-circle"), t("rejoindre")),
    el("button", { type: "button", classe: "bouton bouton--lien", onclick: () => ecranConnexion() }, t("deja_un_compte")),
  );
  formulaire.addEventListener("submit", async (evenement) => {
    evenement.preventDefault();
    const d = Object.fromEntries(new FormData(formulaire));
    const saisi = String(d.code || "").toUpperCase().replace(/\s/g, "");
    let telephone;
    try {
      telephone = chiffresTelephone(d.telephone);
    } catch {
      return ecranRejoindre(saisi, t("telephone_invalide"));
    }
    if (!saisi) return ecranRejoindre(saisi, t("code_vide"));
    if (String(d.mdp).length < 8) return ecranRejoindre(saisi, t("mdp_court"));
    if (d.mdp !== d.mdp2) return ecranRejoindre(saisi, t("mdp_differents"));
    verrouiller(formulaire, true);
    try {
      if (api.session()) await api.deconnecter(); // un téléphone, un enseignant : session neuve
      await api.rejoindre(saisi, telephone, d.mdp);
      localStorage.setItem(CLE_RELIE, "1");
      await chargerProfil();
    } catch (e) {
      ecranRejoindre(saisi, messageErreur(e));
    }
  });
  afficher(entete(t("rejoindre_titre")), el("main", { classe: "contenu" }, formulaire));
}

// --- écran : connexion ---
function ecranConnexion(erreur = "") {
  retenirEcran(() => ecranConnexion());
  const formulaire = el(
    "form",
    { classe: "formulaire", novalidate: true },
    el("p", { classe: "aide" }, t("connexion_aide")),
    erreur ? alerte(erreur) : null,
    champ("telephone", t("telephone"), { type: "tel", inputmode: "tel", autocomplete: "tel" }),
    champ("mdp", t("mot_de_passe"), { type: "password", autocomplete: "current-password" }),
    el("button", { type: "submit", classe: "bouton bouton--primaire" }, icone("lock-simple"), t("se_connecter")),
    el("button", { type: "button", classe: "bouton bouton--lien", onclick: () => ecranRejoindre() }, t("j_ai_un_code")),
  );
  formulaire.addEventListener("submit", async (evenement) => {
    evenement.preventDefault();
    const d = Object.fromEntries(new FormData(formulaire));
    let telephone;
    try {
      telephone = chiffresTelephone(d.telephone);
    } catch {
      return ecranConnexion(t("telephone_invalide"));
    }
    verrouiller(formulaire, true);
    try {
      const resultat = await api.connecter(telephone, d.mdp);
      if (resultat === "bloque") return ecranConnexion(t("bloque"));
      if (resultat !== "ok") return ecranConnexion(t("identifiants_incorrects"));
      localStorage.setItem(CLE_RELIE, "1");
      await chargerProfil();
    } catch (e) {
      ecranConnexion(messageErreur(e));
    }
  });
  afficher(entete(t("connexion_titre")), el("main", { classe: "contenu" }, formulaire));
}

// --- écran : accès retiré ---
function ecranRetire() {
  retenirEcran(ecranRetire);
  afficher(
    entete(t("titre")),
    el(
      "main",
      { classe: "contenu" },
      alerte(t("acces_retire")),
      el("button", { type: "button", classe: "bouton", onclick: () => deconnecter() }, icone("sign-out"), t("se_deconnecter")),
    ),
  );
}

// --- écran : mes classes ---
export function ecranClasses() {
  retenirEcran(ecranClasses);
  const p = etat.profil || {};
  const liste = etat.classes.length
    ? el(
        "ul",
        { classe: "liste-classes" },
        etat.classes.map((c) =>
          el(
            "li",
            {},
            el(
              "button",
              { type: "button", classe: "carte-classe", onclick: () => ouvrirClasse(c) },
              icone("chalkboard-teacher"),
              el("span", { classe: "carte-classe__nom" }, c.nom),
              el("span", { classe: "carte-classe__niveau" }, c.niveau_nom),
            ),
          ),
        ),
      )
    : el("p", { classe: "aide" }, t("aucune_classe"));
  afficher(
    entete(t("mes_classes")),
    bandeauHorsLigne(),
    el(
      "main",
      { classe: "contenu" },
      p.nom ? el("p", { classe: "bonjour" }, t("bonjour", { nom: p.nom })) : null,
      liste,
      el("button", { type: "button", classe: "bouton bouton--lien", onclick: () => deconnecter() }, icone("sign-out"), t("se_deconnecter")),
    ),
  );
}

export function enregistrerEcranClasse(fonction) {
  ecrans.classe = fonction;
}

function ouvrirClasse(classe) {
  if (ecrans.classe) ecrans.classe(classe);
}

// --- démarrage ---
async function chargerProfil() {
  afficher(el("p", { classe: "chargement" }, t("chargement")));
  try {
    const profil = await api.rpc("mon_profil");
    if (!profil) {
      etat.profil = null;
      return localStorage.getItem(CLE_RELIE) ? ecranRetire() : ecranConnexion();
    }
    etat.profil = profil;
    etat.horsLigne = false;
    ecrireCache("profil", profil);
    appliquerTheme(profil);
    etat.classes = await api.lire("classes", { order: "ordre.asc" });
    ecrireCache("classes", etat.classes);
    ecranClasses();
  } catch (e) {
    if (e && e.horsLigne && etat.profil) {
      etat.horsLigne = true;
      appliquerTheme(etat.profil);
      return ecranClasses();
    }
    if (!api.session()) return ecranConnexion(); // jeton refusé : se reconnecter
    ecranConnexion(messageErreur(e));
  }
}

export async function deconnecter() {
  // Les notes pas encore envoyées restent sur le téléphone : on prévient avant de couper la session.
  const enAttente = creerFile().taille();
  if (enAttente && !window.confirm(t("deconnexion_file", { n: enAttente }))) return;
  await api.deconnecter();
  localStorage.removeItem(CLE_RELIE);
  viderCaches();
  etat.profil = null;
  etat.classes = [];
  ecranConnexion();
}

export async function demarrer() {
  const code = new URLSearchParams(location.search).get("code");
  if (code) {
    history.replaceState(null, "", location.pathname);
    return ecranRejoindre(code.toUpperCase());
  }
  if (!api.session()) return ecranConnexion();
  if (etat.profil) appliquerTheme(etat.profil);
  return chargerProfil();
}

window.addEventListener("online", () => {
  etat.horsLigne = false;
  rafraichirEcran();
});
window.addEventListener("offline", () => rafraichirEcran());

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
choisirLangue(langueActuelle(), false);
