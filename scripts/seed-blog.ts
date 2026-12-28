import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { resolveAgentConfig } from "../lib/blog/agent/config";
import {
  downloadImageBuffer,
  hashImageBytes,
  IMAGE_USER_AGENT,
  normalizeLicense,
  processImageForBlog,
  type ImageService,
  type SourcedImage,
} from "../lib/blog/agent/images";
import type { LlmClient, LlmRequest } from "../lib/blog/agent/llm";
import { runBlogAgent, type BlogAgentServices } from "../lib/blog/agent/pipeline";
import type { ResearchResult } from "../lib/blog/agent/research";
import { SEED_ARTICLES, type SeedArticle } from "../lib/blog/seeds";
import { resolveBlogPaths, slugExists } from "../lib/blog/store";

const SEED_DATES = [
  "2026-12-22T03:30:00.000Z",
  "2026-12-23T03:30:00.000Z",
  "2026-12-24T03:30:00.000Z",
  "2026-12-26T03:30:00.000Z",
  "2026-12-27T03:30:00.000Z",
  "2026-12-28T03:30:00.000Z",
];

function researchFor(seed: SeedArticle): BlogAgentServices["research"] {
  const result: ResearchResult = {
    signals: seed.sources.map((source) => ({
      title: source.title,
      url: source.url,
      source: source.publisher,
      snippet: source.title,
      kind: "feed" as const,
    })),
    articles: [],
  };
  return {
    async collect() {
      return result;
    },
  };
}

function llmFor(seed: SeedArticle): LlmClient {
  return {
    model: "trisea-seed-editorial",
    provider: "library",
    async generate(request: LlmRequest): Promise<string> {
      if (request.step === "plan") {
        return JSON.stringify({
          topic: seed.title,
          angle: seed.excerpt,
          whyNow: "Evergreen guidance for new Indian shooters and parents joining a 10m air rifle and air pistol club.",
          keywords: seed.seoTitle
            .split(/\s+/)
            .filter((word) => word.length > 3)
            .slice(0, 6),
          imageQueries: [seed.inlineQuery],
          sourceUrls: seed.sources.map((source) => source.url),
        });
      }
      return JSON.stringify({
        title: seed.title,
        slug: seed.slug,
        excerpt: seed.excerpt,
        quickAnswer: seed.quickAnswer,
        keyTakeaways: seed.keyTakeaways,
        categorySlug: seed.categorySlug,
        heroImageQuery: seed.hero.alt,
        heroImageAlt: seed.hero.alt,
        inlineImageQuery: seed.inlineQuery,
        inlineImageAlt: seed.inlineAlt,
        inlineImageCaption: seed.inlineCaption,
        seoTitle: seed.seoTitle,
        seoDescription: seed.seoDescription,
        blocks: seed.blocks,
        sourceUrls: seed.sources.map((source) => source.url),
      });
    },
  };
}

async function localHeroImage(
  seed: SeedArticle,
  input: { alt: string; caption?: string; query: string; width?: number; height?: number },
): Promise<SourcedImage> {
  const sourcePath = path.join(process.cwd(), "public", "media", seed.hero.file);
  const raw = await fs.readFile(sourcePath);
  const meta = await sharp(raw).metadata();
  const processed = await processImageForBlog(
    raw,
    input.width ?? 1600,
    input.height ?? 1000,
    "top",
  );
  return {
    buffer: processed.buffer,
    contentType: "image/jpeg",
    alt: input.alt,
    caption: input.caption || seed.hero.alt,
    credit: seed.hero.credit,
    creditUrl: seed.hero.creditUrl || seed.hero.sourceUrl,
    license: seed.hero.license,
    licenseUrl: seed.hero.licenseUrl,
    sourceUrl: seed.hero.sourceUrl,
    directUrl: `https://trisea.club/media/${seed.hero.file}`,
    contentHash: hashImageBytes(processed.buffer),
    width: processed.width,
    height: processed.height,
    query: input.query,
    provider: "library",
    original: { width: meta.width || 1600, height: meta.height || 1000 },
  };
}

type WikimediaInfo = {
  thumburl?: string;
  url?: string;
  descriptionurl?: string;
  width?: number;
  height?: number;
  extmetadata?: Record<string, { value?: string }>;
};

