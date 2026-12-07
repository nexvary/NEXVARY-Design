#!/usr/bin/env bash
set -euo pipefail

fixture="$(mktemp -d)"
trap 'rm -rf "$fixture"' EXIT
output="${NX_VISUAL_PROOF_OUTPUT:-test-results/visual-failure-proof}"
mkdir -p "$output"

cp tests/visual.spec.ts-snapshots/developer-mobile-rtl-chromium-linux.png   "$fixture/overview-desktop-chromium-linux.png"
log="$fixture/visual-verification.log"
if NX_VISUAL=1 NX_SNAPSHOT_ROOT="$fixture" npm run test:browser --     --project=chromium --output="$output" tests/visual.spec.ts -g 'desktop Overview baseline' > "$log" 2>&1; then
  cp "$log" "$output/expected-failure.log"
  echo 'The deliberately mismatched visual baseline unexpectedly passed.' >&2
  exit 1
fi

cp "$log" "$output/expected-failure.log"
if ! grep -Fq "Diff:" "$log" || ! find "$output" -name '*-diff.png' -type f -print -quit | grep -q .; then
  cat "$log" >&2
  echo 'The failure did not produce the expected visual diff evidence.' >&2
  exit 1
fi

echo 'Deliberate visual mismatch failed as expected and produced a visual diff.'
