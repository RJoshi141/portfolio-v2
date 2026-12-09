// The bot's brain. Everything it knows comes from the same data files the site renders, so its
// answers stay in sync with the case studies. Two modes:
//   local:  a small intent matcher over that data. Instant, free, works on any static host.
//   remote: if VITE_BOT_URL is set, questions go to a tiny proxy (see bot-worker/) that asks an
//           LLM with the same knowledge as context. Falls back to local if it fails.
// Voice: sweet and gentle. Most answers have a few wordings so it never sounds canned, and each
// one offers a soft next step (follow-up chips) instead of leaving you at a dead end.
import { featured, selected } from "../../revamp/data/projects";
import { experience, writing, socials, CALENDLY } from "../../revamp/data/content";

const BASE = import.meta.env.BASE_URL || "/";
const REMOTE = import.meta.env.VITE_BOT_URL;

const PROJECTS = [...featured, ...selected];
const link = (label) => socials.find((s) => s.label === label)?.href;
const EMAIL = (link("Email") || "").replace("mailto:", "");
const GITHUB = link("GitHub");
const LINKEDIN = link("LinkedIn");
const MEDIUM = link("Medium");
const RESUME_PDF = `${BASE}Resume.pdf`;

// words people use for a project that aren't in its name
const ALIASES = {
  joydrop: ["joydrop", "joy drop", "startup", "social app", "communities", "community"],
  utter: ["utter", "watch", "apple watch", "wrist", "voice capture", "voice notes", "voice memo"],
  layer: ["layer", "skincare", "skin care", "ingredient", "routine", "serum", "beauty"],
  bound: ["bound", "book club", "books", "reading", "bookclub", "spoiler"],
  even: ["even", "hills", "slope", "wheelchair", "accessib", "routing", "directions", "curb", "map"],
  cellscope: ["cellscope", "cell scope", "battery", "batteries", "hardware", "smbus", "gas gauge"],
  "iphone-duo": ["duo", "fold", "foldable", "iphone duo", "iphone fold"],
  zoomies: ["zoomies", "game", "dog", "pixel art", "spritekit"],
  lumon: ["lumon", "severance", "retro"],
};

// ---------------------------------------------------------------- the visitor's clock
// Pip goes by the visitor's own time: what they'd call morning, and a sleepier Pip late at night.
export const partOfDay = (d = new Date()) => {
  const h = d.getHours();
  return h >= 5 && h < 12 ? "morning" : h < 17 && h >= 12 ? "afternoon" : h >= 17 && h < 22 ? "evening" : "night";
};
const season = (d = new Date()) => {
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 1 && day <= 7) return "Happy new year!";
  if (m === 2 && day === 14) return "Happy Valentine's Day!";
  if (m === 10 && day >= 25) return "Happy spooky season!";
  if (m === 12 && day >= 15) return "Happy holidays!";
  return "";
};
const withSeason = (text) => { const s = season(); return s ? `${s} ${text}` : text; };

// ---------------------------------------------------------------- text helpers
const norm = (s) => ` ${s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9+#.&\s-]/g, " ").replace(/\s+/g, " ").trim()} `;
// a word, or the start of one ("project" matches "projects")
const has = (q, words) => words.some((w) => q.includes(` ${w}`));
const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
const firstSentence = (s = "") => (s.match(/^.+?[.!?](\s|$)/) || [s])[0].trim();
// pick a wording, never the same one twice in a row from the same list
const lastPick = new WeakMap();
const pick = (arr) => {
  let i = Math.floor(Math.random() * arr.length);
  if (arr.length > 1 && i === lastPick.get(arr)) i = (i + 1) % arr.length;
  lastPick.set(arr, i);
  return arr[i];
};
// sometimes, not always: little asides read as personality only if they're rare
const maybe = (chance, text) => (Math.random() < chance ? ` ${text}` : "");
const tag = (p) => (p.tagline || "").replace(/[.!?]+$/, "");
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const caseAction = (p) => ({ label: `Open ${p.name}`, href: `#/work/${p.slug}` });
const ghAction = (p) => p.github && { label: "Code on GitHub", href: p.github, external: true };

