// Thaw: the rules, the solver and the daily puzzle generator. No DOM in here.
//
// A tray holds numbered ice cubes. A move either fuses two cubes with + − × ÷ (the new cube lands
// in the second cube's slot, freshly frozen) or waits. After every move, each cube that was not
// fused loses 1. A cube that reaches 0 is a puddle. Make any cube equal the target.

export type Op = '+' | '−' | '×' | '÷';
export const OPS: Op[] = ['+', '−', '×', '÷'];
export const MAX = 999;

/** Order does not matter: − and ÷ always take the larger number first. Null if not allowed. */
export function combine(a: number, b: number, op: Op): number | null {
  const hi = Math.max(a, b), lo = Math.min(a, b);
  let r: number;
  if (op === '+') r = a + b;
  else if (op === '×') r = a * b;
  else if (op === '−') { if (hi === lo) return null; r = hi - lo; }
  else { if (lo <= 0 || hi % lo !== 0) return null; r = hi / lo; }
  return r > MAX ? null : r;
}

/** A slot holds a cube value, 0 for a puddle, or null when its cube was fused away. */
export type Slots = (number | null)[];
export type MoveRec =
  | { kind: 'fuse'; i: number; j: number; op: Op; a: number; b: number; r: number }
  | { kind: 'wait' };

const melt = (v: number | null) => (v === null || v === 0 ? v : v - 1);

export function fuse(slots: Slots, i: number, j: number, op: Op): { slots: Slots; move: MoveRec } | null {
  const a = slots[i], b = slots[j];
  if (i === j || !a || !b) return null;
  const r = combine(a, b, op);
  if (r === null) return null;
  const next = slots.map((v, k) => (k === j ? r : k === i ? null : melt(v)));
  return { slots: next, move: { kind: 'fuse', i, j, op, a, b, r } };
}

export const wait = (slots: Slots): { slots: Slots; move: MoveRec } => ({ slots: slots.map(melt), move: { kind: 'wait' } });
export const live = (slots: Slots) => slots.filter((v): v is number => !!v);
export const solved = (slots: Slots, target: number) => slots.some((v) => v === target);
/** True when no sequence of moves can reach the target any more. */
export function stuck(slots: Slots, target: number): boolean {
  const l = live(slots);
  return !solved(slots, target) && (l.length === 0 || (l.length === 1 && l[0] < target));
}

// ---------- solver (works on sorted multisets; slots do not matter to the maths) ----------

type Ms = number[];
const key = (s: Ms) => s.join(',');

export interface Step { text: string; after: Ms }

function successors(s: Ms, melting: boolean): { next: Ms; text: string }[] {
  const out: { next: Ms; text: string }[] = [];
  for (let i = 0; i < s.length; i++)
    for (let j = i + 1; j < s.length; j++)
      for (const op of OPS) {
        const r = combine(s[i], s[j], op);
        if (r === null) continue;
        const rest: number[] = [];
        for (let k = 0; k < s.length; k++) if (k !== i && k !== j) { const v = melting ? s[k] - 1 : s[k]; if (v > 0) rest.push(v); }
        rest.push(r);
        rest.sort((x, y) => x - y);
        const hi = Math.max(s[i], s[j]), lo = Math.min(s[i], s[j]);
        out.push({ next: rest, text: op === '−' || op === '÷' ? `${hi} ${op} ${lo} = ${r}` : `${s[i]} ${op} ${s[j]} = ${r}` });
      }
  if (melting) out.push({ next: s.map((v) => v - 1).filter((v) => v > 0), text: 'Wait' });
  return out;
}

/** Fewest moves needed to make each value appear, searching up to `depth` moves. */
export function reach(start: number[], depth: number, melting: boolean): Map<number, number> {
  const best = new Map<number, number>();
  let frontier = new Map<string, Ms>([[key([...start].sort((a, b) => a - b)), [...start].sort((a, b) => a - b)]]);
  for (const v of start) best.set(v, 0);
  for (let d = 1; d <= depth; d++) {
    const nf = new Map<string, Ms>();
    for (const s of frontier.values())
      for (const { next } of successors(s, melting)) {
        const k = key(next);
        if (nf.has(k)) continue;
        nf.set(k, next);
        for (const v of next) if (!best.has(v)) best.set(v, d);
      }
    frontier = nf;
  }
  return best;
}

