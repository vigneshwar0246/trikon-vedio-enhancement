# Model licensing and approval notes

Model names are candidates, not an approval to use or redistribute a particular repository or checkpoint. Before integration, record the exact upstream repository, revision, checkpoint source, license text, attribution, and any additional dataset or commercial-use terms in `models/registry.json`.

| Candidate | Planned purpose | Integration gate |
|---|---|---|
| Real-ESRGAN | Super-resolution | Verify the selected repository and exact weight terms |
| SCUNet | Denoising | Verify the selected repository and exact weight terms |
| SwinIR | Compression artifact reduction | Verify the selected repository and exact weight terms |
| RIFE | Frame interpolation | Verify the selected repository and exact weight terms |
| Low-light model | Lighting improvement | Select after use-case and license review |

## Zero-DCE++ restriction

Zero-DCE++ is mentioned in prior architecture notes as a possible low-light model. Do not use, download, or integrate it for the internship project until the internship supervisor or organization confirms that its license and intended use are acceptable. Confirm the exact upstream license and any model/checkpoint terms in writing, then record that confirmation and attribution here and in the model registry. This is a project approval gate; this document does not make a legal determination.

No model weights were downloaded in Phase 1.
