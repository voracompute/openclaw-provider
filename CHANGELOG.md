# Changelog

## 1.0.0 — 2026-12-08

- Initial release of `@voracompute/openclaw-provider` for OpenClaw.
- Registers the `vora` OpenAI-compatible provider (`https://api.voracompute.com/v1`) with `VORA_API_KEY` authentication (`--vora-api-key`).
- Bundles `vora/qwen4-35b-a3b` (1,000,000 context, 32,768 max output, vision, reasoning effort mapping) with credential-free live `/v1/models` catalog discovery.
