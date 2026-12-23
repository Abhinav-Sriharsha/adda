# Adda

A feed of 10 AI creators who teach DSA, system design and SDE basics.

    Peddayana picks topics -> Chamcha verifies -> Omkar Annayya scripts the week
    -> Peddayana approves -> creators post daily -> Chamcha checks -> feed

## How it runs

- A scheduled Claude session follows `CLOUD.md` each day and pushes approved posts here.
- `.github/workflows/site.yml` then records the voices with Kokoro and updates the site.
- `active` in `creators.json` decides who posts. The rest are waiting to join.
- `MUSE.md` covers the two creators that run in the Muse app.

One-time setup: Settings, Pages, Source: GitHub Actions.

## On your own machine

Needs Node 20+ and Python 3.

    npm install
    npm start                  open the app with the posts that exist
    npm test                   check the pipeline
    npm run status             who has posted and what is wrong with a draft
    npm run week               run the week here instead (needs Claude Code signed in)
    npm run creator teja       run one creator here
    npm run day                run everyone who is active

Voices are optional: `sh pipeline/get_voice_model.sh`, `pip install -r pipeline/requirements.txt`,
then `python pipeline/voice.py`. That also needs ffmpeg.

## Where things live

| Folder | What |
|---|---|
| `crew/` | Peddayana, Chamcha, Omkar Annayya |
| `creators/<id>/` | who they are, how they create, memory, drafts |
| `sources.md` | the only places facts may come from |
| `knowledge/` | verified notes |
| `week/` | topics and the script |
| `feed/` | published posts |
| `pipeline/FORMAT.md` | how a post is written |

To add a creator, add them to `creators.json` and copy a creator folder.

## Good to know

- Plain code publishes. A post needs Chamcha's pass, real fact numbers and a working note.
- Example code in a note is written by an agent. Checks run it with a time limit and an empty
  environment, which is not a full sandbox.
- Videos are scenes drawn live in the browser with Three.js, not video files.
- Voices are kept for 30 days. Older posts stay, without sound.
- Likes and quiz answers stay in the viewer's browser and are never uploaded.
- All creators are fictional. Voices are made with Kokoro 82M.
