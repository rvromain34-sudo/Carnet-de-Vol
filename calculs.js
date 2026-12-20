// =====================================================================
// calculs.js : les règles de calcul des bonifications pour services aériens
//
// Source : instruction n° 1150/ARM/DRH-AAE/SDEPRH-HEM/BPRH-CA du 22 octobre 2021
// (BOC n° 9 du 4 février 2022). Vérification : docs/verification-calculs.md
//
// Ce fichier ne touche ni à l'écran ni aux données enregistrées :
// il reçoit des vols et renvoie des nombres. C'est ce qui permet de le tester seul.
//
// Unités : dans l'appli, les durées des vols sont stockées en MINUTES
// (champs day = jour, night = nuit). Les coefficients s'appliquent à des HEURES.
// =====================================================================
(function (racine) {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Table des codes SA (annexe II de l'instruction)
  //    [code, intitulé, [retraite jour, décorations jour, retraite nuit, décorations nuit], famille]
  //    Un coefficient 0 = case vide dans le tableau officiel.
  //    La famille (0 à 6) sert seulement à l'affichage (couleur, regroupement).
  // ---------------------------------------------------------------
  var CODES_SA = [
    ['10', 'Opération / zone hostile — avion de combat', [6, 8, 8, 10], 0],
    ['11', 'Opération / zone hostile — hélicoptère d’intervention', [6, 8, 8, 10], 0],
    ['12', 'Opération / zone hostile — transport et autres', [4, 8, 4, 10], 0],
    ['60', 'Essais type nouveau — avion de combat à réaction', [8, 8, 10, 10], 1],
    ['61', 'Essais type nouveau — hélicoptère', [8, 8, 10, 10], 1],
    ['62', 'Essais type nouveau — transport et autres', [8, 8, 10, 10], 1],
    ['63', 'Essais type nouveau — entraînement à réaction', [8, 8, 10, 10], 1],
    ['20', 'Avion de combat à réaction', [5, 5, 7, 9], 2],
    ['21', 'Avion d’entraînement à réaction', [2, 3, 3, 4], 2],
    ['22', 'Avion de combat à hélice', [2, 3, 4, 4], 2],
    ['30', 'Transport / autres — préparation au combat', [2, 3, 4, 4], 3],
    ['35', 'Transport / autres — autres missions', [0.5, 3, 1, 4], 3],
    ['40', 'Hélicoptère — préparation au combat', [2, 3, 4, 4], 4],
    ['45', 'Hélicoptère — liaison', [1, 3, 2, 4], 4],
    ['50', 'Secours — hélicoptère', [3, 3, 4, 4], 5],
    ['55', 'Secours — entraînement à réaction', [3, 3, 4, 4], 5],
    ['57', 'Secours — transport et autres', [3, 3, 4, 4], 5],
    ['70', 'Catapultage / accrochage plateforme mobile (1 h)', [8, 10, 10, 12], 6],
    ['80', 'Vol en planeur', [0.5, 1, 2, 2], 6],
    ['47', 'Vol suivi d’une descente en rappel / treuillage', [3, 8, 6, 10], 6],
    ['95', 'Descente en rappel / treuillage (1 h)', [3, 8, 6, 10], 6],
    ['90/96', 'Parachute non homologué (1 h)', [10, 12, 0, 0], 6],
    ['91/97', 'Parachute à ouverture retardée (1 h)', [8, 10, 10, 10], 6],
    ['92/98', 'Parachute à ouverture normale (1 h)', [3, 8, 6, 10], 6]
  ];

  // Accès rapide par code : SAD['20'] donne la ligne du code 20.
  var SAD = {};
  CODES_SA.forEach(function (ligne) { SAD[ligne[0]] = ligne; });

  // Plafond retraite : « dans la limite de deux ans par année civile » (point 1).
  var PLAFOND_RETRAITE = 730;

  // Forfaits : chaque acte compte pour 1 h de vol, quelle que soit sa durée (point 2.2).
  //   tj / tn = TAG jour / nuit -> code 70 ; rj / rn = TR jour / nuit -> code 95
  var FORFAITS = [
    { champ: 'tj', code: '70', nuit: false },
    { champ: 'tn', code: '70', nuit: true },
    { champ: 'rj', code: '95', nuit: false },
    { champ: 'rn', code: '95', nuit: true }
  ];

  // Efface les poussières de calcul des nombres à virgule (0,1 + 0,2 = 0,30000000000000004).
  function precision(x) { return Math.round(x * 1e6) / 1e6; }

  // ---------------------------------------------------------------
  // 2. Cumul des minutes par code SA
  //    Renvoie { '20': [minutes jour, minutes nuit], '70': [...], ... }
  //    Un vol sans code SA connu ne compte pas, mais ses forfaits TAG/TR comptent.
  // ---------------------------------------------------------------
  function cumulParCode(vols) {
    var cumul = {};
    function ajoute(code, nuit, minutes) {
      var c = cumul[code] = cumul[code] || [0, 0];
      c[nuit ? 1 : 0] += minutes;
    }
    vols.forEach(function (vol) {
      if (SAD[vol.sa]) {
        ajoute(vol.sa, false, vol.day || 0);
        ajoute(vol.sa, true, vol.night || 0);
      }
      FORFAITS.forEach(function (f) { ajoute(f.code, f.nuit, (vol[f.champ] || 0) * 60); });
    });
    return cumul;
  }

  // ---------------------------------------------------------------
  // 3. Décomptes = heures × coefficient (point 3), SANS arrondi
  //    Renvoie, pour chaque code puis au total :
  //    retraiteJour, decorationsJour, retraiteNuit, decorationsNuit,
  //    minutesJour, minutesNuit, et les totaux retraite / decorations.
  // ---------------------------------------------------------------
  function decomptes(vols) {
    var cumul = cumulParCode(vols);
    var total = { minutesJour: 0, minutesNuit: 0, retraiteJour: 0, decorationsJour: 0, retraiteNuit: 0, decorationsNuit: 0 };
    var parCode = {};
    CODES_SA.forEach(function (ligne) {
      var code = ligne[0], coef = ligne[2], m = cumul[code];
      if (!m || m[0] + m[1] === 0) return;
      var hJour = m[0] / 60, hNuit = m[1] / 60;
      var d = {
        minutesJour: m[0], minutesNuit: m[1],
        retraiteJour: hJour * coef[0], decorationsJour: hJour * coef[1],
        retraiteNuit: hNuit * coef[2], decorationsNuit: hNuit * coef[3]
      };
      parCode[code] = d;
      Object.keys(total).forEach(function (k) { total[k] += d[k]; });
    });
    total.retraite = precision(total.retraiteJour + total.retraiteNuit);
    total.decorations = precision(total.decorationsJour + total.decorationsNuit);
    return { parCode: parCode, total: total };
  }

  // Bonification retraite exacte (sans arrondi) : sert à l'accueil et aux Bilans.
  function bonificationRetraite(vols) { return decomptes(vols).total.retraite; }

  // ---------------------------------------------------------------
  // 4. Journées du RISAC : « arrondi à l'heure la plus voisine » (point 3)
  //    Arrondi classique, une seule fois sur le total de l'année :
  //    décimale de 0 à 4 vers le bas, de 5 à 9 vers le haut.
  //    Le plafond de 730 j ne s'applique qu'à la retraite.
  // ---------------------------------------------------------------
  function journeesRetraite(decompte) { return Math.min(Math.round(decompte), PLAFOND_RETRAITE); }
  function journeesDecorations(decompte) { return Math.round(decompte); }

  // Affichage de la valeur exacte, plafonnée : 1.2 -> « 1,2 » ; 50 -> « 50 »
  function affichageExact(valeur) {
    var v = Math.round(Math.min(valeur, PLAFOND_RETRAITE) * 10) / 10;
    return v.toFixed(1).replace('.', ',').replace(/,0$/, '');
  }

  var Calculs = {
    CODES_SA: CODES_SA, SAD: SAD, PLAFOND_RETRAITE: PLAFOND_RETRAITE, FORFAITS: FORFAITS,
    precision: precision, cumulParCode: cumulParCode, decomptes: decomptes,
    bonificationRetraite: bonificationRetraite,
    journeesRetraite: journeesRetraite, journeesDecorations: journeesDecorations,
    affichageExact: affichageExact
  };

  // Dans le navigateur : window.Calculs. Dans les tests (Node) : require('./calculs.js').
  if (typeof module !== 'undefined' && module.exports) module.exports = Calculs;
  else racine.Calculs = Calculs;
})(this);
