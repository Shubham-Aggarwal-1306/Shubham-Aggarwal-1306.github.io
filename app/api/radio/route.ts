// POST /api/radio: one typed question in, one answer out, marked live, from
// the log, or offline. Presets never come here; they're answered in the page.
import {
  allowedLinks,
  answer,
  cleanQuestion,
  factsText,
  factsVersion,
  originAllowed,
  systemText,
  visitorId,
} from "@/lib/radioAi";
import { askModel, upstash } from "@/lib/radioServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// built once per server instance; they change only with a new deploy
const FACTS = factsText();
const SYSTEM = systemText(FACTS);
const VERSION = factsVersion(SYSTEM);
const LINKS = allowedLinks(FACTS);

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!originAllowed(req.headers.get("origin"), req.headers.get("host"))) {
    return json({ error: "This radio only answers on shubham-aggarwal.tech." }, 403);
  }
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ error: "Send the question as JSON." }, 415);
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Send the question as JSON." }, 400);
  }
  const q = cleanQuestion((body as { q?: unknown } | null)?.q);
  if (!q) return json({ error: "Ask one question of 2 to 200 characters." }, 400);

  const now = new Date();
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const salt = process.env.RADIO_SALT ?? VERSION;

  const res = await answer(q, {
    aiOn: process.env.RADIO_AI !== "off" && !!process.env.ANTHROPIC_API_KEY,
    version: VERSION,
    links: LINKS,
    visitor: visitorId(ip, now.toISOString().slice(0, 10), salt),
    now,
    store: upstash(),
    ask: (question) => askModel(SYSTEM, question),
  });
  return json(res);
}
