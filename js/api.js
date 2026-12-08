// Accès à la base en ligne (Supabase : Auth + PostgREST), sans bibliothèque.
// Le téléphone ouvre une session anonyme ; la base vérifie ensuite le numéro et le mot de passe
// (rejoindre_etablissement / connecter_enseignant) et rattache la session à l'enseignant.
// Erreurs levées : {horsLigne: true} sans réseau, sinon {statut, message}.

const CLE_SESSION = "edugestprim.session";
const TAILLE_PAGE = 1000;
const MARGE = 60;

function messageDe(donnees) {
  if (donnees && typeof donnees === "object") {
    for (const cle of ["message", "msg", "error_description", "error"]) {
      if (donnees[cle]) return String(donnees[cle]);
    }
  }
  return typeof donnees === "string" ? donnees.slice(0, 300) : "";
}

export function creerApi({
  url,
  cle,
  stockage = globalThis.localStorage,
  fetch = (...args) => globalThis.fetch(...args),
  maintenant = () => Date.now() / 1000,
}) {
  const base = url.replace(/\/$/, "");
  let session = lireSession();

  function lireSession() {
    try {
      return JSON.parse(stockage.getItem(CLE_SESSION)) || null;
    } catch {
      return null;
    }
  }

  function garder(s) {
    session = s;
    if (s) stockage.setItem(CLE_SESSION, JSON.stringify(s));
    else stockage.removeItem(CLE_SESSION);
  }

  async function appel(methode, chemin, { corps, entetes = {}, params, authentifie = true } = {}) {
    const h = { apikey: cle, "Content-Type": "application/json", ...entetes };
    if (authentifie && session) h.Authorization = `Bearer ${session.acces}`;
    const adresse = base + chemin + (params ? "?" + new URLSearchParams(params) : "");
    let reponse;
    try {
      reponse = await fetch(adresse, {
        method: methode,
        headers: h,
        body: corps === undefined ? undefined : JSON.stringify(corps),
      });
    } catch {
      throw { horsLigne: true };
    }
    const texte = await reponse.text();
    let donnees = null;
    try {
      donnees = texte ? JSON.parse(texte) : null;
    } catch {
      donnees = texte;
    }
    if (!reponse.ok) {
      const code = donnees && typeof donnees === "object" && donnees.code ? String(donnees.code) : "";
      throw { statut: reponse.status, code, message: messageDe(donnees) };
    }
    return donnees;
  }

  function nouvelleSession(d) {
    if (!d || !d.access_token) throw { statut: 400, message: "Session refusée par le serveur." };
    garder({
      acces: d.access_token,
      rafraichissement: d.refresh_token,
      expireA: d.expires_at || maintenant() + (d.expires_in || 3600),
      userId: d.user ? d.user.id : null,
    });
    return session;
  }

  async function sessionAnonyme() {
    if (session) return session;
    return nouvelleSession(await appel("POST", "/auth/v1/signup", { corps: {}, authentifie: false }));
  }

  async function rafraichir() {
    try {
      const d = await appel("POST", "/auth/v1/token", {
        params: { grant_type: "refresh_token" },
        corps: { refresh_token: session.rafraichissement },
        authentifie: false,
      });
      return nouvelleSession(d);
    } catch (e) {
      if (e.horsLigne) throw e;
      garder(null); // jeton refusé : il faudra se reconnecter
      throw { statut: 401, sansSession: true, message: e.message || "" };
    }
  }

  async function rafraichirSiBesoin() {
    if (session && session.expireA - MARGE < maintenant()) await rafraichir();
    return session;
  }

  async function authentifie(methode, chemin, options) {
    // Sans session, la base répondrait « permission refusée » : ce n'est pas un refus de la donnée.
    if (!session) throw { statut: 401, sansSession: true, message: "" };
    await rafraichirSiBesoin();
    try {
      return await appel(methode, chemin, options);
    } catch (e) {
      if (e.statut !== 401 || !session) throw e;
      await rafraichir();
      return appel(methode, chemin, options);
    }
  }

  return {
    session: () => session,
    rafraichirSiBesoin,
    async rejoindre(code, telephone, motDePasse) {
      await sessionAnonyme();
      return authentifie("POST", "/rest/v1/rpc/rejoindre_etablissement", {
        corps: { p_code: code, p_telephone: telephone, p_mot_de_passe: motDePasse },
      });
    },
    async connecter(telephone, motDePasse) {
      await sessionAnonyme();
      return authentifie("POST", "/rest/v1/rpc/connecter_enseignant", {
        corps: { p_telephone: telephone, p_mot_de_passe: motDePasse },
      });
    },
    async deconnecter() {
      try {
        if (session) await appel("POST", "/auth/v1/logout");
      } catch {
        // hors ligne ou session déjà finie : on oublie quand même la session
      }
      garder(null);
    },
    async lire(table, filtres = {}) {
      const lignes = [];
      for (;;) {
        const debut = lignes.length;
        const page = await authentifie("GET", `/rest/v1/${table}`, {
          params: { select: "*", ...filtres },
          entetes: { "Range-Unit": "items", Range: `${debut}-${debut + TAILLE_PAGE - 1}` },
        });
        lignes.push(...(page || []));
        if (!page || page.length < TAILLE_PAGE) return lignes;
      }
    },
    ecrire(table, lignes, surConflit) {
      return authentifie("POST", `/rest/v1/${table}`, {
        params: { on_conflict: surConflit },
        corps: lignes,
        entetes: { Prefer: "resolution=merge-duplicates,return=minimal" },
      });
    },
    rpc(nom, args = {}) {
      return authentifie("POST", `/rest/v1/rpc/${nom}`, { corps: args });
    },
  };
}
