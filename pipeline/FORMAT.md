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

- **reel** is the default: one continuous video, 6 to 8 scenes, 45 to 70 spoken words, 25 to 35 seconds. It loops.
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
- **One idea per scene, and time to see it.** A scene lasts 3 to 5 seconds. Change one thing on screen,
  let him read it, then move. He said the first batch was so fast it was hard to follow.
- **Fewer words beat faster words.** The voice speaks at about 150 words a minute with a breath after each
  line. If it does not fit, cut the script. Never more than two new labels in one scene.
- **One turn in the middle:** the obvious answer fails, or the winner starts losing.
- **Pay it off.** The last line is the lesson in the plainest words, and it should lead back into the
  first line, because the video loops.
- **Talk like a person mid-story.** Short lines, 4 to 14 words each. Contractions are good.
- Your spoken words appear as captions, so `text` is only a silent scene's caption. Leave it out otherwise.

## Your world

The app films you in your own set, with your own camera, captions, music and cut sounds. Do not
build a backdrop. Write for how you are filmed:

| creator | the world | write it like |
|---|---|---|
| teja | running track, speed lines, stopwatch | a race against someone. Very fast cuts |
| priya | evidence board, spotlight, recording light, typewriter captions | a case file. Time stamps, slow dread, a reveal |
| interviewer | bare room, wall clock, countdown, near silence | a live round. Few words, long pauses, "And?" |
| boardroom | game table, turn counter | a match. Each scene is a move, and each move costs |
| hood | sinking through layers, depth gauge | one descent. Each scene is a layer lower, never sideways |
| larry | old film, scratches, slab lettering | a story told by lamplight, with a dry last line |
| intern | handheld selfie, doodles | a confession to camera. Panic, then the penny drops |
| rhea | falling code, glitches, terminal captions | a break-in you are watching. Then the lock that stops it |
| big-o-bhai | floodlit stadium, crowd, scoreboard | live commentary. Shouting, then one calm true sentence |
| bill-shock | endless receipt, audit stamp | an audit read out loud. Deadpan, line by line |

## Sounding like a person

Your voice is spoken in one breath from first line to last, so write it to be heard:

- Read it aloud. If you would not say it to a friend, rewrite it.
- Contractions, half sentences, a word repeated for effect. Real people say "wait", "okay, so", "no, no".
- Punctuation is acting. A question mark lifts, a full stop lands, a comma breathes.
- `pause` holds a silence of up to 1.5 seconds after a line. Use it once or twice, right before or
  after the line that matters.
- Mix a two-word line with a long one. Three lines of the same length in a row sound like a robot.

## Scenes

The stage is a real 3D scene (Three.js). You place objects; the stage moves them.

```
{
  "text": "only when there is no say",
  "say": "one line, 4 to 14 words",
  "pause": 0.6,                        optional silence after the line, 0 to 1.5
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
- `fx` on any object, optional: shake (trouble), pulse (look here), spin, float, collapse (it dies).
  At most two objects with fx per scene.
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
