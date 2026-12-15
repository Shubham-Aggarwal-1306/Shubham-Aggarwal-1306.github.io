import { afterEach, describe, expect, it, vi } from "vitest";

describe("SITE_URL", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("falls back to the production domain", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined as unknown as string);
    const { SITE_URL } = await import("./site");
    expect(SITE_URL).toBe("https://shubham-aggarwal.tech");
  });

  it("drops a trailing slash from the configured origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.vercel.app/");
    const { SITE_URL } = await import("./site");
    expect(SITE_URL).toBe("https://example.vercel.app");
  });
});
