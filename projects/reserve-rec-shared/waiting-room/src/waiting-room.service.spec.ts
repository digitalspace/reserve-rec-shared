import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { mode2FacilityKey, waitingRoomStorageKeys } from './keys';
import { ServerTimeService } from './server-time.service';
import { OFFERING_CASES, configureWaitingRoom, storeAdmission, stubHost } from './testing/waiting-room-testing';
import { WaitingRoomService } from './waiting-room.service';

describe.each(OFFERING_CASES)('WaitingRoomService for $offering', ({ offering, other, activityType, mode2Type }) => {
  const deviceNow = Date.UTC(2026, 11, 17, 18, 0, 0);
  const FIFTEEN_MIN = 15 * 60 * 1000;
  const FACILITY = `c1#${activityType}#a1`;
  const DATE = '2026-12-17';
  const keys = waitingRoomStorageKeys(offering);
  const MODE2 = mode2FacilityKey(offering);
  const get = vi.fn(() => of({ data: { active: true } }));
  let service: WaitingRoomService;
  let serverTime: ServerTimeService;

  const store = (tokenExpiryMs: number, facilityKey = FACILITY) => storeAdmission(keys.admission, facilityKey, DATE, tokenExpiryMs);
  const storeClaims = (...agesMs: number[]) =>
    sessionStorage.setItem(keys.claims, JSON.stringify(agesMs.map(age => deviceNow - age)));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(deviceNow);
    sessionStorage.clear();
    get.mockClear();
    configureWaitingRoom(offering, stubHost({ get }));
    service = TestBed.inject(WaitingRoomService);
    serverTime = TestBed.inject(ServerTimeService);
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  describe('hasValidAdmission', () => {
    it('accepts an admission that is live on server time when the device clock runs 15 minutes fast', () => {
      serverTime.record({ serverTime: deviceNow - FIFTEEN_MIN });
      store(deviceNow - FIFTEEN_MIN + 10 * 60 * 1000);

      expect(service.hasValidAdmission(FACILITY, DATE)).toBe(true);
    });

    it('rejects an expired admission when the device clock is correct', () => {
      serverTime.record({ serverTime: deviceNow });
      store(deviceNow - 60 * 1000);

      expect(service.hasValidAdmission(FACILITY, DATE)).toBe(false);
    });

    it('applies the server-time check to the Mode 2 admission too', () => {
      serverTime.record({ serverTime: deviceNow - FIFTEEN_MIN });
      store(deviceNow - FIFTEEN_MIN + 10 * 60 * 1000, MODE2);

      expect(service.hasValidAdmission(MODE2, '')).toBe(true);
    });

    it('accepts an expired-looking admission after 3 claims in the last minute', () => {
      store(deviceNow - 60 * 1000);
      storeClaims(40 * 1000, 20 * 1000, 0);

      expect(service.hasValidAdmission(FACILITY, DATE)).toBe(true);
    });

    it('rejects an expired-looking admission after only 2 claims in the last minute', () => {
      store(deviceNow - 60 * 1000);
      storeClaims(20 * 1000, 0);

      expect(service.hasValidAdmission(FACILITY, DATE)).toBe(false);
    });

    it('ignores claims older than a minute', () => {
      store(deviceNow - 60 * 1000);
      storeClaims(61 * 1000, 20 * 1000, 0);

      expect(service.hasValidAdmission(FACILITY, DATE)).toBe(false);
    });

    it('does not let repeated claims admit a different facility', () => {
      store(deviceNow - 60 * 1000);
      storeClaims(40 * 1000, 20 * 1000, 0);

      expect(service.hasValidAdmission(`c2#${activityType}#a1`, DATE)).toBe(false);
    });

    it(`does not count a live ${other} admission`, () => {
      storeAdmission(waitingRoomStorageKeys(other).admission, FACILITY, DATE, deviceNow + 10 * 60 * 1000);

      expect(service.hasValidAdmission(FACILITY, DATE)).toBe(false);
    });

    it(`does not count a ${other} Mode 2 admission`, () => {
      store(deviceNow + 10 * 60 * 1000, mode2FacilityKey(other));

      expect(service.hasValidAdmission(MODE2, '')).toBe(false);
    });
  });

  it(`asks the API for the ${offering} Mode 2 status`, async () => {
    await service.loadMode2Status();

    expect(get).toHaveBeenCalledWith('waiting-room/mode2/status', { offering });
    expect(service.mode2Active()).toBe(true);
  });

  it(`sends Mode 2 visitors to the ${offering} queue`, () => {
    const url = new URL(service.buildMode2WaitingRoomUrl('/home'));

    expect(url.searchParams.get('collectionId')).toBe('MODE2');
    expect(url.searchParams.get('activityType')).toBe(mode2Type);
    expect(url.searchParams.get('activityId')).toBe('1');
    expect(url.searchParams.get('returnUrl')).toBe('/home');
  });
});
