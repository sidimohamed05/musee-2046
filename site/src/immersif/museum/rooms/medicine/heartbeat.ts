/**
 * The shared rhythm of Wing I. Light in the ribs, the Cell's nucleus, the
 * floor inlays and the optional sound all follow this one clock, so the room
 * reads as a single living body.
 */

/** A calm resting heart rate: about 52 beats per minute. */
export const HEARTBEAT_PERIOD_MS = 1150

export const heartbeatAt = {
  /** Delay of the second ("dub") beat after the first, in seconds. */
  secondBeat: 0.28,
}

/** Pulse intensity 0..1 at a time (ms), optionally delayed (s) for travelling waves. */
export function heartbeat(timeMs: number, delaySeconds = 0): number {
  const t = ((timeMs / 1000 - delaySeconds) % (HEARTBEAT_PERIOD_MS / 1000) + HEARTBEAT_PERIOD_MS / 1000) %
    (HEARTBEAT_PERIOD_MS / 1000)
  const lub = Math.exp(-Math.pow((t - 0.05) / 0.07, 2))
  const dub = 0.7 * Math.exp(-Math.pow((t - 0.05 - heartbeatAt.secondBeat) / 0.08, 2))
  return Math.min(1, lub + dub)
}
