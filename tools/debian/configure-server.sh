#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
target=$1 node=$2 domain=$3 port=$4 cert=$5 key=$6 passwords=$7 noninteractive=$8
die() { printf 'NEXVARY Server: %s\n' "$*" >&2; exit 1; }
# These values are written into nginx and systemd configuration. Allow only literal paths.
for value in "$target" "$node" "$cert" "$key" "$passwords"; do
  [[ $value =~ ^/[a-zA-Z0-9_./-]+$ ]] || die 'Server configuration requires absolute paths without spaces or special characters.'
done
[[ $domain =~ ^([a-z0-9-]+\.)+[a-z0-9-]+$ && $port =~ ^[0-9]+$ ]] || die 'Invalid server configuration.'
[[ $EUID != 0 ]] || die 'Run this as the dedicated non-root application owner.'
admin=(sudo)
if [[ $noninteractive == 1 ]]; then admin+=(-n); fi
run_as=$(id -un)
[[ $run_as =~ ^[a-z_][a-z0-9_-]*$ ]] || die 'Unsupported service user.'
canonical_node=$(readlink -f -- "$node")
[[ $canonical_node =~ ^/[a-zA-Z0-9_./-]+$ && -x $canonical_node ]] || die 'Invalid Node.js executable.'
slug="nexvary-design-$domain"
site="/etc/nginx/sites-enabled/$slug.conf"
unit="/etc/systemd/system/$slug.service"
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT

"${admin[@]}" openssl x509 -in "$cert" -noout -checkend 0 >/dev/null
"${admin[@]}" openssl x509 -in "$cert" -noout -checkhost "$domain" | grep -Fq 'does match certificate' ||
  die 'The certificate does not cover the requested hostname.'
"${admin[@]}" -u www-data test -r "$passwords" || die 'The nginx worker (www-data) must be able to read the password file.'
"${admin[@]}" test -s "$passwords" || die 'Provide a populated nginx HTTP Basic password file.'

cat > "$stage/unit" <<UNIT
[Unit]
Description=NEXVARY Design for $domain
After=network.target

[Service]
User=$run_as
WorkingDirectory=$target
ExecStart=$canonical_node $target/serve.mjs --service $port
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=read-only
CapabilityBoundingSet=
UMask=0077

[Install]
WantedBy=multi-user.target
UNIT
cat > "$stage/site" <<NGINX
server {
    listen 443 ssl;
    server_name $domain;
    ssl_certificate $cert;
    ssl_certificate_key $key;
    ssl_protocols TLSv1.2 TLSv1.3;
    auth_basic "NEXVARY Design";
    auth_basic_user_file $passwords;
    add_header Strict-Transport-Security "max-age=31536000" always;
    if (\$host != $domain) { return 421; }
    location ^~ /__nx- { return 404; }
    location / {
        proxy_set_header Host 127.0.0.1:$port;
        proxy_set_header Authorization "";
        proxy_pass http://127.0.0.1:$port;
    }
}
NGINX

healthy() { curl -fsS --max-time 3 "http://127.0.0.1:$port/" >/dev/null; }
if "${admin[@]}" test -e "$site" || "${admin[@]}" test -L "$site" ||
   "${admin[@]}" test -e "$unit" || "${admin[@]}" test -L "$unit"; then
  "${admin[@]}" test ! -L "$site" && "${admin[@]}" test ! -L "$unit" &&
    "${admin[@]}" cmp -s -- "$stage/site" "$site" && "${admin[@]}" cmp -s -- "$stage/unit" "$unit" ||
    die 'Existing nginx or systemd configuration was preserved.'
  "${admin[@]}" systemctl is-enabled --quiet "$slug.service" || die 'Existing service is disabled. Review it before retrying.'
  "${admin[@]}" systemctl start "$slug.service"
  healthy || die 'The existing loopback service is unavailable.'
else
  "${admin[@]}" /usr/sbin/nginx -T > "$stage/nginx-effective" 2>&1 ||
    die 'Existing nginx configuration is invalid.'
  awk -v domain="$domain" '
    $1 == "server_name" {
      for (i = 2; i <= NF; i++) { name = $i; sub(/;$/, "", name); if (name == domain) duplicate = 1 }
    }
    END {exit duplicate ? 1 : 0}
  ' "$stage/nginx-effective" || die 'An existing nginx configuration already uses the requested domain.'
  "${admin[@]}" systemctl is-active --quiet nginx || die 'Start the authorized nginx service before setting up this site.'
  if (echo >/dev/tcp/127.0.0.1/"$port") 2>/dev/null; then die 'The requested loopback port is occupied.'; fi

  own_site=0 own_unit=0 nginx_loaded=0
  rollback() {
    result=$?
    if ((result)); then
      set +e
      if ((own_site)); then
        "${admin[@]}" rm -- "$site"
        if ((nginx_loaded)); then "${admin[@]}" systemctl reload nginx; fi
      fi
      if ((own_unit)); then
        "${admin[@]}" systemctl disable --now "$slug.service"
        "${admin[@]}" rm -- "$unit"
        "${admin[@]}" systemctl daemon-reload
      fi
    fi
    rm -rf -- "$stage"
  }
  trap rollback EXIT
  # ln creates each dedicated path exclusively. Another installer cannot replace it.
  "${admin[@]}" install -m 0644 -- "$stage/unit" "$unit.nexvary-new-$$"
  if "${admin[@]}" ln -T -- "$unit.nexvary-new-$$" "$unit"; then own_unit=1; fi
  "${admin[@]}" rm -- "$unit.nexvary-new-$$"
  ((own_unit)) || die 'The service name is already in use.'
  "${admin[@]}" systemctl daemon-reload
  "${admin[@]}" systemctl enable --now "$slug.service"
  for ((i=0; i<30; i++)); do if healthy; then break; fi; sleep 1; done
  healthy || die 'The loopback service did not start.'
  "${admin[@]}" install -m 0644 -- "$stage/site" "/etc/nginx/$slug.nexvary-new-$$"
  if "${admin[@]}" ln -T -- "/etc/nginx/$slug.nexvary-new-$$" "$site"; then own_site=1; fi
  "${admin[@]}" rm -- "/etc/nginx/$slug.nexvary-new-$$"
  ((own_site)) || die 'The nginx site name is already in use.'
  if ! "${admin[@]}" /usr/sbin/nginx -t > "$stage/nginx-test" 2>&1 ||
     grep -Fq 'conflicting server name' "$stage/nginx-test"; then
    cat "$stage/nginx-test" >&2
    die 'nginx rejected the dedicated site or reported a domain conflict.'
  fi
  nginx_loaded=1
  "${admin[@]}" systemctl reload nginx
fi
printf 'Access: https://%s/\nStart: sudo systemctl start %q\nStop: sudo systemctl stop %q\n' "$domain" "$slug.service" "$slug.service"
