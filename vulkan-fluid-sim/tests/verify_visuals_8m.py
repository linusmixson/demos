#!/usr/bin/env python3
"""
Visual Capture & Automated Image Sanity Suite at 8,000,000 particles (1280x720).

Captures screenshots across all 3 scenarios and all 4 visualization modes:
  - viz 0: Combined Fluid + Volumetric 3D Air Pressure
  - viz 1: Realistic Fluid Only
  - viz 2: Air Pressure Volume + Cross-Section Slice
  - viz 3: Pressure- & Velocity-Mapped 8M Particles

Checks every PNG for:
  - exact 1280x720 dimensions
  - non-blank (mean luma and stddev above minimum)
  - non-blown-out exposure (fraction of saturated pixels below limit)
  - distinctness across viz modes and across timesteps
"""

from __future__ import annotations

import argparse
import json
import math
import pathlib
import subprocess
import sys
from typing import Any

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_BIN = ROOT / "build" / "vulkan_fluid_8m"
TARGET_PARTICLES = 8_000_000


def analyze_image(path: pathlib.Path) -> tuple[list[str], dict[str, Any]]:
    errs: list[str] = []
    img = Image.open(path).convert("RGB")
    w, h = img.size
    if (w, h) != (1280, 720):
        errs.append(f"{path.name}: unexpected size {w}x{h} != 1280x720")

    pixels = list(img.get_flattened_data() if hasattr(img, "get_flattened_data") else img.getdata())
    n = len(pixels)
    sum_r = sum_g = sum_b = 0.0
    sum_luma = sum_luma2 = 0.0
    clipped_white = 0
    near_black = 0
    vivid_pixels = 0

    for r, g, b in pixels:
        sum_r += r
        sum_g += g
        sum_b += b
        luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
        sum_luma += luma
        sum_luma2 += luma * luma
        if r >= 253 and g >= 253 and b >= 253:
            clipped_white += 1
        if luma < 5.0:
            near_black += 1
        if max(r, g, b) - min(r, g, b) > 35:
            vivid_pixels += 1

    mean_luma = sum_luma / n
    std_luma = math.sqrt(max(0.0, sum_luma2 / n - mean_luma * mean_luma))
    frac_white = clipped_white / n
    frac_black = near_black / n
    frac_vivid = vivid_pixels / n

    if mean_luma < 6.0:
        errs.append(f"{path.name}: appears blank/too dark (mean_luma={mean_luma:.2f})")
    if std_luma < 8.0:
        errs.append(f"{path.name}: flat/uniform image (std_luma={std_luma:.2f})")
    if frac_white > 0.28:
        errs.append(f"{path.name}: blown-out exposure (frac_white={frac_white:.3f})")

    stats = {
        "path": str(path),
        "width": w,
        "height": h,
        "mean_rgb": [round(sum_r / n, 2), round(sum_g / n, 2), round(sum_b / n, 2)],
        "mean_luma": round(mean_luma, 2),
        "std_luma": round(std_luma, 2),
        "frac_white": round(frac_white, 4),
        "frac_black": round(frac_black, 4),
        "frac_vivid": round(frac_vivid, 4),
    }
    return errs, stats


def mean_abs_diff(p1: pathlib.Path, p2: pathlib.Path) -> float:
    a = Image.open(p1).convert("RGB").resize((320, 180))
    b = Image.open(p2).convert("RGB").resize((320, 180))
    pa = list(a.get_flattened_data() if hasattr(a, "get_flattened_data") else a.getdata())
    pb = list(b.get_flattened_data() if hasattr(b, "get_flattened_data") else b.getdata())
    diff = sum(
        abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2])
        for x, y in zip(pa, pb)
    )
    return diff / (len(pa) * 3.0)


