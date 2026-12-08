# Site enseignants (PWA)

Site statique, sans dépendance, publié seul (GitHub Pages). Le code principal reste privé.

- `index.html` + `js/demarrage.js` : point d'entrée ; `js/app.js` : écrans (rejoindre, connexion, mes classes).
- `js/api.js` : Supabase (session anonyme, puis `rejoindre_etablissement` / `connecter_enseignant`).
- `js/notes.js`, `js/telephone.js` : mêmes règles que le PC (`domain/notes.py`, `domain/telephone.py`).
- `sw.js` : hors ligne ; changer `VERSION` à chaque publication.
- Icônes : `python -m tools.icones_pwa`.
- Tests : `node --test "enseignants/tests/*.test.mjs"`.

Prérequis Supabase : « Allow anonymous sign-ins » activé (voir `supabase/LISEZMOI.md`).
