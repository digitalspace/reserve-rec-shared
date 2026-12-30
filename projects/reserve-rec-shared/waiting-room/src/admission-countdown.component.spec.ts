import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { AdmissionCountdownComponent } from './admission-countdown.component';
import { waitingRoomStorageKeys } from './keys';
import { ServerTimeService } from './server-time.service';
import { OFFERING_CASES, configureWaitingRoom, storeAdmission, stubHost } from './testing/waiting-room-testing';
import { WaitingRoomService } from './waiting-room.service';

describe.each(OFFERING_CASES)('AdmissionCountdownComponent for $offering', ({ offering, activityType }) => {
  const deviceNow = Date.UTC(2026, 11, 17, 18, 0, 0);
  const serverNow = deviceNow - 15 * 60 * 1000;
  const renewedExpiry = Math.floor((serverNow + 20 * 60 * 1000) / 1000);
  const keys = waitingRoomStorageKeys(offering);
  let waitingRoomService: WaitingRoomService;
  let component: AdmissionCountdownComponent;

  const store = (tokenExpiryMs: number) => storeAdmission(keys.admission, `c1#${activityType}#a1`, '2026-12-17', tokenExpiryMs);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(deviceNow);
    sessionStorage.clear();
    configureWaitingRoom(offering, stubHost({ post: () => of({ tokenExpiry: renewedExpiry, maxExpiryTime: renewedExpiry }) }));
    TestBed.inject(ServerTimeService).record({ serverTime: serverNow });
    waitingRoomService = TestBed.inject(WaitingRoomService);
    component = TestBed.runInInjectionContext(() => new AdmissionCountdownComponent());
  });

  afterEach(() => {
    component.ngOnDestroy();
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('shows nothing, as the cart timer is the only checkout timer', () => {
    store(serverNow + 10 * 60 * 1000);
    const fixture = TestBed.createComponent(AdmissionCountdownComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toBe('');
    fixture.destroy();
  });

  it('keeps an admission that is live on server time when the device clock runs fast', () => {
    store(serverNow + 10 * 60 * 1000);

    component.ngOnInit();
    vi.advanceTimersByTime(1000);

    expect(waitingRoomService.getAdmission()).not.toBeNull();
  });

  it('clears the admission once it expires on server time', () => {
    store(serverNow + 5 * 1000);

    component.ngOnInit();
    vi.advanceTimersByTime(6000);

    expect(waitingRoomService.getAdmission()).toBeNull();
  });

  it('renews the admission with the heartbeat every five minutes', async () => {
    store(serverNow + 10 * 60 * 1000);

    component.ngOnInit();
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

    expect(waitingRoomService.getAdmission()?.tokenExpiry).toBe(renewedExpiry);
  });
});
