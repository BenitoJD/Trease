"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

type ArrowsProps = {
  onPrev: () => void;
  onNext: () => void;
  label: string;
  className?: string;
};

export function Arrows({ onPrev, onNext, label, className = "" }: ArrowsProps) {
  return (
    <div className={`rl-arrows ${className}`.trim()} role="group" aria-label={label}>
      <button type="button" className="rl-arrows__btn" onClick={onPrev} aria-label="Previous">
        <ArrowLeftIcon />
      </button>
      <button
        type="button"
        className="rl-arrows__btn rl-arrows__btn--dark"
        onClick={onNext}
        aria-label="Next"
      >
        <ArrowRightIcon />
      </button>
    </div>
  );
}
