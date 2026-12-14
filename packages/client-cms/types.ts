export interface FaqItem { question: string; answer: string }
export interface BlockDataMap {
  heading: { text?: string; level: 1 | 2 | 3 | '1' | '2' | '3'; showDivider?: boolean };
  paragraph: { text?: string };
  image: { src?: string; alt?: string; maxHeight?: number };
  video: { src?: string; alt?: string; maxHeight?: number };
  cta_button: { text?: string; url?: string; variant?: 'default' | 'inverted'; trackSource?: string; external?: boolean };
  list: { items?: string[] };
  quote: { text?: string; author?: string };
  divider: Record<string, never>;
  faq: { items?: FaqItem[] };
}
export type BlockType = keyof BlockDataMap;
export type ContentBlock = { [K in BlockType]: { id: string; type: K; data: BlockDataMap[K] } }[BlockType];
export interface PageDraft {
  id?: string;
  slug: string;
  title: string;
  meta_description: string | null;
  content: ContentBlock[];
  is_published: boolean;
  show_in_nav: boolean;
  nav_order: number;
  nav_label: string | null;
}
export interface SitePage extends PageDraft {
  id: string;
  created_at: string;
  updated_at: string;
}
export interface SiteSetting {
  id: string;
  setting_key: string;
  setting_value: string | null;
  created_at: string;
  updated_at: string;
}
