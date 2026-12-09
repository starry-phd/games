import { formatCountdown, formatDuration, formatNumber } from './format-number';

describe('formatNumber', () => {
  it('shows small numbers whole, rounded down', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(7.9)).toBe('7');
    expect(formatNumber(999.99)).toBe('999');
  });

  it('shortens thousands and up with three significant digits', () => {
    expect(formatNumber(1000)).toBe('1.00K');
    expect(formatNumber(1234)).toBe('1.23K');
    expect(formatNumber(45_678)).toBe('45.6K');
    expect(formatNumber(789_000_000)).toBe('789M');
    expect(formatNumber(2.5e12)).toBe('2.50T');
  });

  it('never rounds up into the next unit', () => {
    expect(formatNumber(999_999)).toBe('999K');
    expect(formatNumber(999_999.9999)).toBe('999K');
  });

  it('continues with letter pairs after trillions', () => {
    expect(formatNumber(1e15)).toBe('1.00aa');
    expect(formatNumber(1e18)).toBe('1.00ab');
    expect(formatNumber(3.2e93)).toBe('3.20ba');
  });

  it('treats invalid and negative values as zero', () => {
    expect(formatNumber(NaN)).toBe('0');
    expect(formatNumber(-5)).toBe('0');
    expect(formatNumber(Infinity)).toBe('0');
  });
});

describe('formatDuration', () => {
  it('picks the largest sensible unit', () => {
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(12 * 60 + 30)).toBe('12m');
    expect(formatDuration(3 * 3600 + 5 * 60)).toBe('3h 05m');
  });
});

describe('formatCountdown', () => {
  it('shows minutes and seconds, rounding up', () => {
    expect(formatCountdown(299_001)).toBe('05:00');
    expect(formatCountdown(61_000)).toBe('01:01');
    expect(formatCountdown(0)).toBe('00:00');
  });
});
