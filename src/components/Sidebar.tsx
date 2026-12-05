import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Post } from '../types';
import { IconSearch } from './Icons';

type Props = {
  posts: Post[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

type Filter = 'all' | 'published' | 'drafts';

const formatDate = (iso: string): string => {
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export function Sidebar({ posts, selectedId, onSelect }: Props): ReactNode {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return posts
      .filter((p) => {
        if (filter === 'published' && p.draft) return false;
        if (filter === 'drafts' && !p.draft) return false;
        if (!normalized) return true;
        return (
          p.title.toLowerCase().includes(normalized) ||
          p.tags.some((t) => t.toLowerCase().includes(normalized)) ||
          p.body.toLowerCase().includes(normalized)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [posts, query, filter]);

  return (
    <aside className="sidebar" aria-label="Posts">
      <div className="sidebar__head">
        <label className="search">
          <IconSearch size={15} />
          <input
            type="search"
            placeholder="Search posts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search posts"
          />
          <kbd>⌘K</kbd>
        </label>
        <div className="segmented" role="group" aria-label="Filter posts">
          {(['all', 'published', 'drafts'] as const).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <ul className="post-list">
        {visible.map((post, index) => (
          <li key={post.id} style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}>
            <button
              className="post-item"
              aria-current={post.id === selectedId}
              onClick={() => onSelect(post.id)}
            >
              <span className="post-item__title">{post.title || 'Untitled'}</span>
              <span className="post-item__meta">
                <span>{formatDate(post.date)}</span>
                {post.draft && <span className="pill pill--draft">Draft</span>}
                {post.tags[0] && <span className="pill">{post.tags[0]}</span>}
              </span>
            </button>
          </li>
        ))}
        {visible.length === 0 && <li className="empty-list">No posts match your search.</li>}
      </ul>
    </aside>
  );
}
