# Vulkan 8M Coupled Fluid + Air Pressure Simulation

A **100% pure-Vulkan-shader** 3D **8,000,000-particle (scalable live from `0.5M` up to `500,000,000` particles!)** two-way coupled liquid and compressible air pressure simulation & volumetric renderer built for Apple Silicon (MoltenVK / macOS arm64), sustaining **158–170+ FPS wall-clock (`~5.90–6.31 ms/frame` uncontended, up to `171 FPS` on `air_cannon`)** at `1280x720` with **8,000,000 particles** active on Apple M5 Pro — and scaling smoothly mid-simulation up to **half a billion particles (`500M` / `16.0 GB` VRAM)** with zero resets or visual discontinuities!

> **"Nothing But Vulkan Shaders"**: Zero CPU physics loops, zero CPU particle initialization loops, and zero CPU grid/pressure math. Every single step — particle initialization, Portal inflow emission & subgroup-ballot stream compaction, single-pass atomic-free GPU resolution resampling, 2-pass hierarchical GPU spatial binning, P2G mass/momentum scatter, air advection, 4-level geometric multigrid coupled fluid+air pressure solve, interfacial drag, G2P FLIP/PIC advection, single-pass compute rasterization, bilateral depth smoothing, 3D volumetric air raymarching, compositing, and GPU telemetry reduction — executes strictly in **25 compiled Vulkan SPIR-V shaders**.

---

## Key Features

- **Live Zero-Discontinuity Particle Count Scaling (`0.5M .. 500M` on 48 GB Apple M5 Pro)**:
  - Drag the logarithmic **`PARTICLES`** slider directly in the pure-shader HUD to smoothly scale the active particle count anywhere from **`0.5M` to `500,000,000`** mid-wave **without resetting** (`< 0.2%` fluid-cell change across `8M -> 32M -> 2M -> 16M` and even `+0.02%` across a live `62.5x` `8M -> 500M` upsample!).
  - Single-pass atomic-free GPU resampler (`resample_particles.comp`) using native 64-bit `uint64_t` rational-stride mapping + isotropic sub-cell 3D Fibonacci jitter, resolution-invariant P2G `mass_scale`, power-of-2 thickness stride, cube-root particle radius scaling, and on-demand tiered VRAM growth (`8M -> 16M -> 32M -> 64M -> 128M -> 256M -> 500M`, keeping default startup lean at ~470 MB).
- **8,000,000 Default Coupled FLIP/PIC Particles** on a `192 x 128 x 128` (`3,145,728`-cell) cubic 3D Eulerian grid (`dx = 0.03125 m`, world domain `6 x 4 x 4 m`), packed into just **16 bytes/particle** (`8 B` `20+19+19+6`-bit `uvec2 pos_aux` with stochastic `mix32` foam rounding + `8 B` FP16 `f16vec4 vel_aux`).
- **Genuine Two-Way Fluid + Compressible Air Pressure Coupling**:
  - Two-phase variable-density Helmholtz–Poisson pressure solver (`RHO_WATER = 1.0`, `RHO_AIR = 0.020`, `C_AIR = 22 m/s`, `K_AIR = 9.68 kPa`) solved via a **4-level phase-separated Geometric Multigrid W-cycle (`w1`/`22cc`)** (`192x128x128 -> 96x64x64 -> 48x32x32 -> 24x16x16`) with shared-memory axial-halo-tiled Red-Black Gauss-Seidel smoothers.
  - Quadratic aerodynamic shear/form drag across the air–water free surface and acoustic air pressure propagation (`delta_p` in kPa).
  - Runtime `--air-coupling <float>` toggle (`C` key interactively) to A/B demonstrate air-driven fluid displacement (`air_cannon`: glass-still `maxV = 0.10 m/s, final_KE = 0.0` at `0.0` vs `peak_KE ~ 170,000+` / `maxV = 6.5+ m/s` at `1.0`).
- **Pure-Vulkan 2-Pass Hierarchical GPU Spatial Binning (`4^3` = 49,152 Z-Slab-Major Bricks)**:
  - Runs every `64` simulation steps (`--sort-shift 2 --sort-every 64`), fitting all `49,152` bin counters (`196 KB`) inside Apple M5 Pro L2 cache and eliminating **99.0%** of long-horizon particle-scrambling slowdown (`+4.04 ms` drift -> **`+0.042 ms` drift** across 2,400 frames of `dam_chamber`).
