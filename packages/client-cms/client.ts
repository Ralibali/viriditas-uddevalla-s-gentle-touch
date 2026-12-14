import { parseStoredPage, validatePageDraft, validatePageId } from './validation';
export type PageAction = 'list_pages' | 'upsert_page' | 'delete_page';
/** The host supplies its authenticated transport. This contract does not store
 * credentials, pick a backend, retry writes, or create a login mechanism. */
export type CmsPageTransport = (action: PageAction, payload: Record<string, unknown>) => Promise<unknown>;
export function createCmsPages(transport: CmsPageTransport) {
  if (typeof transport !== 'function') throw new Error('En autentiserad CMS-adapter krävs.');
  return {
    async list() {
      const rows = await transport('list_pages', {});
      if (!Array.isArray(rows)) throw new Error('Sidlistan kunde inte läsas.');
      return rows.map(parseStoredPage);
    },
    async save(input: unknown) {
      const page = validatePageDraft(input);
      return parseStoredPage(await transport('upsert_page', { ...page, content: JSON.stringify(page.content) }));
    },
    async remove(id: string) {
      const result = await transport('delete_page', { id: validatePageId(id) });
      if (!result || typeof result !== 'object' || !('success' in result) || result.success !== true) throw new Error('Sidans radering kunde inte bekräftas.');
    },
  };
}
