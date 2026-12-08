import 'server-only';
import {NextResponse} from 'next/server';
import {one} from '@/lib/db';

/**
 * The global kill switches, for the web tier's routes that post or spend model
 * money without going through the worker pipeline.
 *
 * Same row, same queries as the worker (`select publishing_enabled from
 * settings where id = true`, likewise `generation_enabled`) and as
 * `/master/system`; there is no second flag. Fails closed: a missing row, a
 * false value, or any error reading it all refuse.
 */
export type SwitchGate=
  |{open:true}
  |{open:false;reason:'disabled'|'unreadable'};

async function gate(column:'publishing_enabled'|'generation_enabled'):Promise<SwitchGate>{
  try{
    const row=await one<Record<string,boolean>>(
      `select ${column} from settings where id = true`
    );
    return row?.[column]===true
      ?{open:true}
      :{open:false,reason:'disabled'};
  }catch{
    return {open:false,reason:'unreadable'};
  }
}

export const publishingGate=():Promise<SwitchGate>=>gate('publishing_enabled');
export const generationGate=():Promise<SwitchGate>=>gate('generation_enabled');

/** The refusal a closed gate answers with, or null when the gate is open. */
export function refusalFor(
  g:SwitchGate,
  disabledCode:'PUBLISHING_DISABLED'|'GENERATION_DISABLED',
  unreadableCode:'PUBLISHING_STATE_UNAVAILABLE'|'GENERATION_STATE_UNAVAILABLE'
):NextResponse|null{
  if(g.open) return null;
  return g.reason==='disabled'
    ?NextResponse.json({error:disabledCode,provider_mutation_occurred:false},{status:409})
    :NextResponse.json({error:unreadableCode,provider_mutation_occurred:false},{status:503});
}

/** Call after authentication and before anything that posts. */
export async function publishingRefusal():Promise<NextResponse|null>{
  return refusalFor(await publishingGate(),'PUBLISHING_DISABLED','PUBLISHING_STATE_UNAVAILABLE');
}

/** Call after authentication and before any model call or job claim. */
export async function generationRefusal():Promise<NextResponse|null>{
  return refusalFor(await generationGate(),'GENERATION_DISABLED','GENERATION_STATE_UNAVAILABLE');
}
