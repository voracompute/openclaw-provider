declare const process: {
  env: Record<string, string | undefined>;
};

declare module "openclaw/plugin-sdk/plugin-entry" {
  export interface PluginLogger {
    info?: (msg: string) => void;
    warn?: (msg: string) => void;
    error?: (msg: string) => void;
    debug?: (msg: string) => void;
  }

  export interface PluginApi {
    logger?: PluginLogger;
    registerProvider: (provider: Record<string, unknown>) => void;
    registerModelCatalogProvider?: (provider: Record<string, unknown>) => void;
  }

  export interface PluginEntryOptions {
    id: string;
    name: string;
    description: string;
    register: (api: PluginApi) => void;
  }

  export function definePluginEntry(options: PluginEntryOptions): PluginEntryOptions;
}

declare module "openclaw/plugin-sdk/provider-auth" {
  export interface ProviderApiKeyAuthMethodOptions {
    providerId: string;
    methodId: string;
    label: string;
    hint?: string;
    optionKey: string;
    flagName: `--${string}`;
    envVar: string;
    promptMessage: string;
    defaultModel?: string;
    noteTitle?: string;
    noteMessage?: string;
    applyConfig?: (cfg: Record<string, unknown>) => Record<string, unknown>;
  }

  export function createProviderApiKeyAuthMethod(
    options: ProviderApiKeyAuthMethodOptions,
  ): Record<string, unknown>;
}
