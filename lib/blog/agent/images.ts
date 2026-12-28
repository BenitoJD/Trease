import { createHash } from "node:crypto";
import sharp from "sharp";
import type { AgentConfig } from "./config";
import { DEFAULT_IMAGE_QUERIES } from "./config";
import { isSafeHttpUrl } from "./research";

export type ImageProvider = "pexels" | "openverse" | "wikimedia" | "library" | "mock";

export type SourcedImage = {
  buffer: Buffer;
  contentType: "image/jpeg";
  alt: string;
  caption: string;
  credit: string;
  creditUrl?: string;
  license: string;
  licenseUrl?: string;
  sourceUrl: string;
  directUrl: string;
  contentHash: string;
  width: number;
  height: number;
  query: string;
  provider: ImageProvider;
  original: { width: number; height: number };
};

export type FindImageInput = {
  query: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  excludeUrls?: string[];
  excludeHashes?: string[];
};

export type ImageService = {
  findImage(input: FindImageInput): Promise<SourcedImage | null>;
};

export const IMAGE_USER_AGENT = "TriseaBlogAgent/1.0 (+https://trisea.club)";

type NormalizedLicense = {
  code: string;
  label: string;
  url: string;
};

const STOPWORDS = new Set([
  "a", "an", "and", "are", "at", "by", "for", "from", "in", "into", "is", "of", "on", "or", "the", "to", "with",
  "photo", "photos", "image", "images", "picture", "pictures", "realistic", "close", "closeup", "view", "shot",
  "high", "quality", "resolution", "stock", "free", "editorial", "professional", "cinematic", "detailed", "detail",
  "macro", "angle", "perspective", "trisea", "club", "india", "indian",
]);

export function queryTerms(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => (word.length > 2 || /\d/.test(word)) && !STOPWORDS.has(word));
}

const UNWANTED_PATTERN =
  /\b(m9|m4|m16|m14|ak-?47|airsoft|paintball|hunting|hunter|deer|soldier|soldiers|military|u\.?s\.? army|us army|army|national guard|navy|marine|marines|air base|squadron|troops|combat|tactical|special forces|self[- ]defen[cs]e|concealed carry)\b/i;

export function buildImageQueries(query: string, fallbackQueries: string[] = DEFAULT_IMAGE_QUERIES): string[] {
  const original = query.replace(/\s+/g, " ").trim();
  const cleaned = queryTerms(original).join(" ").trim();
  const results: string[] = [];
  if (cleaned) results.push(cleaned);
  if (original && !results.some((item) => item.toLowerCase() === original.toLowerCase())) results.push(original);
  for (const fallback of fallbackQueries) {
    if (!results.some((item) => item.toLowerCase() === fallback.toLowerCase())) results.push(fallback);
  }
  return Array.from(new Set(results.map((item) => item.trim()).filter((item) => item.length >= 3))).slice(0, 6);
}

export function normalizeLicense(raw: string | undefined, version?: string, licenseUrl?: string): NormalizedLicense | null {
  const value = (raw || "").trim();
  if (!value) return null;
  const lower = value.toLowerCase();

  if (/^cc0/.test(lower)) {
    return { code: "cc0", label: `CC0${version ? ` ${version}` : ""}`, url: licenseUrl || "https://creativecommons.org/publicdomain/zero/1.0/" };
  }
  if (/^pdm|^public domain|^pd\b/.test(lower)) {
    return { code: "pdm", label: "Public Domain Mark", url: licenseUrl || "https://creativecommons.org/publicdomain/mark/1.0/" };
  }
  const cc = value.match(/^CC[\s-]+(BY(?:[\s-]+(?:SA|NC|ND))?)(?:[\s-]+(\d\.\d))?\s*$/i);
  if (cc) {
    const kind = cc[1].toUpperCase().replace(/\s+/g, "-").replace(/^BYSA$/, "BY-SA");
    const ver = version || cc[2] || "";
    if (kind === "BY") {
      return { code: "by", label: `CC BY${ver ? ` ${ver}` : ""}`, url: licenseUrl || `https://creativecommons.org/licenses/by/${ver || "4.0"}/` };
    }
    if (kind === "BY-SA") {
      return { code: "by-sa", label: `CC BY-SA${ver ? ` ${ver}` : ""}`, url: licenseUrl || `https://creativecommons.org/licenses/by-sa/${ver || "4.0"}/` };
    }
    // Non-commercial and no-derivatives variants are intentionally rejected.
    return null;
  }
  return null;
}

function isAllowedLicense(license: NormalizedLicense | null, allowedCodes: string[]): boolean {
  return Boolean(license && allowedCodes.includes(license.code));
}

