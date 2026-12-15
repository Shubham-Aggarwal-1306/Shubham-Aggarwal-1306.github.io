import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Mark from "./Mark";

describe("<Mark />", () => {
  it("draws 25 square cells and nothing a screen reader reads", () => {
    const html = renderToStaticMarkup(<Mark />);
    expect(html.match(/<rect /g)).toHaveLength(25);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/\brx=/);
  });

  it("takes its colours from the design tokens", () => {
    const html = renderToStaticMarkup(<Mark />);
    expect(html).toContain('fill="var(--primary)"');
    expect(html).toContain('fill="var(--cursor)"');
  });

  it("adds the lowercase name for the lockup", () => {
    expect(renderToStaticMarkup(<Mark lockup />)).toContain(">shubham aggarwal<");
    expect(renderToStaticMarkup(<Mark />)).not.toContain("shubham aggarwal");
  });

  it("sizes the mark in whole cells", () => {
    const html = renderToStaticMarkup(<Mark cell={2} />);
    expect(html).toContain('width="16"');
    expect(html).toContain('height="10"');
  });
});
