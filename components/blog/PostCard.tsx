import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/icons";
import { formatBlogDate } from "@/lib/blog/format";
import type { BlogPost } from "@/lib/blog/types";

type PostCardProps = {
  post: BlogPost;
  categoryName: string;
  variant?: "grid" | "feature";
  priority?: boolean;
};

export function PostCard({
  post,
  categoryName,
  variant = "grid",
  priority = false,
}: PostCardProps) {
  const href = `/blog/${post.slug}`;

  if (variant === "feature") {
    return (
      <article className="rlb-feature">
        <Link href={href} className="rlb-feature__link" aria-label={post.title}>
          <Image
            className="rlb-feature__img"
            src={post.heroImage.src}
            alt={post.heroImage.alt}
            fill
            priority={priority}
            sizes="(min-width: 1100px) 820px, 100vw"
          />
          <span className="rlb-feature__shade" aria-hidden="true" />
          <span className="rlb-feature__content">
            <span className="rlb-pill rlb-pill--light">{categoryName}</span>
            <h2 className="rlb-feature__title">{post.title}</h2>
            <span className="rlb-feature__excerpt">{post.excerpt}</span>
            <span className="rlb-feature__meta">
              <span>{formatBlogDate(post.publishedAt)}</span>
              <i aria-hidden="true" />
              <span>{post.readTimeMinutes} min read</span>
              <span className="rlb-feature__go">
                Read guide
                <ArrowUpRightIcon />
              </span>
            </span>
          </span>
        </Link>
      </article>
    );
  }

  return (
    <article className="rlb-card">
      <Link href={href} className="rlb-card__link" aria-label={post.title}>
        <div className="rlb-card__media">
          <Image
            src={post.heroImage.src}
            alt={post.heroImage.alt}
            fill
            sizes="(min-width: 1100px) 360px, (min-width: 700px) 50vw, 100vw"
          />
          <span className="rlb-card__tag">{categoryName}</span>
        </div>
        <div className="rlb-card__body">
          <p className="rlb-card__meta">
            <span>{formatBlogDate(post.publishedAt)}</span>
            <i aria-hidden="true" />
            <span>{post.readTimeMinutes} min read</span>
          </p>
          <h3 className="rlb-card__title">{post.title}</h3>
          <p className="rlb-card__excerpt">{post.excerpt}</p>
          <span className="rlb-card__foot">
            Read guide
            <span className="rlb-card__arrow">
              <ArrowUpRightIcon />
            </span>
          </span>
        </div>
      </Link>
    </article>
  );
}
