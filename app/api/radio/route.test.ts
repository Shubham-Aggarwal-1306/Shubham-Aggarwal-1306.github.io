import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ask = vi.fn(async (_s: string, q: string) => `I can tell you about that: ${q}.`);
const mem = new Map<string, string>();
vi.mock("@/lib/radioServer", () => ({
  askModel: (s: string, q: string) => ask(s, q),
  upstash: () => ({
    get: async (k: string) => mem.get(k) ?? null,
    set: async (k: string, v: string) => void mem.set(k, v),
    incr: async (k: string) => {
      const n = Number(mem.get(k) ?? 0) + 1;
      mem.set(k, String(n));
      return n;
    },
  }),
}));

const { POST } = await import("./route");

const SITE = "https://shubham-aggarwal.tech";
const post = (body: unknown, h: Record<string, string> = {}) =>
  POST(
    new Request(`${SITE}/api/radio`, {
      method: "POST",
      headers: { origin: SITE, host: "shubham-aggarwal.tech", "content-type": "application/json", "x-forwarded-for": "203.0.113.9", ...h },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  mem.clear();
  ask.mockClear();
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("RADIO_AI", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/radio", () => {
  it("answers live, never cached by the browser or a CDN", async () => {
    const r = await post({ q: "What did you build at Days of Poker?" });
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(await r.json()).toEqual({ a: "I can tell you about that: What did you build at Days of Poker?.", src: "live" });
    const [system, q] = ask.mock.calls[0];
    expect(system).toContain("<site_facts>");
    expect(q).toBe("What did you build at Days of Poker?");
  });

  it("serves a repeat from the log without calling the model", async () => {
    await post({ q: "What did you build at Days of Poker?" });
    const r = await post({ q: "what did you build at days of poker" });
    expect((await r.json()).src).toBe("log");
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("stores no address, only a scrambled visitor id", async () => {
    await post({ q: "What did you build at Days of Poker?" });
    for (const k of mem.keys()) expect(k).not.toContain("203.0.113.9");
  });

  it.each([
    ["another site", { origin: "https://evil.example.com" }],
    ["no origin", { origin: "" }],
  ])("refuses a request from %s", async (_, h) => {
    const r = await post({ q: "hello there" }, h);
    expect(r.status).toBe(403);
    expect(ask).not.toHaveBeenCalled();
  });

  it("wants JSON with one question of 2 to 200 characters", async () => {
    expect((await post({ q: "hi" }, { "content-type": "text/plain" })).status).toBe(415);
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ q: "x" })).status).toBe(400);
    expect((await post({ q: "x".repeat(201) })).status).toBe(400);
    expect((await post({})).status).toBe(400);
    expect(ask).not.toHaveBeenCalled();
  });

  it("gives saved answers only when switched off or without a key", async () => {
    vi.stubEnv("RADIO_AI", "off");
    expect((await (await post({ q: "What's your tech stack?" })).json()).src).toBe("offline");
    vi.stubEnv("RADIO_AI", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await (await post({ q: "What's your tech stack?" })).json()).src).toBe("offline");
    expect(ask).not.toHaveBeenCalled();
  });
});
