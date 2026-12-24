import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { EASE, ease, seeded } from './premium/motion.js';
import { Caption, FONT_CSS } from './premium/pilotCaption.js';
import { A_CAPS, A_FPS, A_PAL, A_SCENES, type SceneId } from './premium/onionScript.js';

/** "Who builds the tears?": an editorial documentary built from shapes and light. Seven settings, one story.
 * Every scene is a function of time only, so a frame renders the same wherever it is rendered.
 */
export interface OnionProps { audio: string | null }
const { ink, navy, saffron, terracotta, cream, mute } = A_PAL;
const rng = seeded(7);
const SEEDS = Array.from({ length: 120 }, () => ({ a: rng() * Math.PI * 2, r: rng(), p: rng() * 6.28, s: rng() }));
const win = (t: number, a: number, b: number, fade = 0.4) => Math.min(ease(t, [a, a + fade], [0, 1], EASE.inOut), ease(t, [b - fade, b], [1, 0], EASE.inOut));
const pop = (t: number, at: number, len = 0.45) => ease(t, [at, at + len], [0, 1], EASE.settle);
const sc = (id: SceneId) => A_SCENES.find((s) => s.id === id)!;

/** A luminous bead: halo, body, highlight. */
const Bead: React.FC<{ x: number; y: number; r: number; color?: string; k?: number; glow?: number }> = ({ x, y, r, color = saffron, k = 1, glow = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} opacity={Math.min(1, k * 1.5)}>
    <circle r={r * 2.4} fill={color} opacity={0.10 * glow} /><circle r={r * 1.7} fill={color} opacity={0.18 * glow} />
    <circle r={r} fill={color} /><circle r={r * 0.55} cx={-r * 0.25} cy={-r * 0.3} fill="#fff" opacity={0.55} />
  </g>
);
const Label: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; k?: number; weight?: number; family?: string; anchor?: 'start' | 'middle' }> = ({ x, y, text, size = 52, color = cream, k = 1, weight = 600, family = 'Inter', anchor = 'start' }) => (
  <text x={x} y={y + (1 - k) * 16} fontFamily={family} fontWeight={weight} fontSize={size} fill={color} opacity={k} textAnchor={anchor}>{text}</text>
);

/** Hex lattice that drifts: the cells every scene is made of. */
const Lattice: React.FC<{ id: string; size: number; t: number; speed: number; stroke?: string; op?: number }> = ({ id, size, t, speed, stroke = cream, op = 0.2 }) => {
  const w = size * 1.732, h = size * 3;
  return (
    <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse" patternTransform={`translate(${t * speed} ${t * speed * 0.6})`}>
      {[[0, 0], [w, 0], [w / 2, size * 1.5], [0, h], [w, h]].map(([x, y], i) => {
        const pts = Array.from({ length: 6 }, (_, j) => { const a = (Math.PI / 3) * j + Math.PI / 6; return `${(x! + size * 0.92 * Math.cos(a)).toFixed(1)},${(y! + size * 0.92 * Math.sin(a)).toFixed(1)}`; }).join(' ');
        return <polygon key={i} points={pts} fill="none" stroke={stroke} strokeWidth={2} opacity={op} />;
      })}
    </pattern>
  );
};

