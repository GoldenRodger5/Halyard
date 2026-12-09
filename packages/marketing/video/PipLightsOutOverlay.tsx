import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { springStep } from './choreo/posePath.js';
import { FONTS } from './kit.js';

/** "Pip: Lights Out": the Blender picture with captions and an end card over it. A caption sits in the band the planner found clear of Pip for its whole window. */
export interface OverlayCaption { text: string; from: number; to: number; band: 'top' | 'low' | 'mid'; small?: boolean }
export interface PipLightsOutOverlayProps { video: string; audio: string | null; captions: OverlayCaption[]; endFrom: number }
export const BANDS = { top: { y0: 300, y1: 440 }, low: { y0: 1040, y1: 1180 }, mid: { y0: 570, y1: 670 } } as const;

const Caption: React.FC<{ c: OverlayCaption; t: number }> = ({ c, t }) => {
  if (t < c.from || t > c.to + 0.2) return null;
  const words = c.text.split(' ');
  const out = t > c.to ? Math.max(0, 1 - (t - c.to) / 0.2) : 1;
  const band = BANDS[c.band]; const size = c.small ? 64 : 58;
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: band.y0, height: band.y1 - band.y0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: out }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: size * 0.26, padding: '12px 30px', borderRadius: 34, background: 'rgba(8,12,24,0.72)', boxShadow: '0 4px 22px rgba(0,0,0,0.45)' }}>
        {words.map((w, i) => {
          const s = springStep(t - c.from - i * 0.07, 0.55, 20);
          return <span key={i} style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: size, lineHeight: 1.1, color: '#FFF6E6', opacity: Math.min(1, s * 3), transform: `translateY(${(1 - s) * 22}px) scale(${0.8 + 0.2 * s})` }}>{w}</span>;
        })}
      </div>
    </div>
  );
};

export const PipLightsOutOverlay: React.FC<PipLightsOutOverlayProps> = ({ video, audio, captions, endFrom }) => {
  const f = useCurrentFrame(); const t = f / 30;
  const end = Math.min(1, Math.max(0, (t - endFrom) / 0.5));
  return (
    <AbsoluteFill style={{ background: '#05080f' }}>
      <style>{FONTS}</style>
      <OffthreadVideo src={staticFile(video)} muted />
      {captions.map((c, i) => <Caption key={i} c={c} t={t} />)}
      <div style={{ position: 'absolute', inset: 0, background: '#0B1220', opacity: 0.96 * end }} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 700, textAlign: 'center', opacity: end, fontFamily: "'Instrument Serif'", color: '#FFF6E6' }}>
        <div style={{ fontSize: 150, lineHeight: 1.0 }}>Pip</div>
        <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 50, letterSpacing: 7, marginTop: 20 }}>KITCHEN DISASTERS</div>
        <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 48, marginTop: 40, color: '#E8A184' }}>RecipeFix</div>
        <div style={{ fontFamily: 'Inter', fontWeight: 400, fontSize: 44, lineHeight: 1.25, marginTop: 120, color: 'rgba(255,246,230,0.92)' }}>Animation with synthetic sound effects. No voice.</div>
      </div>
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
