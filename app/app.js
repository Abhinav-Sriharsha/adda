import { makeHud, CAMERA } from './worlds.js';
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('adda.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('adda.' + k, JSON.stringify(v)); } catch {} };
const feed = $('#feed'), people = $('#people');
let data, stage, playing, sound = false, pace = load('pace', 1);
const liked = new Set(load('liked', [])), seen = load('seen', []);
const creator = id => data.creators.find(c => c.id === id);
const paint = (node, look) => { for (const k of ['bg', 'ink', 'accent']) node.style.setProperty('--' + k, look[k]); return node; };
const face = c => paint(el('span', { className: 'face', textContent: c.name.replace(/^The /, '')[0] }), c.look);

// ---------- one continuous voice track per post ----------
const audio = new Audio(); audio.preload = 'auto';
const hush = () => { audio.pause(); if (stage) stage.talking = null; };

// A chat is filmed: the camera cuts to whoever is talking, on their own color.
function chatScenes(p) {
  const cast = [...new Set(p.thread.map(t => t.by))];
  return p.thread.map((t, k) => ({ by: t.by, say: t.text, dur: 1.2 + t.text.split(' ').length * 0.3, cam: { x: 0, y: 0.1, zoom: k % 3 === 2 ? 1.25 : 1 },
    objects: cast.map((id, i) => { const on = id === t.by, side = i % 2 ? 1 : -1;
      return { id, shape: 'hero', who: id, mood: on ? t.mood || 'happy' : 'flat', color: 'base', at: on ? [side * 0.5, -0.2, 1] : [side * 3, -1.3, -2.5], size: on ? [5.4, 5.4, 5.4] : [3, 3, 3] }; }) }));
}

// Captions: a few words at a time, the spoken one lit up. Timing follows word length and pauses.
function captions(text, secs, heard) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean), groups = []; let g = [];
  const weigh = w => Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length) + (/[.?!]$/.test(w) ? 5 : /[,:;]$/.test(w) ? 2.5 : 0) + (/^\d/.test(w) ? 3 : 0);
  const total = words.reduce((n, w) => n + weigh(w), 0); let at = 0;
  const real = heard?.length === words.length ? heard : null;
  for (const [k, w] of words.entries()) {
    const start = real ? real[k] : at / total * secs; at += weigh(w); g.push({ w, start, end: real ? real[k + 1] ?? secs : at / total * secs });
    if (g.length === 5 || /[.?!,:;]$/.test(w) || g.map(x => x.w).join(' ').length > 22) { groups.push(g); g = []; }
  }
  if (g.length) groups.push(g); return groups;
}

// ---------- questions ----------
function ask(q, onAnswer) {
  const box = el('div', { className: 'ask' }, el('h2', { textContent: q.q }));
  q.options.forEach((o, i) => box.append(el('button', { textContent: o, onclick: e => {
    const all = [...box.querySelectorAll('button')];
    all.forEach(b => b.disabled = true); all[q.answer].classList.add('right');
    if (i !== q.answer) e.currentTarget.classList.add('wrong');
    box.append(el('p', { textContent: q.why, role: 'status' })); onAnswer(i === q.answer);
  } })));
  return box;
}

