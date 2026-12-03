import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {afterEach,expect,it,vi} from 'vitest';
import {produceRegisteredPublicationEvidence,recordFirstPartyComponentGrant} from './publicationEvidenceProducer';
const m=vi.hoisted(()=>({owner:vi.fn(),query:vi.fn()}));
vi.mock('./auth',()=>({requireOperator:m.owner}));vi.mock('./db',()=>({pool:()=>({query:m.query,connect:async()=>({query:m.query,release(){}})})}));
let dir='';afterEach(async()=>{vi.clearAllMocks();vi.unstubAllEnvs();if(dir)await rm(dir,{recursive:true,force:true});});
it('retains only registered exact document/component bytes; rejects drift and paths outside configured roots',async()=>{
  dir=await mkdtemp(path.join(tmpdir(),'halyard-evidence-fixture-'));const body='Synthetic licence fixture. Not real commercial authorization.';const file=path.join(dir,'terms.txt');await writeFile(file,body);const subject='a'.repeat(64);
  m.owner.mockResolvedValue({id:'fixture-owner',email:'owner@example.test',isDevBypass:false});m.query.mockImplementation(async(sql:string)=>({rows:sql.startsWith('select product_id')?[{product_id:'recipefix',generation_meta:{studio_import:{snapshot:{assets:[{sha256:subject,licence:'MIT'}]}}}}]:[{id:'fixture-evidence'}]}));
  const entry={productId:'recipefix',referenceId:'fixture-licence',sourceUrl:'https://example.org/fixture-license',kind:'commercial_licence',bodyFile:file,bodySha256:createHash('sha256').update(body).digest('hex'),allowedLicences:['MIT'],subjects:[subject]};
  vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY','fixture-evidence-producer-key-at-least-thirty-two');vi.stubEnv('HALYARD_PUBLICATION_SOURCE_ROOTS',dir);vi.stubEnv('HALYARD_PUBLICATION_EVIDENCE_REGISTRY',JSON.stringify({fixture:entry}));
  const form=new FormData();form.set('id','item-a');form.set('registeredEvidence','fixture');await produceRegisteredPublicationEvidence(form);expect(m.query.mock.calls.some(([sql])=>sql.startsWith('insert into product_evidence'))).toBe(true);
  await writeFile(file,'changed');await expect(produceRegisteredPublicationEvidence(form)).rejects.toThrow(/bytes changed/);
  vi.stubEnv('HALYARD_PUBLICATION_SOURCE_ROOTS',path.join(dir,'missing-root'));await expect(produceRegisteredPublicationEvidence(form)).rejects.toThrow();
  vi.stubEnv('HALYARD_PUBLICATION_SOURCE_ROOTS',dir);vi.stubEnv('HALYARD_PUBLICATION_EVIDENCE_REGISTRY',JSON.stringify({fixture:{...entry,subjects:['b'.repeat(64)]}}));await writeFile(file,body);await expect(produceRegisteredPublicationEvidence(form)).rejects.toThrow(/exact components/);
});
it('does not let a dev identity or first-party checkbox license a third-party component',async()=>{
  const form=new FormData();form.set('id','item-a');form.set('subjectSha256','a'.repeat(64));form.set('ownsOriginal','yes');form.set('ownershipDeclaration','A deliberately synthetic owner declaration with enough characters.');
  m.owner.mockResolvedValue({id:'fixture-owner',email:'dev@localhost',isDevBypass:true});await expect(recordFirstPartyComponentGrant(form)).rejects.toThrow(/real authenticated/);expect(m.query).not.toHaveBeenCalled();
  m.owner.mockResolvedValue({id:'fixture-owner',email:'owner@example.test',isDevBypass:false});m.query.mockResolvedValue({rows:[{product_id:'recipefix',generation_meta:{studio_import:{snapshot:{assets:[{sha256:'a'.repeat(64),licence:'CC-BY-4.0'}]}}}}]});await expect(recordFirstPartyComponentGrant(form)).rejects.toThrow(/third-party/);expect(m.query.mock.calls.some(([sql])=>sql.startsWith('insert'))).toBe(false);
});
