# nginx Front Proxy Migration

Status: **phases 0–4 applied on 2026-12-04; Apache retired on 2026-12-05.** nginx serves every
site on ports 80 and 443 (the remaining Apache sites moved in
[18-apache-sites-to-nginx.md](18-apache-sites-to-nginx.md)); Apache is stopped and disabled. Each
phase lists the commands an operator ran; dates and outcomes are under "Run log" below. Sections
that mention Apache on `127.0.0.1:8180`/`8543` describe the state between the two migrations.

## Why

Production Apache runs the prefork MPM with mod_php. Every connection holds a whole Apache
process, including proxied API requests, idle keep-alive time and WebSocket tunnels. Receiver
Cashier and Receiver Handover screens check for changes every 4–7.5 seconds, so worker use grows
with the number of open screens and reached `MaxRequestWorkers` on December 4
([frontend request optimization](06-frontend-request-optimization.md)). nginx is event-driven: one
process holds thousands of idle connections, so open screens and WebSockets stop consuming
Apache workers.

## Target layout

```
clients ──► nginx :443 (stream, reads the TLS server name only)
              ├── Vipex names ──► nginx 127.0.0.1:4443 (TLS) ──► Bun containers
              │                     app.vipexparcels.com         → 127.0.0.1:11003 (vipex_app_prod)
              │                     testing.app.vipexparcel.com  → 127.0.0.1:11000 (vipex_app_dev)
              │                     rtc.vipexparcel.com          → 127.0.0.1:7880 (LiveKit signalling)
              └── any other name ──► Apache 127.0.0.1:8543 (unchanged TLS vhosts, PROXY protocol)
clients ──► nginx :80
              ├── Vipex names ──► redirect to https (+ ACME challenges)
              └── any other name ──► Apache 127.0.0.1:8180 (X-Forwarded-For)
```

Domains move to nginx one at a time: add a name to the stream map and an nginx server block,
reload. Apache keeps every site not yet moved, with its own certificates and `.htaccess`.

Client IP handling: the API reads the **first** `X-Forwarded-For` value. nginx overwrites the
header with the real client address (it does not append), so clients can no longer spoof the
address used by self-service and public rate limits. Apache sites get the real address through
PROXY protocol (443) or `X-Forwarded-For` from 127.0.0.1 (80) via `mod_remoteip`
(requires Apache 2.4.31+).

Limits chosen: request bodies up to 100 MB (largest app upload is 12 MB), API reads up to
120 s, WebSocket (`/v1/communication/ws`) reads up to 1 h; Bun sends WebSocket pings.

## Server facts (inventory, 2026-12-04)

- Ubuntu 20.04.6, Apache 2.4.41 prefork with mod_php 7.4, `proxy_wstunnel` loaded,
  `remoteip` not loaded, no Virtualmin, no `.htaccess` under enabled document roots. 8 CPUs, 16 GB.
- About 80 Apache name-based vhosts, all on `*:80` / `*:443`. Many are inactive and their
  certificates expired; they stay on Apache and are moved or disabled one at a time.
- Ports 8080 (`oryx-erp-api`) and 8081 (`adminer`) are taken by Docker, and Apache's local status
  listens on 127.0.0.1:8099. Apache therefore moves to **127.0.0.1:8180** and **127.0.0.1:8543**.
- Vipex containers: `vipex_app_prod` on 11003 and `vipex_app_dev` on 11000. The deploy action
  (`.github/actions/deploy-container/action.yml`) publishes them on **127.0.0.1 only**
  (`-p 127.0.0.1:<host_port>:<container_port>`), so the internet reaches them only through nginx
  and its client-IP handling. A container started before this change stays on `0.0.0.0` until
  its next deploy or the manual re-bind below. Check with
  `sudo docker ps --format "{{.Names}} {{.Ports}}" | grep vipex` (expect `127.0.0.1:11003->`)
  and, from another machine, `curl -m 5 http://<server-ip>:11003/health` (expect a timeout or
  connection refused).
- Certificates `app.vipexparcels.com` and `testing.app.vipexparcel.com` exist under
  `/etc/letsencrypt/live/<name>/`. certbot 5.10 (snap) renews through `snap.certbot.renew.timer`.
