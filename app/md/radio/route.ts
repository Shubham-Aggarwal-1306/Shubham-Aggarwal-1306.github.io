import { SITE_URL } from "@/lib/site";
import { radioMarkdown } from "@/lib/markdown";
import { mdResponse } from "@/lib/mdResponse";
import { RADIO_PAGE } from "@/content/radioPage";

export const dynamic = "force-static";

export function GET() {
  return mdResponse(radioMarkdown(SITE_URL), `${SITE_URL}${RADIO_PAGE.path}`);
}
