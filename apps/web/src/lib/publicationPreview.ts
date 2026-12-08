import 'server-only';
import {createHash} from 'node:crypto';
import {adapterForAccount,stampUtm,type PlatformId,type ProviderCapabilities,type PublishAccount} from '@halyard/core';
import {buildPublicationItem,requirePublicationDelivery,type PublicationItemSource} from '@halyard/core/publicationPayload';
import {publicationDigest,signPublicationIdentityReadback,verifiedPublicationIdentity,type PublicationSnapshot} from '@halyard/core/publicationApproval';
import {readStoredAssetBytes} from '@halyard/core/storedAssetBytes';
import {publicationAssets} from '@halyard/db/publicationAssets';
import {chaptersForItem} from '../../../worker/src/chapters';
import {assertStudioPublication} from '../../../worker/src/publicationSource';
import {requireOperator} from './auth';
import {pool} from './db';
/** GET-only provider observation; account context is server-configured, never a form ID. */
export async function preparePublicationPreview(id:string):Promise<void> {
  const owner=await requireOperator();
  if(!owner.id||owner.isDevBypass) throw new Error('A real authenticated owner is required.');
  const client=await pool().connect();
  try {
    await client.query('begin');
    const {rows}=await client.query('select * from content_items where id=$1 for update',[id]);const item=rows[0];
    if(!item||!['draft','pending_approval','failed','approved','scheduled'].includes(item.status)) throw new Error('This item is unavailable for exact review.');
    const account=(await client.query('select * from social_accounts where id=$1',[item.account_id])).rows[0];
    const expected=(JSON.parse(process.env.HALYARD_PUBLICATION_PROVIDER_USERS??'{}') as Record<string,string>)[String(item.account_id)];
    if(account?.transport!=='unified'||!expected||!account.provider_account_id||!account.platform_user_id||!account.handle||account.platform!==item.platform) throw new Error('Verified unified account/provider-user configuration is missing. Direct transports need a native readback producer.');
    const caps=(await client.query<{capabilities:ProviderCapabilities}>("select capabilities from provider_capabilities where provider='blotato'")).rows[0]?.capabilities;
    const adapter=adapterForAccount(account,caps);
    if(!('fetchPublicationReadback' in adapter)||typeof adapter.fetchPublicationReadback!=='function') throw new Error('This transport has no exact provider readback.');
    const publishAccount:PublishAccount={id:account.id,platform:account.platform as PlatformId,handle:account.handle,platformUserId:account.platform_user_id,capabilityState:account.capability_state,tokens:{accessToken:'managed-by-unified-provider',scopes:[]},meta:{providerAccountId:account.provider_account_id}};
    const observed=await adapter.fetchPublicationReadback(publishAccount,expected);
    if(observed.handle!==account.handle||observed.providerAccountId!==account.provider_account_id||account.platform_user_id!==observed.providerAccountId) throw new Error('Actual provider account/handle or stored provider-scoped ID differs; account configuration must be reconciled first.');
    const readback=signPublicationIdentityReadback({source:'provider_readback',provider:'blotato',workspaceId:observed.providerUserId,accountId:account.id,providerAccountId:observed.providerAccountId,platform:account.platform,handle:observed.handle,platformUserId:observed.providerAccountId,scopeKind:'provider_user',platformIdentityKind:'provider_account',observedAt:observed.observedAt,responseSha256:observed.responseSha256},process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
    const identity=verifiedPublicationIdentity(readback,process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
    const selection=await publicationAssets(client,item.render_ids??[],item.attached_asset_ids??[]);
    requirePublicationDelivery(item.format,selection.assets);
    const media=[];
    for(const asset of selection.stored){const bytes=await readStoredAssetBytes({storagePath:asset.storage_path,publicUrl:asset.public_url},{localDir:process.env.HALYARD_LOCAL_ASSET_DIR,supabaseUrl:process.env.SUPABASE_URL,serviceKey:process.env.SUPABASE_SERVICE_ROLE_KEY});if(!bytes?.length||bytes.length>100*1024*1024)throw new Error('Exact bounded media bytes are unavailable.');
      const hash=createHash('sha256').update(bytes).digest('hex');
      const delivered=await readStoredAssetBytes({storagePath:null,publicUrl:selection.assets.find(a=>a.id===asset.id)?.publicUrl??null},{supabaseUrl:process.env.SUPABASE_URL,publicDeliveryOnly:true});
      if(!delivered?.length||delivered.length!==bytes.length||createHash('sha256').update(delivered).digest('hex')!==hash)throw new Error('Publicly served media bytes differ from the exact local review.');
      media.push({id:asset.id,bytes:bytes.length,sha256:hash});}
    const finalLink=item.final_link_url??(item.link_url?stampUtm(item.link_url,{platform:item.platform,category:item.category,contentItemId:id}):null);
    const payloadItem=buildPublicationItem(item as PublicationItemSource,{finalLink,chapters:await chaptersForItem(client as unknown as Parameters<typeof chaptersForItem>[0],id,selection.assets.find(a=>a.kind==='video')?.durationSeconds??0)});
    const snapshot:PublicationSnapshot={schema:1,contentItemId:id,brand:item.product_id,platform:item.platform,scheduledAt:item.scheduled_at?new Date(item.scheduled_at).toISOString():'',identity,media,payload:{item:payloadItem,assets:selection.assets,accountMeta:{providerAccountId:account.provider_account_id},disclosures:{aiComponents:item.ai_components,disclosureText:item.disclosure_text,requiresAiLabel:item.requires_ai_label,tiktokOptions:item.tiktok_options,tiktokCreatorInfo:item.tiktok_creator_info}}};
    await assertStudioPublication(client as unknown as Parameters<typeof assertStudioPublication>[0],item,snapshot);
    await client.query("update social_accounts set rate_limit_config=coalesce(rate_limit_config,'{}'::jsonb)||jsonb_build_object('publication_identity',$2::jsonb) where id=$1",[account.id,JSON.stringify(readback)]);
    await client.query("update content_items set generation_meta=coalesce(generation_meta,'{}'::jsonb)||jsonb_build_object('publication_review_request',$2::jsonb) where id=$1",[id,JSON.stringify(snapshot)]);
    await client.query("insert into audit_log(actor,action,entity_type,entity_id,detail) values('human','publication_preview_prepared','content_item',$1,$2)",[id,{owner:{id:owner.id,email:owner.email},snapshotSha256:publicationDigest(snapshot)}]);
    await client.query('commit');
  }catch(error){await client.query('rollback');throw error;}finally{client.release();}
}
