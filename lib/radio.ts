// The radio in the hut: six stations, the saved answer for each, and the
// state both radios share (the 3D set in the city and the hidden HTML one for
// keyboards and screen readers). Pure apart from two short timers, so it can
// be tested.
//
// His words Dec 15 2026: "the console seems out of design ... we can highlight
// the raido and have that as the console itself", and "I want the radio to
// come in focus with the scroll and that three js component itself should be
// interactable". Presets answer at once from this page's own facts; a typed
// question goes to /api/radio (build plan step F), which answers from the log,
// with Claude, or, when anything fails, with the saved answer below.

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

/**
 * Where an answer came from: written just now by Claude, from the answer log
 * (asked before, and every preset), or the saved answer when the AI is off.
 */
export type Source = "live" | "log" | "offline";

/** What the radio sends a typed question to; resolves to the answer and where it came from. */
export type Fetcher = (q: string) => Promise<{ a: string; src: Source }>;

/** The client waits this long for /api/radio before it gives the saved answer. */
export const RX_TIMEOUT_MS = 12_000;

/** Asks /api/radio, on the same site; any failure is the caller's to catch. */
export const askServer: Fetcher = async (q) => {
  const res = await fetch("/api/radio", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q }),
    signal: AbortSignal.timeout(RX_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`radio ${res.status}`);
  const j = (await res.json()) as { a?: unknown; src?: unknown };
  if (typeof j.a !== "string" || !j.a || (j.src !== "live" && j.src !== "log" && j.src !== "offline")) {
    throw new Error("radio: bad answer");
  }
  return { a: j.a, src: j.src };
};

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
  /** Receiving: waiting on an answer to a typed question; the TX line is locked. */
  rx: boolean;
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

export function createRadio(fetcher: Fetcher = askServer): Radio {
  let s: RadioState = { q: "", log: [{ n: 0, q: false, t: RADIO.greeting }], err: false, st: 0, tx: false, rx: false, v: 0 };
  const fns = new Set<(s: RadioState) => void>();
  let n = 0;
  let txTimer: ReturnType<typeof setTimeout> | undefined;

  const set = (p: Partial<RadioState>) => {
    s = { ...s, ...p, v: s.v + 1 };
    fns.forEach((f) => f(s));
  };
  const add = (...lines: Omit<Line, "n">[]) => [...s.log, ...lines.map((l) => ({ ...l, n: ++n }))].slice(-RADIO.keep);
  const settle = () => {
    clearTimeout(txTimer);
    txTimer = setTimeout(() => set({ tx: false }), RADIO.txMs);
  };

  /** A preset: answered at once from this page, the way the log would. */
  const preset = (i: number) => {
    if (s.rx) return;
    const st = STATIONS[i];
    set({ q: "", err: false, log: add({ q: true, t: `› ${st.key}` }, { q: false, t: st.answer, src: "log" }), st: i, tx: true });
    settle();
  };

  /** A typed question: sent to the server, with the saved answer when that fails. */
  const ask = (q: string) => {
    if (s.rx) return;
    const t = q.trim();
    if (!t) {
      set({ err: true });
      return;
    }
    const m = match(t);
    set({ q: "", err: false, log: add({ q: true, t: `› ${t}` }), st: m.station, tx: true, rx: true });
    clearTimeout(txTimer);
    const done = (a: string, src: Source) => {
      set({ rx: false, log: add({ q: false, t: a, src }) });
      settle();
    };
    let p: Promise<{ a: string; src: Source }>;
    try {
      p = fetcher(t);
    } catch (e) {
      p = Promise.reject(e);
    }
    p.then(
      (r) => done(r.a, r.src),
      () => done(m.answer, "offline"),
    );
  };

  const tune = (i: number) => {
    const k = STATIONS.length;
    preset(((i % k) + k) % k);
  };

  return {
    get: () => s,
    subscribe(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
    type(q) {
      if (s.rx) return;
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
