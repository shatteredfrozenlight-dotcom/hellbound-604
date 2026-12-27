#!/bin/bash
# Packs and signs the APK inside GitHub Actions, and writes its release notes.
# With the SIGNING_KEY secret (the keystore as base64) the result updates the real app. Without it, a throwaway key is used.
set -euo pipefail
cd "$(dirname "$0")/.."
CERT=bf7570290727dbad84b6cb7df265ff8ea0cced3499a2364d87dbe50fa1be9827   # fingerprint of the real key; safe to be public
OUT=${GITHUB_OUTPUT:-/dev/null}; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
VERSION=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' android/AndroidManifest.xml)
export KEYSTORE="$TMP/key.jks"; SIGNED=false
if [ -n "${SIGNING_KEY:-}" ]; then
  printf %s "$SIGNING_KEY" | tr -d '[:space:]' | base64 -d > "$KEYSTORE" 2>/dev/null || { echo "::error::The SIGNING_KEY secret is not complete. Paste the whole text again."; exit 1; }
  SIGNED=true
elif [ "${PUBLISH:-false}" = true ]; then
  echo "::error::Add the SIGNING_KEY secret before publishing. Without it, phones could not update from this version."; exit 1
fi
bash apk.sh
GOT=$(apksigner verify --print-certs Hellbound604.apk 2>/dev/null | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
if [ $SIGNED = true ] && [ "$GOT" != "$CERT" ]; then echo "::error::The SIGNING_KEY secret holds a different key from the one the game was first signed with."; exit 1; fi
cmp <(unzip -p Hellbound604.apk assets/index.html) dist/index.html
cmp <(unzip -p Hellbound604.apk assets/film.webm) dist/film.webm
SUM=$(sha256sum Hellbound604.apk | cut -d' ' -f1)
{
  echo "An open-world zombie shooter set in Vancouver, for Android 8.0 or newer. Early test version."; echo
  echo "### What's new in $VERSION"
  awk -v v="## $VERSION" '$0==v{f=1;next} /^## /{f=0} f&&NF' CHANGELOG.md; echo
  echo "### Install"
  echo "Download \`Hellbound604.apk\` below on your phone and open it. Android will ask you to allow installs from your browser or file app, and may warn that it does not know the developer. That is normal outside the Play Store."; echo
  echo "- It has blood, gore and dark jokes. Gore can be turned off in Settings."
  echo "- It has not been tested on a range of real phones yet. If it stutters, set Graphics to Fast in Settings, and please report your phone model."
  echo "- For co-op, everyone needs this same version and the same Wi-Fi or hotspot."; echo
  echo "Built by GitHub from commit ${GITHUB_SHA:-local}. SHA-256: \`$SUM\`"
} > release-notes.md
echo "version=$VERSION" >> "$OUT"; echo "signed=$SIGNED" >> "$OUT"
{ echo "## Hellbound 604 v$VERSION"; if [ $SIGNED = true ]; then echo "Signed with the real key. It installs over existing copies."; else echo "Signed with a throwaway key, because the SIGNING_KEY secret is not set. Fine for trying out, but it cannot install over a copy signed with the real key."; fi; echo; echo "SHA-256: \`$SUM\`"; } >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
echo "Packed v$VERSION, signed with the real key: $SIGNED"
