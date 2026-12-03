// Calculs purs des scènes 3D (aucun Three.js, aucun React) : faciles à tester.
// Les fichiers moteurTunnel.ts et moteurPoussiere.ts s'en servent.

// --- Réglages généraux ------------------------------------------------------------

export const PIXEL_RATIO_MAX = 1.5 // au-delà, l'image n'est pas plus belle mais beaucoup plus lente
export const LARGEUR_MOBILE = 640 // en dessous : on considère que c'est un téléphone

// Le tunnel du temps
export const LONGUEUR_TUNNEL = 120 // profondeur du tunnel (unités 3D)
export const RAYON_MIN = 1.6 // trou au centre : le titre reste lisible
export const RAYON_MAX = 10
export const RAYON_PORTAIL = 3.2 // rayon de l'anneau « portail vers 2046 »
export const VITESSE_BASE = 9 // unités par seconde
export const VITESSE_MAX = 4 // multiplicateur maximum quand on fait défiler

// Années qui flottent dans le tunnel
export const ANNEES = [2006, 2010, 2015, 2020, 2025, 2030, 2035, 2040, 2046]

// --- Fonctions utilitaires --------------------------------------------------------------

// Garde une valeur entre min et max
export function borner(valeur: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valeur))
}

// Transition douce de 0 à 1 entre « debut » et « fin » (0 avant, 1 après)
export function lissage(debut: number, fin: number, x: number): number {
  const t = borner((x - debut) / (fin - debut), 0, 1)
  return t * t * (3 - 2 * t)
}

// Densité de pixels utilisée par le moteur 3D (plafonnée)
export function pixelRatio(ratioEcran: number): number {
  if (!Number.isFinite(ratioEcran) || ratioEcran <= 0) return 1
  return Math.min(ratioEcran, PIXEL_RATIO_MAX)
}

// Nombre de particules selon la taille de l'écran (moins sur mobile)
export function nombreParticules(largeur: number, hauteur: number, scene: 'tunnel' | 'poussiere'): number {
  const surface = Math.max(0, largeur) * Math.max(0, hauteur)
  if (scene === 'tunnel') {
    if (largeur < LARGEUR_MOBILE) return 1500
    // 1 particule pour ~200 pixels², entre 2500 et 6000
    return Math.round(borner(surface / 200, 2500, 6000))
  }
  // Poussière de lumière : quelques centaines seulement
  if (largeur < LARGEUR_MOBILE) return 150
  return Math.round(borner(surface / 3000, 250, 450))
}

// --- Le tunnel ------------------------------------------------------------------------

// Progression du défilement dans le hero : 0 en haut, 1 à la moitié du hero
// (l'anneau du portail est alors complet, juste au bas du hero).
export function progressionHero(defilement: number, hauteurHero: number): number {
  if (hauteurHero <= 0) return 0
  return borner(defilement / (hauteurHero * 0.5), 0, 1)
}

// Opacité du tunnel : il s'efface quand on quitte le hero (la suite de la page
// reste ainsi parfaitement lisible). 1 en haut, 0 quand le hero est passé.
export function opaciteTunnel(defilement: number, hauteurHero: number): number {
  if (hauteurHero <= 0) return 1
  return 1 - lissage(0.55, 0.95, defilement / hauteurHero)
}

// Vitesse du voyage : plus on descend (progression) et plus on défile vite (élan),
// plus les particules filent. élan : entre 0 (immobile) et 1 (défilement rapide).
export function vitesseTunnel(progression: number, elan: number): number {
  const p = borner(progression, 0, 1)
  const e = borner(elan, 0, 1)
  return VITESSE_BASE * Math.min(VITESSE_MAX, 1 + 1.5 * p + 2 * e)
}

// Élan du défilement à partir du nombre de pixels défilés en une image
export function elanDefilement(pixels: number): number {
  return borner(Math.abs(pixels) / 60, 0, 1)
}

// Rayon d'une particule : au bas du hero, toutes se resserrent sur l'anneau du portail
export function rayonParticule(rayonInitial: number, progression: number): number {
  const t = lissage(0.35, 1, progression)
  return rayonInitial + (RAYON_PORTAIL - rayonInitial) * t
}

