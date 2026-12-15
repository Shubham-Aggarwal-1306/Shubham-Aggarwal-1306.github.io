import { SITE_URL } from "@/lib/site";
import { llmsTxt } from "@/lib/markdown";
import { mdResponse } from "@/lib/mdResponse";

export const dynamic = "force-static";

export function GET() {
  return mdResponse(llmsTxt(SITE_URL), `${SITE_URL}/`, "text/plain");
}
