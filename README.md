# AI Video Enhancement & Modification

## Project objective

Build a modular video restoration application that can eventually combine super-resolution, denoising, compression-artifact reduction, low-light improvement, optional frame interpolation, audio-preserving reconstruction, comparison, and export. The existing React and TypeScript interface is already present and was preserved during Phase 1.

## Current phase

**Phase 1 — project foundation and environment setup.** The repository now has a configurable FastAPI service, system diagnostics, reproducible foundational dependencies, storage setup, and API tests. Video processing and AI inference are not implemented yet.

## Technology stack

- Frontend: existing React 18, TypeScript, and Vite application in `frontend/`
- Backend: Python 3.11+, FastAPI, Uvicorn, Pydantic, and Starlette
- AI runtime: PyTorch (install a platform-appropriate build separately)
- Media: FFmpeg/FFprobe, OpenCV, and NumPy
- Diagnostics: psutil and NVIDIA System Management Interface when available
- Tests: pytest and FastAPI TestClient

## Architecture

```text
backend/app/core/       Environment config, JSON logging, hardware diagnostics
backend/app/api/        Versioned HTTP routes
backend/app/schemas/    Shared response schemas
backend/app/pipeline/   Reserved pipeline stage modules (not implemented)
backend/app/engines/    Model adapter areas (not implemented)
backend/tests/          Foundation and API tests
models/registry.json    Planned model provenance registry
models/weights/         Runtime checkpoint directory, ignored by Git
scripts/check_hardware.py
scripts/setup.ps1       Existing environment helper
scripts/run.ps1         Existing backend runner
storage/                Runtime media and log directories (ignored by Git)
```

Existing `upscaling/` is the super-resolution engine area; it is retained instead of creating a duplicate `super_resolution/` tree. Existing empty pipeline modules remain as architecture scaffolding. The frontend was not changed.

## Environment setup

From PowerShell at the repository root:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Install PyTorch and torchvision separately using the official PyTorch install selector for the target operating system and CUDA runtime. The current machine already has a CUDA 12.6 build in `.venv`; the requirements file intentionally does not replace it. FFmpeg and FFprobe must be installed and available on `PATH`.

Copy `.env.example` to `.env` only if local overrides are needed. Defaults use paths relative to the repository, including on Linux and Google Colab.

For Windows, `.\scripts\setup.ps1` creates `.venv` only when it is missing and installs the pinned foundational backend dependencies. It does not replace PyTorch or torchvision.

## Start the backend

```powershell
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Or use the existing helper:

```powershell
.\scripts\run.ps1
```

Open the API documentation at `http://127.0.0.1:8000/docs`.

## Available API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Service identity and documentation path |
| GET | `/api/v1/health` | Basic application health and version |
| GET | `/api/v1/system/hardware` | CPU, RAM, GPU/CUDA, media tools, and disk diagnostics |

Responses use `{ "success": true, "data": ... }` or a consistent error envelope. There are no upload, job, or enhancement routes in this phase.

## Hardware diagnostics

Run a one-shot JSON report:

```powershell
.\.venv\Scripts\python.exe scripts\check_hardware.py
```

The service checks PyTorch CUDA execution, GPU and VRAM data through `nvidia-smi`, FP16 support, FFmpeg/FFprobe, known hardware encoders, and free disk capacity. If CUDA is unavailable or fails its execution check, foundational operations select CPU and report that heavy inference may be impractically slow.

## Google Colab compatibility strategy

Shared paths are based on `pathlib` and environment variables. API handling is separated from `core` diagnostics/configuration and the planned pipeline/engine modules. Device choice is runtime-detected with no fixed GPU model assumption. The backend is not exposed publicly from Colab, and no Colab notebook is included yet. A Colab runtime must install its own compatible dependencies and configure writable model/storage paths.

## Known limitations

- The API is a local development foundation; it has no authentication, database, upload, job orchestration, or video-processing functionality.
- The model engine directories are architectural placeholders. No AI weights or model code are present, and no inference result is fabricated.
- CUDA telemetry and execution depend on the installed driver and PyTorch build. CPU fallback supports foundational operations but is not a practical promise for heavy AI inference.
- The detected local GPU is an RTX 3050 Laptop GPU with 6 GB VRAM, which differs from the T4-class cloud target described in earlier architecture planning.
- Low-light model choice and exact checkpoint licenses require review before integration. Zero-DCE++ licensing and internship-use approval are called out in `docs/model_licenses.md`.

## Future roadmap

1. Phase 2: select and license-check model repositories/checkpoints; implement a single adapter and a small inference validation.
2. Add safe input inspection and a resumable, staged video pipeline with per-job storage.
3. Add enhancement planning, progress, reconstruction, audio sync, and output validation.
4. Connect API routes to the existing frontend only after the processing contract is established.
5. Benchmark quality and performance on local hardware and Colab, documenting reproducible results.

See [docs/phase1_completion.md](docs/phase1_completion.md), [docs/architecture.md](docs/architecture.md), and [docs/limitations.md](docs/limitations.md).