// Les années volent sur une ellipse qui suit la forme de l'écran
// (x est multiplié par le rapport largeur / hauteur) : elles passent sur les
// côtés du titre, jamais derrière lui, sur ordinateur comme sur mobile.
export const ELLIPSE_ANNEES = { x: 7.5, y: 3.5 }

// Position de départ d'une année : réparties le long du tunnel, chacune à un
// angle différent (pour qu'elles ne passent pas toutes au même endroit).
// format : largeur / hauteur de l'écran (1,6 sur ordinateur, 0,5 sur mobile).
// z est négatif : la caméra est en z = 0 et regarde vers les z négatifs.
export function positionAnnee(index: number, total: number, format = 1, longueur = LONGUEUR_TUNNEL) {
  const pas = longueur / total
  const angle = index * 2.4 // ≈ angle d'or : bonne répartition autour du tunnel
  return {
    x: Math.cos(angle) * ELLIPSE_ANNEES.x * format,
    y: Math.sin(angle) * ELLIPSE_ANNEES.y,
    z: -(index + 1) * pas,
  }
}

// Largeur d'une année dans la scène : plus petite sur un écran étroit
export function largeurAnnee(format: number): number {
  return 3 * borner(format, 0.5, 1)
}

// Fait avancer un objet vers la caméra et le renvoie au fond du tunnel
// quand il l'a dépassée (le tunnel « boucle » à l'infini).
export function avancerZ(z: number, distance: number, longueur = LONGUEUR_TUNNEL): number {
  let nouveau = z + distance
  while (nouveau > 0) nouveau -= longueur
  return nouveau
}

// Opacité d'une année selon sa distance : invisible au fond, nette au milieu,
// et elle s'efface juste avant de traverser la caméra.
// (Elle n'apparaît qu'à mi-distance : assez grande et assez écartée du centre
// pour passer à côté du titre.)
export function opaciteAnnee(z: number): number {
  const loin = lissage(-40, -22, z) // apparaît à mi-distance
  const pres = 1 - lissage(-5, -2, z) // disparaît juste avant la caméra
  return loin * pres
}

// Les années restent invisibles dans la colonne centrale de l'écran, où se
// trouvent le titre, le texte et le bouton : elles ne passent que sur les côtés.
// x : position horizontale à l'écran, entre -1 (bord gauche) et 1 (bord droit).
// Résultat : 0 au centre, 1 sur les côtés, transition douce entre les deux.
export function opaciteHorsTexte(x: number): number {
  return lissage(0.7, 0.85, Math.abs(x))
}

// La caméra se relève un peu quand le portail se forme : l'anneau descend
// ainsi à l'écran et se place au bas du hero (angle en radians).
export function relevementPortail(progression: number): number {
  return 0.16 * lissage(0, 1, progression)
}

// Inclinaison de la caméra à partir de la position de la souris (ou du doigt)
// x et y entre -1 et 1 → angles en radians (petits : c'est un mouvement doux)
export function inclinaison(x: number, y: number): { rotX: number; rotY: number } {
  return { rotX: borner(y, -1, 1) * 0.12, rotY: -borner(x, -1, 1) * 0.18 }
}

// Inclinaison du téléphone (deviceorientation) → valeurs entre -1 et 1
export function depuisOrientation(beta: number | null, gamma: number | null): { x: number; y: number } {
  // gamma : penché à gauche/droite (-90 à 90) ; beta : avant/arrière (on part de 45°, tenue normale)
  return {
    x: borner((gamma ?? 0) / 30, -1, 1),
    y: borner(((beta ?? 45) - 45) / 30, -1, 1),
  }
}

// --- Poussière de lumière --------------------------------------------------------------

// Fait « boucler » une coordonnée dans [-taille/2, taille/2]
export function boucler(valeur: number, taille: number): number {
  const moitie = taille / 2
  return ((((valeur + moitie) % taille) + taille) % taille) - moitie
}
