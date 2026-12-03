import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  LUMEN_SPOT,
  ARRIVAL_POSE,
  CHOICE_GATES,
  EYE_HEIGHT,
  WING_ORDER,
  PORTAL,
  isWalkable,
  wingAngle,
  worldToWing,
  zoneAt,
} from '../config/layout'
import { PALETTE } from '../config/wings'
import { ALL_SLOTS, beforeAfterWorld, centreWorld } from '../rooms/slots'
import { ROOM_SPECS } from '../config/roomSpecs'
import { angleDelta, director, type Pose, type Shot } from '../state/director'
import { interaction, presence, type Target } from '../state/interaction'
import { journey } from '../state/journey'
import { markInput, navInput, wayfinding } from '../state/navigation'

interface VisitorControllerProps {
  /** While the museum is preloading beneath the time tunnel, hold the arrival pose. */
  paused?: boolean
  reducedMotion: boolean
  /** Enables hover parallax (desktop pointers only). */
  hoverParallax: boolean
  onArrivalComplete?: () => void
}

const WALK_SPEED = 3.3
const SPRINT_SPEED = 6.4
const ACCELERATION = 8.5 // higher = snappier start/stop (still has a sense of mass)
const LOOK_DAMPING = 17 // drag-to-look follows the hand closely (≈60 ms)
const TURN_SPEED = 1.5
const PITCH_MIN = -0.55
const PITCH_MAX = 0.82
const IDLE_AFTER_MS = 9000
const ARRIVAL_SECONDS = 5.2

interface ControllerState {
  x: number
  z: number
  eyeY: number
  vx: number
  vz: number
  yaw: number
  pitch: number
  yawTarget: number
  pitchTarget: number
  hoverYaw: number
  hoverPitch: number
  idleBlend: number
  idleClock: number
  stepPhase: number
  bob: number
  arrivalT: number
  arrived: boolean
  zoneTimer: number
  // Active director shot
  shotVersion: number
  shotT: number
  shotFrom: Pose
  shotCurve: THREE.Curve<THREE.Vector3> | null
  shotOrbitStart: number
  shotOrbitFromRadius: number
}

function damp(current: number, target: number, lambda: number, dt: number) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt))
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeInOutSine(t: number) {
  return -(Math.cos(Math.PI * t) - 1) / 2
}

const CENTRES = WING_ORDER.map((id) => centreWorld(id, 0))
const COMPARES = WING_ORDER.map((id) => beforeAfterWorld(id))
const SLOTS_BY_ROOM = WING_ORDER.map((id) => ALL_SLOTS.filter((s) => s.roomId === id))

/**
 * First-person visitor camera. Movement has mass: it accelerates, glides and
 * settles; looking around is damped; walls and installations are solid.
 * Cinematic shots requested through the director take over smoothly, and the
 * controller also works out what the visitor can interact with.
 */
