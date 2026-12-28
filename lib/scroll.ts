export function scrollToHash(href: string): boolean {
  const id = href.replace(/^#/, "");
  const target = id ? document.getElementById(id) : document.body;
  if (!target) return false;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";

  if (id) {
    target.scrollIntoView({ behavior, block: "start" });
    history.replaceState(null, "", `#${id}`);
  } else {
    window.scrollTo({ top: 0, behavior });
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  return true;
}
