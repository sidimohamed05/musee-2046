import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { postTarget } from '../scene/PostProcessing'
import { pendingParts, warmup, whenIdle } from './warmup'

const idle = () => new Promise<void>((resolve) => whenIdle(resolve, 100))
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

function collectTextures(scene: THREE.Object3D) {
  const out = new Set<THREE.Texture>()
  const visit = (value: unknown) => {
    if (value && (value as THREE.Texture).isTexture) out.add(value as THREE.Texture)
  }
  scene.traverse((o: THREE.Object3D) => {
    const mat = (o as THREE.Mesh).material
    if (!mat) return
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      for (const key of Object.keys(m)) visit((m as unknown as Record<string, unknown>)[key])
      const uniforms = (m as THREE.ShaderMaterial).uniforms
      if (uniforms) for (const u of Object.values(uniforms) as { value?: unknown }[]) visit(u?.value)
    }
  })
  return [...out]
}

type AsyncRenderer = THREE.WebGLRenderer & {
  compileAsync?: (o: THREE.Object3D, c: THREE.Camera, target?: THREE.Object3D | null) => Promise<unknown>
}

/**
 * Compiles every distinct shader program of the scene without a long task.
 *
 * One representative object is taken per material (and per object kind:
 * mesh, instanced mesh, points, lines…). With KHR_parallel_shader_compile the
 * driver compiles them on a background thread; without it (some browsers,
 * software rendering) the programs are compiled a few at a time, 8 ms per
 * idle slot, instead of all at once. The variant compiled is the one used at
 * runtime: into the post-processing target when there is one.
 */
async function compileInSlices(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  cancelled: () => boolean,
) {
  const r = gl as AsyncRenderer
  const reps = new Map<string, THREE.Object3D>()
  scene.traverse((o: THREE.Object3D) => {
    const mat = (o as THREE.Mesh).material
    if (!mat) return
    const kind = (o as THREE.InstancedMesh).isInstancedMesh
      ? 'i'
      : (o as THREE.Points).isPoints
        ? 'p'
        : (o as THREE.Line).isLine
          ? 'l'
          : 'm'
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      const key = `${m.uuid}:${kind}`
      if (!reps.has(key)) reps.set(key, o)
    }
  })
  const list = [...reps.values()]
  const parallel = Boolean(gl.getContext().getExtension('KHR_parallel_shader_compile')) && Boolean(r.compileAsync)
  const target = postTarget.current
  let i = 0
  while (i < list.length) {
    await idle()
    if (cancelled()) return
    if (target) gl.setRenderTarget(target)
    if (parallel) {
      // Hand a batch to the driver and wait for it in the background
      const batch = list.slice(i, i + 24)
      i += batch.length
      await Promise.all(batch.map((o) => r.compileAsync!(o, camera, scene)))
    } else {
      const t0 = performance.now()
      while (i < list.length && performance.now() - t0 < 8) gl.compile(list[i++], camera, scene)
    }
    if (target) gl.setRenderTarget(null)
  }
}

/**
 * Runs once the whole building is mounted (still hidden under the departure
 * screen): uploads every texture to the GPU in small time-boxed slices, then
 * compiles every shader program in parallel, then renders one hidden frame so
 * shadows, reflections and post-processing are ready as well.
 */
export function SceneWarmup() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const advance = useThree((s) => s.advance)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      // Wait for the last stations still mounting in idle slots
      while (pendingParts.count > 0) {
        await idle()
        if (cancelled) return
      }
      warmup.set({ phase: 'uploading' })
      const textures = collectTextures(scene)
      let i = 0
      while (i < textures.length) {
        await idle()
        if (cancelled) return
        const t0 = performance.now()
        while (i < textures.length && performance.now() - t0 < 8) gl.initTexture(textures[i++])
      }
      warmup.set({ phase: 'compiling' })
      await idle()
      if (cancelled) return
      try {
        await compileInSlices(gl, scene, camera, () => cancelled)
      } catch {
        // Programs are also compiled lazily on first render
      }
      if (cancelled) return
      // One hidden frame (rendered by hand: the hidden canvas never renders on
      // its own): shadow map, reflections and post-processing passes
      await frame()
      advance(performance.now())
      await frame()
      advance(performance.now())
      await frame()
      if (cancelled) return
      warmup.set({ phase: 'ready' })
    })()
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera, advance])

  return null
}
