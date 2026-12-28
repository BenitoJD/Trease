import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogArchive } from "@/components/blog/BlogArchive";
import { getCategories, getPosts } from "@/lib/blog/store";
import { categoryName, firstParam, parsePageParam } from "@/lib/blog/view";
import { site } from "@/lib/content";

export const dynamic = "force-dynamic";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) {
    return { title: "Topic not found", robots: { index: false, follow: true } };
  }
  const posts = await getPosts();
  const count = posts.filter((post) => post.category === category.slug).length;
  const title = `${category.name} Guides`;
  const description = `${category.description} ${count} published guide${count === 1 ? "" : "s"} in the Trisea Journal.`;
  const canonical = `/blog/category/${category.slug}`;
  const imagePost = posts.find((post) => post.category === category.slug);

  return {
    title,
    description,
    alternates: { canonical, types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonical,
      siteName: site.name,
      title: `${title} | Trisea Journal`,
      description,
      images: imagePost
        ? [
            {
              url: imagePost.heroImage.src,
              width: imagePost.heroImage.width || 1600,
              height: imagePost.heroImage.height || 1000,
              alt: imagePost.heroImage.alt,
            },
          ]
        : ["/media/hero.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Trisea Journal`,
      description,
      images: [imagePost?.heroImage.src || "/media/hero.jpg"],
    },
    robots: { index: true, follow: true },
  };
}

export default async function BlogCategoryPage({ params, searchParams }: CategoryPageProps) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();

  const query = firstParam(search.q).trim().slice(0, 80);
  const page = parsePageParam(search.page);
  const canonical = `${site.url}/blog/category/${category.slug}`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${canonical}#collection`,
      name: `${category.name} Guides | Trisea Journal`,
      description: category.description,
      url: canonical,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${site.url}/blog#blog` },
      publisher: {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        url: site.url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Journal", item: `${site.url}/blog` },
        {
          "@type": "ListItem",
          position: 3,
          name: categoryName(category.slug, categories),
          item: canonical,
        },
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
        mode="category"
        allPosts={posts}
        categories={categories}
        category={category}
        query={query}
        page={page}
        basePath={`/blog/category/${category.slug}`}
      />
    </>
  );
}
