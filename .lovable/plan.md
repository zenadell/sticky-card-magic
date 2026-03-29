

# Advanced AR Stability: Hybrid Tracking & Smart Layout

From your screenshot, I can see the AR is working (content is showing anchored to the card) but the tracking quality needs significant improvement — content jitters, panels get cut off at screen edges, and text scales awkwardly at close range.

## What We'll Build

Four new A-Frame components registered before the scene builds, all running inside `ARScene.tsx`:

### 1. Position & Rotation Smoothing (LERP Filter)
- Register an `ar-smooth` A-Frame component that intercepts the raw MindAR position/rotation updates
- Apply Linear Interpolation (LERP) with configurable weight (0.8 new, 0.2 old) on every tick
- On `targetLost`, hold last known position for ~500ms using decay factor before hiding — prevents "snap away"
- Attach this component to the anchor entity

### 2. Distance-Adaptive Scaling
- Register an `adaptive-scale` A-Frame component on each child panel
- Each tick: read the anchor's world-space scale (MindAR scales the target based on distance)
- Compute an inverse scale factor clamped between 0.5× and 2.0× so panels maintain ~consistent screen size
- Text panels shrink when card is very close, grow when card is far — always readable

### 3. Viewport Edge Clamping
- Register a `viewport-clamp` A-Frame component on panels positioned off-center (video, capabilities)
- Each tick: project the panel's 3D world position to 2D screen coordinates using the camera's projection matrix
- If the panel's projected bounds exceed viewport edges (with margin), shift its local position to the opposite side of the anchor
- Smoothly animate the repositioning via LERP to avoid jarring jumps

### 4. Gyroscope-Assisted Hold (Device Motion Fallback)
- Register an `imu-fallback` component on the anchor
- Listen to `deviceorientation` events and maintain a running orientation estimate
- When MindAR fires `targetLost`, use the gyro delta to continue updating the anchor's rotation for a grace period (~1s)
- When `targetFound` fires again, blend back to visual tracking smoothly

## Changes to `src/components/ARScene.tsx`

- **Before `buildScene()`**: Register all 4 custom A-Frame components via `AFRAME.registerComponent()` (idempotent — check `AFRAME.components[name]` first)
- **Anchor entity**: Add `ar-smooth` and `imu-fallback` components
- **Each child panel**: Add `adaptive-scale` and `viewport-clamp` components
- **MindAR config**: Keep existing `filterMinCF: 0.0001; filterBeta: 1000` (already good), increase `missTolerance` to 10 for longer hold during tracking loss
- **Scanning overlay**: Hide on `targetFound`, show on `targetLost` with delay

## Technical Details

```text
Scene Graph:
  a-scene [mindar-image]
    a-camera
    a-entity [mindar-image-target, ar-smooth, imu-fallback]
      ├─ a-entity namePanel   [adaptive-scale, viewport-clamp]
      ├─ a-plane  videoPlane  [adaptive-scale, viewport-clamp]
      ├─ a-entity bioPanel    [adaptive-scale, viewport-clamp]
      └─ a-entity capsPanel   [adaptive-scale, viewport-clamp]
```

**LERP formula**: `newPos = prevPos + (targetPos - prevPos) * weight`
**Inverse scale**: `childScale = clamp(baseScale / anchorWorldScale, 0.5, 2.0)`
**Screen projection**: `vector.project(camera)` → NDC coords → check against ±0.85 threshold

All changes are in a single file: `src/components/ARScene.tsx`. No new dependencies needed — everything uses A-Frame's component system and browser DeviceOrientation API.