/** Onion cross-section: concentric glowing layers of cells. */
const Rings: React.FC<{ t: number; cx: number; cy: number; zoom: number; rot: number; dim?: number; hot?: number; bare?: boolean }> = ({ t, cx, cy, zoom, rot, dim = 1, hot = -1, bare = false }) => {
  const n = 18;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${zoom})`} opacity={dim}>
      {Array.from({ length: n }, (_, k) => n - 1 - k).map((i) => {
        const rx = 64 + i * 64, breathe = 1 + 0.012 * Math.sin(t * 0.9 + i * 0.55), band = i % 3;
        return (
          <g key={i} transform={`scale(${breathe})`}>
            {!bare && <ellipse rx={rx} ry={rx * 1.2} fill={i % 2 ? '#13294C' : '#182F56'} />}
            <ellipse rx={rx} ry={rx * 1.2} fill={`url(#cell${band})`} opacity={bare ? 0.6 : 1} />
            <ellipse rx={rx} ry={rx * 1.2} fill="none" stroke={i === hot ? '#FFE7B0' : saffron} strokeWidth={i === hot ? 7 : 20} opacity={i === hot ? 0.75 : 0.07} />
            <ellipse rx={rx} ry={rx * 1.2} fill="none" stroke={saffron} strokeWidth={9} opacity={0.14} />
            <ellipse rx={rx} ry={rx * 1.2} fill="none" stroke={i % 4 === 0 ? '#FFD98A' : saffron} strokeWidth={3} opacity={0.75} />
          </g>
        );
      })}
      {SEEDS.slice(0, 70).map((s, i) => {
        const ring = 1 + Math.floor(s.r * 16), rx = 64 + ring * 64 - 32, tw = 0.5 + 0.5 * Math.sin(t * (1.1 + s.s * 1.5) + s.p);
        const x = Math.cos(s.a) * rx, y = Math.sin(s.a) * rx * 1.2;
        return <g key={i} opacity={0.15 + 0.85 * tw * tw}><circle cx={x} cy={y} r={18} fill={saffron} opacity={0.18} /><circle cx={x} cy={y} r={6 + 3 * tw} fill="#FFE7B0" /></g>;
      })}
    </g>
  );
};

/** The onion underfoot: the same rings, rising from the bottom of the frame, so no scene leaves the lower half empty. */
const Floor: React.FC<{ t: number; dim?: number; cy?: number }> = ({ t, dim = 0.7, cy = 1930 }) => <Rings t={t} cx={540} cy={cy} zoom={0.78} rot={t * 1.5} dim={dim} hot={Math.floor(t * 1.2) % 12} bare />;

const SceneRings: React.FC<{ t: number }> = ({ t }) => {
  const a = ease(t, [6.9, 7.7], [1, 0], EASE.inOut);
  const z = 1.0 + ease(t, [0, 4.4], [0, 0.2], EASE.camera) + ease(t, [4.4, 7.7], [0, 1.1], EASE.camera), rot = -6 + ease(t, [0, 4.4], [0, 5], EASE.camera) + ease(t, [4.4, 7.7], [0, 14], EASE.camera);
  const sweep = ease(t, [0.5, 6.8], [-300, 1400], EASE.inOut);
  return (
    <g opacity={a}>
      <Rings t={t} cx={540} cy={900} zoom={z} rot={rot} hot={Math.floor(4 + t * 1.6) % 14} />
      <rect x={sweep} y={-200} width={260} height={2400} fill="url(#sweepG)" transform={`rotate(14 ${sweep + 130} 900)`} opacity={0.5} />
    </g>
  );
};

const FlowLine: React.FC<{ x0: number; y0: number; x1: number; y1: number; t: number; at: number; draw: number; color?: string; count?: number; dash?: boolean; speed?: number }> = ({ x0, y0, x1, y1, t, at, draw, color = saffron, count = 6, dash = false, speed = 0.45 }) => {
  const p = ease(t, [at, at + draw], [0, 1], EASE.pen);
  const px = (u: number) => x0 + (x1 - x0) * u, py = (u: number) => y0 + (y1 - y0) * u;
  return (
    <g>
      <line x1={x0} y1={y0} x2={px(p)} y2={py(p)} stroke={color} strokeWidth={14} opacity={0.18} strokeLinecap="round" />
      <line x1={x0} y1={y0} x2={px(p)} y2={py(p)} stroke={color} strokeWidth={5} strokeLinecap="round" strokeDasharray={dash ? '10 14' : undefined} />
      {p >= 1 && Array.from({ length: count }, (_, i) => { const u = (((t - at - draw) * speed + i / count) % 1 + 1) % 1; return <circle key={i} cx={px(u)} cy={py(u)} r={7} fill="#FFF3D0" opacity={Math.sin(u * Math.PI)} />; })}
    </g>
  );
};