- **Direct 3D Interactive Fluid & Air Tools** (100% GPU compute + analytical 3D depth-tested tool cursors + unified 4-tool pure-shader HUD):
  - **Stir / Wave Paddle**: Drag directly through the 8M particles to carve waves, splashes, and dipole air pressure wakes.
  - **Vortex / Whirlpool**: Spin up a Rankine water funnel with a vivid glowing cyan low-pressure (`-6.2 kPa`) cyclone core.
  - **Pressure Blast / Vacuum Suction**: Radial outward shockwave (`+10.5 kPa`), or hold `Alt`/`X` for an inward vacuum well (`-8.5 kPa`) pulling a towering water plume upward.
  - **Unified Aperture `Hose`** *(with **`MEDIUM: WATER / AIR`** toggle [`M` key] + **`FLOW` / `INVERT`** toggle [`Alt`/`X`])*:
    - Physical glossy ceramic-white Aperture hardware hanging on a **2-node elastic springy corrugated hose** (`k=72, c=5.0`) anchored to the central ceiling hub, with **8-substep swept continuous 3D glass-wall & baffle collision** — glides along glass walls, **lifts cleanly over the 4.0 m tank rims & baffle (`y <= 5.55 m`)**, physically **drapes the corrugated rubber hose over glass rims**, and displaces both water & air (bow-wave/wake dipole + splashing foam)!
    - **`WATER` + `POUR`**: Pours fresh bubbly water particles at constant `mass_scale` (even from high above the tank rim as a waterfall!), physically raising the water level & displacing air while ticking `PARTICLES` upward.
    - **`WATER` + `PUMP`**: Flips to blue-LED Aperture Vacuum Siphon, dipping underwater with Beer-Lambert tinting to drain water via subgroup-ballot GPU compaction while ticking `PARTICLES` downward.
    - **`AIR` + `BLOW`**: Volumetric Aperture Turbine Blower (`+ΔP` up to `+28 kPa`, `0` water particles added/removed) — pressurizes sealed chambers to push waves back via barometric pressure, OR when **dunked underwater**, carves glowing pressurized underwater air cavities (`+19 kPa`) and erupts into shimmering rising bubble jacuzzi plumes!
    - **`AIR` + `SUCK`**: Volumetric Aperture Vacuum Extractor (`-ΔP` down to `-24 kPa`, `0` water particles removed) — evacuates sealed chambers to lift entire water columns upward purely via barometric vacuum, or pulls open-water air cyclones!
- **Perceptual Air Pressure Visualization**: Smooth `asinh` soft-log transfer curve with 3D iso-pressure wavefront contours boosts subtle `0.2–3.0 kPa` drafts and vortex rings while keeping `15–50+ kPa` peaks rich amber-crimson without washout (live-adjustable via `=` / `-`).
- **Long-Horizon Physical Stability & Settling**:
  - Sub-grid bulk-water cavitation pinhole suppression, strictly dissipative semi-implicit Newton's-3rd-law interfacial drag, adaptive FLIP/PIC (`92%` energetic waves -> `84%` calm water), and physical viscous/thermal-acoustic damping so `dam_chamber` sloshes naturally and settles to a mirror-calm equilibrium pool (`99.998%` KE dissipation by frame 2,400).
- **3 Showcase Scenarios**:
  1. `dam_chamber` (`1`): Tall 8M-particle water column collapses and slams beneath a ceiling-hung baffle into a sealed right chamber, visibly compressing the trapped air pocket (`+15 kPa`) while creating a low-pressure wake behind the breaking wave.
  2. `air_cannon` (`2`): Calm pool of 8M particles blasted by a pulsed swirling pneumatic air jet from above, carving a glossy crater and spinning off a luminous 3D toroidal vortex ring.
  3. `pressure_drop` (`3`): Pressurized submerged air cavity erupts as a buoyant water geyser through a sweeping atmospheric pressure wave across the upper dome.
