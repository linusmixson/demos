# Vulkan 8M Coupled Fluid + Air Pressure Simulation

A **100% pure-Vulkan-shader** 3D **8,000,000-particle** two-way coupled liquid and compressible air pressure simulation & volumetric renderer built for Apple Silicon (MoltenVK / macOS arm64), sustaining **118–128 FPS wall-clock (`7.81–8.47 ms/frame`)** at `1280x720` with all **8,000,000 particles** active on Apple M5 Pro.

> **"Nothing But Vulkan Shaders"**: Zero CPU physics loops, zero CPU particle initialization loops, and zero CPU grid/pressure math. Every single step — 8M particle initialization, P2G mass/momentum scatter, air advection, 4-level geometric multigrid coupled fluid+air pressure solve, interfacial drag, G2P FLIP/PIC advection, single-pass compute rasterization, bilateral depth smoothing, 3D volumetric air raymarching, compositing, and GPU telemetry reduction — executes strictly in compiled Vulkan SPIR-V shaders.

---

## Key Features

- **8,000,000 Coupled FLIP/PIC Particles** on a `192 x 128 x 128` (`3,145,728`-cell) cubic 3D Eulerian grid (`dx = 0.03125 m`, world domain `6 x 4 x 4 m`).
- **Genuine Two-Way Fluid + Compressible Air Pressure Coupling**:
  - Two-phase variable-density Helmholtz–Poisson pressure solver (`RHO_WATER = 1.0`, `RHO_AIR = 0.020`, `C_AIR = 22 m/s`, `K_AIR = 9.68 kPa`) solved via a **4-level phase-separated Geometric Multigrid V-cycle** (`192x128x128 -> 96x64x64 -> 48x32x32 -> 24x16x16`) with shared-memory halo-tiled Red-Black Gauss-Seidel smoothers.
  - Quadratic aerodynamic shear/form drag across the air–water free surface and acoustic air pressure propagation (`delta_p` in kPa).
  - Runtime `--air-coupling <float>` toggle (`C` key interactively) to A/B demonstrate air-driven fluid displacement (`air_cannon`: glass-still `peak_KE = 0.00` at `0.0` vs `peak_KE = 233,500` / `maxV = 8.1 m/s` at `1.0`).
- **Direct 3D Interactive Fluid & Air Tools** (100% GPU compute + analytical 3D depth-tested tool cursor):
  - `0` **Stir / Wave Paddle**: Drag directly through the 8M particles to carve waves, splashes, and dipole air pressure wakes.
  - `1` **Air Jet / Blower**: Aim a high-pressure swirling pneumatic jet (`+7.2 kPa`, or reverse suction with `Alt`/`X`) anywhere inside the tank.
  - `2` **Vortex / Whirlpool**: Spin up a Rankine water funnel with a vivid glowing cyan low-pressure (`-6.2 kPa`) cyclone core.
  - `3` **Pressure Blast / Vacuum Suction**: Radial outward shockwave (`+10.5 kPa`), or hold `Alt`/`X` for an inward vacuum well (`-8.5 kPa`) pulling a towering water plume upward.
- **Perceptual Air Pressure Visualization**: Smooth `asinh` soft-log transfer curve with 3D iso-pressure wavefront contours boosts subtle `0.2–3.0 kPa` drafts and vortex rings while keeping `15–50+ kPa` peaks rich amber-crimson without washout (live-adjustable via `=` / `-`).
- **Long-Horizon Physical Stability & Settling**:
  - Sub-grid bulk-water cavitation pinhole suppression (prevents 1-cell particle-sampling voids from pressurizing inside bulk water while leaving macroscopic trapped air pockets & bubbles intact).
  - Strictly dissipative semi-implicit Newton's-3rd-law interfacial aerodynamic drag, adaptive FLIP/PIC (`92%` energetic waves -> `84%` calm water), and physical viscous/thermal-acoustic damping so `dam_chamber` sloshes naturally and settles to a mirror-calm equilibrium pool (`99.999%` KE dissipation by frame 2,400).
- **3 Showcase Scenarios**:
  1. `dam_chamber` (`1`): Tall 8M-particle water column collapses and slams beneath a ceiling-hung baffle into a sealed right chamber, visibly compressing the trapped air pocket (`+53 kPa`) while creating a low-pressure wake behind the breaking wave.
  2. `air_cannon` (`2`): Calm pool of 8M particles blasted by a pulsed swirling pneumatic air jet from above, carving a glossy crater and spinning off a luminous 3D toroidal vortex ring.
  3. `pressure_drop` (`3`): Pressurized submerged air cavity erupts as a buoyant water geyser through a sweeping atmospheric pressure wave across the upper dome.
