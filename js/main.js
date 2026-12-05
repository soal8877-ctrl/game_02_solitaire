import { isRed, rankLabel, SUIT_SYMBOL } from "./cards.js";
import { SolitaireGame } from "./game.js";

const game = new SolitaireGame();

const els = {
  stock: document.getElementById("stock"),
  waste: document.getElementById("waste"),
  foundations: [...document.querySelectorAll(".pile--foundation")],
  tableaus: [...document.querySelectorAll(".pile--tableau")],
  moves: document.getElementById("moves"),
  timer: document.getElementById("timer"),
  dragLayer: document.getElementById("drag-layer"),
  winOverlay: document.getElementById("win-overlay"),
  winStats: document.getElementById("win-stats"),
  btnNew: document.getElementById("btn-new"),
  btnWinNew: document.getElementById("btn-win-new"),
};

const CARD_OFFSET = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--card-offset")) || 22;

let seconds = 0;
let timerId = null;
let timerRunning = false;

/** @type {null | { from: string, fromIndex: number, count: number, pointerId: number, startX: number, startY: number, originRect: DOMRect }} */
let drag = null;

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerId = window.setInterval(() => {
    seconds++;
    els.timer.textContent = formatTime(seconds);
  }, 1000);
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
  timerRunning = false;
}

function resetTimer() {
  stopTimer();
  seconds = 0;
  els.timer.textContent = "0:00";
}

function createCardEl(card, opts = {}) {
  const el = document.createElement("div");
  el.className = "card";
  el.dataset.cardId = card.id;

  if (!card.faceUp) {
    el.classList.add("card--face-down");
    return el;
  }

  const red = isRed(card.suit);
  el.classList.add("card--face-up", red ? "card--red" : "card--black");
  const sym = SUIT_SYMBOL[card.suit];
  const label = rankLabel(card.rank);

  el.innerHTML = `
    <span class="card__corner">${label}<br />${sym}</span>
    <span class="card__center">${sym}</span>
    <span class="card__corner card__corner--tr">${label}<br />${sym}</span>
  `;

  if (opts.draggable) {
    el.dataset.draggable = "1";
  }
  return el;
}

function clearPile(el) {
  el.replaceChildren();
}

function renderStock() {
  clearPile(els.stock);
  const n = game.stock.length;
  els.stock.classList.toggle("pile--empty", n === 0 && game.waste.length > 0);
  if (n === 0) return;

  const show = Math.min(n, 3);
  for (let i = 0; i < show; i++) {
    const card = game.stock[game.stock.length - show + i];
    const cardEl = createCardEl(card);
    cardEl.style.top = "0";
    cardEl.style.left = `${i * 2}px`;
    cardEl.style.zIndex = String(i);
    els.stock.appendChild(cardEl);
  }
}

function renderWaste() {
  clearPile(els.waste);
  const w = game.waste;
  if (!w.length) return;

  const start = Math.max(0, w.length - 3);
  const visible = w.slice(start);
  visible.forEach((card, i) => {
    const cardEl = createCardEl(card, {
      draggable: i === visible.length - 1,
    });
    cardEl.style.top = "0";
    cardEl.style.left = `${i * 14}px`;
    cardEl.style.zIndex = String(i);
    if (i === visible.length - 1) {
      cardEl.dataset.zone = "waste";
      cardEl.dataset.index = "0";
    }
    els.waste.appendChild(cardEl);
  });
}

function renderFoundations() {
  game.foundations.forEach((pile, f) => {
    const container = els.foundations[f];
    clearPile(container);
    if (!pile.length) return;
    const card = pile[pile.length - 1];
    const cardEl = createCardEl(card);
    cardEl.style.top = "0";
    cardEl.dataset.zone = "foundation";
    cardEl.dataset.index = String(f);
    container.appendChild(cardEl);
  });
}

function renderTableau() {
  const off = CARD_OFFSET();
  game.tableau.forEach((pile, col) => {
    const container = els.tableaus[col];
    clearPile(container);
    pile.forEach((card, row) => {
      const cardEl = createCardEl(card, {
        draggable: card.faceUp,
      });
      cardEl.style.top = `${row * off}px`;
      cardEl.style.zIndex = String(row);
      if (card.faceUp) {
        cardEl.dataset.zone = "tableau";
        cardEl.dataset.index = String(col);
        cardEl.dataset.row = String(row);
      }
      container.appendChild(cardEl);
    });
  });
}

function renderHud() {
  els.moves.textContent = String(game.moves);
}

function renderAll() {
  renderStock();
  renderWaste();
  renderFoundations();
  renderTableau();
  renderHud();
  if (game.won) showWin();
}

function showWin() {
  stopTimer();
  els.winStats.textContent = `Ходов: ${game.moves}, время: ${formatTime(seconds)}`;
  els.winOverlay.hidden = false;
}

function hideWin() {
  els.winOverlay.hidden = true;
}

function getTableauDragCount(col, row) {
  const pile = game.tableau[col];
  return pile.length - row;
}

