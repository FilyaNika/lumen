import { describe, expect, it } from 'vitest';
import { renderMarkdown, toPlainText } from './markdown';
import { parseFrontmatter, fileToPost, postToFile } from './frontmatter';

describe('renderMarkdown', () => {
  it('renders headings with slugs', () => {
    expect(renderMarkdown('## Hello world')).toBe('<h2 id="hello-world">Hello world</h2>');
  });

  it('renders paragraphs, emphasis and links', () => {
    const html = renderMarkdown('A **bold** and *soft* [link](https://example.com).');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>soft</em>');
    expect(html).toContain('href="https://example.com"');
  });

  it('escapes raw HTML so Markdown files cannot inject markup', () => {
    const html = renderMarkdown('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('rejects javascript: links', () => {
    expect(renderMarkdown('[x](javascript:alert(1))')).toContain('href="#"');
  });

  it('renders fenced code blocks', () => {
    const html = renderMarkdown('```ts\nconst a: number = 1;\n```');
    expect(html).toBe('<pre><code class="language-ts">const a: number = 1;</code></pre>');
  });

  it('renders ordered and unordered lists', () => {
    expect(renderMarkdown('- one\n- two')).toBe('<ul><li>one</li><li>two</li></ul>');
    expect(renderMarkdown('1. one\n2. two')).toBe('<ol><li>one</li><li>two</li></ol>');
  });

  it('renders blockquotes', () => {
    expect(renderMarkdown('> quoted')).toContain('<blockquote><p>quoted</p></blockquote>');
  });
});

describe('toPlainText', () => {
  it('strips Markdown and truncates', () => {
    const text = toPlainText('# Title\n\n**Bold** text', 100);
    expect(text).not.toContain('#');
    expect(text).not.toContain('**');
  });
});

describe('frontmatter', () => {
  const raw = `---
title: "Hello"
date: 2026-01-02
tags: [a, b]
draft: true
---

Body here.`;

  it('parses front matter and body', () => {
    const { meta, body } = parseFrontmatter(raw);
    expect(meta.title).toBe('Hello');
    expect(meta.tags).toEqual(['a', 'b']);
    expect(meta.draft).toBe(true);
    expect(body).toBe('Body here.');
  });

  it('builds a Post with a slug', () => {
    const post = fileToPost(raw, 'file.md');
    expect(post.title).toBe('Hello');
    expect(post.slug).toBe('hello');
    expect(post.draft).toBe(true);
  });

  it('round-trips through postToFile', () => {
    const post = fileToPost(raw, 'file.md');
    const reparsed = fileToPost(postToFile(post), 'file.md');
    expect(reparsed.title).toBe(post.title);
    expect(reparsed.tags).toEqual(post.tags);
    expect(reparsed.body).toBe(post.body);
  });
});
