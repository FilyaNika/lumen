export type Post = {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: string; // ISO date (YYYY-MM-DD)
  tags: string[];
  body: string; // Markdown
  draft: boolean;
  updatedAt: number;
};

export type SiteConfig = {
  title: string;
  tagline: string;
  author: string;
  accent: string; // hex color
  density: 'comfortable' | 'compact';
};
