import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { EASE, ease, seeded } from './premium/motion.js';
import { Caption, FONT_CSS } from './premium/pilotCaption.js';
import { Brand } from './kit.js';
import { FULL_FOLD, OC_CAPS, OC_FPS, OC_PAL, OC_SCENES, ONION_BULB, ONION_RINGS, REVEAL_AT, gaugeFraction, type OcSceneId } from './premium/onionCutScript.js';

/** "Who builds the onion's tears?", the 36 s re-cut: a drawn onion, a three-step chain that gains its missing middle, a log gauge, and the honest ending.
 * Silent: type and synthesized foley carry it. Every scene is a function of time only. */
export interface OnionCutProps { audio: string | null }
const { ink, navy, saffron, terracotta, cream, mute, skin } = OC_PAL;
const rng = seeded(5);
const DROPS = Array.from({ length: 9 }, () => ({ a: (rng() - 0.5) * 1.5, s: 0.6 + rng() * 0.8, p: rng() * 4 }));
const win = (t: number, a: number, b: number, fade = 0.35) => Math.min(ease(t, [a, a + fade], [0, 1], EASE.inOut), ease(t, [b - fade, b], [1, 0], EASE.inOut));
const pop = (t: number, at: number, len = 0.45) => ease(t, [at, at + len], [0, 1], EASE.settle);
const sc = (id: OcSceneId) => OC_SCENES.find((s) => s.id === id)!;

