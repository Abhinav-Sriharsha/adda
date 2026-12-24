#!/bin/sh
# Kokoro 82M at full quality, open weights (Apache 2.0). Pinned and checked, so a changed file is refused.
set -e
mkdir -p models && cd models
BASE=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -f "$f" ] || curl -sSL --fail -o "$f" "$BASE/$f"; done
sha256sum -c - <<'S'
7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5  kokoro-v1.0.onnx
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices-v1.0.bin
S
cd .. && python pipeline/prepare_voice_model.py
