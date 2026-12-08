#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Build, Developer-ID sign, Apple-notarize, staple, package (DMG + ZIP),
# and publish FluidSim.app to GitHub Releases for linusmixson/demos.
#
# Prerequisite (run once):
#   xcrun notarytool store-credentials "notarytool-profile" \
#       --apple-id "<your-apple-id-email>" \
#       --team-id "T83RUVQZSK" \
#       --password "<app-specific-password>"
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
DIST_DIR="${REPO_DIR}/dist"
APP_BUNDLE="${DIST_DIR}/FluidSim.app"

PROFILE="${NOTARY_PROFILE:-notarytool-profile}"
TAG="vulkan-fluid-sim-v1.0"
GH_REPO="linusmixson/demos"
PUBLISH_RELEASE=1
SKIP_BUILD=0

usage() {
    cat <<EOF
Usage: $(basename "$0") [options]
  --profile <name>     Keychain profile stored via 'xcrun notarytool store-credentials' (default: notarytool-profile)
  --tag <tag>          GitHub release tag (default: vulkan-fluid-sim-v1.0)
  --repo <owner/repo>  Target GitHub repository (default: linusmixson/demos)
  --skip-build         Reuse existing dist/FluidSim.app instead of rebuilding
  --no-release         Notarize, staple, and create DMG/ZIP locally without uploading a GitHub release
  -h, --help           Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --profile)    PROFILE="$2"; shift 2 ;;
        --tag)        TAG="$2"; shift 2 ;;
        --repo)       GH_REPO="$2"; shift 2 ;;
        --skip-build) SKIP_BUILD=1; shift ;;
        --no-release) PUBLISH_RELEASE=0; shift ;;
        -h|--help)    usage; exit 0 ;;
        *)            echo "ERROR: Unknown argument: $1" >&2; usage; exit 1 ;;
    esac
done

# 1. Build & Developer-ID sign FluidSim.app
if [[ "${SKIP_BUILD}" -eq 0 ]]; then
    "${SCRIPT_DIR}/package_macos_app.sh"
fi

if [[ ! -d "${APP_BUNDLE}" ]]; then
    echo "ERROR: ${APP_BUNDLE} not found. Run ./scripts/package_macos_app.sh first." >&2
    exit 1
fi

