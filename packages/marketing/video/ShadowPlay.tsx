import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { EASE, ease, seeded } from './premium/motion.js';
import { Caption, FONT_CSS } from './premium/pilotCaption.js';
import { B_CAPS, B_FPS, B_PAL, BASE_Y, CY, PAN_WINDOWS, ROUNDS, cameraAt, lightAt, litAmount, shadowMatrix } from './premium/shadowScript.js';

/** "Name the tool from its shadow": one hard amber light, three tools seen only as cast shadows.
 * Each shadow is the tool's silhouette under one affine map of the light (premium/shadowScript.ts), so it stretches and turns like a real one.
 */
export interface ShadowPlayProps { audio: string | null }
const { char, amber, amberDeep, cream } = B_PAL;

// Tool silhouettes in (u, v = -z) object space. Holes are subpaths filled evenodd.
const ellipsePath = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
const slot = (x: number, zc: number, h: number) => `M${x - 6} ${-(zc + h / 2) + 6}a6 6 0 0 1 12 0v${h - 12}a6 6 0 0 1 -12 0Z`;
const circle = (cx: number, cy: number, r: number) => ellipsePath(cx, cy, r, r);

const CROCK = 'M-64 0L-72 -98L-82 -98L-82 -118L82 -118L82 -98L72 -98L64 0Z';
const WHISK_LOOPS = [104, 86, 62, 36].map((w) => `M0 -256C${w * 1.25} -270 ${w * 1.1} -372 0 -400C${-w * 1.1} -372 ${-w * 1.25} -270 0 -256Z`);
const WHISK_HANDLE = 'M-17 -118L17 -118L11 -250L-11 -250Z';
const SPOON_HANDLE = 'M-9 -118L9 -118L15 -250L-15 -250Z';
const SPOON_BOWL = ellipsePath(0, -330, 66, 92) + [[-34, 74], [-17, 100], [0, 118], [17, 100], [34, 74]].map(([x, h]) => slot(x!, 330, h!)).join('');
const GRATER_BODY = (() => {
  let d = 'M-96 -14L-76 -340L76 -340L96 -14Z';
  for (let r = 0; r < 7; r++) {
    const z = 56 + r * 40, half = 96 - (96 - 76) * ((z - 14) / 326) - 24, step = 33;
    const n = Math.floor((half * 2) / step) + 1, start = -((n - 1) * step) / 2 + (r % 2 ? step / 2 : 0);
    for (let i = 0; i < n; i++) { const x = start + i * step; if (Math.abs(x) <= half) d += circle(x, -z, 8.5); }
  }
  return d;
})();
const GRATER_RIM = 'M-100 0H100V-16H-100Z';
const GRATER_HANDLE = 'M-54 -338C-54 -432 54 -432 54 -338';

export const Tool: React.FC<{ id: 'whisk' | 'spoon' | 'grater'; mode: 'shadow' | 'lit'; pot?: boolean }> = ({ id, mode, pot = true }) => {
  const sh = mode === 'shadow';
  const F = (lit: string) => (sh ? '#0A0705' : lit);
  const steel = 'url(#steel)';
  if (id === 'whisk') {
    return (
      <g>
        {pot && <path d={CROCK} fill={F('url(#ceramic)')} stroke={sh ? 'none' : '#4A2A17'} strokeWidth={4} />}
        <path d={WHISK_HANDLE} fill={F('#8B5A34')} /><rect x={-19} y={-264} width={38} height={16} rx={5} fill={F(steel)} />
        {WHISK_LOOPS.map((d, i) => <path key={i} d={d} fill="none" stroke={F('#F3EDE0')} strokeWidth={7} strokeLinejoin="round" />)}
        <path d="M0 -256V-400" stroke={F('#F3EDE0')} strokeWidth={6} />
      </g>
    );
  }
  if (id === 'spoon') {
    return (
      <g>
        {pot && <path d={CROCK} fill={F('url(#ceramic)')} stroke={sh ? 'none' : '#4A2A17'} strokeWidth={4} />}
        <path d={SPOON_HANDLE} fill={F(steel)} /><path d={SPOON_BOWL} fill={F(steel)} fillRule="evenodd" />
      </g>
    );
  }
  return (
    <g>
      <path d={GRATER_BODY} fill={F(steel)} fillRule="evenodd" /><path d={GRATER_RIM} fill={F('#8E887B')} />
      <path d={GRATER_HANDLE} fill="none" stroke={F('#7A4A2A')} strokeWidth={18} strokeLinecap="round" />
    </g>
  );
};

