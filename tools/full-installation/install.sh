#!/bin/sh
set -eu
base=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if ! command -v node >/dev/null 2>&1; then printf '%s\n' 'Install Node.js 22.12.0 or newer and retry.' >&2; exit 1; fi
exec node "$base/owner.mjs" install "$@"
