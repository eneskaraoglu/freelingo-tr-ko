import { endOfLocalDay, localDateString } from '../dates';

// Tests run with TZ=Europe/Istanbul (UTC+3), see jest/globalSetup.js.
describe('local dates', () => {
  it('runs in the Istanbul time zone', () => {
    expect(new Date('2026-10-18T00:00:00.000Z').getTimezoneOffset()).toBe(-180);
  });

  it('gives the local calendar date, not the UTC one', () => {
    expect(localDateString(new Date('2026-10-18T09:00:00.000Z'))).toBe('2026-10-18');
    // 22:30 UTC is already 01:30 the next day in Istanbul.
    expect(localDateString(new Date('2026-10-18T22:30:00.000Z'))).toBe('2026-10-19');
  });

  it('gives the last millisecond of the local day as an ISO string', () => {
    expect(endOfLocalDay(new Date('2026-10-18T09:00:00.000Z'))).toBe('2026-10-18T20:59:59.999Z');
  });
});
