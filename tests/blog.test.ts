import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { resolveAgentConfig } from "../lib/blog/agent/config";
import {
  createImageService,
  normalizeLicense,
  parseOpenverseCandidates,
  parsePexelsCandidates,
  parseWikimediaCandidates,
} from "../lib/blog/agent/images";
import { LlmConfigError } from "../lib/blog/agent/llm";
import { createMockImageService } from "../lib/blog/agent/mock";
import { runBlogAgent } from "../lib/blog/agent/pipeline";
import { buildPlanPrompt } from "../lib/blog/agent/prompts";
import {
  isSafeHttpUrl,
  parseRssItems,
  createResearchService,
} from "../lib/blog/agent/research";
import {
  assertArticleQuality,
  inspectArticle,
  parseGeneratedArticle,
  parseJsonObject,
  parseTopicPlan,
  slugifyTitle,
} from "../lib/blog/agent/schema";
import { MOCK_ARTICLE, MOCK_TOPIC_PLAN } from "../lib/blog/agent/mock";
import {
  blockPlainText,
  findDash,
  formatBlogDate,
  headingId,
  readingTimeMinutes,
  sanitizeText,
  slugify,
  stripDashesFromDeep,
} from "../lib/blog/format";
import {
  acquireAgentLock,
  appendRun,
  ensureBlogDirs,
  getPostBySlug,
  getPosts,
  getRelatedPosts,
  getRuns,
  getUsedImages,
  resolveBlogPaths,
  savePost,
  writePublicBlogBuffer,
  type BlogPaths,
} from "../lib/blog/store";
import type { BlogCategory, BlogImageRecord, BlogPost } from "../lib/blog/types";

const DASH_RE = /[\u2013\u2014\u2015]/;

function makePost(overrides: Partial<BlogPost> = {}): BlogPost {
  return {
    slug: "sample-guide",
    title: "A Calm Sample Guide",
    excerpt: "A short excerpt for testing.",
    quickAnswer: "A direct answer for testing.",
    keyTakeaways: ["One", "Two", "Three"],
    category: "training",
    author: "trisea-editorial",
    publishedAt: "2026-12-20T03:30:00.000Z",
    readTimeMinutes: 4,
    heroImage: {
      src: "/blog/sample-guide/hero.jpg",
      alt: "Sample image",
      credit: "Test Photographer",
      license: "CC0",
      width: 1600,
      height: 1000,
    },
    inlineImages: [],
    blocks: [{ type: "paragraph", text: "Sample body copy." }],
    sources: [{ title: "ISSF", url: "https://www.issf-sports.org/" }],
    seo: { title: "Sample Guide", description: "Sample description" },
    status: "published",
    aiGenerated: false,
    createdAt: "2026-12-20T03:30:00.000Z",
    ...overrides,
  };
}

async function tempPaths(): Promise<{ root: string; paths: BlogPaths }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "trisea-blog-test-"));
  const paths = resolveBlogPaths({
    contentDir: path.join(root, "content"),
    publicDir: path.join(root, "public"),
  });
  await ensureBlogDirs(paths);
  return { root, paths };
}

test("format helpers sanitize dashes and build clean slugs", () => {
  const cleaned = sanitizeText("Scores 8\u201310 \u2014 steady hold");
  assert.equal(cleaned, "Scores 8-10, steady hold");
  assert.equal(DASH_RE.test(cleaned), false);
  assert.equal(sanitizeText("A \u2015 B"), "A, B");

  const stripped = stripDashesFromDeep({ title: "One \u2014 two", nested: ["three \u2013 four"] });
  assert.equal(findDash(stripped), null);
  assert.equal(stripped.title, "One, two");
  assert.equal(stripped.nested[0], "three-four");
  assert.equal(findDash({ a: ["ok", "bad \u2014 value"] }), "$.a[1]");

  assert.equal(slugify("10m Air Rifle & Pistol!"), "10m-air-rifle-pistol");
  assert.equal(slugifyTitle("A Calm Practice Routine"), "a-calm-practice-routine");
  assert.equal(slugify("!!!"), "article");

  const seen = new Map<string, number>();
  assert.equal(headingId("Steady Hold", seen), "steady-hold");
  assert.equal(headingId("Steady Hold", seen), "steady-hold-2");
  assert.equal(blockPlainText({ type: "image", imageIndex: 0, caption: "Caption" }), "Caption");
  assert.equal(blockPlainText({ type: "list", style: "bullet", items: ["A", "B"] }), "A B");
  assert.ok(readingTimeMinutes([{ type: "paragraph", text: "word ".repeat(400) }]) >= 2);
  assert.ok(formatBlogDate("2026-12-20T03:30:00.000Z").includes("2026"));
});