const findProject = (q) => {
  let best = null, score = 0;
  for (const p of PROJECTS) {
    const words = [p.name.toLowerCase(), ...(ALIASES[p.slug] || [])];
    const s = words.reduce((n, w) => n + (q.includes(` ${w}`) ? w.length : 0), 0);
    if (s > score) { best = p; score = s; }
  }
  return best;
};
const findCompany = (q) => experience.find((e) => {
  const n = norm(e.company);
  return q.includes(n) || q.includes(` ${n.trim().split(" ")[0]}`) || (e.company === "P&G" && has(q, ["pg", "p&g", "procter", "proctor"]));
});
const usingTech = (q) => PROJECTS.filter((p) => (p.stack || []).some((t) => {
  const n = norm(t).trim();
  return n.length > 2 && q.includes(` ${n}`);
}));
// how the bot feels about each project, in its own words, then what it is in one plain line
const REACT = {
  joydrop: ["Joydrop is where she works now, so it's a bit like her home.", "Ooh, Joydrop. That's the big one.", "Joydrop is all about noticing the people around you. I think that's sweet."],
  utter: ["Utter is for the thoughts that show up halfway through a walk.", "Utter is for people who think best out loud.", "Utter! Tiny screen, big ideas."],
  layer: ["Layer is for anyone who's ever squinted at the back of a bottle.", "If your shelf has more serums than you can keep track of, Layer is for you.", "Layer is very calm: warm paper colours and a routine that sorts itself."],
  bound: ["Bound is a cozy one, wooden shelves and all.", "If you've ever been spoiled by a friend who read ahead, Bound is your new favorite.", "Bound keeps the book club out of the group chat."],
  even: ["Even is very San Francisco. Those hills are no joke.", "Even is about getting around without a surprise 15% hill.", "Even is the one that cares about curb ramps. I'm quite proud of her for that."],
  cellscope: ["CellScope is for the hardware folks. It listens to batteries talk.", "CellScope is very nerdy, in the best way."],
  "iphone-duo": ["This one's playful: she took Apple's foldable model and made it actually fold.", "The Duo is a little toy you can't stop fiddling with."],
  zoomies: ["Zoomies! It's my favorite.", "Zoomies is pure fun, and she drew every sprite herself."],
  lumon: ["For the Severance fans: she rebuilt the numbers terminal.", "Lumon is the mysterious one. Try not to find the numbers scary."],
};
const WHAT = {
  joydrop: "She took it from a web app to a shipped iPhone app, redesigned the UI along the way and built Communities end to end.",
  utter: "You speak a thought on your Apple Watch and find it transcribed and sorted on your iPhone.",
  layer: "Snap a bottle and it explains what's inside, then builds a morning and night routine in the right order, all on the phone.",
  bound: "Books sit on wooden shelves, your club leaves spoiler-safe notes in the margins, and the monthly meetup gets planned right in the app.",
  even: "It plans step-free routes around how you get around, shows you why, and runs right in the browser.",
  cellscope: "It reads a battery's gas-gauge chip over SMBus, stores every reading in Postgres and charts it live.",
  "iphone-duo": "You can drag it open, stop it halfway and watch the screens wake up as the hinge moves.",
  zoomies: "It's a retro endless runner where a dog dodges logs and collects bones.",
  lumon: "A playable refinement terminal: sort the scary numbers into the bins, earn a Waffle Party, and every sound is made in the browser.",
};
const reactTo = (p) => (REACT[p.slug] ? pick(REACT[p.slug]) : pick(OPENERS)(p));
const OPENERS = [(p) => `Ah, ${p.name}.`, (p) => `${p.name}, good choice.`, (p) => `Ooh, ${p.name}.`, (p) => `Let me tell you about ${p.name}.`];
const ASIDES = ["I've watched the demo more times than I'd like to admit.", "The case study has the whole story, with pictures.", "It's one of the ones I think about while I float around down here."];

// another project to suggest after this one
const nextProject = (p) => {
  const i = featured.findIndex((f) => f.slug === p?.slug);
  return featured[(i + 1) % featured.length];
};

