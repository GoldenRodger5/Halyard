import React from 'react';

export type EggPose = 'curious' | 'alarmed' | 'dodge' | 'thinking' | 'whisking' | 'presenting' | 'relieved' | 'skeptical' | 'determined' | 'proud' | 'exhausted' | 'listening' | 'tempted' | 'zen' | 'strained' | 'gleeful';
export interface EggCharacterProps {
  id?: string;
  pose: EggPose;
  frame: number;
  look?: number;
  leftArm?: number;
  rightArm?: number;
  lookY?: number;
  stride?: number;
  eyesClosed?: boolean;
  /** Pupil dilation multiplier (default 1); wide pupils read as craving or shock. */
  pupil?: number;
  /** Optional squash(+)/stretch(-) about the feet: anticipation and landing. */
  squash?: number;
  bodyLean?: number;
  braced?: boolean;
  leftHandTarget?: {x:number;y:number};
  rightHandTarget?: {x:number;y:number};
  children?: React.ReactNode;
}

export const eggWhiskArm = (frame: number) => 30 + Math.sin(frame * 0.45) * 12;
/** Shared prop attachment point: an object follows the actual shoulder joint. */
export function eggHand(side: -1 | 1, angle: number) {
  const radians = angle * Math.PI / 180;
  return { x: side * 98 + side * 73 * Math.cos(radians) - 65 * Math.sin(radians), y: 24 + side * 73 * Math.sin(radians) + 65 * Math.cos(radians) };
}

