# Zero-Build WebGPU 8M–64M Coupled Fluid + Air Pressure Simulation

**Live Demo (Cloudflare):** **<https://fluid-sim.linusmixson.net>** (also <https://fluid-sim.demos.linusmixson.net>)

A 100% pure-GPU, zero-build, zero-dependency browser port of [`../vulkan-fluid-sim/`](../vulkan-fluid-sim/) using native ES modules and **26 zero-extension WebGPU Core WGSL shaders** (`common.wgsl` + `sim_physics.wgsl` + 17 compute shaders + 7 render shaders including dedicated instanced `hud_overlay.wgsl`), with 1:1 pure-shader visual & HUD parity to desktop `FluidSim.app`.

Runs **8,000,000 coupled fluid particles** by default (live-scalable from `0.5M` up to `min(64M, floor(maxStorageBufferBindingSize / 8))` without resetting the tank!) alongside a **192×128×128 compressible air pressure field** solved by a 4-level geometric multigrid W-cycle and rendered via Beer-Lambert depth/thickness shading + volumetric air raymarching.

## Quick Start (Zero Build)

- **Open Live:** <https://fluid-sim.linusmixson.net> (also <https://fluid-sim.demos.linusmixson.net>; Chrome, Edge, or Safari with WebGPU enabled)
- **Run Locally:** No `npm`, no bundler, no WebAssembly, no build step — serve directly over HTTP with any static server:

```bash
cd /path/to/demos/web-fluid-sim
python3 -m http.server 8000
# Open http://localhost:8000/ in Chrome, Edge, or Safari (WebGPU enabled)
```

Or serve the repository root (`python3 -m http.server 8000`) and visit `http://localhost:8000/web-fluid-sim/`.

- **Deploy to Cloudflare (`fluid-sim.demos.linusmixson.net`):**
```bash
cd /path/to/demos/web-fluid-sim
cf deploy .
```

## Verified Benchmarks (Apple M5 Pro · Chrome 158 WebGPU · `timestamp-query`)

Measured live via [`tests/profile_webgpu.mjs`](./tests/profile_webgpu.mjs) and [`tests/verify_webgpu.mjs`](./tests/verify_webgpu.mjs) (`apple · metal-3`, `0` console errors, `0` WebGPU validation warnings, `0` WGSL extensions). Eliminating thread-private Metal stack arrays across all 18 sim shaders, unrolling trilinear/stencil taps, specializing `HAS_TOOL_SPEC` in `fluid_composite.wgsl`, and splitting the 3×5 bitmap-font + SDF HUD into a 2-quad instanced `hud_overlay.wgsl` pass cut total 8M GPU time by up to **-28.6%** (`dam_chamber` `20.18 -> 14.41 ms`, `simAvgMs` `9.40 -> 6.70 ms`):

| Scenario / Mode | Active Particles | Sim GPU (`simAvgMs`) | Total GPU (`totalAvgMs`) | Sustained Wall FPS |
| :--- | ---: | ---: | ---: | ---: |
| **Dam Chamber** (`1280×720@1x`, `viz 0`) | `8,000,000` | **`6.70 ms`** (`-28.7%`) | **`14.41 ms`** (`-28.6%`) | **`60.0 FPS`** (VSync) |
| **Air Cannon** (`1280×720@1x`, `viz 0`) | `8,000,000` | **`6.44 ms`** (`-13.1%`) | **`13.70 ms`** (`-13.7%`) | **`60.0 FPS`** (VSync) |
| **Pressure Drop** (`1280×720@1x`, `viz 0`) | `8,000,000` | **`6.35 ms`** (`-17.7%`) | **`13.54 ms`** (`-18.1%`) | **`60.0 FPS`** (VSync) |
| **Dam Chamber Retina** (`1920×1080@2x`, `viz 0`) | `8,000,000` | **`7.27 ms`** (`-10.1%`) | **`16.81 ms`** (`-8.5%`) | **`60.0 FPS`** (VSync) |
| **Air Cannon Retina** (`1920×1080@2x`, `viz 0`) | `8,000,000` | **`6.81 ms`** (`-12.6%`) | **`15.33 ms`** (`-11.4%`) | **`60.0 FPS`** (VSync) |
| **Dynamic Resample (Up)** | `16,000,000` | — | `16.68 ms` wall | **`59.95 FPS`** (VSync) |
| **Aperture Hose (`WATER: POUR / PUMP`)** | `8M → 9.04M → 7.58M` | — | `16.7 ms` wall | **`60.0 FPS`** |
| **Aperture Hose (`AIR: BLOW` submerged)** | `8,000,000` | — | `16.7 ms` wall | **`60.0 FPS`** |

