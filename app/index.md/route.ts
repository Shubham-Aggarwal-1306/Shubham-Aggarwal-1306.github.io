import { SITE_URL } from "@/lib/site";
import { homeMarkdown } from "@/lib/markdown";
import { mdResponse } from "@/lib/mdResponse";

export const dynamic = "force-static";

export function GET() {
  return mdResponse(homeMarkdown(SITE_URL), `${SITE_URL}/`);
}
