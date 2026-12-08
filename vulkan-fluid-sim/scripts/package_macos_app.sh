#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

APP_NAME="FluidSim"
DISPLAY_NAME="FluidSim 8M"
BUNDLE_ID="com.linus.fluidsim"
VERSION="3.2.0"
OUT_APP="${REPO_ROOT}/dist/${APP_NAME}.app"
ICON_PNG=""
IDENTITY=""
DO_BUILD=1

usage() {
    cat <<EOF
Usage: $(basename "$0") [options]
  --identity <name|hash|->   Signing identity (default: auto-detect Developer ID -> Apple Dev -> ad-hoc -)
  --icon <path.png>          1024x1024 PNG icon to convert into assets/AppIcon.icns
  --out <path/to/App.app>    Output .app path (default: dist/FluidSim.app)
  --no-build                 Skip CMake/Ninja build step
  -h, --help                 Show this help
EOF
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --identity) IDENTITY="$2"; shift 2 ;;
        --icon)     ICON_PNG="$2"; shift 2 ;;
        --out)      OUT_APP="$2"; shift 2 ;;
        --no-build) DO_BUILD=0; shift ;;
        -h|--help)  usage; exit 0 ;;
        *)          echo "Unknown option: $1" >&2; usage; exit 1 ;;
    esac
done