Enable live pass profiling anytime by appending `?profile=1` to the URL and calling `window.__fluidSim.getPassTimings()` in DevTools.

## Key Features & Architecture

- **100% Zero-Extension WebGPU Core WGSL**:
  - Zero `enable f16` or `enable subgroups` directives — runs natively on every WebGPU-capable browser.
  - Compact `16 B/particle` representation (`8 B` `pos_aux` + `8 B` `vel_aux` via `pack2x16float`/`unpack2x16float`), fitting `8,000,000` particles comfortably inside WebGPU's guaranteed `128 MiB` `maxStorageBufferBindingSize` floor.
  - Every shader stage stays within `<= 6` storage buffers (guaranteed limit is `8`).
  - 2D particle dispatch (`particleGlobalId`) avoids the `65,535` single-dimension workgroup cap for live scaling up to `64M` particles.
  - Workgroup-shared 256-lane Blelloch stream compaction (`portal_compact.wgsl`) for smooth `WATER: PUMP` draining without subgroup intrinsics.
  - Overflow-free pure-`u32` 64-bit `mulDivU32` resampling (`resample_particles.wgsl`) with isotropic 3D Fibonacci-ball jitter for seamless live particle-count scaling.
- **Mobile Dual-Grid (`96×64×64`), Full Analytical AA & Pre-Activation GPU Calibration (`js/hardware_grader.js`)**:
  - **Dual-Grid Startup Architecture**: Desktop keeps the exact `192×128×128` (`8.0M` default, `250K..64M`) grid verbatim; phones & tablets run an **8×-lighter `96×64×64` grid** (`393,216` cells, `48×32×32` volume, `~19 MB` grid VRAM) over the exact same `[0..6]×[0..4]×[0..4]` world domain (`?grid=96` / `?grid=192`), plus `MOBILE_FAST_SPEC` quarter-res `air_raymarch` and lightweight shading.
  - **Full Screen-Space Analytical Antialiasing**: Pixel-footprint glass & baffle edge AA (`boxEdgeMaskAA`), grazing-aware band-limited floor & wall grid AA, 1px water silhouette AA, and pixel-snapped 3×5 `hud_overlay.wgsl` glyphs — crisp Retina DPR (`1.25×..2.0×`, never crushed below `1.25×` on 3× OLED phones).
  - **Pre-Activation 2-Point + Adaptive Probe C GPU Calibration (Zero Undershoot, Zero Overshoot)**: Before Frame 0 is revealed, `#loading-overlay` runs a quick (`~40–250 ms`) un-VSynced offscreen GPU benchmark (`overrideTargetView` + `onSubmittedWorkDone()`, works identically on iOS Safari WebGPU without `timestamp-query`) measuring `T(N) = T_fixed + k·N` across two counts (`150K → 750K` phone, `250K → 1.25M` tablet, `2M → 8M` desktop) plus an adaptive 3rd verification probe (`Probe C`, up to `2M` phone / `3M` tablet / `24M` desktop) when fast GPUs have headroom, capturing the true post-SLC memory-bandwidth curve and floor-snapping `N_opt` to a conservative budget (`12.6 ms` phone / `13.0 ms` tablet / `13.8 ms` desktop; bypassable via `?particles=N`, `?bench=0`, or `?autoGrade=0`). On Apple M5 Pro Retina `2×`, Probe C naturally calibrates to **`22.0M` particles at locked `60.0 FPS`** in `~200 ms`. Post-calibration upward runtime stepping is disabled (`allowRuntimeUpgrade = false`), keeping only a gentle downward thermal safety valve (`< 42 FPS` sustained `>= 4 s`, `8 s` cooldown, ~25% step down, never steps back up; dock badge shows `CAL` / `THRM` / `USER`).
  - **Portrait Auto-Framing, Multi-Touch & 2-Row Mobile Dock**: Portrait viewports (`aspect < 1`) pull camera distance smoothly; 1-finger toggles `TOUCH: TOOL` ↔ `TOUCH: ORBIT` while 2-finger pinch + drag always zooms/orbits; compact 2-row `#mobile-dock` (strictly `display: none` on desktop) provides `TOOL`, context-disabled `INVERT` & `MEDIUM`, `HUD`, `TOUCH`, `SCENE`, and `RESET` cleanly below the elevated `AIR PRESSURE` legend (`?mobile=1` previews mobile UI on desktop).