- **4 Real-Time Visualization Modes (`V` key / `--viz 0..3`, specialization-constant pipelines)**:
  - `0` **Combined** (hero default): Physical Beer-Lambert turquoise water, aerated whitewater foam, Fresnel reflections, floor caustics, glass tank/baffle/nozzle, and 3D volumetric amber/cyan air pressure with legend.
  - `1` **Fluid Only**: Clean photorealistic water, foam, caustics, and glass enclosure (completely skips `air_raymarch`).
  - `2` **Air Pressure Volume + Midplane Cross-Section Slice**: Full-resolution `192x128x128` scientific slice with animated 2D air velocity vector arrows, iso-pressure contours, and ghosted fluid contour.
  - `3` **Pressure- & Velocity-Mapped 8M Particles**: Direct per-particle velocity and hydrostatic/dynamic pressure colormap across all 8,000,000 particles.

---

## Hardware-Roofline Architecture (25 SPIR-V Shaders)

| Stage | Shader(s) | Workgroup / Dispatch | Key Optimizations |
| :--- | :--- | :--- | :--- |
| **Init** | `init_particles.comp`, `init_grid.comp` | `256x1x1`, `8x8x4` | Stratified 3D GPU lattice flush to walls/floor (0 CPU init) |
| **Aperture Hose / Pump** *(active Hose/Pump)* | `portal_emit.comp`, `portal_compact.comp` | `256x1x1` | Circular `0.36R` nozzle bore emission aligned to physical spout with continuous `v*dt` stream extrusion; subgroup-ballot (`1 atomicAdd/32 lanes`) stream compaction draining devoured particles at constant `mass_scale` (0 cost when inactive) |
| **Live GPU Resampler** *(on slider drag)* | `resample_particles.comp` | `256x1x1` (`N_new`) | Single-pass atomic-free `uint64_t` rational-stride gather (`0.5M .. 500M`); verbatim copy on downsample/1st daughter + isotropic sub-cell Fibonacci jitter on upsample; tiered VRAM growth without doubling |
| **GPU Spatial Binning** *(every 64 steps)* | `sort_hist.comp`, `sort_scan_blocks.comp`, `sort_scan_top.comp`, `sort_scatter.comp` | `256x1x1`, `(48,1,1)`, `(1,1,1)`, `256x1x1` | 2-pass hierarchical Blelloch counting sort over `4^3` (`49,152` L2-resident Z-slab-major bricks) or `2^3` (`393,216` bricks via `SpecId 0`), subgroup uniform-run fast path, raw `uvec2` ping-pong bank copy |
| **P2G Scatter** | `p2g.comp` | `256x1x1` (8M) | Overflow-safe interleaved `int[4*CELLS]` fixed-point `atomicAdd` with **zero-component atomic elision**, `16 B/particle` (`uvec2 pos_aux` + FP16 `vel_aux`) |
| **Normalize + Air Advect** | `grid_normalize_air.comp` | `8x8x4` | Conditional `p2g_accum` clear while hot in L1, dead-fluid early-out before air advection, zero-velocity / slow-air adaptive RK1 + energetic RK2, FP16 grid SSBOs |
| **Divergence + RHS** | `pressure_divergence.comp` | `8x8x4` | Axial-halo LDS tile (`10x10x6`), paired dead-fluid air guard, MAC face divergence + Helmholtz compressibility diagonal in `f16vec2` |
| **4-Level MG W-Cycle (`w1`/`22cc`)** | `mg_smooth.comp`, `mg_restrict.comp`, `mg_prolong.comp` | `8x8x4` | 1 fine L0 visit + 2x SLC-resident coarse L1–L3 V-cycles (`L0 2/2, L1 2/2, L2 3/3, L3 4+4`), axial-halo LDS (`10x10x6` / `18x18x10`), final-barrier elision, strict phase-separated coarsening & prolongation |
| **Project + Couple** | `grid_project_couple.comp` | `8x8x4` | Axial-halo LDS, skips dead air-cell `grid_mac_new` writes (~65% of grid), two-phase MAC projection + interfacial aerodynamic drag, packs compact FP16 cell-center G2P buffers |
| **Mega-Fused G2P + Raster + Stats** | `g2p_advect.comp` | `256x1x1` (8M) | Specialized `STATS_ENABLED=0/1` (`SpecId 0`) & WG size (`SpecId 1`), precomputed push-constant damping (0 `exp()`/particle), `packPosFoamQ` & `packRasterAttr16`, single-load `cur_d16` inner raster loop, lazy wall-collision jitter, front-to-back traversal + 5-point convex early-Z + `1-in-4` thickness |
| **Grid Stats** | `stats_reduce.comp` | `256x1x1` | Subgroup arithmetic (`subgroupAdd/Min/Max`) + split 64-bit `atomicAdd` |
| **Volume Pack** | `pack_volume.comp` | `8x8x4` (`96x64x64`) | Symmetric 4-tap downsample + `10x10x6` LDS coarse vorticity (`8x` fewer voxels) |
| **Standalone Raster (Paused)** | `particle_raster.comp` | `256x1x1` | Bit-identical fallback used only when paused/orbiting without stepping |
| **Smooth + Blur** | `thick_blur.comp`, `depth_smooth.comp` | `16x16x1` | Single-dispatch `24x24` LDS 9-tap Gaussian thickness blur; `16x32` LDS tiled bilateral depth filter with empty-tile skip |
| **Half-Res Air March** | `air_raymarch.comp` | `16x16x1` (`W/2 x H/2`) | 32 jittered steps (`VIZ_COMBINED`) on `96x64x64` SLC-resident 3D textures, exact upper-bound rejection before 8-hash `noise3`, zero-opacity early-out, skipped completely on `VIZ_FLUID_ONLY` |
| **Composite** | `fluid_composite.vert/.frag` | Fullscreen tri | 4 cached pipelines specialized on `VIZ_MODE_SPEC` (`SpecId 0`), Beer-Lambert water, caustics, glass tank/baffle/nozzle, bilinear `tex_air_ray`, full-res `192x128x128` `viz 2` slice, pure-shader HUD, ACES + sRGB |

