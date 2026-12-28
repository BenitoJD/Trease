import type { DraftBlock } from "./types";

const DASH_PATTERN = /[\u2013\u2014\u2015]/;
const DASH_PATTERN_GLOBAL = /[\u2013\u2014\u2015]/g;

/**
 * Removes em dashes, en dashes and horizontal bars from any user-facing string.
 * Numeric ranges become hyphens, while sentence breaks become commas.
 * Trisea editorial copy never uses em dashes anywhere.
 */
export function sanitizeText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/(\d)\s*[\u2013\u2014\u2015]\s*(\d)/g, "$1-$2")
    .replace(/\s*[\u2014\u2015]\s*/g, ", ")
    .replace(/\s*[\u2013]\s*/g, "-")
    .replace(/,\s*,+/g, ", ")
    .replace(/\s+,/g, ",")
    .replace(/,\s*\./g, ".")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function containsDash(value: string): boolean {
  return DASH_PATTERN.test(value);
}

export function stripDashesFromDeep<T>(value: T): T {
  if (typeof value === "string") return sanitizeText(value) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => stripDashesFromDeep(item)) as unknown as T;
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      output[key] = stripDashesFromDeep(item);
    }
    return output as T;
  }
  return value;
}

export function findDash(value: unknown, path = "$"): string | null {
  if (typeof value === "string") return DASH_PATTERN.test(value) ? path : null;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const hit = findDash(value[i], `${path}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      const hit = findDash(item, `${path}.${key}`);
      if (hit) return hit;
    }
  }
  return null;
}

export function slugify(value: string, maxLength = 72): string {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return slug || "article";
}

export function formatBlogDate(iso: string, options: { short?: boolean } = {}): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(options.short ? "en-IN" : "en-GB", {
    day: "numeric",
    month: options.short ? "short" : "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function blockPlainText(block: DraftBlock): string {
  switch (block.type) {
    case "paragraph":
    case "heading":
      return block.text;
    case "list":
      return block.items.join(" ");
    case "callout":
      return `${block.heading || ""} ${block.body}`.trim();
    case "quote":
      return `${block.quote} ${block.attribution || ""} ${block.role || ""}`.trim();
    case "ctaBanner":
      return `${block.heading} ${block.body || ""} ${block.buttonLabel}`.trim();
    case "image":
      return block.caption || "";
  }
}

type TextLikeBlock = Exclude<DraftBlock, { type: "image" }>;

export function countWordsInBlocks(blocks: ReadonlyArray<TextLikeBlock>): number {
  return blocks
    .map((block) => blockPlainText(block))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function readingTimeMinutes(blocks: ReadonlyArray<DraftBlock>, extraText = ""): number {
  const words =
    blocks.reduce((total, block) => total + blockPlainText(block).split(/\s+/).filter(Boolean).length, 0) +
    extraText.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function stripHtmlTags(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function headingId(text: string, seen?: Map<string, number>): string {
  const base = slugify(text, 64) || "section";
  if (!seen) return base;
  const count = seen.get(base) || 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

export function isDashPattern(value: string): boolean {
  return DASH_PATTERN_GLOBAL.test(value);
}
