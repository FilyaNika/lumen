import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { SiteConfig } from '../types';

type Props = {
  config: SiteConfig;
  onSave: (patch: Partial<SiteConfig>) => void;
  onClose: () => void;
};

const ACCENTS = ['#8b7cf0', '#7c9bf0', '#9d7cd8', '#6fb8a8', '#d48fb8'];

export function SettingsDialog({ config, onSave, onClose }: Props): ReactNode {
  const [draft, setDraft] = useState<SiteConfig>(config);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
          onClose();
        }}
      >
        <h2 id="settings-title">Site settings</h2>

        <div className="dialog__row">
          <label htmlFor="site-title">Site title</label>
          <input
            id="site-title"
            type="text"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </div>

        <div className="dialog__row">
          <label htmlFor="site-tagline">Tagline</label>
          <input
            id="site-tagline"
            type="text"
            maxLength={120}
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
          />
        </div>

        <div className="dialog__row">
          <label htmlFor="site-author">Author</label>
          <input
            id="site-author"
            type="text"
            value={draft.author}
            onChange={(e) => setDraft({ ...draft, author: e.target.value })}
          />
        </div>

        <div className="dialog__row">
          <span style={{ fontSize: '0.78rem', fontWeight: 550, color: 'var(--text-secondary)' }}>Accent</span>
          <div className="swatches">
            {ACCENTS.map((color) => (
              <button
                key={color}
                type="button"
                className="swatch"
                aria-pressed={draft.accent === color}
                aria-label={`Accent ${color}`}
                style={{ background: color }}
                onClick={() => setDraft({ ...draft, accent: color })}
              />
            ))}
            <label className="swatch" style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)', display: 'grid', placeItems: 'center', overflow: 'hidden' }} aria-label="Custom accent">
              <input
                type="color"
                value={draft.accent}
                onChange={(e) => setDraft({ ...draft, accent: e.target.value })}
                style={{ width: '40px', height: '40px', border: 'none', background: 'none', cursor: 'pointer' }}
                aria-label="Custom accent colour"
              />
            </label>
          </div>
        </div>

        <div className="dialog__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}
