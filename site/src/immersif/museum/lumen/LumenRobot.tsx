// Lumen en 3D : le même personnage que le dessin SVG du site (src/mascotte/Lumen.tsx).
// Une lanterne ronde et sombre cerclée d'or, un grand œil-objectif, une antenne
// avec sa petite lumière « électrique », deux ailerons et un faisceau de projecteur.
//
// Performances : une douzaine de formes simples et des matériaux sans calcul
// d'éclairage pour tout ce qui brille (MeshBasicMaterial). Aucune lumière ajoutée
// à la scène : c'est l'effet de « bloom » du musée qui fait rayonner l'or.
// Tout est animé dans useFrame, en modifiant directement les objets 3D :
// aucun rendu React à chaque image.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { reglagesLumen } from '../../../mascotte/reglagesPartages'
import { parole } from '../../../mascotte/voix'
import { lumenSignal } from '../state/journey'

// Les couleurs du site (voir src/index.css)
const OR = new THREE.Color('#c9a35a')
const AMBRE = new THREE.Color('#f2a65a')
const ELECTRIQUE = new THREE.Color('#7d8cff')

const HAUTEUR = 1.75 // hauteur du centre de la lanterne au-dessus du socle (mètres)
const RAYON = 0.34 // rayon de la lanterne
const CLIGNEMENT_S = 5.5 // un clignement d'yeux toutes les 5,5 secondes
const DUREE_CLIGNEMENT_S = 0.16

// Faisceau : un cône ouvert dont la lumière s'efface vers le sol
const faisceauVertex = /* glsl */ `
  varying float vHaut;
  void main() {
    vHaut = uv.y; // 0 au sol, 1 sous Lumen
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const faisceauFragment = /* glsl */ `
  uniform vec3 uCouleur;
  uniform float uForce;
  varying float vHaut;
  void main() {
    gl_FragColor = vec4(uCouleur * pow(vHaut, 1.6) * uForce, 1.0);
  }
