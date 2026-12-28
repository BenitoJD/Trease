import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/lib/content";
import { MarkLogo } from "./icons";

type LegalPageProps = {
  title: string;
  updated: string;
  children: ReactNode;
};

export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <div className="rl-root">
      <main className="rl rl-legal">
        <div className="rl-legal__bar">
          <Link href="/" className="rl-legal__brand" aria-label={`${site.name} home`}>
            <MarkLogo />
            {site.name}
          </Link>
          <Link href="/" className="rl-legal__back">
            Back to home
          </Link>
        </div>
        <article className="rl-legal__card">
          <h1>{title}</h1>
          <p className="rl-legal__meta">Last updated: {updated}</p>
          {children}
        </article>
      </main>
    </div>
  );
}
