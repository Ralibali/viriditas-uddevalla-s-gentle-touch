import { describe, expect, it, vi } from 'vitest';
import { createBlock, createCmsPages, defineCmsSite, parseBlocks, parseStoredPage, validatePageDraft } from '../../packages/client-cms';
import { site, starterPage } from '../../templates/client-cms/starter';
const id = '00000000-0000-4000-8000-000000000001';
const draft = { slug: 'test', title: 'Test', content: [{ id: 'a', type: 'heading', data: { level: '1', text: 'Hej' } }], is_published: false, show_in_nav: false };
const saved = { ...draft, id, created_at: '2026-12-14T12:00:00Z', updated_at: '2026-12-14T12:00:00Z' };

describe('reusable CMS contract', () => {
  it('accepts all nine editor blocks and both existing storage representations without mutating input', () => {
    const config = defineCmsSite({ key: 'test-site' });
    const types = ['heading', 'paragraph', 'image', 'video', 'cta_button', 'list', 'quote', 'divider', 'faq'] as const;
    const blocks = types.map((type, i) => createBlock(type, config, `block-${i}`));
    expect(parseBlocks(blocks)).toEqual(blocks);
    expect(parseBlocks(JSON.stringify(blocks))).toEqual(blocks);
    expect(parseBlocks(blocks)).not.toBe(blocks);
    expect(parseStoredPage({ ...saved, content: JSON.stringify(draft.content) }).content).toEqual(draft.content);
  });
  it('rejects hostile or structurally invalid data before it reaches any renderer or API', () => {
    const cases = [null, '{}', '{broken', [{ id: 'x', type: 'unknown', data: {} }],
      [{ id: 'x', type: 'list', data: { items: [{ text: 'object is not text' }] } }],
      [{ id: 'x', type: 'faq', data: { items: [{ question: 'Q', answer: {} }] } }],
      [{ id: 'x', type: 'paragraph', data: { text: {} } }],
      [{ id: 'x', type: 'image', data: { src: 'javascript:alert(1)' } }],
      [{ id: 'x', type: 'cta_button', data: { url: '//evil.invalid' } }],
      [{ id: 'x', type: 'image', data: { src: '/ok.png', maxHeight: -1 } }],
      [draft.content[0], draft.content[0]], Array.from({ length: 201 }, (_, n) => ({ id: String(n), type: 'divider', data: {} })),
      [{ id: 'x', type: 'paragraph', data: { text: 'a'.repeat(250001) } }],
    ];
    for (const value of cases) expect(() => parseBlocks(value)).toThrow();
  });
  it('preserves harmless legacy JSON metadata and current presentation fields', () => {
    const block = { id: 'old-id', type: 'heading', data: { level: '2', text: 'Befintlig text', showDivider: true, extra: { note: 'bevaras' } } };
    expect(parseBlocks([block])).toEqual([block]);
    expect(validatePageDraft({ ...draft, content: [block], show_in_nav: true, nav_order: 2 })).toMatchObject({ show_in_nav: true, nav_order: 2, content: [block] });
  });
  it('requires explicit publication, rejects duplicate H1 on publication and unsafe slugs', () => {
    expect(validatePageDraft({ slug: 'utkast', title: 'Utkast' })).toMatchObject({ is_published: false, show_in_nav: false, content: [] });
    expect(() => validatePageDraft({ ...draft, is_published: 'false' })).toThrow();
    expect(() => validatePageDraft({ ...draft, slug: '../admin' })).toThrow();
    expect(() => validatePageDraft({ ...draft, is_published: true, content: [draft.content[0], { ...draft.content[0], id: 'b' }] })).toThrow('huvudrubrik');
  });
  it('has a neutral unpublished starter and only local route configuration', () => {
    expect(site).toMatchObject({ key: 'new-customer', pagePathPrefix: '/p/', newPageInNav: false });
    expect(starterPage).toMatchObject({ is_published: false, show_in_nav: false });
    expect(starterPage.id).toBeUndefined();
    expect(starterPage.content.every(block => ['heading', 'paragraph'].includes(block.type))).toBe(true);
    expect(() => defineCmsSite({ key: 'site', pagePathPrefix: '//outside/' })).toThrow();
    expect(() => defineCmsSite({ key: 'site', pagePathPrefix: 'https://outside.invalid/' })).toThrow();
  });
});
describe('authenticated page adapter boundary', () => {
  it('sends only allowed page fields in the existing wire format and validates the server result', async () => {
    const transport = vi.fn().mockResolvedValue(saved);
    const api = createCmsPages(transport);
    const result = await api.save({ ...draft, session: 'must-not-forward', created_by: 'must-not-forward' });
    expect(result.id).toBe(id);
    expect(transport).toHaveBeenCalledWith('upsert_page', expect.objectContaining({ content: JSON.stringify(draft.content), is_published: false }));
    expect(transport.mock.calls[0][1]).not.toHaveProperty('session');
    expect(transport.mock.calls[0][1]).not.toHaveProperty('created_by');
  });
  it('does not send invalid content and does not retry failed writes or replace errors with empty lists', async () => {
    const transport = vi.fn().mockRejectedValue(new Error('Sessionen har gått ut'));
    const api = createCmsPages(transport);
    await expect(api.save({ ...draft, slug: '/invalid' })).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
    await expect(api.save(draft)).rejects.toThrow('Sessionen har gått ut');
    expect(transport).toHaveBeenCalledTimes(1);
    await expect(api.list()).rejects.toThrow('Sessionen har gått ut');
  });
  it('rejects malformed success responses and unconfirmed deletion', async () => {
    const transport = vi.fn().mockResolvedValue({});
    const api = createCmsPages(transport);
    await expect(api.save(draft)).rejects.toThrow();
    await expect(api.list()).rejects.toThrow('Sidlistan');
    await expect(api.remove(id)).rejects.toThrow('radering');
    transport.mockResolvedValue({ success: true });
    await expect(api.remove(id)).resolves.toBeUndefined();
  });
});
