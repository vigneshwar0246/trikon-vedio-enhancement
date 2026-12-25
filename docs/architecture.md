# AI Video Enhancement & Modification

## Architecture plan

This document translates the **Internship POC – Module 2** architecture into an implementation plan for this repository.

The system accepts an uploaded video, applies a configurable sequence of open-weight enhancement models, reconstructs the video while preserving its original content and audio, and produces an enhanced MP4 plus a before/after comparison.

The first target is an end-to-end Google Colab proof of concept running on an NVIDIA T4 GPU. The repository structure also leaves room for exposing the same pipeline through the existing backend and frontend once the Colab flow is stable.

## Goals and non-goals

### Goals

- Improve apparent resolution and clarity.
- Reduce noise and compression artifacts.
- Improve visibility in low-light footage.
- Optionally generate smoother motion with frame interpolation.
- Preserve the source content, timing, and audio unless the user explicitly chooses otherwise.
- Export a playable MP4 and a visual before/after comparison.
- Make every enhancement stage independently configurable and measurable.

### Non-goals for the first POC

- Generative scene changes or content replacement.
- Fully automatic correction of every type of degraded video.
- Real-time processing.
- Distributed processing or production-grade job orchestration.
- Guaranteeing that an enhancement model will recover information that was never present in the source.

## High-level system

```mermaid
flowchart LR
    U[Upload source video] --> V[Validate input]
    V --> E[Extract video frames and audio metadata]
    E --> A[Analyze source quality]
    A --> P[Create enhancement plan]
    P --> D[Denoise / artifact reduction]
    D --> L[Low-light enhancement]
    L --> S[Super-resolution upscaling]
    S --> I{Frame interpolation enabled?}
    I -- Yes --> R[RIFE interpolation]
    I -- No --> C[Reconstruct video]
    R --> C
    C --> Q[Quality checks]
    Q --> M[Create before/after comparison]
    M --> X[Export MP4 and artifacts]
```

The pipeline should be treated as a directed sequence of explicit stages. Each stage receives a known input, writes an intermediate artifact, reports progress and metrics, and can be skipped or retried without rerunning unrelated work.

## Runtime targets

| Item | POC target |
|---|---|
| Execution platform | Google Colab |
| GPU | NVIDIA T4 |
| GPU memory | 16 GB VRAM |
| Maximum session assumption | Up to 12 hours |
| Primary language | Python |
| ML runtime | PyTorch |
| Video I/O | FFmpeg |
| Frame processing | OpenCV and model-specific PyTorch code |
| Primary output | H.264 MP4 with source audio when available |

The pipeline must process frames in batches or chunks. It must not assume that the complete video fits in GPU memory. Intermediate frames should be stored on disk and cleaned up according to the selected retention policy.

## Component architecture

### 1. Input and validation

Responsibilities:

- Accept a local Colab upload or a path supplied by the backend.
- Verify that the file is readable by FFmpeg.
- Inspect duration, frame rate, frame count, dimensions, pixel format, audio streams, and rotation metadata.
- Reject unsupported or obviously corrupt inputs with an actionable error.
- Generate a job ID and immutable source metadata record.

The original file is never modified. Every output is written to a separate job directory.

### 2. Extraction and source analysis

FFmpeg is responsible for demuxing the source. Video frames are extracted into a working representation while audio is retained as a separate stream or copied from the source during final muxing.

The analysis stage records the facts needed to choose safe defaults:

- Resolution and aspect ratio.
- Frame rate and variable-frame-rate status.
- Duration and estimated frame count.
- Luma/brightness statistics for low-light detection.
- Noise and compression indicators where available.
- Presence and codec of the audio stream.

Analysis may recommend a pipeline, but user-selected settings remain authoritative.

### 3. Enhancement planner

The planner converts source metadata and user intent into a validated execution plan. A plan should make the following explicit:

- Enabled stages and their order.
- Upscale factor, normally 2x or 4x.
- Denoising strength.
- Artifact-reduction strength.
- Low-light enhancement strength.
- Interpolation multiplier, if enabled.
- Frame batch size and tile size for T4 memory limits.
- Output codec, quality, and audio policy.

The planner must prevent incompatible or unsafe combinations, such as repeatedly upscaling the same frames or applying frame interpolation before a stage that expects the original frame cadence.

### 4. Model adapters

Each model is wrapped behind a common adapter interface rather than being called directly by the orchestration code.

```text
ModelAdapter
  load(device, weights_path)
  validate_config(config)
  process(frame_batch, config) -> frame_batch
  unload()
  metadata() -> model metadata
```

Adapters own model-specific preprocessing, tiling, normalization, padding, inference, and postprocessing. The pipeline owns ordering, storage, progress reporting, cancellation, and error handling.