const rng = seeded(11);
const GRAIN = Array.from({ length: 70 }, () => ({ x: rng() * 480, w: 0.8 + rng() * 2.2, o: 0.2 + rng() * 0.4, y0: rng() * 400, h: 120 + rng() * 280 }));

const Round: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const r = ROUNDS[i]!;
  const { phi, e } = lightAt(i, t), lit = litAmount(i, t);
  const m = shadowMatrix(phi, e, r.x0).join(' ');
  const dirDeg = (-Math.atan2(Math.sin((phi * Math.PI) / 180) * 0.62, Math.cos((phi * Math.PI) / 180)) * 180) / Math.PI;
  const lx = r.x0 - Math.cos((phi * Math.PI) / 180) * 220, ly = BASE_Y - 250 + Math.sin((phi * Math.PI) / 180) * 160;
  return (
    <g>
      <rect x={r.x0 - 542} y={-900} width={1084} height={3400} fill="url(#planks)" />
      <rect x={r.x0 - 542} y={-900} width={1084} height={3400} fill={char} opacity={0.12} />
      <ellipse cx={lx} cy={ly} rx={1000} ry={1100} fill="url(#pool)" />
      <ellipse cx={r.x0} cy={BASE_Y - 330} rx={760} ry={780} fill="url(#pool)" opacity={lit * 0.9} />
      {/* raking beams, parallel to the shadow */}
      <g transform={`translate(${r.x0} ${BASE_Y}) rotate(${dirDeg})`} opacity={0.9 * (1 - lit)}>
        {[-460, -300, -150, 0, 150, 300, 460].map((oy, k) => <rect key={k} x={-1700} y={oy - 12 - (k % 3) * 8} width={3400} height={24 + (k % 3) * 16} fill="url(#beam)" opacity={0.05 + 0.04 * ((k * 5) % 3)} />)}
      </g>
      {/* the shadow: sharp at the foot, soft at the far end */}
      <g transform={`matrix(${m})`} opacity={1 - 0.7 * lit}>
        <g mask="url(#mSharp)"><g opacity={0.92}><Tool id={r.id} mode="shadow" /></g></g>
        <g mask="url(#mSoft)" filter="url(#penumbra)"><g opacity={0.92}><Tool id={r.id} mode="shadow" /></g></g>
      </g>
      <ellipse cx={r.x0} cy={BASE_Y} rx={120 + 40 * lit} ry={20} fill="#000" opacity={0.35} />
      <g transform={`translate(${r.x0} ${BASE_Y})`} opacity={lit}>
        <ellipse cx={0} cy={-210} rx={300} ry={330} fill="url(#bloom)" opacity={0.7} />
        <Tool id={r.id} mode="lit" />
      </g>
    </g>
  );
};

