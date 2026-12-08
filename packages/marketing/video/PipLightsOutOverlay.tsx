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
  const band = BANDS[c.band]; const size = c.small ? 54 : 78;
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, top: band.y0, height: band.y1 - band.y0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: size * 0.28, opacity: out, background: 'radial-gradient(ellipse at center, rgba(8,12,24,0.5) 0%, rgba(8,12,24,0) 72%)' }}>
      {words.map((w, i) => {
        const s = springStep(t - c.from - i * 0.07, 0.55, 20);
        return <span key={i} style={{ fontFamily: "'Instrument Serif'", fontSize: size, lineHeight: 1.0, color: '#FFF6E6', textShadow: '0 3px 14px rgba(8,12,24,0.95), 0 0 3px rgba(8,12,24,0.9)', opacity: Math.min(1, s * 3), transform: `translateY(${(1 - s) * 28}px) scale(${0.7 + 0.3 * s})` }}>{w}</span>;
      })}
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
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1000, textAlign: 'center', opacity: end, fontFamily: "'Instrument Serif'", color: '#FFF6E6', textShadow: '0 3px 14px rgba(8,12,24,0.95)' }}>
        <div style={{ fontSize: 96, lineHeight: 1.0 }}>Pip</div>
        <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 38, letterSpacing: 6, marginTop: 14 }}>KITCHEN DISASTERS</div>
        <div style={{ fontFamily: 'Inter', fontSize: 34, marginTop: 20, opacity: 0.9 }}>RecipeFix</div>
      </div>
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
