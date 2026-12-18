#!/usr/bin/env python3
"""Static Zero-Build & Pure-GPU Audit for web-fluid-sim."""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main() -> int:
    errors = []

    # 1. Zero-build check: no package.json, node_modules, lockfiles, bundlers, or wasm
    forbidden_names = {
        "package.json",
        "package-lock.json",
        "yarn.lock",
        "pnpm-lock.yaml",
        "node_modules",
        "webpack.config.js",
        "vite.config.js",
        "vite.config.ts",
        "rollup.config.js",
        "tsconfig.json",
    }
    for dirpath, dirnames, filenames in os.walk(ROOT):
        for d in dirnames:
            if d in forbidden_names:
                errors.append(f"Forbidden build dir found: {Path(dirpath) / d}")
        for f in filenames:
            if f in forbidden_names or f.endswith(".wasm"):
                errors.append(f"Forbidden build/wasm artifact found: {Path(dirpath) / f}")

    # 2. Required files exist
    required = [
        "index.html",
        "style.css",
        "js/gpu_context.js",
        "js/hardware_grader.js",
        "js/hose_physics.js",
        "js/sim_pipeline.js",
        "js/renderer.js",
        "js/main.js",
        "shaders/common.wgsl",
        "shaders/sim/sim_physics.wgsl",
    ]
    for rel in required:
        if not (ROOT / rel).is_file():
            errors.append(f"Missing required file: {rel}")

    sim_wgsls = sorted((ROOT / "shaders/sim").glob("*.wgsl"))
    ren_wgsls = sorted((ROOT / "shaders/render").glob("*.wgsl"))
    all_wgsls = [ROOT / "shaders/common.wgsl"] + sim_wgsls + ren_wgsls
    print(f"Found {len(sim_wgsls)} sim WGSL files, {len(ren_wgsls)} render WGSL files (+ common.wgsl = {len(all_wgsls)} total).")
    if len(sim_wgsls) < 18:
        errors.append(f"Expected >= 18 files in shaders/sim/, got {len(sim_wgsls)}")
    if len(ren_wgsls) < 7:
        errors.append(f"Expected >= 7 files in shaders/render/, got {len(ren_wgsls)}")

    # 3. JS syntax check (`node --check`) & pure-GPU host audit
    js_files = sorted((ROOT / "js").glob("*.js"))
    for jf in js_files:
        res = subprocess.run(["node", "--check", str(jf)], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"JS syntax error in {jf.name}: {res.stderr.strip()}")
        src = jf.read_text(encoding="utf-8")
        # Ensure zero huge CPU particle arrays or CPU fluid/grid loops
        if re.search(r"new\s+(Float32|Uint32|Int32)Array\s*\(\s*(8000000|8_000_000|3145728|3_145_728)", src):
            errors.append(f"Suspicious CPU particle/grid allocation in {jf.name}")
        if "WebAssembly" in src:
            errors.append(f"WebAssembly usage found in {jf.name}")

    # 4. WGSL zero-extension, storage-buffer limit, & reserved-word audit
    enable_re = re.compile(r"^\s*enable\s+([a-zA-Z0-9_]+)\s*;", re.MULTILINE)
    storage_re = re.compile(r"var\s*<\s*storage\b")
    wgsl_reserved = {
        "NULL", "Self", "abstract", "active", "alignas", "alignof", "as", "asm", "asm_fragment",
        "async", "attribute", "auto", "await", "become", "cast", "catch", "class", "co_await",
        "co_return", "co_yield", "coherent", "column_major", "common", "compile", "compile_fragment",
        "concept", "const_cast", "consteval", "constexpr", "constinit", "crate", "debugger",
        "decltype", "delete", "demote", "demote_to_helper", "do", "dynamic_cast", "enum", "explicit",
        "export", "extends", "extern", "external", "fallthrough", "filter", "final", "finally",
        "friend", "from", "fxgroup", "get", "goto", "groupshared", "highp", "impl", "implements",
        "import", "inline", "instanceof", "interface", "layout", "lowp", "macro", "macro_rules",
        "match", "mediump", "meta", "mod", "module", "move", "mut", "mutable", "namespace", "new",
        "nil", "noexcept", "noinline", "nointerpolation", "non_coherent", "noncoherent",
        "noperspective", "null", "nullptr", "of", "operator", "package", "packoffset", "partition",
        "pass", "patch", "pixelfragment", "precise", "precision", "premerge", "priv", "protected",
        "pub", "public", "readonly", "ref", "regardless", "register", "reinterpret_cast", "require",
        "resource", "restrict", "self", "set", "shared", "sizeof", "smooth", "snorm", "static",
        "static_assert", "static_cast", "std", "subroutine", "super", "target", "template", "this",
        "thread_local", "throw", "trait", "try", "type", "typedef", "typeid", "typename", "typeof",
        "union", "unless", "unorm", "unsafe", "unsized", "use", "using", "varying", "virtual",
        "volatile", "wgsl", "where", "with", "writeonly", "yield",
    }
    for wf in all_wgsls:
        src = wf.read_text(encoding="utf-8")
        for m in enable_re.finditer(src):
            errors.append(f"Optional WGSL extension `enable {m.group(1)}` in {wf.relative_to(ROOT)}")
        n_storage = len(storage_re.findall(src))
        if n_storage > 8:
            errors.append(f"{wf.relative_to(ROOT)} declares {n_storage} storage buffers (> 8 WebGPU guaranteed limit)")
        # Strip comments and verify no f16/subgroup tokens or WGSL reserved words
        no_comments = re.sub(r"//.*", "", src)
        no_comments = re.sub(r"/\*.*?\*/", "", no_comments, flags=re.S)
        if re.search(r"\b(f16|vec[234]<f16>)\b", no_comments):
            errors.append(f"f16 type found in {wf.relative_to(ROOT)}")
        if re.search(r"\bsubgroup[A-Z]\w*\b", no_comments):
            errors.append(f"subgroup intrinsic found in {wf.relative_to(ROOT)}")
        for tok in set(re.findall(r"\b([A-Za-z_][A-Za-z0-9_]*)\b", no_comments)):
            if tok in wgsl_reserved:
                errors.append(f"WGSL reserved word '{tok}' in {wf.relative_to(ROOT)}")

    if errors:
        print("STATIC AUDIT FAILED:")
        for e in errors:
            print("  -", e)
        return 1

    print("STATIC AUDIT PASSED: zero-build, pure-GPU JS host, 0 WGSL extensions, <=8 storage buffers/stage.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
