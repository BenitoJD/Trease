import { site } from "@/lib/content";
import type { BlogCategory, BlogPost } from "./types";

export function absoluteUrl(pathname: string): string {
  return `${site.url}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

export function postUrl(post: Pick<BlogPost, "slug">): string {
  return absoluteUrl(`/blog/${post.slug}`);
}

export function categoryName(slug: string, categories: BlogCategory[]): string {
  return categories.find((category) => category.slug === slug)?.name || "Guides";
}

export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

export function parsePageParam(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(firstParam(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}
