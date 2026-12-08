#!/usr/bin/env python3
"""
Automated Verification for v3.2 Direct 3D Interactive Tools & Boosted Air Pressure Visibility
at N = 8,000,000 particles (1280x720).

Verifies:
  - Baseline air_cannon (no tool) vs all 5 interactive tool modes:
      0: Stir / Wave Paddle
      1: Air Jet / Blower
      2: Vortex / Whirlpool
      3: Pressure Blast (invert=0)
      3: Vacuum Suction (invert=1)
  - Zero NaN/Inf/OOB, active_particles == 8,000,000 on every frame
  - Measurable 8M-particle & air-pressure response while active (frames 0..69)
  - Clean energy decay after release (--tool-end-frame 70 -> frames 70..119)
  - Distinct visual output for boosted air_opacity vs air_opacity=0
  - Captures 1280x720 PNGs at frame 60 (tool active) for visual inspection of 3D tool cursors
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


def run_case(
    binary: pathlib.Path,
    label: str,
    scenario: str,
    frames: int,
    out_dir: pathlib.Path,
    extra_args: list[str],
    particles: int = TARGET_PARTICLES,
    screenshot_every: int = 60,
) -> tuple[dict[str, Any], list[pathlib.Path]]:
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
        "0",
        "--air-coupling",
        "1.0",
        "--screenshot-every",
        str(screenshot_every),
        "--out-dir",
        str(out_dir),
        "--stats-json",
        str(stats_json),
    ] + extra_args
    print(f"\n>>> [{label}] {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if proc.returncode != 0:
        print("STDOUT:\n" + proc.stdout[-3000:])
        print("STDERR:\n" + proc.stderr[-3000:])
        raise RuntimeError(f"Case {label} failed with exit {proc.returncode}")
    data = json.loads(stats_json.read_text(encoding="utf-8"))
    pngs = sorted(out_dir.glob("*.png"))
    return data, pngs


def check_integrity(label: str, frames: list[dict[str, Any]], expected_n: int) -> list[str]:
    errs: list[str] = []
    for i, f in enumerate(frames):
        fr = f.get("frame", i)
        if f.get("active_particles") != expected_n:
            errs.append(f"[{label}] f{fr}: active_particles={f.get('active_particles')} != {expected_n}")
            break
        if f.get("nan_count", -1) != 0 or f.get("inf_count", -1) != 0 or f.get("oob_count", -1) != 0:
            errs.append(
                f"[{label}] f{fr}: nan={f.get('nan_count')} inf={f.get('inf_count')} oob={f.get('oob_count')}"
            )
            break
        if float(f.get("max_speed", 0.0)) > 60.0 or not math.isfinite(float(f.get("max_speed", 0.0))):
            errs.append(f"[{label}] f{fr}: velocity blowup max_speed={f.get('max_speed')}")
            break
    return errs


def mad_rgb(p1: pathlib.Path, p2: pathlib.Path) -> float:
    a = Image.open(p1).convert("RGB").resize((320, 180))
    b = Image.open(p2).convert("RGB").resize((320, 180))
    pa = list(a.get_flattened_data() if hasattr(a, "get_flattened_data") else a.getdata())
    pb = list(b.get_flattened_data() if hasattr(b, "get_flattened_data") else b.getdata())
    return sum(abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2]) for x, y in zip(pa, pb)) / (
        len(pa) * 3.0
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin", type=pathlib.Path, default=DEFAULT_BIN)
    parser.add_argument("--particles", type=int, default=TARGET_PARTICLES)
    parser.add_argument(
        "--out-dir",
        type=pathlib.Path,
        default=ROOT / "tests" / "artifacts" / "v3_2_tools",
    )
    args = parser.parse_args()

    if not args.bin.is_file():
        print(f"FAIL: binary not found at {args.bin}")
        return 1

    errors: list[str] = []
    report: dict[str, Any] = {}

    # 1. Baseline air_cannon (no interactive tool)
    base_data, _ = run_case(
        args.bin,
        "baseline_no_tool",
        "air_cannon",
        120,
        args.out_dir / "baseline",
        [],
        particles=args.particles,
        screenshot_every=0,
    )
    bf = base_data["frames"]
    errors.extend(check_integrity("baseline", bf, args.particles))
    base_peak_ke = max(f["total_kinetic_energy"] for f in bf[:70])
    base_f60_ke = bf[60]["total_kinetic_energy"]
    print(f"  Baseline f60 KE={base_f60_ke:.1f}, peak(0..69) KE={base_peak_ke:.1f}")

    # 2. All 5 interactive tool modes (active frames 0..69, released at frame 70 -> settle 70..119)
    cases = [
        (
            "tool0_stir",
            [
                "--tool", "stir",
                "--tool-pos", "4.3,1.15,2.0",
                "--tool-vel", "8.0,1.5,0.0",
                "--tool-radius", "0.65",
                "--tool-strength", "1.0",
                "--tool-end-frame", "70",
            ],
            {"min_ke_ratio": 1.5, "check_decay": True},
        ),
        (
            "tool1_airjet",
            [
                "--tool", "airjet",
                "--tool-pos", "4.6,2.85,2.0",
                "--tool-vel", "-0.25,-0.96,0.0",
                "--tool-radius", "0.55",
                "--tool-strength", "1.0",
                "--tool-end-frame", "70",
            ],
            {"min_max_air_p": 3.5, "min_ke_ratio": 1.15, "check_decay": False},
        ),
        (
            "tool2_vortex",
            [
                "--tool", "vortex",
                "--tool-pos", "4.3,1.25,2.0",
                "--tool-vel", "0.0,0.0,0.0",
                "--tool-radius", "0.70",
                "--tool-strength", "1.0",
                "--tool-end-frame", "70",
            ],
            {"min_ke_ratio": 1.5, "max_min_air_p": -0.8, "check_decay": True},
        ),
        (
            "tool3_blast",
            240,
            [
                "--tool", "blast",
                "--tool-invert", "0",
                "--tool-pos", "4.3,1.45,2.0",
                "--tool-vel", "0.0,0.0,0.0",
                "--tool-radius", "0.65",
                "--tool-strength", "1.0",
                "--tool-end-frame", "70",
            ],
            {"min_ke_ratio": 1.5, "min_max_air_p": 5.0, "check_decay": True},
        ),
        (
            "tool3_suction",
            240,
            [
                "--tool", "blast",
                "--tool-invert", "1",
                "--tool-pos", "4.3,1.55,2.0",
                "--tool-vel", "0.0,0.0,0.0",
                "--tool-radius", "0.65",
                "--tool-strength", "1.0",
                "--tool-end-frame", "70",
            ],
            {"min_ke_ratio": 1.3, "max_min_air_p": -1.5, "check_decay": True},
        ),
    ]

    for item in cases:
        if len(item) == 3:
            name, extra, checks = item
            nframes = 120
        else:
            name, nframes, extra, checks = item
        data, pngs = run_case(
            args.bin, name, "air_cannon", nframes, args.out_dir / name, extra, particles=args.particles, screenshot_every=60
        )
        fr = data["frames"]
        errors.extend(check_integrity(name, fr, args.particles))

        active_win = fr[:70]
        peak_ke = max(f["total_kinetic_energy"] for f in active_win)
        overall_peak_ke = max(f["total_kinetic_energy"] for f in fr[:120])
        f69_ke = fr[69]["total_kinetic_energy"]
        final_ke = fr[-1]["total_kinetic_energy"]
        max_air_p = max(f["max_air_pressure"] for f in active_win)
        min_air_p = min(f["min_air_pressure"] for f in active_win)
        max_v = max(f["max_speed"] for f in active_win)
        ke_ratio = peak_ke / max(base_peak_ke, 1.0)

        print(
            f"  [{name}] peak_KE={peak_ke:.1f} ({ke_ratio:.2f}x base), "
            f"peak120_KE={overall_peak_ke:.1f} -> f{nframes-1}_KE={final_ke:.1f}, "
            f"maxV={max_v:.2f}, airP=[{min_air_p:.2f}, {max_air_p:.2f}]"
        )

        if "min_ke_ratio" in checks and ke_ratio < checks["min_ke_ratio"]:
            errors.append(
                f"[{name}] Insufficient fluid response: KE ratio {ke_ratio:.2f}x < {checks['min_ke_ratio']}x"
            )
        if "min_max_air_p" in checks and max_air_p < checks["min_max_air_p"]:
            errors.append(
                f"[{name}] Weak positive air pressure: max_air_p={max_air_p:.2f} < {checks['min_max_air_p']}"
            )
        if "max_min_air_p" in checks and min_air_p > checks["max_min_air_p"]:
            errors.append(
                f"[{name}] Weak negative air pressure: min_air_p={min_air_p:.2f} > {checks['max_min_air_p']}"
            )
        if checks.get("check_decay") and final_ke >= overall_peak_ke * 0.85:
            errors.append(
                f"[{name}] Energy did not decay after tool release (peak_KE={overall_peak_ke:.1f} -> f{nframes-1}_KE={final_ke:.1f})"
            )

        report[name] = {
            "peak_ke": peak_ke,
            "ke_ratio_vs_base": round(ke_ratio, 3),
            "f69_ke": f69_ke,
            "final_ke": final_ke,
            "max_speed": max_v,
            "min_air_pressure": min_air_p,
            "max_air_pressure": max_air_p,
            "screenshots": [str(p) for p in pngs],
        }

    # 3. Verify boosted air pressure visibility (--air-opacity default vs 0.0 on dam_chamber f90)
    _, pngs_on = run_case(
        args.bin,
        "air_vis_default",
        "dam_chamber",
        91,
        args.out_dir / "air_vis_default",
        [],
        particles=args.particles,
        screenshot_every=90,
    )
    _, pngs_off = run_case(
        args.bin,
        "air_vis_zero",
        "dam_chamber",
        91,
        args.out_dir / "air_vis_zero",
        ["--air-opacity", "0.0"],
        particles=args.particles,
        screenshot_every=90,
    )
    air_mad = mad_rgb(pngs_on[-1], pngs_off[-1])
    print(f"\n  Air visibility delta (default air_opacity vs 0.0 at dam_chamber f90): MAD = {air_mad:.2f}")
    if air_mad < 4.0:
        errors.append(f"[air_visibility] Boosted air pressure barely visible (MAD={air_mad:.2f} < 4.0)")
    report["air_visibility_mad"] = round(air_mad, 3)

    # 4. Verify parameterized tool strength scaling (0.3x vs 1.0x vs 3.0x on vortex + 3.0x stability on stir & blast)
    strength_results: dict[str, dict[str, Any]] = {}
    vortex_kes: list[float] = []
    vortex_min_ps: list[float] = []
    for s_val in (0.3, 1.0, 3.0):
        lbl = f"vortex_s{str(s_val).replace('.', 'p')}"
        s_data, _ = run_case(
            args.bin,
            lbl,
            "air_cannon",
            140,
            args.out_dir / lbl,
            [
                "--tool", "vortex",
                "--tool-pos", "4.3,1.25,2.0",
                "--tool-vel", "0.0,0.0,0.0",
                "--tool-radius", "0.70",
                "--tool-strength", f"{s_val:.2f}",
                "--tool-end-frame", "70",
            ],
            particles=args.particles,
            screenshot_every=0,
        )
        sfr = s_data["frames"]
        errors.extend(check_integrity(lbl, sfr, args.particles))
        p_ke = max(f["total_kinetic_energy"] for f in sfr[:70])
        min_p = min(f["min_air_pressure"] for f in sfr[:70])
        f_end_ke = sfr[-1]["total_kinetic_energy"]
        vortex_kes.append(p_ke)
        vortex_min_ps.append(min_p)
        print(f"  [{lbl}] peak_KE={p_ke:.1f} -> f139_KE={f_end_ke:.1f}, min_airP={min_p:.2f}")
        if f_end_ke >= p_ke * 0.85:
            errors.append(f"[{lbl}] Energy did not decay after release ({p_ke:.1f} -> {f_end_ke:.1f})")
        strength_results[lbl] = {"peak_ke": p_ke, "final_ke": f_end_ke, "min_air_p": min_p}

    if not (vortex_kes[0] < vortex_kes[1] < vortex_kes[2]):
        errors.append(f"[strength_scaling] Vortex KE not strictly monotonic across 0.3/1.0/3.0: {vortex_kes}")
    if not (vortex_min_ps[0] > vortex_min_ps[1] > vortex_min_ps[2]):
        errors.append(
            f"[strength_scaling] Vortex low-pressure core not monotonically stronger across 0.3/1.0/3.0: {vortex_min_ps}"
        )

    for lbl, extra in (
        (
            "stir_s3p0",
            [
                "--tool", "stir",
                "--tool-pos", "4.3,1.15,2.0",
                "--tool-vel", "8.0,1.5,0.0",
                "--tool-radius", "0.65",
                "--tool-strength", "3.0",
                "--tool-end-frame", "70",
            ],
        ),
        (
            "blast_s3p0",
            [
                "--tool", "blast",
                "--tool-invert", "0",
                "--tool-pos", "4.3,1.45,2.0",
                "--tool-vel", "0.0,0.0,0.0",
                "--tool-radius", "0.65",
                "--tool-strength", "3.0",
                "--tool-end-frame", "70",
            ],
        ),
    ):
        s_data, _ = run_case(
            args.bin, lbl, "air_cannon", 240, args.out_dir / lbl, extra, particles=args.particles, screenshot_every=0
        )
        sfr = s_data["frames"]
        errors.extend(check_integrity(lbl, sfr, args.particles))
        p_ke = max(f["total_kinetic_energy"] for f in sfr[:180])
        late_mean_ke = sum(f["total_kinetic_energy"] for f in sfr[-40:]) / 40.0
        f_end_ke = sfr[-1]["total_kinetic_energy"]
        print(
            f"  [{lbl}] peak180_KE={p_ke:.1f} -> late40_mean_KE={late_mean_ke:.1f} "
            f"(f239={f_end_ke:.1f}), maxV={max(f['max_speed'] for f in sfr):.2f}"
        )
        if late_mean_ke >= p_ke * 0.85:
            errors.append(f"[{lbl}] High-strength 3.0x did not decay cleanly (peak={p_ke:.1f} -> late40={late_mean_ke:.1f})")
        strength_results[lbl] = {"peak_ke": p_ke, "late40_mean_ke": late_mean_ke, "final_ke": f_end_ke}
    report["strength_scaling"] = strength_results

    # 5. Verify pure-shader HUD panel (--show-hud closed vs --show-hud --hud-dropdown-open open)
    _, hud_closed_pngs = run_case(
        args.bin,
        "hud_closed",
        "air_cannon",
        61,
        args.out_dir / "hud_closed",
        [
            "--tool", "vortex",
            "--tool-pos", "4.3,1.25,2.0",
            "--tool-radius", "0.70",
            "--tool-strength", "2.2",
            "--show-hud",
        ],
        particles=args.particles,
        screenshot_every=60,
    )
    _, hud_open_pngs = run_case(
        args.bin,
        "hud_open",
        "air_cannon",
        61,
        args.out_dir / "hud_open",
        [
            "--tool", "vortex",
            "--tool-pos", "4.3,1.25,2.0",
            "--tool-radius", "0.70",
            "--tool-strength", "2.2",
            "--show-hud",
            "--hud-dropdown-open",
        ],
        particles=args.particles,
        screenshot_every=60,
    )
    hud_mad = mad_rgb(hud_closed_pngs[-1], hud_open_pngs[-1])
    print(f"\n  HUD dropdown delta (closed vs open): MAD = {hud_mad:.2f}")
    if hud_mad < 0.4:
        errors.append(f"[hud] Dropdown open vs closed barely differs (MAD={hud_mad:.2f})")
    report["hud_screenshots"] = {
        "closed": str(hud_closed_pngs[-1]),
        "open": str(hud_open_pngs[-1]),
        "mad": round(hud_mad, 3),
    }

    report["errors"] = errors
    rp = args.out_dir / "tools_report.json"
    rp.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved tools verification report to {rp}")

    if errors:
        print("\n=== INTERACTIVE TOOLS VERIFICATION FAILED ===")
        for e in errors:
            print(f"  FAIL: {e}")
        return 1

    print("\n=== ALL 5 INTERACTIVE 3D TOOLS & BOOSTED AIR VISIBILITY CHECKS PASSED ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
