# Demos

Interactive physics, mathematics, graphics, and quantum computing demos.

## Projects

### [`qca/`](./qca/) — Quantum Cellular Automata & Factoring (Zero-Build Browser SPA)
A zero-build native ES-module **Single-Page Application** uniting five mathematically exact quantum laboratories inside one persistent workbench (5 synchronized themes, `⌘K` preset palette, hash deep-linking, pause-on-switch state preservation, exhibition mode `F`, and PNG snapshot export):

1. **1D Many-Body QCA (`#/1d`)** — Exact $2^N$ statevector chain ($N = 8, 10, 12$; up to $4{,}096$ amplitudes) with razor-thin iridescent soap-bubble Bloch spheres, exterior-clipped feathered entanglement harp, comet-tail phase photons, spacetime worldsheet, exact Householder-QL Page curve, and $2^N$ Hilbert constellation.
2. **2D Wavefield & Plaquette QCA (`#/2d`)** — Three exact, time-reversible 2D engines across 12 live visualizations:
   - *Dirac 2D · GPU* (`RGBA32F` MRT WebGL2 up to $1024^2$): Harmonic Optical Trap, Magnetic Hofstadter cyclotron flux, Whispering Gallery rings, optical bloom, caustics, diffraction vortex starbursts, and 2.5D Fresnel relief.
   - *Clifford 2D · Entangled* (up to $48^2 = 2{,}304$ qubits): Vacuum-preserving 2D Margolus Quantum Gliders, Sierpiński fractals, Cluster states, and Isometric Horizon towers.
   - *Exact $2^N$ · Bloch Grid* (up to $4\times 4 = 16$ qubits): 2D PXP Many-Body Scars, Floquet Discrete Time Crystal, soap-bubble Bloch plaquettes, Chord Mandala, and Hilbert Carpet.
3. **3D Volumetric QCA (`#/3d`)** — Three WebGL2 3D engines across 12 volumetric visualizations: *Dirac 3D* (up to $128^3$ with 3D Harmonic Trap, Volumetric Cloud, Iso-Shells, Tri-Planar Slices), *Clifford 3D* (up to $14^3$ with 3D Margolus Gliders), and *Exact $2^N$ 3D Cube* (up to $3\times 3\times 2 = 18$ qubits with 3D PXP Scars & Hilbert 3D Helix).
4. **Shor's Algorithm (`#/shor`)** — Unapproximated $2^{n_c+n_w}$ gate-by-gate factoring of $N = 15, 21, 33, 35$ (up to 16 qubits / $65{,}536$ amplitudes) with controlled modular multiplication, inverse QFT interference, Born-rule sampling, continued-fractions decoding, and a direct bridge to compile $N = 15$ onto the Raussendorf 2D QCA.
5. **Raussendorf 2D QCA-Shor (`#/qca-shor`)** — Executes uncompiled Shor's algorithm ($N = 15$, all 6 coprime bases, 8q & 10q registers) natively inside a strictly translation-invariant 2D Margolus QCA with one fixed $2\times 2$ local unitary $\tau$, matching textbook Shor to 12+ decimal digits with exact $(\tau^\dagger)^T \tau^T$ reversibility proof.

**Run locally (zero build):**
```bash
python3 -m http.server 8000
# open http://localhost:8000/qca/
```

**GitHub Pages:** Enable Pages on `main` / root to serve live at `https://linusmixson.github.io/demos/qca/`.

---

### [`web-fluid-sim/`](./web-fluid-sim/) — Zero-Build WebGPU 8M–64M Coupled Fluid + Air Pressure Simulation
A zero-build, zero-dependency browser WebGPU port of the 3D coupled fluid + compressible air pressure engine built with native ES modules and **26 zero-extension WebGPU Core WGSL shaders** (no bundler, no npm, no WASM). Runs an empirical pre-activation GPU calibration benchmark (`Probe A/B/C`) before Frame 0 to pick the device's smooth 60 FPS particle count automatically (up to `24M` on desktop / `2M` on phones over an 8×-lighter `96×64×64` mobile grid, live-scalable up to `64M` without resetting), with 1:1 desktop `FluidSim.app` pure-shader HUD parity, 4-level geometric multigrid air+water coupling, volumetric air raymarching, Beer-Lambert water refraction, full screen-space analytical antialiasing, and interactive 3D tools including the elastic draped Aperture Hose (`WATER: POUR/PUMP` and `AIR: BLOW/SUCK` with submerged bubbling plumes).

- **Live Demo (Cloudflare):** **<https://fluid-sim.linusmixson.net>** (also <https://fluid-sim.demos.linusmixson.net>)
- **Run locally (zero build):**
```bash
python3 -m http.server 8000
# open http://localhost:8000/web-fluid-sim/
```
- **GitHub Pages:** `https://linusmixson.github.io/demos/web-fluid-sim/`

---

### [`vulkan-fluid-sim/`](./vulkan-fluid-sim/) — Native Pure-Vulkan 8M–500M Coupled Fluid + Air Pressure Simulation (macOS)
100% pure-Vulkan-shader 3D coupled liquid and compressible air pressure simulation & volumetric renderer for Apple Silicon (`0.5M` to `500M` live resampled particles across 25 SPIR-V shaders, ~170 FPS at 8M on Apple M5 Pro).

- **Notarized macOS App Download (Apple Silicon):** [`vulkan-fluid-sim-v1.0` GitHub Release](https://github.com/linusmixson/demos/releases/tag/vulkan-fluid-sim-v1.0) (`FluidSim-macOS-arm64.dmg` & `FluidSim-macOS-arm64.zip`, Apple Developer ID signed & notarized)
- **Source & Build Guide:** [`vulkan-fluid-sim/README.md`](./vulkan-fluid-sim/README.md)