## Model pipeline

| Stage | Model | Purpose | Default status | Important notes |
|---|---|---|---|---|
| Denoising | SCUNet | Remove sensor noise and noise-like degradation | Enabled when analysis recommends it | Preserve edges; strength must be configurable |
| Artifact reduction | SwinIR | Reduce compression and restoration artifacts | Enabled when needed | Avoid over-smoothing fine detail |
| Low-light | Zero-DCE++ | Improve visibility and illumination | Conditional | Do not brighten already well-exposed footage by default |
| Super-resolution | Real-ESRGAN | Upscale frames, typically 2x or 4x | Enabled | Use tiling to fit the T4 VRAM budget |
| Frame interpolation | RIFE | Increase frame rate and smooth motion | Optional | Changes frame count and timing; run only when selected |

The initial implementation should make the pipeline operational with one model at a time and then add composition. This isolates model download, preprocessing, VRAM use, and output-quality issues before combining stages.

### Recommended default order

```text
Source frames
  -> SCUNet (if denoising is enabled)
  -> SwinIR (if artifact reduction is enabled)
  -> Zero-DCE++ (if low-light enhancement is enabled)
  -> Real-ESRGAN (upscale)
  -> RIFE (optional interpolation)
  -> video reconstruction
```

The order is configurable because the best order can depend on the model checkpoints, input quality, and evaluation results. Any order change must be recorded in the job manifest.

### Model and license tracking

The model registry should record, for every checkpoint:

- Model name and version or commit.
- Source URL.
- Local weights path.
- Expected input/output format.
- Supported device and precision.
- License and attribution requirements.
- Known limitations.
- SHA-256 checksum when downloaded.

The typical licenses shown in the POC brief are BSD-3-Clause for Real-ESRGAN and MIT for SCUNet, SwinIR, Zero-DCE++, and RIFE. These are planning placeholders; the exact license must be verified for the selected repository and checkpoint before redistribution.

## Video reconstruction and audio preservation

After frame processing:

1. Encode processed frames into a temporary video stream.
2. Restore the intended frame rate and presentation timestamps.
3. Mux the processed video with the original audio using FFmpeg when an audio stream exists.
4. Preserve the source aspect ratio and rotation metadata unless the user requests a change.
5. Validate that the resulting MP4 can be decoded and that duration and audio/video synchronization are within tolerance.

Frame interpolation is a special case: it intentionally changes the video frame count and effective frame rate. The manifest must store the original and output frame rates, and audio must remain aligned to the output duration.

Suggested output profile for the POC:

```text
Container: MP4
Video: H.264, yuv420p, configurable CRF
Audio: copy original stream when compatible; otherwise transcode to AAC
Fast start: enabled for browser playback
```

## Job artifacts and data contract

Each run should have an isolated directory, for example:

```text
storage/jobs/<job_id>/
  source/original.<ext>
  metadata/source.json
  plan/plan.json
  frames/source/
  frames/stage-01-denoise/
  frames/stage-02-artifacts/
  frames/stage-03-low-light/
  frames/stage-04-upscale/
  frames/stage-05-interpolation/
  render/video-only.mp4
  output/enhanced.mp4
  output/before-after.mp4
  reports/quality.json
  reports/job-manifest.json
```

Intermediate directories may be omitted or deleted when disk pressure is high, but the final manifest must record which stages completed and which artifacts remain.

The job manifest is the source of truth for reproducibility. It should include:

- Job ID, timestamps, and status.
- Source file hash and source metadata.
- Exact pipeline configuration.
- Model registry entries and weight checksums.
- Device, software versions, and precision.
- Per-stage duration, frame counts, and errors.
- Output paths, hashes, codec information, and quality metrics.

## Repository mapping

The current repository layout maps to the architecture as follows:

| Repository path | Responsibility |
|---|---|
| `backend/app/pipeline/validation.py` | Input and output validation |
| `backend/app/pipeline/extraction.py` | FFmpeg metadata and frame extraction |
| `backend/app/pipeline/analysis.py` | Source quality and lighting analysis |
| `backend/app/pipeline/prompt_parser.py` | Optional natural-language settings parser |
| `backend/app/pipeline/planner.py` | Build and validate an execution plan |
| `backend/app/pipeline/enhancement.py` | Orchestrate enabled model stages |
| `backend/app/pipeline/reconstruction.py` | Encode frames and reconstruct video |
| `backend/app/pipeline/audio_sync.py` | Preserve/mux audio and validate sync |
| `backend/app/pipeline/quality.py` | Output checks and before/after metrics |
| `backend/app/engines/denoising/` | SCUNet adapter and related weights/config |
| `backend/app/engines/restoration/` | SwinIR adapter |
| `backend/app/engines/lighting/` | Zero-DCE++ adapter |
| `backend/app/engines/upscaling/` | Real-ESRGAN adapter |
| `backend/app/engines/interpolation/` | RIFE adapter |
| `models/registry.json` | Model metadata, source, license, and checkpoint records |
| `scripts/download_models.py` | Reproducible model download and verification |
| `scripts/check_hardware.py` | GPU, CUDA, and VRAM checks |
| `frontend/` | Upload, configuration, progress, preview, and export UI |
| `storage/` | Job inputs, intermediates, outputs, and manifests |
| `benchmarks/` | Quality and performance evaluation data |
| `docs/model_licenses.md` | License and attribution documentation |
| `docs/limitations.md` | Known model and pipeline limitations |

