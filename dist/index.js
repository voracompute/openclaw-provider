import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { createProviderApiKeyAuthMethod } from "openclaw/plugin-sdk/provider-auth";
import { BUNDLED_VORA_MODELS, VORA_DEFAULT_MODEL_REF, VORA_ENV_VAR, VORA_PROVIDER_ID, VORA_PROVIDER_LABEL, applyVoraOnboardingConfig, buildCompatFlags, fetchVoraModels, resolveVoraBaseUrl, } from "./models.js";
export default definePluginEntry({
    id: VORA_PROVIDER_ID,
    name: "Vora Compute Provider",
    description: "Flat-rate open-weight AI inference on GPUs in the European Union with zero API prompt retention.",
    register(api) {
        api.registerProvider({
            id: VORA_PROVIDER_ID,
            label: VORA_PROVIDER_LABEL,
            docsPath: "/providers/vora",
            envVars: [VORA_ENV_VAR],
            auth: [
                createProviderApiKeyAuthMethod({
                    providerId: VORA_PROVIDER_ID,
                    methodId: "api-key",
                    label: "Vora Compute API key",
                    hint: "Flat-rate EU inference (Qwen4 35B-A3B, 1M context)",
                    optionKey: "voraApiKey",
                    flagName: "--vora-api-key",
                    envVar: VORA_ENV_VAR,
                    promptMessage: "Enter your Vora Compute API key (https://inference.voracompute.com/console/keys)",
                    defaultModel: VORA_DEFAULT_MODEL_REF,
                    noteTitle: VORA_PROVIDER_LABEL,
                    noteMessage: [
                        "Vora Compute serves flat-rate open-weight inference on GPUs in the European Union with zero API prompt retention.",
                        "Create an API key at: https://inference.voracompute.com/console/keys",
                    ].join("\n"),
                    applyConfig: (cfg) => applyVoraOnboardingConfig(cfg),
                }),
            ],
            catalog: {
                order: "simple",
                run: async (ctx) => {
                    const resolved = ctx?.resolveProviderApiKey?.(VORA_PROVIDER_ID);
                    const apiKey = resolved?.apiKey ?? process.env[VORA_ENV_VAR];
                    if (!apiKey)
                        return null;
                    const baseUrl = resolveVoraBaseUrl();
                    const { models } = await fetchVoraModels({ baseUrl, signal: ctx?.signal });
                    return {
                        provider: {
                            baseUrl,
                            apiKey,
                            api: "openai-completions",
                            models,
                        },
                    };
                },
            },
            resolveDynamicModel: (ctx) => {
                const known = BUNDLED_VORA_MODELS.find((m) => m.id === ctx.modelId);
                if (known) {
                    return {
                        ...known,
                        provider: VORA_PROVIDER_ID,
                        api: "openai-completions",
                        baseUrl: resolveVoraBaseUrl(),
                    };
                }
                return {
                    id: ctx.modelId,
                    name: ctx.modelId,
                    provider: VORA_PROVIDER_ID,
                    api: "openai-completions",
                    baseUrl: resolveVoraBaseUrl(),
                    reasoning: true,
                    input: ["text", "image"],
                    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
                    contextWindow: 1_000_000,
                    maxTokens: 32_768,
                    compat: buildCompatFlags(),
                };
            },
        });
        if (typeof api.registerModelCatalogProvider === "function") {
            api.registerModelCatalogProvider({
                provider: VORA_PROVIDER_ID,
                kinds: ["text"],
                liveCatalog: async (ctx) => {
                    const { models, source } = await fetchVoraModels({ signal: ctx?.signal });
                    return models.map((m) => ({
                        kind: "text",
                        provider: VORA_PROVIDER_ID,
                        model: m.id,
                        label: m.name,
                        source,
                    }));
                },
            });
        }
    },
});
