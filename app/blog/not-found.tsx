import Link from "next/link";
import { ArrowUpRightIcon, MarkLogo } from "@/components/icons";

export default function BlogNotFound() {
  return (
    <main className="rlb-main">
      <section className="rlb-hero rlb-hero--compact rlb-hero--notfound">
        <div className="rlb-hero__copy">
          <span className="rlb-eyebrow">
            <i aria-hidden="true" />
            Error 404
          </span>
          <h1 className="rlb-hero__title">
            That guide is not on the <em>range today.</em>
          </h1>
          <p className="rlb-hero__lede">
            The address may have changed or the article may not be published yet. Browse the
            journal for training notes, gear guides and match-day advice.
          </p>
          <div className="rlb-hero__actions">
            <Link href="/blog" className="rlb-btn rlb-btn--light">
              Back to the journal
              <span className="rlb-btn__circle">
                <ArrowUpRightIcon />
              </span>
            </Link>
            <Link href="/" className="rlb-text-link rlb-text-link--light">
              Visit Trisea Club
              <ArrowUpRightIcon />
            </Link>
          </div>
        </div>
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
            <span>Trisea Journal</span>
          </div>
        </div>
      </section>
    </main>
  );
}
