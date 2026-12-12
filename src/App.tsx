import { useEffect, useMemo, useState } from 'react';
import { combine, daily, dayKey, fuse, generate, grade, OPS, solve, solved, stuck, wait, type MoveRec, type Op, type Puzzle, type Slots } from './game';
import { bucket, finish, liveStreak, load, save, type Saved } from './store';

const URL_TEXT = 'aayush10shah-tech.github.io/thaw';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHARE: Record<Op | 'wait', string> = { '+': '➕', '−': '➖', '×': '✖️', '÷': '➗', wait: '💧' };

interface Frame { slots: Slots; water: number[]; melted: boolean[]; move?: MoveRec }

/** Replay a list of moves from the starting tray. Each frame remembers how wet every well is. */
function replay(cubes: number[], moves: MoveRec[]): Frame[] {
  const frames: Frame[] = [{ slots: [...cubes], water: cubes.map(() => 0), melted: cubes.map(() => false) }];
  for (const m of moves) {
    const prev = frames[frames.length - 1];
    const r = m.kind === 'wait' ? wait(prev.slots) : fuse(prev.slots, m.i, m.j, m.op);
    if (!r) break;
    const melted = prev.slots.map((v, k) => !!v && r.slots[k] === v - 1);
    frames.push({ slots: r.slots, move: m, melted, water: prev.water.map((w, k) => w + (melted[k] ? 1 : 0)) });
  }
  return frames;
}

const yesterdayOf = (d: Date) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));

function untilMidnight(now: Date) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const s = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

function moveText(m: MoveRec) {
  if (m.kind === 'wait') return 'Waited. Every cube melted 1.';
  const hi = Math.max(m.a, m.b), lo = Math.min(m.a, m.b);
  const sum = m.op === '−' || m.op === '÷' ? `${hi} ${m.op} ${lo}` : `${m.a} ${m.op} ${m.b}`;
  return `${sum} = ${m.r}. The rest melted 1.`;
}

