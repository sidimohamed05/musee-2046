import { RigLight } from '../scene/LightRig'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { RoomId } from '../../../contenu/donnees/types'
import { ROTUNDA, hallCentreV, wingIndex } from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { clickable } from '../state/clickable'
import { presence } from '../state/interaction'
import { heartbeat } from './medicine/heartbeat'
import { TheCell } from './medicine/TheCell'
import { CENTRE_HEIGHT } from './slots'

/**
 * The central installation of each wing. These are artistic interpretations
 * that give each hall its focal point; the factual content lives in the
 * period alcoves and in the installation's placard.
 */

const R = ROTUNDA.radius

interface Props {
  roomId: RoomId
  reducedMotion: boolean
}

/** 0..1 how close the visitor is to this wing's centre (0 when elsewhere). */
function closeness(roomId: RoomId) {
  return presence.roomIndex === wingIndex(roomId) ? presence.centre : 0
}
function hovered(roomId: RoomId) {
  return presence.hovered === `centre-${roomId}` ? 1 : 0
}

function HitArea({ roomId, radius, y }: { roomId: RoomId; radius: number; y: number }) {
  return (
    <mesh position-y={y} {...clickable({ kind: 'centre', roomId }, `centre-${roomId}`)}>
      <sphereGeometry args={[radius, 16, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  )
}

function Plinth({ radius, color, height = 0.3 }: { radius: number; color: string; height?: number }) {
  return (
    <group>
      <mesh position-y={height / 2} receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.15, height, 96]} />
        <meshStandardMaterial color="#141921" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position-y={height + 0.005} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius - 0.12, radius - 0.07, 128]} />
        <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.6)} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ---------------------------- I · The Cell ------------------------------- */

const waterVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform float uBeat;
  uniform float uBeatAge;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float ring = exp(-pow((r - uBeatAge * 0.75) * 9.0, 2.0)) * (1.0 - smoothstep(0.0, 1.3, uBeatAge));
    float ripples = 0.5 + 0.5 * sin(r * 34.0 - uTime * 1.1 + sin(p.x * 5.0 + uTime * 0.3));
    vec3 deep = vec3(0.02, 0.04, 0.05);
    vec3 glow = vec3(0.45, 0.9, 0.85);
    float reflection = exp(-r * r * 5.0) * (0.55 + 0.2 * ripples);
    vec3 c = deep + glow * (reflection * 0.9 + ring * 0.6 + ripples * 0.025) + glow * uBeat * 0.05;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function CellPool({ roomId, reducedMotion }: Props) {
  const poolRadius = ROOM_SPECS[roomId].centreRadius - 0.9
  const water = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: waterVertex,
        fragmentShader: waterFragment,
        uniforms: { uTime: { value: 0 }, uBeat: { value: 0 }, uBeatAge: { value: 5 } },
      }),
    [],
  )
  useEffect(() => () => water.dispose(), [water])
  const rim = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(poolRadius, 0),
          new THREE.Vector2(poolRadius + 0.35, 0),
          new THREE.Vector2(poolRadius + 0.35, 0.34),
          new THREE.Vector2(poolRadius, 0.34),
        ],
        128,
      ),
    [poolRadius],
  )
  const lastBeat = useRef(0)
  useFrame((_, delta) => {
    if (reducedMotion) return
    const now = performance.now()
    water.uniforms.uTime.value += Math.min(delta, 0.05)
    const beat = heartbeat(now)
    water.uniforms.uBeat.value = beat
    if (beat > 0.95 && now - lastBeat.current > 600) lastBeat.current = now
    water.uniforms.uBeatAge.value = (now - lastBeat.current) / 1000
  })
  const y = CENTRE_HEIGHT[roomId]
  return (
    <group>
      <mesh geometry={rim}>
        <meshStandardMaterial color="#c7ccd4" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position-y={0.22} rotation-x={-Math.PI / 2} material={water}>
        <circleGeometry args={[poolRadius, 96]} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        const top = 17
        const bottom = y + 1.4
        return (
          <mesh key={i} position={[Math.sin(a) * 1.5, (top + bottom) / 2, Math.cos(a) * 1.5]}>
            <cylinderGeometry args={[0.012, 0.012, top - bottom, 6]} />
            <meshStandardMaterial color="#c7ccd4" metalness={0.9} roughness={0.3} />
          </mesh>
        )
      })}
      <TheCell position={[0, y, 0]} radius={2.3} reducedMotion={reducedMotion} />
    </group>
  )
}

