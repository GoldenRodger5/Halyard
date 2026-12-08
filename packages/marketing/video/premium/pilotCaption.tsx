import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE, ease } from './motion.js';
import type { Cap } from './pilotText.js';

/** One caption: words rise and settle in turn, the block fades as it leaves. `pre` captions are fully in on their first frame. */
export const Caption: React.FC<{ cap: Cap; fps: number }> = ({ cap, fps }) => {
  const t = useCurrentFrame() / fps;
  if (t < cap.from - 0.001 || t >= cap.to) return null;
  const words = cap.text.split(' ');
  const stagger = cap.stagger ?? 0.07;
  const out = ease(t, [cap.to - 0.28, cap.to], [1, 0], EASE.exit);
  return (
    <div
      style={{
        position: 'absolute', left: cap.x, top: cap.y, width: cap.w, opacity: out,
        fontFamily: cap.family === 'serif' ? 'Instrument Serif' : 'Inter', fontWeight: cap.family === 'serif' ? 400 : cap.weight ?? 600,
        fontSize: cap.size, lineHeight: cap.lh ?? 1.12, color: cap.color, textAlign: cap.align ?? 'left',
        textShadow: '0 2px 22px rgba(0,0,0,0.55)', letterSpacing: cap.family === 'serif' ? -0.5 : 0,
      }}
    >
      {words.map((w, i) => {
        const p = cap.pre ? 1 : ease(t, [cap.from + i * stagger, cap.from + i * stagger + 0.34], [0, 1], EASE.settle);
        return (
          <React.Fragment key={i}>
            <span style={{ display: 'inline-block', opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * cap.size * 0.28}px)` }}>{w}</span>
            {i < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const FONT_CSS = (staticFile: (p: string) => string) => `
@font-face{font-family:'Inter';font-weight:400;src:url('${staticFile('fonts/Inter-Regular.woff')}') format('woff');font-display:block}
@font-face{font-family:'Inter';font-weight:600;src:url('${staticFile('fonts/Inter-SemiBold.woff')}') format('woff');font-display:block}
@font-face{font-family:'Instrument Serif';font-weight:400;src:url('${staticFile('fonts/InstrumentSerif-Regular.ttf')}') format('truetype');font-display:block}
@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;src:url('${staticFile('fonts/InstrumentSerif-Italic.woff2')}') format('woff2');font-display:block}
`;
