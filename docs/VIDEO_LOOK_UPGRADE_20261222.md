# Video look upgrade, December 22 2026

Scope: the videos the worker renders from `packages/render`. The handmade films
in `packages/marketing` and everything in PR #147 and #165 are untouched.

## What the audit found

Every format was rendered and looked at before anything changed.

| # | Finding | Where | Now |
|---|---|---|---|
| 1 | The worker wrote an entrance, a camera move, a transition and an opening onto every beat. The story video read none of them. | `generate.ts` §426, `narrative.tsx` | Drawn |
| 2 | Every format was given the same motion style, so a poll moved like a court case. | `generate.ts` | `LANGUAGE_FOR_FORMAT` |
| 3 | Flat scenes were small type on the brand background, about a fifth of the frame. | all | Type is fitted to its space |
| 4 | One background colour for every scene of every piece. | all | Five grounds from the brand's own colours |
| 5 | Type sat where TikTok and Reels draw their tabs, caption and buttons. | narrative, quiz | `SAFE`, tested |
| 6 | The wordmark was white on cream in any piece that mixed photos and flat cards. | narrative | Coloured per scene |
| 7 | The quiz source was printed over the wordmark. | quiz | Fixed slots |
| 8 | "Doubling is not multiplication" was shown on eight servings cut to two. | scaling card, video and still | Neutral headline |
| 9 | About forty different hand-tuned springs across the render and marketing packages. | render, marketing | Five named timings in the render package |

## What was built

- `motionSystem.ts`: motion named by its job (change, arrival, emphasis, handover, stroke).
- `stage.ts`: contrast-solved grounds from any brand's tokens, and type fitting.
- `device.ts`: draws the one figure a line already contains, or nothing.
- `narrativeScene.tsx`: layouts, words that light up as they are read, strikes, marks.
- The quiz countdown is the frame draining, and the answer arrives on a new ground.
- Scenes start on the same frames as before, so narration timing is unchanged.

## What outside sources were worth

`github.com/60fps-Design/plugin` (MIT) has five skills, all written for iOS and
SwiftUI. For Halyard they help **only in part**.

- Used as ideas, rewritten for video and credited in the code: name motion by
  its job and cap staggering (`motion-system`); move only what carries meaning
  (`find-animation-opportunities`).
- Not useful here: `motion-reference` and `motion-spec` (they need the paid
  service and output SwiftUI), and `feedback-states` (touch feedback; at most an
  idea for the dashboard).
- `21ar/open-ui` was not used. It has no licence and appears to repackage the
  paid 60fps library.

## Not proven

- Rendered with sample scripts and repository photos, without a voice. The words
  light up on an estimate from line length, not from the recorded audio.
- No audience data. Nothing has been published, so "better" here means better to
  look at, not measured performance.
- Creative acceptance stays the owner's. This changes no approval or spend guard.
- The next gain is timing words to the real voice recording, then real per-scene photos.
