#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

version=1.0.0-rc.4
release_key='@NEXVARY_RELEASE_PUBLIC_KEY@'
archive="NEXVARY-Design-v${version}-Full-Installer.zip"
source_url="https://github.com/nexvary/NEXVARY-Design/releases/download/v${version}"
target="${XDG_DATA_HOME:-$HOME/.local/share}/nexvary/design-v${version}"
state_dir="${XDG_STATE_HOME:-$HOME/.local/state}/nexvary-design"
runtime_dir="${XDG_DATA_HOME:-$HOME/.local/share}/nexvary/runtime"
profile=full locale=ar theme=signature mode=local modules= key=
domain= tls_cert= tls_key= auth_file= port=49321
dry=0 yes=0 server_approved=0 no_open=0
trap 'printf "NEXVARY: installation failed at line %s (exit %s).\n" "$LINENO" "$?" >&2' ERR

die() { printf 'NEXVARY: %s\n' "$*" >&2; exit 1; }
usage() {
  cat <<'HELP'
Usage: bash install-debian.sh [options]
  --target PATH                   New application directory
  --template full|minimal|custom  Default: full
  --locale ar|en                  Default: ar
  --theme signature|light|dark|system|command
  --modules LIST                  Comma-separated custom modules
  --dry-run                       Inspect dependencies without writes or network
  --yes                           Noninteractive, including needed apt packages
  --no-open                       Do not attempt to open a local browser
  --mode local|server             Default: local, bound to 127.0.0.1
  --domain NAME --tls-cert FILE --tls-key FILE --auth-file FILE
  --port PORT --approve-server    Server-specific settings and explicit consent
  --source URL --public-key FILE  Alternate distribution and independently trusted Ed25519 key
HELP
}
while (($#)); do
  case "$1" in
    --help|-h) usage; exit ;;
    --dry-run) dry=1; shift ;;
    --yes|--non-interactive) yes=1; shift ;;
    --no-open) no_open=1; shift ;;
    --approve-server) server_approved=1; shift ;;
    --target|--template|--locale|--theme|--modules|--mode|--source|--public-key|--domain|--tls-cert|--tls-key|--auth-file|--port)
      (($# > 1)) && [[ -n $2 && $2 != --* ]] || die "Missing value for $1"
      case "$1" in
        --target) target=$2 ;; --template) profile=$2 ;; --locale) locale=$2 ;; --theme) theme=$2 ;;
        --modules) modules=$2 ;; --mode) mode=$2 ;; --source) source_url=${2%/} ;; --public-key) key=$2 ;;
        --domain) domain=$2 ;; --tls-cert) tls_cert=$2 ;; --tls-key) tls_key=$2 ;;
        --auth-file) auth_file=$2 ;; --port) port=$2 ;;
      esac
      shift 2 ;;
    *) die "Unknown option: $1" ;;
  esac
done
[[ $profile =~ ^(full|minimal|custom)$ && $locale =~ ^(ar|en)$ && $theme =~ ^(signature|light|dark|system|command)$ ]] || die 'Invalid profile, locale or theme.'
[[ $mode =~ ^(local|server)$ ]] || die 'Invalid operating mode.'
if [[ -n $modules ]]; then
  [[ $profile == custom && $modules =~ ^(authentication|charts|clock|diagnostics|updates)(,(authentication|charts|clock|diagnostics|updates))*$ ]] || die 'Invalid custom modules.'