/** Original reusable SVG character. Joint angles are local to the shoulder. */
export const EggCharacter: React.FC<EggCharacterProps> = ({ id = 'pip', pose, frame, look = 0, leftArm, rightArm, lookY = 0, stride = 0, eyesClosed = false, pupil = 1, squash = 0, bodyLean = 0, braced = false, leftHandTarget, rightHandTarget, children }) => {
  const panic = pose === 'alarmed' || pose === 'dodge';
  const blink = eyesClosed || frame % 131 > 124 ? 0.12 : 1;
  const eyes = pose==='tempted' ? 1.3 : pose==='strained' ? 0.5 : pose==='zen' ? 0.15 : pose==='gleeful' ? 0.9 : panic ? 1.25 : pose === 'relieved' ? 0.72 : pose==='exhausted' ? 0.55 : pose==='determined' ? 0.8 : 1;
  const left = leftArm ?? ({ curious: 16, alarmed: -100, dodge: -65, thinking: -90, whisking: eggWhiskArm(frame), presenting: 65, relieved: -42, skeptical: -15, determined: 25, proud: -65, exhausted: 10, listening: -20, tempted: 35, zen: 10, strained: 20, gleeful: -120 }[pose]);
  const right = rightArm ?? ({ curious: -20, alarmed: 100, dodge: 80, thinking: -12, whisking: 12, presenting: -75, relieved: 42, skeptical: -55, determined: -25, proud: 65, exhausted: -10, listening: 15, tempted: -35, zen: -10, strained: -20, gleeful: 120 }[pose]);
  const ink = '#302238';
  const targetArm = (side:-1|1,target:{x:number;y:number}) => <g><path d={`M${side*98} 24 Q${(side*98+target.x)/2+side*26} ${Math.max(24,target.y)+35} ${target.x} ${target.y}`} fill="none" stroke={ink} strokeWidth="13" strokeLinecap="round"/><ellipse cx={target.x} cy={target.y} rx="17" ry="13" fill="#FFF2D8" stroke={ink} strokeWidth="6"/></g>;
  const arm = (side: -1 | 1, angle: number) => (
    <g transform={`translate(${side * 98} 24) rotate(${angle})`}>
      <path d={`M0 0 Q${side * 57} 12 ${side * 73} 64`} fill="none" stroke={ink} strokeWidth="13" strokeLinecap="round"/>
      <ellipse cx={side * 73} cy="65" rx="17" ry="13" fill="#FFF2D8" stroke={ink} strokeWidth="6"/>
    </g>
  );
  return <g data-character="pip-egg" data-pose={pose}>
    <defs><linearGradient id={`${id}-shell`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFDF2"/><stop offset="0.65" stopColor="#FFF0D0"/><stop offset="1" stopColor="#E6BB8C"/></linearGradient></defs>
    <g stroke={ink} strokeWidth="13" strokeLinecap="round" fill="none">
      <path d={braced?"M-48 137L-92 180L-124 186":`M-48 137 Q${-58+Math.sin(stride)*18} 163 ${-58+Math.sin(stride)*32} ${182-Math.max(0,Math.sin(stride))*18} l-26 4`}/>
      <path d={braced?"M48 137L83 180L116 186":`M48 137 Q${58-Math.sin(stride)*18} 163 ${58-Math.sin(stride)*32} ${182-Math.max(0,-Math.sin(stride))*18} l27 4`}/>
    </g>
    <g transform={`translate(0 160) scale(${1+squash*0.5} ${1-squash}) translate(0 -160) rotate(${bodyLean} 0 130)`}>
    {!leftHandTarget&&arm(-1,left)}{!rightHandTarget&&arm(1,right)}
    <path d="M0-189 C-61-189-118-55-119 32 C-122 124-73 157 0 159 C73 157 122 124 119 32 C118-55 61-189 0-189Z" fill={`url(#${id}-shell)`} stroke={ink} strokeWidth="8"/>
    <path d="M-80-74 Q-60-131-25-153" fill="none" stroke="#FFFDF5" strokeWidth="15" strokeLinecap="round" opacity="0.85"/>
    {[[-80, 74], [-67, 89], [-73, 102], [74, 88], [86, 73], [66, 104]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3" ry="2" fill="#BD8660" opacity="0.42"/>) }
    <path d="M-111-31 Q0-9 112-31 L113-7 Q0 14-114-8Z" fill="#E88D5A"/>
    <path d="M109-19 Q163-67 153-10 Q181 8 114-2" fill="#E88D5A" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
    <g transform={`translate(0 ${panic ? -6 : 0})`}>
      <g transform={`translate(-39 25) scale(1 ${eyes * blink})`}><ellipse rx="22" ry="29" fill="#FFFDF6"/><ellipse cx={look * 5} cy={3+lookY*6} rx={10*pupil} ry={16*Math.min(1.5,pupil)} fill={ink}/><circle cx={look * 5 + 3} cy={-4+lookY*6} r="3" fill="#FFF"/></g>
      <g transform={`translate(39 25) scale(1 ${eyes * blink})`}><ellipse rx="22" ry="29" fill="#FFFDF6"/><ellipse cx={look * 5} cy={3+lookY*6} rx={10*pupil} ry={16*Math.min(1.5,pupil)} fill={ink}/><circle cx={look * 5 + 3} cy={-4+lookY*6} r="3" fill="#FFF"/></g>
      <g stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none">
        <path d={panic ? 'M-62-18 Q-43-35-21-18' : pose==='determined' || pose==='strained' ? 'M-62-17 L-21-3' : pose==='tempted' ? 'M-62-22 Q-42-38-21-24' : pose==='zen' ? 'M-62-20 Q-42-30-21-20' : pose==='gleeful' ? 'M-62-22 Q-42-38-21-22' : pose==='skeptical' ? 'M-62-18 L-21-20' : pose === 'thinking' ? 'M-62-13 L-21-8' : 'M-60-11 Q-42-22-23-13'}/>
        <path d={panic ? 'M21-18 Q43-35 62-18' : pose==='determined' || pose==='strained' ? 'M21-3 L62-17' : pose==='tempted' ? 'M21-24 Q42-38 62-22' : pose==='zen' ? 'M21-20 Q42-30 62-20' : pose==='gleeful' ? 'M21-22 Q42-38 62-22' : pose==='skeptical' ? 'M21-18 Q45-37 62-27' : pose === 'thinking' ? 'M21-12 L62-24' : 'M23-13 Q43-22 60-11'}/>
      </g>
      {pose==='tempted' ? <path d="M-17 86 Q0 118 17 86 Z" fill={ink} stroke={ink} strokeWidth="5" strokeLinejoin="round"/> : pose==='zen' ? <path d="M-20 92 Q0 108 20 92" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round"/> : pose==='gleeful' ? <path d="M-27 88 Q0 140 27 88 Z" fill="#E99085" stroke={ink} strokeWidth="6" strokeLinejoin="round"/> : pose==='skeptical' || pose==='exhausted' ? <path d={pose==='skeptical'?'M-25 91 Q-2 83 24 86':'M-20 97 Q0 86 20 97'} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round"/> : pose==='determined' || pose==='strained' ? <path d="M-25 84H25L20 103H-20Z" fill="#FFFDF2" stroke={ink} strokeWidth="5"/> : panic ? <ellipse cx="0" cy="88" rx="16" ry="23" fill={ink}/> : pose === 'thinking' ? <path d="M-14 83 Q0 75 14 83" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round"/> : <path d="M-29 76 Q0 105 29 76 Q18 119 0 117 Q-18 115-29 76Z" fill={ink}/>}
      {!panic && !['thinking','skeptical','exhausted','determined','tempted','zen','gleeful','strained'].includes(pose) && <path d="M-15 102 Q0 90 15 102 Q0 116-15 102" fill="#E99085"/>}
      <ellipse cx="-76" cy="65" rx="18" ry="10" fill="#EFB0A0" opacity="0.65"/><ellipse cx="76" cy="65" rx="18" ry="10" fill="#EFB0A0" opacity="0.65"/>
    </g>
    {panic && <path d="M119-73 Q145-44 127-36 Q109-39 119-73" fill="#9CDCD9" stroke={ink} strokeWidth="4"/>}
    {children}
    {leftHandTarget&&targetArm(-1,leftHandTarget)}{rightHandTarget&&targetArm(1,rightHandTarget)}
    </g>
  </g>;
};

export const Whisk: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({ x, y, angle = 0, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} stroke="#302238" strokeWidth="7" fill="none" strokeLinecap="round">
  <path d="M0 0 L0-90" stroke="#D88659" strokeWidth="24"/><path d="M0-90 C-60-130-44-210 0-210 C44-210 60-130 0-90Z" fill="#F6F3E7" fillOpacity="0.5"/><path d="M0-90 C-27-135-27-195 0-210 C27-195 27-135 0-90Z"/><path d="M0-90 L0-210"/>
</g>;
