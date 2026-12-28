export const site = {
  name: "Trisea Club",
  shortName: "Trisea",
  domain: "trisea.club",
  url: "https://trisea.club",
  email: "deju@trisea.club",
  phoneDisplay: "+91 94881 70103",
  phoneE164: "+919488170103",
  whatsappUrl: "https://wa.me/919488170103",
  title: "Trisea Club | 10m Air Rifle & Air Pistol Shooting Club",
  description:
    "Trisea Club is a 10m air rifle and 10m air pistol shooting club. Book a lane, join a course or choose a membership and train with expert coaches.",
} as const;

export type NavLink = { label: string; href: string };

export const navLinks: NavLink[] = [
  { label: "About Us", href: "#about-us" },
  { label: "Offer", href: "#offer" },
  { label: "Facilities", href: "#facilities" },
  { label: "Membership", href: "#membership" },
  { label: "Blog", href: "/blog" },
];

export const hero = {
  ariaLabel: "Trisea Club",
  image: "/media/hero.jpg",
  imageAlt: "Indian 10m air pistol athlete taking aim at an indoor range",
  titleLine1: "Breathe, Focus, and Rediscover",
  titleLine2: "Life’s simple Pleasures",
  lede: "Discover the calm of 10m air rifle and air pistol shooting, and let every moment at Trisea Club remind you of the joy of true focus.",
  primaryCta: { label: "Book Now", href: "#book" },
  secondaryCta: { label: "Join our course", href: "#offer" },
  laneCard: {
    titleLine1: "Book",
    titleLine2: "Our",
    titleLine3: "Lane",
    actions: [
      {
        label: "Email Trisea Club",
        href: "mailto:deju@trisea.club?subject=Book%20a%20lane%20at%20Trisea%20Club",
        icon: "mail" as const,
      },
      {
        label: "Chat on WhatsApp",
        href: "https://wa.me/919488170103?text=I%27d%20like%20to%20book%20a%20lane%20at%20Trisea%20Club",
        icon: "chat" as const,
      },
      {
        label: "Book a lane",
        href: "#book",
        icon: "down" as const,
        dark: true,
      },
    ],
  },
} as const;

export const intro = {
  outdoor: {
    image: "/media/intro-outdoor.jpg",
    alt: "Young Indian air rifle athlete holding his rifle at an indoor range",
    tag: "Air Rifle Range",
    title: "A calm, precision-built home for every shooter",
    href: "#facilities",
    goLabel: "See the air rifle range",
  },
  tag: "Shooting club",
  heading:
    "Welcome to Trisea Club, where we inspire shooters of every age to breathe, focus, and reach new heights.",
  touch: { label: "Get in touch", href: "#contact" },
  slidesTag: "Indoor",
  slides: [
    {
      src: "/media/intro-indoor.jpg",
      label: "Air rifle line",
      alt: "Two Indian women air rifle athletes holding their rifles at an indoor range",
    },
    {
      src: "/media/intro-2.jpg",
      label: "Air rifle champions",
      alt: "Indian air rifle champions Abhinav Bindra and Gagan Narang with their gold medals",
    },
    {
      src: "/media/intro-3.jpg",
      label: "Finals range",
      alt: "Two Indian air rifle athletes in full competition gear on the range",
    },
  ],
  note: "Explore the ideal space to focus, train, and reach new heights. Where calm meets precision.",
} as const;

export type Program = {
  tab: string;
  title: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
};