/** A yellow onion cut in half: papery skin round the rim, a cream face with concentric rings, a sprout and a root tuft. */
const Onion: React.FC<{ x: number; y: number; k: number; t: number; rot?: number; fume?: number }> = ({ x, y, k, t, rot = 0, fume = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
    <ellipse cx={0} cy={262} rx={190} ry={22} fill="#000" opacity={0.28} />
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-40 + i * 10} 238 q${(i - 4) * 5} 34 ${(i - 4) * 9} 58`} stroke="#E8D8B4" strokeWidth={4} fill="none" strokeLinecap="round" />)}
    <path d={ONION_BULB} fill="url(#ocSkin)" stroke="#6B3E14" strokeWidth={7} strokeLinejoin="round" />
    <g transform="scale(0.9)"><path d={ONION_BULB} fill="#FBF1D6" stroke="#E7D3A0" strokeWidth={5} /></g>
    {ONION_RINGS.slice(1).map((s, i) => <path key={i} d={ONION_BULB} transform={`scale(${s})`} fill={i % 2 ? '#FBF1D6' : '#F3E3B8'} stroke="#D9BC78" strokeWidth={6 / s} opacity={0.95} />)}
    <path d="M-150 -60 C-190 20 -168 110 -120 168" fill="none" stroke="#F6C77A" strokeWidth={9} strokeLinecap="round" opacity={0.55} />
    <path d="M0 -262 C-10 -296 8 -318 24 -330" fill="none" stroke="#6B3E14" strokeWidth={8} strokeLinecap="round" />
    {fume > 0 && DROPS.map((d, i) => {
      const u = ((t * 0.55 * d.s + d.p) % 3) / 3, px = d.a * 300 * u + (d.a > 0 ? 40 : -40), py = -280 - 380 * u + 160 * u * u;
      return <path key={i} transform={`translate(${px} ${py}) scale(${1.1 - 0.4 * u})`} d="M0 -26 C14 -4 20 8 20 18 A20 20 0 1 1 -20 18 C-20 8 -14 -4 0 -26 Z" fill="#9AD8F2" stroke="#E8F7FF" strokeWidth={4} opacity={fume * (1 - u) * 0.95} />;
    })}
  </g>
);

const Tile: React.FC<{ x: number; y: number; w: number; h: number; lines: string[]; fill: string; color: string; k?: number; dash?: boolean; size?: number; stroke?: string; glow?: boolean }> = ({ x, y, w, h, lines, fill, color, k = 1, dash, size = 54, stroke, glow }) => (
  <g transform={`translate(${x + w / 2} ${y + h / 2}) scale(${0.9 + 0.1 * k}) translate(${-(x + w / 2)} ${-(y + h / 2)})`} opacity={k}>
    {glow && <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={30} fill={saffron} opacity={0.28} />}
    <rect x={x} y={y} width={w} height={h} rx={22} fill={fill} stroke={stroke ?? 'none'} strokeWidth={stroke ? 6 : 0} strokeDasharray={dash ? '14 12' : undefined} />
    {lines.map((l, i) => <text key={i} x={x + w / 2} y={y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.12 + size * 0.34} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={size} fill={color}>{l}</text>)}
  </g>
);
const Arrow: React.FC<{ x: number; y0: number; y1: number; k: number; color?: string }> = ({ x, y0, y1, k, color = cream }) => (
  <g opacity={k}><line x1={x} y1={y0} x2={x} y2={y0 + (y1 - y0) * k - 22} stroke={color} strokeWidth={9} strokeLinecap="round" /><path d={`M${x - 24} ${y0 + (y1 - y0) * k - 30} L${x} ${y0 + (y1 - y0) * k} L${x + 24} ${y0 + (y1 - y0) * k - 30}`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /></g>
);
const Chip: React.FC<{ x: number; y: number; text: string; fill: string; color: string; k?: number; size?: number }> = ({ x, y, text, fill, color, k = 1, size = 46 }) => {
  const w = text.length * size * 0.56 + 52;
  return <g transform={`translate(${x} ${y}) scale(${k})`} opacity={Math.min(1, k * 2)}><rect x={0} y={-size * 0.82} width={w} height={size * 1.4} rx={size * 0.7} fill={fill} /><text x={w / 2} y={size * 0.2} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={size} fill={color}>{text}</text></g>;
};
const Rings: React.FC<{ t: number; at: number; x: number; y: number; color: string }> = ({ t, at, x, y, color }) => (
  <g>{[0, 0.14, 0.28].map((d, i) => { const u = ease(t, [at + d, at + d + 0.9], [0, 1], EASE.settle); return <circle key={i} cx={x} cy={y} r={60 + 360 * u} fill="none" stroke={color} strokeWidth={10 * (1 - u)} opacity={(1 - u) * 0.8} />; })}</g>
);

const STAGE_DROP = 190;
const COL_X = 160, COL_W = 760, TH = 124, Y1 = 590, Y2 = 806, Y3 = 1022;
const SceneHook: React.FC<{ t: number }> = ({ t }) => {
  const a = win(t, 0, 3.4, 0.3), rise = 1 + 0.04 * Math.sin(t * 1.4);
  return <g opacity={Math.max(a, t < 0.3 ? 1 : 0)}><Onion x={540} y={830} k={1.28 * rise} t={t} rot={-4 + t * 0.8} fume={ease(t, [0.3, 1.2], [0, 1], EASE.settle)} /></g>;
};
const SceneBook: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('book'), a = win(t, s.from, s.to);
  const k1 = pop(t, 3.4), k2 = pop(t, 3.9), k3 = pop(t, 4.4), a1 = pop(t, 3.8, 0.5), a2 = pop(t, 4.3, 0.5);
  return (
    <g opacity={a}>
      <Tile x={COL_X} y={Y1} w={COL_W} h={TH} lines={['Sulfur precursor']} fill={cream} color={navy} k={k1} />
      <Arrow x={540} y0={Y1 + TH + 6} y1={Y2 - 8} k={a1} /><Chip x={580} y={(Y1 + TH + Y2) / 2 + 12} text="alliinase" fill={navy} color={cream} k={a1} />
      <Tile x={COL_X} y={Y2} w={COL_W} h={TH} lines={['?']} fill="rgba(244,234,216,0.06)" color={saffron} k={k2} dash stroke={mute} size={92} />
      <Arrow x={540} y0={Y2 + TH + 6} y1={Y3 - 8} k={a2} /><Chip x={580} y={(Y2 + TH + Y3) / 2 + 12} text="alliinase" fill={navy} color={cream} k={a2} />
      <Tile x={COL_X} y={Y3} w={COL_W} h={TH} lines={['Tear factor']} fill={cream} color={navy} k={k3} />
    </g>
  );
};
const SceneReveal: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('reveal'), a = win(t, s.from, s.to);
  const lfs = pop(t, REVEAL_AT, 0.5), mid = pop(t, REVEAL_AT + 0.3, 0.5), glow = 0.6 + 0.4 * Math.sin((t - REVEAL_AT) * 5);
  return (
    <g opacity={a}>
      <Tile x={COL_X} y={Y1} w={COL_W} h={TH} lines={['Sulfur precursor']} fill={cream} color={navy} />
      <Arrow x={540} y0={Y1 + TH + 6} y1={Y2 - 8} k={1} /><Chip x={580} y={(Y1 + TH + Y2) / 2 + 12} text="alliinase" fill={navy} color={cream} />
      <Tile x={COL_X} y={Y2} w={COL_W} h={TH} lines={mid > 0.5 ? ['Unstable acid'] : ['?']} fill={mid > 0.5 ? terracotta : 'rgba(244,234,216,0.06)'} color={mid > 0.5 ? ink : saffron} k={1} dash={mid <= 0.5} stroke={mid > 0.5 ? undefined : mute} size={mid > 0.5 ? 54 : 92} />
      <Arrow x={540} y0={Y2 + TH + 6} y1={Y3 - 8} k={1} />
      <g opacity={lfs} transform={`translate(0 ${(1 - lfs) * 18})`}><Chip x={580} y={(Y2 + TH + Y3) / 2 + 20} text="LFS" fill={saffron} color={ink} k={0.9 + 0.3 * lfs} size={64} /></g>
      <circle cx={540} cy={(Y2 + TH + Y3) / 2} r={150} fill={saffron} opacity={0.12 * glow * lfs} />
      <Tile x={COL_X} y={Y3} w={COL_W} h={TH} lines={['Tear factor']} fill={cream} color={navy} />
      <Rings t={t} at={REVEAL_AT} x={760} y={(Y2 + TH + Y3) / 2} color={saffron} />
    </g>
  );
};

const G = { cx: 540, cy: 900, r: 330 };
const gp = (f: number, r = G.r) => { const ang = Math.PI * (1 - f); return { x: G.cx + Math.cos(ang) * r, y: G.cy - Math.sin(ang) * r }; };
const SceneDial: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('dial'), a = win(t, s.from, s.to);
  const enter = pop(t, 12.6, 0.6);
  const fold = Math.exp(ease(t, [13.8, 16.6], [0, Math.log(FULL_FOLD)], EASE.camera));
  const f = gaugeFraction(fold), tip = gp(f, G.r - 40);
  const tremor = f < 0.995 ? Math.sin(t * 33) * 0.012 * (1 - f) : Math.sin(t * 18) * 0.004;
  const tip2 = gp(Math.min(1, f + tremor), G.r - 40);
  const ticks = [1, 10, 100, 1000];
  return (
    <g opacity={a}>
      <g opacity={enter} transform={`translate(540 ${G.cy}) scale(${0.9 + 0.1 * enter}) translate(-540 ${-G.cy})`}>
        <path d={`M ${gp(0, G.r + 34).x} ${gp(0, G.r + 34).y} A ${G.r + 34} ${G.r + 34} 0 0 1 ${gp(1, G.r + 34).x} ${gp(1, G.r + 34).y} L ${gp(1, G.r - 120).x} ${gp(1, G.r - 120).y} A ${G.r - 120} ${G.r - 120} 0 0 0 ${gp(0, G.r - 120).x} ${gp(0, G.r - 120).y} Z`} fill={cream} />
        <path d={`M ${gp(0, G.r - 40).x} ${gp(0, G.r - 40).y} A ${G.r - 40} ${G.r - 40} 0 0 1 ${gp(f, G.r - 40).x} ${gp(f, G.r - 40).y}`} fill="none" stroke={saffron} strokeWidth={38} strokeLinecap="round" opacity={0.9} />
        {ticks.map((v) => { const ff = gaugeFraction(v), p0 = gp(ff, G.r + 14), p1 = gp(ff, G.r - 100), pl = gp(ff, G.r + 88); return <g key={v}><line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={navy} strokeWidth={6} opacity={0.6} /><text x={pl.x} y={pl.y + 14} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={44} fill={cream}>{v === 1000 ? '1,000' : v}</text></g>; })}
        <line x1={G.cx} y1={G.cy} x2={tip2.x} y2={tip2.y} stroke={navy} strokeWidth={16} strokeLinecap="round" /><circle cx={G.cx} cy={G.cy} r={34} fill={terracotta} stroke={navy} strokeWidth={8} />
        <text x={G.cx} y={G.cy + 120} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={52} fill={cream}>times less LFS activity</text>
        <text x={G.cx} y={G.cy - 120} textAnchor="middle" fontFamily="Instrument Serif" fontSize={150} fill={ink}>{fold < 9.5 ? fold.toFixed(1) : Math.round(fold).toLocaleString('en-US')}{f >= 0.999 ? '' : ''}</text>
      </g>
      {f >= 0.999 && <Rings t={t} at={16.6} x={G.cx} y={G.cy - 150} color={saffron} />}
    </g>
  );
};
const SceneSmell: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('smell'), a = win(t, s.from, s.to);
  const fume = ease(t, [19.6, 21.0], [1, 0], EASE.exit), ring = pop(t, 21.4, 0.6);
  return (
    <g opacity={a}>
      <Onion x={540} y={850} k={1.05} t={t} rot={t * 0.6} fume={fume} />
      <g opacity={ring}><circle cx={540} cy={840} r={330 + 14 * ring} fill="none" stroke={saffron} strokeWidth={10} strokeDasharray="22 16" opacity={0.9} /></g>
    </g>
  );
};
const SceneMoved: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('moved'), a = win(t, s.from, s.to);
  const A_X = 60, A_W = 440, B_X = 580, B_W = 440, TH2 = 118;
  const y1 = 590, y2 = 790, y3 = 990;
  const k1 = pop(t, 23.4), k2 = pop(t, 23.6), k3 = pop(t, 23.8), strike = pop(t, 24.6, 0.4), branch = ease(t, [25.2, 26.4], [0, 1], EASE.pen), kb = pop(t, 26.4, 0.5), dimT = ease(t, [24.8, 25.6], [1, 0.4], EASE.inOut), pulse = 1 + 0.03 * Math.sin((t - 27) * 6) * pop(t, 27.2);
  const tag = pop(t, 27.8, 0.5);
  return (
    <g opacity={a}>
      <Tile x={A_X} y={y1} w={A_W} h={TH2} lines={['Sulfur precursor']} fill={cream} color={navy} k={k1} size={44} />
      <Arrow x={A_X + A_W / 2} y0={y1 + TH2 + 6} y1={y2 - 8} k={k1} />
      <Tile x={A_X} y={y2} w={A_W} h={TH2} lines={['Unstable acid']} fill={terracotta} color={ink} k={k2} size={46} />
      <g opacity={dimT}><Arrow x={A_X + A_W / 2} y0={y2 + TH2 + 6} y1={y3 - 8} k={k3} /></g>
      <Chip x={A_X + A_W / 2 + 34} y={(y2 + TH2 + y3) / 2 + 16} text="LFS" fill={saffron} color={ink} k={k3} size={44} />
      <g opacity={strike}><line x1={A_X + A_W / 2 - 40} y1={(y2 + TH2 + y3) / 2 - 24} x2={A_X + A_W / 2 + 120} y2={(y2 + TH2 + y3) / 2 + 44} stroke={cream} strokeWidth={12} strokeLinecap="round" /><line x1={A_X + A_W / 2 + 120} y1={(y2 + TH2 + y3) / 2 - 24} x2={A_X + A_W / 2 - 40} y2={(y2 + TH2 + y3) / 2 + 44} stroke={cream} strokeWidth={12} strokeLinecap="round" /></g>
      <g opacity={dimT}><Tile x={A_X} y={y3} w={A_W} h={TH2} lines={['Tear factor']} fill={cream} color={navy} k={k3} size={46} /></g>
      <g opacity={branch}><line x1={A_X + A_W + 6} y1={y2 + TH2 / 2} x2={A_X + A_W + 6 + (B_X - A_X - A_W - 30) * branch} y2={y2 + TH2 / 2} stroke={saffron} strokeWidth={12} strokeLinecap="round" /><path d={`M${B_X - 52} ${y2 + TH2 / 2 - 24} L${B_X - 24} ${y2 + TH2 / 2} L${B_X - 52} ${y2 + TH2 / 2 + 24}`} fill="none" stroke={saffron} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={branch > 0.95 ? 1 : 0} /></g>
      <g transform={`translate(${B_X + B_W / 2} ${y2 + TH2 / 2}) scale(${pulse}) translate(${-(B_X + B_W / 2)} ${-(y2 + TH2 / 2)})`}><Tile x={B_X} y={y2 - 20} w={B_W} h={TH2 + 40} lines={['More sulfur', 'compounds']} fill={saffron} color={ink} k={kb} size={46} glow /></g>
      <g opacity={tag}><rect x={B_X} y={y3 - 6} width={B_W} height={TH2 + 12} rx={22} fill="none" stroke={mute} strokeWidth={5} strokeDasharray="12 10" /><rect x={B_X + 28} y={y3 + 30} width={44} height={44} rx={8} fill="none" stroke={cream} strokeWidth={6} /><text x={B_X + 94} y={y3 + 50} fontFamily="Inter" fontWeight={600} fontSize={40} fill={cream}>Taste tests</text><text x={B_X + 94} y={y3 + 94} fontFamily="Inter" fontWeight={400} fontSize={34} fill={mute}>awaiting approval</text></g>
    </g>
  );
};
const SceneEnd: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('end'), a = ease(t, [s.from, s.from + 0.5], [0, 1], EASE.inOut);
  return <g opacity={a}><Onion x={540} y={1280} k={0.5} t={t} rot={-6} /></g>;
};

export const OnionCut: React.FC<OnionCutProps> = ({ audio }) => {
  const f = useCurrentFrame(), t = f / OC_FPS;
  const brandK = ease(t, [32.6, 33.4], [0, 1], EASE.settle);
  return (
    <AbsoluteFill style={{ background: ink }}>
      <style>{FONT_CSS(staticFile)}</style>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="ocBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ink} /><stop offset="0.55" stopColor={navy} /><stop offset="1" stopColor="#0F2142" /></linearGradient>
          <linearGradient id="ocSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EDB566" /><stop offset="0.6" stopColor={skin} /><stop offset="1" stopColor="#9C5E22" /></linearGradient>
          <radialGradient id="ocGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={saffron} stopOpacity="0.22" /><stop offset="1" stopColor={saffron} stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#ocBg)" />
        <circle cx={540} cy={840} r={560} fill="url(#ocGlow)" />
        <g opacity={0.14} transform={`translate(540 1560) rotate(${t * 1.2})`}>{Array.from({ length: 16 }, (_, i) => <ellipse key={i} rx={70 + i * 62} ry={(70 + i * 62) * 1.15} fill="none" stroke={saffron} strokeWidth={10} />)}</g>
        <g transform={`translate(0 ${STAGE_DROP})`}><SceneHook t={t} /><SceneBook t={t} /><SceneReveal t={t} /><SceneDial t={t} /><SceneSmell t={t} /><SceneMoved t={t} /></g><SceneEnd t={t} />
      </svg>
      {OC_CAPS.map((c) => <Caption key={c.id} cap={c} fps={OC_FPS} />)}
      <div style={{ position: 'absolute', left: 120, top: 780, opacity: brandK }}><Brand wordmark="RecipeFix" mark="brand/recipefix-mark-512.png" size={96} color={cream} /></div>
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