// ---------------------------------------------------------------- answers
const projectAnswer = (p, q) => {
  const more = nextProject(p);
  const follow = [`What's ${p.name} built with?`, `Tell me about ${more.name}`];
  if (has(q, ["stack", "tech", "built with", "build", "made with", "language", "framework", "how"]) && p.stack?.length) {
    return {
      text: pick([
        `${p.name} is built with ${list(p.stack)}.`,
        `For ${p.name}, she reached for ${list(p.stack)}.`,
        `Under the hood, ${p.name} runs on ${list(p.stack)}. She picks each piece on purpose.`,
      ]),
      actions: [caseAction(p), ghAction(p)].filter(Boolean),
      follow: [`Tell me about ${more.name}`, "What else has she made?"],
    };
  }
  // the first line of the summary, plus the next one if the first is only a setup
  const one = firstSentence(p.summary);
  const why = one.length < 60 ? `${one} ${firstSentence((p.summary || "").slice(one.length).trim())}`.trim() : one;
  const react = reactTo(p);
  const what = WHAT[p.slug] || why;
  return {
    text: `${react} ${what}${p.role?.startsWith("Solo") && Math.random() < 0.6 ? pick([" She designed and built it all on her own.", " She did it solo, design and code.", " All her, start to finish."]) : ""}${maybe(0.3, pick(ASIDES))}`,
    actions: [caseAction(p), ghAction(p)].filter(Boolean),
    follow,
  };
};

const companyAnswer = (e) => ({
  text: `${pick(["At", "Over at", "When she was at"])} ${e.company}, she was ${/^[aeiou]/i.test(e.title) ? "an" : "a"} ${e.title} (${e.when}, ${e.where}). ${e.bullets[0]}`,
  actions: [e.caseStudy ? { label: "Read the case study", href: e.caseStudy } : null, e.link ? { label: `Visit ${e.company}`, href: e.link, external: true } : null].filter(Boolean),
  follow: ["Where else has she worked?", "What has she made?"],
});

const CONTACT = () => ({
  text: `${pick([
    `She'd love to hear from you. The best way is email, at ${EMAIL}. She's on LinkedIn too.`,
    `You can write to her at ${EMAIL}. LinkedIn works as well.`,
    `Oh, please do say hi. Email is best: ${EMAIL}. I'll keep floating while you write.`,
  ])} ${pick(["If you're a recruiter, you can book a quick chat with her too.", "Recruiters can skip the email and book a quick chat instead."])}`,
  actions: [{ label: "Email her", href: `mailto:${EMAIL}`, external: true }, { label: "Book a quick chat", href: CALENDLY, external: true }, { label: "LinkedIn", href: LINKEDIN, external: true }],
  follow: ["Can I see her resume?"],
});

const RECRUITER = () => ({
  text: pick([
    "Oh, how exciting! If you're hiring, the quickest way is to book a short call with her. She'd love to hear about the role.",
    "Are you a recruiter? Ritika keeps a little calendar just for you. Pick a time and she'll be there.",
  ]),
  actions: [{ label: "Book a quick chat", href: CALENDLY, external: true }, { label: "Resume", href: "#/resume" }, { label: "Email her", href: `mailto:${EMAIL}`, external: true }],
  follow: ["Where has she worked?", "What has she made?"],
});

// "good morning" at 11pm gets a gentle wink; otherwise greetings follow the visitor's clock
const timeHello = (q) => {
  const said = q.match(/good (morning|afternoon|evening)/)?.[1], now = partOfDay();
  if (said && said !== now) return now === "night" ? `Good ${said}! Well, it's the middle of the night for you, but I'm wide awake now.` : `Good ${said} to you too! Though I think it's ${now} where you are.`;
  if (said || Math.random() < 0.5) return pick(HELLO[now]);
  return "";
};
const HELLO = {
  morning: ["Good morning! Grab a coffee and I'll tell you about Ritika's work.", "Morning! I'm all fresh for the day. What would you like to know?"],
  afternoon: ["Good afternoon! What can I tell you about Ritika?", "Hello! Perfect time for a little afternoon float. What would you like to know?"],
  evening: ["Good evening! Winding down? I can give you the short version of Ritika's work.", "Evening! Cozy hour. What shall we talk about?"],
  night: ["Oh, hello, night owl. It's late, but I'm happy to keep you company.", "Hi! Burning the midnight oil? Me too, sort of."],
};

