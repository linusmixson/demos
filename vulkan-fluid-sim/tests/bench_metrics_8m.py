#!/usr/bin/env python3
"""
Official Performance Metrics Benchmark Harness for /Users/linus/dev/fluid-sim
at N = 8,000,000 particles (1280x720, Apple M5 Pro / MoltenVK).

Measures every optimization round cleanly and comparably:
  - Runs all 3 scenarios (dam_chamber, air_cannon, pressure_drop) for 200 frames
    (skipping first 20 warmup frames for steady-state percentiles).
  - Primary metric (--stats-every 0): geometric-mean Wall ms/frame & GPU ms/frame
    across all 3 scenarios, plus avg / p50 / p95 per scenario and GPU utilization.
  - Breakdown pass (--stats-every 1): full per-pass GPU ms table + 0 NaN/Inf/OOB
    integrity verification on all 200 frames.
  - Appends results to tests/benchmarks/history.json and diffs against v3.3 baseline
    and previous best!
"""

from __future__ import annotations

import argparse
import json
import math
import pathlib
import re
import subprocess
import sys
import tempfile
import time
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_BIN = ROOT / "build" / "vulkan_fluid_8m"
DEFAULT_HISTORY = ROOT / "tests" / "benchmarks" / "history.json"
SCENARIOS = ("dam_chamber", "air_cannon", "pressure_drop")

PASS_KEYS = (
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
)


