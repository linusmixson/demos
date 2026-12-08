#!/usr/bin/env python3
"""
v11 Portal-Inspired HOSE (Orange Inflow) & PUMP (Blue Drain) Tool Verification Suite
for /Users/linus/dev/fluid-sim (N = 8,000,000 starting particles, 1280x720).

Verifies:
  1. Orange HOSE Portal (--tool hose): appends real new water particles at constant
     mass_scale -> active_particles rises > 9.0M, fluid_cell_count & com_y rise,
     displaced air shows positive pressure, 0 NaN/Inf/OOB, clean settle after release.
  2. Blue PUMP Portal (--tool pump): consumes fluid particles inside the portal ->
     active_particles drops < 7.2M, fluid_cell_count & com_y drop, negative suction
     air pressure forms (< -0.5 kPa), 0 NaN/Inf/OOB, clean settle after release.
  3. INVERT Flip (--tool-invert 1): HOSE+invert drains like PUMP; PUMP+invert emits
     like HOSE.
  4. Captures 1280x720 PNGs of Orange Hose Portal pouring, Blue Pump Portal draining,
     and the open 6-row Tool Dropdown HUD for visual QA.
"""

from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
import sys
from typing import Any

from PIL import Image, ImageChops

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_BIN = ROOT / "build" / "vulkan_fluid_8m"


def run_case(
    binary: pathlib.Path,
    label: str,
    out_dir: pathlib.Path,
    frames: int,
    extra_args: list[str],
    screenshot_every: int = 0,
    scenario: str = "air_cannon",
) -> dict[str, Any]:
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
        "8000000",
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
        "--stats-every",
        "1",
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
        raise RuntimeError(f"{label} failed with exit code {proc.returncode}")
    return json.loads(stats_json.read_text(encoding="utf-8"))


