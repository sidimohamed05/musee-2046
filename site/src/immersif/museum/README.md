# `src/museum` — the 2046 museum building

Everything after the time-travel sequence happens inside **one persistent, full-screen 3D building** (`MuseumExperience`). There are no separate pages: Lumen (the museum's night watchman and guide), the lobby, the six wings and the passport all live here.

## Layout (metres, see `config/layout.ts`)

```
                 Wing III   Wing IV
          Wing II     ╲     ╱    Wing V
                 ╲  ┌───────┐  ╱
        Wing I ──── │ Helix │ ──── Wing VI        Grand Rotunda: R 26 m, drum 20 m,
                    └───────┘                     coffered dome + oculus (apex ≈ 36 m)
                        │
                 Arrival Gallery  (12 m wide, +Z)
                        │
                   Chrono Gate  ← visitors arrive here from the time tunnel
```

`config/layout.ts` is the single source of truth: change a dimension there and the walls, openings, collision and wayfinding all follow.

## Modules

| Folder | Contents |
| --- | --- |
| `architecture/` | Rotunda (drum, fins, balcony, dome, oculus), Gallery + Chrono Gate, six Portals, ReflectiveFloor, Inscription |
| `installations/` | The Helix of Progress: 41 plates for 2006–2046; bronze = recorded history, glass = projection |
| `atmosphere/` | Oculus light shaft, GPU-animated dust motes |
| `materials/` | Procedural textures (board-formed concrete, stone, coffers, lettering): no third-party assets |
| `navigation/` | `VisitorController` (in-canvas camera, inertia, collision, idle drift, glide) and `useVisitorInput` (DOM input) |
| `scene/` | Lighting plan, post-processing (three's own EffectComposer), performance governor |
| `state/` | Quality tiers, navigation/wayfinding, camera **director** (cinematic shots), interaction (presence/prompt/focus), journey |
| `hud/` | Wayfinding HUD, Lumen's speech bubble (`LumenCaption`), interaction prompt, exhibit label panel, touch joystick |
| `lumen/` | Lumen in 3D (`LumenRobot`: lantern, eye-lens, antenna, fins, beam), choice gates, script and guided-tour stops |
| `journey/` | `JourneyConductor`: intro → choice → guided/free, entering wings, exhibit focus, Cell orbit, stage sync |
| `audio/` | Synthesised ambience (room tone, Wing I heartbeat) and optional speech-synthesis voice |
| `rooms/medicine/` | Wing I — The Theatre of the Living Body (see below) |

## Wing I — Medicine & Human Health

"The Theatre of the Living Body": a low white nave (perforated, back-lit panels) opens into a tall oval theatre with back-lit alabaster walls, terrazzo floor, and lacquered ribs rising to a skylight. A shared heartbeat clock (`rooms/medicine/heartbeat.ts`) drives the ribs, the pool's rings, the Cell's nucleus and the optional sound.

- **The Cell** (centre): artistic installation; it opens as visitors approach; click/Enter for an orbit.
- **Four period alcoves**, chronological: 2006–2016 and 2016–2026 (left, travertine and bronze, *recorded history*), 2026–2036 and 2036–2046 (right, frosted glass and cool light, *projection*).
- **12 exhibit slots** (3 per alcove). Content comes from `src/data/exhibitions/medicine.ts`: set `slotId` (e.g. `medicine-2016-2026-2`) on an `Exhibition` and it appears on that plinth and in its label panel. Empty slots say "awaiting curated content"; nothing is invented.

## Adding the next wing

1. Add its geometry constants next to `MEDICINE` in `config/layout.ts` and include its walkable/zone logic.
2. Add its room id to `OPEN_WINGS` (this removes the portal's veil and opens the vestibule).
3. Build `rooms/<room>/` with its own materials, installation and period alcoves, and add the matching exhibition data file.

## Controls

- **Desktop:** drag to look · W A S D to walk · ← → or Q E to turn · Shift to walk faster · scroll to step · click the floor to glide · **Enter** to interact with what's in front of you · **Esc** to step back / skip the intro · **1 / 2** to choose Guided / Free
- **Touch:** drag to look · joystick to walk · tap the floor to glide

## Quality tiers

`high` (floor reflections, oculus shadows, bloom, MSAA) → `medium` (bloom, no reflections or shadows) → `low` (no post-processing). The starting tier comes from a hardware heuristic, and the governor steps down if the frame rate stays below 40 fps.

## Development URL parameters

- `?quality=high|medium|low` forces a tier and disables automatic degrading
- `?pose=x,z,yawDeg,pitchDeg` skips the arrival and starts at a viewpoint, e.g. `?pose=8,14,30,6`
- `?journey=free` skips Lumen's introduction (and the first-entry reveal), e.g. inside Wing I: `?journey=free&pose=35.57,28.37,-128.6,8`
