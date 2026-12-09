import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { EASE, ease } from './premium/motion.js';
import { Caption, FONT_CSS } from './premium/pilotCaption.js';
import { Brand } from './kit.js';
import { Tool } from './ShadowPlay.js';
import { FAIR_ROUNDS, SF_CAPS, SF_FPS, SF_PAL, mapAt, revealAmount, roundIndexAt } from './premium/shadowFairScript.js';

/** "Name the tool from its shadow", the harder re-cut. Tools hang from a rail and cast a distorted shadow on a lit wall; the reveal eases the
 * distortion back to nothing so the shadow collapses into the lit tool. Every frame is a function of time only. */
export interface ShadowFairProps { audio: string | null }
const { wall, amber, amberDeep, cream, ink } = SF_PAL;
const HOOK_Y = 850, HOOK_X = 540;
/** Where each tool's hang point is in its own (y up negative) drawing, and the scale that keeps it inside the stage. */
const HANG: Record<'whisk' | 'spoon' | 'grater', { flip: boolean; at: number; k: number }> = { whisk: { flip: true, at: 118, k: 1.3 }, spoon: { flip: true, at: 118, k: 1.22 }, grater: { flip: false, at: 418, k: 1.0 } };
const hangTransform = (id: 'whisk' | 'spoon' | 'grater') => { const h = HANG[id]; return h.flip ? `scale(${h.k} ${-h.k}) translate(0 ${h.at})` : `scale(${h.k}) translate(0 ${h.at})`; };

const Chips: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const r = FAIR_ROUNDS[i]!;
  if (r.choices === null) return null;
  const inK = ease(t, [r.choices, r.choices + 0.5], [0, 1], EASE.settle), out = ease(t, [r.revealEnd + 0.2, r.revealEnd + 0.6], [1, 0], EASE.exit);
  const W = 300, G = 14, x0 = (1080 - 3 * W - 2 * G) / 2;
  return (
    <g opacity={inK * out}>
      {r.options.map((o, k) => {
        const hit = k === r.answer && t > r.revealAt + 0.6, dim = t > r.revealAt + 0.6 && k !== r.answer;
        const words = o.split(' ');
        return (
          <g key={o} opacity={dim ? 0.3 : 1} transform={`translate(${x0 + k * (W + G)} ${1330 + (1 - inK) * 24})`}>
            <rect width={W} height={140} rx={26} fill={hit ? amber : 'rgba(246,235,217,0.1)'} stroke={hit ? amber : 'rgba(246,235,217,0.55)'} strokeWidth={4} />
            {words.map((w, j) => <text key={j} x={W / 2} y={70 + (j - (words.length - 1) / 2) * 52 + 15} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={words.length > 1 ? 46 : 52} fill={hit ? ink : cream}>{w}</text>)}
          </g>
        );
      })}
    </g>
  );
};
const Countdown: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const r = FAIR_ROUNDS[i]!;
  if (r.choices === null) return null;
  const left = r.revealAt - t;
  if (left <= 0 || left > 3) return null;
  const n = Math.ceil(left), frac = left - Math.floor(left) || 1;
  return <g transform="translate(900 950)"><circle r={78} fill="rgba(10,7,5,0.55)" /><circle r={78} fill="none" stroke={amber} strokeWidth={8} strokeDasharray={`${490 * frac} 490`} transform="rotate(-90)" /><text textAnchor="middle" y={30} fontFamily="Inter" fontWeight={600} fontSize={92} fill={cream}>{n}</text></g>;
};
const Round: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const r = FAIR_ROUNDS[i]!;
  const m = mapAt(i, t), u = revealAmount(i, t);
  const vis = Math.min(ease(t, [r.from, r.from + (i === 0 ? 0.01 : 0.4)], [0, 1], EASE.inOut), ease(t, [r.to - 0.4, r.to], [1, 0], EASE.inOut));
  if (vis <= 0.001) return null;
  return (
    <g opacity={vis}>
      <g transform={`translate(${HOOK_X + m.dx} ${HOOK_Y}) matrix(${m.sx.toFixed(4)} 0 ${m.shear.toFixed(4)} ${m.sy.toFixed(4)} 0 0)`} opacity={1 - 0.55 * u} filter="url(#fairBlur)" style={{}}>
        <g transform={hangTransform(r.id)}><g opacity={0.94}><Tool id={r.id} mode="shadow" pot={false} /></g></g>
      </g>
      <g transform={`translate(${HOOK_X} ${HOOK_Y})`} opacity={u}><g transform={hangTransform(r.id)}><Tool id={r.id} mode="lit" pot={false} /></g></g>
      <Chips t={t} i={i} /><Countdown t={t} i={i} />
    </g>
  );
};

export const ShadowFair: React.FC<ShadowFairProps> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / SF_FPS, i = roundIndexAt(t);
  const m = mapAt(i, t), blur = m.blur;
  const swing = Math.sin(t * 0.7) * 40, endK = ease(t, [33.4, 34.2], [0, 1], EASE.settle);
  return (
    <AbsoluteFill style={{ background: wall }}>
      {audio && <Audio src={staticFile(audio)} />}
      <style>{FONT_CSS(staticFile)}</style>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="fairLight" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFE2A8" stopOpacity="0.95" /><stop offset="0.45" stopColor={amber} stopOpacity="0.62" /><stop offset="1" stopColor={amberDeep} stopOpacity="0" /></radialGradient>
          <linearGradient id="counter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A2A1D" /><stop offset="1" stopColor="#150E0A" /></linearGradient>
          <filter id="fairBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={blur} /></filter>
          <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8F8A80" /><stop offset="0.35" stopColor="#F2ECDF" /><stop offset="0.7" stopColor="#B7B1A4" /><stop offset="1" stopColor="#77726A" /></linearGradient>
          <linearGradient id="ceramic" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6E4026" /><stop offset="0.4" stopColor="#C98550" /><stop offset="1" stopColor="#6A3D24" /></linearGradient>
          <radialGradient id="fairVig" cx="0.5" cy="0.45" r="0.8"><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></radialGradient>
        </defs>
        <rect width={1080} height={1920} fill={wall} />
        <ellipse cx={540 + swing} cy={1000} rx={820} ry={900} fill="url(#fairLight)" />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={0} y={380 + k * 230} width={1080} height={3} fill="#000" opacity={0.12} />)}
        <rect x={0} y={1500} width={1080} height={420} fill="url(#counter)" /><rect x={0} y={1496} width={1080} height={8} fill="#6A4A2E" opacity={0.8} />
        <rect x={150} y={HOOK_Y - 52} width={780} height={26} rx={10} fill="#3A2A1D" stroke="#0A0705" strokeWidth={3} />
        <circle cx={HOOK_X} cy={HOOK_Y - 20} r={13} fill="none" stroke="#B7B1A4" strokeWidth={7} />
        {FAIR_ROUNDS.map((_, k) => <Round key={k} t={t} i={k} />)}
        <rect width={1080} height={1920} fill="url(#fairVig)" />
        <g opacity={endK}><rect width={1080} height={1920} fill={wall} opacity={0.55} /></g>
      </svg>
      {SF_CAPS.map((c) => <Caption key={c.id} cap={c} fps={SF_FPS} />)}
      <div style={{ position: 'absolute', left: 120, top: 1400, opacity: endK }}><Brand wordmark="RecipeFix" mark="brand/recipefix-mark-512.png" size={96} color={cream} /></div>
    </AbsoluteFill>
  );
};
