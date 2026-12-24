# Post format

`drafts/YYYY-MM-DD.json` is `{"posts":[ ...3 posts ]}`. `npm run status` shows problems.

```
{
  "id": "2026-12-24-teja-1",          date, your creator id, number
  "type": "reel",                      reel | swipe | quiz | thread
  "topic": "sliding-window",           a file in knowledge/
  "lesson": "After this, he will know ...",
  "hook": "up to 12 words, shown first",
  "caption": "one line to remember",
  "claims": [{"text":"what the post says","fact":"F3"}],
  "with": ["interviewer"],             optional collab
  "scenes": [ ... ],                   reel, swipe, quiz
  "thread": [{"by":"teja","text":"","mood":"smug"}], thread only, 3 to 8 lines, mood as for hero
  "quiz": {"q":"","options":["",""],"answer":0,"why":""},   quiz only
  "recall": {"q":"","options":["","",""],"answer":0,"why":""}   always: he sees it days later
}
```

- **reel** plays by itself with your voice, 4 to 8 scenes, 15 to 40 seconds.
- **swipe** waits for a tap between scenes, 3 to 7 scenes.
- **quiz** plays 1 to 3 scenes, then asks.
- **thread** is a chat. Put words in another creator's mouth only if they are in `with`.

## Scenes

The stage is a real 3D scene (Three.js). You place objects; the stage moves them.

```
{
  "text": "up to 15 words on screen",
  "say": "what your voice says, up to 40 words",
  "dur": 4,                            seconds, 2 to 9. The voice can extend it.
  "cam": {"x":0,"y":0,"zoom":1,"tilt":0},     optional. zoom 0.6 to 2.5, tilt -40 to 40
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