test("schema parsing sanitizes model replies and enforces editorial checks", () => {
  const fenced = "```json\n" + JSON.stringify({
    topic: "Calm practice \u2014 every week",
    angle: "A routine for beginners that stays calm and repeatable.",
    whyNow: "New members need a simple start \u2014 now.",
    keywords: ["air rifle", "practice"],
    imageQueries: ["10m air rifle range"],
    sourceUrls: [],
  }) + "\n```";
  const plan = parseTopicPlan(fenced);
  assert.equal(plan.topic, "Calm practice, every week");
  assert.equal(DASH_RE.test(JSON.stringify(plan)), false);

  const rawArticle = JSON.stringify({
    ...MOCK_ARTICLE,
    title: "A Calm Routine \u2014 Tested",
    heroImageAlt: "A calm 10m air rifle shooter on an indoor range",
    inlineImageAlt: "Numbered indoor shooting lanes with electronic targets",
  });
  const article = parseGeneratedArticle(rawArticle);
  assert.equal(article.title, "A Calm Routine, Tested");
  assert.equal(article.heroImageAlt, "A calm 10m air rifle shooter on an indoor range");
  assert.equal(DASH_RE.test(JSON.stringify(article)), false);
  assert.doesNotThrow(() => assertArticleQuality(article.blocks));

  const thin = { ...MOCK_ARTICLE, blocks: MOCK_ARTICLE.blocks.slice(0, 3) };
  assert.throws(() => parseGeneratedArticle(JSON.stringify(thin)));
  assert.throws(() => assertArticleQuality([{ type: "paragraph", text: "Too short." }]));
  const quality = inspectArticle(MOCK_ARTICLE.blocks);
  assert.ok(quality.wordCount >= 820);
  assert.ok(quality.headingCount >= 3);
  assert.ok(quality.hasList && quality.hasCallout && quality.hasCta);
  assert.ok(parseJsonObject('Here is JSON: {"ok":true} Thanks') instanceof Object);
});

test("license normalization accepts open licenses and rejects restricted ones", () => {
  assert.equal(normalizeLicense("CC0")?.code, "cc0");
  assert.equal(normalizeLicense("Public domain")?.code, "pdm");
  assert.equal(normalizeLicense("CC BY-SA 4.0")?.code, "by-sa");
  assert.equal(normalizeLicense("CC BY 2.0")?.code, "by");
  assert.equal(normalizeLicense("CC BY-NC 4.0"), null);
  assert.equal(normalizeLicense("CC BY-ND 4.0"), null);
  assert.equal(normalizeLicense("All rights reserved"), null);
  assert.equal(normalizeLicense(""), null);
});

test("image candidate parsers filter orientation, size, relevance and unwanted scenes", () => {
  const openverse = parseOpenverseCandidates(
    {
      results: [
        {
          title: "10m air rifle athlete aiming on an indoor range",
          url: "https://example.com/good.jpg",
          foreign_landing_url: "https://example.com/photo-good",
          creator: "Good Photographer",
          license: "cc0",
          width: 1600,
          height: 1000,
          filetype: "jpg",
        },
        {
          title: "US Army M9 pistol range training",
          url: "https://example.com/bad.jpg",
          foreign_landing_url: "https://example.com/photo-bad",
          license: "cc0",
          width: 1600,
          height: 1000,
          filetype: "jpg",
        },
        {
          title: "10m air rifle athlete portrait",
          url: "https://example.com/portrait.jpg",
          license: "by",
          width: 900,
          height: 1400,
          filetype: "jpg",
        },
        {
          title: "10m air rifle athlete",
          url: "https://example.com/nc.jpg",
          license: "by-nc",
          width: 1600,
          height: 1000,
        },
      ],
    },
    "10m air rifle athlete aiming",
    ["cc0", "pdm", "by", "by-sa"],
  );
  assert.equal(openverse.length, 1);
  assert.equal(openverse[0].sourceUrl, "https://example.com/photo-good");
  assert.ok(openverse[0].relevance > 0.8);

  const wiki = parseWikimediaCandidates(
    {
      query: {
        pages: {
          "1": {
            title: "File:10m Air Rifle Mixed International 2018 YOG (31).jpg",
            imageinfo: [
              {
                url: "https://upload.wikimedia.org/example.jpg",
                thumburl: "https://upload.wikimedia.org/thumb.jpg",
                descriptionurl: "https://commons.wikimedia.org/wiki/File:Example.jpg",
                mime: "image/jpeg",
                width: 6016,
                height: 4000,
                extmetadata: {
                  LicenseShortName: { value: "CC BY-SA 4.0" },
                  Artist: { value: "<a href=\"#\">BugWarp</a>" },
                },
              },
            ],
          },
          "2": {
            title: "File:Military rifle range.jpg",
            imageinfo: [
              {
                url: "https://upload.wikimedia.org/bad.jpg",
                mime: "image/jpeg",
                width: 1600,
                height: 1000,
                extmetadata: { LicenseShortName: { value: "CC0" } },
              },
            ],
          },
        },
      },
    },
    "10m air rifle mixed international 2018 yog 31",
    ["cc0", "pdm", "by", "by-sa"],
  );
  assert.equal(wiki.length, 1);
  assert.equal(wiki[0].credit, "BugWarp");
  assert.equal(wiki[0].relevance, 1);

  const pexels = parsePexelsCandidates(
    {
      photos: [
        {
          id: 1,
          width: 1600,
          height: 1000,
          url: "https://www.pexels.com/photo/1",
          photographer: "Test Photos",
          alt: "Air rifle shooter practicing on an indoor range",
          src: { large2x: "https://images.example.com/1.jpg" },
        },
      ],
    },
    "air rifle shooter indoor range",
  );
  assert.equal(pexels.length, 1);
  assert.equal(pexels[0].license.code, "pexels");
});

