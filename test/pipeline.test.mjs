import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATE, NOTE, reel, crash, chat } from './fixture.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adda-test-'));
process.env.ADDA_ROOT = root;
for (const d of ['knowledge', 'feed', 'reviews', 'creators/teja/drafts']) fs.mkdirSync(path.join(root, d), { recursive: true });
fs.copyFileSync(new URL('../creators.json', import.meta.url), path.join(root, 'creators.json'));
fs.writeFileSync(path.join(root, 'knowledge/sliding-window.md'), NOTE);
fs.writeFileSync(path.join(root, 'knowledge/broken.md'), NOTE);
fs.writeFileSync(path.join(root, 'knowledge/broken.py'), 'assert 1 == 2');
fs.writeFileSync(path.join(root, 'creators/teja/memory.md'), '');
const { weekOf, weekDates, readJson, writeJson } = await import('../pipeline/lib.mjs');
const { validatePost, validateDraft } = await import('../pipeline/validate.mjs');
const { publish } = await import('../pipeline/publish.mjs');
const errs = p => validatePost(p, 'teja', DATE).join(' | ');

test('weeks run Wednesday to Tuesday', () => {
  assert.equal(weekOf('2026-12-23'), '2026-12-23');
  assert.equal(weekOf('2026-12-29'), '2026-12-23');
  assert.equal(weekOf('2026-12-30'), '2026-12-30');
  assert.equal(weekDates('2026-12-30')[6], '2027-01-05');
});
test('good posts of each kind pass', () => { for (const p of [reel(), crash, chat]) assert.equal(errs(p), ''); });
test('a claim needs a real fact', () => {
  assert.match(errs(reel({ claims: [{ text: 'x', fact: 'F99' }] })), /not in the note/);
  assert.match(errs(reel({ claims: [] })), /teaches nothing/);
  assert.match(errs(reel({ topic: '../secret' })), /no note/);
});
test('a note whose code fails blocks its posts', () => assert.match(errs(reel({ topic: 'broken' })), /note code fails/));
test('wordy scenes and uninvited guests are caught', () => {
  const p = reel(); p.scenes[0].text = 'word '.repeat(16);
  assert.match(errs(p), /more than 15 words/);
  assert.match(errs({ ...chat, with: [] }), /not in "with"/);
});
test('repeated hooks are caught', () => assert.ok(Object.keys(validateDraft({ posts: [reel(), reel({ id: `${DATE}-teja-2` })] }, 'teja', DATE)).length));
test('only passed posts are published, once, and remembered', () => {
  writeJson(path.join(root, `creators/teja/drafts/${DATE}.json`), { posts: [reel(), crash, chat] });
  writeJson(path.join(root, `reviews/${DATE}-teja.json`), { results: [
    { id: reel().id, verdict: 'pass', facts: 5, fun: 4 }, { id: crash.id, verdict: 'pass', facts: 4, fun: 5 }, { id: chat.id, verdict: 'reject', facts: 5, fun: 5 }] });
  assert.deepEqual(publish('teja', DATE).map(p => p.id), [reel().id]);
  assert.equal(publish('teja', DATE).length, 0);
  assert.deepEqual(readJson(path.join(root, `feed/${DATE}.json`)).posts[0].sources, ['https://example.com/b']);
  assert.match(fs.readFileSync(path.join(root, 'creators/teja/memory.md'), 'utf8'), /adding the same numbers/);
});
