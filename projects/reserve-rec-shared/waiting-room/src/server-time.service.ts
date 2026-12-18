import { Injectable, Injector, inject } from '@angular/core';
import { DateTime } from 'luxon';
import { amplifyKeyPrefix, clockDriftMs } from './amplify-session';
import { WAITING_ROOM_HOST } from './host';

/**
 * Server time for gating the booking window. Every API response carries
 * `serverTime`; the offset from the device clock is kept so time keeps
 * running between calls.
 */
@Injectable({ providedIn: 'root' })
export class ServerTimeService {
  // The host is looked up on use: the app's host injects its ApiService, which injects this service.
  private injector = inject(Injector);
  private offsetMs: number | null = null;

  // A body without a usable serverTime (older API, non-JSON) leaves the offset alone.
  public record(body: unknown): void {
    const serverTime = (body as { serverTime?: unknown } | null | undefined)?.serverTime;
    if (typeof serverTime !== 'number' || !isFinite(serverTime)) {
      return;
    }
    this.offsetMs = serverTime - Date.now();
  }

  /** Server time; until a response arrives, the device clock corrected by Amplify's stored drift. */
  public now(): DateTime {
    return DateTime.fromMillis(Date.now() + (this.offsetMs ?? this.storedDriftMs() ?? 0));
  }

  private storedDriftMs(): number | null {
    const clientId = this.injector.get(WAITING_ROOM_HOST, null)?.cognitoClientId();
    return clockDriftMs(amplifyKeyPrefix(clientId));
  }
}
