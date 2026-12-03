import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

/* Final grade: a whisper of film grain and a gentle warm lift in the shadows,
   applied after tone mapping so it behaves like a photographic print. */
const FinishShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uGrain: { value: 0.035 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    varying vec2 vUv;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float n = hash(vUv * 1000.0 + fract(uTime) * 61.0) - 0.5;
      c.rgb += n * uGrain;
      // Warm toe: lift the darkest values toward umber rather than grey
      c.rgb += vec3(0.012, 0.008, 0.004) * (1.0 - smoothstep(0.0, 0.25, dot(c.rgb, vec3(0.333))));
      gl_FragColor = c;
    }
  `,
}

/**
 * The composer's scene render target, when post-processing is on. Materials
 * rendered into a render target use a different shader variant (no tone
 * mapping, linear output): the warm-up compiles against it so that the first
 * visible frame does not recompile everything.
 */
export const postTarget: { current: THREE.WebGLRenderTarget | null } = { current: null }

interface PostProcessingProps {
  msaa: number
  reducedMotion: boolean
}

/**
 * Post-processing chain built on three's own EffectComposer (no extra
 * dependency): scene → bloom → tone mapping / sRGB → finish grade.
 * Taking over rendering with a positive useFrame priority disables R3F's
 * default render.
 */
export function PostProcessing({ msaa, reducedMotion }: PostProcessingProps) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  const { composer, bloom, finish } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: msaa,
    })
    const composer = new EffectComposer(gl, target)
    postTarget.current = composer.renderTarget1
    composer.addPass(new RenderPass(scene, camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.9)
    composer.addPass(bloom)
    composer.addPass(new OutputPass())
    const finish = new ShaderPass(FinishShader)
    composer.addPass(finish)
    return { composer, bloom, finish }
  }, [gl, scene, camera, msaa])

  useEffect(() => {
    composer.setPixelRatio(dpr)
    composer.setSize(size.width, size.height)
    bloom.resolution.set(size.width * dpr * 0.5, size.height * dpr * 0.5)
  }, [composer, bloom, size.width, size.height, dpr])

  useEffect(
    () => () => {
      if (postTarget.current === composer.renderTarget1) postTarget.current = null
      composer.dispose()
    },
    [composer],
  )

  useFrame((_, delta) => {
    if (!reducedMotion) finish.uniforms.uTime.value += delta
    composer.render(delta)
  }, 1)

  return null
}
