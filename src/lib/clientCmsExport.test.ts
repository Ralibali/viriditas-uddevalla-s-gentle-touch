import { describe, expect, it } from 'vitest';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const runExport = (target: string) => execFileSync(process.execPath, [resolve('scripts/export-client-cms.mjs'), target], { stdio: 'pipe', timeout: 20000 });

describe('customer-neutral starter export', () => {
  it('exports only the allowed neutral files, checks hashes and compiles outside the customer repository', async () => {
    const target = await mkdtemp(join(tmpdir(), 'cms-starter-test-'));
    try {
      runExport(target);
      const manifest = JSON.parse(await readFile(join(target, 'manifest.json'), 'utf8'));
      expect(manifest.files).toHaveLength(13);
      expect(manifest.files.map((file: { path: string }) => file.path).sort()).toEqual([
        '.env.example', 'README.md', 'package.json', 'tsconfig.json', 'templates/client-cms/starter.ts',
        ...['README.md', 'client.ts', 'config.ts', 'index.ts', 'package.json', 'safety.ts', 'types.ts', 'validation.ts'].map(name => `packages/client-cms/${name}`),
      ].sort());
      for (const file of manifest.files) {
        const content = await readFile(join(target, file.path), 'utf8');
        expect(createHash('sha256').update(content).digest('hex')).toBe(file.sha256);
        expect(content).not.toMatch(/viriditas|uddevalla|bokadirekt|håman|\.supabase\.co|sb_secret_|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/i);
      }
      expect(await readFile(join(target, '.env.example'), 'utf8')).toMatch(/VITE_SUPABASE_URL=\s*\nVITE_SUPABASE_PUBLISHABLE_KEY=\s*$/);
      expect(await readdir(target)).not.toContain('public');
      expect(await readdir(target)).not.toContain('supabase');
      execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit', '-p', join(target, 'tsconfig.json')], { cwd: target, timeout: 20000, stdio: 'pipe' });
    } finally { await rm(target, { recursive: true, force: true }); }
  });
  it('refuses to merge into or overwrite an existing export directory', async () => {
    const target = await mkdtemp(join(tmpdir(), 'cms-starter-existing-'));
    try {
      await writeFile(join(target, 'keep.txt'), 'Keep this file');
      expect(() => runExport(target)).toThrow('tom');
      expect(await readFile(join(target, 'keep.txt'), 'utf8')).toBe('Keep this file');
    } finally { await rm(target, { recursive: true, force: true }); }
  });
});
