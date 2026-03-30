

# Fix AR Stability — Production-Quality Tracking

## Root Cause

The **#1 problem** is `filterBeta: 1000`. This is catastrophically wrong — it makes MindAR's OneEuroFilter hyper-responsive to every micro-movement, amplifying jitter instead of smoothing it. Community-proven production values are `filterMinCF: 0.0001; filterBeta: 0.001`.

The **#2 problem** is the custom components (`ar-smooth`, `adaptive-scale`, `viewport-clamp`) all fighting MindAR's built-in smoothing on every tick, creating a tug-of-war that makes things worse.

## Changes to `src/components/ARScene.tsx`

### 1. Fix MindAR filter settings
- Change `filterBeta` from `1000` → `0.001` (this alone fixes ~90% of jitter)
- Keep `filterMinCF: 0.0001`
- Increase `missTolerance` to `15`, `warmupTolerance` to `8`

### 2. Remove `ar-smooth` component
- MindAR already applies OneEuroFilter internally. Layering LERP on top creates a position tug-of-war — MindAR sets position, ar-smooth overrides it, MindAR overwrites next frame.

### 3. Remove `adaptive-scale` component
- Constantly changing scale every tick fights MindAR's natural transform hierarchy and adds visual instability. Content should use fixed relative sizes.

### 4. Remove `viewport-clamp` component
- Moving panels around every tick adds jitter. Instead, reposition panels closer to the card center so they don't clip screen edges.

### 5. Keep simplified `imu-fallback`
- Keep gyroscope hold during target loss (useful for brief occlusion)
- Simplify to just hold last position rather than applying gyro deltas (which can drift)

### 6. Reposition content layout
- Move all panels closer to card center to prevent edge clipping
- Video: `position="0.35 0.35 0.01"` (was `0.55 0.45`)
- Bio: `position="0 -0.45 0.01"` (was `-0.15 -0.55`)
- Capabilities: `position="0.35 -0.35 0.01"` (was `0.55 -0.45`)
- Name: `position="-0.25 0.4 0.01"` (was `-0.35 0.5`)

### 7. Remove per-tick component attributes from panels
- No more `adaptive-scale` or `viewport-clamp` attributes on child entities
- Keep entrance animations (they only fire once on `targetFound`)

## Technical Summary

The entire `registerCustomComponents()` function shrinks to just the `imu-fallback` component. The scene setup removes all custom component attributes from panels. The critical one-line fix is changing `filterBeta` from `1000` to `0.001`.

