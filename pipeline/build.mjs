import fs from 'node:fs';
import { at, config, loadFeed, readJson, writeJson } from './lib.mjs';

// Makes dist/, a plain static site: app + posts + recordings.
fs.rmSync(at('dist'), { recursive: true, force: true });
fs.cpSync(at('app'), at('dist'), { recursive: true });
fs.mkdirSync(at('dist/three'), { recursive: true });
for (const f of ['three.module.js', 'three.core.js']) fs.copyFileSync(at('node_modules/three/build', f), at('dist/three', f));
const posts = loadFeed(), known = readJson(at('audio/index.json'), {}), audio = {};
for (const p of posts) if (known[p.id]?.said && fs.existsSync(at('audio', p.id))) {
  fs.cpSync(at('audio', p.id), at('dist/audio', p.id), { recursive: true }); audio[p.id] = { secs: known[p.id].secs, said: known[p.id].said, words: known[p.id].words };
}
const { creators, active, recallEvery } = config();
writeJson(at('dist/data/feed.json'), { creators, active, recallEvery, posts, audio });
fs.writeFileSync(at('dist/.nojekyll'), '');
console.log(`Built ${posts.length} posts, ${Object.keys(audio).length} with voice`);
