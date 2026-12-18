import { mode2FacilityKey, waitingRoomStorageKeys } from './keys';

describe('waitingRoomStorageKeys', () => {
  it('keeps the unsuffixed keys for day use', () => {
    expect(waitingRoomStorageKeys('dayuse')).toEqual({ admission: 'wr_admission', claims: 'wr_claims' });
  });

  it('suffixes the keys with any other offering', () => {
    expect(waitingRoomStorageKeys('backcountry')).toEqual({
      admission: 'wr_admission_backcountry',
      claims: 'wr_claims_backcountry',
    });
  });
});

describe('mode2FacilityKey', () => {
  it('names the day-use queue global', () => {
    expect(mode2FacilityKey('dayuse')).toBe('MODE2#global#1');
  });

  it('names other queues after the offering', () => {
    expect(mode2FacilityKey('backcountry')).toBe('MODE2#backcountry#1');
  });
});
