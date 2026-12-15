import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OFF_BAND, OFF_TOPIC, RADIO, STATIONS, createRadio, match, norm } from "./radio";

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
  });

  it("a preset logs the question and its saved answer, and transmits briefly", () => {
    const r = createRadio();
    r.tune(1);
    let s = r.get();
    expect(s.st).toBe(1);
    expect(s.log.at(-2)).toMatchObject({ q: true, t: "› skills" });
    expect(s.log.at(-1)).toMatchObject({ q: false, t: STATIONS[1].answer, src: "saved" });
    expect(s.tx).toBe(true);
    vi.advanceTimersByTime(RADIO.txMs);
    s = r.get();
    expect(s.tx).toBe(false);
  });

  it("asks what was typed, then clears the input", () => {
    const r = createRadio();
    r.type("where did you study");
    expect(r.get().q).toBe("where did you study");
    r.send();
    const s = r.get();
    expect(s.q).toBe("");
    expect(s.st).toBe(4);
    expect(s.log.at(-1)?.t).toBe(STATIONS[4].answer);
  });

  it("asks again for an empty question, without logging it", () => {
    const r = createRadio();
    const before = r.get().log.length;
    r.type("   ");
    r.send();
    expect(r.get().err).toBe(true);
    expect(r.get().log).toHaveLength(before);
    r.type("now");
    expect(r.get().err).toBe(false);
  });

  it("marks a repeat question as from the log", () => {
    const r = createRadio();
    r.ask("What is your stack?");
    expect(r.get().log.at(-1)?.src).toBe("saved");
    r.ask("what is your stack");
    expect(r.get().log.at(-1)?.src).toBe("log");
  });

  it("keeps the last few lines only", () => {
    const r = createRadio();
    for (let i = 0; i < 10; i++) r.tune(i % 6);
    expect(r.get().log.length).toBeLessThanOrEqual(RADIO.keep);
  });

  it("the tune knob steps to the next station, and wraps", () => {
    const r = createRadio();
    r.tune(5);
    r.next();
    expect(r.get().st).toBe(0);
    r.ask("weather");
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
