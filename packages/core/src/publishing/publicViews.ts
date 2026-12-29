/**
 * YouTube view counts, from the public Shorts page. The provider reports none for YouTube.
 *
 * The page carries counts for other videos too. Each sits beside a key whose decoded bytes name the
 * video it belongs to, so a count is only taken when that name is ours. Anything else is null:
 * unmeasured, never zero.
 */
const UA = 'Mozilla/5.0 (compatible; HalyardPublishingCheck/1.0)';

export function youtubeViews(page: string, videoId: string): number | null {
  const text = page.replace(/\\x([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
  for (const m of text.matchAll(/viewCountEntityKey":"([^"]+)".{0,700}?accessibilityText":"([\d,]+|No) views?"/g)) {
    const key = Buffer.from(m[1]!.replaceAll('%3D', '='), 'base64').toString('latin1');
    if (key.includes(videoId)) return m[2] === 'No' ? 0 : Number(m[2]!.replaceAll(',', ''));
  }
  return null;
}

export async function readYoutubeViews(videoId: string, fetchImpl: typeof fetch = fetch): Promise<number | null> {
  if (!/^[\w-]{11}$/.test(videoId)) return null;
  try {
    const r = await fetchImpl(`https://www.youtube.com/shorts/${videoId}`, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en' }, signal: AbortSignal.timeout(15_000) });
    return r.ok ? youtubeViews(await r.text(), videoId) : null;
  } catch { return null; }
}
