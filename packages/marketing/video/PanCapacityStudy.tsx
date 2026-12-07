import React from 'react';
import { AbsoluteFill,useCurrentFrame } from 'remotion';
import { actionPhase,toward } from './characters/actionGrammar.js';
import { OverheadWorkbench,OverheadHand } from './sets/OverheadWorkbench.js';
import { FONTS } from './kit.js';
/** Silent storyboard study, not a recipe/cooked-result demonstration or campaign draft.
 * Distinct capacity problem: contact/pour/stop/split instead of an oversized ingredient.
 */
export const PanCapacityStudy:React.FC=()=>{
  const frame=useCurrentFrame();
  const action=actionPhase(frame,{anticipation:14,contact:38,release:83,settle:108});
  const bowlX=toward(965,615,action.reach)+action.release*190;
  const split=toward(0,1,action.reaction);
  const pour=frame>=38&&frame<83;
  const poured=Math.max(0,Math.min(1,(frame-38)/40));
  return <AbsoluteFill><style>{FONTS}</style><svg width="1080" height="1920" viewBox="0 0 1080 1920"><OverheadWorkbench label="TWICE THE BATTER. TINY PAN.">
    {[0,1].map(i=><g key={i} transform={`translate(${i?250+split*45:610+split*45} 845)`} opacity={i?split:1}>
      <rect x="-128" y="-130" width="256" height="250" rx="26" fill="#536C70" stroke="#302238" strokeWidth="9"/>
      <rect x="-103" y="-105" width="206" height="200" rx="20" fill="#EAC66D" opacity={i?0:poured}/>
      <path d="M-104-79H104" stroke="#FFF2D8" strokeWidth="5" strokeDasharray="13 10"/>
    </g>)}
    {frame>=72&&<path d="M721 792Q775 830 727 888L714 914" stroke="#EAC66D" strokeWidth="28" fill="none" strokeLinecap="round"/>}
    <g transform={`translate(${bowlX} ${530+action.anticipation*-22}) rotate(${action.contact?-31:action.release*20})`}>
      <ellipse rx="144" ry="100" fill="#DAEAE0" stroke="#302238" strokeWidth="9"/><defs><clipPath id="study-bowl"><ellipse rx="115" ry="76"/></clipPath></defs><rect x="-115" y={-76+poured*152} width="230" height="152" fill="#EAC66D" clipPath="url(#study-bowl)"/>
    </g>
    {pour&&<path d="M600 605Q618 651 619 735" stroke="#EAC66D" strokeWidth="32" fill="none" strokeLinecap="round"/>}
    <OverheadHand x={bowlX+95} y={680+action.anticipation*-22} angle={-28}/>
    <text x="510" y="1230" textAnchor="middle" fontFamily="Inter" fontSize="38" fontWeight="600" fill="#302238">{frame<83?'Illustrated capacity problem':'STOP. RECONSIDER THE PAN.'}</text>
  </OverheadWorkbench></svg></AbsoluteFill>;
};
