// Test 6 : mémoire de l'appareil presque pleine.
// L'appli doit garder ton carnet en priorité, puis la copie d'annulation, et sacrifier les copies de secours
// (la plus ancienne d'abord). Si même ton carnet ne rentre pas, rien ne doit changer.
// Lancer : node tests/test-memoire.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
let ok = true;
function verifie(nom, obtenu, attendu) { const bon = JSON.stringify(obtenu) === JSON.stringify(attendu); if (!bon) ok = false; console.log((bon ? '✓ ' : '✗ ') + nom + ' → ' + JSON.stringify(obtenu) + (bon ? '' : ' (attendu ' + JSON.stringify(attendu) + ')')); }
const carnet = (n, pre) => Array.from({ length: n }, (_, i) => ({ id: pre + i, date: `20${10 + (i % 16)}-0${1 + (i % 9)}-1${i % 9}`, fn: 'TRiste', pilot: 'Cne Dupont-Exemple', plane: 'EC725 n° 26' + (i % 90), day: 60 + (i % 50) * 6, night: (i % 3) * 30, land: 1 + (i % 4), tj: 0, tn: 0, rj: i % 7 ? 0 : 1, rn: 0, wj: 0, wn: 0, nature: 'OHP - TAC OPS PAT', obs: 'AERO J:2CL/2NCL - N:4CL VTN', sa: '11', sim: false, flag: false, ok: false, fnote: '' }));

async function ouvrir(b, E, nsnap) {
  const p = await (await b.newContext()).newPage();
  await p.addInitScript(([E, nsnap]) => { if (sessionStorage.i) return; sessionStorage.i = 1; localStorage.clear(); localStorage.setItem('carnetvol.v1', JSON.stringify(E)); localStorage.setItem('carnetvol.v1.b', String(Date.now())); localStorage.setItem('carnetvol.v1.n', '0');
    // copies de secours ajoutées une par une jusqu'à nsnap, ou jusqu'à ce que la mémoire soit pleine
    const s = []; for (let i = 0; i < nsnap; i++) { s.push({ ts: i, day: '2026-12-0' + (i + 1), vols: E.slice(i), mois: {} }); try { localStorage.setItem('carnetvol.v1.s', JSON.stringify(s)); } catch (e) { s.pop(); break; } } }, [E, nsnap]);
  await p.goto(URL); await p.waitForTimeout(300); return p;
}
const etat = p => p.evaluate(() => ({ vols: JSON.parse(localStorage.getItem('carnetvol.v1')).length, copies: JSON.parse(localStorage.getItem('carnetvol.v1.s') || '[]').length, annulation: !!localStorage.getItem('carnetvol.v1.u') }));
async function importer(p, E) {
  await p.setInputFiles('#file', { name: 'sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(E)) });
  await p.waitForSelector('#mod.on'); await p.click('#mo'); await p.waitForTimeout(300);
}

(async () => {
  const b = await chromium.launch(), A = carnet(3000, 'a'), B = carnet(2900, 'b');
  // 1. Mémoire presque pleine (carnet de 3000 vols + 5 copies) : un import doit passer
  let p = await ouvrir(b, A, 9);
  p.on('pageerror', x => console.log('ERREUR JS', x.message));
  const avant = await etat(p);
  verifie('Départ : 3000 vols et au moins 2 copies de secours (mémoire remplie)', avant.vols === 3000 && avant.copies >= 2, true);
  console.log('  (copies de secours au départ : ' + avant.copies + ', mémoire utilisée : ' + await p.evaluate(() => Object.keys(localStorage).reduce((t, k) => t + localStorage.getItem(k).length, 0)) + ' caractères)');
  await importer(p, B);
  let e = await etat(p);
  verifie('Import accepté malgré la mémoire pleine : 2900 vols', e.vols, 2900);
  verifie('La copie d’annulation existe', e.annulation, true);
  verifie('Des copies de secours ont été retirées pour faire de la place', e.copies < avant.copies, true);
  // 2. Annuler l'import ramène bien les 3000 vols
  await p.$eval('#undoimp', el => el.click()); await p.click('#mo'); await p.waitForTimeout(300);
  verifie('Annulation : les 3000 vols reviennent', (await etat(p)).vols, 3000);
  // 3. Ajouter un vol quand la mémoire est pleine
  await p.click('nav a[data-t="add"]'); await p.fill('#fn', 'TRiste'); await p.fill('#pilot', 'Cne X'); await p.fill('#ptyp', 'EC725'); await p.fill('#day', '1,5'); await p.fill('#nature', 'OHP'); await p.selectOption('#sa', '11');
  await p.$eval('#save', el => el.click()); await p.waitForTimeout(300);
  verifie('Nouveau vol enregistré', (await etat(p)).vols, 3001);
  await p.context().close();
  // 4. Sauvegarde trop grosse même pour une mémoire vide : refus propre, carnet inchangé
  p = await ouvrir(b, A.slice(0, 50), 2);
  await importer(p, carnet(30000, 'c'));
  e = await etat(p);
  verifie('Import trop gros refusé : le carnet garde ses 50 vols', e.vols, 50);
  verifie('L’écran affiche toujours 50 vols', await p.evaluate(() => document.querySelectorAll('#list .ra').length), 50);
  verifie('Message clair', await p.textContent('#toast'), 'Import impossible : mémoire pleine. Ton carnet n’a pas changé.');
  verifie('Pas de bouton « Annuler l’import » inutile', await p.$eval('#undoimp', el => getComputedStyle(el).display), 'none');
  await b.close();
  console.log(ok ? '\nMémoire pleine : tout est conforme.' : '\nMémoire pleine : ÉCHEC.');
  process.exit(ok ? 0 : 1);
})();
