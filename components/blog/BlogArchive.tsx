import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BoltIcon,
  MarkLogo,
  SearchIcon,
} from "@/components/icons";
import { blockPlainText } from "@/lib/blog/format";
import type { BlogCategory, BlogPost } from "@/lib/blog/types";
import { BlogSidebar } from "./BlogSidebar";
import { PostCard } from "./PostCard";

const PER_PAGE = 6;

type BlogArchiveProps = {
  mode: "index" | "category";
  allPosts: BlogPost[];
  categories: BlogCategory[];
  category?: BlogCategory;
  query?: string;
  page?: number;
  basePath: string;
};

function categoryNameFor(slug: string, categories: BlogCategory[]): string {
  return categories.find((category) => category.slug === slug)?.name || "Guides";
}

function searchableText(post: BlogPost, categoryName: string): string {
  return [
    post.title,
    post.excerpt,
    post.quickAnswer,
    post.keyTakeaways.join(" "),
    categoryName,
    ...post.blocks.map((block) => blockPlainText(block)),
  ]
    .join(" ")
    .toLowerCase();
}

function filterByQuery(posts: BlogPost[], query: string, categories: BlogCategory[]): BlogPost[] {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1)
    .slice(0, 8);
  if (!tokens.length) return posts;
  return posts.filter((post) => {
    const haystack = searchableText(post, categoryNameFor(post.category, categories));
    return tokens.every((token) => haystack.includes(token));
  });
}

function archiveHref(basePath: string, page: number, query?: string): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const suffix = params.toString();
  return suffix ? `${basePath}?${suffix}` : basePath;
}

function HeroArt() {
  return (
    <div className="rlb-hero__art" aria-hidden="true">
      <div className="rlb-rings">
        <span />
        <span />
        <span />
        <span />
        <i />
      </div>
      <div className="rlb-hero__art-card rlb-hero__art-card--top">
        <MarkLogo />
        <span>10m air rifle</span>
      </div>
      <div className="rlb-hero__art-card rlb-hero__art-card--bottom">
        <span>Focus</span>
        <i />
        <span>Breathe</span>
        <i />
        <span>Release</span>
      </div>
    </div>
  );
}

function JournalHero({
  mode,
  category,
  query,
  resultCount,
}: {
  mode: "index" | "category";
  category?: BlogCategory;
  query?: string;
  resultCount: number;
}) {
  if (query) {
    return (
      <section className="rlb-hero rlb-hero--compact">
        <div className="rlb-hero__copy">
          <span className="rlb-eyebrow">
            <i aria-hidden="true" />
            Journal search
          </span>
          <h1 className="rlb-hero__title">
            Guides matching <em>&ldquo;{query}&rdquo;</em>
          </h1>
          <p className="rlb-hero__lede">
            {resultCount === 0
              ? "No published guides matched those words yet."
              : `${resultCount} published guide${resultCount === 1 ? "" : "s"} found across the Trisea Journal.`}
          </p>
          <div className="rlb-hero__actions">
            <Link href="/blog" className="rlb-btn rlb-btn--light">
              <ArrowLeftIcon />
              All journal guides
            </Link>
            <a href="/blog/rss.xml" className="rlb-text-link rlb-text-link--light">
              RSS feed
              <ArrowUpRightIcon />
            </a>
          </div>
        </div>
        <HeroArt />
      </section>
    );
  }

  if (mode === "category" && category) {
    return (
      <section className="rlb-hero rlb-hero--compact">
        <div className="rlb-hero__copy">
          <span className="rlb-eyebrow">
            <i aria-hidden="true" />
            Journal topic
          </span>
          <h1 className="rlb-hero__title">{category.name}</h1>
          <p className="rlb-hero__lede">{category.description}</p>
          <div className="rlb-hero__actions">
            <Link href="/blog" className="rlb-btn rlb-btn--light">
              <ArrowLeftIcon />
              All journal guides
            </Link>
            <span className="rlb-hero__count">
              {resultCount} guide{resultCount === 1 ? "" : "s"}
            </span>
          </div>
        </div>
        <HeroArt />
      </section>
    );
  }

  return (
    <section className="rlb-hero">
      <div className="rlb-hero__copy">
        <span className="rlb-eyebrow">
          <i aria-hidden="true" />
          Trisea Journal
        </span>
        <h1 className="rlb-hero__title">
          Quiet guides for <em>steady shooters.</em>
        </h1>
        <p className="rlb-hero__lede">
          Practical notes on 10m air rifle and 10m air pistol, written for beginners, juniors,
          parents and club shooters in India. Clear advice, sourced facts and openly licensed
          photography.
        </p>
        <div className="rlb-hero__actions">
          <a href="#journal-guides" className="rlb-btn rlb-btn--light">
            Browse guides
            <span className="rlb-btn__circle">
              <ArrowUpRightIcon />
            </span>
          </a>
          <Link href="/#contact" className="rlb-text-link rlb-text-link--light">
            Book a lane at Trisea
            <ArrowUpRightIcon />
          </Link>
        </div>
        <ul className="rlb-hero__stats" aria-label="Journal highlights">
          <li>
            <BoltIcon />
            <span>Coach-friendly advice</span>
          </li>
          <li>
            <SearchIcon />
            <span>Sources listed</span>
          </li>
          <li>
            <MarkLogo />
            <span>Open photo credits</span>
          </li>
        </ul>
      </div>
      <HeroArt />
    </section>
  );
}

