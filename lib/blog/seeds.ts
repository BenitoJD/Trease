import type { BlogSource, TextBlock } from "./types";

export type SeedHero = {
  file: string;
  alt: string;
  credit: string;
  creditUrl?: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
};

export type SeedArticle = {
  title: string;
  slug: string;
  excerpt: string;
  quickAnswer: string;
  keyTakeaways: string[];
  categorySlug: string;
  seoTitle: string;
  seoDescription: string;
  hero: SeedHero;
  inlineQuery: string;
  inlineFileTitle: string;
  inlineAlt: string;
  inlineCaption: string;
  blocks: TextBlock[];
  sources: BlogSource[];
};

const PIB_CREDIT = "Ministry of Youth Affairs and Sports, Government of India (PIB)";
const GODL_URL = "https://commons.wikimedia.org/wiki/Template:GODL-India";

const OFFICIAL_SOURCES: BlogSource[] = [
  {
    title: "International Shooting Sport Federation: rules and event information",
    url: "https://www.issf-sports.org/",
    publisher: "ISSF",
  },
  {
    title: "National Rifle Association of India",
    url: "https://thenrai.in/",
    publisher: "NRAI",
  },
];

export const SEED_ARTICLES: SeedArticle[] = [
  {
    title: "10m Air Rifle or 10m Air Pistol? How to Choose Your First Discipline",
    slug: "choose-between-10m-air-rifle-and-air-pistol",
    excerpt:
      "A calm, practical comparison of 10m air rifle and 10m air pistol to help new Indian shooters pick the right first discipline.",
    quickAnswer:
      "Choose 10m air rifle if you enjoy a longer, supported hold and like working through a precise setup. Choose 10m air pistol if you prefer a compact one-handed event and a quicker rhythm. Try both under a coach before you commit.",
    keyTakeaways: [
      "Air rifle uses a standing stance with a sling and special clothing for support.",
      "Air pistol is shot one-handed and asks more of grip, wrist and shoulder stability.",
      "Both events are Olympic 10m disciplines with clear ISSF rules and a strong club pathway.",
      "A short trial session with a Trisea coach is the quickest way to know which feels natural.",
    ],
    categorySlug: "beginners",
    seoTitle: "10m Air Rifle vs 10m Air Pistol: How to Choose",
    seoDescription:
      "Compare 10m air rifle and 10m air pistol for beginners in India: stance, support, rhythm, equipment and how to pick your first shooting discipline.",
    hero: {
      file: "intro-indoor.jpg",
      alt: "Indian women air rifle athletes holding their rifles on an indoor 10m range",
      credit: PIB_CREDIT,
      license: "GODL-India",
      licenseUrl: GODL_URL,
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:A._Chandela_(INDIA)_won_Gold_Medal,_E_Koshy_(INDIA)_won_Silver_Medal_and_Pooja_Ghatkar_(INDIA)_won_Bronze_Medal,_in_the_Women%E2%80%99s_10m_Air_Rifle_event,_at_the_12th_South_Asian_Games-2016,_in_Guwahati_on_February_10,_2016.jpg",
    },
    inlineQuery: "10m Air Rifle Mixed International 2018 YOG (31)",
    inlineFileTitle: "File:10m Air Rifle Mixed International 2018 YOG (31).jpg",
    inlineAlt: "Two young 10m air rifle athletes aiming at electronic targets during an international event",
    inlineCaption: "A 10m air rifle match at the Youth Olympic Games shows the calm rhythm of the event.",
    blocks: [
      {
        type: "paragraph",
        text: "The first question most new members ask at Trisea Club is simple: should I start with 10m air rifle or 10m air pistol? Both are Olympic shooting events, both fire from 10 metres, and both reward patience. The right answer depends less on natural talent and more on what kind of hold, rhythm and routine feels comfortable to you.",
      },
      {
        type: "paragraph",
        text: "There is no rule that says one discipline is better for beginners. Many shooters try a few sessions of each before settling in. A short, honest comparison will help you walk into the range with a clearer idea of what to expect.",
      },
      { type: "heading", level: 2, text: "Start with what each discipline asks of your body" },
      {
        type: "paragraph",
        text: "10m air rifle is shot standing. The shooter wears a stiff shooting jacket and trousers, uses a sling to support the rifle, and settles into a setup built around balance and bone support. The rifle rests close to the shoulder and cheek, so the head stays still and the sights line up naturally. Much of the early work is about repeating that setup without tension.",
      },
      {
        type: "paragraph",
        text: "10m air pistol is also shot standing, but with one hand and no sling or special jacket. The pistol is held at arm's length, so the shoulder, wrist and grip have to work together as one steady platform. A small change in how you hold the grip can move the sights, which makes pistol a wonderful event for someone who enjoys fine, quiet adjustments.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Air rifle asks for a repeatable full-body setup and a patient, supported hold.",
          "Air pistol asks for a strong one-handed platform, a consistent grip and relaxed shoulders.",
          "Both events need clear sight alignment, controlled breathing and a smooth trigger release.",
          "Both can be started safely at 10 metres with appropriate eye protection and coaching.",
        ],
      },
      { type: "heading", level: 2, text: "Compare the rhythm of a match" },
      {
        type: "paragraph",
        text: "In a standard ISSF 10m air rifle event, shooters fire 60 shots in a standing position within a set time. The pace can feel measured because each shot begins with a careful setup, a check of the natural point of aim and a slow breath. If you enjoy routines and small details, rifle often feels very satisfying from the first week.",
      },
      {
        type: "paragraph",
        text: "In a standard 10m air pistol event, shooters also fire 60 shots within a set time, but the rhythm is quicker. There is no sling to settle into and no jacket to adjust. Each shot is a short, clean sequence: raise, align, steady, release and follow through. Pistol suits shooters who like a compact process and can stay relaxed while holding the pistol steady at arm's length.",
      },
      {
        type: "callout",
        tone: "note",
        heading: "Try the five-shot test",
        body: "Shoot five supervised shots with each discipline during a trial session. Notice which one leaves you more curious, not just which one gives the higher first score. Early scores move quickly as you learn.",
      },
      { type: "heading", level: 2, text: "Think about age, schedule and support" },
      {
        type: "paragraph",
        text: "Juniors often begin with air rifle because the supported stance helps them learn steady breathing and sight alignment while the rifle does some of the work. That does not mean air pistol is only for adults. Many young shooters do well with pistol when they have a coach who can guide grip size and arm strength carefully.",
      },
      {
        type: "paragraph",
        text: "For adults joining after work or college, consider how much time you can give to practice. Rifle setup takes a little longer at the start because you are learning your stance, sling and clothing. Pistol sessions can be shorter, but they reward regular, focused repetition. In both cases, three calm sessions a week teach more than one rushed evening.",
      },
      { type: "heading", level: 2, text: "Borrow equipment before you buy anything" },
      {
        type: "paragraph",
        text: "Do not buy a rifle or pistol before you have spent a few weeks in the discipline. Club equipment lets you learn the basics without committing to a size or model that may not suit you later. Ask your coach about grip size for pistol, stock length for rifle and what clothing is allowed under ISSF rules at your level.",
      },
      {
        type: "quote",
        quote: "Pick the event that makes you want to come back to the range tomorrow, then let good habits do the rest.",
        attribution: "Trisea coaching team",
        role: "Beginner induction sessions",
      },
      {
        type: "paragraph",
        text: "Another useful step is to watch a local club match for ten minutes before you decide. Notice how rifle shooters settle into their setup between shots and how pistol shooters keep their raised arm calm while waiting for the sights to settle. You will learn more from watching real lanes than from any highlight reel online. Ask your coach which upcoming club session would be a good one to observe, and write down any questions it raises.",
      },
      { type: "heading", level: 2, text: "A simple way to decide" },
      {
        type: "paragraph",
        text: "Book a trial session, tell the coach you are new, and ask to try both 10m air rifle and 10m air pistol in the same visit. Focus on safety, comfort and enjoyment. If one discipline still feels unclear after a few weeks, split your practice between both until your coach sees which setup you repeat more naturally.",
      },
      {
        type: "paragraph",
        text: "At Trisea Club, beginner sessions cover safe handling, range commands, eye protection and basic sight picture before any scored practice. Once you choose a discipline, a coach can set up a simple weekly plan and help you track progress without chasing scores too early.",
      },
      {
        type: "ctaBanner",
        heading: "Not sure which event suits you?",
        body: "Book a beginner lane at Trisea Club and try both 10m air rifle and 10m air pistol with a coach beside you.",
        buttonLabel: "Book a trial lane",
        buttonHref: "/#contact",
      },
    ],
    sources: OFFICIAL_SOURCES,
  },
  {
    title: "Your First 10m Air Rifle Session: Safety, Setup and Simple Drills",
    slug: "first-10m-air-rifle-session-safety-setup-drills",
    excerpt:
      "A step-by-step guide to your first 10m air rifle practice at Trisea Club, from safety checks to stance and your first five shots.",
    quickAnswer:
      "Start your first 10m air rifle session with a safety check, eye protection and a coach-led setup. Shoot only a few calm shots after dry practice, keep every step repeatable and finish with one short note about what felt steady.",
    keyTakeaways: [
      "Safety and range commands come before any pellet is loaded.",
      "A repeatable stance and natural point of aim matter more than a perfect score.",
      "Dry practice teaches trigger control without using pellets.",
      "Short first sessions build confidence and prevent tired, rushed habits.",
    ],
    categorySlug: "training",
    seoTitle: "Your First 10m Air Rifle Session: Safety and Setup",
    seoDescription:
      "Learn what happens in your first 10m air rifle session: safety checks, stance setup, dry practice, first shots and a simple review with a Trisea coach.",
    hero: {
      file: "prog-1.jpg",
      alt: "Indian air rifle athlete holding her competition rifle with a calm smile on the range",
      credit: "Elavenil Valarivan / BBC World Service India Pvt. Ltd.",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Elavenil_Valarivan.jpg",
    },
    inlineQuery: "10m Air Rifle Mixed International 2018 YOG (68)",
    inlineFileTitle: "File:10m Air Rifle Mixed International 2018 YOG (68).jpg",
    inlineAlt: "Young air rifle shooters standing at numbered lanes on an indoor 10m range",
    inlineCaption: "A tidy lane with numbered targets helps new shooters follow range commands.",
    blocks: [
      {
        type: "paragraph",
        text: "The indoor range feels quieter than you expected. There is a row of numbered lanes, a target waiting at 10 metres and a coach checking that your rifle is safe before you touch a pellet. Your first session is not about scoring high. It is about learning a calm order of steps that you can repeat every time you visit.",
      },
      {
        type: "paragraph",
        text: "A good first session leaves you with three things: a clear safety habit, a comfortable standing setup and a simple trigger routine. Everything else can grow from there.",
      },
      { type: "heading", level: 2, text: "Begin with the safety check" },
      {
        type: "paragraph",
        text: "Your coach will show you how to confirm that the rifle is unloaded, keep the muzzle pointed downrange and put on eye protection before handling the rifle. Follow every range command immediately. Keep pellets in a small tray and load only when the lane is live and you are ready to shoot.",
      },
      {
        type: "paragraph",
        text: "Never walk forward to check a target or adjust anything downrange while another shooter is handling a rifle. Ask the range officer first. Good range etiquette is not a formality. It gives everyone the quiet, predictable space they need to focus.",
      },
      {
        type: "list",
        style: "number",
        items: [
          "Put on eye protection and confirm that the rifle is unloaded.",
          "Wait for the range officer's command before handling or loading.",
          "Keep the muzzle pointed downrange and your finger off the trigger until ready.",
          "Place your pellet tray at the same spot on every visit so your setup stays tidy.",
        ],
      },
      { type: "heading", level: 2, text: "Build a standing setup you can repeat" },
      {
        type: "paragraph",
        text: "Stand with your feet comfortably apart and your weight balanced. Turn slightly away from the target so your skeleton supports the rifle instead of your muscles holding it up. If you wear a shooting jacket or trousers, fasten them comfortably before you lift the rifle. Nothing should pinch or restrict your breathing.",
      },
      {
        type: "paragraph",
        text: "Place the rifle into the shoulder and let the cheek rest naturally on the stock. Adjust the sling so the rifle sits steady without pulling your shoulder forward. Close your eyes, breathe normally and then open your eyes. If the sights are not pointing near the target, adjust your feet rather than twisting your body to force the rifle across.",
      },
      {
        type: "callout",
        tone: "tip",
        heading: "Let the bones carry the rifle",
        body: "If your shoulder, neck or lower back feels tired after a few minutes, your setup is probably asking muscles to do work that the skeleton should do. Ask your coach to check your stance before you shoot more.",
      },
      { type: "heading", level: 2, text: "Spend five minutes on dry practice" },
      {
        type: "paragraph",
        text: "Dry practice means going through the shot routine without a pellet. Lift the rifle into your setup, settle the sight picture, take a gentle breath and practise releasing the trigger while keeping the sights still. Your coach may place a small target on a safe wall and check that the rifle stays pointed safely downrange throughout.",
      },
      {
        type: "paragraph",
        text: "The goal of dry practice is not to snap the trigger. It is to build a smooth, even squeeze that surprises you. Keep your attention on the front sight and let the trigger finger move slowly and steadily.",
      },
      {
        type: "paragraph",
        text: "Add one simple breathing habit to your routine. Take a relaxed breath before you lift the rifle, let your shoulders drop as you exhale and then hold your breath gently while the sights settle. If you feel short of breath, lower the rifle and start again rather than rushing the shot. Gentle breathing keeps the upper body calm and helps you notice when tension is creeping into your neck or shoulders.",
      },
      { type: "heading", level: 2, text: "Shoot your first few live shots" },
      {
        type: "paragraph",
        text: "When your coach says the lane is ready, load one pellet and return to your setup. Look through the sights, let the rifle settle and watch the front sight stay aligned with the target. Begin your squeeze when the picture is steady. Hold your position for a moment after the shot before lowering the rifle.",
      },
      {
        type: "paragraph",
        text: "Do not check the monitor after every pellet. Shoot a small group of five, then look at the target with your coach and talk about what you noticed. Maybe the hold felt calm, or the trigger felt rushed. One honest observation is more useful than ten quick corrections.",
      },
      { type: "heading", level: 2, text: "Finish with a short review" },
      {
        type: "paragraph",
        text: "At the end of the session, unload the rifle and return it to the rack exactly as your coach directs. Write one line in a notebook or phone note: what felt steady, what felt busy and what you want to try next time. This tiny habit turns practice into progress.",
      },
      {
        type: "quote",
        quote: "A calm first session is worth more than a lucky first card. We can build skill from calm.",
        attribution: "Trisea coaching team",
        role: "Junior training sessions",
      },
      {
        type: "paragraph",
        text: "When you return for your next session, repeat the same order from safety check to final review. The steps will feel faster and more natural each time. Once you can complete them without prompting, your coach can add a simple weekly plan and more supervised shots.",
      },
      {
        type: "ctaBanner",
        heading: "Book your first session at Trisea Club",
        body: "Start with a coach-led beginner lane, safe club equipment and a simple plan for your first month of practice.",
        buttonLabel: "Book a lane",
        buttonHref: "/#contact",
      },
    ],
    sources: OFFICIAL_SOURCES,
  },
  {
    title: "10m Air Pistol Grip and Trigger Control: A Coach's Checklist",
    slug: "10m-air-pistol-grip-and-trigger-control-checklist",
    excerpt:
      "How to set a repeatable 10m air pistol grip, keep your trigger finger relaxed and build a clean shot routine without forcing the sights.",
    quickAnswer:
      "Set a firm but comfortable 10m air pistol grip that points the sights naturally at your target, then keep the wrist locked and the trigger finger relaxed. Raise, align, settle and squeeze smoothly without snatching at the shot.",
    keyTakeaways: [
      "Grip pressure should be consistent and steady, not squeezed harder at the last moment.",
      "The pistol should point naturally at the target before the trigger is touched.",
      "Trigger control is a slow, even movement while the sights stay still.",
      "Follow-through after each shot teaches patience and reveals rushed habits.",
    ],
    categorySlug: "training",
    seoTitle: "10m Air Pistol Grip and Trigger Control Checklist",
    seoDescription:
      "A coach's guide to 10m air pistol grip and trigger control: grip pressure, natural aim, trigger finger placement, follow-through and practice drills.",
    hero: {
      file: "hero.jpg",
      alt: "Indian 10m air pistol athlete aiming down the lane at an indoor shooting range",
      credit: PIB_CREDIT,
      license: "GODL-India",
      licenseUrl: GODL_URL,
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:XIX_Commonwealth_Games-2010_Delhi_India%27s_Gurpreet_at_10m_Air_Pistol_Shooting_event,_in_New_Delhi_on_October_07,_2010.jpg",
    },
    inlineQuery: "SSG Uptagrafft 10m air pistol Tokyo 2020 Summer Olympics",
    inlineFileTitle: "File:SSG Uptagrafft 10m air pistol at Tokyo 2020 Summer Olympics (51346583857).jpg",
    inlineAlt: "10m air pistol athlete holding a steady one-handed aim at an Olympic shooting range",
    inlineCaption: "A steady pistol platform starts with a repeatable grip and a relaxed arm.",
    blocks: [
      {
        type: "paragraph",
        text: "In 10m air pistol, the target is small, the pistol is held at arm's length and the tiniest movement is easy to see. New shooters often respond by squeezing harder or snapping the trigger when the sights drift across the centre. Both reactions make the next shot harder. The better path is a steady grip and a patient trigger.",
      },
      {
        type: "paragraph",
        text: "A pistol coach watches the whole chain, not just the trigger finger. Grip, wrist, shoulder, stance and breathing all feed into the moment the pellet leaves the barrel. Build the chain one link at a time.",
      },
      { type: "heading", level: 2, text: "Find a grip that points naturally" },
      {
        type: "paragraph",
        text: "Pick up the pistol with your shooting hand and let it settle into the grip without forcing it. The barrel should line up with your forearm so the pistol points where your arm points. If the muzzle sits to one side, ask your coach about grip size or a small adjustment rather than bending your wrist to compensate.",
      },
      {
        type: "paragraph",
        text: "Close your eyes, raise the pistol into your shooting position and open your eyes. See where the sights are pointing. A natural point of aim means the pistol returns close to the target without you steering it. Adjust your feet and body position until that happens.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Use the same grip pressure at the start and end of every shot.",
          "Keep the wrist firm and the forearm relaxed, not locked with tension.",
          "Let the pistol point naturally at the target before you touch the trigger.",
          "Place the trigger finger so the trigger sits near the middle of the pad, not on the first joint.",
        ],
      },
      { type: "heading", level: 2, text: "Hold steady without clamping" },
      {
        type: "paragraph",
        text: "Grip pressure in air pistol is firm enough to control the pistol and light enough to let your hand stay sensitive. If you squeeze harder as the shot approaches, the sights will dip or drift and the trigger finger will struggle to move freely. Think of holding the grip the same way from the first second to the follow-through.",
      },
      {
        type: "paragraph",
        text: "Check your shoulders and neck while the pistol is raised. If your shoulder creeps upward toward your ear, lower the arm, take a breath and raise again. A relaxed shoulder gives the wrist a stable base and keeps the pistol from shaking.",
      },
      {
        type: "callout",
        tone: "warning",
        heading: "Watch for the last-second squeeze",
        body: "If you notice your grip tightening just as the sights reach the centre, stop the shot, lower the pistol and begin again. A clean restart is better practice than forcing a rushed release.",
      },
      { type: "heading", level: 2, text: "Make the trigger release boring" },
      {
        type: "paragraph",
        text: "The best trigger release feels uneventful. Raise the pistol into your stance, align the sights and let them settle in a small area near the target. Start moving the trigger finger slowly and keep moving it at the same pace. Do not wait for a perfect picture or try to catch the exact moment the sights cross the centre.",
      },
      {
        type: "paragraph",
        text: "Keep the pistol up and the sights aligned for a moment after the shot. This follow-through is where you learn whether your squeeze was smooth or rushed. Lowering the pistol immediately after the release hides the evidence and makes the next shot harder to read.",
      },
      {
        type: "paragraph",
        text: "A useful practice plan is to alternate short live series with slow dry repetitions. Shoot five calm shots, then lower the pistol and repeat the raise and trigger movement five times without a pellet. This rhythm teaches your arm and hand to treat both versions the same way. If the sights wobble more than usual, check that you are not holding your breath too long or lifting your shoulder toward your ear.",
      },
      {
        type: "paragraph",
        text: "Ask your coach to watch one series from the side and note the moment the pistol starts to drop. Often the pistol begins to sink just before the trigger releases, which is a sign that the arm is tired or the shooter is trying to time the shot. Ending the series a little earlier is better than practising that dip.",
      },
      { type: "heading", level: 2, text: "Use dry practice to shorten the learning curve" },
      {
        type: "paragraph",
        text: "Dry practice removes the pellet, the recoil and the score, so you can focus on the raise, the sight picture and the trigger movement. Do a few sets of five repetitions with full attention. Check that the pistol is unloaded and pointed in a safe direction, and follow your club's dry practice rules.",
      },
      {
        type: "paragraph",
        text: "A mirror or a coach standing just behind the lane can help you see whether the pistol moves as the trigger breaks. If the muzzle dips or twitches, the grip or trigger finger is probably tense. Adjust one thing at a time.",
      },
      {
        type: "quote",
        quote: "Lower the pistol whenever you are unsure, then start the routine cleanly from the beginning.",
        attribution: "Trisea coaching team",
        role: "Air pistol sessions",
      },
      {
        type: "paragraph",
        text: "At the indoor range, combine dry practice with short live sessions of ten to fifteen shots. Write one note after each session about grip pressure or trigger pace. With a few weeks of calm repetition, your coach can help you add match timing and more detailed shot analysis.",
      },
      {
        type: "ctaBanner",
        heading: "Train your pistol routine with a coach",
        body: "Book a 10m air pistol lane at Trisea Club and get clear feedback on grip, aim and trigger control.",
        buttonLabel: "Book a pistol lane",
        buttonHref: "/#contact",
      },
    ],
    sources: OFFICIAL_SOURCES,
  },
  {
    title: "10m Air Rifle Kit for Beginners: Pellets, Sights, Clothing and Range Bag",
    slug: "10m-air-rifle-kit-for-beginners",
    excerpt:
      "What new 10m air rifle shooters actually need for their first months, from pellets and targets to slings, jackets and a sensible range bag.",
    quickAnswer:
      "For your first months of 10m air rifle, rely on club equipment and add only a few personal items: quality flat-head pellets, a basic tool kit, eye protection and a notebook. Buy clothing and accessories only after your coach confirms what suits your discipline and level.",
    keyTakeaways: [
      "Use club rifles and basic gear until your setup is stable and your coach advises an upgrade.",
      "Use only the pellet type recommended by your coach and the rifle manufacturer.",
      "Keep cleaning, transport and storage simple, safe and consistent.",
      "Comfortable eyesight and a tidy range bag matter more than expensive accessories.",
    ],
    categorySlug: "gear",
    seoTitle: "10m Air Rifle Kit for Beginners: What You Need",
    seoDescription:
      "A practical 10m air rifle equipment guide for beginners in India: pellets, sights, eye protection, sling, jacket, targets and a simple range bag.",
    hero: {
      file: "intro-outdoor.jpg",
      alt: "Young Indian air rifle athlete holding his rifle at an indoor range",
      credit: "Lass0171",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Arnab_Sharar.jpg",
    },
    inlineQuery: "Aislin Jones ISSF World Cup Baku 2016",
    inlineFileTitle: "File:Aislin Jones - ISSF World Cup Baku 2016.jpg",
    inlineAlt: "Air rifle athlete in competition clothing holding her rifle at an international shooting range",
    inlineCaption: "Competition clothing is adjustable and personal, so wait for your coach's guidance before buying.",
    blocks: [
      {
        type: "paragraph",
        text: "A new air rifle shooter can walk into a well-stocked shooting shop and walk out with far more equipment than they need. The truth is simpler. In your first months, a club rifle, a safe lane and a coach who checks your setup will teach you more than any expensive accessory.",
      },
      {
        type: "paragraph",
        text: "That does not mean kit does not matter. The right pellet, a clean sight, comfortable eye protection and a tidy bag make practice smoother and safer. Here is a practical order of priorities.",
      },
      { type: "heading", level: 2, text: "Start with the rifle and clothing the club provides" },
      {
        type: "paragraph",
        text: "Club rifles are sized and maintained for new shooters. Use one until you can repeat your standing setup, load safely and finish a short practice card without rushing. Your coach will tell you when a different stock length, grip or sight setting would help. Only then should you discuss buying a rifle.",
      },
      {
        type: "paragraph",
        text: "The same applies to a shooting jacket, trousers, sling and boots. Competition clothing must fit properly and follow ISSF rules. A jacket bought too early may restrict your breathing or hide habits you should fix first. Borrow club gear and learn how it should feel.",
      },
      { type: "heading", level: 2, text: "Choose pellets with your coach" },
      {
        type: "paragraph",
        text: "10m air rifles use 4.5 mm (.177) lead pellets with a flat head. Flat-head pellets suit paper and electronic targets at 10 metres. Different rifles can prefer different pellet weights and head sizes, so ask your coach what works in the club rifle before buying a tin.",
      },
      {
        type: "paragraph",
        text: "Keep pellets in their original tin or a small closed tray. Inspect for damaged skirts and keep the pellet tray clean. Do not mix pellet types in one tin, and write the batch or brand in your notebook if you want to compare results later.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Use 4.5 mm flat-head air rifle pellets recommended for your rifle.",
          "Carry only what you need for one session so the tray stays light and tidy.",
          "Keep pellets away from food and out of reach of young children.",
          "Tell your coach if a pellet feels tight or loose when loading.",
        ],
      },
      { type: "heading", level: 2, text: "Sights, targets and eye protection" },
      {
        type: "paragraph",
        text: "Most beginner air rifles use simple aperture sights. Learn to adjust the rear sight in small steps and keep a note of each change. A slight click can move the point of impact more than you expect. Ask your coach before turning any screw, and never force a sight that feels stuck.",
      },
      {
        type: "paragraph",
        text: "Eye protection is essential on the range. Choose safety glasses or shooting glasses that sit comfortably and do not slide when you settle your cheek on the stock. If you wear prescription glasses, ask your coach whether your regular frames work safely or whether dedicated shooting frames would help.",
      },
      {
        type: "callout",
        tone: "tip",
        heading: "Keep a tiny sight log",
        body: "Write down the windage and elevation setting after each session. When a group shifts, you will know whether a sight changed or whether your setup did.",
      },
      {
        type: "paragraph",
        text: "Targets and slings deserve a little attention too. Check that your target carrier holds the card flat and that the card is not curling at the edges. A wrinkled target can make a good group look strange. If you use a sling, inspect the stitching and buckles before each session and ask your coach to show you how to set the length correctly. Never tighten a sling to force the rifle across; adjust your stance first.",
      },
      { type: "heading", level: 2, text: "Build a simple range bag" },
      {
        type: "paragraph",
        text: "A small bag with a fixed set of items saves time and reduces forgotten kit. Keep your eye protection in a hard case, pellets in a closed tin, a small screwdriver set for sight caps and a cloth for wiping the stock. Add a notebook and pen, a water bottle and any medication or personal item you need.",
      },
      {
        type: "paragraph",
        text: "Keep the bag light. Heavy bags get knocked over at crowded ranges and make transport tiring. Label your name on the outside and pack the bag the same way after each session so you notice missing items before you leave home.",
      },
      {
        type: "quote",
        quote: "Good gear should disappear into the background. If an accessory is distracting you on every shot, leave it in the bag.",
        attribution: "Trisea coaching team",
        role: "Equipment reviews",
      },
      { type: "heading", level: 2, text: "Safety, cleaning and storage at home" },
      {
        type: "paragraph",
        text: "Air rifles are not toys. Store your rifle unloaded, locked or secured as your club and local law require, and keep pellets in a separate locked container. Never leave a charged rifle unattended. Follow the manufacturer's cleaning advice, use only approved cleaning products and ask your coach if you are unsure how to remove a pellet safely.",
      },
      {
        type: "paragraph",
        text: "Before every session, check the rifle for visible damage and confirm that the muzzle is pointed safely. If something feels loose or the trigger feels unusual, stop and hand the rifle to your coach. A small problem caught early is easier to fix than a rushed repair at a match.",
      },
      {
        type: "paragraph",
        text: "In short, spend your first budget on safe practice and good coaching. Add personal equipment one item at a time, after your coach confirms it fits your setup and your goals.",
      },
      {
        type: "ctaBanner",
        heading: "Get equipment advice before you buy",
        body: "Book a lane at Trisea Club and let a coach check your rifle, sights and kit before you spend more.",
        buttonLabel: "Book a lane",
        buttonHref: "/#contact",
      },
    ],
    sources: OFFICIAL_SOURCES,
  },
  {
    title: "Your First 10m Shooting Competition: A Calm Match-Day Guide",
    slug: "first-10m-shooting-competition-match-day-guide",
    excerpt:
      "What to expect on your first 10m air rifle or air pistol competition day, from registration and sighting shots to nerves and recovery.",
    quickAnswer:
      "Treat your first 10m competition as a chance to complete a full match routine, not as a test of your worth. Arrive early, register and check equipment, follow range commands, use your sighting shots calmly and focus on one clean shot at a time.",
    keyTakeaways: [
      "Preparation the night before removes most first-match stress.",
      "Registration, equipment check and range commands follow a clear order.",
      "Sighting shots help you confirm sight settings and settle nerves.",
      "One messy shot is just one shot; restart your routine for the next one.",
    ],
    categorySlug: "competition",
    seoTitle: "Your First 10m Shooting Competition: Calm Match-Day Guide",
    seoDescription:
      "A practical guide to your first 10m air rifle or air pistol competition in India: what to pack, registration, sighting shots, nerves and range etiquette.",
    hero: {
      file: "prog-3.jpg",
      alt: "Indian air rifle athlete in competition clothing at the Paris 2024 Olympics",
      credit: "Sgt. 1st Class Kulani Lakanaria, U.S. Army",
      license: "Public domain",
      licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Ramita_Jindal_(240729-A-UW671-1002)_(cropped).jpg",
    },
    inlineQuery: "10m Air Rifle Mixed International 2018 YOG (41)",
    inlineFileTitle: "File:10m Air Rifle Mixed International 2018 YOG (41).jpg",
    inlineAlt: "Indoor 10m shooting range with numbered lanes, electronic targets and athletes preparing for a match",
    inlineCaption: "An organised range runs on clear lane numbers, timed relays and range officer commands.",
    blocks: [
      {
        type: "paragraph",
        text: "The first competition is a different kind of range day. There are other clubs, registration desks, equipment checks, timed relays and the quiet hum of electronic targets. It is normal to feel nervous. The goal is not to pretend the nerves are absent. It is to give them a familiar routine to follow.",
      },
      {
        type: "paragraph",
        text: "Whether you shoot 10m air rifle or 10m air pistol, your first match is a learning experience. Go in with a small, clear plan and let the match teach you what to practice next.",
      },
      { type: "heading", level: 2, text: "Prepare the night before" },
      {
        type: "paragraph",
        text: "Pack your kit early and check it against a short list. Rifle or pistol shooters should confirm the equipment they plan to use meets the event rules. Carry your club or membership details if the organisers ask for them. Keep your bag light and make sure your eye protection is easy to reach.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Check reporting time, venue entry and relay details with the organisers.",
          "Pack eye protection, pellets, sight tools, a cloth, water and a light snack.",
          "Confirm with your coach that your rifle, pistol or clothing meets the event rules.",
          "Plan your travel with extra time for traffic, parking and finding the right gate.",
        ],
      },
      { type: "heading", level: 2, text: "Arrive early and finish registration calmly" },
      {
        type: "paragraph",
        text: "Reach the venue with enough time to register, find your lane and settle your bag. If an equipment check is required, hand over your rifle or pistol and let the official inspect it. Ask questions politely if you do not understand a step. Officials are there to keep the match fair and safe. Once you know your reporting time and lane, walk the route from the entry gate to the range so you are not searching for the right door when the relay is called.",
      },
      {
        type: "paragraph",
        text: "Once your lane is assigned, set up your kit the way you do in practice. Put the pellet tray in its usual spot, check your sight settings and confirm your lane number. Small familiar actions help your mind settle.",
      },
      { type: "heading", level: 2, text: "Use sighting shots as information" },
      {
        type: "paragraph",
        text: "Most events allow a short sighting period before the scored shots. Use those shots to confirm your setup and sight alignment, not to chase a perfect group. Make a small sight adjustment only if the group is clearly away from where you expect. If you are unsure, leave the sight alone and trust your coach's advice.",
      },
      {
        type: "callout",
        tone: "note",
        heading: "Before the match starts",
        body: "Take one slow breath, let your shoulders drop and remind yourself of one simple cue such as a calm hold or a smooth trigger. One cue is enough for the whole match.",
      },
      { type: "heading", level: 2, text: "Shoot one shot at a time" },
      {
        type: "paragraph",
        text: "When the match begins, focus on the routine you practised. Set up, align the sights, settle, squeeze and follow through. Do not count how many points you need or worry about the shooter in the next lane. The only shot you can control is the one in front of you.",
      },
      {
        type: "paragraph",
        text: "If a shot feels rushed or a group drifts, resist changing everything at once. Finish the series, take a short pause and return to your basic setup. Nerves often show up as a faster trigger or tighter grip. Softening your shoulders and slowing the shot routine usually helps more than a big technical change.",
      },
      { type: "heading", level: 2, text: "Reset calmly between series" },
      {
        type: "paragraph",
        text: "A match is divided into short series with a pause in between. Use that pause on purpose. Put the rifle or pistol down safely, relax your shoulders, unclench your hands and take two easy breaths. Check that your pellet tray is tidy and that nothing has rolled off the bench. Then return to the lane with the same setup routine you used for the first shot.",
      },
      {
        type: "paragraph",
        text: "Do not spend the break reviewing the scoreboard or listening to what other lanes are doing. If a series did not go well, tell yourself one simple adjustment and leave the rest behind. Many first-time competitors rush the next series because they want to recover points immediately. A short, deliberate pause keeps the match from speeding up in your head. When the next series begins, treat it as a fresh start with the same first-shot routine.",
      },
      {
        type: "quote",
        quote: "A match is just a practice session with a scoreboard. Keep the same calm habits you use on a quiet afternoon.",
        attribution: "Trisea coaching team",
        role: "Match preparation",
      },
      { type: "heading", level: 2, text: "Handle the score with perspective" },
      {
        type: "paragraph",
        text: "When the match ends, unload and put your equipment down safely before you look at the final score. Talk with your coach about two things that went well and one thing to practise next. A first score is a starting point, not a verdict. Many strong club shooters look back at their first competition as the day they learned how to stay calm under a timer.",
      },
      {
        type: "paragraph",
        text: "Ask your coach or range officer what happens next, thank the organisers and check that you leave with all your kit. Write a few notes while the experience is fresh. Your next competition will feel more familiar because you already know the flow.",
      },
      {
        type: "ctaBanner",
        heading: "Prepare for your first competition with a coach",
        body: "Practice timed cards and match-day routines on a Trisea Club lane before your first event.",
        buttonLabel: "Book a match practice",
        buttonHref: "/#contact",
      },
    ],
    sources: OFFICIAL_SOURCES,
  },
  {
    title: "A Parent's Guide to Starting Your Child in 10m Air Shooting",
    slug: "parents-guide-starting-child-in-10m-air-shooting",
    excerpt:
      "What parents should ask before their child joins a shooting club, how to support healthy progress and why safety and routine come first.",
    quickAnswer:
      "Before your child joins a 10m air rifle or air pistol club, visit the range, meet the coach and confirm safety supervision, age-appropriate equipment and a clear practice schedule. Support consistent effort, not just scores, and keep equipment secured at home.",
    keyTakeaways: [
      "Visit the range and ask how safety, supervision and equipment are managed.",
      "Choose a discipline because the child enjoys it, not because of early scores.",
      "Praise preparation and calm effort more than rankings or medals.",
      "Keep rifles, pistols and pellets securely stored and transport them safely.",
    ],
    categorySlug: "juniors",
    seoTitle: "Parents Guide to Starting a Child in 10m Air Shooting",
    seoDescription:
      "A parent's guide to 10m air rifle and air pistol for children in India: safety questions, coach support, practice balance, equipment and healthy progress.",
    hero: {
      file: "prog-4.jpg",
      alt: "Indian air rifle athlete Pooja Ghatkar smiling with her rifle at the South Asian Games",
      credit: PIB_CREDIT,
      license: "GODL-India",
      licenseUrl: GODL_URL,
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Pooja_Ghatkar_at_the_12th_South_Asian_Games_2016.jpg",
    },
    inlineQuery: "10m Air Rifle Mixed International 2018 YOG (96)",
    inlineFileTitle: "File:10m Air Rifle Mixed International 2018 YOG (96).jpg",
    inlineAlt: "Young air rifle athletes and a coach celebrating together on an indoor shooting range",
    inlineCaption: "A supportive coach and a calm team environment help young shooters enjoy the sport.",
    blocks: [
      {
        type: "paragraph",
        text: "Most parents who walk into a shooting club for the first time have the same quiet question. Is this safe for my child, and will it be a healthy activity? Those are exactly the right questions to ask. A well-run junior programme teaches patience, responsibility and self-control alongside technique.",
      },
      {
        type: "paragraph",
        text: "As a parent, your role is not to coach from the sidelines. It is to choose a safe environment, ask sensible questions and offer steady support while your child learns at their own pace.",
      },
      { type: "heading", level: 2, text: "Visit the range before you enrol" },
      {
        type: "paragraph",
        text: "Ask to visit during a junior session so you can see how the range operates. Watch how children enter and leave the firing line, how equipment is handled and whether a coach is always present. A good junior session is calm and orderly, with clear commands and plenty of time for questions.",
      },
      {
        type: "list",
        style: "bullet",
        items: [
          "Who supervises the lane, and how many children does each coach watch at once?",
          "How are rifles and pistols stored, checked and handed to young shooters?",
          "What eye protection is used, and how are pellets counted and managed?",
          "What happens if a child feels tired, nervous or wants to stop for the day?",
          "What is the expected practice schedule, and how do parents get progress updates?",
        ],
      },
      { type: "heading", level: 2, text: "Let the child choose the discipline" },
      {
        type: "paragraph",
        text: "Some children feel at home with the supported standing stance of 10m air rifle. Others enjoy the compact challenge of 10m air pistol. Let your child try both under a coach and see which one holds their interest. Do not compare siblings, friends or early scores. Enjoyment is the strongest sign that a child will keep practising.",
      },
      {
        type: "paragraph",
        text: "Age is only one factor. A child should be able to follow safety instructions, hold attention for a short session and tell a coach when something feels uncomfortable. A good coach will adapt the session length and equipment to suit the child.",
      },
      {
        type: "callout",
        tone: "note",
        heading: "Questions to ask the coach after a trial",
        body: "Ask what your child did well, what they should practice next and how much practice is appropriate during the school week. Keep the answer simple and avoid turning it into a second lesson at home.",
      },
      { type: "heading", level: 2, text: "Keep practice in balance with school and rest" },
      {
        type: "paragraph",
        text: "Young shooters do not need long, exhausting sessions. Short and regular practice protects attention and helps technique settle. Keep range days visible on the family calendar and protect sleep, school work and other activities. If your child seems tired or reluctant, ask what feels difficult instead of pushing for more attendance.",
      },
      {
        type: "paragraph",
        text: "Dry practice at home should only happen with proper storage and supervision. Ask your coach what is safe for your child's age and equipment. Many young shooters do well with simple hold and breathing practice using a safe, unloaded setup under adult supervision.",
      },
      { type: "heading", level: 2, text: "Keep communication open with the coach" },
      {
        type: "paragraph",
        text: "Ask your child how the session felt before asking what they scored. If something upset them, tell the coach so the next session can start with a clean slate. Coaches see many children learn the same basic skills at different speeds, and they can usually suggest a small change that makes practice feel easier and more enjoyable. A calm conversation after the range often reveals more than a long list of technical corrections, so listen first and keep your questions simple.",
      },
      {
        type: "paragraph",
        text: "Parent updates do not need to be long. A quick message after a few weeks asking what your child should practise at home and what to leave alone is enough. Keep technical advice in the coach's hands and let home be a place to rest, eat well and pack the bag for the next visit. That clear division keeps the sport enjoyable for everyone, and it helps your child trust the coach when a correction is needed.",
      },
      { type: "heading", level: 2, text: "Support effort, not just results" },
      {
        type: "paragraph",
        text: "Scores rise and fall, especially during growth and early skill development. Praise your child for preparing their bag, listening to the coach and finishing a calm routine. When a card is lower than expected, ask what they enjoyed or learned. Let the coach handle technical corrections so your child hears one clear voice.",
      },
      {
        type: "quote",
        quote: "A young shooter who feels safe, rested and respected will stay in the sport far longer than one who is pushed for a score.",
        attribution: "Trisea coaching team",
        role: "Junior academy",
      },
      { type: "heading", level: 2, text: "Make safety a family habit" },
      {
        type: "paragraph",
        text: "At home, store rifles, pistols, pellets and accessories securely and separately from everyday items. Follow all club and legal requirements for transport and storage. Teach your child to never handle equipment without a coach or parent present and to tell an adult immediately if something feels wrong.",
      },
      {
        type: "paragraph",
        text: "When these habits are clear, the sport becomes a steady part of family life. Your child learns that focus is built one calm session at a time, and you get to watch confidence grow without the pressure of chasing medals too early.",
      },
      {
        type: "ctaBanner",
        heading: "Bring your child for a supervised trial",
        body: "Visit Trisea Club, meet the junior coaching team and see how a safe beginner session runs.",
        buttonLabel: "Book a junior trial",
        buttonHref: "/#contact",
      },
    ],
    sources: OFFICIAL_SOURCES,
  },
];
