import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { EggCharacter, type EggPose } from './characters/EggCharacter.js';
import { SocialCaptions, type SocialCaptionCue } from './SocialCaptions.js';
import { FONTS } from './kit.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';
export const GARLIC_BEATS=['delivery','confidence','struggle','reveal','peel','payoff'] as const;
export const GARLIC_VISIBLE_COPY=['ONE CLOVE','ONE BULB','Pip','Original cooking illustration'];
export interface GarlicComedyProps { beats:NarrationBeat[];frames:number;audio:string|null;captions:SocialCaptionCue[] }
const INK='#302238',CREAM='#FFF5DA';
/** Original food props, not a photograph, stock rig or measured food quantity. */
export const GarlicClove:React.FC<{x:number;y:number;scale?:number;angle?:number;peeled?:number}>=({x,y,scale=1,angle=0,peeled=0})=><g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
  <path d="M-38 62C-83 21-59-29 15-81C0-34 75 7 47 51C31 79-9 85-38 62Z" fill="#F8E5BE" stroke={INK} strokeWidth="6"/>
  <path d="M-24 51C-47 5-7-44 13-66C4-10 48 11 29 52" fill="#FFF8DE"/>
  <g opacity={1-peeled}><path d="M-40 60C-68 13-51-28 15-81C-1-36 65 8 47 51" fill="#EAD3D2" fillOpacity=".58"/><path d="M-38 52Q-24-6 8-62M7 65Q17 7 21-30" stroke="#BF9CB2" strokeWidth="3" fill="none"/></g>
</g>;
export const GarlicBulb:React.FC<{x:number;y:number;scale?:number;frame:number;gap?:number}>=({x,y,scale=1,frame:_frame,gap=0})=><g transform={`translate(${x} ${y}) scale(${scale})`}>
  <defs><linearGradient id="garlic-skin"><stop stopColor="#FFF9EC"/><stop offset=".65" stopColor="#EBDEE5"/><stop offset="1" stopColor="#C9B7CA"/></linearGradient></defs>
  <path d="M-10-172Q-40-221-13-263L17-257Q-4-220 27-175" fill="#D8D1B4" stroke={INK} strokeWidth="6"/>
  <path d="M-141 101Q-212 61-164-58Q-136-132-24-181Q15-162 65-164Q162-117 183-26Q221 88 121 119Q3 166-141 101Z" fill="url(#garlic-skin)" stroke={INK} strokeWidth="8"/>
  {[-1,0,1].map((i)=><path key={i} d={`M${i*49-12}-167Q${i*111-15}-30 ${i*81} 113`} stroke="#BFA5BF" strokeWidth="4" fill="none" opacity=".65"/>)}
  <path d="M-132 61Q-155-18-78-111M-95 92Q-98 4-46-109" stroke="#FFFDF1" strokeWidth="14" fill="none" opacity=".68" strokeLinecap="round"/>
  <path d="M-40 130L-57 145M-14 135L-18 154M13 135L24 153M37 131L51 145" stroke="#AD8E66" strokeWidth="5" strokeLinecap="round"/>
  {gap>0&&<path d="M-104 26Q-99-42-35-97Q-23-26-4 49Q-55 91-104 26Z" fill="#8B7285" opacity={gap}/>} 
</g>;
const Cart:React.FC<{x:number;frame:number}>=({x,frame})=><g transform={`translate(${x} 997)`}>
  <path d="M-245-88V0H222" stroke={INK} strokeWidth="14" strokeLinejoin="round" fill="none"/><rect x="-218" y="-15" width="450" height="28" rx="9" fill="#D29B68" stroke={INK} strokeWidth="6"/>
  {[-167,177].map(w=><g key={w} transform={`translate(${w} 42) rotate(${frame*6})`}><circle r="31" fill="#41585B" stroke={INK} strokeWidth="7"/><path d="M-20 0H20M0-20V20" stroke="#B2C8BE" strokeWidth="5"/><circle r="7" fill={CREAM}/></g>)}
