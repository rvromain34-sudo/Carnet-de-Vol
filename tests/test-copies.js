// Test 5 : copies de secours internes (une par jour, 5 au maximum, restauration annulable).
// Lancer : node tests/test-copies.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
const K = 'carnetvol.v1';

const vol = date => ({ id: date, date, fn: 'Pilote', pilot: 'Test', plane: 'Rafale', day: 60, night: 0, land: 1, sa: '20', nature: 'Test', obs: '' });
const CARNET = [vol('2026-10-01'), vol('2026-11-15'), vol('2026-12-18')];
const copie = (day, vols) => ({ ts: Date.parse(day), day, vols, mois: {} });

let erreurs = 0;
function verifie(nom, ok, detail) { if (!ok) erreurs++; console.log(`${ok ? '✓' : '✗'} ${nom}${detail !== undefined ? ' → ' + detail : ''}`); }

async function ouvre(nav, vols, copies) {
  const page = await nav.newPage();
  page.on('pageerror', e => verifie('Pas d’erreur JavaScript', false, e.message));
  await page.addInitScript(([K, v, c]) => {
    if (sessionStorage.getItem('init')) return;
    localStorage.clear();
    localStorage.setItem(K, JSON.stringify(v));
    localStorage.setItem(K + '.b', String(Date.now())); localStorage.setItem(K + '.n', '0');
    if (c) localStorage.setItem(K + '.s', JSON.stringify(c));
    sessionStorage.setItem('init', '1');
  }, [K, vols, copies]);
  await page.goto(URL);
  return page;
}
const copies = page => page.evaluate(K => JSON.parse(localStorage.getItem(K + '.s') || '[]'), K);
const nbVols = page => page.evaluate(K => JSON.parse(localStorage.getItem(K)).length, K);
const aujourdhui = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

(async () => {
  const nav = await chromium.launch();

  let page = await ouvre(nav, CARNET);
  let L = await copies(page);
  verifie('Première ouverture : une copie est prise', L.length === 1 && L[0].day === aujourdhui() && L[0].vols.length === 3, L.length + ' copie(s)');
  await page.reload();
  verifie('Deuxième ouverture le même jour : pas de nouvelle copie', (await copies(page)).length === 1);
  await page.close();

  page = await ouvre(nav, CARNET, [copie('2026-12-01', CARNET)]);
  verifie('Carnet identique à la dernière copie : pas de doublon', (await copies(page)).length === 1);
  await page.close();

  const cinq = ['2026-12-10', '2026-12-08', '2026-12-05', '2026-12-03', '2026-12-01'].map((d, i) => copie(d, CARNET.slice(0, i % 3)));
  page = await ouvre(nav, CARNET, cinq);
  L = await copies(page);
  verifie('5 copies déjà présentes : la nouvelle remplace la plus ancienne', L.length === 5 && L[0].day === aujourdhui() && L[4].day === '2026-12-03', L.map(c => c.day).join(', '));
  verifie('La liste affiche les 5 copies', (await page.$$('#snapl [data-snap]')).length === 5);
  await page.close();

  page = await ouvre(nav, [], null);
  verifie('Carnet vide : aucune copie', (await copies(page)).length === 0);
  await page.close();

  // Restauration puis annulation
  page = await ouvre(nav, CARNET, [copie('2026-12-10', CARNET.slice(0, 2))]);
  L = await copies(page);
  const idx = L.findIndex(c => c.day === '2026-12-10');
  const texte = await page.$eval(`#snapl [data-snap="${idx}"]`, el => el.textContent);
  verifie('Le bouton indique la date et le nombre de vols', texte.includes('10/12/2026') && texte.includes('2 vols'), texte);
  await page.$eval(`#snapl [data-snap="${idx}"]`, el => el.click());
  await page.waitForSelector('#mod.on');
  await page.click('#mo');
  verifie('Après restauration : 2 vols', (await nbVols(page)) === 2);
  const annul = await page.textContent('#undot');
  verifie('Le bouton propose d’annuler la restauration', annul.startsWith('Annuler la restauration'), annul);
  await page.$eval('#undoimp', el => el.click());
  await page.waitForSelector('#mod.on');
  await page.click('#mo');
  verifie('Après annulation : les 3 vols sont revenus', (await nbVols(page)) === 3);
  await page.close();

  await nav.close();
  console.log(erreurs ? `\n${erreurs} erreur(s)` : '\nCopies de secours : tout est conforme.');
  process.exit(erreurs ? 1 : 0);
})();
