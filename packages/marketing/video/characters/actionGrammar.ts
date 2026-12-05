/** Compact authored acting phases; frame-driven, no timers or ambient wobble.
 * Contact is held before release, so props never leave a hand before the grip.
 * An episode still owns its subject, silhouette, timing and shot choices.
 */
export interface ContactAction { anticipation: number; contact: number; release: number; settle: number }
export function actionPhase(frame: number, timing: ContactAction) {
  const points = [timing.anticipation,timing.contact,timing.release,timing.settle];
  if (!Number.isFinite(frame) || points.some(v=>!Number.isFinite(v)) || points.some((v,i)=>i>0&&v<=points[i-1]!)) throw new Error('Acting phases need finite strictly ordered frame boundaries.');
  const progress=(a:number,b:number)=>{const t=Math.max(0,Math.min(1,(frame-a)/(b-a)));return t*t*(3-2*t);};
  return { anticipation: progress(0,Math.max(1,timing.anticipation)), reach: progress(timing.anticipation,timing.contact),
    contact: frame>=timing.contact&&frame<timing.release, release:progress(timing.release,timing.settle),
    reaction: progress(timing.settle,timing.settle+12), phase: frame<timing.anticipation?'anticipation':frame<timing.contact?'reach':frame<timing.release?'contact':frame<timing.settle?'release':'reaction' };
}
export const toward=(from:number,to:number,progress:number)=>from+(to-from)*progress;
