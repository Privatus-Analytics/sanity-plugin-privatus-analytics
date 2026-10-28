#!/bin/sh
# Builds a real Sanity Studio with this plugin and @sanity/dashboard inside
# Docker, so the plugin is checked against the published Sanity packages.
set -e
cd "$(dirname "$0")"
docker run --rm -v "$PWD":/plugin:ro node:22 sh -c '
  set -e
  cp -r /plugin /work && cd /work
  rm -rf node_modules test/studio/node_modules
  npm ci --no-audit --no-fund
  npm run typecheck && npm test && npm run build
  npm pack --silent
  cd test/studio
  npm install --no-audit --no-fund --legacy-peer-deps ../../sanity-plugin-privatus-analytics-*.tgz
  npm run build
  grep -l "privatus-analytics-widget" dist/static/*.js >/dev/null
  grep -l "/embed" dist/static/*.js >/dev/null
  echo "STUDIO BUILD OK"
'
