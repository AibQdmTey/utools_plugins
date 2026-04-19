#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "[compareSort] cleaning dist/..."
rm -rf dist

echo "[compareSort] compiling TypeScript..."
npx tsc

echo "[compareSort] copying public/ assets..."
cp -R public/. dist/

echo "[compareSort] done -> $(pwd)/dist"
