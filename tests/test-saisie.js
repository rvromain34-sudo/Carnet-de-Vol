// Test 8 : saisie des durées dans le formulaire.
// « 1,5 », « 1.5 », « 1h30 », « 1:30 » donnent 1,5 h ; un vol de plus de 12 h demande une confirmation.
// Lancer : node tests/test-saisie.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
let ok = true;
function verifie(nom, obtenu, attendu) { const bon = JSON.stringify(obtenu) === JSON.stringify(attendu); if (!bon) ok = false; console.log((bon ? '✓ ' : '✗ ') + nom + ' → ' + JSON.stringify(obtenu) + (bon ? '' : ' (attendu ' + JSON.stringify(attendu) + ')')); }
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext()).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (sessionStorage.i) return; sessionStorage.i = 1; localStorage.clear(); localStorage.setItem('carnetvol.v1', '[]'); });
  await p.goto(URL); await p.click('nav a[data-t="add"]');
  for (const [saisie, attendu] of [['1,5', '1,5'], ['1.5', '1,5'], ['1h30', '1,5'], ['1 h 30', '1,5'], ['1:30', '1,5'], ['2h', '2,0'], ['0h45', '0,8'], ['1h75', '0,0'], ['abc', '0,0']]) {
    await p.fill('#day', saisie); verifie(`« ${saisie} » → total`, await p.textContent('#total'), attendu);
  }
  const remplir = async (jour) => { await p.click('nav a[data-t="add"]'); await p.fill('#fn', 'TRiste'); await p.fill('#pilot', 'Cne X'); await p.fill('#ptyp', 'EC725'); await p.fill('#day', jour); await p.fill('#nature', 'OHP'); await p.selectOption('#sa', '11'); await p.$eval('#save', el => el.click()); await p.waitForTimeout(150); };
  const nb = () => p.evaluate(() => JSON.parse(localStorage.getItem('carnetvol.v1')).length);
  await remplir('35');
  verifie('Vol de 35 h : demande de confirmation', await p.$eval('#mod', el => el.classList.contains('on') ? document.getElementById('mtxt').textContent : ''), 'Vol de 35,0 h : c’est bien ça ?');
  await p.click('#mn'); await p.waitForTimeout(100);
  verifie('« Annuler » : rien n’est enregistré', await nb(), 0);
  await p.$eval('#save', el => el.click()); await p.waitForSelector('#mod.on'); await p.click('#mo'); await p.waitForTimeout(150);
  verifie('« Confirmer » : le vol est enregistré', await nb(), 1);
  await remplir('11,9');
  verifie('Vol de 11,9 h : pas de question, enregistré', [await p.$eval('#mod', el => el.classList.contains('on')), await nb()], [false, 2]);
  verifie('Aucune erreur', errs, []);
  await b.close();
  console.log(ok ? '\nSaisie : tout est conforme.' : '\nSaisie : ÉCHEC.');
  process.exit(ok ? 0 : 1);
})();
