import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { EggCharacter, type EggPose } from './characters/EggCharacter.js';
import { BEAT_FRAMES, BOWL, CARD, CUP, EVENTS, FPS, HANDLE, buildPourBeat, streamFor, type PourFrame } from './choreo/pourBeat.js';
import { blurRadiusPx, focusPull, orbitCamera, project, type Camera, type Vec3 } from './choreo/cameraRig.js';
import { levelForFill, liquidCrossSection } from './choreo/pour.js';
import { contactShadow } from './choreo/contactShadow.js';
import { smearGhosts } from './choreo/smear.js';
import { onSteps } from './choreo/posePath.js';

/** Proof A: the "half a cup" beat in our own drawing system, pushed: a perspective camera over a real table plane, parallax
 * layers with a focus pull, contact shadows, smear ghosts on the fast moves, a stepped (on twos) lunge, and Pip's existing
 * SVG rig driven by the shared choreography. Same channels as the 3D proof; only the renderer differs.
 */
const INK = '#302238';
export interface PipPourProps { audio: string | null }

const rig = (i: number, fr: PourFrame[]) => fr[Math.max(0, Math.min(fr.length - 1, i))]!;
const camOf = (f: PourFrame): Camera => orbitCamera(f.camera.target, f.camera.radius, f.camera.azimuthDeg, f.camera.elevationDeg, f.camera.fovDeg, 1080, 1920);
const poseAt = (t: number): EggPose => {
  const E = EVENTS;
  if (t < E.notice) return 'proud';
  if (t < E.lungeStart) return 'alarmed';
  if (t < E.caught + 0.1) return 'strained';
  if (t < E.settled + 0.2) return 'dodge';
  if (t < E.glanceCard) return 'relieved';
  if (t < E.turnToCamera) return 'thinking';
  return 'skeptical';
};
const pathOf = (pts: Array<{ x: number; y: number }>, close = false) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('') + (close ? 'Z' : '');

