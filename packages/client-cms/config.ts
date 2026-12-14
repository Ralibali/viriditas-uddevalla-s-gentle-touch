import type { BlockType, ContentBlock } from './types';
export interface CmsSiteConfig {
  key: string;
  pagePathPrefix: string;
  defaultCtaLabel: string;
  defaultVideoLabel: string;
  newPageInNav: boolean;
}
export function defineCmsSite(input: Partial<CmsSiteConfig> & Pick<CmsSiteConfig, 'key'>): Readonly<CmsSiteConfig> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.key)) throw new Error('CMS-webbplatsen behöver en egen enkel nyckel.');
  const prefix = input.pagePathPrefix ?? '/p/';
  if (!/^\/(?:[a-z0-9-]+\/)*$/.test(prefix)) throw new Error('CMS-sidornas prefix måste vara en lokal sökväg som slutar med /.');
  return Object.freeze({ key: input.key, pagePathPrefix: prefix, defaultCtaLabel: input.defaultCtaLabel ?? 'Läs mer', defaultVideoLabel: input.defaultVideoLabel ?? 'Video', newPageInNav: input.newPageInNav === true });
}
export function createBlock(type: BlockType, config: Pick<CmsSiteConfig, 'defaultCtaLabel'>, id: string = crypto.randomUUID()): ContentBlock {
  switch (type) {
    case 'heading': return { id, type, data: { text: 'Ny rubrik', level: 2, showDivider: false } };
    case 'paragraph': return { id, type, data: { text: 'Skriv din text här...' } };
    case 'image': return { id, type, data: { src: '', alt: '' } };
    case 'video': return { id, type, data: { src: '' } };
    case 'cta_button': return { id, type, data: { text: config.defaultCtaLabel, url: '', variant: 'default', trackSource: '', external: true } };
    case 'list': return { id, type, data: { items: ['Punkt 1', 'Punkt 2'] } };
    case 'quote': return { id, type, data: { text: '', author: '' } };
    case 'faq': return { id, type, data: { items: [{ question: 'Vanlig fråga?', answer: 'Svar här...' }] } };
    case 'divider': return { id, type, data: {} };
  }
}
