import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    opts: unknown;
    constructor(o: unknown) {
      this.opts = o;
    }
    messages = { create };
  },
}));

const { askModel, upstash } = await import("./radioServer");

beforeEach(() => vi.stubEnv("ANTHROPIC_API_KEY", "test-key"));
afterEach(() => {
  create.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("askModel", () => {
  it("asks the cheapest model with low effort, no thinking, the facts cached and the question as data", async () => {
    create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "I led the backend." }] });
    await expect(askModel("SYSTEM", "what did you lead?")).resolves.toBe("I led the backend.");
    const req = create.mock.calls[0][0];
    expect(req).toMatchObject({
      model: "claude-haiku-5-5",
      max_tokens: 300,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system: [{ type: "text", text: "SYSTEM", cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: "<question>what did you lead?</question>" }],
    });
    expect(req).not.toHaveProperty("tools");
    expect(req).not.toHaveProperty("temperature");
  });

  it.each([
    ["a refusal", { stop_reason: "refusal", content: [] }],
    ["a cut-off answer", { stop_reason: "max_tokens", content: [{ type: "text", text: "I led" }] }],
  ])("gives nothing back on %s", async (_, res) => {
    create.mockResolvedValue(res);
    await expect(askModel("S", "q?")).resolves.toBeNull();
  });

  it("never calls the model without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expect(askModel("S", "q?")).resolves.toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("gives nothing back when the call fails", async () => {
    create.mockRejectedValue(new Error("timeout"));
    await expect(askModel("S", "q?")).resolves.toBeNull();
  });
});

describe("upstash", () => {
  it("is missing without its address and token", () => {
    expect(upstash({} as unknown as NodeJS.ProcessEnv)).toBeNull();
  });

  it("sends commands to the REST pipeline with the token", async () => {
    const f = vi.fn(async () => Response.json([{ result: 1 }, { result: 1 }]));
    vi.stubGlobal("fetch", f);
    const s = upstash({ KV_REST_API_URL: "https://kv.example.test/", KV_REST_API_TOKEN: "t" } as unknown as NodeJS.ProcessEnv)!;
    await expect(s.incr("k", 60)).resolves.toBe(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://kv.example.test/pipeline");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer t");
    expect(JSON.parse(String(init.body))).toEqual([
      ["INCR", "k"],
      ["EXPIRE", "k", 60],
    ]);
  });

  it("throws when Upstash reports an error, so the radio falls back", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([{ error: "WRONGTYPE" }])));
    const s = upstash({ KV_REST_API_URL: "https://kv.example.test", KV_REST_API_TOKEN: "t" } as unknown as NodeJS.ProcessEnv)!;
    await expect(s.get("k")).rejects.toThrow();
  });
});
