import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { ROOT, at, config, readJson, writeJson, iso, weekOf, weekDates, readNote, noteCodeError } from './lib.mjs';
import { validateDraft } from './validate.mjs';
import { publish } from './publish.mjs';

const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
const today = typeof flag('date') === 'string' ? flag('date') : iso(new Date());
if (!/^\d{4}-\d\d-\d\d$/.test(today)) { console.error('Use --date YYYY-MM-DD'); process.exit(1); }
const week = weekOf(today), dry = !!flag('dry'), sync = !!flag('sync');
const log = (...m) => console.log(new Date().toTimeString().slice(0, 5), ...m);
const abs = (...p) => '/' + at(...p);            // Claude Code writes absolute rule paths as //path
const git = (...a) => spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' });

// One agent, one fresh session. Nobody gets a shell, and each can write only its own files.
function agent(name, dir, prompt, { write, web = false, hide = [] }) {
  const allow = ['Read', 'Glob', 'Grep', ...write.map(w => `Edit(${w})`), ...(web ? ['WebSearch', 'WebFetch'] : [])];
  const deny = ['Bash', 'Task', ...(web ? [] : ['WebSearch', 'WebFetch']), ...hide.map(h => `Read(${h})`)];
  log(`${name} starts`);
  if (dry) { console.log('  can write:', write.join(', '), '\n  told:', prompt.replace(/\s+/g, ' ')); return true; }
  const cmd = ['-p', prompt, '--add-dir', ROOT, '--no-session-persistence', '--allowedTools', allow.join(','), '--disallowedTools', deny.join(',')];
  if (process.env.ADDA_MODEL) cmd.push('--model', process.env.ADDA_MODEL);
  const r = spawnSync('claude', cmd, { cwd: at(dir), encoding: 'utf8', timeout: 45 * 60000, maxBuffer: 2 ** 26 });
  const ok = !r.error && r.status === 0;
  log(`${name} ${ok ? 'done' : 'FAILED'}`);
  const said = (r.error?.message || r.stdout || r.stderr || '').trim();
  if (said) console.log('  ' + said.slice(0, 600).replace(/\n/g, '\n  '));
  return ok;
}
const peddayana = (p, write, web) => agent('Peddayana', 'crew/peddayana', p, { write, web });
const chamcha = (p, write) => agent('Chamcha', 'crew/chamcha', p, { write, web: true });
const stop = m => { if (dry) return; log(m); process.exit(1); };

function planWeek() {
  const w = `week/${week}`, topicsFile = at(w, 'topics.json'), planFile = at(w, 'plan.json');
  fs.mkdirSync(at(w), { recursive: true });
  if (!readJson(topicsFile)) peddayana(`Do job 1 for the week of ${week}. Pick ${config().topicsPerWeek} topics. The project root is ${ROOT}.`,
    [abs('topics/**'), abs(w, 'topics.json')], true);
  const slugs = (readJson(topicsFile)?.topics || []).filter(s => /^[a-z0-9-]+$/.test(s));
  if (!slugs.length) stop('Peddayana gave no topics.');
  for (const s of dry && !slugs.length ? ['<topic>'] : slugs) if (!readNote(s)?.verified)
    chamcha(`Do job 1 for this topic: ${s}. The project root is ${ROOT}.`, [abs('knowledge', s + '.md'), abs('knowledge', s + '.py')]);
  const ready = slugs.filter(s => {
    const n = readNote(s), err = n && noteCodeError(s);
    if (err) log(`${s}: its code fails (${err}), so it is held back`);
    return n?.verified && !err;
  });
  log(`${ready.length} of ${slugs.length} topics verified`);
  if (!ready.length) stop('No verified topics, so there is nothing to plan.');
  const plan = readJson(planFile);
  if (plan?.approved) return log('This week is already approved.');
  if (!plan) agent('Omkar Annayya', 'crew/omkar-annayya',
    `Script the week of ${week}. Dates: ${weekDates(week).filter(d => d >= today).join(', ')}. Creators: ${config().active.join(', ')}.
     Verified topics: ${ready.join(', ')}. The project root is ${ROOT}.`, { write: [abs(w, 'plan.json')] });
  peddayana(`Do job 2 for the week of ${week}. The project root is ${ROOT}.`, [abs(w, 'plan.json')]);
  if (!readJson(planFile)?.approved) stop('Peddayana did not approve the plan. His reasons are in headNote.');
  if (!dry) log('The week is approved.');
}