- Ports 4443, 8180, 8543, 9080 and 9443 are free. LiveKit's Caddy (\_:8443, 127.0.0.1:2019) was retired
  on 2026-12-05 (see run log). LiveKit uses 5349, 7880 and 7881; it serves TURN over TLS on 5349
  itself from `certs/turn-fullchain.pem` and `certs/turn-privkey.pem`, which certbot's
  `turn.vipexparcel.com` certificate refreshes through the deploy hook
  `/usr/local/sbin/livekit-turn-cert.sh` (copies the files, restarts the LiveKit container, which drops
  calls in progress for a few seconds once per renewal). `rtc.vipexparcel.com` (LiveKit signalling) moved to nginx on
  2026-12-04: `/etc/nginx/sites-available/rtc.conf` proxies to 127.0.0.1:7880 (`/rtc` as a
  WebSocket with 1h timeouts), replaces LiveKit's CORS headers with
  `Access-Control-Allow-Origin: https://testing.app.vipexparcel.com` as Apache did, and logs to
  `/var/log/nginx/rtc\__.log`. Its Apache vhost is disabled. Rollback:
  `sudo sed -i '/rtc.vipexparcel.com \*127.0.0.1:4443;/d' /etc/nginx/stream.d/sni-router.conf && sudo systemctl reload nginx && sudo a2ensite rtc.vipexparcel.com && sudo systemctl reload apache2`.
- apt sources (2026-12-04): the mosh PPA and MongoDB 4.4 lists moved to
  `/root/apt-sources-disabled/`, the MariaDB 10.5 mirror line commented out in
  `/etc/apt/sources.list`, the Yarn key refreshed; `apt-get update` is clean. MariaDB 10.5 and
  MongoDB 4.4 were end of life; the host MongoDB was removed on 2026-12-05 (doc 18) and the
  MariaDB upgrade is planned in [doc 19](19-mariadb-10-11-upgrade.md).
- Some sites, including `vipexparcel.com`, are files served from folders under `/var/www`
  rather than proxied containers. When one moves to nginx it needs `root /var/www/<folder>;`
  (and PHP-FPM if it runs PHP) instead of `proxy_pass`. Map them before moving:
  `sudo sh -c 'grep -HiE "^\s*DocumentRoot" /etc/apache2/sites-enabled/*.conf'` and
  `ls /var/www`.
- The `qcsghana.com` sites are being retired (several certificates already expired); they are
  not migrated and are disabled on Apache instead.
- **47 enabled vhost files set `ProxyRequests On`**, which turns Apache into a forward proxy. It is
  not needed for `ProxyPass`; see "Phase 0.5". 2026-12-04: a forward request returned `301` from
  the default vhost (which has no `ProxyRequests On`), so the proxy was most likely not reachable;
  the setting was turned off anyway.

## Phase 0 — inventory (read-only)

```bash
sudo bash -c '. /etc/os-release; echo "$PRETTY_NAME"; apache2ctl -v | head -1
apache2ctl -M 2>/dev/null | grep -E "mpm|php|proxy|ssl|remoteip"; apache2ctl -S 2>&1
grep -lE "vipexparcel" /etc/apache2/sites-enabled/*.conf; ls /etc/letsencrypt/live
ss -ltnp | grep -E ":(80|443|4443|8180|8543|9080|9443|11000|11003)\b"
docker ps --format "{{.Names}}\t{{.Ports}}" | grep vipex; apt-cache policy nginx | head -3
[ -e /usr/sbin/policy-rc.d ] && echo "policy-rc.d exists" || true'
```

Stop and review before Phase 1 if any of these hold: Apache older than 2.4.31; a vhost bound to a
specific IP instead of `*` (`apache2ctl -S`); ports 4443, 8180, 8543, 9080 or 9443 already in use;
Virtualmin manages these domains; the Vipex certificate names differ from the paths below;
`policy-rc.d exists` is printed (Phase 1 would overwrite it); an Apache vhost file serving an app
name also serves another domain (for example the public `vipexparcels.com` website), because the
cutover disables the whole file; the Apache app vhosts set headers or rules (HSTS, redirects,
`Alias`) that the nginx blocks below do not yet reproduce.

## Phase 0.5 — close the open forward proxy (independent of nginx)

`ProxyRequests On` lets anyone send `GET http://other-site/` through this server, which can be
abused for spam or attacks and consumes Apache workers. Reverse proxying (`ProxyPass`) works with
it off. Check whether it is being used, then turn it off:

