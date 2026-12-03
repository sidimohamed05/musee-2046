import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GALLERY, SUN_SHAFT } from '../config/layout'
import { PALETTE } from '../config/wings'
import { LightPool, RigLight } from './LightRig'

/**
 * Museum lighting plan. Few real lights, chosen carefully:
 *  - daylight through the oculus (the key light, with shadows on capable GPUs)
 *  - a soft hemispheric fill standing in for light bouncing off concrete
 *  - warm gallery downlights
 *  - an uplight grazing the Helix from its plinth
 * Wall washes, coves and portal glows are baked or emissive (see materials).
 */
export function Lighting({ shadows }: { shadows: boolean }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const spotRef = useRef<THREE.SpotLight>(null)

  // Image-based reflections for bronze and polished stone
  const envMap = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const tex = pmrem.fromScene(room, 0.04).texture
    room.dispose()
    pmrem.dispose()
    return tex
  }, [gl])

  useEffect(() => {
    scene.environment = envMap
    scene.environmentIntensity = 0.22
    return () => {
      scene.environment = null
      envMap.dispose()
    }
  }, [scene, envMap])

  // The oculus light and almost everything it touches are static: refresh the
  // shadow map a few times per second instead of on every frame.
  const shadowFrame = useRef(0)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl])
  useFrame(() => {
    if (!shadows) return
    shadowFrame.current = (shadowFrame.current + 1) % 8
    if (shadowFrame.current === 0) gl.shadowMap.needsUpdate = true
  })

  const upTarget = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(0, 20, 0)
    return o
  }, [])

  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(...SUN_SHAFT.bottom)
    return o
  }, [])

  useLayoutEffect(() => {
    const spot = spotRef.current
    if (!spot) return
    spot.target = target
    spot.shadow.mapSize.set(1024, 1024)
    spot.shadow.bias = -0.0004
    spot.shadow.normalBias = 0.02
    spot.shadow.camera.near = 8
    spot.shadow.camera.far = 50
  }, [target])

  return (
    <>
      <hemisphereLight args={['#cfdcf2', '#0a0d12', 0.3]} />
      <primitive object={target} />
      <primitive object={upTarget} />
      <spotLight
        ref={spotRef}
        position={SUN_SHAFT.top}
        color={PALETTE.daylight}
        intensity={3.8}
        decay={0}
        distance={0}
        angle={0.155}
        penumbra={0.55}
        castShadow={shadows}
      />
      {/* Broad, dim daylight bounce so the drum never falls to black */}
      <pointLight position={[0, 24, 0]} color="#dfe9ff" intensity={1.2} decay={0} distance={0} />

      {/* Helix uplight concealed in the plinth: grazes the plates, not the stone */}
      <spotLight
        position={[0, 0.46, 0]}
        target={upTarget}
        color={PALETTE.warmLight}
        intensity={26}
        decay={1.1}
        distance={24}
        angle={0.42}
        penumbra={0.8}
      />

      {/* The only real point lights besides the dome bounce: a fixed pool */}
      <LightPool />

      {/* Gallery downlights */}
      <RigLight position={[0, GALLERY.height - 2.5, GALLERY.startZ + 10]} color="#dbe8ff" intensity={15} decay={1.6} distance={26} />
      <RigLight position={[0, GALLERY.height - 2.5, GALLERY.gateZ - 7]} color="#dbe8ff" intensity={12} decay={1.6} distance={24} />
      {/* Cool spill from the Chrono Gate, fading as visitors walk away from it */}
      <RigLight position={[0, 5.6, GALLERY.gateZ - 1.5]} color={PALETTE.signal} intensity={10} decay={2} distance={16} />
    </>
  )
}
