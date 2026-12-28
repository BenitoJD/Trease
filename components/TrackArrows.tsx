"use client";

import { Arrows } from "./Arrows";

type TrackArrowsProps = {
  target: string;
  label: string;
  className?: string;
};

export function TrackArrows({ target, label, className }: TrackArrowsProps) {
  const scrollTrack = (direction: number) => {
    const track = document.querySelector<HTMLElement>(target);
    const first = track?.firstElementChild as HTMLElement | null | undefined;
    if (track && first) {
      track.scrollBy({
        left: direction * (first.offsetWidth + 8),
        behavior: "smooth",
      });
    }
  };

  return (
    <Arrows
      className={className}
      label={label}
      onPrev={() => scrollTrack(-1)}
      onNext={() => scrollTrack(1)}
    />
  );
}