test("image service downloads the best licensed photo and dedupes by URL and hash", async () => {
  const jpeg = await sharp({
    create: { width: 640, height: 420, channels: 3, background: { r: 40, g: 70, b: 45 } },
  })
    .jpeg()
    .toBuffer();
  const results = [
    {
      title: "US Army M9 pistol range training",
      url: "https://example.com/bad.jpg",
      foreign_landing_url: "https://example.com/photo-bad",
      license: "cc0",
      width: 1600,
      height: 1000,
      filetype: "jpg",
    },
    {
      title: "10m air rifle athlete aiming at target",
      url: "https://example.com/good.jpg",
      foreign_landing_url: "https://example.com/photo-good",
      creator: "Test Photographer",
      license: "cc0",
      width: 1600,
      height: 1000,
      filetype: "jpg",
    },
  ];
  const fetchImpl: typeof fetch = async (input) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith("https://api.openverse.org/")) {
      return new Response(JSON.stringify({ results }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (url === "https://example.com/good.jpg") {
      return new Response(jpeg, {
        status: 200,
        headers: { "content-type": "image/jpeg", "content-length": String(jpeg.length) },
      });
    }
    return new Response("not found", { status: 404 });
  };
  const config = resolveAgentConfig({
    BLOG_AGENT_IMAGE_PROVIDERS: "openverse",
    BLOG_AGENT_IMAGE_LICENSES: "cc0,pdm,by,by-sa",
  });
  const service = createImageService(config, { fetchImpl });
  const found = await service.findImage({
    query: "10m air rifle athlete aiming",
    alt: "Air rifle athlete aiming",
    width: 1200,
    height: 800,
  });
  assert.ok(found);
  assert.equal(found.sourceUrl, "https://example.com/photo-good");
  assert.equal(found.credit, "Test Photographer");
  assert.equal(found.width, 1200);
  assert.equal(found.height, 800);
  assert.equal(found.contentHash.length, 64);
  assert.equal(DASH_RE.test(found.caption), false);

  const excluded = await service.findImage({
    query: "10m air rifle athlete aiming",
    alt: "Air rifle athlete aiming",
    excludeUrls: [found.sourceUrl, found.directUrl],
    excludeHashes: [found.contentHash],
  });
  assert.equal(excluded, null);
});

test("mock image service returns a unique processed JPEG", async () => {
  const service = createMockImageService();
  const image = await service.findImage({ query: "10m air rifle lane", alt: "Test alt" });
  assert.ok(image);
  assert.equal(image.contentType, "image/jpeg");
  assert.equal(image.width, 1600);
  assert.equal(image.height, 1000);
  assert.equal(image.provider, "mock");
  assert.equal(image.buffer.subarray(0, 2).toString("hex"), "ffd8");
  assert.equal(DASH_RE.test(image.caption), false);
});

test("research helpers parse RSS, reject unsafe URLs and collect signals", async () => {
  assert.equal(isSafeHttpUrl("https://www.issf-sports.org/"), true);
  assert.equal(isSafeHttpUrl("http://127.0.0.1/admin"), false);
  assert.equal(isSafeHttpUrl("http://169.254.169.254/latest/meta-data"), false);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);

  const rss = `<rss><channel>
    <item>
      <title>India wins gold - The Hindu</title>
      <link>https://example.com/news-1</link>
      <description><![CDATA[<p>Team report &amp; quotes.</p>]]></description>
      <pubDate>Mon, 28 Dec 2026 06:00:00 GMT</pubDate>
      <source>The Hindu</source>
    </item>
    <item>
      <title>Unsafe item</title>
      <link>http://127.0.0.1/private</link>
    </item>
    <item>
      <title>Second story</title>
      <link>https://example.com/news-2</link>
      <pubDate>Sun, 27 Dec 2026 06:00:00 GMT</pubDate>
    </item>
  </channel></rss>`;
  const items = parseRssItems(rss, "news");
  assert.equal(items.length, 2);
  assert.equal(items[0].title, "India wins gold");
  assert.equal(items[0].source, "The Hindu");
  assert.equal(items[0].snippet, "Team report & quotes.");
  assert.equal(items[1].url, "https://example.com/news-2");

  const longText = "A practical shooting report from the range. ".repeat(14);
  const feed = `<rss><channel><item>
    <title>Range report from the national camp</title>
    <link>https://example.com/story</link>
    <description>Summary of the camp.</description>
    <pubDate>Tue, 29 Dec 2026 06:00:00 GMT</pubDate>
  </item></channel></rss>`;
  const fetchImpl: typeof fetch = async (input) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith("https://news.google.com/rss/search")) {
      return new Response(rss, { status: 200, headers: { "content-type": "application/rss+xml" } });
    }
    if (url === "https://example.com/feed.xml") {
      return new Response(feed, { status: 200, headers: { "content-type": "application/rss+xml" } });
    }
    if (url === "https://example.com/story") {
      return new Response(`<html><body><article><p>${longText}</p></article></body></html>`, {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    }
    return new Response("not found", { status: 404 });
  };
  const config = resolveAgentConfig({
    BLOG_AGENT_RESEARCH_QUERIES: "shooting sport India",
    BLOG_AGENT_RSS_FEEDS: "https://example.com/feed.xml",
  });
  const research = createResearchService(config, { fetchImpl });
  const result = await research.collect({ existingTitles: [] });
  assert.ok(result.signals.length >= 3);
  assert.equal(result.signals[0].url, "https://example.com/story");
  assert.ok(result.articles.some((article) => article.url === "https://example.com/story"));
  assert.equal(buildPlanPrompt({
    signals: result.signals,
    existingTitles: ["Existing guide"],
    categories: [{ slug: "training", name: "Training" }],
    today: "29 December 2026",
  }).includes("Existing guide"), true);
});