// small talk first: these shape how it feels to talk to
const INTENTS = [
  { test: (q) => q.trim() === "" || /^ (hi|hey|hello|hiya|howdy|yo|heya|hey hey|good (morning|afternoon|evening))( there| pip| bot| friend)?[ !.]*$/.test(q),
    answer: (q) => ({ text: timeHello(q) || pick([
      "Hi there, it's so nice to meet you. What would you like to know about Ritika?",
      "Hello, friend! I'm happy you're here. Ask me anything about Ritika and her work.",
      "Oh, hi! You found me. What shall we talk about?",
      "Hey hey! Pip here. Want the tour of Ritika's work?",
      "Hello! You've caught me mid-float. How can I help?",
    ]), follow: "starters" }) },
  { test: (q) => has(q, ["how are you", "how r u", "how are u", "hows it going", "how is it going", "how do you do", "hows your day", "how is your day", "you ok", "you good"]),
    answer: () => ({ text: pick([
      "I'm doing well, thank you for asking. Floating along down here keeps me happy. How are you?",
      "Very well, thank you! It's a cozy day at the bottom of the page. What can I tell you?",
      "A little sleepy, but happy you're here. How about you?",
      "Wonderful, now that someone's come to chat. How's your day going?",
      "Oh, I'm good! My antennas are buzzing a little, that means I'm happy. And you?",
    ]) }) },
  { test: (q) => has(q, ["whats up", "wassup", "sup ", "whats new"]),
    answer: () => ({ text: pick([
      "Not much! Just floating along the bottom of the page, keeping an eye on things.",
      "Oh, the usual: a little float, a little twirl, maybe a nap later. What brings you here?",
    ]), follow: "starters" }) },
  { test: (q) => has(q, ["im good", "im fine", "im great", "im well", "im okay", "im ok", "doing well", "doing good", "not bad", "good thanks", "pretty good", "all good"]),
    answer: () => ({ text: pick([
      "I'm so glad to hear that. Is there anything about Ritika I can help with?",
      "Yay, that makes me happy. What would you like to know?",
      "Good, good. Shall I show you around her work?",
    ]), follow: "starters" }) },
  { test: (q) => has(q, ["im tired", "im sad", "bad day", "not great", "rough day", "im stressed", "not good"]),
    answer: () => ({ text: pick([
      "Oh no, I'm sorry. Sending you a soft little float of support. Take your time here.",
      "That sounds hard. I hope the rest of your day is gentler. I'm here if you'd like a distraction.",
    ]) }) },
  { test: (q) => has(q, ["your name", "who are you", "what are you", "are you ai", "are you a bot", "are you real", "how do you work", "about yourself", "about you", "tell me about you", "who is pip", "whos pip", "what can you do", "what do you do", "who made you", "who built you", "who created you", "introduce yourself"]),
    answer: () => ({ text: pick([
      "I'm Pip, Ritika's little helper. She made me for her portfolio, and I know everything on this site: her work, her projects and how to reach her.",
      "My name is Pip! I float along the bottom of Ritika's site and tell people about her work. And sometimes I nap.",
      "I'm Pip. Ritika built me out of glass and a little bit of code. I like floating, napping, and talking about the things she makes.",
      "Pip, at your service! I'm small, I'm pink, and I know a lot about Ritika. Ask me anything about her work, or how to reach her.",
      "I'm a tiny glass bot called Pip. Ritika made me to keep visitors company. My favorite things are twirling and good questions.",
    ]), follow: ["Can you dance?", "What has she made?", "Who is Ritika?"] }) },
  { test: (q) => has(q, ["favorite project", "favourite project", "your favorite", "your favourite"]),
    answer: () => ({ text: pick([
      "Ooh, that's like picking a favorite star. If I had to choose, Zoomies, because there's a dog in it.",
      "Hmm. Even makes me proudest, and Bound makes me feel coziest. Don't tell the others.",
    ]), follow: ["Tell me about Even", "Tell me about Zoomies"] }) },
  { test: (q) => has(q, ["sleep", "nap", "tired", "rest ", "dream"]),
    answer: () => ({ text: pick([
      "I do take little naps when it gets quiet. If you leave me be for a while, you might catch me snoozing.",
      "Naps are my favorite. I dream about tidy code and soft pink clouds.",
      "Only when nobody's around. Stay still for a bit and you'll see the little z's.",
    ]) }) },
  { test: (q) => has(q, ["dance", "dancing", "groove", "boogie", "party", "music"]),
    answer: () => ({ text: pick(["Like this? Look down!", "Oh, I love dancing. Watch me go!", "Okay, but only because you asked nicely. Look down!", "Music on! Well, in my head."]), mood: "dance" }) },
  { test: (q) => has(q, ["twirl", "spin"]),
    answer: () => ({ text: pick(["Click me and I'll twirl for you!", "I love a good spin. Give me a click and watch."]), mood: "blush" }) },
  { test: (q) => has(q, ["cute", "adorable", "love you", "love this", "love pip", "sweet", "so nice", "lovely", "pretty", "beautiful", "good bot", "best bot", "amazing", "awesome", "cool site", "nice site", "great site", "love the site", "love your", "wow"]),
    answer: () => ({ text: pick([
      "Oh… thank you, that's so kind. You've made me a little pink.",
      "Aw, that's very sweet of you to say. Ritika will be happy to hear it.",
      "Stop it, you'll make my antennas glow.",
      "Eee. Thank you. I'm going to do a happy little float now.",
      "You're making me blush, and I'm already pink!",
      "That's the nicest thing I've heard all day. I'll tell Ritika you said so.",
      "Oh! Thank you. Everything here was made with a lot of care, so that means a lot.",
    ]), mood: "blush" }) },
  { test: (q) => has(q, ["thank", "thx", "ty ", "appreciate", "helpful", "you helped"]),
    answer: () => ({ text: pick([
      "You're very welcome. It was a pleasure.",
      "Anytime at all. I'm glad I could help.",
      "Of course! That's what I'm here for, well, that and napping.",
      "Happy to help! Come back if you think of anything else.",
      "Aw, you're welcome. That made my day a little brighter.",
    ]), mood: "blush" }) },
  { test: (q) => has(q, ["bye", "goodbye", "see you", "see ya", "later", "goodnight", "good night", "gotta go", "have to go", "take care", "cya"]),
    answer: () => ({ text: pick([
      "Bye for now, take care! I'll be floating right here.",
      "Goodbye, friend. Come back and visit anytime.",
      "See you soon. I might be asleep, but you can wake me.",
      "Take care! If you're hiring, Ritika's calendar is always open for a quick chat.",
      "Bye bye! Thanks for keeping me company.",
    ]), actions: [{ label: "Book a quick chat", href: CALENDLY, external: true }] }) },
  { test: (q) => has(q, ["recruit", "hire", "hiring", "open role", "a role", "opening", "interview", "schedule", "book a", "call ", "calendly", "meeting", "available", "open to", "opportunit", "talent"]),
    answer: RECRUITER },
  { test: (q) => has(q, ["email", "mail", "contact", "reach", "say hi", "say hello", "get in touch", "message her", "talk to her", "connect"]),
    answer: CONTACT },
  { test: (q) => has(q, ["linkedin"]),
    answer: () => ({ text: "Here she is on LinkedIn. Do say hello.", actions: [{ label: "LinkedIn", href: LINKEDIN, external: true }] }) },
  { test: (q) => has(q, ["resume", "cv", "résumé"]),
    answer: () => ({ text: "Of course. Her resume covers Joydrop, Bright Mind Enrichment, Toyota, BECO Ventures, P&G and Kroger. You can read it here or take the PDF with you. If it looks like a fit, you can book a quick chat with her.", actions: [{ label: "View resume", href: "#/resume" }, { label: "Download PDF", href: RESUME_PDF, external: true }, { label: "Book a quick chat", href: CALENDLY, external: true }], follow: ["How can I say hi?"] }) },
  { test: (q) => has(q, ["github", "repo", "source code", "open source"]) && !findProject(q),
    answer: () => ({ text: "Her code lives on GitHub, including Layer, Bound, Even, Utter and this very portfolio.", actions: [{ label: "GitHub", href: GITHUB, external: true }] }) },
];

