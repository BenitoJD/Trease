import { randomUUID } from "node:crypto";
import type { AgentConfig } from "./config";

export type LlmRequest = {
  step: "plan" | "write";
  system: string;
  user: string;
  temperature?: number;
};

export type LlmClient = {
  generate(request: LlmRequest): Promise<string>;
  model: string;
  provider: string;
};

export class LlmConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmConfigError";
  }
}

type ChatResponse = {
  choices?: Array<{
    message?: { content?: string | Array<{ type?: string; text?: string }> };
  }>;
  error?: { message?: string };
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function contentOf(response: ChatResponse): string {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type CreateLlmClientOptions = {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retryDelayMs?: number;
  sessionId?: string;
};

/**
 * OpenAI-compatible Chat Completions client used by the blog content agent.
 * Works with Command Code, OpenCode Go and any OpenAI-compatible endpoint.
 */
export function createLlmClient(config: AgentConfig, options: CreateLlmClientOptions = {}): LlmClient {
  if (!config.apiKey) {
    throw new LlmConfigError(
      "No LLM API key configured. Add BLOG_AGENT_LLM_API_KEY as a repository secret or local environment variable, then run the agent again.",
    );
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 120_000;
  const retryDelayMs = options.retryDelayMs ?? 1_500;
  const sessionId = options.sessionId ?? randomUUID();
  let preferJsonMode = true;

  return {
    model: config.model,
    provider: config.providerId,
    async generate(request: LlmRequest): Promise<string> {
      const url = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
      let lastError: unknown = null;

      for (let attempt = 1; attempt <= 3; attempt++) {
        const headers: Record<string, string> = {
          authorization: `Bearer ${config.apiKey}`,
          "content-type": "application/json",
          "user-agent": "TriseaBlogAgent/1.0 (+https://trisea.club)",
        };
        if (config.sessionHeader === "CommandCode-Session-Id") {
          headers["CommandCode-Session-Id"] = sessionId;
        } else if (config.sessionHeader === "x-opencode-session") {
          headers["x-opencode-session"] = randomUUID();
        }

        const body: Record<string, unknown> = {
          model: config.model,
          messages: [
            { role: "system", content: request.system },
            { role: "user", content: request.user },
          ],
          temperature: request.temperature ?? 0.55,
        };
        if (preferJsonMode) body.response_format = { type: "json_object" };

        try {
          const response = await fetchImpl(url, {
            method: "POST",
            headers,
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(timeoutMs),
          });

          if (!response.ok) {
            const text = await response.text().catch(() => "");
            // Some OpenAI-compatible providers reject response_format. Retry without it.
            if (response.status === 400 && preferJsonMode && /response_format|json_object|json mode/i.test(text)) {
              preferJsonMode = false;
              attempt -= 1;
              continue;
            }
            const retryable = response.status === 408 || response.status === 409 || response.status === 429 || response.status >= 500;
            const err = new Error(`LLM request failed with HTTP ${response.status}: ${text.slice(0, 300)}`);
            if (!retryable || attempt === 3) throw err;
            lastError = err;
          } else {
            const parsed = (await response.json()) as ChatResponse;
            const content = contentOf(parsed);
            if (!content.trim()) {
              lastError = new Error(parsed.error?.message || "LLM returned an empty response");
              if (attempt === 3) throw lastError;
            } else {
              return content;
            }
          }
        } catch (error) {
          lastError = error;
          if (attempt === 3) break;
        }

        await sleep(retryDelayMs * attempt);
      }

      throw lastError instanceof Error ? lastError : new Error(errorMessage(lastError));
    },
  };
}
