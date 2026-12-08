#!/bin/bash
# Last step of the Apache move: nginx answers port 80 and unknown names itself, Apache stops.
#   sudo bash finish-apache.sh run                 back up, switch, stop and disable Apache
#   sudo bash finish-apache.sh undo <backup.tgz>   start Apache and restore the nginx config
# Needs the apache-sites.conf that has the default_server block (apache-sites.sh install).
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run with sudo."; exit 1; }
VIPEX=/etc/nginx/sites-available/vipex.conf
ROUTER=/etc/nginx/stream.d/sni-router.conf
SITES=/etc/nginx/sites-available/apache-sites.conf
HOOK=/etc/letsencrypt/renewal-hooks/deploy/reload-web.sh

case "${1:-}" in
  run)
    [ "$(grep -c 'proxy_pass http://127.0.0.1:8180;' "$VIPEX")" = 1 ] ||
      { echo "Expected one Apache proxy_pass in $VIPEX; nothing changed."; exit 1; }
    [ "$(grep -cE '^\s*default\s+127\.0\.0\.1:8543;' "$ROUTER")" = 1 ] ||
      { echo "Expected the Apache default in $ROUTER; nothing changed."; exit 1; }
    grep -q default_server "$SITES" ||
      { echo "Run apache-sites.sh install with the latest files first; nothing changed."; exit 1; }
    backup=/root/nginx-before-apache-stop-$(date +%F-%H%M).tgz
    tar czf "$backup" -C /etc nginx letsencrypt/renewal-hooks
    # Port 80: redirect to HTTPS here instead of asking Apache to (it only ever redirected).
    sed -i 's#proxy_pass http://127.0.0.1:8180;#return 301 https://$host$request_uri;#' "$VIPEX"
    # 443: names without a site go to nginx's default server instead of Apache's Webmin vhost.
    sed -i -E 's#^(\s*default\s+)127\.0\.0\.1:8543;#\1127.0.0.1:4443;#' "$ROUTER"
    if ! nginx -t; then
      tar xzf "$backup" -C /etc; echo "FAILED: nginx config restored; Apache untouched."; exit 1
    fi
    systemctl reload nginx
    printf '#!/bin/sh\n# Reload nginx after a certificate renewal (Apache retired %s).\nsystemctl reload nginx\n' \
      "$(date +%F)" > "$HOOK"
    chmod 755 "$HOOK"
    systemctl disable --now apache2
    echo "DONE: Apache stopped and disabled."
    echo "Undo: sudo bash $0 undo $backup" ;;
  undo)
    [ -f "${2:-}" ] || { echo "Give the backup .tgz that 'run' printed."; exit 1; }
    systemctl enable --now apache2
    tar xzf "$2" -C /etc
    nginx -t && systemctl reload nginx
    echo "Apache is back on its internal ports and nginx routes to it again." ;;
  *) sed -n '2,5p' "$0"; exit 1 ;;
esac