// ---------- posts ----------
function postView(p) {
  const c = creator(p.creator), node = paint(el('article', { className: 'post' }), c.look), chat = p.type === 'thread';
  const scenes = chat ? chatScenes(p) : p.scenes, track = data.audio[p.id];
  const spoken = s => String(s.say || s.text || '').split(/\s+/).length * 0.31;
  const secs = track?.secs || scenes.map(s => Math.max(1.4, spoken(s) + 0.3)), said = track?.said || scenes.map(spoken);
  const starts = secs.map((_, i) => secs.slice(0, i).reduce((x, y) => x + y, 0)), total = secs.reduce((x, y) => x + y, 0);
  const subs = scenes.map((s, i) => captions(s.say || s.text, said[i] || secs[i] * 0.9, track?.words?.[i]));
  // Cold open: only the creator and the hook, then the scene bursts in around them
  const lead = scenes[0].objects?.find(o => o.shape === 'hero' && o.who === p.creator);
  const opener = { cam: { x: 0, y: 0 }, objects: [{ id: lead?.id || 'opener', shape: 'hero', who: p.creator, mood: lead?.mood || 'smug', color: 'base', at: [0, -1.5, 0], size: [5.8, 5.8, 5.8] }] };
  node.dataset.by = c.id; node.classList.toggle('duo', chat);
  const openFor = chat ? 0 : Math.min(3, secs[0] * 0.6), hookFor = Math.min(3.6, secs[0]);
  // Long scenes get a cut to the speaker's face and back
  const close = scenes.map((s, k) => !chat && secs[k] - (k ? 0 : openFor) > 6 && s.objects?.some(o => o.shape === 'hero' && o.who === (s.by || p.creator)));
  const guests = (p.with || []).map(id => creator(id)?.name).filter(Boolean);
  const who = el('button', { className: 'who', onclick: () => profile(c) }, face(c), c.name + (guests.length ? ' with ' + guests.join(', ') : ''));
  const hook = el('p', { className: 'line', textContent: p.hook }), cap = el('p', { className: 'cap' }), bar = el('div', { className: 'bar' }, el('i'));
  const like = el('button', { textContent: 'Like', ariaPressed: String(liked.has(p.id)), onclick: () => toggle() });
  const toggle = on => { on || !liked.has(p.id) ? liked.add(p.id) : liked.delete(p.id); save('liked', [...liked]); like.ariaPressed = String(liked.has(p.id)); };
  const tap = el('button', { className: 'tap', ariaLabel: 'Pause or play', onclick: () => {
    if (Date.now() - lastTap < 280) { lastTap = 0; toggle(true); heart.classList.remove('go'); void heart.offsetWidth; heart.classList.add('go'); player.pause(false); }
    else { lastTap = Date.now(); player.pause(!paused); }
  } });
  const heart = el('div', { className: 'heart', ariaHidden: 'true' }), held = el('div', { className: 'held', ariaHidden: 'true', hidden: true });
  const foot = el('div', { className: 'foot' }, el('p', {}, el('strong', { textContent: p.topicTitle }), p.type === 'quiz' ? null : el('span', { className: 'about', textContent: p.caption })), el('div', {}, like, el('button', { textContent: 'Source', onclick: () => source(p) })));
  node.append(who, hook, cap, tap, heart, held, foot, bar);

  let i = -1, group = '', t = 0, last = 0, frame = 0, paused = false, lastTap = 0, asked = false, voiced = false, near = false;
  const player = {
    post: p,
    start() {
      try { stage?.mount(node, c.look, c.id); setHud(c.id); } catch (e) { console.warn(e); stage = null; }
      i = -1; t = 0; group = ''; paused = false; asked = false; held.hidden = true; node.querySelector('.ask')?.remove(); tap.hidden = hook.hidden = false; player.began = Date.now();
      player.voice(); last = performance.now(); cancelAnimationFrame(frame); frame = requestAnimationFrame(loop);
    },
    stop() {
      cancelAnimationFrame(frame); hush(); stage?.unmount();
      if (!seen.includes(p.id) && Date.now() - player.began > 2500) { seen.push(p.id); save('seen', seen.slice(-800)); }
    },
    pause(on) { if (asked) return; paused = on; held.hidden = !on; if (on) audio.pause(); else player.voice(); last = performance.now(); },
    voice() { // joins the video wherever it is
      voiced = false; audio.pause(); if (!sound || !track || paused || asked) return;
      const src = new URL(`./audio/${p.id}/voice.mp3`, location.href).href;
      if (audio.src !== src) audio.src = src;
      audio.onerror = () => { voiced = false; };
      if (Math.abs(audio.currentTime - t) > 0.25) audio.currentTime = t;
      audio.playbackRate = pace; audio.preservesPitch = true;
      audio.play().then(() => { voiced = !audio.paused; }).catch(() => { voiced = false; });
    },
    seek(x) { t = x; if (voiced) audio.currentTime = x; draw(); }
  };
  let hud = null, hudOf = '';
  function setHud(id) { if (hudOf === id && node.querySelector('.hud')) return; node.querySelector('.hud')?.remove(); hudOf = id; node.dataset.by = id; hud = makeHud(id, node, p); }
  function loop(ms) {
    frame = requestAnimationFrame(loop); const dt = Math.min(0.1, (ms - last) / 1000); last = ms;
    if (paused || asked) return;
    // The voice is the clock when it plays, so picture and sound cannot drift apart
    t = voiced && !audio.ended ? audio.currentTime : t + dt * pace;
    if (t >= total - 0.03) {
      if (p.type === 'quiz') return question();
      t = 0; i = -1; if (sound && track) player.voice();
    }
    draw();
  }
  function draw() {
    let n = scenes.length - 1; while (n > 0 && t < starts[n]) n--;
    const shot = n === 0 && t < openFor ? 'open' : 'scene ' + n;
    if (shot !== i) {
      const first = i === -1; i = shot; near = false; stage?.show(shot === 'open' ? opener : scenes[n], first);
      const by = creator(scenes[n].by || p.creator); if (chat) { paint(node, by.look); stage?.relight(by.look, by.id); setHud(by.id); }
    }
    hook.classList.toggle('off', t > hookFor);
    const x = t - starts[n]; if (stage) { stage.talking = x < said[n] ? scenes[n].by || p.creator : null; stage.along = x / secs[n]; }
    if (close[n] && shot !== 'open') {
      const film = CAMERA[scenes[n].by || p.creator], from = n ? 0 : openFor, q = (x - from) / (secs[n] - from), want = q > film.face[0] && q < film.face[1];
      if (want !== near) { near = want; stage?.focus(want ? scenes[n].by || p.creator : null); }
    }
    const gi = Math.max(0, subs[n].findLastIndex(g => x >= g[0].start)), g = subs[n][gi], key = n + ':' + gi;
    if (g && key !== group) { group = key; cap.replaceChildren(...g.map(w => el('span', { textContent: w.w }))); }
    if (g) [...cap.children].forEach((e, k) => { e.classList.toggle('on', x >= g[k].start && x < g[k].end); e.classList.toggle('in', x >= g[k].start - 0.05); });
    hud?.(t, total, n); bar.firstChild.style.transform = `scaleX(${Math.min(1, t / total)})`;
  }
  function question() {
    asked = true; hush(); cap.replaceChildren(); tap.hidden = hook.hidden = true;
    foot.before(ask(p.quiz, () => { node.querySelector('.ask').append(el('p', { className: 'gist', textContent: p.caption }), el('button', { textContent: 'Watch again', onclick: () => player.start() })); }));
  }
  node.player = player; return node;
}
const readable = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#111' : '#fff'; };

