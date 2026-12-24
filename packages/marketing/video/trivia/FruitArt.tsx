import React from 'react';

/** Original vector fruit art for food puzzles. Drawn in a 240 x 240 box centred on 0,0.
 * `cut` shows the cross-section; `ring` (0..1) circles every seed in lime so a clue can point at them.
 */
export type FruitId = 'banana' | 'tomato' | 'watermelon' | 'strawberry';
const INK = '#2A2433', LIME = '#C6F24E';
const Ring: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) => o > 0 ? <circle cx={x} cy={y} r={r} fill="none" stroke={LIME} strokeWidth="5" opacity={o}/> : null;

export const FruitArt: React.FC<{ id: FruitId; mode?: 'whole' | 'cut'; ring?: number }> = ({ id, mode = 'whole', ring = 0 }) => {
  if (id === 'banana') return mode === 'whole'
    ? <g strokeLinejoin="round"><path d="M-116-6Q-8 126 114-72L98-96Q2 46-104-40Z" fill="#FFD84A" stroke={INK} strokeWidth="7"/><path d="M-90-20Q-10 70 82-62" fill="none" stroke="#FFF1A0" strokeWidth="9" strokeLinecap="round" opacity=".8"/><path d="M-120-26L-104-44L-92-26Z" fill="#7A5A33" stroke={INK} strokeWidth="5"/><ellipse cx="108" cy="-84" rx="9" ry="6" transform="rotate(-48 108 -84)" fill="#4A3321"/></g>
    : <g><circle r="86" fill="#FFD84A" stroke={INK} strokeWidth="7"/><circle r="66" fill="#FFF3C0"/><path d="M0-62Q10-10 62 20M0-62Q-10-10-62 20M-62 20Q0 34 62 20" fill="none" stroke="#F1DD99" strokeWidth="6"/>{[[0, -4], [-11, 10], [11, 10]].map(([x, y], i) => <React.Fragment key={i}><circle cx={x} cy={y} r="5" fill="#4A3321"/><Ring x={x!} y={y!} r={14} o={ring}/></React.Fragment>)}</g>;
  if (id === 'tomato') return mode === 'whole'
    ? <g><circle r="96" fill="#E5483B" stroke={INK} strokeWidth="7"/><path d="M-60-46Q-30-82 14-80" fill="none" stroke="#FF9286" strokeWidth="12" strokeLinecap="round" opacity=".8"/><path d="M0-96L-22-70L-58-76L-34-52L-50-26L-8-40L0-12L14-42L52-28L34-54L60-78L22-70Z" transform="translate(0 -2) scale(.8)" fill="#4FA05C" stroke={INK} strokeWidth="6" strokeLinejoin="round"/></g>
    : <g><circle r="94" fill="#E5483B" stroke={INK} strokeWidth="7"/><circle r="76" fill="#F8806F"/>{[0, 120, 240].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0-8Q-34-14-40-52Q0-76 40-52Q34-14 0-8Z" fill="#FFD58A" stroke="#F2A24A" strokeWidth="3"/>{[[-14, -42], [12, -46], [0, -28]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="6" ry="4" fill="#FFF7D8"/></g>)}</g>)}{[0, 120, 240].flatMap((a) => [[-14, -42], [12, -46], [0, -28]].map(([x, y]) => { const r = a * Math.PI / 180; return [x! * Math.cos(r) - y! * Math.sin(r), x! * Math.sin(r) + y! * Math.cos(r)] as const; })).map(([x, y], i) => <Ring key={i} x={x} y={y} r={11} o={ring}/>)}</g>;
  if (id === 'watermelon') {
    const seeds: Array<[number, number]> = [[-60, -26], [-24, -2], [22, -26], [58, -10], [-2, 32], [-44, 20], [36, 14]];
    return <g transform="translate(0 40)"><path d="M-112-48A112 112 0 0 0 112-48Z" fill="#2F8F4B" stroke={INK} strokeWidth="7" strokeLinejoin="round"/><path d="M-98-48A98 98 0 0 0 98-48Z" fill="#EAF6D2"/><path d="M-90-48A90 90 0 0 0 90-48Z" fill="#F04E64"/><path d="M-112-48H112" stroke={INK} strokeWidth="7"/>{seeds.map(([x, y], i) => <React.Fragment key={i}><path d={`M${x} ${y - 10}Q${x + 9} ${y} ${x} ${y + 10}Q${x - 9} ${y} ${x} ${y - 10}Z`} fill="#2A1F2B" transform={`translate(0 ${-y * 0 + 0})`}/><Ring x={x} y={y} r={14} o={ring}/></React.Fragment>)}</g>;
  }
  const seedsOut: Array<[number, number]> = [[-62, -34], [-38, -62], [0, -70], [38, -62], [62, -34], [74, 6], [-74, 6], [-60, 44], [58, 44], [-32, 74], [30, 74]];
  const body = 'M0 104C-74 78-100 4-84-44C-62-90 62-90 84-44C100 4 74 78 0 104Z';
  return mode === 'whole'
    ? <g><path d={body} fill="#E8344F" stroke={INK} strokeWidth="7" strokeLinejoin="round"/>{[[-40, -20], [0, -30], [40, -20], [-56, 18], [-18, 8], [22, 8], [58, 18], [-30, 46], [8, 40], [36, 50], [0, 72], [-8, -4]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="6" fill="#FFE27A" stroke="#B88A1A" strokeWidth="1.5"/>)}<path d="M0-74L-34-102L-14-76L-52-86L-22-62L-14-60ZM0-74L34-102L14-76L52-86L22-62L14-60Z" fill="#4FA05C" stroke={INK} strokeWidth="5" strokeLinejoin="round"/></g>
    : <g><path d={body} fill="#E8344F" stroke={INK} strokeWidth="7" strokeLinejoin="round"/><path d="M0 84C-54 64-72 12-62-26C-46-60 46-60 62-26C72 12 54 64 0 84Z" fill="#FF9AA8"/><path d="M0 62C-26 48-30 8-22-14C-10-34 10-34 22-14C30 8 26 48 0 62Z" fill="#FFE1E4"/>{seedsOut.map(([x, y], i) => <React.Fragment key={i}><ellipse cx={x} cy={y} rx="5" ry="7" fill="#FFE27A" stroke="#B88A1A" strokeWidth="1.5" transform={`rotate(${Math.atan2(y, x) * 180 / Math.PI + 90} ${x} ${y})`}/><Ring x={x} y={y} r={13} o={ring}/></React.Fragment>)}</g>;
};
export const FRUIT_LABEL: Record<FruitId, string> = { banana: 'BANANA', tomato: 'TOMATO', watermelon: 'WATERMELON', strawberry: 'STRAWBERRY' };