export const PipPour: React.FC<PipPourProps> = ({ audio }) => {
  const frame = useCurrentFrame();
  const beat = useMemo(() => buildPourBeat(), []);
  // The lunge and the catch are drawn on twos: held drawings read as snap, smooth in-betweens read as float.
  const fast = frame >= Math.round(EVENTS.lungeStart * FPS) && frame <= Math.round(EVENTS.settled * FPS);
  const drawn = fast ? onSteps(frame, 2) : frame;
  const f = rig(drawn, beat), prev = rig(drawn - 1, beat);
  const cam = camOf(f);
  const P = (x: number, y: number, z = 0) => project([x, y, z], cam);
  const ring = (cx: number, cy: number, cz: number, r: number, n = 36) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(a), cy, cz + r * Math.sin(a)); });
  const focusDepth = P(f.cup.base[0], f.cup.base[1] + 0.05).depth;
  const E = EVENTS;
  const focusOnFace = f.t > E.notice && f.t < E.freezeEnd + 0.1 ? 1 : f.t > E.turnToCamera + 0.2 ? 1 : 0;
  const faceDepth = P(f.pip.x, 0.2).depth;
  const cardDepth = P(CARD[0], CARD[1] + 0.05, 0.43).depth;
  const focus = focusPull(f.camera.cardW, focusOnFace ? faceDepth : focusDepth, cardDepth);
  const aperture = 15;
  const blurWall = blurRadiusPx(P(0, 0.5, 0.45).depth, focus, aperture);
  const blurFg = blurRadiusPx(0.45, focus, aperture * 3.2);
  const o = P(f.pip.x, 0.16 + f.pip.lift);
  const sc = o.scale / 1136;
  const toLocal = (wx: number, wy: number, wz = 0) => { const q = P(wx, wy, wz); return { x: (q.x - o.x) / sc, y: (q.y - o.y) / sc }; };
  const gz = P(f.gaze[0], f.gaze[1], f.gaze[2]);
  const look = Math.max(-1, Math.min(1, (gz.x - o.x) / 260)), lookY = Math.max(-1, Math.min(1, (gz.y - (o.y - 70 * sc * 1136 / 1136)) / 420));
  const yawSquish = 1 - 0.05 * Math.min(1, Math.abs(f.pip.yawDeg) / 30);
  // The cup, drawn from its own cross-section mapped through the world and the camera.
  const cupPt = (x: number, a: number): { x: number; y: number } => { const c = Math.cos(f.cup.tilt), s = Math.sin(f.cup.tilt); return P(f.cup.base[0] + x * c + a * s, f.cup.base[1] - x * s + a * c); };
  const cupOutline = [cupPt(-CUP.radius, CUP.height), cupPt(-CUP.radius, 0), cupPt(CUP.radius, 0), cupPt(CUP.radius, CUP.height)];
  const stream = streamFor(f);
  // Liquid inside the cup: the cross-section clipped at the plane that holds exactly what the cup still holds.
  const tilt = f.cup.tilt;
  const liquidPoly = liquidCrossSection(CUP, tilt, levelForFill(CUP, tilt, f.cup.held)).map(([x, a]) => cupPt(x, a));
  const reach = Math.max(0, Math.min(1, (f.handL[0] - (f.pip.x - 0.17)) / 0.2)); /* the off-hand supports the cup from below, so the reaching arm crosses the belly and not the face */
  const hl = toLocal(f.handL[0], f.handL[1] - 0.085 * reach, -0.03), hr = toLocal(f.handR[0], f.handR[1], -0.03);
  const ghosts = smearGhosts({ x: P(prev.pip.x, 0.16).x, y: P(prev.pip.x, 0.16).y }, { x: o.x, y: o.y }, 2, 9);
  const bowlRim = ring(BOWL.x, BOWL.height, 0, BOWL.radius), bowlBase = ring(BOWL.x, 0, 0, BOWL.radius * 0.5), bowlMilk = ring(BOWL.x, 0.012 + f.bowlLevel, 0, BOWL.radius * 0.72);
  const left = bowlRim.reduce((a, b) => (a.x < b.x ? a : b)), right = bowlRim.reduce((a, b) => (a.x > b.x ? a : b));
  const baseL = bowlBase.reduce((a, b) => (a.x < b.x ? a : b)), baseR = bowlBase.reduce((a, b) => (a.x > b.x ? a : b));
  const hzL = P(-3, 0, 0.45), hzR = P(3.2, 0, 0.45);
  const tablePath = `M${hzL.x} ${hzL.y}L${hzR.x} ${hzR.y}L${hzR.x + 4000} 4200L${hzL.x - 4000} 4200Z`;
  const shadow = (wx: number, h: number, r: number) => { const s = contactShadow(r, h); const c = P(wx, 0, 0); return <ellipse cx={c.x} cy={c.y + 4} rx={s.rx * c.scale} ry={s.ry * c.scale} fill="#10231f" opacity={s.opacity} style={{ filter: `blur(${s.blur * c.scale * 0.5}px)` }} />; };
  const cardC = P(CARD[0], CARD[1] + 0.05, 0.43), cardTL = P(CARD[0] - 0.115, CARD[1] + 0.2, 0.43), cardTR = P(CARD[0] + 0.115, CARD[1] + 0.2, 0.43), cardBL = P(CARD[0] - 0.115, CARD[1] - 0.1, 0.43);
  const cardM = `matrix(${(cardTR.x - cardTL.x) / 230} ${(cardTR.y - cardTL.y) / 230} ${(cardBL.x - cardTL.x) / 300} ${(cardBL.y - cardTL.y) / 300} ${cardTL.x} ${cardTL.y})`;
  const wallLines: React.ReactNode[] = [];
  for (let y = -0.05; y <= 1.4; y += 0.075) { const a = P(-3, y, 0.45), b = P(3.2, y, 0.45); wallLines.push(<path key={`h${y}`} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#0C2724" strokeWidth={2.2} opacity={0.5} />); }
  for (let r = 0, y = -0.05; y <= 1.4; y += 0.075, r++) for (let x = -2.4 + (r % 2) * 0.075; x <= 2.6; x += 0.15) { const a = P(x, y, 0.45), b = P(x, y + 0.075, 0.45); wallLines.push(<path key={`v${r}-${x}`} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#0C2724" strokeWidth={1.8} opacity={0.4} />); }
  const boards: React.ReactNode[] = [];
  for (let z = 0.45; z > cam.pos[2] + 0.2; z -= 0.16) { const a = P(-3, 0, z), b = P(3.2, 0, z); if (a.depth < 0.15 || b.depth < 0.15) continue; boards.push(<path key={z} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#7B5535" strokeWidth={Math.max(1.5, 0.006 * a.scale)} opacity={0.8} />); }
  const jars = [[0.28, 0.07, '#E0A15F'], [0.38, 0.1, '#8DB7A0'], [0.5, 0.06, '#E67367'], [0.6, 0.09, '#E0A15F']] as const;
  const dropsFor = (): React.ReactNode[] => {
    // A short burst at the landing point while the stream hits the bowl, and over the rim at the catch.
    const out: React.ReactNode[] = [];
    const land = stream?.landing;
    if (land && f.flow > 0.12) for (let k = 0; k < 7; k++) { const u = ((frame * 0.19 + k * 0.37) % 1), a = k * 2.4; const p = P(land[0] + Math.cos(a) * 0.045 * u, 0.02 + 0.07 * Math.sin(Math.PI * u), Math.sin(a) * 0.04 * u); out.push(<circle key={k} cx={p.x} cy={p.y} r={4.5 * (1 - u * 0.5)} fill="#FBFAF2" stroke={INK} strokeWidth={2} />); }
    return out;
  };
  const vignette = <radialGradient id="vg" cx="50%" cy="46%" r="75%"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#07151a" stopOpacity="0.55" /></radialGradient>;
  const e = EVENTS;
  const flash = f.t > e.tip && f.t < e.tip + 0.07 ? 0.08 : 0;
  return <AbsoluteFill style={{ background: '#0E2A28' }}>
    {audio && <Audio src={staticFile(audio)} />}
    <style>{`@font-face{font-family:'Instrument Serif';font-weight:400;src:url('${staticFile('fonts/InstrumentSerif-Regular.ttf')}') format('truetype');font-display:block}`}</style>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <defs>
        <linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1D4A44" /><stop offset="1" stopColor="#2E6A60" /></linearGradient>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#FFE3B0" stopOpacity="0.5" /><stop offset="1" stopColor="#FFE3B0" stopOpacity="0" /></radialGradient>
        <linearGradient id="tableg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.28" /><stop offset="0.5" stopColor="#000" stopOpacity="0" /></linearGradient>
        {vignette}
      </defs>
      {/* background layer: wall, shelf and card, softened by the focus pull and shifted by parallax */}
      <g style={{ filter: `blur(${blurWall.toFixed(1)}px)` }}>
        <rect x={-60} y={-60} width={1200} height={2040} fill="url(#wallg)" />
        {wallLines}
        {(() => { const s = P(0.42, 0.33, 0.4), a = P(0.17, 0.33, 0.4), b = P(0.67, 0.33, 0.4); return <g><path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#8C6039" strokeWidth={s.scale * 0.024} strokeLinecap="round" />{jars.map(([x, h, c]) => { const p = P(x, 0.338 + h / 2, 0.4); return <rect key={x} x={p.x - 0.028 * p.scale} y={p.y - (h / 2) * p.scale} width={0.056 * p.scale} height={h * p.scale} rx={10} fill={c} stroke={INK} strokeWidth={4} />; })}</g>; })()}
        {(() => { const p = P(0.12, 0.55, 0.44), q = P(0.12, 0.66, 0.44); return <g><path d={`M${q.x} ${q.y}L${p.x} ${p.y}`} stroke={INK} strokeWidth={5} /><ellipse cx={p.x} cy={p.y + 18} rx={0.03 * p.scale} ry={0.045 * p.scale} fill="#CFCABD" stroke={INK} strokeWidth={4} /></g>; })()}
        <circle cx={cardC.x} cy={cardC.y} r={Math.hypot(cardTR.x - cardTL.x, cardBL.y - cardTL.y) * 0.9} fill="url(#glow)" opacity={0.6} />
        <g transform={cardM}>
          <rect x={0} y={0} width={230} height={300} rx={6} fill="#FFF3D2" stroke={INK} strokeWidth={5} />
          <circle cx={115} cy={14} r={9} fill="#D13A2F" stroke={INK} strokeWidth={3} />
          <text x={115} y={62} textAnchor="middle" fontFamily="Instrument Serif" fontSize={40} fill="#C0392B">COOKIES</text>
          {['2 eggs', '1 cup flour', '1/2 cup milk', 'stir 2 min'].map((t, i) => <text key={t} x={26} y={116 + i * 44} fontFamily="Instrument Serif" fontSize={30} fill={INK}>{t}</text>)}
          <ellipse cx={86} cy={193} rx={62} ry={21} fill="none" stroke="#D13A2F" strokeWidth={5} transform="rotate(-3 86 193)" />
        </g>
      </g>
      {/* table plane, in perspective */}
      <g><path d={tablePath} fill="#BE8F5E" />{boards}<path d={tablePath} fill="url(#tableg)" /></g>
      {shadow(BOWL.x, 0, BOWL.radius * 1.05)}
      {shadow(f.cup.base[0] + 0.0, Math.max(0, f.cup.base[1] - 0.02), CUP.radius * 1.5)}
      {shadow(f.pip.x, f.pip.lift, 0.115)}
      {/* bowl */}
      <g>
        <path d={pathOf(bowlBase, true)} fill="#2C5B54" />
        <path d={`M${left.x} ${left.y}L${baseL.x} ${baseL.y}L${baseR.x} ${baseR.y}L${right.x} ${right.y}Z`} fill="#5E9F96" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M${left.x + 20} ${left.y + 30}Q${(left.x + baseL.x) / 2 + 10} ${(left.y + baseL.y) / 2 + 40} ${baseL.x + 18} ${baseL.y - 8}`} stroke="#B9E0D8" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.7} />
        <path d={pathOf(bowlRim, true)} fill="#2C5B54" stroke={INK} strokeWidth={6} />
        <path d={pathOf(bowlMilk, true)} fill="#FBFAF2" stroke="#C9C7B8" strokeWidth={3} />
        <ellipse cx={P(BOWL.x - 0.02, 0.02).x} cy={P(BOWL.x, 0.04).y + 6} rx={0.04 * P(BOWL.x, 0).scale} ry={0.012 * P(BOWL.x, 0).scale} fill="#F2E8D0" opacity={0.9} />
        {stream?.landing && f.flow > 0.1 && (() => { const c = P(stream.landing[0], 0.014 + f.bowlLevel, stream.landing[2]); return [0, 1, 2].map((k) => { const u = ((frame * 0.12 + k * 0.33) % 1); return <ellipse key={k} cx={c.x} cy={c.y} rx={(0.012 + u * 0.05) * c.scale} ry={(0.012 + u * 0.05) * c.scale * 0.3} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={1 - u} />; }); })()}
      </g>
      {/* the cup sits behind Pip's hands, in front of the bowl */}
      <g>
        <path d={pathOf(cupOutline)} fill="#DDF2F7" fillOpacity={0.35} stroke={INK} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
        <path d={pathOf(liquidPoly, true)} fill="#FBFAF2" stroke="#BDB9A8" strokeWidth={3} />
        {[0.39, 0.78].map((m) => { const a = cupPt(-CUP.radius, CUP.height * m), b = cupPt(-CUP.radius * 0.4, CUP.height * m); return <path key={m} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={INK} strokeWidth={m > 0.5 ? 5 : 3} strokeLinecap="round" />; })}
        {(() => { const a = cupPt(-CUP.radius, CUP.height * 0.85), c = cupPt(HANDLE[0] - 0.012, CUP.height * 0.5), d = cupPt(-CUP.radius, CUP.height * 0.15); return <path d={`M${a.x} ${a.y}Q${c.x} ${c.y - 20} ${c.x} ${c.y}Q${c.x} ${c.y + 20} ${d.x} ${d.y}`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />; })()}
        {(() => { const a = cupPt(-CUP.radius * 0.7, CUP.height * 0.92), b = cupPt(-CUP.radius * 0.7, CUP.height * 0.4); return <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#fff" strokeWidth={5} opacity={0.7} strokeLinecap="round" />; })()}
        {stream && (() => { const pts = stream.points.map((p) => P(p[0], p[1], p[2])); const w = (0.004 + 0.012 * f.flow) * pts[0]!.scale; return <g strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={pathOf(pts)} stroke={INK} strokeWidth={w + 8} /><path d={pathOf(pts)} stroke="#FBFAF2" strokeWidth={w} /></g>; })()}
        {dropsFor()}
      </g>
      {/* Pip: smear ghosts on the fast move, then the character */}
      {ghosts.map((g, i) => <g key={i} opacity={g.opacity} transform={`translate(${g.x} ${g.y}) scale(${sc * yawSquish} ${sc * g.stretch})`}><EggCharacter id={`pg${i}`} pose={poseAt(f.t)} frame={frame} look={look} lookY={lookY} squash={-f.pip.squash} bodyLean={f.pip.lean} /></g>)}
      <g transform={`translate(${o.x} ${o.y}) scale(${sc * yawSquish} ${sc})`}>
        <EggCharacter id="pip" pose={poseAt(f.t)} frame={frame} look={look} lookY={lookY} squash={-f.pip.squash} bodyLean={f.pip.lean} eyesClosed={f.pip.eyeOpen < 0.2} pupil={f.t > e.notice && f.t < e.lungeStart ? 0.6 : 1} leftHandTarget={hl} rightHandTarget={hr} />
      </g>
      {/* foreground: an out-of-focus spoon edge shifts with the camera, giving the frame a near plane */}
      {(() => { const p = P(-0.34, 0.0, -0.45); return <g style={{ filter: `blur(${blurFg.toFixed(1)}px)` }} opacity={0.9}><ellipse cx={p.x} cy={p.y - 30} rx={0.08 * p.scale} ry={0.13 * p.scale} fill="#8C5F3A" stroke={INK} strokeWidth={6} transform={`rotate(-18 ${p.x} ${p.y})`} /><rect x={p.x - 0.02 * p.scale} y={p.y} width={0.04 * p.scale} height={0.5 * p.scale} fill="#8C5F3A" stroke={INK} strokeWidth={6} transform={`rotate(-18 ${p.x} ${p.y})`} /></g>; })()}
      <rect width="1080" height="1920" fill="url(#vg)" />
      {flash > 0 && <rect width="1080" height="1920" fill="#fff" opacity={flash} />}
    </svg>
  </AbsoluteFill>;
};
export const PIP_POUR_FRAMES = BEAT_FRAMES;
export type { Vec3 };
