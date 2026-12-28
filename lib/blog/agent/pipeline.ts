import { randomUUID } from "node:crypto";
import type { AgentConfig, AgentEnv } from "./config";
import { resolveAgentConfig } from "./config";
import { createGenerator } from "./generate";
import { createImageService, type ImageService } from "./images";
import { createLlmClient, LlmConfigError, type LlmClient } from "./llm";
import { createMockServices } from "./mock";
import { createResearchService, type ResearchResult } from "./research";
import type { GeneratedArticle } from "./schema";
import { slugifyTitle } from "./schema";
import {
  acquireAgentLock,
  appendRun,
  findExistingPostTitles,
  findPostBySlotKey,
  getCategories,
  getUsedImages,
  hasCompletedSlotRun,
  resolveBlogPaths,
  savePost,
  slugExists,
  writePublicBlogBuffer,
  type BlogPaths,
} from "../store";
import {
  blockPlainText,
  findDash,
  formatBlogDate,
  readingTimeMinutes,
  sanitizeText,
  slugify,
  stripDashesFromDeep,
} from "../format";
import type {
  AgentRunRecord,
  BlogCategory,
  BlogImage,
  BlogImageRecord,
  BlogPost,
  BlogSource,
  DraftBlock,
  InlineImageBlock,
  PostBlock,
} from "../types";

export type BlogResearchService = {
  collect(input: { existingTitles: string[]; now?: Date }): Promise<ResearchResult>;
};

export type BlogAgentServices = {
  research: BlogResearchService;
  llm: LlmClient;
  images: ImageService;
  model?: string;
  provider?: string;
  mock?: boolean;
};

export type RunBlogAgentOptions = {
  env?: AgentEnv;
  config?: AgentConfig;
  services?: BlogAgentServices;
  paths?: BlogPaths;
  now?: Date;
  force?: boolean;
  slot?: "morning" | "evening";
  mock?: boolean;
  publish?: boolean;
  skipLock?: boolean;
};

export type BlogAgentResult =
  | {
      status: "created";
      slug: string;
      title: string;
      url: string;
      category: string;
      published: boolean;
      slot: "morning" | "evening";
      slotKey: string;
      images: number;
      sources: number;
      model: string;
      provider: string;
      mock: boolean;
      summary: string;
      topic: string;
    }
  | {
      status: "skipped";
      reason: string;
      slot: "morning" | "evening";
      slotKey: string;
      title?: string;
      slug?: string;
    };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function localDateKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function localHour(date: Date, timeZone: string): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  return Number.parseInt(hour, 10) || 0;
}

export function resolveSlot(date: Date, timeZone: string, slot?: "morning" | "evening"): "morning" | "evening" {
  if (slot) return slot;
  return localHour(date, timeZone) < 12 ? "morning" : "evening";
}

export function slotKeyFor(date: Date, timeZone: string, slot: "morning" | "evening"): string {
  return `${localDateKey(date, timeZone)}:${slot}`;
}