export const programs = {
  ariaLabel: "Programs",
  markLabel: "Trisea Club",
  tabs: ["Competition", "Training", "Friendly match"],
  defaultTab: 1,
  list: [
    {
      tab: "Competition",
      title:
        "Compete on a true 10m stage with electronic targets and match-day precision",
      text: "From club leagues to national events, our lanes are built for fair, focused competition.",
      ctaLabel: "Book a Lane",
      ctaHref: "#contact",
    },
    {
      tab: "Training",
      title: "We provide premium 10m lanes for both individual and group training",
      text: "Our advanced shooting facilities offer air rifle and air pistol lanes for every athlete.",
      ctaLabel: "Book a Lane",
      ctaHref: "#contact",
    },
    {
      tab: "Friendly match",
      title: "Share the range with friends, family, and fellow club members",
      text: "Book a lane, bring a friend, and enjoy a relaxed hour of 10m air rifle or air pistol shooting.",
      ctaLabel: "Book a Lane",
      ctaHref: "#contact",
    },
  ] satisfies Program[],
  gallery: [
    {
      src: "/media/prog-1.jpg",
      alt: "Indian air rifle athlete holding her rifle at an indoor range",
    },
    {
      src: "/media/prog-2.jpg",
      alt: "Indian air pistol athlete holding his pistol and medal",
    },
    {
      src: "/media/prog-3.jpg",
      alt: "Indian air rifle athlete in full competition gear at Paris 2024",
    },
    {
      src: "/media/prog-4.jpg",
      alt: "Indian air rifle athlete smiling with her rifle on the range",
    },
    {
      src: "/media/prog-5.jpg",
      alt: "Indian rifle athlete with her gold medal at the South Asian Games",
    },
  ],
  title: "Discover Excellence in Air Rifle, Air Pistol, and Beyond",
  refer: {
    title: "Refer a friend",
    shareLabel: "Share link",
    copiedLabel: "Link copied",
    faces: [
      "/media/avatar-1.jpg",
      "/media/avatar-2.jpg",
      "/media/avatar-3.jpg",
      "/media/avatar-4.jpg",
    ],
  },
} as const;

export type Facility = {
  id: string;
  image: string;
  tag: string;
  kicker: string;
  title: string;
  ariaLabel: string;
  href: string;
};

export const facilities = {
  tag: "Facilities",
  title: "Explore Our Facilities",
  foot: "Reserve a lane for individual practice, squad sessions, or personalised coaching to elevate your performance.",
  arrowsLabel: "Facilities",
  cards: [
    {
      id: "air-rifle",
      image: "/media/fac-1.jpg",
      tag: "Air Rifle",
      kicker: "10m range",
      title: "State-of-the-Art 10m Lanes for Every Air Rifle Athlete",
      ariaLabel: "Open Air Rifle range",
      href: "#book",
    },
    {
      id: "air-pistol",
      image: "/media/fac-2.jpg",
      tag: "Air Pistol",
      kicker: "10m range",
      title: "Precision Air Pistol Lanes for Training and Match Play",
      ariaLabel: "Open Air Pistol lanes",
      href: "#book",
    },
    {
      id: "finals-range",
      image: "/media/fac-3.jpg",
      tag: "Finals Range",
      kicker: "Competition",
      title: "Electronic Targets and a Finals Range Built for Match Day",
      ariaLabel: "Open Finals range",
      href: "#book",
    },
    {
      id: "academy",
      image: "/media/fac-4.jpg",
      tag: "Training Academy",
      kicker: "Coaching",
      title: "Expert Coaching for Beginners, Juniors, and Squads",
      ariaLabel: "Open Training Academy",
      href: "#book",
    },
  ] satisfies Facility[],
} as const;

export const aim = {
  title: "We aim to empower shooters by instilling confidence",
  experience: {
    image: "/media/exp.jpg",
    alt: "Indian 10m air pistol champions holding the national flag with their medals",
    title: "Experience",
    text: "Our coaching staff has over 12 years of experience",
    href: "#about-us",
    goLabel: "About our coaching staff",
    faces: ["/media/avatar-5.jpg", "/media/avatar-6.jpg", "/media/avatar-3.jpg"],
  },
  gauge: {
    title: "Comprehensive Solutions",
    hours: "07hr",
    minutes: "16min",
  },
  mini: {
    image: "/media/mini.jpg",
    alt: "Two Indian air rifle athletes in competition gear on the range",
    title: "Attention to Detail",
    face: "/media/avatar-4.jpg",
  },
  text: {
    before: "Providing ",
    mark1: "specialized",
    middle: " training to help shooters reach peak ",
    mark2: "performance",
    after: " and transform their potential",
  },
} as const;