function plain(value: string | undefined): string {
  return (value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function wikimediaInlineImage(
  seed: SeedArticle,
  input: { alt: string; caption?: string; query: string; width?: number; height?: number },
  maxBytes: number,
): Promise<SourcedImage> {
  const params = new URLSearchParams({
    action: "query",
    titles: seed.inlineFileTitle,
    prop: "imageinfo",
    iiprop: "url|size|extmetadata|mime",
    iiurlwidth: "1600",
    format: "json",
  });
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
    headers: { "user-agent": IMAGE_USER_AGENT, accept: "application/json" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`Wikimedia lookup failed for ${seed.inlineFileTitle}`);
  const payload = (await response.json()) as {
    query?: { pages?: Record<string, { title?: string; imageinfo?: WikimediaInfo[] }> };
  };
  const page = Object.values(payload.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  if (!info) throw new Error(`Wikimedia file not found: ${seed.inlineFileTitle}`);
  const meta = info.extmetadata || {};
  const license = normalizeLicense(meta.LicenseShortName?.value, undefined, meta.LicenseUrl?.value);
  if (!license) {
    throw new Error(`Unsupported Wikimedia license for ${seed.inlineFileTitle}`);
  }
  const directUrl = info.thumburl || info.url || "";
  const downloaded = await downloadImageBuffer(directUrl, {
    maxBytes,
    timeoutMs: 30_000,
  });
  if (!downloaded) throw new Error(`Could not download Wikimedia image: ${seed.inlineFileTitle}`);
  const processed = await processImageForBlog(
    downloaded.buffer,
    input.width ?? 1200,
    input.height ?? 800,
  );
  const sourceUrl = (info.descriptionurl || directUrl).trim();
  return {
    buffer: processed.buffer,
    contentType: "image/jpeg",
    alt: input.alt,
    caption: input.caption || seed.inlineCaption,
    credit: plain(meta.Artist?.value) || "Wikimedia Commons contributor",
    creditUrl: sourceUrl,
    license: license.label,
    licenseUrl: license.url,
    sourceUrl,
    directUrl: downloaded.finalUrl,
    contentHash: hashImageBytes(processed.buffer),
    width: processed.width,
    height: processed.height,
    query: input.query,
    provider: "wikimedia",
    original: { width: Number(info.width || 0), height: Number(info.height || 0) },
  };
}

async function main(): Promise<void> {
  const paths = resolveBlogPaths();
  const env = {
    ...process.env,
    BLOG_AGENT_IMAGE_PROVIDERS: process.env.BLOG_AGENT_IMAGE_PROVIDERS || "wikimedia,openverse",
    BLOG_AGENT_INLINE_IMAGES: process.env.BLOG_AGENT_INLINE_IMAGES || "1",
    BLOG_AGENT_AUTO_PUBLISH: "true",
  };
  const config = resolveAgentConfig(env);

  let created = 0;
  let skipped = 0;

  for (let index = 0; index < SEED_ARTICLES.length; index++) {
    const seed = SEED_ARTICLES[index];
    if (await slugExists(seed.slug, paths)) {
      console.log(`skip   ${seed.slug} (already exists)`);
      skipped += 1;
      continue;
    }

    let heroServed = false;
    const images: ImageService = {
      async findImage(input) {
        if (!heroServed) {
          heroServed = true;
          return localHeroImage(seed, input);
        }
        return wikimediaInlineImage(seed, input, config.maxImageBytes);
      },
    };

    const result = await runBlogAgent({
      env,
      config,
      paths,
      now: new Date(SEED_DATES[index] || new Date().toISOString()),
      slot: "morning",
      force: true,
      publish: true,
      skipLock: true,
      services: {
        research: researchFor(seed),
        llm: llmFor(seed),
        images,
        model: "trisea-seed-editorial",
        provider: "library",
        mock: false,
      },
    });
    if (result.status === "created") {
      created += 1;
      console.log(
        `created ${result.slug} (${result.images} images, ${result.sources} sources, ${result.published ? "published" : "draft"})`,
      );
    } else {
      skipped += 1;
      console.log(`skip   ${seed.slug} (${result.reason})`);
    }
  }

  console.log(`Seed complete: ${created} created, ${skipped} skipped.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