const SceneChain: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('chain'), a = win(t, s.from, s.to, 0.5);
  const drift = ease(t, [s.from, s.to], [0, 1], EASE.camera);
  const zoom = 1 + 0.1 * drift, push = 1 + ease(t, [15.5, 19.4], [0, 0.55], EASE.camera);
  const A = pop(t, 8.1), B = pop(t, 10.6), tag = pop(t, 9.8), crack = ease(t, [17.0, 18.6], [0, 1], EASE.settle);
  return (
    <g opacity={a}>
      <rect width={1080} height={1920} fill="url(#navyG)" />
      <circle cx={540} cy={820} r={620} fill="url(#glowS)" />
      <Floor t={t} />
      <g transform={`translate(${-80 * drift} ${-40 * drift})`}><rect x={-100} y={-100} width={1400} height={2200} fill="url(#latFar)" /></g>
      <g transform={`translate(${-200 * drift} ${-90 * drift})`} opacity={0.8}><rect x={-100} y={-100} width={1600} height={2400} fill="url(#latNear)" /></g>
      <g transform={`translate(540 800) scale(${zoom}) translate(-540 -800)`}><g transform={`translate(250 815) scale(${push}) translate(-250 -815)`}>
        {/* the cell where it happens */}
        <g transform={`translate(800 830) rotate(${t * 3})`} opacity={0.9}>
          <polygon points="0,-250 217,-125 217,125 0,250 -217,125 -217,-125" fill="#10223F" stroke={saffron} strokeWidth={5} opacity={0.8} />
          <polygon points="0,-205 177,-102 177,102 0,205 -177,102 -177,-102" fill="none" stroke={cream} strokeWidth={2} opacity={0.35} />
          <circle r={34 + 2 * Math.sin(t * 2)} fill={terracotta} opacity={0.5} />
        </g>
        <FlowLine x0={250} y0={640} x1={250} y1={990} t={t} at={9.0} draw={1.5} count={6} />
        <Bead x={250} y={640} r={40} k={A} />
        <Label x={330} y={658} text="precursor" k={A} />
        <g opacity={tag} transform={`translate(0 ${(1 - tag) * 14})`}><rect x={322} y={782} width={280} height={74} rx={37} fill={saffron} /><text x={462} y={833} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={48} fill={ink}>alliinase</text></g>
        <Bead x={250} y={990} r={40} color={terracotta} k={B} />
        <Label x={330} y={1008} text="tear factor" k={B} />
        {B >= 1 && Array.from({ length: 8 }, (_, i) => { const u = ((t * 0.3 + i / 8) % 1); return <circle key={i} cx={300 + u * 330} cy={990 - u * 150 - 20 * Math.sin(u * 9 + i)} r={7 - 4 * u} fill={terracotta} opacity={(1 - u) * 0.9} />; })}
        {/* a hairline opens in the middle of the arrow */}
        <g opacity={crack}><line x1={216} y1={815} x2={284} y2={815} stroke="#fff" strokeWidth={6} /><circle cx={250} cy={815} r={36 + 14 * Math.sin(t * 6)} fill="none" stroke={saffron} strokeWidth={5} opacity={0.85} /></g>
      </g></g>
    </g>
  );
};

