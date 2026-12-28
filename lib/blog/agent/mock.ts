import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { AgentConfig } from "./config";
import { hashImageBytes, processImageForBlog, type ImageService, type SourcedImage } from "./images";
import type { LlmClient, LlmRequest } from "./llm";
import type { ResearchResult } from "./research";
import type { GeneratedArticle, TopicPlan } from "./schema";

export const MOCK_SIGNALS = [
  {
    title: "ISSF 10m air rifle and 10m air pistol rules and results",
    url: "https://www.issf-sports.org/",
    source: "ISSF",
    snippet: "Official rules and event information for Olympic 10m air rifle and 10m air pistol shooting.",
    kind: "feed" as const,
  },
  {
    title: "National Rifle Association of India",
    url: "https://thenrai.in/",
    source: "NRAI",
    snippet: "Official Indian national federation for shooting sport, including air rifle and air pistol events.",
    kind: "feed" as const,
  },
];

export const MOCK_TOPIC_PLAN: TopicPlan = {
  topic: "How to build a calm 10m air rifle practice routine at Trisea Club",
  angle: "A simple weekly routine for beginners that combines safety, hold, trigger control and short score reviews.",
  whyNow: "New members and juniors are joining indoor ranges across India and need a practical starting structure.",
  keywords: ["10m air rifle practice", "air rifle routine for beginners", "shooting club India", "air rifle trigger control"],
  imageQueries: ["10m air rifle target shooting", "shooting range electronic target"],
  sourceUrls: ["https://www.issf-sports.org/", "https://thenrai.in/"],
};

