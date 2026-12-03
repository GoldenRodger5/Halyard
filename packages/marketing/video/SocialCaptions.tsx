import React from 'react';
import { useCurrentFrame } from 'remotion';

export interface SocialCaptionCue { start: number; end: number; text: string }

/** Short script-preserving cues, timed from the actual local narration. */
export const SocialCaptions: React.FC<{ cues: SocialCaptionCue[]; accent?: string; emphasis?: string[] }> = ({ cues, accent = '#F3CA65', emphasis = [] }) => {
  const frame = useCurrentFrame();
  const cue = cues.find((value) => frame >= value.start && frame < value.end);
  if (!cue) return null;
  const words = cue.text.split(/\s+/);
  const highlighted = words.findIndex((word) => emphasis.slice(0, 3).includes(word.toLowerCase().replace(/[^a-z]/g, '')));
  let wordIndex = 0;
  return <div style={{ position: 'absolute', left: 120, right: 180, top: 1310, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
    <div style={{ maxWidth: 780, padding: '12px 23px 16px', background: '#171610F0', borderRadius: 12, color: '#FFFFFF', fontFamily: 'Inter', fontWeight: 600, fontSize: 74, lineHeight: 1.12, textAlign: 'center', boxShadow: '0 5px 0 #00000025' }}>
      {cue.text.split('\n').map((line, row) => <div key={row}>{line.split(/\s+/).map((word, i) => { const index = wordIndex++; return <React.Fragment key={i}>{i > 0 ? ' ' : ''}<span style={{ color: index === highlighted ? accent : '#FFFFFF' }}>{word}</span></React.Fragment>; })}</div>)}
    </div>
  </div>;
};
