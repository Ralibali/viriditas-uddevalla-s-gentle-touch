import type { ContentBlock, PageDraft, SitePage } from './types';
import { headingLevel, safeContentUrl, validPageSlug } from './safety';

export class CmsContractError extends Error {}
function reject(message: string): never { throw new CmsContractError(message); }
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) reject('Ogiltigt CMS-objekt.');
  return value as Record<string, unknown>;
}
function text(value: unknown, label: string, max: number, optional = false): string {
  if (optional && (value === undefined || value === null)) return '';
  if (typeof value !== 'string' || value.length > max) reject(`${label} måste vara text med högst ${max} tecken.`);
  return value as string;
}
function flag(value: unknown, label: string): boolean {
  if (value === undefined) return false;
  if (typeof value !== 'boolean') reject(`${label} måste vara på eller av.`);
  return value as boolean;
}
function identifier(value: unknown): string {
  const id = text(value, 'Sid-id', 36);
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) reject('Ogiltigt sid-id.');
  return id;
}
export function parseBlocks(raw: unknown): ContentBlock[] {
  let blocks: unknown = raw;
  if (typeof raw === 'string') {
    if (raw.length > 250000) reject('Sidans innehåll är för stort.');
    try { blocks = JSON.parse(raw); } catch { reject('Sidans innehåll är inte giltig JSON.'); }
  }
  if (!Array.isArray(blocks) || blocks.length > 200) reject('Sidan får ha högst 200 innehållsblock.');
  let serialized: string;
  try { serialized = JSON.stringify(blocks); } catch { reject('Sidans innehåll måste vara JSON.'); }
  if (serialized.length > 250000) reject('Sidans innehåll är för stort.');
  const ids = new Set<string>();
  for (const rawBlock of blocks as unknown[]) {
    const block = object(rawBlock), data = object(block.data);
    const id = text(block.id, 'Block-id', 100);
    if (!id.trim() || ids.has(id)) reject('Varje block behöver ett eget unikt id.');
    ids.add(id);
    const stringFields = (keys: string[]) => keys.forEach(key => { text(data[key], key, 250000, true); });
    switch (block.type) {
      case 'heading':
        stringFields(['text']);
        if (![1, 2, 3, '1', '2', '3'].includes(data.level as number)) reject('Välj rubriknivå H1, H2 eller H3.');
        flag(data.showDivider, 'Dekorativ linje'); break;
      case 'paragraph': stringFields(['text']); break;
      case 'quote': stringFields(['text', 'author']); break;
      case 'image': case 'video':
        stringFields(['src', 'alt']);
        if (data.src && !safeContentUrl(data.src, true)) reject('Bilder och video behöver en https-adress eller lokal sökväg.');
        if (data.maxHeight !== undefined && (typeof data.maxHeight !== 'number' || !Number.isFinite(data.maxHeight) || data.maxHeight < 0 || data.maxHeight > 10000)) reject('Mediets höjd måste vara mellan 0 och 10 000.');
        break;
      case 'cta_button':
        stringFields(['text', 'url', 'trackSource']); flag(data.external, 'Ny flik');
        if (data.url && !safeContentUrl(data.url)) reject('Knappens länk behöver https://, lokal sökväg, e-post eller telefon.');
        if (data.variant !== undefined && !['default', 'inverted'].includes(data.variant as string)) reject('Ogiltig knappstil.');
        break;
      case 'list':
        if (data.items !== undefined && (!Array.isArray(data.items) || !data.items.every(item => typeof item === 'string'))) reject('Listans punkter måste vara text.');
        break;
      case 'faq':
        if (data.items !== undefined) {
          if (!Array.isArray(data.items)) reject('Frågor och svar måste vara en lista.');
          for (const entry of data.items as unknown[]) {
            const item = object(entry); text(item.question, 'Fråga', 250000); text(item.answer, 'Svar', 250000);
          }
        }
        break;
      case 'divider': break;
      default: reject('Okänd blocktyp. Innehållet har inte sparats.');
    }
  }
  // Copy the JSON shape without silently dropping existing metadata. Known
  // renderable fields have been checked above; the renderer never spreads data
  // into DOM attributes or renders it as HTML.
  return JSON.parse(serialized) as ContentBlock[];
}
export function validatePageDraft(raw: unknown): PageDraft {
  const row = object(raw);
  const title = text(row.title, 'Titel', 250).trim();
  const slug = text(row.slug, 'Sidans adress', 100).trim();
  if (!title) reject('Sidan behöver en titel.');
  if (!validPageSlug(slug)) reject('URL:en får innehålla små bokstäver, siffror och enkla bindestreck, högst 100 tecken.');
  const content = parseBlocks(row.content ?? []);
  const isPublished = flag(row.is_published, 'Publicerad');
  if (isPublished && content.filter(block => block.type === 'heading' && headingLevel(block.data.level) === 1).length > 1) reject('Använd en huvudrubrik (H1) per sida. Övriga rubriker ska vara H2 eller H3.');
  const order = row.nav_order ?? 0;
  if (!Number.isInteger(order) || Math.abs(order as number) > 2147483647) reject('Menyordningen måste vara ett heltal.');
  return {
    ...(row.id === undefined ? {} : { id: identifier(row.id) }), title, slug, content,
    meta_description: text(row.meta_description, 'Metabeskrivning', 500, true) || null,
    nav_label: text(row.nav_label, 'Menytext', 100, true) || null,
    nav_order: order as number, is_published: isPublished, show_in_nav: flag(row.show_in_nav, 'Visa i menyn'),
  };
}
export function parseStoredPage(raw: unknown): SitePage {
  const row = object(raw);
  // Reading preserves existing fields and flags; malformed content fails closed.
  const draft = validatePageDraft(row);
  const created_at = text(row.created_at, 'Skapad', 100);
  const updated_at = text(row.updated_at, 'Ändrad', 100);
  if (!Number.isFinite(Date.parse(created_at)) || !Number.isFinite(Date.parse(updated_at))) reject('Sidans datum kunde inte läsas.');
  return { ...draft, id: identifier(row.id), created_at, updated_at };
}
export { identifier as validatePageId };
