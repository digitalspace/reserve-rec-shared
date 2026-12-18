import { admissionCovers, type AdmissionContext } from './admission';

describe('admissionCovers', () => {
  const item = { collectionId: 'c1', activityType: 'backcountryCamp', activityId: 'a1', startDate: '2027-07-01' };
  const admission: AdmissionContext = { facilityKey: 'c1#backcountryCamp#a1', dateKey: '2027-07-01', tokenExpiry: 0, admittedAt: 0 };

  it('covers the item of its facility and date', () => {
    expect(admissionCovers(admission, item)).toBe(true);
  });

  it('does not cover the same facility on another date', () => {
    expect(admissionCovers(admission, { ...item, startDate: '2027-07-02' })).toBe(false);
  });

  it('does not cover another facility', () => {
    expect(admissionCovers(admission, { ...item, activityId: 'a2' })).toBe(false);
  });

  it('covers nothing without an admission', () => {
    expect(admissionCovers(null, item)).toBe(false);
  });
});