```bash
curl -s -o /dev/null -w "forward proxy test: %{http_code}\n" -x http://127.0.0.1:80 http://example.com/
sudo sh -c 'cat /var/log/apache2/*access.log' | grep -cE '"(GET|POST|HEAD) https?://'
sudo tar czf /root/apache2-before-proxyrequests-$(date +%F-%H%M).tgz /etc/apache2
sudo sh -c 'for f in /etc/apache2/sites-enabled/*.conf; do [ -e "$f" ] && sed -i --follow-symlinks -E "s/^(\s*)ProxyRequests\s+On/\1ProxyRequests Off/" "$f"; done'
sudo sh -c 'grep -lE "^\s*ProxyRequests\s+On" /etc/apache2/sites-enabled/*.conf 2>/dev/null | wc -l'
sudo apache2ctl configtest && sudo systemctl reload apache2
curl -s -o /dev/null -w "after: %{http_code}\n" -x http://127.0.0.1:80 http://example.com/
```

The `wc -l` count must be 0 (GNU sed stops at the first dead link, so the loop skips them). A `200` before means the proxy was open; after the change it must be `400`/`403`/`404`, never `200`
with example.com content. Rollback: restore the backup and reload. After the nginx cutover, nginx
sends Apache only relative request paths, which also blocks forward-proxy use.

## Phase 1 — install nginx without starting it

The policy file stops the package from starting nginx while Apache still holds ports 80/443.
`apt-get update` reports errors from broken third-party sources on this server (mosh PPA and
MariaDB 10.5 return 404; MongoDB 4.4 and Yarn keys are invalid). The Ubuntu sources still update,
so the install runs separately (`;`, not `&&`). Repairing those sources is a separate task.

```bash
printf '#!/bin/sh\nexit 101\n' | sudo tee /usr/sbin/policy-rc.d >/dev/null && sudo chmod +x /usr/sbin/policy-rc.d
sudo apt-get update; sudo apt-get install -y nginx libnginx-mod-stream
sudo rm /usr/sbin/policy-rc.d
sudo systemctl disable nginx && sudo rm -f /etc/nginx/sites-enabled/default
sudo mkdir -p /etc/nginx/stream.d /var/www/letsencrypt
ls /etc/nginx/modules-enabled | grep -q stream || sudo ln -sf /usr/share/nginx/modules-available/mod-stream.conf /etc/nginx/modules-enabled/50-mod-stream.conf
```

On this server the package did not enable the stream module (installed while start-up was
blocked), so `nginx -t` reported `unknown directive "stream"` until the link above existed.

## Phase 2 — nginx configuration (on test ports 9443/9080)

Add the stream include once, outside the `http {}` block, and raise connection limits:

```bash
grep -q 'stream.d' /etc/nginx/nginx.conf || echo 'stream { include /etc/nginx/stream.d/*.conf; }' | sudo tee -a /etc/nginx/nginx.conf
sudo sed -i 's/worker_connections [0-9]*;/worker_connections 8192;/' /etc/nginx/nginx.conf
grep -q worker_rlimit_nofile /etc/nginx/nginx.conf || sudo sed -i '1i worker_rlimit_nofile 32768;' /etc/nginx/nginx.conf
```

`/etc/nginx/stream.d/sni-router.conf`:

```nginx
map $ssl_preread_server_name $tls_backend {
    app.vipexparcels.com         127.0.0.1:4443;
    testing.app.vipexparcel.com  127.0.0.1:4443;
    default                      127.0.0.1:8543;
}
server {
    listen 9443;
    listen [::]:9443;
    ssl_preread on;
    proxy_pass $tls_backend;
    proxy_protocol on;
    proxy_connect_timeout 5s;
    proxy_timeout 1h;
}
```

`/etc/nginx/snippets/vipex-proxy.conf`:

```nginx
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Forwarded-For $remote_addr;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header X-Forwarded-Port 443;
```

`/etc/nginx/sites-available/vipex.conf`:

