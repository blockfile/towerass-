#!/usr/bin/env bash
# Run as the ascension service user from a reviewed checkout of main.
set -euo pipefail
base=/var/www/tower-ascension
cd "$base/repo"
test "$(id -un)" = ascension
test -r /etc/ascension/server.env
exec 9>"$base/.release.lock"
flock -n 9 || { echo "Another release is in progress" >&2; exit 1; }
commit=$(git rev-parse HEAD)
test "$commit" = "${1:?Pass the full commit ID to deploy}"
release=$(mktemp -d "$base/releases/${commit:0:12}.XXXXXX")
git archive "$commit" | tar -x -C "$release"
cd "$release"
npm ci --ignore-scripts --no-fund --no-audit
npm run build
test -s client/dist/index.html
node --check server/src/index.js
ln -s /etc/ascension/server.env server/.env
previous=$(readlink -f "$base/current" || true)
if [ -d "$previous/client/dist/assets" ]; then
  node deploy/retain-assets.mjs "$previous" "$release"
fi
activate() {
  ln -s "$1" "$base/.current-$$" || return 1
  mv -Tf "$base/.current-$$" "$base/current" || return 1
  pm2 startOrRestart "$base/current/deploy/ecosystem.config.cjs" --update-env || return 1
  for attempt in {1..35}; do
    if curl --max-time 2 -fs http://127.0.0.1:4100/api/health | grep -q '"ok":true' &&
       curl --max-time 2 -fs http://127.0.0.1:4100/ | cmp -s - "$1/client/dist/index.html"; then
      pm2 save
      return 0
    fi
    sleep 1
  done
  return 1
}
if ! activate "$release"; then
  echo "Release failed its health check" >&2
  if [ -d "$previous/server" ] && [ "$previous" != "$base/current" ]; then
    echo "Restoring the previous release" >&2
    activate "$previous"
  fi
  exit 1
fi
echo "Live release $commit"
