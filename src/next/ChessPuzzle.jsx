// A daily chess puzzle for the end of the About page: one mate in two, on a quiet cream board with
// pieces drawn to match the site (flat shapes, one ink outline). A new puzzle each day, the same one
// for everyone that day.
//   tap a piece, then a square (or drag nothing: taps work the same on phones)
//   the right first move: Black answers on its own, then you finish it
//   a wrong move: it slides back with a gentle "not quite"
//   Hint lights the piece to move; Solution plays the whole line
// Moves are checked with chess.js; any first move that still forces mate counts, not only the key.
import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { PUZZLES } from "./puzzles";
import { play } from "./sound";

const FILES = "abcdefgh";
const INK = "#141413", PAPER = "#fbfaf6";

// the pieces, on a 100 x 100 grid, sharing one base
const SHAPES = {
  p: () => <><circle cx="50" cy="30" r="12" /><path d="M37 78C39 63 44 53 46 46H54C56 53 61 63 63 78Z" /><rect x="38" y="42" width="24" height="7" rx="3.5" /></>,
  r: () => <><path d="M33 78L36 46H64L67 78Z" /><path d="M28 20H38V28H45V20H55V28H62V20H72V40Q72 46 66 46H34Q28 46 28 40Z" /></>,
  b: (d) => <><path d="M37 78C40 67 44 61 45 56H55C56 61 60 67 63 78Z" /><path d="M50 15C62 24 66 35 62 44Q60 50 50 50Q40 50 38 44C34 35 38 24 50 15Z" /><circle cx="50" cy="12" r="4.5" /><rect x="39" y="50" width="22" height="7" rx="3.5" /><path d="M56 25L46 36" fill="none" stroke={d} /></>,
  n: (d) => <><path d="M34 78C34 66 39 58 47 51C41 53 34 55 28 51C23 47 25 41 31 37C39 31 43 23 51 17L53 9L58 17C69 21 75 34 73 50C71 62 68 70 68 78Z" /><circle cx="45" cy="30" r="3.5" fill={d} stroke="none" /></>,
  q: () => <><path d="M24 30L34 56L40 26L50 52L60 26L66 56L76 30L69 64H31Z" /><circle cx="24" cy="27" r="4.5" /><circle cx="40" cy="23" r="4.5" /><circle cx="60" cy="23" r="4.5" /><circle cx="76" cy="27" r="4.5" /><circle cx="50" cy="20" r="4.5" /><path d="M33 78L36 64H64L67 78Z" /></>,
  k: () => <><rect x="47" y="6" width="6" height="22" rx="2" /><rect x="40" y="12" width="20" height="6" rx="2" /><path d="M29 42C29 28 71 28 71 42C71 52 63 59 61 64H39C37 59 29 52 29 42Z" /><path d="M34 78L38 64H62L66 78Z" /></>,
};
const NAMES = { p: "pawn", r: "rook", b: "bishop", n: "knight", q: "queen", k: "king" };
const Piece = ({ type, color }) => {
  const fill = color === "w" ? PAPER : "#1d1d1b", detail = color === "w" ? INK : PAPER;
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden>
      <g fill={fill} stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        {SHAPES[type](detail)}
        <rect x="20" y="77" width="60" height="10" rx="4" />
      </g>
    </svg>
  );
};

// does this position (Black to move) let White mate next move whatever Black does?
const mateIn1 = (g) => g.moves({ verbose: true }).some((m) => { g.move(m); const ok = g.isCheckmate(); g.undo(); return ok; });
const forcesMate = (g) => {
  if (g.isGameOver()) return false;
  return g.moves({ verbose: true }).every((r) => { g.move(r); const ok = mateIn1(g); g.undo(); return ok; });
};