function runCreator(c) {
  const draftPath = `creators/${c.id}/drafts/${today}.json`, reviewPath = `reviews/${today}-${c.id}.json`;
  const draft = () => readJson(at(draftPath));
  const others = config().creators.filter(o => o.id !== c.id).map(o => abs('creators', o.id, '**'));
  const create = extra => agent(c.name, `creators/${c.id}`,
    `Today is ${today}, in the week of ${week}. The project root is ${ROOT}. Follow your CLAUDE.md and write drafts/${today}.json. ${extra}`,
    { write: [abs(draftPath), abs('creators', c.id, 'memory.md')], hide: others });
  const review = () => {
    fs.rmSync(at(reviewPath), { force: true });
    chamcha(`Do job 2. Check ${draftPath} by ${c.name}. Write ${reviewPath}. The project root is ${ROOT}.`, [abs(reviewPath)]);
  };

  if (!draft()) {
    if (c.brain !== 'claude') return log(`${c.name}: no draft from ${c.brain} yet`);
    create('');
    if (!draft() && !dry) return log(`${c.name}: no usable draft today`);
  }
  let problems = validateDraft(draft(), c.id, today);
  if (Object.keys(problems).length && c.brain === 'claude' && !dry) {
    create(`Your draft has format problems. Fix only these: ${JSON.stringify(problems)}`);
    problems = validateDraft(draft(), c.id, today);
  }
  for (const [id, e] of Object.entries(problems)) if (!dry) log(`  ${id}: ${e.join('; ')}`);

  review();
  const fixes = readJson(at(reviewPath))?.results?.filter(r => r.verdict === 'fix') || [];
  if (fixes.length && c.brain === 'claude') {
    create(`Chamcha asked for these repairs. Change only these posts: ${JSON.stringify(fixes)}`);
    review();
  }
  if (readJson(at(reviewPath))?.results?.some(r => r.verdict === 'escalate'))
    peddayana(`Do job 3 for ${reviewPath}. The draft is ${draftPath}. The project root is ${ROOT}.`, [abs(reviewPath)], true);
  if (!dry) log(`${c.name}: ${publish(c.id, today).length} published`);
}

function day(only) {
  if (!dry && !readJson(at('week', week, 'plan.json'))?.approved) stop('No approved plan for this week. Run: npm run week');
  const list = config().creators.filter(c => only ? c.id === only : config().active.includes(c.id));
  if (!list.length) stop(`No creator called ${only}`);
  for (const c of list) runCreator(c);
}

function status() {
  const plan = readJson(at('week', week, 'plan.json'));
  console.log(`Today ${today}, week of ${week}`);
  console.log(`Notes: ${fs.readdirSync(at('knowledge')).filter(f => f.endsWith('.md') && readNote(f.slice(0, -3))?.verified).length} verified`);
  console.log(`Plan: ${!plan ? 'none' : plan.approved ? 'approved' : 'waiting for Peddayana'}`);
  const live = readJson(at('feed', today + '.json'), { posts: [] }).posts;
  for (const c of config().creators) {
    const d = readJson(at('creators', c.id, 'drafts', today + '.json'));
    console.log(`${c.name.padEnd(18)} ${c.brain.padEnd(7)} ${d ? 'draft in' : 'no draft'}, ${live.filter(p => p.creator === c.id).length} live`);
    if (d) for (const [id, e] of Object.entries(validateDraft(d, c.id, today))) console.log(`    ${id}: ${e.join('; ')}`);
  }
}

if (sync && !dry) { const r = git('pull', '--ff-only'); if (r.status) stop('git pull failed: ' + r.stderr.trim()); }
const job = args[0], who = args[1] && !args[1].startsWith('--') ? args[1] : null;
if (job === 'week') planWeek();
else if (job === 'day') day();
else if (job === 'creator' && who) day(who);
else if (job === 'status') status();
else if (job === 'check' && who) { // format and fact-number check, used by the cloud run
  const d = readJson(at('creators', who, 'drafts', today + '.json')), e = d ? validateDraft(d, who, today) : { _file: ['no draft'] };
  console.log(Object.keys(e).length ? JSON.stringify(e, null, 1) : 'ok'); if (Object.keys(e).length) process.exitCode = 1;
}
else if (job === 'notes') { // every note, whether it is verified, and whether its code runs
  for (const f of fs.readdirSync(at('knowledge')).filter(f => f.endsWith('.md'))) { const s = f.slice(0, -3), n = readNote(s);
    console.log(`${s}: ${n.verified ? 'verified' : 'NOT verified'}, ${Object.keys(n.facts).length} facts, ${Object.values(n.facts).filter(x => !x.url).length} without a link, code ${noteCodeError(s) || 'ok'}`); }
}
else if (job === 'publish' && who) console.log(`${publish(who, today).length} published`);
else { console.log('Use: npm run week | npm run day | npm run creator <id> | npm run status\nOptions after --: --date YYYY-MM-DD, --dry, --sync'); process.exit(1); }
if (sync && !dry && job !== 'status') {
  git('add', 'topics', 'knowledge', 'week', 'creators', 'reviews', 'feed');
  if (git('diff', '--cached', '--quiet').status) {
    git('commit', '-m', `${job}: ${today}`);
    const r = git('push'); log(r.status ? 'git push failed: ' + r.stderr.trim() : 'Saved to GitHub');
  }
}
