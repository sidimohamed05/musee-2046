import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createLabelTexture, type LabelOptions } from '../materials/textures'

type Vec3 = [number, number, number]

interface InscriptionProps {
  text: string
  /** Height of the plane in metres; width follows the text's aspect ratio. */
  height: number
  position?: Vec3
  rotation?: Vec3
  fontsReady: boolean
  /**
   * 'carved': etched into the surface and lit from within; 'bronze': applied
   * satin-metal letters; 'light': luminous; 'ink': dark lettering for pale surfaces.
   */
  finish?: 'carved' | 'bronze' | 'light' | 'ink'
  label?: LabelOptions
  opacity?: number
}

/**
 * Architectural lettering drawn to a canvas texture and set on a plane.
 * Using lit materials means carved and bronze letters respond to the
 * museum's light like the surfaces they sit on.
 */
export function Inscription({
  text,
  height,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  fontsReady,
  finish = 'carved',
  label,
  opacity = 1,
}: InscriptionProps) {
  const { texture, aspect } = useMemo(
    () =>
      createLabelTexture(text, {
        carved: finish === 'carved',
        color: finish === 'bronze' ? '#dfe6ee' : finish === 'light' ? '#eef8ff' : finish === 'ink' ? '#1b2430' : undefined,
        ...label,
      }),
    // fontsReady triggers a redraw once the display serif has loaded
    [text, finish, fontsReady, label?.size, label?.letterSpacing, label?.weight],
  )

  const material = useMemo(() => {
    if (finish === 'light') {
      return new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        depthWrite: false,
        color: new THREE.Color(1.4, 1.55, 1.7),
      })
    }
    return new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      opacity,
      depthWrite: false,
      roughness: finish === 'bronze' ? 0.3 : 0.9,
      metalness: finish === 'bronze' ? 0.8 : 0,
      emissiveMap: finish === 'carved' ? texture : null,
      emissive: new THREE.Color(finish === 'carved' ? '#7fcfff' : '#000000'),
      emissiveIntensity: finish === 'carved' ? 0.45 : 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  }, [texture, finish, opacity])

  useEffect(
    () => () => {
      texture.dispose()
      material.dispose()
    },
    [texture, material],
  )

  return (
    <mesh position={position} rotation={rotation} material={material}>
      <planeGeometry args={[height * aspect, height]} />
    </mesh>
  )
}