/* ------------------------- II · Neural network --------------------------- */

function NeuralNetwork({ roomId, reducedMotion }: Props) {
  const spec = ROOM_SPECS[roomId]
  const y = CENTRE_HEIGHT[roomId]
  const { nodes, edges } = useMemo(() => {
    // Layered network: 5 layers of nodes arranged on rings, fully connected between neighbours (sparse)
    const layers = [6, 10, 14, 10, 6]
    const nodes: THREE.Vector3[] = []
    const layerStart: number[] = []
    layers.forEach((n, li) => {
      layerStart.push(nodes.length)
      const yy = (li - 2) * 1.15
      const r = 0.6 + Math.sin(((li + 0.5) / layers.length) * Math.PI) * 2.4
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + li * 0.4
        nodes.push(new THREE.Vector3(Math.cos(a) * r, yy, Math.sin(a) * r))
      }
    })
    const edges: [number, number][] = []
    for (let li = 0; li < layers.length - 1; li++) {
      for (let i = 0; i < layers[li]; i++) {
        for (let j = 0; j < layers[li + 1]; j++) {
          if ((i * 7 + j * 3 + li) % 3 === 0) edges.push([layerStart[li] + i, layerStart[li + 1] + j])
        }
      }
    }
    return { nodes, edges }
  }, [])

  const lineGeometry = useMemo(() => {
    const pos = new Float32Array(edges.length * 6)
    const phase = new Float32Array(edges.length * 2)
    edges.forEach(([a, b], i) => {
      pos.set([nodes[a].x, nodes[a].y, nodes[a].z, nodes[b].x, nodes[b].y, nodes[b].z], i * 6)
      phase.set([0, 1], i * 2)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aT', new THREE.BufferAttribute(phase, 1))
    const seeds = new Float32Array(edges.length * 2)
    edges.forEach((_, i) => seeds.set([i * 0.37, i * 0.37], i * 2))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    return g
  }, [nodes, edges])

  const lineMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          attribute float aT; attribute float aSeed; varying float vT; varying float vSeed; varying float vY;
          void main() { vT = aT; vSeed = aSeed; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uColor; uniform vec3 uPulse; uniform float uActive;
          varying float vT; varying float vSeed; varying float vY;
          void main() {
            // Signals flow upward through the layers: input → output
            float wave = fract(uTime * 0.35 + vSeed * 0.13 - (vY + 2.3) * 0.12);
            float pulse = smoothstep(0.08, 0.0, abs(vT - wave)) * (0.6 + uActive);
            vec3 c = uColor * (0.18 + uActive * 0.12) + uPulse * pulse * 1.6;
            gl_FragColor = vec4(c, 1.0);
          }
        `,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(spec.accent) },
          uPulse: { value: new THREE.Color('#bff3ff') },
          uActive: { value: 0 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [spec.accent],
  )
  const nodeRef = useRef<THREE.InstancedMesh>(null)
  const nodeMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#dfe8f5', emissive: new THREE.Color(spec.accent), emissiveIntensity: 1.2, metalness: 0.4, roughness: 0.2 }),
    [spec.accent],
  )
  useLayoutEffect(() => {
    const mesh = nodeRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    nodes.forEach((n, i) => mesh.setMatrixAt(i, m.makeTranslation(n.x, n.y, n.z)))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [nodes])
  const group = useRef<THREE.Group>(null)
  useFrame((state, d) => {
    const c = closeness(roomId)
    const h = hovered(roomId)
    lineMaterial.uniforms.uActive.value = THREE.MathUtils.lerp(lineMaterial.uniforms.uActive.value, Math.max(c, h), 0.08)
    if (reducedMotion) return
    lineMaterial.uniforms.uTime.value = state.clock.elapsedTime
    if (group.current) group.current.rotation.y += Math.min(d, 0.05) * 0.06
    nodeMaterial.emissiveIntensity = 0.9 + Math.sin(state.clock.elapsedTime * 2) * 0.2 + c * 0.6
  })
  return (
    <group>
      <Plinth radius={3.4} color={spec.accent} />
      <group ref={group} position-y={y}>
        <lineSegments geometry={lineGeometry} material={lineMaterial} />
        <instancedMesh ref={nodeRef} args={[undefined, nodeMaterial, nodes.length]}>
          <icosahedronGeometry args={[0.09, 1]} />
        </instancedMesh>
      </group>
      <HitArea roomId={roomId} radius={3.2} y={y} />
      <RigLight position-y={y} color={spec.accent} intensity={5} distance={14} decay={1.8} wing={wingIndex(roomId)} />
    </group>
  )
}

/* --------------------------- III · Living Earth -------------------------- */

const earthVertex = /* glsl */ `
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vP = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vView = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const earthFragment = /* glsl */ `
  uniform float uTime; uniform float uActive;
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  void main() {
    vec3 n = normalize(vP);
    float land = smoothstep(0.5, 0.54, fbm(n * 2.2 + 3.0));
    float lat = abs(n.y);
    vec3 ocean = vec3(0.03, 0.14, 0.26);
    vec3 green = mix(vec3(0.12, 0.38, 0.16), vec3(0.55, 0.5, 0.3), smoothstep(0.1, 0.45, lat) * fbm(n * 6.0));
    vec3 ice = vec3(0.9, 0.95, 1.0);
    vec3 c = mix(ocean, green, land);
    c = mix(c, ice, smoothstep(0.78, 0.86, lat));
    // Clouds drift slowly
    float clouds = smoothstep(0.55, 0.78, fbm(n * 3.0 + vec3(uTime * 0.02, 0.0, 0.0)));
    c = mix(c, vec3(0.95), clouds * 0.6);
    float light = 0.35 + 0.65 * max(dot(vN, normalize(vec3(0.6, 0.5, 0.4))), 0.0);
    c *= light;
    // Thin blue atmosphere
    float rim = pow(1.0 - max(dot(vN, vView), 0.0), 3.0);
    c += vec3(0.35, 0.7, 1.0) * rim * (0.8 + uActive * 0.6);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function LivingEarth({ roomId, reducedMotion }: Props) {
  const spec = ROOM_SPECS[roomId]
  const y = CENTRE_HEIGHT[roomId]
  const earth = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: earthVertex, fragmentShader: earthFragment, uniforms: { uTime: { value: 0 }, uActive: { value: 0 } } }),
    [],
  )
  const globe = useRef<THREE.Mesh>(null)
  // Rings of planted canopy around the plinth: small instanced trees
  const treesRef = useRef<THREE.InstancedMesh>(null)
  const trees = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => {
        const a = i * 2.399
        const r = 2.6 + ((i * 37) % 100) / 100 * 1.3
        return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.5 + ((i * 53) % 100) / 100 * 0.6 }
      }),
    [],
  )
  useLayoutEffect(() => {
    const mesh = treesRef.current
    if (!mesh) return
    const o = new THREE.Object3D()
    trees.forEach((t, i) => {
      o.position.set(t.x, 0.3 + t.s * 0.5, t.z)
      o.scale.set(t.s, t.s * 1.4, t.s)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [trees])
  // Orbiting observation satellites (environment is watched from orbit)
  const sats = useRef<THREE.Group>(null)
  useFrame((state, d) => {
    earth.uniforms.uActive.value = THREE.MathUtils.lerp(earth.uniforms.uActive.value, Math.max(closeness(roomId), hovered(roomId)), 0.08)
    if (reducedMotion) return
    earth.uniforms.uTime.value = state.clock.elapsedTime
    if (globe.current) globe.current.rotation.y += Math.min(d, 0.05) * 0.05
    if (sats.current) sats.current.rotation.y -= Math.min(d, 0.05) * 0.25
  })
  return (
    <group>
      <Plinth radius={4.2} color={spec.accent} height={0.3} />
      <mesh position-y={0.31} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[2.3, 4.0, 96]} />
        <meshStandardMaterial color="#1d2a18" roughness={0.95} />
      </mesh>
      <instancedMesh ref={treesRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[0.35, 1, 7]} />
        <meshStandardMaterial color="#2f6b3a" roughness={0.8} emissive="#0e2a12" emissiveIntensity={0.4} />
      </instancedMesh>
      <mesh ref={globe} position-y={y} material={earth}>
        <sphereGeometry args={[2.1, 96, 64]} />
      </mesh>
      <group ref={sats} position-y={y} rotation-x={0.4}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos((i / 3) * Math.PI * 2) * 3, 0, Math.sin((i / 3) * Math.PI * 2) * 3]}>
            <boxGeometry args={[0.14, 0.06, 0.32]} />
            <meshStandardMaterial color="#e6ecf2" metalness={0.9} roughness={0.2} emissive="#6ee08f" emissiveIntensity={0.4} />
          </mesh>
        ))}
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[3, 0.006, 4, 128]} />
          <meshBasicMaterial color="#9ff5bb" transparent opacity={0.4} />
        </mesh>
      </group>
      <HitArea roomId={roomId} radius={2.6} y={y} />
    </group>
  )
}

/* ------------------------------ IV · Orrery ------------------------------ */

const PLANETS = [
  { r: 1.0, size: 0.09, color: '#b9b2a6', speed: 1.6 },
  { r: 1.45, size: 0.14, color: '#e8cf9c', speed: 1.2 },
  { r: 1.95, size: 0.15, color: '#5b8fd6', speed: 1.0 },
  { r: 2.45, size: 0.11, color: '#d0704a', speed: 0.8 },
  { r: 3.3, size: 0.36, color: '#d8b48a', speed: 0.45 },
  { r: 4.1, size: 0.3, color: '#e7d3a1', speed: 0.34, ring: true },
  { r: 4.8, size: 0.2, color: '#9fdbe2', speed: 0.25 },
  { r: 5.4, size: 0.2, color: '#5d7de0', speed: 0.2 },
]

function Orrery({ roomId, reducedMotion }: Props) {
  const spec = ROOM_SPECS[roomId]
  const y = CENTRE_HEIGHT[roomId]
  const arms = useRef<(THREE.Group | null)[]>([])
  const sun = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd79a').multiplyScalar(2.2), toneMapped: false }),
    [],
  )
  const orbitMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#b6a6ff', transparent: true, opacity: 0.28 }), [])
  useFrame((state) => {
    const c = Math.max(closeness(roomId), hovered(roomId))
    orbitMat.opacity = 0.22 + c * 0.35
    if (reducedMotion) return
    const t = state.clock.elapsedTime * 0.12
    arms.current.forEach((g, i) => {
      if (g) g.rotation.y = t * PLANETS[i].speed + i * 1.7
    })
  })
  return (
    <group>
      <Plinth radius={1.4} color={spec.accent} height={0.6} />
      <mesh position-y={(y + 0.6) / 2}>
        <cylinderGeometry args={[0.06, 0.1, y - 0.6, 12]} />
        <meshStandardMaterial color="#c7ccd4" metalness={0.95} roughness={0.2} />
      </mesh>
      <group position-y={y} rotation-x={0.12}>
        <mesh material={sun}>
          <sphereGeometry args={[0.45, 48, 32]} />
        </mesh>
        <RigLight color="#ffe2b0" intensity={8} distance={16} decay={1.6} wing={wingIndex(roomId)} />
        {PLANETS.map((p, i) => (
          <group key={i}>
            <mesh rotation-x={Math.PI / 2} material={orbitMat}>
              <torusGeometry args={[p.r, 0.008, 4, 160]} />
            </mesh>
            <group ref={(g) => (arms.current[i] = g)}>
              <mesh position-x={p.r / 2}>
                <boxGeometry args={[p.r, 0.012, 0.012]} />
                <meshStandardMaterial color="#8a93a0" metalness={0.9} roughness={0.3} />
              </mesh>
              <mesh position-x={p.r}>
                <sphereGeometry args={[p.size, 32, 24]} />
                <meshStandardMaterial color={p.color} roughness={0.6} metalness={0.1} />
              </mesh>
              {p.ring && (
                <mesh position-x={p.r} rotation-x={Math.PI / 2.4}>
                  <ringGeometry args={[p.size * 1.35, p.size * 2.1, 48]} />
                  <meshStandardMaterial color="#e7d3a1" side={THREE.DoubleSide} transparent opacity={0.7} />
                </mesh>
              )}
            </group>
          </group>
        ))}
      </group>
      <HitArea roomId={roomId} radius={2.2} y={y} />
    </group>
  )
}

/* ------------------------- V · Knowledge cloud --------------------------- */

function KnowledgeCloud({ roomId, reducedMotion }: Props) {
  const spec = ROOM_SPECS[roomId]
  const y = CENTRE_HEIGHT[roomId]
  // Hundreds of small floating "pages" orbiting a common centre: shared knowledge
  const count = 260
  const ref = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
        const th = i * 2.399963
        return { phi, th, r: 1.6 + ((i * 29) % 100) / 100 * 1.4, spin: 0.2 + ((i * 13) % 10) / 30 }
      }),
    [],
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f4ece2',
        emissive: new THREE.Color(spec.accent),
        emissiveIntensity: 0.45,
        roughness: 0.5,
        side: THREE.DoubleSide,
      }),
    [spec.accent],
  )
  const place = (t: number, open: number) => {
    const mesh = ref.current
    if (!mesh) return
    seeds.forEach((s, i) => {
      const th = s.th + t * s.spin * 0.3
      const r = s.r * (1 + open * 0.25)
      tmp.position.set(Math.sin(s.phi) * Math.cos(th) * r, Math.cos(s.phi) * r * 0.75, Math.sin(s.phi) * Math.sin(th) * r)
      tmp.lookAt(0, tmp.position.y, 0)
      tmp.rotateZ(Math.sin(t * 0.5 + i) * 0.2)
      tmp.updateMatrix()
      mesh.setMatrixAt(i, tmp.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => {
    place(0, 0)
    ref.current?.computeBoundingSphere()
  })
  useFrame((state) => {
    const c = Math.max(closeness(roomId), hovered(roomId))
    material.emissiveIntensity = 0.4 + c * 0.5
    if (!reducedMotion) place(state.clock.elapsedTime, c)
  })
  return (
    <group>
      <Plinth radius={3} color={spec.accent} />
      {/* Concentric tiers like a small amphitheatre (the agora) */}
      {[2.4, 1.6].map((r, i) => (
        <mesh key={r} position-y={0.3 + (i + 1) * 0.18}>
          <cylinderGeometry args={[r, r + 0.1, 0.18, 64]} />
          <meshStandardMaterial color="#2a2420" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
      <group position-y={y}>
        <instancedMesh ref={ref} args={[undefined, material, count]} frustumCulled={false}>
          <planeGeometry args={[0.2, 0.27]} />
        </instancedMesh>
        <mesh>
          <icosahedronGeometry args={[0.55, 3]} />
          <meshStandardMaterial color="#fff2e0" emissive={spec.accent} emissiveIntensity={1.4} roughness={0.3} />
        </mesh>
        <RigLight color={spec.accent} intensity={6} distance={13} decay={1.8} wing={wingIndex(roomId)} />
      </group>
      <HitArea roomId={roomId} radius={3} y={y} />
    </group>
  )
}

/* --------------------------- VI · Solar city ----------------------------- */

function SolarCity({ roomId, reducedMotion }: Props) {
  const y = CENTRE_HEIGHT[roomId]
  // A model city on a disc: towers, wind turbines, solar fields; above it,
  // a speculative fusion ring (clearly a future vision).
  const towers = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const a = i * 2.399
        const r = 0.6 + Math.sqrt(i / 46) * 3.2
        const h = 0.25 + (((i * 61) % 100) / 100) * (1.4 - r * 0.25)
        return { x: Math.cos(a) * r, z: Math.sin(a) * r, h: Math.max(0.15, h) }
      }),
    [],
  )
  const towerRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = towerRef.current
    if (!mesh) return
    const o = new THREE.Object3D()
    towers.forEach((t, i) => {
      o.position.set(t.x, 0.9 + t.h / 2, t.z)
      o.scale.set(1, t.h, 1)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [towers])
  const rotors = useRef<(THREE.Group | null)[]>([])
  const ring = useRef<THREE.Group>(null)
  const plasma = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb46b').multiplyScalar(1.8), transparent: true, opacity: 0.85, toneMapped: false }),
    [],
  )
  useFrame((state, d) => {
    const c = Math.max(closeness(roomId), hovered(roomId))
    plasma.opacity = 0.6 + c * 0.4
    if (reducedMotion) return
    const dt = Math.min(d, 0.05)
    rotors.current.forEach((r) => r && (r.rotation.z += dt * 2.2))
    if (ring.current) ring.current.rotation.z += dt * 0.4
    plasma.color.setRGB(1.8, 1.1 + Math.sin(state.clock.elapsedTime * 3) * 0.15, 0.6)
  })
  return (
    <group>
      <mesh position-y={0.45}>
        <cylinderGeometry args={[4.2, 4.4, 0.9, 96]} />
        <meshStandardMaterial color="#141921" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position-y={0.905} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[4.1, 96]} />
        <meshStandardMaterial color="#1d2531" roughness={0.6} metalness={0.4} emissive="#3d2a10" emissiveIntensity={0.3} />
      </mesh>
      <instancedMesh ref={towerRef} args={[undefined, undefined, towers.length]}>
        <boxGeometry args={[0.22, 1, 0.22]} />
        <meshStandardMaterial color="#d9dee6" metalness={0.5} roughness={0.25} emissive="#ffd75e" emissiveIntensity={0.15} />
      </instancedMesh>
      {/* Solar fields */}
      {[0.4, 2.2, 4.0].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 3.3, 0.93, Math.sin(a) * 3.3]} rotation={[-Math.PI / 2 + 0.3, 0, a]}>
          <planeGeometry args={[1.1, 0.7]} />
          <meshStandardMaterial color="#13224a" metalness={0.8} roughness={0.2} emissive="#1d3a8a" emissiveIntensity={0.3} />
        </mesh>
      ))}
      {/* Wind turbines */}
      {[1.2, 3.1, 5.2].map((a, i) => (
        <group key={i} position={[Math.cos(a) * 3.7, 0.9, Math.sin(a) * 3.7]} rotation-y={-a}>
          <mesh position-y={0.6}>
            <cylinderGeometry args={[0.02, 0.03, 1.2, 8]} />
            <meshStandardMaterial color="#eef2f6" />
          </mesh>
          <group position-y={1.2} ref={(g) => (rotors.current[i] = g)}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} rotation-z={(k * Math.PI * 2) / 3} position-z={0.03}>
                <boxGeometry args={[0.03, 0.6, 0.01]} />
                <meshStandardMaterial color="#eef2f6" />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      {/* Speculative fusion ring floating above the city */}
      <group position-y={y + 1.5} rotation-x={Math.PI / 2} ref={ring}>
        <mesh>
          <torusGeometry args={[1.6, 0.22, 24, 96]} />
          <meshStandardMaterial color="#c7ccd4" metalness={0.95} roughness={0.2} transparent opacity={0.55} />
        </mesh>
        <mesh material={plasma}>
          <torusGeometry args={[1.6, 0.1, 16, 96]} />
        </mesh>
      </group>
      <RigLight position-y={y + 1.5} color="#ffc27a" intensity={6} distance={14} decay={1.8} wing={wingIndex(roomId)} />
      <HitArea roomId={roomId} radius={3.6} y={y} />
    </group>
  )
}

export function Centrepiece(props: Props) {
  const cz = R + hallCentreV(props.roomId)
  const inner = (() => {
    switch (props.roomId) {
      case 'medicine':
        return <CellPool {...props} />
      case 'technology':
        return <NeuralNetwork {...props} />
      case 'environment':
        return <LivingEarth {...props} />
      case 'space':
        return <Orrery {...props} />
      case 'society':
        return <KnowledgeCloud {...props} />
      case 'energy':
        return <SolarCity {...props} />
    }
  })()
  return <group position={[0, 0, cz]}>{inner}</group>
}
