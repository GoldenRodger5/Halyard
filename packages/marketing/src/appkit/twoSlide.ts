/** Optional two-slide mode inside app-post; existing video and free-drawn posts stay supported. */
export interface TwoSlideContent {
  material: 'paper' | 'tiles' | 'receipt';
  series: string;
  hook: string;
  reveal: string;
  useful: string;
  visual: { prompt: string[]; answer: string[] };
  connection: { label: string; action: string; destination: string; relevance: string };
}
export function checkTwoSlide(data: TwoSlideContent | undefined, productOrigin?: string): string[] {
  if (!data) return ['two-slide content is required'];
  const problems: string[] = [];
  if (!['paper', 'tiles', 'receipt'].includes(data.material)) problems.push('choose a material grounded in the owning app');
  for (const [key, value] of Object.entries({ series: data.series, hook: data.hook, reveal: data.reveal, useful: data.useful, ...data.connection })) if (typeof value !== 'string' || !value.trim()) problems.push(`${key} is required`);
  if (!data.visual?.prompt?.length || !data.visual?.answer?.length || data.visual.prompt.length > 4 || data.visual.answer.length > 4) problems.push('each slide needs one to four visual lines');
  try { const url = new URL(data.connection.destination); if (url.protocol !== 'https:' || (productOrigin && url.origin !== new URL(productOrigin).origin)) problems.push('product connection must use the owning HTTPS destination'); } catch { problems.push('product connection needs an actual destination'); }
  return problems;
}
