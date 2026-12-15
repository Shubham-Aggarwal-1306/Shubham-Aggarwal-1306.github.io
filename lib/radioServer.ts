// The radio's two outside services: the answer log and limits on Upstash Redis
// (over its REST API, so no extra package), and Claude Haiku 5.5. Both read
// their keys from the server's environment only; nothing here reaches a page.
import Anthropic from "@anthropic-ai/sdk";
import { LIMITS, MODEL, type Deps } from "@/lib/radioAi";

type Store = NonNullable<Deps["store"]>;

/** Upstash from Vercel's Marketplace sets KV_REST_API_*; a direct Upstash database sets UPSTASH_REDIS_REST_*. */
export function upstash(env: NodeJS.ProcessEnv = process.env): Store | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const run = async (cmds: (string | number)[][]): Promise<unknown[]> => {
    const r = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) throw new Error(`upstash ${r.status}`);
    const out = (await r.json()) as { result?: unknown; error?: string }[];
    return out.map((x) => {
      if (x.error) throw new Error("upstash command failed");
      return x.result;
    });
  };

  return {
    async get(key) {
      const [v] = await run([["GET", key]]);
      return typeof v === "string" ? v : null;
    },
    async set(key, value, seconds) {
      await run([["SET", key, value, "EX", seconds]]);
    },
    async incr(key, seconds) {
      const [n] = await run([
        ["INCR", key],
        // every counter key names its minute or day, so moving the expiry on is harmless
        ["EXPIRE", key, seconds],
      ]);
      return Number(n);
    },
  };
}

let client: Anthropic | null = null;

/** Claude Haiku 5.5 writes the answer; null on a refusal, an error, a timeout or a cut-off answer. */
export async function askModel(system: string, question: string): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  client ??= new Anthropic({ apiKey, timeout: LIMITS.timeoutMs, maxRetries: 0 });
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: LIMITS.maxTokens,
      // a short factual answer: no extended thinking, least effort
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      // the rules and site facts are the same for every question, so they're cached
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `<question>${question}</question>` }],
    });
    if (res.stop_reason !== "end_turn") return null; // refusal, cut off, or anything odd
    const text = res.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    return text || null;
  } catch {
    return null;
  }
}
