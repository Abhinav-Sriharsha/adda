import { config, readNote, noteCodeError, loadFeed } from './lib.mjs';

const words = s => String(s || '').trim().split(/\s+/).filter(Boolean);
const norm = s => new Set(words(s).map(w => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(w => w.length > 2));
export function similar(a, b) {
  const x = norm(a), y = norm(b);
  if (!x.size || !y.size) return 0;
  let same = 0; for (const w of x) if (y.has(w)) same++;
  return same / (x.size + y.size - same);
}
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const triple = (v, lo, hi) => Array.isArray(v) && v.length === 3 && v.every(n => num(n, lo, hi));

function checkQuestion(q, name, bad) {
  if (!q?.q || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) return bad(`${name} needs a question and 2 to 4 options`);
  if (!Number.isInteger(q.answer) || !q.options[q.answer]) bad(`${name}.answer must be the index of an option`);
  if (!q.why) bad(`${name}.why is missing`);
}

const short = (v, max) => typeof v === 'string' && v.length <= max;
const people = () => config().creators.map(c => c.id);
function checkShape(o, bad) {
  const rows = max => Array.isArray(o.rows) && o.rows.length <= 6 && o.rows.every(r => Array.isArray(r) && r.length >= 1 && r.length <= 2 && r.every(x => short(x, max)));
  if (o.title !== undefined && !short(o.title, 18)) bad('title is over 18 characters');
  switch (o.shape) {
    case 'box': case 'ball': case 'disk': case 'slab': case 'bar': return;
    case 'hero':
      if (!people().includes(o.who)) bad(`has an unknown "who": ${o.who}`);
      if (o.mood && !['flat', 'happy', 'smug', 'shock', 'sad', 'angry'].includes(o.mood)) bad(`has an unknown mood: ${o.mood}`);
      return;
    case 'code':
      if (!Array.isArray(o.lines) || !o.lines.length || o.lines.length > 10 || !o.lines.every(l => short(l, 34))) bad('needs 1 to 10 code lines of up to 34 characters');
      else if (o.hot && !(Array.isArray(o.hot) && o.hot.every(i => Number.isInteger(i) && i >= 0 && i < o.lines.length))) bad('has "hot" line numbers that do not exist');
      return;
    case 'bill': case 'phone':
      if (!rows(18)) bad('needs up to 6 rows of [name, value], each up to 18 characters');
      if (o.total !== undefined && !short(o.total, 18)) bad('total is over 18 characters');
      return;
    case 'number':
      if (!num(o.value, -1e12, 1e12)) bad('needs a number in "value"');
      if (!short(o.prefix ?? '', 4) || !short(o.suffix ?? '', 6)) bad('has a prefix or suffix that is too long');
      return;
    default: bad(`has an unknown shape: ${o.shape}`);
  }
}

function checkScene(s, i, bad) {
  const n = `scene ${i + 1}`;
  if (words(s.text).length > 15) bad(`${n}: more than 15 words on screen`);
  if (words(s.say).length > 40) bad(`${n}: voice line over 40 words`);
  if (s.pause !== undefined && !num(s.pause, 0, 1.5)) bad(`${n}: pause must be 0 to 1.5`);
  if (!num(s.dur, 1, 9)) bad(`${n}: dur must be 1 to 9`);
  if (s.cam && ((s.cam.zoom !== undefined && !num(s.cam.zoom, 0.6, 2.5)) || (s.cam.tilt !== undefined && !num(s.cam.tilt, -40, 40)) ||
    (s.cam.x !== undefined && !num(s.cam.x, -6, 6)) || (s.cam.y !== undefined && !num(s.cam.y, -12, 12)))) bad(`${n}: camera out of range`);
  const objects = s.objects || [], links = s.links || [], ids = new Set();
  if (objects.length > 24 || links.length > 24) bad(`${n}: more than 24 objects or links`);
  for (const o of objects) {
    if (!o.id || ids.has(o.id)) bad(`${n}: object ids must exist and be unique`);
    ids.add(o.id);
    if (o.fx !== undefined && !['shake', 'pulse', 'spin', 'float', 'collapse'].includes(o.fx)) bad(`${n}: ${o.id} has an unknown fx: ${o.fx}`);
    checkShape(o, m => bad(`${n}: ${o.id} ${m}`));
    if (!['base', 'accent', 'good', 'bad', 'dim'].includes(o.color)) bad(`${n}: unknown color ${o.color}`);
    if (!triple(o.at, -14, 14)) bad(`${n}: ${o.id} needs "at" as three numbers`);
    if (!triple(o.size, 0.02, 14)) bad(`${n}: ${o.id} needs "size" as three positive numbers`);
    if (String(o.label ?? '').length > 14) bad(`${n}: label "${o.label}" is over 14 characters`);
  }
  for (const l of links) {
    if (!ids.has(l.from) || !ids.has(l.to)) bad(`${n}: link to a missing object`);
    if (l.state && !['ok', 'slow', 'dead'].includes(l.state)) bad(`${n}: unknown link state`);
  }
}

export function validatePost(post, creatorId, date, recentHooks = []) {
  const errors = [], bad = m => errors.push(m);
  if (!post || typeof post !== 'object') return ['not an object'];
  const people = new Set(config().creators.map(c => c.id));
  if (!new RegExp(`^${date}-${creatorId}-[1-9]$`).test(post.id || '')) bad(`id must look like ${date}-${creatorId}-1`);
  if (!['reel', 'swipe', 'quiz', 'thread'].includes(post.type)) bad(`unknown type ${post.type}`);
  for (const k of ['lesson', 'hook', 'caption']) if (!post[k]) bad(`${k} is missing`);
  if (words(post.hook).length > 8) bad('hook is over 8 words');
  if (JSON.stringify(post).includes('\u2014')) bad('uses an em dash');

  const note = readNote(post.topic);
  if (!note) bad(`no note for topic ${post.topic}`);
  else {
    if (!note.verified) bad(`note ${post.topic} is not verified`);
    const err = noteCodeError(post.topic);
    if (err) bad(`note code fails: ${err}`);
  }
  if (!Array.isArray(post.claims) || !post.claims.length) bad('no claims, so it teaches nothing');
  else for (const c of post.claims) {
    if (!c.text) bad('a claim has no text');
    if (note && !Object.hasOwn(note.facts, c.fact)) bad(`fact ${c.fact} is not in the note`);
  }

  const guests = post.with || [];
  for (const w of guests) if (!people.has(w)) bad(`unknown guest ${w}`);
  if (post.type === 'thread') {
    if (!Array.isArray(post.thread) || post.thread.length < 3 || post.thread.length > 8) bad('thread needs 3 to 8 lines');
    else for (const t of post.thread) {
      if (t.by !== creatorId && !guests.includes(t.by)) bad(`${t.by} speaks but is not in "with"`);
      if (!t.text) bad('a thread line is empty');
    }
  } else {
    const [lo, hi] = { reel: [4, 14], swipe: [3, 7], quiz: [1, 6] }[post.type] || [1, 8];
    if (!Array.isArray(post.scenes) || post.scenes.length < lo || post.scenes.length > hi) bad(`${post.type} needs ${lo} to ${hi} scenes`);
    else post.scenes.forEach((s, i) => checkScene(s, i, bad));
  }
  if (post.type === 'quiz') checkQuestion(post.quiz, 'quiz', bad);
  checkQuestion(post.recall, 'recall', bad);
  const twin = recentHooks.find(h => similar(h, post.hook) > 0.6);
  if (twin) bad(`hook is too close to "${twin}"`);
  return errors;
}

export function validateDraft(draft, creatorId, date) {
  if (!Array.isArray(draft?.posts)) return { _file: ['needs a "posts" list'] };
  const hooks = loadFeed().filter(p => !p.id.startsWith(date)).slice(0, 50).map(p => p.hook);
  const out = {}, seen = new Set();
  draft.posts.forEach((p, i) => {
    const e = validatePost(p, creatorId, date, hooks);
    if (seen.has(p?.id)) e.push('repeated id');
    seen.add(p?.id); if (p?.hook) hooks.push(p.hook);
    if (e.length) out[p?.id && !out[p.id] ? p.id : `post ${i + 1}`] = e;
  });
  return out;
}
