import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const ROOT = process.env.ADDA_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const at = (...p) => path.join(ROOT, ...p);
export const readJson = (p, fallback = null) => {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; }
};
export const writeJson = (p, data) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n');
};
export const config = () => readJson(at('creators.json'));

// Local dates. Weeks start on Wednesday.
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekOf = s => addDays(s, -((parse(s).getDay() + 4) % 7));
export const weekDates = w => Array.from({ length: 7 }, (_, i) => addDays(w, i));

export function readNote(slug) {
  if (!/^[a-z0-9-]+$/.test(slug || '')) return null;
  let text;
  try { text = fs.readFileSync(at('knowledge', slug + '.md'), 'utf8'); } catch { return null; }
  const facts = {};
  for (const m of text.matchAll(/^- (F\d+):\s*(.+)$/gm)) {
    const link = m[2].match(/\]\((https:\/\/[^)\s]+)\)/);
    facts[m[1]] = { text: m[2].replace(/\s*\[[^\]]*\]\([^)]*\)/g, '').trim(), url: link?.[1] || null };
  }
  return { title: text.match(/^title:\s*(.+)$/m)?.[1] || slug, verified: /^status:\s*verified\s*$/m.test(text), facts };
}

// Runs a note's own example code. It was written by an agent, so it gets an empty
// environment, a temporary folder and ten seconds. This is not a full sandbox.
const codeCache = new Map();
export function noteCodeError(slug) {
  if (codeCache.has(slug)) return codeCache.get(slug);
  const file = at('knowledge', slug + '.py');
  let error = null;
  if (fs.existsSync(file)) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'adda-'));
    const r = spawnSync('python3', ['-I', file], { cwd, env: { PATH: process.env.PATH }, timeout: 10000, encoding: 'utf8' });
    fs.rmSync(cwd, { recursive: true, force: true });
    if (r.error || r.status !== 0) error = (r.error?.message || r.stderr || 'failed').trim().split('\n').pop();
  }
  codeCache.set(slug, error);
  return error;
}

export const loadFeed = () => fs.readdirSync(at('feed')).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().reverse()
  .flatMap(f => readJson(at('feed', f), { posts: [] }).posts);
