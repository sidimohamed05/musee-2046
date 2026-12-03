import * as THREE from 'three'
import { ROTUNDA } from '../config/layout'
import { getNoise, type NoiseJob } from './noise'

/**
 * Procedurally generated architectural textures. Everything is drawn on a
 * canvas at load time, which keeps the museum free of third-party assets
 * (no licensing questions) and lets each tier choose its own resolution.
 */

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function makeCanvas(w: number, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  return { canvas, ctx }
}

/** Tileable fractal value noise, precomputed off the main thread (see noise.ts). */
export function paintNoise(
  ctx: CanvasRenderingContext2D,
  size: number,
  base: [number, number, number],
  amplitude: number,
  seed: number,
  octaves = 4,
  startCell = 4,
) {
  const data = getNoise({ size, base, amplitude, seed, octaves, startCell })
  // Copy: the cached buffer must stay intact for later reuse
  ctx.putImageData(new ImageData(new Uint8ClampedArray(data), size, size), 0, 0)
}

export function finish(canvas: HTMLCanvasElement, srgb = true, repeat?: [number, number]) {
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  tex.needsUpdate = true
  return tex
}

/* ------------------------------------------------------------------ */
/* Rotunda floor: polished stone with bronze inlays and engraved eras   */
/* ------------------------------------------------------------------ */

const ERA_INSCRIPTIONS = [
  '2006 — 2016 · HISTOIRE VÉRIFIÉE',
  '2016 — 2026 · HISTOIRE VÉRIFIÉE',
  '2026 — 2036 · FUTUR PROJETÉ',
  '2036 — 2046 · FUTUR IMAGINÉ',
]

function drawCircularText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centreAngle: number,
  letterSpacing: number,
) {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width + letterSpacing)
  const total = widths.reduce((a, b) => a + b, 0)
  // Letters face the centre, so they read upright for a visitor standing
  // outside the ring; the text therefore runs anticlockwise.
  let angle = centreAngle + total / radius / 2
  chars.forEach((c, i) => {
    const w = widths[i]
    angle -= w / 2 / radius
    ctx.save()
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius)
    ctx.rotate(angle - Math.PI / 2)
    ctx.fillText(c, 0, 0)
    ctx.restore()
    angle -= w / 2 / radius
  })
}

