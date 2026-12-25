# Model engine areas

These package directories reserve clear boundaries for future model adapters. They do not currently load models or perform inference.

- `upscaling/`: Real-ESRGAN super-resolution adapter, tiling, and checkpoint metadata.
- `denoising/`: SCUNet noise-removal adapter and strength configuration.
- `restoration/`: SwinIR compression-artifact and image-restoration adapter.
- `lighting/`: approved low-light enhancement adapter. Select only after license and quality review.
- `interpolation/`: RIFE frame interpolation adapter, cadence and timestamp handling.
- `prompt/`: translation of user intent into validated settings; never run untrusted text as code.

Each adapter should declare model/version, license, checkpoint checksum, device/precision support, and its input/output contract. Pipeline orchestration should depend on adapter interfaces rather than model-specific implementation details.
