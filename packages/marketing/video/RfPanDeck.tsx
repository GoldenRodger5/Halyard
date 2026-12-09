import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Brand, FONTS } from './kit.js';
import { PANS, closest, pan, ratio, sq, type Pan } from './rfPans.js';

/** Which pan can hold this batter: true-to-scale pan areas on a graph-paper grid. Blueprint blue, white line work, saffron highlight.
 * Frame index = slide index (renderStills over frames 0..5). One grid square is one inch (27 px, or 54 px on the hook slide).
 * Pure arithmetic: width x length, pi x r x r. Same batter depth assumed, so the area ratio is the guide.
 */
export interface RfPanDeckProps { [k: string]: never }

const BLUE = '#0D2F66', BLUE_DEEP = '#0A2452', GRID = 'rgba(160,196,255,0.20)', GRID_MAJOR = 'rgba(160,196,255,0.34)', LINE = '#FFFFFF', SAFFRON = '#F4B83B', PAPER = '#F6F8FB', INK = '#0B2350', MUTED = 'rgba(255,255,255,0.78)';
const SANS = 'Inter, sans-serif';
const W = 1080, H = 1350;
const NUM: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1' };

const Ground: React.FC<{ cell: number; paper?: boolean }> = ({ cell, paper }) => {
  const minor = paper ? 'rgba(13,47,102,0.12)' : GRID, major = paper ? 'rgba(13,47,102,0.24)' : GRID_MAJOR;
  return (
    <AbsoluteFill style={{ background: paper ? PAPER : `radial-gradient(120% 90% at 50% 30%, ${BLUE} 0%, ${BLUE_DEEP} 100%)` }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: Math.ceil(W / cell) + 1 }, (_, i) => <line key={`v${i}`} x1={i * cell} y1={0} x2={i * cell} y2={H} stroke={i % 5 === 0 ? major : minor} strokeWidth={i % 5 === 0 ? 1.6 : 1} />)}
        {Array.from({ length: Math.ceil(H / cell) + 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * cell} x2={W} y2={i * cell} stroke={i % 5 === 0 ? major : minor} strokeWidth={i % 5 === 0 ? 1.6 : 1} />)}
      </svg>
    </AbsoluteFill>
  );
};

const Tag: React.FC<{ children: React.ReactNode; size?: number; color?: string; weight?: number; ls?: number }> = ({ children, size = 30, color = SAFFRON, weight = 600, ls = 3.2 }) => (
  <div style={{ fontFamily: SANS, fontWeight: weight, fontSize: size, letterSpacing: ls, color, textTransform: 'uppercase', ...NUM }}>{children}</div>
);

/** A pan drawn at `cell` px per inch with its top-left at (x, y), on the grid. */
const PanShape: React.FC<{ p: Pan; x: number; y: number; cell: number; hot?: boolean; label?: boolean; fill?: string; size?: number; landscape?: boolean; dashed?: boolean }> = ({ p, x, y, cell, hot, label = true, fill, size = 30, landscape = true, dashed }) => {
  const stroke = hot ? SAFFRON : LINE;
  const f = dashed ? 'none' : (fill ?? (hot ? 'rgba(244,184,59,0.9)' : 'rgba(255,255,255,0.10)'));
  const dash = dashed ? '14 9' : undefined;
  let w: number, h: number;
  if (p.shape.kind === 'rect') { const long = Math.max(p.shape.w, p.shape.l), short = Math.min(p.shape.w, p.shape.l); w = (landscape ? long : short) * cell; h = (landscape ? short : long) * cell; } else { w = h = p.shape.d * cell; }
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {p.shape.kind === 'rect' ? <rect x={1.5} y={1.5} width={w - 3} height={h - 3} fill={f} stroke={stroke} strokeWidth={3.5} strokeDasharray={dash} rx={4} /> : <circle cx={w / 2} cy={h / 2} r={w / 2 - 1.5} fill={f} stroke={stroke} strokeWidth={3.5} strokeDasharray={dash} />}
      </svg>
      {label ? (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: hot ? BLUE_DEEP : LINE, ...NUM }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: size, letterSpacing: -0.5, lineHeight: 1.05 }}>{p.short}</div>
          <div style={{ fontFamily: SANS, fontWeight: 400, fontSize: size * 0.82, color: hot ? BLUE_DEEP : MUTED, marginTop: 2 }}>{sq(p.area)} sq in</div>
        </div>
      ) : null}
    </div>
  );
};