const SceneTube: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('tube'), a = win(t, s.from, s.to, 0.5);
  const enter = ease(t, [19.5, 20.3], [1, 0], EASE.settle), drift = ease(t, [s.from, s.to], [0, 1], EASE.camera);
  const shake = t > 21.4 && t < 26 ? Math.sin(t * 38) * 2.5 : 0;
  const clump = ease(t, [23.3, 25.6], [0, 1], EASE.inOut);
  const q = pop(t, 24.0, 0.5), qp = 1 + 0.12 * Math.sin(t * 5.2), lens = pop(t, 21.0, 0.6);
  const beads = SEEDS.slice(0, 14);
  return (
    <g opacity={a}>
      <rect width={1080} height={1920} fill="#0B1424" />
      <circle cx={540} cy={820} r={620} fill="url(#glowS)" />
      <Floor t={t} />
      <g opacity={0.5} transform={`translate(${-60 * drift} 0)`}><rect x={-100} y={-100} width={1500} height={2200} fill="url(#latFar)" /></g>
      <g transform={`translate(520 800) scale(${1.1 + 0.06 * drift}) translate(-520 -800)`}>
        <g transform={`translate(0 ${enter * 520}) rotate(-2.5 380 800)`}>
          <rect x={132} y={582} width={520} height={478} rx={14} fill="#000" opacity={0.4} />
          <rect x={120} y={570} width={520} height={478} rx={14} fill={cream} />
          {Array.from({ length: 10 }, (_, i) => <line key={i} x1={140} x2={620} y1={620 + i * 44} y2={620 + i * 44} stroke="#C3CBDB" strokeWidth={2} />)}
          <Label x={160} y={650} text="precursor" size={44} color={navy} k={pop(t, 19.9)} />
          <FlowLine x0={300} y0={672} x1={300} y1={700} t={t} at={20.2} draw={0.3} color={navy} count={0} />
          <Label x={160} y={730} text="alliinase" size={44} color={terracotta} k={pop(t, 20.4)} family="Instrument Serif" weight={400} />
          <g transform={`translate(${shake} 0)`} opacity={pop(t, 21.4)}>
            <rect x={150} y={766} width={330} height={62} rx={14} fill="#FFE9BE" stroke={saffron} strokeWidth={4} />
            <text x={168} y={811} fontFamily="Inter" fontWeight={600} fontSize={44} fill={navy}>unstable acid</text>
          </g>
          <g opacity={lens} transform={`translate(520 797)`}><circle r={46} fill="none" stroke={terracotta} strokeWidth={5} opacity={0.9 * (0.6 + 0.4 * Math.sin(t * 4))} /><line x1={32} y1={32} x2={62} y2={62} stroke={terracotta} strokeWidth={7} strokeLinecap="round" /></g>
          <g transform={`translate(300 925) scale(${q * qp})`} opacity={q}><text textAnchor="middle" fontFamily="Instrument Serif" fontSize={150} fill={terracotta} y={50}>?</text></g>
          <Label x={160} y={1020} text="tear factor" size={44} color={navy} k={pop(t, 25.2)} />
        </g>
        {/* the test tube: the acid molecules wander, then clump */}
        <g transform={`translate(790 ${810 + 6 * Math.sin(t * 1.3)}) rotate(${3 * Math.sin(t * 0.9)})`}>
          <path d="M-70 -250 V150 A70 70 0 0 0 70 150 V-250" fill="rgba(160,190,230,0.08)" stroke="#BFD0EA" strokeWidth={7} strokeLinecap="round" />
          <path d="M-63 -40 V150 A63 63 0 0 0 63 150 V-40 Z" fill="#2E6C8E" opacity={0.55} />
          <ellipse cx={0} cy={-40} rx={63} ry={9} fill="#6AA7C8" opacity={0.7} />
          {beads.map((b, i) => {
            const wx = Math.sin(t * (0.8 + b.s) + b.p) * 34, wy = Math.cos(t * (0.7 + b.s * 0.8) + b.p * 2) * 60;
            const hx = (b.r - 0.5) * 80 + wx * (1 - clump), hy = 60 + (b.s - 0.5) * 150 + wy * (1 - clump);
            const cxp = Math.cos(b.a) * 34 * (1 - 0.3 * Math.sin(t * 4)), cyp = 110 + Math.sin(b.a) * 34;
            return <circle key={i} cx={hx * (1 - clump) + cxp * clump} cy={hy * (1 - clump) + cyp * clump} r={11 + 3 * clump} fill={saffron} stroke="#fff" strokeWidth={1.5} opacity={0.95} />;
          })}
          {clump > 0.9 && <circle cx={0} cy={110} r={58 + 4 * Math.sin(t * 5)} fill="none" stroke={terracotta} strokeWidth={4} strokeDasharray="6 8" opacity={0.9} />}
        </g>
      </g>
    </g>
  );
};

const ShockRings: React.FC<{ t: number; at: number; x: number; y: number; color: string }> = ({ t, at, x, y, color }) => (
  <g>{[0, 0.18, 0.36].map((d, i) => { const p = ease(t, [at + d, at + d + 1.1], [0, 1], EASE.settle); return <circle key={i} cx={x} cy={y} r={30 + p * 330} fill="none" stroke={color} strokeWidth={10 * (1 - p)} opacity={(1 - p) * 0.9} />; })}</g>
);