function source(p) {
  $('#sheet-body').replaceChildren(el('h2', { textContent: p.caption }), el('p', { textContent: p.lesson }), el('ul', {}, ...p.claims.map(x => el('li', { textContent: x.text }))),
    ...p.sources.filter(u => u.startsWith('https://')).map(u => el('p', {}, el('a', { href: u, target: '_blank', rel: 'noopener', textContent: u }))));
  $('#sheet').showModal();
}
const plain = (look, ...kids) => paint(el('article', { className: 'post plain' }, ...kids), look);
const look = { bg: '#111111', ink: '#ffffff', accent: '#ff5a36' };

function recallView(p) {
  const c = creator(p.creator), n = plain(c.look, el('p', {}, el('strong', { textContent: `You saw this from ${c.name}. Do you still have it?` })));
  n.append(ask(p.recall, () => { save('recalled', [...load('recalled', []), p.id].slice(-400)); })); return n;
}

function build(posts, ending) {
  playing?.stop(); playing = null; watch.disconnect(); const out = [];
  const done = new Set(load('recalled', [])), old = data.posts.filter(p => seen.includes(p.id) && !done.has(p.id) && p.date < data.posts[0]?.date);
  posts.forEach((p, i) => { out.push(postView(p)); if (ending && (i + 1) % data.recallEvery === 0 && old.length) out.push(recallView(old.splice(Math.floor(Math.random() * old.length), 1)[0])); });
  if (ending) out.push(ending);
  feed.replaceChildren(...out); feed.scrollTop = 0; out.forEach(n => watch.observe(n)); tab('feed');
}
const watch = new IntersectionObserver(list => { for (const e of list) {
  const p = e.target.player;
  if (e.isIntersecting && p !== playing) { playing?.stop(); playing = p || null; p?.start(); }
} }, { root: feed, threshold: 0.6 });

