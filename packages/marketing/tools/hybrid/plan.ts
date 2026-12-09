/**
 * The approved shot and narration plans for the two hybrid proofs (Review C round 3, 2026-12-08).
 * A1: exactly the three shots approved for paid image-to-video. B1: the narration, sourcing fixes applied.
 */

/** Appended to every video prompt: Omni added a vocal grunt to the calibration take despite "no speech". */
export const NO_SPEECH = 'Absolutely no speech, no voice, no words, no singing, no humming, no grunts, no breaths, no laughter and no vocal sounds of any kind from anyone. No music. No text, letters or numbers anywhere. Do not add any object, tool, utensil or character that is not in the first frame.';

const STYLE = 'Animate this exact 2D illustrated cartoon frame in its own flat ink-and-gouache style: keep every colour, line weight, texture and the lighting. Pip is the cream egg character with the orange headband knotted on his right side, dot eyes, pink blush and cream mitten hands; he keeps exactly this design in every frame. The fridge keeps its layout: short freezer door on top, tall main door below, handles on the left edge, hinges on the right. Static camera, no cuts.';

export interface PaidShot { id: string; startFrame: string; endFrame?: string; seconds: number; intent: string; prompt: string; usedSeconds: [number, number] }

export const A1_PAID_SHOTS: readonly PaidShot[] = [
  {
    id: 's0506', startFrame: 'start-k3-try-stocked-720.png', seconds: 5, usedSeconds: [0, 2.95],
    intent: 'Pip yanks the twine tied to the fridge door handle; the door unsticks and swings open fast toward the viewer on its right hinges; the taut twine whips Pip along the door\'s arc and he lands splat, flat against the outside face of the door, dazed.',
    prompt: `${STYLE} Pip gives one hard yank on the twine that is tied to the fridge door handle. The door unsticks and swings open fast toward the viewer and to the right on its right-side hinges. The taut twine whips Pip off his feet along the arc of the door, and he slaps flat against the outside face of the door, arms and legs splayed, eyes spinning, then slides a little. The door shudders and stops wide open. The stocked shelves inside the fridge stay exactly as they are. The small blank paper note taped to the door stays on the door. Sound: a short rope creak, a fast whoosh, one soft cartoon smack, quiet fridge hum.`,
  },
  {
    id: 's09', startFrame: 'start-k6-reveal-band-720.png', seconds: 5, usedSeconds: [0, 2.8],
    intent: 'Light has just snapped on: the warm light on the left wall flickers to full, the big human shadow on the wall raises its fork, and Pip freezes on the shelf, caught, holding the plate with the cake slice.',
    prompt: `${STYLE} The warm light on the left wall has just been switched on: it flickers once and settles at full brightness. The large human shadow on the left wall keeps its hand by the switch and slowly raises the fork, leaning a little toward the fridge. Inside the fridge Pip, standing on the middle shelf with a cherry and cream on his head and a plate with a slice of cake in one hand, freezes in shock: his eyes widen and he trembles slightly, without moving from his spot. Everything else stays still. Sound: one light-switch click at the start, then quiet fridge hum.`,
  },
  {
    id: 's10', startFrame: 'start-k7v2-closeup-720.png', seconds: 5, usedSeconds: [0, 3.2],
    intent: 'Close-up: a sweat drop runs down Pip\'s head, his grin widens into a guilty smile, he lifts the plate with the half-eaten slice toward the fork, and the fork tip moves in toward the cake.',
    prompt: `${STYLE} Close-up. A single sweat drop slides down the side of Pip's head. His nervous smile widens into a big guilty grin and he lifts the plate with the half-eaten slice of cake toward the fork, offering it. The fork tip at the left edge of the frame moves in toward the cake. The cherry and cream on his head stay in place. Sound: quiet fridge hum only.`,
  },
  {
    // Round 2 for the door swing: round 1 (3 takes) never reached Pip (hinge flip, rope snap, light change).
    id: 's0506r2', startFrame: 'start-k3-try-stocked-720.png', seconds: 5, usedSeconds: [0, 2.95],
    intent: 'One continuous move: Pip yanks the twine, the door swings open toward the viewer, Pip keeps holding the twine and is swung around in front of the door, and he ends splatted flat on the outside face of the open door, dazed.',
    prompt: `${STYLE} One continuous action. Pip yanks the twine with both hands and never lets go of it. The fridge door bursts open, swinging toward the camera on its right-side hinges. Because Pip is still holding the twine, the swinging door drags him through the air in a curve, around in front of the door, and he lands with a splat flat against the outside of the open door, arms and legs spread, dazed with little stars, stuck to the door for a moment. The fridge, the stocked shelves, the hinges on the right and the lighting never change. The small blank paper note stays taped on the door.`,
  },
  {
    id: 's0506r2e', startFrame: 'start-k3-try-stocked-720.png', endFrame: 'start-k3b-fail-stocked-720.png', seconds: 5, usedSeconds: [0, 2.95],
    intent: 'One continuous move from the first image to the second: the door swings open and carries Pip, still holding the twine, around until he is splatted flat on the outside face of the open door, as in the second image.',
    prompt: `${STYLE} The first image is the first frame and the second image is how the shot ends. One continuous action between them: Pip yanks the twine with both hands and never lets go; the fridge door bursts open toward the camera on its right-side hinges and its swing drags Pip through the air around the front of the door until he splats flat against the outside of the open door exactly as in the second image, dazed. The fridge, the stocked shelves, the hinges on the right and the lighting never change.`,
  },
];