const ScenePaper: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('paper'), a = win(t, s.from, s.to, 0.5);
  const blur = ease(t, [29.4, 31.6], [14, 0], EASE.camera), back = ease(t, [29.4, 31.6], [0, 8], EASE.camera);
  const lift = ease(t, [29.2, 30.2], [1, 0], EASE.settle), q = pop(t, 33.3), burst = t >= 34.4;
  const lfs = pop(t, 34.6, 0.6);
  return (
    <g opacity={a}>
      <rect width={1080} height={1920} fill="url(#navyG)" />
      <circle cx={540} cy={820} r={620} fill="url(#glowS)" />
      <Floor t={t} />
      <g style={{ filter: `blur(${back}px)` }} opacity={0.55}>
        <rect x={-100} y={-100} width={1500} height={2200} fill="url(#latNear)" />
        <FlowLine x0={250} y0={650} x1={250} y1={960} t={t} at={0} draw={0.1} count={5} />
        <Bead x={250} y={650} r={34} /><Bead x={250} y={960} r={34} color={terracotta} />
      </g>
      <g transform={`translate(0 ${lift * 440}) rotate(-1.6 540 700)`} style={{ filter: `blur(${blur}px)` }}>
        <rect x={134} y={592} width={800} height={266} rx={16} fill="#000" opacity={0.45} />
        <rect x={120} y={578} width={800} height={266} rx={16} fill={cream} />
        <rect x={120} y={578} width={800} height={74} rx={16} fill="#E7D9C0" />
        <text x={150} y={632} fontFamily="Instrument Serif" fontSize={56} fill={navy}>Nature</text>
        <text x={760} y={630} textAnchor="end" fontFamily="Inter" fontWeight={600} fontSize={40} fill="#6A5F4D">2002</text>
        <text fontFamily="Inter" fontWeight={600} fontSize={44} fill={navy}>
          <tspan x={150} y={716}>Plant biochemistry: an onion</tspan><tspan x={150} y={770}>enzyme that makes the eyes</tspan><tspan x={150} y={824}>water.</tspan>
        </text>
      </g>
      <g>
        {!burst && <g transform={`translate(540 960) scale(${q * (1 + 0.1 * Math.sin(t * 6))})`} opacity={q}><circle r={82} fill="none" stroke={saffron} strokeWidth={5} strokeDasharray="4 12" /><text textAnchor="middle" y={52} fontFamily="Instrument Serif" fontSize={150} fill={saffron}>?</text></g>}
        {burst && <ShockRings t={t} at={34.4} x={540} y={960} color={saffron} />}
        <g opacity={lfs} transform={`translate(540 ${1004 - (1 - lfs) * 20}) scale(${0.7 + 0.3 * lfs})`}><text textAnchor="middle" fontFamily="Instrument Serif" fontSize={190} fill={saffron}>LFS</text><text textAnchor="middle" fontFamily="Instrument Serif" fontSize={190} fill="#fff" opacity={0.12 * (0.5 + 0.5 * Math.sin(t * 7))}>LFS</text></g>
      </g>
    </g>
  );
};

