import { TestBed } from '@angular/core/testing';

import { WAITING_ROOM_HOST } from './host';
import { ServerTimeService } from './server-time.service';
import { stubHost } from './testing/waiting-room-testing';

describe('ServerTimeService', () => {
  let service: ServerTimeService;

  const deviceNow = Date.UTC(2026, 8, 23, 14, 0, 0);
  const amplifyUser = 'CognitoIdentityServiceProvider.test-client';
  const signIn = () => localStorage.setItem(`${amplifyUser}.LastAuthUser`, 'test-user');
  const storeDrift = (driftMs: number) => localStorage.setItem(`${amplifyUser}.test-user.clockDrift`, String(driftMs));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(deviceNow);
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: WAITING_ROOM_HOST, useValue: stubHost({ cognitoClientId: () => 'test-client' }) }],
    });
    service = TestBed.inject(ServerTimeService);
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('uses the device clock until a response supplies server time', () => {
    expect(service.now().toMillis()).toBe(deviceNow);
  });

  it('corrects for a device clock that runs fast', () => {
    service.record({ serverTime: deviceNow - 5 * 60 * 1000 });

    expect(service.now().toMillis()).toBe(deviceNow - 5 * 60 * 1000);
  });

  it('keeps the offset running as the device clock moves on', () => {
    service.record({ serverTime: deviceNow - 5 * 60 * 1000 });
    vi.advanceTimersByTime(30 * 1000);

    expect(service.now().toMillis()).toBe(deviceNow - 5 * 60 * 1000 + 30 * 1000);
  });

  it('keeps the last offset when a body has no usable serverTime', () => {
    service.record({ serverTime: deviceNow + 60 * 1000 });
    [null, undefined, 'text', {}, { serverTime: '123' }, { serverTime: NaN }].forEach(body => service.record(body));

    expect(service.now().toMillis()).toBe(deviceNow + 60 * 1000);
  });

  describe('before the first response', () => {
    it('applies the clock drift Amplify stored', () => {
      signIn();
      storeDrift(-5 * 60 * 1000);

      expect(service.now().toMillis()).toBe(deviceNow - 5 * 60 * 1000);
    });

    it('picks up a sign-in made after startup', () => {
      service.now();
      signIn();
      storeDrift(90 * 1000);

      expect(service.now().toMillis()).toBe(deviceNow + 90 * 1000);
    });

    it('uses the device clock when the session has no stored drift', () => {
      signIn();

      expect(service.now().toMillis()).toBe(deviceNow);
    });
  });

  it('prefers a response\'s server time to the stored drift', () => {
    signIn();
    storeDrift(-5 * 60 * 1000);
    service.record({ serverTime: deviceNow + 60 * 1000 });

    expect(service.now().toMillis()).toBe(deviceNow + 60 * 1000);
  });
});
