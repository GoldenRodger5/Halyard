import React from 'react';

/** Original vector nut art for the nut puzzle. Drawn in a 240 x 240 box centred on 0,0. */
export type NutId = 'peanut' | 'almond' | 'cashew' | 'hazelnut';
const INK = '#2A2433';
export const NutArt: React.FC<{ id: NutId; mode?: 'whole' | 'cut' }> = ({ id, mode = 'whole' }) => {
  if (id === 'peanut') return <g strokeLinejoin="round">
    <path d="M-104-12Q-110-62-62-62Q-26-62-18-30Q-6-24 18-30Q26-62 62-62Q110-62 104-12Q100 44 62 52Q26 54 18 24Q-6 18-18 24Q-26 54-62 52Q-100 44-104-12Z" fill="#D9B07A" stroke={INK} strokeWidth="7"/>
    {[[-66, -20], [-40, 10], [-76, 14], [60, -22], [40, 12], [78, 12], [-4, -4]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#B88A55"/>)}
    {mode === 'cut' && <><ellipse cx="-62" cy="-4" rx="26" ry="20" fill="#F5E2B8" stroke={INK} strokeWidth="5"/><ellipse cx="62" cy="-4" rx="26" ry="20" fill="#F5E2B8" stroke={INK} strokeWidth="5"/></>}
  </g>;
  if (id === 'almond') return <g strokeLinejoin="round">
    <path d="M0-100C58-80 82-10 54 54C34 96-34 96-54 54C-82-10-58-80 0-100Z" fill="#B97A45" stroke={INK} strokeWidth="7"/>
    <path d="M-24-52Q-34 0-22 52M24-52Q34 0 22 52M0-70V70" fill="none" stroke="#8E5A2C" strokeWidth="5" strokeLinecap="round" opacity=".7"/>
    <path d="M-30-60Q-12-82 10-84" fill="none" stroke="#E0A66E" strokeWidth="9" strokeLinecap="round" opacity=".8"/>
  </g>;
  if (id === 'cashew') return <g strokeLinejoin="round">
    <path d="M-86 10C-96-52-30-86 30-64C80-46 98-2 74 40C60 66 30 62 36 38C42 14 20-8-14 0C-34 6-30 40-48 52C-66 64-82 44-86 10Z" fill="#E9CE9C" stroke={INK} strokeWidth="7"/>
    <path d="M-60-24Q-24-58 28-44" fill="none" stroke="#FFF1CF" strokeWidth="9" strokeLinecap="round" opacity=".9"/>
    <path d="M62 46Q86 60 90 84" fill="none" stroke="#4FA85A" strokeWidth="9" strokeLinecap="round"/>
  </g>;
  return <g strokeLinejoin="round">
    <circle cy="14" r="84" fill="#C18A4E" stroke={INK} strokeWidth="7"/>
    <path d="M-40-26Q-8-66 36-48" fill="none" stroke="#E7B97C" strokeWidth="12" strokeLinecap="round" opacity=".85"/>
    <path d="M-84-10Q-92-90 0-92Q92-90 84-10Q60-34 0-34Q-60-34-84-10Z" fill="#7C5A2E" stroke={INK} strokeWidth="7"/>
    {[-52, -20, 14, 48].map((x, i) => <path key={i} d={`M${x} -80L${x + 8} -42`} stroke="#5E4220" strokeWidth="5" strokeLinecap="round"/>)}
    {mode === 'cut' && <circle cy="14" r="50" fill="#F2DDB0" stroke="#7C5A2E" strokeWidth="10"/>}
  </g>;
};
export const NUT_LABEL: Record<NutId, string> = { peanut: 'PEANUT', almond: 'ALMOND', cashew: 'CASHEW', hazelnut: 'HAZELNUT' };
