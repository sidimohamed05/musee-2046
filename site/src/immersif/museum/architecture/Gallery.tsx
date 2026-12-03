import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GALLERY, ROTUNDA } from '../config/layout'
import { PALETTE } from '../config/wings'
import { bakeWallWash, scaleUV } from '../materials/geometry'
import { createHaloTexture } from '../materials/textures'
import type { MuseumMaterials } from '../materials/useMuseumMaterials'
import { Inscription } from './Inscription'

interface GalleryProps {
  materials: MuseumMaterials
  fontsReady: boolean
  reducedMotion: boolean
}

const { width: GW, height: GH, startZ, endZ, gateZ } = GALLERY
const BAY = 3.6
const GATE_Y = 5.6
const GATE_R = 4.3

const gateVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
/* The Chrono Gate membrane: a calm echo of the time tunnel the visitor has just
   travelled through, its cyan cooling to warm white at the centre. */
const gateFragment = /* glsl */ `
  uniform float uTime;
  uniform float uEnergy;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float swirl = 0.5 + 0.5 * sin(a * 5.0 + r * 9.0 - uTime * 0.6);
    float rings = 0.5 + 0.5 * sin(r * 26.0 - uTime * 1.2);
    float edge = smoothstep(1.0, 0.82, r);
    float core = exp(-r * r * 3.2);
    vec3 cyan = vec3(0.56, 0.89, 0.94);
    vec3 warm = vec3(1.0, 0.93, 0.82);
    vec3 col = mix(cyan, warm, core);
    float intensity = (0.08 + 0.12 * swirl * rings + 0.55 * core) * edge * uEnergy;
    gl_FragColor = vec4(col * intensity, 1.0);
  }
`

