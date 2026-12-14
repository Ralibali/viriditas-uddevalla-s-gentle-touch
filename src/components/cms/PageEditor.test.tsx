import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PageEditor from './PageEditor';
import type { SitePage } from '@/types/cms';
const mock = vi.hoisted(() => ({ invoke: vi.fn(), error: vi.fn(), success: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: mock.invoke } } }));
vi.mock('sonner', () => ({ toast: { error: mock.error, success: mock.success } }));
vi.mock('@/hooks/useSiteContent', () => ({ useSiteContent: () => ({ g: () => 'https://example.invalid/book', c: (_key: string, value: string) => value }) }));
const savedId = '00000000-0000-4000-8000-000000000001';
function mount(page: Partial<SitePage> | null = null) {
  const back = vi.fn(), dirty = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><PageEditor page={page} onBack={back} onDirtyChange={dirty} /></QueryClientProvider>);
  return { back, dirty };
}
beforeEach(() => {
  vi.resetAllMocks(); sessionStorage.clear(); sessionStorage.setItem('cms-session', 'opaque-test-session');
  mock.invoke.mockImplementation(async (_name, options) => ({ error: null, data: { ...options.body.payload, id: savedId, content: JSON.parse(options.body.payload.content), created_at: '2026-12-14T12:00:00Z', updated_at: '2026-12-14T12:00:00Z' } }));
});
describe('existing editor with the reusable contract and authenticated transport', () => {
  it('adds and saves a block through the real hook/adapter with the same customer defaults and wire format', async () => {
    const { back } = mount();
    fireEvent.change(screen.getByLabelText('Titel'), { target: { value: 'Ny sida' } });
    expect(screen.getByLabelText('Slug (URL)')).toHaveValue('ny-sida');
    fireEvent.click(screen.getByRole('button', { name: 'Lägg till block' }));
    fireEvent.click(screen.getByRole('button', { name: 'Knapp (CTA)' }));
    expect(screen.getByLabelText('Knapptext')).toHaveValue('Boka tid');
    fireEvent.change(screen.getByLabelText('URL'), { target: { value: '/kontakt' } });
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }));
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(mock.invoke).toHaveBeenCalledWith('cms-admin', expect.objectContaining({ headers: { 'x-cms-session': 'opaque-test-session' }, body: expect.objectContaining({ action: 'upsert_page', payload: expect.objectContaining({ is_published: false, show_in_nav: true, slug: 'ny-sida' }) }) }));
    const content = JSON.parse(mock.invoke.mock.calls[0][1].body.payload.content);
    expect(content[0]).toMatchObject({ type: 'cta_button', data: { text: 'Boka tid', url: '/kontakt' } });
  });
  it('blocks an unsafe link before calling the backend and keeps the editor open', () => {
    const { back } = mount({ title: 'Test', slug: 'test', content: [{ id: 'a', type: 'cta_button', data: { text: 'Länk', url: 'javascript:alert(1)' } }] });
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }));
    expect(mock.error).toHaveBeenCalledWith(expect.stringContaining('länk'));
    expect(mock.invoke).not.toHaveBeenCalled(); expect(back).not.toHaveBeenCalled();
  });
  it('keeps unsaved text on a server error and uses the existing leave confirmation', async () => {
    mock.invoke.mockResolvedValue({ data: null, error: { context: new Response(JSON.stringify({ error: 'Sessionen har gått ut' }), { status: 401 }) } });
    const { back, dirty } = mount({ title: 'Förut', slug: 'forut', content: [] });
    fireEvent.change(screen.getByLabelText('Titel'), { target: { value: 'Mitt utkast' } });
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }));
    await waitFor(() => expect(mock.error).toHaveBeenCalledWith(expect.stringContaining('Sessionen har gått ut')));
    expect(screen.getByLabelText('Titel')).toHaveValue('Mitt utkast');
    expect(back).not.toHaveBeenCalled(); expect(dirty).toHaveBeenCalledWith(true);
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(back).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
  it('retains existing block text, ordering and publication flags when editing', async () => {
    const { back } = mount({ id: savedId, slug: 'befintlig', title: 'Befintlig', is_published: true, show_in_nav: false, content: [{ id: 'one', type: 'paragraph', data: { text: 'Första' } }, { id: 'two', type: 'paragraph', data: { text: 'Andra' } }] });
    fireEvent.click(screen.getAllByRole('button', { name: 'Flytta Text uppåt' })[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }));
    await waitFor(() => expect(back).toHaveBeenCalled());
    const payload = mock.invoke.mock.calls[0][1].body.payload;
    expect(payload).toMatchObject({ id: savedId, slug: 'befintlig', is_published: true, show_in_nav: false });
    expect(JSON.parse(payload.content).map((b: { data: { text: string } }) => b.data.text)).toEqual(['Andra', 'Första']);
  });
});