/** A blueprint dimension line with end ticks and a centred label. */
const Dim: React.FC<{ x: number; y: number; len: number; vertical?: boolean; text: string; color?: string; size?: number }> = ({ x, y, len, vertical, text, color = MUTED, size = 28 }) => {
  const w = vertical ? 40 : len, h = vertical ? len : 40;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {vertical ? (<><line x1={20} y1={0} x2={20} y2={len} stroke={color} strokeWidth={2} /><line x1={8} y1={0} x2={32} y2={0} stroke={color} strokeWidth={2} /><line x1={8} y1={len} x2={32} y2={len} stroke={color} strokeWidth={2} /></>)
          : (<><line x1={0} y1={20} x2={len} y2={20} stroke={color} strokeWidth={2} /><line x1={0} y1={8} x2={0} y2={32} stroke={color} strokeWidth={2} /><line x1={len} y1={8} x2={len} y2={32} stroke={color} strokeWidth={2} /></>)}
      </svg>
      <div style={{ position: 'absolute', left: vertical ? 44 : 0, top: vertical ? len / 2 - size * 0.6 : -4, width: vertical ? 200 : len, textAlign: vertical ? 'left' : 'center', fontFamily: SANS, fontWeight: 600, fontSize: size, color, ...NUM, ...(vertical ? {} : { transform: 'translateY(-34px)' }) }}>{text}</div>
    </div>
  );
};

const Foot: React.FC<{ n: number; total?: number; paper?: boolean; text?: string }> = ({ n, total = 6, paper, text }) => (
  <div style={{ position: 'absolute', left: 70, right: 70, bottom: 54, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontFamily: SANS, fontSize: 30, color: paper ? 'rgba(11,35,80,0.72)' : MUTED, ...NUM }}>
    <span style={{ maxWidth: 820, lineHeight: 1.3 }}>{text ?? 'Same batter depth assumed. Areas in square inches.'}</span>
    <span style={{ fontWeight: 600, letterSpacing: 2 }}>{n}/{total}</span>
  </div>
);

const Head: React.FC<{ kicker: string; lines: Array<string | { hot: string }>; size?: number; color?: string; top?: number }> = ({ kicker, lines, size = 104, color = LINE, top = 74 }) => (
  <div style={{ position: 'absolute', left: 70, top, width: 940 }}>
    <Tag>{kicker}</Tag>
    <div style={{ marginTop: 18, fontFamily: SANS, fontWeight: 600, fontSize: size, lineHeight: 1.02, letterSpacing: -size * 0.03, color }}>
      {lines.map((l, i) => <div key={i} style={typeof l === 'string' ? undefined : { color: SAFFRON }}>{typeof l === 'string' ? l : l.hot}</div>)}
    </div>
  </div>
);

