import type { Post, SiteConfig } from '../types';
import { renderMarkdown } from './markdown';

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const formatDate = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

/** Builds a fully self-contained static HTML site as a single string. */
export function buildStaticSite(posts: Post[], config: SiteConfig): string {
  const published = posts
    .filter((p) => !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date));

  const cards = published
    .map(
      (p) => `
    <article class="card">
      <a class="card__link" href="#${p.slug}">
        <time>${formatDate(p.date)}</time>
        <h2>${escapeHtml(p.title)}</h2>
        <p>${escapeHtml(p.description)}</p>
        <span class="tags">${p.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}</span>
      </a>
    </article>`,
    )
    .join('');

  const articles = published
    .map(
      (p) => `
    <article class="post" id="${p.slug}">
      <p class="post__meta">${formatDate(p.date)} · ${p.tags.map(escapeHtml).join(', ')}</p>
      <h1>${escapeHtml(p.title)}</h1>
      <div class="prose">${renderMarkdown(p.body)}</div>
      <p><a href="#top">↑ Back to top</a></p>
    </article>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(config.title)}</title>
<meta name="description" content="${escapeHtml(config.tagline)}" />
<style>
  :root { --accent: ${config.accent}; --bg: #0a0a0c; --surface: #121216; --text: #e8e6ef; --muted: #8b8997; --line: #26252e; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.7 Inter, system-ui, sans-serif; }
  .wrap { max-width: 720px; margin: 0 auto; padding: 4rem 1.5rem; }
  header h1 { font-size: clamp(2rem, 5vw, 3rem); letter-spacing: -0.03em; margin: 0 0 .5rem; }
  header p { color: var(--muted); margin: 0 0 3rem; }
  .card { border: 1px solid var(--line); border-radius: 16px; margin-bottom: 1rem; background: var(--surface); transition: border-color .2s; }
  .card:hover { border-color: var(--accent); }
  .card__link { display: block; padding: 1.5rem; color: inherit; text-decoration: none; }
  .card h2 { margin: .25rem 0 .5rem; font-size: 1.25rem; }
  .card p { color: var(--muted); margin: 0 0 1rem; }
  .card time, .post__meta { font-size: .8rem; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
  .tags span { font-size: .75rem; padding: .15rem .5rem; border-radius: 99px; background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); margin-right: .35rem; }
  .post { margin-top: 4rem; border-top: 1px solid var(--line); padding-top: 3rem; }
  .prose h2 { margin-top: 2rem; }
  .prose a { color: var(--accent); }
  .prose pre { background: var(--surface); border: 1px solid var(--line); padding: 1rem; border-radius: 12px; overflow-x: auto; }
  .prose code { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: .9em; }
  .prose blockquote { border-left: 2px solid var(--accent); margin-left: 0; padding-left: 1rem; color: var(--muted); }
  footer { margin-top: 5rem; color: var(--muted); font-size: .85rem; }
</style>
</head>
<body id="top">
<div class="wrap">
  <header>
    <h1>${escapeHtml(config.title)}</h1>
    <p>${escapeHtml(config.tagline)} · ${escapeHtml(config.author)}</p>
  </header>
  <main>${cards}${articles}</main>
  <footer>Generated with Lumen · ${published.length} posts</footer>
</div>
</body>
</html>`;
}

/** Triggers a browser download of a text file. */
export function downloadFile(filename: string, contents: string, mime = 'text/plain') {
  const blob = new Blob([contents], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