</g>;
const GarlicScene:React.FC<{beat:NarrationBeat}>=({beat})=>{
  const f=useCurrentFrame(),id=beat.id as typeof GARLIC_BEATS[number];
  const arriving=id==='delivery';
  const cartX=arriving?ease(f,[0,41],[850,650],EASE.inOut):id==='struggle'?650+ease(f,[52,75],[0,50],EASE.settle):id==='reveal'?700+ease(f,[16,57],[0,140],EASE.inOut):id==='peel'?840:id==='payoff'?840+ease(f,[8,60],[0,450],EASE.inOut):650;
  const actorX=arriving?cartX-320:id==='reveal'?ease(f,[8,46],[330,480],EASE.inOut):id==='peel'?530:id==='payoff'?480:330;
  const foot=860;
  const pull=id==='reveal'?ease(f,[10,52],[0,1],EASE.inOut):id==='peel'||id==='payoff'?1:0;
  const peel=id==='peel'?ease(f,[10,55],[0,1],EASE.inOut):id==='payoff'?1:0;
  const pose:EggPose=arriving?(f<34?'determined':'exhausted'):id==='confidence'?(f<30?'proud':'skeptical'):id==='struggle'?(f<65?'determined':'alarmed'):id==='reveal'?'presenting':id==='peel'?'determined':'relieved';
  const camera:readonly[number,number,number,number]=id==='confidence'?[1.65,440,815,780]:id==='peel'?[1.8,570,845,780]:id==='reveal'?[1.3,565,820,780]:[1.18,510,810,790];
  const cloveX=625*(1-pull)+650*pull,cloveY=817*(1-pull)+957*pull;
  const cloveVisible=pull>0;
  const local=(x:number,y:number)=>({x:(x-actorX)/1.05,y:(y-foot)/1.05});
  const rightTarget=id==='payoff'&&f<23?local(cartX-245,909):(id==='reveal'||id==='peel')&&cloveVisible?local(cloveX+27,cloveY+20):undefined;
  const skinRelease=Math.max(0,(peel-.75)/.25)*30;
  const leftTarget=id==='peel'?local(cloveX-30-peel*67-skinRelease,cloveY-4+peel*24):undefined;
  const lean=id==='struggle'?(f<80?ease(f,[0,17],[0,24],EASE.inOut):ease(f,[80,104],[24,-9],EASE.settle)):arriving?8:0;
  return <AbsoluteFill><svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs><linearGradient id="garlic-room" x2="0" y2="1"><stop stopColor="#304B61"/><stop offset="1" stopColor="#172F43"/></linearGradient><linearGradient id="garlic-counter" x2="0" y2="1"><stop stopColor="#A8C5B2"/><stop offset="1" stopColor="#5D887E"/></linearGradient></defs>
    <rect width="1080" height="1920" fill="url(#garlic-room)"/>
    <path d="M0 1020Q540 970 1080 1020V1920H0Z" fill="url(#garlic-counter)"/>
    <g transform={`translate(510 ${camera[3]}) scale(${camera[0]}) translate(${-camera[1]} ${-camera[2]})`}>
      <ellipse cx={cartX} cy="1070" rx="250" ry="27" fill="#183E38" opacity=".32"/>
      <Cart x={cartX} frame={arriving?f:0}/>
      <g transform={`rotate(${id==='struggle'&&f>52?Math.sin((f-52)*.25)*3:0} ${cartX} 990)`}><GarlicBulb x={cartX} y={850} frame={f} scale={1.03} gap={pull}/></g>
      {id!=='confidence'&&id!=='peel'&&<g transform="rotate(-6 580 400)"><rect x="410" y="365" width="350" height="93" rx="10" fill={CREAM} stroke={INK} strokeWidth="5"/><text x="585" y="429" textAnchor="middle" fontFamily="Lilita One" fontSize="54" fill={INK}>ONE CLOVE</text></g>}
      <ellipse cx={actorX} cy="1060" rx="114" ry="21" fill="#183E38" opacity=".28"/>
      {(id==='reveal'||id==='peel'||id==='payoff')&&<g><ellipse cx="650" cy="1025" rx="158" ry="24" fill="#183E38" opacity=".3"/><path d="M500 1000Q650 973 800 1000L781 1022H519Z" fill="#D6B28A" stroke={INK} strokeWidth="5"/><path d="M525 986Q650 967 775 986L752 1006H548Z" fill="#F2EFE1" stroke={INK} strokeWidth="5"/></g>}
      <g transform={`translate(${actorX} ${foot}) scale(1.05)`}>
        <EggCharacter pose={pose} frame={f} look={1} lookY={id==='peel'?1:id==='confidence'?-1:0} stride={arriving?f*.45:0} bodyLean={lean} braced={id==='struggle'} rightArm={id==='payoff'?ease(f,[23,40],[-25,-62],EASE.inOut):undefined} leftHandTarget={leftTarget} rightHandTarget={rightTarget} eyesClosed={id==='struggle'&&f>77&&f<86}>
          {cloveVisible&&<><GarlicClove x={(cloveX-actorX)/1.05} y={(cloveY-foot)/1.05} scale={.65/1.05} angle={76} peeled={peel}/>{peel>0&&<path d={`M${(cloveX-18-skinRelease-actorX)/1.05} ${(cloveY-12-foot)/1.05}q${-87*peel} 8 ${-67*peel} ${24*peel}q15 27 31 16`} fill="#E5D2DB" stroke="#B79BAE" strokeWidth="3"/>}</>}
        </EggCharacter>
      </g>
      {id==='struggle'&&<g opacity={Math.max(0,1-f/32)}><path d="M800 625l50-35M826 667l57-4" stroke={CREAM} strokeWidth="7" strokeLinecap="round"/></g>}
      {id==='confidence'&&<text x="520" y="570" textAnchor="middle" fill={CREAM} fontSize="45" fontFamily="Lilita One">ONE BULB</text>}
    </g>
    <text x="510" y="1205" textAnchor="middle" fill={CREAM} fontSize="25" fontFamily="Inter" opacity=".82">Original cooking illustration</text>
  </svg></AbsoluteFill>;
};
export const GarlicComedy:React.FC<GarlicComedyProps>=({beats,audio,captions})=><AbsoluteFill><style>{FONTS}</style>{audio&&<Audio src={staticFile(audio)}/>} {beats.map(b=><Sequence key={b.id} from={b.from} durationInFrames={b.frames}><GarlicScene beat={b}/></Sequence>)}<SocialCaptions cues={captions} emphasis={['clove','whole','one']}/></AbsoluteFill>;
