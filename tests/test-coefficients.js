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
// Coefficients RETRAITE : comparaison avec l'arrêté du 30 juin 1971 (texte qui fait foi)
console.log('\nArrêté du 30 juin 1971 (retraite jour / nuit) :');
const arrete = require('./reference-arrete-1971.json').rubriques;
for (const [rubrique, { codes, coef }] of Object.entries(arrete)) {
  for (const code of codes) {
    const a = appli[code] ? [appli[code][0], appli[code][2]] : null;
    if (JSON.stringify(a) !== JSON.stringify(coef)) { erreurs++; console.log(`✗ ${rubrique} (code ${code}) : appli ${JSON.stringify(a)} ≠ arrêté ${JSON.stringify(coef)}`); }
    else console.log(`✓ ${rubrique} (code ${code}) ${JSON.stringify(coef)}`);
  }
}

console.log(erreurs ? `\n${erreurs} erreur(s)` : `\nTous les coefficients sont conformes (${Object.keys(ref).length} codes, instruction 1150 et arrêté de 1971).`);
process.exit(erreurs ? 1 : 0);