function stripTags(value: string | undefined): string {
  if (!value) return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function relevanceScore(text: string, terms: string[]): number {
  if (!terms.length) return 0;
  const haystack = ` ${tokens(text).join(" ")} `;
  let hits = 0;
  for (const term of terms) {
    if (haystack.includes(` ${term} `) || (term.length > 4 && haystack.includes(term))) hits += 1;
  }
  return hits / terms.length;
}

export type ImageCandidate = {
  provider: ImageProvider;
  title: string;
  directUrl: string;
  sourceUrl: string;
  credit: string;
  creditUrl?: string;
  license: NormalizedLicense;
  width: number;
  height: number;
  description?: string;
  relevance: number;
  score: number;
};

/* ------------------------------------------------------------------ */
/* Openverse (https://api.openverse.org, keyless)                      */
/* ------------------------------------------------------------------ */

type OpenverseResult = {
  id?: string;
  title?: string;
  description?: string | null;
  url?: string;
  foreign_landing_url?: string;
  creator?: string | null;
  creator_url?: string | null;
  license?: string;
  license_version?: string;
  license_url?: string;
  provider?: string;
  source?: string;
  width?: number | null;
  height?: number | null;
  filetype?: string | null;
  tags?: Array<{ name?: string } | string> | null;
};

export function parseOpenverseCandidates(
  payload: { results?: OpenverseResult[] },
  query: string,
  allowedLicenses: string[],
): ImageCandidate[] {
  const terms = queryTerms(query);
  const candidates: ImageCandidate[] = [];
  for (const result of payload.results || []) {
    const direct = (result.url || "").trim();
    if (!direct || !isSafeHttpUrl(direct)) continue;
    const filetype = (result.filetype || "").toLowerCase();
    const looksImage = ["jpg", "jpeg", "png", "webp"].includes(filetype) || /\.(jpe?g|png|webp)(\?|$)/i.test(direct);
    if (!looksImage) continue;
    const width = Number(result.width || 0);
    const height = Number(result.height || 0);
    if (width && width < 900) continue;
    if (height && height < 560) continue;
    if (width && height && width < height) continue;
    const license = normalizeLicense(result.license, result.license_version, result.license_url || undefined);
    if (!isAllowedLicense(license, allowedLicenses)) continue;
    if (!license) continue;
    const tags = Array.isArray(result.tags)
      ? result.tags.map((tag) => (typeof tag === "string" ? tag : tag?.name || "")).filter(Boolean).join(" ")
      : "";
    const text = `${result.title || ""} ${result.description || ""} ${tags}`;
    if (UNWANTED_PATTERN.test(text)) continue;
    const relevance = relevanceScore(text, terms);
    const landscape = width && height && width / height >= 1.25 ? 1 : 0;
    const size = width >= 1400 ? 2 : width >= 1100 ? 1 : 0;
    const sourceUrl = (result.foreign_landing_url || direct).trim();
    candidates.push({
      provider: "openverse",
      title: result.title || "Shooting sport photo",
      directUrl: direct,
      sourceUrl,
      credit: (result.creator || result.provider || "Openverse contributor").trim(),
      creditUrl: result.creator_url || undefined,
      license,
      width,
      height,
      description: result.description || undefined,
      relevance,
      score: relevance * 10 + landscape + size,
    });
  }
  return candidates.sort((a, b) => b.score - a.score);
}

export async function searchOpenverse(
  query: string,
  allowedLicenses: string[],
  options: { fetchImpl?: typeof fetch; apiUrl?: string; timeoutMs?: number } = {},
): Promise<ImageCandidate[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiUrl = options.apiUrl || "https://api.openverse.org/v1/images/";
  const params = new URLSearchParams({
    q: query,
    license: allowedLicenses.filter((code) => ["cc0", "pdm", "by", "by-sa"].includes(code)).join(","),
    page_size: "20",
    mature: "false",
  });
  try {
    const response = await fetchImpl(`${apiUrl}?${params.toString()}`, {
      headers: { "user-agent": IMAGE_USER_AGENT, accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { results?: OpenverseResult[] };
    return parseOpenverseCandidates(payload, query, allowedLicenses);
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Wikimedia Commons (keyless)                                         */
/* ------------------------------------------------------------------ */

type WikimediaPage = {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
    mime?: string;
    width?: number;
    height?: number;
    extmetadata?: Record<string, { value?: string }>;
  }>;
};

export function parseWikimediaCandidates(
  payload: { query?: { pages?: Record<string, WikimediaPage> } },
  query: string,
  allowedLicenses: string[],
): ImageCandidate[] {
  const terms = queryTerms(query);
  const candidates: ImageCandidate[] = [];
  for (const page of Object.values(payload.query?.pages || {})) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const direct = (info.thumburl || info.url || "").trim();
    if (!direct || !isSafeHttpUrl(direct)) continue;
    const mime = (info.mime || "").toLowerCase();
    if (mime && !["image/jpeg", "image/png", "image/webp"].includes(mime)) continue;
    if (!mime && !/\.(jpe?g|png|webp)(\?|$)/i.test(direct)) continue;
    const width = Number(info.width || 0);
    const height = Number(info.height || 0);
    if (width && width < 900) continue;
    if (height && height < 560) continue;
    if (width && height && width < height) continue;
    const meta = info.extmetadata || {};
    const license = normalizeLicense(meta.LicenseShortName?.value, undefined, meta.LicenseUrl?.value);
    if (!isAllowedLicense(license, allowedLicenses) || !license) continue;
    const title = stripTags(page.title?.replace(/^File:/i, "").replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " "));
    const description = stripTags(meta.ImageDescription?.value);
    const text = `${title} ${description}`;
    if (UNWANTED_PATTERN.test(text)) continue;
    const relevance = relevanceScore(text, terms);
    const landscape = width && height && width / height >= 1.25 ? 1 : 0;
    const size = width >= 2000 ? 2 : width >= 1400 ? 1 : 0;
    const artist = stripTags(meta.Artist?.value) || "Wikimedia Commons contributor";
    candidates.push({
      provider: "wikimedia",
      title: title || "Shooting sport photo",
      directUrl: direct,
      sourceUrl: (info.descriptionurl || direct).trim(),
      credit: artist,
      creditUrl: info.descriptionurl || undefined,
      license,
      width,
      height,
      description: description || undefined,
      relevance,
      score: relevance * 10 + landscape + size,
    });
  }
  return candidates.sort((a, b) => b.score - a.score);
}

export async function searchWikimedia(
  query: string,
  allowedLicenses: string[],
  options: { fetchImpl?: typeof fetch; apiUrl?: string; timeoutMs?: number } = {},
): Promise<ImageCandidate[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiUrl = options.apiUrl || "https://commons.wikimedia.org/w/api.php";
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: "6",
    gsrlimit: "20",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata|mime",
    iiurlwidth: "1600",
    format: "json",
  });
  try {
    const response = await fetchImpl(`${apiUrl}?${params.toString()}`, {
      headers: { "user-agent": IMAGE_USER_AGENT, accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { query?: { pages?: Record<string, WikimediaPage> } };
    return parseWikimediaCandidates(payload, query, allowedLicenses);
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Pexels (optional, requires PEXELS_API_KEY)                          */
/* ------------------------------------------------------------------ */

type PexelsPhoto = {
  id?: number;
  width?: number;
  height?: number;
  url?: string;
  photographer?: string;
  photographer_url?: string;
  alt?: string;
  src?: { original?: string; large2x?: string; large?: string };
};

export function parsePexelsCandidates(payload: { photos?: PexelsPhoto[] }, query: string): ImageCandidate[] {
  const terms = queryTerms(query);
  const candidates: ImageCandidate[] = [];
  for (const photo of payload.photos || []) {
    const direct = (photo.src?.large2x || photo.src?.original || photo.src?.large || "").trim();
    if (!direct || !isSafeHttpUrl(direct)) continue;
    const width = Number(photo.width || 0);
    const height = Number(photo.height || 0);
    if (width && height && width < height) continue;
    const text = photo.alt || "";
    if (UNWANTED_PATTERN.test(text)) continue;
    const relevance = text ? relevanceScore(text, terms) : 0.5;
    candidates.push({
      provider: "pexels",
      title: photo.alt || "Shooting sport photo",
      directUrl: direct,
      sourceUrl: (photo.url || direct).trim(),
      credit: `${(photo.photographer || "Pexels contributor").trim()} / Pexels`,
      creditUrl: photo.photographer_url || undefined,
      license: { code: "pexels", label: "Pexels License", url: "https://www.pexels.com/license/" },
      width,
      height,
      description: photo.alt || undefined,
      relevance,
      score: relevance * 10 + (width >= 1400 ? 2 : 1),
    });
  }
  return candidates.sort((a, b) => b.score - a.score);
}

export async function searchPexels(
  query: string,
  apiKey: string,
  options: { fetchImpl?: typeof fetch; apiUrl?: string; timeoutMs?: number } = {},
): Promise<ImageCandidate[]> {
  if (!apiKey) return [];
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiUrl = options.apiUrl || "https://api.pexels.com/v1/search";
  const params = new URLSearchParams({ query, per_page: "15", orientation: "landscape", size: "large" });
  try {
    const response = await fetchImpl(`${apiUrl}?${params.toString()}`, {
      headers: { authorization: apiKey, accept: "application/json", "user-agent": IMAGE_USER_AGENT },
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { photos?: PexelsPhoto[] };
    return parsePexelsCandidates(payload, query);
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Download, validate and resize with sharp                            */
/* ------------------------------------------------------------------ */

const ACCEPTED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function downloadImageBuffer(
  url: string,
  options: { fetchImpl?: typeof fetch; maxBytes?: number; timeoutMs?: number; excludedUrls?: Set<string> } = {},
): Promise<{ buffer: Buffer; contentType: string; finalUrl: string } | null> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const maxBytes = options.maxBytes ?? 10_000_000;
  if (!isSafeHttpUrl(url) || options.excludedUrls?.has(url)) return null;
  try {
    const response = await fetchImpl(url, {
      headers: { "user-agent": IMAGE_USER_AGENT, accept: "image/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
    });
    if (!response.ok) return null;
    const finalUrl = response.url || url;
    if (!isSafeHttpUrl(finalUrl) || options.excludedUrls?.has(finalUrl)) return null;
    const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!ACCEPTED_MIME.has(contentType)) return null;
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared && declared > maxBytes) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 1000 || buffer.length > maxBytes) return null;
    return { buffer, contentType, finalUrl };
  } catch {
    return null;
  }
}

export function hashImageBytes(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

export async function processImageForBlog(
  buffer: Buffer,
  width: number,
  height: number,
  position: "centre" | "top" = "centre",
): Promise<{ buffer: Buffer; width: number; height: number }> {
  const processed = await sharp(buffer)
    .rotate()
    .resize(width, height, { fit: "cover", position })
    .jpeg({ quality: 84, progressive: true, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  return { buffer: processed.data, width: processed.info.width, height: processed.info.height };
}

export type ImageServiceOptions = {
  fetchImpl?: typeof fetch;
  openverseUrl?: string;
  wikimediaUrl?: string;
  pexelsUrl?: string;
  timeoutMs?: number;
};

export function createImageService(config: AgentConfig, options: ImageServiceOptions = {}): ImageService {
  const fetchImpl = options.fetchImpl ?? fetch;
  const allowedCodes = config.imageLicenses;
  const providers = config.imageProviders;
  const fallbackQueries = DEFAULT_IMAGE_QUERIES;

  return {
    async findImage(input: FindImageInput): Promise<SourcedImage | null> {
      const excluded = new Set(input.excludeUrls || []);
      const excludedHashes = new Set(input.excludeHashes || []);
      const queries = buildImageQueries(input.query, fallbackQueries);
      const seenDirect = new Set<string>();

      for (const query of queries) {
        const providerLists: ImageCandidate[][] = await Promise.all(
          providers.map(async (provider) => {
            if (provider === "pexels") {
              return searchPexels(query, config.pexelsApiKey, { fetchImpl, apiUrl: options.pexelsUrl, timeoutMs: options.timeoutMs });
            }
            if (provider === "openverse") {
              return searchOpenverse(query, allowedCodes, { fetchImpl, apiUrl: options.openverseUrl, timeoutMs: options.timeoutMs });
            }
            if (provider === "wikimedia") {
              return searchWikimedia(query, allowedCodes, { fetchImpl, apiUrl: options.wikimediaUrl, timeoutMs: options.timeoutMs });
            }
            return [];
          }),
        );
        const candidates = providerLists
          .flat()
          .filter((candidate) => {
            if (candidate.relevance < 0.34) return false;
            if (seenDirect.has(candidate.directUrl)) return false;
            if (excluded.has(candidate.directUrl) || excluded.has(candidate.sourceUrl)) return false;
            return true;
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);

        for (const candidate of candidates) {
          seenDirect.add(candidate.directUrl);
          const downloaded = await downloadImageBuffer(candidate.directUrl, {
            fetchImpl,
            maxBytes: config.maxImageBytes,
            excludedUrls: excluded,
          });
          if (!downloaded) continue;
          const contentHash = hashImageBytes(downloaded.buffer);
          if (excludedHashes.has(contentHash)) continue;
          try {
            const targetWidth = input.width ?? 1600;
            const targetHeight = input.height ?? 1000;
            const processed = await processImageForBlog(downloaded.buffer, targetWidth, targetHeight);
            const finalHash = hashImageBytes(processed.buffer);
            if (excludedHashes.has(finalHash)) continue;
            return {
              buffer: processed.buffer,
              contentType: "image/jpeg",
              alt: input.alt,
              caption: input.caption || candidate.title,
              credit: candidate.credit,
              creditUrl: candidate.creditUrl,
              license: candidate.license.label,
              licenseUrl: candidate.license.url,
              sourceUrl: candidate.sourceUrl,
              directUrl: downloaded.finalUrl,
              contentHash: finalHash,
              width: processed.width,
              height: processed.height,
              query,
              provider: candidate.provider,
              original: { width: candidate.width, height: candidate.height },
            };
          } catch {
            continue;
          }
        }
      }
      return null;
    },
  };
}