Host pipelining uses **2-frame-in-flight zero-bubble command submission** (`vkCmdFillBuffer` clears + batched compute/transfer barriers + 2-query fast timestamps when `--stats-every 0`) achieving **~100% GPU utilization**.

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
All 25 GLSL shaders compile automatically via `glslc --target-env=vulkan1.2 -O` into `build/shaders/`.

### Signed Standalone macOS App Bundle
Build and sign a 100% self-contained macOS `.app` bundle (`dist/FluidSim.app`, bundling `libSDL3`, `libvulkan`, `libMoltenVK`, all 25 compiled `.spv` shaders, `MoltenVK_icd.json`, and native HIG squircle `AppIcon.icns`):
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
- **Tool Dropdown**: Click to open the unified 4-tool menu (`Stir Paddle`, `Vortex`, `Blast / Suction`, `Hose`) and select any tool directly with the mouse.
- **Strength Slider (`0.2x – 3.0x`)**: Drag in real time to scale force, barometric air flow, hose/pump flow rate, and `Space` pulse strength.
- **Radius Slider (`0.25 – 1.25 m`)**: Drag in real time to resize the 3D spherical tool brush / Aperture nozzle size.
- **Flow / Invert Toggle Pill**: Context-smart latch (`FLOW: POUR / PUMP` for Water Hose, `FLOW: BLOW / SUCK` for Air Hose, `MODE: NORMAL / INVERT` for Blast/Vortex), XOR'd with held `Alt`/`X`.
- **Medium Toggle Pill (`MEDIUM: WATER` / `MEDIUM: AIR`)**: One-click (or `M` key) switch between liquid pour/pump and volumetric barometric air blow/vacuum on the unified Aperture Hose.
- **Particles Slider (`0.5M – 500M`, Logarithmic)**: Drag live mid-simulation to smoothly upsample or downsample active GPU particles without resetting (device ceiling auto-probed from Vulkan `maxStorageBufferRange` & VRAM heap; `500M` on 48 GB Apple M5 Pro).

