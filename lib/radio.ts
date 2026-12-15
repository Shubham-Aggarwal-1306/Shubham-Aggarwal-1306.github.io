// The radio in the hut: six stations, the saved answer for each, and the
// state both radios share (the 3D set in the city and the hidden HTML one for
// keyboards and screen readers). Pure apart from two short timers, so it can
// be tested.
//
// His words Dec 15 2026: "the console seems out of design ... we can highlight
// the raido and have that as the console itself", and "I want the radio to
// come in focus with the scroll and that three js component itself should be
// interactable". Until the AI answers land (build plan step F) every answer
// is a saved one, written from this page's own facts.

export type Station = {
  /** The preset's name, and the question a press of it asks. */
  key: string;
  /** Its name on the dial strip, where room is short. */
  dial: string;
  /** Words that tune a typed question to this station. */
  match: RegExp;
  answer: string;
};

export const STATIONS: readonly Station[] = [
  {
    key: "now",
    dial: "now",
    match: /\b(now|role|work(ing)?|job|current(ly)?|where)\b/,
    answer:
      "Associate Software Engineer at Daffodil Unthinkable, since September 2024. Until September 2026 I led the backend for Days of Poker, serving 20,000+ users.",
  },
  {
    key: "skills",
    dial: "skills",
    match: /\b(skills?|stack|languages?|tech|tools?|know)\b/,
    answer:
      "JavaScript, TypeScript, Python, Java and SQL. React, Next.js, React Native, Node.js, Express and Django. MySQL, PostgreSQL, MongoDB, Firebase, AWS and GCP.",
  },
  {
    key: "projects",
    dial: "projects",
    match: /\b(projects?|built|build|made|portfolio|shipped)\b/,
    answer:
      "Days of Poker, where I led the backend, then Finvault, X-EV and The Washee, plus design and code for reestudio.in and Lore of Toons.",
  },
  {
    key: "AI",
    dial: "AI",
    match: /\b(ai|rag|retriev\w*|llms?|models?|lore)\b/,
    answer:
      "Lore of Toons: design and code for an AI-assisted fan wiki for webnovels, with retrieval over webnovel facts and a Q&A bot that caches common questions. In progress.",
  },
  {
    key: "education",
    dial: "edu",
    match: /\b(educat\w*|degree|college|universit\w*|stud\w*|b\.?\s?tech)\b/,
    answer: "B.Tech. in Computer Science and Engineering, Kurukshetra University, 2021 to 2025.",
  },
  {
    key: "contact",
    dial: "contact",
    match: /\b(contact|e-?mail|hire|reach|resume|résumé|linkedin|github)\b/,
    answer: "Email, GitHub, LinkedIn and the résumé are at the end of the pier, at the bottom of this page.",
  },
];

/** The needle's place for a question no station answers: off the band, on static. */
export const OFF_BAND = STATIONS.length;

export const OFF_TOPIC =
  "I only answer questions about Shubham's work, from this page. Try now, skills, projects, AI, education or contact.";

export const RADIO = {
  /** How long the on-air lamp burns after an answer. */
  txMs: 900,
  /** Lines kept on the screen, questions and answers together. */
  keep: 6,
  greeting: "Ask about my work, or keep scrolling.",
} as const;

/** Where a line on the screen came from. */
export type Source = "saved" | "log";

/** One line on the screen; n stays the same while it is shown. */
export type Line = { n: number; q: boolean; t: string; src?: Source };

export type RadioState = {
  /** What is typed in the TX line. */
  q: string;
  log: Line[];
  /** An empty question was sent. */
  err: boolean;
  /** The station the needle is on, 0 to 5, or OFF_BAND. */
  st: number;
  /** Transmitting: the lamp burns. */
  tx: boolean;
  /** Goes up on every change. */
  v: number;
};

export function norm(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9é ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The station and saved answer for a question. */
export function match(q: string): { station: number; answer: string } {
  const s = q.toLowerCase();
  // a preset's own name always lands on it
  const exact = STATIONS.findIndex((x) => x.key.toLowerCase() === s.trim());
  if (exact >= 0) return { station: exact, answer: STATIONS[exact].answer };
  // the more particular stations are tried first, so "lore of toons project" is AI
  const order = [3, 4, 5, 1, 2, 0];
  for (const i of order) if (STATIONS[i].match.test(s)) return { station: i, answer: STATIONS[i].answer };
  return { station: OFF_BAND, answer: OFF_TOPIC };
}

export type Radio = {
  get(): RadioState;
  subscribe(fn: (s: RadioState) => void): () => void;
  type(q: string): void;
  send(): void;
  ask(q: string): void;
  tune(i: number): void;
  /** The tune knob: the next station, wrapping round. */
  next(): void;
};

export function createRadio(): Radio {
  let s: RadioState = { q: "", log: [{ n: 0, q: false, t: RADIO.greeting }], err: false, st: 0, tx: false, v: 0 };
  const fns = new Set<(s: RadioState) => void>();
  const seen = new Set<string>();
  let n = 0;
  let txTimer: ReturnType<typeof setTimeout> | undefined;

  const set = (p: Partial<RadioState>) => {
    s = { ...s, ...p, v: s.v + 1 };
    fns.forEach((f) => f(s));
  };

  const ask = (q: string) => {
    if (!q.trim()) {
      set({ err: true });
      return;
    }
    const m = match(q);
    const key = norm(q);
    const src: Source = seen.has(key) ? "log" : "saved";
    seen.add(key);
    const log = [...s.log, { n: ++n, q: true, t: `› ${q.trim()}` }, { n: ++n, q: false, t: m.answer, src }].slice(-RADIO.keep);
    set({ q: "", err: false, log, st: m.station, tx: true });
    clearTimeout(txTimer);
    txTimer = setTimeout(() => set({ tx: false }), RADIO.txMs);
  };

  const tune = (i: number) => {
    const n = STATIONS.length;
    ask(STATIONS[((i % n) + n) % n].key);
  };

  return {
    get: () => s,
    subscribe(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
    type(q) {
      set({ q, err: false });
    },
    send() {
      ask(s.q);
    },
    ask,
    tune,
    next: () => tune(s.st >= OFF_BAND ? 0 : s.st + 1),
  };
}