# -----------------------------------------------------------------------------
# 1. Auto-detect signing identity if not explicitly provided
# -----------------------------------------------------------------------------
if [[ -z "${IDENTITY}" ]]; then
    IDENTITIES="$(security find-identity -v -p codesigning 2>/dev/null || true)"
    DEV_ID="$(echo "${IDENTITIES}" | grep 'Developer ID Application:' | head -n 1 | sed -E 's/.*"([^"]+)".*/\1/' || true)"
    APPLE_DEV="$(echo "${IDENTITIES}" | grep 'Apple Development:' | head -n 1 | sed -E 's/.*"([^"]+)".*/\1/' || true)"
    if [[ -n "${DEV_ID}" ]]; then
        IDENTITY="${DEV_ID}"
    elif [[ -n "${APPLE_DEV}" ]]; then
        IDENTITY="${APPLE_DEV}"
    else
        IDENTITY="-"
    fi
fi
echo "==> Signing identity: ${IDENTITY}"

# -----------------------------------------------------------------------------
# 2. Build Release binary + SPIR-V shaders
# -----------------------------------------------------------------------------
if [[ "${DO_BUILD}" -eq 1 ]]; then
    echo "==> Building Release binary & SPIR-V shaders..."
    cmake -S "${REPO_ROOT}" -B "${REPO_ROOT}/build" -G Ninja -DCMAKE_BUILD_TYPE=Release
    ninja -C "${REPO_ROOT}/build"
fi

BIN_SRC="${REPO_ROOT}/build/vulkan_fluid_8m"
SHADER_SRC="${REPO_ROOT}/build/shaders"
if [[ ! -x "${BIN_SRC}" ]]; then
    echo "Error: compiled binary not found at ${BIN_SRC}" >&2
    exit 1
fi

# -----------------------------------------------------------------------------
# 3. Generate assets/AppIcon.icns if --icon PNG is supplied
# -----------------------------------------------------------------------------
ICNS_PATH="${REPO_ROOT}/assets/AppIcon.icns"
if [[ -n "${ICON_PNG}" ]]; then
    if [[ ! -f "${ICON_PNG}" ]]; then
        echo "Error: icon PNG not found: ${ICON_PNG}" >&2
        exit 1
    fi
    echo "==> Generating ${ICNS_PATH} from ${ICON_PNG}..."
    mkdir -p "${REPO_ROOT}/assets"
    ICONSET_DIR="$(mktemp -d)/AppIcon.iconset"
    mkdir -p "${ICONSET_DIR}"

    # Apply macOS Tahoe/Sonoma squircle mask with standard ~82% visual inset if Pillow/PIL or python3 is available
    PREP_PNG="$(mktemp -d)/icon_1024.png"
    cp "${ICON_PNG}" "${PREP_PNG}"
    sips -z 1024 1024 "${PREP_PNG}" --out "${PREP_PNG}" >/dev/null

    for sz in 16 32 128 256 512; do
        sips -z ${sz} ${sz} "${PREP_PNG}" --out "${ICONSET_DIR}/icon_${sz}x${sz}.png" >/dev/null
        sz2=$((sz * 2))
        sips -z ${sz2} ${sz2} "${PREP_PNG}" --out "${ICONSET_DIR}/icon_${sz}x${sz}@2x.png" >/dev/null
    done
    iconutil -c icns "${ICONSET_DIR}" -o "${ICNS_PATH}"
    rm -rf "$(dirname "${ICONSET_DIR}")" "$(dirname "${PREP_PNG}")"
fi

# -----------------------------------------------------------------------------
# 4. Assemble .app bundle skeleton
# -----------------------------------------------------------------------------
echo "==> Assembling ${OUT_APP}..."
rm -rf "${OUT_APP}"
mkdir -p \
    "${OUT_APP}/Contents/MacOS" \
    "${OUT_APP}/Contents/Frameworks" \
    "${OUT_APP}/Contents/Resources/shaders" \
    "${OUT_APP}/Contents/Resources/vulkan/icd.d"

cp "${BIN_SRC}" "${OUT_APP}/Contents/MacOS/${APP_NAME}"
chmod 755 "${OUT_APP}/Contents/MacOS/${APP_NAME}"

# Copy compiled SPIR-V shaders
cp -R "${SHADER_SRC}/sim" "${OUT_APP}/Contents/Resources/shaders/"
cp -R "${SHADER_SRC}/render" "${OUT_APP}/Contents/Resources/shaders/"

# Copy icon if present
if [[ -f "${ICNS_PATH}" ]]; then
    cp "${ICNS_PATH}" "${OUT_APP}/Contents/Resources/AppIcon.icns"
fi

# -----------------------------------------------------------------------------
# 5. Bundle non-system dylibs (SDL3, Vulkan loader, MoltenVK + transitive deps)
# -----------------------------------------------------------------------------
resolve_moltenvk() {
    for p in \
        "/opt/homebrew/opt/molten-vk/lib/libMoltenVK.dylib" \
        "/opt/homebrew/lib/libMoltenVK.dylib" \
        "/usr/local/opt/molten-vk/lib/libMoltenVK.dylib" \
        "/usr/local/lib/libMoltenVK.dylib"; do
        if [[ -f "$p" ]]; then
            python3 -c "import os,sys; print(os.path.realpath(sys.argv[1]))" "$p"
            return 0
        fi
    done
    return 1
}

MOLTENVK_REAL="$(resolve_moltenvk)" || { echo "Error: libMoltenVK.dylib not found" >&2; exit 1; }
cp -L "${MOLTENVK_REAL}" "${OUT_APP}/Contents/Frameworks/libMoltenVK.dylib"
chmod 755 "${OUT_APP}/Contents/Frameworks/libMoltenVK.dylib"

# Bundle MoltenVK ICD manifest pointing relatively to Contents/Frameworks/libMoltenVK.dylib
cat > "${OUT_APP}/Contents/Resources/vulkan/icd.d/MoltenVK_icd.json" <<'EOF'
{
    "file_format_version" : "1.0.0",
    "ICD": {
        "library_path": "../../../Frameworks/libMoltenVK.dylib",
        "api_version" : "1.4.0",
        "is_portability_driver" : true
    }
}
EOF

# Recursively copy & rewrite any non-system dylibs referenced by binary or frameworks
copy_and_fix_deps() {
    local target="$1"
    local is_main="$2"
    local deps
    deps="$(otool -L "${target}" | tail -n +2 | awk '{print $1}' | grep -E '^(/opt/homebrew|/usr/local)' || true)"
    for dep in ${deps}; do
        local base
        base="$(basename "${dep}")"
        local dst="${OUT_APP}/Contents/Frameworks/${base}"
        if [[ ! -f "${dst}" ]]; then
            echo "    Bundling ${base} <- ${dep}"
            cp -L "${dep}" "${dst}"
            chmod 755 "${dst}"
            install_name_tool -id "@rpath/${base}" "${dst}"
            copy_and_fix_deps "${dst}" 0
        fi
        if [[ "${is_main}" -eq 1 ]]; then
            install_name_tool -change "${dep}" "@executable_path/../Frameworks/${base}" "${target}"
        else
            install_name_tool -change "${dep}" "@loader_path/${base}" "${target}"
        fi
    done
}

install_name_tool -id "@rpath/libMoltenVK.dylib" "${OUT_APP}/Contents/Frameworks/libMoltenVK.dylib"
copy_and_fix_deps "${OUT_APP}/Contents/MacOS/${APP_NAME}" 1
copy_and_fix_deps "${OUT_APP}/Contents/Frameworks/libMoltenVK.dylib" 0

# Strip build-time Homebrew LC_RPATHs from main executable and add bundle Frameworks rpath
EXISTING_RPATHS="$(otool -l "${OUT_APP}/Contents/MacOS/${APP_NAME}" | awk '/LC_RPATH/{getline; getline; print $2}' || true)"
for rp in ${EXISTING_RPATHS}; do
    install_name_tool -delete_rpath "${rp}" "${OUT_APP}/Contents/MacOS/${APP_NAME}" 2>/dev/null || true
done
install_name_tool -add_rpath "@executable_path/../Frameworks" "${OUT_APP}/Contents/MacOS/${APP_NAME}"

# Verify zero external/Homebrew dylib references remain
echo "==> Verifying standalone dylib linkage..."
LEAKS=0
for bin in "${OUT_APP}/Contents/MacOS/${APP_NAME}" "${OUT_APP}/Contents/Frameworks/"*.dylib; do
    BAD="$(otool -L "${bin}" | tail -n +2 | awk '{print $1}' | grep -E '^(/opt/homebrew|/usr/local)' || true)"
    if [[ -n "${BAD}" ]]; then
        echo "ERROR: External dylib leak in ${bin}: ${BAD}" >&2
        LEAKS=1
    fi
done
if [[ "${LEAKS}" -ne 0 ]]; then
    exit 1
fi
echo "    OK: 0 Homebrew/local dylib dependencies outside bundle."

# -----------------------------------------------------------------------------
# 6. Write Info.plist
# -----------------------------------------------------------------------------
cat > "${OUT_APP}/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleDisplayName</key>
    <string>${DISPLAY_NAME}</string>
    <key>CFBundleExecutable</key>
    <string>${APP_NAME}</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>CFBundleIdentifier</key>
    <string>${BUNDLE_ID}</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>${APP_NAME}</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>${VERSION}</string>
    <key>CFBundleVersion</key>
    <string>${VERSION}</string>
    <key>LSApplicationCategoryType</key>
    <string>public.app-category.graphics-design</string>
    <key>LSMinimumSystemVersion</key>
    <string>13.0</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSSupportsAutomaticGraphicsSwitching</key>
    <false/>
</dict>
</plist>
EOF

# -----------------------------------------------------------------------------
# 7. Sign inside-out (Frameworks first, then bundle) and strictly verify
# -----------------------------------------------------------------------------
echo "==> Signing ${OUT_APP} inside-out..."
xattr -cr "${OUT_APP}"

SIGN_ARGS=(--force --sign "${IDENTITY}")
if [[ "${IDENTITY}" != "-" ]]; then
    SIGN_ARGS+=(--options runtime --timestamp)
fi

for dylib in "${OUT_APP}/Contents/Frameworks/"*.dylib; do
    echo "    Signing $(basename "${dylib}")"
    codesign "${SIGN_ARGS[@]}" "${dylib}"
done

echo "    Signing ${APP_NAME}.app"
codesign "${SIGN_ARGS[@]}" "${OUT_APP}"

echo "==> Running strict codesign verification..."
codesign --verify --deep --strict --verbose=2 "${OUT_APP}"
codesign -dvv "${OUT_APP}" 2>&1 | grep -E "Identifier=|Format=|Authority=|TeamIdentifier=|Timestamp=|Runtime" || true

echo "==> Done! Standalone signed macOS app bundle ready at:"
echo "    ${OUT_APP}"
