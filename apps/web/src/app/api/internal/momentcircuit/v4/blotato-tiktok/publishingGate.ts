/**
 * The publishing kill switch for the one route that posts without going through
 * `publishHandler`. The implementation is shared (`@/lib/switchGates`) so that
 * every web route reads the same row the same way.
 */
export {publishingGate} from '@/lib/switchGates';
export type {SwitchGate as PublishingGate} from '@/lib/switchGates';
