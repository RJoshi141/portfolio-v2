// Connect four against Pip, at the end of the About page: a white plate with punched holes on a soft
// panel, the pieces behind it (you in ink, Pip in its own pink), and a scoreboard beside it.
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
  const [score, setScore] = useState({ me: 0, pip: 0, draw: 0 });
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
    else if (full(next)) setScore((s) => ({ ...s, draw: s.draw + 1 }));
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
    : turn === ME ? "Pick a column and drop a piece." : "Pip is picking a column.";

  return (
    // laid out across the page's grid: the rack on a soft panel on the left; on the right the scoreboard
    // (two rows on hairlines, the score at 60px, a tag on whoever's move it is), the round, and the button
    <div className="c4-split">
      <div className={`c4-stage ${over ? "is-over" : ""}`} onPointerLeave={() => setHover(-1)}>
        <div className="c4">
          {/* your next piece, waiting above the column you're pointing at */}
          <div className="c4-ghosts" aria-hidden>
            {Array.from({ length: COLS }, (_, c) => (
              <span key={c} className={`c4-ghost ${mine && hover === c && dropRow(board, c) >= 0 ? "is-on" : ""}`} />
            ))}
          </div>
          <div className="c4-rack">
            {/* the pieces sit behind the plate, so a falling one shows through each hole on the way down */}
            <div className="c4-layer c4-pieces" aria-hidden>
              {board.flatMap((row, r) => row.map((v, c) => {
                if (!v) return null;
                const fresh = last && last.r === r && last.c === c;
                return (
                  <i key={fresh ? last.id : `${r}-${c}`}
                    className={`c4-piece ${v === ME ? "is-me" : "is-pip"} ${fresh ? "is-new" : ""} ${winning.has(`${r}-${c}`) ? "is-win" : ""}`}
                    style={{ gridRow: r + 1, gridColumn: c + 1, ...(fresh ? { "--rows": r + 1 } : {}) }} />
                );
              }))}
            </div>
            <div className="c4-layer c4-plate" aria-hidden>
              {Array.from({ length: ROWS * COLS }, (_, i) => <span key={i} className="c4-hole" />)}
            </div>
            <div className="c4-layer c4-hits" role="group" aria-label="Connect four board">
              {Array.from({ length: COLS }, (_, c) => (
                <button key={c} type="button" className="c4-col no-red" disabled={!mine || dropRow(board, c) < 0}
                  onPointerEnter={() => setHover(c)} onFocus={() => setHover(c)} onClick={() => click(c)}
                  aria-label={`Drop in column ${c + 1}`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="c4-side">
        <dl className="c4-table" aria-label={`Score: you ${score.me}, Pip ${score.pip}`}>
          {[
            ["You", ME, score.me, win?.p === ME ? "Won" : "Your move"],
            ["Pip", PIP, score.pip, win?.p === PIP ? "Won" : "Thinking"],
          ].map(([name, who, n, tag]) => {
            const on = over ? win?.p === who : turn === who;
            return (
              <div key={name} className={`c4-row ${on ? "is-on" : ""}`}>
                <dt>
                  <i className={`c4-chip ${who === ME ? "is-me" : "is-pip"}`} />
                  {name}
                  <span className={`c4-tag ${who === PIP && !over ? "is-thinking" : ""}`}>{tag}</span>
                </dt>
                <dd key={n} className="c4-num m-xl">{n}</dd>
              </div>
            );
          })}
        </dl>
        <p className="c4-meta m-grey">Round {score.me + score.pip + score.draw + 1}{score.draw ? ` · ${score.draw} drawn` : ""} · {first === ME ? "You" : "Pip"} went first</p>
        <p className="c4-msg" aria-live="polite">{msg}</p>
        <div className="c4-actions">
          {over
            ? <button type="button" onClick={restart} className="res-download no-red">Play again</button>
            : <button type="button" onClick={restart} className="res-format no-red">Reset</button>}
        </div>
      </div>
    </div>
  );
}

