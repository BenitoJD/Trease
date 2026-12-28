import type { MetadataRoute } from "next";
import { getCategories, getPosts } from "@/lib/blog/store";
import { site } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);
  const now = new Date();
  const latestPostDate = posts[0] ? new Date(posts[0].updatedAt || posts[0].publishedAt) : now;

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: site.url,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${site.url}/blog`,
      lastModified: latestPostDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${site.url}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${site.url}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((category) => posts.some((post) => post.category === category.slug))
    .map((category) => {
      const latest =
        posts
          .filter((post) => post.category === category.slug)
          .map((post) => new Date(post.updatedAt || post.publishedAt).getTime())
          .sort((a, b) => b - a)[0] || now.getTime();
      return {
        url: `${site.url}/blog/category/${category.slug}`,
        lastModified: new Date(latest),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      };
    });

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${site.url}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt || post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...postRoutes];
}
