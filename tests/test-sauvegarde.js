// Test 4 : rappel de sauvegarde et import sécurisé.
// Lancer : node tests/test-sauvegarde.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
const K = 'carnetvol.v1', JOUR = 864e5;

const vol = (date, sa = '20') => ({ id: date, date, fn: 'Pilote', pilot: 'Test', plane: 'Rafale', day: 60, night: 0, land: 1, sa, nature: 'Test', obs: '' });
const CARNET = [vol('2026-10-01'), vol('2026-11-15'), vol('2026-12-18')];

let erreurs = 0;
function verifie(nom, ok, detail) { if (!ok) erreurs++; console.log(`${ok ? '✓' : '✗'} ${nom}${detail ? ' → ' + detail : ''}`); }

// Ouvre l'appli avec un état de départ donné (vols, date de dernière sauvegarde, compteur, réglage).
async function ouvre(nav, etat) {
  const page = await nav.newPage({ acceptDownloads: true });
  page.on('pageerror', e => verifie('Pas d’erreur JavaScript', false, e.message));
  await page.addInitScript(([K, e]) => {
    if (sessionStorage.getItem('init')) return;
    localStorage.clear();
    localStorage.setItem(K, JSON.stringify(e.vols));
    if (e.b !== undefined) localStorage.setItem(K + '.b', String(e.b));
    if (e.n !== undefined) localStorage.setItem(K + '.n', String(e.n));
    if (e.a !== undefined) localStorage.setItem(K + '.a', e.a);
    sessionStorage.setItem('init', '1');
  }, [K, etat]);
  await page.goto(URL);
  return page;
}
// Le bouton d'annulation est dans le menu replié « Sauvegarde et import » : on regarde s'il est affiché dans ce menu.
const boutonAnnuler = page => page.$eval('#undoimp', el => getComputedStyle(el).display !== 'none');
const bandeau = page => page.$eval('#bkban', el => getComputedStyle(el).display !== 'none' ? el.textContent : '');

(async () => {
  const nav = await chromium.launch(), now = Date.now();

  // ---- 1. Bandeau de rappel ----
  const CAS = [
    ['Jamais sauvegardé (première ouverture) : bandeau', { vols: CARNET }, true],
    ['Sauvegardé à l’instant, 0 vol en attente : pas de bandeau', { vols: CARNET, b: now, n: 0 }, false],
    ['4 vols en attente, sauvegarde d’hier : pas de bandeau', { vols: CARNET, b: now - JOUR, n: 4 }, false],
    ['5 vols en attente : bandeau', { vols: CARNET, b: now - JOUR, n: 5 }, true],
    ['1 vol en attente, sauvegarde d’il y a 8 jours : bandeau', { vols: CARNET, b: now - 8 * JOUR, n: 1 }, true],
    ['Rien en attente, sauvegarde d’il y a 30 jours : pas de bandeau', { vols: CARNET, b: now - 30 * JOUR, n: 0 }, false],
    ['Rappel désactivé : pas de bandeau', { vols: CARNET, n: 9, a: '0' }, false],
    ['Carnet vide : pas de bandeau', { vols: [] }, false],
  ];
  for (const [nom, etat, attendu] of CAS) {
    const page = await ouvre(nav, etat), t = await bandeau(page);
    verifie(nom, !!t === attendu, t || 'aucun bandeau');
    await page.close();
  }

  // ---- 2. Le bouton du bandeau sauvegarde et fait disparaître le bandeau ----
  let page = await ouvre(nav, { vols: CARNET, b: now - JOUR, n: 6 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bkbb')]);
  const sauvegarde = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
  verifie('« Sauvegarder » produit un JSON avec les 3 vols', (sauvegarde.vols || sauvegarde).length === 3);
  verifie('Après sauvegarde : plus de bandeau', !(await bandeau(page)));
  await page.close();

  // ---- 3. Import d'une sauvegarde plus ancienne, puis annulation ----
  page = await ouvre(nav, { vols: CARNET, b: now, n: 0 });
  const ancienne = [vol('2026-09-01'), vol('2026-10-01')];
  await page.setInputFiles('#file', { name: 'ancienne.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(ancienne)) });
  await page.waitForSelector('#mod.on');
  const msg = await page.textContent('#mtxt');
  verifie('Le message donne la date du dernier vol de la sauvegarde', msg.includes('01/10/2026'), msg.split('\n')[0]);
  verifie('Le message donne la date du dernier vol du carnet', msg.includes('18/12/2026'));
  verifie('Le message prévient que la sauvegarde est plus ancienne', msg.includes('plus ancienne'));
  await page.click('#mo');
  let n = await page.evaluate(K => JSON.parse(localStorage.getItem(K)).length, K);
  verifie('Après import : 2 vols', n === 2, n + ' vols');
  verifie('Le bouton « Annuler l’import » est affiché', await boutonAnnuler(page), await page.textContent('#undot'));
  await page.$eval('#undoimp', el => el.click());
  await page.waitForSelector('#mod.on');
  await page.click('#mo');
  n = await page.evaluate(K => JSON.parse(localStorage.getItem(K)).length, K);
  verifie('Après annulation : les 3 vols d’origine sont revenus', n === 3, n + ' vols');
  verifie('Le bouton d’annulation a disparu', !(await boutonAnnuler(page)));
  await page.close();

  // ---- 4. Import refusé : rien ne change ----
  page = await ouvre(nav, { vols: CARNET, b: now, n: 0 });
  await page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(ancienne)) });
  await page.waitForSelector('#mod.on');
  await page.click('#mn');
  n = await page.evaluate(K => JSON.parse(localStorage.getItem(K)).length, K);
  verifie('Import refusé : le carnet garde ses 3 vols', n === 3);
  await page.close();

  await nav.close();
  console.log(erreurs ? `\n${erreurs} erreur(s)` : '\nSauvegarde et import : tout est conforme.');
  process.exit(erreurs ? 1 : 0);
})();
