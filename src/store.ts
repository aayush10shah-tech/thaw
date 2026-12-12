// Everything the game remembers lives in this browser's localStorage. Nothing is sent anywhere.
import type { MoveRec } from './game';

export interface DayRec { moves: MoveRec[]; done?: 'solved' | 'revealed'; count?: number }
export interface Stats { played: number; solved: number; streak: number; best: number; lastSolved?: string; dist: Record<string, number> }
export interface Saved { days: Record<string, DayRec>; stats: Stats; seenHelp: boolean }

const KEY = 'thaw:v1';
export const fresh = (): Saved => ({ days: {}, stats: { played: 0, solved: 0, streak: 0, best: 0, dist: {} }, seenHelp: false });

export function load(): Saved {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return fresh(); }
}
export function save(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }

/** Bucket for the results histogram: moves over par. */
export const bucket = (over: number) => (over <= 0 ? 'par' : over >= 4 ? '+4' : '+' + over);

/** Record a finished daily. `yesterday` is the key of the day before `key`. */
export function finish(s: Saved, key: string, yesterday: string, rec: DayRec, par: number): Saved {
  if (s.days[key]?.done) return s;
  const st = { ...s.stats, dist: { ...s.stats.dist } };
  st.played++;
  if (rec.done === 'solved') {
    st.solved++;
    st.streak = st.lastSolved === yesterday ? st.streak + 1 : 1;
    st.best = Math.max(st.best, st.streak);
    st.lastSolved = key;
    const b = bucket((rec.count ?? 0) - par);
    st.dist[b] = (st.dist[b] ?? 0) + 1;
  } else st.streak = 0;
  return { ...s, stats: st, days: { ...s.days, [key]: rec } };
}

/** The streak shown today: it lapses if neither today nor yesterday was solved. */
export const liveStreak = (st: Stats, today: string, yesterday: string) => (st.lastSolved === today || st.lastSolved === yesterday ? st.streak : 0);