export type Plan = {
  id: string;
  name: string;
  badge: string;
  expiry: string;
  recommenders: string[];
  recommendedBy: string;
  titleLine1: string;
  titleLine2: string;
  sub: string;
  price: string;
  period: string;
  ariaLabel: string;
  image: string;
  tone: "clay" | "green";
};

export const plans = {
  title: "Find the Perfect Plan for Your Shooting Journey",
  list: [
    {
      id: "junior",
      name: "Junior Club Membership",
      badge: "Popular",
      expiry: "Ages 10-20",
      recommenders: ["/media/avatar-5.jpg", "/media/avatar-2.jpg"],
      recommendedBy: "Recommended by our coaches",
      titleLine1: "Junior Club",
      titleLine2: "Membership",
      sub: "Air Rifle & Air Pistol",
      price: "₹4,299",
      period: "/ month only",
      ariaLabel: "Choose the Junior Club Membership",
      image: "/media/plan-1.jpg",
      tone: "clay",
    },
    {
      id: "adult",
      name: "Adult Club Membership",
      badge: "Best Seller",
      expiry: "Ages 21+",
      recommenders: ["/media/avatar-3.jpg", "/media/avatar-1.jpg"],
      recommendedBy: "Recommended by our coaches",
      titleLine1: "Adult Club",
      titleLine2: "Membership",
      sub: "Unlimited Lanes & Coaching",
      price: "₹6,999",
      period: "/ month only",
      ariaLabel: "Choose the Adult Club Membership",
      image: "/media/plan-2.jpg",
      tone: "green",
    },
  ] satisfies Plan[],
} as const;

export const team = {
  title: "Meet the dedicated team",
  sub: "Our top-tier shooting facilities feature a range of lanes for every athlete",
  arrowsLabel: "Team",
  join: {
    title: "Join our community of shooters.",
    cta: "Join Now",
    href: "#contact",
    image: "/media/join-card.jpg",
  },
  coaches: [
    { name: "Arjun Mehta", role: "Air Rifle Coach", image: "/media/team-1.jpg" },
    { name: "Meera Nair", role: "Air Pistol Coach", image: "/media/team-2.jpg" },
    {
      name: "Rajeev Menon",
      role: "Head of Coaching",
      image: "/media/team-3.jpg",
    },
    {
      name: "Ananya Iyer",
      role: "Junior Academy Coach",
      image: "/media/team-4.jpg",
    },
  ],
} as const;

export const footer = {
  facilities: {
    title: "Facilities",
    links: [
      { label: "Air Rifle Range", href: "#facilities" },
      { label: "Air Pistol Lanes", href: "#facilities" },
      { label: "Electronic Targets", href: "#facilities" },
      { label: "Finals Range", href: "#facilities" },
      { label: "Training Academy", href: "#facilities" },
      { label: "Equipment Room", href: "#facilities" },
    ],
  },
  about: {
    title: "About",
    links: [
      { label: "Our Mission", href: "#about-us" },
      { label: "Vision", href: "#about-us" },
      { label: "Community", href: "#about-us" },
      { label: "Journal", href: "/blog" },
    ],
  },
  social: {
    title: "Social",
    links: [
      { label: "Instagram", href: "https://www.instagram.com/trisea.club/" },
      { label: "Facebook", href: "https://www.facebook.com/trisea.club" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/trisea-club" },
      { label: "YouTube", href: "https://www.youtube.com/@trisea.club" },
    ],
  },
  join: {
    title: "Join us",
    placeholder: "Type your email...",
    idle: "START AIMING",
    submitting: "SENDING...",
    success: "WELCOME TO TRISEA",
    error: "Something went wrong. Please try again or email deju@trisea.club.",
  },
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
  copyright: "All rights reserved©2026",
} as const;
