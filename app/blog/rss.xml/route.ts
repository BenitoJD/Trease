import { getCategories, getPosts } from "@/lib/blog/store";
import { sanitizeText } from "@/lib/blog/format";
import { absoluteUrl } from "@/lib/blog/view";
import { site } from "@/lib/content";

export const dynamic = "force-dynamic";

function xml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);
  const latest = posts[0]?.publishedAt || new Date().toISOString();
  const categoryNames = new Map(categories.map((category) => [category.slug, category.name]));
  const items = posts
    .slice(0, 50)
    .map((post) => {
      const url = absoluteUrl(`/blog/${post.slug}`);
      const categoriesXml = `<category>${xml(sanitizeText(categoryNames.get(post.category) || post.category))}</category>`;
      return `    <item>
      <title>${xml(sanitizeText(post.title))}</title>
      <link>${xml(url)}</link>
      <guid isPermaLink="true">${xml(url)}</guid>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>
      <description>${xml(sanitizeText(post.excerpt))}</description>
      ${categoriesXml}
    </item>`;
    })
    .join("\n");

  const feedImage = absoluteUrl(posts[0]?.heroImage.src || "/media/hero.jpg");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(`${site.name} Journal`)}</title>
    <link>${xml(`${site.url}/blog`)}</link>
    <description>${xml("Practical 10m air rifle and 10m air pistol guides from Trisea Club in India.")}</description>
    <language>en-IN</language>
    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>
    <atom:link href="${xml(`${site.url}/blog/rss.xml`)}" rel="self" type="application/rss+xml" />
    <image>
      <url>${xml(feedImage)}</url>
      <title>${xml(`${site.name} Journal`)}</title>
      <link>${xml(`${site.url}/blog`)}</link>
    </image>
${items}
  </channel>
</rss>
`;

  return new Response(body, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=600, s-maxage=600",
    },
  });
}
