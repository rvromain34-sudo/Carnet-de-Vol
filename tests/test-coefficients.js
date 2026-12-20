// Test 1 : les coefficients de l'appli sont-ils identiques au tableau officiel ?
// Lancer : node tests/test-coefficients.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const ref = require('./reference-annexe2.json').codes;

// On lit le tableau SA directement dans le code de l'appli.
const bloc = html.slice(html.indexOf('var SA=['), html.indexOf(',SAD={}'));
const appli = {};
for (const m of bloc.matchAll(/\['([^']+)','[^']+',\[([^\]]+)\],\d\]/g)) {
  appli[m[1]] = m[2].split(',').map(Number);
}

let erreurs = 0;
for (const code of Object.keys(ref)) {
  const a = JSON.stringify(appli[code]), r = JSON.stringify(ref[code]);
  if (a !== r) { erreurs++; console.log(`✗ code ${code} : appli ${a} ≠ officiel ${r}`); }
  else console.log(`✓ code ${code} ${r}`);
}
for (const code of Object.keys(appli)) {
  if (!(code in ref)) { erreurs++; console.log(`✗ code ${code} présent dans l'appli mais absent du tableau officiel`); }
}
console.log(erreurs ? `\n${erreurs} erreur(s)` : `\nTous les coefficients sont conformes (${Object.keys(ref).length} codes).`);
process.exit(erreurs ? 1 : 0);
