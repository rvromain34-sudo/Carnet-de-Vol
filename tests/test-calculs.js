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
verifie('3 vols de 0,4 (même rubrique) : journées RISAC', C.risac([1, 2, 3].map(() => vol({ sa: '35', jour: 0.8 }))).total.retraite, 1);

verifie('Vol sans code SA : rien', C.decomptes([vol({ sa: '', jour: 5 })]).total.retraite, 0);
verifie('Code inconnu : rien', C.decomptes([vol({ sa: '99', jour: 5 })]).total.retraite, 0);

// RISAC : arrondi rubrique par rubrique (arrêté de 1971, art. 4)
const r = l => C.risac(l).total;
verifie('Arrondi d’une ligne 0,4 → 0', r([vol({ sa: '35', jour: 0.8 })]).retraite, 0);
verifie('Arrondi d’une ligne 0,5 → 1', r([vol({ sa: '35', jour: 1 })]).retraite, 1);
verifie('Arrondi d’une ligne 2,5 → 3', r([vol({ sa: '35', jour: 5 })]).retraite, 3);
verifie('Deux rubriques à 0,4 : 0 + 0 = 0 (pas 0,8 → 1)', r([vol({ sa: '35', jour: 0.8 }), vol({ sa: '30', jour: 0.2 })]).retraite, 0);
verifie('Codes 10 et 11 sur la même ligne 1A : 0,25 h × 6 + 0,25 h × 6 = 3', r([vol({ sa: '10', jour: 0.25 }), vol({ sa: '11', jour: 0.25 })]).retraite, 3);
verifie('Jour et nuit additionnés avant arrondi : 0,1 h × 5 + 0,1 h × 7 = 1,2 → 1', r([vol({ sa: '20', jour: 0.1, nuit: 0.1 })]).retraite, 1);

// RISAC homologué réel (heures saisies dans l'appli, résultats lus sur le formulaire)
const reel = C.risac([vol({ sa: '10', jour: 35.1, nuit: 15.6 }), vol({ sa: '40', jour: 55.6, nuit: 35.2 }), vol({ sa: '', tj: 8, tn: 12 }), vol({ sa: '47', jour: 49.3, nuit: 28.5 })]);
const lig = Object.fromEntries(reel.lignes.filter(l => l.active).map(l => [l.rubrique, [l.retraite, l.decorations]]));
verifie('RISAC réel : lignes 1A, 7A, 9, 12 (retraite, décorations)', lig, { '1A': [335, 437], '7A': [252, 308], '9': [184, 224], '12': [319, 679] });
verifie('RISAC réel : totaux 1090 et 1648', [reel.total.retraite, reel.total.decorations], [1090, 1648]);
verifie('RISAC réel : 1090 j = 3 ans 0 mois 10 j', C.anMoisJour(1090), [3, 0, 10]);
verifie('RISAC réel : 1648 j = 4 ans 6 mois 28 j', C.anMoisJour(1648), [4, 6, 28]);
verifie('RISAC réel : retenu 2 ans (720 j) en retraite et en décorations', [reel.total.retraiteRetenue, reel.total.decorationsRetenue], [720, 720]);
verifie('Conversion 335 j = 0 an 11 mois 5 j', C.anMoisJour(335), [0, 11, 5]);
verifie('Conversion 679 j = 1 an 10 mois 19 j', C.anMoisJour(679), [1, 10, 19]);

// Affichage de la valeur exacte
verifie('Affichage 1,2', C.affichageExact(1.2), '1,2');
verifie('Affichage 50 (sans ,0)', C.affichageExact(50), '50');
verifie('Affichage plafonné 1400 → 720', C.affichageExact(1400), '720');
verifie('Affichage 0,1 + 0,2', C.affichageExact(0.1 + 0.2), '0,3');

console.log(erreurs ? `\n${erreurs} erreur(s)` : '\nToutes les formules sont conformes.');
process.exit(erreurs ? 1 : 0);
