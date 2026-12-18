import type { Offering } from '@digitalspace/reserve-rec-shared';

export interface WaitingRoomStorageKeys {
  admission: string;
  claims: string;
}

/**
 * sessionStorage keys for an offering's admission. Day use keeps the unsuffixed
 * names, so admissions stored before the split still read.
 */
export function waitingRoomStorageKeys(offering: Offering): WaitingRoomStorageKeys {
  const suffix = offering === 'dayuse' ? '' : `_${offering}`;
  return { admission: `wr_admission${suffix}`, claims: `wr_claims${suffix}` };
}

/** The facility key of an offering's Mode 2 queue, as the API names it. */
export function mode2FacilityKey(offering: Offering): string {
  return `MODE2#${offering === 'dayuse' ? 'global' : offering}#1`;
}
