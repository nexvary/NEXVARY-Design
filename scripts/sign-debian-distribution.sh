#!/usr/bin/env bash
# Prepare immutable GitHub Release assets using the separately managed release key.
set -Eeuo pipefail
umask 077
if (($# != 3)); then printf 'Usage: %s FULL-ARCHIVE ED25519-KEY OUTPUT-DIR\n' "$0" >&2; exit 1; fi
archive=$(realpath -- "$1")
key=$(realpath -- "$2")
destination=$(realpath -m -- "$3")
name=${archive##*/}
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
[[ $name == NEXVARY-Design-v1.0.0-rc.4-Full-Installer.zip && -f $archive && -f $key ]] || exit 1
mkdir -m 700 -- "$destination"
cp -- "$archive" "$destination/$name"
openssl pkey -in "$key" -pubout > "$destination/nexvary-design-release-public.pem"
openssl pkey -pubin -in "$destination/nexvary-design-release-public.pem" -text_pub -noout | grep -Fx 'ED25519 Public-Key:' >/dev/null
public_key=$(base64 -w 0 "$destination/nexvary-design-release-public.pem")
sed "s|^release_key='@NEXVARY_RELEASE_PUBLIC_KEY@'|release_key='$public_key'|" \
  "$root/tools/debian/install-debian.sh" > "$destination/install-debian.sh"
(
  cd -- "$destination"
  sha256sum "$name" > "$name.sha256"
  openssl pkeyutl -sign -inkey "$key" -rawin -in "$name.sha256" -out "$name.sha256.sig"
  openssl pkeyutl -verify -pubin -inkey nexvary-design-release-public.pem -rawin -in "$name.sha256" -sigfile "$name.sha256.sig"
  sha256sum --strict -c "$name.sha256"
  sha256sum -- install-debian.sh > install-debian.sh.sha256
)