```nginx
upstream vipex_prod    { server 127.0.0.1:11003; keepalive 32; }
upstream vipex_testing { server 127.0.0.1:11000; keepalive 8; }

server {
    listen 9080;
    listen [::]:9080;
    server_name app.vipexparcels.com testing.app.vipexparcel.com;
    location /.well-known/acme-challenge/ { root /var/www/letsencrypt; }
    location / { return 301 https://$host$request_uri; }
}

server {
    listen 9080 default_server;
    listen [::]:9080 default_server;
    server_name _;
    location / {
        proxy_pass http://127.0.0.1:8180;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto http;
    }
}

server {
    listen 127.0.0.1:4443 ssl http2 proxy_protocol;
    server_name app.vipexparcels.com;
    set_real_ip_from 127.0.0.1;
    real_ip_header proxy_protocol;
    ssl_certificate     /etc/letsencrypt/live/app.vipexparcels.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.vipexparcels.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:VIPEX:10m;
    client_max_body_size 100m;
    access_log /var/log/nginx/vipex_prod_access.log;
    error_log  /var/log/nginx/vipex_prod_error.log;

    location = /v1/communication/ws {
        proxy_pass http://vipex_prod;
        include snippets/vipex-proxy.conf;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 1h;
        proxy_send_timeout 1h;
    }
    location /v1/ {
        proxy_pass http://vipex_prod;
        include snippets/vipex-proxy.conf;
        proxy_set_header Connection "";
        proxy_read_timeout 120s;
    }
    # SPA fallback, same as the Apache rule: browser navigation (Accept: text/html) outside /v1/
    # loads "/" so React Router handles the path. The query string is kept.
    location / {
        if ($http_accept ~* "text/html") { rewrite ^ / break; }
        proxy_pass http://vipex_prod;
        include snippets/vipex-proxy.conf;
        proxy_set_header Connection "";
        proxy_read_timeout 120s;
    }
}

# Testing: same as the Apache testing vhost (no SPA fallback rule there).
server {
    listen 127.0.0.1:4443 ssl http2 proxy_protocol;
    server_name testing.app.vipexparcel.com;
    set_real_ip_from 127.0.0.1;
    real_ip_header proxy_protocol;
    ssl_certificate     /etc/letsencrypt/live/testing.app.vipexparcel.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/testing.app.vipexparcel.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:VIPEX:10m;
    client_max_body_size 100m;
    access_log /var/log/nginx/vipex_test_access.log;
    error_log  /var/log/nginx/vipex_test_error.log;

    location = /v1/communication/ws {
        proxy_pass http://vipex_testing;
        include snippets/vipex-proxy.conf;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 1h;
        proxy_send_timeout 1h;
    }
    location / {
        proxy_pass http://vipex_testing;
        include snippets/vipex-proxy.conf;
        proxy_set_header Connection "";
        proxy_read_timeout 120s;
    }
}
```

These blocks reproduce the Apache vhosts read on 2026-12-04 (`app.vipexparcels.com-le-ssl.conf`,
`testing.app.vipexparcel.com-le-ssl.conf`): preserved Host, `X-Forwarded-Proto: https`,
`X-Forwarded-Port: 443`, the WebSocket path, the production SPA fallback and separate logs. The
port-80 vhosts only redirected to HTTPS. Then enable and start on the test ports:

```bash
sudo ln -s /etc/nginx/sites-available/vipex.conf /etc/nginx/sites-enabled/vipex.conf
sudo nginx -t && sudo systemctl start nginx
curl -sS --resolve app.vipexparcels.com:9443:127.0.0.1 https://app.vipexparcels.com:9443/health
curl -sSI --resolve app.vipexparcels.com:9443:127.0.0.1 https://app.vipexparcels.com:9443/ | head -5
curl -sS -o /dev/null -w "%{http_code}\n" -H "Accept: text/html" --resolve app.vipexparcels.com:9443:127.0.0.1 https://app.vipexparcels.com:9443/parcels
curl -sS --resolve testing.app.vipexparcel.com:9443:127.0.0.1 https://testing.app.vipexparcel.com:9443/health
```

The `/parcels` check must return 200 (SPA fallback). WebSocket routing check (expect `101`, or an
app response such as `400`/`401`; never `502`/`504`):

```bash
curl -sS -o /dev/null -w "%{http_code}\n" --max-time 5 --http1.1 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" --resolve app.vipexparcels.com:9443:127.0.0.1 https://app.vipexparcels.com:9443/v1/communication/ws
```

All checks must succeed before Phase 3. Public traffic is still on Apache.

## Phase 3 — cutover (quiet hour, a few seconds of downtime)

`sites-enabled` contains links to deleted files (`api.bekaaluminium.com*.conf`, `mailu.conf`).
Apache ignores them, but `sed --follow-symlinks` stops on them, so remove them first:

```bash
sudo find /etc/apache2/sites-enabled -xtype l -print
sudo find /etc/apache2/sites-enabled -xtype l -delete
```

