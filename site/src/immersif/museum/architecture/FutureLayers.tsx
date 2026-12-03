import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ROTUNDA, WING_ORDER, wingAngle } from '../config/layout'
import { presence } from '../state/interaction'

/* ------------------------------------------------------------------ */
/* Smart-glass dome lattice                                             */
/* ------------------------------------------------------------------ */

const latticeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const latticeFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  // Distance to the nearest edge of a hexagonal cell
  float hexEdge(vec2 p) {
    p.x *= 1.1547;
    p.y += mod(floor(p.x), 2.0) * 0.5;
    vec2 f = abs(fract(p) - 0.5);
    return abs(max(f.x * 1.5 + f.y, f.y * 2.0) - 1.0);
  }
  void main() {
    vec2 p = vec2(vUv.x * 56.0, vUv.y * 12.0);
    float edge = 1.0 - smoothstep(0.0, 0.07, hexEdge(p));
    // Waves of light descend from the oculus, and a slow sweep circles the dome
    float descend = pow(0.5 + 0.5 * sin(vUv.y * 18.0 + uTime * 0.55), 6.0);
    float sweep = pow(0.5 + 0.5 * sin(vUv.x * 6.2831 - uTime * 0.12), 12.0);
    float oculus = smoothstep(0.75, 1.0, vUv.y);
    vec3 blue = vec3(0.24, 0.48, 1.0);
    vec3 cyan = vec3(0.37, 0.88, 1.0);
    vec3 c = mix(blue, cyan, descend);
    float intensity = edge * (0.05 + 0.35 * descend + 0.5 * sweep + 0.4 * oculus);
    // Faint glazing tint inside each cell
    intensity += (1.0 - edge) * 0.012;
    gl_FragColor = vec4(c * intensity, 1.0);
  }
`

/** A light lattice drawn across the dome: the dome becomes smart glass. */
export function DomeLattice({ geometry, reducedMotion }: { geometry: THREE.BufferGeometry; reducedMotion: boolean }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: latticeVertex,
        fragmentShader: latticeFragment,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide,
      }),
    [],
  )
  useFrame((_, delta) => {
    if (!reducedMotion) material.uniforms.uTime.value += Math.min(delta, 0.05)
  })
  return <mesh geometry={geometry} material={material} position-y={ROTUNDA.wallHeight} scale={0.996} renderOrder={1} />
}

/* ------------------------------------------------------------------ */
/* Floating halo rings: kinetic architecture above the Helix            */
/* ------------------------------------------------------------------ */

export function HaloRings({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null)
  const rings = useMemo(
    () => [
      { r: 8.5, y: 22.5, tilt: 0.08, speed: 0.05 },
      { r: 12.5, y: 25.8, tilt: -0.05, speed: -0.035 },
      { r: 16.5, y: 28.6, tilt: 0.03, speed: 0.022 },
    ],
    [],
  )
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c7ccd4', metalness: 1, roughness: 0.22 }), [])
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fe6ff').multiplyScalar(1.6) }), [])

  useFrame((state) => {
    if (!group.current || reducedMotion) return
    const t = state.clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const spec = rings[i]
      child.rotation.y = t * spec.speed
      child.rotation.x = Math.PI / 2 + spec.tilt + Math.sin(t * 0.1 + i) * 0.02
      child.position.y = spec.y + Math.sin(t * 0.2 + i * 2) * 0.25
    })
  })

  return (
    <group ref={group}>
      {rings.map((spec) => (
        <group key={spec.r} position-y={spec.y} rotation-x={Math.PI / 2 + spec.tilt}>
          <mesh material={metal}>
            <torusGeometry args={[spec.r, 0.16, 12, 180]} />
          </mesh>
          <mesh material={light}>
            <torusGeometry args={[spec.r - 0.2, 0.025, 6, 180]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Responsive floor: the museum notices the visitor                     */
/* ------------------------------------------------------------------ */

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
  uniform vec2 uVisitor;
  uniform float uPortals[6];
  uniform vec2 uPortalDir[6];
  varying vec2 vWorld;
  void main() {
    float r = length(vWorld);
    float a = atan(vWorld.x, vWorld.y);
    // Fine polar grid set into the floor
    float rings = smoothstep(0.96, 1.0, 1.0 - abs(fract(r / 2.0) - 0.5) * 2.0);
    float radial = smoothstep(0.985, 1.0, cos(a * 48.0));
    float grid = max(rings, radial) * smoothstep(5.6, 7.0, r);

    // The grid wakes up around the visitor, with a slow ripple
    float d = distance(vWorld, uVisitor);
    float wake = exp(-d * d / 18.0);
    float ripple = 0.5 + 0.5 * sin(d * 2.2 - uTime * 2.0);
    float halo = exp(-d * d / 1.2) * 0.25;

    // Paths of light run toward a portal the visitor is approaching
    float path = 0.0;
    for (int i = 0; i < 6; i++) {
      vec2 dir = uPortalDir[i];
      float along = dot(vWorld, dir);
      float across = abs(vWorld.x * dir.y - vWorld.y * dir.x);
      float lane = (1.0 - smoothstep(0.03, 0.09, abs(across - 3.4))) * step(8.0, along);
      float flow = 0.55 + 0.45 * sin(along * 1.4 - uTime * 3.0);
      path += lane * flow * uPortals[i];
    }

    vec3 cyan = vec3(0.37, 0.88, 1.0);
    vec3 blue = vec3(0.24, 0.48, 1.0);
    float intensity = grid * (0.04 + 0.5 * wake * ripple) + halo + path * 0.9;
    gl_FragColor = vec4(mix(blue, cyan, wake) * intensity, 1.0);
  }
`

export function ResponsiveFloor({ reducedMotion }: { reducedMotion: boolean }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        uniforms: {
          uTime: { value: 0 },
          uVisitor: { value: new THREE.Vector2(0, 100) },
          uPortals: { value: [0, 0, 0, 0, 0, 0] },
          uPortalDir: {
            value: WING_ORDER.map((_, i) => new THREE.Vector2(Math.sin(wingAngle(i)), Math.cos(wingAngle(i)))),
          },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  useFrame((_, delta) => {
    const u = material.uniforms
    if (!reducedMotion) u.uTime.value += Math.min(delta, 0.05)
    u.uVisitor.value.set(presence.x, presence.z)
    for (let i = 0; i < 6; i++) u.uPortals.value[i] = presence.portals[i]
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.02} material={material} renderOrder={2} raycast={() => null}>
      <circleGeometry args={[ROTUNDA.radius - 1.2, 128]} />
    </mesh>
  )
}
