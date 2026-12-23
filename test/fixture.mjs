// Sample post used only by the tests. It never enters the real feed.
export const DATE = '2026-12-24';
export const NOTE = `---
title: Sliding window
area: DSA
status: verified
---
## Facts
- F1: A sliding window tracks a contiguous range. [source](https://example.com/a)
- F2: Each element enters and leaves at most once, so the scan is O(n). [source](https://example.com/b)
`;
const nums = [4, 2, 7, 1, 9, 3];
const row = (from, to) => [
  ...nums.map((n, i) => ({ id: 'a' + i, shape: 'box', at: [-3.25 + i * 1.3, 0, 0], size: [1.05, 1.05, 1.05], color: i >= from && i <= to ? 'accent' : 'base', label: String(n) })),
  { id: 'win', shape: 'slab', at: [-3.25 + (from + to) / 2 * 1.3, 0, -0.9], size: [(to - from + 1) * 1.3 + 0.1, 1.7, 0.2], color: 'good' },
  { id: 'l', shape: 'ball', at: [-3.25 + from * 1.3, -1.7, 0], size: [0.4, 0.4, 0.4], color: 'accent', label: 'left' },
  { id: 'r', shape: 'ball', at: [-3.25 + to * 1.3, -2.6, 0], size: [0.4, 0.4, 0.4], color: 'accent', label: 'right' }
];
const recall = { q: 'Why is a sliding window O(n)?', options: ['Each element enters and leaves once', 'It sorts first'], answer: 0, why: 'Each pointer only moves forward.' };
export const reel = (over = {}) => ({
  id: `${DATE}-teja-1`, type: 'reel', topic: 'sliding-window', lesson: 'After this, he will know why the window scan is linear.',
  hook: 'You are adding the same numbers again', caption: 'Slide the range. Never restart it.',
  claims: [{ text: 'The scan is O(n)', fact: 'F2' }], recall,
  scenes: [[0, 2], [1, 3], [2, 4], [3, 5]].map(([a, b]) => ({ text: 'One in, one out', say: 'One in, one out.', dur: 2, cam: { tilt: 10 }, objects: row(a, b) })), ...over
});
export const crash = { ...reel(), id: `${DATE}-teja-2`, type: 'quiz', hook: 'Which box takes the others down with it',
  scenes: [{ text: 'The cache is gone. Who gets hit next?', dur: 2, objects: [
    { id: 'api', shape: 'slab', at: [0, 2.6, 0], size: [2.4, 1, 0.6], color: 'base', label: 'API' },
    { id: 'cache', shape: 'box', at: [-2.4, 0, 0], size: [1.6, 1, 0.6], color: 'dim', label: 'Cache' },
    { id: 'db', shape: 'disk', at: [2.2, -1.2, 0], size: [2, 1.4, 2], color: 'bad', label: 'Database' }],
    links: [{ from: 'api', to: 'cache', state: 'dead' }, { from: 'api', to: 'db', flow: true, state: 'ok' }] }],
  quiz: { q: 'What takes the load now?', options: ['The database', 'The cache', 'Nothing'], answer: 0, why: 'Every miss goes to the database.' } };
export const chat = { ...reel(), id: `${DATE}-teja-3`, type: 'thread', hook: 'He asked me one tiny question', with: ['interviewer'], scenes: undefined,
  thread: [{ by: 'teja', text: 'Sliding window. O(n). Next.' }, { by: 'interviewer', text: 'You have two nested loops. Why is it not O(n squared)?' }, { by: 'teja', text: 'Because left never goes back. Each element leaves once.' }] };
