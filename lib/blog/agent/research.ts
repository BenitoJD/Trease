import type { AgentConfig } from "./config";
import { DEFAULT_RESEARCH_QUERIES } from "./config";
import { stripHtmlTags } from "../format";

export type TrendSignal = {
  title: string;
  url: string;
  source?: string;
  snippet?: string;
  publishedAt?: string;
  kind?: "news" | "feed";
};

export type ResearchArticle = {
  title: string;
  url: string;
  source?: string;
  text: string;
};

export type ResearchResult = {
  signals: TrendSignal[];
  articles: ResearchArticle[];
};

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^\[?fc00:/i,
  /^\[?fd[0-9a-f]{2}:/i,
];

/** Blocks non-HTTP protocols and obvious local/private network destinations before fetching. */
export function isSafeHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (!host || host.includes(" ")) return false;
    return !PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host));
  } catch {
    return false;
  }
}

export function decodeXmlEntities(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return "";
      }
    })
    .replace(/&#(\d+);/g, (_, num: string) => {
      try {
        return String.fromCodePoint(Number(num));
      } catch {
        return "";
      }
    });
}

function firstTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? decodeXmlEntities(match[1]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";
}

function sourceFromTag(block: string): string {
  const match = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
  return match ? decodeXmlEntities(match[1]).replace(/<[^>]+>/g, " ").trim() : "";
}

function pubDateToIso(value: string): string | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

/** Minimal RSS 2.0 parser. Google News RSS and most newsroom feeds use this shape. */
export function parseRssItems(xml: string, kind: TrendSignal["kind"] = "news"): TrendSignal[] {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  const signals: TrendSignal[] = [];
  for (const item of items) {
    let title = firstTag(item, "title");
    const link = firstTag(item, "link");
    const source = sourceFromTag(item);
    if (!title || !link || !isSafeHttpUrl(link)) continue;
    // Google News ends titles with " - Publisher". Keep the headline clean.
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3)).trim();
    const snippet = stripHtmlTags(firstTag(item, "description")).slice(0, 320) || undefined;
    signals.push({
      title,
      url: link,
      source: source || undefined,
      snippet,
      publishedAt: pubDateToIso(firstTag(item, "pubDate")),
      kind,
    });
  }
  return signals;
}

export function htmlToText(html: string): string {
  return stripHtmlTags(html);
}

export type ResearchDeps = {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

const FALLBACK_SIGNALS: TrendSignal[] = [
  {
    title: "ISSF 10m air rifle and 10m air pistol rules and results",
    url: "https://www.issf-sports.org/",
    source: "ISSF",
    snippet: "Official rules and event information for Olympic 10m air rifle and 10m air pistol shooting.",
    kind: "feed",
  },
  {
    title: "National Rifle Association of India",
    url: "https://thenrai.in/",
    source: "NRAI",
    snippet: "Official Indian national federation for shooting sport, including air rifle and air pistol events.",
    kind: "feed",
  },
];

async function fetchSignalsForQuery(
  query: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<TrendSignal[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
  try {
    const response = await fetchImpl(url, {
      headers: {
        "user-agent": "TriseaBlogAgent/1.0 (+https://trisea.club)",
        accept: "application/rss+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    return parseRssItems(xml, "news").slice(0, 6);
  } catch {
    return [];
  }
}

async function fetchExtraFeed(feedUrl: string, fetchImpl: typeof fetch, timeoutMs: number): Promise<TrendSignal[]> {
  if (!isSafeHttpUrl(feedUrl)) return [];
  try {
    const response = await fetchImpl(feedUrl, {
      headers: { "user-agent": "TriseaBlogAgent/1.0 (+https://trisea.club)", accept: "application/rss+xml, application/xml, text/xml" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    return parseRssItems(xml, "feed").slice(0, 8).map((signal) => ({
      ...signal,
      source: signal.source || new URL(feedUrl).hostname.replace(/^www\./, ""),
    }));
  } catch {
    return [];
  }
}

export async function fetchArticleText(
  signal: TrendSignal,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<ResearchArticle | null> {
  if (!isSafeHttpUrl(signal.url)) return null;
  try {
    const response = await fetchImpl(signal.url, {
      headers: {
        "user-agent": "TriseaBlogAgent/1.0 (+https://trisea.club)",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("html") && !contentType.includes("text")) return null;
    const html = await response.text();
    if (html.length > 1_500_000) return null;
    const text = htmlToText(html).slice(0, 6000);
    if (text.length < 240) return null;
    return { title: signal.title, url: signal.url, source: signal.source, text };
  } catch {
    return null;
  }
}

export function createResearchService(config: AgentConfig, deps: ResearchDeps = {}): {
  collect(input: { existingTitles: string[]; now?: Date }): Promise<ResearchResult>;
} {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const queries = config.researchQueries.length ? config.researchQueries : DEFAULT_RESEARCH_QUERIES;
  return {
    async collect(): Promise<ResearchResult> {
      const [googleResults, extraFeeds] = await Promise.all([
        Promise.all(queries.slice(0, 6).map((query) => fetchSignalsForQuery(query, fetchImpl, config.researchTimeoutMs))),
        Promise.all(config.rssFeeds.slice(0, 4).map((feed) => fetchExtraFeed(feed, fetchImpl, config.researchTimeoutMs))),
      ]);

      const all = [...googleResults.flat(), ...extraFeeds.flat()];
      const seen = new Set<string>();
      const signals: TrendSignal[] = [];
      for (const signal of all) {
        const key = signal.url.replace(/[?#].*$/, "");
        if (seen.has(key)) continue;
        seen.add(key);
        signals.push(signal);
      }
      signals.sort((a, b) => {
        const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        return tb - ta;
      });
      const finalSignals = (signals.length ? signals : FALLBACK_SIGNALS).slice(0, 16);

      const fetchable = finalSignals.filter((signal) => !/news\.google\.com$/i.test(safeHost(signal.url))).slice(0, 4);
      const articles: ResearchArticle[] = [];
      for (const signal of fetchable) {
        const article = await fetchArticleText(signal, fetchImpl, config.researchTimeoutMs);
        if (article) articles.push(article);
        if (articles.length >= 3) break;
      }
      return { signals: finalSignals, articles };
    },
  };
}

function safeHost(raw: string): string {
  try {
    return new URL(raw).hostname;
  } catch {
    return "";
  }
}