function EmptyState({ query, mode, category }: { query?: string; mode: "index" | "category"; category?: BlogCategory }) {
  return (
    <div className="rlb-empty">
      <div className="rlb-empty__target" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <h2>{query ? "No matching guides yet" : "New guides are on the way"}</h2>
      <p>
        {query
          ? `We could not find a published guide for "${query}". Try a broader word such as rifle, pistol, target or match day.`
          : mode === "category"
            ? `There are no published guides in ${category?.name || "this topic"} yet. Browse every guide while fresh articles are added.`
            : "The editorial desk is preparing the first guides. Check back shortly or subscribe to the RSS feed."}
      </p>
      <Link href="/blog" className="rlb-btn rlb-btn--dark">
        View all guides
        <span className="rlb-btn__circle">
          <ArrowUpRightIcon />
        </span>
      </Link>
    </div>
  );
}

function JournalCta() {
  return (
    <section className="rlb-journal-cta" aria-labelledby="journal-cta-title">
      <div>
        <span className="rlb-kicker">From page to practice</span>
        <h2 id="journal-cta-title">Ready to step onto the lane?</h2>
        <p>
          Book a supervised lane at Trisea Club, try safe club equipment and let a coach guide
          your first 10m air rifle or air pistol session.
        </p>
      </div>
      <div className="rlb-journal-cta__actions">
        <Link href="/#contact" className="rlb-btn rlb-btn--dark">
          Book a lane
          <span className="rlb-btn__circle">
            <ArrowUpRightIcon />
          </span>
        </Link>
        <Link href="/#membership" className="rlb-text-link">
          Explore memberships
          <ArrowUpRightIcon />
        </Link>
      </div>
    </section>
  );
}

function Pagination({
  basePath,
  query,
  page,
  totalPages,
}: {
  basePath: string;
  query?: string;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="rlb-pagination" aria-label="Journal pages">
      {page > 1 ? (
        <Link href={archiveHref(basePath, page - 1, query)} className="rlb-pagination__arrow">
          <ArrowLeftIcon />
          Newer
        </Link>
      ) : (
        <span className="rlb-pagination__arrow rlb-pagination__arrow--disabled" aria-hidden="true">
          <ArrowLeftIcon />
          Newer
        </span>
      )}
      <div className="rlb-pagination__pages">
        {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
          <Link
            key={number}
            href={archiveHref(basePath, number, query)}
            className={
              number === page
                ? "rlb-pagination__page rlb-pagination__page--active"
                : "rlb-pagination__page"
            }
            aria-current={number === page ? "page" : undefined}
            aria-label={`Page ${number}`}
          >
            {number}
          </Link>
        ))}
      </div>
      {page < totalPages ? (
        <Link href={archiveHref(basePath, page + 1, query)} className="rlb-pagination__arrow">
          Older
          <ArrowRightIcon />
        </Link>
      ) : (
        <span className="rlb-pagination__arrow rlb-pagination__arrow--disabled" aria-hidden="true">
          Older
          <ArrowRightIcon />
        </span>
      )}
    </nav>
  );
}

