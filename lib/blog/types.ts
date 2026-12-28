export type BlogImage = {
  src: string;
  alt: string;
  caption?: string;
  credit: string;
  creditUrl?: string;
  license: string;
  licenseUrl?: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
};

export type InlineImageBlock = {
  type: "image";
  imageIndex: number;
  caption?: string;
};

export type TextBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "list"; style: "bullet" | "number"; items: string[] }
  | {
      type: "callout";
      tone: "note" | "tip" | "warning";
      heading?: string;
      body: string;
    }
  | {
      type: "quote";
      quote: string;
      attribution?: string;
      role?: string;
    }
  | {
      type: "ctaBanner";
      heading: string;
      body?: string;
      buttonLabel: string;
      buttonHref: string;
    };

export type DraftBlock = TextBlock | InlineImageBlock;

export type PostBlock = DraftBlock;

export type BlogSource = {
  title: string;
  url: string;
  publisher?: string;
};

export type BlogPostStatus = "published" | "draft";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  quickAnswer: string;
  keyTakeaways: string[];
  category: string;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  readTimeMinutes: number;
  heroImage: BlogImage;
  inlineImages: BlogImage[];
  blocks: PostBlock[];
  sources: BlogSource[];
  seo: {
    title: string;
    description: string;
  };
  status: BlogPostStatus;
  aiGenerated: boolean;
  slotKey?: string;
  model?: string;
  createdAt: string;
};

export type BlogCategory = {
  slug: string;
  name: string;
  description: string;
  accent?: string;
};

export type BlogAuthor = {
  slug: string;
  name: string;
  role: string;
  bio?: string;
};

export type BlogImageRecord = BlogImage & {
  directUrl?: string;
  contentHash: string;
  postSlug: string;
  role: "hero" | "inline";
  addedAt: string;
};

export type AgentRunStatus = "success" | "failed" | "skipped";

export type AgentRunRecord = {
  id: string;
  status: AgentRunStatus;
  startedAt: string;
  finishedAt: string;
  slot?: "morning" | "evening";
  slotKey?: string;
  topic?: string;
  title?: string;
  slug?: string;
  model?: string;
  provider?: string;
  summary?: string;
  error?: string;
  images?: number;
  sources?: number;
  mock?: boolean;
};

export type BlogCardItem = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  categoryName: string;
  publishedAt: string;
  readTimeMinutes: number;
  heroImage: BlogImage;
  authorName: string;
  featured?: boolean;
};