// ---------- slide 1: the hook ----------
const S1: React.FC = () => {
  const c = 60;
  const big = pan('p9x13'), small = pan('p8x8');
  const x0 = 60 * 3, y0 = 60 * 10; // snapped to the grid
  return (
    <>
      <Ground cell={c} />
      <Head kicker="Pan math" lines={['The recipe: 9 × 13.', { hot: 'Your pan: 8 × 8.' }]} size={96} />
      <div style={{ position: 'absolute', left: 70, top: 352, width: 940, fontFamily: SANS, fontSize: 40, lineHeight: 1.3, color: MUTED }}>Same batter. Will it fit?</div>
      <Dim x={x0} y={y0 - 70} len={13 * c} text="13 in" />
      <Dim x={x0 - 62} y={y0} len={9 * c} vertical text="" />
      <div style={{ position: 'absolute', left: x0 - 150, top: y0 + 4.5 * c - 18, width: 80, textAlign: 'right', fontFamily: SANS, fontWeight: 600, fontSize: 28, color: MUTED, ...NUM }}>9 in</div>
      <PanShape p={big} x={x0} y={y0} cell={c} landscape label={false} />
      <PanShape p={small} x={x0} y={y0} cell={c} hot label={false} />
      {/* the shortfall, hatched */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs><pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="14" stroke="rgba(255,255,255,0.45)" strokeWidth="3" /></pattern></defs>
        <rect x={x0 + 8 * c + 3} y={y0 + 3} width={5 * c - 6} height={9 * c - 6} fill="url(#hatch)" />
        <rect x={x0 + 3} y={y0 + 8 * c + 3} width={8 * c - 6} height={c - 6} fill="url(#hatch)" />
      </svg>
      <div style={{ position: 'absolute', left: x0 + 4 * c - 150, top: y0 + 4 * c - 60, width: 300, textAlign: 'center', fontFamily: SANS, color: BLUE_DEEP, ...NUM }}>
        <div style={{ fontWeight: 600, fontSize: 56, letterSpacing: -1, color: BLUE_DEEP }}>8 × 8</div>
        <div style={{ fontSize: 34, color: BLUE_DEEP }}>{sq(small.area)} sq in</div>
      </div>
      <div style={{ position: 'absolute', left: x0 + 8 * c + 28, top: y0 + 3 * c, width: 5 * c - 40, textAlign: 'center', fontFamily: SANS, color: LINE, ...NUM }}>
        <div style={{ fontWeight: 600, fontSize: 40 }}>9 × 13</div>
        <div style={{ fontSize: 30, color: MUTED }}>{sq(big.area)} sq in</div>
      </div>
      <div style={{ position: 'absolute', left: 70, top: y0 + 9 * c + 36, width: 700, fontFamily: SANS, fontWeight: 600, fontSize: 38, lineHeight: 1.25, color: SAFFRON, ...NUM }}>{sq(big.area - small.area)} sq in of the pan is missing.</div>
      <div style={{ position: 'absolute', right: 70, bottom: 54, display: 'flex', alignItems: 'center', gap: 16, padding: '16px 30px', border: `3px solid ${SAFFRON}`, borderRadius: 999, fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3.2, color: SAFFRON }}>
        SWIPE
        <svg width="46" height="22" viewBox="0 0 46 22"><path d="M2 11 H42 M32 3 L42 11 L32 19" fill="none" stroke={SAFFRON} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    </>
  );
};

// ---------- slide 2: every pan to scale ----------
const S2: React.FC = () => {
  const c = 27;
  const rows: Array<Array<[string, number, number]>> = [
    [['half', 0, 0], ['jelly', 18, 0]],
    [['p9x13', 0, 13], ['r10', 14, 13], ['p9x9', 25, 13]],
    [['r9', 0, 24], ['p8x8', 10, 24], ['loaf', 19, 24]],
  ];
  // Grid lines every 27 px; shapes are placed on whole inches. Rows start 1 inch apart from the previous row's tallest pan.
  const ox = 54, oy = 27 * 13;
  return (
    <>
      <Ground cell={c} />
      <Head kicker="True to scale" lines={['Every pan,', { hot: 'drawn to scale.' }]} size={84} />
      <div style={{ position: 'absolute', left: 70, top: 306, width: 940, fontFamily: SANS, fontSize: 30, lineHeight: 1.3, color: MUTED }}>One grid square is 1 inch by 1 inch. Area in square inches.</div>
      {rows.flat().map(([id, gx, gy]) => <PanShape key={id} p={pan(id)} x={ox + gx * c} y={oy + gy * c} cell={c} hot={id === 'p9x13'} size={id === 'loaf' || id === 'p8x8' ? 28 : 32} />)}
      <Foot n={2} text="Rectangles: width × length. Rounds: π × radius × radius." />
    </>
  );
};

// ---------- slide 3: the rule ----------
const S3: React.FC = () => (
  <>
    <Ground cell={54} />
    <Head kicker="The swap rule" lines={['Compare areas,', { hot: 'not pan names.' }]} size={96} />
    <div style={{ position: 'absolute', left: 70, top: 396, width: 940, ...NUM }}>
      <div style={{ border: `3.5px solid ${LINE}`, borderRadius: 12, padding: '48px 40px', background: 'rgba(255,255,255,0.07)' }}>
        <div style={{ fontFamily: SANS, fontSize: 36, color: MUTED }}>Batter to use =</div>
        <div style={{ marginTop: 22, whiteSpace: 'nowrap', fontFamily: SANS, fontWeight: 600, fontSize: 41, letterSpacing: -0.6, color: LINE }}>
          <span style={{ color: SAFFRON }}>your pan area</span> ÷ recipe pan area × batter
        </div>
      </div>
      <div style={{ marginTop: 56, display: 'flex', flexDirection: 'column', gap: 38 }}>
        {[
          ['Rectangle', 'width × length'],
          ['Round', 'π × radius × radius'],
          ['Assumes', 'the same batter depth'],
        ].map(([a, b]) => (
          <div key={a} style={{ display: 'flex', alignItems: 'baseline', gap: 26, borderBottom: '2px solid rgba(255,255,255,0.28)', paddingBottom: 30 }}>
            <div style={{ width: 250, fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 3, color: SAFFRON, textTransform: 'uppercase' }}>{a}</div>
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 56, color: LINE }}>{b}</div>
          </div>
        ))}
      </div>
    </div>
    <Foot n={3} text="The ratio is a guide, not a promise: it assumes the same depth of batter." />
  </>
);

