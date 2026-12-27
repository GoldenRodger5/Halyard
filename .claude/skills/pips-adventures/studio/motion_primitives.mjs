// Frame-addressable motion: original code, no external packages or assets.
// Durations are absolute seconds. Each sampler is stateless and seek-safe.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,u)=>a+(b-a)*u;
export const easeInOut=u=>{u=clamp(u);return u*u*(3-2*u)};
export const easeOut=u=>1-(1-clamp(u))**3;
export const settle=(u,frequency=2.5,damping=7)=>{
  u=clamp(u);if(u===0||u===1)return u;
  return 1-Math.exp(-damping*u)*Math.cos(2*Math.PI*frequency*u)
};
export function keys(time,points,ease=easeInOut){
  if(!points.length)throw Error('empty track');
  for(let i=1;i<points.length;i++)if(!(points[i][0]>points[i-1][0]))throw Error('timestamps must increase');
  if(time<=points[0][0])return points[0][1];
  for(let i=1;i<points.length;i++){const [a,x]=points[i-1],[b,y]=points[i];if(time<=b)return lerp(x,y,ease((time-a)/(b-a)))}
  return points.at(-1)[1];
}
// Anticipate, travel, recover. The anticipation is a visible negative prep, not arbitrary jitter.
export const action=(time,start,end,amplitude=.12)=>keys(time,[[start,0],[start+(end-start)*.19,-amplitude],[start+(end-start)*.8,1],[end,1]]);
export function contactStep(time,start,end,steps=2,height=12){
  const u=clamp((time-start)/(end-start));const phase=u*steps;const lift=Math.sin(Math.PI*(phase%1));
  return {progress:easeInOut(u),lift:height*Math.max(0,lift)*Math.sin(Math.PI*u),phase,grounded:u===0||u===1||Math.abs(phase%1)<1e-7};
}
// Measurable rules for workbench previews, not substitutes for visual review.
export function validateShotPlan(shots,{maxGap=1e-3,minShot=.18}={}){
  const errors=[];let prev=0;
  for(const [i,s] of shots.entries()){
    if(!Number.isFinite(s.start)||!Number.isFinite(s.end)||Math.abs(s.start-prev)>maxGap||s.end-s.start<minShot)errors.push('timing:'+i);
    if(!s.reason||!s.action||!s.listener)errors.push('intent:'+i);
    prev=s.end;
  }
  return errors;
}
