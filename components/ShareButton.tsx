"use client";

import { useEffect, useRef, useState } from "react";
import { programs, site } from "@/lib/content";
import { ShareIcon } from "./icons";

export function ShareButton() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: site.name, url });
        return;
      } catch (error) {
        // The visitor dismissed the native share sheet, so do not copy anything.
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Otherwise fall through to the clipboard fallback below.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* Clipboard is unavailable. */
    }
  };

  return (
    <button type="button" className="rl-refer__share" onClick={share} aria-live="polite">
      <ShareIcon />
      {copied ? programs.refer.copiedLabel : programs.refer.shareLabel}
    </button>
  );
}
