const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('adda.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('adda.' + k, JSON.stringify(v)); } catch {} };
const feed = $('#feed'), people = $('#people');
let data, stage, playing, sound = false;
const liked = new Set(load('liked', [])), seen = load('seen', []);
const creator = id => data.creators.find(c => c.id === id);
const paint = (node, look) => { for (const k of ['bg', 'ink', 'accent']) node.style.setProperty('--' + k, look[k]); return node; };
const face = c => paint(el('span', { className: 'face', textContent: c.name.replace(/^The /, '')[0] }), c.look);

// ---------- voice: Kokoro recordings made when the site is built ----------
const audio = new Audio(); audio.preload = 'auto';
const clip = (p, i) => data.audio[p.id]?.[i]; // seconds, or nothing if there is no recording
function speak(p, i, by, done) {
  audio.onended = audio.onerror = audio.onplaying = null; audio.pause();
  if (!sound || !clip(p, i)) return done();
  audio.onplaying = () => { if (stage) stage.talking = by; };
  audio.onended = audio.onerror = () => { if (stage) stage.talking = null; done(); };
  audio.src = `./audio/${p.id}/${i}.mp3`; audio.play().catch(() => audio.onerror?.());
}
const hush = () => { audio.onended = audio.onerror = audio.onplaying = null; audio.pause(); if (stage) stage.talking = null; };

// A chat is acted out: both characters stand on stage while the lines appear.
function chatScenes(p) {
  const cast = [...new Set(p.thread.map(t => t.by))], w = 8 / cast.length, size = Math.min(2.3, w * 0.8);
  return p.thread.map(t => ({ by: t.by, dur: Math.min(9, 1.6 + t.text.split(' ').length * 0.32), objects: cast.map((id, i) => ({
    id, shape: 'hero', who: id, mood: id === t.by ? t.mood || 'happy' : 'flat', color: 'base', at: [-4 + w * (i + 0.5), -3.1, id === t.by ? 0.5 : 0], size: [size, size, size] })) }));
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
  const c = creator(p.creator), node = paint(el('article', { className: 'post' }), c.look);
  const chat = p.type === 'thread', scenes = chat ? chatScenes(p) : p.scenes, lines = [], bars = el('div', { className: 'bars' }, ...scenes.map(() => el('i')));
  const guests = (p.with || []).map(id => creator(id)?.name).filter(Boolean);
  const who = el('button', { className: 'who', onclick: () => profile(c) }, face(c), c.name + (guests.length ? ' with ' + guests.join(', ') : ''));
  const line = el('p', { className: 'line', textContent: p.hook });
  const like = el('button', { textContent: 'Like', ariaPressed: String(liked.has(p.id)), onclick: () => {
    liked.has(p.id) ? liked.delete(p.id) : liked.add(p.id); save('liked', [...liked]);
    like.ariaPressed = String(liked.has(p.id)); 
  } });
  const foot = el('div', { className: 'foot' }, el('p', {}, el('strong', { textContent: p.caption }), el('br'), el('small', { textContent: p.topicTitle })),
    el('div', {}, like, el('button', { textContent: 'Source', onclick: () => source(p) })));
  node.append(bars, who, line);
  if (chat) node.append(el('div', { className: 'chat' }, ...p.thread.map(t => {
    const w = creator(t.by), bubble = el('div', { className: t.by === p.creator ? 'me' : '' }, el('b', { textContent: w.name }), t.text);
    bubble.style.background = w.look.accent; bubble.style.color = readable(w.look.accent); lines.push(bubble); return bubble;
  })));
  node.append(el('button', { className: 'tap', ariaLabel: 'Next scene', onclick: () => player.next(true) }));
  if (p.type === 'quiz') foot.classList.add('secret'); // the caption would give the answer away
  node.append(foot);

  let i = -1, timer, clock, run = 0;
  const player = {
    post: p,
    replay() { if (node.querySelector('.ask')) return; i = Math.max(-1, i - 1); player.next(); },
    start() { try { stage?.mount(node, c.look); } catch (e) { console.warn(e); stage = null; } i = -1; player.next(); player.began = Date.now(); },
    stop() {
      run++; clearTimeout(timer); clearInterval(clock); hush(); stage?.unmount();
      if (!seen.includes(p.id) && Date.now() - player.began > 2500) { seen.push(p.id); save('seen', seen.slice(-800)); }
    },
    next(tapped) {
      clearTimeout(timer); clearInterval(clock); const mine = ++run;
      if (p.type === 'quiz' && i === scenes.length - 1) { if (!node.querySelector('.ask')) question(); return; }
      if (chat && !tapped && i === scenes.length - 1) return; // a finished chat stays readable
      i = (i + 1) % scenes.length; const s = scenes[i], start = performance.now();
      if (!chat) line.textContent = s.text || (i === 0 ? p.hook : ''); lines.forEach((b, n) => b.hidden = n > i); { const box = lines[i]?.parentElement; if (box) box.scrollTop = box.scrollHeight; }
      hush(); stage?.show(s);
      [...bars.children].forEach((b, n) => b.style.setProperty('--p', n < i ? 1 : 0));
      const auto = p.type !== 'swipe', secs = Math.max(s.dur, sound && clip(p, i) ? clip(p, i) + 0.3 : 0);
      clock = setInterval(() => bars.children[i].style.setProperty('--p', auto ? Math.min(1, (performance.now() - start) / (secs * 1000)) : 1), 60);
      let waiting = 2; const go = () => { if (mine === run && --waiting === 0 && auto) player.next(); };
      timer = setTimeout(go, secs * 1000); speak(p, i, s.by || c.id, go);
    }
  };
  function question() { line.textContent = ''; foot.before(ask(p.quiz, () => { foot.classList.remove('secret'); })); node.querySelector('.tap').remove(); }
  node.player = player; return node;
}
const readable = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#111' : '#fff'; };

function source(p) {
  $('#sheet-body').replaceChildren(el('h2', { textContent: p.lesson }), el('ul', {}, ...p.claims.map(x => el('li', { textContent: x.text }))),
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
  try { stage?.mount(poster, c.look); stage?.show({ objects: [{ id: 'me', shape: 'hero', who: c.id, mood: 'happy', color: 'base', at: [0, 0, 0], size: [8, 8, 8] }] }); } catch (e) { console.warn(e); }
}
function tab(name) {
  people.hidden = name !== 'people'; feed.style.visibility = name === 'feed' ? '' : 'hidden';
  for (const t of ['feed', 'people']) name === t ? $('#tab-' + t).setAttribute('aria-current', 'page') : $('#tab-' + t).removeAttribute('aria-current');
  if (name === 'people') { playing?.stop(); playing = null; watch.disconnect(); }
  else for (const n of feed.children) watch.observe(n);
}
$('#tab-feed').onclick = home;
$('#tab-people').onclick = () => { cast(); tab('people'); };
$('#sound').onclick = e => { sound = !sound; e.currentTarget.ariaPressed = String(sound); e.currentTarget.textContent = sound ? 'Sound on' : 'Sound off'; if (!sound) hush(); else playing?.replay(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

try { stage = new (await import('./stage.js')).Stage(); } catch (e) { console.warn('No 3D here, showing text only.', e); }
window.adda = { get stage() { return stage; } };
data = await (await fetch('./data/feed.json', { cache: 'no-cache' })).json();
cast(); home();
