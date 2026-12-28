import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  AgentRunRecord,
  BlogAuthor,
  BlogCategory,
  BlogImageRecord,
  BlogPost,
} from "./types";

export type BlogStoreOptions = {
  contentDir?: string;
  publicDir?: string;
};

export type BlogPaths = {
  contentDir: string;
  postsDir: string;
  imagesFile: string;
  runsFile: string;
  categoriesFile: string;
  authorsFile: string;
  publicDir: string;
  lockFile: string;
};

export function resolveBlogPaths(options: BlogStoreOptions = {}): BlogPaths {
  const root = process.cwd();
  const contentDir = path.resolve(
    /*turbopackIgnore: true*/ options.contentDir ||
      process.env.BLOG_CONTENT_DIR ||
      path.join(root, "content", "blog"),
  );
  const publicDir = path.resolve(
    /*turbopackIgnore: true*/ options.publicDir ||
      process.env.BLOG_PUBLIC_DIR ||
      path.join(root, "public", "blog"),
  );
  return {
    contentDir,
    postsDir: path.join(contentDir, "posts"),
    imagesFile: path.join(contentDir, "images.json"),
    runsFile: path.join(contentDir, "runs.json"),
    categoriesFile: path.join(contentDir, "categories.json"),
    authorsFile: path.join(contentDir, "authors.json"),
    publicDir,
    lockFile: path.join(contentDir, ".agent-lock"),
  };
}

