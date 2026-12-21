# Vérification des calculs de bonification

Date du contrôle : 20 décembre 2026 (instruction 1150), 21 décembre 2026 (arrêté de 1971) · Version de l'appli contrôlée : 1.24

## Texte de référence

Instruction n° 1150/ARM/DRH-AAE/SDEPRH-HEM/BPRH-CA du 22 octobre 2021 relative aux
bonifications pour services aériens commandés prévues par le code des pensions civiles
et militaires de retraite. Publiée au Bulletin officiel des armées, BOC n° 9 du 4 février 2022.

Base légale citée par l'instruction : code des pensions civiles et militaires de retraite,
articles L. 12 d) et R. 20 ; arrêtés du 10 février 1967, du 8 juin 1967 et du 30 juin 1971.

## Résultat

| Point contrôlé | Source dans l'instruction | Résultat |
|---|---|---|
| 24 codes SA et leurs 4 coefficients | Annexe II (tableau) | Conforme |
| Décompte = heures × coefficient | Point 3 | Conforme |
| TAG (code 70) et TR (code 95) = 1 h chacun | Point 2.2 | Conforme |
| Plafond retraite de 730 j par année civile | Point 1 : « limite de deux ans par année civile » | Conforme |
| Simulateur non compté | Point 1.1 : services « à bord d'aéronefs » | Conforme |
| Parachute non homologué : pas de coefficient de nuit | Annexe II, case vide | Conforme |

## Points non tranchés par le texte

1. **Arrondi.** « Le produit ainsi obtenu, arrondi à l'heure la plus voisine » (point 3).
   Choix retenu :
   - **RISAC** (PDF et Bilans) : conforme au texte. Les décomptes s'additionnent sans arrondi
     par vol (3 vols de 0,4 = 1,2), puis un seul arrondi classique sur le total annuel (1,2 → 1 j ;
     décimale de 0 à 4 vers le bas, de 5 à 9 vers le haut).
   - **Ailleurs dans l'appli** (accueil, barre des Bilans) : valeur exacte, sans arrondi (1,2 j).
   - **À vérifier** sur un RISAC homologué quand le titulaire en aura un.
2. **Année bissextile.** Plafond fixe de 730 j, sans cas particulier (choix retenu).
3. **Sauts en parachute.** L'appli n'a pas de compteur de sauts (1 saut = 1 h, point 2.2) :
   un saut serait compté à la durée du vol. Non corrigé à ce jour.

## Arrêté du 30 juin 1971 (texte qui fait foi pour la retraite)

Version en vigueur au 21/12/2026 sur Légifrance (dernière modification de l'article 2 :
arrêté du 11 avril 2002). Contrôle du 21/12/2026 :

- **Coefficients retraite jour et nuit (article 2, tableau A « Personnels militaires ») :
  conformes pour les 24 codes.** Référence : `tests/reference-arrete-1971.json`.
- **Article 4, arrondi :** « leur durée effective est multipliée par les coefficients
  applicables dans chaque rubrique […]. Les produits ainsi obtenus, arrondis à l'heure la plus
  voisine, représentent un nombre de journées de bonifications ». Le pluriel « les produits »
  laisse penser que l'arrondi se fait **rubrique par rubrique** (ligne du RISAC), puis qu'on
  additionne. L'appli arrondit **une seule fois le total**. Non modifié : à trancher avec un
  RISAC homologué.

## Reste à vérifier

Les coefficients **décorations** sont fixés par l'arrêté du 8 juin 1967. Introuvable sur
Légifrance (recherche du 21/12/2026). Ils sont vérifiés seulement sur l'instruction 1150,
annexe II, qui les reprend. Risque d'écart jugé faible.

## Où sont les calculs

Toutes les règles (table des codes SA, forfaits, plafond, arrondi) sont dans `calculs.js`.
`index.html` ne fait que les afficher. Pour changer une règle, on change `calculs.js`,
puis on relance les tests.

## Tests automatiques

Tout lancer : `npm test`

- `tests/test-coefficients.js` : compare la table de `calculs.js` à l'annexe II de l'instruction 1150
  (`tests/reference-annexe2.json`) et à l'arrêté de 1971 (`tests/reference-arrete-1971.json`).
- `tests/test-calculs.js` : teste les formules seules (retraite, décorations, forfaits, arrondi, plafond).
- `tests/test-bonifications.js` : ouvre l'appli avec des vols fictifs et contrôle 15 cas
  (valeur exacte à l'accueil, valeur arrondie dans le RISAC).
