# linkinbio-generator

Generate a fast, static, responsive link-in-bio webpage from a simple YAML or JSON config file.

## Features

- Reads YAML (`.yaml`/`.yml`) or JSON (`.json`) profiles.
- Four built-in themes: `minimal`, `midnight`, `sunset`, and `forest`.
- Optional `accentColor` and `fontFamily` profile overrides for the theme accent and page typography.
- Self-contained single `index.html` output (zero external fonts, scripts, or tracking).
- Safe-by-default: escapes HTML and blocks unsafe URL schemes (`javascript:`, `data:`).
- Includes `.nojekyll` for instant GitHub Pages deployment.

![linkinbio-generator demo](docs/demo.svg)

## Install

```bash
cd projects/linkinbio-generator
npm install
npm run build
```

## Usage

Build the sample site:

```bash
npm start -- build examples/profile.yaml --out dist-site
```

Override the theme on the fly:

```bash
npm start -- build examples/profile.json --out dist-site --theme sunset
```

### Custom accent and font

Override the theme accent and page typography from the profile:

```yaml
accentColor: "#ff6600"
fontFamily: '"Inter", system-ui, sans-serif'
```

`accentColor` accepts hex, named, and `rgb()`/`rgba()`/`hsl()`/`hsla()` CSS colors. `fontFamily` accepts a CSS font-family list.

### One-command GitHub Pages deploy

```bash
npx gh-pages -d dist-site
```

Or deploy automatically with GitHub Actions by uploading `dist-site` via `actions/upload-pages-artifact` + `actions/deploy-pages`.

Rebuild on each save with `--watch`:

```bash
npm start -- build examples/profile.yaml --watch --theme sunset
```

The first build runs immediately. If an edit makes the profile invalid, the last good page stays in place and the next save retries the build. Press Ctrl+C to stop.

## Running tests

```bash
npm test
```

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and commit guidelines.

### Good first issues

1. Add custom CSS variable overrides (`accentColor`, `fontFamily`) in the YAML schema.
2. Generate an OpenGraph meta block (`og:title`, `og:description`, `og:image`) in `renderHtml`.

## Roadmap

- [ ] Built-in preview server (`linkinbio serve`)
- [ ] Optional QR code SVG embed for sharing offline
- [ ] Multi-profile workspace build
