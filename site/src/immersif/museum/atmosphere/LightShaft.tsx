import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SUN_SHAFT } from '../config/layout'

const vertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewW = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragment = /* glsl */ `
  uniform float uTime;
  uniform float uStrength;
  uniform vec3 uColor;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying vec2 vUv;
  void main() {
    // Brightest where we look through the most air: the shaft's core.
    float facing = abs(dot(normalize(vNormalW), normalize(vViewW)));
    float body = pow(facing, 1.8);
    float h = vUv.y;
    float fade = smoothstep(0.0, 0.18, h) * (1.0 - 0.45 * smoothstep(0.85, 1.0, h));
    float streaks = 0.78 + 0.22 * sin(vUv.x * 43.98 + sin(vUv.x * 12.57 + uTime * 0.07) * 2.0);
    float a = uStrength * body * fade * streaks;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`

/**
 * A volumetric-looking shaft of daylight from the oculus, rendered as a
 * single additive cone. Cheap, and convincing with the dust motes in it.
 */
export function LightShaft({ reducedMotion, strength = 0.1 }: { reducedMotion: boolean; strength?: number }) {
  const { geometry, position, quaternion } = useMemo(() => {
    const top = new THREE.Vector3(...SUN_SHAFT.top)
    const bottom = new THREE.Vector3(...SUN_SHAFT.bottom)
    const dir = top.clone().sub(bottom)
    const length = dir.length()
    const g = new THREE.CylinderGeometry(SUN_SHAFT.topRadius, SUN_SHAFT.bottomRadius, length, 64, 1, true)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    return { geometry: g, position: top.clone().add(bottom).multiplyScalar(0.5), quaternion: q }
  }, [])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uStrength: { value: strength },
          uColor: { value: new THREE.Color('#dcecff') },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [strength],
  )

  useFrame((_, delta) => {
    if (!reducedMotion) material.uniforms.uTime.value += Math.min(delta, 0.05)
  })

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      quaternion={quaternion}
      renderOrder={6}
      frustumCulled={false}
    />
  )
}
