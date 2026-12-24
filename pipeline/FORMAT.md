# Post format

`drafts/YYYY-MM-DD.json` is `{"posts":[ ...3 posts ]}`. `npm run status` shows problems.

```
{
  "id": "2026-12-24-teja-1",          date, your creator id, number
  "type": "reel",                      reel | quiz | thread
  "topic": "sliding-window",           a file in knowledge/
  "lesson": "After this, he will know ...",
  "hook": "up to 8 words, shown over your face for 2 seconds",
  "caption": "one line to remember",
  "claims": [{"text":"what the post says","fact":"F3"}],
  "with": ["interviewer"],             optional collab
  "scenes": [ ... ],                   reel, swipe, quiz
  "thread": [{"by":"teja","text":"","mood":"smug"}], thread only, 3 to 8 lines, mood as for hero
  "quiz": {"q":"","options":["",""],"answer":0,"why":""},   quiz only
  "recall": {"q":"","options":["","",""],"answer":0,"why":""}   always: he sees it days later
}
```

- **reel** is the default: one continuous video, 6 to 12 scenes, 15 to 30 seconds. It loops.
- **quiz** is a 5 to 12 second video that ends on a question.
- **thread** is a filmed conversation. The camera cuts to whoever is talking, so write short lines
  that interrupt and answer each other. Put words in another creator's mouth only if they are in `with`.
- **swipe** is no longer made. If the plan says swipe, make a reel from the same angle.

## It is a video, not slides

He scrolls it like reels. There is nothing to tap, and nobody reads a slide.

- **First 2 seconds:** the app opens on your face with the hook above you, and your first line plays.
  That first line must start a story, a fight, a bet or a mystery. Never set the scene first,
  never greet, never name the topic.
- **Hook:** up to 8 words. It creates a question that only the end answers. "Your code is right.
  It still takes an hour." works. "How sliding window works" does not.
- **Every line makes him need the next one.** Use but and so, not and then. If a line can be cut, cut it.
- **Something changes at least every 2 to 3 seconds:** a new scene, a thing that breaks, a number that jumps.
- **One turn in the middle:** the obvious answer fails, or the winner starts losing.
- **Pay it off.** The last line is the lesson in the plainest words, and it should lead back into the
  first line, because the video loops.
- **Talk like a person mid-story.** Short lines, 4 to 14 words each. Contractions are good.
- Your spoken words appear as captions, so `text` is only a silent scene's caption. Leave it out otherwise.

## Scenes

The stage is a real 3D scene (Three.js). You place objects; the stage moves them.

```
{
  "text": "only when there is no say",
  "say": "one line, 4 to 14 words",
  "dur": 3,                            seconds, 1 to 9, used only until the voice is recorded
  "cam": {"x":0,"y":0,"zoom":1,"tilt":0},     optional. Leave it out: the app frames, pushes in and cuts to your face by itself
  "objects": [
    {"id":"a0","shape":"box","at":[-3,0,0],"size":[0.9,0.9,0.9],"color":"base","label":"4"}
  ],
  "links": [{"from":"api","to":"db","flow":true,"state":"ok"}]
}
```

- `shape`: box, ball, disk (databases), slab (services, windows, boards), or one of these:

| shape | extra fields | use it for |
|---|---|---|
| `hero` | `who` (creator id), `mood`: flat, happy, smug, shock, sad, angry | you, or a guest, on stage. The mouth moves with your voice |
| `code` | `lines` (1 to 10, up to 34 characters), `hot` (line numbers from 0 to highlight) | code. Move `hot` between scenes to walk through it |
| `bar` | none. `at` is the bottom of the bar and `size[1]` its height | charts and races. Heights must match the real numbers |
| `number` | `value`, `prefix`, `suffix`. `size[1]` is the text height | a counter that runs up or down between scenes |
| `bill` | `title`, `rows` as `[["Database","8x"]]`, `total` | costs |
| `phone` | `title`, `rows` | what a user sees |

- Good sizes: hero [2.4,2.4,2.4], code [6.4,3.6,0.1], bill [3.6,4.2,0.1], phone [2.6,4.6,0.2]. Leave space so nothing overlaps.
- `color`: base, accent, good, bad, dim
- The visible area is about x from -4 to 4 and y from -3.5 to 3.5. z from -3 to 3 adds depth.
- Up to 24 objects and 24 links per scene. Labels up to 14 characters.
- `flow` sends packets along the link. `state` is ok, slow or dead.

## Making it seamless

- **Keep the same `id` across scenes.** The object then glides, grows and changes color
  into its new state. A new id fades in and a missing id fades out.
- Every scene lists everything that should be visible, not only what changed.
- Change one idea per scene. Reuse at least half of the objects from the scene before.
- The last scene flows back into the first, so end close to where you started.
- Voice first. The voice is a real recording and it sets the length of each scene.
  Spell things the way they are said: "O of n", "sequel", "ten thousand". Write `say`, then stage the movement for those words.
- Appear in at least one of your reels each day. He should get to know your face.
- Use depth and tilt when they explain something. A flat row is fine for an array.
