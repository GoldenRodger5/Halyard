import React from 'react';
import { spring, useCurrentFrame } from 'remotion';

export interface KineticWord { w: string; start: number; end: number }
export interface KineticCue { start: number; end: number; text: string; words?: KineticWord[]; /** Plate top in px; default 1296. Product films set it per scene. */ top?: number }

/** Phrase captions with word-level timing: the plate pops in on the phrase, and the word being spoken lights up.
 * Placement honours platform UI: plate spans x120..900 and ends above y1490 even at two lines (top 220 / bottom 420 / right 140 px stay clear).
 * Words come from the same local Whisper alignment as the cue text; a cue without word timing simply shows the phrase.
 */
export const KineticCaptions: React.FC<{ cues: readonly KineticCue[]; accent?: string; emphasis?: string[]; plate?: string; ink?: string; pop?: boolean; wordGap?: number }> = ({ cues, accent = '#FFD76A', emphasis = [], plate = '#171610F0', ink = '#FFFFFF', pop: popIn = true, wordGap }) => {
  const frame = useCurrentFrame();
  const cue = cues.find((value) => frame >= value.start && frame < value.end);
  if (!cue) return null;
  const pop = spring({ frame: frame - cue.start, fps: 30, config: { damping: 15, stiffness: 220, mass: 0.6 } });
  const out = Math.min(1, Math.max(0, (cue.end - frame) / 3));
  let index = 0;
  const key = (word: string) => word.toLowerCase().replace(/[^a-z-]/g, '');
  return <div style={{ position: 'absolute', left: 120, right: 180, top: cue.top ?? 1296, display: 'flex', justifyContent: 'center', pointerEvents: 'none', opacity: out, transform: `scale(${popIn ? 0.9 + 0.1 * pop : 1})`, transformOrigin: '50% 100%' }}>
    <div style={{ maxWidth: 780, padding: '10px 22px 14px', background: plate, borderRadius: 14, color: ink, fontFamily: 'Inter', fontWeight: 600, fontSize: 72, lineHeight: 1.12, textAlign: 'center', boxShadow: '0 5px 0 #00000030' }}>
      {cue.text.split('\n').map((line, row) => <div key={row}>{line.split(/\s+/).filter(Boolean).map((word, i) => {
        const timing = cue.words?.[index++];
        const speaking = timing ? frame >= timing.start && frame < timing.end : false;
        const emphasised = emphasis.includes(key(word));
        const lit = speaking || (!timing && emphasised);
        return <React.Fragment key={i}>{i > 0 ? (wordGap ? <span style={{ display: 'inline-block', width: `${wordGap}em` }}/> : ' ') : ''}<span style={{ display: 'inline-block', color: lit ? accent : ink, transform: speaking && !wordGap ? 'scale(1.07)' : 'none' }}>{word}</span></React.Fragment>;
      })}</div>)}
    </div>
  </div>;
};
