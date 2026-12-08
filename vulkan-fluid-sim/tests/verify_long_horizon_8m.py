#!/usr/bin/env python3
"""
Long-Horizon Stability & Physical Settling Regression Suite at N = 8,000,000.

Guards against long-run cavitation boiling, FLIP null-space energy pumping,
and ceiling expansion across thousands of frames:
  - dam_chamber (2400 frames = 20.0s sim time): must produce dramatic initial
    wave & trapped-air compression, then dissipate energy cleanly and settle
    to a calm equilibrium pool (H_eq ~ 1.27m, com_y ~ 0.67m, avg_speed -> ~0).
  - air_cannon (1500 frames = 12.5s sim time): sustained crater & vortex ring
    without boiling to the ceiling or runaway energy growth.
  - pressure_drop (1500 frames = 12.5s sim time): buoyant geyser + oscillating
    wave without boiling to the ceiling or runaway energy growth.
"""

from __future__ import annotations

import argparse
import json
import math
import pathlib
import subprocess
import sys
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_BIN = ROOT / "build" / "vulkan_fluid_8m"
TARGET_PARTICLES = 8_000_000


def run_long(
    binary: pathlib.Path,
    scenario: str,
    frames: int,
    screenshot_every: int,
    out_dir: pathlib.Path,
    stats_json: pathlib.Path,
    particles: int = TARGET_PARTICLES,
    stats_every: int = 1,
    extra_args: list[str] | None = None,
) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.png"):
        old.unlink()
    stats_json.parent.mkdir(parents=True, exist_ok=True)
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
        "--stats-every",
        str(stats_every),
        "--screenshot-every",
        str(screenshot_every),
        "--out-dir",
        str(out_dir),
        "--stats-json",
        str(stats_json),
    ] + (extra_args or [])
    print(f"\n>>> Running long-horizon {scenario} ({frames} frames): {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if proc.returncode != 0:
        print("STDOUT:\n" + proc.stdout[-4000:])
        print("STDERR:\n" + proc.stderr[-4000:])
        raise RuntimeError(f"Long-horizon run failed for {scenario} (exit {proc.returncode})")
    return json.loads(stats_json.read_text(encoding="utf-8"))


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
        for k in ("avg_speed", "max_speed", "total_kinetic_energy", "max_air_pressure", "min_air_pressure"):
            v = f.get(k, 0.0)
            if not (isinstance(v, (int, float)) and math.isfinite(float(v))):
                errs.append(f"[{label}] f{fr}: non-finite {k}={v}")
                break
    return errs


def print_trajectory(label: str, frames: list[dict[str, Any]], summary: dict[str, Any]) -> None:
    print(f"\n--- Trajectory: {label} (N={len(frames)} frames) ---")
    n = len(frames)
    sample_idx = sorted(set([0, 60, 120, 240, 480, 750, 1000, 1250, 1499, 1800, 2100, n - 1]))
    for idx in sample_idx:
        if 0 <= idx < n:
            f = frames[idx]
            print(
                f"  f{idx:4d} (t={f['sim_time']:5.2f}s): "
                f"avgV={f['avg_speed']:6.3f} maxV={f['max_speed']:6.2f} "
                f"KE={f['total_kinetic_energy']:11.1f} "
                f"com=({f['com'][0]:.2f},{f['com'][1]:.3f},{f['com'][2]:.2f}) "
                f"airP=[{f['min_air_pressure']:6.2f},{f['max_air_pressure']:6.2f}] "
                f"gpu={f['gpu_ms']['frame_total']:5.2f}ms"
            )
    if summary:
        print(
            f"  [summary] gpu={summary.get('avg_frame_ms', 0):.2f}ms "
            f"({summary.get('sustained_fps', 0):.1f} FPS), "
            f"wall={summary.get('wall_avg_frame_ms', 0):.2f}ms "
            f"({summary.get('wall_fps', 0):.1f} wall FPS)"
        )
    if n >= 200:
        early_win = frames[60:min(156, n)]
        late_win = frames[max(0, n - 96):n]
        early_gpu = sum(float(f["gpu_ms"]["frame_total"]) for f in early_win) / len(early_win)
        late_gpu = sum(float(f["gpu_ms"]["frame_total"]) for f in late_win) / len(late_win)
        early_p2g = sum(float(f["gpu_ms"].get("grid_clear", 0.0)) + float(f["gpu_ms"].get("p2g", 0.0)) for f in early_win) / len(early_win)
        late_p2g = sum(float(f["gpu_ms"].get("grid_clear", 0.0)) + float(f["gpu_ms"].get("p2g", 0.0)) for f in late_win) / len(late_win)
        early_g2p = sum(float(f["gpu_ms"].get("g2p_advect", 0.0)) for f in early_win) / len(early_win)
        late_g2p = sum(float(f["gpu_ms"].get("g2p_advect", 0.0)) for f in late_win) / len(late_win)
        print(
            f"  [flatness] early(f60..f155)={early_gpu:.3f}ms (p2g={early_p2g:.3f}, g2p={early_g2p:.3f}) "
            f"-> late(f{max(0,n-96)}..f{n-1})={late_gpu:.3f}ms (p2g={late_p2g:.3f}, g2p={late_g2p:.3f}) "
            f"| drift={late_gpu - early_gpu:+.3f}ms"
        )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin", type=pathlib.Path, default=DEFAULT_BIN)
    parser.add_argument("--particles", type=int, default=TARGET_PARTICLES)
    parser.add_argument("--dam-frames", type=int, default=2400)
    parser.add_argument("--other-frames", type=int, default=1500)
    parser.add_argument("--mg-mode", type=str, default=None)
    parser.add_argument("--mg-sweeps", type=str, default=None)
    parser.add_argument("--sort-every", type=int, default=None)
    parser.add_argument("--sort-shift", type=int, default=None)
    parser.add_argument("--sort-init", action="store_true")
    parser.add_argument("--g2p-wg", type=int, default=None)
    parser.add_argument(
        "--out-dir",
        type=pathlib.Path,
        default=ROOT / "tests" / "artifacts" / "long_horizon",
    )
    args = parser.parse_args()

    if not args.bin.is_file():
        print(f"FAIL: binary not found at {args.bin}")
        return 1

    errors: list[str] = []
    report: dict[str, Any] = {}

    mg_extra: list[str] = []
    if args.mg_mode:
        mg_extra.extend(["--mg-mode", args.mg_mode])
    if args.mg_sweeps:
        mg_extra.extend(["--mg-sweeps", args.mg_sweeps])
    if args.sort_every is not None:
        mg_extra.extend(["--sort-every", str(args.sort_every)])
    if args.sort_shift is not None:
        mg_extra.extend(["--sort-shift", str(args.sort_shift)])
    if args.sort_init:
        mg_extra.append("--sort-init")
    if args.g2p_wg is not None:
        mg_extra.extend(["--g2p-wg", str(args.g2p_wg)])
    mg_extra = mg_extra or None

    # -------------------------------------------------------------------------
    # 1. dam_chamber: 2400 frames (must slam, compress air, then settle calmly!)
    # -------------------------------------------------------------------------
    dam = run_long(
        args.bin,
        "dam_chamber",
        args.dam_frames,
        300,
        args.out_dir / "dam_chamber",
        args.out_dir / "dam_chamber_stats.json",
        particles=args.particles,
        extra_args=mg_extra,
    )
    df = dam["frames"]
    errors.extend(check_integrity("dam_chamber_long", df, args.particles))
    print_trajectory("dam_chamber", df, dam.get("summary", {}))

    early = df[:300]
    mid = df[len(df) // 2 : len(df) // 2 + 200]
    late = df[-200:]

    early_peak_v = max(f["avg_speed"] for f in early)
    early_peak_ke = max(f["total_kinetic_energy"] for f in early)
    early_peak_p = max(f["max_air_pressure"] for f in early)

    mid_mean_v = sum(f["avg_speed"] for f in mid) / len(mid)
    late_mean_v = sum(f["avg_speed"] for f in late) / len(late)
    late_max_v = max(f["max_speed"] for f in late)
    late_mean_ke = sum(f["total_kinetic_energy"] for f in late) / len(late)
    late_mean_com_y = sum(f["com"][1] for f in late) / len(late)
    late_max_com_y = max(f["com"][1] for f in late)
    late_mean_abs_p = sum(f["mean_abs_air_pressure"] for f in late) / len(late)

    # Initial dynamics preserved
    if early_peak_v < 2.2:
        errors.append(f"[dam_chamber] Early wave too weak (early_peak_v={early_peak_v:.3f} < 2.2)")
    if early_peak_p < 4.0:
        errors.append(f"[dam_chamber] Early trapped air compression too weak ({early_peak_p:.2f} kPa < 4.0)")

    # Long-horizon physical settling & zero boiling
    if not (0.50 <= late_mean_com_y <= 0.85):
        errors.append(
            f"[dam_chamber] Did not settle to equilibrium pool height "
            f"(late_mean_com_y={late_mean_com_y:.3f}m, expected 0.50..0.85m; max={late_max_com_y:.3f}m)"
        )
    if late_mean_v > 0.35:
        errors.append(
            f"[dam_chamber] Fluid failed to settle / still boiling "
            f"(late_mean_avg_speed={late_mean_v:.3f} m/s > 0.35)"
        )
    if late_mean_ke > 0.05 * max(early_peak_ke, 1.0):
        errors.append(
            f"[dam_chamber] Kinetic energy failed to decay by >=95% "
            f"(late_mean_ke={late_mean_ke:.1f} vs early_peak_ke={early_peak_ke:.1f})"
        )
    if late_max_v > 6.5:
        errors.append(
            f"[dam_chamber] Persistent boiling jets in late window (late_max_v={late_max_v:.2f} m/s > 6.5)"
        )
    if late_mean_v > mid_mean_v * 1.15 and late_mean_v > 0.15:
        errors.append(
            f"[dam_chamber] Energy growing in late window (mid_v={mid_mean_v:.3f} -> late_v={late_mean_v:.3f})"
        )
    if late_mean_abs_p > 1.5:
        errors.append(
            f"[dam_chamber] Air pressure failed to settle (late_mean_abs_p={late_mean_abs_p:.3f} kPa > 1.5)"
        )

    report["dam_chamber"] = {
        "early_peak_v": early_peak_v,
        "early_peak_ke": early_peak_ke,
        "early_peak_p": early_peak_p,
        "mid_mean_v": mid_mean_v,
        "late_mean_v": late_mean_v,
        "late_max_v": late_max_v,
        "late_mean_ke": late_mean_ke,
        "late_ke_ratio": late_mean_ke / max(early_peak_ke, 1.0),
        "late_mean_com_y": late_mean_com_y,
        "late_mean_abs_p": late_mean_abs_p,
        "summary": dam.get("summary", {}),
    }

    # -------------------------------------------------------------------------
    # 2. air_cannon: 1500 frames (sustained crater, zero boiling/explosion)
    # -------------------------------------------------------------------------
    can = run_long(
        args.bin,
        "air_cannon",
        args.other_frames,
        300,
        args.out_dir / "air_cannon",
        args.out_dir / "air_cannon_stats.json",
        particles=args.particles,
        extra_args=mg_extra,
    )
    cf = can["frames"]
    errors.extend(check_integrity("air_cannon_long", cf, args.particles))
    print_trajectory("air_cannon", cf, can.get("summary", {}))

    c_late = cf[-200:]
    c_late_com_y = sum(f["com"][1] for f in c_late) / len(c_late)
    c_late_v = sum(f["avg_speed"] for f in c_late) / len(c_late)
    c_max_v = max(f["max_speed"] for f in cf)
    c_late_max_p = max(f["max_air_pressure"] for f in c_late)
    if not (0.65 <= c_late_com_y <= 1.05):
        errors.append(f"[air_cannon] Pool expanded/boiled (late_com_y={c_late_com_y:.3f}m not in 0.65..1.05)")
    if c_late_v > 2.0:
        errors.append(f"[air_cannon] Runaway boiling velocity (late_avg_v={c_late_v:.3f} m/s > 2.0)")
    if c_late_v < 0.03:
        errors.append(f"[air_cannon] Air cannon stopped driving fluid (late_avg_v={c_late_v:.4f} < 0.03)")
    if c_max_v > 28.0:
        errors.append(f"[air_cannon] Velocity spike (max_v={c_max_v:.2f} m/s > 28.0)")
    if c_late_max_p < 1.5:
        errors.append(f"[air_cannon] Nozzle air pressure died (late_max_p={c_late_max_p:.2f} kPa < 1.5)")

    report["air_cannon"] = {
        "late_com_y": c_late_com_y,
        "late_avg_v": c_late_v,
        "max_v": c_max_v,
        "late_max_p": c_late_max_p,
        "summary": can.get("summary", {}),
    }

    # -------------------------------------------------------------------------
    # 3. pressure_drop: 1500 frames (buoyant geyser + wave, zero boiling)
    # -------------------------------------------------------------------------
    drp = run_long(
        args.bin,
        "pressure_drop",
        args.other_frames,
        300,
        args.out_dir / "pressure_drop",
        args.out_dir / "pressure_drop_stats.json",
        particles=args.particles,
        extra_args=mg_extra,
    )
    pf = drp["frames"]
    errors.extend(check_integrity("pressure_drop_long", pf, args.particles))
    print_trajectory("pressure_drop", pf, drp.get("summary", {}))

    p_late = pf[-200:]
    p_late_com_y = sum(f["com"][1] for f in p_late) / len(p_late)
    p_late_v = sum(f["avg_speed"] for f in p_late) / len(p_late)
    p_max_v = max(f["max_speed"] for f in pf)
    p_span = max(f["max_air_pressure"] for f in p_late) - min(f["min_air_pressure"] for f in p_late)
    if not (0.85 <= p_late_com_y <= 1.35):
        errors.append(f"[pressure_drop] Pool expanded/boiled (late_com_y={p_late_com_y:.3f}m not in 0.85..1.35)")
    if p_late_v > 1.5:
        errors.append(f"[pressure_drop] Runaway boiling velocity (late_avg_v={p_late_v:.3f} m/s > 1.5)")
    if p_max_v > 28.0:
        errors.append(f"[pressure_drop] Velocity spike (max_v={p_max_v:.2f} m/s > 28.0)")
    if p_span < 0.8:
        errors.append(f"[pressure_drop] Atmospheric wave died out (late p_span={p_span:.2f} kPa < 0.8)")

    report["pressure_drop"] = {
        "late_com_y": p_late_com_y,
        "late_avg_v": p_late_v,
        "max_v": p_max_v,
        "late_p_span": p_span,
        "summary": drp.get("summary", {}),
    }

    report["errors"] = errors
    rp = args.out_dir / "long_horizon_report.json"
    rp.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved long-horizon report to {rp}")

    if errors:
        print("\n=== LONG-HORIZON VERIFICATION FAILED ===")
        for e in errors:
            print(f"  FAIL: {e}")
        return 1

    print("\n=== ALL LONG-HORIZON STABILITY & SETTLING CHECKS PASSED ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
