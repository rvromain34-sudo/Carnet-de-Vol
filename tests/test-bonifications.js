// Test 2 : l'appli calcule-t-elle les bonnes journées de bonification (retraite) ?
// On ouvre la vraie appli dans un navigateur invisible, avec des vols fictifs,
// puis on lit le compteur « Bonif. » de l'accueil (exact) et le RISAC des Bilans (arrondi).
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
// Chaque cas : des vols, puis deux résultats calculés à la main avec l'annexe II :
//   - accueil : valeur exacte (heures × coefficient retraite), plafonnée à 720, sans arrondi ;
//   - RISAC   : bonifications retraite retenues, en jours (lignes arrondies une à une, plafond 720).
const CAS = [
  ['10 h de jour, code 20 (coef. 5)', [vol({ sa: '20', jour: 10 })], 50, 50],
  ['2 h de nuit, code 20 (coef. 7)', [vol({ sa: '20', nuit: 2 })], 14, 14],
  ['4 h de jour, code 35 (coef. 0,5)', [vol({ sa: '35', jour: 4 })], 2, 2],
  ['3 h jour + 1 h nuit, code 30 (2 et 4)', [vol({ sa: '30', jour: 3, nuit: 1 })], 10, 10],
  ['2 TAG jour + 1 TAG nuit (1 h chacun, code 70 : 8 et 10)', [vol({ sa: '', tj: 2, tn: 1 })], 26, 26],
  ['1 TR jour + 1 TR nuit (1 h chacun, code 95 : 3 et 6)', [vol({ sa: '', rj: 1, rn: 1 })], 9, 9],
  ['3 h jour code 35 = 1,5', [vol({ sa: '35', jour: 3 })], 1.5, 2],
  ['1 h jour code 35 = 0,5', [vol({ sa: '35', jour: 1 })], 0.5, 1],
  ['0,8 h jour code 35 = 0,4', [vol({ sa: '35', jour: 0.8 })], 0.4, 0],
  ['3 vols de 0,4 = 1,2 (pas d’arrondi par vol)', [1, 2, 3].map(i => vol({ sa: '35', jour: 0.8, date: AN + '-04-0' + i })), 1.2, 1],
  ['4 vols de 0,4 = 1,6 (pas d’arrondi par vol)', [1, 2, 3, 4].map(i => vol({ sa: '35', jour: 0.8, date: AN + '-04-0' + i })), 1.6, 2],
  ['Simulateur 10 h code 20 : non compté', [vol({ sa: '20', jour: 10, sim: true })], 0, 0],
  ['Vol sans code SA : non compté', [vol({ sa: '', jour: 5 })], 0, 0],
  ['Plafond : 200 h de nuit code 20 = 1400 → 720', [vol({ sa: '20', nuit: 200 })], 720, 720],
  ['Vol d’une autre année : non compté à l’accueil', [vol({ sa: '20', jour: 10, date: (AN - 1) + '-06-01' })], 0, null],
];

(async () => {
  const navigateur = await chromium.launch();
  let erreurs = 0;
  for (const [nom, vols, attenduAccueil, attenduRisac] of CAS) {
    const page = await navigateur.newPage();
    await page.addInitScript(v => {
      if (!sessionStorage.getItem('init')) {
        localStorage.clear();
        localStorage.setItem('carnetvol.v1', JSON.stringify(v));
        sessionStorage.setItem('init', '1');
      }
    }, vols);
    await page.goto(URL);
    // Accueil : « 1,2 / 720 j · 0 % »
    const texte = await page.textContent('#bonv');
    const accueil = parseFloat(texte.replace(',', '.'));
    // RISAC affiché dans Bilans : ligne « Bonifications retenues… », colonnes Retraite An / Mois / Jour
    const risac = await page.evaluate(() => {
      const td = [...document.querySelectorAll('td')].find(c => c.textContent.startsWith('Bonifications retenues'));
      if (!td) return null;
      const [a, m, j] = [1, 2, 3].map(i => parseInt(td.parentElement.children[i].textContent, 10));
      return a * 360 + m * 30 + j;
    });
    const ok = accueil === attenduAccueil && (attenduRisac === null || risac === attenduRisac);
    if (ok) console.log(`✓ ${nom} → accueil ${accueil} · RISAC ${risac ?? '–'} j`);
    else { erreurs++; console.log(`✗ ${nom} → attendu accueil ${attenduAccueil} · RISAC ${attenduRisac} ; obtenu accueil ${accueil} · RISAC ${risac}`); }
    await page.close();
  }
  await navigateur.close();
  console.log(erreurs ? `\n${erreurs} erreur(s)` : `\nTous les calculs sont conformes (${CAS.length} cas).`);
  process.exit(erreurs ? 1 : 0);
})();
