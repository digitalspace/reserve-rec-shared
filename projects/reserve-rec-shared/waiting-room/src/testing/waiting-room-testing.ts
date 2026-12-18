import { TestBed } from '@angular/core/testing';
import type { Offering } from '@digitalspace/reserve-rec-shared';
import { of } from 'rxjs';
import { provideWaitingRoom } from '../config';
import { WAITING_ROOM_HOST, type WaitingRoomHost } from '../host';

/** Each offering with the activity type of its facilities and the activity type of its Mode 2 queue. */
export const OFFERING_CASES = [
  { offering: 'dayuse', other: 'backcountry', activityType: 'dayuse', mode2Type: 'global' },
  { offering: 'backcountry', other: 'dayuse', activityType: 'backcountryCamp', mode2Type: 'backcountry' },
] as const;

export function stubHost(overrides: Partial<WaitingRoomHost> = {}): WaitingRoomHost {
  return {
    get: () => of({}),
    post: () => of({}),
    signedIn: () => true,
    waitingRoomCartItem: () => undefined,
    cognitoClientId: () => undefined,
    showRedirectOverlay: () => () => undefined,
    ...overrides,
  };
}

class UnusedHost {}

/** Sets up TestBed as an app would with provideWaitingRoom, with a stub host. */
export function configureWaitingRoom(offering: Offering, host = stubHost(), providers: unknown[] = []): WaitingRoomHost {
  TestBed.configureTestingModule({
    providers: [
      provideWaitingRoom({ offering, host: UnusedHost as never }),
      { provide: WAITING_ROOM_HOST, useValue: host },
      ...(providers as never[]),
    ],
  });
  return host;
}

/** Stores an admission the way waitingroom.js does after a claim. */
export function storeAdmission(key: string, facilityKey: string, dateKey: string, tokenExpiryMs: number): void {
  sessionStorage.setItem(key, JSON.stringify({
    facilityKey, dateKey, tokenExpiry: Math.floor(tokenExpiryMs / 1000), admittedAt: 0,
  }));
}
