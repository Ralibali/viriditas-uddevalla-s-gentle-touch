import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
// Explicit file list: never traverse/copy the existing app, its .env, CMS
// exports, migrations, public assets or integration client into another site.
const names = ['index.ts', 'types.ts', 'validation.ts', 'safety.ts', 'config.ts', 'client.ts', 'package.json', 'README.md'];
const entries = [
  ...names.map(name => [`packages/client-cms/${name}`, `packages/client-cms/${name}`]),
  ['templates/client-cms/starter.ts', 'templates/client-cms/starter.ts'],
  ['templates/client-cms/README.md', 'README.md'],
  ['templates/client-cms/.env.example', '.env.example'],
  ['templates/client-cms/package.json', 'package.json'],
  ['templates/client-cms/tsconfig.json', 'tsconfig.json'],
];
export async function exportClientCms(destination) {
  const target = resolve(destination);
  if ((await readdir(target).catch(error => { if (error.code === 'ENOENT') return []; throw error; })).length) throw new Error('Exportmappen måste vara tom. Inga filer skrevs över.');
  const files = await Promise.all(entries.map(async ([source, path]) => ({ path, content: await readFile(resolve(root, source), 'utf8') })));
  // Fail closed on old customer bindings or credential-looking material.
  const blocked = /viriditas|uddevalla|bokadirekt|håman|\.supabase\.co|sb_secret_|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|SUPABASE_SERVICE_ROLE_KEY/i;
  for (const file of files) if (blocked.test(file.content)) throw new Error(`Exporten innehåller en kundkoppling eller möjlig hemlighet i ${file.path}.`);
  await mkdir(target, { recursive: true });
  for (const { path, content } of files) {
    await mkdir(dirname(resolve(target, path)), { recursive: true });
    await writeFile(resolve(target, path), content, { flag: 'wx' });
  }
  const manifest = { format: 1, files: files.map(({ path, content }) => ({ path, sha256: createHash('sha256').update(content).digest('hex') })) };
  await writeFile(resolve(target, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return manifest;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const destination = process.argv[2] ?? 'artifacts/client-cms-starter';
  const manifest = await exportClientCms(destination);
  console.log(`Exporterade ${manifest.files.length} granskade CMS-filer till ${resolve(destination)}.`);
}
