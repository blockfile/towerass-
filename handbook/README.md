# The Ascension documentation

The site at [docs.tower-ascension.online](https://docs.tower-ascension.online/) is independent of the game server. It needs no database, account, wallet or API keys.

## Build and preview

Run these commands from the repository root with the project’s Node version and a clean dependency install.

```sh
npm ci
npm run docs:build
python -m http.server 5181 --bind 127.0.0.1 --directory handbook/dist
```

Open http://127.0.0.1:5181/ in a browser. Serve the site at the root of its own hostname. Direct file previews cannot load the search index or root-relative assets.

- Edit project history, patch notes and guides in `articles.mjs`. Keep simulation results separate from observations in live play.
- Edit generated references in `catalogue.mjs`. They read the game definitions in `shared/src`. Rebuild and publish alongside game data changes.
- Navigation, page markup, sitemap generation and link checks live in `build.mjs`. Add new top-level pages to the navigation. The build fails for missing pages, invalid search links, duplicate anchors or missing images.
- `site.js` handles search, filters and rank previews in the browser. The build copies local art, screenshots and licensed fonts. Only `dist/` is public.
- The prototype captures in `media/xfirst*.jpg` came from revision `baf034c`. The other `xnow*` and `gemHometown` captures preserve the connected expeditions release for Devlog #1.
- The Monk selection, fountain, crown, bay and town square screenshots and the silent arrival video came from a local test account on the 31 December build. Use a test account for future captures and check for personal details before publishing. Keep video playback user initiated and use `preload="none"` to limit mobile data use.

## Publish a release

Build in a clean checkout to avoid carrying removed files into a new release. The host uses the dedicated virtual host in `nginx.conf`. Provision its certificate with Certbot’s webroot at `/var/www/letsencrypt` before enabling the TLS block. Keep the game virtual host in place.

The following commands use a POSIX shell and an existing SSH host alias set in `DOCS_HOST`. Upload only the generated static site. Each release uses a new directory. The final rename switches the entire site together.

```sh
set -eu
release=$(git rev-parse --short=12 HEAD)
base=/var/www/tower-ascension
npm run docs:build
ssh "$DOCS_HOST" "mkdir -p $base/docs-releases && mkdir $base/docs-releases/$release"
tar -C handbook/dist -czf - . | ssh "$DOCS_HOST" "tar -xzf - -C $base/docs-releases/$release"
ssh "$DOCS_HOST" "cd $base && test -s docs-releases/$release/search.json && ln -s docs-releases/$release docs-next-$release && mv -Tf docs-next-$release docs-current"
curl -fsS https://docs.tower-ascension.online/devlog/ >/dev/null
curl -fsS https://docs.tower-ascension.online/floors/100/ >/dev/null
```

For rollback, point the symlink to the previous release using the same rename. Static updates require no game service restart. If changing Nginx configuration, test with `nginx -t` before reloading. Check search, mobile navigation, images and deep links after deployment.
