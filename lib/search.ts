import { facilities, plans, programs, team } from "./content";

export type SearchItem = {
  title: string;
  category: string;
  description: string;
  href: string;
  keywords: string;
};

const quickLinks: SearchItem[] = [
  {
    title: "Trisea Journal",
    category: "Blog",
    description: "10m air rifle and air pistol guides for shooters and parents",
    href: "/blog",
    keywords:
      "blog journal guides articles advice training gear competition juniors parents air rifle air pistol",
  },
  {
    title: "About Trisea Club",
    category: "About",
    description: "Who we are and why we shoot",
    href: "#about-us",
    keywords: "about club welcome mission vision community",
  },
  {
    title: "Programs & courses",
    category: "Offer",
    description: "Competition, training and friendly matches",
    href: "#offer",
    keywords: "offer programs courses competition training friendly match book",
  },
  {
    title: "Facilities",
    category: "Facilities",
    description: "10m air rifle, air pistol, finals range and academy",
    href: "#facilities",
    keywords: "facilities range lanes targets electronic",
  },
  {
    title: "Membership plans",
    category: "Membership",
    description: "Junior and adult club memberships",
    href: "#membership",
    keywords: "membership membership plans price junior adult package",
  },
  {
    title: "Join Trisea Club",
    category: "Contact",
    description: "Get in touch and start your shooting journey",
    href: "#contact",
    keywords:
      "contact join email book now get in touch start aiming whatsapp phone deju 94881 70103",
  },
];

export const searchIndex: SearchItem[] = [
  ...quickLinks,
  ...programs.list.map((program) => ({
    title: `${program.tab} program`,
    category: "Offer",
    description: program.title,
    href: "#book",
    keywords: `${program.tab} ${program.text} ${program.ctaLabel}`,
  })),
  ...facilities.cards.map((card) => ({
    title: `${card.tag} · ${card.title}`,
    category: "Facilities",
    description: `${card.kicker} · ${card.tag}`,
    href: "#facilities",
    keywords: `${card.tag} ${card.kicker} ${card.title} ${card.ariaLabel}`,
  })),
  ...plans.list.map((plan) => ({
    title: plan.name,
    category: "Membership",
    description: `${plan.price} ${plan.period} · ${plan.expiry}`,
    href: "#membership",
    keywords: `${plan.name} ${plan.sub} ${plan.badge} ${plan.price} ${plan.expiry} membership plan`,
  })),
  {
    title: "Coaching team",
    category: "Team",
    description: "Meet our air rifle and air pistol coaches",
    href: "#team",
    keywords: `team coaches staff ${team.coaches
      .map((coach) => `${coach.name} ${coach.role}`)
      .join(" ")}`,
  },
];

export function searchSite(query: string, limit = 6): SearchItem[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return quickLinks;

  const tokens = trimmed.split(/\s+/).filter(Boolean);

  return searchIndex
    .map((item) => {
      const haystack = `${item.title} ${item.category} ${item.description} ${item.keywords}`.toLowerCase();
      if (!tokens.every((token) => haystack.includes(token))) return null;

      const title = item.title.toLowerCase();
      const titleWords = title.split(/[^a-z0-9]+/).filter(Boolean);
      let score = 0;
      for (const token of tokens) {
        if (titleWords.includes(token)) {
          score += 8; // whole-word title match ranks highest
          if (title.startsWith(token)) score += 2;
        } else if (title.includes(token)) {
          score += 4; // partial title match (e.g. "juniors")
        }
        if (item.keywords.toLowerCase().includes(token)) score += 1;
      }
      return { item, score };
    })
    .filter((entry): entry is { item: SearchItem; score: number } => entry !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}