export function createRotundaFloorTexture(size = 2048) {
  const { canvas, ctx } = makeCanvas(size)
  // Base: dark warm stone with veining
  paintNoise(ctx, size, [24, 27, 33], 26, 21, 6, 6)

  const rand = mulberry32(77)
  ctx.lineCap = 'round'
  for (let i = 0; i < 70; i++) {
    let x = rand() * size
    let y = rand() * size
    ctx.strokeStyle = `rgba(${120 + rand() * 40},${140 + rand() * 40},${170 + rand() * 40},${0.02 + rand() * 0.035})`
    ctx.lineWidth = 0.6 + rand() * 2.2
    ctx.beginPath()
    ctx.moveTo(x, y)
    let dir = rand() * Math.PI * 2
    for (let s = 0; s < 40; s++) {
      dir += (rand() - 0.5) * 0.5
      x += Math.cos(dir) * size * 0.012
      y += Math.sin(dir) * size * 0.012
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  const c = size / 2
  const pxPerM = size / 2 / ROTUNDA.radius

  // Radial slab joints
  ctx.strokeStyle = 'rgba(14,12,10,0.55)'
  ctx.lineWidth = Math.max(1, size / 1400)
  const slabs = 48
  for (let i = 0; i < slabs; i++) {
    const a = (i / slabs) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * 6.4 * pxPerM, c + Math.sin(a) * 6.4 * pxPerM)
    ctx.lineTo(c + Math.cos(a) * ROTUNDA.radius * pxPerM, c + Math.sin(a) * ROTUNDA.radius * pxPerM)
    ctx.stroke()
  }
  for (const r of [12.5, 17, 21.5]) {
    ctx.beginPath()
    ctx.arc(c, c, r * pxPerM, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Bronze inlay rings
  const bronzeRing = (r: number, w: number, alpha = 0.9) => {
    ctx.strokeStyle = `rgba(150,206,240,${alpha})`
    ctx.lineWidth = w * pxPerM
    ctx.beginPath()
    ctx.arc(c, c, r * pxPerM, 0, Math.PI * 2)
    ctx.stroke()
  }
  bronzeRing(6.2, 0.06)
  bronzeRing(9.0, 0.03, 0.7)
  bronzeRing(10.6, 0.03, 0.7)
  bronzeRing(24.2, 0.08)

  // Engraved era inscriptions between the two thin rings
  ctx.fillStyle = 'rgba(200,228,248,0.8)'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(0.5 * pxPerM)}px "Syncopate", "Sora", "Manrope", sans-serif`
  ERA_INSCRIPTIONS.forEach((text, i) => {
    // Quadrants; angle measured in canvas space (texture is mapped top-down).
    drawCircularText(ctx, text, c, c, 9.8 * pxPerM, -Math.PI / 2 + (i * Math.PI) / 2, 0.16 * pxPerM)
  })

  // Small year ticks on the outer bronze ring: one per year 2006–2046.
  ctx.strokeStyle = 'rgba(150,206,240,0.8)'
  ctx.lineWidth = 0.03 * pxPerM
  for (let y = 0; y <= 40; y++) {
    const a = -Math.PI / 2 + (y / 41) * Math.PI * 2
    const len = y % 10 === 0 ? 0.9 : 0.35
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * 24.2 * pxPerM, c + Math.sin(a) * 24.2 * pxPerM)
    ctx.lineTo(c + Math.cos(a) * (24.2 - len) * pxPerM, c + Math.sin(a) * (24.2 - len) * pxPerM)
    ctx.stroke()
  }

  return finish(canvas)
}

/** Gallery floor: long honed slabs running toward the rotunda. */
export function createGalleryFloorTexture(size = 1024) {
  const { canvas, ctx } = makeCanvas(size)
  paintNoise(ctx, size, [26, 29, 35], 24, 33, 5, 4)
  ctx.strokeStyle = 'rgba(14,12,10,0.6)'
  ctx.lineWidth = 2
  // 4 slabs across, staggered lengthwise joints
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath()
    ctx.moveTo((i * size) / 4, 0)
    ctx.lineTo((i * size) / 4, size)
    ctx.stroke()
  }
  for (let i = 0; i < 4; i++) {
    const off = (i % 2) * 0.5
    for (let j = 0; j < 2; j++) {
      const y = ((j + off) * size) / 2
      ctx.beginPath()
      ctx.moveTo((i * size) / 4, y)
      ctx.lineTo(((i + 1) * size) / 4, y)
      ctx.stroke()
    }
  }
  // Central bronze line leading to the rotunda
  ctx.fillStyle = 'rgba(150,206,240,0.85)'
  ctx.fillRect(size / 2 - 3, 0, 6, size)
  return finish(canvas, true, [1, 6])
}

/* ------------------------------------------------------------------ */
/* Inscriptions                                                         */
/* ------------------------------------------------------------------ */

export interface LabelOptions {
  font?: string
  weight?: number
  /** Pixel height of the text. */
  size?: number
  letterSpacing?: number
  color?: string
  /** Draw as carved: dark fill with a light lower edge. */
  carved?: boolean
  padding?: number
  uppercase?: boolean
}

/**
 * Draws a line of text to a tightly fitted canvas texture. Returns the texture
 * and its aspect ratio so the caller can size a plane in world units.
 */
export function createLabelTexture(text: string, options: LabelOptions = {}) {
  const {
    font = '"Syncopate", "Sora", "Manrope", sans-serif',
    weight = 700,
    size = 96,
    letterSpacing = 0.18,
    color = '#dbe6f2',
    carved = false,
    padding = 0.35,
    uppercase = true,
  } = options
  const content = uppercase ? text.toUpperCase() : text
  const probe = makeCanvas(8).ctx
  probe.font = `${weight} ${size}px ${font}`
  const spacing = size * letterSpacing
  const chars = [...content]
  const width = chars.reduce((acc, ch) => acc + probe.measureText(ch).width + spacing, -spacing)
  const pad = size * padding
  const w = Math.ceil(width + pad * 2)
  const h = Math.ceil(size * 1.4 + pad * 2)
  const { canvas, ctx } = makeCanvas(w, h)
  ctx.font = `${weight} ${size}px ${font}`
  ctx.textBaseline = 'middle'
  let x = pad
  const y = h / 2
  for (const ch of chars) {
    if (carved) {
      // Etched into the surface and lit from within
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillText(ch, x, y + size * 0.03)
      ctx.fillStyle = 'rgba(210,232,250,0.92)'
      ctx.fillText(ch, x, y)
    } else {
      ctx.fillStyle = color
      ctx.fillText(ch, x, y)
    }
    x += probe.measureText(ch).width + spacing
  }
  const texture = finish(canvas)
  return { texture, aspect: w / h }
}

/** Atlas of year numerals 2006–2046 used by the Helix of Progress. */
export function createYearAtlas() {
  const cols = 8
  const rows = 6
  const cellW = 256
  const cellH = 96
  const { canvas, ctx } = makeCanvas(cols * cellW, rows * cellH)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 46px "Syncopate", "Sora", "Manrope", sans-serif'
  const uv: [number, number, number, number][] = []
  for (let i = 0; i <= 40; i++) {
    const cx = i % cols
    const cy = Math.floor(i / cols)
    const year = 2006 + i
    ctx.fillStyle = year <= 2026 ? '#f1e4cf' : '#bfefff'
    ctx.fillText(String(year), cx * cellW + cellW / 2, cy * cellH + cellH / 2)
    uv.push([
      cx / cols,
      1 - (cy + 1) / rows,
      (cx + 1) / cols,
      1 - cy / rows,
    ])
  }
  return { texture: finish(canvas), uv, aspect: cellW / cellH }
}

/** Soft glow used around linear light fixtures, so they read as luminous on every tier. */
export function createHaloTexture() {
  const w = 256
  const h = 64
  const { canvas, ctx } = makeCanvas(w, h)
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = Math.abs(x / (w - 1) - 0.5) * 2
      const ny = Math.abs(y / (h - 1) - 0.5) * 2
      const ends = 1 - Math.pow(Math.max(0, nx - 0.75) / 0.25, 2)
      const a = Math.exp(-ny * ny * 5) * Math.max(0, ends)
      const i = (y * w + x) * 4
      img.data[i] = 255
      img.data[i + 1] = 226
      img.data[i + 2] = 186
      img.data[i + 3] = Math.round(a * 255)
    }
  }
  ctx.putImageData(img, 0, 0)
  return finish(canvas)
}

/* ------------------------------------------------------------------ */
/* 2046 composite architecture                                          */
/* ------------------------------------------------------------------ */

/**
 * Graphite composite cladding: large precision panels separated by fine
 * light-emitting seams. Returns the albedo map and an emissive map for the
 * seams, so the building's lines glow while the panels stay matte.
 * One tile covers 3.6 m x 3.6 m (two panels wide, three high).
 */
export function createCompositePanelTextures(size = 1024) {
  const { canvas, ctx } = makeCanvas(size)
  paintNoise(ctx, size, [52, 57, 66], 22, 111, 5, 4)
  const rand = mulberry32(12)
  const cols = 2
  const rows = 3
  const pw = size / cols
  const ph = size / rows
  // Subtle variation between panels, like anodised composite batches
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const shade = rand() * 18 - 9
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`
      ctx.fillRect(c * pw, r * ph, pw, ph)
      // brushed grain
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.012 + rand() * 0.02})`
        ctx.fillRect(c * pw, r * ph + rand() * ph, pw, 1)
      }
    }
  }
  const glow = makeCanvas(size)
  glow.ctx.fillStyle = '#000'
  glow.ctx.fillRect(0, 0, size, size)
  const seam = Math.max(2, size / 360)
  for (let c = 0; c <= cols; c++) {
    ctx.fillStyle = 'rgba(8,10,14,0.9)'
    ctx.fillRect(c * pw - seam, 0, seam * 2, size)
    glow.ctx.fillStyle = '#ffffff'
    glow.ctx.fillRect(c * pw - seam * 0.5, 0, seam, size)
  }
  for (let r = 0; r <= rows; r++) {
    ctx.fillStyle = 'rgba(8,10,14,0.9)'
    ctx.fillRect(0, r * ph - seam, size, seam * 2)
    glow.ctx.fillStyle = 'rgba(255,255,255,0.55)'
    glow.ctx.fillRect(0, r * ph - seam * 0.5, size, seam)
  }
  return { map: finish(canvas, true, [1, 1]), emissive: finish(glow.canvas, false, [1, 1]) }
}

/**
 * A small multi-line plaque (year, title, status) drawn to one texture, so
 * each exhibit station needs a single label.
 */
export function createPlaqueTexture(
  lines: { text: string; size: number; color: string; weight?: number; wide?: boolean; spacing?: number }[],
  width = 640,
) {
  const pad = 18
  const probe = makeCanvas(8).ctx
  const wrapped: { text: string; size: number; color: string; font: string; spacing: number }[] = []
  for (const l of lines) {
    const font = `${l.weight ?? 600} ${l.size}px ${l.wide ? '"Syncopate", "Sora", sans-serif' : '"Sora", "Manrope", sans-serif'}`
    probe.font = font
    const words = l.text.split(' ')
    let current = ''
    for (const w of words) {
      const test = current ? `${current} ${w}` : w
      if (probe.measureText(test).width > width - pad * 2 && current) {
        wrapped.push({ text: current, size: l.size, color: l.color, font, spacing: l.spacing ?? 0 })
        current = w
      } else current = test
    }
    if (current) wrapped.push({ text: current, size: l.size, color: l.color, font, spacing: l.spacing ?? 0 })
  }
  const height = Math.ceil(wrapped.reduce((h, l) => h + l.size * 1.3, pad * 2))
  const { canvas, ctx } = makeCanvas(width, height)
  let y = pad
  for (const l of wrapped) {
    ctx.font = l.font
    ctx.fillStyle = l.color
    ctx.textBaseline = 'top'
    ctx.textAlign = 'center'
    ctx.fillText(l.text, width / 2, y)
    y += l.size * 1.3
  }
  return { texture: finish(canvas), aspect: width / height }
}

/** Every noise layer the architecture needs, so they can be prepared in advance. */
export function architectureNoiseJobs(floorSize: number): NoiseJob[] {
  return [
    { size: floorSize, base: [24, 27, 33], amplitude: 26, seed: 21, octaves: 6, startCell: 6 },
    { size: 1024, base: [26, 29, 35], amplitude: 24, seed: 33, octaves: 5, startCell: 4 },
    { size: 1024, base: [52, 57, 66], amplitude: 22, seed: 111, octaves: 5, startCell: 4 },
  ]
}
