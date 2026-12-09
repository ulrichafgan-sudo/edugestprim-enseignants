// Service worker : le site s'ouvre sans Internet. Le cache d'abord pour les fichiers du site ;
// jamais pour la base en ligne (autre origine : non interceptée).
// VERSION change à chaque publication (tools/publier_site.py) pour livrer la nouvelle version.
const VERSION = "edugestprim-enseignants-f8b8b2ba7b91";
const FICHIERS = [
  "./",
  "./index.html",
  "./app.css",
  "./config.js",
  "./manifest.webmanifest",
  "./js/api.js",
  "./js/app.js",
  "./js/demarrage.js",
  "./js/file.js",
  "./js/icones.js",
  "./js/notes.js",
  "./js/presents.js",
  "./js/saisie.js",
  "./js/secours.js",
  "./js/telephone.js",
  "./js/textes.js",
  "./icones/icone-192.png",
  "./icones/icone-512.png",
  "./icones/maskable-512.png",
];

self.addEventListener("install", (evenement) => {
  // cache: "reload" : jamais une copie périmée du cache HTTP dans la nouvelle version.
  const requetes = FICHIERS.map((f) => new Request(f, { cache: "reload" }));
  evenement.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(requetes)));
  self.skipWaiting();
});

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request;
  if (requete.method !== "GET" || new URL(requete.url).origin !== self.location.origin) return;
  evenement.respondWith(
    caches.match(requete, { ignoreSearch: true }).then((trouve) => trouve || fetch(requete)),
  );
});
