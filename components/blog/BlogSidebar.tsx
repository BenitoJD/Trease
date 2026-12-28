import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, SearchIcon } from "@/components/icons";
import { formatBlogDate } from "@/lib/blog/format";
import type { BlogCategory, BlogPost } from "@/lib/blog/types";

type BlogSidebarProps = {
  categories: BlogCategory[];
  posts: BlogPost[];
  activeCategory?: string;
  initialQuery?: string;
};

export function BlogSidebar({
  categories,
  posts,
  activeCategory,
  initialQuery = "",
}: BlogSidebarProps) {
  const recent = posts.slice(0, 4);
  const counts = new Map<string, number>();
  for (const post of posts) {
    counts.set(post.category, (counts.get(post.category) || 0) + 1);
  }

  return (
    <aside className="rlb-side" aria-label="Journal sidebar">
      <section className="rlb-side__card" aria-labelledby="journal-search">
        <h2 className="rlb-side__title" id="journal-search">
          Search the journal
        </h2>
        <form className="rlb-side__search" action="/blog" method="get" role="search">
          <label className="rlb-sr" htmlFor="journal-search-input">
            Search Trisea Journal guides
          </label>
          <input
            id="journal-search-input"
            name="q"
            type="search"
            defaultValue={initialQuery}
            placeholder="Search guides, gear, match day"
            autoComplete="off"
          />
          <button type="submit" aria-label="Search guides">
            <SearchIcon />
          </button>
        </form>
      </section>

      <section className="rlb-side__card" aria-labelledby="journal-topics">
        <h2 className="rlb-side__title" id="journal-topics">
          Topics
        </h2>
        <ul className="rlb-topics">
          <li>
            <Link
              href="/blog"
              className={!activeCategory ? "rlb-topics__link rlb-topics__link--active" : "rlb-topics__link"}
            >
              <span>All guides</span>
              <span className="rlb-topics__count">{posts.length}</span>
            </Link>
          </li>
          {categories.map((category) => (
            <li key={category.slug}>
              <Link
                href={`/blog/category/${category.slug}`}
                className={
                  activeCategory === category.slug
                    ? "rlb-topics__link rlb-topics__link--active"
                    : "rlb-topics__link"
                }
              >
                <span>{category.name}</span>
                <span className="rlb-topics__count">{counts.get(category.slug) || 0}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {recent.length ? (
        <section className="rlb-side__card" aria-labelledby="journal-recent">
          <h2 className="rlb-side__title" id="journal-recent">
            Latest guides
          </h2>
          <div className="rlb-recent">
            {recent.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`} className="rlb-recent__item">
                <span className="rlb-recent__media">
                  <Image
                    src={post.heroImage.src}
                    alt=""
                    fill
                    sizes="76px"
                  />
                </span>
                <span className="rlb-recent__text">
                  <span className="rlb-recent__title">{post.title}</span>
                  <span className="rlb-recent__date">{formatBlogDate(post.publishedAt, { short: true })}</span>
                </span>
              </Link>
            ))}
          </div>
          <a href="/blog/rss.xml" className="rlb-side__rss">
            Follow the RSS feed
            <ArrowUpRightIcon />
          </a>
        </section>
      ) : null}

      <section className="rlb-side__promo" aria-labelledby="journal-side-cta">
        <span className="rlb-side__promo-kicker">At the club</span>
        <h2 id="journal-side-cta">New to 10m shooting?</h2>
        <p>
          Start with a supervised lane, safe club equipment and a coach who can help you choose
          between air rifle and air pistol.
        </p>
        <div className="rlb-side__promo-actions">
          <Link href="/#contact" className="rlb-btn rlb-btn--light">
            Book a lane
            <span className="rlb-btn__circle">
              <ArrowUpRightIcon />
            </span>
          </Link>
          <Link href="/#membership" className="rlb-text-link rlb-text-link--light">
            View memberships
            <ArrowUpRightIcon />
          </Link>
        </div>
      </section>

      <section className="rlb-side__card rlb-side__card--note" aria-label="Photo credits">
        <p>
          Every photograph in the journal carries its author, source and open licence. Look for
          the credit line below each image.
        </p>
      </section>
    </aside>
  );
}
