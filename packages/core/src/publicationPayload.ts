/** Exact adapter-facing copy is shared by owner preview and durable execution. */
import type { PlatformId, PublishItem } from './adapters/types.js';
export interface PublicationItemSource {
  id: string; platform: PlatformId; format: PublishItem['format']; body: string;
  title: string | null; alt_text: string | null; hashtags: string[] | null;
  format_subtype: string | null; category: string; scheduled_at: string | Date | null;
  board_id: string | null; disclosure_text: string | null; requires_ai_label: boolean | null;
  tiktok_options: unknown;
}
export function buildPublicationItem(item: PublicationItemSource, options: { finalLink: string | null; jobPayload?: Record<string, unknown>; chapters?: PublishItem['chapters'] }): PublishItem {
  const payload = options.jobPayload ?? {};
  return {
    id: item.id, platform: item.platform, format: item.format, body: item.body,
    title: item.title, altText: item.alt_text, hashtags: item.hashtags ?? [],
    formatSubtype: item.format_subtype, category: item.category,
    scheduledAt: item.scheduled_at ? new Date(item.scheduled_at) : null,
    finalLinkUrl: options.finalLink,
    boardId: item.board_id ?? (payload.boardId as string | undefined) ?? null,
    disclosureText: item.disclosure_text,
    isSponsored: typeof payload.isSponsored === 'boolean' ? payload.isSponsored : /(?:^|\s)(?:#?ad|sponsored|paid partnership)(?:\s|$)/i.test([item.disclosure_text ?? '', item.body ?? ''].join(' ')),
    instagramSponsorIds: Array.isArray(payload.instagramSponsorIds) ? payload.instagramSponsorIds.filter((v): v is string => typeof v === 'string' && v.length > 0) : [],
    requiresAiLabel: item.requires_ai_label ?? false,
    tiktokOptions: (item.tiktok_options as PublishItem['tiktokOptions']) ?? null,
    chapters: options.chapters,
  };
}

export interface PublicationPublicCopy {
  body: string; title: string | null; altText: string | null; hashtags: string[];
  disclosure: string | null; firstReplyLink: string | null; chapterTitles: string[];
}
/** Includes every authored text surface currently emitted by the adapters. */
export function publicationPublicCopy(item: PublishItem): PublicationPublicCopy {
  return { body:item.body,title:item.title??null,altText:item.altText??null,hashtags:item.hashtags??[],disclosure:item.disclosureText??null,
    firstReplyLink:item.finalLinkUrl??null,chapterTitles:(item.chapters??[]).map(c=>c.title) };
}
export function publicationCopyLines(copy: PublicationPublicCopy): Array<{where:string;text:string}> {
  return [{where:'caption/body',text:copy.body},{where:'title',text:copy.title??''},{where:'alt text',text:copy.altText??''},{where:'hashtags',text:copy.hashtags.join(' ')},{where:'disclosure',text:copy.disclosure??''},{where:'first reply/link',text:copy.firstReplyLink??''},...copy.chapterTitles.map((text,i)=>({where:`chapter ${i+1}`,text}))].filter(p=>p.text.trim());
}
/** Authenticated draft previews are never a provider-fetchable delivery URL. */
export function requirePublicationDelivery(format:string,assets:Array<{publicUrl?:string|null}>):void{
  if(format!=='text'&&!assets.length)throw new Error('Publication delivery blocked: actual media is missing.');
  for(const asset of assets){
    let url:URL;try{url=new URL(asset.publicUrl??'');}catch{throw new Error('Publication delivery blocked: private preview media has no approved public delivery URL.');}
    if(url.protocol!=='https:'||url.username||url.password||url.hash||url.port&&url.port!=='443'||url.hostname==='localhost'||url.hostname.endsWith('.localhost')||url.hostname.endsWith('.local')||/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(url.hostname)||url.hostname.includes(':')||/^\/media\//.test(url.pathname))throw new Error('Publication delivery blocked: authenticated/private/local preview URLs are not approved provider delivery.');
  }
}
