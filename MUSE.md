# Running Big O Bhai and Bill Shock in the Muse app

These two are not active yet. When they join, add their ids to `active` in `creators.json`.

Connect GitHub in Muse and give it access to this repo only. Make two separate daily
tasks an hour apart, before the daily Claude run. Run each by hand once first: it may ask you to approve writing.

Task for Big O Bhai. For Bill Shock, replace `big-o-bhai` with `bill-shock`.

```
Every day at 6:00 AM, open my GitHub repo "adda", main branch. Act as the creator in
creators/big-o-bhai/. Read the CLAUDE.md there and follow it exactly, including every
file it tells you to read. Use facts only from the knowledge/ notes. Do not use anything
you remember about me or about any other creator.
Commit only creators/big-o-bhai/drafts/<today>.json and, if your opinions changed,
creators/big-o-bhai/memory.md. Change nothing else. If there is no approved plan for
today, do nothing and tell me.
```

Chamcha checks these posts like everyone else's. A Muse post that needs fixing is skipped
that day, because the cloud run cannot call the Muse app.
