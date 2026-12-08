export const VORA_PROVIDER_ID = "vora";
export const VORA_PROVIDER_LABEL = "Vora Compute";
export const VORA_DEFAULT_BASE_URL = "https://api.voracompute.com/v1";
export const VORA_DEFAULT_MODEL_ID = "qwen4-35b-a3b";
export const VORA_DEFAULT_MODEL_REF = `${VORA_PROVIDER_ID}/${VORA_DEFAULT_MODEL_ID}`;
export const VORA_ENV_VAR = "VORA_API_KEY";
export const VORA_BASE_URL_ENV_VAR = "VORA_BASE_URL";
const DEFAULT_EFFORTS = ["none", "low", "medium", "high"];
export function buildCompatFlags(efforts, defaultEffort) {
    const validEfforts = Array.isArray(efforts) && efforts.length > 0 ? efforts : DEFAULT_EFFORTS;
    const hasReasoning = validEfforts.length > 0;
    const thinkingLevels = [];
    if (validEfforts.includes("none"))
        thinkingLevels.push("off");
    for (const lvl of ["low", "medium", "high"]) {
        if (validEfforts.includes(lvl))
            thinkingLevels.push(lvl);
    }
    const effortMap = {};
    if (validEfforts.includes("none")) {
        effortMap.off = "none";
        effortMap.none = "none";
    }
    if (validEfforts.includes("low")) {
        effortMap.minimal = "low";
        effortMap.low = "low";
    }
    if (validEfforts.includes("medium")) {
        effortMap.medium = "medium";
    }
    if (validEfforts.includes("high")) {
        effortMap.high = "high";
        effortMap.xhigh = "high";
        effortMap.max = "high";
    }
    const mappedDefault = defaultEffort === "none"
        ? "off"
        : defaultEffort && thinkingLevels.includes(defaultEffort)
            ? defaultEffort
            : thinkingLevels.includes("medium")
                ? "medium"
                : thinkingLevels[0];
    return {
        supportsStore: false,
        supportsDeveloperRole: true,
        supportsReasoningEffort: hasReasoning,
        supportsUsageInStreaming: true,
        supportsStrictMode: false,
        supportsPromptCacheKey: false,
        supportsLongCacheRetention: false,
        maxTokensField: "max_tokens",
        thinkingFormat: "openai",
        ...(hasReasoning
            ? {
                supportedReasoningEfforts: validEfforts,
                reasoningEffortMap: effortMap,
                thinkingLevels,
                ...(mappedDefault ? { defaultThinkingLevel: mappedDefault } : {}),
            }
            : {}),
    };
}
export const BUNDLED_VORA_MODELS = [
    {
        id: VORA_DEFAULT_MODEL_ID,
        name: "Qwen4 35B-A3B",
        reasoning: true,
        input: ["text", "image"],
        contextWindow: 1_000_000,
        maxTokens: 32_768,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        compat: buildCompatFlags(DEFAULT_EFFORTS, "medium"),
    },
];
export function resolveVoraBaseUrl(override) {
    const candidate = (override ?? process.env[VORA_BASE_URL_ENV_VAR] ?? VORA_DEFAULT_BASE_URL).trim();
    return candidate.replace(/\/+$/, "") || VORA_DEFAULT_BASE_URL;
}
export function mapApiModelToOpenClaw(raw) {
    if (!raw || typeof raw.id !== "string" || !raw.id.trim())
        return null;
    if (raw.deployment !== undefined && raw.deployment !== "live")
        return null;
    if (raw.type !== undefined && raw.type !== "chat")
        return null;
    const id = raw.id.trim();
    const name = typeof raw.display_name === "string" && raw.display_name.trim()
        ? raw.display_name.trim()
        : typeof raw.name === "string" && raw.name.trim()
            ? raw.name.trim()
            : id;
    const contextWindow = typeof raw.context_window === "number" && raw.context_window > 0
        ? Math.trunc(raw.context_window)
        : 1_000_000;
    const maxTokens = typeof raw.max_output_tokens === "number" && raw.max_output_tokens > 0
        ? Math.trunc(raw.max_output_tokens)
        : 32_768;
    const modalities = Array.isArray(raw.modalities)
        ? raw.modalities.filter((m) => typeof m === "string")
        : [];
    const capabilities = Array.isArray(raw.capabilities)
        ? raw.capabilities.filter((c) => typeof c === "string")
        : [];
    const supportsImage = modalities.includes("image") || capabilities.includes("vision");
    const input = supportsImage ? ["text", "image"] : ["text"];
    const rawEfforts = Array.isArray(raw.reasoning?.efforts)
        ? raw.reasoning.efforts.filter((e) => typeof e === "string")
        : undefined;
    const defaultEffort = typeof raw.reasoning?.default_effort === "string" ? raw.reasoning.default_effort : undefined;
    const reasoning = Boolean(rawEfforts?.length || capabilities.includes("reasoning"));
    return {
        id,
        name,
        reasoning,
        input,
        contextWindow,
        maxTokens,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        compat: reasoning
            ? buildCompatFlags(rawEfforts, defaultEffort)
            : {
                supportsStore: false,
                supportsDeveloperRole: true,
                supportsReasoningEffort: false,
                supportsUsageInStreaming: true,
                supportsStrictMode: false,
                supportsPromptCacheKey: false,
                supportsLongCacheRetention: false,
                maxTokensField: "max_tokens",
                thinkingFormat: "openai",
            },
    };
}
/**
 * Fetches live chat models from Vora Compute's public /v1/models endpoint
 * without sending any Authorization credentials. Falls back to the bundled
 * catalog on network, timeout, or schema failure.
 */