- **4 Real-Time Visualization Modes (`V` key / `--viz 0..3`)**:
  - `0` **Combined** (hero default): Physical Beer-Lambert turquoise water, aerated whitewater foam, Fresnel reflections, floor caustics, glass tank/baffle/nozzle, and 3D volumetric amber/cyan air pressure with legend.
  - `1` **Fluid Only**: Clean photorealistic water, foam, caustics, and glass enclosure.
  - `2` **Air Pressure Volume + Midplane Cross-Section Slice**: Full-resolution `192x128x128` scientific slice with animated 2D air velocity vector arrows, iso-pressure contours, and ghosted fluid contour.
  - `3` **Pressure- & Velocity-Mapped 8M Particles**: Direct per-particle velocity and hydrostatic/dynamic pressure colormap across all 8,000,000 particles.

---

## Hardware-Roofline Architecture (18 SPIR-V Shaders)

| Stage | Shader(s) | Workgroup / Dispatch | Key Optimizations |
| :--- | :--- | :--- | :--- |
| **Init** | `init_particles.comp`, `init_grid.comp` | `256x1x1`, `8x8x4` | Stratified 3D GPU lattice flush to walls/floor (0 CPU init) |
| **P2G Scatter** | `p2g.comp` | `256x1x1` (8M) | Overflow-safe interleaved `int[4*CELLS]` fixed-point `atomicAdd`, FP16 `vel_aux` (`64 MB`) |
| **Normalize + Air Advect** | `grid_normalize_air.comp` | `8x8x4` | Fuses `p2g_accum` clear while hot in L1, RK2 semi-Lagrangian air advection, FP16 grid SSBOs |
| **Divergence + RHS** | `pressure_divergence.comp` | `8x8x4` | MAC face divergence + Helmholtz compressibility diagonal in `f16vec2` (`4x` smaller) |
| **4-Level MG V-Cycle** | `mg_smooth.comp`, `mg_restrict.comp`, `mg_prolong.comp` | `8x8x4` | `10x10x6` & `18x18x10` LDS tiles, branchless 6-FMA RB-GS, strict phase-separated coarsening & prolongation |
| **Project + Couple** | `grid_project_couple.comp` | `8x8x4` | Two-phase MAC projection, interfacial aerodynamic drag, packs compact FP16 cell-center G2P buffers (`6x` less G2P traffic) |
| **Mega-Fused G2P + Raster + Stats** | `g2p_advect.comp` | `256x1x1` (8M) | Full-gravity 94% FLIP / 6% PIC, RK2 advection, exact tank/baffle collisions, **fused single-pass 32-bit `atomicMin` compute rasterizer** (front-to-back traversal + 5-point convex early-Z + `1-in-4` subgroup-coalesced thickness), and **fused subgroup pass-0 particle stats** right out of registers |
| **Grid Stats** | `stats_reduce.comp` | `256x1x1` | Subgroup arithmetic (`subgroupAdd/Min/Max`) + split 64-bit `atomicAdd` |
| **Volume Pack** | `pack_volume.comp` | `8x8x4` (`96x64x64`) | Symmetric 4-tap downsample + `10x10x6` LDS coarse vorticity (`8x` fewer voxels) |
| **Standalone Raster (Paused)** | `particle_raster.comp` | `256x1x1` | Bit-identical fallback used only when paused/orbiting without stepping |
| **Smooth + Blur** | `thick_blur.comp`, `depth_smooth.comp` | `16x16x1` | Single-dispatch `24x24` LDS 9-tap Gaussian thickness blur; `16x32` LDS tiled bilateral depth filter with empty-tile skip |
| **Half-Res Air March** | `air_raymarch.comp` | `16x16x1` (`W/2 x H/2`) | 40 jittered steps on `96x64x64` SLC-resident 3D textures, `min(2x2)` clipped against fluid depth |
| **Composite** | `fluid_composite.vert/.frag` | Fullscreen tri | Beer-Lambert water, caustics, glass tank/baffle/nozzle, bilinear `tex_air_ray`, full-res `192x128x128` `viz 2` slice, ACES + sRGB |

Host pipelining uses **2-frame-in-flight zero-bubble command submission** (`vkCmdFillBuffer` clears + double-buffered timestamp query pools) achieving **>99.5% GPU utilization**.

---

## Build & Run (macOS Apple Silicon)

### Prerequisites
```bash
brew install cmake ninja sdl3 molten-vk vulkan-loader vulkan-headers vulkan-tools shaderc
```

### Build
```bash
cmake -B build -G Ninja
ninja -C build
```
All 18 GLSL shaders compile automatically via `glslc --target-env=vulkan1.2 -O` into `build/shaders/`.

