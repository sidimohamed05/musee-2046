# Nuit de l'Info 2026

Dépôt de notre équipe pour la Nuit de l'Info 2026.
Le sujet national sera intégré à l'étape suivante.

## Structure

| Dossier | Contenu |
|---|---|
| `site/` | Site web principal (React + Vite + TypeScript + Tailwind CSS) |
| `site/src/iot/` | **Défi 5** – partie IoT du site |
| `site/src/pingouin/` | **Défi 21** – partie « pingouin » du site |
| `site/src/immersif/` | Visite immersive 3D (route `/immersif`) – voir « Crédits » |
| `site/src/contenu/` | Contenu du musée (6 ailes, 104 fiches), commun aux deux visites |
| `site/src/mascotte/` | Lumen, la mascotte (défi « Faire revenir une mascotte d'antan ») |
| `litha-coffee-loader/` | **Défi 22** – Litha Coffee Loader (projet séparé) |

## Lancer le site

```bash
cd site
npm install
npm run dev      # http://localhost:5173
npm run build    # construit le site dans site/dist
```

### Déploiement (Vercel)

Sur Vercel, choisir `site/` comme dossier racine du projet. `site/vercel.json` lance
`npm ci` puis `npm run build`, publie `dist/`, et renvoie toutes les adresses vers
`index.html` : les routes profondes (`/salles/medecine`, `/immersif`…) marchent donc
aussi quand on les ouvre directement ou qu'on recharge la page.

Le site a deux entrées, proposées dans le Hall :

- **Visite immersive 3D** (`/immersif`) : WebGL, idéale sur ordinateur, avec le son ;
- **Visite accessible** (`/salles`) : clavier, lecteur d'écran, mobile.

Les deux visites montrent le même musée : 6 ailes et 104 fiches, rangées dans
`site/src/contenu/`. Les données viennent du musée 3D (`contenu/donnees/`) ;
`contenu/ailes.ts` et `contenu/fiches.ts` les présentent pour la visite accessible :

- `/salles` : les 6 ailes ;
- `/salles/medecine` : une aile, ses fiches par période (2006–2016 … 2036–2046), puis sa Sentinelle ;
- `/salles/medecine/sequencage-du-genome-a-haut-debit` : une fiche complète, en six rubriques ;
- `/visite` : la visite guidée, 12 fiches de 2006 à 2046 (deux par aile, voir `contenu/parcours.ts`).

Pour ajouter une fiche, il suffit de l'écrire dans `contenu/donnees/exhibitions/` :
elle apparaît alors dans les deux visites.

Pour tester la visite immersive plus vite : `/immersif?quality=low` (graphismes allégés) et
`/immersif?journey=free` (une fois au musée, on saute l'introduction de Lumen).

## Lumen, la mascotte

Lumen est le veilleur de nuit du musée : un petit robot-lanterne de 2046. C'est le **seul**
personnage du site : en bas à droite dans la visite accessible, et en 3D (avec sa bulle) dans
la visite immersive.

Ses réglages sont les mêmes partout (`mascotte/reglagesPartages.ts`, sauvegardés sous la clé
`lumen-reglages-v1`) : Réduire, Silence, niveau Discrète / Normale / Bavarde, Mode Clippy et Voix.

- **Silence** : Lumen ne dit plus rien de lui-même et sa lumière s'éteint ; il répond encore
  quand on le sollicite (un clic sur lui, une fiche ouverte…).
- **Discrète** : seulement les problèmes, les erreurs et les réponses aux actions du visiteur.
- **Voix** (coupée par défaut) : Lumen lit ses messages avec une voix française de l'appareil
  (masculine si possible), jamais avant un premier clic ou une première touche
  (`mascotte/voix.ts`). Le texte reste toujours affiché.

Son « cerveau » est un moteur de règles en fonctions pures, testé (`mascotte/regles.ts`). Dans le
musée 3D (`immersif/museum/journey/CerveauLumen3D.tsx`), il connaît l'aile où l'on se trouve,
la fiche regardée, l'inactivité et le passeport : il propose l'aile la plus calme quand une
Sentinelle est en alerte ou pleine à 90 %, invite à ouvrir une fiche après une minute
d'immobilité, rappelle la navette (touche T) à un visiteur perdu, une seule fois, et félicite quand
les six ailes sont visitées. Dans une aile, la plaque « Climat de l'aile » montre la Sentinelle et
permet de « Simuler un dépassement ».

## Crédits

Le **musée 3D** (`site/src/immersif/`) a été réalisé par un coéquipier, dans le projet
« Musée du Futur 2046 », puis intégré à ce site sur la route `/immersif`.

En quelques lignes, voici comment il fonctionne :

- `App.tsx` enchaîne trois étapes : le terminal de départ en 2026, le voyage dans le temps
  (animation GSAP et tunnel en Three.js), puis le musée en 2046.
- Pendant que le visiteur lit l'accueil, le musée se prépare en arrière-plan ; la porte ne s'ouvre
  que lorsque tout est chargé.
- Le musée est une scène **React Three Fiber** : une Grande Rotonde et six ailes. On s'y déplace au
  clavier (Z Q S D ou flèches), à la souris ou au doigt. Lumen, le veilleur de nuit du musée (la même
  mascotte que sur le reste du site), y flotte en 3D et propose une visite guidée ou une exploration libre.
- Le contenu (déplacé dans `site/src/contenu/donnees/`, pour être partagé avec la visite accessible) compte 104 fiches en français. Chaque fiche indique son niveau de
  certitude, du fait historique vérifié au scénario imaginé pour 2046.
- La qualité graphique s'adapte à l'appareil ; on peut la forcer avec `?quality=low|medium|high`.

Le code a été copié tel quel, avec seulement quelques adaptations, chacune marquée par un
commentaire `[Intégration ndi-2026]` ou expliquée en tête de fichier :

- ses données et ses types sont dans `site/src/contenu/donnees/` (seuls les chemins d'import ont changé) ;
- à la fin de la visite, on revient au Hall ;
- sa feuille de style est limitée à `/immersif` ;
- ses polices sont installées en local au lieu d'être chargées depuis Google Fonts ;
- son guide d'origine (une colonne de lumière) est devenu Lumen, notre mascotte : un seul personnage
  sur tout le site, avec le même dessin, les mêmes réglages et la même voix.