const DIAL = { cx: 540, cy: 770, r: 200 };
const ang = (deg: number) => ({ x: DIAL.cx + Math.cos((deg * Math.PI) / 180) * DIAL.r, y: DIAL.cy - Math.sin((deg * Math.PI) / 180) * DIAL.r });
const SceneDial: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('dial'), a = win(t, s.from, s.to, 0.5);
  const enter = ease(t, [39.1, 40.1], [0, 1], EASE.settle);
  // 1.0 = normal LFS activity, 0 = 1,544-fold lower. The needle falls the long way round, with a tremor on the way.
  const fall = ease(t, [41.2, 45.0], [0, 1], EASE.camera);
  const tremor = (1 - fall) * 2.2 * Math.sin(t * 31) + (fall > 0.97 ? Math.sin(t * 20) * 0.6 : 0);
  const deg = 30 - 240 * fall + tremor + (t > 45 ? 1.8 * Math.sin((t - 45) * 3) * Math.exp(-(t - 45) * 0.6) : 0);
  const tip = ang(deg);
  const sniff = ease(t, [47.3, 47.9], [1, 0], EASE.exit), onion = pop(t, 47.0), valueP = pop(t, 45.2);
  const arcP = (d: number) => { const p = ang(d); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; };
  return (
    <g opacity={a}>
      <rect width={1080} height={1920} fill="url(#terraG)" />
      <g opacity={0.35}><rect width={1080} height={1920} fill="url(#latFar2)" /></g>
      <Floor t={t} dim={0.55} />
      <g transform={`translate(540 ${DIAL.cy}) scale(${0.85 + 0.15 * enter}) translate(-540 ${-DIAL.cy})`} opacity={enter}>
        <circle cx={DIAL.cx} cy={DIAL.cy} r={DIAL.r + 34} fill="#000" opacity={0.3} />
        <circle cx={DIAL.cx} cy={DIAL.cy} r={DIAL.r + 26} fill={cream} />
        <circle cx={DIAL.cx} cy={DIAL.cy} r={DIAL.r + 26} fill="none" stroke="#E3CFAE" strokeWidth={6} />
        <path d={`M ${arcP(210)} A ${DIAL.r - 14} ${DIAL.r - 14} 0 1 1 ${arcP(-30)}`} fill="none" stroke="url(#dialArc)" strokeWidth={26} strokeLinecap="round" opacity={0.95} transform={`translate(0 0)`} />
        {Array.from({ length: 25 }, (_, i) => { const d = 210 - i * 10, p0 = ang(d), r2 = DIAL.r - 48, dx = Math.cos((d * Math.PI) / 180), dy = -Math.sin((d * Math.PI) / 180); return <line key={i} x1={p0.x - dx * 6} y1={p0.y - dy * 6} x2={DIAL.cx + dx * r2} y2={DIAL.cy + dy * r2} stroke={navy} strokeWidth={i % 6 === 0 ? 7 : 3} opacity={0.7} />; })}
        <text x={DIAL.cx} y={DIAL.cy + 112} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={44} fill={navy}>LFS activity</text>
        <text x={ang(-30).x - 10} y={DIAL.cy + DIAL.r + 78} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={44} fill={cream}>normal</text>
        <g opacity={valueP}><text x={ang(210).x + 10} y={DIAL.cy + DIAL.r + 78} textAnchor="middle" fontFamily="Instrument Serif" fontSize={64} fill={cream}>1/1,544</text></g>
        <g><line x1={DIAL.cx} y1={DIAL.cy} x2={DIAL.cx + (tip.x - DIAL.cx) * 0.92} y2={DIAL.cy + (tip.y - DIAL.cy) * 0.92} stroke={navy} strokeWidth={12} strokeLinecap="round" /><circle cx={DIAL.cx} cy={DIAL.cy} r={26} fill={terracotta} stroke={navy} strokeWidth={6} /></g>
      </g>
      {/* the smell test: a cut onion, and a vapour that is not there */}
      <g transform="translate(850 740)" opacity={onion}>
        <circle r={50} fill="#F6E7C8" stroke="#D8B777" strokeWidth={4} />{[36, 24, 12].map((r) => <circle key={r} r={r} fill="none" stroke="#D8B777" strokeWidth={3} />)}
        <g opacity={sniff}>{[-22, 0, 22].map((x, i) => <path key={i} d={`M${x} -64 q-12 -18 0 -36 q12 -18 0 -36`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" transform={`translate(0 ${-(t * 40 + i * 14) % 30})`} opacity={0.8} />)}</g>
        {t > 47.9 && <g stroke={cream} strokeWidth={6} strokeLinecap="round" opacity={pop(t, 47.9)}><path d="M-60 -40 L-20 -80 M-20 -40 L-60 -80" transform="translate(40 -10)" /></g>}
      </g>
    </g>
  );
};

const SceneTwist: React.FC<{ t: number }> = ({ t }) => {
  const s = sc('twist'), a = win(t, s.from, s.to, 0.5);
  const block = pop(t, 50.8), branch = ease(t, [51.6, 53.2], [0, 1], EASE.pen), n1 = pop(t, 53.2), n2 = pop(t, 54.4), dim = ease(t, [57.4, 58.0], [1, 0.12], EASE.inOut), card = pop(t, 57.6, 0.6);
  const pile = ease(t, [50.8, 56], [0, 1], EASE.settle);
  return (
    <g opacity={a}>
      <rect width={1080} height={1920} fill="url(#navyG)" />
      <circle cx={540} cy={820} r={620} fill="url(#glowS)" />
      <Floor t={t} />
      <g opacity={0.7}><rect x={-100} y={-100} width={1500} height={2200} fill="url(#latNear)" /></g>
      <g opacity={dim}>
        <Bead x={220} y={600} r={32} color={saffron} />
        <Label x={290} y={616} text="unstable acid" />
        <path d="M220 634 V970" stroke={terracotta} strokeWidth={5} strokeDasharray="10 14" opacity={0.5} />
        <g opacity={block} transform={`translate(220 790)`}><circle r={36} fill={ink} stroke={terracotta} strokeWidth={6} /><path d="M-16 -16 L16 16 M16 -16 L-16 16" stroke={terracotta} strokeWidth={7} strokeLinecap="round" /></g>
        <Label x={300} y={806} text="LFS off" size={44} color={terracotta} k={block} family="Inter" />
        <Bead x={220} y={1010} r={26} color={terracotta} glow={0.2} k={0.6} />
        <Label x={280} y={1024} text="tear factor" color={mute} size={44} />
        {Array.from({ length: 5 }, (_, i) => <circle key={i} cx={186 - (i % 2) * 16} cy={650 + pile * (50 + i * 14) + (i % 3) * 8} r={8} fill={saffron} opacity={0.4 + 0.6 * pile} />)}
        <path d={`M240 624 C 330 690 500 650 500 735`} fill="none" stroke={saffron} strokeWidth={5} strokeDasharray={`${420 * branch} 420`} />
        <path d={`M500 735 V890`} fill="none" stroke={saffron} strokeWidth={5} strokeDasharray={`${155 * ease(t, [53.9, 54.5], [0, 1], EASE.pen)} 155`} />
        {branch > 0.98 && Array.from({ length: 9 }, (_, i) => { const u = (((t - 53.2) * 0.5 + i / 9) % 1); const x = u < 0.5 ? 240 + (500 - 240) * (u * 2) : 500; const y = u < 0.5 ? 624 + (735 - 624) * Math.pow(u * 2, 1.4) : 735 + (u - 0.5) * 310; return <circle key={i} cx={x} cy={y} r={7} fill="#FFF3D0" opacity={0.9} />; })}
        <Bead x={500} y={735} r={30} k={n1} />
        <Label x={556} y={749} text="thiosulfinate" k={n1} />
        <Bead x={500} y={890} r={30} k={n2} color="#FFD98A" />
        <Label x={556} y={904} text="sulfur compounds" k={n2} size={44} />
      </g>
      <g opacity={card} transform={`translate(0 ${(1 - card) * 60})`}>
        <rect x={170} y={650} width={740} height={330} rx={20} fill={cream} />
        <text x={240} y={738} fontFamily="Instrument Serif" fontSize={74} fill={navy}>Taste test</text>
        <rect x={240} y={780} width={74} height={74} rx={12} fill="none" stroke={navy} strokeWidth={7} />
        <text x={340} y={832} fontFamily="Inter" fontWeight={600} fontSize={44} fill={navy}>not yet done</text>
        <text x={240} y={928} fontFamily="Inter" fontWeight={400} fontSize={40} fill="#6A5F4D">awaiting regulatory approval</text>
      </g>
    </g>
  );
};

const SceneClose: React.FC<{ t: number }> = ({ t }) => {
  const a = ease(t, [59.9, 60.6], [0, 1], EASE.inOut);
  const z = 1.1 + ease(t, [59.9, 66], [0, 0.25], EASE.camera), rot = 8 + (t - 60) * 1.4;
  const move = ease(t, [60.6, 64.0], [0, 1], EASE.inOut), pen = ease(t, [62.8, 63.7], [0, 1], EASE.pen), brand = pop(t, 62.6, 0.6);
  return (
    <g opacity={a}>
      <rect width={1080} height={1920} fill={ink} />
      <Rings t={t} cx={540} cy={860} zoom={z} rot={rot} dim={0.55} hot={Math.floor(14 - move * 12)} />
      <g opacity={brand} transform={`translate(${TXB} 1190)`}>
        <image href={staticFile('brand/recipefix-mark-512.png')} width={52} height={52} />
        <text x={70} y={40} fontFamily="Inter" fontWeight={600} fontSize={36} fill={cream}>RecipeFix</text>
        <path d="M68 52 q40 -9 80 0 t90 -2" fill="none" stroke={terracotta} strokeWidth={5} strokeLinecap="round" strokeDasharray="260" strokeDashoffset={260 * (1 - pen)} />
      </g>
    </g>
  );
};
const TXB = 126;

export const OnionMissingStep: React.FC<OnionProps> = ({ audio }) => {
  const f = useCurrentFrame();
  const t = f / A_FPS;
  const botScrim = 0.18 + 0.5 * Math.max(0, ...A_CAPS.filter((c) => c.y > 1000 && !c.card).map((c) => Math.min(ease(t, [c.from - 0.1, c.from + 0.3], [0, 1], EASE.inOut), ease(t, [c.to - 0.3, c.to], [1, 0], EASE.exit))));
  return (
    <AbsoluteFill style={{ background: ink }}>
      {audio && <Audio src={staticFile(audio)} />}
      <style>{FONT_CSS(staticFile)}</style>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <Lattice id="cell0" size={20} t={t} speed={6} stroke={cream} op={0.28} />
          <Lattice id="cell1" size={30} t={t} speed={-5} stroke="#BFD0EA" op={0.24} />
          <Lattice id="cell2" size={42} t={t} speed={4} stroke={saffron} op={0.26} />
          <Lattice id="latFar" size={46} t={t} speed={5} stroke="#8FB0E0" op={0.12} />
          <Lattice id="latNear" size={90} t={t} speed={14} stroke="#BFD0EA" op={0.12} />
          <Lattice id="latFar2" size={60} t={t} speed={8} stroke="#FFD0B8" op={0.25} />
          <radialGradient id="glowS"><stop offset="0" stopColor="#F2B134" stopOpacity="0.16" /><stop offset="1" stopColor="#F2B134" stopOpacity="0" /></radialGradient>
          <linearGradient id="navyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0C1829" /><stop offset="0.55" stopColor="#14284A" /><stop offset="1" stopColor="#0C1829" /></linearGradient>
          <linearGradient id="terraG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8C3A25" /><stop offset="1" stopColor="#3A1812" /></linearGradient>
          <linearGradient id="dialArc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={terracotta} /><stop offset="1" stopColor={saffron} /></linearGradient>
          <linearGradient id="sweepG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#FFE9BE" stopOpacity="0.22" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <linearGradient id="scrimTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060D18" stopOpacity="0.92" /><stop offset="0.6" stopColor="#060D18" stopOpacity="0.72" /><stop offset="1" stopColor="#060D18" stopOpacity="0" /></linearGradient>
          <linearGradient id="scrimBot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#060D18" stopOpacity="0.94" /><stop offset="0.7" stopColor="#060D18" stopOpacity="0.74" /><stop offset="1" stopColor="#060D18" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width={1080} height={1920} fill={ink} />
        <SceneRings t={t} />
        {t > 7.2 && t < 20.2 && <SceneChain t={t} />}
        {t > 19.2 && t < 30 && <SceneTube t={t} />}
        {t > 29 && t < 39.9 && <ScenePaper t={t} />}
        {t > 38.9 && t < 50.8 && <SceneDial t={t} />}
        {t > 49.8 && t < 60.8 && <SceneTwist t={t} />}
        {t > 59.8 && <SceneClose t={t} />}
        <rect x={0} y={0} width={1080} height={640} fill="url(#scrimTop)" />
        <rect x={0} y={1040} width={1080} height={880} fill="url(#scrimBot)" opacity={botScrim} />
      </svg>
      {A_CAPS.map((c) => <Caption key={c.id} cap={c} fps={A_FPS} />)}
    </AbsoluteFill>
  );
};