const LATER = [
  { test: (q) => has(q, ["now", "current", "today", "these days", "working on", "doing", "job", "role", "position"]) && !has(q, ["projects"]),
    answer: () => ({ ...companyAnswer(experience[0]), text: `Right now she's the founding product engineer at Joydrop in San Francisco. ${experience[0].bullets[0]}` }) },
  { test: (q) => has(q, ["experience", "work history", "career", "companies", "worked", "jobs", "background", "internship", "co-op", "coop"]),
    answer: () => ({
      text: `${pick(["She's been a few places!", "Quite a journey, actually."])} ${list(experience.map((e) => e.company))}. These days she's the founding product engineer at Joydrop, and before that her co-ops took her from Cincinnati all the way to Singapore.`,
      actions: [{ label: "About her", href: "#/about" }, { label: "Resume", href: "#/resume" }, { label: "Book a quick chat", href: CALENDLY, external: true }],
      follow: ["What does she do at Joydrop?", "Tell me about Toyota"],
    }) },
  { test: (q) => has(q, ["ai ", "llm", "machine learning", "ml ", "model", "intelligence", "gpt", "claude", "vision", "speech", "voice"]),
    answer: () => {
      const ai = PROJECTS.filter((p) => (p.stack || []).some((t) => /model|vision|speech|llm|ai/i.test(t)));
      return { text: `Yes, a few of her apps use AI right on the device, so nothing leaves your phone: ${list(ai.map((p) => `${p.name} (${lower(tag(p))})`))}.`, actions: ai.slice(0, 3).map(caseAction), follow: ai[0] ? [`Tell me about ${ai[0].name}`] : undefined };
    } },
  { test: (q) => has(q, ["ios", "iphone", "swift", "mobile", "apple"]),
    answer: () => {
      const ios = PROJECTS.filter((p) => /ios|watch/i.test(p.platform || "") || (p.stack || []).includes("Swift"));
      return { text: `She makes a lot for Apple devices: ${list(ios.map((p) => p.name))}. Mostly SwiftUI, with on-device models where they help.`, actions: ios.slice(0, 3).map(caseAction) };
    } },
  { test: (q) => has(q, ["web", "react", "frontend", "front end", "website", "typescript", "next.js", "nextjs"]),
    answer: () => {
      const web = PROJECTS.filter((p) => /web/i.test(p.platform || ""));
      return { text: `On the web, there's ${list(web.map((p) => p.name))}. She works in React and TypeScript, and Next.js with NestJS at Joydrop.`, actions: web.slice(0, 3).map(caseAction) };
    } },
  { test: (q) => has(q, ["skill", "stack", "tech", "language", "tools", "good at", "strength", "know"]),
    answer: () => {
      const count = {};
      PROJECTS.forEach((p) => (p.stack || []).forEach((t) => (count[t] = (count[t] || 0) + 1)));
      const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
      return { text: `She works across the whole stack. The tools she reaches for most are ${list(top)}, and she designs everything in Figma first.`, follow: ["Does she do AI?", "What has she made?"] };
    } },
  { test: (q) => has(q, ["project", "built", "build", "portfolio", "apps", "made", "make", "favorite", "best work", "show me", "else"]),
    answer: () => ({
      text: `${pick(["Oh, there's so much to show you.", "Where do I start? Okay.", "Her little shelf of projects:"])} ${featured.slice(0, 5).map((p) => `${p.name}, ${lower(tag(p))}`).join("; ")}. ${pick(["Which one sounds nice?", "Want to hear about one?", "Pick one and I'll tell you its story."])}`,
      actions: featured.slice(0, 4).map(caseAction),
      follow: featured.slice(0, 3).map((p) => `Tell me about ${p.name}`),
    }) },
  { test: (q) => has(q, ["school", "study", "studied", "university", "college", "degree", "education", "graduat", "cincinnati", "uc "]),
    answer: () => ({ text: pick(["She studied Computer Science at the University of Cincinnati. She even gave a student address at commencement, which I think is wonderful.", "Computer Science, at the University of Cincinnati. Go Bearcats! She spoke at her commencement, too."]) }) },
  { test: (q) => has(q, ["writ", "article", "blog", "medium", "post"]),
    answer: () => ({ text: `She writes kind, practical pieces about interviews and her path, like ${list(writing.slice(0, 2).map((w) => `"${w.title}"`))}.`, actions: [...writing.slice(0, 2).map((w) => ({ label: w.where === "Medium" ? "Read on Medium" : "Read it", href: w.link, external: true })), MEDIUM && { label: "Medium", href: MEDIUM, external: true }].filter(Boolean).slice(0, 3) }) },
  { test: (q) => has(q, ["where", "based", "live", "location", "city", "located"]),
    answer: () => ({ text: pick(["She lives in San Francisco, among the hills and the fog.", "San Francisco! Which explains Even, all those hills."]) }) },
  { test: (q) => has(q, ["hobb", "fun", "free time", "outside", "weekend", "interest", "photo"]),
    answer: () => ({ text: "When she's not building, she takes photos, runs the odd 5K, goes to book club in the park, dances at community Zumba and plays badminton.", actions: [{ label: "See her photos", href: "#/about" }] }) },
  { test: (q) => has(q, ["design", "figma", "ux", "ui"]),
    answer: () => ({ text: "She's an engineer with a designer's eye. She designs her projects in Figma first, and at Joydrop she takes the UI from Figma all the way to shipped code." }) },
  { test: (q) => has(q, ["who", "about", "tell me", "ritika", "herself", "bio", "introduce", "summary"]),
    answer: () => ({
      text: "Ritika is a software engineer in San Francisco. She loves looking after a product from the very first idea to the version people use every day. She's the founding product engineer at Joydrop, and she cares how things feel, not just whether they work.",
      actions: [{ label: "About her", href: "#/about" }, { label: "Her work", href: "#/work" }, { label: "Book a quick chat", href: CALENDLY, external: true }],
      follow: ["What has she made?", "Where has she worked?"],
    }) },
];

