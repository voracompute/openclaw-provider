export declare const VORA_PROVIDER_ID = "vora";
export declare const VORA_PROVIDER_LABEL = "Vora Compute";
export declare const VORA_DEFAULT_BASE_URL = "https://api.voracompute.com/v1";
export declare const VORA_DEFAULT_MODEL_ID = "qwen4-35b-a3b";
export declare const VORA_DEFAULT_MODEL_REF = "vora/qwen4-35b-a3b";
export declare const VORA_ENV_VAR = "VORA_API_KEY";
export declare const VORA_BASE_URL_ENV_VAR = "VORA_BASE_URL";
export interface VoraModelCompat {
    supportsStore: boolean;
    supportsDeveloperRole: boolean;
    supportsReasoningEffort: boolean;
    supportsUsageInStreaming: boolean;
    supportsStrictMode: boolean;
    supportsPromptCacheKey: boolean;
    supportsLongCacheRetention: boolean;
    maxTokensField: "max_tokens";
    thinkingFormat: "openai";
    supportedReasoningEfforts?: string[];
    reasoningEffortMap?: Record<string, string>;
    thinkingLevels?: string[];
    defaultThinkingLevel?: string;
}
export interface VoraOpenClawModel {
    id: string;
    name: string;
    reasoning: boolean;
    input: Array<"text" | "image">;
    contextWindow: number;
    maxTokens: number;
    cost: {
        input: number;
        output: number;
        cacheRead: number;
        cacheWrite: number;
    };
    compat: VoraModelCompat;
}
export interface VoraApiModelRecord {
    id?: unknown;
    display_name?: unknown;
    name?: unknown;
    type?: unknown;
    deployment?: unknown;
    context_window?: unknown;
    max_output_tokens?: unknown;
    modalities?: unknown;
    capabilities?: unknown;
    reasoning?: {
        efforts?: unknown;
        default_effort?: unknown;
    } | null;
}
export declare function buildCompatFlags(efforts?: string[], defaultEffort?: string): VoraModelCompat;
export declare const BUNDLED_VORA_MODELS: VoraOpenClawModel[];
export declare function resolveVoraBaseUrl(override?: string): string;
export declare function mapApiModelToOpenClaw(raw: VoraApiModelRecord): VoraOpenClawModel | null;
export interface FetchVoraModelsOptions {
    baseUrl?: string;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
    signal?: AbortSignal;
}
/**
 * Fetches live chat models from Vora Compute's public /v1/models endpoint
 * without sending any Authorization credentials. Falls back to the bundled
 * catalog on network, timeout, or schema failure.
 */
export declare function fetchVoraModels(options?: FetchVoraModelsOptions): Promise<{
    models: VoraOpenClawModel[];
    source: "live" | "bundled";
}>;
export declare function applyVoraOnboardingConfig(cfg: Record<string, unknown>, models?: VoraOpenClawModel[], baseUrl?: string): Record<string, unknown>;
