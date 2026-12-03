import React from 'react';
import { SocialCaptions, type SocialCaptionCue } from './SocialCaptions.js';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { EggCharacter, Whisk, eggHand, eggWhiskArm, type EggPose } from './characters/EggCharacter.js';
import { FONTS } from './kit.js';
import { ease, EASE } from './premium/motion.js';

export const EGG_VISIBLE_COPY=['½ egg','TOP?','BOTTOM?','by weight','Stock example · mixing technique'];
export const EGG_BEATS = ['notice', 'panic', 'dodge', 'idea', 'mix', 'divide', 'relief'] as const;
export type EggBeat = (typeof EGG_BEATS)[number];
export interface EggBeatTiming { id: EggBeat; from: number; frames: number; caption: string }
export interface EggComedyProps { beats: EggBeatTiming[]; frames: number; audio: string | null; captions?: SocialCaptionCue[]; whiskFootage?: string }
const INK = '#302238';
const CREAM = '#FFF5DA';


const Note: React.FC<{ x: number; y: number; angle?: number; tick?: boolean; scale?: number }> = ({ x, y, angle = 0, tick, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
  <rect x="-179" y="-132" width="358" height="267" rx="8" fill="#142E2C" opacity="0.18" transform="translate(10 14)"/>
  <path d="M-180-130 L180-130 L172 135 L-180 127Z" fill={CREAM} stroke={INK} strokeWidth="6"/>
  <rect x="-43" y="-153" width="86" height="46" rx="5" fill="#E7B882" transform="rotate(-6)"/>
  <text textAnchor="middle" y="-62" fontFamily="Inter" fontWeight="600" fontSize="25" fill="#725D50">TINY BATCH</text>
  <text textAnchor="middle" y="27" fontFamily="Lilita One" fontSize="77" fill={INK}>½ an egg</text>
  <path d="M-109 73 L105 73 M-109 96 L52 96" stroke="#B9AA8F" strokeWidth="5"/>
  {tick && <path d="M90 58 L116 84 L162 19" fill="none" stroke="#297B68" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>}
</g>;

const Bowl: React.FC<{ x: number; y: number; fill?: number; mix?: number; angle?: number }> = ({ x, y, fill = 0.75, mix = 0, angle = 0 }) => <g transform={`translate(${x} ${y}) rotate(${angle})`}>
  <defs><clipPath id="egg-bowl-clip"><path d="M-192-55 Q-178 134 0 139 Q178 134 192-55Z"/></clipPath></defs>
  <path d="M-192-55 Q-178 134 0 139 Q178 134 192-55Z" fill="#DCF0E5" stroke={INK} strokeWidth="8"/>
  <g clipPath="url(#egg-bowl-clip)">
    <rect x="-196" y={140 - 192 * fill} width="392" height="220" fill={mix > 0 ? '#F1C556' : '#FFF0CA'}/>
    {mix < 0.6 && <ellipse cx="0" cy="66" rx={50 - mix * 45} ry={31 - mix * 20} fill="#ECA139"/>}
    <g transform={`rotate(${mix * 1200} 0 62)`} fill="none" stroke="#FFF0A8" strokeWidth="8" opacity={mix > 0 ? 0.8 : 0}><ellipse cx="0" cy="62" rx="108" ry="33"/><path d="M-80 42 Q5 6 90 73 M-69 93 Q-18 113 47 92"/></g>
  </g>
  <ellipse cy="-55" rx="195" ry="35" fill="none" stroke={INK} strokeWidth="8"/>
  <path d="M-145 20 Q-136 75-98 98" stroke="#FFF" opacity="0.68" strokeWidth="14" fill="none" strokeLinecap="round"/>
</g>;

const Cleaver: React.FC = () => <g>
  <path d="M0 120L0-145 Q90-154 97-95 L97 27 Q87 97 0 120Z" fill="#D6E5DF" stroke={INK} strokeWidth="8"/>
  <rect x="-15" y="116" width="83" height="163" rx="25" fill="#E7A978" stroke={INK} strokeWidth="8"/>
</g>;

const BeatScene: React.FC<{ beat: EggBeatTiming }> = ({ beat }) => {
  const f = useCurrentFrame();
  const p = Math.min(1, Math.max(0, f / Math.max(1, beat.frames - 1)));
  const entering = ease(f, [0, 15], [0, 1], EASE.settle);
  const openingDodge = beat.id === 'notice' && f < 28;
  const acting: EggPose | null = beat.id==='notice' && f>=28 && f<49 ? 'skeptical' : beat.id==='panic' && f<16 ? 'listening' : beat.id==='panic' && f>58 ? 'exhausted' : beat.id==='dodge' && f<12 ? 'determined' : beat.id==='dodge' && f>62 ? 'skeptical' : beat.id==='relief' && f<27 ? 'determined' : null;
  const pose: EggPose = acting ?? (openingDodge ? 'dodge' : ({ notice: 'curious', panic: 'alarmed', dodge: 'dodge', idea: 'thinking', mix: 'whisking', divide: 'presenting', relief: 'relieved' } as const)[beat.id]);
  const jump = openingDodge ? Math.max(0, Math.sin(Math.max(0, Math.min(1, (f - 4) / 20)) * Math.PI)) : beat.id === 'dodge' ? Math.max(0, Math.sin(Math.min(1, Math.max(0, (f - 18) / 37)) * Math.PI)) : 0;
  const x = beat.id === 'mix' ? 720 : beat.id === 'divide' ? 285 : beat.id === 'dodge' ? ease(f, [10, 52], [550, 590], EASE.inOut) : beat.id === 'notice' ? 480 + ease(f, [3, 11], [0, 95], EASE.inOut) - ease(f, [18, 30], [0, 95], EASE.inOut) : 530;
  const y = beat.id === 'mix' ? 790 : 860 - jump * 175;
  const characterScale = beat.id === 'mix' ? 0.82 : beat.id === 'divide' ? 0.92 : 1.08;
  const camera = ({ notice: [1.8, 530, 800, 760], panic: [1.7, 520, 800, 760], dodge: [1.8, 505, 800 - jump * 100, 750], idea: [1.8, 600, 760, 700], mix: [1.55, 550, 780, 760], divide: [1.5, 510, 780, 740], relief: [1.75, 510, 800, 740] } as const)[beat.id];
  const CAMERA = `translate(510 ${camera[3]}) scale(${camera[0]}) translate(${-camera[1]} ${-camera[2]})`;
  const hand = eggHand(-1, eggWhiskArm(f));
  const parkFrame = Math.min(f, 24);
  const parkArm = ease(parkFrame, [0, 24], [42, 75], EASE.inOut);
  const reliefHand = eggHand(1, parkArm);
  const reliefArm = parkArm - ease(f, [31, 44], [0, 33], EASE.inOut);
  const shake = beat.id === 'panic' ? Math.sin(f * 0.8) * 3.5 : 0;
  const lean = beat.id === 'notice' ? -10 + jump * 22 : beat.id === 'dodge' ? ease(f, [4, 15], [0, -18]) + ease(f, [17, 31], [0, 32]) - ease(f, [47, 61], [0, 14]) : beat.id === 'relief' ? Math.sin(f * 0.12) * 3 * (1 - p) : 0;
  return <AbsoluteFill>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" aria-label={`Original animated egg comedy: ${beat.id}`}>
      <defs><linearGradient id="egg-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#294C48"/><stop offset="1" stopColor="#193A38"/></linearGradient></defs>
      <rect width="1080" height="1920" fill="url(#egg-room)"/>
      {[200, 480, 760, 1040].map((row) => <path key={row} d={`M0 ${row}H1080`} stroke="#477069" strokeWidth="3" opacity="0.25"/>)}
      {[70, 350, 630, 910].map((col) => <path key={col} d={`M${col} 0V1030`} stroke="#477069" strokeWidth="3" opacity="0.25"/>)}
      <g transform={CAMERA}>
      <path d="M0 1005 Q550 976 1080 1009 L1080 1920H0Z" fill="#A7C1B1"/>
      <path d="M0 1090Q550 1060 1080 1094V1200H0Z" fill="#719C8D" opacity="0.35"/>
      <path d="M0 1026 Q550 996 1080 1030" stroke="#719C8D" strokeWidth="9"/>
      </g>
      <g transform={CAMERA}>
      {beat.id === 'notice' && f >= 24 && <Note x={650} scale={0.65} y={ease(f, [24, 48], [230, 530]) + Math.sin(f * 0.13) * Math.exp(-f / 30) * 18} angle={ease(f, [4, 35], [-18, 7])}/>}
      {beat.id === 'panic' && <g>
        <path d="M347 659H714" stroke="#E7B882" strokeWidth="7" strokeDasharray="15 11"/>
        <path d="M302 576V970" stroke="#E7B882" strokeWidth="17"/>
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M302 ${590 + i * 35}h${i % 2 ? 23 : 38}`} stroke="#302238" strokeWidth="4"/>)}
        <text x="746" y="587" textAnchor="end" fontSize="46" fill={CREAM} fontFamily="Lilita One" transform={`rotate(8 746 587)`}>TOP?</text>
        <text x="660" y="1110" textAnchor="end" fontSize="40" fill={INK} fontFamily="Lilita One">BOTTOM?</text>
      </g>}
      {(beat.id === 'dodge' || (beat.id === 'notice' && f < 31)) && <g transform={`translate(${beat.id === 'notice' ? ease(f, [0, 8], [85, 300], EASE.inOut) : ease(f, [0, 20], [278, 300])} 785) rotate(-24) scale(0.65)`} opacity={beat.id === 'notice' ? 1 - ease(f, [23, 31], [0, 1]) : 1}>
        <ellipse cx="38" cy="225" rx="155" ry="30" fill="#12342F" opacity="0.18"/>
        <Cleaver/>
      </g>}
      {beat.id === 'idea' && <g transform={`translate(715 ${760 - entering * 75}) rotate(${ease(f, [0, 25], [-60, 12])})`}>
        <Whisk x={0} y={85} scale={1.2}/>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${Math.cos(i * 1.2) * 124} ${Math.sin(i * 1.2) * 124 - 112}l${Math.cos(i * 1.2) * 33} ${Math.sin(i * 1.2) * 33}`} stroke="#EFD371" strokeWidth="8" strokeLinecap="round" opacity={entering}/>)}
      </g>}
      {beat.id === 'mix' && <g>
        <Bowl x={440} y={839} mix={p}/>
        {f < 29 && <g transform={`translate(445 ${ease(f, [0, 24], [477, 747])})`}>
          <path d={`M${-21 - Math.max(0, f - 12) * 2}-38 Q-64-98-56-133 Q-22-169 0-101L-13-81Z`} fill={CREAM} stroke={INK} strokeWidth="6"/>
          <path d={`M${21 + Math.max(0, f - 12) * 2}-38 Q64-98 56-133 Q22-169 0-101L13-81Z`} fill={CREAM} stroke={INK} strokeWidth="6"/>
          <ellipse cy={f > 14 ? (f - 14) * 4 : -65} rx="22" ry="31" fill="#F3C34F"/>
        </g>}
        {f >= 24 && <Whisk x={x + characterScale * hand.x} y={y + characterScale * hand.y} angle={225 + Math.sin(f * 0.45) * 9} scale={0.55}/>}
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={330 + i * 66 + Math.sin(f * 0.3 + i) * 30} cy={770 - Math.abs(Math.sin(f * 0.24 + i)) * 47} rx="6" ry="11" fill="#F1C556" opacity={f > 28 ? 0.8 : 0}/>)}
      </g>}
      {beat.id === 'divide' && <g>
        <Bowl x={490} y={590} fill={0.75 - ease(f, [14, 64], [0, 0.375])} mix={1} angle={ease(f, [4, 29], [0, 18])}/>
        <rect x="505" y="904" width="329" height="105" rx="25" fill="#EBA56B" stroke={INK} strokeWidth="8"/>
        <path d="M534 887H802" stroke={INK} strokeWidth="15" strokeLinecap="round"/>
        <rect x="582" y="936" width="176" height="47" rx="8" fill="#264C47"/>
        <text x="670" y="971" textAnchor="middle" fontSize="35" fontFamily="Inter" fill="#FFF5DA">{f < 64 ? '…' : '½'}</text>
        <path d="M562 725H777L759 879H580Z" fill="#EFF6E6" stroke={INK} strokeWidth="7"/>
        <path d={`M573 ${862 - ease(f, [14, 64], [0, 70])}H767L759 879H580Z`} fill="#F1C556"/>
        {f >= 14 && f <= 64 && <path d="M690 598 Q705 680 700 791" stroke="#F1C556" strokeWidth="19" fill="none" strokeLinecap="round"/>}
        <text x="675" y="1080" textAnchor="middle" fontSize="44" fontFamily="Inter" fill={INK}>by weight</text>
      </g>}
      <ellipse cx={x} cy="1050" rx={122 - jump * 36} ry={22 - jump * 8} fill="#213E35" opacity="0.18"/>
      <g transform={`translate(${x + shake} ${y}) rotate(${lean}) scale(${characterScale * (1 + jump * 0.06)} ${characterScale * (1 - jump * 0.04)})`}>
        <EggCharacter pose={pose} frame={f} look={openingDodge ? -1 : beat.id==='panic' ? (f<35?1:-1) : beat.id === 'notice' || beat.id === 'divide' ? 1 : 0} lookY={beat.id==='panic' ? (f<35?-1:1) : 0} eyesClosed={beat.id==='relief' && f>=28 && f<36} rightArm={beat.id === 'relief' ? reliefArm : undefined}/>
      </g>
      {beat.id === 'relief' && <g>
        <Note x={360} y={620} scale={0.6} angle={-8} tick/>
        <g transform={`translate(${x + characterScale * reliefHand.x} ${y + characterScale * reliefHand.y + ease(f, [24, 32], [0, 35])}) rotate(${ease(parkFrame, [0, 24], [0, 90], EASE.inOut)}) scale(0.4) translate(-26 -200)`}><Cleaver/></g>
      </g>}
      </g>
    </svg>
  </AbsoluteFill>;
};

export const EggComedy: React.FC<EggComedyProps> = ({ beats, audio, captions, whiskFootage }) => <AbsoluteFill>
  <style>{FONTS}</style>
  {audio && <Audio src={staticFile(audio)}/>}
  {beats.map((beat) => <Sequence key={beat.id} from={beat.from} durationInFrames={beat.frames}><BeatScene beat={beat}/></Sequence>)}
  {whiskFootage && beats.filter((beat) => beat.id === 'mix').map((beat) => <Sequence key="real-whisk" from={beat.from + 24} durationInFrames={75}>
    <AbsoluteFill style={{ background: '#F7F3EA' }}/>
    <OffthreadVideo src={staticFile(whiskFootage)} muted style={{ position: 'absolute', left: 60, top: 140, width: 960, height: 1110, objectFit: 'cover', objectPosition: 'center 65%', borderRadius: 20 }}/>
    <div style={{ position: 'absolute', left: 84, top: 1170, padding: '10px 18px', background: '#251B16', color: '#FFF9EC', font: '30px Inter' }}>Stock example · mixing technique</div>
  </Sequence>)}
  <SocialCaptions cues={captions ?? []} emphasis={['half', 'whole', 'weight']}/>
</AbsoluteFill>;