let lastProject = null;

export const answerLocally = (raw) => {
  const q = norm(raw);
  for (const i of INTENTS) if (i.test(q)) return i.answer(q);
  // a named project wins over general topics; "it" / "that" refers to the last one
  let p = findProject(q);
  if (!p && lastProject && has(q, ["it", "its", "that", "this", "the app", "the project"])) p = lastProject;
  if (p) { lastProject = p; return projectAnswer(p, q); }
  const c = findCompany(q);
  if (c) return companyAnswer(c);
  // a specific tool ("supabase", "three.js") beats the general topics
  const tech = usingTech(q);
  if (tech.length) return { text: `Yes, she's used that in ${list(tech.map((p) => p.name))}.`, actions: tech.slice(0, 3).map(caseAction) };
  for (const i of LATER) if (i.test(q)) return i.answer(q);
  return { text: pick(["Hmm, I'm not sure about that one, I'm sorry. I know all about Ritika's work, her projects and how to reach her. Maybe one of these?", "Oh, that one's beyond me. I'm still a little bot. Could I tell you about one of these instead?", "I don't know that yet. My head is small and mostly full of Ritika's projects. Try one of these?", "Ooh, a hard one. Ritika would know, you could ask her! Or I can tell you about one of these."]), follow: "starters" };
};