## Colab implementation sequence

The notebook should be organized into cells that can be run and debugged independently:

1. **Setup** — confirm T4/CUDA, create directories, and set runtime configuration.
2. **Install dependencies** — install pinned Python packages and verify FFmpeg.
3. **Load model registry and weights** — download only enabled models and verify checksums.
4. **Upload and inspect video** — upload the source, validate it, and display metadata.
5. **Create plan** — choose defaults or accept explicit user settings.
6. **Run staged enhancement** — process frames in chunks, save checkpoints, and display progress.
7. **Reconstruct and sync audio** — render the video and mux the source audio.
8. **Compare and export** — generate a before/after artifact, run validation, and provide download links.

The notebook should support resuming from the last completed stage using the job manifest. A Colab disconnect must not require repeating completed model inference when the intermediate artifacts are still present.

## Progress, errors, and recovery

Every stage should report:

- Current stage and total stages.
- Frames completed and total frames where known.
- Current and average processing rate.
- Estimated remaining time.
- GPU memory usage when available.
- Output artifact path.

Failures should be explicit and recoverable. Examples:

- Missing model weights: report the model and download source.
- CUDA out-of-memory: reduce batch/tile size and resume the stage.
- Invalid input: report the FFmpeg validation error and preserve the source.
- Missing audio: continue with a video-only output and record the condition.
- Corrupt intermediate frame: identify the frame and stage rather than silently producing an incomplete video.

## Quality and acceptance checks

The POC is complete for a run only when:

- The output video decodes successfully.
- The output contains the expected frame count and dimensions.
- Audio is preserved or the absence of audio is recorded.
- Video duration and A/V sync are within the configured tolerance.
- The output MP4 is playable in a browser and common media player.
- The before/after comparison is generated.
- The manifest and model attribution information are written.

Quality evaluation should combine objective metrics (for example PSNR/SSIM where a reference exists, or no-reference metrics otherwise) with visual inspection. Metrics are indicators, not proof that a result is perceptually better.

## Security and operational boundaries

- Treat uploaded videos and model files as untrusted input.
- Keep source files and generated outputs isolated by job ID.
- Do not execute commands formed from unsanitized filenames or user text.
- Use argument arrays or safe subprocess APIs for FFmpeg calls.
- Enforce file-size, duration, and output-disk limits.
- Never overwrite the original source video.
- Avoid logging secrets, full user paths, or raw uploaded content.
- Keep model licenses and attribution with the exported project documentation.

## Implementation milestones

### Milestone 1 — Vertical slice

- Validate one input video.
- Extract frames and audio metadata.
- Run Real-ESRGAN on a small sample.
- Reconstruct an MP4 and preserve audio.
- Write a job manifest.

### Milestone 2 — Composable enhancement

- Add SCUNet, SwinIR, and Zero-DCE++ adapters.
- Implement the planner and explicit stage configuration.
- Add chunking, tiling, progress reporting, and stage-level resume.

### Milestone 3 — Optional motion enhancement

- Add RIFE behind a feature flag.
- Validate frame-rate changes, duration, and audio synchronization.
- Add interpolation-specific comparison output.

### Milestone 4 — Evaluation and interface

- Add benchmark videos and repeatable quality/performance reports.
- Connect the backend job API to the frontend studio.
- Document model licenses, limitations, Colab usage, and export behavior.

## Key architectural decisions

1. **Preserve the source.** Source files are immutable; every run produces new artifacts.
2. **Use adapters.** Model-specific code stays behind a stable interface so models can be upgraded or replaced independently.
3. **Make stages explicit.** The manifest, progress UI, and recovery logic operate on stage boundaries.
4. **Process in chunks.** T4 VRAM is a constraint; memory usage must scale with the batch/tile size, not video duration.
5. **Keep interpolation optional.** RIFE changes temporal characteristics and should never be silently applied.
6. **Track provenance.** Model versions, weights, licenses, configuration, and output hashes are part of the result.
