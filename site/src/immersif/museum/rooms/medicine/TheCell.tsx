import { RigLight, type VirtualLight } from '../../scene/LightRig'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clickable } from '../../state/clickable'
import { presence } from '../../state/interaction'
import { heartbeat } from './heartbeat'

const membraneVertex = /* glsl */ `
  uniform float uTime;
  uniform float uBeat;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying float vRipple;
  void main() {
    vec3 p = position;
    vec3 n = normalize(normal);
    // Slow organic undulation, plus a gentle swell on each heartbeat
    float ripple =
      sin(p.x * 2.1 + uTime * 0.55) * sin(p.y * 1.7 + uTime * 0.43) * sin(p.z * 1.9 + uTime * 0.37);
    ripple += 0.5 * sin(p.y * 4.3 - uTime * 0.9 + p.x * 1.3);
    vRipple = ripple;
    p += n * (ripple * 0.07 + uBeat * 0.05);
    vec4 world = modelMatrix * vec4(p, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * n);
    vViewW = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const membraneFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpen;
  uniform float uHover;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying float vRipple;
  void main() {
    float facing = abs(dot(normalize(vNormalW), normalize(vViewW)));
    float fresnel = pow(1.0 - facing, 2.4);
    // Thin-film iridescence: celadon to rose to pale gold along the rim
    vec3 celadon = vec3(0.66, 0.88, 0.80);
    vec3 rose = vec3(0.95, 0.72, 0.70);
    vec3 gold = vec3(1.0, 0.9, 0.7);
    float band = 0.5 + 0.5 * sin(fresnel * 7.0 + vRipple * 1.5 + uTime * 0.2);
    vec3 film = mix(mix(celadon, rose, band), gold, fresnel * 0.4);
    float alpha = (0.025 + fresnel * (0.6 - 0.3 * uOpen)) * (1.0 + 0.6 * uHover);
    gl_FragColor = vec4(film * (0.5 + 0.8 * fresnel), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const nucleusVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  void main() {
    vPos = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewW = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const nucleusFragment = /* glsl */ `
  uniform float uBeat;
  uniform float uTime;
  varying vec3 vPos;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    // Chromatin: a dense speckle of light inside a dark, velvety body
    vec3 cell = floor(vPos * 22.0);
    float speck = step(0.86, hash(cell + floor(uTime * 0.2)));
    float facing = abs(dot(normalize(vNormalW), normalize(vViewW)));
    vec3 deep = vec3(0.10, 0.16, 0.18);
    vec3 glow = vec3(0.62, 0.92, 0.84);
    vec3 c = deep + glow * (0.15 + 0.5 * pow(facing, 3.0)) + glow * speck * (0.5 + uBeat * 1.4);
    c += vec3(1.0, 0.86, 0.72) * pow(1.0 - facing, 3.0) * 0.4;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

interface Organelle {
  radius: number
  phi: number
  theta: number
  speed: number
  spin: number
  scale: number
}

/**
 * "The Cell" — the central installation of Wing I. An artistic interpretation
 * (not a scientific model) of the unit every body is built from: a breathing
 * iridescent membrane, a nucleus speckled with light that pulses with the
 * room's heartbeat, and drifting organelles. It opens as visitors approach.
 */