- **Full v11.7 Physics & Rendering Parity**:
  - **4-Level Geometric Multigrid W-Cycle** (`mg_smooth`, `mg_restrict`, `mg_prolong`) solving coupled incompressible water + compressible barometric air pressure on `192×128×128`.
  - **3 Built-in Scenarios**: `Dam` (trapped-air baffle compression), `Cannon` (angled supersonic air vortex jet), `Drop` (oscillating barometric cavity).
  - **4 Visualization Modes**: `All` (Combined Beer-Lambert water + volumetric air), `Fluid` (water + caustics only), `Air` (192×128×128 air pressure slice + velocity arrows), `Press` (hydrostatic pressure-colored particles).
  - **Unified Interactive 3D Tools**: `Stir Paddle`, `Vortex`, `Blast / Suction`, and the physical **Aperture Hose** (`WATER: POUR / PUMP`, `AIR: BLOW / SUCK`, 2-node elastic draped hose with 8-substep swept wall/baffle collision, over-rim lifting, underwater bubbling jacuzzi cavity & rising plume, and zero outside-tank floor bleed).

## Controls

| Input | Action |
| :--- | :--- |
| **Left Drag** | Apply active 3D interactive tool |
| **Right Drag** or **Shift + Left Drag** | Rotate (orbit) camera |
| **Mouse Wheel** | Zoom in / out |
| **`T`** | Cycle 3D tool (`Stir Paddle` / `Vortex` / `Blast` / `Aperture Hose`) |
| **`M`** | Toggle Aperture Hose medium (`WATER` ↔ `AIR`) |
| **`Alt` / `X`** | Momentarily invert tool direction (`POUR ↔ PUMP`, `BLOW ↔ SUCK`, `PUSH ↔ PULL`) |
| **`Space`** | Fire downward air blast |
| **`1` / `2` / `3`** | Switch scenario (`Dam` / `Cannon` / `Drop`) |
| **`V`** | Cycle visualization mode (`All` / `Fluid` / `Air` / `Press`) |
| **`-` / `+`** | Adjust volumetric air visibility |
| **`[` / `]`** | Move Z-slice plane (in `Air` mode) |
| **`↑` / `↓`** | Adjust tool radius |
| **`Enter`** / **`.`** | Pause / single-step |
| **`R`** | Reset tank |
| **`H`** | Toggle HUD panel |
| **`P`** | Save PNG screenshot |

## Automated Verification

```bash
# 1. Static zero-build, pure-GPU host, & zero-extension WGSL audit
python3 tests/audit_webgpu_static.py

# 2. Live Chrome WebGPU end-to-end verification & 8M/16M benchmark (Node 24+, zero npm deps)
node tests/verify_webgpu.mjs --url https://fluid-sim.linusmixson.net

# 3. Per-pass WebGPU timestamp-query GPU profiler (1x & 2x Retina)
node tests/profile_webgpu.mjs

# 4. Pre-activation GPU calibration, anti-overshoot thermal valve & mobile portrait/landscape suite
node tests/verify_mobile_grader.mjs --url https://fluid-sim.linusmixson.net
```