| Input | Action |
| :--- | :--- |
| `Left-Drag` / `Scroll` | Orbit / Zoom camera (or interact with HUD dropdown/sliders/toggle) |
| `Right-Drag` or `Shift + Left-Drag` | Use active 3D fluid/air tool directly inside the tank (`Shift`-hover previews cursor) |
| `H` | Show / Hide on-screen interactive Tool HUD |
| `T` | Cycle 4 unified 3D tools (`Stir Paddle` / `Vortex` / `Blast / Suction` / `Hose`) |
| `M` | Toggle unified Hose medium (`WATER` ↔ `AIR`) |
| `Alt` / `X` (hold) | Invert flow (`POUR` ↔ `PUMP`, `BLOW` ↔ `SUCK`, `Blast` -> `Vacuum Suction`, reverse `Vortex`) |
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

### Headless Benchmarking & Solver Tuning Flags
```bash
./build/vulkan_fluid_8m --headless \
  --scenario dam_chamber \
  --particles 8000000 \
  --frames 200 \
  --width 1280 --height 720 \
  --viz 0 \
  --air-coupling 1.0 \
  --mg-mode w1 \
  --mg-sweeps 22cc \
  --sort-shift 2 \
  --sort-every 64 \
  --g2p-wg 256 \
  --stats-every 0 \
  --screenshot-every 0 \
  --stats-json stats.json
```
Key tuning & scripting flags:
- `--stats-every 0`: Maximum pure-simulation/render throughput without per-frame telemetry readback (2-query timestamps).
- `--mg-mode <w1|v1|v2>` & `--mg-sweeps <22cc|22c|22|23|33>`: Multigrid schedule (locked default: `w1` + `22cc`).
- `--sort-shift <2|1>`, `--sort-every <K>`, `--sort-init`: Periodic GPU spatial binning brick size (`2` = `4^3` [default, 49,152 bins], `1` = `2^3` [393,216 bins]) and cadence (`64` default, `0` = off).
- `--g2p-wg <256|128>`: Specialized `g2p_advect` workgroup size (`256` default).
- `--resample-at <frame:count>` *(repeatable)*: Deterministic mid-simulation live GPU resampling (e.g. `--resample-at 50:32000000 --resample-at 80:2000000`).
- Headless interactive-tool & HUD scripting: `--tool <stir|airblower|airjet|vortex|blast|hose|pump|airvac|vacuum> --tool-pos x,y,z --tool-vel vx,vy,vz --tool-radius <r> --tool-strength <0.2..3.0> --tool-invert <0|1> --tool-end-frame <N> --air-opacity <f> --pressure-scale <f> --show-hud --hud-dropdown-open`.

---

## Benchmarks (8,000,000 Particles, 1280x720, Apple M5 Pro, MoltenVK 1.4.2)

### Multi-Wave Optimization Progression (`N = 8,000,000`, `1280x720`, `--stats-every 0`, 3-scenario geometric mean)

