import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  BoltIcon,
  MarkLogo,
} from "@/components/icons";
import { BlogSidebar } from "@/components/blog/BlogSidebar";
import { PostCard } from "@/components/blog/PostCard";
import { SharePost } from "@/components/blog/SharePost";
import {
  blockPlainText,
  formatBlogDate,
  headingId,
  sanitizeText,
} from "@/lib/blog/format";
import {
  getAuthors,
  getCategories,
  getPostBySlug,
  getPosts,
  getRelatedPosts,
} from "@/lib/blog/store";
import type { BlogAuthor, BlogCategory, BlogImage, PostBlock } from "@/lib/blog/types";
import { absoluteUrl, categoryName, postUrl } from "@/lib/blog/view";
import { site } from "@/lib/content";

export const dynamic = "force-dynamic";

type PostPageProps = {
  params: Promise<{ slug: string }>;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("");
}

function PhotoCredit({ image }: { image: BlogImage }) {
  const creditHref = image.creditUrl || image.sourceUrl;
  return (
    <span className="rlb-credit__text">
      Photo:{" "}
      {creditHref ? (
        <a href={creditHref} target="_blank" rel="noopener noreferrer">
          {sanitizeText(image.credit)}
        </a>
      ) : (
        sanitizeText(image.credit)
      )}
      {" · "}
      {image.licenseUrl ? (
        <a href={image.licenseUrl} target="_blank" rel="noopener noreferrer">
          {sanitizeText(image.license)}
        </a>
      ) : (
        sanitizeText(image.license)
      )}
      {image.sourceUrl && image.sourceUrl !== creditHref ? (
        <>
          {" · "}
          <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
            Source
          </a>
        </>
      ) : null}
    </span>
  );
}

function CtaBanner({
  heading,
  body,
  buttonLabel,
  buttonHref,
}: {
  heading: string;
  body?: string;
  buttonLabel: string;
  buttonHref: string;
}) {
  const external = /^https?:\/\//i.test(buttonHref);
  const buttonClass = "rlb-btn rlb-btn--light";
  const inner = (
    <>
      {buttonLabel}
      <span className="rlb-btn__circle">
        <ArrowUpRightIcon />
      </span>
    </>
  );
  return (
    <aside className="rlb-inline-cta">
      <div className="rlb-inline-cta__copy">
        <span className="rlb-kicker rlb-kicker--light">Trisea Club</span>
        <h3>{heading}</h3>
        {body ? <p>{body}</p> : null}
      </div>
      {external ? (
        <a href={buttonHref} className={buttonClass} target="_blank" rel="noopener noreferrer">
          {inner}
        </a>
      ) : (
        <Link href={buttonHref} className={buttonClass}>
          {inner}
        </Link>
      )}
    </aside>
  );
}

function BlockView({
  block,
  id,
  inlineImages,
}: {
  block: PostBlock;
  id?: string;
  inlineImages: BlogImage[];
}) {
  switch (block.type) {
    case "paragraph":
      return <p>{block.text}</p>;
    case "heading":
      return block.level === 3 ? (
        <h3 id={id}>{block.text}</h3>
      ) : (
        <h2 id={id}>{block.text}</h2>
      );
    case "list":
      return block.style === "number" ? (
        <ol>
          {block.items.map((item, index) => (
            <li key={`${index}-${item.slice(0, 24)}`}>{item}</li>
          ))}
        </ol>
      ) : (
        <ul>
          {block.items.map((item, index) => (
            <li key={`${index}-${item.slice(0, 24)}`}>{item}</li>
          ))}
        </ul>
      );
    case "callout": {
      const labels = { note: "Note", tip: "Coach tip", warning: "Careful" } as const;
      return (
        <aside className={`rlb-callout rlb-callout--${block.tone}`}>
          <span className="rlb-callout__label">{labels[block.tone]}</span>
          {block.heading ? <h3>{block.heading}</h3> : null}
          <p>{block.body}</p>
        </aside>
      );
    }
    case "quote":
      return (
        <blockquote className="rlb-quote">
          <p>&ldquo;{block.quote}&rdquo;</p>
          {block.attribution || block.role ? (
            <footer>
              {block.attribution ? <strong>{block.attribution}</strong> : null}
              {block.attribution && block.role ? " · " : null}
              {block.role ? <span>{block.role}</span> : null}
            </footer>
          ) : null}
        </blockquote>
      );
    case "ctaBanner":
      return (
        <CtaBanner
          heading={block.heading}
          body={block.body}
          buttonLabel={block.buttonLabel}
          buttonHref={block.buttonHref}
        />
      );
    case "image": {
      const image = inlineImages[block.imageIndex];
      if (!image) return null;
      return (
        <figure className="rlb-inline-figure">
          <div className="rlb-inline-figure__media">
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width || 1200}
              height={image.height || 800}
              sizes="(min-width: 1100px) 760px, 100vw"
            />
          </div>
          <figcaption>
            {block.caption || image.caption ? (
              <span className="rlb-inline-figure__caption">{block.caption || image.caption}</span>
            ) : null}
            <PhotoCredit image={image} />
          </figcaption>
        </figure>
      );
    }
  }
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return { title: "Guide not found", robots: { index: false, follow: true } };
  }
  const [categories, authors] = await Promise.all([getCategories(), getAuthors()]);
  const category = categories.find((item) => item.slug === post.category);
  const author = authors.find((item) => item.slug === post.author);
  const url = postUrl(post);
  const metaTitle = sanitizeText(post.seo.title || post.title);
  const metaDescription = sanitizeText(post.seo.description || post.excerpt);
  const hero = post.heroImage;
  const images = [
    {
      url: hero.src,
      width: hero.width || 1600,
      height: hero.height || 1000,
      alt: hero.alt,
    },
  ];

  return {
    title: metaTitle,
    description: metaDescription,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      locale: "en_IN",
      url,
      siteName: site.name,
      title: metaTitle,
      description: metaDescription,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: [author?.name || "Trisea Club Editorial"],
      section: category?.name,
      tags: category ? [category.name, "10m air rifle", "10m air pistol", "Trisea Club"] : undefined,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: [hero.src],
    },
    robots: { index: true, follow: true },
  };
}

