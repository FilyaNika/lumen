# Lumen

> A calm, local-first Markdown publishing studio for writers.

Lumen is a browser-based writing environment that turns plain Markdown into a clean, exportable static site — without accounts, servers or uploads. Drafts live in your browser and survive a refresh; the entire publishing flow (writing → previewing → exporting) happens on your machine.

![Lumen editor in split view](docs/directory.png)

## Why it exists

Most writing tools are either too heavy (full CMS stacks) or too thin (a text box). Lumen sits in between: a focused editor with a live reading view, site theme settings, a reading-quality preview, and a one-click export to a self-contained HTML site you can host anywhere.

## Features

- **Three layout modes** — Write, Split and Preview, switchable with the keyboard.
- **Live Markdown rendering** — headings, lists, blockquotes, fenced code, inline code, links, images, emphasis.
- **Safe by default** — content is escaped, so a Markdown file can't inject HTML or `javascript:` links.
- **Local-first storage** — versioned `localStorage` persistence with debounced writes; nothing leaves the browser.
- **Import & export** — drag & drop `.md` files to import; copy any post back to Markdown; export the whole site as a single HTML file.
- **Search and filters** — full-text search across body and tags, plus published/draft filters.
- **Site settings** — title, tagline, author and accent colour, with a small palette of curated violet-leaning accents.
- **Dark and light themes** — graphite-dark by default, with a warm paper light mode.
- **Responsive** — a mobile-first layout with a list/editor navigation on small screens.
- **Accessible** — semantic landmarks, labelled controls, visible focus rings, `prefers-reduced-motion` support.

## Screenshots

| Dark (split view) | Writing mode |
| --- | --- |
| ![Dark theme](docs/directory.png) | ![Write mode](docs/writing.png) |

| Light theme | Mobile |
| --- | --- |
| ![Light theme](docs/light.png) | ![Mobile](docs/mobile.png) |

## Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| UI | React 18 + TypeScript | Strict mode, no UI framework dependency |
| Build | Vite 5 | Type-checked build (`tsc --noEmit && vite build`) |
| State | `useReducer` + versioned storage | Small, explicit actions; no global store library |
| Markdown | Custom renderer (`src/lib/markdown.ts`) | Zero dependencies, escape-first design |
| Tests | Vitest | Unit tests for the renderer and front-matter parser |
| Screenshots | Playwright | Reproducible README images |
| CI/CD | GitHub Actions → GitHub Pages | Build + deploy on every push to `main` |

## Architecture

```
src/
├── App.tsx                # Shell: layout, shortcuts, drag & drop, export
├── store.ts               # Reducer, persistence, seed content, import
├── types.ts               # Post and SiteConfig models
├── components/
│   ├── Sidebar.tsx        # Search, filters, post list
│   ├── SettingsDialog.tsx # Site settings modal
│   └── Icons.tsx          # Inline SVG icon set
├── lib/
│   ├── markdown.ts        # Markdown → HTML renderer
│   ├── frontmatter.ts     # YAML-lite front matter and Post mapping
│   └── export.ts          # Static site generator and file download
└── styles.css             # Design tokens, layout, responsive rules
```

State flows in one direction: user action → reducer → persisted state → derived UI. Markdown is rendered on demand from the selected post, so the preview always reflects the editor exactly.

## Getting started

Requirements: **Node.js 20+** (developed on 24.x).

```bash
npm install
npm run dev        # http://localhost:5173
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Run unit tests |
| `npm run shots` | Regenerate README screenshots (requires a preview server on `:4173`) |

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘/Ctrl + K` | Focus search |
| `⌘/Ctrl + N` | New draft |
| `⌘/Ctrl + Enter` | Toggle split view |
| `⌘/Ctrl + S` | Confirm local save |
| `Esc` | Return to split view |

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the app and publishes `dist/` to GitHub Pages. No secrets are required.

## Limitations

Lumen is intentionally a single-device tool. There is no sync and no multi-user collaboration — persistence is `localStorage`, so clearing site data clears drafts (export first). The Markdown subset is deliberate and does not implement tables, footnotes or raw HTML.

## License

[MIT](LICENSE)