function findDropTarget(clientX, clientY) {
  const prev = els.dragLayer.style.visibility;
  els.dragLayer.style.visibility = "hidden";
  const target = document.elementFromPoint(clientX, clientY);
  els.dragLayer.style.visibility = prev || "";

  if (!target) return null;
  const slot = target.closest(".pile-slot");
  if (!slot) return null;
  const zone = slot.dataset.zone;
  if (!zone || zone === "stock") return null;
  const index = zone === "waste" ? 0 : Number(slot.dataset.index);
  return { zone, index };
}

function tryDrop(target, from, fromIndex, count) {
  if (!target) return false;

  let moved = false;
  if (target.zone === "foundation") {
    moved = game.tryMove(from, fromIndex, "foundation", target.index, count);
  } else if (target.zone === "tableau") {
    moved = game.tryMove(from, fromIndex, "tableau", target.index, count);
  }

  if (moved) {
    startTimer();
    renderAll();
  }
  return moved;
}

function beginDrag(pointerId, clientX, clientY, from, fromIndex, count, sourceEls) {
  drag = {
    from,
    fromIndex,
    count,
    pointerId,
    startX: clientX,
    startY: clientY,
    originRect: sourceEls[0].getBoundingClientRect(),
  };

  els.dragLayer.hidden = false;
  els.dragLayer.replaceChildren();
  const off = CARD_OFFSET();

  sourceEls.forEach((src, i) => {
    const ghost = src.cloneNode(true);
    ghost.style.position = "fixed";
    ghost.style.left = `${src.getBoundingClientRect().left}px`;
    ghost.style.top = `${src.getBoundingClientRect().top}px`;
    ghost.style.margin = "0";
    if (i > 0) {
      ghost.style.top = `${src.getBoundingClientRect().top}px`;
    }
    ghost.dataset.ghostIndex = String(i);
    els.dragLayer.appendChild(ghost);
  });

  drag.ghostOffsets = Array.from(els.dragLayer.children).map((g, i) => ({
    dx: 0,
    dy: i * (from === "tableau" ? off : 0),
  }));

  document.body.classList.add("is-dragging");
}

function moveDrag(clientX, clientY) {
  if (!drag) return;
  const baseX = clientX - drag.originRect.width / 2;
  const baseY = clientY - 20;

  Array.from(els.dragLayer.children).forEach((ghost, i) => {
    const extra = drag.ghostOffsets?.[i]?.dy ?? 0;
    ghost.style.left = `${baseX}px`;
    ghost.style.top = `${baseY + extra}px`;
  });
}

function endDrag(clientX, clientY) {
  if (!drag) return;
  const { from, fromIndex, count } = drag;
  const target = findDropTarget(clientX, clientY);
  const ok = tryDrop(target, from, fromIndex, count);

  els.dragLayer.hidden = true;
  els.dragLayer.replaceChildren();
  drag = null;
  document.body.classList.remove("is-dragging");

  if (!ok) {
    renderAll();
  }
}

function onPointerDown(e) {
  const card = e.target.closest(".card");
  if (!card || !card.dataset.zone) return;
  if (e.button !== 0) return;

  const zone = card.dataset.zone;
  const index = Number(card.dataset.index);
  let count = 1;

  if (zone === "tableau") {
    const row = Number(card.dataset.row);
    const pile = game.tableau[index];
    if (!pile[row]?.faceUp) return;
    count = getTableauDragCount(index, row);
    const container = els.tableaus[index];
    const cards = [...container.querySelectorAll(".card")].slice(row);
    beginDrag(e.pointerId, e.clientX, e.clientY, zone, index, count, cards);
  } else if (zone === "waste") {
    if (!game.waste.length) return;
    const top = els.waste.querySelector(".card:last-child");
    if (!top) return;
    beginDrag(e.pointerId, e.clientX, e.clientY, "waste", 0, 1, [top]);
  } else {
    return;
  }

  e.preventDefault();
  card.setPointerCapture?.(e.pointerId);
}

function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  moveDrag(e.clientX, e.clientY);
}

function onPointerUp(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  endDrag(e.clientX, e.clientY);
}

function onDblClick(e) {
  const card = e.target.closest(".card");
  if (!card?.dataset.zone) return;
  const zone = card.dataset.zone;
  if (zone !== "tableau" && zone !== "waste") return;

  const index = zone === "waste" ? 0 : Number(card.dataset.index);
  if (zone === "tableau") {
    const row = Number(card.dataset.row);
    const pile = game.tableau[index];
    if (row !== pile.length - 1) return;
  }

  if (game.autoMoveToFoundation(zone, index)) {
    startTimer();
    renderAll();
  }
}

function onStockClick() {
  if (game.drawFromStock()) {
    startTimer();
    renderAll();
  }
}

function newGame() {
  hideWin();
  resetTimer();
  game.newGame();
  renderAll();
}

els.stock.addEventListener("click", onStockClick);
els.stock.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    onStockClick();
  }
});

document.getElementById("board").addEventListener("pointerdown", onPointerDown);
window.addEventListener("pointermove", onPointerMove);
window.addEventListener("pointerup", onPointerUp);
window.addEventListener("pointercancel", onPointerUp);
document.getElementById("board").addEventListener("dblclick", onDblClick);

els.btnNew.addEventListener("click", newGame);
els.btnWinNew.addEventListener("click", newGame);

newGame();