export const MOCK_ARTICLE: GeneratedArticle = {
  title: "How to Build a Calm 10m Air Rifle Practice Routine at Trisea Club",
  slug: "how-to-build-a-calm-10m-air-rifle-practice-routine",
  excerpt:
    "A practical, safety-first weekly routine for new 10m air rifle shooters who want steady progress without rushing their scores.",
  quickAnswer:
    "Build a calm 10m air rifle routine around short, regular sessions. Start with a safety check and dry practice, then shoot a small number of deliberate shots with full attention on hold and trigger control, and finish by writing one honest note about what felt steady.",
  keyTakeaways: [
    "Keep sessions short and repeatable, especially in the first few months.",
    "Dry practice at home builds familiarity without spending pellets.",
    "Review one or two details after each session instead of chasing scores.",
    "Ask a Trisea coach for feedback before changing your equipment or technique.",
  ],
  categorySlug: "training",
  heroImageQuery: "10m air rifle target shooting",
  heroImageAlt: "A young 10m air rifle shooter settling into a calm standing position on an indoor range",
  inlineImageQuery: "shooting range electronic target",
  inlineImageAlt: "An indoor 10m shooting range with numbered lanes and electronic targets",
  inlineImageCaption: "An indoor 10m lane set up for focused practice.",
  seoTitle: "A Calm 10m Air Rifle Practice Routine for Beginners",
  seoDescription:
    "Learn a simple, safety-first weekly practice routine for 10m air rifle beginners: dry practice, steady hold, trigger control and thoughtful review.",
  blocks: [
    {
      type: "paragraph",
      text: "The indoor range is quiet just before a practice session begins. A shooter settles the rifle into the shoulder, checks eye protection, and lets the breath slow down before the first pellet goes down the lane. That small pause sets the tone for everything that follows.",
    },
    {
      type: "paragraph",
      text: "New shooters often think progress comes from shooting more pellets in one long evening. In practice, calm repetition and careful attention teach the body far more than a rushed session. A clear routine helps you repeat the good parts and notice the small drift before it becomes a habit.",
    },
    { type: "heading", level: 2, text: "Start with a safe and repeatable setup" },
    {
      type: "paragraph",
      text: "Every session at Trisea Club begins on the safe side of the firing line. Check that the rifle is unloaded, keep the muzzle pointed downrange, put on eye protection and confirm that the lane and target are clear. A coach will show you how to handle pellets, fill or charge the rifle safely, and follow the range commands.",
    },
    {
      type: "paragraph",
      text: "Once the safety check is finished, set up your stance and support in the same order each time. Small details such as where your feet sit, how the sling rests, and where your cheek meets the stock should feel familiar. A repeatable setup gives your mind less to solve while you focus on the sight picture.",
    },
    {
      type: "list",
      style: "bullet",
      items: [
        "Confirm eye protection and an empty chamber before touching the rifle.",
        "Settle your feet, then adjust the support and sling without rushing.",
        "Take two slow breaths and let the shoulders relax before starting.",
        "Begin with five dry shots or a brief sighting check before scored shots.",
      ],
    },
    { type: "heading", level: 2, text: "Train your hold and trigger control" },
    {
      type: "paragraph",
      text: "A steady hold is not about gripping harder. It is about balancing the rifle naturally so the sights move in a small, predictable area. Relax the shoulders, keep the head still, and watch the front sight and target as one clear picture. When the sight picture is settled, begin a smooth trigger squeeze and hold the rifle steady for a moment after the shot.",
    },
    {
      type: "paragraph",
      text: "Follow-through is easy to skip when you are eager to see the score. Give each shot a full half second of calm attention after release before lowering the rifle. This small habit keeps the shot clean and teaches you to trust the process instead of reacting at the last moment.",
    },
    {
      type: "paragraph",
      text: "When a group opens up, resist the urge to change three things at once. Finish the practice block, then check the basics in order: eye protection, foot position, sling tension and cheek pressure. A coach can watch the lane and spot the small drift that your own eyes miss. One clear correction is easier to repeat than a long list of guesses.",
    },
    {
      type: "callout",
      tone: "tip",
      heading: "One thought per shot",
      body: "Pick a single cue for a practice block, such as a relaxed shoulder or a smooth trigger. One clear cue is easier to repeat than five corrections at once.",
    },
    { type: "heading", level: 2, text: "Make practice sessions short and regular" },
    {
      type: "paragraph",
      text: "Three half-hour sessions across a week usually teach more than one long, tiring evening. Start with ten to fifteen deliberate shots and spend the rest of the time on dry practice or a simple hold drill. Stop while your attention is still fresh, because tired shoulders create habits you do not want to keep.",
    },
    {
      type: "paragraph",
      text: "At home, dry practice can be as simple as lifting the rifle into a safe stance, settling the sights, and practicing the trigger release without a pellet. Keep the rifle unloaded and pointed at a safe practice wall or target during dry work, and follow all club advice for storage and transport.",
    },
    { type: "heading", level: 2, text: "Track progress without chasing scores" },
    {
      type: "paragraph",
      text: "Write one line after each session: what felt calm, what felt rushed, and what you want to try next time. Scores can move up and down, especially in the first year, so a short note is a better guide than a single good card. Over a few weeks you will see patterns that a coach can help you understand.",
    },
    {
      type: "paragraph",
      text: "When a group of shots drifts, resist changing everything at once. Ask your coach whether the cause is the setup, the hold, or the trigger. One adjustment at a time gives you a real chance to learn what changed.",
    },
    {
      type: "paragraph",
      text: "Keep your practice notes somewhere easy to find, such as the back page of a small range notebook. A date, the number of shots and one observation take less than a minute to write. After a month, read the notes from the first week beside the latest ones and notice how much calmer your setup has become.",
    },
    {
      type: "quote",
      quote: "Calm is a skill. We practice it on every single shot, not only on match day.",
      attribution: "Trisea coaching team",
      role: "Junior training sessions",
    },
    { type: "heading", level: 2, text: "Bring it back to the range" },
    {
      type: "paragraph",
      text: "A routine only becomes useful when you can repeat it with a coach watching and a timer running. Trisea Club lanes are open for individual practice and group sessions, and a coach can review your setup before you shoot a full practice card. Bring your notes, ask questions, and keep the focus on calm repeated shots.",
    },
    {
      type: "ctaBanner",
      heading: "Ready to start a calm practice routine?",
      body: "Book a lane or join a beginner course at Trisea Club and train with a coach who can guide your first sessions.",
      buttonLabel: "Book a lane",
      buttonHref: "/#contact",
    },
  ],
  sourceUrls: ["https://www.issf-sports.org/", "https://thenrai.in/"],
};

