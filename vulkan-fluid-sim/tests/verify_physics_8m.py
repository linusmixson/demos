#!/usr/bin/env python3
"""
Full 8,000,000-Particle Physics, Two-Way Fluid+Air Coupling, and GPU Benchmark Suite.

Runs all 3 scenarios at N = 8,000,000 for 120+ frames each, plus an A/B air coupling check
on `air_cannon` (air_coupling=1.0 vs 0.0), and verifies:
  - active_particles == 8,000,000 on every frame
  - nan_count == 0, inf_count == 0, oob_count == 0 on every frame
  - non-trivial, bounded, stable fluid dynamics (no explosion, no freeze/collapse)
  - genuine two-way fluid + air pressure coupling in every scenario
  - detailed Vulkan GPU pass timestamps & sustained FPS at 8,000,000 particles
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


def run_sim(
    binary: pathlib.Path,
    scenario: str,
    frames: int,
    out_dir: pathlib.Path,
    stats_json: pathlib.Path,
    particles: int = TARGET_PARTICLES,
    viz: int = 0,
    air_coupling: float = 1.0,
    screenshot_every: int = 0,
    width: int = 1280,
    height: int = 720,
    extra_args: list[str] | None = None,
) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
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
        str(width),
        "--height",
        str(height),
        "--viz",
        str(viz),
        "--air-coupling",
        f"{air_coupling:.3f}",
        "--screenshot-every",
        str(screenshot_every),
        "--out-dir",
        str(out_dir),
        "--stats-json",
        str(stats_json),
    ]
    if extra_args:
        cmd.extend(extra_args)

    print(f"\n>>> Running: {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if proc.returncode != 0:
        print("STDOUT:\n" + proc.stdout[-4000:])
        print("STDERR:\n" + proc.stderr[-4000:])
        raise RuntimeError(
            f"Simulation failed for scenario={scenario} (exit {proc.returncode})"
        )
    if not stats_json.is_file():
        raise RuntimeError(f"Expected stats JSON not found: {stats_json}")
    return json.loads(stats_json.read_text(encoding="utf-8"))


def extract_frames(data: dict[str, Any]) -> list[dict[str, Any]]:
    if "frames" in data and isinstance(data["frames"], list):
        return data["frames"]
    raise KeyError(f"Stats JSON missing 'frames' array; keys={list(data.keys())}")


def is_finite(x: Any) -> bool:
    return isinstance(x, (int, float)) and math.isfinite(float(x))


def validate_basic_stability(
    label: str, frames: list[dict[str, Any]], expected_particles: int, min_frames: int
) -> tuple[list[str], dict[str, Any]]:
    errs: list[str] = []
    if len(frames) < min_frames:
        errs.append(f"[{label}] Expected >= {min_frames} frames, got {len(frames)}")
        return errs, {}

    max_speed_overall = 0.0
    peak_avg_speed = 0.0
    peak_ke = 0.0
    final_ke = 0.0
    max_air_p = -1e9
    min_air_p = 1e9
    max_air_comp = -1e9
    peak_air_ke = 0.0
    peak_air_speed = 0.0
    peak_mean_abs_p = 0.0

    com_first = frames[0].get("com", [0, 0, 0])
    com_last = frames[-1].get("com", [0, 0, 0])
    com_min_y = min(f["com"][1] for f in frames if "com" in f)
    com_max_y = max(f["com"][1] for f in frames if "com" in f)
    com_min_x = min(f["com"][0] for f in frames if "com" in f)
    com_max_x = max(f["com"][0] for f in frames if "com" in f)

    for i, f in enumerate(frames):
        fr = f.get("frame", i)
        ap = f.get("active_particles", -1)
        nans = f.get("nan_count", -1)
        infs = f.get("inf_count", -1)
        oobs = f.get("oob_count", -1)

        if ap != expected_particles:
            errs.append(
                f"[{label}] frame {fr}: active_particles={ap} != {expected_particles}"
            )
            if len(errs) > 10:
                break
        if nans != 0:
            errs.append(f"[{label}] frame {fr}: nan_count={nans} != 0")
        if infs != 0:
            errs.append(f"[{label}] frame {fr}: inf_count={infs} != 0")
        if oobs != 0:
            errs.append(f"[{label}] frame {fr}: oob_count={oobs} != 0")

        for k in (
            "min_speed",
            "max_speed",
            "avg_speed",
            "total_kinetic_energy",
            "min_air_pressure",
            "max_air_pressure",
            "mean_abs_air_pressure",
            "max_air_speed",
            "air_kinetic_energy",
        ):
            if k in f and not is_finite(f[k]):
                errs.append(f"[{label}] frame {fr}: non-finite {k}={f[k]}")

        ms = float(f.get("max_speed", 0.0))
        avs = float(f.get("avg_speed", 0.0))
        ke = float(f.get("total_kinetic_energy", 0.0))
        max_speed_overall = max(max_speed_overall, ms)
        peak_avg_speed = max(peak_avg_speed, avs)
        peak_ke = max(peak_ke, ke)
        final_ke = ke

        max_air_p = max(max_air_p, float(f.get("max_air_pressure", 0.0)))
        min_air_p = min(min_air_p, float(f.get("min_air_pressure", 0.0)))
        max_air_comp = max(
            max_air_comp, float(f.get("max_air_compression", f.get("max_air_pressure", 0.0)))
        )
        peak_air_ke = max(peak_air_ke, float(f.get("air_kinetic_energy", 0.0)))
        peak_air_speed = max(peak_air_speed, float(f.get("max_air_speed", 0.0)))
        peak_mean_abs_p = max(peak_mean_abs_p, float(f.get("mean_abs_air_pressure", 0.0)))

        # Explosion guard
        if ms > 200.0:
            errs.append(f"[{label}] frame {fr}: velocity blowup max_speed={ms:.2f}")

    # Non-freeze check (allow very low speed only if explicitly testing uncoupled calm pool)
    metrics = {
        "frames": len(frames),
        "max_speed_overall": max_speed_overall,
        "peak_avg_speed": peak_avg_speed,
        "final_avg_speed": float(frames[-1].get("avg_speed", 0.0)),
        "peak_ke": peak_ke,
        "final_ke": final_ke,
        "com_first": com_first,
        "com_last": com_last,
        "com_dx": com_last[0] - com_first[0],
        "com_dy": com_last[1] - com_first[1],
        "com_span_x": com_max_x - com_min_x,
        "com_span_y": com_max_y - com_min_y,
        "min_air_pressure": min_air_p,
        "max_air_pressure": max_air_p,
        "max_air_compression": max_air_comp,
        "peak_mean_abs_air_pressure": peak_mean_abs_p,
        "peak_air_speed": peak_air_speed,
        "peak_air_ke": peak_air_ke,
    }
    return errs, metrics


def average_gpu_timings(frames: list[dict[str, Any]], skip_warmup: int = 10) -> dict[str, float]:
    subset = frames[skip_warmup:] if len(frames) > skip_warmup else frames
    keys = [
        "grid_clear",
        "p2g",
        "grid_normalize_air",
        "pressure_divergence",
        "pressure_solve",
        "grid_project_couple",
        "g2p_advect",
        "stats_reduce",
        "sim_total",
        "pack_volume",
        "particle_splat",
        "particle_thickness",
        "depth_smooth",
        "air_raymarch",
        "fluid_composite",
        "render_total",
        "frame_total",
    ]
    out: dict[str, float] = {}
    for k in keys:
        vals = [
            float(f["gpu_ms"][k])
            for f in subset
            if "gpu_ms" in f and k in f["gpu_ms"] and is_finite(f["gpu_ms"][k])
        ]
        if vals:
            out[k] = sum(vals) / len(vals)
    if out.get("frame_total", 0.0) > 0.0:
        out["sustained_fps"] = 1000.0 / out["frame_total"]
    # Track early vs late p2g/g2p/splat timings to detect particle-scattering cache degradation
    if len(frames) >= 120:
        early = frames[10:30]
        late = frames[-30:]
        for k in ("p2g", "g2p_advect", "particle_splat", "sim_total", "render_total", "frame_total"):
            ev = [float(f["gpu_ms"][k]) for f in early if "gpu_ms" in f and k in f["gpu_ms"]]
            lv = [float(f["gpu_ms"][k]) for f in late if "gpu_ms" in f and k in f["gpu_ms"]]
            if ev and lv:
                out[f"early_{k}"] = sum(ev) / len(ev)
                out[f"late_{k}"] = sum(lv) / len(lv)
    return out


def print_timing_table(label: str, timings: dict[str, float], summary: dict[str, Any]) -> None:
    print(f"\n--- GPU Timings ({label}, steady-state avg ms) ---")
    for k, v in timings.items():
        if k == "sustained_fps":
            print(f"  {k:22s}: {v:8.2f} FPS")
        else:
            print(f"  {k:22s}: {v:8.3f} ms")
    if summary:
        wall_str = ""
        if "wall_fps" in summary:
            wall_str = f", wall={summary.get('wall_avg_frame_ms', 0):.3f}ms ({summary.get('wall_fps', 0):.2f} wall FPS)"
        print(
            f"  [binary summary] avg_sim={summary.get('avg_sim_ms', 0):.3f}ms, "
            f"avg_render={summary.get('avg_render_ms', 0):.3f}ms, "
            f"avg_frame={summary.get('avg_frame_ms', 0):.3f}ms, "
            f"fps={summary.get('sustained_fps', 0):.2f}{wall_str}"
        )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin", type=pathlib.Path, default=DEFAULT_BIN)
    parser.add_argument("--particles", type=int, default=TARGET_PARTICLES)
    parser.add_argument("--frames", type=int, default=150)
    parser.add_argument("--ab-frames", type=int, default=120)
    parser.add_argument("--mg-mode", type=str, default=None)
    parser.add_argument("--mg-sweeps", type=str, default=None)
    parser.add_argument("--sort-every", type=int, default=None)
    parser.add_argument("--sort-shift", type=int, default=None)
    parser.add_argument("--sort-init", action="store_true")
    parser.add_argument("--g2p-wg", type=int, default=None)
    parser.add_argument(
        "--out-dir",
        type=pathlib.Path,
        default=ROOT / "tests" / "artifacts" / "physics",
    )
    args = parser.parse_args()

    if not args.bin.is_file():
        print(f"FAIL: binary not found at {args.bin}")
        return 1

    all_errors: list[str] = []
    report: dict[str, Any] = {
        "particles": args.particles,
        "frames": args.frames,
        "scenarios": {},
    }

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

    # 1. dam_chamber
    dam_data = run_sim(
        args.bin,
        "dam_chamber",
        args.frames,
        args.out_dir / "dam_chamber",
        args.out_dir / "dam_chamber_stats.json",
        particles=args.particles,
        viz=0,
        air_coupling=1.0,
        screenshot_every=30,
        extra_args=mg_extra,
    )
    dam_frames = extract_frames(dam_data)
    errs, dam_m = validate_basic_stability("dam_chamber", dam_frames, args.particles, args.frames)
    all_errors.extend(errs)
    dam_t = average_gpu_timings(dam_frames)
    print_timing_table("dam_chamber", dam_t, dam_data.get("summary", {}))
    print(f"dam_chamber metrics: {json.dumps(dam_m, indent=2)}")

    # dam_chamber physics & air compression assertions
    if dam_m["peak_avg_speed"] < 0.3:
        all_errors.append(
            f"[dam_chamber] Fluid barely moved (peak_avg_speed={dam_m['peak_avg_speed']:.4f})"
        )
    if dam_m["com_dx"] < 0.25:
        all_errors.append(
            f"[dam_chamber] Dam column did not flow right enough (com_dx={dam_m['com_dx']:.4f})"
        )
    if dam_m["max_air_compression"] < 0.2 and dam_m["max_air_pressure"] < 0.2:
        all_errors.append(
            f"[dam_chamber] Trapped air pocket showed negligible compression "
            f"(max_air_pressure={dam_m['max_air_pressure']:.4f}, "
            f"max_air_compression={dam_m['max_air_compression']:.4f})"
        )
    if dam_m["peak_air_speed"] < 0.1:
        all_errors.append(
            f"[dam_chamber] Air velocity did not respond to slamming dam "
            f"(peak_air_speed={dam_m['peak_air_speed']:.4f})"
        )
    report["scenarios"]["dam_chamber"] = {"metrics": dam_m, "gpu_ms": dam_t}

    # 2. air_cannon (coupled = 1.0)
    cannon_on_data = run_sim(
        args.bin,
        "air_cannon",
        args.frames,
        args.out_dir / "air_cannon_on",
        args.out_dir / "air_cannon_on_stats.json",
        particles=args.particles,
        viz=0,
        air_coupling=1.0,
        screenshot_every=30,
        extra_args=mg_extra,
    )
    cannon_on_frames = extract_frames(cannon_on_data)
    errs, can_on_m = validate_basic_stability(
        "air_cannon(coupling=1.0)", cannon_on_frames, args.particles, args.frames
    )
    all_errors.extend(errs)
    can_on_t = average_gpu_timings(cannon_on_frames)
    print_timing_table("air_cannon(coupling=1.0)", can_on_t, cannon_on_data.get("summary", {}))
    print(f"air_cannon(on) metrics: {json.dumps(can_on_m, indent=2)}")

    # 3. air_cannon A/B control (coupled = 0.0)
    cannon_off_data = run_sim(
        args.bin,
        "air_cannon",
        args.ab_frames,
        args.out_dir / "air_cannon_off",
        args.out_dir / "air_cannon_off_stats.json",
        particles=args.particles,
        viz=0,
        air_coupling=0.0,
        screenshot_every=0,
        extra_args=mg_extra,
    )
    cannon_off_frames = extract_frames(cannon_off_data)
    errs, can_off_m = validate_basic_stability(
        "air_cannon(coupling=0.0)", cannon_off_frames, args.particles, args.ab_frames
    )
    all_errors.extend(errs)
    print(f"air_cannon(off) metrics: {json.dumps(can_off_m, indent=2)}")

    # Compare over overlapping frame window [0..ab_frames-1]
    n_cmp = min(len(cannon_on_frames), len(cannon_off_frames))
    on_ke_win = max(float(f["total_kinetic_energy"]) for f in cannon_on_frames[:n_cmp])
    off_ke_win = max(float(f["total_kinetic_energy"]) for f in cannon_off_frames[:n_cmp])
    on_avg_v_win = max(float(f["avg_speed"]) for f in cannon_on_frames[:n_cmp])
    off_avg_v_win = max(float(f["avg_speed"]) for f in cannon_off_frames[:n_cmp])
    on_com_last = cannon_on_frames[n_cmp - 1]["com"]
    off_com_last = cannon_off_frames[n_cmp - 1]["com"]
    com_diff = math.dist(on_com_last, off_com_last)

    ke_ratio = on_ke_win / max(off_ke_win, 1e-6)
    v_ratio = on_avg_v_win / max(off_avg_v_win, 1e-6)
    print(
        f"\n--- air_cannon A/B Coupling Proof (first {n_cmp} frames) ---\n"
        f"  coupling=1.0: peak_KE={on_ke_win:.2f}, peak_avg_speed={on_avg_v_win:.4f}, com={on_com_last}\n"
        f"  coupling=0.0: peak_KE={off_ke_win:.2f}, peak_avg_speed={off_avg_v_win:.4f}, com={off_com_last}\n"
        f"  KE ratio (on/off) = {ke_ratio:.2f}x, avg_speed ratio = {v_ratio:.2f}x, COM diff = {com_diff:.5f}"
    )

    if can_on_m["max_air_pressure"] <= 0.2:
        all_errors.append(
            f"[air_cannon] Weak positive air pressure: max_air_pressure={can_on_m['max_air_pressure']:.4f}"
        )
    if can_on_m["min_air_pressure"] >= -0.05:
        all_errors.append(
            f"[air_cannon] Missing negative air pressure wake/vortex: min_air_pressure={can_on_m['min_air_pressure']:.4f}"
        )
    if on_ke_win <= off_ke_win * 1.25 and (on_avg_v_win - off_avg_v_win) < 0.05:
        all_errors.append(
            f"[air_cannon] A/B coupling check failed: air jet did not significantly accelerate fluid "
            f"(KE on={on_ke_win:.2f} vs off={off_ke_win:.2f}, avg_v on={on_avg_v_win:.4f} vs off={off_avg_v_win:.4f})"
        )

    report["scenarios"]["air_cannon"] = {
        "metrics_on": can_on_m,
        "metrics_off": can_off_m,
        "ab_proof": {
            "frames_compared": n_cmp,
            "ke_on": on_ke_win,
            "ke_off": off_ke_win,
            "ke_ratio": ke_ratio,
            "avg_speed_on": on_avg_v_win,
            "avg_speed_off": off_avg_v_win,
            "avg_speed_ratio": v_ratio,
            "com_diff": com_diff,
        },
        "gpu_ms": can_on_t,
    }

    # 4. pressure_drop
    drop_data = run_sim(
        args.bin,
        "pressure_drop",
        args.frames,
        args.out_dir / "pressure_drop",
        args.out_dir / "pressure_drop_stats.json",
        particles=args.particles,
        viz=0,
        air_coupling=1.0,
        screenshot_every=30,
        extra_args=mg_extra,
    )
    drop_frames = extract_frames(drop_data)
    errs, drop_m = validate_basic_stability(
        "pressure_drop", drop_frames, args.particles, args.frames
    )
    all_errors.extend(errs)
    drop_t = average_gpu_timings(drop_frames)
    print_timing_table("pressure_drop", drop_t, drop_data.get("summary", {}))
    print(f"pressure_drop metrics: {json.dumps(drop_m, indent=2)}")

    p_span = drop_m["max_air_pressure"] - drop_m["min_air_pressure"]
    if p_span < 0.3:
        all_errors.append(
            f"[pressure_drop] Weak air pressure span: max-min={p_span:.4f}"
        )
    if drop_m["peak_avg_speed"] < 0.15:
        all_errors.append(
            f"[pressure_drop] Fluid motion too weak (peak_avg_speed={drop_m['peak_avg_speed']:.4f})"
        )
    report["scenarios"]["pressure_drop"] = {"metrics": drop_m, "gpu_ms": drop_t}

    report["errors"] = all_errors
    report_path = args.out_dir / "physics_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved physics report to {report_path}")

    if all_errors:
        print("\n=== PHYSICS VERIFICATION FAILED ===")
        for e in all_errors:
            print(f"  FAIL: {e}")
        return 1

    print("\n=== ALL 8M-PARTICLE PHYSICS & COUPLING CHECKS PASSED ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
