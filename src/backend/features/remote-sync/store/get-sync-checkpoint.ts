import { rewind, SIX_HOURS_IN_MILLISECONDS } from '../../../../apps/main/remote-sync/helpers';

export function getSyncCheckpoint({ updatedAt }: { updatedAt: string }) {
  return rewind(new Date(updatedAt), SIX_HOURS_IN_MILLISECONDS);
}
