// Test 7 : cohérence des numéros de version et syntaxe du code (très rapide, sans navigateur).
// Si les numéros ne concordent pas, l'appli reste bloquée sur « Mise à jour en cours… ».
// Lancer : node tests/test-versions.js
const fs = require('fs'), path = require('path');
const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = lire('index.html'), sw = lire('sw.js');
let ok = true;
function verifie(nom, bon, detail) { if (!bon) ok = false; console.log((bon ? '✓ ' : '✗ ') + nom + (detail ? ' → ' + detail : '')); }
const pastille = (html.match(/class="pill">v([\d.]+)</) || [])[1];
const cv = (html.match(/var CV="([\d.]+)"/) || [])[1];
const script = (html.match(/calculs\.js\?v=([\d.]+)"/) || [])[1];
const calc = require('../calculs.js').VERSION;
verifie('Les 4 numéros de version concordent', pastille && pastille === cv && cv === script && script === calc, `pastille ${pastille} · CV ${cv} · calculs.js?v=${script} · VERSION ${calc}`);
verifie('Le cache hors ligne a un nom de version', /var C="carnet-v\d+"/.test(sw), (sw.match(/carnet-v\d+/) || [])[0]);
verifie('Le cache hors ligne contient calculs.js', /F=\[[^\]]*"calculs\.js"/.test(sw));
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => { let err = ''; try { new Function(m[1]); } catch (e) { err = e.message; } verifie('Syntaxe du bloc de code n° ' + (i + 1), !err, err); });
let e2 = ''; try { new Function(sw); } catch (e) { e2 = e.message; } verifie('Syntaxe de sw.js', !e2, e2);
console.log(ok ? '\nVersions et syntaxe : tout est conforme.' : '\nVersions et syntaxe : ÉCHEC.');
process.exit(ok ? 0 : 1);
