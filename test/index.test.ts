import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BUNDLED_VORA_MODELS,
  VORA_DEFAULT_MODEL_ID,
  VORA_DEFAULT_MODEL_REF,
  VORA_PROVIDER_ID,
  applyVoraOnboardingConfig,
  fetchVoraModels,
  mapApiModelToOpenClaw,
} from "../src/models.ts";

describe("mapApiModelToOpenClaw", () => {
  it("maps a live chat model with vision and reasoning effort levels", () => {
    const mapped = mapApiModelToOpenClaw({
      id: "qwen4-35b-a3b",
      display_name: "Qwen4 35B-A3B",
      type: "chat",
      deployment: "live",
      context_window: 1000000,
      max_output_tokens: 32768,
      modalities: ["text", "image"],
      capabilities: ["chat", "tools", "vision", "reasoning"],
      reasoning: { efforts: ["none", "low", "medium", "high"], default_effort: "medium" },
    });
    assert.ok(mapped);
    assert.equal(mapped.id, "qwen4-35b-a3b");
    assert.equal(mapped.name, "Qwen4 35B-A3B");
    assert.equal(mapped.contextWindow, 1000000);
    assert.equal(mapped.maxTokens, 32768);
    assert.deepEqual(mapped.input, ["text", "image"]);
    assert.equal(mapped.reasoning, true);
    assert.equal(mapped.compat.defaultThinkingLevel, "medium");
    assert.deepEqual(mapped.compat.thinkingLevels, ["off", "low", "medium", "high"]);
    assert.equal(mapped.compat.supportsStore, false);
    assert.equal(mapped.cost.input, 0);
    assert.equal(mapped.cost.output, 0);
  });

  it("filters out pending and non-chat models", () => {
    assert.equal(
      mapApiModelToOpenClaw({ id: "glide-9b", type: "decision", deployment: "live" }),
      null,
    );
    assert.equal(
      mapApiModelToOpenClaw({ id: "future-model", type: "chat", deployment: "pending" }),
      null,
    );
  });
});

describe("fetchVoraModels", () => {
  it("fetches public /v1/models without sending Authorization headers", async () => {
    let capturedHeaders: Record<string, string> | undefined;
    let capturedUrl = "";
    const fakeFetch = (async (url: string | URL, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedHeaders = init?.headers as Record<string, string> | undefined;
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "qwen4-35b-a3b",
              display_name: "Qwen4 35B-A3B",
              type: "chat",
              deployment: "live",
              context_window: 1000000,
              max_output_tokens: 32768,
              modalities: ["text", "image"],
              capabilities: ["chat", "reasoning", "vision"],
              reasoning: { efforts: ["none", "low", "medium", "high"], default_effort: "medium" },
            },
            {
              id: "glide-9b",
              type: "decision",
              deployment: "live",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    const result = await fetchVoraModels({
      baseUrl: "https://api.voracompute.com/v1/",
      fetchImpl: fakeFetch,
    });
    assert.equal(capturedUrl, "https://api.voracompute.com/v1/models");
    assert.equal(capturedHeaders?.authorization, undefined);
    assert.equal(capturedHeaders?.Authorization, undefined);
    assert.equal(result.source, "live");
    assert.equal(result.models.length, 1);
    assert.equal(result.models[0].id, VORA_DEFAULT_MODEL_ID);
  });

  it("falls back to bundled catalog on network errors", async () => {
    const failingFetch = (async () => {
      throw new Error("network down");
    }) as typeof fetch;

    const result = await fetchVoraModels({ fetchImpl: failingFetch });
    assert.equal(result.source, "bundled");
    assert.deepEqual(result.models, BUNDLED_VORA_MODELS);
  });
});

describe("applyVoraOnboardingConfig", () => {
  it("merges Vora provider config and default model alias non-destructively", () => {
    const next = applyVoraOnboardingConfig({
      models: { providers: { existing: { baseUrl: "https://example.com/v1" } } },
    });
    const models = next.models as Record<string, unknown>;
    const providers = models.providers as Record<string, unknown>;
    assert.ok(providers.existing);
    assert.ok(providers[VORA_PROVIDER_ID]);
    const agents = next.agents as { defaults: { model: { primary: string } } };
    assert.equal(agents.defaults.model.primary, VORA_DEFAULT_MODEL_REF);
  });
});