export const ShadowPlay: React.FC<ShadowPlayProps> = ({ audio }) => {
  const f = useCurrentFrame();
  const t = f / B_FPS;
  const cam = cameraAt(t);
  const pan = PAN_WINDOWS.reduce((a, [p0, p1]) => (t >= p0 && t < p1 ? Math.sin(((t - p0) / (p1 - p0)) * Math.PI) : a), 0);
  const macro = Math.min(1, Math.max(0, (cam.scale - 1.35) / 2.85));
  const end = ease(t, [29.4, 30.2], [0, 1], EASE.settle), pen = ease(t, [29.9, 30.8], [0, 1], EASE.pen);
  return (
    <AbsoluteFill style={{ background: char }}>
      {audio && <Audio src={staticFile(audio)} />}
      <style>{FONT_CSS(staticFile)}</style>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <pattern id="planks" width={480} height={400} patternUnits="userSpaceOnUse">
            {['#3A2D22', '#2A2018', '#40322A', '#2C2219'].map((c, i) => <rect key={i} x={i * 120} y={0} width={120} height={400} fill={c} />)}
            {GRAIN.map((g, i) => <rect key={i} x={g.x} y={g.y0} width={g.w} height={g.h} fill="#120C08" opacity={g.o} />)}
            {[120, 240, 360, 480].map((x) => <rect key={x} x={x - 2} y={0} width={4} height={400} fill="#0B0705" opacity={0.7} />)}
          </pattern>
          <radialGradient id="pool"><stop offset="0" stopColor={amber} stopOpacity="0.62" /><stop offset="0.55" stopColor={amberDeep} stopOpacity="0.4" /><stop offset="1" stopColor={amberDeep} stopOpacity="0" /></radialGradient>
          <radialGradient id="bloom"><stop offset="0" stopColor="#FFE2A8" stopOpacity="0.85" /><stop offset="1" stopColor="#FFB347" stopOpacity="0" /></radialGradient>
          <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={amber} stopOpacity="0" /><stop offset="0.4" stopColor="#FFD08A" stopOpacity="1" /><stop offset="1" stopColor={amber} stopOpacity="0" /></linearGradient>
          <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8F8A80" /><stop offset="0.35" stopColor="#F2ECDF" /><stop offset="0.7" stopColor="#B7B1A4" /><stop offset="1" stopColor="#77726A" /></linearGradient>
          <linearGradient id="ceramic" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6E4026" /><stop offset="0.4" stopColor="#C98550" /><stop offset="1" stopColor="#6A3D24" /></linearGradient>
          <linearGradient id="gSharp" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={-460}><stop offset="0" stopColor="#fff" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0.08" /></linearGradient>
          <linearGradient id="gSoft" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={-460}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.45" /><stop offset="1" stopColor="#fff" stopOpacity="0.92" /></linearGradient>
          <mask id="mSharp" maskUnits="userSpaceOnUse" x={-700} y={-800} width={1400} height={900}><rect x={-700} y={-800} width={1400} height={900} fill="url(#gSharp)" /></mask>
          <mask id="mSoft" maskUnits="userSpaceOnUse" x={-700} y={-800} width={1400} height={900}><rect x={-700} y={-800} width={1400} height={900} fill="url(#gSoft)" /></mask>
          <filter id="penumbra" filterUnits="userSpaceOnUse" x={-700} y={-800} width={1400} height={900}><feGaussianBlur stdDeviation={15} /></filter>
          <radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></radialGradient>
          <linearGradient id="scrimTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B0806" stopOpacity="0.9" /><stop offset="0.7" stopColor="#0B0806" stopOpacity="0.6" /><stop offset="1" stopColor="#0B0806" stopOpacity="0" /></linearGradient>
          <linearGradient id="scrimBot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0B0806" stopOpacity="0.85" /><stop offset="1" stopColor="#0B0806" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width={1080} height={1920} fill={char} />
        <g style={{ filter: pan > 0.02 ? `blur(${(pan * 5).toFixed(1)}px)` : undefined }}>
          <g transform={`translate(540 ${CY}) scale(${cam.scale.toFixed(4)}) translate(${(-cam.fx).toFixed(2)} ${(-cam.fy).toFixed(2)})`}>
            {ROUNDS.map((_, i) => <Round key={i} i={i} t={t} />)}
          </g>
        </g>
        <rect width={1080} height={1920} fill="url(#vig)" opacity={0.6 + 0.4 * macro} />
        <rect x={0} y={0} width={1080} height={560} fill="url(#scrimTop)" />
        <rect x={0} y={1000} width={1080} height={920} fill="url(#scrimBot)" opacity={0.3} />
        <g opacity={end} transform="translate(668 290)">
          <image href={staticFile('brand/recipefix-mark-512.png')} width={42} height={42} />
          <text x={58} y={32} fontFamily="Inter" fontWeight={600} fontSize={32} fill={cream}>RecipeFix</text>
          <path d="M56 44 q34 -8 68 0 t76 -2" fill="none" stroke="#E27C57" strokeWidth={4} strokeLinecap="round" strokeDasharray="220" strokeDashoffset={220 * (1 - pen)} />
        </g>
      </svg>
      {B_CAPS.map((c) => <Caption key={c.id} cap={c} fps={B_FPS} />)}
    </AbsoluteFill>
  );
};
