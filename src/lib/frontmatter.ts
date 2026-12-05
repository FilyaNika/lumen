import type { Post } from '../types';

export type ParsedFile = {
  meta: Record<string, unknown>;
  body: string;
};

/**
 * Splits a `--- yaml-ish ---` front matter block from the Markdown body.
 * Deliberately avoids a YAML dependency: supports `key: value`,
 * `key: [a, b]` and quoted strings, which cover all post metadata Lumen uses.
 */
export function parseFrontmatter(raw: string): ParsedFile {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: normalized.trim() };

  const meta: Record<string, unknown> = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const value = kv[2].trim().replace(/^["']|["']$/g, '');

    if (value.startsWith('[') && value.endsWith(']')) {
      meta[key] = value
        .slice(1, -1)
        .split(',')
        .map((v) => v.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else if (value === 'true' || value === 'false') {
      meta[key] = value === 'true';
    } else {
      meta[key] = value;
    }
  }

  return { meta, body: match[2].trim() };
}

export const slugify = (input: string): string =>
  input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');

/** Builds a Post from a Markdown file's contents, filling sensible defaults. */
export function fileToPost(raw: string, filename: string): Post {
  const { meta, body } = parseFrontmatter(raw);
  const fallbackTitle = filename.replace(/\.(md|markdown|txt)$/i, '');
  const title = typeof meta.title === 'string' && meta.title ? meta.title : fallbackTitle;

  const firstHeading = body.match(/^#\s+(.+)$/m)?.[1];
  const resolvedTitle = typeof meta.title === 'string' && meta.title ? title : firstHeading ?? title;

  return {
    id: crypto.randomUUID(),
    slug: typeof meta.slug === 'string' && meta.slug ? slugify(meta.slug) : slugify(resolvedTitle),
    title: resolvedTitle,
    description: typeof meta.description === 'string' ? meta.description : '',
    date: typeof meta.date === 'string' ? meta.date : new Date().toISOString().slice(0, 10),
    tags: Array.isArray(meta.tags) ? (meta.tags as string[]) : [],
    body,
    draft: meta.draft === true,
    updatedAt: Date.now(),
  };
}

/** Serializes a Post back to a Markdown file with front matter. */
export function postToFile(post: Post): string {
  const lines = [
    '---',
    `title: ${JSON.stringify(post.title)}`,
    `description: ${JSON.stringify(post.description)}`,
    `date: ${post.date}`,
    `tags: [${post.tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `slug: ${post.slug}`,
    `draft: ${post.draft}`,
    '---',
    '',
    post.body,
    '',
  ];
  return lines.join('\n');
}
