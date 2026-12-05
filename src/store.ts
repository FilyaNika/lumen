import { useEffect, useReducer } from 'react';
import type { Post, SiteConfig } from './types';
import { fileToPost } from './lib/frontmatter';

const STORAGE_KEY = 'lumen.v1';

export const defaultConfig: SiteConfig = {
  title: 'Lumen',
  tagline: 'Notes on craft, systems and calm software.',
  author: 'FilyaNika',
  accent: '#8b7cf0',
  density: 'comfortable',
};

const seedPosts: Post[] = [
  {
    id: crypto.randomUUID(),
    slug: 'designing-for-calm',
    title: 'Designing for calm',
    description: 'Why the best interfaces disappear, and how to design for attention instead of against it.',
    date: '2026-11-28',
    tags: ['design', 'ux'],
    draft: false,
    updatedAt: Date.now(),
    body: `Interfaces compete for attention. Most lose because they shout.

A calm interface **does less**. It removes what doesn't help the person in front of it decide or act.

## Three principles

1. **One primary action per screen.** If everything is important, nothing is.
2. **Motion explains, it never decorates.** A transition should show where a thing came from.
3. **Type does the heavy lifting.** Weight, spacing and measure beat colour and borders.

> Good design is as little design as possible.

## What this looks like in practice

- A reading column of \`65ch\` or less.
- Contrast you can measure, not guess.
- Empty states that tell you *what to do next*.

\`\`\`css
.prose { max-width: 65ch; line-height: 1.75; }
\`\`\`

Write less. Show more.
`,
  },
  {
    id: crypto.randomUUID(),
    slug: 'local-first-by-default',
    title: 'Local-first by default',
    description: 'Your drafts should survive a dead network, a closed tab and a change of heart.',
    date: '2026-11-12',
    tags: ['engineering', 'architecture'],
    draft: false,
    updatedAt: Date.now(),
    body: `A publishing tool should never lose a draft. That sounds obvious until you count the ways a web app can fail:

- a network request that never resolves
- a tab closed by accident
- a server that forgot to save

Local-first fixes all three by treating the device as the source of truth and the server as a *replica*.

## The storage contract

Save on every keystroke, debounce the write, and keep a single versioned key.

\`\`\`ts
window.localStorage.setItem('lumen.v1', JSON.stringify(state));
\`\`\`

When the storage format changes, you migrate **forward** — never wipe.
`,
  },
  {
    id: crypto.randomUUID(),
    slug: 'a-field-notes-draft',
    title: 'Field notes (draft)',
    description: 'Unfinished thoughts on tooling.',
    date: '2026-12-02',
    tags: ['notes'],
    draft: true,
    updatedAt: Date.now(),
    body: `- [ ] Try replacing the Markdown parser
- [ ] Explore keyboard shortcuts
`,
  },
];

type State = { posts: Post[]; config: SiteConfig };
type Action =
  | { type: 'upsert'; post: Post }
  | { type: 'remove'; id: string }
  | { type: 'duplicate'; id: string }
  | { type: 'config'; patch: Partial<SiteConfig> }
  | { type: 'import'; posts: Post[] }
  | { type: 'reset' };

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (Array.isArray(parsed.posts)) {
        return { posts: parsed.posts, config: { ...defaultConfig, ...parsed.config } };
      }
    }
  } catch {
    // Corrupt storage: fall through to seed data rather than crash.
  }
  return { posts: seedPosts, config: defaultConfig };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'upsert': {
      const exists = state.posts.some((p) => p.id === action.post.id);
      const posts = exists
        ? state.posts.map((p) => (p.id === action.post.id ? { ...action.post, updatedAt: Date.now() } : p))
        : [{ ...action.post }, ...state.posts];
      return { ...state, posts };
    }
    case 'remove':
      return { ...state, posts: state.posts.filter((p) => p.id !== action.id) };
    case 'duplicate': {
      const original = state.posts.find((p) => p.id === action.id);
      if (!original) return state;
      const copy: Post = {
        ...original,
        id: crypto.randomUUID(),
        slug: `${original.slug}-copy`,
        title: `${original.title} (copy)`,
        draft: true,
        updatedAt: Date.now(),
      };
      return { ...state, posts: [copy, ...state.posts] };
    }
    case 'config':
      return { ...state, config: { ...state.config, ...action.patch } };
    case 'import':
      return { ...state, posts: [...action.posts, ...state.posts] };
    case 'reset':
      return { posts: seedPosts, config: defaultConfig };
    default:
      return state;
  }
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Quota exceeded — drafts stay in memory for this session.
      }
    }, 250);
    return () => window.clearTimeout(id);
  }, [state]);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', state.config.accent);
  }, [state.config.accent]);

  return { state, dispatch };
}

/** Parses the contents of one or more dropped/selected files into posts. */
export function parseImportedFiles(files: { name: string; text: string }[]): Post[] {
  return files
    .filter((f) => /\.(md|markdown|txt)$/i.test(f.name))
    .map((f) => fileToPost(f.text, f.name));
}
