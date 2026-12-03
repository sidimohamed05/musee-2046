import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface IntroGateSceneProps {
  /** 0..1: how charged the gate is (held start control). */
  chargeRef: MutableRefObject<number>
  reducedMotion: boolean
}

const GATE_Y = 3.4
const GATE_Z = -7
const GATE_X = 2.4
const GATE_R = 3.1

const membraneVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const membraneFragment = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float swirl = 0.5 + 0.5 * sin(a * 6.0 + r * (10.0 + uCharge * 14.0) - uTime * (0.8 + uCharge * 5.0));
    float rings = 0.5 + 0.5 * sin(r * 30.0 - uTime * (1.5 + uCharge * 8.0));
    float edge = smoothstep(1.0, 0.85, r);
    float core = exp(-r * r * (4.0 - uCharge * 3.0));
    vec3 cyan = vec3(0.37, 0.88, 1.0);
    vec3 violet = vec3(0.54, 0.42, 1.0);
    vec3 white = vec3(1.0);
    vec3 col = mix(mix(violet, cyan, swirl), white, core * (0.4 + uCharge * 0.6));
    float intensity = (0.06 + 0.16 * swirl * rings + 0.45 * core) * edge * (0.7 + uCharge * 2.2);
    gl_FragColor = vec4(col * intensity, 1.0);
  }
`

const floorVertex = /* glsl */ `
  varying vec2 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const floorFragment = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  uniform vec2 uCentre;
  varying vec2 vWorld;
  void main() {
    float d = distance(vWorld, uCentre);
    // Rings of light flow outward from the gate across the polished floor
    float wave = pow(0.5 + 0.5 * sin(d * 1.6 - uTime * (1.2 + uCharge * 6.0)), 18.0);
    float lines = smoothstep(0.96, 1.0, 1.0 - abs(fract(d / 1.5) - 0.5) * 2.0);
    float fade = exp(-d / 14.0);
    vec3 cyan = vec3(0.37, 0.88, 1.0);
    vec3 blue = vec3(0.24, 0.48, 1.0);
    float intensity = (lines * 0.12 + wave * 0.6) * fade * (0.6 + uCharge * 1.6);
    gl_FragColor = vec4(mix(blue, cyan, wave) * intensity, 1.0);
  }
