import { describe, expect, it, vi } from 'vitest';
import { fromMetrics } from './blotatoLedger.js';
import { instagramCounts, readPublicCounts, tiktokCounts, youtubeViews } from './publicCounts.js';
describe('exact source observations, never neighbouring/native totals',()=>{
 it('does not borrow Instagram recommendations when the exact post is unmeasured',()=>{const page=JSON.stringify({items:[{shortcode:'ABCDEF'},{shortcode:'OTHER1',video_view_count:9999,edge_liked_by:{count:50}}]});expect(instagramCounts(page,'ABCDEF')).toBeNull();});
 it('keeps exact Instagram measured-zero and absent fields distinct',()=>expect(instagramCounts(JSON.stringify({shortcode:'ABCDEF',video_view_count:0,edge_liked_by:{count:0}}),'ABCDEF')).toEqual({views:0,likes:0,comments:null,shares:null}));
 it('does not borrow TikTok statistics from a later item',()=>{const page=JSON.stringify({itemStruct:{id:'123456'},other:{id:'999999',stats:{playCount:999}}});expect(tiktokCounts(page,'123456')).toBeNull();});
 it('does not borrow the next YouTube view entity label',()=>{const entity=(id:string)=>'viewCountEntityKey":"'+Buffer.from('\u0012\u000b'+id).toString('base64')+'"';expect(youtubeViews(entity('abcdefghijk')+entity('otherotherx')+',"accessibilityText":"999 views"','abcdefghijk')).toBeNull();});
 it('rejects a stored TikTok URL for a different post before network',async()=>{const f=vi.fn();expect(await readPublicCounts({platform:'tiktok',postId:'123456',url:'https://www.tiktok.com/@fixture/video/999999'},f)).toBeNull();expect(f).not.toHaveBeenCalled();});
 it('preserves additional provider-native counts/units without inventing purchases or retention',()=>{const m=fromMetrics({fetchedAt:'2026-12-30T15:00:00Z',metrics:{impressionsCount:'0',followersCount:'4',viewTimeMsSum:'1500',likesCount:true,sharesCount:'-3'}});expect(m).toMatchObject({impressions:0,likes:null,shares:null,watchSeconds:1.5,additional:{followersCount:4,retentionRate:null}});expect(m).not.toHaveProperty('purchases');});
 it('rejects unknown source timestamps instead of using download time',()=>expect(fromMetrics({fetchedAt:'not-a-time',metrics:{viewsCount:'0'}})).toBeNull());
});
