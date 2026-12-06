#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

npm run test:livestream
npm run test:retired-presets
npm run test:audit
npm run lint
npm run build
