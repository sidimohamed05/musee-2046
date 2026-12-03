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
| `litha-coffee-loader/` | **Défi 22** – Litha Coffee Loader (projet séparé) |

## Lancer le site

```bash
cd site
npm install
npm run dev      # http://localhost:5173
npm run build    # construit le site dans site/dist
```

Le site a deux entrées, proposées dans le Hall :

- **Visite immersive 3D** (`/immersif`) : WebGL, idéale sur ordinateur, avec le son ;
- **Visite accessible** (`/salles`) : clavier, lecteur d'écran, mobile.

Pour tester la visite immersive plus vite : `/immersif?quality=low` (graphismes allégés) et
`/immersif?journey=free` (une fois au musée, on saute l'introduction d'ARIA).

## Crédits

Le **musée 3D** (`site/src/immersif/`) a été réalisé par un coéquipier, dans le projet
« Musée du Futur 2046 », puis intégré à ce site sur la route `/immersif`.

En quelques lignes, voici comment il fonctionne :

- `App.tsx` enchaîne trois étapes : le terminal de départ en 2026, le voyage dans le temps
  (animation GSAP et tunnel en Three.js), puis le musée en 2046.
- Pendant que le visiteur lit l'accueil, le musée se prépare en arrière-plan ; la porte ne s'ouvre
  que lorsque tout est chargé.
- Le musée est une scène **React Three Fiber** : une Grande Rotonde et six ailes. On s'y déplace au
  clavier (Z Q S D ou flèches), à la souris ou au doigt. ARIA, le guide, propose une visite guidée ou
  une exploration libre.
- Le contenu (`data/exhibitions/`) compte 104 fiches en français. Chaque fiche indique son niveau de
  certitude, du fait historique vérifié au scénario imaginé pour 2046.
- La qualité graphique s'adapte à l'appareil ; on peut la forcer avec `?quality=low|medium|high`.

Le code a été copié tel quel, avec seulement trois petites adaptations, chacune marquée par un
commentaire `[Intégration ndi-2026]` ou expliquée en tête de fichier :

- à la fin de la visite, on revient au Hall ;
- sa feuille de style est limitée à `/immersif` ;
- ses polices sont installées en local au lieu d'être chargées depuis Google Fonts.