function hostOf(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function selectCategory(
  article: Pick<GeneratedArticle, "title" | "excerpt" | "quickAnswer" | "blocks" | "categorySlug">,
  categories: BlogCategory[],
): BlogCategory {
  const fallback = categories[0] || {
    slug: "beginners",
    name: "Beginners",
    description: "Start your 10m air rifle and air pistol journey with Trisea Club.",
  };
  if (!categories.length) return fallback;
  const explicit = categories.find((category) => category.slug === article.categorySlug);
  if (explicit) return explicit;

  const text = `${article.title} ${article.excerpt} ${article.quickAnswer} ${article.blocks
    .map((block) => blockPlainText(block))
    .join(" ")}`.toLowerCase();
  const rules: Array<{ slug: string; words: string[] }> = [
    { slug: "juniors", words: ["junior", "parent", "child", "kids", "school", "youth", "under-"] },
    { slug: "competition", words: ["competition", "match", "tournament", "final", "qualification", "championship", "scorecard"] },
    { slug: "gear", words: ["equipment", "gear", "pellet", "jacket", "sling", "trousers", "boots", "sight", "rifle", "pistol"] },
    { slug: "training", words: ["training", "practice", "drill", "routine", "trigger", "breath", "stance", "hold", "dry"] },
    { slug: "beginners", words: ["beginner", "start", "first", "basics", "choose", "introduction"] },
  ];
  let best: { category: BlogCategory; score: number } | null = null;
  for (const rule of rules) {
    const category = categories.find((item) => item.slug === rule.slug);
    if (!category) continue;
    const score = rule.words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { category, score };
  }
  return best?.category || fallback;
}

export function insertInlineImageBlock(
  blocks: DraftBlock[],
  imageIndex: number,
  caption?: string,
): DraftBlock[] {
  const imageBlock: InlineImageBlock = { type: "image", imageIndex, caption };
  const ctaIndex = blocks.findIndex((block) => block.type === "ctaBanner");
  const end = ctaIndex === -1 ? blocks.length : ctaIndex;
  const midpoint = Math.max(2, Math.floor(end * 0.48));
  let insertAt = -1;
  for (let i = midpoint; i < end; i++) {
    const block = blocks[i];
    if (block.type === "heading" && (block.level ?? 2) === 2 && i >= 2) {
      insertAt = i;
      break;
    }
  }
  if (insertAt === -1) insertAt = Math.max(2, end);
  const output = [...blocks];
  output.splice(insertAt, 0, imageBlock);
  return output;
}

async function uniquePostSlug(desired: string, paths: BlogPaths): Promise<string> {
  const base = slugifyTitle(desired || "article");
  let candidate = base;
  for (let n = 2; n <= 60; n++) {
    if (!(await slugExists(candidate, paths))) return candidate;
    const suffix = `-${n}`;
    candidate = `${base.slice(0, Math.max(1, 70 - suffix.length)).replace(/-+$/g, "")}${suffix}`;
  }
  return `${base.slice(0, 55)}-${Date.now().toString(36)}`;
}

function imageRecord(
  image: BlogImage,
  sourced: { directUrl: string; contentHash: string },
  postSlug: string,
  role: "hero" | "inline",
  now: Date,
): BlogImageRecord {
  return {
    ...image,
    directUrl: sourced.directUrl,
    contentHash: sourced.contentHash,
    postSlug,
    role,
    addedAt: now.toISOString(),
  };
}

function createProductionServices(config: AgentConfig): BlogAgentServices {
  return {
    llm: createLlmClient(config),
    research: createResearchService(config),
    images: createImageService(config),
    model: config.model,
    provider: config.providerId,
    mock: false,
  };
}

export async function runBlogAgent(options: RunBlogAgentOptions = {}): Promise<BlogAgentResult> {
  const env = options.env ?? process.env;
  const config = options.config ?? resolveAgentConfig(env);
  const paths = options.paths ?? resolveBlogPaths();
  const now = options.now ?? new Date();
  const slot = resolveSlot(now, config.timezone, options.slot);
  const slotKey = slotKeyFor(now, config.timezone, slot);
  const startedAt = now.toISOString();
  const mock = options.mock === true;
  const publish = options.publish ?? config.autoPublish;

  // One post per scheduled slot unless force is requested.
  if (!options.force) {
    const existingPost = await findPostBySlotKey(slotKey, paths);
    if (existingPost) {
      return {
        status: "skipped",
        reason: "already-created-this-slot",
        slot,
        slotKey,
        title: existingPost.title,
        slug: existingPost.slug,
      };
    }
    if (await hasCompletedSlotRun(slotKey, paths)) {
      return { status: "skipped", reason: "slot-already-fulfilled", slot, slotKey };
    }
  }

  let releaseLock: (() => Promise<void>) | null = null;
  if (!options.skipLock) {
    const lock = await acquireAgentLock(paths);
    if (!lock.acquired) {
      return { status: "skipped", reason: "another-run-in-progress", slot, slotKey };
    }
    releaseLock = lock.release;
  }

  const model = options.services?.model || (mock ? "mock-model" : config.model);
  const provider = options.services?.provider || (mock ? "mock" : config.providerId);
  const runBase = {
    id: randomUUID(),
    startedAt,
    slot,
    slotKey,
    model,
    provider,
    mock,
  };

  try {
    const services: BlogAgentServices =
      options.services ??
      (mock ? createMockServices() : createProductionServices(config));
    const categories = await getCategories(paths);
    const existingTitles = await findExistingPostTitles(40, paths);
    const usedImages = await getUsedImages(paths);
    const usedUrls = new Set<string>();
    const usedHashes = new Set<string>();
    for (const record of usedImages) {
      if (record.sourceUrl) usedUrls.add(record.sourceUrl);
      if (record.directUrl) usedUrls.add(record.directUrl);
      if (record.contentHash) usedHashes.add(record.contentHash);
    }

    const research = await services.research.collect({ existingTitles, now });
    const generator = createGenerator({ llm: services.llm, retries: 1 });
    const today = formatBlogDate(now.toISOString());
    const promptCategories = categories.map((category) => ({ slug: category.slug, name: category.name }));
    const planned = await generator.plan({
      research,
      existingTitles,
      categories: promptCategories,
      today,
      config,
    });
    const article = await generator.write({
      research,
      existingTitles,
      categories: promptCategories,
      today,
      config,
      plan: planned.plan,
      sources: planned.sources,
    });

    // Strip dashes again after generation so every stored string is dash free.
    const cleanArticle = stripDashesFromDeep(article);
    const dashHit = findDash(cleanArticle);
    if (dashHit) throw new Error(`Generated article still contains a dash at ${dashHit}`);

    const category = selectCategory(cleanArticle, categories);
    const slug = await uniquePostSlug(cleanArticle.slug || cleanArticle.title, paths);

    const heroQuery = sanitizeText(
      cleanArticle.heroImageQuery || planned.plan.imageQueries[0] || cleanArticle.title,
    );
    const heroAlt = sanitizeText(
      cleanArticle.heroImageAlt || `${heroQuery} at Trisea Club`,
    ).slice(0, 180);
    const heroSourced = await services.images.findImage({
      query: heroQuery,
      alt: heroAlt,
      width: 1600,
      height: 1000,
      excludeUrls: Array.from(usedUrls),
      excludeHashes: Array.from(usedHashes),
    });
    if (!heroSourced) {
      throw new Error(`No licensed hero image found for query: ${heroQuery}`);
    }
    usedUrls.add(heroSourced.sourceUrl);
    usedUrls.add(heroSourced.directUrl);
    usedHashes.add(heroSourced.contentHash);

    const heroSrc = await writePublicBlogBuffer(`${slug}/hero.jpg`, heroSourced.buffer, paths);
    const heroImage: BlogImage = {
      src: heroSrc,
      alt: heroAlt,
      credit: sanitizeText(heroSourced.credit),
      creditUrl: heroSourced.creditUrl,
      license: heroSourced.license,
      licenseUrl: heroSourced.licenseUrl,
      sourceUrl: heroSourced.sourceUrl,
      width: heroSourced.width,
      height: heroSourced.height,
    };
    const imageRecords: BlogImageRecord[] = [imageRecord(heroImage, heroSourced, slug, "hero", now)];

    const inlineImages: BlogImage[] = [];
    let blocks: PostBlock[] = [...cleanArticle.blocks];
    const inlineSlots = Math.min(1, Math.max(0, config.inlineImages));
    for (let n = 0; n < inlineSlots; n++) {
      const inlineQuery = sanitizeText(
        cleanArticle.inlineImageQuery || planned.plan.imageQueries[n + 1] || planned.plan.imageQueries[0] || heroQuery,
      );
      const inlineAlt = sanitizeText(
        cleanArticle.inlineImageAlt || `${inlineQuery} at Trisea Club`,
      ).slice(0, 180);
      const inlineCaption = sanitizeText(cleanArticle.inlineImageCaption || inlineQuery);
      const sourced = await services.images.findImage({
        query: inlineQuery,
        alt: inlineAlt,
        caption: inlineCaption,
        width: 1200,
        height: 800,
        excludeUrls: Array.from(usedUrls),
        excludeHashes: Array.from(usedHashes),
      });
      if (!sourced) continue;
      usedUrls.add(sourced.sourceUrl);
      usedUrls.add(sourced.directUrl);
      usedHashes.add(sourced.contentHash);
      const src = await writePublicBlogBuffer(`${slug}/inline-${n + 1}.jpg`, sourced.buffer, paths);
      const inlineImage: BlogImage = {
        src,
        alt: inlineAlt,
        caption: inlineCaption,
        credit: sanitizeText(sourced.credit),
        creditUrl: sourced.creditUrl,
        license: sourced.license,
        licenseUrl: sourced.licenseUrl,
        sourceUrl: sourced.sourceUrl,
        width: sourced.width,
        height: sourced.height,
      };
      inlineImages.push(inlineImage);
      imageRecords.push(imageRecord(inlineImage, sourced, slug, "inline", now));
      blocks = insertInlineImageBlock(blocks, n, inlineCaption);
    }

    const sourceMap = new Map<string, BlogSource>();
    const signalByUrl = new Map(research.signals.map((signal) => [signal.url, signal]));
    for (const url of cleanArticle.sourceUrls) {
      const signal = signalByUrl.get(url);
      sourceMap.set(url, {
        title: sanitizeText(signal?.title || hostOf(url) || "Reference"),
        url,
        publisher: sanitizeText(signal?.source || hostOf(url) || "Reference"),
      });
    }
    for (const signal of planned.sources) {
      if (sourceMap.size >= 5) break;
      if (!sourceMap.has(signal.url)) {
        sourceMap.set(signal.url, {
          title: sanitizeText(signal.title),
          url: signal.url,
          publisher: sanitizeText(signal.source || hostOf(signal.url) || "Reference"),
        });
      }
    }
    const sources = Array.from(sourceMap.values()).slice(0, 5);

    const publishedAt = now.toISOString();
    const post: BlogPost = stripDashesFromDeep({
      slug,
      title: sanitizeText(cleanArticle.title),
      excerpt: sanitizeText(cleanArticle.excerpt),
      quickAnswer: sanitizeText(cleanArticle.quickAnswer),
      keyTakeaways: cleanArticle.keyTakeaways.map((item) => sanitizeText(item)),
      category: category.slug,
      author: config.authorSlug,
      publishedAt,
      readTimeMinutes: readingTimeMinutes(blocks, `${cleanArticle.excerpt} ${cleanArticle.quickAnswer}`),
      heroImage,
      inlineImages,
      blocks,
      sources,
      seo: {
        title: sanitizeText(cleanArticle.seoTitle || cleanArticle.title).slice(0, 70),
        description: sanitizeText(cleanArticle.seoDescription || cleanArticle.excerpt).slice(0, 160),
      },
      status: publish ? "published" : "draft",
      aiGenerated: true,
      slotKey,
      model,
      createdAt: publishedAt,
    });

    const storedDash = findDash(post);
    if (storedDash) throw new Error(`Refusing to store post with a dash at ${storedDash}`);

    await savePost(post, imageRecords, paths);
    const summary = `${publish ? "Published" : "Saved draft"} "${post.title}" with ${imageRecords.length} image${imageRecords.length === 1 ? "" : "s"} and ${sources.length} source${sources.length === 1 ? "" : "s"}.`;
    const run: AgentRunRecord = {
      ...runBase,
      status: "success",
      finishedAt: new Date().toISOString(),
      topic: sanitizeText(planned.plan.topic),
      title: post.title,
      slug: post.slug,
      summary,
      images: imageRecords.length,
      sources: sources.length,
    };
    await appendRun(run, paths);

    return {
      status: "created",
      slug: post.slug,
      title: post.title,
      url: `/blog/${post.slug}`,
      category: post.category,
      published: publish,
      slot,
      slotKey,
      images: imageRecords.length,
      sources: sources.length,
      model,
      provider,
      mock,
      topic: sanitizeText(planned.plan.topic),
      summary,
    };
  } catch (error) {
    const message = sanitizeText(errorMessage(error));
    const failed: AgentRunRecord = {
      ...runBase,
      status: "failed",
      finishedAt: new Date().toISOString(),
      error: message.slice(0, 700),
      summary: "Agent run failed.",
    };
    try {
      await appendRun(failed, paths);
    } catch {
      // Never mask the original failure with a logging failure.
    }
    throw error instanceof LlmConfigError ? error : new Error(message);
  } finally {
    if (releaseLock) await releaseLock();
  }
}

export { LlmConfigError };