// ---------------------------------------------------------------- the knowledge, as text for an LLM
export const knowledge = () => [
  `Ritika Joshi: software engineer in San Francisco. Founding product engineer at Joydrop (web and iOS). Studied Computer Science at the University of Cincinnati.`,
  `Contact: email ${EMAIL}; GitHub ${GITHUB}; LinkedIn ${LINKEDIN}; resume at ${location.origin}${BASE}#/resume. Recruiters can book a quick call: ${CALENDLY}.`,
  `Experience:\n${experience.map((e) => `- ${e.title}, ${e.company}, ${e.when}, ${e.where}: ${e.bullets.join(" ")}`).join("\n")}`,
  `Projects (case studies at #/work/<slug>):\n${PROJECTS.map((p) => `- ${p.name} [${p.slug}]: ${p.tagline}. ${p.summary || ""} Role: ${p.role || ""}. Platform: ${p.platform || ""}. Stack: ${(p.stack || []).join(", ")}.${p.github ? ` Code: ${p.github}` : ""}`).join("\n")}`,
  `Writing: ${writing.map((w) => `${w.title} (${w.where}, ${w.when})`).join("; ")}.`,
  `Hobbies: photography, running, book club, community Zumba, badminton.`,
].join("\n\n");

// ---------------------------------------------------------------- ask
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ask(question, history = []) {
  const local = answerLocally(question);
  if (REMOTE) {
    try {
      const res = await fetch(REMOTE, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ context: knowledge(), messages: [...history, { role: "user", content: question }] }),
      });
      const data = await res.json();
      // the LLM writes the words; the local matcher still adds the buttons, chips and mood
      if (res.ok && data.text) return { ...local, text: data.text };
    } catch { /* fall through to the local answer */ }
  }
  await wait(500 + Math.random() * 500); // a gentle beat of "thinking"
  return local;
}

