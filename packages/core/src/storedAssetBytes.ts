/** Server-only bytes from configured storage; never fetch an arbitrary asset URL. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
export interface StoredAssetLocation { storagePath: string | null; publicUrl: string | null }
export interface StoredAssetConfig { localDir?: string | null; supabaseUrl?: string; serviceKey?: string; fetchImpl?: typeof fetch; publicDeliveryOnly?: boolean }
async function boundedBody(response:Response):Promise<Buffer>{
  const limit=100*1024*1024;if(Number(response.headers.get('content-length'))>limit)throw new Error('Stored asset exceeds the bounded media limit.');
  if(!response.body)return Buffer.alloc(0);const reader=response.body.getReader();const chunks:Buffer[]=[];let size=0;
  try{for(;;){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw new Error('Stored asset exceeds the bounded media limit.');chunks.push(Buffer.from(value));}}catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}return Buffer.concat(chunks,size);
}
export async function readStoredAssetBytes(asset: StoredAssetLocation, config: StoredAssetConfig): Promise<Buffer | null> {
  if(config.publicDeliveryOnly){
    if(!config.supabaseUrl||!asset.publicUrl)throw new Error('Publication delivery requires a configured approved public storage origin.');
    const origin=new URL(config.supabaseUrl),url=new URL(asset.publicUrl);
    if(url.origin!==origin.origin||url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!url.pathname.startsWith('/storage/v1/object/public/halyard-assets/'))throw new Error('Publication delivery URL is outside approved public asset storage.');
    const response=await(config.fetchImpl??fetch)(url,{redirect:'error',signal:AbortSignal.timeout(15_000)});if(!response.ok)throw new Error(`Public delivery readback failed: HTTP ${response.status}.`);return boundedBody(response);
  }
  if (asset.storagePath && (!asset.storagePath.split('/').every(segment => segment && segment !== '.' && segment !== '..' && /^[a-zA-Z0-9_. -]+$/.test(segment)))) throw new Error('Invalid stored asset path.');
  if (config.supabaseUrl && config.serviceKey && asset.storagePath) {
    const base = new URL(config.supabaseUrl);
    if (base.username || base.password || base.search || base.hash || !['https:', 'http:'].includes(base.protocol) || (base.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))) throw new Error('Invalid configured storage origin.');
    const url = new URL(`/storage/v1/object/halyard-assets/${asset.storagePath.split('/').map(encodeURIComponent).join('/')}`, base.origin);
    const response = await (config.fetchImpl ?? fetch)(url, { headers: { authorization: `Bearer ${config.serviceKey}` }, redirect: 'error', signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Could not read configured asset storage: HTTP ${response.status}.`);
    return boundedBody(response);
  }
  if (config.localDir && asset.storagePath && /^studio_import\/[a-f0-9]{64}\.(png|jpe?g|webp|mp4|mov)$/.test(asset.storagePath)) {
    return readFile(path.join(config.localDir, asset.storagePath.replaceAll('/', '-'))).catch(() => null);
  }
  if (config.localDir && asset.publicUrl?.startsWith('/dev-assets/')) return readFile(path.join(config.localDir, path.basename(asset.publicUrl))).catch(() => null);
  return null;
}