function home() {
  if (!data.posts.length) return build([], plain(look, el('h1', { textContent: 'The crew is getting ready' }),
    el('p', { textContent: 'Nobody has posted yet. Peddayana is still picking the topics.' }),
    el('button', { textContent: 'Meet the creators', onclick: () => tab('people') })));
  const day = data.posts[0].date, today = data.posts.filter(p => p.date === day);
  build(today, plain(look, el('h1', { textContent: 'That is everyone for today' }), el('p', { textContent: 'New posts tomorrow. Older ones are on each creator\'s page.' }),
    el('button', { textContent: 'Visit the creators', onclick: () => tab('people') })));
}

// ---------- creators ----------
function cast() {
  if (!playing) stage?.unmount();
  people.replaceChildren(...data.creators.map(c => { const n = data.posts.filter(p => p.creator === c.id).length;
    return paint(el('button', { className: 'card', onclick: () => profile(c) }, face(c), el('b', { textContent: c.name }), el('span', { textContent: `${c.beat}. ${n || data.active.includes(c.id) ? `${n} ${n === 1 ? 'post' : 'posts'}` : 'Joining soon'}` })), c.look); }));
}
function profile(c) {
  const posts = data.posts.filter(p => p.creator === c.id || p.with?.includes(c.id));
  const poster = paint(el('div', { className: 'poster' }), c.look);
  people.replaceChildren(poster, paint(el('header', { className: 'profile' }, el('button', { textContent: 'All creators', onclick: cast }), el('h1', { textContent: c.name }),
    el('p', { textContent: posts.length ? c.beat : `${c.beat}. Nothing posted yet.` })), c.look),
    ...posts.map((p, i) => paint(el('button', { className: 'card', onclick: () => build(posts.slice(i)) }, el('b', { textContent: p.hook }), el('span', { textContent: `${p.topicTitle}, ${p.date}` })), creator(p.creator).look)));
  tab('people'); people.scrollTop = 0;
  try { stage?.mount(poster, c.look, c.id); stage?.show({ objects: [{ id: 'me', shape: 'hero', who: c.id, mood: 'happy', color: 'base', at: [0, 0, 0], size: [8, 8, 8] }] }); } catch (e) { console.warn(e); }
}
function tab(name) {
  people.hidden = name !== 'people'; feed.style.visibility = name === 'feed' ? '' : 'hidden';
  for (const t of ['feed', 'people']) name === t ? $('#tab-' + t).setAttribute('aria-current', 'page') : $('#tab-' + t).removeAttribute('aria-current');
  if (name === 'people') { playing?.stop(); playing = null; watch.disconnect(); }
  else for (const n of feed.children) watch.observe(n);
}
$('#tab-feed').onclick = home;
$('#tab-people').onclick = () => { cast(); tab('people'); };
const PACES = [1, 0.8, 1.25];
$('#pace').onclick = e => { pace = PACES[(PACES.indexOf(pace) + 1) % 3]; save('pace', pace); audio.playbackRate = pace; showPace(); };
const showPace = () => { $('#pace').textContent = `Speed ${pace}x`; }; showPace();
$('#sound').onclick = e => { sound = !sound; e.currentTarget.ariaPressed = String(sound); e.currentTarget.textContent = sound ? 'Sound on' : 'Sound off'; if (!sound) hush(); else playing?.voice(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else playing?.voice(); });

try { stage = new (await import('./stage.js')).Stage(); } catch (e) { console.warn('No 3D here, showing text only.', e); }
window.adda = { get stage() { return stage; }, get playing() { return playing; }, get audio() { return audio; } };
data = await (await fetch('./data/feed.json', { cache: 'no-cache' })).json();
cast(); home();
