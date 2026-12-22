---
name: trend-scout
description: Find out what is working on TikTok, Reels and Shorts right now, and turn it into a dated report and ideas for a show or an app. Use before choosing any video idea, when asked what is trending or how to go viral, and once a week. A report older than ten days is out of date.
---

# Trend scout

Nobody can promise a viral video. This raises the odds: it stops us making last month's format, and it starts each idea from something people are already watching.

## 1. Look

Search again every time. Never answer from memory or from the last report.

- **This week:** weekly trend trackers with numbers and a stage (new, peaking, fading). Two of them, because each measures its own way.
- **This season:** studies of many videos: length, format, hook, share of comedy, share of AI.
- **Still posts too:** what carousels, picture posts and plain words get on each platform, how many slides, how many words. Ideas for them are marked by what the viewer does: send, save or answer.
- **From the platform itself:** newsroom posts, the yearly trend report, rules on labels, music and pay.
- **The neighbours:** three accounts near this show or app, and what their best video of the month does in its first two seconds.
- **Us:** results of our own posts, when there are any. Twenty of our own posts beat any article.

Pages on TikTok refuse robots. Do not go around that. Say so in `blocked`, and ask the owner for links or screenshots of videos he liked: they are often the best source in the report.

## 2. Sort

Each finding gets a `status` (`rising`, `steady`, `fading`, `avoid`) and a `sure`:

- `measured`: somebody counted, and says how. Say who. Their score is not the platform's score.
- `reported`: an article or the platform says so, without a count.
- `guess`: ours.

Sounds and memes last days, so they get an `until`. Ways of telling a story last months. Spend the effort on the second kind. A tracker's "going up" often means "already full".

## 3. Turn it into ideas

For each show or app, two to four ideas. Each names the finding it rests on, and must pass three questions:

1. Would it be funny or gripping to somebody who has never seen the trend?
2. Does it sound like this character, or like a brand doing a trend?
3. Can it be finished before the trend is over? Our 3D takes days. The quick cartoon takes an hour. If not, drop it.

Never copy somebody's joke, character or shots. Take the shape. Trending songs are licensed to people, not to brands: use our own band.

## 4. Write it down, and check it

`trends/<date>.json`, and the same file as `trends/latest.json`, in the owner's studio folder (`~/.halyard-models/studio/trends/` on his Mac, `/mnt/project-files/trends/` in a Claude project). Not in this repository, which is public.

```
python packages/marketing/trends.py latest.json            check it
python packages/marketing/trends.py latest.json --for pip  what a writer needs, nothing else
```

`check_film.py` warns when there is no report, or an old one. Then tell the owner in under ten lines: what is rising, what to stop doing, and the one idea you would make first.
