"""Print the current machine's hardware and media runtime diagnostics as JSON."""

from __future__ import annotations

import json
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "backend"))

from app.core.hardware import get_hardware_info  # noqa: E402


if __name__ == "__main__":
    print(json.dumps(get_hardware_info(), indent=2))
