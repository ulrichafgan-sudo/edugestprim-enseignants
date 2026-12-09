// Point d'entrée : charge les écrans (app.js, puis saisie.js qui s'y enregistre) et démarre.
import { demarrer } from "./app.js";
import "./saisie.js";

window.edugestprimDemarre = true; // le message de secours (secours.js) n'a plus lieu d'être
demarrer();
