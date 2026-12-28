"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { programs } from "@/lib/content";
import { Arrows } from "./Arrows";
import { ArrowUpRightIcon, CursorIcon, MarkLogo } from "./icons";
import { ShareButton } from "./ShareButton";

export function Programs() {
  const [tab, setTab] = useState<number>(programs.defaultTab);
  const [slide, setSlide] = useState(0);

  const program = programs.list[tab];
  const gallery = programs.gallery;

  const step = (delta: number) =>
    setSlide((current) => (current + delta + gallery.length) % gallery.length);

  return (
    <section className="rl-programs" id="offer" aria-label={programs.ariaLabel}>
      <span className="rl-mark rl-reveal" aria-hidden="true">
        <MarkLogo />
      </span>

      <div className="rl-tabs rl-reveal" role="tablist" aria-label={programs.ariaLabel}>
        {programs.list.map((item, i) => (
          <button
            key={item.tab}
            type="button"
            role="tab"
            aria-selected={tab === i}
            className="rl-tab"
            onClick={() => setTab(i)}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <div id="book" className="rl-prog rl-reveal" style={{ "--d": "0.15s" } as CSSProperties}>
        <div className="rl-prog__media">
          {gallery.map((image, i) => (
            <Image
              key={image.src}
              src={image.src}
              alt={i === slide ? image.alt : ""}
              aria-hidden={i !== slide}
              data-on={i === slide}
              width={760}
              height={1017}
              loading="lazy"
            />
          ))}
        </div>
        <div className="rl-prog__body">
          <h3 className="rl-prog__title">{program.title}</h3>
          <p className="rl-prog__text">{program.text}</p>
          <a
            href={program.ctaHref}
            className="rl-cta rl-cta--dark rl-arrow rl-prog__cta"
          >
            {program.ctaLabel}
            <span className="rl-circle rl-circle--light">
              <ArrowUpRightIcon />
            </span>
          </a>
          <p className="rl-prog__count" aria-live="polite">
            {slide + 1} <span>/ {gallery.length}</span>
          </p>
        </div>
      </div>

      <Arrows
        className="rl-prog__arrows"
        label="Program slides"
        onPrev={() => step(-1)}
        onNext={() => step(1)}
      />

      <h2
        className="rl-h2xl rl-programs__title rl-reveal"
        style={{ "--d": "0.1s" } as CSSProperties}
      >
        {programs.title}
      </h2>

      <div className="rl-refer rl-reveal" style={{ "--d": "0.2s" } as CSSProperties}>
        <p className="rl-refer__title">{programs.refer.title}</p>
        <ShareButton />
        <span className="rl-refer__cursor" aria-hidden="true">
          <CursorIcon />
        </span>
        <span className="rl-faces rl-refer__faces">
          {programs.refer.faces.map((face) => (
            <Image key={face} src={face} alt="" width={160} height={160} loading="lazy" />
          ))}
        </span>
      </div>
    </section>
  );
}
