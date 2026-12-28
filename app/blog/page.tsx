import type { Metadata } from "next";
import { BlogArchive } from "@/components/blog/BlogArchive";
import { getCategories, getPosts } from "@/lib/blog/store";
import { firstParam, parsePageParam } from "@/lib/blog/view";
import { site } from "@/lib/content";

export const dynamic = "force-dynamic";

type BlogIndexProps = {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
};

const title = "Trisea Journal: 10m Air Rifle and Air Pistol Guides";
const description =
  "Practical 10m air rifle and 10m air pistol guides from Trisea Club for beginners, juniors, parents and competitive shooters in India. Training, gear, range safety and match-day advice.";

export async function generateMetadata({ searchParams }: BlogIndexProps): Promise<Metadata> {
  const params = await searchParams;
  const query = firstParam(params.q).trim().slice(0, 80);
  const page = parsePageParam(params.page);
  const posts = await getPosts();
  const featured = posts[0];
  const pageSuffix = page > 1 ? `, page ${page}` : "";
  const metaTitle = query ? `Search results for ${query}${pageSuffix}` : `${title}${pageSuffix ? ` (page ${page})` : ""}`;
  const canonical = page > 1 ? `/blog?page=${page}` : "/blog";
  const image = featured
    ? {
        url: featured.heroImage.src,
        width: featured.heroImage.width || 1600,
        height: featured.heroImage.height || 1000,
        alt: featured.heroImage.alt,
      }
    : {
        url: "/media/hero.jpg",
        width: 2200,
        height: 1340,
        alt: "Indian 10m air pistol athlete taking aim at an indoor range",
      };

  return {
    title: metaTitle,
    description,
    alternates: { canonical, types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonical,
      siteName: site.name,
      title: metaTitle,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description,
      images: [image.url],
    },
    robots: {
      index: !query,
      follow: true,
    },
  };
}

export default async function BlogIndexPage({ searchParams }: BlogIndexProps) {
  const params = await searchParams;
  const query = firstParam(params.q).trim().slice(0, 80);
  const page = parsePageParam(params.page);
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": `${site.url}/blog#blog`,
      name: "Trisea Journal",
      description,
      url: `${site.url}/blog`,
      inLanguage: "en-IN",
      publisher: {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        url: site.url,
        logo: { "@type": "ImageObject", url: `${site.url}/icon.svg` },
      },
      blogPost: posts.slice(0, 20).map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        url: `${site.url}/blog/${post.slug}`,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        articleSection: categories.find((category) => category.slug === post.category)?.name,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Journal", item: `${site.url}/blog` },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <BlogArchive
        mode="index"
        allPosts={posts}
        categories={categories}
        query={query}
        page={page}
        basePath="/blog"
      />
    </>
  );
}