### Signed Standalone macOS App Bundle
Build and sign a 100% self-contained macOS `.app` bundle (`dist/FluidSim.app`, bundling `libSDL3`, `libvulkan`, `libMoltenVK`, all 18 compiled `.spv` shaders, `MoltenVK_icd.json`, and native HIG squircle `AppIcon.icns`):
```bash
./scripts/package_macos_app.sh
open dist/FluidSim.app
```
Automatically signs with `Developer ID Application` (Hardened Runtime + Apple timestamp) if installed, falling back to `Apple Development` or ad-hoc `-` (override with `--identity "<name>"`).

### Interactive Mode
```bash
./build/vulkan_fluid_8m --scenario dam_chamber --particles 8000000
```

#### On-Screen Pure-Shader Tool HUD & Controls
In interactive mode, a frosted-glass Vulkan-shader HUD panel appears in the top-left corner (`H` toggles visibility):
- **Tool Dropdown**: Click to open the 4-tool menu (`Stir Paddle`, `Air Jet`, `Vortex`, `Blast / Suction`) and select any tool directly with the mouse.
- **Strength Slider (`0.2x – 3.0x`)**: Drag in real time to scale force, air pressure, and `Space` pulse strength across all 4 tools.
- **Radius Slider (`0.25 – 1.25 m`)**: Drag in real time to resize the 3D spherical tool brush.
- **Invert Toggle Pill (`MODE: NORMAL` / `INVERT`)**: One-click latch for Vacuum Suction (`Blast`), reverse spin (`Vortex`), or suction (`Air Jet`), XOR'd with held `Alt`/`X`.

| Input | Action |
| :--- | :--- |
| `Left-Drag` / `Scroll` | Orbit / Zoom camera (or interact with HUD dropdown/sliders/toggle) |
| `Right-Drag` or `Shift + Left-Drag` | Use active 3D fluid/air tool directly inside the tank (`Shift`-hover previews cursor) |
| `H` | Show / Hide on-screen interactive Tool HUD |
| `T` | Cycle 3D tool (`Stir Paddle` / `Air Jet` / `Vortex` / `Pressure Blast`) |
| `Alt` / `X` (hold) | Invert tool (`Pressure Blast` -> `Vacuum Suction`, or reverse `Vortex` spin / `Air Jet`) |
| `Up` / `Down` | Adjust 3D tool brush radius (`0.25–1.25 m`) |
| `=` / `-` | Increase / Decrease volumetric air pressure visibility (`air_opacity`) |
| `Space` | Fire instant pneumatic pressure pulse (scaled by Strength slider) |
| `1` / `2` / `3` | Switch scenario (`dam_chamber` / `air_cannon` / `pressure_drop`) |
| `V` | Cycle visualization mode (`Combined` / `Fluid` / `AirVolume` / `PressureParticles`) |
| `C` | Toggle fluid–air pressure coupling (`1.0` / `0.0`) |
| `Enter` / `.` | Pause or Resume / Single-step while paused |
| `[` / `]` | Move cross-section slice Z (`viz 2`) |
| `R` | Reset simulation |
| `P` | Save PNG screenshot (auto-saves to `~/Desktop/` when launched from Finder) |
| `Esc` / `Q` | Quit |

### Headless Benchmarking & Capture Mode
```bash
./build/vulkan_fluid_8m --headless \
  --scenario dam_chamber \
  --particles 8000000 \
  --frames 150 \
  --width 1280 --height 720 \
  --viz 0 \
  --air-coupling 1.0 \
  --pressure-iters 2 \
  --stats-every 1 \
  --screenshot-every 30 \
  --out-dir out_frames \
  --stats-json stats.json
```
Pass `--stats-every 0` for maximum pure-simulation/render throughput without per-frame telemetry readback. Headless interactive-tool & HUD scripting is also supported via `--tool <stir|airjet|vortex|blast> --tool-pos x,y,z --tool-vel vx,vy,vz --tool-radius <r> --tool-strength <0.2..3.0> --tool-invert <0|1> --tool-end-frame <N> --air-opacity <f> --pressure-scale <f> --show-hud --hud-dropdown-open`.

---

## Benchmarks (8,000,000 Particles, 1280x720, Apple M5 Pro, MoltenVK 1.4.2)

### Optimization Progression (`dam_chamber`, `N = 8,000,000`, 150 frames steady-state)

