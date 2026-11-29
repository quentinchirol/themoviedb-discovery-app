import { describe, expect, it } from 'vitest';
import { formatRoi, ROI_UNIT } from './roi';

describe('formatRoi', () => {
  it.each([
    [69667.36, /^69\s667,36$/],
    [0, /^0,00$/],
    [-0, /^0,00$/],
    [-100, /^[-−]100,00$/],
    [12.345, /^12,3[45]$/],
  ])('formats %s with two decimals and its sign', (roi, expected) => {
    expect(formatRoi(roi)).toMatch(expected);
  });

  it.each([undefined, null, Number.NaN, Number.POSITIVE_INFINITY])(
    'returns null for the unknown value %s',
    (roi) => {
      expect(formatRoi(roi)).toBeNull();
    },
  );

  it('exposes the ROI unit', () => {
    expect(ROI_UNIT).toBe('% ROI');
  });
});
