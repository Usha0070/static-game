import { expect, it } from 'vitest';
import { cleanProgress, fmtTime } from '../src/core/progress.js';

it('keeps well-formed progress', () => {
  const p = cleanProgress({ eps: { 2: { done: true, best: 612.4, tapes: [0, 2, 2] } } });
  expect(p.eps[2]).toEqual({ done: true, best: 612, tapes: [0, 2] });
});

it('drops tampered or broken entries', () => {
  for (const raw of [null, 'x', { eps: 'x' }, { eps: { 1: 5 } }]) expect(cleanProgress(raw).eps).toEqual({});
  const p = cleanProgress({ eps: { 1: { done: 'yes', best: -3, tapes: [7, 'a', 1.5, 1] }, 99: { done: true } } });
  expect(p.eps).toEqual({ 1: { done: true, best: null, tapes: [1] } });
});

it('formats times as m:ss', () => {
  expect(fmtTime(0)).toBe('0:00');
  expect(fmtTime(605)).toBe('10:05');
});