export default async function BlogPostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const [categories, authors, allPosts, related] = await Promise.all([
    getCategories(),
    getAuthors(),
    getPosts(),
    getRelatedPosts(post, 2),
  ]);
  const category = categories.find((item) => item.slug === post.category);
  const categoryLabel = categoryName(post.category, categories);
  const author: BlogAuthor =
    authors.find((item) => item.slug === post.author) || {
      slug: post.author,
      name: "Trisea Club Editorial",
      role: "Coaching desk",
    };

  const headingIds = new Map<number, string>();
  const seenHeadings = new Map<string, number>();
  const toc: Array<{ id: string; text: string }> = [];
  post.blocks.forEach((block, index) => {
    if (block.type === "heading") {
      const id = headingId(block.text, seenHeadings);
      headingIds.set(index, id);
      if ((block.level || 2) === 2) toc.push({ id, text: block.text });
    }
  });

  const wordCount = post.blocks
    .map((block) => blockPlainText(block))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  const updated =
    post.updatedAt && new Date(post.updatedAt).getTime() - new Date(post.publishedAt).getTime() > 86400000
      ? post.updatedAt
      : null;

  const url = postUrl(post);
  const sectionUrl = category ? `${site.url}/blog/category/${category.slug}` : `${site.url}/blog`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: sanitizeText(post.title),
      description: sanitizeText(post.seo.description || post.excerpt),
      image: [absoluteUrl(post.heroImage.src), ...post.inlineImages.map((image) => absoluteUrl(image.src))],
      datePublished: post.publishedAt,
      dateModified: post.updatedAt || post.publishedAt,
      wordCount,
      timeRequired: `PT${post.readTimeMinutes}M`,
      inLanguage: "en-IN",
      isAccessibleForFree: true,
      articleSection: categoryLabel,
      author: {
        "@type": "Organization",
        name: author.name,
        url: site.url,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        url: site.url,
        logo: { "@type": "ImageObject", url: `${site.url}/icon.svg` },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      isPartOf: { "@id": `${site.url}/blog#blog` },
      citation: post.sources.map((source) => ({
        "@type": "CreativeWork",
        name: sanitizeText(source.title),
        url: source.url,
        publisher: source.publisher ? { "@type": "Organization", name: sanitizeText(source.publisher) } : undefined,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Journal", item: `${site.url}/blog` },
        ...(category
          ? [{ "@type": "ListItem", position: 3, name: categoryLabel, item: sectionUrl }]
          : []),
        {
          "@type": "ListItem",
          position: category ? 4 : 3,
          name: sanitizeText(post.title),
          item: url,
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
      <main className="rlb-main">
        <div className="rlb-layout">
          <article className="rlb-article">
            <nav className="rlb-crumbs" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/blog">Journal</Link>
              <span aria-hidden="true">/</span>
              {category ? (
                <>
                  <Link href={`/blog/category/${category.slug}`}>{categoryLabel}</Link>
                  <span aria-hidden="true">/</span>
                </>
              ) : null}
              <span aria-current="page">{post.title}</span>
            </nav>

            <header className="rlb-article__head">
              <div className="rlb-article__topline">
                {category ? (
                  <Link href={`/blog/category/${category.slug}`} className="rlb-pill rlb-pill--olive">
                    {categoryLabel}
                  </Link>
                ) : null}
                <span className="rlb-article__read">{post.readTimeMinutes} min read</span>
              </div>
              <h1 className="rlb-article__title">{post.title}</h1>
              <p className="rlb-article__excerpt">{post.excerpt}</p>
              <div className="rlb-byline">
                <span className="rlb-byline__avatar" aria-hidden="true">
                  {initials(author.name)}
                </span>
                <span className="rlb-byline__author">
                  <strong>{author.name}</strong>
                  <span>{author.role}</span>
                </span>
                <span className="rlb-byline__dot" aria-hidden="true" />
                <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
                {updated ? (
                  <>
                    <span className="rlb-byline__dot" aria-hidden="true" />
                    <span>Updated {formatBlogDate(updated)}</span>
                  </>
                ) : null}
              </div>
            </header>

            <figure className="rlb-article__hero">
              <div className="rlb-article__hero-media">
                <Image
                  src={post.heroImage.src}
                  alt={post.heroImage.alt}
                  width={post.heroImage.width || 1600}
                  height={post.heroImage.height || 1000}
                  priority
                  sizes="(min-width: 1100px) 860px, 100vw"
                />
              </div>
              <figcaption className="rlb-credit">
                <PhotoCredit image={post.heroImage} />
              </figcaption>
            </figure>

            <section className="rlb-answer" aria-label="Quick answer">
              <span className="rlb-answer__label">
                <BoltIcon />
                Quick answer
              </span>
              <p>{post.quickAnswer}</p>
            </section>

            {post.keyTakeaways.length ? (
              <section className="rlb-takeaways" aria-labelledby="key-takeaways">
                <h2 id="key-takeaways">Key takeaways</h2>
                <ul>
                  {post.keyTakeaways.map((item) => (
                    <li key={item}>
                      <span aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {toc.length >= 3 ? (
              <nav className="rlb-toc" aria-label="In this guide">
                <span className="rlb-toc__label">In this guide</span>
                <ol>
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`}>{item.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}

            <div className="rlb-body">
              {post.blocks.map((block, index) => (
                <BlockView
                  key={`${block.type}-${index}`}
                  block={block}
                  id={headingIds.get(index)}
                  inlineImages={post.inlineImages}
                />
              ))}
            </div>

            {post.sources.length ? (
              <section className="rlb-sources" aria-labelledby="sources-title">
                <span className="rlb-kicker">References</span>
                <h2 id="sources-title">Sources and further reading</h2>
                <ol>
                  {post.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noopener noreferrer">
                        <span>{source.title}</span>
                        <ArrowUpRightIcon />
                      </a>
                      {source.publisher ? <small>{source.publisher}</small> : null}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            <div className="rlb-share">
              <div>
                <span className="rlb-kicker">Share this guide</span>
                <p>Help a fellow shooter or parent find a calmer start.</p>
              </div>
              <SharePost title={post.title} url={url} />
            </div>

            <section className="rlb-next" aria-labelledby="next-steps-title">
              <div className="rlb-next__intro">
                <span className="rlb-kicker">Continue at Trisea Club</span>
                <h2 id="next-steps-title">Plan your next session</h2>
                <p>
                  Reading is a good start. A coach, a safe lane and a simple routine turn the
                  advice into steady practice.
                </p>
              </div>
              <div className="rlb-next__links">
                <Link href="/#offer">
                  <span>Programs &amp; courses</span>
                  <ArrowUpRightIcon />
                </Link>
                <Link href="/#facilities">
                  <span>10m lanes &amp; facilities</span>
                  <ArrowUpRightIcon />
                </Link>
                <Link href="/#membership">
                  <span>Membership plans</span>
                  <ArrowUpRightIcon />
                </Link>
                <Link href="/#contact">
                  <span>Book a lane</span>
                  <ArrowUpRightIcon />
                </Link>
              </div>
            </section>

            {related.length ? (
              <section className="rlb-related" aria-labelledby="related-title">
                <div className="rlb-section-head">
                  <div>
                    <span className="rlb-kicker">Keep reading</span>
                    <h2 id="related-title">Related guides</h2>
                  </div>
                  <Link href="/blog" className="rlb-text-link">
                    All guides
                    <ArrowUpRightIcon />
                  </Link>
                </div>
                <div className="rlb-grid rlb-grid--related">
                  {related.map((item) => (
                    <PostCard
                      key={item.slug}
                      post={item}
                      categoryName={categoryName(item.category, categories)}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            <div className="rlb-article__back">
              <Link href="/blog" className="rlb-btn rlb-btn--dark">
                <ArrowLeftIcon />
                All journal guides
              </Link>
              <span className="rlb-article__brand">
                <MarkLogo />
                Trisea Journal
              </span>
            </div>
          </article>

          <BlogSidebar
            categories={categories}
            posts={allPosts}
            activeCategory={post.category}
          />
        </div>
      </main>
    </>
  );
}