```bash
sudo tar czf /root/apache2-before-nginx-$(date +%F-%H%M).tgz /etc/apache2
sudo a2enmod remoteip
printf 'RemoteIPHeader X-Forwarded-For\nRemoteIPInternalProxy 127.0.0.1 ::1\n' | sudo tee /etc/apache2/conf-available/remoteip-nginx.conf >/dev/null
sudo a2enconf remoteip-nginx
sudo sed -i 's/^\(\s*\)Listen 443\b/\1Listen 127.0.0.1:8543/; s/^\(\s*\)Listen 80\b/\1Listen 127.0.0.1:8180/' /etc/apache2/ports.conf
sudo sh -c 'for f in /etc/apache2/sites-enabled/*.conf; do sed -i --follow-symlinks -E "s/<VirtualHost [^>]*:443>/<VirtualHost *:8543>\n    RemoteIPProxyProtocol On/; s/<VirtualHost [^>]*:80>/<VirtualHost *:8180>/" "$f"; done'
for s in $(sudo sh -c 'grep -lE "Server(Name|Alias)\s+(app\.vipexparcels\.com|testing\.app\.vipexparcel\.com)\b" /etc/apache2/sites-enabled/*.conf'); do sudo a2dissite "$(basename "$s" .conf)"; done
sudo sed -i 's/listen 9443;/listen 443;/; s/listen \[::\]:9443;/listen [::]:443;/' /etc/nginx/stream.d/sni-router.conf
sudo sed -i 's/listen 9080/listen 80/; s/listen \[::\]:9080/listen [::]:80/' /etc/nginx/sites-available/vipex.conf
sudo apache2ctl configtest && sudo nginx -t && sudo systemctl restart apache2 && sudo systemctl restart nginx && sudo systemctl enable nginx
```

Verify immediately:

```bash
sudo ss -ltnp | grep -E ":(80|443|8180|8543)\b"
curl -sS https://app.vipexparcels.com/health && curl -sSI http://app.vipexparcels.com | head -3
```

Then load one other (Apache) domain over HTTPS and HTTP, open Receiver Cashier and a chat
screen, and confirm the app's logged client IPs are real addresses, not 127.0.0.1.

## Rollback

Never delete `/etc/apache2` before the backup is confirmed. The backup lookup must run as root
(`/root` is not readable by the operator account):

```bash
sudo systemctl stop nginx; sudo systemctl disable nginx
sudo sh -c 'B=$(ls -t /root/apache2-before-nginx-*.tgz 2>/dev/null | head -1); [ -s "$B" ] || { echo "NO BACKUP FOUND - stop"; exit 1; }; echo "restoring $B"; mv /etc/apache2 /etc/apache2.failed-$(date +%H%M) && tar xzf "$B" -C / && apache2ctl configtest && systemctl restart apache2'
```

Phase 3 step 2 (Apache preparation and backup) must complete before step 3. On 2026-12-04 step 3
ran without step 2; nginx could not bind 80/443 and Apache kept serving. The earlier rollback
command then deleted `/etc/apache2` because its backup lookup ran without root and found nothing;
Apache kept running from memory and `/etc/apache2` was restored from the Phase 0.5 backup.

## Phase 4 — certificate renewal (applied 2026-12-04)

Every certificate renews with the **webroot** authenticator. nginx answers
`/.well-known/acme-challenge/` from `/var/www/letsencrypt` on port 80 for every name (the Vipex
server block and the `default_server` block both have the location), so renewal works whether a
site is served by nginx or by Apache. The Apache authenticator no longer works: it needs Apache on
port 80 and fails with "Unable to find a virtual host listening on port 80".

The shared deploy hook `/etc/letsencrypt/renewal-hooks/deploy/reload-web.sh` reloads Apache and
nginx after any renewal. The Vipex certificates also carry `--deploy-hook "systemctl reload nginx"`.

Switch a certificate (certbot 5.10 from snap; `reconfigure` runs a test renewal and saves only if
it passes):

```bash
sudo certbot reconfigure -n --cert-name <name> --webroot -w /var/www/letsencrypt
sudo grep -l "^authenticator = apache" /etc/letsencrypt/renewal/*.conf   # expect nothing
sudo certbot renew --dry-run 2>&1 | tail -8
```

A new certificate for a site on either server:
`sudo certbot certonly --webroot -w /var/www/letsencrypt -d <name>`. Failure cases: `NXDOMAIN`
(no DNS record) or an `Invalid response` from another IP (DNS points elsewhere); retire the
certificate by moving its renewal file to `/root/letsencrypt-renewal-retired/`.

