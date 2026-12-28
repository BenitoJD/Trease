"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { intro } from "@/lib/content";
import { Arrows } from "./Arrows";

export function IntroSlider() {
  const slides = intro.slides;
  const [index, setIndex] = useState(0);

  const step = (delta: number) =>
    setIndex((current) => (current + delta + slides.length) % slides.length);

  return (
    <>
      <Arrows
        className="rl-intro__arrows"
        label="Facility slides"
        onPrev={() => step(-1)}
        onNext={() => step(1)}
      />
      <figure
        className="rl-card rl-card--in rl-reveal"
        style={{ "--d": "0.2s" } as CSSProperties}
      >
        {slides.map((slide, i) => (
          <Image
            key={slide.src}
            src={slide.src}
            alt={i === index ? slide.alt : ""}
            aria-hidden={i !== index}
            data-on={i === index}
            width={860}
            height={724}
            loading="lazy"
          />
        ))}
        <span className="rl-tag">{intro.slidesTag}</span>
        <figcaption className="rl-card__title" aria-live="polite">
          {slides[index].label}
        </figcaption>
      </figure>
    </>
  );
}
