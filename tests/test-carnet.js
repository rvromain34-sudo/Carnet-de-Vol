// Test 9 : heures antérieures dans le Carnet (un total par année, pas une liste de vols).
// Lancer : node tests/test-carnet.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
let ok = true;
function verifie(nom, obtenu, attendu) { const bon = JSON.stringify(obtenu) === JSON.stringify(attendu); if (!bon) ok = false; console.log((bon ? '✓ ' : '✗ ') + nom + ' → ' + JSON.stringify(obtenu) + (bon ? '' : ' (attendu ' + JSON.stringify(attendu) + ')')); }
const Y = new Date().getFullYear();
const vols = [
  { id: 'a', date: Y + '-01-10', fn: 'TRiste', pilot: 'Cne X', plane: 'EC725 n° 1', day: 120, night: 60, land: 1, sa: '11', nature: 'OHP', obs: '' },
  { id: 's', date: Y + '-01-12', fn: 'TRiste', pilot: 'Cne X', plane: 'SIM', day: 60, night: 0, land: 0, sa: '', nature: 'Simu', obs: '', sim: true },
  { id: 'r1', rep: true, date: '2022-12-31', fn: '', pilot: '', plane: 'Heures antérieures', day: 6000, night: 1800, land: 0, sa: '11', nature: 'Heures antérieures', obs: '', ok: true },
  { id: 'r2', rep: true, date: '2022-12-31', fn: '', pilot: '', plane: 'Heures antérieures', day: 600, night: 0, land: 0, sa: '40', nature: 'Heures antérieures', obs: '', ok: true }];
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext()).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(v => { if (sessionStorage.i) return; sessionStorage.i = 1; localStorage.clear(); localStorage.setItem('carnetvol.v1', JSON.stringify(v)); localStorage.setItem('carnetvol.v1.b', String(Date.now())); localStorage.setItem('carnetvol.v1.n', '0'); }, vols);
  await p.goto(URL); await p.click('nav a[data-t="log"]'); await p.waitForTimeout(200);
  const annees = await p.$$eval('#list .yh .yn', l => l.map(x => x.textContent));
  verifie('L’année 2022 (heures antérieures seules) apparaît dans le Carnet', annees, [String(Y), '2022']);
  verifie('Total de 2022 : 110 h + 30 h = 140,0 h', await p.textContent('.yh[data-yr="2022"] .ygt b'), '140,0');
  verifie('Une seule ligne « Heures antérieures » (les 2 codes additionnés)', await p.$$eval('[data-rep="2022"]', l => l.map(x => x.querySelector('.h b').textContent)), ['140,0']);
  verifie('Total du haut = vols + heures antérieures, simulateur à part', await p.textContent('#qc'), '143,0\u00a0h · simu\u00a01,0\u00a0h');
  verifie('Même total que « Total carrière » de l’accueil', await p.evaluate(() => document.getElementById('hat').textContent), '143,0');
  verifie('Les heures antérieures ne sont pas « à compléter »', await p.textContent('#bdg'), '');
  // pendant une recherche, la ligne disparaît (ce n'est pas un vol)
  await p.click('#hsr'); await p.fill('#q', 'OHP'); await p.waitForTimeout(200);
  verifie('Recherche : pas de ligne « Heures antérieures »', await p.$$eval('[data-rep]', l => l.length), 0);
  await p.click('nav a[data-t="log"]'); await p.waitForTimeout(200);
  // toucher la ligne ouvre les heures antérieures de 2022 dans Bilans
  await p.click('.yh[data-yr="2022"]'); await p.click('[data-rep="2022"]'); await p.waitForTimeout(200);
  verifie('La ligne ouvre Bilans › Heures antérieures, année 2022', [await p.$eval('#s-sum', el => el.classList.contains('on')), await p.$eval('#hant', el => el.open), await p.inputValue('#rpy')], [true, true, '2022']);
  verifie('Aucune erreur', errs, []);
  await b.close();
  console.log(ok ? '\nCarnet et heures antérieures : tout est conforme.' : '\nCarnet et heures antérieures : ÉCHEC.');
  process.exit(ok ? 0 : 1);
})();
