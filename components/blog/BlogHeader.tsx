"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRightIcon,
  CloseIcon,
  MarkLogo,
  MenuIcon,
} from "@/components/icons";
import { site } from "@/lib/content";

const links = [
  { label: "Journal", href: "/blog", active: true },
  { label: "About Us", href: "/#about-us" },
  { label: "Offer", href: "/#offer" },
  { label: "Facilities", href: "/#facilities" },
  { label: "Membership", href: "/#membership" },
];

export function BlogHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="rlb-head">
      <div className="rlb-head__bar">
        <Link href="/" className="rlb-head__brand" aria-label={`${site.name} home`}>
          <MarkLogo />
          <span>{site.name}</span>
        </Link>

        <nav className="rlb-head__nav" aria-label="Main navigation">
          {links.map((link) =>
            link.active ? (
              <Link
                key={link.href}
                href={link.href}
                className="rlb-head__link rlb-head__link--active"
                aria-current="page"
              >
                {link.label}
              </Link>
            ) : (
              <Link key={link.href} href={link.href} className="rlb-head__link">
                {link.label}
              </Link>
            ),
          )}
        </nav>

        <div className="rlb-head__actions">
          <Link href="/#contact" className="rlb-head__book">
            Book a lane
            <span className="rlb-head__book-circle">
              <ArrowUpRightIcon />
            </span>
          </Link>
          <button
            type="button"
            className="rlb-head__burger"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="rlb-mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="rlb-head__menu" id="rlb-mobile-menu">
          <nav aria-label="Mobile navigation">
            {links.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                className={link.active ? "rlb-head__menu-link rlb-head__menu-link--active" : "rlb-head__menu-link"}
                onClick={() => setOpen(false)}
              >
                <span>{link.label}</span>
                <span className="rlb-head__menu-num">0{index + 1}</span>
              </Link>
            ))}
            <Link href="/#contact" className="rlb-head__menu-cta" onClick={() => setOpen(false)}>
              Book a lane
              <ArrowUpRightIcon />
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