| Milestone | Key Changes | 3-Scenario Wall ms | Wall FPS | `dam_chamber` | `air_cannon` | `pressure_drop` | Speedup vs v1 |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **v1 Baseline** | FP32 grid, 24x RB-SOR, 2x hardware 8M `POINT_LIST` passes | ~94.26 ms | 10.6 FPS | 94.26 ms | — | — | 1.00x |
| **v2.1 Multigrid + Raster** | FP16 grid, 4-level MG V-cycle, single-pass 32-bit compute rasterizer | ~12.78 ms | 78.2 FPS | 12.78 ms | — | — | 7.37x |
| **v3.3 Roofline + HUD** | FP16 `vel_aux`, mega-fused `g2p_advect`, `96^3` volumes, half-res air march, 2-frame pipelining, 3D tools + HUD | 8.831 ms | 113.2 FPS | 9.140 ms | 8.368 ms | 9.004 ms | 10.67x |
| **v4 (Wave 1)** | Conditional P2G clear, axial-halo LDS (`p_div`/`proj`/`mg_smooth`), `STATS_ENABLED=0` spec `g2p`, batched render barriers, 2-query timestamps | 8.082 ms | 123.7 FPS | 8.357 ms | 7.730 ms | 8.171 ms | 11.66x |
| **v5 (Wave 2)** | `16 B/particle` (`20+19+19+6` `uvec2 pos_aux` + stochastic `mix32` foam), Variant C `w1` MG W-cycle | 7.119 ms | 140.5 FPS | 7.453 ms | 6.686 ms | 7.242 ms | 13.24x |
| **v6 (Wave 3)** | Dead fluid-cell RK2 skip (`norm_air`), dead air-cell write skip (`proj`), `g2p` XOR/collision/early-Z cuts, `VIZ_MODE_SPEC` specialized `fluid_composite` | 6.732 ms | 148.6 FPS | 7.062 ms | 6.301 ms | 6.856 ms | 14.00x |
| **v7 (Wave 4)** | MG L0 ping-pong revert + final-barrier elision + `22c` schedule, single-load `cur_d16` raster, `16x16` `air_raymarch` | 6.241 ms | 160.2 FPS | 6.549 ms | **5.851 ms** *(170.9 FPS)* | 6.346 ms | 15.10x |
| **v8 (Wave 5)** | 2-pass hierarchical **`4^3` GPU spatial binning** (`--sort-shift 2 --sort-every 64`), `22cc` MG, 32-step + upper-bound-pruned `air_raymarch` (`MAD < 0.44/255`), push-constant damping | **6.308 ms** *(6.236 ms `s0`)* | **158.5 FPS** *(160.4 FPS `s0`)* | **6.439 ms** *(155.3 FPS)* | 6.168 ms *(162.1 FPS)* | **6.321 ms** *(158.2 FPS)* | **14.94x** |
| **v9 Final (Locked)** | **Zero-component atomic elision in `p2g.comp`** (`fill+p2g` **-18.6% / -0.27 ms** vs v8; locked `--mg-sweeps 22cc --sort-shift 2 --sort-every 64 --g2p-wg 256`) | **~5.90 ms** *(clock-norm; 6.75 ms under active Zoom GPU load)* | **~169.6 FPS** *(148.2 FPS under load)* | **~6.06 ms** | **~5.77 ms** | **~5.87 ms** | **~16.0x** |

*Note on v9 measurement*: On the same host under identical active Zoom/WindowServer background GPU load (`mg_solve` invariant at `1.436 ms` vs `1.255 ms` uncontended), v9 `p2g.comp` reduced `fill+p2g / mg_solve` from `1.125x` (v8 `6.308 ms`) to **`0.916x`** (`Wall / mg_solve` `4.913x -> 4.699x`, beating unsorted `s0` by `-0.568 ms` raw even on 200f!).

### Long-Horizon 2,400-Frame Flatness (`dam_chamber`, `N = 8,000,000`, `20.0s` sim time)

| Configuration | Early `f60..f155` | Late `f2304..f2399` | Drift | 2,400f Wall Avg | Settling (`f2399`) |
| :--- | ---: | ---: | ---: | ---: | :--- |
| Unsorted (`--sort-every 0`) | 7.075 ms | 11.117 ms | `+4.042 ms` | 10.323 ms (96.9 FPS) | `avgV=0.035, KE=1,231` |
| `8^3` Bins (`6,144` bins, `K=64`) | 7.202 ms | 7.571 ms | `+0.369 ms` (`-91%`) | 7.410 ms (134.9 FPS) | `avgV=0.036, KE=1,071` |
| **`4^3` Bins (`49,152` bins, `K=64`, Default)** | **flat** | **flat** | **`+0.042 ms` (`-99.0%`)** | **flat (no climb!)** | **`avgV=0.043, KE=1,456` (99.998% dissipated)** |

### 48 GB Apple M5 Pro Scaling Curve (`dam_chamber`, `0.5M` to `500,000,000` Particles!)

MoltenVK 1.4.2 exposes `48.00 GiB` unified VRAM and a `4 GiB - 1` `maxStorageBufferRange`, giving an absolute `8 B/particle` SSBO ceiling of **`536,870,911` particles** and a clean **`0.5M – 500M` (1,000×)** logarithmic HUD slider (`--stats-every 1` verified with `0` NaN/Inf/OOB):

