// Le « tunnel du temps » du Hall, en Three.js.
// Des milliers de particules filent vers le visiteur, les années flottent dans
// le tunnel, et au bas du hero les particules se resserrent en un anneau :
// le portail vers 2046.
//
// Ce fichier est chargé À LA DEMANDE (import dynamique) : Three.js n'alourdit
// pas le premier chargement du site.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  DynamicDrawUsage,
  FogExp2,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three'
import {
  ANNEES,
  avancerZ,
  depuisOrientation,
  elanDefilement,
  inclinaison,
  LONGUEUR_TUNNEL,
  lissage,
  nombreParticules,
  opaciteAnnee,
  opaciteHorsTexte,
  opaciteTunnel,
  positionAnnee,
  largeurAnnee,
  progressionHero,
  relevementPortail,
  RAYON_MAX,
  RAYON_MIN,
  RAYON_PORTAIL,
  rayonParticule,
  vitesseTunnel,
} from './calculs'
import { COULEURS, couleurParticule, creerBoucle, creerRendu, suivreTaille, texturePoint } from './moteurCommun'
import type { CreerMoteur } from './types'

// Dessine une année (ex. « 2046 ») sur un petit canvas, qui servira de texture
function dessinerAnnee(dessin: HTMLCanvasElement, annee: number) {
  const ctx = dessin.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, dessin.width, dessin.height)
  ctx.font = '300 150px "Fraunces Variable", Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(201, 163, 90, 0.9)' // halo doré autour des chiffres
  ctx.shadowBlur = 24
  // 2046 (le futur) en électrique, les autres années en ivoire
  ctx.fillStyle = annee === 2046 ? '#7d8cff' : '#f2ead8'
  ctx.fillText(String(annee), dessin.width / 2, dessin.height / 2)
}

