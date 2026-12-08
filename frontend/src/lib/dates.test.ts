import { describe, expect, it } from 'vitest';
import { addDays, dueDateKey, dueTime, formatDue, monthMatrix, startOfWeek, toDateKey } from './dates';

describe('dates', () => {
  it('toDateKey používá lokální datum', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  it('startOfWeek vrací pondělí', () => {
    expect(toDateKey(startOfWeek(new Date(2026, 4, 10)))).toBe('2026-05-04'); // neděle → pondělí před ní
    expect(toDateKey(startOfWeek(new Date(2026, 4, 4)))).toBe('2026-05-04');
  });
  it('addDays přechází přes hranici měsíce', () => {
    expect(toDateKey(addDays(new Date(2026, 0, 31), 1))).toBe('2026-02-01');
  });
  it('rozdělí termín na datum a čas', () => {
    expect(dueDateKey('2026-05-01T10:30')).toBe('2026-05-01');
    expect(dueTime('2026-05-01T10:30')).toBe('10:30');
    expect(dueTime('2026-05-01')).toBe('');
  });
  it('formatDue', () => {
    expect(formatDue('2026-05-01', true)).toBe('1. 5. 2026');
    expect(formatDue('2026-05-01T09:05', false)).toBe('1. 5. 2026 09:05');
    expect(formatDue(null, false)).toBe('');
  });
  it('monthMatrix má 42 dní a začíná pondělím', () => {
    const m = monthMatrix(2026, 4);
    expect(m).toHaveLength(42);
    expect(m[0].getDay()).toBe(1);
  });
});