| Active Particles | Particle VRAM (A+B Banks) | GPU Frame Time | Wall FPS | Notes |
|---:|---:|---:|---:|---|
| `0.5M` | 16 MB | 7.0 ms | 135 FPS | Grid-bound minimum |
| **`8.0M` (Default)** | **256 MB** | **~5.9–6.3 ms** *(uncontended)* | **158–170 FPS** | Hero interactive default |
| `32.0M` | 1.02 GB | ~24.5 ms | ~41 FPS | Real-time 4× density |
| **`64.0M`** | **2.05 GB** | **33.6 ms** | **28.1 FPS** | Cinema-grade fluid sheet |
| **`128.0M`** | **4.10 GB** | **62.7 ms** | **15.2 FPS** | 16× default density |
| `256.0M` | 8.19 GB | ~130 ms | ~7.7 FPS | Quarter-billion particles |
| **`500.0M` (Max Slider)** | **16.00 GB** | **207.3 ms** | **4.6 FPS** | **Half a billion particles live on one laptop!** |

---

## Automated Verification & Benchmark Suite

Run the official 3-scenario benchmark harness (appends to `tests/benchmarks/history.json`):
```bash
python3 tests/bench_metrics_8m.py --label my_run
```

Run the entire automated audit, 8M physics/coupling battery, and visual sanity suite:
```bash
python3 tests/run_all.py
```
Individual suites:
- `python3 tests/audit_gpu_only.py` — verifies zero CPU physics/init/grid loops in `src/` and all 25 compiled SPIR-V shaders.
- `python3 tests/verify_portal_tools.py` — 10-case verification suite covering Aperture `Hose` & `Pump` (volume addition/removal + `INVERT` flip), **Barometric Pressure Chamber** (`Air Blower` `+13 kPa` vs `Air Vacuum` `-9.5 kPa`, `N=8M` exact), **Over-the-Wall Lift** (`y=4.75m` waterfall pour), **Submerged Underwater `Air Blower`** (`+19 kPa` carved cavity & `15.5 m/s` buoyant bubble plume, `N=8M` exact), 2-node hose baffle draping, physical glass-wall clamping, submerged solid-body water displacement, and the unified 4-row Tool Dropdown HUD + `WATER/AIR` toggle.
- `python3 tests/verify_dynamic_resolution.py` — verifies live mid-wave smooth GPU resampling (`8M -> 32M -> 2M -> 16M`: `< 0.2%` fluid-cell jump, zero visual pop), resolution invariance (`0.5M` vs `64M`), and max-device stress proofs (`64M`, `128M`, and **`500M`** particles with `0` NaN/Inf/OOB).
- `python3 tests/verify_physics_8m.py` — runs 150 frames at `N = 8,000,000` for all 3 scenarios plus a 120-frame `air_cannon` A/B coupling test (`1.0` vs `0.0`), asserting `active_particles == 8,000,000`, `nan_count == 0`, `inf_count == 0`, `oob_count == 0` on every frame and verifying real two-way pressure coupling.
- `python3 tests/verify_interactive_tools_8m.py` — verifies all 5 interactive 3D tool modes (`Stir`, `Air Jet`, `Vortex`, `Pressure Blast`, `Vacuum Suction`) at `N = 8,000,000`, monotonic parameterized strength scaling (`0.3x` vs `1.0x` vs `3.0x` + `3.0x` stability on `Stir`/`Blast`), clean post-release energy decay (`--tool-end-frame`), boosted air pressure (`MAD > 22`), and closed vs open pure-shader HUD rendering (`--show-hud` / `--hud-dropdown-open`).
- `python3 tests/verify_long_horizon_8m.py` — long-horizon stability, settling, and spatial-binning flatness regression suite at `N = 8,000,000`: 2,400 frames (`20s`) on `dam_chamber` verifying natural energy decay to a calm equilibrium pool (`com_y ~ 0.61 m`, `avgV < 0.05 m/s`, `>99.99%` KE dissipation), plus 1,500 frames (`12.5s`) each on `air_cannon` and `pressure_drop` verifying sustained dynamics with zero boiling or ceiling expansion.
- `python3 tests/verify_visuals_8m.py` — captures `1280x720` PNGs across all scenarios and all 4 visualization modes, validating dimensions, luminance/dynamic range, motion across timesteps, and distinctness across modes.