export const creerTunnel: CreerMoteur = (canvas, conteneur) => {
  // Le hero est l'élément qui contient le tunnel : sa hauteur sert à mesurer le défilement
  const hero = conteneur.parentElement ?? conteneur

  const rendu = creerRendu(canvas)
  let boucleActive = false // l'animation tourne-t-elle ?
  const ecran = new Vector3() // position d'une année à l'écran (réutilisée à chaque image)
  const scene = new Scene()
  scene.fog = new FogExp2(COULEURS.nuit, 0.02) // le fond du tunnel se perd dans la nuit
  const camera = new PerspectiveCamera(70, 1, 0.1, LONGUEUR_TUNNEL + 10)

  // --- Les particules ---
  // Chaque particule a un angle et un rayon (sa place autour de l'axe du tunnel)
  // et une profondeur z. À chaque image, on recalcule sa position x, y, z.
  const nombre = nombreParticules(window.innerWidth, window.innerHeight, 'tunnel')
  const angles = new Float32Array(nombre)
  const rayons = new Float32Array(nombre)
  const profondeurs = new Float32Array(nombre)
  const positions = new Float32Array(nombre * 3)
  const couleurs = new Float32Array(nombre * 3)

  for (let i = 0; i < nombre; i++) {
    angles[i] = Math.random() * Math.PI * 2
    // racine carrée : particules réparties régulièrement sur toute la surface
    rayons[i] = RAYON_MIN + (RAYON_MAX - RAYON_MIN) * Math.sqrt(Math.random())
    profondeurs[i] = -Math.random() * LONGUEUR_TUNNEL
    const couleur = couleurParticule(Math.random(), 0.07)
    couleurs[i * 3] = couleur.r
    couleurs[i * 3 + 1] = couleur.g
    couleurs[i * 3 + 2] = couleur.b
  }

  const geometrie = new BufferGeometry()
  const attributPositions = new BufferAttribute(positions, 3)
  attributPositions.setUsage(DynamicDrawUsage) // les positions changent à chaque image
  geometrie.setAttribute('position', attributPositions)
  geometrie.setAttribute('color', new BufferAttribute(couleurs, 3))

  const texture = texturePoint()
  const materiau = new PointsMaterial({
    size: 0.11,
    map: texture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending, // les lumières s'additionnent : effet lumineux
  })
  scene.add(new Points(geometrie, materiau))

  // --- Les années ---
  const annees = ANNEES.map((annee, index) => {
    const dessin = document.createElement('canvas')
    dessin.width = 512
    dessin.height = 256
    dessinerAnnee(dessin, annee)
    const textureAnnee = new CanvasTexture(dessin)
    const materiauAnnee = new SpriteMaterial({ map: textureAnnee, transparent: true, depthWrite: false, fog: false })
    const sprite = new Sprite(materiauAnnee)
    const depart = positionAnnee(index, ANNEES.length)
    sprite.position.z = depart.z // x et y sont recalculés à chaque image (selon le format de l'écran)
    scene.add(sprite)
    return { annee, index, dessin, texture: textureAnnee, materiau: materiauAnnee, sprite }
  })

  // La police Fraunces n'est peut-être pas encore chargée : on redessine les
  // années dès qu'elle est prête (sinon, elles restent en Georgia).
  let libere = false
  document.fonts?.load('300 150px "Fraunces Variable"').then(() => {
    if (libere) return
    for (const a of annees) {
      dessinerAnnee(a.dessin, a.annee)
      a.texture.needsUpdate = true
    }
    if (!boucleActive) dessinerImage(0)
  }, () => {})

  // --- L'anneau du portail (apparaît au bas du hero) ---
  const geometrieAnneau = new RingGeometry(RAYON_PORTAIL - 0.05, RAYON_PORTAIL + 0.05, 160)
  const materiauAnneau = new MeshBasicMaterial({
    color: COULEURS.or,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
  })
  const anneau = new Mesh(geometrieAnneau, materiauAnneau)
  anneau.position.z = -18
  scene.add(anneau)

  // --- Interaction : souris, inclinaison du téléphone, défilement ---
  const pointeur = { x: 0, y: 0 } // entre -1 et 1
  let elan = 0
  let dernierDefilement = window.scrollY

  function surPointeur(e: PointerEvent) {
    pointeur.x = (e.clientX / window.innerWidth) * 2 - 1
    pointeur.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  function surOrientation(e: DeviceOrientationEvent) {
    const p = depuisOrientation(e.beta, e.gamma)
    pointeur.x = p.x
    pointeur.y = p.y
  }
  // L'opacité suit le défilement même quand l'animation est arrêtée
  // (c'est un simple fondu, pas un mouvement).
  function surDefilement() {
    conteneur.style.opacity = String(opaciteTunnel(window.scrollY, hero.offsetHeight))
  }
  window.addEventListener('pointermove', surPointeur, { passive: true })
  window.addEventListener('deviceorientation', surOrientation, { passive: true })
  window.addEventListener('scroll', surDefilement, { passive: true })
  surDefilement()

  const arreterSuivi = suivreTaille(conteneur, rendu, (largeur, hauteur) => {
    camera.aspect = largeur / hauteur
    camera.updateProjectionMatrix()
    if (!boucleActive) dessinerImage(0)
  })

  // --- Calcul d'une image ---
  function dessinerImage(dt: number) {
    const defilement = window.scrollY
    elan = Math.max(elan * 0.92, elanDefilement(defilement - dernierDefilement))
    dernierDefilement = defilement

    const progression = progressionHero(defilement, hero.offsetHeight)
    const distance = vitesseTunnel(progression, elan) * dt

    // Particules
    for (let i = 0; i < nombre; i++) {
      profondeurs[i] = avancerZ(profondeurs[i], distance)
      const rayon = rayonParticule(rayons[i], progression)
      positions[i * 3] = Math.cos(angles[i]) * rayon
      positions[i * 3 + 1] = Math.sin(angles[i]) * rayon
      positions[i * 3 + 2] = profondeurs[i]
    }
    attributPositions.needsUpdate = true

    // Anneau du portail
    materiauAnneau.opacity = lissage(0.35, 1, progression) * 0.9

    // La caméra s'incline doucement vers la souris (on s'en rapproche de 5 % par image)
    const cible = inclinaison(pointeur.x, pointeur.y)
    const rotXVoulue = cible.rotX + relevementPortail(progression)
    camera.rotation.x += (rotXVoulue - camera.rotation.x) * 0.05
    camera.rotation.y += (cible.rotY - camera.rotation.y) * 0.05
    camera.updateMatrixWorld()

    // Années
    const largeur = largeurAnnee(camera.aspect)
    for (const a of annees) {
      const place = positionAnnee(a.index, ANNEES.length, camera.aspect)
      a.sprite.position.set(place.x, place.y, avancerZ(a.sprite.position.z, distance))
      a.sprite.scale.set(largeur, largeur / 2, 1)
      // Position de l'année à l'écran (entre -1 et 1) : invisible derrière le texte
      ecran.copy(a.sprite.position).project(camera)
      a.materiau.opacity =
        opaciteAnnee(a.sprite.position.z) *
        opaciteHorsTexte(ecran.x) *
        (1 - lissage(0.4, 0.9, progression)) // elles s'effacent quand le portail se forme
    }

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
      libere = true
      boucle.arreter()
      window.removeEventListener('pointermove', surPointeur)
      window.removeEventListener('deviceorientation', surOrientation)
      window.removeEventListener('scroll', surDefilement)
      arreterSuivi()
      // On libère la mémoire graphique : géométries, matériaux, textures, rendu
      geometrie.dispose()
      materiau.dispose()
      texture.dispose()
      for (const a of annees) {
        a.materiau.dispose()
        a.texture.dispose()
      }
      geometrieAnneau.dispose()
      materiauAnneau.dispose()
      rendu.dispose()
    },
  }
}
