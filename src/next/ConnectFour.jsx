// Connect four against Pip, the other game at the end of the About page. Same table as air hockey:
// a white board on the grey game box, you in ink, Pip in its own pink.
//   point at a column and your next piece waits above it; click (or tap) to drop it, and it falls
//   into place with a small bounce
//   Pip thinks for a moment, then plays: it looks a few moves ahead (minimax), so it takes a win,
//   blocks yours and likes the middle, but it isn't perfect
//   four in a row lights up, the rest of the board dims; the first move alternates between games
import { useCallback, useEffect, useRef, useState } from "react";
import { play } from "./sound";

const PINK = "#E784B0";
const VOL = 0.45;
const sfx = (name, force, v = 1, rate) => play(name, force, v * VOL, rate);

// its own sound: a real disc landing in the rack (takes cut from a recording of a game on a hardwood
// floor), timed to the moment the piece lands. Pip's pieces play a touch higher.
const clack = (rate = 1, delay = 0) => setTimeout(() => sfx("coin", false, 0.8, rate * (0.96 + Math.random() * 0.08)), delay * 1000);

const COLS = 7, ROWS = 6, ME = 1, PIP = 2;
const empty = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));
const dropRow = (b, c) => { for (let r = ROWS - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; };
const LINES = [[0, 1], [1, 0], [1, 1], [1, -1]];
const winner = (b) => {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = b[r][c]; if (!p) continue;
    for (const [dr, dc] of LINES) {
      const cells = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k]);
      if (cells.every(([y, x]) => y >= 0 && y < ROWS && x >= 0 && x < COLS && b[y][x] === p)) return { p, cells };
    }
  }
  return null;
};
const full = (b) => b[0].every(Boolean);

// Pip: score every window of four, then look ahead a few moves
const scoreWindow = (w, p) => {
  const mine = w.filter((v) => v === p).length, theirs = w.filter((v) => v && v !== p).length, open = 4 - mine - theirs;
  if (mine === 4) return 1000;
  if (mine === 3 && open === 1) return 6;
  if (mine === 2 && open === 2) return 2;
  if (theirs === 3 && open === 1) return -8;
  return 0;
};
const evaluate = (b, p) => {
  let s = 0;
  for (let r = 0; r < ROWS; r++) if (b[r][3] === p) s += 3; // the middle column is worth the most
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of LINES) {
    const er = r + dr * 3, ec = c + dc * 3;
    if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
    s += scoreWindow([0, 1, 2, 3].map((k) => b[r + dr * k][c + dc * k]), p);
  }
  return s;
};
const ORDER = [3, 2, 4, 1, 5, 0, 6];
const minimax = (b, depth, a, z, maxing) => {
  const w = winner(b);
  if (w) return w.p === PIP ? 100000 + depth : -100000 - depth;
  if (depth === 0 || full(b)) return evaluate(b, PIP) - evaluate(b, ME);
  let best = maxing ? -Infinity : Infinity;
  for (const c of ORDER) {
    const r = dropRow(b, c); if (r < 0) continue;
    b[r][c] = maxing ? PIP : ME;
    const v = minimax(b, depth - 1, a, z, !maxing);
    b[r][c] = 0;
    if (maxing) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); z = Math.min(z, v); }
    if (a >= z) break;
  }
  return best;
};
const pipMove = (board) => {
  const b = board.map((row) => [...row]);
  let best = -Infinity, pick = 3;
  for (const c of ORDER) {
    const r = dropRow(b, c); if (r < 0) continue;
    b[r][c] = PIP;
    // a little randomness so it doesn't play the same game every time
    const v = minimax(b, 4, -Infinity, Infinity, false) + Math.random() * 3;
    b[r][c] = 0;
    if (v > best) { best = v; pick = c; }
  }
  return pick;
};