## Closing the direct container ports

The deploy action publishes the Vipex containers on 127.0.0.1 only. The binding changes when a
container is next deployed: `testing.app` on the next run of `docker-deploy.yml`, production on
the next run of `docker-promote-production.yml`. Until then, block outside access to the ports
with Docker's `DOCKER-USER` chain. It only filters traffic arriving from outside (nginx connects
over loopback, which this chain does not see) and is lost on reboot, which is fine because the
redeploy replaces it:

```bash
for p in 11000 11003; do sudo iptables -C DOCKER-USER -p tcp -m conntrack --ctorigdstport $p --ctdir ORIGINAL -j DROP 2>/dev/null || sudo iptables -I DOCKER-USER -p tcp -m conntrack --ctorigdstport $p --ctdir ORIGINAL -j DROP; done
sudo iptables -L DOCKER-USER -n --line-numbers
curl -sS https://app.vipexparcels.com/health; echo
```

The Vipex containers now publish on `127.0.0.1` (both redeployed 2026-12-04), so 11000 and 11003
need no rule.

### Other Docker-published ports (blocked 2026-12-04)

An outside scan found other containers on the server published on `0.0.0.0`, which Docker opens
past ufw: Postgres 5433, MongoDB 27018, RedisInsight 5540, Adminer 8081, RabbitMQ 5672/15672,
MinIO 9000/9001 and the apps on 8080, 8086, 8087, 2000, 3005, 3006, 3007, 3011, 3015, 3020,
4000 and 6001–6004. All 23 are dropped in `DOCKER-USER` for traffic from outside. Apache proxies
to 3011, 3015, 3020, 4000, 8086, 9000 and 9001 over loopback, which is unaffected; kumateck.com,
`app.vipexparcels.com/health` and vipexparcel.com returned 200 after the block, and an outside
scan shows every listed port closed while 80, 443 and LiveKit's 7881 and 5349 stay open (8443 was Caddy's, retired 2026-12-05).

The rules are lost on reboot. Re-apply them at boot with a one-shot unit that runs after Docker:

```bash
sudo tee /usr/local/sbin/docker-user-block.sh >/dev/null <<'SH'
#!/bin/sh
# Drop outside access to container ports that must only be reached through nginx or Apache.
for p in 5433 27018 5540 8081 5672 15672 9000 9001 8080 8086 8087 2000 3005 3006 3007 3011 3015 3020 4000 6001 6002 6003 6004; do
  iptables -C DOCKER-USER -p tcp -m conntrack --ctorigdstport $p --ctdir ORIGINAL -j DROP 2>/dev/null ||
    iptables -I DOCKER-USER -p tcp -m conntrack --ctorigdstport $p --ctdir ORIGINAL -j DROP
done
SH
sudo chmod 755 /usr/local/sbin/docker-user-block.sh
sudo tee /etc/systemd/system/docker-user-block.service >/dev/null <<'UNIT'
[Unit]
Description=Block outside access to Docker-published ports
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/local/sbin/docker-user-block.sh

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload && sudo systemctl enable --now docker-user-block.service
```

Undo everything: `sudo systemctl disable --now docker-user-block.service && sudo iptables -F DOCKER-USER`.
To let one port through again, delete its rule
(`sudo iptables -D DOCKER-USER -p tcp -m conntrack --ctorigdstport <port> --ctdir ORIGINAL -j DROP`)
and remove it from the script. The lasting fix is to publish each of those containers on
`127.0.0.1` in its compose file or run command; drop the port from the script once its container
is rebound.

## Moving another domain

The remaining Apache sites have their own plan, files and batches in
[18-apache-sites-to-nginx.md](18-apache-sites-to-nginx.md). For a new site later:

1. Write its nginx server block (PHP sites: install the matching `phpX.Y-fpm`, translate every
   `.htaccess` rule; nginx ignores `.htaccess`).
2. Add its name to `/etc/nginx/stream.d/moved-sites.map` pointing at `127.0.0.1:4443`, `nginx -t`,
   reload nginx.
3. Test, then `a2dissite` its Apache vhost. Rollback: remove the map line and reload.

## Monitoring

Apache is retired (2026-12-05), so its `server-status` is gone. Watch nginx instead:
`/var/log/nginx/*error.log` for upstream errors (502/504) and the per-site access logs during the
06:00–07:00 UTC peak.

## Domain decisions (2026-12-04)

Kept (stay on Apache until moved to nginx one at a time):