export function Gallery({ materials, fontsReady, reducedMotion }: GalleryProps) {
  const length = endZ - startZ
  const midZ = (startZ + endZ) / 2

  const wallGeometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(length, GH, 24, 14)
    scaleUV(g, length / BAY, GH / BAY)
    bakeWallWash(g, { height: GH, yOffset: GH / 2, base: 0.22 })
    return g
  }, [length])

  const endWallGeometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(GW, GH, 6, 14)
    scaleUV(g, GW / BAY, GH / BAY)
    bakeWallWash(g, { height: GH, yOffset: GH / 2, base: 0.18 })
    return g
  }, [])

  /* Fins and ceiling light slots, both on the 3.6 m structural bay */
  const bays = useMemo(() => {
    const zs: number[] = []
    for (let z = startZ + BAY * 0.75; z < endZ - 1; z += BAY) zs.push(z)
    return zs
  }, [])

  const finRef = useRef<THREE.InstancedMesh>(null)
  const slotRef = useRef<THREE.InstancedMesh>(null)
  const haloRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const fins = finRef.current
    const slots = slotRef.current
    const halos = haloRef.current
    if (!fins || !slots || !halos) return
    const m = new THREE.Matrix4()
    bays.forEach((z, i) => {
      m.makeTranslation(-GW / 2 + 0.25, GH / 2, z)
      fins.setMatrixAt(i * 2, m)
      m.makeTranslation(GW / 2 - 0.25, GH / 2, z)
      fins.setMatrixAt(i * 2 + 1, m)
      m.makeTranslation(0, GH - 0.04, z + BAY / 2)
      slots.setMatrixAt(i, m)
      m.makeRotationX(Math.PI / 2).setPosition(0, GH - 0.02, z + BAY / 2)
      halos.setMatrixAt(i, m)
    })
    halos.instanceMatrix.needsUpdate = true
    halos.computeBoundingSphere()
    fins.instanceMatrix.needsUpdate = true
    slots.instanceMatrix.needsUpdate = true
    fins.computeBoundingSphere()
    slots.computeBoundingSphere()
  }, [bays])

  const gateMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: gateVertex,
        fragmentShader: gateFragment,
        uniforms: { uTime: { value: 0 }, uEnergy: { value: 1 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const haloMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: createHaloTexture(),
        color: new THREE.Color(0.55, 0.5, 0.44),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const signalMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.signal).multiplyScalar(1.8) }),
    [],
  )

  useFrame((_, delta) => {
    if (reducedMotion) return
    gateMaterial.uniforms.uTime.value += Math.min(delta, 0.05)
  })

  const rotundaInscriptionZ = ROTUNDA.radius - (14 * 14) / (8 * ROTUNDA.radius) - 0.15

  return (
    <group name="gallery">
      {/* Floor: honed stone slabs with a bronze line leading to the rotunda */}
      <mesh position={[0, -0.003, midZ - 0.75]} rotation-x={-Math.PI / 2} material={materials.galleryFloor} receiveShadow>
        <planeGeometry args={[GW, length + 1.5]} />
      </mesh>

      {/* Side walls */}
      <mesh geometry={wallGeometry} position={[-GW / 2, GH / 2, midZ]} rotation-y={Math.PI / 2} material={materials.wall} />
      <mesh geometry={wallGeometry} position={[GW / 2, GH / 2, midZ]} rotation-y={-Math.PI / 2} material={materials.wall} />
      <mesh geometry={endWallGeometry} position={[0, GH / 2, endZ]} rotation-y={Math.PI} material={materials.wall} />

      {/* Ceiling */}
      <mesh position={[0, GH, midZ]} rotation-x={Math.PI / 2} material={materials.ceiling}>
        <planeGeometry args={[GW, length]} />
      </mesh>

      <instancedMesh ref={finRef} args={[undefined, undefined, bays.length * 2]} material={materials.fin}>
        <boxGeometry args={[0.5, GH, 0.6]} />
      </instancedMesh>
      <instancedMesh ref={slotRef} args={[undefined, undefined, bays.length]} material={materials.warmLight}>
        <boxGeometry args={[GW - 1.4, 0.06, 0.28]} />
      </instancedMesh>
      <instancedMesh ref={haloRef} args={[undefined, undefined, bays.length]} material={haloMaterial} renderOrder={2}>
        <planeGeometry args={[GW - 0.2, 2.4]} />
      </instancedMesh>

      {/* Lintel framing the view into the rotunda */}
      <mesh position={[0, GH - 0.6, startZ + 0.7]} material={materials.fin}>
        <boxGeometry args={[GW, 1.2, 1.0]} />
      </mesh>
      <Inscription
        text="La Grande Rotonde"
        height={0.42}
        position={[0, GH - 0.6, startZ + 1.21]}
        fontsReady={fontsReady}
        finish="carved"
        label={{ size: 96, letterSpacing: 0.32 }}
      />

      {/* Gallery inscription in applied bronze letters */}
      <Inscription
        text="Chaque salle raconte comment l’humanité a transformé son monde"
        height={0.36}
        position={[-GW / 2 + 0.52, 8.4, midZ + 4]}
        rotation={[0, Math.PI / 2, 0]}
        fontsReady={fontsReady}
        finish="bronze"
        label={{ size: 96, letterSpacing: 0.24 }}
      />

      {/* Inscription over the gallery mouth, read from inside the rotunda */}
      <Inscription
        text="Musée du Futur · MMXLVI"
        height={0.62}
        position={[0, 15.4, rotundaInscriptionZ]}
        rotation={[0, Math.PI, 0]}
        fontsReady={fontsReady}
        finish="carved"
        label={{ size: 110, letterSpacing: 0.3 }}
      />

      {/* The Chrono Gate: where the time tunnel delivers visitors into 2046 */}
      <group position={[0, GATE_Y, gateZ]}>
        <mesh material={materials.bronze} castShadow>
          <torusGeometry args={[GATE_R, 0.22, 24, 160]} />
        </mesh>
        <mesh material={signalMaterial}>
          <torusGeometry args={[GATE_R - 0.3, 0.018, 8, 160]} />
        </mesh>
        <mesh material={gateMaterial} renderOrder={3}>
          <circleGeometry args={[GATE_R - 0.3, 96]} />
        </mesh>
      </group>
      <mesh position={[0, 0.006, gateZ]} rotation-x={-Math.PI / 2} material={materials.bronze}>
        <ringGeometry args={[2.9, 3.0, 96]} />
      </mesh>
    </group>
  )
}
