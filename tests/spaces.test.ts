// Jira spaces of any name and key, and the words for what they hold (#59).
import { test } from 'node:test';
import assert from 'node:assert';
import { spacesOf, spaceName, nounsOf, capital, tOf } from '../src/lib/spaces';

test('the allowlist: a key, or a key with a name of the owner\'s; nothing else', () => {
  assert.deepStrictEqual(spacesOf({ projects: ['acme', { key: 'OPS', name: '  Operations ' }, 'ACME', 'not a key', 12, { name: 'no key' }] }),
    [{ key: 'ACME', name: '' }, { key: 'OPS', name: 'Operations' }]);
  assert.deepStrictEqual(spacesOf({}), []);
});

test('a space is shown by the owner\'s name in the page\'s language, else by Jira\'s', () => {
  const spaces = spacesOf({ projects: [{ key: 'OPS', name: 'Operations' }, 'ACME'] });
  const ar = (s: string) => ({ Operations: 'العمليات' } as Record<string, string>)[s] || s;
  assert.strictEqual(spaceName('OPS', 'Ops team', spaces, ar), 'العمليات');
  assert.strictEqual(spaceName('ACME', 'Acme support', spaces, ar), 'Acme support');
  assert.strictEqual(spaceName('NEW', '', spaces), '');
});

test('the words: Jira\'s by default, the owner\'s when set, through the core\'s t() when it has one', () => {
  assert.deepStrictEqual(nounsOf({}), { item: 'workitem', items: 'workitems' });
  assert.deepStrictEqual(nounsOf({ labels: { item: 'ticket', items: 'tickets' } }), { item: 'ticket', items: 'tickets' });
  assert.strictEqual(capital('tickets'), 'Tickets');
  assert.strictEqual(tOf({})('x'), 'x', 'an older core: the text as written');
  assert.strictEqual(tOf({ t: (s: string) => `[${s}]` })('x'), '[x]');
});

test('the catalogs: English is what the sources say, Arabic covers it with the same {names}, and the manifest ships it', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const root = path.join(__dirname, '..', '..');
  const en: string[] = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'en.json'), 'utf8'));
  const ar: Record<string, string> = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'ar.json'), 'utf8'));
  const names = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join();
  for (const k of en) {
    assert.ok(typeof ar[k] === 'string' && ar[k].trim(), `ar: "${k}"`);
    assert.strictEqual(names(ar[k]), names(k), `ar keeps the {names} of "${k}"`);
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.deepStrictEqual(pkg.workspacePlugin.translations, { ar: 'i18n/ar.json' });
  assert.ok(pkg.files.includes('i18n'));
});