export default function ConnectFour() {
  const [board, setBoard] = useState(empty);
  const [turn, setTurn] = useState(ME);
  const [first, setFirst] = useState(ME);
  const [hover, setHover] = useState(-1);
  const [last, setLast] = useState(null); // the piece that just landed, so only it falls
  const [score, setScore] = useState({ me: 0, pip: 0 });
  const win = winner(board), draw = !win && full(board), over = !!win || draw;
  const thinking = useRef(null);

  const drop = useCallback((b, c, who) => {
    const r = dropRow(b, c); if (r < 0) return;
    const next = b.map((row) => [...row]); next[r][c] = who;
    setBoard(next);
    setLast({ r, c, id: Math.random() });
    clack(who === ME ? 1 : 1.1, 0.36); // as it lands
    const w = winner(next);
    if (w) setScore((s) => (w.p === ME ? { ...s, me: s.me + 1 } : { ...s, pip: s.pip + 1 }));
    setTurn(who === ME ? PIP : ME);
  }, []);

  // Pip's turn: a short pause, as if it's thinking, then its move
  useEffect(() => {
    if (turn !== PIP || over) return;
    thinking.current = setTimeout(() => drop(board, pipMove(board), PIP), 550);
    return () => clearTimeout(thinking.current);
  }, [turn, over, board, drop]);

  const mine = turn === ME && !over;
  const click = (c) => { if (mine && dropRow(board, c) >= 0) drop(board, c, ME); };
  const restart = () => {
    clearTimeout(thinking.current);
    const nf = first === ME ? PIP : ME;
    setBoard(empty()); setLast(null); setFirst(nf); setTurn(nf);
    sfx("tap", false, 0.5);
  };
  const winning = new Set(win ? win.cells.map(([r, c]) => `${r}-${c}`) : []);
  const msg = win ? (win.p === ME ? "Four in a row. You win!" : "Pip got four in a row.")
    : draw ? "The board's full. A draw."
    : turn === ME ? "Your move. Drop a piece in any column." : "Pip is thinking…";

  return (
    <div className="game-box flex flex-col items-center text-center" style={{ background: "transparent", padding: "8px 0 0" }}>  {/* no grey panel: the board sits on the page */}
      <div className="c4" style={{ width: "min(100%, 22rem)" }} onPointerLeave={() => setHover(-1)} role="grid" aria-label="Connect four board">
        {/* your next piece, waiting above the column you're pointing at */}
        <div className="c4-ghosts" aria-hidden style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, padding: "0 10px 8px" }}>
          {Array.from({ length: COLS }, (_, c) => (
            <span key={c} className={`c4-ghost ${mine && hover === c && dropRow(board, c) >= 0 ? "is-on" : ""}`} style={{ aspectRatio: "1", borderRadius: 999 }} />
          ))}
        </div>
        <div className={`c4-board ${over ? "is-over" : ""}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, padding: 10, borderRadius: 16, background: "var(--c4-board, #fff)" }}>
          {Array.from({ length: COLS }, (_, c) => (
            <button key={c} type="button" className="c4-col no-red" style={{ display: "grid", gap: 6, borderRadius: 999 }} disabled={!mine || dropRow(board, c) < 0}
              onPointerEnter={() => setHover(c)} onFocus={() => setHover(c)} onClick={() => click(c)} aria-label={`Drop in column ${c + 1}`}>
              {Array.from({ length: ROWS }, (_, r) => {
                const v = board[r][c], key = `${r}-${c}`;
                const fresh = last && last.r === r && last.c === c;
                return (
                  <span key={r} className="c4-hole" style={{ position: "relative", display: "block", aspectRatio: "1", borderRadius: 999, background: "var(--c4-hole, #f1f0ed)" }}>
                    {v ? <i key={fresh ? last.id : "p"} className={`c4-piece ${v === ME ? "is-me" : "is-pip"} ${fresh ? "is-new" : ""} ${winning.has(key) ? "is-win" : ""}`} style={{ position: "absolute", inset: 0, borderRadius: 999, background: v === ME ? "var(--c4-me, #141413)" : PINK, ...(fresh ? { "--fall": `${(r + 1) * -100}%` } : {}) }} /> : null}
                  </span>
                );
              })}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6 w-full max-w-[18rem]">
        <div className="flex items-center justify-between text-[0.8rem] text-[var(--muted)]">
          <span className="flex items-center gap-2"><i className="c4-chip is-me" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 999, background: "var(--c4-me, #141413)" }} /> You {score.me}</span>
          <span className="flex items-center gap-2">{score.pip} Pip <i className="c4-chip is-pip" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 999, background: PINK }} /></span>
        </div>
        <p className="mt-4 text-[1rem] leading-snug text-[var(--ink)] min-h-[2.6em]" aria-live="polite">{msg}</p>
        <div className="mt-3 flex justify-center">
          {over
            ? <button type="button" onClick={restart} className="res-download no-red">Play again</button>
            : <button type="button" onClick={restart} className="res-format no-red">Reset</button>}
        </div>
      </div>
    </div>
  );
}