export async function fetchVoraModels(options = {}) {
    const baseUrl = resolveVoraBaseUrl(options.baseUrl);
    const fetchImpl = options.fetchImpl ?? globalThis.fetch;
    if (typeof fetchImpl !== "function") {
        return { models: BUNDLED_VORA_MODELS, source: "bundled" };
    }
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? 8_000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onParentAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onParentAbort, { once: true });
    try {
        const response = await fetchImpl(`${baseUrl}/models`, {
            method: "GET",
            headers: { accept: "application/json" },
            signal: controller.signal,
        });
        if (!response.ok) {
            return { models: BUNDLED_VORA_MODELS, source: "bundled" };
        }
        const payload = (await response.json());
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        const mapped = rows
            .map((item) => mapApiModelToOpenClaw(item))
            .filter((m) => m !== null);
        if (mapped.length === 0) {
            return { models: BUNDLED_VORA_MODELS, source: "bundled" };
        }
        return { models: mapped, source: "live" };
    }
    catch {
        return { models: BUNDLED_VORA_MODELS, source: "bundled" };
    }
    finally {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", onParentAbort);
    }
}
export function applyVoraOnboardingConfig(cfg, models = BUNDLED_VORA_MODELS, baseUrl) {
    const existingModels = (cfg.models ?? {});
    const existingProviders = (existingModels.providers ?? {});
    const existingAgents = (cfg.agents ?? {});
    const existingDefaults = (existingAgents.defaults ?? {});
    const existingDefaultModel = (existingDefaults.model ?? {});
    const existingAliases = (existingDefaults.models ?? {});
    return {
        ...cfg,
        models: {
            ...existingModels,
            mode: existingModels.mode ?? "merge",
            providers: {
                ...existingProviders,
                [VORA_PROVIDER_ID]: {
                    baseUrl: resolveVoraBaseUrl(baseUrl),
                    api: "openai-completions",
                    models,
                },
            },
        },
        agents: {
            ...existingAgents,
            defaults: {
                ...existingDefaults,
                model: {
                    ...existingDefaultModel,
                    primary: VORA_DEFAULT_MODEL_REF,
                },
                models: {
                    ...existingAliases,
                    [VORA_DEFAULT_MODEL_REF]: { alias: "Qwen4 35B-A3B" },
                },
            },
        },
    };
}