export async function ensureBlogDirs(paths: BlogPaths): Promise<void> {
  await fs.mkdir(paths.postsDir, { recursive: true });
  await fs.mkdir(paths.publicDir, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(file: string, value: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fs.rename(tmp, file);
}

export async function getCategories(paths: BlogPaths = resolveBlogPaths()): Promise<BlogCategory[]> {
  const categories = await readJson<BlogCategory[]>(paths.categoriesFile, []);
  return Array.isArray(categories) ? categories : [];
}

export async function getAuthors(paths: BlogPaths = resolveBlogPaths()): Promise<BlogAuthor[]> {
  const authors = await readJson<BlogAuthor[]>(paths.authorsFile, []);
  return Array.isArray(authors) ? authors : [];
}

async function readPostsFromDisk(paths: BlogPaths): Promise<BlogPost[]> {
  let files: string[] = [];
  try {
    files = await fs.readdir(paths.postsDir);
  } catch {
    return [];
  }
  const posts: BlogPost[] = [];
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    try {
      const raw = await fs.readFile(path.join(paths.postsDir, file), "utf8");
      const parsed = JSON.parse(raw) as BlogPost;
      if (parsed && typeof parsed.slug === "string" && typeof parsed.title === "string") {
        posts.push(parsed);
      }
    } catch {
      // Skip malformed files so one bad draft never breaks the blog.
    }
  }
  return posts;
}

export type GetPostsOptions = {
  category?: string;
  includeDrafts?: boolean;
  limit?: number;
};

export async function getPosts(
  options: GetPostsOptions = {},
  paths: BlogPaths = resolveBlogPaths(),
): Promise<BlogPost[]> {
  const posts = await readPostsFromDisk(paths);
  const filtered = posts
    .filter((post) => (options.includeDrafts ? true : post.status !== "draft"))
    .filter((post) => (options.category ? post.category === options.category : true))
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return typeof options.limit === "number" ? filtered.slice(0, options.limit) : filtered;
}

export async function getPostBySlug(
  slug: string,
  options: { includeDrafts?: boolean } = {},
  paths: BlogPaths = resolveBlogPaths(),
): Promise<BlogPost | null> {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  const file = path.join(paths.postsDir, `${slug}.json`);
  try {
    const raw = await fs.readFile(file, "utf8");
    const post = JSON.parse(raw) as BlogPost;
    if (!post || post.slug !== slug) return null;
    if (post.status === "draft" && !options.includeDrafts) return null;
    return post;
  } catch {
    return null;
  }
}

export async function getUsedImages(paths: BlogPaths = resolveBlogPaths()): Promise<BlogImageRecord[]> {
  const records = await readJson<BlogImageRecord[]>(paths.imagesFile, []);
  return Array.isArray(records) ? records : [];
}

export async function getRuns(paths: BlogPaths = resolveBlogPaths()): Promise<AgentRunRecord[]> {
  const runs = await readJson<AgentRunRecord[]>(paths.runsFile, []);
  return Array.isArray(runs) ? runs : [];
}

export async function appendRun(run: AgentRunRecord, paths: BlogPaths = resolveBlogPaths()): Promise<void> {
  const runs = await getRuns(paths);
  runs.unshift(run);
  await writeJsonAtomic(paths.runsFile, runs.slice(0, 200));
}

export async function getRelatedPosts(
  post: BlogPost,
  limit = 2,
  paths: BlogPaths = resolveBlogPaths(),
): Promise<BlogPost[]> {
  const posts = (await getPosts({}, paths)).filter((item) => item.slug !== post.slug);
  const sameCategory = posts.filter((item) => item.category === post.category);
  const others = posts.filter((item) => item.category !== post.category);
  return [...sameCategory, ...others].slice(0, limit);
}

export async function savePost(
  post: BlogPost,
  images: BlogImageRecord[] = [],
  paths: BlogPaths = resolveBlogPaths(),
): Promise<void> {
  await ensureBlogDirs(paths);
  await writeJsonAtomic(path.join(paths.postsDir, `${post.slug}.json`), post);
  if (images.length) {
    const existing = await getUsedImages(paths);
    const merged = [...existing];
    for (const image of images) {
      const duplicate = merged.some(
        (item) =>
          item.contentHash === image.contentHash ||
          (image.sourceUrl && item.sourceUrl === image.sourceUrl) ||
          item.src === image.src,
      );
      if (!duplicate) merged.push(image);
    }
    await writeJsonAtomic(paths.imagesFile, merged);
  }
}

export async function slugExists(slug: string, paths: BlogPaths = resolveBlogPaths()): Promise<boolean> {
  try {
    await fs.access(path.join(paths.postsDir, `${slug}.json`));
    return true;
  } catch {
    return false;
  }
}

export async function findExistingPostTitles(
  limit = 40,
  paths: BlogPaths = resolveBlogPaths(),
): Promise<string[]> {
  const posts = await readPostsFromDisk(paths);
  return posts
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map((post) => post.title);
}

export async function findPostBySlotKey(
  slotKey: string,
  paths: BlogPaths = resolveBlogPaths(),
): Promise<BlogPost | null> {
  const posts = await readPostsFromDisk(paths);
  return posts.find((post) => post.slotKey === slotKey) || null;
}

export async function hasCompletedSlotRun(
  slotKey: string,
  paths: BlogPaths = resolveBlogPaths(),
): Promise<boolean> {
  const runs = await getRuns(paths);
  return runs.some((run) => run.slotKey === slotKey && run.status === "success");
}

/** Writes a generated image into public/blog and returns its public URL path. */
export async function writePublicBlogBuffer(
  relativePath: string,
  buffer: Buffer,
  paths: BlogPaths = resolveBlogPaths(),
): Promise<string> {
  const safeRelative = relativePath.replace(/^\/+/, "");
  const full = path.resolve(paths.publicDir, safeRelative);
  if (!full.startsWith(path.resolve(paths.publicDir) + path.sep)) {
    throw new Error("Refusing to write outside the public blog directory");
  }
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, buffer);
  return `/blog/${safeRelative.split(path.sep).join("/")}`;
}

export type LockResult = { acquired: true; release: () => Promise<void> } | { acquired: false; holder?: string };

const STALE_LOCK_MS = 30 * 60 * 1000;

/**
 * Cross-process single-run lock stored on disk. Safe for GitHub Actions and local CLI.
 */
export async function acquireAgentLock(paths: BlogPaths = resolveBlogPaths()): Promise<LockResult> {
  await fs.mkdir(paths.contentDir, { recursive: true });
  try {
    const handle = await fs.open(/*turbopackIgnore: true*/ paths.lockFile, "wx");
    await handle.writeFile(JSON.stringify({ pid: process.pid, at: new Date().toISOString() }), "utf8");
    await handle.close();
    return {
      acquired: true,
      release: async () => {
        await fs.rm(paths.lockFile, { force: true });
      },
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "EEXIST") throw error;
    let holder: string | undefined;
    try {
      const raw = await fs.readFile(/*turbopackIgnore: true*/ paths.lockFile, "utf8");
      const parsed = JSON.parse(raw) as { at?: string };
      holder = parsed.at;
      if (parsed.at && Date.now() - new Date(parsed.at).getTime() > STALE_LOCK_MS) {
        await fs.rm(paths.lockFile, { force: true });
        return acquireAgentLock(paths);
      }
    } catch {
      holder = undefined;
    }
    return { acquired: false, holder };
  }
}
