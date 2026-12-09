// Message de secours, en JavaScript ancien (script classique, pas un module) pour tourner partout.
// Si l'application n'a pas démarré au bout de 12 secondes (navigateur trop ancien ou intégré à
// une application de QR code, réseau coupé pendant le chargement), on l'explique au lieu de
// laisser « Chargement… » indéfiniment.
(function (fenetre) {
  var DELAI = 12000;

  function bloc(nom, texte, classe) {
    var e = fenetre.document.createElement(nom);
    e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  }

  function verifier() {
    var app = fenetre.document.getElementById("app");
    if (fenetre.edugestprimDemarre || !app || !app.querySelector(".chargement")) return;
    var cadre = bloc("div", "", "alerte alerte--erreur secours");
    cadre.appendChild(bloc("p", "La page n'a pas pu démarrer.", "secours__titre"));
    cadre.appendChild(
      bloc(
        "p",
        "Ouvrez ce lien avec Google Chrome (à jour), vérifiez la connexion Internet, puis rechargez.",
      ),
    );
    cadre.appendChild(
      bloc(
        "p",
        "The page could not start. Open this link in an up-to-date Google Chrome, check the Internet connection, then reload.",
      ),
    );
    var bouton = bloc("button", "Recharger / Reload", "bouton bouton--primaire");
    bouton.addEventListener("click", function () {
      fenetre.location.reload();
    });
    cadre.appendChild(bouton);
    app.textContent = "";
    app.appendChild(cadre);
  }

  fenetre.setTimeout(verifier, DELAI);
})(window);