// ---------- slide 4: two worked examples ----------
const Worked: React.FC<{ y: number; n: string; from: Pan; to: Pan; verdict: string; draw: 'inside' | 'around' }> = ({ y, n, from, to, verdict, draw }) => {
  const r = ratio(from, to);
  const c = 24;
  const big = draw === 'inside' ? from : to, small = draw === 'inside' ? to : from;
  const bw = 13 * c, bh = 9 * c;
  return (
    <div style={{ position: 'absolute', left: 70, top: y, width: 940, height: 520 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: SAFFRON }}>{n}</div>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 50, color: LINE, letterSpacing: -1, ...NUM }}>{from.short} recipe, {to.short} pan</div>
      </div>
      <div style={{ position: 'relative', marginTop: 30, height: bh + 8 }}>
        <div style={{ position: 'absolute', left: 0, top: 0 }}>
          {draw === 'inside' ? (
            <>
              <PanShape p={big} x={0} y={0} cell={c} label={false} />
              <PanShape p={small} x={0} y={0} cell={c} hot label={false} />
            </>
          ) : (
            <>
              {/* reverse case: the pan you own is the big one and is the thing being filled; the recipe's smaller pan is only an outline */}
              <PanShape p={big} x={0} y={0} cell={c} hot label={false} />
              <PanShape p={small} x={0} y={0} cell={c} dashed label={false} />
            </>
          )}
        </div>
        <div style={{ position: 'absolute', left: bw + 56, top: -6, width: 940 - bw - 56, ...NUM }}>
          <div style={{ fontFamily: SANS, fontSize: 38, color: MUTED }}>{sq(to.area)} ÷ {sq(from.area)}</div>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 86, color: SAFFRON, letterSpacing: -2, lineHeight: 1.05 }}>about {r < 1 ? r.toFixed(2) : r.toFixed(1)}</div>
          <div style={{ marginTop: 14, fontFamily: SANS, fontSize: 30, lineHeight: 1.25, color: MUTED }}><div>Filled: your pan.</div><div>{draw === 'inside' ? 'Outline: recipe pan.' : 'Dashed: recipe pan.'}</div></div>
        </div>
      </div>
      <div style={{ marginTop: 26, fontFamily: SANS, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: LINE }}>{verdict}</div>
    </div>
  );
};
const S4: React.FC = () => (
  <>
    <Ground cell={54} />
    <Head kicker="Two examples" lines={['The same sum,', { hot: 'both directions.' }]} size={84} />
    <Worked y={340} n="A" from={pan('p9x13')} to={pan('p8x8')} draw="inside" verdict="Use about half the batter: the 8 × 8 has about half the area." />
    <Worked y={790} n="B" from={pan('p8x8')} to={pan('p9x13')} draw="around" verdict="Make about 1.8 times the batter to keep the same depth." />
    <Foot n={4} />
  </>
);

