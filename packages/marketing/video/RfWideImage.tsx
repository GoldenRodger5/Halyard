import React from 'react';
import { AbsoluteFill, staticFile } from 'remotion';
import { FONTS } from './kit.js';

/** A visual lesson for X, 1600 x 900: round pans drawn to true relative scale. Double the width, quadruple the area.
 * Area = pi x r x r; 1 inch = 30 px. Original art drawn in code; no photograph.
 */
export interface RfWideImageProps { [k: string]: never }

const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';
const INK = '#1F1A17', CREAM = '#F5EDE4', DEEP = '#A65336', LINE = 'rgba(31,26,23,0.12)';
const PX = 30;
const ROUNDS = [6, 8, 10, 12];
const area = (d: number) => Math.PI * (d / 2) ** 2;
const NUM: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1' };

export const RfWideImage: React.FC<RfWideImageProps> = () => {
  const baseline = 690;
  const gap = 56;
  const widths = ROUNDS.map((d) => d * PX);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (ROUNDS.length - 1);
  let x = (1600 - total) / 2;
  return (
    <AbsoluteFill style={{ background: CREAM }}>
      <style>{FONTS + `@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;src:url('${staticFile('fonts/InstrumentSerif-Italic.woff2')}') format('woff2');font-display:block}`}</style>
      <svg width={1600} height={900} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 54 }, (_, i) => <line key={`v${i}`} x1={i * PX} x2={i * PX} y1={0} y2={900} stroke={LINE} strokeWidth={1} />)}
        {Array.from({ length: 31 }, (_, i) => <line key={`h${i}`} y1={i * PX} y2={i * PX} x1={0} x2={1600} stroke={LINE} strokeWidth={1} />)}
      </svg>
      <div style={{ position: 'absolute', left: 80, top: 62, fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 3.4, color: DEEP, textTransform: 'uppercase' }}>Round pans, true to scale</div>
      <div style={{ position: 'absolute', left: 80, top: 100, width: 1440, fontFamily: SERIF, fontSize: 92, lineHeight: 1.0, color: INK }}>
        Double the width. <span style={{ fontStyle: 'italic', color: DEEP }}>Quadruple the pan.</span>
      </div>
      {ROUNDS.map((d, i) => {
        const w = widths[i]!;
        const left = x;
        x += w + gap;
        const hot = d === 6 || d === 12;
        return (
          <div key={d} style={{ position: 'absolute', left, top: baseline - w, width: w, height: w }}>
            <svg width={w} height={w} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              <circle cx={w / 2} cy={w / 2} r={w / 2 - 2} fill={hot ? 'rgba(193,113,79,0.34)' : 'rgba(193,113,79,0.14)'} stroke={hot ? DEEP : INK} strokeWidth={3.5} />
            </svg>
            <div style={{ position: 'absolute', left: 0, right: 0, top: w / 2 - 38, textAlign: 'center', ...NUM }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: d >= 10 ? 44 : 36, color: INK, letterSpacing: -0.5 }}>{d} in</div>
              <div style={{ fontFamily: SANS, fontSize: d >= 10 ? 36 : 30, color: 'rgba(31,26,23,0.82)' }}>{Math.round(area(d))} sq in</div>
            </div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 0, right: 0, top: baseline + 22, height: 3, background: INK, opacity: 0.0 }} />
      <div style={{ position: 'absolute', left: 80, right: 80, top: 726, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', fontFamily: SANS, ...NUM }}>
        <div style={{ fontSize: 40, lineHeight: 1.28, color: INK, maxWidth: 1000 }}>
          A 12 in round holds about <span style={{ fontWeight: 600, color: DEEP }}>4 times</span> a 6 in round ({Math.round(area(12))}{'\u00a0÷\u00a0'}{Math.round(area(6))}{'). Area is π\u00a0×\u00a0radius\u00a0×\u00a0radius.'}
        </div>
        <div style={{ fontSize: 36, lineHeight: 1.25, color: 'rgba(31,26,23,0.82)', textAlign: 'right', maxWidth: 400 }}>One grid square is 1 inch. Same batter depth assumed.</div>
      </div>
    </AbsoluteFill>
  );
};
