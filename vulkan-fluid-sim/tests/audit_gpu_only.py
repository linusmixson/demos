#!/usr/bin/env python3
"""
Static & build audit enforcing the "Nothing But Vulkan Shaders" constraint:
- Zero CPU physics loops, zero CPU particle initialization loops, zero CPU grid math in src/.
- All simulation & rendering stages compile to SPIR-V and are dispatched via Vulkan shaders.
"""

from __future__ import annotations

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"
SHADERS_SIM_DIR = ROOT / "shaders" / "sim"
SHADERS_RENDER_DIR = ROOT / "shaders" / "render"

EXPECTED_SIM_SHADERS = [
    "init_particles.comp",
    "init_grid.comp",
    "p2g.comp",
    "grid_normalize_air.comp",
    "pressure_divergence.comp",
    "mg_smooth.comp",
    "mg_restrict.comp",
    "mg_prolong.comp",
    "grid_project_couple.comp",
    "g2p_advect.comp",
    "stats_reduce.comp",
    "sort_hist.comp",
    "sort_scan_blocks.comp",
    "sort_scan_top.comp",
    "sort_scatter.comp",
    "resample_particles.comp",
    "portal_emit.comp",
    "portal_compact.comp",
]

EXPECTED_RENDER_SHADERS = [
    "pack_volume.comp",
    "particle_raster.comp",
    "thick_blur.comp",
    "depth_smooth.comp",
    "air_raymarch.comp",
    "fluid_composite.vert",
    "fluid_composite.frag",
]

# Patterns that would indicate forbidden CPU-side particle or 3D grid loops.
FORBIDDEN_LOOP_PATTERNS = [
    (
        re.compile(
            r"for\s*\([^;]*;[^;]*(?:num_particles|DEFAULT_PARTICLES|8000000|8_000_000|GRID_CELLS|GRID_X|GRID_Y|GRID_Z)[^;]*;"
        ),
        "CPU loop iterating over particles or 3D simulation grid",
    ),
    (
        re.compile(r"\b(?:std::mt19937|std::uniform_real_distribution|rand\s*\()"),
        "CPU RNG usage (particle init must be 100% GPU shader)",
    ),
]


def strip_comments(code: str) -> str:
    code = re.sub(r"/\*.*?\*/", "", code, flags=re.DOTALL)
    code = re.sub(r"//[^\n]*", "", code)
    return code


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    print("=== [1] Auditing Shader Presence ===")
    for name in EXPECTED_SIM_SHADERS:
        p = SHADERS_SIM_DIR / name
        if not p.is_file():
            errors.append(f"Missing simulation shader: {p}")
        else:
            print(f"  OK sim shader:    {p.relative_to(ROOT)}")

    for name in EXPECTED_RENDER_SHADERS:
        p = SHADERS_RENDER_DIR / name
        if not p.is_file():
            errors.append(f"Missing render shader: {p}")
        else:
            print(f"  OK render shader: {p.relative_to(ROOT)}")

    print("\n=== [2] Auditing Compiled SPIR-V Binaries ===")
    build_dir = ROOT / "build"
    if not build_dir.is_dir():
        errors.append(f"Build directory not found: {build_dir}")
    else:
        spv_files = {p.name for p in build_dir.rglob("*.spv")}
        for name in EXPECTED_SIM_SHADERS + EXPECTED_RENDER_SHADERS:
            if f"{name}.spv" not in spv_files:
                errors.append(f"Missing compiled SPIR-V for {name} in {build_dir}")
            else:
                print(f"  OK SPIR-V:        {name}.spv")

    print("\n=== [3] Auditing C++ Host Source for Zero CPU Physics/Init ===")
    cpp_files = sorted(
        list(SRC_DIR.glob("*.cpp"))
        + list(SRC_DIR.glob("*.hpp"))
        + list(SRC_DIR.glob("*.h"))
    )
    if not cpp_files:
        errors.append(f"No C++ files found in {SRC_DIR}")

    total_dispatches = 0
    total_draws = 0
    for f in cpp_files:
        raw = f.read_text(encoding="utf-8", errors="replace")
        clean = strip_comments(raw)
        dispatches = len(re.findall(r"\bvkCmdDispatch\s*\(", clean))
        draws = len(re.findall(r"\bvkCmdDraw\s*\(", clean))
        total_dispatches += dispatches
        total_draws += draws

        # Check forbidden loops line by line on comment-stripped text
        for pat, desc in FORBIDDEN_LOOP_PATTERNS:
            for m in pat.finditer(clean):
                line_no = clean[: m.start()].count("\n") + 1
                snippet = clean[m.start() : m.start() + 120].replace("\n", " ")
                errors.append(
                    f"{f.relative_to(ROOT)}:{line_no}: {desc}: `{snippet}`"
                )

        # Warn if host maps particle/grid storage buffers (only stats & readback/UBO should be mapped)
        if re.search(r"pos_aux|vel_aux|grid_pressure|p2g_accum", clean):
            if re.search(r"vkMapMemory|memcpy", clean):
                # Inspect context around memcpy to see if it's UBO/readback or sim buffers
                for m in re.finditer(r"memcpy\s*\([^)]+\)", clean):
                    stmt = m.group(0)
                    if any(
                        tok in stmt.lower()
                        for tok in ("pos_aux", "vel_aux", "p2g", "grid_", "particle")
                    ):
                        errors.append(
                            f"{f.relative_to(ROOT)}: Suspected CPU memcpy into sim buffer: {stmt}"
                        )

        print(
            f"  Scanned {f.relative_to(ROOT)} (vkCmdDispatch={dispatches}, vkCmdDraw={draws})"
        )

    if total_dispatches == 0:
        errors.append("No vkCmdDispatch calls found in src/!")
    if total_draws == 0:
        errors.append("No vkCmdDraw calls found in src/!")

    print(
        f"\nSummary: {len(cpp_files)} C++ files scanned, "
        f"vkCmdDispatch={total_dispatches}, vkCmdDraw={total_draws}, "
        f"errors={len(errors)}, warnings={len(warnings)}"
    )
    for w in warnings:
        print(f"  WARN: {w}")
    for e in errors:
        print(f"  FAIL: {e}")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
