import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';

import type { CartItemRef } from './admission';
import { BYPASS_GUARD_KEY, mode2FacilityKey, waitingRoomStorageKeys } from './keys';
import { OFFERING_CASES, configureWaitingRoom, storeAdmission, stubHost } from './testing/waiting-room-testing';
import { WaitingRoomGuard } from './waiting-room.guard';
import { WaitingRoomService } from './waiting-room.service';

describe.each(OFFERING_CASES)('WaitingRoomGuard for $offering', ({ offering, other, activityType, mode2Type }) => {
  const keys = waitingRoomStorageKeys(offering);
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/checkout' } as RouterStateSnapshot;
  const queuedItem = { collectionId: 'bcparks_1', activityType, activityId: '7', startDate: '2027-07-01' };
  const queuedFacilityKey = `bcparks_1#${activityType}#7`;
  const liveExpiry = () => Date.now() + 600 * 1000;

  let guard: WaitingRoomGuard;
  let signedIn: ReturnType<typeof vi.fn<() => boolean>>;
  let cartItem: ReturnType<typeof vi.fn<() => CartItemRef | undefined>>;
  let showRedirectOverlay: ReturnType<typeof vi.fn<() => () => void>>;
  let hideOverlay: ReturnType<typeof vi.fn<() => void>>;
  let navigate: ReturnType<typeof vi.fn>;
  let redirect: ReturnType<typeof vi.fn<(url: string) => void>>;

  const redirectedUrl = () => new URL(redirect.mock.calls.at(-1)![0]);

  beforeEach(() => {
    sessionStorage.clear();
    signedIn = vi.fn(() => true);
    cartItem = vi.fn<() => CartItemRef | undefined>(() => queuedItem);
    hideOverlay = vi.fn();
    showRedirectOverlay = vi.fn(() => hideOverlay);
    navigate = vi.fn();
    configureWaitingRoom(offering, stubHost({ signedIn, waitingRoomCartItem: cartItem, showRedirectOverlay }), [
      { provide: Router, useValue: { navigate } },
    ]);
    guard = TestBed.inject(WaitingRoomGuard);

    // Assigning window.location.href would navigate the runner away, so the guard routes redirects through redirectTo().
    redirect = vi.fn();
    (guard as unknown as { redirectTo: (url: string) => void }).redirectTo = redirect;
  });

  afterEach(() => sessionStorage.clear());

  it('passes when no cart item needs a queue', () => {
    cartItem.mockReturnValue(undefined);

    expect(guard.canActivate(route, state)).toBe(true);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('passes a queued item with an admission for its facility and date', () => {
    storeAdmission(keys.admission, queuedFacilityKey, queuedItem.startDate, liveExpiry());

    expect(guard.canActivate(route, state)).toBe(true);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('sends a queued item without admission to that facility\'s waiting room', () => {
    expect(guard.canActivate(route, state)).toBe(false);

    expect(redirectedUrl().searchParams.get('collectionId')).toBe('bcparks_1');
    expect(redirectedUrl().searchParams.get('startDate')).toBe('2027-07-01');
  });

  it(`ignores an admission stored under the ${other} key`, () => {
    storeAdmission(waitingRoomStorageKeys(other).admission, queuedFacilityKey, queuedItem.startDate, liveExpiry());

    expect(guard.canActivate(route, state)).toBe(false);
    expect(redirect).toHaveBeenCalled();
  });

  it(`ignores a ${other} site-wide (Mode 2) admission`, () => {
    storeAdmission(keys.admission, mode2FacilityKey(other), '', liveExpiry());

    expect(guard.canActivate(route, state)).toBe(false);
    expect(redirect).toHaveBeenCalled();
  });

  it('passes once after the waiting room found the queue closed', () => {
    sessionStorage.setItem(BYPASS_GUARD_KEY, '1');

    expect(guard.canActivate(route, state)).toBe(true);
    expect(guard.canActivate(route, state)).toBe(false);
  });

  it('unauthenticated: stashes returnUrl and navigates to /login instead of the waiting room', () => {
    signedIn.mockReturnValue(false);

    expect(guard.canActivate(route, state)).toBe(false);
    expect(sessionStorage.getItem('returnUrl')).toBe('/checkout');
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'waiting-room' }, state: { keepReturnUrl: true } });
    expect(redirect).not.toHaveBeenCalled();
    expect(showRedirectOverlay).not.toHaveBeenCalled();
  });

  it('keeps the loading overlay up through the waiting-room redirect', () => {
    guard.canActivate(route, state);

    expect(showRedirectOverlay).toHaveBeenCalled();
    expect(hideOverlay).not.toHaveBeenCalled();
  });

  it('clears the overlay when the page comes back from the back-forward cache', () => {
    guard.canActivate(route, state);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));

    expect(hideOverlay).toHaveBeenCalled();
  });

  describe(`with ${offering} Mode 2 on`, () => {
    const page = { url: '/facility/bcparks_1/x/7' } as RouterStateSnapshot;

    beforeEach(() => {
      TestBed.inject(WaitingRoomService).mode2Active.set(true);
      cartItem.mockReturnValue(undefined);
    });

    it(`passes with a ${offering} Mode 2 admission`, () => {
      storeAdmission(keys.admission, mode2FacilityKey(offering), '', liveExpiry());

      expect(guard.canActivate(route, page)).toBe(true);
      expect(redirect).not.toHaveBeenCalled();
    });

    it(`sends a ${other} Mode 2 admission to the ${offering} queue`, () => {
      storeAdmission(waitingRoomStorageKeys(other).admission, mode2FacilityKey(other), '', liveExpiry());
      storeAdmission(keys.admission, mode2FacilityKey(other), '', liveExpiry());

      expect(guard.canActivate(route, page)).toBe(false);

      expect(redirectedUrl().searchParams.get('collectionId')).toBe('MODE2');
      expect(redirectedUrl().searchParams.get('activityType')).toBe(mode2Type);
      expect(redirectedUrl().searchParams.get('activityId')).toBe('1');
      expect(redirectedUrl().searchParams.get('returnUrl')).toBe(page.url);
      expect(showRedirectOverlay).toHaveBeenCalled();
    });

    it('sends a signed-out user to login first', () => {
      signedIn.mockReturnValue(false);

      expect(guard.canActivate(route, page)).toBe(false);
      expect(sessionStorage.getItem('returnUrl')).toBe(page.url);
      expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'waiting-room' }, state: { keepReturnUrl: true } });
      expect(redirect).not.toHaveBeenCalled();
    });
  });
});
