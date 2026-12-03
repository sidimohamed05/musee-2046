import { useEffect, useState } from 'react'

const MUSEUM_FONTS = ['700 64px "Syncopate"', '400 64px "Syncopate"', '400 64px "Sora"']

let ready = false
let pending: Promise<void> | null = null

export function loadFonts(): Promise<void> {
  if (ready) return Promise.resolve()
  if (!pending) {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    const load = fonts
      ? Promise.all(MUSEUM_FONTS.map((f) => fonts.load(f))).then(() => undefined)
      : Promise.resolve()
    // Never block the museum on a slow font CDN: fall back after 2.5 s.
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 2500))
    pending = Promise.race([load, timeout])
      .catch(() => undefined)
      .then(() => {
        ready = true
      })
  }
  return pending
}

/**
 * Returns true once the museum's display serif is available, so canvas-drawn
 * inscriptions can be (re)generated with the correct typeface.
 */
export function useFontsReady(): boolean {
  const [isReady, setReady] = useState(ready)
  useEffect(() => {
    if (isReady) return
    let alive = true
    loadFonts().then(() => {
      if (alive) setReady(true)
    })
    return () => {
      alive = false
    }
  }, [isReady])
  return isReady
}
