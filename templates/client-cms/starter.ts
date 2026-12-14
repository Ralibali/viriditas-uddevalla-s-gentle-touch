import { createCmsPages, defineCmsSite, validatePageDraft } from '../../packages/client-cms';
import type { CmsPageTransport } from '../../packages/client-cms';

export const site = defineCmsSite({ key: 'new-customer', pagePathPrefix: '/p/' });
// New text only. No imported customer pages, media, identifiers or sessions.
export const starterPage = validatePageDraft({
  slug: 'start', title: 'Välkommen', meta_description: null,
  is_published: false, show_in_nav: false, nav_label: null, nav_order: 0,
  content: [
    { id: 'starter-heading', type: 'heading', data: { level: 1, text: 'Välkommen' } },
    { id: 'starter-text', type: 'paragraph', data: { text: 'Skriv den nya webbplatsens egen presentation här.' } },
  ],
});
export function connectPages(authenticatedTransport: CmsPageTransport) {
  return createCmsPages(authenticatedTransport);
}
