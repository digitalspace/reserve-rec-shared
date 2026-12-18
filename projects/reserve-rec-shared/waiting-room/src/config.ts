import { EnvironmentProviders, InjectionToken, Type, makeEnvironmentProviders } from '@angular/core';
import type { Offering } from '@digitalspace/reserve-rec-shared';
import { WAITING_ROOM_HOST, type WaitingRoomHost } from './host';

export interface WaitingRoomConfig {
  offering: Offering;
  host: Type<WaitingRoomHost>;
}

export const WAITING_ROOM_CONFIG = new InjectionToken<WaitingRoomConfig>('WAITING_ROOM_CONFIG');

/** Sets which offering's queue, keys and cookie this app uses, and the app's host class. Call once in the app config. */
export function provideWaitingRoom(config: WaitingRoomConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: WAITING_ROOM_CONFIG, useValue: config },
    { provide: WAITING_ROOM_HOST, useClass: config.host },
  ]);
}
