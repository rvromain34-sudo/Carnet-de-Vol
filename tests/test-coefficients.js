// Test 1 : les coefficients de l'appli sont-ils identiques au tableau officiel ?
// Lancer : node tests/test-coefficients.js
const fs = require('fs'), path = require('path');
const ref = require('./reference-annexe2.json').codes;

// On lit la table des codes SA directement dans calculs.js.
const appli = {};
for (const ligne of require('../calculs.js').CODES_SA) appli[ligne[0]] = ligne[2];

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
