import React from 'react';

export type EggPose = 'curious' | 'alarmed' | 'dodge' | 'thinking' | 'whisking' | 'presenting' | 'relieved';
export interface EggCharacterProps {
  id?: string;
  pose: EggPose;
  frame: number;
  look?: number;
  leftArm?: number;
  rightArm?: number;
}

export const eggWhiskArm = (frame: number) => 30 + Math.sin(frame * 0.45) * 12;
/** Shared prop attachment point: an object follows the actual shoulder joint. */
export function eggHand(side: -1 | 1, angle: number) {
  const radians = angle * Math.PI / 180;
  return { x: side * 98 + side * 73 * Math.cos(radians) - 65 * Math.sin(radians), y: 24 + side * 73 * Math.sin(radians) + 65 * Math.cos(radians) };
}

/** Original reusable SVG character. Joint angles are local to the shoulder. */
export const EggCharacter: React.FC<EggCharacterProps> = ({ id = 'pip', pose, frame, look = 0, leftArm, rightArm }) => {
  const panic = pose === 'alarmed' || pose === 'dodge';
  const blink = frame % 131 > 124 ? 0.12 : 1;
  const eyes = panic ? 1.25 : pose === 'relieved' ? 0.72 : 1;
  const left = leftArm ?? ({ curious: 16, alarmed: -100, dodge: -65, thinking: -90, whisking: eggWhiskArm(frame), presenting: 65, relieved: -42 }[pose]);
  const right = rightArm ?? ({ curious: -20, alarmed: 100, dodge: 80, thinking: -12, whisking: 12, presenting: -75, relieved: 42 }[pose]);
  const ink = '#302238';
  const arm = (side: -1 | 1, angle: number) => (
    <g transform={`translate(${side * 98} 24) rotate(${angle})`}>
      <path d={`M0 0 Q${side * 57} 12 ${side * 73} 64`} fill="none" stroke={ink} strokeWidth="13" strokeLinecap="round"/>
      <ellipse cx={side * 73} cy="65" rx="17" ry="13" fill="#FFF2D8" stroke={ink} strokeWidth="6"/>
    </g>
  );
  return <g data-character="pip-egg" data-pose={pose}>
    <defs><linearGradient id={`${id}-shell`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFDF2"/><stop offset="0.65" stopColor="#FFF0D0"/><stop offset="1" stopColor="#E6BB8C"/></linearGradient></defs>
    <g stroke={ink} strokeWidth="13" strokeLinecap="round" fill="none">
      <path d="M-48 137 L-58 182 L-84 186"/>
      <path d="M48 137 L58 182 L85 186"/>
    </g>
    {arm(-1, left)}{arm(1, right)}
    <path d="M0-189 C-61-189-118-55-119 32 C-122 124-73 157 0 159 C73 157 122 124 119 32 C118-55 61-189 0-189Z" fill={`url(#${id}-shell)`} stroke={ink} strokeWidth="8"/>
    <path d="M-80-74 Q-60-131-25-153" fill="none" stroke="#FFFDF5" strokeWidth="15" strokeLinecap="round" opacity="0.85"/>
    {[[-80, 74], [-67, 89], [-73, 102], [74, 88], [86, 73], [66, 104]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3" ry="2" fill="#BD8660" opacity="0.42"/>) }
    <path d="M-111-31 Q0-9 112-31 L113-7 Q0 14-114-8Z" fill="#E88D5A"/>
    <path d="M109-19 Q163-67 153-10 Q181 8 114-2" fill="#E88D5A" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
    <g transform={`translate(0 ${panic ? -6 : 0})`}>
      <g transform={`translate(-39 25) scale(1 ${eyes * blink})`}><ellipse rx="22" ry="29" fill="#FFFDF6"/><ellipse cx={look * 5} cy="3" rx="10" ry="16" fill={ink}/><circle cx={look * 5 + 3} cy="-4" r="3" fill="#FFF"/></g>
      <g transform={`translate(39 25) scale(1 ${eyes * blink})`}><ellipse rx="22" ry="29" fill="#FFFDF6"/><ellipse cx={look * 5} cy="3" rx="10" ry="16" fill={ink}/><circle cx={look * 5 + 3} cy="-4" r="3" fill="#FFF"/></g>
      <g stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none">
        <path d={panic ? 'M-62-18 Q-43-35-21-18' : pose === 'thinking' ? 'M-62-13 L-21-8' : 'M-60-11 Q-42-22-23-13'}/>
        <path d={panic ? 'M21-18 Q43-35 62-18' : pose === 'thinking' ? 'M21-12 L62-24' : 'M23-13 Q43-22 60-11'}/>
      </g>
      {panic ? <ellipse cx="0" cy="88" rx="16" ry="23" fill={ink}/> : pose === 'thinking' ? <path d="M-14 83 Q0 75 14 83" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round"/> : <path d="M-29 76 Q0 105 29 76 Q18 119 0 117 Q-18 115-29 76Z" fill={ink}/>}
      {!panic && pose !== 'thinking' && <path d="M-15 102 Q0 90 15 102 Q0 116-15 102" fill="#E99085"/>}
      <ellipse cx="-76" cy="65" rx="18" ry="10" fill="#EFB0A0" opacity="0.65"/><ellipse cx="76" cy="65" rx="18" ry="10" fill="#EFB0A0" opacity="0.65"/>
    </g>
    {panic && <path d="M119-73 Q145-44 127-36 Q109-39 119-73" fill="#9CDCD9" stroke={ink} strokeWidth="4"/>}
  </g>;
};

export const Whisk: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({ x, y, angle = 0, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} stroke="#302238" strokeWidth="7" fill="none" strokeLinecap="round">
  <path d="M0 0 L0-90" stroke="#D88659" strokeWidth="24"/><path d="M0-90 C-60-130-44-210 0-210 C44-210 60-130 0-90Z" fill="#F6F3E7" fillOpacity="0.5"/><path d="M0-90 C-27-135-27-195 0-210 C27-195 27-135 0-90Z"/><path d="M0-90 L0-210"/>
</g>;