`

/**
 * The opening scene: the Chrono Gate standing in the dark architecture of
 * the Museum of the Future. It is the same gate visitors step out of in 2046,
 * so the introduction and the museum read as one place.
 */
export function IntroGateScene({ chargeRef, reducedMotion }: IntroGateSceneProps) {
  const arcsRef = useRef<THREE.Group>(null)
  const pylonsRef = useRef<THREE.InstancedMesh>(null)
  const panelsRef = useRef<THREE.Group>(null)
  const charge = useRef(0)

  const membrane = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: membraneVertex,
        fragmentShader: membraneFragment,
        uniforms: { uTime: { value: 0 }, uCharge: { value: 0 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  const floorGlow = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        uniforms: { uTime: { value: 0 }, uCharge: { value: 0 }, uCentre: { value: new THREE.Vector2(GATE_X, GATE_Z) } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c7ccd4', metalness: 1, roughness: 0.22 }), [])
  const lineCyan = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#5fe1ff').multiplyScalar(1.8) }), [])
  const lineViolet = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#8a6cff').multiplyScalar(1.5) }), [])
  const pylonMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfe4ff').multiplyScalar(1.2) }), [])
  const glassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9fdcff',
        emissive: '#3d7bff',
        emissiveIntensity: 0.15,
        transparent: true,
        opacity: 0.12,
        roughness: 0.05,
        metalness: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [],
  )

  // Architectural light blades standing in the dark, in a wide arc behind the gate
  const pylons = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        const k = Math.floor(i / 2)
        const x = GATE_X + side * (6 + k * 2.4)
        const z = GATE_Z - 4 - k * 2.2
        return { x, z, h: 7 + ((k * 37) % 9) }
      }),
    [],
  )

  const panels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        x: (i - 3) * 3.6 + (i % 2 ? 0.8 : -0.6),
        y: 5 + ((i * 53) % 5),
        z: GATE_Z - 2 - ((i * 31) % 6),
        rot: (i * 0.7) % 1.2,
        w: 1.2 + ((i * 17) % 10) / 10,
        h: 2 + ((i * 13) % 10) / 6,
      })),
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    charge.current = THREE.MathUtils.lerp(charge.current, chargeRef.current, 1 - Math.exp(-8 * dt))
    const c = charge.current
    const motion = reducedMotion ? 0 : 1
    membrane.uniforms.uTime.value += dt * motion
    membrane.uniforms.uCharge.value = c
    floorGlow.uniforms.uTime.value += dt * motion
    floorGlow.uniforms.uCharge.value = c

    if (arcsRef.current) {
      arcsRef.current.children.forEach((child, i) => {
        child.rotation.z += dt * motion * (0.12 + i * 0.05) * (i % 2 ? -1 : 1) * (1 + c * 10)
      })
    }
    if (panelsRef.current && motion) {
      panelsRef.current.children.forEach((child, i) => {
        child.position.y = panels[i].y + Math.sin(state.clock.elapsedTime * 0.3 + i) * 0.3
        child.rotation.y = panels[i].rot + state.clock.elapsedTime * 0.04 * (i % 2 ? 1 : -1)
      })
    }
    if (pylonsRef.current) {
      const m = new THREE.Matrix4()
      pylons.forEach((p, i) => {
        const pulse = 1 + c * 0.15 * Math.sin(state.clock.elapsedTime * 6 + i)
        m.makeScale(1, p.h * pulse, 1).setPosition(p.x, (p.h * pulse) / 2, p.z)
        pylonsRef.current!.setMatrixAt(i, m)
      })
      pylonsRef.current.instanceMatrix.needsUpdate = true
    }

    // Slow drift, gentle pointer parallax, and a pull toward the gate while charging
    const cam = state.camera
    const t = state.clock.elapsedTime
    const tx = motion * (state.pointer.x * 0.9 + Math.sin(t * 0.07) * 0.6)
    const ty = 2.2 + motion * (state.pointer.y * 0.4 + Math.sin(t * 0.11) * 0.15)
    const tz = 8.5 - c * 4.5
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, tx, 1 - Math.exp(-1.5 * dt))
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, ty, 1 - Math.exp(-1.5 * dt))
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, tz, 1 - Math.exp(-2.5 * dt))
    // On narrow portrait screens the gate is centred; on wide screens it sits right of the title
    const aspect = state.size.width / Math.max(1, state.size.height)
    cam.lookAt(aspect < 1 ? GATE_X : GATE_X * 0.35, GATE_Y - 0.4, GATE_Z)
  })

  return (
    <>
      <color attach="background" args={['#03050a']} />
      <fog attach="fog" args={['#03050a', 10, 46]} />
      <hemisphereLight args={['#9fbfff', '#05070b', 0.5]} />
      <pointLight position={[GATE_X, GATE_Y, GATE_Z + 1.2]} color="#5fe1ff" intensity={18} distance={20} decay={1.6} />
      <directionalLight position={[4, 10, 6]} intensity={0.6} color="#dfe9ff" />

      {/* Polished floor with rings of light flowing from the gate */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[60, 96]} />
        <meshStandardMaterial color="#080b11" roughness={0.18} metalness={0.7} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} material={floorGlow}>
        <circleGeometry args={[40, 96]} />
      </mesh>

      {/* The Chrono Gate */}
      <group position={[GATE_X, GATE_Y, GATE_Z]}>
        <mesh material={metal}>
          <torusGeometry args={[GATE_R, 0.16, 24, 180]} />
        </mesh>
        <mesh material={lineCyan}>
          <torusGeometry args={[GATE_R - 0.24, 0.016, 8, 180]} />
        </mesh>
        <mesh material={membrane}>
          <circleGeometry args={[GATE_R - 0.24, 96]} />
        </mesh>
        <group ref={arcsRef}>
          {[
            { r: GATE_R + 0.55, arc: Math.PI * 1.3, mat: lineCyan },
            { r: GATE_R + 0.95, arc: Math.PI * 0.7, mat: lineViolet },
            { r: GATE_R + 1.35, arc: Math.PI * 1.6, mat: lineCyan },
          ].map((a, i) => (
            <mesh key={i} material={a.mat} rotation-z={i * 1.7}>
              <torusGeometry args={[a.r, 0.012, 6, 160, a.arc]} />
            </mesh>
          ))}
        </group>
      </group>
      {/* Plinth the gate hovers above */}
      <mesh position={[GATE_X, 0.06, GATE_Z]} material={metal}>
        <cylinderGeometry args={[1.6, 1.7, 0.12, 64]} />
      </mesh>

      <instancedMesh ref={pylonsRef} args={[undefined, undefined, pylons.length]} material={pylonMaterial}>
        <boxGeometry args={[0.06, 1, 0.06]} />
      </instancedMesh>

      <group ref={panelsRef}>
        {panels.map((p, i) => (
          <mesh key={i} position={[p.x, p.y, p.z]} rotation-y={p.rot} material={glassMaterial}>
            <planeGeometry args={[p.w, p.h]} />
          </mesh>
        ))}
      </group>
    </>
  )
}
