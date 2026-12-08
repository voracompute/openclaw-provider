# @voracompute/openclaw-provider

Official [OpenClaw](https://openclaw.ai) model provider plugin for [**Vora Compute**](https://voracompute.com/inference) — flat-rate open-weight AI inference on GPUs in the European Union with zero API prompt retention.

## Features

- **Primary model:** `vora/qwen4-35b-a3b` (**Qwen4 35B-A3B**, FP8, Apache-2.0, **1,000,000-token** native context window, up to **32,768** output tokens, text + image input, tool calling, JSON mode, and adjustable reasoning effort).
- **Predictable flat-rate subscription:** unlimited tokens bounded by per-account concurrency (up to 4 parallel requests per seat) — see [Inference pricing](https://voracompute.com/inference#pricing).
- **European privacy:** hosted on GPUs in the European Union with zero API prompt, completion, or image retention — see [Privacy documentation](https://inference.voracompute.com/docs/privacy).
- **Credential-free live catalog discovery:** queries public `GET https://api.voracompute.com/v1/models` without sending `VORA_API_KEY`, falling back cleanly to the bundled catalog when offline.

## Install

Install from ClawHub or npm:

```bash
openclaw plugins install @voracompute/openclaw-provider
```

Or explicitly from npm:

```bash
openclaw plugins install npm:@voracompute/openclaw-provider
```

## Quickstart

1. Create a Vora Compute API key in the [API console](https://inference.voracompute.com/console/keys).
2. Run OpenClaw onboarding or set `VORA_API_KEY`:

```bash
openclaw onboard --auth-choice vora-api-key
```

Non-interactive setup:

```bash
export VORA_API_KEY="vora_sk_..."
openclaw onboard --non-interactive --auth-choice vora-api-key --vora-api-key "$VORA_API_KEY"
```

3. Select `vora/qwen4-35b-a3b` and inspect available models:

```bash
openclaw models list --refresh --provider vora
```

## Reasoning levels

`qwen4-35b-a3b` supports OpenClaw thinking levels mapped directly to Vora Compute's `reasoning_effort` parameter:

| OpenClaw thinking level | Vora API `reasoning_effort` |
| --- | --- |
| `off` | `none` |
| `low` (or `minimal`) | `low` |
| `medium` (default) | `medium` |
| `high` (or `xhigh` / `max`) | `high` |

## Documentation & Links

- [Vora Compute Inference overview & flat-rate plans](https://voracompute.com/inference)
- [OpenClaw setup documentation](https://inference.voracompute.com/docs/agents#openclaw)
- [Models, limits & supported parameters](https://inference.voracompute.com/docs/models)
- [Live API status & 30-day speed/uptime](https://inference.voracompute.com/status)
- [Hermes Agent vs OpenClaw vs Pi Coding Agent guide](https://voracompute.com/blog/hermes-agent-vs-openclaw-vs-pi)

## License

MIT — Copyright (c) 2026 Vora Compute ApS.
