// Test 2 : l'appli calcule-t-elle les bonnes journées de bonification (retraite) ?
// On ouvre la vraie appli dans un navigateur invisible, avec des vols fictifs,
// puis on lit le compteur « Bonif. » de l'accueil.
// Lancer : node tests/test-bonifications.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
const AN = String(new Date().getFullYear());

// Un vol fictif. Durées en heures ; l'appli les stocke en minutes.
function vol(o) {
  return Object.assign({ date: AN + '-03-15', fn: 'Pilote', pilot: 'Test', plane: 'Rafale',
    land: 1, tj: 0, tn: 0, rj: 0, rn: 0, wj: 0, wn: 0, nature: 'Test', obs: '', sa: '' },
    o, { day: (o.jour || 0) * 60, night: (o.nuit || 0) * 60 });
}

// Chaque cas : des vols + le nombre de journées attendu, calculé à la main
// avec le tableau de l'annexe II (heures × coefficient retraite, arrondi).
const CAS = [
  ['10 h de jour, code 20 (coef. 5)', [vol({ sa: '20', jour: 10 })], 50],
  ['2 h de nuit, code 20 (coef. 7)', [vol({ sa: '20', nuit: 2 })], 14],
  ['4 h de jour, code 35 (coef. 0,5)', [vol({ sa: '35', jour: 4 })], 2],
  ['3 h jour + 1 h nuit, code 30 (2 et 4)', [vol({ sa: '30', jour: 3, nuit: 1 })], 10],
  ['2 TAG jour + 1 TAG nuit (1 h chacun, code 70 : 8 et 10)', [vol({ sa: '', tj: 2, tn: 1 })], 26],
  ['1 TR jour + 1 TR nuit (1 h chacun, code 95 : 3 et 6)', [vol({ sa: '', rj: 1, rn: 1 })], 9],
  ['Arrondi au-dessus : 3 h jour code 35 = 1,5 → 2', [vol({ sa: '35', jour: 3 })], 2],
  ['Arrondi au-dessus : 1 h jour code 35 = 0,5 → 1', [vol({ sa: '35', jour: 1 })], 1],
  ['Arrondi en dessous : 0,8 h jour code 35 = 0,4 → 0', [vol({ sa: '35', jour: 0.8 })], 0],
  ['Arrondi au-dessus : 0,9 h jour code 80 + 0,1 h code 35 = 0,5 → 1', [vol({ sa: '80', jour: 0.9 }), vol({ sa: '35', jour: 0.1 })], 1],
  ['Pas d’arrondi par vol : 3 vols de 0,4 = 1,2 → 1', [0, 1, 2].map(i => vol({ sa: '35', jour: 0.8, date: AN + '-04-0' + (i + 1) })), 1],
  ['Pas d’arrondi par vol : 4 vols de 0,4 = 1,6 → 2', [0, 1, 2, 3].map(i => vol({ sa: '35', jour: 0.8, date: AN + '-04-0' + (i + 1) })), 2],
  ['Simulateur 10 h code 20 : non compté', [vol({ sa: '20', jour: 10, sim: true })], 0],
  ['Vol sans code SA : non compté', [vol({ sa: '', jour: 5 })], 0],
  ['Plafond : 200 h de nuit code 20 = 1400 → 730', [vol({ sa: '20', nuit: 200 })], 730],
  ['Vol d’une autre année : non compté', [vol({ sa: '20', jour: 10, date: (AN - 1) + '-06-01' })], 0],
];

(async () => {
  const navigateur = await chromium.launch();
  let erreurs = 0;
  for (const [nom, vols, attendu] of CAS) {
    const page = await navigateur.newPage();
    await page.addInitScript(v => {
      if (!sessionStorage.getItem('init')) {
        localStorage.clear();
        localStorage.setItem('carnetvol.v1', JSON.stringify(v));
        sessionStorage.setItem('init', '1');
      }
    }, vols);
    await page.goto(URL);
    const texte = await page.textContent('#bonv');       // ex. « 50 / 730 j · 7 % »
    const obtenu = parseInt(texte, 10);
    if (obtenu === attendu) console.log(`✓ ${nom} → ${obtenu} j`);
    else { erreurs++; console.log(`✗ ${nom} → attendu ${attendu} j, obtenu ${obtenu} j (« ${texte} »)`); }
    await page.close();
  }
  await navigateur.close();
  console.log(erreurs ? `\n${erreurs} erreur(s)` : `\nTous les calculs sont conformes (${CAS.length} cas).`);
  process.exit(erreurs ? 1 : 0);
})();
