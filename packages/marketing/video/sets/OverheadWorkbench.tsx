import React from 'react';
/** Purpose-authored overhead surface, not a rotated side-view kitchen.
 * Its working area occupies x120..900/y360..1190, above the caption plate.
 */
export const OverheadWorkbench:React.FC<{children:React.ReactNode;label?:string}>=({children,label})=><g data-set="overhead-workbench">
  <rect width="1080" height="1920" fill="#254B49"/>
  <path d="M0 240L1080 140V1600L0 1680Z" fill="#B88A61"/>
  {[310,520,740,960,1180,1400].map(y=><path key={y} d={`M0 ${y+55}L1080 ${y-55}`} stroke="#8E6748" strokeWidth="3" opacity=".4"/>)}
  <rect x="127" y="383" width="775" height="792" rx="57" fill="#183D39" opacity=".28"/>
  <rect x="110" y="360" width="775" height="792" rx="57" fill="#E6BC84" stroke="#302238" strokeWidth="8"/>
  <path d="M150 420H840M150 1086H840" stroke="#F5D8AC" strokeWidth="8"/>
  <ellipse cx="810" cy="414" rx="27" ry="12" fill="#B88A61" stroke="#302238" strokeWidth="5"/>
  {label&&<text x="505" y="292" textAnchor="middle" fontFamily="Inter" fontWeight="600" fontSize="46" fill="#FFF5DA">{label}</text>}
  {children}
</g>;
export const OverheadHand:React.FC<{x:number;y:number;angle?:number}>=({x,y,angle=0})=><g transform={`translate(${x} ${y}) rotate(${angle})`} fill="#FFF2D8" stroke="#302238" strokeWidth="7" strokeLinejoin="round"><path d="M-38 160L-43 34Q-46-7-23-12L-19-49Q-16-74 1-68Q18-67 17-42L19-8Q45-14 49 9L43 43L40 160Z"/><path d="M-20 0L-16 42M18 0L19 35" fill="none"/></g>;
