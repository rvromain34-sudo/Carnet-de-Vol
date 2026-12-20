// Test 3 : les formules de calculs.js, testées seules (sans navigateur, très rapide).
// Lancer : node tests/test-calculs.js
const C = require('../calculs.js');

// Un vol fictif : durées en heures (l'appli stocke des minutes).
const vol = o => Object.assign({ sa: '', tj: 0, tn: 0, rj: 0, rn: 0 }, o, { day: (o.jour || 0) * 60, night: (o.nuit || 0) * 60 });

let erreurs = 0;
function verifie(nom, obtenu, attendu) {
  const ok = JSON.stringify(obtenu) === JSON.stringify(attendu);
  if (!ok) erreurs++;
  console.log(`${ok ? '✓' : '✗'} ${nom} → ${JSON.stringify(obtenu)}${ok ? '' : ' (attendu ' + JSON.stringify(attendu) + ')'}`);
}

// Décomptes retraite ET décorations (heures × coefficient, sans arrondi)
let t = C.decomptes([vol({ sa: '20', jour: 10, nuit: 2 })]).total;
verifie('Code 20 : 10 h jour + 2 h nuit, retraite (5 et 7)', t.retraite, 64);
verifie('Code 20 : 10 h jour + 2 h nuit, décorations (5 et 9)', t.decorations, 68);

t = C.decomptes([vol({ sa: '', tj: 2, tn: 1, rj: 1, rn: 1 })]).total;
verifie('Forfaits 2 TAG J + 1 TAG N + 1 TR J + 1 TR N, retraite', t.retraite, 16 + 10 + 3 + 6);
verifie('Forfaits 2 TAG J + 1 TAG N + 1 TR J + 1 TR N, décorations', t.decorations, 20 + 12 + 8 + 10);

t = C.decomptes([1, 2, 3].map(() => vol({ sa: '35', jour: 0.8 }))).total;
verifie('3 vols de 0,4 : décompte exact', t.retraite, 1.2);
verifie('3 vols de 0,4 : journées RISAC', C.journeesRetraite(t.retraite), 1);

verifie('Vol sans code SA : rien', C.decomptes([vol({ sa: '', jour: 5 })]).total.retraite, 0);
verifie('Code inconnu : rien', C.decomptes([vol({ sa: '99', jour: 5 })]).total.retraite, 0);

// Arrondi classique, une seule fois
verifie('Arrondi 0,4 → 0', C.journeesRetraite(0.4), 0);
verifie('Arrondi 0,5 → 1', C.journeesRetraite(0.5), 1);
verifie('Arrondi 2,5 → 3', C.journeesRetraite(2.5), 3);
verifie('Plafond retraite 1400 → 730', C.journeesRetraite(1400), 730);
verifie('Pas de plafond décorations 1400 → 1400', C.journeesDecorations(1400), 1400);

// Affichage de la valeur exacte
verifie('Affichage 1,2', C.affichageExact(1.2), '1,2');
verifie('Affichage 50 (sans ,0)', C.affichageExact(50), '50');
verifie('Affichage plafonné 1400 → 730', C.affichageExact(1400), '730');
verifie('Affichage 0,1 + 0,2', C.affichageExact(0.1 + 0.2), '0,3');

console.log(erreurs ? `\n${erreurs} erreur(s)` : '\nToutes les formules sont conformes.');
process.exit(erreurs ? 1 : 0);