export function createMockResearchService(): {
  collect(input: { existingTitles: string[]; now?: Date }): Promise<ResearchResult>;
} {
  return {
    async collect(): Promise<ResearchResult> {
      return { signals: MOCK_SIGNALS, articles: [] };
    },
  };
}

export function createMockLlm(): LlmClient {
  return {
    model: "mock-model",
    provider: "mock",
    async generate(request: LlmRequest): Promise<string> {
      if (request.step === "plan") {
        return JSON.stringify({
          topic: MOCK_TOPIC_PLAN.topic,
          angle: MOCK_TOPIC_PLAN.angle,
          whyNow: MOCK_TOPIC_PLAN.whyNow,
          keywords: MOCK_TOPIC_PLAN.keywords,
          imageQueries: MOCK_TOPIC_PLAN.imageQueries,
          sourceUrls: MOCK_TOPIC_PLAN.sourceUrls,
        });
      }
      return JSON.stringify(MOCK_ARTICLE);
    },
  };
}

function mockSvg(seed: number): Buffer {
  const hue = (seed * 47) % 360;
  const cx = 1080 + ((seed * 53) % 140);
  const cy = 520 + ((seed * 31) % 60);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue}, 28%, 17%)"/>
      <stop offset="1" stop-color="hsl(${(hue + 42) % 360}, 34%, 34%)"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.72" cy="0.5" r="0.55">
      <stop offset="0" stop-color="hsl(${(hue + 24) % 360}, 70%, 62%)" stop-opacity="0.55"/>
      <stop offset="1" stop-color="hsl(${(hue + 24) % 360}, 70%, 62%)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#bg)"/>
  <rect width="1600" height="1000" fill="url(#glow)"/>
  <g fill="none" stroke="#f3f3f3" stroke-opacity="0.85" stroke-width="10">
    <circle cx="${cx}" cy="${cy}" r="300"/>
    <circle cx="${cx}" cy="${cy}" r="220" stroke-opacity="0.65"/>
    <circle cx="${cx}" cy="${cy}" r="140" stroke-opacity="0.5"/>
    <circle cx="${cx}" cy="${cy}" r="70" stroke-opacity="0.45" stroke="#f08a5d"/>
  </g>
  <g fill="#172317" stroke="#f3f3f3" stroke-opacity="0.85" stroke-width="6">
    <circle cx="${cx - 36}" cy="${cy + 22}" r="14"/>
    <circle cx="${cx + 18}" cy="${cy - 28}" r="14"/>
    <circle cx="${cx + 5}" cy="${cy + 34}" r="14"/>
  </g>
</svg>`;
  return Buffer.from(svg);
}

export function createMockImageService(): ImageService {
  let counter = 0;
  return {
    async findImage(input): Promise<SourcedImage | null> {
      const excluded = new Set(input.excludeHashes || []);
      let attempt = 0;
      let result: SourcedImage | null = null;
      do {
        counter += 1;
        const seed = counter + counter * 7;
        const processed = await processImageForBlog(mockSvg(seed), input.width ?? 1600, input.height ?? 1000);
        const contentHash = hashImageBytes(processed.buffer);
        if (excluded.has(contentHash)) {
          attempt += 1;
          continue;
        }
        result = {
          buffer: processed.buffer,
          contentType: "image/jpeg",
          alt: input.alt,
          caption: input.caption || "Mock shooting sport photo for local testing.",
          credit: "Trisea mock studio",
          creditUrl: "https://trisea.club",
          license: "CC0",
          licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
          sourceUrl: `https://trisea.club/mock/${contentHash.slice(0, 12)}`,
          directUrl: `https://trisea.club/mock/${contentHash.slice(0, 12)}.jpg`,
          contentHash,
          width: processed.width,
          height: processed.height,
          query: input.query,
          provider: "mock",
          original: { width: 1600, height: 1000 },
        };
        break;
      } while (attempt < 5);
      return result;
    },
  };
}

export function createMockServices() {
  return {
    research: createMockResearchService(),
    llm: createMockLlm(),
    images: createMockImageService(),
    model: "mock-model",
    provider: "mock",
    mock: true,
  };
}

export function mockRunId(): string {
  return randomUUID();
}

// Keep sharp referenced in bundles where only mock images are used.
void sharp;