def percentile(sorted_vals: list[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = (len(sorted_vals) - 1) * (p / 100.0)
    lo = int(math.floor(idx))
    hi = min(lo + 1, len(sorted_vals) - 1)
    frac = idx - lo
    return sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac


def geom_mean(vals: list[float]) -> float:
    pos = [max(v, 1e-9) for v in vals]
    return math.exp(sum(math.log(v) for v in pos) / len(pos))


def check_gpu_contention() -> list[str]:
    proc = subprocess.run(["ps", "aux"], capture_output=True, text=True)
    hits = []
    for line in proc.stdout.splitlines():
        if ("FluidSim" in line or "vulkan_fluid_8m" in line) and "bench_metrics" not in line and "grep" not in line:
            hits.append(line.strip())
    return hits


def run_benchmark_pass(
    binary: pathlib.Path,
    scenario: str,
    frames: int,
    particles: int,
    stats_every: int,
    stats_json: pathlib.Path,
    extra_args: list[str],
) -> dict[str, Any]:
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
        "0",
        "--stats-json",
        str(stats_json),
    ] + extra_args
    proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if proc.returncode != 0:
        print("STDOUT:\n" + proc.stdout[-3000:])
        print("STDERR:\n" + proc.stderr[-3000:])
        raise RuntimeError(f"Benchmark run failed ({scenario}, stats_every={stats_every})")
    return json.loads(stats_json.read_text(encoding="utf-8"))


def summarize_primary(data: dict[str, Any], warmup: int) -> dict[str, Any]:
    frames = data["frames"]
    steady = frames[warmup:] if len(frames) > warmup else frames
    gpu_vals = sorted(float(f["gpu_ms"]["frame_total"]) for f in steady)
    sim_vals = [float(f["gpu_ms"]["sim_total"]) for f in steady]
    ren_vals = [float(f["gpu_ms"]["render_total"]) for f in steady]
    avg_gpu = sum(gpu_vals) / len(gpu_vals)
    p50_gpu = percentile(gpu_vals, 50.0)
    p95_gpu = percentile(gpu_vals, 95.0)
    avg_sim = sum(sim_vals) / len(sim_vals)
    avg_ren = sum(ren_vals) / len(ren_vals)

    summary = data.get("summary", {})
    wall_ms = float(summary.get("wall_avg_frame_ms", avg_gpu))
    wall_fps = float(summary.get("wall_fps", 1000.0 / max(wall_ms, 1e-6)))
    gpu_util = min(1.5, avg_gpu / max(wall_ms, 1e-6))

    return {
        "gpu_avg_ms": round(avg_gpu, 4),
        "gpu_p50_ms": round(p50_gpu, 4),
        "gpu_p95_ms": round(p95_gpu, 4),
        "gpu_fps": round(1000.0 / max(avg_gpu, 1e-6), 2),
        "sim_avg_ms": round(avg_sim, 4),
        "render_avg_ms": round(avg_ren, 4),
        "wall_avg_ms": round(wall_ms, 4),
        "wall_fps": round(wall_fps, 2),
        "gpu_utilization": round(gpu_util, 4),
    }


def summarize_breakdown(data: dict[str, Any], warmup: int, expected_particles: int) -> tuple[dict[str, float], list[str]]:
    frames = data["frames"]
    errs: list[str] = []
    for f in frames:
        if f.get("active_particles") != expected_particles:
            errs.append(f"f{f.get('frame')}: active={f.get('active_particles')} != {expected_particles}")
            break
        if f.get("nan_count", -1) != 0 or f.get("inf_count", -1) != 0 or f.get("oob_count", -1) != 0:
            errs.append(
                f"f{f.get('frame')}: nan={f.get('nan_count')} inf={f.get('inf_count')} oob={f.get('oob_count')}"
            )
            break

    steady = frames[warmup:] if len(frames) > warmup else frames
    out: dict[str, float] = {}
    for k in PASS_KEYS:
        vals = [float(f["gpu_ms"][k]) for f in steady if k in f.get("gpu_ms", {})]
        if vals:
            out[k] = round(sum(vals) / len(vals), 4)
    # Combined p2g bucket (includes pre-p2g fill/barrier time due to async timestamps)
    out["fill_plus_p2g"] = round(out.get("grid_clear", 0.0) + out.get("p2g", 0.0), 4)
    summary = data.get("summary", {})
    out["wall_avg_ms"] = round(float(summary.get("wall_avg_frame_ms", out.get("frame_total", 0.0))), 4)
    out["wall_fps"] = round(float(summary.get("wall_fps", 0.0)), 2)
    return out, errs


def estimate_vram_mb(particles: int) -> dict[str, float]:
    """Estimate static GPU buffer footprint from current sim_shared.h struct/type layout."""
    hdr = (ROOT / "include" / "sim_shared.h").read_text(encoding="utf-8")
    # Detect particle stride (pos_aux + vel_aux)
    pos_b = 8 if "u16vec4" in (ROOT / "shaders/common/sim_shared.glsl").read_text() and "pos_aux" in hdr else 16
    glsl = (ROOT / "shaders/common/sim_shared.glsl").read_text(encoding="utf-8")
    pos_b = 8 if re.search(r"\b(?:uvec2|u16vec4)\s+pos_aux\b", glsl) else 16
    vel_b = 8 if re.search(r"\bf16vec4\s+vel_aux\b", glsl) else 16

    cells = 192 * 128 * 128
    mg_coarse = 448512
    sim_hpp = (ROOT / "src" / "sim_pipeline.hpp").read_text(encoding="utf-8")
    particle_banks = 2 if "pos_aux_b_" in sim_hpp else 1
    sort_mb = ((393216 + 384) * 4) / (1024.0 * 1024.0) if particle_banks == 2 else 0.0
    particle_mb = particle_banks * particles * (pos_b + vel_b) / (1024.0 * 1024.0) + sort_mb
    # 5x f16vec4 grids (8B) + p2g_accum (16B) + grid_pressure (4B) + grid_pressure_rhs (4B) + MG coarse (8B)
    grid_mb = (cells * (5 * 8 + 16 + 4 + 4) + mg_coarse * (4 + 4)) / (1024.0 * 1024.0)
    # Render buffers: 96x64x64 volumes (8B+4B) + 1280x720 raster/smooth/color (~28 MB)
    render_mb = (96 * 64 * 64 * 12 + 1280 * 720 * 28) / (1024.0 * 1024.0)
    return {
        "pos_bytes_per_particle": pos_b,
        "vel_bytes_per_particle": vel_b,
        "particle_banks": particle_banks,
        "particle_buffers_mb": round(particle_mb, 1),
        "grid_buffers_mb": round(grid_mb, 1),
        "render_targets_mb": round(render_mb, 1),
        "total_gpu_footprint_mb": round(particle_mb + grid_mb + render_mb, 1),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--label", required=True, help="Version/wave label (e.g. v3.3, v4, v5)")
    parser.add_argument("--bin", type=pathlib.Path, default=DEFAULT_BIN)
    parser.add_argument("--frames", type=int, default=200)
    parser.add_argument("--warmup", type=int, default=20)
    parser.add_argument("--particles", type=int, default=8_000_000)
    parser.add_argument("--history", type=pathlib.Path, default=DEFAULT_HISTORY)
    parser.add_argument("--no-save", action="store_true", help="Do not append to history.json")
    parser.add_argument("--mg-mode", type=str, default=None, help="Optional MG mode (v1|w1|v2)")
    parser.add_argument("--mg-sweeps", type=str, default=None, help="Optional MG sweeps (33|23|22|22c|22cc|22cc6)")
    parser.add_argument("--sort-every", type=int, default=None, help="Optional GPU spatial sort cadence (0=off, e.g. 64)")
    parser.add_argument("--sort-shift", type=int, default=None, help="Optional GPU sort bin shift (1=2^3, 2=4^3)")
    parser.add_argument("--sort-init", action="store_true", help="Run 1-shot sort right after init_particles")
    parser.add_argument("--g2p-wg", type=int, default=None, help="Optional g2p_advect workgroup size (128|256)")
    parser.add_argument("--extra-args", nargs="*", default=[])
    args = parser.parse_args()

    if not args.bin.is_file():
        print(f"FAIL: binary not found at {args.bin}")
        return 1

    contenders = check_gpu_contention()
    if contenders:
        print("WARNING: Other FluidSim/vulkan_fluid_8m processes detected on GPU:")
        for c in contenders:
            print(f"  {c}")

    primary_results: dict[str, Any] = {}
    breakdown_results: dict[str, Any] = {}
    all_errors: list[str] = []
    device_name = "unknown"
    driver_info = "unknown"

    extra_args = list(args.extra_args)
    if args.mg_mode:
        extra_args.extend(["--mg-mode", args.mg_mode])
    if args.mg_sweeps:
        extra_args.extend(["--mg-sweeps", args.mg_sweeps])
    if args.sort_every is not None:
        extra_args.extend(["--sort-every", str(args.sort_every)])
    if args.sort_shift is not None:
        extra_args.extend(["--sort-shift", str(args.sort_shift)])
    if args.sort_init:
        extra_args.append("--sort-init")
    if args.g2p_wg is not None:
        extra_args.extend(["--g2p-wg", str(args.g2p_wg)])

    with tempfile.TemporaryDirectory(prefix="fluid_bench_") as tmpdir:
        tmp = pathlib.Path(tmpdir)
        for sc in SCENARIOS:
            print(f">>> Benchmarking {sc} (--stats-every 0, {args.frames}f)...")
            d0 = run_benchmark_pass(
                args.bin, sc, args.frames, args.particles, 0, tmp / f"{sc}_s0.json", extra_args
            )
            device_name = d0.get("device", device_name)
            driver_info = d0.get("driver", driver_info)
            primary_results[sc] = summarize_primary(d0, args.warmup)

            print(f">>> Benchmarking {sc} (--stats-every 1 breakdown, {args.frames}f)...")
            d1 = run_benchmark_pass(
                args.bin, sc, args.frames, args.particles, 1, tmp / f"{sc}_s1.json", extra_args
            )
            bd, errs = summarize_breakdown(d1, args.warmup, args.particles)
            breakdown_results[sc] = bd
            all_errors.extend([f"[{sc}] {e}" for e in errs])

    gmean_wall_ms = geom_mean([primary_results[s]["wall_avg_ms"] for s in SCENARIOS])
    gmean_gpu_ms = geom_mean([primary_results[s]["gpu_avg_ms"] for s in SCENARIOS])
    gmean_wall_fps = 1000.0 / gmean_wall_ms
    gmean_gpu_fps = 1000.0 / gmean_gpu_ms
    gmean_util = geom_mean([primary_results[s]["gpu_utilization"] for s in SCENARIOS])
    vram = estimate_vram_mb(args.particles)

    # Approximate per-frame DRAM bytes touched (conservative lower bound across all active passes)
    # p2g (pos+vel read + p2g write ~180MB) + norm/div/mg/proj (~500MB) + g2p (pos RW + vel RW + grid R ~480MB)
    pos_b = vram["pos_bytes_per_particle"]
    vel_b = vram["vel_bytes_per_particle"]
    est_dram_gb_per_frame = (
        args.particles * (3.0 * pos_b + 3.0 * vel_b) + 192 * 128 * 128 * 210.0
    ) / 1e9
    eff_bw_gbs = est_dram_gb_per_frame / (gmean_gpu_ms / 1000.0)

    entry = {
        "label": args.label,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "extra_args": extra_args,
        "gpu_clean": len(contenders) == 0,
        "gpu_contenders": contenders,
        "device": device_name,
        "driver": driver_info,
        "particles": args.particles,
        "frames": args.frames,
        "warmup": args.warmup,
        "composite": {
            "gmean_wall_ms": round(gmean_wall_ms, 4),
            "gmean_wall_fps": round(gmean_wall_fps, 2),
            "gmean_gpu_ms": round(gmean_gpu_ms, 4),
            "gmean_gpu_fps": round(gmean_gpu_fps, 2),
            "gmean_gpu_utilization": round(gmean_util, 4),
            "est_dram_gb_per_frame": round(est_dram_gb_per_frame, 3),
            "est_effective_bw_gbs": round(eff_bw_gbs, 1),
        },
        "vram_estimate": vram,
        "primary_no_stats": primary_results,
        "breakdown_stats1": breakdown_results,
        "integrity_errors": all_errors,
    }

    # Load history for comparison & append
    history: list[dict[str, Any]] = []
    if args.history.is_file():
        history = json.loads(args.history.read_text(encoding="utf-8"))

    baseline = next((h for h in history if h.get("label") in ("v3.3_baseline", "v3.3")), None)
    prev_best = min(history, key=lambda h: h["composite"]["gmean_wall_ms"]) if history else None

    if not args.no_save:
        args.history.parent.mkdir(parents=True, exist_ok=True)
        # Replace if same label already exists, else append
        history = [h for h in history if h.get("label") != args.label]
        history.append(entry)
        args.history.write_text(json.dumps(history, indent=2), encoding="utf-8")

    print("\n" + "=" * 88)
    print(f"BENCHMARK SUMMARY: {args.label} ({device_name} / {driver_info}, N={args.particles:,}, 1280x720)")
    print("=" * 88)
    print(
        f"PRIMARY COMPOSITE (--stats-every 0, gmean across 3 scenarios):\n"
        f"  Wall: {gmean_wall_ms:.3f} ms/frame ({gmean_wall_fps:.2f} wall FPS)\n"
        f"  GPU : {gmean_gpu_ms:.3f} ms/frame ({gmean_gpu_fps:.2f} GPU FPS) | GPU Util: {gmean_util*100:.1f}%\n"
        f"  VRAM: ~{vram['total_gpu_footprint_mb']:.1f} MB "
        f"(particles={vram['particle_buffers_mb']}MB [{pos_b}B+{vel_b}B], grid={vram['grid_buffers_mb']}MB, ren={vram['render_targets_mb']}MB)\n"
        f"  Est DRAM traffic: ~{est_dram_gb_per_frame:.2f} GB/frame -> ~{eff_bw_gbs:.1f} GB/s effective"
    )
    if baseline and baseline["label"] != args.label:
        b_ms = baseline["composite"]["gmean_wall_ms"]
        print(
            f"  vs v3.3 baseline ({b_ms:.3f} ms): {b_ms - gmean_wall_ms:+.3f} ms "
            f"({b_ms / gmean_wall_ms:.3f}x speedup, {(1.0 - gmean_wall_ms / b_ms)*100:+.1f}%)"
        )
    if prev_best and prev_best["label"] != args.label:
        p_ms = prev_best["composite"]["gmean_wall_ms"]
        print(
            f"  vs prev best ({prev_best['label']} {p_ms:.3f} ms): {p_ms - gmean_wall_ms:+.3f} ms "
            f"({p_ms / gmean_wall_ms:.3f}x)"
        )

    print("\n--- Primary Scenario Table (--stats-every 0, steady-state frames 20..199) ---")
    print(f"{'Scenario':15s} {'Wall ms':>9s} {'Wall FPS':>9s} {'GPU avg':>9s} {'GPU p50':>9s} {'GPU p95':>9s} {'Util':>7s}")
    for sc in SCENARIOS:
        r = primary_results[sc]
        print(
            f"{sc:15s} {r['wall_avg_ms']:9.3f} {r['wall_fps']:9.2f} "
            f"{r['gpu_avg_ms']:9.3f} {r['gpu_p50_ms']:9.3f} {r['gpu_p95_ms']:9.3f} {r['gpu_utilization']*100:6.1f}%"
        )

    print("\n--- Per-Pass GPU Breakdown (--stats-every 1, steady-state avg ms) ---")
    hdr_passes = [
        ("fill+p2g", "fill_plus_p2g"),
        ("norm_air", "grid_normalize_air"),
        ("p_div", "pressure_divergence"),
        ("mg_solve", "pressure_solve"),
        ("proj", "grid_project_couple"),
        ("g2p+ras", "g2p_advect"),
        ("g_stats", "stats_reduce"),
        ("SIM", "sim_total"),
        ("pack", "pack_volume"),
        ("blur", "particle_thickness"),
        ("smooth", "depth_smooth"),
        ("air_ray", "air_raymarch"),
        ("comp", "fluid_composite"),
        ("REN", "render_total"),
        ("TOTAL", "frame_total"),
    ]
    print(f"{'Pass':10s} " + " ".join(f"{sc:>14s}" for sc in SCENARIOS))
    for label_p, key_p in hdr_passes:
        print(f"{label_p:10s} " + " ".join(f"{breakdown_results[sc].get(key_p, 0.0):14.3f}" for sc in SCENARIOS))

    if all_errors:
        print("\nINTEGRITY FAILURES:")
        for e in all_errors:
            print(f"  FAIL: {e}")
        return 1
    print("\nIntegrity: active_particles=8,000,000, nan=0, inf=0, oob=0 across all 600 breakdown frames.")
    if not args.no_save:
        print(f"Saved benchmark entry '{args.label}' to {args.history}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
