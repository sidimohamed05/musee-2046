import { useMemo } from 'react'
import * as THREE from 'three'
import {
  createCompositePanelTextures,
  createGalleryFloorTexture,
  createRotundaFloorTexture,
} from './textures'
import { PALETTE } from '../config/wings'

/**
 * Architectural material library. Textures are expensive to generate, so they
 * are cached at module level and shared by every part of the building.
 */
let panelTex: { map: THREE.Texture; emissive: THREE.Texture } | null = null
let galleryFloorTex: THREE.Texture | null = null
const floorTexBySize = new Map<string, THREE.Texture>()

function getRotundaFloor(size: number, fontsReady: boolean) {
  const key = `${size}-${fontsReady}`
  let tex = floorTexBySize.get(key)
  if (!tex) {
    tex = createRotundaFloorTexture(size)
    // Replace the fallback-font version once the real serif has loaded
    floorTexBySize.forEach((old) => old.dispose())
    floorTexBySize.clear()
    floorTexBySize.set(key, tex)
  }
  return tex
}

export interface MuseumMaterials {
  wall: THREE.MeshStandardMaterial
  fin: THREE.MeshStandardMaterial
  dome: THREE.MeshStandardMaterial
  rotundaFloor: THREE.MeshStandardMaterial
  galleryFloor: THREE.MeshStandardMaterial
  ceiling: THREE.MeshStandardMaterial
  bronze: THREE.MeshStandardMaterial
  darkBronze: THREE.MeshStandardMaterial
  stoneDark: THREE.MeshStandardMaterial
  warmLight: THREE.MeshBasicMaterial
  glass: THREE.MeshStandardMaterial
  balustrade: THREE.MeshStandardMaterial
}

export function useMuseumMaterials(options: {
  fontsReady: boolean
  floorSize: number
  reflective: boolean
}): MuseumMaterials {
  const { fontsReady, floorSize, reflective } = options

  const base = useMemo(() => {
    panelTex ??= createCompositePanelTextures(1024)
    galleryFloorTex ??= createGalleryFloorTexture(1024)

    // Graphite composite cladding with light-emitting seams
    const wall = new THREE.MeshStandardMaterial({
      map: panelTex.map,
      emissiveMap: panelTex.emissive,
      emissive: new THREE.Color('#7fd4ff'),
      emissiveIntensity: 0.55,
      color: '#ffffff',
      roughness: 0.55,
      metalness: 0.35,
      vertexColors: true,
      side: THREE.DoubleSide,
    })
    // Polished aluminium blades
    const fin = new THREE.MeshStandardMaterial({ color: '#56606c', roughness: 0.4, metalness: 0.9, envMapIntensity: 0.45 })
    // Dark smart glass: the lattice of light is drawn by an overlay shader
    const dome = new THREE.MeshStandardMaterial({
      color: '#10141b',
      roughness: 0.2,
      metalness: 0.6,
      vertexColors: true,
      side: THREE.BackSide,
    })
    const galleryFloor = new THREE.MeshStandardMaterial({
      map: galleryFloorTex,
      roughness: 0.45,
      metalness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
    const ceiling = new THREE.MeshStandardMaterial({
      map: panelTex.map,
      color: '#6d7480',
      roughness: 0.6,
      metalness: 0.4,
      side: THREE.DoubleSide,
    })
    // "bronze" is now satin titanium: the museum's precious metal
    const bronze = new THREE.MeshStandardMaterial({ color: PALETTE.bronze, metalness: 1, roughness: 0.26 })
    const darkBronze = new THREE.MeshStandardMaterial({ color: '#1a1f27', metalness: 0.85, roughness: 0.35 })
    const stoneDark = new THREE.MeshStandardMaterial({ color: '#0d1015', roughness: 0.22, metalness: 0.5 })
    // Values above 1 are picked up by the bloom pass as light sources.
    const warmLight = new THREE.MeshBasicMaterial({
      color: new THREE.Color(PALETTE.warmLight).multiplyScalar(1.5),
      toneMapped: true,
    })
    const glass = new THREE.MeshStandardMaterial({
      color: '#bfefff',
      emissive: '#5fd6ff',
      emissiveIntensity: 0.22,
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const balustrade = new THREE.MeshStandardMaterial({
      color: '#cfe6f5',
      metalness: 0.2,
      roughness: 0.08,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    return { wall, fin, dome, galleryFloor, ceiling, bronze, darkBronze, stoneDark, warmLight, glass, balustrade }
  }, [])

  const rotundaFloor = useMemo(() => {
    const map = getRotundaFloor(floorSize, fontsReady)
    return new THREE.MeshStandardMaterial({
      map,
      roughness: reflective ? 0.16 : 0.24,
      metalness: 0.3,
      transparent: reflective,
      opacity: reflective ? 0.86 : 1,
    })
  }, [floorSize, fontsReady, reflective])

  return useMemo(() => ({ ...base, rotundaFloor }), [base, rotundaFloor])
}
