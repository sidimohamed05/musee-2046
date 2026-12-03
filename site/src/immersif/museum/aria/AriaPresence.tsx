import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ARIA_SPOT, CHOICE_GATES } from '../config/layout'
import { PALETTE } from '../config/wings'
import { Inscription } from '../architecture/Inscription'
import { clickable } from '../state/clickable'
import { presence, type Target } from '../state/interaction'
import { ariaSignal, useJourney } from '../state/journey'

const HEIGHT = 3.1
const PARTICLES = 2200

const spindleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSpeak;
  uniform float uVisible;
  uniform float uPixelRatio;
  attribute vec3 aData; // height (0..1), angle, seed
  varying float vGlow;
  varying float vH;
  void main() {
    float h = aData.x;
    float seed = aData.z;
    // A slender figure of light: narrow base, gentle body, a brighter "head"
    float body = 0.05 + 0.26 * pow(sin(3.14159 * clamp(h * 1.05, 0.0, 1.0)), 1.4);
    float head = 0.17 * exp(-pow((h - 0.84) / 0.06, 2.0));
    float r = (body + head) * (0.35 + 0.65 * fract(seed * 7.13));
    float a = aData.y + uTime * (0.18 + 0.25 * seed) * (1.0 + uSpeak * 1.5);
    vec3 p = vec3(cos(a) * r, h * ${HEIGHT.toFixed(2)}, sin(a) * r);
    p.y += sin(uTime * (0.7 + seed) + seed * 40.0) * 0.03;
    // While speaking, light rises through the column
    float wave = 0.5 + 0.5 * sin(h * 18.0 - uTime * 6.0);
    vGlow = (0.35 + 0.65 * head / 0.17 + uSpeak * wave * 0.8) * uVisible;
    vH = h;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uPixelRatio * (1.0 + seed * 1.6) * (10.0 / max(1.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`
const spindleFragment = /* glsl */ `
  uniform vec3 uWarm;
  uniform vec3 uCool;
  varying float vGlow;
  varying float vH;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 c = mix(uCool, uWarm, smoothstep(0.55, 0.9, vH));
    gl_FragColor = vec4(c * a * vGlow * 1.6, 1.0);
  }
`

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

/**
 * ARIA, the museum's guide: an architectural projection rather than an
 * avatar. A slender column of light stands on a bronze disc in the arrival
 * gallery; three thin orbits turn around it and quicken when she speaks.
 */
export function AriaPresence({ fontsReady, reducedMotion }: { fontsReady: boolean; reducedMotion: boolean }) {
  const { phase } = useJourney()
  const dpr = useThree((s) => s.viewport.dpr)
  const ringsRef = useRef<THREE.Group>(null)

  const geometry = useMemo(() => {
    const data = new Float32Array(PARTICLES * 3)
    let seed = 99
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < PARTICLES; i++) {
      data[i * 3] = Math.pow(rand(), 0.85)
      data[i * 3 + 1] = rand() * Math.PI * 2
      data[i * 3 + 2] = rand()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PARTICLES * 3), 3))
    g.setAttribute('aData', new THREE.BufferAttribute(data, 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HEIGHT / 2, 0), HEIGHT)
    return g
  }, [])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: spindleVertex,
        fragmentShader: spindleFragment,
        uniforms: {
          uTime: { value: 0 },
          uSpeak: { value: 0 },
          uVisible: { value: 0 },
          uPixelRatio: { value: 1 },
          uWarm: { value: new THREE.Color('#fff1dc') },
          uCool: { value: new THREE.Color('#b9e6ec') },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  const ringMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#d9f4f7').multiplyScalar(1.4), transparent: true, opacity: 0.6 }),
    [],
  )
  const coreMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4e4').multiplyScalar(2.2), transparent: true, opacity: 0 }),
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const u = material.uniforms
    if (!reducedMotion) u.uTime.value += dt
    u.uPixelRatio.value = dpr
    u.uSpeak.value = THREE.MathUtils.lerp(u.uSpeak.value, ariaSignal.speaking, 1 - Math.exp(-8 * dt))
    u.uVisible.value = THREE.MathUtils.lerp(u.uVisible.value, ariaSignal.visible, 1 - Math.exp(-1.2 * dt))
    const vis = u.uVisible.value
    ringMaterial.opacity = 0.55 * vis
    coreMaterial.opacity = (0.55 + 0.45 * u.uSpeak.value) * vis
    if (ringsRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime
      const speed = 1 + u.uSpeak.value * 2
      ringsRef.current.children.forEach((child, i) => {
        child.rotation.y += dt * (0.25 + i * 0.12) * speed * (i % 2 ? -1 : 1)
        child.rotation.x = 1.35 + Math.sin(t * 0.3 + i) * 0.12
      })
    }
  })

  const ariaTarget: Target = { kind: 'aria' }

  return (
    <group name="aria">
      <group position={[ARIA_SPOT.x, 0, ARIA_SPOT.z]}>
        {/* Bronze disc and a fine light ring on the floor */}
        <mesh position-y={0.02}>
          <cylinderGeometry args={[1.0, 1.04, 0.04, 96]} />
          <meshStandardMaterial color="#5a4429" metalness={0.85} roughness={0.6} envMapIntensity={0.4} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.045}>
          <ringGeometry args={[0.62, 0.64, 96]} />
          <primitive object={ringMaterial} attach="material" />
        </mesh>

        <points geometry={geometry} material={material} renderOrder={9} />
        {/* A fine spine of light gives the figure its poise */}
        <mesh position-y={HEIGHT * 0.47} material={coreMaterial}>
          <cylinderGeometry args={[0.006, 0.006, HEIGHT * 0.9, 6]} />
        </mesh>
        <mesh position-y={HEIGHT * 0.84} material={coreMaterial}>
          <sphereGeometry args={[0.07, 16, 16]} />
        </mesh>

        <group ref={ringsRef}>
          {[0.95, 1.85, 2.62].map((y, i) => (
            <mesh key={y} position-y={y} rotation-x={1.35} material={ringMaterial}>
              <torusGeometry args={[0.42 - i * 0.06, 0.006, 6, 96]} />
            </mesh>
          ))}
        </group>

        {/* Generous invisible hit area: click ARIA to ask for a guided journey */}
        <mesh
          position-y={HEIGHT / 2}
          {...clickable(ariaTarget, 'aria')}
        >
          <cylinderGeometry args={[0.8, 0.8, HEIGHT, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {phase === 'choice' && (
        <>
          <ChoiceGate mode="guided" label="Visite guidée" detail="ARIA vous accompagne" fontsReady={fontsReady} reducedMotion={reducedMotion} />
          <ChoiceGate mode="free" label="Exploration libre" detail="À votre rythme" fontsReady={fontsReady} reducedMotion={reducedMotion} />
        </>
      )}
    </group>
  )
}
