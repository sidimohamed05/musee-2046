import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { ROTUNDA } from '../config/layout'

interface ReflectiveFloorProps {
  material: THREE.Material
  reflections: boolean
}

/**
 * Polished stone floor of the rotunda. On capable hardware a half-resolution
 * planar mirror sits just beneath a semi-transparent stone layer, giving the
 * soft, dimmed reflections of honed stone. Elsewhere the stone is opaque.
 */
export function ReflectiveFloor({ material, reflections }: ReflectiveFloorProps) {
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  const floorGeometry = useMemo(() => new THREE.CircleGeometry(ROTUNDA.radius, 160), [])

  const mirror = useMemo(() => {
    if (!reflections) return null
    const reflector = new Reflector(new THREE.CircleGeometry(ROTUNDA.radius, 96), {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: new THREE.Color('#6d6a66'),
    })
    reflector.rotation.x = -Math.PI / 2
    reflector.position.y = -0.002
    return reflector
  }, [reflections])

  useEffect(() => {
    if (!mirror) return
    const target = mirror.getRenderTarget()
    // Half resolution keeps the second scene pass affordable
    target.setSize(Math.round((size.width * dpr) / 2), Math.round((size.height * dpr) / 2))
  }, [mirror, size.width, size.height, dpr])

  useEffect(() => {
    return () => {
      mirror?.dispose()
    }
  }, [mirror])

  return (
    <>
      {mirror && <primitive object={mirror} />}
      <mesh
        geometry={floorGeometry}
        material={material}
        rotation-x={-Math.PI / 2}
        position-y={reflections ? 0.004 : 0}
        receiveShadow
      />
    </>
  )
}
