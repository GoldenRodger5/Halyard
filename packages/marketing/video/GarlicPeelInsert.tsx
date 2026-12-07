import React from 'react';
import { actionPhase, toward } from './characters/actionGrammar.js';
import { OverheadHand, OverheadWorkbench } from './sets/OverheadWorkbench.js';
/** Exact board contact: right hand retains clove, left pulls skin then releases it.
 * No face in this purposeful detail shot; it cannot read as hand-to-mouth eating.
 */
export const GarlicPeelInsert:React.FC<{frame:number}>=({frame})=>{
  const action=actionPhase(frame,{anticipation:8,contact:20,release:63,settle:82});
  const pull=toward(0,1,Math.max(0,Math.min(1,(frame-20)/39)));
  const skinX=toward(578,326,pull),skinY=toward(756,821,action.release);
  return <OverheadWorkbench>
    <ellipse cx="630" cy="825" rx="94" ry="27" fill="#9D724B" opacity=".3"/>
    <g transform="translate(620 735) rotate(32) scale(1.42)">
      <path d="M-38 62C-83 21-59-29 15-81C0-34 75 7 47 51C31 79-9 85-38 62Z" fill="#FFF5D8" stroke="#302238" strokeWidth="6"/>
      <path d="M-40 60C-68 13-51-28 15-81C-1-36 65 8 47 51" fill="#DEC6CF" opacity={1-pull}/>
    </g>
    <g transform={`translate(${skinX} ${skinY}) rotate(${-12-pull*26})`}>
      <path d="M-49-77Q-3-93 43-42L15 83Q-31 65-68 18Q-13 4-49-77Z" fill="#DCC2CD" stroke="#A7829D" strokeWidth="5"/>
      <path d="M-33-53L-10 28L12 56" fill="none" stroke="#F4DFE8" strokeWidth="7"/>
    </g>
    <OverheadHand x={toward(920,702,action.reach)} y={toward(1020,800,action.reach)} angle={-35}/>
    <OverheadHand x={toward(170,skinX-8,action.reach)-action.release*80} y={toward(1040,skinY+33,action.reach)+action.release*120} angle={27}/>
  </OverheadWorkbench>;
};
