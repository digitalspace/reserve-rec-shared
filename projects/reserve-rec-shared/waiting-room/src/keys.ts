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

/** sessionStorage flag that lets the guard pass once after the waiting room found its queue closed. */
export const BYPASS_GUARD_KEY = 'wr_bypass_guard';

export interface Mode2JoinParams {
  collectionId: string;
  activityType: string;
  activityId: number;
  startDate: string;
}

/** Join params for an offering's Mode 2 queue. The API ignores the date; it is the visitor's local one. */
export function mode2JoinParams(offering: Offering, now = new Date()): Mode2JoinParams {
  const [collectionId, activityType, activityId] = mode2FacilityKey(offering).split('#');
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    collectionId,
    activityType,
    activityId: Number(activityId),
    startDate: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
  };
}
