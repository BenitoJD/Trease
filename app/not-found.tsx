import Link from "next/link";
import { MarkLogo } from "@/components/icons";
import { site } from "@/lib/content";

export default function NotFound() {
  return (
    <div className="rl-root">
      <main className="rl rl-legal">
        <div className="rl-legal__bar">
          <Link href="/" className="rl-legal__brand" aria-label={`${site.name} home`}>
            <MarkLogo />
            {site.name}
          </Link>
        </div>
        <article className="rl-legal__card">
          <h1>Page not found</h1>
          <p className="rl-legal__meta">Error 404</p>
          <p>
            The page you were looking for has moved or never existed. Head back to the home page
            to explore our 10m air rifle and air pistol ranges.
          </p>
          <p className="rl-legal__actions">
            <Link href="/" className="rl-legal__back">
              Back to home
            </Link>
          </p>
        </article>
      </main>
    </div>
  );
}
