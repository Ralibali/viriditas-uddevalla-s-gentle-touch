import { defineCmsSite } from '../../packages/client-cms';
// Host-specific copy stays here; it is deliberately excluded from starter export.
export const cmsSiteConfig = defineCmsSite({
  key: 'viriditas', pagePathPrefix: '/p/', defaultCtaLabel: 'Boka tid',
  defaultVideoLabel: 'Video från Viriditas', newPageInNav: true,
});
