#!/usr/bin/env node
import { watchFile } from "node:fs";
import { resolve } from "node:path";
import { buildSite } from "./generator.js";
import { THEMES } from "./schema.js";

function help(): void {
  console.log(`Usage:
  linkinbio build <config.yaml|config.json> [--out dist-site] [--theme <name>] [--watch]
  linkinbio themes`);
}

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === "--help" || cmd === "-h") {
  help();
  process.exit(0);
}

if (cmd === "themes") {
  console.log(`Available themes: ${THEMES.join(", ")}`);
  process.exit(0);
}

if (cmd === "build") {
  let configPath = "";
  let outDir = "dist-site";
  let watch = false;
  let theme: string | undefined;

  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === "--watch") {
      watch = true;
    } else if (a === "--out" || a === "-o") {
      outDir = args[++i] || "";
    } else if (a === "--theme" || a === "-t") {
      theme = args[++i];
    } else if (!configPath && !a.startsWith("-")) {
      configPath = a;
    } else {
      console.error(`Error: Unexpected argument '${a}'`);
      process.exit(2);
    }
  }

  if (!configPath) {
    console.error("Error: Missing config file path.");
    process.exit(2);
  }

  const rebuild = () => {
    try {
      const cfg = buildSite(resolve(configPath), resolve(outDir), theme);
      console.log(`Built '${cfg.name}' (${cfg.theme} theme) -> ${resolve(outDir)}/index.html`);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      if (!watch) process.exit(1);
    }
  };

  if (watch) {
    // Watch the path rather than the inode so editor save-by-rename keeps working.
    watchFile(resolve(configPath), { interval: 300 }, rebuild);
    console.log(`Watching ${configPath} (Ctrl+C to stop)`);
  }
  rebuild();
} else {
  console.error(`Error: Unknown command '${cmd}'`);
  help();
  process.exit(2);
}