export function VisitorController({ paused = false, reducedMotion, hoverParallax, onArrivalComplete }: VisitorControllerProps) {
  const camera = useThree((s) => s.camera)
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))

  // Portrait screens get a taller field of view so the room keeps its breadth
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    camera.fov = aspect < 1 ? THREE.MathUtils.clamp(62 / Math.sqrt(aspect), 62, 82) : 62
    camera.updateProjectionMatrix()
  }, [camera, aspect])

  const state = useRef<ControllerState>({
    x: 0,
    z: ARRIVAL_POSE.startZ,
    eyeY: EYE_HEIGHT,
    vx: 0,
    vz: 0,
    yaw: ARRIVAL_POSE.yaw,
    pitch: ARRIVAL_POSE.pitch,
    yawTarget: ARRIVAL_POSE.yaw,
    pitchTarget: ARRIVAL_POSE.pitch,
    hoverYaw: 0,
    hoverPitch: 0,
    idleBlend: 0,
    idleClock: 0,
    stepPhase: 0,
    bob: 0,
    arrivalT: 0,
    arrived: false,
    zoneTimer: 0,
    shotVersion: -1,
    shotT: 0,
    shotFrom: { x: 0, z: 0, yaw: 0, pitch: 0 },
    shotCurve: null,
    shotOrbitStart: 0,
    shotOrbitFromRadius: 0,
  })

  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const forward = useMemo(() => new THREE.Vector3(), [])
  const markerRef = useRef<THREE.Mesh>(null)
  const markerMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(PALETTE.warmLight).multiplyScalar(1.6),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    [],
  )

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    navInput.locked = true
    if (reducedMotion) {
      // Skip the dolly: place the visitor directly at the arrival pose
      state.current.arrivalT = 1
    }
    // Development aid: ?pose=x,z,yawDeg,pitchDeg starts the visit at a given viewpoint
    const pose = new URLSearchParams(window.location.search).get('pose')
    if (pose) {
      const [x, z, yawDeg = 0, pitchDeg = 0] = pose.split(',').map(Number)
      if (Number.isFinite(x) && Number.isFinite(z)) {
        const s = state.current
        s.arrived = true
        s.x = x
        s.z = z
        s.yaw = s.yawTarget = THREE.MathUtils.degToRad(yawDeg)
        s.pitch = s.pitchTarget = THREE.MathUtils.degToRad(pitchDeg)
        navInput.locked = false
        markInput()
        onArrivalComplete?.()
      }
    }
    // Run once per visit
  }, [camera, reducedMotion])

  /** Prepare the active shot the first time we see it. */
  function beginShot(shot: Shot) {
    const s = state.current
    s.shotVersion = director.state.version
    s.shotT = 0
    s.shotFrom = { x: s.x, z: s.z, y: s.eyeY, yaw: s.yaw, pitch: s.pitch }
    if (shot.saveReturn && !director.state.saved) {
      director.state.saved = { x: s.x, z: s.z, y: EYE_HEIGHT, yaw: s.yaw, pitch: s.pitch }
    }
    if (shot.kind === 'path') {
      const pts = [
        new THREE.Vector3(s.x, 0, s.z),
        ...(shot.via ?? []).map((p) => new THREE.Vector3(p.x, 0, p.z)),
        new THREE.Vector3(shot.to.x, 0, shot.to.z),
      ]
      s.shotCurve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(pts[0], pts[1])
    } else {
      s.shotCurve = null
      s.shotOrbitStart = Math.atan2(s.x - shot.centre[0], s.z - shot.centre[2])
      s.shotOrbitFromRadius = Math.hypot(s.x - shot.centre[0], s.z - shot.centre[2])
    }
    s.vx = 0
    s.vz = 0
    navInput.glideTarget = null
  }

  /** Advance a shot; returns true while the director owns the camera this frame. */
  function runShot(dt: number): boolean {
    const s = state.current
    const shot = director.state.active
    if (!shot) return director.state.holding

    if (s.shotVersion !== director.state.version) beginShot(shot)

    const manual =
      Math.abs(navInput.forward) + Math.abs(navInput.strafe) + Math.abs(navInput.turn) +
        Math.abs(navInput.joystickForward) + Math.abs(navInput.joystickStrafe) > 0.01 ||
      Math.abs(navInput.lookYaw) + Math.abs(navInput.lookPitch) > 0.0005 ||
      Math.abs(navInput.wheel) > 0.01
    if ((shot.cancelable && manual) || director.state.cancelRequested) {
      director.state.cancelRequested = false
      s.yawTarget = s.yaw
      s.pitchTarget = s.pitch
      director.stop()
      return false
    }
    // Shots own the camera: discard stray input
    navInput.lookYaw = 0
    navInput.lookPitch = 0
    navInput.wheel = 0
    navInput.pendingClick = null

    const duration = reducedMotion ? 0.001 : Math.max(0.001, shot.duration)
    s.shotT = Math.min(1, s.shotT + dt / duration)
    const from = s.shotFrom

    if (shot.kind === 'path') {
      const e = easeInOutCubic(s.shotT)
      const p = s.shotCurve!.getPoint(e)
      s.x = p.x
      s.z = p.z
      s.eyeY = THREE.MathUtils.lerp(from.y ?? EYE_HEIGHT, shot.to.y ?? EYE_HEIGHT, e)
      s.yaw = from.yaw + angleDelta(from.yaw, shot.to.yaw) * e
      s.pitch = THREE.MathUtils.lerp(from.pitch, shot.to.pitch, e)
    } else {
      const e = easeInOutSine(s.shotT)
      const settle = Math.min(1, s.shotT / 0.22)
      const radius = THREE.MathUtils.lerp(s.shotOrbitFromRadius, shot.radius, easeInOutSine(settle))
      const angle = s.shotOrbitStart + shot.sweep * e
      const [cx, cy, cz] = shot.centre
      s.x = cx + Math.sin(angle) * radius
      s.z = cz + Math.cos(angle) * radius
      s.eyeY = THREE.MathUtils.lerp(from.y ?? EYE_HEIGHT, shot.height, easeInOutSine(settle))
      const lookYaw = Math.atan2(-(cx - s.x), -(cz - s.z))
      const lookPitch = Math.atan2(cy - s.eyeY, radius)
      s.yaw = from.yaw + angleDelta(from.yaw, lookYaw) * easeInOutSine(settle)
      if (settle >= 1) s.yaw = lookYaw
      s.pitch = THREE.MathUtils.lerp(from.pitch, lookPitch, easeInOutSine(settle))
    }
    s.yawTarget = s.yaw
    s.pitchTarget = s.pitch

    if (s.shotT >= 1) director.advance()
    return true
  }

  /** Work out what the visitor could interact with from where they stand. */
  function updatePresence(dt: number) {
    const s = state.current
    presence.x = s.x
    presence.z = s.z
    camera.getWorldDirection(forward)
    const phase = journey.get().phase

    // Portals: activation rises as the visitor approaches and faces them
    let bestPortal = -1
    let bestStrength = 0
    for (let i = 0; i < WING_ORDER.length; i++) {
      const { u, v } = worldToWing(i, s.x, s.z)
      let target = 0
      if (v < 2 && v > -15 && Math.abs(u) < 7) {
        const dist = Math.hypot(u, v)
        const toPortalX = Math.sin(wingAngle(i))
        const toPortalZ = Math.cos(wingAngle(i))
        const facing = THREE.MathUtils.clamp((forward.x * toPortalX + forward.z * toPortalZ - 0.2) / 0.6, 0, 1)
        target = THREE.MathUtils.clamp(1 - (dist - 3) / 10, 0, 1) * (0.35 + 0.65 * facing)
      }
      presence.portals[i] = damp(presence.portals[i], target, 3, dt)
      if (presence.portals[i] > bestStrength) {
        bestStrength = presence.portals[i]
        bestPortal = i
      }
    }

    // Which wing is the visitor inside?
    let roomIndex = -1
    for (let i = 0; i < WING_ORDER.length; i++) {
      const { u, v } = worldToWing(i, s.x, s.z)
      if (v > PORTAL.vestibuleDepth - 0.5 && Math.abs(u) < ROOM_SPECS[WING_ORDER[i]].rx + 9) {
        roomIndex = i
        break
      }
    }
    presence.roomIndex = roomIndex

    // Exhibits: standing close to a station
    let nearest: string | null = null
    let nearestDist = 2.4
    if (roomIndex >= 0) {
      for (const slot of SLOTS_BY_ROOM[roomIndex]) {
        const d = Math.hypot(slot.world[0] - s.x, slot.world[1] - s.z)
        if (d < nearestDist) {
          nearestDist = d
          nearest = slot.id
        }
      }
    }
    presence.exhibit = nearest

    const centre = roomIndex >= 0 ? CENTRES[roomIndex] : null
    const centreDist = centre ? Math.hypot(centre[0] - s.x, centre[2] - s.z) : Infinity
    const centreReach = roomIndex >= 0 ? ROOM_SPECS[WING_ORDER[roomIndex]].centreRadius : 0
    presence.centre = damp(presence.centre, THREE.MathUtils.clamp(1 - (centreDist - centreReach) / 7, 0, 1), 2, dt)
    const compare = roomIndex >= 0 ? COMPARES[roomIndex] : null
    const compareDist = compare ? Math.hypot(compare[0] - s.x, compare[1] - s.z) : Infinity

    // Prompt priority: choice gate > exhibit > before/after > installation > portal > Lumen
    let prompt: Target | null = null
    if (phase === 'choice') {
      if (Math.hypot(CHOICE_GATES.guided.x - s.x, CHOICE_GATES.guided.z - s.z) < 2.2) prompt = { kind: 'choice', mode: 'guided' }
      else if (Math.hypot(CHOICE_GATES.free.x - s.x, CHOICE_GATES.free.z - s.z) < 2.2) prompt = { kind: 'choice', mode: 'free' }
    }
    if (!prompt && nearest) prompt = { kind: 'exhibit', slotId: nearest }
    if (!prompt && roomIndex >= 0 && compareDist < 2.6) prompt = { kind: 'compare', roomId: WING_ORDER[roomIndex] }
    if (!prompt && roomIndex >= 0 && centreDist < centreReach + 4.5) prompt = { kind: 'centre', roomId: WING_ORDER[roomIndex] }
    if (!prompt && bestPortal >= 0 && bestStrength > 0.5) prompt = { kind: 'portal', index: bestPortal }
    if (!prompt && phase === 'free' && Math.hypot(LUMEN_SPOT.x - s.x, LUMEN_SPOT.z - s.z) < 4.5) prompt = { kind: 'lumen' }
    if (director.isBusy() || director.isHolding()) prompt = null
    interaction.setPrompt(prompt)
  }

  // Frame-time smoothing: requestAnimationFrame timestamps jitter by a few ms
  // and garbage collection adds occasional long frames. Feeding raw deltas to
  // the motion made the walking speed visibly pulse. A short moving average
  // keeps the average speed exact while removing the jitter.
  const smoothDt = useRef(1 / 60)

  useFrame((frameState, rawDelta) => {
    const s = state.current
    const clamped = Math.min(Math.max(rawDelta, 0), 0.1)
    smoothDt.current += (clamped - smoothDt.current) * 0.3
    const dt = Math.min(smoothDt.current, 0.05)
    const now = performance.now()

    if (paused) {
      camera.position.set(0, ARRIVAL_POSE.startY, ARRIVAL_POSE.startZ)
      camera.rotation.set(0.09, ARRIVAL_POSE.yaw, 0)
      return
    }

    /* ----------------------- arrival cinematic ------------------------ */
    if (!s.arrived) {
      s.arrivalT = Math.min(1, s.arrivalT + dt / ARRIVAL_SECONDS)
      const e = easeInOutCubic(s.arrivalT)
      s.z = THREE.MathUtils.lerp(ARRIVAL_POSE.startZ, ARRIVAL_POSE.endZ, e)
      const y = THREE.MathUtils.lerp(ARRIVAL_POSE.startY, EYE_HEIGHT, e)
      const pitch = THREE.MathUtils.lerp(0.09, ARRIVAL_POSE.pitch, e)
      camera.position.set(0, y, s.z)
      camera.rotation.set(pitch, ARRIVAL_POSE.yaw, 0)
      s.pitch = s.pitchTarget = pitch
      if (s.arrivalT >= 1) {
        s.arrived = true
        navInput.locked = false
        navInput.lookYaw = 0
        navInput.lookPitch = 0
        navInput.wheel = 0
        markInput()
        onArrivalComplete?.()
      }
      return
    }

    /* ------------------------- cinematic shots ------------------------ */
    const directed = runShot(dt)

    if (!directed) {
      /* ---------------------------- look ------------------------------ */
      const manualTurn = navInput.turn * TURN_SPEED * dt
      s.yawTarget += navInput.lookYaw + manualTurn
      s.pitchTarget = THREE.MathUtils.clamp(s.pitchTarget + navInput.lookPitch, PITCH_MIN, PITCH_MAX)
      navInput.lookYaw = 0
      navInput.lookPitch = 0
      s.yaw = damp(s.yaw, s.yawTarget, LOOK_DAMPING, dt)
      s.pitch = damp(s.pitch, s.pitchTarget, LOOK_DAMPING, dt)
      s.eyeY = damp(s.eyeY, EYE_HEIGHT, 3, dt)

      /* -------------------------- movement ---------------------------- */
      const forwardX = -Math.sin(s.yaw)
      const forwardZ = -Math.cos(s.yaw)
      const rightX = Math.cos(s.yaw)
      const rightZ = -Math.sin(s.yaw)

      const canWalk = !navInput.walkLocked
      const f = canWalk ? THREE.MathUtils.clamp(navInput.forward + navInput.joystickForward, -1, 1) : 0
      const st = canWalk ? THREE.MathUtils.clamp(navInput.strafe + navInput.joystickStrafe, -1, 1) : 0
      const speed = navInput.sprint ? SPRINT_SPEED : WALK_SPEED
      let desiredX = (forwardX * f + rightX * st) * speed
      let desiredZ = (forwardZ * f + rightZ * st) * speed
      const manual = Math.abs(f) + Math.abs(st) > 0.01
      if (!canWalk) navInput.wheel = 0

      // Wheel: an impulse that is spent smoothly over the next frames
      if (Math.abs(navInput.wheel) > 0.001) {
        const take = navInput.wheel * (1 - Math.exp(-5 * dt))
        navInput.wheel -= take
        desiredX += (forwardX * take) / dt
        desiredZ += (forwardZ * take) / dt
      }

      // Click / tap to glide
      if (navInput.pendingClick) {
        const click = navInput.pendingClick
        navInput.pendingClick = null
        if (canWalk) {
          ndc.set(click.x, click.y)
          raycaster.setFromCamera(ndc, camera)
          const { origin, direction } = raycaster.ray
          if (direction.y < -0.015) {
            const t = -origin.y / direction.y
            if (t < 48) {
              let hx = origin.x + direction.x * t
              let hz = origin.z + direction.z * t
              // If the click lands just beyond walkable space, pull it back toward the visitor
              for (let i = 0; i < 24 && !isWalkable(hx, hz); i++) {
                hx = THREE.MathUtils.lerp(hx, s.x, 0.12)
                hz = THREE.MathUtils.lerp(hz, s.z, 0.12)
              }
              if (isWalkable(hx, hz)) {
                navInput.glideTarget = { x: hx, z: hz }
                if (markerRef.current) {
                  markerRef.current.position.set(hx, 0.02, hz)
                  markerMaterial.opacity = 0.9
                }
              }
            }
          }
        }
      }

      if (manual) navInput.glideTarget = null
      if (navInput.glideTarget) {
        const dx = navInput.glideTarget.x - s.x
        const dz = navInput.glideTarget.z - s.z
        const dist = Math.hypot(dx, dz)
        if (dist < 0.12) {
          navInput.glideTarget = null
        } else {
          const glideSpeed = Math.min(4.6, dist * 1.5)
          desiredX = (dx / dist) * glideSpeed
          desiredZ = (dz / dist) * glideSpeed
        }
      }

      s.vx = damp(s.vx, desiredX, ACCELERATION, dt)
      s.vz = damp(s.vz, desiredZ, ACCELERATION, dt)

      // Collision: accept the move, else slide along the obstacle, else stop.
      // If a shot left the visitor somewhere unusual, let them walk out freely.
      const nx = s.x + s.vx * dt
      const nz = s.z + s.vz * dt
      const free = !isWalkable(s.x, s.z)
      // [Intégration ndi-2026] Un « choc » = le début d'un arrêt net contre un mur
      // pendant que le visiteur marche lui-même (compté une fois, pas à chaque image ;
      // glisser le long d'un mur ne compte pas)
      let blocked = false
      if (free || isWalkable(nx, nz)) {
        s.x = nx
        s.z = nz
      } else if (isWalkable(nx, s.z)) {
        s.x = nx
        s.vz *= 0.5
      } else if (isWalkable(s.x, nz)) {
        s.z = nz
        s.vx *= 0.5
      } else {
        s.vx = 0
        s.vz = 0
        navInput.glideTarget = null
        blocked = true
      }
      if (blocked && manual && !navInput.bumping) navInput.wallBumps++
      navInput.bumping = blocked && manual
    }

    const moving = directed ? 0 : Math.hypot(s.vx, s.vz)
    if (moving > 0.25 || Math.abs(navInput.turn) > 0) wayfinding.setMoved()

    /* ------------------ idle drift & hover parallax ------------------- */
    const idle =
      !directed && !reducedMotion && now - navInput.lastInputAt > IDLE_AFTER_MS && moving < 0.05
    if (idle) {
      s.idleClock += dt
      s.idleBlend = Math.min(1, s.idleBlend + dt * 0.25)
    } else if (s.idleBlend > 0) {
      // Bake the drift into the real heading so control resumes without a jump
      const k = s.idleBlend
      s.yaw += Math.sin(s.idleClock * 0.09) * 0.26 * k
      s.yawTarget = s.yaw
      s.pitch += Math.sin(s.idleClock * 0.06) * 0.035 * k
      s.pitchTarget = s.pitch
      s.idleBlend = 0
      s.idleClock = 0
    }
    const idleYaw = Math.sin(s.idleClock * 0.09) * 0.26 * s.idleBlend
    const idlePitch = Math.sin(s.idleClock * 0.06) * 0.035 * s.idleBlend

    const parallax = hoverParallax && !reducedMotion && !directed
    s.hoverYaw = damp(s.hoverYaw, parallax ? -navInput.hoverX * 0.05 : 0, 2.5, dt)
    s.hoverPitch = damp(s.hoverPitch, parallax ? navInput.hoverY * 0.03 : 0, 2.5, dt)

    /* ---------------------------- head bob ---------------------------- */
    const stride = reducedMotion ? 0 : Math.min(1, moving / WALK_SPEED)
    s.stepPhase += moving * dt * 2.1
    s.bob = damp(s.bob, Math.sin(s.stepPhase) * 0.022 * stride, 10, dt)
    const breathe = reducedMotion ? 0 : Math.sin(frameState.clock.elapsedTime * 0.5) * 0.008

    camera.position.set(s.x, s.eyeY + s.bob + breathe, s.z)
    camera.rotation.set(s.pitch + s.hoverPitch + idlePitch, s.yaw + s.hoverYaw + idleYaw, 0)

    /* ---------------------- wayfinding & presence --------------------- */
    updatePresence(dt)
    s.zoneTimer += dt
    if (s.zoneTimer > 0.25) {
      s.zoneTimer = 0
      wayfinding.setZone(zoneAt(s.x, s.z))
    }

    /* ------------------------- glide marker -------------------------- */
    if (markerRef.current) {
      const target = navInput.glideTarget
      markerMaterial.opacity = damp(markerMaterial.opacity, target ? 0.85 : 0, target ? 8 : 3, dt)
      const pulse = 1 + Math.sin(now * 0.004) * 0.06
      markerRef.current.scale.setScalar(pulse)
      markerRef.current.visible = markerMaterial.opacity > 0.01
    }
  })

  return (
    <mesh ref={markerRef} rotation-x={-Math.PI / 2} material={markerMaterial} visible={false} renderOrder={8}>
      <ringGeometry args={[0.32, 0.36, 64]} />
    </mesh>
  )
}
