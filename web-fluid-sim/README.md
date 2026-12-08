# Zero-Build WebGPU 8M–64M Coupled Fluid + Air Pressure Simulation

**Live Demo (Cloudflare):** **<https://fluid-sim.demos.linusmixson.net>**

A 100% pure-GPU, zero-build, zero-dependency browser port of [`../vulkan-fluid-sim/`](../vulkan-fluid-sim/) using native ES modules and **25 zero-extension WebGPU Core WGSL shaders** (`common.wgsl` + `sim_physics.wgsl` + 17 compute shaders + 6 render shaders), with 1:1 visual & HUD parity to desktop `FluidSim.app`.

Runs **8,000,000 coupled fluid particles** by default (live-scalable from `0.5M` up to `min(64M, floor(maxStorageBufferBindingSize / 8))` without resetting the tank!) alongside a **192×128×128 compressible air pressure field** solved by a 4-level geometric multigrid W-cycle and rendered via Beer-Lambert depth/thickness shading + volumetric air raymarching.

## Quick Start (Zero Build)

- **Open Live:** <https://fluid-sim.demos.linusmixson.net> (Chrome, Edge, or Safari with WebGPU enabled)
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

## Verified Benchmarks (Apple M5 Pro · Chrome 158 WebGPU · `1280×720`)

Measured live via [`tests/verify_webgpu.mjs`](./tests/verify_webgpu.mjs) (`apple · metal-3`, `0` console errors, `0` WebGPU validation warnings, `0` WGSL extensions):

| Scenario / Mode | Active Particles | Sustained Frame Time | Sustained FPS |
| :--- | ---: | ---: | ---: |
| **Dam Chamber** (`viz 0` Combined) | `8,000,000` | `16.66 ms` | **`60.01 FPS`** (VSync) |
| **Air Cannon** (`viz 0` Combined) | `8,000,000` | `16.68 ms` | **`59.94 FPS`** (VSync) |
| **Pressure Drop** (`viz 0` Combined) | `8,000,000` | `16.65 ms` | **`60.04 FPS`** (VSync) |
| **Dynamic Resample (Up)** | `16,000,000` | `16.70 ms` | **`59.88 FPS`** (VSync) |
| **Dynamic Resample (Down)** | `2,000,000` | `16.66 ms` | **`60.01 FPS`** (VSync) |
| **Aperture Hose (`WATER: POUR`)** | `8.00M -> 9.02M` (`+1.02M`) | `16.7 ms` | **`60.0 FPS`** |
| **Aperture Hose (`WATER: PUMP`)** | `9.02M -> 7.62M` (`-1.41M`) | `16.7 ms` | **`60.0 FPS`** |
| **Aperture Hose (`AIR: BLOW` submerged)** | `8,000,000` | `16.7 ms` | **`60.0 FPS`** |

## Key Features & Architecture

- **100% Zero-Extension WebGPU Core WGSL**:
  - Zero `enable f16` or `enable subgroups` directives — runs natively on every WebGPU-capable browser.
  - Compact `16 B/particle` representation (`8 B` `pos_aux` + `8 B` `vel_aux` via `pack2x16float`/`unpack2x16float`), fitting `8,000,000` particles comfortably inside WebGPU's guaranteed `128 MiB` `maxStorageBufferBindingSize` floor.
  - Every shader stage stays within `<= 6` storage buffers (guaranteed limit is `8`).
  - 2D particle dispatch (`particleGlobalId`) avoids the `65,535` single-dimension workgroup cap for live scaling up to `64M` particles.
  - Workgroup-shared 256-lane Blelloch stream compaction (`portal_compact.wgsl`) for smooth `WATER: PUMP` draining without subgroup intrinsics.
  - Overflow-free pure-`u32` 64-bit `mulDivU32` resampling (`resample_particles.wgsl`) with isotropic 3D Fibonacci-ball jitter for seamless live particle-count scaling.
- **Full v11.7 Physics & Rendering Parity**:
  - **4-Level Geometric Multigrid W-Cycle** (`mg_smooth`, `mg_restrict`, `mg_prolong`) solving coupled incompressible water + compressible barometric air pressure on `192×128×128`.
  - **3 Built-in Scenarios**: `Dam` (trapped-air baffle compression), `Cannon` (angled supersonic air vortex jet), `Drop` (oscillating barometric cavity).
  - **4 Visualization Modes**: `All` (Combined Beer-Lambert water + volumetric air), `Fluid` (water + caustics only), `Air` (192×128×128 air pressure slice + velocity arrows), `Press` (hydrostatic pressure-colored particles).
  - **Unified Interactive 3D Tools**: `Stir Paddle`, `Vortex`, `Blast / Suction`, and the physical **Aperture Hose** (`WATER: POUR / PUMP`, `AIR: BLOW / SUCK`, 2-node elastic draped hose with 8-substep swept wall/baffle collision, over-rim lifting, underwater bubbling jacuzzi cavity & rising plume, and zero outside-tank floor bleed).

## Controls

| Input | Action |
| :--- | :--- |
| **Left Drag** | Orbit camera |
| **Mouse Wheel** | Zoom in / out |
| **Right Drag** or **Shift + Left Drag** | Apply active 3D interactive tool |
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
node tests/verify_webgpu.mjs
```
