# Défi « Faire revenir une mascotte d'antan » : Lumen

**Lumen, c'est le Clippy qui aurait réussi : il connaît l'état réel du musée grâce aux
Sentinelles, il aide vraiment, et il se tait quand on le lui demande.**

Site : <https://musee-2046-sand.vercel.app> · Code : `site/src/mascotte/` (et `site/src/immersif/museum/` pour la 3D)

## Les éléments attendus

| Attendu | Ce que fait Lumen | Où le voir |
|---|---|---|
| 1. Mascotte originale et cohérente | Veilleur de nuit du musée en 2046 : un robot-lanterne dessiné à la main en SVG (`Lumen.tsx`), le même en 3D (`LumenRobot.tsx`). Un seul personnage sur tout le site, un seul ton : vouvoiement, phrases courtes, une pointe d'humour de 2046 (`textes.ts`). | En bas à droite de chaque page ; dans la galerie d'arrivée de `/immersif` |
| 2. Réagit à au moins 3 situations réelles | 7 situations dans la visite accessible, 5 dans le musée 3D (liste ci-dessous) | Partout |
| 3. Une aide vraiment utile | Aile saturée ou en alerte : il lit les Sentinelles, donne les vrais chiffres (visiteurs, % de la capacité) et propose l'aile la plus calme, avec un bouton pour y aller (ou la navette en 3D). Adresse mal tapée : il retrouve l'aile voulue. | `/salles/medecine`, « Simuler un dépassement » |
| 4. Contrôle par l'utilisateur | Réduire (pastille), Silence, niveau Discrète / Normale / Bavarde, Voix (coupée par défaut), Mode Clippy en option. Choix sauvegardés (`localStorage`, clé `lumen-reglages-v1`) et partagés entre les deux visites. | Boutons ronds à côté de Lumen ; bouton « Lumen » en haut du musée 3D |
| 5. Accessibilité | Tout au clavier (Échap ferme la bulle puis le panneau). Lumen ne vole jamais le focus. Annonces par zone `aria-live`. Texte toujours affiché, voix facultative. Gravité écrite (« Lumen · Attention »), pas seulement colorée. Animations coupées avec `prefers-reduced-motion` (et le musée 3D démarre alors en « animations réduites »). | Toutes les pages |

## Les situations, et comment les déclencher

**Visite accessible** (`regles.ts`, vérifiées toutes les 2 secondes)
- **Première visite** : bienvenue et bouton « Commencer la visite » (fenêtre de navigation privée).
- **Adresse inconnue** : `/salles/medecin` → « Vouliez-vous dire l'aile Médecine ? » et bouton.
- **Aile saturée ou en alerte** : dans `/salles/medecine`, bouton « Simuler un dépassement » de la Sentinelle.
- **Explication du dépassement** : fermer la bulle précédente ; elle arrive dans la minute.
- **Fin de la visite guidée** : `/visite`, flèche → jusqu'à l'étape 12 ; il propose l'aile la plus calme.
- **Inactivité (60 s)** sur `/visite` : astuce des flèches du clavier, une seule fois.
- **Inactivité (60 s) en mode Bavarde** dans une aile : une anecdote (vraie, ou annoncée « Anecdote de 20xx »).

**Musée 3D** (`/immersif`, `CerveauLumen3D.tsx`)
- **Accueil en 2046** et choix entre visite guidée et exploration libre.
- **Aile pleine ou en alerte** : plaque « Climat de l'aile », puis « Simuler un dépassement » → bouton « Prendre la navette vers l'aile X ».
- **60 s immobile devant une fiche** : « Appuyez sur Entrée pour découvrir » (une anecdote en Bavarde).
- **Visiteur perdu** (3 chocs contre un mur en 30 s, ou 2 min 30 sans entrer dans une aile) : « Appuyez sur T pour la navette », une seule fois.
- **Passeport complet** (6 ailes visitées) : bravo et bouton vers le bilan.

## Règles anti-pénibilité (`autorise()` dans `regles.ts`)

- **Silence** : rien de lui-même (il répond seulement quand on le sollicite) ; sa lumière s'éteint.
- **Discrète** : seulement les problèmes et les réponses aux actions du visiteur.
- Au moins 45 s entre deux conseils (15 s en Bavarde) ; un problème passe toujours.
- Jamais le même message avant 5 minutes ; une bulle ouverte n'est remplacée que par un message plus grave.
- Une seule intervention par moment d'inactivité ; les astuces ne sont dites qu'une fois.
- La bulle ne se ferme jamais toute seule dans la visite accessible ; en 3D, Lumen ne coupe ni son accueil ni la visite guidée.
- Mode Clippy : volontairement pénible (une phrase inutile toutes les 20 s), pour montrer la différence.

## Démonstration en 2 minutes (site en ligne)

1. **0:00** : <https://musee-2046-sand.vercel.app/> en navigation privée. Lumen souhaite la bienvenue en bas à droite.
2. **0:15** : <https://musee-2046-sand.vercel.app/salles/medecin> (faute de frappe). Lumen propose l'aile Médecine : cliquer sur son bouton.
3. **0:35** : sur <https://musee-2046-sand.vercel.app/salles/medecine>, descendre jusqu'à la Sentinelle → « Simuler un dépassement ». Bulle « Attention » : vrais chiffres, aile la plus calme, bouton pour y aller. Fermer : Lumen explique la panne simulée.
4. **1:05** : bouton « Réglages de Lumen » → Bavarde, puis Mode Clippy (il s'agite), puis le couper ; bouton lune « Mettre Lumen en silence ». Recharger la page : le choix est gardé.
5. **1:30** : <https://musee-2046-sand.vercel.app/immersif?journey=free&quality=low>, cliquer pour partir, puis T → Médecine. Dans l'aile, plaque « Climat de l'aile » → « Simuler un dépassement » → « Prendre la navette vers l'aile… ».

## Limites, honnêtement

- **La voix** (coupée par défaut) est enregistrée à l'avance avec Piper (voix « pierre », CC BY-SA 4.0) : 88 répliques, 3,4 Mo. Les répliques qui contiennent des chiffres sont dites en version générique, et les présentations des 104 fiches ne sont pas lues (trop lourd) : le texte, lui, est toujours affiché.
- **Les Sentinelles sont simulées** (1 seconde = 1 minute de musée) : aucun vrai capteur n'est branché.
- En 3D, Lumen reste dans la galerie d'arrivée : sa lumière ambre ne se voit pas depuis une aile (la bulle, elle, passe à l'ambre). Ses bulles s'effacent après le temps de lecture.
- Le musée 3D demande WebGL et un appareil assez puissant ; la visite accessible est faite pour le clavier, les lecteurs d'écran et le mobile.
- Sur une fiche qui n'existe pas (`/salles/medecine/inconnue`), la page affiche « introuvable », mais Lumen ne vérifie pas la fiche.
- Réglages enregistrés dans le navigateur : ils ne suivent pas la personne d'un appareil à l'autre.

## Tests

**153 tests** (`npm run test`, Vitest), dont **68 pour Lumen** : `site/src/mascotte/regles.test.ts` (43 : situations, 3D, anti-pénibilité), `reglages.test.ts` (14 : sauvegarde, ancien format, silence), `repliques.test.ts` (6 : registre complet, versions génériques sans chiffres, fichiers audio à jour et sous 6 Mo), `voix.test.ts` (5 : lecture, fichier manquant, lumière). Les autres testent la Sentinelle (`site/src/iot/`, 50), le contenu (`site/src/contenu/`, 18) et l'animation du Hall (`site/src/scene/`, 17).
