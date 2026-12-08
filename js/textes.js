// Textes du site enseignants, en français et en anglais ; {nom} est remplacé par la valeur.

const CLE_LANGUE = "edugestprim.langue";

export const DICTIONNAIRES = {
  fr: {
    titre: "Saisie des notes",
    chargement: "Chargement…",
    hors_ligne: "Pas de connexion Internet : vos notes restent sur ce téléphone et partiront plus tard.",
    bandeau_hors_ligne: "Hors ligne",
    erreur_serveur: "Le serveur a refusé : {message}",
    rejoindre_titre: "Rejoindre votre école",
    rejoindre_aide: "Entrez le code remis par l'administration, votre numéro de téléphone, et choisissez un mot de passe.",
    code: "Code d'invitation",
    telephone: "Numéro de téléphone",
    mot_de_passe: "Mot de passe",
    mot_de_passe_encore: "Mot de passe (encore)",
    rejoindre: "Rejoindre",
    j_ai_un_code: "J'ai un code d'invitation",
    deja_un_compte: "J'ai déjà un mot de passe",
    connexion_titre: "Connexion",
    connexion_aide: "Votre numéro de téléphone et le mot de passe choisi la première fois.",
    se_connecter: "Se connecter",
    se_deconnecter: "Se déconnecter",
    mdp_court: "Le mot de passe doit faire 8 caractères au moins.",
    mdp_differents: "Les deux mots de passe sont différents.",
    telephone_invalide: "Numéro de téléphone invalide.",
    code_vide: "Entrez le code d'invitation.",
    identifiants_incorrects: "Numéro ou mot de passe incorrect.",
    bloque: "Trop d'essais : réessayez dans 15 minutes.",
    acces_retire: "Votre accès a été retiré. Voyez l'administration de l'école.",
    mes_classes: "Mes classes",
    aucune_classe: "Aucune classe ne vous est confiée pour l'instant. Voyez l'administration de l'école.",
    eleves: "{n} élèves",
    langue: "English",
    bonjour: "Bonjour, {nom}",
    periode: "Période",
    matiere: "Matière",
    eleve: "Élève",
    rien_a_saisir: "Rien à saisir pour cette classe pour l'instant.",
    aucune_evaluation: "Aucune évaluation n'est prévue pour cette période.",
    note_sur: "Notes sur {max} — {periode}. Tapez ABS, ABN ou DISP si besoin.",
    note_illisible: "Note illisible : tapez un nombre (12,5), ABS, ABN ou DISP.",
    note_negative: "Une note ne peut pas être négative.",
    note_decimales: "Deux chiffres après la virgule au plus.",
    note_trop_grande: "La note doit être entre 0 et {max}.",
    file_vide: "Tout est envoyé",
    file_une: "1 note en attente d'envoi",
    file_attente: "{n} notes en attente d'envoi",
    file_hors_ligne: "Hors ligne : elles partiront au retour du réseau",
    refusee: "Note non acceptée — {qui} : {valeur}. {raison}",
    refus_droits: "Le relevé a été validé par la direction, ou votre accès a été retiré.",
    refus_bareme: "La valeur ne respecte pas le barème.",
    refus_autre: "Refus du serveur : {message}",
    refus_compris: "J'ai compris",
    file_en_pause: "Envoi en pause : nouvel essai dans quelques instants",
    deconnexion_file: "{n} note(s) ne sont pas encore envoyées. Elles partiront à votre prochaine connexion sur ce téléphone. Se déconnecter quand même ?",
    releve_soumis: "Notes remises à la direction",
    releve_valide: "Notes validées par la direction",
    remettre: "Remettre à la direction",
    remettre_confirmer: "Remettre les notes de {matiere} ({periode}) à la direction ? Vous ne pourrez plus les modifier.",
    remettre_hors_ligne: "Des notes ne sont pas encore envoyées : attendez le réseau, puis recommencez.",
    voir_moyennes: "Voir les moyennes",
    moyennes: "Moyennes",
    moyennes_source: "Calculées par le logiciel de l'école ; dernière mise à jour : {date}",
    niveau: "Niveau",
    niveau_A: "A — Acquis",
    niveau_EC: "EC — En cours",
    niveau_NA: "NA — Non acquis",
    observation: "Observation",
  },
  en: {
    titre: "Mark entry",
    chargement: "Loading…",
    hors_ligne: "No Internet connection: your marks stay on this phone and will be sent later.",
    bandeau_hors_ligne: "Offline",
    erreur_serveur: "The server refused: {message}",
    rejoindre_titre: "Join your school",
    rejoindre_aide: "Enter the code given by the school office, your phone number, and choose a password.",
    code: "Invitation code",
    telephone: "Phone number",
    mot_de_passe: "Password",
    mot_de_passe_encore: "Password (again)",
    rejoindre: "Join",
    j_ai_un_code: "I have an invitation code",
    deja_un_compte: "I already have a password",
    connexion_titre: "Sign in",
    connexion_aide: "Your phone number and the password you chose the first time.",
    se_connecter: "Sign in",
    se_deconnecter: "Sign out",
    mdp_court: "The password must be at least 8 characters long.",
    mdp_differents: "The two passwords are different.",
    telephone_invalide: "Invalid phone number.",
    code_vide: "Enter the invitation code.",
    identifiants_incorrects: "Wrong number or password.",
    bloque: "Too many attempts: try again in 15 minutes.",
    acces_retire: "Your access has been removed. Please see the school office.",
    mes_classes: "My classes",
    aucune_classe: "No class is assigned to you yet. Please see the school office.",
    eleves: "{n} pupils",
    langue: "Français",
    bonjour: "Hello, {nom}",
    periode: "Term",
    matiere: "Subject",
    eleve: "Pupil",
    rien_a_saisir: "Nothing to enter for this class yet.",
    aucune_evaluation: "No assessment is planned for this term.",
    note_sur: "Marks out of {max} — {periode}. Type ABS, ABN or DISP if needed.",
    note_illisible: "Unreadable mark: type a number (12.5), ABS, ABN or DISP.",
    note_negative: "A mark cannot be negative.",
    note_decimales: "Two decimal places at most.",
    note_trop_grande: "The mark must be between 0 and {max}.",
    file_vide: "Everything is sent",
    file_une: "1 mark waiting to be sent",
    file_attente: "{n} marks waiting to be sent",
    file_hors_ligne: "Offline: they will be sent when the network is back",
    refusee: "Mark not accepted — {qui}: {valeur}. {raison}",
    refus_droits: "The head has approved this mark sheet, or your access was removed.",
    refus_bareme: "The value does not fit the marking scale.",
    refus_autre: "Refused by the server: {message}",
    refus_compris: "Understood",
    file_en_pause: "Sending paused: trying again shortly",
    deconnexion_file: "{n} mark(s) are not sent yet. They will be sent the next time you sign in on this phone. Sign out anyway?",
    releve_soumis: "Marks handed in to the head",
    releve_valide: "Marks approved by the head",
    remettre: "Hand in to the head",
    remettre_confirmer: "Hand in the {matiere} marks ({periode}) to the head? You will not be able to change them.",
    remettre_hors_ligne: "Some marks are not sent yet: wait for the network, then try again.",
    voir_moyennes: "See averages",
    moyennes: "Averages",
    moyennes_source: "Calculated by the school software; last update: {date}",
    niveau: "Level",
    niveau_A: "A — Achieved",
    niveau_EC: "EC — In progress",
    niveau_NA: "NA — Not achieved",
    observation: "Remark",
  },
};

function stockage() {
  return globalThis.localStorage ?? null;
}

let langue = (stockage() && stockage().getItem(CLE_LANGUE)) || "fr";

export function choisirLangue(nouvelle, memoriser = true) {
  if (!DICTIONNAIRES[nouvelle]) return langue;
  langue = nouvelle;
  if (memoriser && stockage()) stockage().setItem(CLE_LANGUE, nouvelle);
  if (globalThis.document) globalThis.document.documentElement.lang = nouvelle;
  return langue;
}

export function langueActuelle() {
  return langue;
}

export function langueMemorisee() {
  return Boolean(stockage() && stockage().getItem(CLE_LANGUE));
}

export function t(cle, valeurs = {}) {
  const texte = DICTIONNAIRES[langue][cle] ?? DICTIONNAIRES.fr[cle] ?? cle;
  return texte.replace(/\{(\w+)\}/g, (_, k) => String(valeurs[k] ?? ""));
}
