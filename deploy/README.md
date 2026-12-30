# Tower Ascension production

The public game runs at https://tower-ascension.online. Nginx redirects www to the main address and proxies the React build, API and WebSocket upgrades to one Express process. PM2 manages that process as the Linux user `ascension`. Multiple instances would split the live parties and fights.

## Release a reviewed commit

Push the reviewed commit to `main`. Check `/api/world` for active dungeon parties before restarting. A restart disconnects live players. Run the following on the server as root, replacing the placeholder with the full commit ID from `git rev-parse HEAD`.

```sh
curl -fsS https://tower-ascension.online/api/world
cd /var/www/tower-ascension/repo
runuser -u ascension -- git pull --ff-only origin main
runuser -u ascension -- bash deploy/release.sh FULL_COMMIT_ID
curl -fsS https://tower-ascension.online/api/health
```

The release script builds a fresh directory from tracked files, links the server environment, switches `current` and checks both the API and the built HTML. It attempts to restore the previous release if startup fails. Review database compatibility before reverting game code. Old builds under `releases/` are retained for rollback.

Tabs left open during a release may still request an earlier version of a floor or shop. Each build keeps the previous build's retired hashed assets available for seven days, checked at deployment. Hard links require releases on the same filesystem. Keep builds read-only after activation and build into a fresh directory each time. The private `retired-assets.json` tracks when each hash first went out of use.

## Host setup

- The Git checkout is in `/var/www/tower-ascension/repo`. The live app runs from `/var/www/tower-ascension/current` on Node 24. PM2 saves its process list under `/var/lib/ascension/.pm2` for the `pm2-ascension` systemd service.
- The server reads `/etc/ascension/server.env` through its `server/.env` symlink. Keep the file outside Git with mode 0640 and owner `root:ascension`. Set `NODE_ENV=production`, `BIND_HOST=127.0.0.1`, `PORT=4100`, `TRUST_PROXY=1`, `PUBLIC_ORIGIN=https://tower-ascension.online`, `MONGO_DB_NAME=ascension`, a unique `JWT_SECRET` and the authenticated `MONGODB_URI`.
- MongoDB runs as a single-member replica set named `rs0` on loopback. The application user has read and write access to the game database. The database persists across releases. Back up player data separately before schema changes.
- The Nginx site is in `/etc/nginx/sites-available/tower-ascension`. Review changes to `deploy/nginx.conf` separately, then install the site as root, run `nginx -t` and reload Nginx. The Certbot webroot is `/var/www/letsencrypt`. The `ascension-certbot.timer` service timer checks renewal twice daily.

## Check the services

```sh
systemctl status nginx mongod pm2-ascension ascension-certbot.timer
runuser -u ascension -- pm2 status
runuser -u ascension -- pm2 logs tower-ascension --lines 40 --nostream
certbot renew --dry-run --run-deploy-hooks
```
