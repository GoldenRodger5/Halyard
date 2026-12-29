# The diner

RecipeFix's stick-figure series. Every episode teaches one kitchen thing through Denise's love life while her
ex-husband, the cook, hears it. The owner on episode 1, December 29, 2026: "GREAT", "actually hilarious", and to keep
the series and this type of film going. The guide the owner reads has the story line to the end:
https://claude.ai/artifact/B6cdHtyWNGBuC2hU3TxPZy

## People

| Who | Voice | Drawn in | They |
|---|---|---|---|
| Denise | `denise` | `diner.js` | act over it, and never admit they aren't |
| The cook, the ex-husband. Never named, never loud | `ray` | `diner.js` | want Denise to see that they still pay attention |
| Ted, the waiter | `teddy` | `diner.js` | only want to finish the order, take no side, never laugh, and have the last line |
| Craig, the date (2) | `craig` | `steak_order.js` | never understand what is going on |
| Linda, the new one (3) | `linda` | `swap_cake.js` | are kind, and never the villain |

Kyle, Brian and the married one are only ever food.

## Every script

1. The first sentence is already trouble, and clear to somebody who saw no other episode.
2. The food fact is the joke. Sources go in `scene3d/facts/NAME.md`. A wrong fact breaks the joke too.
3. Whoever is talked about can hear it.
4. After the jokes, one short line is meant. Then one to two and a half seconds with nobody talking.
5. Ted ends it with a question about the bill, the box or the forks that is really about them.
6. Five seconds of a card with the whole lesson and one new joke.
7. Adult, not crude. About 110 words, 60 to 70 seconds.

## Picture

- Denise on the left, the hatch behind, the table in front. The seats stay put all film.
- A hand holds a thing: draw the thing at `hand()`, then `grip()` over it. Without `grip` it is only near the hand.
- Nothing closer than `wide(..., 1.15)`, which keeps all three people whole, or the hatch shot: head, shoulders, hands, and who it is about stay in view.
- Listeners do something small. Words within x 90 to 890, y 250 to 1500.

## Make one

`NAME.lines.json`, then `scene3d/perform.py ../flat/NAME VOICES`, `toycast/hear.py VOICES`,
`diner.sound.py NAME VOICES OUT TRACK.mp3` (add the episode to its list), and
`pnpm mk app-page "packages/marketing/flat/film.html?stick&diner+NAME&NAME.timing.js" --out OUT --sound OUT/mix.wav`.
