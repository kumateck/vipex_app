# Moving the Remaining Apache Sites to nginx

Status: **applied 2026-12-05 06:12 UTC.** nginx serves every site on ports 80 and 443; Apache is removed (configuration kept in `/etc/apache2` and `/root/apache2-config-2026-12-05.tgz`). Follows
[17-nginx-front-proxy-migration.md](17-nginx-front-proxy-migration.md), which moved the Vipex
apps and `rtc.vipexparcel.com`.

## Goal

nginx serves every HTTPS site directly, so Apache (prefork, `php7_module`) can be stopped. None
of the remaining sites runs PHP: each is a reverse proxy or a static folder, so no `php-fpm` is
needed. Port 80 stays on the current path (nginx → Apache `127.0.0.1:8180`, which redirects to
HTTPS) until a later step; this plan moves port 443 only.

## Files (repository `ops/nginx/`)

| File                                | Installed as                       | Purpose                                                                           |
| ----------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| `conf.d/site-maps.conf`             | `/etc/nginx/conf.d/site-maps.conf` | WebSocket map, shop cache lifetimes, vipexparcel.com header rules                 |
| `snippets/site-tls.conf`            | `/etc/nginx/snippets/`             | `127.0.0.1:4443` listener with PROXY protocol, real client IP, relative redirects |
| `snippets/site-proxy.conf`          | `/etc/nginx/snippets/`             | mod_proxy-equivalent headers, WebSocket upgrade, 300s timeouts, unlimited body    |
| `snippets/site-static.conf`         | `/etc/nginx/snippets/`             | no listings, dotfiles 404, gzip                                                   |
| `snippets/vipex-website.conf`       | `/etc/nginx/snippets/`             | nginx form of `/var/www/vipex_website/.htaccess`                                  |
| `sites-available/apache-sites.conf` | `/etc/nginx/sites-available/`      | one server block per site                                                         |
| `apache-sites.sh`                   | run from the copied folder         | `install`, `certs`, `check`, `move`, `undo`                                       |
| `finish-apache.sh`                  | run from the copied folder         | `run`: nginx takes port 80 and unknown names, Apache stops; `undo <backup>`       |

