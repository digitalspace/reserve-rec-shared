import { Injectable, Injector, inject, signal } from '@angular/core';
import { lastValueFrom } from 'rxjs';
import { queueIdOf, type AdmissionContext } from './admission';
import { WAITING_ROOM_CONFIG } from './config';
import { WAITING_ROOM_HOST, type WaitingRoomHost } from './host';
import { mode2FacilityKey, mode2JoinParams, waitingRoomStorageKeys } from './keys';
import { ServerTimeService } from './server-time.service';

const LOOP_CLAIMS = 3;
const LOOP_WINDOW_MS = 60 * 1000;

interface Mode2Status {
  data?: { active?: unknown };
}

@Injectable({ providedIn: 'root' })
export class WaitingRoomService {
  /** True when this offering's Mode 2 (site-wide) queue is on. */
  public mode2Active = signal<boolean>(false);

  private offering = inject(WAITING_ROOM_CONFIG).offering;
  private keys = waitingRoomStorageKeys(this.offering);
  private mode2Key = mode2FacilityKey(this.offering);
  private serverTime = inject(ServerTimeService);
  // Looked up on use: an app's host may inject its CartService, which injects this service.
  private injector = inject(Injector);

  private get host(): WaitingRoomHost {
    return this.injector.get(WAITING_ROOM_HOST);
  }

  /** Called once at app startup to hydrate the mode2Active signal. */
  async loadMode2Status(): Promise<void> {
    try {
      const res = await lastValueFrom(this.host.get('waiting-room/mode2/status', { offering: this.offering }));
      this.mode2Active.set((res as Mode2Status | null)?.data?.active === true);
    } catch {
      // Fail open: the API still holds bookings that lack an admission.
      this.mode2Active.set(false);
    }
  }

  getAdmission(): AdmissionContext | null {
    try {
      const stored = sessionStorage.getItem(this.keys.admission);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  hasValidAdmission(facilityKey: string, dateKey: string): boolean {
    const admission = this.getAdmission();
    if (!admission) return false;
    const matches = admission.facilityKey === this.mode2Key ||
      (admission.facilityKey === facilityKey && admission.dateKey === dateKey);
    if (!matches) return false;
    // Repeated claims mean this check is looping; the booking API still verifies the admission cookie.
    return !this.isExpired(admission) || this.recentClaimCount() >= LOOP_CLAIMS;
  }

  /** Seconds until expiry. tokenExpiry is in server seconds, so count on server time, not the device clock. */
  secondsLeft(admission: Pick<AdmissionContext, 'tokenExpiry'>): number {
    return admission.tokenExpiry - Math.floor(this.serverTime.now().toMillis() / 1000);
  }

  isExpired(admission: Pick<AdmissionContext, 'tokenExpiry'>): boolean {
    return this.secondsLeft(admission) <= 0;
  }

  // Claim times are device ms, written by waitingroom.js after each successful claim.
  private recentClaimCount(): number {
    try {
      const claims: unknown = JSON.parse(sessionStorage.getItem(this.keys.claims) || '[]');
      const now = Date.now();
      return Array.isArray(claims)
        ? claims.filter(t => typeof t === 'number' && now - t < LOOP_WINDOW_MS).length
        : 0;
    } catch {
      return 0;
    }
  }

  clearAdmission(): void {
    sessionStorage.removeItem(this.keys.admission);
  }

  async sendHeartbeat(): Promise<void> {
    const sent = this.getAdmission();
    if (!sent) return;
    const queueId = queueIdOf(sent);
    try {
      const res = await lastValueFrom(this.host.post('waiting-room/heartbeat', { queueId }));
      // Unlike most endpoints, the heartbeat returns its fields without a data wrapper.
      const tokenExpiry = (res as Partial<AdmissionContext> | null)?.tokenExpiry;
      // Read again: the admission may have been cleared or replaced while the request ran.
      const admission = this.getAdmission();
      if (tokenExpiry && admission && queueIdOf(admission) === queueId) {
        sessionStorage.setItem(this.keys.admission, JSON.stringify({ ...admission, tokenExpiry }));
      }
    } catch (err) {
      console.warn('Waiting room heartbeat failed:', err);
    }
  }

  /** The waiting room URL for this offering's Mode 2 queue. */
  buildMode2WaitingRoomUrl(returnUrl: string): string {
    const p = mode2JoinParams(this.offering);
    return this.buildWaitingRoomUrl(p.collectionId, p.activityType, String(p.activityId), p.startDate, returnUrl);
  }

  buildWaitingRoomUrl(collectionId: string, activityType: string, activityId: string, startDate: string, returnUrl: string, facilityName?: string): string {
    const p: Record<string, string> = { collectionId, activityType, activityId, startDate, returnUrl };
    if (facilityName) p['facilityName'] = facilityName;
    // Resolve against <base href> so this works at / and path-mounted (/dayuse/).
    return new URL(`waitingroom.html?${new URLSearchParams(p).toString()}`, document.baseURI).toString();
  }
}