fi
[[ -z $key || -r $key ]] || die 'Cannot read the trusted public key.'
if [[ $source_url != "https://github.com/nexvary/NEXVARY-Design/releases/download/v${version}" ]]; then
  [[ $source_url =~ ^(https://[^[:space:]]+|file:///[^[:cntrl:]]+)$ ]] || die 'Use HTTPS or an absolute local file URL for an alternate source.'
fi
if [[ $mode == server ]]; then
  [[ $domain =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]*[a-z0-9])?$ && ${#domain} -le 100 ]] || die 'Server mode requires a DNS hostname.'
  [[ $port =~ ^[1-9][0-9]{3,4}$ ]] && ((port >= 1024 && port <= 65535)) || die 'Invalid server loopback port.'
  for file in "$tls_cert" "$tls_key" "$auth_file"; do
    [[ $file =~ ^/[a-zA-Z0-9_./-]+$ ]] || die 'Use absolute certificate, private key and password file paths.'
  done
  [[ $EUID != 0 && -d /run/systemd/system && -x /usr/bin/sudo ]] || die 'Server mode requires a non-root user with sudo on a running systemd host.'
  ((dry || server_approved)) || die 'Review Server settings and pass --approve-server.'
elif [[ -n $domain$tls_cert$tls_key$auth_file || $server_approved == 1 || $port != 49321 ]]; then
  die 'Server flags require --mode server.'
fi

[[ -r /etc/os-release ]] || die 'Cannot identify the operating system.'
# shellcheck source=/dev/null
. /etc/os-release
[[ ${ID:-} == debian && ${VERSION_ID:-} =~ ^(12|13)$ ]] || die 'Supported systems are Debian 12 and Debian 13.'
case "$(dpkg --print-architecture)" in
  amd64) arch=x64; node_sha=cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8 ;;
  arm64) arch=arm64; node_sha=2babb9eb5264860d540849f4b064a6fbdebcdc323657d9d382ce23d313fd5e09 ;;
  *) die 'Supported architectures are amd64 and arm64.' ;;
esac
node_version=22.23.5
node_name="node-v${node_version}-linux-${arch}"
runtime="$runtime_dir/$node_name"
[[ $target != *[[:cntrl:]]* && $runtime != *[[:cntrl:]]* ]] || die 'A path contains control characters.'
[[ ! -L $target ]] || die 'Refusing a symbolic link as the installation destination.'
target=$(realpath -m -- "$target")
runtime=$(realpath -m -- "$runtime")
[[ $target != / && $runtime != "$target" && $runtime != "$target/"* ]] || die 'Invalid installation destination.'

# A receipt is written in staging and becomes visible only with a complete build.
receipt_text=$(printf 'version=%s\nmode=%s\nprofile=%s\nlocale=%s\ntheme=%s\nmodules=%s\ndomain=%s\nport=%s\ncertificate=%s\nprivate_key=%s\nauth_file=%s' \
  "$version" "$mode" "$profile" "$locale" "$theme" "$modules" "$domain" "$port" "$tls_cert" "$tls_key" "$auth_file")
receipt="$target/.nexvary-debian"
existing=0
if [[ -e $target || -L $target ]]; then
  [[ ! -L $receipt && -f $receipt && -f $target/dist/index.html && -f $target/owner.mjs ]] || die 'Destination already exists. Choose a new path to preserve the existing installation.'
  stored=$(tail -n +2 -- "$receipt")
  [[ $stored == "$receipt_text" ]] || die 'Destination is a different installation. Choose a new path.'
  existing=1
fi

node_compatible() {
  command -v node >/dev/null &&
    node -e 'const [major,minor]=process.versions.node.split(".").map(Number); process.exit(major>22 || major===22 && minor>=12 ? 0 : 1)'
}
node_ok() { node_compatible && command -v npm >/dev/null && npm --version >/dev/null; }
missing=()
need() { command -v "$1" >/dev/null || missing+=("$2"); }
if [[ $existing == 0 ]]; then
  need curl curl
  need unzip unzip
  need openssl openssl
  [[ -s /etc/ssl/certs/ca-certificates.crt && $(dpkg-query -W -f='${Status}' ca-certificates 2>/dev/null || :) == 'install ok installed' ]] || missing+=(ca-certificates)
fi
use_runtime=0
if [[ $existing == 1 ]]; then
  IFS= read -r selected < "$receipt"
  [[ $selected == /* ]] || die 'Installation runtime path is invalid.'
  export PATH="$selected:$PATH"
  node_compatible || die 'Restore the runtime recorded for this installation.'
elif node_ok; then
  selected=$(dirname "$(command -v node)")
else
  use_runtime=1
  selected="$runtime/bin"
  if [[ ! -x $selected/node ]] || ! (export PATH="$selected:$PATH"; node_ok); then need xz xz-utils; fi
fi
if [[ $mode == server && ! -x /usr/sbin/nginx ]]; then missing+=(nginx); fi
sudo_args=()
if [[ $EUID != 0 ]]; then
  sudo_args=(sudo)
  if ((yes)); then sudo_args+=(-n); fi
fi
printf 'Debian %s (%s) | %s / %s / %s / %s\nDestination: %s\nRuntime: %s\nApt packages required: %s\n' \
  "$VERSION_ID" "$arch" "$mode" "$profile" "$locale" "$theme" "$target" "$selected" "${missing[*]:-none}"
if [[ $mode == server ]]; then printf 'HTTPS: %s | Backend: 127.0.0.1:%s | Certificate: %s | Password file: %s\n' "$domain" "$port" "$tls_cert" "$auth_file"; fi
if ((dry)); then exit 0; fi
if [[ $existing == 0 && -z $key && $release_key == @NEXVARY_RELEASE_PUBLIC_KEY@ ]]; then
  die 'This source checkout lacks the release trust key. Use the signed release bootstrap or supply an independently trusted --public-key.'
fi
if (( ! yes )); then
  [[ -t 0 ]] || die 'Pass --yes for a noninteractive installation.'
  read -r -p 'تنفيذ الخطة؟ / Apply this plan? [y/N] ' reply
  [[ $reply =~ ^[yY]([eE][sS])?$ ]] || exit 0
fi
if [[ $mode == server ]]; then
  for file in "$tls_cert" "$tls_key" "$auth_file"; do
    "${sudo_args[@]}" test -f "$file" || die "Cannot access required server file: $file"
  done
fi
if ((${#missing[@]})); then
  command -v apt-get >/dev/null || die 'apt-get is required.'
  if [[ $EUID != 0 ]]; then command -v sudo >/dev/null || die 'Missing packages require root or sudo.'; fi
fi
mkdir -p -- "$state_dir" "$(dirname "$target")"
log=$(mktemp "$state_dir/install.XXXXXXXX.log")
printf 'Log: %s\n' "$log"
exec > >(tee -a "$log") 2>&1
scratch=$(mktemp -d "$(dirname "$target")/.nexvary-install.XXXXXXXX")
runtime_stage=
trap 'rm -rf -- "$scratch"; if [[ -n $runtime_stage ]]; then rm -rf -- "$runtime_stage"; fi' EXIT

if ((${#missing[@]})); then
  "${sudo_args[@]}" apt-get update
  "${sudo_args[@]}" env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "${missing[@]}"
fi
download() {
  curl -q --fail --silent --show-error --location --proto '=https,file' --proto-redir '=https' \
    --connect-timeout 15 --max-time 300 --retry 2 --output "$2" "$1" ||
    die "Download did not complete: ${2##*/}"
}
if [[ $existing == 0 ]]; then
  if [[ -n $key ]]; then cp -- "$key" "$scratch/release.pem"
  else printf '%s' "$release_key" | base64 -d > "$scratch/release.pem"; fi
  openssl pkey -pubin -in "$scratch/release.pem" -text_pub -noout | grep -Fx 'ED25519 Public-Key:' >/dev/null ||
    die 'The pinned release public key must be Ed25519.'
  for asset in "$archive" "$archive.sha256" "$archive.sha256.sig"; do
    download "$source_url/$asset" "$scratch/$asset"
  done
  openssl pkeyutl -verify -pubin -inkey "$scratch/release.pem" -rawin -in "$scratch/$archive.sha256" -sigfile "$scratch/$archive.sha256.sig" ||
    die 'Release signature verification failed.'
  mapfile -t hashes < "$scratch/$archive.sha256"
  [[ ${#hashes[@]} == 1 && ${hashes[0]} =~ ^([a-f0-9]{64})\ \ (.+)$ && ${BASH_REMATCH[2]} == "$archive" ]] ||
    die 'Unexpected signed checksum manifest.'
  (cd "$scratch"; sha256sum --strict -c -- "$archive.sha256") || die 'Release SHA-256 verification failed.'
  unzip -q "$scratch/$archive" -d "$scratch/bundle"

  if ((use_runtime)); then
    if [[ ! -x $selected/node ]] || ! (export PATH="$selected:$PATH"; node_ok); then
      [[ ! -e $runtime && ! -L $runtime ]] || die 'An existing isolated runtime is incomplete. Preserve it and repair it before retrying.'
      mkdir -p -- "$(dirname "$runtime")"
      runtime_stage=$(mktemp -d "$(dirname "$runtime")/.node-stage.XXXXXXXX")
      download "https://nodejs.org/dist/v$node_version/$node_name.tar.xz" "$runtime_stage/node.tar.xz"
      printf '%s  %s\n' "$node_sha" "$runtime_stage/node.tar.xz" | sha256sum --strict -c -
      tar -xJf "$runtime_stage/node.tar.xz" -C "$runtime_stage"
      mv -nT -- "$runtime_stage/$node_name" "$runtime"
    fi
    export PATH="$selected:$PATH"
    node_ok || die 'The isolated Node.js and npm runtime could not start.'
  fi

  export PATH="$selected:$PATH"
  args=(--target "$scratch/app" --template "$profile" --locale "$locale" --theme "$theme" --yes --no-open --build-only)
  if [[ -n $modules ]]; then args+=(--modules "$modules"); fi
  bash "$scratch/bundle/install.sh" "${args[@]}"
  test -f "$scratch/app/dist/index.html"
  printf '%s\n%s\n' "$selected" "$receipt_text" > "$scratch/app/.nexvary-debian"
  for action in start stop; do
    cat > "$scratch/app/debian-$action.sh" <<EOF_LAUNCHER
#!/usr/bin/env bash
set -eu
cd -- "\$(dirname -- "\$0")"
IFS= read -r runtime < .nexvary-debian
export PATH="\$runtime:\$PATH"
exec bash $action.sh "\$@"
EOF_LAUNCHER
  done
  if [[ $mode == server ]]; then cp -- "$scratch/bundle/configure-server.sh" "$scratch/app/"; fi
  mv -nT -- "$scratch/app" "$target"
  [[ ! -e $scratch/app ]] || die 'The destination was created concurrently and was preserved.'
fi
if [[ $mode == local ]]; then
  start_flags=()
  if ((no_open)); then start_flags+=(--no-open); fi
  url=$(bash "$target/debian-start.sh" "${start_flags[@]}")
  printf 'Access: %s\nStart: bash %q\nStop: bash %q\n' "$url" "$target/debian-start.sh" "$target/debian-stop.sh"
else
  bash "$target/configure-server.sh" "$target" "$selected/node" "$domain" "$port" "$tls_cert" "$tls_key" "$auth_file" "$yes"
fi
printf 'Installation: %s\nLog: %s\n' "$target" "$log"
