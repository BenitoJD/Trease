import { z } from "zod";
import { countWordsInBlocks, sanitizeText, slugify, stripDashesFromDeep } from "../format";
import type { DraftBlock, TextBlock } from "../types";

export type TopicPlan = {
  topic: string;
  angle: string;
  whyNow: string;
  keywords: string[];
  imageQueries: string[];
  sourceUrls: string[];
};

export type GeneratedArticle = {
  title: string;
  slug?: string;
  excerpt: string;
  quickAnswer: string;
  keyTakeaways: string[];
  categorySlug?: string;
  heroImageQuery?: string;
  heroImageAlt?: string;
  inlineImageQuery?: string;
  inlineImageAlt?: string;
  inlineImageCaption?: string;
  seoTitle?: string;
  seoDescription?: string;
  blocks: TextBlock[];
  sourceUrls: string[];
};

/** Extracts the first JSON object from a model reply (handles fences and stray prose). */
export function parseJsonObject(raw: string): unknown {
  const trimmed = raw.replace(/^\uFEFF/, "").trim();
  const candidates: string[] = [];
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1].trim());
  candidates.push(trimmed);
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(trimmed.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // try next candidate
    }
  }
  throw new Error(`Model reply is not valid JSON: ${trimmed.slice(0, 180)}`);
}

const shortText = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

const paragraphBlockSchema = z.object({
  type: z.literal("paragraph"),
  text: z.string().trim().min(1).max(6000),
});

const headingBlockSchema = z.object({
  type: z.literal("heading"),
  text: shortText(200),
  level: z.union([z.literal(2), z.literal(3)]).optional().default(2),
});

const listBlockSchema = z.object({
  type: z.literal("list"),
  style: z.enum(["bullet", "number"]).optional().default("bullet"),
  items: z.array(shortText(600)).min(2).max(12),
});

const calloutBlockSchema = z.object({
  type: z.literal("callout"),
  tone: z.enum(["note", "tip", "warning"]).optional().default("note"),
  heading: optionalText(160),
  body: z.string().trim().min(1).max(2000),
});

const quoteBlockSchema = z.object({
  type: z.literal("quote"),
  quote: z.string().trim().min(1).max(800),
  attribution: optionalText(120),
  role: optionalText(120),
});

const ctaBannerBlockSchema = z.object({
  type: z.literal("ctaBanner"),
  heading: shortText(160),
  body: optionalText(600),
  buttonLabel: shortText(60),
  buttonHref: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine((value) => value.startsWith("/") || /^https?:\/\//i.test(value), {
      message: "buttonHref must be a root-relative path or an http(s) URL",
    }),
});

const textBlockSchema = z.union([
  paragraphBlockSchema,
  headingBlockSchema,
  listBlockSchema,
  calloutBlockSchema,
  quoteBlockSchema,
  ctaBannerBlockSchema,
]);

export const topicPlanSchema = z.object({
  topic: z.string().trim().min(8).max(200),
  angle: z.string().trim().min(10).max(1200),
  whyNow: optionalText(1200).default(""),
  keywords: z.array(shortText(120)).min(2).max(10).default([]),
  imageQueries: z.array(shortText(120)).min(1).max(6).default([]),
  sourceUrls: z.array(z.string().trim().max(2000)).max(8).default([]),
});

export const generatedArticleSchema = z.object({
  title: z.string().trim().min(10).max(160),
  slug: optionalText(90),
  excerpt: z.string().trim().min(40).max(320),
  quickAnswer: z.string().trim().min(40).max(600),
  keyTakeaways: z.array(shortText(260)).min(3).max(5),
  categorySlug: optionalText(60),
  heroImageQuery: optionalText(120),
  heroImageAlt: optionalText(160),
  inlineImageQuery: optionalText(120),
  inlineImageAlt: optionalText(160),
  inlineImageCaption: optionalText(160),
  seoTitle: optionalText(75),
  seoDescription: z.string().trim().min(70).max(165),
  blocks: z.array(textBlockSchema).min(6).max(40),
  sourceUrls: z.array(z.string().trim().max(2000)).max(8).default([]),
});

export function slugifyTitle(value: string): string {
  return slugify(value, 70);
}

function sanitizeObject<T>(value: T): T {
  return stripDashesFromDeep(value);
}

export function parseTopicPlan(raw: string): TopicPlan {
  const parsed = sanitizeObject(parseJsonObject(raw));
  return topicPlanSchema.parse(parsed) as TopicPlan;
}

export function parseGeneratedArticle(raw: string): GeneratedArticle {
  const parsed = sanitizeObject(parseJsonObject(raw));
  const validated = generatedArticleSchema.parse(parsed) as GeneratedArticle;
  return {
    ...validated,
    title: sanitizeText(validated.title),
    slug: validated.slug ? slugify(validated.slug) : undefined,
    blocks: validated.blocks.map((block) => sanitizeBlock(block)),
  };
}

function sanitizeBlock(block: TextBlock): TextBlock {
  switch (block.type) {
    case "paragraph":
      return { type: "paragraph", text: sanitizeText(block.text) };
    case "heading":
      return { type: "heading", level: block.level ?? 2, text: sanitizeText(block.text) };
    case "list":
      return {
        type: "list",
        style: block.style ?? "bullet",
        items: block.items.map((item) => sanitizeText(item)),
      };
    case "callout":
      return {
        type: "callout",
        tone: block.tone ?? "note",
        heading: block.heading ? sanitizeText(block.heading) : undefined,
        body: sanitizeText(block.body),
      };
    case "quote":
      return {
        type: "quote",
        quote: sanitizeText(block.quote),
        attribution: block.attribution ? sanitizeText(block.attribution) : undefined,
        role: block.role ? sanitizeText(block.role) : undefined,
      };
    case "ctaBanner":
      return {
        type: "ctaBanner",
        heading: sanitizeText(block.heading),
        body: block.body ? sanitizeText(block.body) : undefined,
        buttonLabel: sanitizeText(block.buttonLabel),
        buttonHref: block.buttonHref,
      };
  }
}

export type ArticleQuality = {
  wordCount: number;
  headingCount: number;
  hasList: boolean;
  hasCallout: boolean;
  hasCta: boolean;
};

export function inspectArticle(blocks: ReadonlyArray<DraftBlock>): ArticleQuality {
  const textBlocks = blocks.filter((block): block is TextBlock => block.type !== "image");
  return {
    wordCount: countWordsInBlocks(textBlocks),
    headingCount: textBlocks.filter((block) => block.type === "heading" && (block.level ?? 2) === 2).length,
    hasList: textBlocks.some((block) => block.type === "list"),
    hasCallout: textBlocks.some((block) => block.type === "callout"),
    hasCta: textBlocks.some((block) => block.type === "ctaBanner"),
  };
}

export function assertArticleQuality(blocks: ReadonlyArray<DraftBlock>): void {
  const quality = inspectArticle(blocks);
  const problems: string[] = [];
  if (quality.wordCount < 820) problems.push(`only ${quality.wordCount} words`);
  if (quality.wordCount > 1900) problems.push(`${quality.wordCount} words is too long`);
  if (quality.headingCount < 3) problems.push("needs at least three H2 sections");
  if (!quality.hasList) problems.push("missing a list block");
  if (!quality.hasCallout) problems.push("missing a callout block");
  if (!quality.hasCta) problems.push("missing a CTA banner");
  if (problems.length) {
    throw new Error(`Article failed editorial checks: ${problems.join("; ")}`);
  }
}