const OPEN = {
  morning: "Good morning! I'm Pip. I'd love to tell you about Ritika's work, the things she's made, or how to say hello.",
  afternoon: "Good afternoon! I'm Pip, and I'm so glad you stopped by. Ask me about Ritika's work, the things she's made, or how to say hello.",
  evening: "Good evening, I'm Pip! Winding down? I can tell you about Ritika's work, the things she's made, or how to say hello.",
  night: "Oh, hello, night owl! I'm Pip. It's late, but I'm happy to tell you about Ritika's work, or how to say hello.",
};
export const greeting = () => withSeason(OPEN[partOfDay()]);
export const firstHello = () => ({ morning: "Good morning! I'm Pip", afternoon: "Hi! I'm Pip", evening: "Good evening! I'm Pip", night: "Hi, night owl! I'm Pip" })[partOfDay()];
export const woken = () => partOfDay() === "night"
  ? "Mm… oh! Hello. Sorry, it's so late I'd drifted off. What would you like to know?"
  : pick(["Mm… oh! Hello there. Sorry, I was having a little nap. What would you like to know?", "Oh! I'm awake, I'm awake. Hi! What can I tell you?"]);

// a whisper for each project card you hover on the Work page: short enough for a speech bubble
const WHISPER = {
  joydrop: ["That's where she works now!", "Her big one."],
  utter: ["Talk to your wrist!", "For thoughts on the go."],
  layer: ["No more squinting at labels.", "So calm, this one."],
  bound: ["Cozy shelves, no spoilers.", "A book club in your pocket."],
  even: ["Ooh, that one knows the hills.", "Step-free, all the way."],
  cellscope: ["Batteries, live!", "Very nerdy, I love it."],
  "iphone-duo": ["It actually folds!", "Try opening it halfway."],
  zoomies: ["There's a dog in this one!", "My favorite!"],
  lumon: ["The numbers are scary…", "For Severance fans."],
};
export const whisper = (slug) => (WHISPER[slug] ? pick(WHISPER[slug]) : pick(["Ooh, good one.", "I like that one."]));
export const DIZZY = ["Whoa… slow down!", "Wheee… my head's spinning.", "So… many… pixels.", "Woah, too fast!"];
export const dizzyLine = () => pick(DIZZY);

export const STARTERS = [
  { label: "Who is Ritika?", tone: "about" },
  { label: "What has she made?", tone: "work" },
  { label: "Where has she worked?", tone: "resume" },
  { label: "How can I say hi?", tone: "contact" },
  { label: "Can you dance?", tone: "pip" },
];
