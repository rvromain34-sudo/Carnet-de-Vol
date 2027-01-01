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
  // --- Vol ajouté dans une année qui a déjà un total (2022) : alerte, gardé pour mémoire, compté nulle part ---
  const ajouter = async (date, jour) => { await p.click('nav a[data-t="add"]'); await p.fill('#date', date); await p.fill('#fn', 'TRiste'); await p.fill('#pilot', 'Cne X'); await p.fill('#ptyp', 'EC725'); await p.fill('#day', jour); await p.fill('#nature', 'OHP'); await p.selectOption('#sa', '11'); await p.$eval('#save', el => el.click()); await p.waitForTimeout(150); };
  const nb = () => p.evaluate(() => JSON.parse(localStorage.getItem('carnetvol.v1')).filter(e => !e.rep).length);
  const alerte = () => p.$eval('#mod', el => el.classList.contains('on') ? document.getElementById('mtxt').textContent : '');
  await ajouter('2022-06-15', '2');
  verifie('Vol en 2022 : alerte', await alerte(), '⚠️ 2022 a déjà un total d’heures antérieures (140,0 h).\nCe vol sera gardé pour mémoire dans le Carnet, mais il ne comptera nulle part : le total annuel fait foi.\n\nEnregistrer quand même ?');
  await p.click('#mn'); await p.waitForTimeout(100);
  verifie('« Annuler » : vol non enregistré', await nb(), 2);
  await p.$eval('#save', el => el.click()); await p.waitForSelector('#mod.on'); await p.click('#mo'); await p.waitForTimeout(200);
  verifie('« Confirmer » : vol enregistré pour mémoire', await nb(), 3);
  await p.click('nav a[data-t="log"]'); await p.click('#list .yh[data-yr="2022"]').catch(() => {}); await p.waitForTimeout(150);
  verifie('Carnet : total 2022 inchangé (140,0)', await p.textContent('#list .yh[data-yr="2022"] .ygt b'), '140,0');
  verifie('Carnet : total du haut inchangé', await p.textContent('#qc'), '143,0\u00a0h · simu\u00a01,0\u00a0h');
  verifie('Carnet : message d’alerte dans l’année 2022', await p.$eval('#list .hzm', el => el.textContent), '⚠️ 2022 a déjà un total d’heures antérieures1 vol de cette année n’est pas compté (totaux, bonification, RISAC, PDF). Le total annuel fait foi.');
  verifie('Carnet : le vol porte la mention « hors totaux »', await p.$$eval('#list .ra.hz .hzt', l => l.map(x => x.textContent)), ['hors totaux']);
  verifie('Accueil : total carrière inchangé', await p.textContent('#hat'), '143,0');
  verifie('Bilans : total 2022 inchangé', await p.textContent('#rep details.yg[data-y="2022"] .ygt b'), '140,0');
  verifie('RISAC 2022 : ce vol n’y figure pas (1A = 100,0 h de jour)', await p.evaluate(() => [...document.querySelectorAll('#rep details.yg[data-y="2022"] td')].find(td => td.textContent.startsWith('1A')).nextElementSibling.textContent), '100,0');
  // modifier ce vol ensuite : pas de nouvelle alerte
  await p.$eval('#list .ra.hz', el => el.click()); await p.fill('#day', '2,5'); await p.$eval('#save', el => el.click()); await p.waitForTimeout(200);
  verifie('Modifier ce vol : pas de nouvelle alerte', [await alerte(), await p.evaluate(() => JSON.parse(localStorage.getItem('carnetvol.v1')).find(e => e.date === '2022-06-15').day)], ['', 150]);
  // --- Sens inverse : total saisi pour une année qui a déjà des vols ---
  await p.click('nav a[data-t="sum"]'); await p.evaluate(() => { document.getElementById('hant').open = true; }); await p.selectOption('#rpy', String(Y));
  await p.fill('#rpg tr[data-sa="11"] input[data-k="day"]', '50'); await p.$eval('#rpadd', el => el.click()); await p.waitForTimeout(150);
  verifie('Total pour ' + Y + ' (qui a 1 vol) : alerte', await alerte(), '⚠️ ' + Y + ' a déjà 1 vol (3,0 h) dans le Carnet.\nAvec ce total, il ne comptera plus nulle part : le total annuel fait foi.\n\nEnregistrer quand même ?');
  await p.click('#mo'); await p.waitForTimeout(200);
  verifie('Après confirmation : total carrière = 140 + 50 (le vol de ' + Y + ' ne compte plus)', await p.textContent('#hat'), '190,0');
  // suppression d'un total : les vols compteront de nouveau
  await p.$eval('[data-rd="2022"]', el => el.click()); await p.waitForTimeout(100);
  verifie('Supprimer le total 2022 : prévient que le vol comptera de nouveau', await alerte(), 'Supprimer les heures antérieures de 2022 ?\nCe vol de 2022 dans le Carnet comptera de nouveau.');
  await p.click('#mn');
  // --- Simulateur : un seul total par année, compté à part ---
  await p.selectOption('#rpy', '2022'); await p.waitForTimeout(100);
  await p.fill('#rsim', '12,5'); await p.$eval('#rpadd', el => el.click()); await p.waitForTimeout(200);
  verifie('Total simu 2022 enregistré sans alerte (pas de séance en 2022)', await alerte(), '');
  verifie('Stocké à part : simulateur, 12,5 h de jour, sans code SA', await p.evaluate(() => JSON.parse(localStorage.getItem('carnetvol.v1')).filter(e => e.rep && e.sim).map(e => [e.date, e.day, e.night, e.sa])), [['2022-12-31', 750, 0, '']]);
  verifie('Heures de vol 2022 inchangées (140,0) et total carrière inchangé', [await p.evaluate(() => [...document.querySelectorAll('#rpl .ry')].find(r => r.dataset.ry === '2022').textContent.includes('140,0simu 12,5')), await p.textContent('#hat')], [true, '190,0']);
  verifie('RISAC 2022 : le simulateur n’y entre pas (1A = 100,0 h)', await p.evaluate(() => [...document.querySelectorAll('#rep details.yg[data-y="2022"] td')].find(td => td.textContent.startsWith('1A')).nextElementSibling.textContent), '100,0');
  await p.selectOption('#rpy', '2022'); await p.waitForTimeout(100);
  verifie('Rouvrir 2022 : la case simulateur est remplie', await p.inputValue('#rsim'), '12,5');
  await p.click('nav a[data-t="log"]'); await p.waitForTimeout(150);
  verifie('Carnet : simu du haut = 1,0 (séance ' + Y + ') + 12,5', await p.textContent('#qc'), '190,0\u00a0h · simu\u00a013,5\u00a0h');
  verifie('Carnet : la ligne 2022 montre le simu à part', await p.$eval('[data-rep="2022"] .h', el => el.textContent), '140,0N 30,0simu 12,5');
  // séance simulateur ajoutée en 2022 : alerte, gardée pour mémoire, pas comptée
  await p.click('nav a[data-t="add"]'); await p.fill('#date', '2022-03-03'); await p.fill('#fn', 'TRiste'); await p.fill('#pilot', 'Cne X'); await p.fill('#ptyp', 'SIM'); await p.fill('#day', '2'); await p.fill('#nature', 'Simu'); await p.evaluate(() => { document.getElementById('more').open = true; }); await p.check('#sim'); await p.$eval('#save', el => el.click()); await p.waitForTimeout(150);
  verifie('Séance simu en 2022 : alerte', await alerte(), '⚠️ 2022 a déjà un total simulateur (12,5 h).\nCette séance sera gardée pour mémoire dans le Carnet, mais elle ne comptera nulle part : le total annuel fait foi.\n\nEnregistrer quand même ?');
  await p.click('#mo'); await p.waitForTimeout(200); await p.click('nav a[data-t="log"]'); await p.waitForTimeout(150);
  verifie('Carnet : simu du haut inchangé (13,5)', await p.textContent('#qc'), '190,0\u00a0h · simu\u00a013,5\u00a0h');
  verifie('Carnet : message « séance simulateur » dans 2022', await p.$$eval('#list .hzm', l => l.map(x => x.textContent).find(t => t.includes('2022'))), '⚠️ 2022 a déjà un total d’heures antérieures1 vol et 1 séance simulateur de cette année ne sont pas comptés (totaux, bonification, RISAC, PDF). Le total annuel fait foi.');
  verifie('Aucune erreur', errs, []);
  await b.close();
  console.log(ok ? '\nCarnet et heures antérieures : tout est conforme.' : '\nCarnet et heures antérieures : ÉCHEC.');
  process.exit(ok ? 0 : 1);
})();
