"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  aim,
  facilities,
  footer,
  hero,
  intro,
  navLinks,
  plans,
  programs,
  site,
  team,
} from "@/lib/content";
import { scrollToHash } from "@/lib/scroll";
import { searchSite } from "@/lib/search";
import { IntroSlider } from "./IntroSlider";
import { JoinForm } from "./JoinForm";
import { Programs } from "./Programs";
import { TrackArrows } from "./TrackArrows";
import {
  ArrowUpRightIcon,
  AwardIcon,
  BoltIcon,
  ChatIcon,
  DownloadIcon,
  MailIcon,
  MarkLogo,
  MenuIcon,
  PlusIcon,
  SearchIcon,
} from "./icons";

const heroActionIcons = {
  mail: MailIcon,
  chat: ChatIcon,
  down: DownloadIcon,
} as const;

const coachDelays = ["0s", "0.07s", "0.14s", "0.21s", "0.28s"];

function LaneCard({ variant }: { variant: "in" | "below" }) {
  return (
    <aside className={`rl-app rl-app--${variant}`} aria-label="Book a lane">
      <p className="rl-app__title">
        {hero.laneCard.titleLine1}
        <br />
        {hero.laneCard.titleLine2}
        <span className="rl-bolt">
          <BoltIcon />
        </span>
        {hero.laneCard.titleLine3}
      </p>
      <div className="rl-stores">
        {hero.laneCard.actions.map((action) => {
          const Icon = heroActionIcons[action.icon];
          const isHash = action.href.startsWith("#");
          const dark = "dark" in action && action.dark;
          return (
            <a
              key={action.label}
              href={action.href}
              className={`rl-store${dark ? " rl-store--dark" : ""}`}
              aria-label={action.label}
              {...(isHash ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            >
              <Icon />
            </a>
          );
        })}
      </div>
    </aside>
  );
}

function SearchResults({
  query,
  results,
  onSelect,
}: {
  query: string;
  results: ReturnType<typeof searchSite>;
  onSelect: (href: string) => void;
}) {
  const trimmed = query.trim();
  if (results.length === 0) {
    return (
      <p className="rl-search__empty" role="status">
        No matches for “{trimmed}”. Try “membership”, “pistol” or “coach”.
      </p>
    );
  }
  return (
    <>
      <p className="rl-search__hint">{trimmed ? "Results" : "Quick links"}</p>
      {results.map((item) => (
        <button
          key={`${item.href}-${item.title}`}
          type="button"
          className="rl-sres"
          onClick={() => onSelect(item.href)}
        >
          <span className="rl-sres__head">
            <b>{item.title}</b>
            <i>{item.category}</i>
          </span>
          <small>{item.description}</small>
        </button>
      ))}
    </>
  );
}

export function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [interest, setInterest] = useState<string | undefined>(undefined);

  const menuRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLFormElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchSite(query), [query]);

  // Menu: close on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      if (target.closest("[data-menu-toggle]")) return;
      setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
    };
  }, [menuOpen]);

  // Desktop search panel: close when clicking outside the form.
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !searchWrapRef.current?.contains(target)) setSearchOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen]);

  // Mobile search panel: close on outside click or Escape.
  useEffect(() => {
    if (!mobileSearchOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSearchOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (mobileSearchRef.current?.contains(target)) return;
      if (target.closest("[data-search-toggle]")) return;
      setMobileSearchOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mobileSearchOpen]);

  // Reveal-on-scroll, floating dock and smooth in-page navigation.
  useEffect(() => {
    const reveals = Array.from(document.querySelectorAll<HTMLElement>(".rl-reveal"));
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.seen = "true";
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    reveals.forEach((element) => revealObserver.observe(element));

    const fallbackInterval = window.setInterval(() => {
      let remaining = 0;
      reveals.forEach((element) => {
        if (element.dataset.seen !== "true") {
          if (element.getBoundingClientRect().top < 0.94 * window.innerHeight) {
            element.dataset.seen = "true";
          } else {
            remaining += 1;
          }
        }
      });
      if (!remaining) window.clearInterval(fallbackInterval);
    }, 700);

    const dock = document.querySelector<HTMLElement>(".rl-dock");
    const ctas = document.querySelector<HTMLElement>(".rl-ctas");
    const foot = document.querySelector<HTMLElement>(".rl-foot");
    let dockObserver: IntersectionObserver | undefined;

    if (dock && ctas) {
      let passedHero = false;
      let footInView = false;
      dockObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.target === ctas) {
            passedHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          } else {
            footInView = entry.isIntersecting;
          }
          dock.dataset.show = String(passedHero && !footInView);
        });
      });
      dockObserver.observe(ctas);
      if (foot) dockObserver.observe(foot);
    }

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || event.defaultPrevented) return;
      const href = link.getAttribute("href");
      if (!href) return;
      if (scrollToHash(href)) event.preventDefault();
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      revealObserver.disconnect();
      dockObserver?.disconnect();
      window.clearInterval(fallbackInterval);
    };
  }, []);

  const toggleMenu = () => {
    const next = !menuOpen;
    setMenuOpen(next);
    if (next) {
      setMobileSearchOpen(false);
      setSearchOpen(false);
    }
  };

  const toggleMobileSearch = () => {
    const next = !mobileSearchOpen;
    setMobileSearchOpen(next);
    if (next) {
      setMenuOpen(false);
      setSearchOpen(false);
    }
  };

  const goToResult = (href: string) => {
    setSearchOpen(false);
    setMobileSearchOpen(false);
    if (href.startsWith("#")) {
      scrollToHash(href);
    } else {
      window.location.assign(href);
    }
  };

  const submitDesktopSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) {
      setSearchOpen(true);
      return;
    }
    if (results[0]) goToResult(results[0].href);
  };

  const submitMobileSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (results[0]) goToResult(results[0].href);
  };

  const onPlanClick = (planName: string) => () => setInterest(planName);

  return (
    <div className="rl-root">
      <main className="rl">
        {/* ============================ HERO ============================ */}
        <section className="rl-hero" aria-label={hero.ariaLabel}>
          <div className="rl-hero__frame">
            <Image
              className="rl-hero__img"
              src={hero.image}
              alt={hero.imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 1600px, 100vw"
            />
            <div className="rl-hero__shade" />
          </div>

          <svg className="rl-notch" viewBox="0 0 240 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H240C232 0 226 3 222 8L185 49Q178 59 166 59H74Q62 59 55 49L18 8C14 3 8 0 0 0Z" />
          </svg>

          <a href="#" className="rl-brand" aria-label={`${site.name} home`}>
            <MarkLogo />
            {site.name}
          </a>

          <nav className="rl-nav" aria-label="Main">
            <div className="rl-nav__group rl-nav__left">
              <button
                type="button"
                className="rl-circle rl-circle--ghost rl-in"
                style={{ "--d": "1.3s" } as CSSProperties}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                data-menu-toggle="true"
                onClick={toggleMenu}
              >
                <MenuIcon />
              </button>
              <div className="rl-nav__group rl-nav__links">
                {navLinks.map((link, i) =>
                  link.href.startsWith("#") ? (
                    <a
                      key={link.href}
                      href={link.href}
                      className="rl-pill rl-in"
                      style={{ "--d": `${(1.45 + 0.07 * i).toFixed(2)}s` } as CSSProperties}
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="rl-pill rl-in"
                      style={{ "--d": `${(1.45 + 0.07 * i).toFixed(2)}s` } as CSSProperties}
                    >
                      {link.label}
                    </Link>
                  ),
                )}
              </div>
            </div>

            <div className="rl-nav__group rl-nav__right">
              <form
                ref={searchWrapRef}
                className="rl-search rl-in"
                style={{ "--d": "1.2s" } as CSSProperties}
                role="search"
                onSubmit={submitDesktopSearch}
              >
                <input
                  type="search"
                  placeholder="Search here..."
                  aria-label="Search"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  aria-expanded={searchOpen}
                />
                <button type="submit" className="rl-circle rl-circle--light" aria-label="Search">
                  <SearchIcon />
                </button>
                {searchOpen ? (
                  <div className="rl-search__panel" aria-label="Search results">
                    <SearchResults query={query} results={results} onSelect={goToResult} />
                  </div>
                ) : null}
              </form>

              <button
                type="button"
                className="rl-circle rl-circle--ghost rl-in"
                style={{ "--d": "1.2s" } as CSSProperties}
                aria-label="Search"
                aria-expanded={mobileSearchOpen}
                data-search-toggle="true"
                onClick={toggleMobileSearch}
              >
                <SearchIcon />
              </button>

              <a
                href="#book"
                className="rl-book rl-arrow rl-in"
                style={{ "--d": "1.1s" } as CSSProperties}
              >
                Book Now
                <span className="rl-circle rl-circle--light">
                  <ArrowUpRightIcon />
                </span>
              </a>

              <button
                type="button"
                className="rl-burger rl-in"
                style={{ "--d": "1.1s" } as CSSProperties}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                data-menu-toggle="true"
                onClick={toggleMenu}
              >
                <MenuIcon />
              </button>
            </div>
          </nav>

          {menuOpen ? (
            <div className="rl-menu" ref={menuRef}>
              {navLinks.map((link, i) => (
                <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                  {link.label}
                  <span>0{i + 1}</span>
                </a>
              ))}
              <a href="#book" onClick={() => setMenuOpen(false)}>
                Book Now
                <span>→</span>
              </a>
            </div>
          ) : null}

          {mobileSearchOpen ? (
            <div className="rl-menu rl-menu--search" ref={mobileSearchRef}>
              <form className="rl-menu__form" role="search" onSubmit={submitMobileSearch}>
                <input
                  className="rl-menu__search"
                  type="search"
                  placeholder="Search here..."
                  aria-label="Search"
                  autoComplete="off"
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </form>
              <div className="rl-search__list" aria-live="polite">
                <SearchResults query={query} results={results} onSelect={goToResult} />
              </div>
            </div>
          ) : null}

          <div className="rl-copy">
            <h1 className="rl-h1">
              {hero.titleLine1}
              <br className="rl-br" /> {hero.titleLine2}
            </h1>
            <p className="rl-lede rl-rise" style={{ "--d": "1.7s" } as CSSProperties}>
              {hero.lede}
            </p>
            <div className="rl-ctas rl-rise" style={{ "--d": "1.85s" } as CSSProperties}>
              <a href={hero.primaryCta.href} className="rl-cta rl-cta--dark rl-arrow">
                {hero.primaryCta.label}
                <span className="rl-circle rl-circle--light">
                  <ArrowUpRightIcon />
                </span>
              </a>
              <a href={hero.secondaryCta.href} className="rl-cta rl-cta--light rl-arrow">
                {hero.secondaryCta.label}
                <span className="rl-circle rl-circle--dark">
                  <ArrowUpRightIcon />
                </span>
              </a>
            </div>
          </div>

          <LaneCard variant="in" />
        </section>

        {/* On mobile & tablet the secondary lane card sits just below the hero (reference layout). */}
        <LaneCard variant="below" />

        {/* ============================ INTRO ============================ */}
        <section className="rl-intro" id="club-intro" aria-label="Club introduction">
          <figure className="rl-card rl-card--out rl-reveal">
            <Image
              src={intro.outdoor.image}
              alt={intro.outdoor.alt}
              width={900}
              height={876}
              loading="lazy"
            />
            <span className="rl-tag">{intro.outdoor.tag}</span>
            <figcaption className="rl-card__title">{intro.outdoor.title}</figcaption>
            <a
              href={intro.outdoor.href}
              className="rl-card__go rl-arrow"
              aria-label={intro.outdoor.goLabel}
            >
              <ArrowUpRightIcon />
            </a>
          </figure>

          <div
            className="rl-intro__text rl-reveal"
            id="about-us"
            style={{ "--d": "0.1s" } as CSSProperties}
          >
            <span className="rl-tag rl-tag--dark">{intro.tag}</span>
            <h2 className="rl-h2">{intro.heading}</h2>
            <a href={intro.touch.href} className="rl-touch rl-arrow">
              {intro.touch.label}
              <ArrowUpRightIcon />
            </a>
          </div>

          <IntroSlider />

          <p
            className="rl-intro__note rl-reveal"
            style={{ "--d": "0.25s" } as CSSProperties}
          >
            {intro.note}
          </p>
        </section>

        <hr className="rl-rule" />

        {/* ============================ PROGRAMS ============================ */}
        <Programs />

        {/* ============================ FACILITIES ============================ */}
        <section className="rl-fac rl-reveal" id="facilities" aria-labelledby="fac-title">
          <span className="rl-tag rl-tag--dark rl-fac__tag">{facilities.tag}</span>
          <h2 className="rl-h2xl rl-fac__title" id="fac-title">
            {facilities.title}
          </h2>
          <div className="rl-fac__track" id="fac-track">
            {facilities.cards.map((card, i) => (
              <article
                key={card.id}
                className="rl-fcard rl-reveal"
                style={{ "--d": `${i * 0.08}s` } as CSSProperties}
              >
                <Image
                  src={card.image}
                  alt={card.title}
                  width={800}
                  height={998}
                  loading="lazy"
                />
                <span className="rl-tag rl-fcard__tag">{card.tag}</span>
                <div className="rl-fcard__glass">
                  <span className="rl-tag rl-tag--xs">{card.kicker}</span>
                  <h3 className="rl-fcard__title">{card.title}</h3>
                  <a
                    href={card.href}
                    className="rl-circle rl-circle--dark rl-arrow rl-fcard__go"
                    aria-label={card.ariaLabel}
                  >
                    <ArrowUpRightIcon />
                  </a>
                </div>
              </article>
            ))}
          </div>
          <div className="rl-fac__foot">
            <p>{facilities.foot}</p>
            <TrackArrows target="#fac-track" label={facilities.arrowsLabel} />
          </div>
        </section>

        {/* ============================ AIM ============================ */}
        <section className="rl-aim" aria-labelledby="aim-title">
          <h2 className="rl-h2xl rl-aim__title rl-reveal" id="aim-title">
            {aim.title}
          </h2>
          <div className="rl-aim__row">
            <article className="rl-exp rl-reveal">
              <Image
                src={aim.experience.image}
                alt={aim.experience.alt}
                width={1400}
                height={904}
                loading="lazy"
              />
              <span className="rl-exp__badge">
                <AwardIcon />
              </span>
              <span className="rl-exp__faces">
                <span className="rl-faces">
                  {aim.experience.faces.map((face) => (
                    <Image key={face} src={face} alt="" width={160} height={160} loading="lazy" />
                  ))}
                </span>
                <span className="rl-exp__plus">
                  <PlusIcon />
                </span>
              </span>
              <h3 className="rl-exp__title">{aim.experience.title}</h3>
              <p className="rl-exp__text">{aim.experience.text}</p>
              <a
                href={aim.experience.href}
                className="rl-exp__go rl-arrow"
                aria-label={aim.experience.goLabel}
              >
                <ArrowUpRightIcon />
              </a>
            </article>

            <article
              className="rl-gauge rl-reveal"
              style={{ "--d": "0.1s" } as CSSProperties}
            >
              <div className="rl-gauge__dial" aria-hidden="true">
                <div className="rl-gauge__face">
                  <i style={{ top: "13%", left: "50%" }}>12</i>
                  <i style={{ top: "50%", left: "87%" }}>3</i>
                  <i style={{ top: "87%", left: "50%" }}>6</i>
                  <i style={{ top: "50%", left: "13%" }}>9</i>
                  <b>{aim.gauge.hours}</b>
                  <small>{aim.gauge.minutes}</small>
                </div>
                <span className="rl-gauge__moon" />
                <span className="rl-gauge__sun" />
              </div>
              <h3 className="rl-gauge__title">{aim.gauge.title}</h3>
            </article>

            <div className="rl-aim__minis">
              <article
                className="rl-mini rl-reveal"
                style={{ "--d": "0.18s" } as CSSProperties}
              >
                <Image
                  src={aim.mini.image}
                  alt={aim.mini.alt}
                  width={700}
                  height={545}
                  loading="lazy"
                />
                <span className="rl-mini__plus">
                  <PlusIcon />
                </span>
                <Image
                  className="rl-mini__face"
                  src={aim.mini.face}
                  alt=""
                  width={160}
                  height={160}
                  loading="lazy"
                />
                <h3 className="rl-mini__title">{aim.mini.title}</h3>
              </article>
            </div>

            <p
              className="rl-aim__text rl-reveal"
              style={{ "--d": "0.2s" } as CSSProperties}
            >
              {aim.text.before}
              <mark>{aim.text.mark1}</mark>
              {aim.text.middle}
              <mark>{aim.text.mark2}</mark>
              {aim.text.after}
            </p>
          </div>
        </section>

        {/* ============================ PLANS ============================ */}
        <section className="rl-plans" id="membership" aria-labelledby="plans-title">
          <h2 className="rl-h2xl rl-plans__title rl-reveal" id="plans-title">
            {plans.title}
          </h2>
          <div className="rl-plans__row">
            {plans.list.map((plan, i) => (
              <article
                key={plan.id}
                className={`rl-plan rl-plan--${plan.tone} rl-reveal`}
                style={{ "--d": `${i * 0.1}s` } as CSSProperties}
              >
                <Image src={plan.image} alt="" width={900} height={800} loading="lazy" />
                <span className="rl-plan__badge">{plan.badge}</span>
                <span className="rl-plan__rec">
                  <span className="rl-faces">
                    {plan.recommenders.map((face) => (
                      <Image key={face} src={face} alt="" width={160} height={160} loading="lazy" />
                    ))}
                  </span>
                  <span>{plan.recommendedBy}</span>
                </span>
                <span className="rl-plan__expiry">{plan.expiry}</span>
                <h3 className="rl-plan__title">
                  {plan.titleLine1}
                  <br />
                  {plan.titleLine2}
                </h3>
                <p className="rl-plan__sub">{plan.sub}</p>
                <p className="rl-plan__price">
                  <b>{plan.price}</b>
                  <span>{plan.period}</span>
                </p>
                <a
                  href="#contact"
                  className="rl-plan__go rl-arrow"
                  aria-label={plan.ariaLabel}
                  onClick={onPlanClick(plan.name)}
                >
                  <ArrowUpRightIcon />
                </a>
              </article>
            ))}
          </div>
        </section>

        {/* ============================ TEAM ============================ */}
        <section className="rl-team" id="team" aria-labelledby="team-title">
          <h2 className="rl-team__title rl-reveal" id="team-title">
            {team.title}
          </h2>
          <p className="rl-team__sub rl-reveal">{team.sub}</p>
          <div className="rl-team__track" id="team-track">
            {team.coaches.slice(0, 2).map((coach, i) => (
              <article
                key={coach.name}
                className="rl-coach rl-reveal"
                style={{ "--d": coachDelays[i] } as CSSProperties}
              >
                <Image
                  src={coach.image}
                  alt={`${coach.name}, ${coach.role}`}
                  width={760}
                  height={760}
                  loading="lazy"
                />
                <div className="rl-coach__glass">
                  <h3>{coach.name}</h3>
                  <p>{coach.role}</p>
                </div>
              </article>
            ))}

            <article
              className="rl-coach rl-coach--join rl-reveal"
              style={{ "--d": coachDelays[2] } as CSSProperties}
            >
              <Image
                src={team.join.image}
                alt=""
                width={800}
                height={800}
                loading="lazy"
              />
              <h3>{team.join.title}</h3>
              <a href={team.join.href} className="rl-coach__join rl-arrow">
                {team.join.cta}
                <ArrowUpRightIcon />
              </a>
            </article>

            {team.coaches.slice(2).map((coach, i) => (
              <article
                key={coach.name}
                className="rl-coach rl-reveal"
                style={{ "--d": coachDelays[i + 3] } as CSSProperties}
              >
                <Image
                  src={coach.image}
                  alt={`${coach.name}, ${coach.role}`}
                  width={760}
                  height={760}
                  loading="lazy"
                />
                <div className="rl-coach__glass">
                  <h3>{coach.name}</h3>
                  <p>{coach.role}</p>
                </div>
              </article>
            ))}
          </div>
          <TrackArrows
            target="#team-track"
            label={team.arrowsLabel}
            className="rl-team__arrows"
          />
        </section>

        {/* ============================ FOOTER ============================ */}
        <footer className="rl-foot rl-reveal" id="contact">
          <a href="#" className="rl-foot__brand">
            <MarkLogo />
            {site.name}
          </a>
          <p className="rl-foot__tagline">
            <mark>Your Aim,</mark> Your Way: Modern <mark>Shooting Ranges</mark> for
            Every Passion
          </p>

          <nav className="rl-foot__col rl-foot__col--fac" aria-label="Facilities">
            <h3>{footer.facilities.title}</h3>
            {footer.facilities.links.map((link) => (
              <a key={link.label} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <nav className="rl-foot__col rl-foot__col--about" aria-label="About">
            <h3>{footer.about.title}</h3>
            {footer.about.links.map((link) => (
              <a key={link.label} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <nav className="rl-foot__col rl-foot__col--social" aria-label="Social">
            <h3>{footer.social.title}</h3>
            {footer.social.links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="rl-foot__pill"
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <JoinForm interest={interest} />

          <p className="rl-foot__legal">
            {footer.legal.map((item, i) => (
              <Fragment key={item.href}>
                {i > 0 ? " " : null}
                <Link href={item.href}>{item.label}</Link>
              </Fragment>
            ))}
          </p>
          <p className="rl-foot__copy">{footer.copyright}</p>
        </footer>

        <a
          href="#book"
          className="rl-cta rl-cta--dark rl-arrow rl-dock"
          data-show="false"
          aria-label="Book Now"
        >
          Book Now
          <span className="rl-circle rl-circle--light">
            <ArrowUpRightIcon />
          </span>
        </a>
      </main>
    </div>
  );
}
