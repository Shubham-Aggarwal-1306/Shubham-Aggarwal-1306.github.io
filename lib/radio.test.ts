import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OFF_BAND, OFF_TOPIC, RADIO, STATIONS, createRadio as create, match, norm, type Fetcher } from "./radio";

/** A radio whose server answers live with a fixed line, unless a test gives another. */
const live: Fetcher = async (q) => ({ a: `live: ${q}`, src: "live" });
const createRadio = (f: Fetcher = live) => create(f);
const flush = () => vi.advanceTimersByTimeAsync(0);

describe("radio stations", () => {
  it("has six presets in dial order", () => {
    expect(STATIONS.map((s) => s.key)).toEqual(["now", "skills", "projects", "AI", "education", "contact"]);
  });

  it("tunes each preset to its own station", () => {
    STATIONS.forEach((s, i) => {
      const m = match(s.key);
      expect(m.station).toBe(i);
      expect(m.answer).toBe(s.answer);
    });
  });

  it.each([
    ["What are you working on now?", 0],
    ["where do you work", 0],
    ["What's your tech stack?", 1],
    ["which languages do you know", 1],
    ["What have you built?", 2],
    ["show me your projects", 2],
    ["Do you do AI or RAG work?", 3],
    ["tell me about Lore of Toons", 3],
    ["Where did you study?", 4],
    ["what degree do you have", 4],
    ["How can I hire you?", 5],
    ["what is your email", 5],
  ])("puts %j on station %i", (q, st) => {
    expect(match(q).station).toBe(st);
  });

  it("answers anything off topic with the set line, off the band", () => {
    const m = match("what's the weather in Paris");
    expect(m.station).toBe(OFF_BAND);
    expect(m.answer).toBe(OFF_TOPIC);
  });

  it("does not read 'ai' inside other words as the AI station", () => {
    expect(match("I said hi again").station).toBe(OFF_BAND);
  });

  it("treats the same words in another case or spacing as one question", () => {
    expect(norm("  What's   your STACK?! ")).toBe("what s your stack");
  });
});

describe("radio state", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("opens on the greeting, tuned to now", () => {
    const r = createRadio();
    const s = r.get();
    expect(s.log).toHaveLength(1);
    expect(s.log[0].q).toBe(false);
    expect(s.st).toBe(0);
    expect(s.tx).toBe(false);
    expect(s.rx).toBe(false);
  });

  it("a preset answers at once from this page, shown as from the log, and transmits briefly", () => {
    const f = vi.fn(live);
    const r = createRadio(f);
    r.tune(1);
    let s = r.get();
    expect(s.st).toBe(1);
    expect(s.log.at(-2)).toMatchObject({ q: true, t: "› skills" });
    expect(s.log.at(-1)).toMatchObject({ q: false, t: STATIONS[1].answer, src: "log" });
    expect(s.tx).toBe(true);
    expect(s.rx).toBe(false);
    expect(f).not.toHaveBeenCalled();
    vi.advanceTimersByTime(RADIO.txMs);
    s = r.get();
    expect(s.tx).toBe(false);
  });

  it("sends what was typed, receives, then shows the answer and where it came from", async () => {
    const f = vi.fn(live);
    const r = createRadio(f);
    r.type("where did you study");
    expect(r.get().q).toBe("where did you study");
    r.send();
    let s = r.get();
    expect(s.q).toBe("");
    expect(s.st).toBe(4);
    expect(s.rx).toBe(true);
    expect(s.tx).toBe(true);
    expect(s.log.at(-1)).toMatchObject({ q: true, t: "› where did you study" });
    expect(f).toHaveBeenCalledWith("where did you study");
    await flush();
    s = r.get();
    expect(s.rx).toBe(false);
    expect(s.log.at(-1)).toMatchObject({ q: false, t: "live: where did you study", src: "live" });
    vi.advanceTimersByTime(RADIO.txMs);
    expect(r.get().tx).toBe(false);
  });

  it("locks the TX line while it receives", async () => {
    let answer!: (v: { a: string; src: "log" }) => void;
    const r = createRadio(() => new Promise((res) => (answer = res)));
    r.ask("what is your stack");
    r.type("another");
    r.ask("another question");
    r.tune(2);
    expect(r.get().q).toBe("");
    expect(r.get().log.filter((l) => l.q)).toHaveLength(1);
    answer({ a: "From the log.", src: "log" });
    await flush();
    expect(r.get().log.at(-1)).toMatchObject({ t: "From the log.", src: "log" });
    r.type("now it types");
    expect(r.get().q).toBe("now it types");
  });

  it.each([
    ["the server fails", () => Promise.reject(new Error("down"))],
    ["the fetch throws at once", () => {
      throw new Error("no fetch");
    }],
  ])("gives the saved answer, offline, when %s", async (_, f) => {
    const r = createRadio(f as Fetcher);
    r.ask("What's your tech stack?");
    await flush();
    expect(r.get().rx).toBe(false);
    expect(r.get().log.at(-1)).toMatchObject({ t: STATIONS[1].answer, src: "offline" });
  });

  it("asks again for an empty question, without logging or sending it", () => {
    const f = vi.fn(live);
    const r = createRadio(f);
    const before = r.get().log.length;
    r.type("   ");
    r.send();
    expect(r.get().err).toBe(true);
    expect(r.get().log).toHaveLength(before);
    expect(f).not.toHaveBeenCalled();
    r.type("now");
    expect(r.get().err).toBe(false);
  });

  it("keeps the last few lines only", () => {
    const r = createRadio();
    for (let i = 0; i < 10; i++) r.tune(i % 6);
    expect(r.get().log.length).toBeLessThanOrEqual(RADIO.keep);
  });

  it("the tune knob steps to the next station, and wraps", async () => {
    const r = createRadio();
    r.tune(5);
    r.next();
    expect(r.get().st).toBe(0);
    r.ask("weather");
    await flush();
    expect(r.get().st).toBe(OFF_BAND);
    r.next();
    expect(r.get().st).toBe(0);
  });

  it("tells every listener about each change, with a new version", () => {
    const r = createRadio();
    const seen: number[] = [];
    const off = r.subscribe((s) => seen.push(s.v));
    r.tune(2);
    vi.advanceTimersByTime(RADIO.txMs);
    off();
    r.tune(3);
    expect(seen.length).toBe(2);
    expect(seen[1]).toBeGreaterThan(seen[0]);
  });
});

describe("asking the server", () => {
  afterEach(() => vi.unstubAllGlobals());
  const reply = (body: unknown, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

  it("posts the question as JSON to /api/radio", async () => {
    const f = reply({ a: "Hello.", src: "live" });
    vi.stubGlobal("fetch", f);
    const { askServer } = await import("./radio");
    await expect(askServer("hi there")).resolves.toEqual({ a: "Hello.", src: "live" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/radio");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ q: "hi there" });
  });

  it.each([
    ["an error status", { error: "no" }, 429],
    ["no answer", { src: "live" }, 200],
    ["an unknown source", { a: "x", src: "elsewhere" }, 200],
  ])("fails on %s, so the radio falls back", async (_, body, status) => {
    vi.stubGlobal("fetch", reply(body, status));
    const { askServer } = await import("./radio");
    await expect(askServer("hi there")).rejects.toThrow();
  });
});
