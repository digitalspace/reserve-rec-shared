import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';
import { facilityKeyOf } from './admission';
import { WAITING_ROOM_CONFIG } from './config';
import { WAITING_ROOM_HOST } from './host';
import { BYPASS_GUARD_KEY, mode2FacilityKey } from './keys';
import { WaitingRoomService } from './waiting-room.service';

@Injectable({ providedIn: 'root' })
export class WaitingRoomGuard implements CanActivate {
  private host = inject(WAITING_ROOM_HOST);
  private mode2Key = mode2FacilityKey(inject(WAITING_ROOM_CONFIG).offering);
  private router = inject(Router);
  private waitingRoomService = inject(WaitingRoomService);

  canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    // --- Mode 2 (this offering's site-wide gate) ---
    if (this.waitingRoomService.mode2Active()) {
      if (this.waitingRoomService.hasValidAdmission(this.mode2Key, '') || this.consumeBypass()) {
        return true;
      }
      if (!this.isAuthenticatedOrRedirected(state)) {
        return false;
      }
      this.goToWaitingRoom(this.waitingRoomService.buildMode2WaitingRoomUrl(state.url));
      return false;
    }

    // --- Mode 1 (per-facility gate) ---
    const item = this.host.waitingRoomCartItem();
    if (!item) {
      return true;
    }
    if (this.waitingRoomService.hasValidAdmission(facilityKeyOf(item), item.startDate) || this.consumeBypass()) {
      return true;
    }
    if (!this.isAuthenticatedOrRedirected(state)) {
      return false;
    }
    this.goToWaitingRoom(this.waitingRoomService.buildWaitingRoomUrl(
      item.collectionId, item.activityType, item.activityId, item.startDate, '/checkout'
    ));
    return false;
  }

  private consumeBypass(): boolean {
    if (sessionStorage.getItem(BYPASS_GUARD_KEY) !== '1') return false;
    sessionStorage.removeItem(BYPASS_GUARD_KEY);
    return true;
  }

  // The full page load takes a moment; keep the overlay up so the page being left (often the
  // signed-in login page) doesn't show through. A page restored from the back-forward cache clears it.
  private goToWaitingRoom(url: string): void {
    const hideOverlay = this.host.showRedirectOverlay();
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) hideOverlay();
    }, { once: true });
    this.redirectTo(url);
  }

  private redirectTo(url: string): void {
    window.location.href = url;
  }

  /**
   * Ensures a user is signed in. Returns true when authenticated. When not,
   * stashes the return URL, routes to login with a waiting-room reason, and
   * returns false so the caller can abort.
   */
  private isAuthenticatedOrRedirected(state: RouterStateSnapshot): boolean {
    if (this.host.signedIn()) {
      return true;
    }
    sessionStorage.setItem('returnUrl', state.url);
    this.router.navigate(['/login'], { queryParams: { reason: 'waiting-room' }, state: { keepReturnUrl: true } });
    return false;
  }
}
