import React from 'react';

/** World-space camera: shot cuts change scale; no perpetual decorative drift. */
export interface KitchenShot { zoom: number; x: number; y: number; screenY: number }
export function kitchenCamera({ zoom, x, y, screenY }: KitchenShot): string {
  if (![zoom, x, y, screenY].every(Number.isFinite) || zoom <= 0) throw new Error('Kitchen camera requires finite coordinates and a positive zoom.');
  return `translate(510 ${screenY}) scale(${zoom}) translate(${-x} ${-y})`;
}
export function kitchenShot(zoom: number, x: number, y: number, screenY: number): KitchenShot {
  const shot = { zoom, x, y, screenY };
  kitchenCamera(shot);
  return shot;
}

/** Original reusable illustration. All props remain behind the actor's playing area.
 * Countertop contact plane is y=1050, matching the existing Pip rig/prop geography.
 * Scene action, not environment animation, supplies motion and entertainment.
 */
export const KitchenSet: React.FC<{ id: string; shot: KitchenShot; palette?: 'sage' | 'midnight'; workbench?: boolean; lowerDecor?: boolean }> = ({ id, shot, palette = 'sage', workbench = false, lowerDecor = false }) => {
  const ink = '#302238', dark = palette === 'sage' ? '#294C48' : '#304B61';
  return <g data-set="pip-kitchen" data-view={workbench ? 'workbench' : 'counter'}>
    <defs>
      <linearGradient id={`${id}-wall`} x2="0" y2="1"><stop stopColor={dark}/><stop offset="1" stopColor="#152F34"/></linearGradient>
      <linearGradient id={`${id}-wood`} x2="0" y2="1"><stop stopColor="#D4AD7A"/><stop offset="1" stopColor="#A67C54"/></linearGradient>
    </defs>
    <rect width="1080" height="1920" fill={`url(#${id}-wall)`}/>
    <g transform={kitchenCamera(shot)}>
      <path d="M-800-700H1900V1035H-800Z" fill={dark}/>
      <g opacity=".22" stroke="#A8C5B2" strokeWidth="3">
        {[330, 500, 670, 840].map(y => <path key={y} d={`M-800 ${y}H1900`}/>)}
        {[-400, -60, 280, 620, 960, 1300, 1640].map(x => <path key={x} d={`M${x} 330V1020`}/>)}
      </g>
      {/* Recessed window and shelves establish a room, without floating decoration. */}
      <g transform="translate(110 190)">
        <rect x="-12" y="-12" width="302" height="402" rx="8" fill={ink}/>
        <rect width="278" height="378" fill="#6EAAA3"/>
        <path d="M0 245Q70 180 139 245Q218 157 278 222V378H0Z" fill="#437C73"/>
        <path d="M139 0V378M0 178H278" stroke="#E2C39A" strokeWidth="18"/>
        <path d="M-35 389H315" stroke="#E2C39A" strokeWidth="25"/>
      </g>
      <g transform="translate(830 285)" stroke={ink} strokeWidth="5">
        <path d="M-15 72H375V98H-15Z" fill="#B88A61"/>
        {[0, 1, 2].map(i => <g key={i} transform={`translate(${25 + i * 102} 0)`}><rect width="65" height="70" rx="12" fill={['#D5C999', '#D9A37A', '#9DB6AB'][i]}/><path d="M-3 4H68" strokeWidth="13"/></g>)}
        <path d="M45 108V155M300 108V155" stroke="#D5BC91" strokeWidth="8"/>
        <path d="M45 150Q12 192 45 222Q78 192 45 150Z" fill="#D5BC91"/>
        <path d="M278 158H322V216H278Z" fill="#D5BC91"/>
      </g>
      {/* The active counter fills the lower canvas, with a diagonal board and front edge. */}
      <path d="M-800 1005Q540 965 1900 1005V2050H-800Z" fill={`url(#${id}-wood)`}/>
      <path d="M-800 1026Q540 986 1900 1026" fill="none" stroke="#EBD1A5" strokeWidth="12"/>
      <path d="M-800 1300L1900 1180V2050H-800Z" fill="#6B8B7E"/>
      <path d="M-800 1300L1900 1180" stroke="#456B61" strokeWidth="22"/>
      <g fill="none" stroke="#805F44" strokeWidth="3" opacity=".22">
        {[1120, 1240, 1380].map(y => <path key={y} d={`M-800 ${y + 75}Q400 ${y - 40} 1900 ${y}`}/>)}
      </g>
      <g fill="none" stroke="#456B61" strokeWidth="7" opacity=".7"><path d="M-400 1510L1500 1425M-70 1300V2050M500 1265V2050M1080 1235V2050"/><path d="M390 1490L440 1487M920 1465L970 1462" stroke="#D4AD7A" strokeWidth="13" strokeLinecap="round"/></g>
      {lowerDecor && <g transform="skewY(-2.5)" data-decor="cabinet-doors">
        {/* Cabinet doors, brass pulls, a hung dish towel at the right edge, clear of the caption plate: life in the lower frame, behind the actor, no text. */}
        {[[-380, 280], [-30, 500], [550, 500], [1130, 520]].map(([x0, w0], i) => { const x = x0!, w = w0!; return <g key={i}>
          <rect x={x} y={1385} width={w} height={640} rx="26" fill="#7A9C8D" stroke="#3F6359" strokeWidth="8"/>
          <rect x={x + 34} y={1425} width={w - 68} height={560} rx="16" fill="#8DAD9E" stroke="#3F6359" strokeWidth="5"/>
          <path d={`M${x + 52} 1450H${x + w - 80}`} stroke="#B7D0C2" strokeWidth="8" strokeLinecap="round" opacity=".8"/>
          <rect x={x + w - 110} y={1450} width="18" height="120" rx="9" fill="#D9B77C" stroke="#8A6A3B" strokeWidth="4"/>
        </g>; })}
        <g transform="translate(790 1330)" stroke="#302238" strokeWidth="5"><path d="M0 0H210" stroke="#D9B77C" strokeWidth="12" strokeLinecap="round"/>
          <path d="M18 10H192V250Q105 280 18 250Z" fill="#F4E6C6"/>
          {[60, 112, 164].map((y) => <path key={y} d={`M18 ${y}H192`} stroke="#D86B4C" strokeWidth="14"/>)}
        </g>
      </g>}
      <path d="M1070 1150L1340 1130L1390 1320L1110 1340Z" fill="#D2DDD0" opacity=".78"/>
      <path d="M1100 1170L1360 1290M1150 1150L1375 1250" stroke="#6F9D92" strokeWidth="8" opacity=".6"/>
    </g>
  </g>;
};
