import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GALLERY, ROTUNDA, SUN_SHAFT } from '../config/layout'

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform vec3 uShaftTop;
  uniform vec3 uShaftBottom;
  uniform float uShaftTopR;
  uniform float uShaftBottomR;
  attribute float aSeed;
  varying float vBright;
  void main() {
    vec3 p = position;
    float s = aSeed * 6.2831;
    // Slow, unhurried drift — air moving in a large still room
    p.x += sin(uTime * (0.05 + aSeed * 0.04) + s) * 0.7;
    p.z += cos(uTime * (0.04 + aSeed * 0.05) + s * 1.7) * 0.7;
    p.y += sin(uTime * (0.03 + aSeed * 0.02) + s * 2.3) * 0.5;

    // Motes inside the daylight shaft glitter; elsewhere they barely show
    vec3 axis = uShaftTop - uShaftBottom;
    float t = clamp(dot(p - uShaftBottom, axis) / dot(axis, axis), 0.0, 1.0);
    vec3 closest = uShaftBottom + axis * t;
    float r = mix(uShaftBottomR, uShaftTopR, t);
    float inside = 1.0 - smoothstep(r * 0.55, r * 1.05, distance(p, closest));
    float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aSeed) + s * 3.0);
    vBright = (0.07 + 1.1 * inside) * twinkle;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * uPixelRatio * (0.55 + aSeed * 0.9) * (18.0 / max(1.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vBright;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor * a * vBright, 1.0);
  }
`

/**
 * Airborne dust drifting through the rotunda and gallery. All motion happens
 * in the vertex shader, so thousands of motes cost almost nothing on the CPU.
 */
export function DustMotes({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const dpr = useThree((s) => s.viewport.dpr)

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    let seed = 1234567
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < count; i++) {
      if (i < count * 0.85) {
        const r = Math.sqrt(rand()) * (ROTUNDA.radius - 2)
        const a = rand() * Math.PI * 2
        positions[i * 3] = Math.sin(a) * r
        positions[i * 3 + 1] = 0.4 + rand() * 24
        positions[i * 3 + 2] = Math.cos(a) * r
      } else {
        positions[i * 3] = (rand() - 0.5) * (GALLERY.width - 1.5)
        positions[i * 3 + 1] = 0.4 + rand() * (GALLERY.height - 1)
        positions[i * 3 + 2] = GALLERY.startZ + rand() * (GALLERY.gateZ - GALLERY.startZ)
      }
      seeds[i] = rand()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    return g
  }, [count])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: 2.6 },
          uColor: { value: new THREE.Color('#cfe8ff') },
          uShaftTop: { value: new THREE.Vector3(...SUN_SHAFT.top) },
          uShaftBottom: { value: new THREE.Vector3(...SUN_SHAFT.bottom) },
          uShaftTopR: { value: SUN_SHAFT.topRadius },
          uShaftBottomR: { value: SUN_SHAFT.bottomRadius },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => {
    material.uniforms.uPixelRatio.value = dpr
  }, [dpr, material])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    if (!reducedMotion) material.uniforms.uTime.value += Math.min(delta, 0.05)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={7} />
}
