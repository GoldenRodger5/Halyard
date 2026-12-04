import { productionReviewFixture } from '../../../../test/productionReviewFixture.js';
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sealPublicationEvidence } from '@halyard/core/publicationEvidence';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { studioCanonicalDigest } from '@halyard/core/studioSourceReview';
import { qualifyStudioSource } from './studioQualification';
const mocks = vi.hoisted(() => ({ operator: vi.fn(), connect: vi.fn(), query: vi.fn(), release: vi.fn(), bytes: vi.fn(), assets: vi.fn() }));
vi.mock('./auth', () => ({ requireOperator: mocks.operator }));
vi.mock('./db', () => ({ pool: () => ({ connect: mocks.connect }) }));
vi.mock('@halyard/core/storedAssetBytes', () => ({ readStoredAssetBytes: mocks.bytes }));
vi.mock('@halyard/db/publicationAssets', () => ({ publicationAssets: mocks.assets }));
afterEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); });
const movie = Buffer.from('exact fixture movie'); const document = Buffer.from('public licence terms fixture');
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const source = { identity: 'fixture-pip', sha256: 'a'.repeat(64), media: [{ sha256: hash(movie), bytes: movie.length }], snapshot: { claims:[],disclosures:{productionReview:productionReviewFixture([{sha256:hash(movie),bytes:movie.length}]),voiceSource:{manifestSha256:'e'.repeat(64),lines:[{id:'line',text:'Pip brought a whole bulb.'}]},editorial:{scope:'original_education',hasProductPromotion:false,hasBrandMarks:false,scriptManifestSha256:'e'.repeat(64),script:[{id:'line',text:'Pip brought a whole bulb.'}],visibleCopy:['Pip','One clove']},factMap:[{beat:'line',kind:'practical_fact',sourceIds:['halfEgg']}]},format: 'original-character-comedy', assets: [{ sha256: hash(movie) }], qa: { passed: true }, sources:[{url:'https://www.kingarthurbaking.com/blog/2020/11/23/how-to-reduce-a-recipe'}], posts: {} } };
const row = { id: 'item-a', status: 'draft', product_id: 'recipefix', platform: 'tiktok', account_id: 'account-a', body: 'Pip brought a whole bulb.', ai_components: [], generation_meta: { studio_import: source }, attached_asset_ids: ['movie-a'], render_ids: [] };
const key='fixture-typed-source-key-at-least-thirty-two';
const licenceBody='Synthetic fixture owner grant; not real commercial rights.';
const licenceUrl=`owner-grant://real-admin-id/${hash(movie)}`;
const licenceRow={id:'11111111-1111-4111-8111-111111111111',product_id:'recipefix',kind:'operator_brief',source_url:licenceUrl,body:licenceBody,collector:'publication_owner_grant',content_hash:hash(Buffer.from(licenceBody)),meta:{publication_witness:sealPublicationEvidence({productId:'recipefix',referenceId:'fixture-owner-grant',sourceUrl:licenceUrl,kind:'first_party_grant',observation:'owner_grant',observedAt:new Date().toISOString(),allowedLicences:['first_party_owned'],subjects:[hash(movie)],owner:{id:'real-admin-id',email:'owner@example.test'}},licenceBody,key)}};
const factUrl='https://www.kingarthurbaking.com/blog/2020/11/23/how-to-reduce-a-recipe';
const factBody='Synthetic cooking-reference fixture, not a real source observation.';
const factRow={id:'22222222-2222-4222-8222-222222222222',product_id:'recipefix',kind:'web_page',source_url:factUrl,body:factBody,collector:'publication_primary_source',content_hash:hash(Buffer.from(factBody)),meta:{publication_witness:sealPublicationEvidence({productId:'recipefix',referenceId:'halfEgg',sourceUrl:factUrl,kind:'cooking_reference',observation:'https_get',observedAt:new Date().toISOString(),allowedLicences:[]},factBody,key)}};
const setup = (current = row) => {
  vi.stubEnv('HALYARD_PUBLICATION_APPROVAL_KEY','fixture-typed-source-key-at-least-thirty-two');
  mocks.operator.mockResolvedValue({ id: 'real-admin-id', email: 'owner@example.test', isDevBypass: false });
  mocks.connect.mockResolvedValue({ query: mocks.query, release: mocks.release });
  mocks.query.mockImplementation(async (sql: string, params?: unknown[]) => sql.startsWith('select * from content_items') ? { rows: [current] } : sql.includes('from product_evidence') ? { rows: [params?.[0]===factRow.id?factRow:licenceRow] } : { rows: [] });
  mocks.assets.mockResolvedValue({ stored: [{ id: 'movie-a', storage_path: 'movie.mp4', public_url: null }], assets: [] });
  mocks.bytes.mockImplementation(async (where: { storagePath: string }) => where.storagePath==='proof.png' ? document : movie);
};
const form = () => {
  const f = new FormData(); f.set('id',row.id); f.set('qualificationDigest',publicationDigest({ source,canonical:studioCanonicalDigest(row) })); f.set('canonicalBody',row.body);
  for (const name of ['fullPlayback','audio','factual','creative','noProductPromotion']) f.set(name==='noProductPromotion'?'acceptNoProductPromotion':`accept:${name}`,'yes');
  f.set(`rightsDocument:${hash(movie)}`,'11111111-1111-4111-8111-111111111111'); f.set(`licence:${hash(movie)}`,'first_party_owned');
  f.set(`commercial:${hash(movie)}`,'yes'); f.set(`platformRights:${hash(movie)}`,'yes'); f.set(`factDocument:${publicationDigest(factUrl)}`,factRow.id); return f;
};
describe('trusted canonical Studio qualification producer', () => {
  it('reads actual movie and document bytes, then atomically records typed owner qualification without jobs/approval', async () => {
    setup(); await qualifyStudioSource(form());
    const audit = mocks.query.mock.calls.find(([sql])=>String(sql).includes('studio_source_qualified'))!;
    expect(audit[1][1].qualification).toMatchObject({ status: 'qualified', owner: { id: 'real-admin-id' }, media: [{sha256:hash(movie)}], rights:[{evidenceSha256:publicationDigest(licenceRow)}] });
    expect(mocks.query.mock.calls.some(([sql])=>/jobs|status\s*=|approved_at/.test(String(sql)))).toBe(false);
    expect(mocks.query).toHaveBeenCalledWith('commit');
  });
  it('keeps conditional RF10 blocked before reading files or changing canonical fields', async () => {
    const conditional = { ...row,generation_meta:{studio_import:{...source,snapshot:{...source.snapshot,intake:{sourceTier:'conditional',sourceStatus:'final (claim-gated)'}}}} };
    setup(conditional); const f=form(); f.set('qualificationDigest',publicationDigest({source:conditional.generation_meta.studio_import,canonical:studioCanonicalDigest(conditional)}));
    await expect(qualifyStudioSource(f)).rejects.toThrow(/conditional/); expect(mocks.bytes).not.toHaveBeenCalled();
    expect(mocks.query.mock.calls.some(([sql])=>String(sql).startsWith('update'))).toBe(false);
  });
  it('does not sign changed output bytes or a development identity', async () => {
    setup(); mocks.bytes.mockResolvedValue(Buffer.from('different unreviewed bytes'));
    await expect(qualifyStudioSource(form())).rejects.toThrow();
    expect(mocks.query.mock.calls.some(([sql])=>String(sql).includes('studio_source_qualified'))).toBe(false);
    mocks.operator.mockResolvedValue({id:'dev',email:'dev@localhost',isDevBypass:true});
    await expect(qualifyStudioSource(form())).rejects.toThrow(/real authenticated owner/);
  });
});
