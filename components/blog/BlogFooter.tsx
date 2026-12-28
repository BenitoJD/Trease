import Link from "next/link";
import { ArrowUpRightIcon, MarkLogo } from "@/components/icons";
import { footer, site } from "@/lib/content";

export function BlogFooter() {
  return (
    <footer className="rlb-foot">
      <div className="rlb-foot__top">
        <div className="rlb-foot__brand-block">
          <Link href="/" className="rlb-foot__brand" aria-label={`${site.name} home`}>
            <MarkLogo />
            {site.name}
          </Link>
          <p className="rlb-foot__tagline">
            Calm guides for <mark>steady shooters</mark> and thoughtful parents.
          </p>
          <Link href="/#contact" className="rlb-foot__cta">
            Book a lane
            <span>
              <ArrowUpRightIcon />
            </span>
          </Link>
        </div>

        <nav className="rlb-foot__col" aria-label="Explore Trisea Club">
          <h2>Explore</h2>
          <Link href="/">Home</Link>
          <Link href="/#about-us">About Us</Link>
          <Link href="/#offer">Programs</Link>
          <Link href="/#facilities">Facilities</Link>
          <Link href="/#membership">Membership</Link>
          <Link href="/blog">Journal</Link>
        </nav>

        <nav className="rlb-foot__col" aria-label="Journal topics">
          <h2>Journal</h2>
          <Link href="/blog">All guides</Link>
          <Link href="/blog/category/beginners">Beginners</Link>
          <Link href="/blog/category/training">Training</Link>
          <Link href="/blog/category/gear">Gear &amp; Equipment</Link>
          <Link href="/blog/category/competition">Competition</Link>
          <Link href="/blog/category/juniors">Juniors &amp; Parents</Link>
        </nav>

        <nav className="rlb-foot__col" aria-label="Social links">
          <h2>Social</h2>
          {footer.social.links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="rlb-foot__col rlb-foot__col--contact">
          <h2>Reach the club</h2>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer">
            WhatsApp · {site.phoneDisplay}
          </a>
          <p>10m air rifle and 10m air pistol lanes, coaching and membership in India.</p>
        </div>
      </div>

      <div className="rlb-foot__bottom">
        <p>{footer.copyright}</p>
        <div className="rlb-foot__legal">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms</Link>
          <a href="/blog/rss.xml">RSS feed</a>
        </div>
      </div>
    </footer>
  );
}
