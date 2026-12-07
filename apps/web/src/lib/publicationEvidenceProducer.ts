import 'server-only';
import {readFile,realpath} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {sealPublicationEvidence,type PublicationEvidenceWitness} from '@halyard/core/publicationEvidence';
import {publicationDigest} from '@halyard/core/publicationApproval';
import {requireOperator} from './auth';
import {pool} from './db';
type Registered={productId:string;referenceId:string;sourceUrl:string;kind:'primary_research'|'cooking_reference'|'commercial_licence';bodyFile:string;bodySha256:string;binaryFile?:string;binarySha256?:string;allowedLicences:string[];subjects:string[]};
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
/** Trusted source manifest entries are deployment configuration, never formData paths/URLs. */
export async function produceRegisteredPublicationEvidence(formData:FormData):Promise<void>{
  const owner=await requireOperator();if(!owner.id||!owner.email||owner.isDevBypass)throw new Error('A real authenticated owner is required.');
  const id=String(formData.get('id')??'');
  const item=(await pool().query('select product_id,generation_meta from content_items where id=$1',[id])).rows[0];
  if(!item)throw new Error('Source item is unavailable.');
  const entries=JSON.parse(process.env.HALYARD_PUBLICATION_EVIDENCE_REGISTRY??'{}') as Record<string,Registered>;
  const registered=entries[String(formData.get('registeredEvidence')??'')];
  if(!registered||registered.productId!==item.product_id||!/^https:\/\//.test(registered.sourceUrl))throw new Error('No trusted evidence manifest is configured for this brand/source.');
  const roots=await Promise.all((process.env.HALYARD_PUBLICATION_SOURCE_ROOTS??'').split('\n').filter(Boolean).map(p=>realpath(p)));
  const load=async(file:string,expected:string,max:number)=>{const resolved=await realpath(file);if(!roots.some(root=>{const rel=path.relative(root,resolved);return rel===''||(!rel.startsWith('..')&&!path.isAbsolute(rel));}))throw new Error('Evidence document is outside trusted realpath roots.');const bytes=await readFile(resolved);if(bytes.length>max||sha(bytes)!==expected)throw new Error('Registered evidence bytes changed or exceed the bounded limit.');return bytes;};
  const body=(await load(registered.bodyFile,registered.bodySha256,100*1024)).toString('utf8');
  if(registered.binaryFile){if(!registered.binarySha256)throw new Error('Registered binary hash missing.');await load(registered.binaryFile,registered.binarySha256,20*1024*1024);}
  const importedAssets=(item.generation_meta?.studio_import?.snapshot?.assets??[]) as Array<{sha256?:string}>;
  if(registered.kind==='commercial_licence'&&(!registered.subjects.length||registered.subjects.some(s=>!importedAssets.some(a=>a.sha256===s))))throw new Error('Registered licence manifest must cover exact components present in this source.');
  const witness=sealPublicationEvidence({productId:item.product_id,referenceId:registered.referenceId,sourceUrl:registered.sourceUrl,kind:registered.kind,observation:'registered_copy',observedAt:new Date().toISOString(),allowedLicences:registered.allowedLicences,subjects:registered.subjects,...(registered.binarySha256?{binarySha256:registered.binarySha256}:{})},body,process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
  await store(item.product_id,body,witness,{id:owner.id,email:owner.email});
}
/** An explicit real-owner declaration; never generated or silently checked. */
export async function recordFirstPartyComponentGrant(formData:FormData):Promise<void>{
  const owner=await requireOperator();if(!owner.id||!owner.email||owner.isDevBypass)throw new Error('A real authenticated owner is required.');
  const item=(await pool().query('select product_id,generation_meta from content_items where id=$1',[String(formData.get('id')??'')])).rows[0];
  const subject=String(formData.get('subjectSha256')??'');
  const asset=((item?.generation_meta?.studio_import?.snapshot?.assets??[]) as Array<{sha256?:string;licence?:string}>).find(a=>a.sha256===subject);
  if(!asset||!/^[a-f0-9]{64}$/.test(subject)||formData.get('ownsOriginal')!=='yes'||!/^first.party|^original|^owned/i.test(asset.licence??''))throw new Error('First-party declaration cannot replace third-party or restricted component licences.');
  const declaration=String(formData.get('ownershipDeclaration')??'').trim();if(declaration.length<40)throw new Error('Describe creation/ownership and commercial grant for this exact component.');
  const body=JSON.stringify({subjectSha256:subject,owner:{id:owner.id,email:owner.email},declaration,grant:'Commercial social use of the exact original component; third-party rights excluded.'});
  const witness=sealPublicationEvidence({productId:item.product_id,referenceId:`owner:${subject}`,sourceUrl:`urn:halyard:owner-grant:${subject}`,kind:'first_party_grant',observation:'owner_grant',observedAt:new Date().toISOString(),allowedLicences:['first_party_owned'],subjects:[subject],owner:{id:owner.id,email:owner.email}},body,process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
  await store(item.product_id,body,witness,{id:owner.id,email:owner.email});
}
async function store(productId:string,body:string,witness:PublicationEvidenceWitness,owner:{id:string;email:string}){
  const client=await pool().connect();try{await client.query('begin');
    const {rows}=await client.query("insert into product_evidence(product_id,kind,source_url,content_hash,title,body,meta,collector) values($1,'web_page',$2,$3,$4,$5,$6,'publication-source') on conflict(product_id,kind,coalesce(source_url,''),content_hash) do update set collected_at=now() returning id",[productId,witness.sourceUrl,publicationDigest({body,witness}),witness.referenceId,body,{publication_witness:witness}]);
    await client.query("insert into audit_log(actor,action,entity_type,entity_id,detail) values('human','publication_evidence_recorded','product_evidence',$1,$2)",[rows[0].id,{owner,evidenceSha256:publicationDigest({body,witness})}]);await client.query('commit');
  }catch(error){await client.query('rollback');throw error;}finally{client.release();}
}
