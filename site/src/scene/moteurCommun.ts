// Outils Three.js partagés par le tunnel et la poussière de lumière.
import { CanvasTexture, Color, WebGLRenderer } from 'three'
import { pixelRatio } from './calculs'

// Les couleurs de « Galerie de nuit » (mêmes valeurs que dans index.css)
export const COULEURS = {
  nuit: new Color('#0e0c0a'),
  or: new Color('#c9a35a'),
  ivoire: new Color('#f2ead8'),
  electrique: new Color('#7d8cff'),
}

// Crée le « moteur de rendu » WebGL dans le canvas, avec un fond transparent
// (la couleur nuit du site reste visible derrière).
export function creerRendu(canvas: HTMLCanvasElement): WebGLRenderer {
  const rendu = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
  rendu.setPixelRatio(pixelRatio(window.devicePixelRatio)) // plafonné à 1,5
  rendu.setClearColor(0x000000, 0)
  return rendu
}

// Petite image ronde et floue : chaque particule est dessinée avec,
// ce qui donne des points de lumière doux au lieu de petits carrés.
export function texturePoint(): CanvasTexture {
  const taille = 64
  const dessin = document.createElement('canvas')
  dessin.width = taille
  dessin.height = taille
  const ctx = dessin.getContext('2d')
  if (ctx) {
    const degrade = ctx.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2)
    degrade.addColorStop(0, 'rgba(255,255,255,1)')
    degrade.addColorStop(0.25, 'rgba(255,255,255,0.8)')
    degrade.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = degrade
    ctx.fillRect(0, 0, taille, taille)
  }
  return new CanvasTexture(dessin)
}

// Choisit la couleur d'une particule : surtout or et ivoire, un peu d'électrique
export function couleurParticule(hasard: number, partElectrique: number): Color {
  if (hasard < partElectrique) return COULEURS.electrique
  if (hasard < 0.55) return COULEURS.or
  return COULEURS.ivoire
}

// Boucle d'animation : appelle « image(dt) » à chaque rafraîchissement de l'écran.
// dt = temps écoulé depuis l'image précédente, en secondes (plafonné pour éviter les sauts).
export function creerBoucle(image: (dt: number) => void) {
  let identifiant: number | null = null
  let precedent = 0

  function tour(maintenant: number) {
    const dt = precedent === 0 ? 0 : Math.min(0.05, (maintenant - precedent) / 1000)
    precedent = maintenant
    image(dt)
    identifiant = requestAnimationFrame(tour)
  }

  return {
    demarrer() {
      if (identifiant !== null) return // déjà en marche
      precedent = 0
      identifiant = requestAnimationFrame(tour)
    },
    arreter() {
      if (identifiant !== null) cancelAnimationFrame(identifiant)
      identifiant = null
    },
  }
}

// Suit la taille du conteneur et adapte le rendu (et la caméra via « surTaille »)
export function suivreTaille(
  conteneur: HTMLElement,
  rendu: WebGLRenderer,
  surTaille: (largeur: number, hauteur: number) => void,
): () => void {
  function adapter() {
    const largeur = Math.max(1, conteneur.clientWidth)
    const hauteur = Math.max(1, conteneur.clientHeight)
    rendu.setSize(largeur, hauteur, false) // false : on garde la taille CSS du canvas
    surTaille(largeur, hauteur)
  }
  adapter()
  if (typeof ResizeObserver === 'undefined') return () => {}
  const observateur = new ResizeObserver(adapter)
  observateur.observe(conteneur)
  return () => observateur.disconnect()
}