def run_capture(
    binary: pathlib.Path,
    scenario: str,
    viz: int,
    frames: int,
    screenshot_every: int,
    out_dir: pathlib.Path,
    particles: int,
) -> list[pathlib.Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.png"):
        old.unlink()
    stats_json = out_dir / "stats.json"
    cmd = [
        str(binary),
        "--headless",
        "--scenario",
        scenario,
        "--particles",
        str(particles),
        "--frames",
        str(frames),
        "--width",
        "1280",
        "--height",
        "720",
        "--viz",
        str(viz),
        "--screenshot-every",
        str(screenshot_every),
        "--out-dir",
        str(out_dir),
        "--stats-json",
        str(stats_json),
    ]
    print(f"\n>>> Capturing {scenario} viz={viz}: {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if proc.returncode != 0:
        print("STDOUT:\n" + proc.stdout[-3000:])
        print("STDERR:\n" + proc.stderr[-3000:])
        raise RuntimeError(f"Capture failed for {scenario} viz={viz}")
    pngs = sorted(out_dir.glob("*.png"))
    if not pngs:
        raise RuntimeError(f"No PNG screenshots written in {out_dir}")
    return pngs


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin", type=pathlib.Path, default=DEFAULT_BIN)
    parser.add_argument("--particles", type=int, default=TARGET_PARTICLES)
    parser.add_argument(
        "--out-dir",
        type=pathlib.Path,
        default=ROOT / "tests" / "artifacts" / "visuals",
    )
    args = parser.parse_args()

    if not args.bin.is_file():
        print(f"FAIL: binary not found at {args.bin}")
        return 1

    errors: list[str] = []
    report: dict[str, Any] = {"captures": {}, "diffs": {}}

    # Capture key timesteps for viz=0 across all 3 scenarios, plus viz=1,2,3 at peak action frame.
    plan = [
        ("dam_chamber", 0, 120, 40),
        ("dam_chamber", 1, 80, 80),
        ("dam_chamber", 2, 80, 80),
        ("dam_chamber", 3, 80, 80),
        ("air_cannon", 0, 120, 40),
        ("air_cannon", 1, 80, 80),
        ("air_cannon", 2, 80, 80),
        ("air_cannon", 3, 80, 80),
        ("pressure_drop", 0, 120, 40),
        ("pressure_drop", 2, 80, 80),
        ("pressure_drop", 3, 80, 80),
    ]

    latest_by_key: dict[tuple[str, int], pathlib.Path] = {}
    for scenario, viz, frames, every in plan:
        sub = args.out_dir / f"{scenario}_viz{viz}"
        pngs = run_capture(args.bin, scenario, viz, frames, every, sub, args.particles)
        cap_stats = []
        for p in pngs:
            errs, st = analyze_image(p)
            errors.extend(errs)
            cap_stats.append(st)
            disp = p.relative_to(ROOT) if p.is_relative_to(ROOT) else p
            print(
                f"  {disp}: luma={st['mean_luma']}±{st['std_luma']} "
                f"vivid={st['frac_vivid']:.3f} white={st['frac_white']:.3f}"
            )
        report["captures"][f"{scenario}_viz{viz}"] = cap_stats
        latest_by_key[(scenario, viz)] = pngs[-1]

        # If multiple timesteps were captured, verify motion between first and last
        if len(pngs) >= 2:
            d = mean_abs_diff(pngs[0], pngs[-1])
            report["diffs"][f"{scenario}_viz{viz}_motion"] = round(d, 3)
            print(f"  Motion diff ({pngs[0].name} vs {pngs[-1].name}): {d:.2f}")
            if d < 1.0:
                errors.append(
                    f"{scenario}_viz{viz}: frames barely changed over time (MAD={d:.2f})"
                )

    # Check that viz modes actually look different from each other on dam_chamber & air_cannon
    for scenario in ("dam_chamber", "air_cannon"):
        for v_a, v_b in ((0, 1), (0, 2), (0, 3), (1, 2)):
            pa = latest_by_key.get((scenario, v_a))
            pb = latest_by_key.get((scenario, v_b))
            if pa and pb:
                d = mean_abs_diff(pa, pb)
                report["diffs"][f"{scenario}_viz{v_a}_vs_viz{v_b}"] = round(d, 3)
                print(f"  Viz diff {scenario} viz{v_a} vs viz{v_b}: MAD={d:.2f}")
                if d < 1.0:
                    errors.append(
                        f"{scenario}: viz {v_a} and viz {v_b} look nearly identical (MAD={d:.2f})"
                    )

    report["errors"] = errors
    rpath = args.out_dir / "visual_report.json"
    rpath.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved visual report to {rpath}")

    if errors:
        print("\n=== VISUAL AUTOMATED CHECKS FAILED ===")
        for e in errors:
            print(f"  FAIL: {e}")
        return 1

    print("\n=== ALL AUTOMATED VISUAL SANITY CHECKS PASSED (PROCEED TO HUMAN/VLM INSPECTION) ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
