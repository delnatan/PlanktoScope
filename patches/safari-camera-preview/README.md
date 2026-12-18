# Safari camera preview fix

Applied to a PlanktoScope (HAT v3.3) on 2026-12-18. The camera preview was
blank in Safari, while `http://<planktoscope>:8889/cam` worked.

## Causes

1. **Video played but was never drawn.** Solid creates JSX elements by cloning
   a `<template>`. Safari played the cloned `<video>` (not paused,
   `readyState` 4, real pixels when copied to a canvas) but did not paint it.
   Videos made with `document.createElement` or `document.importNode` worked.
2. **Blank in the dashboard.** With the first problem fixed, the picture was
   still blank inside the dashboard's CSS-rotated iframe, except in full screen.

## Changes

- `frontend/src/pages/preview/Stream.jsx` (on this branch): creates the video
  with `document.createElement`, and accepts `?rotate=-90`. Only the video is
  rotated, not the zoom container, so dragging still follows the pointer.
- Dashboard `flows.json` (**not** on this branch: it belongs to the
  `fairscope/dashboard` submodule). `edit-dashboard.cjs` removes the iframe
  rotation and adds `?rotate=-90` in three nodes:

  | Node | View |
  | --- | --- |
  | `5fedc522b345193c` | Preview |
  | `6a0b3b7b9f767135` | Acquisition |
  | `db1ef284071e60a1` | Preview, Camera Calibration pop-up |

Both parts are needed for the dashboard.

## Reapplying (an OS update probably removes the fix)

On the PlanktoScope, with nothing running, and after backing up `Stream.jsx`,
`flows.json` and `frontend/dist`. Copy `Stream.jsx` and `edit-dashboard.cjs`
from this branch to `/tmp` first.

```sh
set -e
cd /opt/PlanktoScope
FLOWS=node-red/projects/dashboard/flows.json
node /tmp/edit-dashboard.cjs "$FLOWS" /tmp/flows.new.json
cat /tmp/Stream.jsx > frontend/src/pages/preview/Stream.jsx
(cd frontend && node node_modules/vite/bin/vite.js build --outDir dist.new)
cat /tmp/flows.new.json > "$FLOWS"
rm -rf frontend/dist && mv frontend/dist.new frontend/dist
sudo systemctl restart nodered
```

## Undoing

The originals and an undo script are on the device:
`bash /home/pi/preview-fix-backup-20261218/undo.sh`. This also drops dashboard
edits made after the fix.

## Open points

- The calibration view was black once in Safari, then worked. Cause unknown.
- PR #1021 still creates the video with JSX, so it likely has the first problem.