test("store saves posts, images and runs, and guards public writes", async () => {
  const { root, paths } = await tempPaths();
  try {
    await fs.writeFile(paths.categoriesFile, JSON.stringify([
      { slug: "training", name: "Training", description: "Training guides" },
      { slug: "gear", name: "Gear", description: "Gear guides" },
    ] satisfies BlogCategory[]));
    const hero: BlogImageRecord = {
      ...makePost().heroImage,
      contentHash: "abc123",
      postSlug: "sample-guide",
      role: "hero",
      addedAt: "2026-12-20T03:30:00.000Z",
    };
    await savePost(makePost(), [hero], paths);
    await savePost(
      makePost({
        slug: "draft-guide",
        title: "Draft Guide",
        status: "draft",
        category: "gear",
        publishedAt: "2026-12-21T03:30:00.000Z",
      }),
      [],
      paths,
    );
    await savePost(
      makePost({
        slug: "newer-guide",
        title: "Newer Guide",
        category: "training",
        publishedAt: "2026-12-22T03:30:00.000Z",
      }),
      [],
      paths,
    );

    const posts = await getPosts({}, paths);
    assert.deepEqual(posts.map((post) => post.slug), ["newer-guide", "sample-guide"]);
    assert.equal((await getPosts({ includeDrafts: true }, paths)).length, 3);
    assert.equal((await getPosts({ category: "training" }, paths)).length, 2);
    assert.equal(await getPostBySlug("draft-guide", {}, paths), null);
    assert.ok(await getPostBySlug("draft-guide", { includeDrafts: true }, paths));
    assert.equal(await getPostBySlug("../sample-guide", {}, paths), null);

    const related = await getRelatedPosts(makePost(), 2, paths);
    assert.equal(related[0].slug, "newer-guide");
    assert.equal((await getUsedImages(paths)).length, 1);

    await appendRun({
      id: "run-1",
      status: "success",
      startedAt: "2026-12-20T03:30:00.000Z",
      finishedAt: "2026-12-20T03:31:00.000Z",
      slug: "sample-guide",
    }, paths);
    assert.equal((await getRuns(paths)).length, 1);

    const publicUrl = await writePublicBlogBuffer("sample-guide/hero.jpg", Buffer.from("jpeg"), paths);
    assert.equal(publicUrl, "/blog/sample-guide/hero.jpg");
    await assert.rejects(() => writePublicBlogBuffer("../escape.jpg", Buffer.from("x"), paths));

    const lock = await acquireAgentLock(paths);
    assert.equal(lock.acquired, true);
    const second = await acquireAgentLock(paths);
    assert.equal(second.acquired, false);
    if (lock.acquired) await lock.release();
    const third = await acquireAgentLock(paths);
    assert.equal(third.acquired, true);
    if (third.acquired) await third.release();
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("mock pipeline creates a post, images and a run log, then skips the same slot", async () => {
  const { root, paths } = await tempPaths();
  try {
    await fs.writeFile(paths.categoriesFile, JSON.stringify([
      { slug: "training", name: "Training", description: "Training guides" },
    ] satisfies BlogCategory[]));
    const now = new Date("2026-12-29T03:30:00.000Z");
    const result = await runBlogAgent({ mock: true, paths, now, slot: "morning" });
    assert.equal(result.status, "created");
    if (result.status !== "created") return;
    assert.equal(result.published, true);
    assert.equal(result.mock, true);
    assert.equal(result.images, 2);
    assert.equal(result.sources, 2);
    assert.equal(DASH_RE.test(JSON.stringify(result)), false);

    const post = await getPostBySlug(result.slug, {}, paths);
    assert.ok(post);
    assert.equal(findDash(post), null);
    assert.equal(post.blocks.some((block) => block.type === "image"), true);
    assert.equal(await fs.readFile(path.join(root, "public", result.slug, "hero.jpg")).then((b) => b.length > 5000), true);
    assert.equal(await fs.readFile(path.join(root, "public", result.slug, "inline-1.jpg")).then((b) => b.length > 5000), true);

    const repeat = await runBlogAgent({ mock: true, paths, now, slot: "morning" });
    assert.equal(repeat.status, "skipped");
    if (repeat.status === "skipped") assert.equal(repeat.reason, "already-created-this-slot");

    const lock = await acquireAgentLock(paths);
    if (lock.acquired) {
      const blocked = await runBlogAgent({
        mock: true,
        paths,
        now,
        slot: "evening",
        force: true,
      });
      assert.equal(blocked.status, "skipped");
      if (blocked.status === "skipped") assert.equal(blocked.reason, "another-run-in-progress");
      await lock.release();
    }

    const draft = await runBlogAgent({
      mock: true,
      paths,
      now,
      slot: "evening",
      publish: false,
    });
    assert.equal(draft.status, "created");
    if (draft.status === "created") {
      assert.equal(draft.published, false);
      const draftPost = await getPostBySlug(draft.slug, { includeDrafts: true }, paths);
      assert.ok(draftPost);
      assert.equal(draftPost.status, "draft");
    }
    assert.ok((await getRuns(paths)).length >= 2);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("pipeline releases its lock and records a failure when the LLM key is missing", async () => {
  const { root, paths } = await tempPaths();
  try {
    await fs.writeFile(paths.categoriesFile, JSON.stringify([
      { slug: "training", name: "Training", description: "Training guides" },
    ] satisfies BlogCategory[]));
    await assert.rejects(
      () =>
        runBlogAgent({
          env: {},
          paths,
          now: new Date("2026-12-29T03:30:00.000Z"),
          slot: "morning",
        }),
      (error: unknown) => error instanceof LlmConfigError,
    );
    await assert.rejects(() => fs.access(paths.lockFile));
    const runs = await getRuns(paths);
    assert.equal(runs.length, 1);
    assert.equal(runs[0].status, "failed");
    assert.match(runs[0].error || "", /LLM API key/i);
    assert.equal(DASH_RE.test(JSON.stringify(MOCK_TOPIC_PLAN)), false);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