export function App() {
  const [now, setNow] = useState(() => new Date());
  const [saved, setSaved] = useState<Saved>(load);
  const today = useMemo(() => daily(new Date(now.getFullYear(), now.getMonth(), now.getDate())), [now.getFullYear(), now.getMonth(), now.getDate()]); // eslint-disable-line
  const [practice, setPractice] = useState<(Puzzle & { seed: string }) | null>(null);
  const puzzle: Puzzle = practice ?? today;
  const [moves, setMoves] = useState<MoveRec[]>(() => load().days[today.key]?.moves ?? []);
  const [picked, setPicked] = useState<number[]>([]);
  const [panel, setPanel] = useState<'help' | 'stats' | null>(() => (load().seenHelp ? null : 'help'));
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => save(saved), [saved]);
  // A new tray at midnight: load that day's saved moves (usually none).
  useEffect(() => { if (!practice) { setMoves(load().days[today.key]?.moves ?? []); setPicked([]); setRevealed(false); } }, [today.key]); // eslint-disable-line

  const frames = useMemo(() => replay(puzzle.cubes, moves), [puzzle, moves]);
  const cur = frames[frames.length - 1];
  const dayRec = practice ? undefined : saved.days[today.key];
  const won = solved(cur.slots, puzzle.target);
  const dead = stuck(cur.slots, puzzle.target);
  const over = won || revealed || (!practice && dayRec?.done === 'revealed');
  const line = useMemo(() => (revealed || over ? solve(puzzle.cubes, puzzle.target, puzzle.par) : null), [revealed, over, puzzle]);

  // Keep today's progress so a reload picks up where you left off.
  useEffect(() => {
    if (practice || dayRec?.done) return;
    setSaved((s) => ({ ...s, days: { ...s.days, [today.key]: { moves } } }));
  }, [moves]); // eslint-disable-line

  // Record a solved daily once.
  useEffect(() => {
    if (practice || !won || dayRec?.done) return;
    setSaved((s) => finish(s, today.key, yesterdayOf(now), { moves, done: 'solved', count: moves.length }, today.par));
    const t = setTimeout(() => setPanel('stats'), 900);
    return () => clearTimeout(t);
  }, [won]); // eslint-disable-line

  const act = (m: MoveRec) => { if (over) return; setMoves((ms) => [...ms, m]); setPicked([]); setCopied(false); };
  const tap = (k: number) => {
    if (over || !cur.slots[k]) return;
    setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : p.length === 2 ? [p[1], k] : [...p, k]));
  };
  const doOp = (op: Op) => {
    if (picked.length !== 2) return;
    const r = fuse(cur.slots, picked[0], picked[1], op);
    if (r) act(r.move);
  };
  const undo = () => { if (!over) { setMoves((ms) => ms.slice(0, -1)); setPicked([]); } };
  const restart = () => { if (!over) { setMoves([]); setPicked([]); } };
  const giveUp = () => {
    setRevealed(true);
    if (!practice && !dayRec?.done) setSaved((s) => finish(s, today.key, yesterdayOf(now), { moves, done: 'revealed' }, today.par));
  };
  const newPractice = () => {
    const seed = 'practice-' + Math.random().toString(36).slice(2, 8);
    const n = 4 + Math.floor(Math.random() * 2);
    setPractice({ ...generate(seed, n, 3), seed }); setMoves([]); setPicked([]); setRevealed(false); setPanel(null);
  };
  const backToDaily = () => { setPractice(null); setMoves(saved.days[today.key]?.moves ?? []); setPicked([]); setRevealed(false); };

  // Keyboard: 1–6 pick a cube, + - * / fuse, W wait, U or Backspace undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (panel || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= cur.slots.length) tap(n - 1);
      else if (e.key === '+') doOp('+');
      else if (e.key === '-') doOp('−');
      else if (e.key === '*' || e.key === 'x') doOp('×');
      else if (e.key === '/') { e.preventDefault(); doOp('÷'); }
      else if (e.key === 'w') act(wait(cur.slots).move);
      else if (e.key === 'u' || e.key === 'Backspace') undo();
      else if (e.key === 'Escape') setPicked([]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const a = picked.length === 2 ? cur.slots[picked[0]] : null, b = picked.length === 2 ? cur.slots[picked[1]] : null;
  const preview = (op: Op) => (a && b ? combine(a, b, op) : null);
  const willMelt = (k: number) => picked.length === 2 && !picked.includes(k) && !!cur.slots[k];
  const count = moves.length;
  const g = grade(count, puzzle.par);
  const streak = liveStreak(saved.stats, today.key, yesterdayOf(now));
  const shareText = () => {
    const ops = moves.map((m) => SHARE[m.kind === 'wait' ? 'wait' : m.op]).join('');
    return `Thaw #${today.number} · ${DAYS[now.getDay()].slice(0, 3)} · ${count}/${today.par} ${g.icon}\n${ops}\n${URL_TEXT}`;
  };
  const share = async () => { try { await navigator.clipboard.writeText(shareText()); setCopied(true); } catch { setCopied(false); } };

  return (
    <div className="page">
      <header className="top">
        <h1 className="tape title">Thaw{practice ? ' · practice' : ` #${today.number}`}</h1>
        <nav className="topbtns">
          <button className="ghost" onClick={() => setPanel('help')} aria-label="How to play">?</button>
          <button className="ghost" onClick={() => setPanel('stats')} aria-label="Your stats">▤</button>
        </nav>
      </header>

      <section className="brief" aria-live="polite">
        <div className="tape target" aria-label={`Target ${puzzle.target}`}>make <b>{puzzle.target}</b></div>
        <p className="meta">
          {practice ? 'Practice tray, not counted' : `${DAYS[now.getDay()]} · ${puzzle.cubes.length} cubes`} · par <b>{puzzle.par}</b> · move <b>{count}</b>
        </p>
      </section>

      <section className={`tray n${cur.slots.length}`} aria-label="Ice cube tray">
        {cur.slots.map((v, k) => {
          const melting = cur.melted[k] && count > 0;
          const fresh = cur.move?.kind === 'fuse' && cur.move.j === k;
          const doomed = willMelt(k) && v === 1;
          return (
            <div className="well" key={k}>
              <div className="water" style={{ height: `${Math.min(100, (v === 0 ? 100 : cur.water[k] * 13))}%` }} />
              {v ? (
                <button
                  className={`cube${picked.includes(k) ? ' picked' : ''}${fresh ? ' fresh' : ''}${v === puzzle.target ? ' hit' : ''}${doomed ? ' doomed' : ''}`}
                  key={`${k}-${count}`}
                  onClick={() => tap(k)}
                  disabled={over}
                  aria-pressed={picked.includes(k)}
                  aria-label={`Cube ${v}, slot ${k + 1}${picked.includes(k) ? ', picked' : ''}`}
                >
                  <span className="num">{v}</span>
                  <span className="slot">{k + 1}</span>
                  {melting && <span className="drip" aria-hidden />}
                  {willMelt(k) && <span className="next">{v === 1 ? 'melts away' : `→ ${v - 1}`}</span>}
                </button>
              ) : (
                <span className="empty">{v === 0 ? 'puddle' : ''}</span>
              )}
            </div>
          );
        })}
      </section>

      {!over && !dead && (
        <section className="ops" aria-label="Fuse the two picked cubes">
          {OPS.map((op) => {
            const r = preview(op);
            return (
              <button key={op} className="op" disabled={r === null} onClick={() => doOp(op)} aria-label={`Fuse with ${op}${r !== null ? `, makes ${r}` : ''}`}>
                <span className="sym">{op}</span>
                <span className="res">{picked.length < 2 ? '' : r === null ? 'no' : r}</span>
              </button>
            );
          })}
        </section>
      )}
      {!over && !dead && <p className="hint">{picked.length === 0 ? 'Tap two cubes to fuse them.' : picked.length === 1 ? 'Now tap a second cube.' : 'Pick a sign. The other cubes will melt 1.'}</p>}
      {dead && !over && <p className="hint warn">The tray melted down: the target is out of reach. Undo, start over, or see the answer.</p>}

      <section className="actions">
        {!over && <button className="melt" onClick={() => act(wait(cur.slots).move)} disabled={dead}>💧 Wait: let every cube melt 1</button>}
        {!over && <button onClick={undo} disabled={!count}>Undo</button>}
        {!over && <button onClick={restart} disabled={!count}>Start over</button>}
        {!over && <button className="quiet" onClick={giveUp}>Show answer</button>}
      </section>

      {over && (
        <section className="result">
          {won ? (
            <>
              <p className="grade">{g.icon} {g.name}: {count} move{count === 1 ? '' : 's'}, par {puzzle.par}.</p>
              {!practice && <button className="wide" onClick={share}>{copied ? 'Copied. Paste it anywhere.' : 'Copy result (no spoilers)'}</button>}
            </>
          ) : (
            <p className="grade">Answer shown. Today does not count toward your streak.</p>
          )}
          {line && (
            <div className="line">
              <h2>A par line ({puzzle.par} moves)</h2>
              <ol>{line.map((s, i) => <li key={i}>{s.text === 'Wait' ? 'Wait, all melt 1' : s.text}<small> → tray {s.after.join(' · ')}</small></li>)}</ol>
            </div>
          )}
          {!practice && <p className="meta">Next tray in <b className="clock">{untilMidnight(now)}</b>{streak ? ` · streak ${streak}` : ''}</p>}
          <div className="actions">
            <button onClick={newPractice}>{practice ? 'Another practice tray' : 'Practice while you wait'}</button>
            {practice && <button onClick={backToDaily}>Back to today</button>}
          </div>
        </section>
      )}
      {!over && practice && <div className="actions"><button className="quiet" onClick={backToDaily}>Back to today's tray</button></div>}

      {moves.length > 0 && (
        <details className="log">
          <summary>Move log</summary>
          <ol>{moves.map((m, i) => <li key={i}>{moveText(m)}</li>)}</ol>
        </details>
      )}

      <footer className="foot">
        New tray at midnight. Mondays are easy, weekends are hard. Made by Aayush Shah · <a href="https://github.com/aayush10shah-tech/thaw">source</a>
      </footer>

      {panel && (
        <div className="scrim" role="dialog" aria-modal="true" aria-label={panel === 'help' ? 'How to play' : 'Stats'} onClick={() => setPanel(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            {panel === 'help' ? (
              <>
                <h2 className="tape">How to play</h2>
                <ol className="rules">
                  <li><b>Tap two cubes</b>, then pick <b>+ − × ÷</b>. They fuse into one fresh cube.</li>
                  <li><b>Every cube you did not touch melts by 1.</b> A cube that hits 0 becomes a puddle.</li>
                  <li>Make any cube equal the <b>target</b>. <b>Par</b> is the fewest moves it can take.</li>
                </ol>
                <p className="tip">Melting is a tool, not just a timer. Overshoot, then press <b>Wait</b> to melt down onto the number, or let a cube melt into the number you need.</p>
                <p className="tip small">Order does not matter: − and ÷ always take the bigger number first, and ÷ must come out whole. Keys: 1–6 pick, + − * / fuse, W wait, U undo.</p>
              </>
            ) : (
              <>
                <h2 className="tape">Your thaw</h2>
                <dl className="stats">
                  <div><dt>played</dt><dd>{saved.stats.played}</dd></div>
                  <div><dt>solved</dt><dd>{saved.stats.solved}</dd></div>
                  <div><dt>streak</dt><dd>{streak}</dd></div>
                  <div><dt>best</dt><dd>{saved.stats.best}</dd></div>
                </dl>
                <h3>Moves over par</h3>
                <div className="bars">
                  {['par', '+1', '+2', '+3', '+4'].map((k) => {
                    const v = saved.stats.dist[k] ?? 0, max = Math.max(1, ...Object.values(saved.stats.dist));
                    const mine = !practice && dayRec?.done === 'solved' && bucket(count - today.par) === k;
                    return <div className="bar" key={k}><span>{k === 'par' ? 'par' : k}</span><i className={mine ? 'mine' : ''} style={{ width: `${8 + (v / max) * 92}%` }}>{v}</i></div>;
                  })}
                </div>
                <p className="meta">Next tray in <b className="clock">{untilMidnight(now)}</b></p>
              </>
            )}
            <button className="wide" onClick={() => { setPanel(null); if (!saved.seenHelp) setSaved((s) => ({ ...s, seenHelp: true })); }}>{panel === 'help' && !saved.seenHelp ? 'Start thawing' : 'Close'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