- vipexparcels.com, www., old.; vipexparcel.com, www., api., app., old., rtc. (LiveKit)
- chipsoftgh.com, www., admin., pokemon., pos.
- gigiandsiri.com, app., clintonstore., fitam.
- kumateck.com, www., mail., oryx., oryxapi., oryxmonitor., storage., api.storage., trademind.
- api.doubledluxuries.com, shop.doubledluxuries.com

Retired (Apache vhosts disabled, certificate renewal stopped; files and certificates kept):

- All qcsghana.com names; all chippycode.com names
- chipsoftgh.com: amz-clone., amazon-clone. (no DNS), asset., dnarassignment., race., riskprofiler., api.riskprofiler., sky1.
- vipexparcel.com: test., fna., api.fna.; mail.vipexparcels.com (certificate failed renewal)
- abylogistics.com (apex points to another server, 2.57.91.91), bekaaluminium.com, bernkaff.com, bleaketrends.com, goldenbowgh.com,
  gyasibamotors.com, hyperbuildgh.com, kadeconsultants.com / .co.uk, mupssl.org,
  sky1hideoutapartment.com, chillseek.app (all names; chillseek retired later the same
  night because it was unreachable)

A vhost file that serves both a kept and a retired name is left enabled and split by hand.

## Run log

| Date       | Phase | Operator     | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------- | ----- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-04 | 0     | server admin | Inventory captured (see Server facts).                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-12-04 | 0.5   | server admin | `ProxyRequests` set Off in enabled vhosts, Apache reloaded, config OK; forward test 301 before and after. Verification pending.                                                                                                                                                                                                                                                                                                                                                        |
| 2026-12-04 | 0.5   | server admin | Recheck: 45 files still `On` (sed stopped at a dead link); rerun with the loop. 4 absolute-URL requests in Apache logs.                                                                                                                                                                                                                                                                                                                                                                |
| 2026-12-04 | 1     | server admin | Not installed: `apt-get update` errors stopped the `&&` chain. Retry with the install on its own line.                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-12-04 | 1     | server admin | nginx 1.18.0 and stream module installed; not started (port 80 in use).                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-12-04 | 0.5   | server admin | Loop rerun: 0 files with `ProxyRequests On`; Apache reloaded.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2026-12-04 | 2     | server admin | Config written; `nginx -t` failed: stream module not enabled.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2026-12-04 | 3     | server admin | Step 3 run without step 2: nginx failed to bind (Apache still on 80/443), sites stayed up on Apache. Faulty rollback deleted `/etc/apache2`; restored from `/root/apache2-before-proxyrequests-2026-12-04-2137.tgz`, `ProxyRequests Off` reapplied (0 left), configtest OK, 157 namevhosts.                                                                                                                                                                                            |
| 2026-12-04 | 2     | server admin | Stream module linked; nginx running on 9443/9080. Prod health, HTTP/2 200, `/parcels` 200 and testing health all passed.                                                                                                                                                                                                                                                                                                                                                               |
| 2026-12-04 | 2     | server admin | Apache moved to `127.0.0.1:8180`/`127.0.0.1:8543` (PROXY protocol on 8543, remoteip), Vipex vhosts disabled in Apache; backup `/root/apache2-before-nginx-2026-12-04-2211.tgz`.                                                                                                                                                                                                                                                                                                        |
| 2026-12-04 | 3     | server admin | Cutover 22:14 UTC: nginx on 80/443 and enabled at boot. Prod and testing health ok, http→https 301, `/parcels` HTTP/2 200, kumateck.com 200 via Apache, WebSocket reaches the app (401 without login), nginx logs the real client IP. Peak-hour watch pending.                                                                                                                                                                                                                         |
| 2026-12-04 | 3     | server admin | Apache logs show real client IPs (`access.log`, `other_vhosts_access.log`), not `127.0.0.1`.                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-12-04 | 4     | server admin | `/var/www/letsencrypt` created; `app.vipexparcels.com` renewal switched to webroot with `systemctl reload nginx` deploy hook (dry run passed). `testing.app.vipexparcel.com` and the full `renew --dry-run` pending.                                                                                                                                                                                                                                                                   |
| 2026-12-04 | —     | server admin | Retired sites disabled in Apache (backup `/root/apache2-before-retire-*.tgz`), 49 renewal configs plus the broken `api.bleaketrends.com.conf` moved to `/root/letsencrypt-renewal-retired/`; 55 namevhosts left. Kept sites checked: kumateck.com and vipexparcel.com 200.                                                                                                                                                                                                             |
| 2026-12-04 | 4     | server admin | Kept Apache certificates failed `renew --dry-run` ("Unable to find a virtual host listening on port 80": the Apache authenticator needs Apache on port 80). nginx's port-80 default server now answers `/.well-known/acme-challenge/` from `/var/www/letsencrypt` for every name; the certificates move to the webroot authenticator.                                                                                                                                                  |
| 2026-12-04 | 4     | server admin | Deploy hook `/etc/letsencrypt/renewal-hooks/deploy/reload-web.sh` (reloads Apache and nginx) installed. 29 kept certificates switched to webroot, each with a passing test renewal. Not switched: chillseek.app, api.chillseek.app, amazon-clone.chipsoftgh.com (NXDOMAIN) and abylogistics.com (DNS points to 2.57.91.91); all four are retired.                                                                                                                                      |
| 2026-12-04 | —     | server admin | chillseek.app and api.chillseek.app vhosts disabled and renewal stopped (backup `/root/apache2-before-retire2-*.tgz`); 51 namevhosts left.                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-04 | —     | repo         | Deploy action now publishes containers on `127.0.0.1` only; takes effect on each container's next deploy (interim `DOCKER-USER` block in "Closing the direct container ports").                                                                                                                                                                                                                                                                                                        |
| 2026-12-04 | 4     | server admin | abylogistics.com and amazon-clone.chipsoftgh.com renewals stopped. Full `renew --dry-run`: every kept certificate passed; only `mail.vipexparcels.com` failed and is being retired.                                                                                                                                                                                                                                                                                                    |
| 2026-12-04 | —     | server admin | `mail.vipexparcels.com` renewal stopped; full `renew --dry-run` passes for every kept certificate.                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-12-04 | move  | server admin | `rtc.vipexparcel.com` moved to nginx 23:08 UTC (backup `/root/nginx-before-rtc-*.tgz`): public `/` 200, `/rtc` WebSocket reaches LiveKit (401 without token), Apache vhost disabled. The pre-switch `curl --haproxy-protocol` checks on 4443 failed certificate-name verification over HTTP/2 only (the HTTP/1.1 WebSocket check passed); public checks verify the certificate.                                                                                                        |
| 2026-12-04 | —     | server admin | apt sources repaired (mosh PPA, MongoDB 4.4 and MariaDB 10.5 mirror disabled, Yarn key refreshed); `apt-get update` clean.                                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-04 | —     | server admin | Vipex containers redeployed on `127.0.0.1:11000`/`127.0.0.1:11003` (port 11000 refused from outside).                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-12-04 | —     | server admin | 23 Docker-published ports of other containers (databases, admin tools, apps) found open to the internet and dropped in `DOCKER-USER`; sites still 200, outside scan shows them closed. Boot persistence unit pending. `rtcvipexparcelcom-redis-1` restart loop: host Redis already holds `127.0.0.1:6379`.                                                                                                                                                                             |
| 2026-12-04 | —     | server admin | `rtcvipexparcelcom-redis-1` stopped and set to `--restart=no`: LiveKit (`livekit.yaml` `redis.address: localhost:6379`) already uses the host `redis-server`, which holds `127.0.0.1:6379`. Remove the `redis` service from `/home/adorablegigi/livekit/rtc.vipexparcel.com/docker-compose.yaml` before the next `docker compose up`, or it comes back.                                                                                                                                |
| 2026-12-05 | —     | server admin | TURN over TLS (5349) had served an expired certificate since 2026-06-30: LiveKit reads `certs/turn-*.pem`, copied in by hand and never renewed, and Caddy's own renewal never passed the HTTP challenge (port 80 was Apache, now nginx). Old files saved in `/root/livekit-certs-expired/`; certbot's webroot `turn.vipexparcel.com` certificate now copied in by `/usr/local/sbin/livekit-turn-cert.sh` (deploy hook via `certbot reconfigure`). 5349 verifies (valid to 2027-02-27). |
| 2026-12-05 | —     | server admin | LiveKit's Caddy (layer4 on 8443; its rtc route was replaced by nginx and its turn route double-wrapped TLS) stopped with `--restart=no`; `caddy` and `redis` services removed from the LiveKit `docker-compose.yaml` (backup `docker-compose.yaml.bak.2026-12-05`). 8443 closed from outside; 7881 and 5349 open.                                                                                                                                                                      |