export function BlogArchive({
  mode,
  allPosts,
  categories,
  category,
  query = "",
  page = 1,
  basePath,
}: BlogArchiveProps) {
  const normalizedQuery = query.trim().slice(0, 80);
  const matching = filterByQuery(allPosts, normalizedQuery, categories);
  const scoped =
    mode === "category" && category
      ? matching.filter((post) => post.category === category.slug)
      : matching;
  const totalPages = Math.max(1, Math.ceil(scoped.length / PER_PAGE));
  const requestedPage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const currentPage = Math.min(requestedPage, totalPages);
  const pagePosts = scoped.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const showFeature = mode === "index" && !normalizedQuery && currentPage === 1;
  const featurePost = showFeature ? pagePosts[0] : undefined;
  const gridPosts = featurePost ? pagePosts.slice(1) : pagePosts;
  const featuredCount = showFeature && pagePosts.length > 0 ? 1 : 0;
  const filtered = Boolean(normalizedQuery) || mode === "category";

  return (
    <main className="rlb-main">
      <JournalHero
        mode={mode}
        category={category}
        query={normalizedQuery || undefined}
        resultCount={scoped.length}
      />

      <div className="rlb-layout" id="journal-guides">
        <section className="rlb-panel" aria-label="Journal guides">
          <div className="rlb-toolbar">
            <nav className="rlb-chips" aria-label="Filter guides by topic">
              <Link href="/blog" className={!category && !normalizedQuery ? "rlb-chip rlb-chip--active" : "rlb-chip"}>
                All
              </Link>
              {categories.map((item) => {
                const active = category?.slug === item.slug && !normalizedQuery;
                return (
                  <Link
                    key={item.slug}
                    href={`/blog/category/${item.slug}`}
                    className={active ? "rlb-chip rlb-chip--active" : "rlb-chip"}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            <form className="rlb-toolbar__search" action="/blog" method="get" role="search">
              <label className="rlb-sr" htmlFor="journal-mobile-search">
                Search Trisea Journal guides
              </label>
              <input
                id="journal-mobile-search"
                name="q"
                type="search"
                defaultValue={normalizedQuery}
                placeholder="Search the journal"
                autoComplete="off"
              />
              <button type="submit" aria-label="Search guides">
                <SearchIcon />
              </button>
            </form>
          </div>

          {normalizedQuery ? (
            <div className="rlb-result-note" role="status">
              <span>
                <strong>{scoped.length}</strong> result{scoped.length === 1 ? "" : "s"} for
                <strong> &ldquo;{normalizedQuery}&rdquo;</strong>
              </span>
              <Link href={mode === "category" && category ? `/blog/category/${category.slug}` : "/blog"}>
                Clear search
              </Link>
            </div>
          ) : null}

          {scoped.length === 0 ? (
            <EmptyState query={normalizedQuery || undefined} mode={mode} category={category} />
          ) : (
            <>
              {featurePost ? (
                <PostCard
                  post={featurePost}
                  categoryName={categoryNameFor(featurePost.category, categories)}
                  variant="feature"
                  priority
                />
              ) : null}

              {featurePost && gridPosts.length > 0 ? (
                <div className="rlb-section-head">
                  <div>
                    <span className="rlb-kicker">Fresh from the range</span>
                    <h2>Latest guides</h2>
                  </div>
                  <p>
                    {scoped.length} guide{scoped.length === 1 ? "" : "s"} across {categories.length} topics
                  </p>
                </div>
              ) : null}

              {gridPosts.length > 0 ? (
                <div className={featurePost ? "rlb-grid" : "rlb-grid rlb-grid--archive"}>
                  {gridPosts.map((post) => (
                    <PostCard
                      key={post.slug}
                      post={post}
                      categoryName={categoryNameFor(post.category, categories)}
                      priority={!featuredCount && filtered && post === gridPosts[0]}
                    />
                  ))}
                </div>
              ) : null}

              <Pagination
                basePath={basePath}
                query={normalizedQuery || undefined}
                page={currentPage}
                totalPages={totalPages}
              />
            </>
          )}

          <JournalCta />
        </section>

        <BlogSidebar
          categories={categories}
          posts={allPosts}
          activeCategory={category?.slug}
          initialQuery={normalizedQuery}
        />
      </div>
    </main>
  );
}