`

// Matériaux créés une seule fois (il n'y a qu'un Lumen dans le musée) ;
// leurs couleurs changent à chaque image, dans useFrame.
const m = {
  lanterne: new THREE.MeshStandardMaterial({ color: '#211c16', metalness: 0.55, roughness: 0.38 }),
  objectif: new THREE.MeshStandardMaterial({ color: '#0e0c0a', metalness: 0.2, roughness: 0.25 }),
  or: new THREE.MeshBasicMaterial({ color: OR.clone(), toneMapped: false }),
  orDoux: new THREE.MeshBasicMaterial({ color: OR.clone(), transparent: true, opacity: 0.45, toneMapped: false }),
  iris: new THREE.MeshBasicMaterial({ color: OR.clone(), toneMapped: false }),
  ivoire: new THREE.MeshBasicMaterial({ color: '#f2ead8', toneMapped: false }),
  electrique: new THREE.MeshBasicMaterial({ color: ELECTRIQUE.clone(), toneMapped: false }),
  faisceau: new THREE.ShaderMaterial({
    vertexShader: faisceauVertex,
    fragmentShader: faisceauFragment,
    uniforms: { uCouleur: { value: OR.clone() }, uForce: { value: 0 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
}
// Couleur de travail, réutilisée à chaque image (pas de nouvel objet)
const couleur = new THREE.Color()

// Rapproche doucement une valeur de sa cible (indépendant du nombre d'images par seconde)
function amortir(actuel: number, cible: number, vitesse: number, dt: number) {
  return THREE.MathUtils.lerp(actuel, cible, 1 - Math.exp(-vitesse * dt))
}

export function LumenRobot({ reducedMotion }: { reducedMotion: boolean }) {
  const corps = useRef<THREE.Group>(null) // tout ce qui flotte
  const pupille = useRef<THREE.Group>(null) // iris + pupille : écrasés pour cligner


  // Valeurs lissées d'une image à l'autre
  const etat = useRef({ eclat: 0, ambre: 0, temps: 0, cap: 0, veille: 1 })

  useFrame((three, delta) => {
    const dt = Math.min(delta, 0.05)
    const e = etat.current
    if (!reducedMotion) e.temps += dt

    // Éclat : faible au repos, vif quand il parle, nul tant qu'il n'est pas apparu.
    // En silence, sa lumière s'éteint (il « dort »).
    const eteint = reglagesLumen.lire().silence
    const cible = eteint ? 0 : lumenSignal.visible * (0.35 + 0.65 * parole.niveau)
    e.eclat = amortir(e.eclat, cible, 6, dt)
    // Or calme, ou ambre quand il signale un problème
    e.ambre = amortir(e.ambre, lumenSignal.alert, 4, dt)
    couleur.copy(OR).lerp(AMBRE, e.ambre)

    // Veilleuse : la lumière minimale au repos (presque rien en silence)
    e.veille = amortir(e.veille, eteint ? 0.15 : 1, 3, dt)
    m.or.color.copy(couleur).multiplyScalar(0.55 * e.veille + 1.3 * e.eclat)
    m.orDoux.color.copy(couleur)
    m.orDoux.opacity = 0.2 * e.veille + 0.4 * e.eclat
    m.iris.color.copy(couleur).multiplyScalar(0.5 * e.veille * e.veille + 2.2 * e.eclat)
    m.ivoire.color.set('#f2ead8').multiplyScalar(0.3 * e.veille + 0.9 * e.eclat)
    m.faisceau.uniforms.uCouleur.value.copy(couleur)
    m.faisceau.uniforms.uForce.value = (0.05 + 0.3 * e.eclat) * Math.max(0, e.veille - 0.15) * 1.18
    // La petite lumière de l'antenne « respire » (fixe si animations réduites)
    m.electrique.color.copy(ELECTRIQUE).multiplyScalar((1.2 + 0.6 * Math.sin(e.temps * 2.4)) * Math.max(0.3 * e.veille, e.eclat * 1.6))

    if (!corps.current || !pupille.current) return
    if (reducedMotion) {
      // Animations réduites : immobile, l'œil ouvert, tourné vers la galerie
      corps.current.position.y = HAUTEUR
      corps.current.rotation.set(0, 0, 0)
      pupille.current.scale.y = 1
      return
    }
    // Flottement léger, comme un projecteur suspendu dans l'air
    corps.current.position.y = HAUTEUR + Math.sin(e.temps * 0.9) * 0.06
    // Mode Clippy : il s'agite pour attirer l'attention (exprès)
    const clippy = reglagesLumen.lire().modeClippy && !eteint
    corps.current.rotation.z = clippy ? Math.sin(e.temps * 7) * 0.14 : Math.sin(e.temps * 0.6) * 0.04
    // Il se tourne doucement vers le visiteur (la caméra)
    const groupe = corps.current.parent
    if (groupe) {
      const dx = three.camera.position.x - groupe.position.x
      const dz = three.camera.position.z - groupe.position.z
      const vers = Math.atan2(dx, dz) // angle autour de l'axe vertical (0 = face à +z)
      const ecart = Math.atan2(Math.sin(vers - e.cap), Math.cos(vers - e.cap))
      e.cap += ecart * (1 - Math.exp(-1.5 * dt))
      corps.current.rotation.y = e.cap
    }
    // Clignement : l'œil s'écrase un court instant
    const phase = e.temps % CLIGNEMENT_S
    pupille.current.scale.y = phase < DUREE_CLIGNEMENT_S ? 0.12 : 1
  })

  // Position de l'œil, sur l'avant de la lanterne (un peu au-dessus du centre)
  const oeilY = 0.04
  const oeilZ = Math.sqrt(RAYON * RAYON - oeilY * oeilY) + 0.005

  return (
    <>
      {/* Faisceau de projecteur, du dessous de Lumen jusqu'au sol */}
      <mesh position-y={(HAUTEUR - RAYON) / 2} material={m.faisceau} renderOrder={9}>
        <cylinderGeometry args={[0.06, 0.8, HAUTEUR - RAYON, 32, 1, true]} />
      </mesh>

      <group ref={corps} position-y={HAUTEUR}>
        {/* La lanterne, sombre */}
        <mesh material={m.lanterne}>
          <sphereGeometry args={[RAYON, 32, 24]} />
        </mesh>
        {/* Le cercle d'or qui l'entoure (vu de face), et la ligne d'équateur */}
        <mesh material={m.or}>
          <torusGeometry args={[RAYON + 0.008, 0.012, 8, 64]} />
        </mesh>
        <mesh position-y={-0.1} rotation-x={Math.PI / 2} material={m.orDoux}>
          <torusGeometry args={[Math.sqrt(RAYON * RAYON - 0.01) + 0.002, 0.005, 6, 64]} />
        </mesh>

        {/* L'œil-objectif : verre sombre, bague d'or, iris lumineux, pupille ivoire */}
        <group position={[0, oeilY, oeilZ]}>
          <mesh material={m.objectif}>
            <circleGeometry args={[0.13, 40]} />
          </mesh>
          <mesh material={m.or}>
            <torusGeometry args={[0.13, 0.01, 8, 48]} />
          </mesh>
          <group ref={pupille}>
            <mesh position-z={0.002} material={m.iris}>
              <circleGeometry args={[0.09, 40]} />
            </mesh>
            <mesh position-z={0.004} material={m.ivoire}>
              <circleGeometry args={[0.035, 24]} />
            </mesh>
            <mesh position={[0.045, 0.045, 0.006]} material={m.ivoire}>
              <circleGeometry args={[0.017, 16]} />
            </mesh>
          </group>
        </group>

        {/* Antenne, avec sa petite lumière électrique de 2046 */}
        <mesh position-y={RAYON + 0.07} material={m.or}>
          <cylinderGeometry args={[0.007, 0.007, 0.14, 6]} />
        </mesh>
        <mesh position-y={RAYON + 0.16} material={m.electrique}>
          <sphereGeometry args={[0.028, 16, 12]} />
        </mesh>

        {/* Ailerons de stabilisation : deux arcs dorés, de chaque côté */}
        <mesh position={[-0.36, -0.2, 0]} rotation-z={Math.PI / 2} material={m.or}>
          <torusGeometry args={[0.16, 0.012, 6, 24, Math.PI / 2]} />
        </mesh>
        <mesh position={[0.36, -0.2, 0]} material={m.or}>
          <torusGeometry args={[0.16, 0.012, 6, 24, Math.PI / 2]} />
        </mesh>

        {/* Émetteur de lumière, sous la lanterne */}
        <mesh position-y={-RAYON - 0.015} material={m.or}>
          <cylinderGeometry args={[0.07, 0.05, 0.05, 24]} />
        </mesh>
      </group>
    </>
  )
}
