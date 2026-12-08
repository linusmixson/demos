#!/usr/bin/env python3
"""Master verification runner for the 8M-particle pure-Vulkan fluid + air pressure sim."""

from __future__ import annotations

import pathlib
import subprocess
import sys

TESTS_DIR = pathlib.Path(__file__).resolve().parent


def run_step(script_name: str, extra_args: list[str] | None = None) -> int:
    cmd = [sys.executable, str(TESTS_DIR / script_name)]
    if extra_args:
        cmd.extend(extra_args)
    print(f"\n{'=' * 72}\nRUNNING: {' '.join(cmd)}\n{'=' * 72}")
    return subprocess.run(cmd).returncode


def main() -> int:
    extra = sys.argv[1:]
    steps = [
        ("audit_gpu_only.py", []),
        ("verify_physics_8m.py", extra),
        ("verify_interactive_tools_8m.py", []),
        ("verify_long_horizon_8m.py", []),
        ("verify_visuals_8m.py", []),
    ]
    for script, args in steps:
        rc = run_step(script, args)
        if rc != 0:
            print(f"\nSTOPPED: {script} failed with exit code {rc}")
            return rc
    print("\nALL AUTOMATED VERIFICATION SUITES PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
