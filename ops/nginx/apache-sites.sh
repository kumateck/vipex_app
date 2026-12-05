#!/bin/bash
# Moves the sites Apache serves on 443 to nginx, one batch at a time.
#   sudo bash apache-sites.sh install        copy the nginx files (moves no traffic)
#   sudo bash apache-sites.sh certs          add the www names to three certificates
#   sudo bash apache-sites.sh check <1-4>    compare Apache and nginx answers for a batch
#   sudo bash apache-sites.sh move <1-4>     send a batch's names to nginx
#   sudo bash apache-sites.sh undo <1-4>     send them back to Apache
# Run from the folder that holds this script (copied from ops/nginx in the repository).
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run with sudo."; exit 1; }
SRC=$(cd "$(dirname "$0")" && pwd)
MAP=/etc/nginx/stream.d/moved-sites.map
ROUTER=/etc/nginx/stream.d/sni-router.conf

batch_names() {
  case "$1" in
    1) echo app.gigiandsiri.com fitam.gigiandsiri.com clintonstore.gigiandsiri.com old.vipexparcels.com \
            oryx.kumateck.com oryxapi.kumateck.com oryxmonitor.kumateck.com trademind.kumateck.com \
            api.vipexparcel.com app.vipexparcel.com api.doubledluxuries.com mail.kumateck.com ;;
    2) echo storage.kumateck.com api.storage.kumateck.com kumateck.com www.kumateck.com admin.chipsoftgh.com ;;
    3) echo gigiandsiri.com pokemon.chipsoftgh.com pos.chipsoftgh.com shop.doubledluxuries.com \
            chipsoftgh.com www.chipsoftgh.com old.vipexparcel.com ;;
    4) echo vipexparcel.com www.vipexparcel.com vipexparcels.com www.vipexparcels.com ;;
    *) echo "Unknown batch '$1' (use 1-4)." >&2; exit 1 ;;
  esac
}

batch_paths() {
  case "$1" in
    1|2) echo / ;;
    3) echo / /no/such/route /.env /.git/HEAD ;;
    4) echo / /home /home/?a=1 /faq /tracker/ABC123 /track/ABC123 /receipt/ABC123 /index.html \
            /help /help/ /no-such-page /assets/ /.htaccess /.env ;;
  esac
}

# One request through a local listener (8543 Apache, 4443 nginx); both expect the PROXY protocol.
probe() {
  local port=$1 host=$2 path=$3 out
  out=$(curl -sk --http1.1 --haproxy-protocol --max-time 15 -o /dev/null -D - \
        -w 'SIZE %{size_download}\n' -H "Host: $host" --resolve "$host:$port:127.0.0.1" \
        "https://$host:$port$path" 2>/dev/null | tr -d '\r') || true
  awk -F': ' '
    NR == 1 { code = $0; sub(/^HTTP\/[0-9.]+ /, "", code); sub(/ .*/, "", code) }
    tolower($1) == "location" { loc = " ->" $2 }
    tolower($1) == "cache-control" { cc = " [" $2 "]" }
    /^SIZE / { size = " " substr($0, 6) "B" }
    END { print (code == "" ? "ERR" : code) size loc cc }' <<<"$out"
}

reload_or_restore() {
  if nginx -t 2>/dev/null; then systemctl reload nginx; return 0; fi
  nginx -t || true
  return 1
}

cmd=${1:-}
case "$cmd" in
  install)
    # Webmin gate (admin.chipsoftgh.com): never install it without a password file.
    [ -s /etc/nginx/webmin.htpasswd ] ||
      { echo "Create /etc/nginx/webmin.htpasswd first (see docs); nothing changed."; exit 1; }
    touch /etc/nginx/webmin-allow.conf
    backup=/root/nginx-before-apache-sites-$(date +%F-%H%M).tgz
    tar czf "$backup" -C /etc nginx
    install -m 644 "$SRC/conf.d/site-maps.conf" /etc/nginx/conf.d/site-maps.conf
    for f in site-tls site-proxy site-static vipex-website; do
      install -m 644 "$SRC/snippets/$f.conf" "/etc/nginx/snippets/$f.conf"
    done
    install -m 644 "$SRC/sites-available/apache-sites.conf" /etc/nginx/sites-available/apache-sites.conf
    ln -sfn /etc/nginx/sites-available/apache-sites.conf /etc/nginx/sites-enabled/apache-sites.conf
    touch "$MAP"
    grep -q moved-sites.map "$ROUTER" ||
      sed -i '/map \$ssl_preread_server_name \$tls_backend {/a\    include /etc/nginx/stream.d/moved-sites.map;' "$ROUTER"
    if grep -q moved-sites.map "$ROUTER" && reload_or_restore; then
      echo "INSTALLED (backup $backup). No traffic moved yet."
    else
      rm -rf /etc/nginx && tar xzf "$backup" -C /etc && systemctl reload nginx
      echo "FAILED: nginx config restored from $backup."; exit 1
    fi ;;
  certs)
    for pair in vipexparcel.com vipexparcels.com chipsoftgh.com; do
      certbot certonly -n --expand --webroot -w /var/www/letsencrypt --cert-name "$pair" \
        -d "$pair" -d "www.$pair" 2>&1 | grep -E "Successfully|not yet due|error|Error" || true
    done ;;
  check)
    for host in $(batch_names "${2:-}"); do
      for path in $(batch_paths "$2"); do
        a=$(probe 8543 "$host" "$path"); n=$(probe 4443 "$host" "$path")
        if [ "${a%% *}" = "${n%% *}" ]; then s=same; else s=DIFF; fi
        printf '%-4s %s%s\n     apache: %s\n     nginx:  %s\n' "$s" "$host" "$path" "$a" "$n"
      done
    done ;;
  move|undo)
    cp -a "$MAP" "$MAP.bak"
    for host in $(batch_names "${2:-}"); do
      sed -i "/^$host /d" "$MAP"
      if [ "$cmd" = move ]; then echo "$host 127.0.0.1:4443;" >> "$MAP"; fi
    done
    if reload_or_restore; then echo "${cmd^^} batch $2 done. Names on nginx: $(wc -l < "$MAP")";
    else cp -a "$MAP.bak" "$MAP"; systemctl reload nginx; echo "FAILED: map restored."; exit 1; fi ;;
  *) sed -n '2,8p' "$0"; exit 1 ;;
esac
