import type { AgentConfig } from "./config";
import type { LlmClient } from "./llm";
import {
  buildArticlePrompt,
  buildPlanPrompt,
  buildRetryPrompt,
  BLOG_AGENT_SYSTEM_PROMPT,
  type PromptCategory,
} from "./prompts";
import type { ResearchArticle, ResearchResult, TrendSignal } from "./research";
import {
  assertArticleQuality,
  parseGeneratedArticle,
  parseTopicPlan,
  type GeneratedArticle,
  type TopicPlan,
} from "./schema";
import { sanitizeText } from "../format";

export type GenerateInput = {
  research: ResearchResult;
  existingTitles: string[];
  categories: PromptCategory[];
  today: string;
  config?: AgentConfig;
};

export type GenerateDeps = {
  llm: LlmClient;
  retries?: number;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function resolveSources(plan: TopicPlan, signals: TrendSignal[]): TrendSignal[] {
  const byUrl = new Map(signals.map((signal) => [signal.url, signal]));
  const picked: TrendSignal[] = [];
  for (const url of plan.sourceUrls) {
    const signal = byUrl.get(url);
    if (signal && !picked.some((item) => item.url === signal.url)) picked.push(signal);
  }
  for (const signal of signals) {
    if (picked.length >= 5) break;
    if (!picked.some((item) => item.url === signal.url)) picked.push(signal);
  }
  return picked.slice(0, 5);
}

export function createGenerator(deps: GenerateDeps) {
  const retries = Math.max(0, deps.retries ?? 1);

  async function plan(input: GenerateInput): Promise<{ plan: TopicPlan; sources: TrendSignal[] }> {
    const user = buildPlanPrompt({
      signals: input.research.signals,
      existingTitles: input.existingTitles,
      categories: input.categories,
      today: input.today,
    });
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const prompt = attempt === 0 ? user : `${user}\n\nCORRECTION: your previous reply was invalid (${errorMessage(lastError)}). Return a fresh valid JSON object only. No em dashes or en dashes.`;
        const raw = await deps.llm.generate({
          step: "plan",
          system: BLOG_AGENT_SYSTEM_PROMPT,
          user: prompt,
          temperature: 0.55,
        });
        const parsed = parseTopicPlan(raw);
        const allowed = new Set(input.research.signals.map((signal) => signal.url));
        const planRecord: TopicPlan = {
          ...parsed,
          topic: sanitizeText(parsed.topic),
          angle: sanitizeText(parsed.angle),
          whyNow: sanitizeText(parsed.whyNow || ""),
          keywords: parsed.keywords.map((keyword) => sanitizeText(keyword)),
          imageQueries: parsed.imageQueries.map((query) => sanitizeText(query)),
          sourceUrls: parsed.sourceUrls.filter((url) => allowed.has(url)),
        };
        if (!planRecord.sourceUrls.length) {
          planRecord.sourceUrls = input.research.signals.slice(0, 3).map((signal) => signal.url);
        }
        return { plan: planRecord, sources: resolveSources(planRecord, input.research.signals) };
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(`Could not plan a valid topic: ${errorMessage(lastError)}`);
  }

  async function write(input: GenerateInput & { plan: TopicPlan; sources: TrendSignal[] }): Promise<GeneratedArticle> {
    const basePrompt = buildArticlePrompt({
      plan: input.plan,
      today: input.today,
      sources: input.sources,
      articles: input.research.articles as ResearchArticle[],
      categories: input.categories,
    });
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= retries + 1; attempt++) {
      try {
        const user = attempt === 0 ? basePrompt : buildRetryPrompt(basePrompt, errorMessage(lastError));
        const raw = await deps.llm.generate({
          step: "write",
          system: BLOG_AGENT_SYSTEM_PROMPT,
          user,
          temperature: 0.6,
        });
        const article = parseGeneratedArticle(raw);
        assertArticleQuality(article.blocks);
        return article;
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(`Could not write a valid article: ${errorMessage(lastError)}`);
  }

  return { plan, write };
}