SIGN_IDENTITY="$(security find-identity -v -p codesigning | grep -m1 "Developer ID Application:" | sed -E 's/.*"([^"]+)".*/\1/' || true)"
if [[ -z "${SIGN_IDENTITY}" ]]; then
    echo "ERROR: No 'Developer ID Application' certificate found in keychain (required for notarization)." >&2
    exit 1
fi

echo "==> Verifying Developer ID signature on ${APP_BUNDLE}..."
codesign --verify --deep --strict --verbose=2 "${APP_BUNDLE}"

# 2. Submit FluidSim.app to Apple notarization service
NOTARIZE_ZIP="${DIST_DIR}/FluidSim-notarize.zip"
rm -f "${NOTARIZE_ZIP}"
echo "==> Archiving FluidSim.app for Apple notarization..."
ditto -c -k --keepParent "${APP_BUNDLE}" "${NOTARIZE_ZIP}"

echo "==> Submitting to Apple notarytool (profile: ${PROFILE})..."
xcrun notarytool submit "${NOTARIZE_ZIP}" --keychain-profile "${PROFILE}" --wait
rm -f "${NOTARIZE_ZIP}"

# 3. Staple notarization ticket to FluidSim.app and verify Gatekeeper acceptance
echo "==> Stapling notarization ticket onto ${APP_BUNDLE}..."
xcrun stapler staple "${APP_BUNDLE}"
xcrun stapler validate "${APP_BUNDLE}"
spctl --assess --type exec -vv "${APP_BUNDLE}"

# 4. Create distributable stapled ZIP archive
DIST_ZIP="${DIST_DIR}/FluidSim-macOS-arm64.zip"
rm -f "${DIST_ZIP}"
echo "==> Creating stapled ZIP archive: ${DIST_ZIP}..."
ditto -c -k --keepParent "${APP_BUNDLE}" "${DIST_ZIP}"

# 5. Create signed, notarized, stapled DMG installer with /Applications drop link
DIST_DMG="${DIST_DIR}/FluidSim-macOS-arm64.dmg"
DMG_STAGE="$(mktemp -d)"
trap 'rm -rf "${DMG_STAGE}"' EXIT

cp -R "${APP_BUNDLE}" "${DMG_STAGE}/FluidSim.app"
ln -s /Applications "${DMG_STAGE}/Applications"

rm -f "${DIST_DMG}"
echo "==> Creating compressed UDZO DMG: ${DIST_DMG}..."
hdiutil create \
    -volname "FluidSim" \
    -srcfolder "${DMG_STAGE}" \
    -ov -format UDZO \
    "${DIST_DMG}"

echo "==> Signing, notarizing, and stapling DMG..."
codesign --force --sign "${SIGN_IDENTITY}" --timestamp "${DIST_DMG}"
xcrun notarytool submit "${DIST_DMG}" --keychain-profile "${PROFILE}" --wait
xcrun stapler staple "${DIST_DMG}"
xcrun stapler validate "${DIST_DMG}"
spctl --assess --type open --context context:primary-signature -vv "${DIST_DMG}"

# 6. Checksums
CHECKSUM_FILE="${DIST_DIR}/SHA256SUMS.txt"
(cd "${DIST_DIR}" && shasum -a 256 "FluidSim-macOS-arm64.dmg" "FluidSim-macOS-arm64.zip" > "${CHECKSUM_FILE}")
echo "==> Release artifacts ready:"
cat "${CHECKSUM_FILE}"

# 7. Publish GitHub Release
if [[ "${PUBLISH_RELEASE}" -eq 1 ]]; then
    echo "==> Publishing GitHub Release ${TAG} to ${GH_REPO}..."
    NOTES=$(cat <<'EOF'
## FluidSim — Pure-Vulkan 3D Coupled Fluid + Compressible Air Pressure Simulator (macOS Apple Silicon)

- **100% Pure Vulkan SPIR-V Shaders** (25 compute & render shaders, zero CPU physics)
- **Live 0.5M – 500M Particle Scaling** via the pure-shader HUD `PARTICLES` slider (zero reset, seamless GPU resampler; ~170 FPS at 8M particles on Apple M5 Pro)
- **Interactive 3D Tools**: Stir Paddle, Vortex, Blast/Suction, and unified Aperture-Science **Hose** (`WATER`: Pour / Pump, `AIR`: Blow / Suck with submerged bubbling plumes & real barometric chamber pressure effects)
- **Signed & Apple-Notarized** standalone universal-free `arm64` macOS app bundle (MoltenVK + Vulkan Loader + SDL3 bundled inside)

### Installation
1. Download **`FluidSim-macOS-arm64.dmg`** (recommended) or **`FluidSim-macOS-arm64.zip`**.
2. Drag **`FluidSim.app`** into `/Applications` and launch directly — no Homebrew or Vulkan SDK required!
EOF
)
    if gh release view "${TAG}" -R "${GH_REPO}" >/dev/null 2>&1; then
        gh release upload "${TAG}" "${DIST_DMG}" "${DIST_ZIP}" "${CHECKSUM_FILE}" -R "${GH_REPO}" --clobber
    else
        gh release create "${TAG}" "${DIST_DMG}" "${DIST_ZIP}" "${CHECKSUM_FILE}" \
            -R "${GH_REPO}" \
            --title "Vulkan Fluid Sim (${TAG}) — macOS arm64" \
            --notes "${NOTES}"
    fi
    echo "==> Published! View release:"
    gh release view "${TAG}" -R "${GH_REPO}" --json url --jq .url
fi