export function TheCell({ position, radius, reducedMotion }: { position: [number, number, number]; radius: number; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const innerRef = useRef<THREE.Group>(null)
  const mitoRef = useRef<THREE.InstancedMesh>(null)
  const vesicleRef = useRef<THREE.InstancedMesh>(null)
  const lightRef = useRef<VirtualLight | null>(null)

  const membrane = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: membraneVertex,
        fragmentShader: membraneFragment,
        uniforms: { uTime: { value: 0 }, uBeat: { value: 0 }, uOpen: { value: 0 }, uHover: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const nucleus = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: nucleusVertex,
        fragmentShader: nucleusFragment,
        uniforms: { uBeat: { value: 0 }, uTime: { value: 0 } },
      }),
    [],
  )
  const mitoMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e7a48f',
        emissive: '#c76f5b',
        emissiveIntensity: 0.35,
        roughness: 0.4,
        transparent: true,
        opacity: 0.9,
      }),
    [],
  )
  const vesicleMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f4f0e4',
        emissive: '#cfeee3',
        emissiveIntensity: 0.5,
        roughness: 0.2,
        transparent: true,
        opacity: 0.75,
      }),
    [],
  )
  const reticulum = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#bfe3d6',
        emissive: '#9fd8c6',
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.55,
        roughness: 0.3,
      }),
    [],
  )

  const organelles = useMemo(() => {
    const rand = (() => {
      let s = 7
      return () => {
        s = (s * 16807) % 2147483647
        return s / 2147483647
      }
    })()
    const make = (n: number, rMin: number, rMax: number): Organelle[] =>
      Array.from({ length: n }, () => ({
        radius: (rMin + rand() * (rMax - rMin)) * radius,
        phi: rand() * Math.PI * 2,
        theta: 0.4 + rand() * (Math.PI - 0.8),
        speed: (0.03 + rand() * 0.05) * (rand() > 0.5 ? 1 : -1),
        spin: rand() * Math.PI * 2,
        scale: 0.7 + rand() * 0.6,
      }))
    return { mito: make(9, 0.5, 0.78), vesicles: make(36, 0.42, 0.85) }
  }, [radius])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  const placeOrganelles = (time: number, spread: number) => {
    const set = (mesh: THREE.InstancedMesh | null, list: Organelle[], stretch: number) => {
      if (!mesh) return
      list.forEach((o, i) => {
        const phi = o.phi + time * o.speed
        const r = o.radius * spread
        dummy.position.set(Math.sin(o.theta) * Math.cos(phi) * r, Math.cos(o.theta) * r, Math.sin(o.theta) * Math.sin(phi) * r)
        dummy.rotation.set(o.spin + time * 0.2, phi, o.spin)
        dummy.scale.set(o.scale, o.scale * stretch, o.scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    set(mitoRef.current, organelles.mito, 1)
    set(vesicleRef.current, organelles.vesicles, 1)
  }

  useLayoutEffect(() => {
    placeOrganelles(0, 1)
    mitoRef.current?.computeBoundingSphere()
    vesicleRef.current?.computeBoundingSphere()
  })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = reducedMotion ? 0 : state.clock.elapsedTime
    const beat = reducedMotion ? 0.25 : heartbeat(performance.now())
    const open = presence.roomIndex === 0 ? presence.centre : 0
    const hovered = presence.hovered === 'centre-medicine' ? 1 : 0
    const mu = membrane.uniforms
    mu.uTime.value = t
    mu.uBeat.value = beat
    mu.uOpen.value = open
    mu.uHover.value = THREE.MathUtils.lerp(mu.uHover.value, hovered, 1 - Math.exp(-6 * dt))
    nucleus.uniforms.uBeat.value = beat
    nucleus.uniforms.uTime.value = t
    if (!reducedMotion) placeOrganelles(t, 1 + open * 0.12)
    if (groupRef.current) {
      const breathe = reducedMotion ? 1 : 1 + Math.sin(t * 0.6) * 0.012 + beat * 0.008
      groupRef.current.scale.setScalar(breathe)
    }
    if (innerRef.current && !reducedMotion) innerRef.current.rotation.y = t * 0.04
    if (lightRef.current) lightRef.current.scale = (6 + beat * 5) / 6
  })

  return (
    <group position={position}>
      <group ref={groupRef}>
        <group ref={innerRef}>
          {/* Nucleus with its brighter nucleolus */}
          <mesh material={nucleus}>
            <sphereGeometry args={[radius * 0.34, 64, 48]} />
          </mesh>
          <mesh position={[radius * 0.1, radius * 0.06, radius * 0.05]}>
            <sphereGeometry args={[radius * 0.08, 24, 16]} />
            <meshBasicMaterial color={new THREE.Color('#e9fff6').multiplyScalar(1.5)} />
          </mesh>

          {/* Endoplasmic reticulum: folded ribbons wrapping the nucleus */}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0.5 + i * 0.7, i * 1.3, i * 0.4]} material={reticulum}>
              <torusGeometry args={[radius * (0.42 + i * 0.035), radius * 0.009, 6, 96, Math.PI * (1.1 + i * 0.15)]} />
            </mesh>
          ))}

          <instancedMesh ref={mitoRef} args={[undefined, undefined, organelles.mito.length]} material={mitoMaterial}>
            <capsuleGeometry args={[radius * 0.045, radius * 0.16, 6, 12]} />
          </instancedMesh>
          <instancedMesh ref={vesicleRef} args={[undefined, undefined, organelles.vesicles.length]} material={vesicleMaterial}>
            <sphereGeometry args={[radius * 0.028, 12, 8]} />
          </instancedMesh>
        </group>

        {/* The membrane */}
        <mesh material={membrane} renderOrder={10}>
          <icosahedronGeometry args={[radius, 24]} />
        </mesh>
      </group>

      {/* Inner light: the Cell gently lights the pool and the floor around it */}
      <RigLight handle={lightRef} color="#bfeee0" intensity={6} distance={14} decay={1.8} wing={0} />

      {/* Generous hit area */}
      <mesh {...clickable({ kind: 'centre', roomId: 'medicine' }, 'centre-medicine')}>
        <sphereGeometry args={[radius * 1.05, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}
