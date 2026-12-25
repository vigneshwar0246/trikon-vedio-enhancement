"""Cross-platform system and accelerator diagnostics."""

from __future__ import annotations

import os
import platform
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

import psutil


def _run(command: list[str], timeout: float = 8) -> subprocess.CompletedProcess[str] | None:
    try:
        return subprocess.run(command, capture_output=True, text=True, timeout=timeout, check=False)
    except (FileNotFoundError, OSError, subprocess.TimeoutExpired):
        return None


def _ffmpeg_info(binary: str) -> dict[str, Any]:
    executable = shutil.which(binary)
    if not executable:
        return {"available": False, "path": None, "version": None}
    result = _run([executable, "-version"])
    version = result.stdout.splitlines()[0] if result and result.returncode == 0 and result.stdout else None
    return {"available": bool(version), "path": executable, "version": version}


def _hardware_encoders() -> list[str]:
    executable = shutil.which("ffmpeg")
    if not executable:
        return []
    result = _run([executable, "-hide_banner", "-encoders"], timeout=12)
    if not result or result.returncode != 0:
        return []
    known = ("h264_nvenc", "hevc_nvenc", "av1_nvenc", "h264_qsv", "hevc_qsv", "h264_amf", "hevc_amf")
    return [encoder for encoder in known if encoder in result.stdout]


def _gpu_info() -> dict[str, Any]:
    result = _run([
        "nvidia-smi", "--query-gpu=name,memory.total,memory.free,driver_version",
        "--format=csv,noheader,nounits",
    ])
    gpu: dict[str, Any] = {"available": False, "name": None, "total_vram_mb": None,
                           "available_vram_mb": None, "driver_version": None, "error": None}
    if result and result.returncode == 0 and result.stdout.strip():
        parts = [item.strip() for item in result.stdout.strip().splitlines()[0].split(",")]
        if len(parts) >= 4:
            gpu.update(available=True, name=parts[0], total_vram_mb=int(parts[1]),
                       available_vram_mb=int(parts[2]), driver_version=parts[3])
    else:
        gpu["error"] = "NVIDIA GPU telemetry is unavailable (nvidia-smi missing or no supported GPU)."
    return gpu


def _torch_info(gpu: dict[str, Any]) -> dict[str, Any]:
    preference = os.getenv("DEVICE_PREFERENCE", "auto").lower()
    if preference not in {"auto", "cpu", "cuda"}:
        preference = "auto"
    info: dict[str, Any] = {
        "available": False, "version": None, "cuda_build_version": None,
        "cuda_available": False, "execution_test": "not_run", "execution_error": None,
        "fp16_supported": False, "device_preference": preference,
        "selected_device": "cpu", "cpu_fallback": True,
    }
    try:
        import torch

        info.update(available=True, version=torch.__version__, cuda_build_version=torch.version.cuda,
                    cuda_available=torch.cuda.is_available())
        if preference == "cpu":
            info["execution_test"] = "skipped_cpu_preference"
        elif torch.cuda.is_available():
            device = torch.device("cuda:0")
            info["selected_device"] = "cuda:0"
            info["cpu_fallback"] = False
            try:
                info["fp16_supported"] = torch.cuda.get_device_capability(0)[0] >= 5
                value = torch.tensor([1.0, 2.0], device=device, dtype=torch.float16)
                info["execution_test"] = "passed" if float(value.sum().item()) == 3.0 else "failed"
            except Exception as exc:  # CUDA build/driver mismatch is reported rather than hidden.
                info["execution_test"] = "failed"
                info["execution_error"] = f"{type(exc).__name__}: {exc}"
                info["selected_device"] = "cpu"
                info["cpu_fallback"] = True
                info["fp16_supported"] = False
        else:
            info["execution_test"] = "skipped_cuda_unavailable"
            info["execution_error"] = "CUDA is unavailable; foundational operations can use CPU. Heavy AI inference may be impractically slow."
            if preference == "cuda":
                info["execution_error"] = "CUDA was requested but is unavailable; CPU fallback is active. Heavy AI inference may be impractically slow."
    except ImportError as exc:
        info["execution_test"] = "skipped_torch_unavailable"
        info["execution_error"] = str(exc)
    if not gpu["available"] and info["cuda_available"]:
        info["execution_error"] = info["execution_error"] or "PyTorch reports CUDA but NVIDIA telemetry is unavailable."
    return info


def get_hardware_info() -> dict[str, Any]:
    """Return a fresh machine, runtime, media tool, and disk capacity report."""
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage(str(Path.cwd()))
    gpu = _gpu_info()
    os_version = platform.version()
    os_name = platform.system()
    if os_name == "Windows":
        try:
            build = int(os_version.split(".")[-1])
            os_name = "Windows 11" if build >= 22000 else "Windows 10"
        except (ValueError, IndexError):
            os_name = "Windows"
    return {
        "operating_system": {"name": os_name, "system": platform.system(), "release": platform.release(),
                             "version": os_version, "architecture": platform.machine()},
        "python": {"version": sys.version.split()[0], "implementation": platform.python_implementation()},
        "cpu": {"model": platform.processor() or platform.machine(),
                "physical_cores": psutil.cpu_count(logical=False),
                "logical_cores": psutil.cpu_count(logical=True)},
        "memory": {"total_bytes": memory.total, "available_bytes": memory.available,
                   "total_gb": round(memory.total / 1024**3, 2), "available_gb": round(memory.available / 1024**3, 2)},
        "gpu": gpu,
        "pytorch": _torch_info(gpu),
        "media": {"ffmpeg": _ffmpeg_info("ffmpeg"), "ffprobe": _ffmpeg_info("ffprobe"),
                  "hardware_video_encoders": _hardware_encoders()},
        "storage": {"path": str(Path.cwd()), "total_bytes": disk.total,
                    "available_bytes": disk.free, "available_gb": round(disk.free / 1024**3, 2)},
    }