A name reaches its nginx block only when it is listed in `/etc/nginx/stream.d/moved-sites.map`
(included by the SNI router's map). Installing the files moves no traffic.

## Site translation (from the Apache vhosts read on 2026-12-05)

| Site                                                                                    | Apache                                                                                                                                                                | nginx                                                                   |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| admin.chipsoftgh.com                                                                    | proxy 10000 (Webmin), Host `localhost:10000`                                                                                                                          | same                                                                    |
| api.doubledluxuries.com, api.vipexparcel.com, app.gigiandsiri.com, old.vipexparcels.com | proxy 8012 / 8010 / 8989 / 9005, Host `localhost:<port>`                                                                                                              | same                                                                    |
| kumateck.com, www.kumateck.com                                                          | proxy 4000, Host `127.0.0.1:4000`                                                                                                                                     | same                                                                    |
| clintonstore, oryx, oryxapi (oryx certificate)                                          | proxy 3015 / 3011 / 8086, Host preserved, own logs                                                                                                                    | same, logs in `/var/log/nginx/`                                         |
| fitam.gigiandsiri.com, oryxmonitor.kumateck.com                                         | 60s timeout; oryxmonitor 6 MiB body limit                                                                                                                             | same                                                                    |
| app.vipexparcel.com, trademind.kumateck.com                                             | Host preserved, `X-Forwarded-Proto https`, `X-Forwarded-Port 443`                                                                                                     | same                                                                    |
| api.storage.kumateck.com (MinIO S3)                                                     | `nocanon`, encoded slashes kept                                                                                                                                       | path passed unchanged, request and response streamed                    |
| storage.kumateck.com (MinIO console)                                                    | WebSocket rewrite to 9001                                                                                                                                             | upgrade on the same upstream                                            |
| mail.kumateck.com (mailcow)                                                             | proxy 8444; WebSockets sent to 8443 (LiveKit's Caddy, now retired)                                                                                                    | everything to 8444                                                      |
| chipsoftgh.com, pokemon, pos, shop.doubledluxuries.com                                  | SPA: existing file or folder, else `/index.html`                                                                                                                      | `try_files $uri $uri/ /index.html`                                      |
| pos, shop.doubledluxuries.com                                                           | `.htaccess` ETag off and mod_expires table                                                                                                                            | `etag off`, `expires` by content type                                   |
| gigiandsiri.com                                                                         | plain static, `Options None`                                                                                                                                          | `try_files $uri $uri/ =404`                                             |
| vipexparcel.com, vipexparcels.com                                                       | `.htaccess` redirects, folder index without trailing slash, fallback page for `/track/<code>`, `/receipt/<code>` and `/r/<code>`, 404 page, cache and privacy headers | `snippets/vipex-website.conf`                                           |
| www.vipexparcel.com                                                                     | no HTTPS vhost (answered by Webmin's vhost and certificate)                                                                                                           | 301 to `https://vipexparcel.com/...` after `/home` and `/tracker` rules |
| www.vipexparcels.com                                                                    | no HTTPS vhost (same)                                                                                                                                                 | 301 to `https://vipexparcels.com`                                       |
| old.vipexparcel.com                                                                     | served the old app's source checkout, including `.env` and `.git`                                                                                                     | 410 Gone                                                                |

Behaviour that intentionally differs: dotfiles return 404 instead of being served or falling
back to `index.html`; folders without `index.html` return 403 instead of a listing; WebSockets
work on every proxied site (Apache 2.4.41 only upgraded the two sites with rewrite rules);
`X-Forwarded-For` carries only the real client address (Apache appended to a client-supplied
value).

## Findings that need action

1. **old.vipexparcel.com exposed secrets.** Apache's HTTPS vhost served `/var/www/vipex_app`
   with directory listings on: `/.env` (866 bytes, the file on disk) and `/.git/config` returned 200. The Apache logs show about 14,000 requests for `/.env` and `/.git` from ten addresses, so
   the file is treated as public. Blocked on 2026-12-05 (`deny-hidden-files.conf`, below; 403
   from outside). The file holds `DB_*`/`DATABASE_URL`, `JWT_SECRET`, `SESSION_SECRET` and AWS
   identifiers. None of the database password, JWT secret, session secret or database host
   appears in the `vipex_app_prod` or `vipex_app_dev` container settings, and the old database
   host no longer answers. The database password was shared with MariaDB `root`/`sekhani` and Postgres `postgres`; all three were rotated or locked on 2026-12-05 and the folder is archived in `/root/archive/`.
2. **www names had no certificate.** `www.vipexparcel.com`, `www.vipexparcels.com` and
   `www.chipsoftgh.com` resolve to the server, but their certificates did not list the www name,
   so browsers showed a certificate error. `apache-sites.sh certs` added the www names on
   2026-12-05 (webroot, through nginx's port-80 ACME location). `www.kumateck.com` has no DNS
   record, so it gets no certificate and is unreachable; add a DNS record first if it is wanted.
3. **Webmin is public.** admin.chipsoftgh.com is the busiest former Apache site (33,441
   requests in two log files), most likely login attempts. Its own port (10000) is closed from
   outside, so nginx is the only way in. nginx now gates it (`satisfy any`): addresses listed in
   `/etc/nginx/webmin-allow.conf` reach the Webmin login directly; everyone else first needs the
   nginx password in `/etc/nginx/webmin.htpasswd`. Both files exist only on the server;
   `apache-sites.sh install` refuses to run without the password file. Create them with:

   ```bash
   sudo bash -c 'read -p "nginx user for Webmin: " u; printf "%s:%s\n" "$u" "$(openssl passwd -apr1)" > /etc/nginx/webmin.htpasswd; chown root:www-data /etc/nginx/webmin.htpasswd; chmod 640 /etc/nginx/webmin.htpasswd'
   echo "allow 203.0.113.10;" | sudo tee /etc/nginx/webmin-allow.conf   # optional, your own address
   ```

4. **Three sites had no backend.** mail.kumateck.com (mailcow, 8444), api.vipexparcel.com (8010)
   and app.gigiandsiri.com (taskmanager, 8989) answered 503 on 2026-12-05. They are retired: see
   "Retired sites and host MongoDB" below.

### Immediate block for old.vipexparcel.com (Apache, before the move)

```bash
sudo bash -c '
cat > /etc/apache2/conf-available/deny-hidden-files.conf <<"EOF"
# No directory listings and no dotfiles (.env, .git) from any site served from /var/www.
<Directory /var/www/>
    Options -Indexes
</Directory>
<DirectoryMatch "^/var/www/.+/\.">
    Require all denied
</DirectoryMatch>
<FilesMatch "^\.">
    Require all denied
</FilesMatch>
EOF
a2enconf -q deny-hidden-files && apache2ctl configtest && systemctl reload apache2'
```

Expected from outside: `/.env`, `/.git/config` and `/` on old.vipexparcel.com return 403; the
other static sites are unchanged. Undo: `sudo a2disconf deny-hidden-files && sudo systemctl reload apache2`.

## Procedure

Copy the folder to the server from the repository root on a Mac:

```bash
scp -r ops/nginx adorablegigi@164.90.142.68:~/nginx-sites
```

Then on the server:

1. `sudo bash ~/nginx-sites/apache-sites.sh install` — backs up `/etc/nginx` to
   `/root/nginx-before-apache-sites-*.tgz`, installs the files, adds the map include, runs
   `nginx -t` and reloads; on failure it restores the backup.
2. `sudo bash ~/nginx-sites/apache-sites.sh certs` — adds the www names to the vipexparcel.com,
   vipexparcels.com, chipsoftgh.com and kumateck.com certificates.
3. For each batch: `check <n>` compares the answer of Apache (`127.0.0.1:8543`) and nginx
   (`127.0.0.1:4443`) for the batch's names and paths. Explain every `DIFF` line before
   `move <n>`; then test the public names. `undo <n>` sends the batch back to Apache.

| Batch | Names                                                                                                                                                               | Expected `DIFF` lines                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1     | app.gigiandsiri, fitam, clintonstore, old.vipexparcels, oryx, oryxapi, oryxmonitor, trademind, api.vipexparcel, app.vipexparcel, api.doubledluxuries, mail.kumateck | none (mailcow 503 on both)                                   |
| 2     | storage.kumateck, api.storage.kumateck, kumateck.com, www.kumateck.com, admin.chipsoftgh.com                                                                        | none                                                         |
| 3     | gigiandsiri.com, pokemon, pos, shop.doubledluxuries, chipsoftgh.com, www.chipsoftgh.com, old.vipexparcel.com                                                        | dotfile paths (404), old.vipexparcel.com (410)               |
| 4     | vipexparcel.com, www.vipexparcel.com, vipexparcels.com, www.vipexparcels.com                                                                                        | www names (Apache answered with Webmin), dotfile paths (404) |

### Finish: port 80, unknown names, Apache stopped

On 2026-12-05 every site answered plain HTTP with a 301 to `https://<same name><same path>`
(www.chipsoftgh.com, www.vipexparcel.com and www.vipexparcels.com to the bare name), so Apache
did no other work on port 80. `apache-sites.conf` now carries port-80 servers for the three www
names (with the ACME location) and a `default_server` on `127.0.0.1:4443` that closes
connections for names without a site (`return 444`); Apache used to answer those with Webmin
and a mismatched certificate.

After copying the latest `ops/nginx` and re-running `apache-sites.sh install`:

```bash
sudo bash ~/nginx-sites/nginx/finish-apache.sh run
```

It backs up `/etc/nginx` and the certbot hooks, changes the port-80 default server in
`vipex.conf` from proxying to Apache into `return 301 https://$host$request_uri`, points the SNI
router's `default` at `127.0.0.1:4443`, runs `nginx -t` (restores on failure), reloads nginx,
rewrites the certbot deploy hook to reload nginx only, and runs `systemctl disable --now apache2`.
Undo: `sudo bash ~/nginx-sites/nginx/finish-apache.sh undo <backup.tgz>` (path printed by `run`).
Apache's packages, vhosts and `php7_module` stay installed until a later clean-up.

### Clean-up: remove Apache (applied 2026-12-05)

Back up the Apache configuration, then preview the removal; only remove once the preview lists
nothing but Apache and its PHP module. `php7.4-cli` stays (scripts and cron jobs may use it).

```bash
sudo tar czf /root/apache2-config-$(date +%F).tgz -C /etc apache2
sudo apt-get -s remove apache2 apache2-bin apache2-data libapache2-mod-php7.4 | grep -E "^(Remv|The following)"
```

`apt-get remove` keeps the configuration files, so `apt-get install apache2 libapache2-mod-php7.4`
followed by `finish-apache.sh undo <backup>` brings the old setup back.

### Retired sites and host MongoDB (applied 2026-12-05)

**Status:** applied 2026-12-05: the three sites answer 410 since 07:39 UTC; the host MongoDB was
stopped, archived and removed at 07:41 UTC.

| Name or service             | Why it is retired                                                                                                                                                                                                                                       | Now                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| mail.kumateck.com           | kumateck.com mail is on Zoho (MX `mx.zoho.com`, SPF `include:zohomail.com`); `/opt/mailcow-dockerized` has no containers                                                                                                                                | nginx answers 410                                      |
| api.vipexparcel.com         | Nothing on the server runs on port 8010 (no unit, no container); Apache logged 19 requests                                                                                                                                                              | nginx answers 410                                      |
| app.gigiandsiri.com         | `taskmanager.service` (port 8989) was stopped and disabled; its `.env` holds the leaked secrets                                                                                                                                                         | nginx answers 410; unit file moved to `/root/archive/` |
| Host MongoDB 4.4 (`mongod`) | Out of support; no client connected. Only `/var/www/election_monitor_new/.env` and `/var/www/qcs_mobile/.env` point at it, neither app runs, and its databases (`qcs`, `qcs_mobile`) are under 1 MB. The `mongo:latest` container is separate and stays | stopped, data archived, packages removed               |

The certificates stay, so HTTPS still answers cleanly with 410 and renewals keep passing. The
folders `/opt/mailcow-dockerized`, `/var/www/taskmanager` and the MongoDB data folder are left on
disk; the MongoDB archive is `/root/archive/host-mongodb-4.4-2026-12-05.tgz`.

Before stopping `mongod`, the procedure checks that it has no established connection, that no
container mounts its data folder and that no process runs from either of those two app folders, and stops without changes otherwise. `certbot` must still link
to the snap before `apt-get autoremove` (the autoremove list includes the unused
`python3-certbot` 0.40 libraries and `apache2-utils`).

To bring a site back, restore its `location` block from git history and reinstall. To bring the
host MongoDB back, reinstall the `mongodb-org` 4.4 packages and unpack the archive over its data
folder before starting `mongod`.

## Test scenarios

- Proxied sites: `/` returns the same status through nginx as through Apache; real client IP in
  the backend logs; MinIO upload and presigned download through api.storage.kumateck.com; MinIO
  console login (WebSocket) on storage.kumateck.com.
- SPA sites: a deep route returns `index.html` (200); `/.env` returns 404.
- vipexparcel.com: `/home` → `/`, `/faq` → `/help`, `/tracker/X` → `/track/X`, `/help/` → `/help`,
  `/index.html` → `/`, query strings kept on every redirect; `/track/X` serves the fallback with
  `Cache-Control: no-store`, `X-Robots-Tag` and `Referrer-Policy: no-referrer`; `/assets/*`
  cached for a year; unknown paths return the 404 page with status 404.
- www.vipexparcel.com/anything → `https://vipexparcel.com/anything` with a valid certificate.
- old.vipexparcel.com → 410.
- mail.kumateck.com, api.vipexparcel.com, app.gigiandsiri.com → 410 over HTTPS with a valid
  certificate; `systemctl is-active mongod` → inactive; the `mongo:latest` container still running.

## Run log

| Date       | Step       | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-05 | block      | `deny-hidden-files.conf` enabled in Apache: old.vipexparcel.com `/.env`, `/.git/config`, `/` return 403 from outside; other sites unchanged. Old source folder moved to `/root/archive/`.                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-12-05 | install    | Files installed (backup `/root/nginx-before-apache-sites-2026-12-05-0535.tgz`). First attempt failed `nginx -t` (duplicate `proxy_read_timeout`) and was restored automatically; fixed by moving the defaults to server level.                                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-05 | certs      | www names added to vipexparcel.com, vipexparcels.com and chipsoftgh.com certificates; www.kumateck.com failed (no DNS record).                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-05 | batch 1    | `check 1`: nine sites identical, three with dead backends (8989, 8010, 8444) answer 503 on Apache and 502 on nginx. Moved; all twelve answer over HTTP/2 from outside with the same status and redirects.                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-12-05 | batch 2    | All five identical. Moved; MinIO upload and console login confirmed working.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-12-05 | batch 3    | Pages identical; dotfiles 403 (Apache block) vs 404 (nginx); old.vipexparcel.com 410. pos and shop now send the cache lifetimes from their `.htaccess` (Apache never applied them: mod_expires off). Moved.                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-12-05 | batch 4    | Apache never applied `/var/www/vipex_website/.htaccess` (overrides disabled): every unknown URL returned the home page with 200, against the website's own deployment rules. nginx applies the rules: redirects, 404 page with status 404, private headers on tracking and receipt pages, one-year caching for `/assets/`, gzip; www names redirect with valid certificates. Moved and verified from outside.                                                                                                                                                                              |
| 2026-12-05 | finish     | `finish-apache.sh run` at 05:52 UTC: Apache stopped and disabled. From outside, all 30 names answer HTTPS as before and HTTP with a 301 to the same path on HTTPS; ACME webroot answers on port 80; unknown names get the connection closed (nginx 1.18 cannot refuse the TLS handshake, so the vipexparcel.com certificate is shown first). `certbot renew --dry-run` with Apache off: every certificate succeeded. The printed `undo` was then run twice by mistake, restoring Apache each time; final `run` at 06:12 UTC (backup `/root/nginx-before-apache-stop-2026-12-05-0612.tgz`). |
| 2026-12-05 | webmin     | nginx gate on admin.chipsoftgh.com installed: one allowlisted address reaches the Webmin login directly, others need the nginx password first.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-05 | leak scope | The leaked password belongs to MariaDB `root@localhost` and `sekhani@localhost` and is used for the Postgres `postgres` user. MariaDB and Postgres listen on `127.0.0.1` only, so it was not usable from outside; no running process or container uses it. `chipmunk25/vipex-parcel` (password in `deploy.yml`) is private. Rotation in progress.                                                                                                                                                                                                                                          |
| 2026-12-05 | clean-up   | `apache2`, `apache2-bin`, `apache2-data`, `libapache2-mod-php7.4`, `libapache2-mod-php`, `php7.4`, `php` removed (`php` and `php7.4` too, so apt did not install `php7.4-fpm`); `php7.4-cli` kept. Sites still answer from outside.                                                                                                                                                                                                                                                                                                                                                        |
| 2026-12-05 | firewall   | ufw rules `Apache Full` and `8443/tcp` (retired LiveKit Caddy) deleted; `Nginx Full` and the plain 80/443 rules remain.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-12-05 | rotation   | MariaDB `root@localhost` given a new password (login via `unix_socket` or password, so `sudo mysql` needs none; old password line removed from `/root/.my.cnf`, backup kept); `sekhani@localhost` locked (reverted, see incident below); Postgres `postgres` given a new password. The archived and dead apps' `.env` files still hold the old value and need the new one if revived.                                                                                                                                                                                                      |
| 2026-12-05 | incident   | Locking `sekhani@localhost` broke sign-in on app.vipexparcel.com (07:10–07:20 UTC, 500 "Access denied, this account is locked"): the live app `/var/www/complete_vipex` (`vipex_latest.service`, port 8895) connects as `sekhani`, although its `.env` says `DB_USER=root`. Account unlocked; sign-in works. The app's real settings live in `/etc/systemd/system/vipex_latest.service` (`Environment=` lines override `.env`). Lesson: check which running process uses an account before locking or rotating it, not only which files name it.                                           |
| 2026-12-05 | rotation   | app.vipexparcel.com: `sekhani` given a random password and `JWT_SECRET` replaced in `vipex_latest.service`; `JWT_SECRET` and `SESSION_SECRET` replaced in `/var/www/complete_vipex/.env`; service restarted (users sign in again once). Verified: no leaked secret left in either file, `sekhani` no longer accepts the leaked password, sign-in works. `.env` still holds the old root password in its unused `DB_PASS`/`DATABASE_URL` lines (invalid since root was rotated). Backups `/root/vipex_latest.service.bak-*`, `/root/complete_vipex.env.bak-*`.                              |
| 2026-12-05 | retire     | mail.kumateck.com, api.vipexparcel.com and app.gigiandsiri.com answer 410 (install backup `/root/nginx-before-apache-sites-2026-12-05-0739.tgz`); app.vipexparcel.com still 200. The first install that morning reused the old file (the copy had not reached the server) and changed nothing.                                                                                                                                                                                                                                                                                             |
| 2026-12-05 | mongodb    | Guard passed (no client, no container on `/var/lib/mongodb`, neither app running). `mongod` stopped and disabled; data (503 MB on disk) archived to `/root/archive/host-mongodb-4.4-2026-12-05.tgz` (202 MB); `mongodb-org` 4.4.29 packages and apt source removed. `apt-get autoremove` removed 28 unused packages, including `python3-certbot` 0.40, `apache2-utils` (no `htpasswd` command now; use `openssl passwd`) and `mongodb-database-tools`. `taskmanager.service` moved to `/root/archive/`. Check: `mongod` inactive, certbot 5.10.0 (snap), `mongo:latest` container up.      |
