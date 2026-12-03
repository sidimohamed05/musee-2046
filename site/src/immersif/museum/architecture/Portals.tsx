import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PORTAL, ROTUNDA, WING_ORDER, isWingOpen, wingAngle } from '../config/layout'
import { WING_IDENTITY, type WingIdentity } from '../config/wings'
import type { MuseumMaterials } from '../materials/useMuseumMaterials'
import { clickable } from '../state/clickable'
import { presence } from '../state/interaction'
import { Inscription } from './Inscription'

interface PortalsProps {
  materials: MuseumMaterials
  fontsReady: boolean
  reducedMotion: boolean
}

const R = ROTUNDA.radius
const { width: W, height: Hp, frameDepth: D, vestibuleDepth: V } = PORTAL

/* Vestibule surfaces are lit by the wing beyond: dark at the threshold,
   warming toward the luminous veil at the back. */
const vestibuleVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const vestibuleFragment = /* glsl */ `
  uniform vec3 uShade;
  uniform vec3 uLight;
  uniform vec2 uDir;
  uniform float uRadius;
  uniform float uDepth;
  varying vec3 vWorld;
  void main() {
    float t = clamp((dot(vWorld.xz, uDir) - uRadius) / uDepth, 0.0, 1.0);
    float floorGlow = exp(-vWorld.y / 2.5) * 0.25;
    vec3 c = uShade * 0.7 + uLight * (0.015 + 0.42 * t * t * t + floorGlow * t * t);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/* The veil: a tall field of light that hints at the wing beyond. Phase 3
   replaces it with each wing's own threshold installation. */
const veilVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const veilFragment = /* glsl */ `
  uniform vec3 uLight;
  uniform float uTime;
  uniform float uActive;
  varying vec2 vUv;
  void main() {
    // Smart-glass membrane: fine vertical filaments with light rising through them
    float column = exp(-pow((vUv.x - 0.5) * 2.2, 2.0));
    float filaments = smoothstep(0.82, 1.0, 0.5 + 0.5 * sin(vUv.x * 160.0));
    float rise = pow(0.5 + 0.5 * sin(vUv.y * 14.0 - uTime * (1.2 + uActive * 2.0) + vUv.x * 9.0), 4.0);
    float floorFade = smoothstep(0.0, 0.06, vUv.y);
    float topFade = 1.0 - smoothstep(0.7, 1.0, vUv.y) * 0.7;
    float intensity = (0.06 + 0.35 * column + filaments * (0.12 + 0.5 * rise) * (0.4 + column)) * floorFade * topFade;
    gl_FragColor = vec4(mix(vec3(0.75, 0.85, 0.95), uLight, 0.7) * intensity * (0.7 + 0.9 * uActive), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const spillFragment = /* glsl */ `
  uniform vec3 uLight;
  uniform float uActive;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - vec2(0.5, 0.0);
    float d = length(p * vec2(1.25, 1.0));
    float a = smoothstep(0.95, 0.0, d) * (0.32 + 0.4 * uActive);
    gl_FragColor = vec4(uLight * a, 1.0);
  }
`

function Portal({
  index,
  identity,
  materials,
  fontsReady,
  timeUniform,
  open,
}: {
  open: boolean
  index: number
  identity: WingIdentity
  materials: MuseumMaterials
  fontsReady: boolean
  timeUniform: { value: number }
}) {
  const angle = wingAngle(index)

  const { vestibuleMat, veilMat, spillMat, revealMat, light } = useMemo(() => {
    const light = new THREE.Color(identity.light)
    const shade = new THREE.Color(identity.shade)
    const vestibuleMat = new THREE.ShaderMaterial({
      vertexShader: vestibuleVertex,
      fragmentShader: vestibuleFragment,
      uniforms: {
        uShade: { value: shade },
        uLight: { value: light },
        uDir: { value: new THREE.Vector2(Math.sin(angle), Math.cos(angle)) },
        uRadius: { value: R },
        uDepth: { value: V },
      },
      side: THREE.DoubleSide,
    })
    const veilMat = new THREE.ShaderMaterial({
      vertexShader: veilVertex,
      fragmentShader: veilFragment,
      uniforms: { uLight: { value: light }, uTime: timeUniform, uActive: { value: 0 } },
    })
    const spillMat = new THREE.ShaderMaterial({
      vertexShader: veilVertex,
      fragmentShader: spillFragment,
      uniforms: { uLight: { value: light }, uActive: { value: 0 } },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const revealMat = new THREE.MeshBasicMaterial({ color: light.clone().multiplyScalar(1.15) })
    return { vestibuleMat, veilMat, spillMat, revealMat, light }
  }, [identity, angle, timeUniform])

  // Approach activates the portal: the frame's light reveal and the spill strengthen
  useFrame(() => {
    const hovered = presence.hovered === `portal-${index}` ? 0.35 : 0
    const active = Math.min(1, presence.portals[index] + hovered)
    veilMat.uniforms.uActive.value = active
    spillMat.uniforms.uActive.value = active
    revealMat.color.copy(light).multiplyScalar(1.15 + 2.2 * active)
  })

  // Planes on a curved wall must sit in front of the curve's sagitta.
  const inscriptionZ = (w: number) => R - (w * w) / (8 * R) - 0.12

  return (
    <group rotation-y={angle} name={`portal-${WING_ORDER[index]}`} {...clickable({ kind: 'portal', index }, `portal-${index}`)}>
      {/* Bronze-clad frame: jambs and lintel */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (W / 2 + 0.45), (Hp + 0.9) / 2, R - 0.4]}
          material={materials.darkBronze}
          castShadow
        >
          <boxGeometry args={[0.9, Hp + 0.9, D]} />
        </mesh>
      ))}
      <mesh position={[0, Hp + 0.45, R - 0.4]} material={materials.darkBronze}>
        <boxGeometry args={[W + 1.8, 0.9, D]} />
      </mesh>

      {/* Light reveal along the inner edge of the frame */}
      {[-1, 1].map((side) => (
        <mesh key={`r${side}`} position={[side * (W / 2 - 0.02), Hp / 2, R - 1.58]} material={revealMat}>
          <boxGeometry args={[0.035, Hp, 0.035]} />
        </mesh>
      ))}
      <mesh position={[0, Hp - 0.02, R - 1.58]} material={revealMat}>
        <boxGeometry args={[W, 0.035, 0.035]} />
      </mesh>

      {/* Bronze threshold set into the floor */}
      <mesh position={[0, 0.006, R - 1.7]} material={materials.bronze}>
        <boxGeometry args={[W + 1.8, 0.012, 0.16]} />
      </mesh>

      {/* Vestibule: the first metres of the wing, lit from within */}
      <mesh position={[-W / 2, Hp / 2, R + V / 2]} rotation-y={Math.PI / 2} material={vestibuleMat}>
        <planeGeometry args={[V, Hp]} />
      </mesh>
      <mesh position={[W / 2, Hp / 2, R + V / 2]} rotation-y={-Math.PI / 2} material={vestibuleMat}>
        <planeGeometry args={[V, Hp]} />
      </mesh>
      <mesh position={[0, Hp, R + V / 2]} rotation-x={Math.PI / 2} material={vestibuleMat}>
        <planeGeometry args={[W, V]} />
      </mesh>
      <mesh position={[0, 0.001, R + V / 2 - 0.4]} rotation-x={-Math.PI / 2} material={vestibuleMat}>
        <planeGeometry args={[W, V + 0.8]} />
      </mesh>
      {open ? null : (
        <>
          <mesh position={[0, Hp / 2, R + V - 0.02]} rotation-y={Math.PI} material={veilMat}>
            <planeGeometry args={[W, Hp]} />
          </mesh>
          <Inscription
            text="En préparation"
            height={0.2}
            position={[0, 2.1, R + V - 0.06]}
            rotation={[0, Math.PI, 0]}
            fontsReady={fontsReady}
            finish="carved"
            label={{ size: 72, letterSpacing: 0.4 }}
            opacity={0.8}
          />
        </>
      )}

      {/* Light spilling from the wing onto the rotunda floor */}
      <mesh position={[0, 0.03, R - 4.2]} rotation-x={-Math.PI / 2} material={spillMat} renderOrder={2} raycast={() => null}>
        <planeGeometry args={[W + 5, 5.4]} />
      </mesh>

      {/* Wing numeral in bronze, name carved into the concrete */}
      <Inscription
        text={identity.numeral}
        height={1.6}
        position={[0, Hp + 3.4, inscriptionZ(2.5)]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="bronze"
        label={{ size: 160, letterSpacing: 0.08, weight: 500 }}
      />
      <Inscription
        text={identity.inscription}
        height={0.46}
        position={[0, Hp + 1.75, inscriptionZ(9)]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="carved"
        label={{ size: 96, letterSpacing: 0.26 }}
      />
    </group>
  )
}

/** The six monumental wing portals set into the rotunda wall. */
export function Portals({ materials, fontsReady, reducedMotion }: PortalsProps) {
  const timeUniform = useMemo(() => ({ value: 0 }), [])
  useFrame((_, delta) => {
    if (!reducedMotion) timeUniform.value += Math.min(delta, 0.05)
  })

  return (
    <group name="portals">
      {WING_ORDER.map((roomId, i) => (
        <Portal
          key={roomId}
          index={i}
          identity={WING_IDENTITY[roomId]}
          materials={materials}
          fontsReady={fontsReady}
          timeUniform={timeUniform}
          open={isWingOpen(roomId)}
        />
      ))}
    </group>
  )
}