// ---------- slide 5: what else changes ----------
const Section: React.FC<{ x: number; label: string; fillH: number; note: string; hot?: boolean }> = ({ x, label, fillH, note, hot }) => {
  const w = 290, h = 380;
  return (
    <div style={{ position: 'absolute', left: x, top: 0, width: w }}>
      <svg width={w} height={h + 20} viewBox={`0 0 ${w} ${h + 20}`}>
        <path d={`M12 14 V${h} H${w - 12} V14`} fill="none" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
        <rect x={17} y={h - fillH} width={w - 34} height={fillH - 3} fill={hot ? SAFFRON : 'rgba(244,184,59,0.78)'} />
      </svg>
      <div style={{ marginTop: 12, fontFamily: SANS, fontWeight: 600, fontSize: 40, color: LINE, lineHeight: 1.15 }}>{label}</div>
      <div style={{ marginTop: 8, fontFamily: SANS, fontSize: 34, color: MUTED, lineHeight: 1.25 }}>{note}</div>
    </div>
  );
};
const S5: React.FC = () => (
  <>
    <Ground cell={54} />
    <Head kicker="Besides the pan" lines={['Depth decides', { hot: 'when to check.' }]} size={92} />
    <div style={{ position: 'absolute', left: 70, top: 330, width: 940, fontFamily: SANS, fontSize: 38, lineHeight: 1.32, color: MUTED }}>A different pan changes the depth of the same batter. Side view, same batter:</div>
    <div style={{ position: 'absolute', left: 70, top: 460, width: 940, height: 600 }}>
      <Section x={0} label="Wider pan" fillH={146} note="Thinner layer. Check earlier." />
      <Section x={325} label="Same pan" fillH={228} note="Follow the recipe, then look." hot />
      <Section x={650} label="Smaller pan" fillH={325} note="Deeper layer. Check later." />
    </div>
    <div style={{ position: 'absolute', left: 70, top: 1052, width: 940, fontFamily: SANS, fontWeight: 600, fontSize: 40, lineHeight: 1.3, color: LINE }}>
      The pan must be at least as deep as the batter needs. Judge doneness by the recipe’s own cues, not the old timer.
    </div>
    <Foot n={5} text="No exact times: they depend on the recipe and oven." />
  </>
);

// ---------- slide 6: the cheat sheet ----------
const S6: React.FC = () => {
  const keyOrder = PANS;
  return (
    <>
      <Ground cell={54} paper />
      <div style={{ position: 'absolute', left: 70, top: 64, width: 940 }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3.2, color: '#B7791A', textTransform: 'uppercase' }}>Save this</div>
        <div style={{ marginTop: 12, fontFamily: SANS, fontWeight: 600, fontSize: 80, lineHeight: 1.02, letterSpacing: -2.4, color: INK }}>Pan swap table</div>
        <div style={{ marginTop: 12, fontFamily: SANS, fontSize: 31, lineHeight: 1.3, color: 'rgba(11,35,80,0.82)' }}>Recipe pan, then the two nearest pans by area and the batter to use (about).</div>
      </div>
      <div style={{ position: 'absolute', left: 70, top: 334, width: 940, display: 'flex', gap: 18, fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 2.4, textTransform: 'uppercase', color: '#8A5A00' }}>
        <div style={{ width: 270 }}>Recipe says</div>
        <div style={{ flex: 1 }}>You have: batter to use</div>
      </div>
      <div style={{ position: 'absolute', left: 70, top: 376, width: 940, ...NUM }}>
        {keyOrder.map((p, i) => (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 18, height: 98, borderTop: i === 0 ? `3px solid ${INK}` : '1.5px solid rgba(13,47,102,0.35)', borderBottom: i === keyOrder.length - 1 ? `3px solid ${INK}` : undefined }}>
            <div style={{ width: 270 }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 36, color: INK, letterSpacing: -0.5, lineHeight: 1.05 }}>{p.short}</div>
              <div style={{ fontFamily: SANS, fontSize: 28, color: 'rgba(11,35,80,0.72)' }}>{sq(p.area)} sq in</div>
            </div>
            {closest(p, 2).map(({ pan: q, ratio: r }) => (
              <div key={q.id} style={{ flex: 1, background: '#FFF4D6', border: '2.5px solid #D99A1E', borderRadius: 10, padding: '8px 14px', lineHeight: 1.1 }}>
                <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 31, color: INK }}>{q.short}</div>
                <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, color: '#8A5A00' }}>× {r.toFixed(1)}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 70, right: 70, bottom: 58, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontFamily: SANS, fontSize: 28, lineHeight: 1.3, color: 'rgba(11,35,80,0.84)', maxWidth: 700 }}>× 0.7 means about 70 percent of the batter. Same depth assumed. Nominal sizes: loaf pans taper, so treat loaf factors as rough.</div>
        <div style={{ filter: 'none' }}><Brand wordmark="RecipeFix" mark="brand/recipefix-mark-512.png" size={54} color={INK} /></div>
      </div>
    </>
  );
};

export const RfPanDeck: React.FC<RfPanDeckProps> = () => {
  const f = useCurrentFrame();
  const slides = [S1, S2, S3, S4, S5, S6];
  const S = slides[Math.min(f, slides.length - 1)]!;
  return <AbsoluteFill><style>{FONTS}</style><S /></AbsoluteFill>;
};
