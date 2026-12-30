#!/bin/bash
set -e
cd "$(dirname "$0")/.."

echo "=== Step 1: Generating 1024x1024 Taiwanese Product Label PNGs ==="
python3 blender_pipeline/generate_textures.py

echo "=== Step 2: Running Blender 4.x Headless PBR Modeling & GLB Export ==="
BLENDER_BIN="/Applications/Blender.app/Contents/MacOS/Blender"
if [ ! -x "$BLENDER_BIN" ]; then
  BLENDER_BIN="$(which blender)"
fi

"$BLENDER_BIN" --background --python blender_pipeline/generate_all_assets.py

echo "=== Done! All 24 photorealistic .glb models are ready in public/models/ ==="
ls -lh public/models/*.glb