/** One shortest line of moves to the target, or null if none within `depth`. */
export function solve(start: number[], target: number, depth: number): Step[] | null {
  for (let d = 0; d <= depth; d++) {
    const seen = new Set<string>();
    const go = (s: Ms, left: number, path: Step[]): Step[] | null => {
      if (s.includes(target)) return path;
      if (left === 0) return null;
      const k = left + '|' + key(s);
      if (seen.has(k)) return null;
      seen.add(k);
      for (const m of successors(s, true)) {
        const found = go(m.next, left - 1, [...path, { text: m.text, after: m.next }]);
        if (found) return found;
      }
      return null;
    };
    const r = go([...start].sort((a, b) => a - b), d, []);
    if (r) return r;
  }
  return null;
}

// ---------- daily puzzles ----------

export function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Puzzle { cubes: number[]; target: number; par: number; meltOnly: boolean }

/** Tray size and par rise through the week, like a newspaper crossword. Index = Date.getDay(). */
export const WEEK: { n: number; par: number }[] = [
  { n: 5, par: 4 }, // Sun
  { n: 4, par: 2 }, // Mon
  { n: 4, par: 3 }, // Tue
  { n: 5, par: 3 }, // Wed
  { n: 5, par: 3 }, // Thu
  { n: 6, par: 3 }, // Fri
  { n: 5, par: 4 }, // Sat
];

/**
 * Deterministic puzzle for a seed. The target needs exactly `par` moves when cubes melt, and is
 * preferably impossible in `par` moves without melting, so the melt is part of every answer.
 */
export function generate(seed: string, n: number, par: number): Puzzle {
  const rand = rng(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  let fallback: Puzzle | null = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const cubes = Array.from({ length: n - 1 }, () => 2 + Math.floor(rand() * 8));
    cubes.push(pick([10, 11, 12, 15, 20, 25]));
    const withMelt = reach(cubes, par, true);
    const noMelt = reach(cubes, par, false);
    const ok = [...withMelt].filter(([v, d]) => d === par && v >= 12 && v <= 99).map(([v]) => v).sort((a, b) => a - b);
    const meltOnly = ok.filter((v) => !noMelt.has(v));
    if (meltOnly.length) return { cubes, target: pick(meltOnly), par, meltOnly: true };
    if (!fallback && ok.length) fallback = { cubes, target: pick(ok), par, meltOnly: false };
  }
  if (fallback) return fallback;
  return { cubes: [3, 4, 5, 25], target: 24, par: 2, meltOnly: true }; // never reached in tests
}

export const EPOCH = new Date(2026, 11, 10); // puzzle #1 = Dec 10, 2026, local time

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function puzzleNumber(d: Date) {
  const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const b = Date.UTC(EPOCH.getFullYear(), EPOCH.getMonth(), EPOCH.getDate());
  return Math.round((a - b) / 86400000) + 1;
}

export function daily(d: Date): Puzzle & { number: number; key: string } {
  const w = WEEK[d.getDay()];
  return { ...generate('thaw-' + dayKey(d), w.n, w.par), number: puzzleNumber(d), key: dayKey(d) };
}

/** Rating against par, coldest is best. */
export function grade(moves: number, par: number) {
  const over = moves - par;
  if (over < 0) return { name: 'Colder than par', icon: '🧊' };
  if (over === 0) return { name: 'Frozen solid', icon: '🧊' };
  if (over === 1) return { name: 'Chilled', icon: '❄️' };
  if (over <= 3) return { name: 'Slushy', icon: '💧' };
  return { name: 'Puddle', icon: '🌊' };
}
