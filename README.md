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

### [`vulkan-fluid-sim/`](./vulkan-fluid-sim/) — Pure-Vulkan 8M–500M Coupled Fluid + Air Pressure Simulation
100% pure-Vulkan-shader 3D coupled liquid and compressible air pressure simulation & volumetric renderer for Apple Silicon (`0.5M` to `500M` live resampled particles across 25 SPIR-V shaders). See [`vulkan-fluid-sim/README.md`](./vulkan-fluid-sim/README.md) for build & run instructions.
