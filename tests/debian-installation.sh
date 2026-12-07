#!/usr/bin/env bash
set -Eeuo pipefail
bundle=/qualification
bootstrap="$bundle/install-debian.sh"
key="$bundle/nexvary-design-release-public.pem"
archive=NEXVARY-Design-v1.0.0-rc.4-Full-Installer.zip
export HOME=/tmp/nexvary-qualification
export XDG_DATA_HOME="$HOME/data" XDG_STATE_HOME="$HOME/state"
mkdir -p "$HOME"
install=(bash "$bootstrap" --yes --no-open --source "file://$bundle")
denied() {
  local message=$1; shift
  if "$@" > "$HOME/expected-failure.log" 2>&1; then
    printf 'Unexpected success: %s\n' "$*" >&2
    exit 1
  fi
  if ! grep -Fq "$message" "$HOME/expected-failure.log"; then cat "$HOME/expected-failure.log"; exit 1; fi
}

bash "$bootstrap" --dry-run | tee "$HOME/dry-run.log"
grep -Eq 'Apt packages required: .*curl.*unzip.*ca-certificates' "$HOME/dry-run.log"
test ! -e "$XDG_STATE_HOME"
full="$HOME/Full Installation"
"${install[@]}" --target "$full" --locale en | tee "$HOME/first.log"
grep -Fq 'Verified SHA-256' "$HOME/first.log"
test ! -e /usr/sbin/nginx
grep '^Access: http://127.0.0.1:' "$HOME/first.log"
grep '^Access:' "$HOME/first.log" | awk '{print $2}' > /tmp/nexvary-qualification-url
test -f "$full/dist/index.html"
read -r isolated < "$full/.nexvary-debian"
"$isolated/node" --version | grep -Fx v22.23.5
test ! -e /usr/bin/node
digest=$(sha256sum "$full/dist/index.html")
"${install[@]}" --target "$full" --locale en | tee "$HOME/repeated.log"
grep -Fq 'Apt packages required: none' "$HOME/repeated.log"
grep -Fx "Access: $(cat /tmp/nexvary-qualification-url)" "$HOME/repeated.log"
! grep -Fq 'Verified SHA-256' "$HOME/repeated.log"
test "$digest" = "$(sha256sum "$full/dist/index.html")"

occupied="$HOME/occupied"
mkdir "$occupied"
printf 'keep\n' > "$occupied/existing"
denied 'Destination already exists' "${install[@]}" --target "$occupied"
grep -Fx keep "$occupied/existing"

# Existing utilities are skipped. Older system Node must remain the same version.
apt-get install -y --no-install-recommends nodejs
old=$(node --version)
bash "$bootstrap" --dry-run --target "$HOME/runtime-check" | tee "$HOME/runtime-check.log"
grep -Fq 'Apt packages required: none' "$HOME/runtime-check.log"
if node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||a===22&&b>=12?0:1)' && command -v npm; then
  grep -Fq "Runtime: $(dirname "$(command -v node)")" "$HOME/runtime-check.log"
else
  grep -Fq "Runtime: $isolated" "$HOME/runtime-check.log"
  "${install[@]}" --target "$HOME/old-node" --template minimal
  grep -Fx "$isolated" "$HOME/old-node/.nexvary-debian"
  bash "$HOME/old-node/debian-stop.sh"
  rm -rf -- "$HOME/old-node"
fi
test "$old" = "$(node --version)"

# A compatible Node and npm already in PATH take precedence over the managed cache.
export PATH="$isolated:$PATH"
bash "$bootstrap" --dry-run --target "$HOME/compatible" | grep -F 'Apt packages required: none'
"${install[@]}" --target "$HOME/compatible" --template custom --modules clock --locale ar --theme dark
grep -Fq 'lang="ar"' "$HOME/compatible/dist/index.html"
bash "$HOME/compatible/debian-stop.sh"
rm -rf -- "$HOME/compatible"

# Only a utility removed explicitly should be planned and restored on this path.
apt-get remove -y unzip
bash "$bootstrap" --dry-run --target "$HOME/partial" | grep -Fx 'Apt packages required: unzip'
"${install[@]}" --target "$HOME/partial" --template minimal --locale en --theme light
bash "$HOME/partial/debian-stop.sh"
rm -rf -- "$HOME/partial"

bad="$HOME/bad"
mkdir "$bad"
cp "$bundle/$archive"* "$bad/"
printf 'corrupt' >> "$bad/$archive"
denied 'Release SHA-256 verification failed' "${install[@]}" --public-key "$key" --source "file://$bad" --target "$HOME/checksum-failed"
test ! -e "$HOME/checksum-failed"
printf bad > "$bad/$archive.sha256.sig"
denied 'Release signature verification failed' "${install[@]}" --source "file://$bad" --target "$HOME/signature-failed"
test ! -e "$HOME/signature-failed"

# A TLS fixture gives curl a partial response, then disconnects.
openssl req -x509 -nodes -newkey rsa:2048 -days 1 -subj /CN=localhost \
  -addext subjectAltName=DNS:localhost -keyout "$HOME/key.pem" -out "$HOME/ca.pem"   >/dev/null 2>&1
node /repository/tests/fixtures/debian-interrupted-download.mjs "$HOME" &
server=$!
trap 'kill "$server" 2>/dev/null || :' EXIT
for ((i=0; i<100; i++)); do
  if [[ -s $HOME/https-port ]]; then break; fi
  sleep .1
done
CURL_CA_BUNDLE="$HOME/ca.pem" denied "Download did not complete: $archive" "${install[@]}" --source "https://localhost:$(cat "$HOME/https-port")" --target "$HOME/download-failed"
test -s "$HOME/partial-sent"
test ! -e "$HOME/download-failed"

# Fail exactly at npm run build while delegating all other calls to real npm.
mkdir "$HOME/npm-wrapper"
cat > "$HOME/npm-wrapper/npm" <<'WRAPPER'
#!/bin/bash
if [[ $1 == run && $2 == build ]]; then echo 'Injected build failure' >&2; exit 42; fi
exec "$QUALIFICATION_NPM" "$@"
WRAPPER
chmod +x "$HOME/npm-wrapper/npm"
ln -s "$isolated/node" "$HOME/npm-wrapper/node"
export QUALIFICATION_NPM="$isolated/npm"
PATH="$HOME/npm-wrapper:$PATH" denied 'Injected build failure' "${install[@]}" --target "$HOME/build-failed" --template minimal
test ! -e "$HOME/build-failed"
"${install[@]}" --target "$HOME/build-failed" --template minimal
bash "$HOME/build-failed/debian-stop.sh"
rg_logs=$(find "$XDG_STATE_HOME" -name '*.log' | wc -l)
(( rg_logs >= 9 ))
printf 'Debian scenarios passed, Full application is still running at %s\n' "$(cat /tmp/nexvary-qualification-url)"