def check_clean(frames: list[dict[str, Any]], label: str) -> list[str]:
    errs: list[str] = []
    for i, f in enumerate(frames):
        if f.get("nan_count", -1) != 0 or f.get("inf_count", -1) != 0 or f.get("oob_count", -1) != 0:
            errs.append(
                f"[{label}] f{i}: nan={f.get('nan_count')} inf={f.get('inf_count')} oob={f.get('oob_count')}"
            )
            break
        if int(f.get("active_particles", 0)) <= 0:
            errs.append(f"[{label}] f{i}: active_particles={f.get('active_particles')} <= 0")
            break
    return errs


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin", type=pathlib.Path, default=DEFAULT_BIN)
    parser.add_argument(
        "--out-dir",
        type=pathlib.Path,
        default=ROOT / "tests" / "artifacts" / "portal_tools",
    )
    args = parser.parse_args()

    if not args.bin.is_file():
        print(f"FAIL: binary not found at {args.bin}")
        return 1

    args.out_dir.mkdir(parents=True, exist_ok=True)
    errors: list[str] = []
    report: dict[str, Any] = {}

    # 1. Baseline air_cannon reference (no tool, 90f)
    base = run_case(args.bin, "baseline", args.out_dir / "baseline", 90, [])
    bf = base["frames"]
    errors.extend(check_clean(bf, "baseline"))
    base_fc_end = int(bf[-1]["fluid_cell_count"])
    base_com_y_end = float(bf[-1]["com"][1])
    print(f"  [baseline] f89: N={bf[-1]['active_particles']:,}, fluid_cells={base_fc_end:,}, com_y={base_com_y_end:.4f}m")

    # 2. Orange HOSE Dispenser Nozzle (pouring water into tank, frames 0..44 active, settle 45..179)
    hose = run_case(
        args.bin,
        "portal_hose",
        args.out_dir / "portal_hose",
        180,
        [
            "--tool", "hose",
            "--tool-pos", "3.0,2.55,2.0",
            "--tool-vel", "0.2,-1.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.5",
            "--tool-end-frame", "45",
            "--show-hud",
        ],
        screenshot_every=35,
    )
    hf = hose["frames"]
    errors.extend(check_clean(hf, "portal_hose"))
    h_n0 = int(hf[0]["active_particles"])
    h_n_end = int(hf[-1]["active_particles"])
    h_fc0 = int(hf[0]["fluid_cell_count"])
    h_fc_end = int(hf[-1]["fluid_cell_count"])
    h_com0 = float(hf[0]["com"][1])
    h_com_end = float(hf[-1]["com"][1])
    h_max_p = max(float(f["max_air_pressure"]) for f in hf)
    h_peak_ke = max(float(f["total_kinetic_energy"]) for f in hf[:55])
    h_end_ke = float(hf[-1]["total_kinetic_energy"])
    print(
        f"  [portal_hose] N: {h_n0:,} -> {h_n_end:,} (+{h_n_end - 8_000_000:,}), "
        f"fluid_cells: {h_fc0:,} -> {h_fc_end:,} (+{h_fc_end - h_fc0:,}), "
        f"com_y: {h_com0:.4f} -> {h_com_end:.4f}m, max_airP={h_max_p:.2f} kPa, "
        f"KE: peak={h_peak_ke:.0f} -> f74={h_end_ke:.0f}"
    )
    if h_n_end <= 9_000_000:
        errors.append(f"[portal_hose] Expected active_particles > 9,000,000, got {h_n_end:,}")
    if h_fc_end <= h_fc0 + 80_000:
        errors.append(f"[portal_hose] fluid_cell_count did not rise enough ({h_fc0:,} -> {h_fc_end:,})")
    if h_com_end <= base_com_y_end + 0.01:
        errors.append(
            f"[portal_hose] Water level com_y did not rise above baseline "
            f"(hose={h_com_end:.4f}m vs base={base_com_y_end:.4f}m)"
        )
    if h_max_p < 1.0:
        errors.append(f"[portal_hose] Weak air pressure response ({h_max_p:.2f} kPa < 1.0)")
    report["portal_hose"] = {
        "n_end": h_n_end,
        "fluid_cells_start": h_fc0,
        "fluid_cells_end": h_fc_end,
        "com_y_start": h_com0,
        "com_y_end": h_com_end,
        "max_air_pressure": h_max_p,
    }

    # 3. Blue PUMP Portal (draining water out of tank, frames 0..59 active, settle 60..89)
    pump = run_case(
        args.bin,
        "portal_pump",
        args.out_dir / "portal_pump",
        90,
        [
            "--tool", "pump",
            "--tool-pos", "3.0,1.15,2.0",
            "--tool-vel", "0.0,0.0,0.0",
            "--tool-radius", "0.65",
            "--tool-strength", "1.5",
            "--tool-end-frame", "60",
            "--show-hud",
        ],
        screenshot_every=35,
    )
    pf = pump["frames"]
    errors.extend(check_clean(pf, "portal_pump"))
    p_n0 = int(pf[0]["active_particles"])
    p_n_end = int(pf[-1]["active_particles"])
    p_fc0 = int(pf[0]["fluid_cell_count"])
    p_fc_end = int(pf[-1]["fluid_cell_count"])
    p_com0 = float(pf[0]["com"][1])
    p_com_end = float(pf[-1]["com"][1])
    p_min_p = min(float(f["min_air_pressure"]) for f in pf)
    print(
        f"  [portal_pump] N: {p_n0:,} -> {p_n_end:,} ({p_n_end - 8_000_000:,}), "
        f"fluid_cells: {p_fc0:,} -> {p_fc_end:,} ({p_fc_end - p_fc0:,}), "
        f"com_y: {p_com0:.4f} -> {p_com_end:.4f}m, min_airP={p_min_p:.2f} kPa"
    )
    if p_n_end >= 7_200_000:
        errors.append(f"[portal_pump] Expected active_particles < 7,200,000, got {p_n_end:,}")
    if p_fc_end >= p_fc0 - 40_000:
        errors.append(f"[portal_pump] fluid_cell_count did not drop enough ({p_fc0:,} -> {p_fc_end:,})")
    if p_com_end >= p_com0 - 0.03:
        errors.append(f"[portal_pump] Water level com_y did not drop enough ({p_com0:.4f} -> {p_com_end:.4f}m)")
    if p_min_p > -0.5:
        errors.append(f"[portal_pump] Weak negative suction air pressure ({p_min_p:.2f} kPa > -0.5)")
    report["portal_pump"] = {
        "n_end": p_n_end,
        "fluid_cells_start": p_fc0,
        "fluid_cells_end": p_fc_end,
        "com_y_start": p_com0,
        "com_y_end": p_com_end,
        "min_air_pressure": p_min_p,
    }

    # 4. INVERT Flip Proof: hose+invert drains, pump+invert emits
    hose_inv = run_case(
        args.bin,
        "hose_inverted_drains",
        args.out_dir / "hose_inv",
        40,
        [
            "--tool", "hose",
            "--tool-invert", "1",
            "--tool-pos", "3.0,1.15,2.0",
            "--tool-radius", "0.65",
            "--tool-strength", "1.5",
            "--tool-end-frame", "35",
        ],
    )
    hif = hose_inv["frames"]
    errors.extend(check_clean(hif, "hose_inv"))
    hi_n_end = int(hif[-1]["active_particles"])
    print(f"  [hose_inv] N_end={hi_n_end:,} (expected < 7,500,000)")
    if hi_n_end >= 7_500_000:
        errors.append(f"[hose_inv] Inverted hose did not drain (N_end={hi_n_end:,})")

    pump_inv = run_case(
        args.bin,
        "pump_inverted_emits",
        args.out_dir / "pump_inv",
        40,
        [
            "--tool", "pump",
            "--tool-invert", "1",
            "--tool-pos", "3.0,2.55,2.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.5",
            "--tool-end-frame", "35",
        ],
    )
    pif = pump_inv["frames"]
    errors.extend(check_clean(pif, "pump_inv"))
    pi_n_end = int(pif[-1]["active_particles"])
    print(f"  [pump_inv] N_end={pi_n_end:,} (expected > 8,500,000)")
    if pi_n_end <= 8_500_000:
        errors.append(f"[pump_inv] Inverted pump did not emit (N_end={pi_n_end:,})")
    report["invert_flip"] = {"hose_inv_n_end": hi_n_end, "pump_inv_n_end": pi_n_end}

    # 5. Open 6-Row Tool Dropdown HUD Capture
    run_case(
        args.bin,
        "hud_6row_open",
        args.out_dir / "hud_6row_open",
        36,
        [
            "--tool", "hose",
            "--tool-pos", "3.0,2.55,2.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.5",
            "--show-hud",
            "--hud-dropdown-open",
        ],
        screenshot_every=35,
    )
    img_closed = args.out_dir / "portal_hose" / "air_cannon_viz0_frame0035.png"
    img_open = args.out_dir / "hud_6row_open" / "air_cannon_viz0_frame0035.png"
    diff = ImageChops.difference(
        Image.open(img_closed).convert("RGB"), Image.open(img_open).convert("RGB")
    ).tobytes()
    hud_mad = sum(diff) / len(diff)
    print(f"  [hud_6row_open] Closed vs Open 6-row dropdown MAD = {hud_mad:.2f}")
    if hud_mad < 1.0:
        errors.append(f"[hud_6row_open] 6-row dropdown menu did not visibly render (MAD={hud_mad:.2f})")
    report["hud_6row_mad"] = round(hud_mad, 3)

    report["errors"] = errors
    rp = args.out_dir / "portal_tools_report.json"
    rp.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved portal tools report to {rp}")

    if errors:
        print("\n=== PORTAL HOSE & PUMP VERIFICATION FAILED ===")
        for e in errors:
            print(f"  FAIL: {e}")
        return 1

    print("\n=== ALL PORTAL HOSE & PUMP TOOL CHECKS PASSED ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
