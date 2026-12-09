import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { BEAT_FRAMES, BOWL, CUP, EVENTS as E, FPS, FULL_MARK, HANDLE, buildPourBeat, streamFor } from './choreo/pourBeat.js';
import { levelForFill, liquidCrossSection } from './choreo/pour.js';
import { slamScale, typeReveal } from './choreo/kineticType.js';
import { smearGhosts } from './choreo/smear.js';
import { track, type Key } from './choreo/posePath.js';

/** Proof C: the same beat as an editorial breakdown. No character, no kitchen: type, a flat physics diagram of the cup, a gauge and
 * two eyes in a porthole. The numbers on screen (degrees, seconds, cups) are read from the same choreography the other proofs play.
 */
const INK = '#2A1E33', PAPER = '#FFF3D2', RED = '#D13A2F', TEAL = '#1C4B46', MILK = '#FBFAF2', GOLD = '#F2B84B';
const S = 2500; // pixels per metre in the diagram
const k = (t: number, v: number, ease?: Key['ease']): Key => ({ t, v, ease });
export interface PipPourEditorialProps { audio: string | null }

const Type: React.FC<{ text: string; t: number; x: number; y: number; size: number; color?: string; family?: string; start: number; stagger?: number; anchor?: 'start' | 'middle'; weight?: number }> = ({ text, t, x, y, size, color = INK, family = 'Instrument Serif', start, stagger = 0.028, anchor = 'start', weight = 400 }) => {
  // Monospace-free layout: measure by an approximate advance per glyph class, so a reveal does not reflow.
  const raw = (c: string, sz: number) => sz * (family === 'Instrument Serif' ? 0.8 : 1) * (c === ' ' ? 0.28 : /[ilI.,'!:|1]/.test(c) ? 0.3 : /[mwMW]/.test(c) ? 0.82 : /[A-Z0-9]/.test(c) ? 0.62 : 0.5);
  // Fit: a line never runs past 960 px of the 1080 frame, whatever the caller asked for.
  const fit = Math.min(1, 960 / [...text].reduce((a, c) => a + raw(c, size), 0));
  const adv = (c: string) => raw(c, size) * fit;
  size = size * fit;
  const total = [...text].reduce((a, c) => a + adv(c), 0);
  const glyphs = typeReveal(text, t, { stagger, rise: size * 0.45, start, omega: 20 });
  let cx = anchor === 'middle' ? x - total / 2 : x;
  return <g>{glyphs.map((g, i) => { const px = cx; cx += adv(g.char); return <text key={i} x={px} y={y + g.dy} fontFamily={family} fontSize={size} fontWeight={weight} fill={color} opacity={g.opacity} transform={`translate(${px + adv(g.char) / 2} ${y - size * 0.3}) scale(${g.scale}) translate(${-(px + adv(g.char) / 2)} ${-(y - size * 0.3)})`}>{g.char}</text>; })}</g>;
};

export const PipPourEditorial: React.FC<PipPourEditorialProps> = ({ audio }) => {
  const frame = useCurrentFrame();
  const beat = useMemo(() => buildPourBeat(), []);
  const f = beat[Math.min(frame, beat.length - 1)]!, prev = beat[Math.max(0, frame - 1)]!;
  const t = f.t;
  // Diagram transform: world metres to the bottom stage. Pour side faces +x; table line at y = 0.
  const X = (x: number) => 540 + (x - 0.2) * S, Y = (y: number) => 1610 - y * S;
  const cupPt = (x: number, a: number) => { const c = Math.cos(f.cup.tilt), s = Math.sin(f.cup.tilt); return { x: X(f.cup.base[0] + x * c + a * s), y: Y(f.cup.base[1] - x * s + a * c) }; };
  const P = (pts: Array<{ x: number; y: number }>, close = false) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('') + (close ? 'Z' : '');
  const outline = [cupPt(-CUP.radius, CUP.height), cupPt(-CUP.radius, 0), cupPt(CUP.radius, 0), cupPt(CUP.radius, CUP.height)];
  const liquid = liquidCrossSection(CUP, f.cup.tilt, levelForFill(CUP, f.cup.tilt, f.cup.held)).map(([x, a]) => cupPt(x, a));
  const stream = streamFor(f, 18);
  // What the page says, in cups: the mark on the cup is 1 cup.
  const cups = (v: number) => v / FULL_MARK;
  const poured = cups(f.spilledTotal), left = cups(f.cup.held);
  // Layout: the top card panel opens at the notice, fills the screen for the insert, then settles to a band.
  const cardH = track([k(0, 0), k(E.notice - 0.04, 0), k(E.notice + 0.12, 1000, 'out'), k(E.cardIn, 1000, 'linear'), k(E.cardIn + 0.1, 1920, 'inOut'), k(E.cardOut, 1920, 'linear'), k(E.cardOut + 0.25, 620, 'inOut'), k(E.settled + 0.6, 620, 'linear'), k(E.settled + 1.1, 0, 'inOut')], t);
  const stageDim = track([k(0, 0), k(E.notice, 0), k(E.notice + 0.1, 0.35, 'out'), k(E.cardOut, 0.35), k(E.cardOut + 0.25, 0, 'inOut')], t);
  const push = track([k(0, 1), k(E.notice, 1.0, 'linear'), k(E.freezeEnd, 1.04, 'inOut'), k(E.lungeStart + 0.05, 1.0, 'out'), k(BEAT_FRAMES / FPS, 1.0)], t);
  const shake = f.camera.shake * 900;
  const hand = (p: readonly [number, number], r = 34) => <g><circle cx={X(p[0])} cy={Y(p[1])} r={r} fill="#FFE9BE" stroke={INK} strokeWidth={7} /><circle cx={X(p[0]) - 10} cy={Y(p[1]) - 12} r={9} fill="#fff" opacity={0.7} /></g>;
  const armTo = (p: readonly [number, number], fromX: number) => <path d={`M${fromX} ${Y(p[1]) + 140}Q${(fromX + X(p[0])) / 2} ${Y(p[1]) + 170} ${X(p[0])} ${Y(p[1])}`} fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" />;
  const speed = Math.hypot(f.handR[0] - prev.handR[0], f.handR[1] - prev.handR[1]) * S;
  const ghosts = smearGhosts({ x: X(prev.cup.base[0]), y: Y(prev.cup.base[1]) }, { x: X(f.cup.base[0]), y: Y(f.cup.base[1]) }, 3, 14);
  const wantLine = Y(0) - 0;
  const eyeOpen = Math.max(0.12, Math.min(1.1, f.pip.eyeOpen));
  const eyesIn = track([k(0, 0), k(E.notice - 0.02, 0), k(E.notice + 0.06, 1, 'out'), k(E.notice + 0.15, 1, 'linear'), k(E.cardIn, 0, 'in'), k(E.turnToCamera - 0.25, 0), k(E.turnToCamera + 0.35, 1, 'inOut')], t);
  const eyesBig = track([k(0, 0), k(E.turnToCamera + 0.35, 0), k(E.deadpan + 0.6, 1, 'inOut')], t);
  const lookX = Math.max(-1, Math.min(1, (t > E.turnToCamera ? 0.1 + 0.5 * (Math.sin(t * 1.7) > 0.93 ? 1 : 0) - 0.4 * (Math.sin(t * 2.9 + 1) > 0.95 ? 1 : 0) : t < E.cardOut ? -0.9 : 0.5)));
  const ex = 540, ey = 820;
  const eyeSize = (1 + eyesBig * 0.75) * (1 + 0.012 * Math.sin(t * 2.3)); // breathing, so the closing hold is never a still
  const end = t > E.turnToCamera;
  const tight = (v: number) => v.toFixed(2);
  return <AbsoluteFill style={{ background: TEAL }}>
    {audio && <Audio src={staticFile(audio)} />}
    <style>{`@font-face{font-family:'Instrument Serif';font-weight:400;src:url('${staticFile('fonts/InstrumentSerif-Regular.ttf')}') format('truetype');font-display:block}@font-face{font-family:'Inter';font-weight:600;src:url('${staticFile('fonts/Inter-SemiBold.woff')}') format('woff');font-display:block}`}</style>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <defs><clipPath id="top"><rect x="0" y="0" width="1080" height={Math.max(0, cardH)} /></clipPath><radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient></defs>
      <rect width="1080" height="1920" fill={TEAL} />
      {/* the stage: a flat physics diagram with a dotted level reference */}
      <g transform={`translate(${shake} ${shake * 0.6}) translate(540 1200) scale(${push}) translate(-540 -1200)`}>
        <path d={`M0 ${Y(0)}H1080`} stroke="#8FC4B8" strokeWidth={4} opacity={0.6} />
        {[0.25, 0.5, 0.75].map((m) => <g key={m} opacity={0.5}><path d={`M${X(BOWL.x - BOWL.radius - 0.05)} ${Y(m * 0.08)}H${X(BOWL.x - BOWL.radius - 0.02)}`} stroke="#8FC4B8" strokeWidth={3} /></g>)}
        {/* bowl */}
        <path d={`M${X(BOWL.x - BOWL.radius)} ${Y(BOWL.height)}Q${X(BOWL.x - BOWL.radius * 0.9)} ${Y(0)} ${X(BOWL.x - 0.04)} ${Y(0)}H${X(BOWL.x + 0.04)}Q${X(BOWL.x + BOWL.radius * 0.9)} ${Y(0)} ${X(BOWL.x + BOWL.radius)} ${Y(BOWL.height)}`} fill="#2E6A60" stroke="#EAF7F1" strokeWidth={8} strokeLinejoin="round" />
        {(() => { const h = 0.012 + f.bowlLevel * 1.4, w = BOWL.radius * (0.55 + h * 4); return <path d={`M${X(BOWL.x - w)} ${Y(h)}H${X(BOWL.x + w)}L${X(BOWL.x + 0.045)} ${Y(0.004)}H${X(BOWL.x - 0.045)}Z`} fill={MILK} opacity={0.95} />; })()}
        {/* the cup */}
        {ghosts.map((g, i) => <g key={i} opacity={g.opacity * 0.5} transform={`translate(${g.x - X(f.cup.base[0])} ${g.y - Y(f.cup.base[1])})`}><path d={P(outline)} fill="none" stroke="#EAF7F1" strokeWidth={8} /></g>)}
        <path d={P(liquid, true)} fill={MILK} />
        <path d={P(outline)} fill="rgba(234,247,241,0.12)" stroke="#EAF7F1" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        {[0.39, 0.78].map((m) => { const a = cupPt(CUP.radius, CUP.height * m), b = cupPt(CUP.radius * 0.35, CUP.height * m); return <path key={m} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={m > 0.5 ? GOLD : '#EAF7F1'} strokeWidth={m > 0.5 ? 9 : 5} strokeLinecap="round" />; })}
        {(() => { const a = cupPt(CUP.radius, CUP.height * 0.78), b = cupPt(CUP.radius + 0.035, CUP.height * 0.78); return <g><path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={GOLD} strokeWidth={4} /><text x={b.x + 12} y={b.y + 8} fontFamily="Inter" fontWeight={600} fontSize={34} fill={GOLD} opacity={0.95}>1 cup</text></g>; })()}
        {stream && (() => { const pts = stream.points.map((p) => ({ x: X(p[0]), y: Y(p[1]) })); const w = 8 + 34 * f.flow; return <path d={P(pts)} fill="none" stroke={MILK} strokeWidth={w} strokeLinecap="round" />; })()}
        {/* hands as shapes: grip on the handle, then the catch */}
        {armTo(f.handR, 0)}{hand(f.handR)}
        {(() => { const w = track([k(E.lungeStart - 0.02, 0), k(E.caught - 0.05, 1, 'out'), k(E.settled + 0.5, 1), k(E.settled + 1.1, 0, 'inOut')], t); return w > 0.02 ? <g opacity={Math.min(1, w * 3)}>{armTo(f.handL, 0)}{hand(f.handL)}</g> : null; })()}
        {speed > 14 && <g opacity={0.5}>{[0, 1, 2].map((i) => <path key={i} d={`M${X(f.handR[0]) - 160 - i * 40} ${Y(f.handR[1]) + 30 + i * 24}h${100 + i * 20}`} stroke="#EAF7F1" strokeWidth={5} strokeLinecap="round" />)}</g>}
        {f.cup.slosh !== 0 && <path d={`M${cupPt(-CUP.radius, CUP.height * 1.02).x} ${cupPt(-CUP.radius, CUP.height * 1.02).y}`} />}
      </g>
      {/* the page: opens at the notice, fills the frame for the insert, then rests as a band */}
      <g clipPath="url(#top)">
        <rect width="1080" height="1920" fill={PAPER} />
        {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M0 ${120 + i * 78}H1080`} stroke="#E9D9AE" strokeWidth={2} />)}
        <g transform={`translate(0 ${cardH > 1500 ? 380 : 0})`}>
          <Type text="RECIPE" t={t} x={90} y={cardH > 1500 ? 330 : 300} size={34} family="Inter" weight={600} color={RED} start={E.notice + 0.05} stagger={0.02} />
          <g transform={`translate(540 ${cardH > 1500 ? 560 : 470}) scale(${cardH > 1500 ? 1.6 : 1}) translate(-540 -470)`}>
            <Type text="1/2 cup milk" t={t} x={540} y={470} size={190} anchor="middle" start={E.notice + 0.1} stagger={0.03} />
            {(() => { const u = track([k(E.cardIn + 0.08, 0), k(E.cardIn + 0.45, 1, 'inOut')], t); return <path d="M150 390C250 330 640 320 770 400C830 460 700 540 480 535C260 530 130 480 150 390" fill="none" stroke={RED} strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} />; })()}
          </g>
          <Type text="2 eggs  ·  1 cup flour  ·  stir 2 min" t={t} x={540} y={cardH > 1500 ? 1010 : 620} size={44} anchor="middle" family="Inter" weight={600} color="#8B7A5A" start={E.notice + 0.3} stagger={0.012} />
        </g>
        {cardH > 1500 && <text x={540} y={1700} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={40} fill={RED} opacity={track([k(E.cardIn + 0.5, 0), k(E.cardIn + 0.7, 1)], t)}>NOT 1 CUP</text>}
      </g>
      {/* captions: one line at a time, in the safe area */}
      <g>
        <Type text="A whole cup. Over the bowl." t={t} x={540} y={300} size={86} anchor="middle" color="#EAF7F1" start={0.12} stagger={0.026} />
        {t > E.notice - 0.1 && t < E.notice + 0.32 && <g transform={`translate(540 960) scale(${slamScale(t - E.notice + 0.02, 1.8)})`}><text textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={230} fill={RED} stroke={INK} strokeWidth={14} paintOrder="stroke" >WAIT.</text></g>}
      </g>
      {/* the gauge: what was poured against what was wanted */}
      {t > E.tip - 0.2 && (() => { const show = track([k(E.tip - 0.2, 0), k(E.tip, 1, 'out'), k(E.settled + 0.6, 1), k(E.glanceCard + 0.3, 0, 'in')], t); const gx = 900, gy0 = 1500, gh = 560; const wantY = gy0 - gh * 0.5, gotY = gy0 - gh * Math.min(1, poured); return <g opacity={show}>
        <rect x={gx - 40} y={gy0 - gh} width={80} height={gh} rx={14} fill="rgba(0,0,0,0.25)" stroke="#EAF7F1" strokeWidth={5} />
        <rect x={gx - 40} y={gotY} width={80} height={gy0 - gotY} rx={14} fill={MILK} />
        <path d={`M${gx - 90} ${wantY}H${gx + 90}`} stroke={RED} strokeWidth={7} strokeDasharray="16 10" />
        <text x={gx - 100} y={wantY + 12} textAnchor="end" fontFamily="Inter" fontWeight={600} fontSize={34} fill={RED}>needed 1/2</text>
        <text x={1050} y={gy0 + 60} textAnchor="end" fontFamily="Inter" fontWeight={600} fontSize={46} fill="#EAF7F1">poured {tight(poured)} cup</text>
      </g>; })()}
      {t > E.freezeEnd - 0.4 && t < E.freezeEnd + 0.2 && <Type text="frozen 1.2 s" t={t} x={540} y={1760} size={64} anchor="middle" family="Inter" weight={600} color={GOLD} start={E.freezeEnd - 0.4} stagger={0.012} />}
      {t > E.lungeStart && t < E.caught + 0.5 && <Type text={t < E.caught ? 'the cup tips anyway' : 'caught'} t={t} x={540} y={1770} size={72} anchor="middle" color="#EAF7F1" start={t < E.caught ? E.tip + 0.05 : E.caught} stagger={0.02} />}
      {/* the porthole: two eyes, the only character on screen */}
      {eyesIn > 0.01 && <g transform={`translate(${end ? ex : 930} ${end ? ey : 1100}) scale(${eyeSize * eyesIn * (end ? 1 : 0.5)})`} opacity={Math.min(1, eyesIn * 2)}>
        <circle r={230} fill={PAPER} stroke={INK} strokeWidth={14} />
        {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 78} 10) scale(1 ${eyeOpen})`}><ellipse rx={58} ry={74} fill="#fff" stroke={INK} strokeWidth={8} /><ellipse cx={lookX * 24} cy={6} rx={27} ry={39} fill={INK} /><circle cx={lookX * 24 + 9} cy={-12} r={9} fill="#fff" /></g>)}
        <path d={`M-140 ${-110 - f.pip.brow * 14}L-30 ${-95 - f.pip.brow * 10 - f.pip.worry * 30}`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
        <path d={`M140 ${-110 - f.pip.brow * 14}L30 ${-95 - f.pip.brow * 10 - f.pip.worry * 30}`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      </g>}
      {end && eyesBig > 0.5 && <g><Type text="Read the line first." t={t} x={540} y={1480} size={104} anchor="middle" color={PAPER} start={E.deadpan + 0.55} stagger={0.03} /><Type text="Then pour." t={t} x={540} y={1610} size={104} anchor="middle" color={GOLD} start={E.deadpan + 1.5} stagger={0.045} /></g>}
      {t > E.drip - 0.3 && t < E.drip + 0.5 && <g opacity={track([k(E.drip - 0.3, 0), k(E.drip, 1)], t)}><ellipse cx={540} cy={track([k(E.drip, 1740), k(E.drip + 0.4, 1860, 'in')], t)} rx={9} ry={14} fill={MILK} /></g>}
      <rect width="1080" height="1920" fill="url(#vig)" />
      <rect width="1080" height="1920" fill="#000" opacity={stageDim * 0.0} />
    </svg>
  </AbsoluteFill>;
};
export const PIP_POUR_EDITORIAL_FRAMES = BEAT_FRAMES;
export { HANDLE };
