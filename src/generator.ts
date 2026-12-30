import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import YAML from "yaml";
import { BioConfig, ThemeName, validateConfig } from "./schema.js";

const THEME_PALETTES: Record<ThemeName, { bg: string; card: string; text: string; muted: string; accent: string; btnText: string }> = {
  minimal: { bg: "#f8fafc", card: "#ffffff", text: "#0f172a", muted: "#475569", accent: "#0f172a", btnText: "#ffffff" },
  midnight: { bg: "#090d16", card: "#111827", text: "#f8fafc", muted: "#94a3b8", accent: "#38bdf8", btnText: "#090d16" },
  sunset: { bg: "linear-gradient(135deg, #fff1f2 0%, #fef3c7 100%)", card: "#ffffff", text: "#431407", muted: "#9a3412", accent: "#ea580c", btnText: "#ffffff" },
  forest: { bg: "#ecfdf5", card: "#ffffff", text: "#064e3b", muted: "#047857", accent: "#059669", btnText: "#ffffff" },
};

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function loadConfig(filePath: string, themeOverride?: string): BioConfig {
  const rawText = readFileSync(filePath, "utf-8");
  const ext = extname(filePath).toLowerCase();
  const parsed = ext === ".json" ? JSON.parse(rawText) : YAML.parse(rawText);
  return validateConfig(parsed, themeOverride);
}

export function renderHtml(config: BioConfig): string {
  const palette = THEME_PALETTES[config.theme];
  const accentColor = config.accentColor ?? palette.accent;
  const fontFamily = config.fontFamily ?? "system-ui, -apple-system, sans-serif";
  const initial = escapeHtml(config.name.slice(0, 1).toUpperCase());
  const avatarHtml = config.avatar
    ? `<img class="avatar" src="${escapeHtml(config.avatar)}" alt="${escapeHtml(config.name)}">`
    : `<div class="avatar avatar-fallback" aria-hidden="true">${initial}</div>`;

  const linksHtml = config.links
    .map((l) => {
      const badge = l.badge ? `<span class="badge">${escapeHtml(l.badge)}</span>` : "";
      return `<a class="link-btn" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(l.label)}</span>${badge}</a>`;
    })
    .join("\n        ");

  const socialsHtml = config.socials
    .map(
      (s) =>
        `<a class="social-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)}</a>`,
    )
    .join("\n        ");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta property="og:title" content="${escapeHtml(config.name)}">
  ${config.bio ? `<meta property="og:description" content="${escapeHtml(config.bio)}">` : ""}
  ${config.avatar ? `<meta property="og:image" content="${escapeHtml(config.avatar)}">` : ""}
  <title>${escapeHtml(config.name)} — Links</title>
  <style>
    :root {
      --accent: ${accentColor};
      --font-family: ${fontFamily};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: var(--font-family);
      background: ${palette.bg};
      color: ${palette.text};
      display: flex;
      justify-content: center;
      padding: 2.5rem 1rem;
    }
    main { width: 100%; max-width: 480px; text-align: center; }
    .avatar {
      width: 88px; height: 88px; border-radius: 50%; object-fit: cover;
      margin: 0 auto 1rem; display: flex; align-items: center; justify-content: center;
      background: var(--accent); color: ${palette.btnText}; font-size: 2rem; font-weight: 700;
    }
    h1 { margin: 0 0 0.4rem; font-size: 1.5rem; }
    .bio { margin: 0 0 1.5rem; color: ${palette.muted}; line-height: 1.5; }
    .links { display: flex; flex-direction: column; gap: 0.75rem; }
    .link-btn {
      display: flex; align-items: center; justify-content: center; gap: 0.5rem;
      padding: 0.95rem 1.2rem; border-radius: 12px; text-decoration: none;
      background: ${palette.card}; color: ${palette.text}; font-weight: 600;
      border: 2px solid var(--accent); transition: transform 0.12s ease;
    }
    .link-btn:hover { transform: translateY(-2px); }
    .badge {
      font-size: 0.72rem; padding: 0.15rem 0.5rem; border-radius: 999px;
      background: var(--accent); color: ${palette.btnText};
    }
    .socials { display: flex; justify-content: center; flex-wrap: wrap; gap: 1rem; margin-top: 1.5rem; }
    .social-link { color: ${palette.muted}; text-decoration: none; font-size: 0.9rem; font-weight: 600; }
    .social-link:hover { text-decoration: underline; }
    footer { margin-top: 2rem; font-size: 0.8rem; color: ${palette.muted}; }
  </style>
</head>
<body>
  <main>
    ${avatarHtml}
    <h1>${escapeHtml(config.name)}</h1>
    ${config.bio ? `<p class="bio">${escapeHtml(config.bio)}</p>` : ""}
    <nav class="links" aria-label="Links">
      ${linksHtml}
    </nav>
    ${socialsHtml ? `<div class="socials">${socialsHtml}</div>` : ""}
    ${config.footer ? `<footer>${escapeHtml(config.footer)}</footer>` : ""}
  </main>
</body>
</html>
`;
}

export function buildSite(configPath: string, outDir: string, themeOverride?: string): BioConfig {
  const config = loadConfig(configPath, themeOverride);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), renderHtml(config), "utf-8");
  writeFileSync(join(outDir, ".nojekyll"), "", "utf-8");
  return config;
}
