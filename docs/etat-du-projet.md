# État du projet : Carnet de vol

Mise à jour : 21 décembre 2026 · Version en service : **1.26**

## En bref

Appli web hors ligne, installée sur l'écran d'accueil de l'iPhone. Elle sert à saisir les vols,
tenir le carnet, faire les bilans et les PDF (feuille du mois, récapitulatif annuel, RISAC),
et calculer les bonifications pour services aériens commandés.

- Publiée par GitHub à partir de la branche `main`.
- Les vols sont stockés **uniquement sur le téléphone**, jamais dans le dépôt.
- Le dépôt est **public** : n'y mettre aucune donnée personnelle.

## Règles de travail

1. **Un seul endroit pour modifier l'appli : ce dépôt**, via Claude Code. Ne plus passer par le
   projet claude.ai ni par les anciens artefacts. Sinon, les versions se mélangent.
2. Chaque modification se fait sur une **branche**, puis les tests sont lancés, puis on intègre
   dans `main` **après accord** du titulaire.
3. À chaque nouvelle version, deux changements :
   - `index.html` : la pastille `v1.xx` ;
   - `sw.js` : le nom du cache `carnet-vNN`, en l'augmentant de 1. Sinon, le téléphone garde
     l'ancienne version.
4. Lancer les tests : `npm test` (5 séries, toutes doivent être conformes).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | L'appli : écrans, saisie, PDF, sauvegardes |
| `calculs.js` | Toutes les règles de calcul des bonifications (commentées, avec sources) |
| `sw.js` | Fonctionnement hors ligne (liste des fichiers gardés en mémoire) |
| `docs/verification-calculs.md` | Vérification des calculs sur les textes officiels |
| `tests/` | Tests automatiques et tableaux officiels de référence |

## Calculs : ce qui est vérifié

| Point | Source | État |
|---|---|---|
| Coefficients retraite (24 codes SA) | Arrêté du 30 juin 1971 (fait foi) + instruction 1150 | ✔ Conformes |
| Coefficients décorations | Instruction 1150, annexe II (arrêté de 1967 introuvable) | ✔ Conformes |
| Forfaits TAG (code 70) et TR (code 95) = 1 h chacun | Instruction 1150, point 2.2 | ✔ |
| Plafond retraite 730 j par année civile, fixe | Instruction 1150, point 1 | ✔ |
| Simulateur non compté | Instruction 1150, point 1.1 | ✔ |

## Décisions du titulaire (règles métier)

- **Accueil et barre des Bilans** : bonification **exacte**, sans arrondi (ex. 1,2 j).
- **RISAC** : décomptes additionnés sans arrondi par vol, puis **un seul arrondi** classique
  sur le total annuel (0 à 4 vers le bas, 5 à 9 vers le haut).
- **Années bissextiles** : pas de cas particulier, plafond fixe de 730 j.
- **Sauts en parachute** : pas de compteur de sauts (le titulaire ne saute pas).

## Point ouvert

**L'arrondi du RISAC : ligne par ligne ou sur le total ?** L'article 4 de l'arrêté de 1971 dit
« les produits […] arrondis », au pluriel, rubrique par rubrique. Cela laisse penser à un arrondi
**par ligne**, alors que l'appli arrondit le total. À trancher avec un **RISAC homologué** :
- si les décomptes y sont des nombres entiers ligne par ligne, corriger `calculs.js` ;
- comparer le total des journées avec le RISAC de l'appli pour la même année.

## Protection des données (versions 1.25 et 1.26)

- **Rappel de sauvegarde** : bandeau à l'accueil après 5 vols non sauvegardés, ou 7 jours si au
  moins un vol n'est pas sauvegardé. Plus de fenêtre à chaque vol.
- **Import sécurisé** : dates des deux carnets affichées, alerte si la sauvegarde est plus ancienne,
  bouton « Annuler l'import ».
- **Copies de secours internes** : une par jour d'utilisation, les 5 dernières, restauration
  annulable. Elles protègent contre les erreurs, pas contre la perte du téléphone.
- **Conseil** : sauvegarder régulièrement le JSON sur **iCloud Drive**.

Clés de stockage dans le navigateur (préfixe `carnetvol.v1`) : vols (sans suffixe), `.p` titulaire,
`.m` notes des mois, `.a` réglage du rappel, `.b` date de dernière sauvegarde, `.n` vols non
sauvegardés, `.u` copie d'annulation, `.s` copies de secours.

## Idées écartées ou en attente

- Tests lancés automatiquement par GitHub à chaque envoi : utile, pas encore fait.
- Rendre le dépôt privé : à étudier (la publication depuis un dépôt privé peut demander un
  abonnement GitHub payant, à vérifier).
- Poursuivre le rangement de `index.html` : pour apprendre, pas nécessaire.
- Appli iOS native : déconseillée.

## Historique récent

| Version | Contenu |
|---|---|
| 1.23 | Calculs vérifiés sur l'instruction 1150, bonification exacte à l'accueil, premiers tests |
| 1.24 | Calculs sortis dans `calculs.js`, une seule formule pour l'accueil et le RISAC |
| — | Coefficients retraite vérifiés sur l'arrêté de 1971 (fiche et tests seulement) |
| 1.25 | Rappel de sauvegarde, import sécurisé et annulable |
| 1.26 | Copies de secours internes |
