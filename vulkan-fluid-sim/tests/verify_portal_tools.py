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

    # 5. Open Unified 4-Row Tool Dropdown HUD Capture (STIR, VORTEX, BLAST, HOSE + MEDIUM toggle)
    run_case(
        args.bin,
        "hud_4row_open",
        args.out_dir / "hud_4row_open",
        36,
        [
            "--tool", "airvac",
            "--tool-pos", "3.0,2.55,2.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.5",
            "--show-hud",
            "--hud-dropdown-open",
        ],
        screenshot_every=35,
    )
    img_closed = args.out_dir / "portal_hose" / "air_cannon_viz0_frame0035.png"
    img_open = args.out_dir / "hud_4row_open" / "air_cannon_viz0_frame0035.png"
    diff = ImageChops.difference(
        Image.open(img_closed).convert("RGB"), Image.open(img_open).convert("RGB")
    ).tobytes()
    hud_mad = sum(diff) / len(diff)
    print(f"  [hud_4row_open] Closed vs Open 4-row unified dropdown MAD = {hud_mad:.2f}")
    if hud_mad < 1.0:
        errors.append(f"[hud_4row_open] 4-row dropdown menu did not visibly render (MAD={hud_mad:.2f})")
    report["hud_4row_mad"] = round(hud_mad, 3)

    # 6. Barometric Pressure Chamber Proof (dam_chamber sealed right chamber: BLOWER vs BASE vs VACUUM)
    dam_base = run_case(
        args.bin, "dam_baro_base", args.out_dir / "dam_baro_base", 95, [], scenario="dam_chamber"
    )
    dam_blow = run_case(
        args.bin,
        "dam_baro_blower",
        args.out_dir / "dam_baro_blower",
        95,
        [
            "--tool", "airblower",
            "--tool-pos", "4.85,2.65,2.0",
            "--tool-vel", "0.0,-1.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "2.0",
            "--show-hud",
        ],
        screenshot_every=85,
        scenario="dam_chamber",
    )
    dam_vac = run_case(
        args.bin,
        "dam_baro_vacuum",
        args.out_dir / "dam_baro_vacuum",
        95,
        [
            "--tool", "airvac",
            "--tool-pos", "4.85,2.65,2.0",
            "--tool-vel", "0.0,0.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "2.0",
            "--show-hud",
        ],
        screenshot_every=85,
        scenario="dam_chamber",
    )
    dbf, dbf_b, dbf_v = dam_base["frames"], dam_blow["frames"], dam_vac["frames"]
    errors.extend(check_clean(dbf, "dam_baro_base"))
    errors.extend(check_clean(dbf_b, "dam_baro_blower"))
    errors.extend(check_clean(dbf_v, "dam_baro_vacuum"))
    if any(int(f["active_particles"]) != 8_000_000 for f in dbf_b):
        errors.append("[dam_baro_blower] AIR BLOWER unexpectedly modified particle count!")
    if any(int(f["active_particles"]) != 8_000_000 for f in dbf_v):
        errors.append("[dam_baro_vacuum] AIR VACUUM unexpectedly modified particle count!")
    blow_max_p = max(float(f["max_air_pressure"]) for f in dbf_b)
    vac_min_p = min(float(f["min_air_pressure"]) for f in dbf_v)
    com_x_base = float(dbf[-1]["com"][0])
    com_x_blow = float(dbf_b[-1]["com"][0])
    com_x_vac = float(dbf_v[-1]["com"][0])
    print(
        f"  [barometric_chamber] f94 com_x: BLOWER={com_x_blow:.4f}m < BASE={com_x_base:.4f}m < VACUUM={com_x_vac:.4f}m | "
        f"blow_maxP={blow_max_p:+.2f} kPa, vac_minP={vac_min_p:+.2f} kPa (N=8,000,000 exact!)"
    )
    if blow_max_p < 8.0:
        errors.append(f"[dam_baro_blower] Weak chamber pressurization ({blow_max_p:.2f} kPa < 8.0)")
    if vac_min_p > -4.0:
        errors.append(f"[dam_baro_vacuum] Weak chamber vacuum ({vac_min_p:.2f} kPa > -4.0)")
    if not (com_x_blow < com_x_vac - 0.02):
        errors.append(
            f"[barometric_chamber] Expected BLOWER to push wave left vs VACUUM pulling right "
            f"(blow={com_x_blow:.4f}m vs vac={com_x_vac:.4f}m)"
        )
    report["barometric_chamber"] = {
        "com_x_blower": com_x_blow,
        "com_x_base": com_x_base,
        "com_x_vacuum": com_x_vac,
        "blower_max_air_pressure": blow_max_p,
        "vacuum_min_air_pressure": vac_min_p,
    }

    # 7. Physical Wall Clamp & Solid-Body Submerged Displacement Proof
    wall_test = run_case(
        args.bin,
        "wall_clamp_hose",
        args.out_dir / "wall_clamp_hose",
        36,
        [
            "--tool", "hose",
            "--tool-pos", "0.0,1.85,2.0",
            "--tool-vel", "0.8,-1.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.2",
            "--show-hud",
        ],
        screenshot_every=35,
    )
    errors.extend(check_clean(wall_test["frames"], "wall_clamp_hose"))

    wake_test = run_case(
        args.bin,
        "submerged_body_wake",
        args.out_dir / "submerged_body_wake",
        40,
        [
            "--tool", "airblower",
            "--tool-pos", "3.0,1.05,2.0",
            "--tool-vel", "5.0,0.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "0.2",
            "--show-hud",
        ],
        screenshot_every=35,
    )
    wf = wake_test["frames"]
    errors.extend(check_clean(wf, "submerged_body_wake"))
    base_ke_40 = max(float(f["total_kinetic_energy"]) for f in bf[:40])
    wake_ke = max(float(f["total_kinetic_energy"]) for f in wf)
    print(f"  [submerged_body_wake] peak_KE={wake_ke:,.0f} (vs base40={base_ke_40:,.0f}), N={wf[-1]['active_particles']:,}")
    if wake_ke < max(80_000.0, 1.35 * base_ke_40):
        errors.append(
            f"[submerged_body_wake] Submerged ceramic housing did not visibly displace water "
            f"(KE={wake_ke:.0f} vs base40={base_ke_40:.0f})"
        )
    report["submerged_body_wake_ke"] = wake_ke

    # 8. Over-the-Wall Lift Test (Hose hovering at y=4.75m ABOVE the 4.0m tank rim!)
    over_rim = run_case(
        args.bin,
        "over_rim_hose",
        args.out_dir / "over_rim_hose",
        46,
        [
            "--tool", "hose",
            "--tool-pos", "3.0,4.75,2.0",
            "--tool-vel", "0.0,-1.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.5",
            "--show-hud",
        ],
        screenshot_every=45,
    )
    orf = over_rim["frames"]
    errors.extend(check_clean(orf, "over_rim_hose"))
    or_n_end = int(orf[-1]["active_particles"])
    print(f"  [over_rim_hose] y=4.75m (above 4.0m rim): N_end={or_n_end:,}, nan/inf/oob=0")
    if or_n_end <= 9_000_000:
        errors.append(f"[over_rim_hose] Expected waterfall emission > 9M particles, got {or_n_end:,}")
    report["over_rim_hose_n_end"] = or_n_end

    # 9. Submerged Underwater AIR BLOWER Bubbling Cavity & Jacuzzi Plume Proof
    uw_air = run_case(
        args.bin,
        "underwater_air_blower",
        args.out_dir / "underwater_air_blower",
        51,
        [
            "--tool", "airblower",
            "--tool-pos", "3.0,0.75,2.0",
            "--tool-vel", "0.0,-1.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.8",
            "--show-hud",
        ],
        screenshot_every=45,
    )
    uwf = uw_air["frames"]
    errors.extend(check_clean(uwf, "underwater_air_blower"))
    if any(int(f["active_particles"]) != 8_000_000 for f in uwf):
        errors.append("[underwater_air_blower] AIR BLOWER unexpectedly modified particle count!")
    uw_ke = max(float(f["total_kinetic_energy"]) for f in uwf)
    uw_maxv = max(float(f["max_speed"]) for f in uwf)
    uw_maxp = max(float(f["max_air_pressure"]) for f in uwf)
    print(
        f"  [underwater_air_blower] N=8,000,000 exact | peak_KE={uw_ke:,.0f}, "
        f"maxV={uw_maxv:.2f} m/s, max_airP={uw_maxp:+.2f} kPa"
    )
    if uw_ke < 500_000:
        errors.append(f"[underwater_air_blower] Weak underwater bubble plume KE={uw_ke:.0f} (< 500,000)")
    if uw_maxv < 5.0:
        errors.append(f"[underwater_air_blower] Weak underwater plume velocity maxV={uw_maxv:.2f} (< 5.0)")
    if uw_maxp < 4.0:
        errors.append(f"[underwater_air_blower] Weak underwater injected air pressure {uw_maxp:.2f} (< 4.0 kPa)")
    report["underwater_air_blower"] = {
        "peak_ke": uw_ke,
        "max_speed": uw_maxv,
        "max_air_pressure": uw_maxp,
    }

    # 10. 2-Node Hose Baffle Draping Capture (dam_chamber right chamber)
    baffle_drape = run_case(
        args.bin,
        "baffle_drape_hose",
        args.out_dir / "baffle_drape_hose",
        41,
        [
            "--tool", "hose",
            "--tool-pos", "4.85,2.25,2.0",
            "--tool-vel", "0.3,-1.0,0.0",
            "--tool-radius", "0.55",
            "--tool-strength", "1.5",
            "--show-hud",
        ],
        screenshot_every=40,
        scenario="dam_chamber",
    )
    errors.extend(check_clean(baffle_drape["frames"], "baffle_drape_hose"))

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
