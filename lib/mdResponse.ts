// One way to answer with a Markdown copy: plain text, cached, and pointing
// search engines at the HTML page it copies.
export function mdResponse(body: string, canonical: string, type = "text/markdown"): Response {
  return new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "public, max-age=0, s-maxage=86400",
      Link: `<${canonical}>; rel="canonical"`,
    },
  });
}
