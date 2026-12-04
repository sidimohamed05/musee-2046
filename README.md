# Musée des réussites de l'Humanité (2006 → 2046)

Un musée en ligne qui raconte quarante ans de réussites humaines, de 2006 à 2046 : 6 ailes, 104 fiches.
On le visite en 3D ou dans une version accessible. Le musée est veillé par **Lumen**, une mascotte qui aide vraiment.
Projet de notre équipe pour la Nuit de l'Info 2026 (sujet national : « Le musée des réussites de l'Humanité »).

- **Site en ligne** : <https://musee-2046-sand.vercel.app>
- **Code** : <https://github.com/sidimohamed05/musee-2046>
- **Défi mascotte (CESI Arras)** : [docs/DEFI-MASCOTTE.md](docs/DEFI-MASCOTTE.md), la page à lire pour ce défi
- Dans le site : la page [À propos](https://musee-2046-sand.vercel.app/a-propos)

## Les deux visites

Le Hall propose deux entrées vers le **même** musée (même contenu, même mascotte, mêmes réglages) :

- **Visite immersive 3D** ([`/immersif`](https://musee-2046-sand.vercel.app/immersif)) : un voyage dans le
  temps, puis une Grande Rotonde et six ailes à parcourir au clavier (Z Q S D ou flèches), à la souris ou
  au doigt. Faite pour un ordinateur, avec le son.
- **Visite accessible** ([`/salles`](https://musee-2046-sand.vercel.app/salles)) : des pages web classiques,
  utilisables au clavier, au lecteur d'écran et sur mobile.
  - `/salles` : les 6 ailes ;
  - `/salles/medecine` : une aile, ses fiches par période (2006–2016 … 2036–2046), puis sa Sentinelle ;
  - `/salles/medecine/sequencage-du-genome-a-haut-debit` : une fiche complète, en six rubriques ;
  - `/visite` : la visite guidée, 12 fiches de 2006 à 2046 (deux par aile).

Chaque fiche indique son niveau de certitude, du fait historique vérifié au scénario imaginé pour 2046,
et cite ses sources.

Pour aller vite dans la 3D : `/immersif?quality=low` (graphismes allégés) et `/immersif?journey=free`
(on saute l'introduction, exploration libre).

## Lumen, la mascotte

Lumen est le veilleur de nuit du musée : un petit robot-lanterne de 2046, dessiné pour ce projet. C'est le
**seul** personnage du site : en bas à droite dans la visite accessible, en 3D dans la visite immersive.

Il réagit à ce qui se passe vraiment : une adresse mal tapée, une aile trop pleine (il lit les
Sentinelles et propose l'aile la plus calme), un visiteur perdu ou inactif, une visite terminée.
On le contrôle entièrement : Réduire, Silence, niveau Discrète / Normale / Bavarde, Voix (coupée par
défaut) et un Mode Clippy, volontairement pénible, en option. Les choix sont gardés dans le navigateur
et valent pour les deux visites.

Tout le détail (situations, règles anti-pénibilité, démo en 2 minutes, limites) :
**[docs/DEFI-MASCOTTE.md](docs/DEFI-MASCOTTE.md)**.

## La Sentinelle

Chaque aile a sa **Sentinelle** : un boîtier connecté *simulé* (un « jumeau numérique ») qui mesure la
température, l'humidité, le CO₂ et le nombre de visiteurs. Quand un seuil est dépassé (CO₂ à 1000 puis
1400 ppm, aile pleine à 90 % puis 100 %…), elle agit toute seule : ventilation renforcée, entrée régulée,
climatisation. Le simulateur tourne en accéléré (1 seconde = 1 minute de musée).

Elle est visible en bas de chaque aile de la visite accessible (courbes, journal, bouton « Simuler un
dépassement ») et, en 3D, sur la plaque « Climat de l'aile ». Aucun vrai capteur n'est branché.

## Organisation du dépôt

| Dossier | Contenu |
|---|---|
| `site/` | Le site (React, Vite, TypeScript, Tailwind CSS) |
| `site/src/pages/` | Les pages de la visite accessible (Hall, ailes, fiches, visite guidée, À propos…) |
| `site/src/contenu/` | Le contenu du musée (6 ailes, 104 fiches), commun aux deux visites |
| `site/src/mascotte/` | Lumen : dessin, bulle, réglages, voix, moteur de règles (`regles.ts`) |
| `site/src/iot/` | La Sentinelle : simulateur, seuils, actions automatiques |
| `site/src/immersif/` | La visite immersive 3D (voir « Crédits ») |
| `site/src/scene/` | L'animation du Hall |
| `docs/` | La documentation pour le jury |
| `site/src/pingouin/`, `litha-coffee-loader/` | Dossiers réservés pour d'autres défis, vides pour l'instant |

Pour ajouter une fiche, il suffit de l'écrire dans `site/src/contenu/donnees/exhibitions/` : elle
apparaît alors dans les deux visites.

## Lancer le site en local

Il faut Node.js et npm (testé avec Node 26).

```bash
cd site
npm ci           # installe les dépendances
npm run dev      # http://localhost:5173
npm run build    # construit le site dans site/dist
npm run lint     # vérifie le code
```

## Tests

```bash
cd site
npm run test
```

147 tests (Vitest), dans 7 fichiers `*.test.ts` : le moteur de règles et les réglages de Lumen
(`src/mascotte/`), la Sentinelle (`src/iot/`), le contenu (`src/contenu/`) et l'animation du Hall
(`src/scene/`).

## Déploiement (Vercel)

Le site est publié sur Vercel, qui le reconstruit à chaque envoi sur la branche `main`.
Dans Vercel, le dossier racine du projet est `site/`. Le fichier `site/vercel.json` lance `npm ci` puis
`npm run build` et publie `dist/`. Il renvoie aussi toutes les adresses vers `index.html` : les adresses
profondes (`/salles/medecine`, `/immersif`…) marchent donc aussi quand on les ouvre directement ou qu'on
recharge la page.

## Crédits

**Le musée 3D** (`site/src/immersif/`) a été réalisé par un coéquipier, dans son projet
« Musée du Futur 2046 », puis intégré à ce site sur la route `/immersif`. En quelques lignes :

- `App.tsx` enchaîne trois étapes : le terminal de départ en 2026, le voyage dans le temps (animation
  GSAP et tunnel en Three.js), puis le musée en 2046 ;
- pendant que le visiteur lit l'accueil, le musée se prépare ; la porte ne s'ouvre que lorsque tout est chargé ;
- le musée est une scène React Three Fiber : une Grande Rotonde et six ailes ;
- la qualité graphique s'adapte à l'appareil (on peut la forcer avec `?quality=low|medium|high`).

Son code a été copié avec quelques adaptations, chacune marquée par un commentaire
`[Intégration ndi-2026]` ou expliquée en tête de fichier :

- ses données sont dans `site/src/contenu/donnees/`, pour être partagées avec la visite accessible ;
- à la fin de la visite, on revient au Hall ;
- sa feuille de style ne s'applique qu'à `/immersif` ;
- ses polices sont installées en local au lieu d'être chargées depuis Google Fonts ;
- son guide d'origine (une colonne de lumière) est devenu Lumen : un seul personnage sur tout le site.

**La voix de Lumen** est celle de la synthèse vocale du navigateur (voix française de l'appareil,
masculine si possible). Aucun fichier audio n'est fourni.

## Licences des ressources

- **Dessins** : Lumen (SVG) et le logo sont faits pour ce projet ; les textures du musée 3D sont calculées
  par le code.
- **Sons** : l'ambiance du musée 3D est synthétisée par le navigateur, sans fichier audio.
- **Polices** : Fraunces, IBM Plex Sans, IBM Plex Mono, Manrope et Sora (SIL Open Font License 1.1) ;
  Syncopate (Apache 2.0). Elles sont servies par le site lui-même.
- **Bibliothèques** : React, React Router, Three.js, React Three Fiber, Chart.js (MIT) ; Lucide (ISC) ;
  GSAP (licence standard gratuite de GSAP).
- **Contenu** : les fiches sont rédigées par l'équipe ; leurs sources sont citées sur chaque fiche.
