import { describe, expect, it } from 'vitest';
import { combine, daily, fuse, generate, grade, puzzleNumber, reach, solve, solved, stuck, wait } from '../src/game';
import { finish, fresh, liveStreak } from '../src/store';

describe('rules', () => {
  it('takes − and ÷ biggest-first and only allows whole, positive results', () => {
    expect(combine(3, 10, '−')).toBe(7);
    expect(combine(4, 4, '−')).toBeNull();
    expect(combine(3, 12, '÷')).toBe(4);
    expect(combine(5, 12, '÷')).toBeNull();
    expect(combine(40, 30, '×')).toBeNull(); // over 999
  });
  it('melts every cube that was not fused, and puddles at 0', () => {
    const r = fuse([6, 7, 1, 9], 0, 1, '×')!;
    expect(r.slots).toEqual([null, 42, 0, 8]);
    expect(wait(r.slots).slots).toEqual([null, 41, 0, 7]);
  });
  it('knows when the target is out of reach', () => {
    expect(stuck([null, 5, 0], 9)).toBe(true);
    expect(stuck([null, 12, 0], 9)).toBe(false); // can still melt down to 9
    expect(solved([3, 9], 9)).toBe(true);
  });
});

describe('daily puzzles', () => {
  it('are the same for everyone on the same day and change the next day', () => {
    const a = daily(new Date(2026, 11, 12)), b = daily(new Date(2026, 11, 12)), c = daily(new Date(2026, 11, 13));
    expect(a).toEqual(b);
    expect(a.key).not.toEqual(c.key);
    expect(puzzleNumber(new Date(2026, 11, 10))).toBe(1);
  });
  it('can always be solved in exactly par moves, never fewer', () => {
    for (let i = 0; i < 21; i++) {
      const p = daily(new Date(2026, 11, 10 + i));
      expect(solve(p.cubes, p.target, p.par)?.length).toBe(p.par);
      expect(reach(p.cubes, p.par, true).get(p.target)).toBe(p.par);
    }
  });
  it('usually need the melt: the target is out of reach in par moves without melting', () => {
    let meltOnly = 0;
    for (let i = 0; i < 21; i++) {
      const p = daily(new Date(2026, 11, 10 + i));
      if (p.meltOnly) { meltOnly++; expect(reach(p.cubes, p.par, false).has(p.target)).toBe(false); }
    }
    expect(meltOnly).toBeGreaterThan(17);
  });
  it('replays a solver line through the real move functions', () => {
    const p = generate('test-seed', 5, 3);
    const line = solve(p.cubes, p.target, p.par)!;
    expect(line.at(-1)!.after).toContain(p.target);
  });
});

describe('streaks and grades', () => {
  it('counts consecutive solved days and resets after a reveal', () => {
    let s = fresh();
    s = finish(s, '2026-12-12', '2026-12-11', { moves: [], done: 'solved', count: 3 }, 3);
    s = finish(s, '2026-12-13', '2026-12-12', { moves: [], done: 'solved', count: 4 }, 3);
    expect(s.stats.streak).toBe(2);
    expect(s.stats.dist).toEqual({ par: 1, '+1': 1 });
    expect(liveStreak(s.stats, '2026-12-15', '2026-12-14')).toBe(0);
    s = finish(s, '2026-12-14', '2026-12-13', { moves: [], done: 'revealed' }, 3);
    expect(s.stats.streak).toBe(0);
    expect(grade(3, 3).name).toBe('Frozen solid');
  });
});
