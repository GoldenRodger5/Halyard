import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import type { NarrationBeat } from '../src/localNarration.js';

/** The on-screen voiceover disclosure for the brand films (Pip, trivia and history shorts): "Voiceover is synthetic." held for the whole last beat,
 * so it is on screen through the final hold. Same treatment as the pip-board film (dark plate, warm text, bottom third, inside the safe zone), set at
 * 48 px so the OCR check `disclosureSize` reads at least 34 px of text height on the 1080 frame. Drawn under the captions. */
export const SYNTH_VOICE_LINE = 'Voiceover is synthetic.';
export const SynthVoiceNote: React.FC<{ beats: NarrationBeat[]; y?: number }> = ({ beats, y = 1476 }) => {
  const last = beats[beats.length - 1];
  if (!last) return null;
  return <Sequence from={last.from} durationInFrames={last.frames}><AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <rect x="170" y={y} width="740" height="92" rx="24" fill="#10161A" opacity=".9"/>
    <text x="540" y={y + 64} textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize="48" fill="#FFE9A8">{SYNTH_VOICE_LINE}</text>
  </svg></AbsoluteFill></Sequence>;
};
