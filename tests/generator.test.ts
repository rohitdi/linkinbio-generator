import { describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { buildSite, loadConfig, renderHtml } from "../src/generator.js";
import { THEMES, validateConfig } from "../src/schema.js";

describe("linkinbio-generator", () => {
  it("loads YAML and JSON sample profiles cleanly", () => {
    const yamlCfg = loadConfig(resolve(process.cwd(), "examples/profile.yaml"));
    expect(yamlCfg.name).toBe("Asha Kulkarni");
    expect(yamlCfg.theme).toBe("forest");
    expect(yamlCfg.links).toHaveLength(3);

    const jsonCfg = loadConfig(resolve(process.cwd(), "examples/profile.json"));
    expect(jsonCfg.name).toBe("Rohan Deshmukh");
    expect(jsonCfg.theme).toBe("midnight");
  });

  it("renders escaped Open Graph metadata from the profile", () => {
    const base = loadConfig(resolve(process.cwd(), "examples/profile.yaml"));
    const html = renderHtml({
      ...base, name: 'A & B', bio: 'Say "hello"', avatar: "https://example.org/avatar.png?a=1&b=2",
    });
    expect(html).toContain('<meta property="og:title" content="A &amp; B">');
    expect(html).toContain('<meta property="og:description" content="Say &quot;hello&quot;">');
    expect(html).toContain('<meta property="og:image" content="https://example.org/avatar.png?a=1&amp;b=2">');

    const minimal = renderHtml({ ...base, bio: "", avatar: undefined });
    expect(minimal).not.toContain('property="og:description"');
    expect(minimal).not.toContain('property="og:image"');
  });

  it("renders all supported themes", () => {
    const base = loadConfig(resolve(process.cwd(), "examples/profile.yaml"));
    for (const theme of THEMES) {
      const html = renderHtml({ ...base, theme });
      expect(html).toContain("<!doctype html>");
      expect(html).toContain("Asha Kulkarni");
    }
  });

  it("applies accentColor and fontFamily overrides as CSS variables", () => {
    const cfg = validateConfig({
      name: "Custom",
      links: [],
      accentColor: "#ff6600",
      fontFamily: '"Inter", system-ui, sans-serif',
    });
    const html = renderHtml(cfg);
    expect(html).toContain("--accent: #ff6600;");
    expect(html).toContain('--font-family: "Inter", system-ui, sans-serif;');
    expect(html).toContain("font-family: var(--font-family);");
    expect(html).toContain("border: 2px solid var(--accent);");

    const defaults = renderHtml(validateConfig({ name: "Default", links: [] }));
    expect(defaults).toContain("--accent: #0f172a;");
    expect(defaults).toContain("--font-family: system-ui, -apple-system, sans-serif;");
  });

  it("rejects unsafe or malformed CSS override values", () => {
    expect(() =>
      validateConfig({
        name: "Bad",
        links: [],
        accentColor: "red; background: url(https://example.com/pixel)",
      }),
    ).toThrow("accentColor");
    expect(() =>
      validateConfig({ name: "Bad", links: [], fontFamily: "Inter; color: red" }),
    ).toThrow("fontFamily");
  });

  it("escapes HTML in user text and blocks unsafe URL schemes", () => {
    const cfg = validateConfig({
      name: "<script>alert(1)</script>",
      bio: 'Hello "world"',
      theme: "minimal",
      links: [{ label: "Safe <b>Link</b>", url: "https://example.com" }],
    });
    const html = renderHtml(cfg);
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&lt;b&gt;Link&lt;/b&gt;");

    expect(() =>
      validateConfig({
        name: "Bad",
        links: [{ label: "XSS", url: "javascript:alert(1)" }],
      }),
    ).toThrow("Unsafe URL scheme");
  });

  it("writes index.html and .nojekyll via buildSite and supports theme override", () => {
    const out = mkdtempSync(join(tmpdir(), "bio-site-"));
    try {
      const cfg = buildSite(resolve(process.cwd(), "examples/profile.yaml"), out, "sunset");
      expect(cfg.theme).toBe("sunset");
      expect(existsSync(join(out, "index.html"))).toBe(true);
      expect(existsSync(join(out, ".nojekyll"))).toBe(true);
      const html = readFileSync(join(out, "index.html"), "utf-8");
      expect(html).toContain("GitHub Portfolio");
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it("rejects missing name or unknown theme", () => {
    const dir = mkdtempSync(join(tmpdir(), "bio-bad-"));
    try {
      const badFile = join(dir, "bad.yaml");
      writeFileSync(badFile, "bio: missing name\nlinks: []\n", "utf-8");
      expect(() => loadConfig(badFile)).toThrow("name");
      expect(() => loadConfig(resolve(process.cwd(), "examples/profile.yaml"), "neon")).toThrow("Unknown theme");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