| Milestone | Key Changes | `sim_total` | `render_total` | `frame_total` (GPU) | Sustained FPS | Speedup |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| **v1 Baseline** | FP32 grid, 24x RB-SOR, 2x hardware 8M `POINT_LIST` passes | 26.51 ms | 67.74 ms | 94.26 ms | 10.61 FPS | 1.00x |
| **v2.1 Multigrid + Compute Raster** | FP16 grid, 4-level phase-separated MG V-cycle, single-pass 32-bit compute rasterizer, LDS blur/smooth | 9.36 ms *(7.82 ms no-stats)* | 5.13 ms *(4.96 ms)* | 14.49 ms *(12.78 ms)* | 69.00 FPS *(78.23 FPS)* | 6.50x *(7.37x)* |
| **v3.2 Roofline + 3D Tools + Air Viz** | FP16 `vel_aux`, mega-fused `g2p_advect` + compute raster + pass-0 stats, `96x64x64` volumes, half-res `asinh` `air_raymarch`, 4 GPU 3D tools, cavitation-free settling, 2-frame zero-bubble pipelining | **8.74 ms** *(8.0 ms no-stats)* | **0.82 ms** *(0.4 ms)* | **9.58 ms** *(8.41 ms no-stats)* | **104.4 FPS** *(118.9 FPS / 118.4 wall FPS)* | **9.84x** *(11.21x)* |

### v3.2 Full Scenario Benchmark (`N = 8,000,000`, `1280x720`, `--pressure-iters 2`, `--stats-every 0`)

| Scenario | GPU Frame | GPU FPS | Wall-Clock Frame | Wall-Clock FPS | Speedup vs v1 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `dam_chamber` | 8.41 ms | 118.9 FPS | 8.45 ms | **118.4 FPS** | **11.2x** |
| `air_cannon` | 7.79 ms | 128.3 FPS | 7.81 ms | **128.0 FPS** | **12.1x** |
| `pressure_drop` | 8.46 ms | 118.3 FPS | 8.47 ms | **118.0 FPS** | **10.6x** |

### Per-Pass v3 Breakdown (`dam_chamber`, `--stats-every 1`, steady-state avg ms)
- **Simulation (`8.286 ms`)**: `fill + p2g = 1.522 ms`, `grid_normalize_air = 0.579 ms`, `pressure_divergence = 0.537 ms`, `mg_solve (2 V-cycles) = 2.538 ms`, `grid_project_couple = 0.643 ms`, `g2p_advect + fused_raster + p0_stats = 2.202 ms`, `stats_reduce (grid) = 0.265 ms`.
- **Render (`0.790 ms`)**: `pack_volume (96x64x64) = 0.163 ms`, `thick_blur = 0.037 ms`, `depth_smooth = 0.316 ms`, `air_raymarch (half-res) = 0.161 ms`, `fluid_composite = 0.107 ms`.

---

## Automated Verification Suite

Run the entire automated audit, 8M physics/coupling battery, and visual sanity suite:
```bash
python3 tests/run_all.py
```
Individual suites:
- `python3 tests/audit_gpu_only.py` — verifies zero CPU physics/init/grid loops in `src/` and all 18 compiled SPIR-V shaders.
- `python3 tests/verify_physics_8m.py` — runs 150 frames at `N = 8,000,000` for all 3 scenarios plus a 120-frame `air_cannon` A/B coupling test (`1.0` vs `0.0`), asserting `active_particles == 8,000,000`, `nan_count == 0`, `inf_count == 0`, `oob_count == 0` on every frame and verifying real two-way pressure coupling.
- `python3 tests/verify_interactive_tools_8m.py` — verifies all 5 interactive 3D tool modes (`Stir`, `Air Jet`, `Vortex`, `Pressure Blast`, `Vacuum Suction`) at `N = 8,000,000`, monotonic parameterized strength scaling (`0.3x` vs `1.0x` vs `3.0x` + `3.0x` stability on `Stir`/`Blast`), clean post-release energy decay (`--tool-end-frame`), boosted air pressure (`MAD = 23.4`), and closed vs open pure-shader HUD rendering (`--show-hud` / `--hud-dropdown-open`).
- `python3 tests/verify_long_horizon_8m.py` — long-horizon stability & settling regression suite at `N = 8,000,000`: 2,400 frames (`20s`) on `dam_chamber` verifying natural energy decay to a calm equilibrium pool (`com_y ~ 0.61 m`, `avgV < 0.03 m/s`, `>99.9%` KE dissipation), plus 1,500 frames (`12.5s`) each on `air_cannon` and `pressure_drop` verifying sustained dynamics with zero boiling or ceiling expansion.
- `python3 tests/verify_visuals_8m.py` — captures `1280x720` PNGs across all scenarios and all 4 visualization modes, validating dimensions, luminance/dynamic range, motion across timesteps, and distinctness across modes.
