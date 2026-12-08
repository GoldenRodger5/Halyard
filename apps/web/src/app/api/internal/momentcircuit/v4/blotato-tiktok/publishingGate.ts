import 'server-only';
import {one} from '@/lib/db';

/**
 * The global publishing kill switch, for the one route that posts without going
 * through `publishHandler`.
 *
 * Same row, same query as the worker (`select publishing_enabled from settings
 * where id = true`) and as `/master/system`; there is no second flag. Fails
 * closed: a missing row, a false value, or any error reading it all refuse.
 */
export type PublishingGate=
  |{open:true}
  |{open:false;reason:'disabled'|'unreadable'};

export async function publishingGate():Promise<PublishingGate>{
  try{
    const row=await one<{publishing_enabled:boolean}>(
      'select publishing_enabled from settings where id = true'
    );
    return row?.publishing_enabled===true
      ?{open:true}
      :{open:false,reason:'disabled'};
  }catch{
    return {open:false,reason:'unreadable'};
  }
}
