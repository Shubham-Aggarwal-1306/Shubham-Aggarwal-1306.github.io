import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import tokens from "../design/tokens.json";
import { tokensToCss } from "./tokens";

const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");

describe("design tokens", () => {
  it("app/tokens.css is generated from design/tokens.json", () => {
    expect(css).toBe(tokensToCss(tokens));
  });

  it("turns raw colours into variables and semantic ones into references", () => {
    const out = tokensToCss(tokens);
    expect(out).toContain("--night: #0a0a0a;");
    expect(out).toContain("--primary: var(--phosphor);");
    expect(out).toContain("--primary-foreground: var(--night);");
  });

  it("carries every scale the design system names", () => {
    const out = tokensToCss(tokens);
    for (const name of [
      "--space-6: 24px;",
      "--radius-pill: 999px;",
      "--shadow-focus: 0 0 0 2px #0a0a0a, 0 0 0 4px #4ade80;",
      "--dur-storm: 3200ms;",
      "--ease-settle: cubic-bezier(0.22, 1, 0.36, 1);",
      "--z-storm: 100;",
      "--heading-xl-size: 40px;",
      "--label-tracking: 0.02em;",
    ]) {
      expect(out).toContain(name);
    }
  });

  it("names the self-hosted faces first in each family", () => {
    const out = tokensToCss(tokens);
    expect(out).toContain('--font-mono-stack: var(--font-mono), "JetBrains Mono", ui-monospace, Menlo, monospace;');
    expect(out).toContain('--font-sans-stack: var(--font-sans), "IBM Plex Sans", system-ui, -apple-system, sans-serif;');
  });
});