// the day's puzzle: days since a fixed start, in the visitor's own time zone
const today = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5); };
const dateLabel = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function ChessPuzzle() {
  const [n, setN] = useState(() => ((today() % PUZZLES.length) + PUZZLES.length) % PUZZLES.length);
  const puzzle = PUZZLES[n];
  const game = useMemo(() => new Chess(puzzle.fen), [puzzle]);
  const [, redraw] = useState(0);
  const [sel, setSel] = useState(null);
  const [phase, setPhase] = useState("first"); // first | reply | second | solved
  const [msg, setMsg] = useState("White to move. Mate in two.");
  const [last, setLast] = useState(null); // { from, to }
  const [hint, setHint] = useState(null);
  const [wrong, setWrong] = useState(null);
  const [tries, setTries] = useState(0);
  const timers = useRef([]);
  const later = (f, ms) => timers.current.push(setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const reset = (keepMsg) => {
    timers.current.forEach(clearTimeout); timers.current = [];
    game.load(puzzle.fen);
    setSel(null); setLast(null); setHint(null); setWrong(null); setPhase("first");
    if (!keepMsg) setMsg("White to move. Mate in two.");
    redraw((x) => x + 1);
  };
  useEffect(() => { reset(); setTries(0); }, [puzzle]); // eslint-disable-line react-hooks/exhaustive-deps

  const blackReplies = () => {
    setPhase("reply");
    later(() => {
      const replies = game.moves({ verbose: true });
      const r = replies[Math.floor(Math.random() * replies.length)];
      game.move(r); play("swipe", false, 0.22);
      setLast({ from: r.from, to: r.to });
      setMsg(`Nice. Black plays ${r.san}. Now finish it.`);
      setPhase("second");
      redraw((x) => x + 1);
    }, 650);
  };

  const tryMove = (from, to) => {
    let m;
    try { m = game.move({ from, to, promotion: "q" }); } catch { return false; }
    play("swipe", false, 0.3);
    setSel(null); setHint(null); setLast({ from: m.from, to: m.to });
    redraw((x) => x + 1);
    const good = phase === "first" ? forcesMate(game) : game.isCheckmate();
    if (good && phase === "first") { blackReplies(); return true; }
    if (good) { setPhase("solved"); setMsg(tries ? `Checkmate! Solved after ${tries} ${tries === 1 ? "miss" : "misses"}.` : "Checkmate! Solved on the first try."); return true; }
    // not it: show the move for a beat, then slide it back
    setTries((t) => t + 1);
    setWrong(m.to);
    setMsg("Not quite. Try another move.");
    setPhase("reply");
    later(() => { game.undo(); setLast(null); setWrong(null); setPhase(phase); redraw((x) => x + 1); }, 750);
    return false;
  };

  const tap = (sq) => {
    if (phase === "reply" || phase === "solved") return;
    const p = game.get(sq);
    if (sel && sel !== sq && game.moves({ square: sel, verbose: true }).some((m) => m.to === sq)) return void tryMove(sel, sq);
    setSel(p && p.color === "w" ? (sel === sq ? null : sq) : null);
  };

  const showHint = () => {
    if (phase === "first") { setHint(puzzle.key.slice(0, 2)); setMsg("Try moving the piece that's glowing."); return; }
    const mate = game.moves({ verbose: true }).find((m) => { game.move(m); const ok = game.isCheckmate(); game.undo(); return ok; });
    if (mate) { setHint(mate.from); setMsg("This piece delivers mate."); }
  };

  const solve = () => {
    reset(true);
    setPhase("reply"); setMsg("Here's how it goes…");
    const step = (f, ms) => later(() => { f(); redraw((x) => x + 1); }, ms);
    step(() => { const m = game.move(puzzle.key.length > 4 ? { from: puzzle.key.slice(0, 2), to: puzzle.key.slice(2, 4), promotion: puzzle.key[4] } : { from: puzzle.key.slice(0, 2), to: puzzle.key.slice(2, 4) }); setLast({ from: m.from, to: m.to }); play("swipe", false, 0.3); }, 500);
    step(() => { const r = game.moves({ verbose: true })[0]; game.move(r); setLast({ from: r.from, to: r.to }); play("swipe", false, 0.22); }, 1400);
    step(() => {
      const m = game.moves({ verbose: true }).find((x) => { game.move(x); const ok = game.isCheckmate(); game.undo(); return ok; });
      game.move(m); setLast({ from: m.from, to: m.to }); play("swipe", false, 0.3);
      setMsg(`${puzzle.san} was the key. Checkmate.`); setPhase("solved");
    }, 2300);
  };

  const targets = sel ? new Set(game.moves({ square: sel, verbose: true }).map((m) => m.to)) : new Set();
  const board = game.board();
  return (
    <div className="chess chess-box flex flex-col items-center text-center">
      <div className="chess-board" role="grid" aria-label="Chess board, White at the bottom">
        {board.map((row, r) => row.map((cell, f) => {
          const sq = FILES[f] + (8 - r);
          const dark = (r + f) % 2 === 1;
          const cls = ["chess-sq", dark ? "is-dark" : "is-light", sel === sq && "is-sel", last && (last.from === sq || last.to === sq) && "is-last", hint === sq && "is-hint", wrong === sq && "is-wrong", game.isCheckmate() && cell?.type === "k" && cell.color === game.turn() && "is-mated"].filter(Boolean).join(" ");
          return (
            <button key={sq} type="button" onClick={() => tap(sq)} className={`${cls} no-red`} aria-label={`${sq}${cell ? `, ${cell.color === "w" ? "white" : "black"} ${NAMES[cell.type]}` : ""}`}>
              {f === 0 && <span className="chess-rank">{8 - r}</span>}
              {r === 7 && <span className="chess-file">{FILES[f]}</span>}
              {cell && <span className="chess-piece"><Piece type={cell.type} color={cell.color} /></span>}
              {targets.has(sq) && <span className={cell ? "chess-take" : "chess-dot"} />}
            </button>
          );
        }))}
      </div>
      <div className="mt-6 max-w-[24rem]">
        <p className="text-[0.85rem] text-[var(--muted)]">Puzzle {n + 1} · {dateLabel}</p>
        <p className="mt-2 text-[1.05rem] leading-snug text-[#141413]" aria-live="polite">{msg}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {phase === "solved" ? (
            <button type="button" onClick={() => setN((x) => (x + 1) % PUZZLES.length)} className="res-download no-red">Next puzzle</button>
          ) : (
            <>
              <button type="button" onClick={showHint} disabled={phase === "reply"} className="res-format no-red">Hint</button>
              <button type="button" onClick={solve} disabled={phase === "reply"} className="res-format no-red">Solution</button>
            </>
          )}
          <button type="button" onClick={() => { reset(); }} className="res-format no-red" aria-label="Start over">Reset</button>
        </div>
      </div>
    </div>
  );
}
