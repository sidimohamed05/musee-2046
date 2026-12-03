import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LUMEN_SPOT, CHOICE_GATES } from '../config/layout'
import { PALETTE } from '../config/wings'
import { LumenRobot } from './LumenRobot'
import { Inscription } from '../architecture/Inscription'
import { clickable } from '../state/clickable'
import { presence, type Target } from '../state/interaction'
import { lumenSignal, useJourney } from '../state/journey'

const curtainVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const curtainFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float rise = pow(1.0 - vUv.y, 2.2);
    float threads = 0.6 + 0.4 * sin(vUv.x * 120.0 + uTime * 0.6);
    gl_FragColor = vec4(uColor * rise * threads * uStrength, 1.0);
  }
`

function ChoiceGate({
  mode,
  label,
  detail,
  fontsReady,
  reducedMotion,
}: {
  mode: 'guided' | 'free'
  label: string
  detail: string
  fontsReady: boolean
  reducedMotion: boolean
}) {
  const gate = CHOICE_GATES[mode]
  const curtain = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: curtainVertex,
        fragmentShader: curtainFragment,
        uniforms: {
          uColor: { value: new THREE.Color(mode === 'guided' ? PALETTE.signal : PALETTE.warmLight) },
          uStrength: { value: 0 },
          uTime: { value: 0 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [mode],
  )
  const ring = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(mode === 'guided' ? PALETTE.signal : PALETTE.warmLight), transparent: true, opacity: 0 }),
    [mode],
  )
  const appear = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    appear.current = Math.min(1, appear.current + dt / 1.6)
    const near = Math.max(0, 1 - Math.hypot(gate.x - presence.x, gate.z - presence.z) / 4)
    const target = appear.current * (0.45 + 0.55 * Math.max(near, presence.hovered === `choice-${mode}` ? 1 : 0))
    const u = curtain.uniforms
    u.uStrength.value = THREE.MathUtils.lerp(u.uStrength.value, target * 0.55, 1 - Math.exp(-6 * dt))
    if (!reducedMotion) u.uTime.value += dt
    ring.opacity = Math.min(1, target * 1.4)
  })

  const target: Target = { kind: 'choice', mode }
  return (
    <group position={[gate.x, 0, gate.z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.015} material={ring}>
        <ringGeometry args={[1.0, 1.05, 96]} />
      </mesh>
      <mesh
        position-y={1.25}
        material={curtain}
        {...clickable(target, `choice-${mode}`)}
      >
        <cylinderGeometry args={[1.0, 1.0, 2.5, 64, 1, true]} />
      </mesh>
      <Inscription text={label} height={0.38} position={[0, 3.0, 0]} fontsReady={fontsReady} finish="light" label={{ size: 96, letterSpacing: 0.24 }} />
      <Inscription text={detail} height={0.17} position={[0, 2.62, 0]} fontsReady={fontsReady} finish="light" opacity={0.75} label={{ size: 64, letterSpacing: 0.3 }} />
    </group>
  )
}


// Cercle de lumière au sol (un seul Lumen : matériau créé une fois)
const ringMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color('#c9a35a').multiplyScalar(1.2), transparent: true, opacity: 0.6 })

// Hauteur de la zone cliquable autour de Lumen (de quoi le viser facilement)
const HIT_HEIGHT = 3.1

/**
 * Lumen, veilleur de nuit du musée, à sa place dans la galerie d'arrivée :
 * un socle de bronze, le petit robot-lanterne qui flotte au-dessus (voir
 * LumenRobot.tsx), et, au moment du choix, les deux portes « Visite guidée »
 * et « Exploration libre ».
 */
export function LumenPresence({ fontsReady, reducedMotion }: { fontsReady: boolean; reducedMotion: boolean }) {
  const { phase } = useJourney()

  // Le cercle lumineux au sol suit l'apparition de Lumen
  useFrame(() => {
    ringMaterial.opacity = 0.5 * lumenSignal.visible
  })

  const lumenTarget: Target = { kind: 'lumen' }

  return (
    <group name="lumen">
      <group position={[LUMEN_SPOT.x, 0, LUMEN_SPOT.z]}>
        {/* Socle de bronze et fin cercle de lumière au sol */}
        <mesh position-y={0.02}>
          <cylinderGeometry args={[1.0, 1.04, 0.04, 96]} />
          <meshStandardMaterial color="#5a4429" metalness={0.85} roughness={0.6} envMapIntensity={0.4} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.045} material={ringMaterial}>
          <ringGeometry args={[0.62, 0.64, 96]} />
        </mesh>

        <LumenRobot reducedMotion={reducedMotion} />

        {/* Grande zone invisible : cliquer sur Lumen pour demander un guide */}
        <mesh position-y={HIT_HEIGHT / 2} {...clickable(lumenTarget, 'lumen')}>
          <cylinderGeometry args={[0.8, 0.8, HIT_HEIGHT, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {phase === 'choice' && (
        <>
          <ChoiceGate mode="guided" label="Visite guidée" detail="Lumen vous accompagne" fontsReady={fontsReady} reducedMotion={reducedMotion} />
          <ChoiceGate mode="free" label="Exploration libre" detail="À votre rythme" fontsReady={fontsReady} reducedMotion={reducedMotion} />
        </>
      )}
    </group>
  )
}
