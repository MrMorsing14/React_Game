# Asteroid Dodge

Dodge falling rocks for as long as possible. Drag your finger left and right to move the ship. The game ends when a rock hits you.

## How to run

```bash
cd Game
npm install
npx expo
```

Scan the QR code with the **Expo Go** app on your phone. To switch which game loads, edit `index.js`:

```js
import App from './App_4'; // change App_4 to any other file
```

---

## Constants

| Name | Value | Purpose |
|------|-------|---------|
| `HIT_W` | `30` | Width of the ship's physics hitbox in pixels |
| `HIT_H` | `46` | Height of the ship's physics hitbox in pixels |
| `SPAWN_MS` | `1300` | Milliseconds between each new rock spawning |

`SHIP_Y` is computed at runtime as `height - 110` so the ship sits near the bottom on any screen size.

---

## Key state

| Name | Type | Purpose |
|------|------|---------|
| `rocks` | `Rock[]` | Live rock positions synced from Matter.js each frame, fed to Skia for rendering |
| `gameOver` | `boolean` | Drives the game-over overlay and enables the tap-to-restart gesture |
| `score` | `number` | Seconds survived, incremented by a 1 s interval |
| `gameKey` | `number` | Incrementing this restarts the game by re-running the main `useEffect` |

---

## Key refs

| Name | Purpose |
|------|---------|
| `engineRef` | Holds the active Matter.js engine. Replaced on every restart. |
| `shipBodyRef` | The ship's Matter.js body. Repositioned every game loop tick to match the finger position. |
| `isGameOverRef` | Ref mirror of `gameOver` state. Used inside intervals and event handlers where the React state value would be stale. |
| `rockRadii` | `Map<bodyId, radius>` — stores each rock's radius when it spawns so the game loop can pass it to Skia without re-reading from Matter. |

---

## Shared values (Reanimated)

| Name | Purpose |
|------|---------|
| `shipX` | The ship's current X position. Written on the UI thread by the pan gesture, read on the JS thread by the game loop. Keeps ship movement smooth without going through React state. |
| `shipTransform` | Derived from `shipX`. Passed directly to the Skia `Group` so the ship re-renders on the UI thread without a React re-render. |

---

## Main logic (inside `useEffect`)

The effect re-runs whenever `gameKey` changes (i.e. on every restart). It sets up three intervals and tears them all down on cleanup.

**`gameLoop`** — runs every 16 ms (~60 fps)
- Moves the Matter.js ship body to match `shipX.value`
- Steps the physics engine forward by 16 ms
- Removes rocks that have fallen off the bottom of the screen
- Syncs surviving rock positions into React state so Skia can draw them

**`spawnTimer`** — runs every `SPAWN_MS` ms
- Creates a new rock at a random X position above the screen
- Gives it a downward velocity with a small random horizontal drift
- Stores its radius in `rockRadii` and adds it to the physics world

**`scoreTimer`** — runs every 1 s
- Increments `score` by 1 while the game is not over

**Collision event** (`Matter.Events.on 'collisionStart'`)
- Fires when any two bodies touch
- If one of them is labelled `'ship'`, sets `isGameOverRef.current = true` and calls `setGameOver(true)`

**Cleanup** (returned from `useEffect`)
- Clears all three intervals
- Calls `Matter.Engine.clear` to destroy all bodies

---

## Gestures

**`panGesture`** — runs as a UI-thread worklet
- Tracks the absolute X position of the finger and writes it to `shipX`
- `minDistance(0)` means it activates on the very first pixel of movement

**`tapGesture`** — runs on the JS thread, only `.enabled` when `gameOver` is true
- On tap, resets all state and increments `gameKey` to trigger a full restart
- Keeping refs out of this callback avoids a Reanimated worklet-serialization warning

Both gestures run simultaneously via `Gesture.Simultaneous`.

---

## Visuals (Skia)

All drawing happens inside a `<Canvas>` that fills the screen.

| Element | How it's drawn |
|---------|---------------|
| Stars | 70 random `Circle` elements generated once in `useMemo`, static |
| Rocks | One `Circle` per entry in `rocks` state, with an orange `Shadow` glow |
| Ship body | An SVG `Path` (triangle + two wings) inside a `Group` transformed by `shipTransform` |
| Cockpit | A small cyan `Circle` layered on top of the ship path |
| Engine exhaust | An orange `Circle` with a large blurred `Shadow` at the base of the ship |

Collision filters prevent rocks from colliding with each other (category `0x0001`, mask `0x0002`) — only the ship (category `0x0002`, mask `0x0001`) can be hit.
