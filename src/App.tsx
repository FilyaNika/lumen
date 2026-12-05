import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Post } from './types';
import { useStore, parseImportedFiles } from './store';
import { renderMarkdown, toPlainText } from './lib/markdown';
import { postToFile } from './lib/frontmatter';
import { buildStaticSite, downloadFile } from './lib/export';
import { Sidebar } from './components/Sidebar';
import { SettingsDialog } from './components/SettingsDialog';
import {
  IconPen,
  IconEye,
  IconColumns,
  IconDownload,
  IconCopy,
  IconTrash,
  IconPlus,
  IconSun,
  IconMoon,
  IconSettings,
  IconUpload,
} from './components/Icons';

type Mode = 'write' | 'preview' | 'split';
type Theme = 'dark' | 'light';

const THEME_KEY = 'lumen.theme';

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}

function blankPost(): Post {
  return {
    id: crypto.randomUUID(),
    slug: '',
    title: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    tags: [],
    body: '',
    draft: true,
    updatedAt: Date.now(),
  };
}

export default function App(): ReactNode {
  const { state, dispatch } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(() => state.posts[0]?.id ?? null);
  const [mode, setMode] = useState<Mode>(() => (window.innerWidth < 900 ? 'preview' : 'split'));
  const [theme, toggleTheme] = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'editor'>(() =>
    window.innerWidth < 900 ? 'list' : 'editor',
  );
  const fileInput = useRef<HTMLInputElement>(null);

  const selected = state.posts.find((p) => p.id === selectedId) ?? null;

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 2200);
  }, []);

  const update = useCallback(
    (patch: Partial<Post>) => {
      if (!selected) return;
      dispatch({ type: 'upsert', post: { ...selected, ...patch } });
    },
    [dispatch, selected],
  );

  const createPost = useCallback(() => {
    const post = blankPost();
    dispatch({ type: 'upsert', post });
    setSelectedId(post.id);
    setMobileView('editor');
    setMode('write');
    notify('New draft created');
  }, [dispatch, notify]);

  const deletePost = useCallback(() => {
    if (!selected) return;
    if (!window.confirm(`Delete "${selected.title || 'Untitled'}"? This can't be undone.`)) return;
    const remaining = state.posts.filter((p) => p.id !== selected.id);
    dispatch({ type: 'remove', id: selected.id });
    setSelectedId(remaining[0]?.id ?? null);
    notify('Post deleted');
  }, [dispatch, notify, selected, state.posts]);

  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      const read = await Promise.all(list.map(async (file) => ({ name: file.name, text: await file.text() })));
      const posts = parseImportedFiles(read);
      if (!posts.length) {
        notify('No Markdown files found');
        return;
      }
      dispatch({ type: 'import', posts });
      setSelectedId(posts[0].id);
      setMobileView('editor');
      notify(`Imported ${posts.length} post${posts.length === 1 ? '' : 's'}`);
    },
    [dispatch, notify],
  );

  const exportSite = useCallback(() => {
    const html = buildStaticSite(state.posts, state.config);
    downloadFile(`${state.config.title.toLowerCase().replace(/\s+/g, '-') || 'site'}.html`, html, 'text/html');
    notify('Static site exported');
  }, [notify, state.config, state.posts]);

  const copyMarkdown = useCallback(async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(postToFile(selected));
    notify('Markdown copied to clipboard');
  }, [notify, selected]);

  const html = useMemo(() => (selected ? renderMarkdown(selected.body) : ''), [selected]);
  const wordCount = useMemo(() => (selected ? toPlainText(selected.body, Infinity).split(/\s+/).filter(Boolean).length : 0), [selected]);
  const publishedCount = state.posts.filter((p) => !p.draft).length;

  // Global keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      const searchInput = document.querySelector<HTMLInputElement>('.search input');
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileView('list');
        searchInput?.focus();
      } else if (meta && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createPost();
      } else if (meta && e.key.toLowerCase() === 's') {
        e.preventDefault();
        notify('Saved locally');
      } else if (meta && e.key === 'Enter') {
        setMode((m) => (m === 'split' ? 'write' : 'split'));
      } else if (e.key === 'Escape' && mode !== 'split') {
        setMode('split');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [createPost, mode, notify]);

  // Drag-and-drop Markdown import.
  useEffect(() => {
    let depth = 0;
    const onEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      depth++;
      setDragging(true);
    };
    const onLeave = () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const onOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setDragging(false);
      if (e.dataTransfer?.files.length) void importFiles(e.dataTransfer.files);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [importFiles]);

  const selectPost = (id: string) => {
    setSelectedId(id);
    setMobileView('editor');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__dot" />
          <span>Lumen</span>
        </div>

        <button
          className="icon-btn mobile-back hide-mobile"
          aria-label="Back to posts"
          onClick={() => setMobileView('list')}
          style={{ display: undefined }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <div className="segmented" role="group" aria-label="Editor layout">
          <button aria-pressed={mode === 'write'} onClick={() => setMode('write')} title="Write (⌘⇧Enter)">
            <IconPen size={15} />
            <span>Write</span>
          </button>
          <button aria-pressed={mode === 'split'} onClick={() => setMode('split')} title="Split (⌘Enter)">
            <IconColumns size={15} />
            <span>Split</span>
          </button>
          <button aria-pressed={mode === 'preview'} onClick={() => setMode('preview')} title="Preview">
            <IconEye size={15} />
            <span>Preview</span>
          </button>
        </div>

        <div className="topbar__spacer" />

        <span className="hide-mobile" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {publishedCount} published · {state.posts.length - publishedCount} drafts
        </span>

        <button className="btn hide-mobile" onClick={() => fileInput.current?.click()}>
          <IconUpload size={15} />
          Import
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".md,.markdown,.txt"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files?.length) void importFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <button className="btn btn--primary hide-mobile" onClick={exportSite} title="Export a self-contained static site">
          <IconDownload size={15} />
          Export site
        </button>

        <button className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          {theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
        </button>
        <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Site settings">
          <IconSettings size={17} />
        </button>
      </header>

      <div className="workspace" data-mobile={mobileView} data-mode={mode}>
        <Sidebar posts={state.posts} selectedId={selectedId} onSelect={selectPost} />

        <main className="main">
          {selected ? (
            <>
              <div className="editor-toolbar">
                <button onClick={createPost} className="icon-btn" aria-label="New post" title="New post (⌘N)">
                  <IconPlus size={17} />
                </button>
                <input
                  className="title-input"
                  value={selected.title}
                  placeholder="Untitled post"
                  onChange={(e) => update({ title: e.target.value })}
                  aria-label="Post title"
                />
                <button
                  className="btn btn--ghost"
                  onClick={() => update({ draft: !selected.draft })}
                  title={selected.draft ? 'Publish this post' : 'Move back to drafts'}
                >
                  <span className={`pill ${selected.draft ? 'pill--draft' : ''}`}>
                    {selected.draft ? 'Draft' : 'Published'}
                  </span>
                </button>
                <button className="icon-btn hide-mobile" onClick={copyMarkdown} aria-label="Copy Markdown" title="Copy Markdown">
                  <IconCopy size={16} />
                </button>
                <button className="icon-btn" onClick={deletePost} aria-label="Delete post" title="Delete post">
                  <IconTrash size={16} />
                </button>
              </div>

              <div className="panes" data-mode={mode}>
                {mode !== 'preview' && (
                  <textarea
                    className="markdown-editor"
                    value={selected.body}
                    onChange={(e) => update({ body: e.target.value })}
                    placeholder="Start writing in Markdown…"
                    spellCheck
                    aria-label="Markdown editor"
                  />
                )}

                {mode !== 'write' && (
                  <div className="reader">
                    <div className="meta-row">
                      <input
                        type="date"
                        value={selected.date}
                        onChange={(e) => update({ date: e.target.value })}
                        aria-label="Publish date"
                      />
                      <input
                        type="text"
                        value={selected.description}
                        placeholder="Short description for the site"
                        onChange={(e) => update({ description: e.target.value })}
                        aria-label="Description"
                      />
                      <input
                        type="text"
                        value={selected.tags.join(', ')}
                        placeholder="tags"
                        onChange={(e) =>
                          update({ tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })
                        }
                        aria-label="Tags"
                        style={{ flex: '0 0 140px' }}
                      />
                      <span>{wordCount} words</span>
                    </div>
                    <article className="prose">
                      {selected.title && <h1 className="post-title">{selected.title}</h1>}
                      <div dangerouslySetInnerHTML={{ __html: html }} />
                    </article>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-muted)', gap: '1rem', textAlign: 'center', padding: '2rem' }}>
              <div>
                <p style={{ fontSize: '1.05rem', color: 'var(--text)', marginBottom: '0.4rem' }}>No post selected</p>
                <p style={{ margin: '0 0 1.25rem' }}>Create a draft or import existing Markdown files.</p>
                <button className="btn btn--primary" onClick={createPost}>
                  <IconPlus size={15} />
                  New post
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {settingsOpen && (
        <SettingsDialog
          config={state.config}
          onSave={(patch) => {
            dispatch({ type: 'config', patch });
            notify('Settings saved');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {dragging && <div className="drop-hint">Drop Markdown files to import</div>}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
