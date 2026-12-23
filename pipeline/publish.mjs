import fs from 'node:fs';
import { at, readJson, writeJson, readNote, config } from './lib.mjs';
import { validateDraft } from './validate.mjs';

// The last gate is plain code: no agent can put a post in the feed by itself.
export function publish(creatorId, date) {
  const draft = readJson(at('creators', creatorId, 'drafts', date + '.json'));
  const review = readJson(at('reviews', `${date}-${creatorId}.json`));
  if (!draft || !Array.isArray(review?.results)) return [];
  const errors = validateDraft(draft, creatorId, date);
  if (errors._file) return [];
  const verdict = Object.fromEntries(review.results.map(r => [r.id, r]));
  const winners = draft.posts
    .filter(p => !errors[p.id] && verdict[p.id]?.verdict === 'pass' && verdict[p.id].facts === 5)
    .sort((a, b) => (verdict[b.id].fun || 0) - (verdict[a.id].fun || 0))
    .slice(0, config().postsPerDay)
    .map(p => {
      const note = readNote(p.topic);
      return { ...p, creator: creatorId, date, topicTitle: note.title,
        sources: [...new Set(p.claims.map(c => note.facts[c.fact].url).filter(Boolean))] };
    });
  const file = at('feed', date + '.json');
  const feed = readJson(file, { date, posts: [] });
  const already = new Set(feed.posts.map(p => p.id));
  const fresh = winners.filter(p => !already.has(p.id));
  if (!fresh.length) return [];
  feed.posts = mix([...feed.posts, ...fresh]);
  writeJson(file, feed);
  fs.appendFileSync(at('creators', creatorId, 'memory.md'),
    fresh.map(p => `- ${date} [${p.type}] ${p.topic}: "${p.hook}"${p.with?.length ? ` (with ${p.with.join(', ')})` : ''}\n`).join(''));
  return fresh;
}

// Everyone's first post, then second, then third, so one creator never runs back to back.
function mix(posts) {
  const byCreator = new Map();
  for (const p of posts) byCreator.set(p.creator, [...(byCreator.get(p.creator) || []), p]);
  const lists = [...byCreator.values()].map(l => l.sort((a, b) => a.id.localeCompare(b.id)));
  const out = [];
  for (let i = 0; lists.some(l => l[i]); i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}