/**
 * B1 narration: the v2 lines Review C passed (round 3), with only the corrections its findings demand:
 * F1444e137 "switched L F S off" -> "silenced L F S"; Ff0272c5d "In high-speed video" -> "In lab tests" (no source says high-speed).
 * `spoken` is what the voice is sent. The voice comparison also generated line 3 with the full enzyme name
 * ("lachrymatory factor synthase, or L F S", id l3) to test pronunciation; that wording was never reviewed, so the film uses l3r.
 */
export const B1_PRONUNCIATION_PROBE = { id: 'l3', spoken: 'Then a second enzyme, lachrymatory factor synthase, or L F S, turns that acid into the tear factor.' } as const;
export const B1_NARRATION = [
  { id: 'l1', text: 'Cutting an onion takes two enzymes to make you cry. Not one.', spoken: 'Cutting an onion takes two enzymes to make you cry. Not one.' },
  { id: 'l2', text: 'First, alliinase breaks open the sulfur store, making a sulfenic acid.', spoken: 'First, alliinase breaks open the sulfur store, making a sulfenic acid.' },
  { id: 'l3r', text: 'Then a second enzyme, LFS, turns that acid into the tear factor.', spoken: 'Then a second enzyme, L F S, turns that acid into the tear factor.' },
  { id: 'l4', text: 'In 2008, researchers silenced LFS. The tear factor fell up to 28-fold. The sulfur went elsewhere.', spoken: 'In two thousand eight, researchers silenced L F S. The tear factor fell up to twenty-eight-fold. The sulfur went elsewhere.' },
  { id: 'l5', text: 'Those were research plants. What you can change is your knife.', spoken: 'Those were research plants. What you can change is your knife.' },
  { id: 'l6', text: 'In lab tests, a sharp blade threw fewer, slower droplets than a blunt one.', spoken: 'In lab tests, a sharp blade threw fewer, slower droplets than a blunt one.' },
] as const;

export const B1_TTS_VOICES: ReadonlyArray<{ id: string; provider: 'elevenlabs-tts' | 'gemini-tts'; voiceEnv?: string; voice?: string; style?: string; ssml?: (s: string) => string }> = [
  { id: 'el-brand', provider: 'elevenlabs-tts', voiceEnv: 'ELEVENLABS_VOICE_ID' },
  { id: 'gm-kore', provider: 'gemini-tts', voice: 'Kore', style: 'warm, curious, plain-spoken science narrator for a short food documentary; clear, unhurried, a small smile on the twist' },
  { id: 'gm-charon', provider: 'gemini-tts', voice: 'Charon', style: 'calm, informative documentary narrator; clear diction on scientific terms, measured pace' },
];
