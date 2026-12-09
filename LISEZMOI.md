# Site enseignants (PWA)

Site statique, sans dépendance, publié seul (GitHub Pages). Le code principal reste privé.

- `index.html` + `js/demarrage.js` : point d'entrée ; `js/app.js` : écrans (rejoindre, connexion, mes classes).
- `js/api.js` : Supabase (session anonyme, puis `rejoindre_etablissement` / `connecter_enseignant`).
- `js/notes.js`, `js/telephone.js` : mêmes règles que le PC (`domain/notes.py`, `domain/telephone.py`).
- `sw.js` : hors ligne ; `VERSION` est remplacée à la publication par une empreinte du contenu.
- Icônes : `python -m tools.icones_pwa`.
- Tests : `node --test "enseignants/tests/*.test.mjs"`.

Prérequis Supabase : « Allow anonymous sign-ins » activé (voir `supabase/LISEZMOI.md`).

## Publier une nouvelle version

Adresse publique : https://edugestprim-enseignants.netlify.app/ (Netlify, relié au dépôt GitHub ; GitHub Pages est bloqué sur certains réseaux camerounais)
(dépôt public `ulrichafgan-sudo/edugestprim-enseignants`, GitHub Pages sur `main`, racine).

1. `python -m tools.publier_site .publication` : copie contrôlée (pas de tests, pas de `.py`,
   aucune clé secrète, aucun fichier de plus de 1 Mo) et nouvelle `VERSION`.
2. `cd .publication`, `git add -A`, `git commit -m "Site enseignants …"`, `git push`.
   Le dossier `.publication/` n'est pas suivi par le dépôt principal.
3. Les téléphones prennent la nouvelle version à l'ouverture suivante du site.
