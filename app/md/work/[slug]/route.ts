// Served at /work/<slug>.md through a rewrite in next.config.mjs.
import { PROJECTS } from "@/content";
import { projectHref } from "@/content/projectPage";
import { SITE_URL } from "@/lib/site";
import { projectMarkdown } from "@/lib/markdown";
import { mdResponse } from "@/lib/mdResponse";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PROJECTS.find((x) => x.slug === slug);
  if (!p) return new Response("Not found", { status: 404 });
  return mdResponse(projectMarkdown(SITE_URL, p), `${SITE_URL}${projectHref(p.slug)}`);
}
