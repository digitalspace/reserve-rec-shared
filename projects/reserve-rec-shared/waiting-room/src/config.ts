import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import type { Offering } from '@digitalspace/reserve-rec-shared';

export interface WaitingRoomConfig {
  offering: Offering;
}

export const WAITING_ROOM_CONFIG = new InjectionToken<WaitingRoomConfig>('WAITING_ROOM_CONFIG');

/** Sets which offering's queue, keys and cookie this app uses. Call once in the app config. */
export function provideWaitingRoom(config: WaitingRoomConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: WAITING_ROOM_CONFIG, useValue: config }]);
}
