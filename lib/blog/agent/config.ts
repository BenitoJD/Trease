export type AgentEnv = Record<string, string | undefined>;

export type AgentProviderId = "command-code" | "opencode-go" | "openai-compatible";

export type AgentProviderPreset = {
  id: AgentProviderId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  sessionHeader: string | null;
  docsUrl: string;
  keyUrl: string;
};

export const AGENT_PROVIDERS: readonly AgentProviderPreset[] = [
  {
    id: "command-code",
    label: "Command Code (GOAT / Pro / Max)",
    baseUrl: "https://api.commandcode.ai/provider/v1",
    defaultModel: "deepseek/deepseek-v4.1-flash",
    sessionHeader: "CommandCode-Session-Id",
    docsUrl: "https://commandcode.ai/docs/provider",
    keyUrl: "https://commandcode.ai/settings/keys",
  },
  {
    id: "opencode-go",
    label: "OpenCode Go plan",
    baseUrl: "https://opencode.ai/inference/go/openai/v1",
    defaultModel: "deepseek-v4.1-flash",
    sessionHeader: "x-opencode-session",
    docsUrl: "https://opencode.ai/docs/go/",
    keyUrl: "https://opencode.ai/console",
  },
  {
    id: "openai-compatible",
    label: "OpenAI-compatible endpoint",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    sessionHeader: null,
    docsUrl: "https://platform.openai.com/docs/api-reference/chat",
    keyUrl: "https://platform.openai.com/api-keys",
  },
];

export const DEFAULT_AGENT_PROVIDER: AgentProviderId = "command-code";

export function resolveProvider(id: string | undefined): AgentProviderPreset {
  const match = AGENT_PROVIDERS.find((provider) => provider.id === id?.trim().toLowerCase());
  return match ?? AGENT_PROVIDERS[0];
}

export const DEFAULT_RESEARCH_QUERIES = [
  "10m air rifle shooting India",
  "10m air pistol shooting India",
  "ISSF World Cup rifle pistol India",
  "National Shooting Championship India",
  "junior shooting academy India",
  "Indian shooting team air rifle air pistol",
];

export const DEFAULT_IMAGE_QUERIES = [
  "10m air rifle shooting",
  "air pistol target shooting",
  "shooting range target",
  "paper shooting target",
  "air rifle equipment",
];

export const DEFAULT_IMAGE_LICENSES = ["cc0", "pdm", "by", "by-sa"];

export function parseList(value: string | undefined, fallback: string[]): string[] {
  if (value === undefined) return [...fallback];
  const parsed = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return parsed.length ? parsed : [...fallback];
}

export function isTruthyFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return fallback;
  return !["0", "false", "no", "off", "skip"].includes(normalized);
}

export type AgentConfig = {
  providerId: AgentProviderId;
  provider: AgentProviderPreset;
  apiKey: string;
  baseUrl: string;
  model: string;
  sessionHeader: string | null;
  llmConfigured: boolean;
  imageLicenses: string[];
  imageProviders: string[];
  pexelsApiKey: string;
  researchQueries: string[];
  rssFeeds: string[];
  autoPublish: boolean;
  timezone: string;
  authorSlug: string;
  inlineImages: number;
  maxImageBytes: number;
  researchTimeoutMs: number;
};

export function resolveAgentConfig(env: AgentEnv = process.env): AgentConfig {
  const provider = resolveProvider(env.BLOG_AGENT_PROVIDER);
  const apiKey = (env.BLOG_AGENT_LLM_API_KEY || "").trim();
  const baseUrl = (env.BLOG_AGENT_LLM_BASE_URL || "").trim() || provider.baseUrl;
  const model = (env.BLOG_AGENT_LLM_MODEL || "").trim() || provider.defaultModel;
  const pexelsApiKey = (env.PEXELS_API_KEY || env.BLOG_AGENT_PEXELS_API_KEY || "").trim();
  const configuredProviders = parseList(env.BLOG_AGENT_IMAGE_PROVIDERS, ["openverse", "wikimedia"]).map((item) =>
    item.toLowerCase(),
  );
  const imageProviders = [...new Set([...(pexelsApiKey ? ["pexels"] : []), ...configuredProviders])];
  const inlineImages = Number(env.BLOG_AGENT_INLINE_IMAGES || 1);
  return {
    providerId: provider.id,
    provider,
    apiKey,
    baseUrl,
    model,
    sessionHeader: provider.sessionHeader,
    llmConfigured: Boolean(apiKey),
    imageLicenses: parseList(env.BLOG_AGENT_IMAGE_LICENSES, DEFAULT_IMAGE_LICENSES).map((item) =>
      item.toLowerCase(),
    ),
    imageProviders,
    pexelsApiKey,
    researchQueries: parseList(env.BLOG_AGENT_RESEARCH_QUERIES, DEFAULT_RESEARCH_QUERIES),
    rssFeeds: parseList(env.BLOG_AGENT_RSS_FEEDS, []),
    autoPublish: isTruthyFlag(env.BLOG_AGENT_AUTO_PUBLISH, true),
    timezone: (env.BLOG_AGENT_TIMEZONE || "Asia/Kolkata").trim() || "Asia/Kolkata",
    authorSlug: (env.BLOG_AGENT_AUTHOR_SLUG || "trisea-editorial").trim() || "trisea-editorial",
    inlineImages: Number.isFinite(inlineImages) && inlineImages >= 0 ? Math.min(1, Math.floor(inlineImages)) : 1,
    maxImageBytes: Number(env.BLOG_AGENT_IMAGE_MAX_BYTES || 10_000_000) || 10_000_000,
    researchTimeoutMs: Number(env.BLOG_AGENT_RESEARCH_TIMEOUT_MS || 12_000) || 12_000,
  };
}
