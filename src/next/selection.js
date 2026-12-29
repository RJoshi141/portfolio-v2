// Highlighting text paints it in one of the tag pastels, and each new highlight takes the next one:
// select a word, then another, and they come out in different colours. The colour lives in --sel on
// <html>; it only changes when a fresh selection starts, so extending a highlight keeps its colour.
export const PASTELS = ["#f7b9cc", "#b9dcf7", "#f6e3a6", "#cdbdf5", "#b8e3c4", "#f7c9a8", "#f2c4ef", "#bfe9e6"];

export function startPastelSelection() {
  if (typeof document === "undefined" || document.documentElement.dataset.sel) return;
  const root = document.documentElement;
  root.dataset.sel = "on";
  let i = Math.floor(Math.random() * PASTELS.length), empty = true;
  const paint = () => root.style.setProperty("--sel", PASTELS[i]);
  paint();
  // a new press can replace one highlight with another without ever clearing it (double-clicking
  // the next word), so every press also counts as the start of a fresh highlight
  let pressed = false;
  document.addEventListener("pointerdown", () => { pressed = true; }, true);
  document.addEventListener("selectionchange", () => {
    const s = document.getSelection();
    const none = !s || s.isCollapsed;
    // the moment a new highlight begins, move on to the next colour
    if ((empty || pressed) && !none) { i = (i + 1) % PASTELS.length; paint(); pressed = false; }
    empty = none;
  });
}
