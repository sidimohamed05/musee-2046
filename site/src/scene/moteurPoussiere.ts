// « Poussière de lumière » : quelques centaines de particules qui dérivent
// lentement derrière le contenu des pages, et suivent un peu la souris.
// Chargé à la demande (import dynamique), comme le tunnel.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
} from 'three'
import { boucler, nombreParticules } from './calculs'
import { couleurParticule, creerBoucle, creerRendu, suivreTaille, texturePoint } from './moteurCommun'
import type { CreerMoteur } from './types'

// Taille de la « boîte » dans laquelle flotte la poussière
const LARGEUR = 34
const HAUTEUR = 22
const PROFONDEUR = 12

export const creerPoussiere: CreerMoteur = (canvas, conteneur) => {
  const rendu = creerRendu(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(60, 1, 0.1, 60)
  camera.position.z = 14

  // Positions et petites vitesses (dérive lente, légèrement vers le haut)
  const nombre = nombreParticules(window.innerWidth, window.innerHeight, 'poussiere')
  const positions = new Float32Array(nombre * 3)
  const vitesses = new Float32Array(nombre * 3)
  const couleurs = new Float32Array(nombre * 3)
  for (let i = 0; i < nombre; i++) {
    positions[i * 3] = (Math.random() - 0.5) * LARGEUR
    positions[i * 3 + 1] = (Math.random() - 0.5) * HAUTEUR
    positions[i * 3 + 2] = (Math.random() - 0.5) * PROFONDEUR
    vitesses[i * 3] = (Math.random() - 0.5) * 0.15
    vitesses[i * 3 + 1] = 0.05 + Math.random() * 0.12
    vitesses[i * 3 + 2] = (Math.random() - 0.5) * 0.05
    const couleur = couleurParticule(Math.random(), 0.05)
    couleurs[i * 3] = couleur.r
    couleurs[i * 3 + 1] = couleur.g
    couleurs[i * 3 + 2] = couleur.b
  }

  const geometrie = new BufferGeometry()
  const attributPositions = new BufferAttribute(positions, 3)
  attributPositions.setUsage(DynamicDrawUsage)
  geometrie.setAttribute('position', attributPositions)
  geometrie.setAttribute('color', new BufferAttribute(couleurs, 3))

  const texture = texturePoint()
  const materiau = new PointsMaterial({
    size: 0.14,
    map: texture,
    vertexColors: true,
    transparent: true,
    opacity: 0.45, // très discret : c'est un fond
    depthWrite: false,
    blending: AdditiveBlending,
  })
  scene.add(new Points(geometrie, materiau))

  // La caméra se décale un peu vers la souris : effet de profondeur (parallaxe)
  const pointeur = { x: 0, y: 0 }
  function surPointeur(e: PointerEvent) {
    pointeur.x = (e.clientX / window.innerWidth) * 2 - 1
    pointeur.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', surPointeur, { passive: true })

  let boucleActive = false
  const arreterSuivi = suivreTaille(conteneur, rendu, (largeur, hauteur) => {
    camera.aspect = largeur / hauteur
    camera.updateProjectionMatrix()
    if (!boucleActive) dessinerImage(0)
  })

  function dessinerImage(dt: number) {
    for (let i = 0; i < nombre * 3; i += 3) {
      positions[i] = boucler(positions[i] + vitesses[i] * dt, LARGEUR)
      positions[i + 1] = boucler(positions[i + 1] + vitesses[i + 1] * dt, HAUTEUR)
      positions[i + 2] = boucler(positions[i + 2] + vitesses[i + 2] * dt, PROFONDEUR)
    }
    attributPositions.needsUpdate = true

    camera.position.x += (pointeur.x * 1.2 - camera.position.x) * 0.03
    camera.position.y += (-pointeur.y * 0.8 - camera.position.y) * 0.03
    camera.lookAt(0, 0, 0)
    rendu.render(scene, camera)
  }

  const boucle = creerBoucle(dessinerImage)

  return {
    demarrer() {
      boucleActive = true
      boucle.demarrer()
    },
    arreter() {
      boucleActive = false
      boucle.arreter()
    },
    dessiner() {
      dessinerImage(0)
    },
    liberer() {
      boucle.arreter()
      window.removeEventListener('pointermove', surPointeur)
      arreterSuivi()
      geometrie.dispose()
      materiau.dispose()
      texture.dispose()
      rendu.dispose()
    },
  }
}
