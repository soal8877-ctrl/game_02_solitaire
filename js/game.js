import { createDeck, isRed, shuffle } from "./cards.js";

/** @typedef {{ id: string, suit: string, rank: number, faceUp: boolean }} Card */

export class SolitaireGame {
  constructor() {
    /** @type {Card[][]} */
    this.tableau = Array.from({ length: 7 }, () => []);
    /** @type {Card[]} */
    this.stock = [];
    /** @type {Card[]} */
    this.waste = [];
    /** @type {Card[][]} */
    this.foundations = Array.from({ length: 4 }, () => []);
    this.moves = 0;
    this.won = false;
    this.stockCycles = 0;
  }

  newGame() {
    const deck = shuffle(createDeck());
    this.tableau = Array.from({ length: 7 }, () => []);
    this.stock = [];
    this.waste = [];
    this.foundations = Array.from({ length: 4 }, () => []);
    this.moves = 0;
    this.won = false;
    this.stockCycles = 0;

    let i = 0;
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const card = deck[i++];
        card.faceUp = row === col;
        this.tableau[col].push(card);
      }
    }
    this.stock = deck.slice(i).map((c) => ({ ...c, faceUp: false }));
  }

  /** @param {Card} top @param {Card} bottom */
  canStackOnTableau(top, bottom) {
    if (!bottom.faceUp) return false;
    if (isRed(top.suit) === isRed(bottom.suit)) return false;
    return top.rank === bottom.rank - 1;
  }

  /** @param {Card} card @param {number} col */
  canPlaceOnTableau(card, col) {
    const pile = this.tableau[col];
    if (pile.length === 0) return card.rank === 13;
    const bottom = pile[pile.length - 1];
    return this.canStackOnTableau(card, bottom);
  }

  /** @param {Card} card @param {number} f */
  canPlaceOnFoundation(card, f) {
    const pile = this.foundations[f];
    if (pile.length === 0) return card.rank === 1;
    const top = pile[pile.length - 1];
    return card.suit === top.suit && card.rank === top.rank + 1;
  }

  findFoundationForCard(card) {
    for (let f = 0; f < 4; f++) {
      if (this.canPlaceOnFoundation(card, f)) return f;
    }
    return -1;
  }

  flipTopTableauIfNeeded(col) {
    const pile = this.tableau[col];
    if (pile.length === 0) return;
    const top = pile[pile.length - 1];
    if (!top.faceUp) {
      top.faceUp = true;
      return true;
    }
    return false;
  }

  checkWin() {
    const total = this.foundations.reduce((n, p) => n + p.length, 0);
    this.won = total === 52;
    return this.won;
  }

  /**
   * @param {'waste'|'tableau'} from
   * @param {number} fromIndex
   * @param {'tableau'|'foundation'} to
   * @param {number} toIndex
   * @param {number} [cardCount]
   */
  tryMove(from, fromIndex, to, toIndex, cardCount = 1) {
    let cards;
    if (from === "waste") {
      if (this.waste.length === 0) return false;
      cards = [this.waste[this.waste.length - 1]];
    } else {
      const pile = this.tableau[fromIndex];
      if (pile.length < cardCount) return false;
      const start = pile.length - cardCount;
      const slice = pile.slice(start);
      if (!slice[0].faceUp) return false;
      cards = slice;
    }

    const top = cards[0];

    if (to === "foundation") {
      if (cards.length !== 1) return false;
      if (!this.canPlaceOnFoundation(top, toIndex)) return false;
      this.removeFromSource(from, fromIndex, 1);
      this.foundations[toIndex].push(top);
      if (from === "tableau") this.flipTopTableauIfNeeded(fromIndex);
      this.moves++;
      this.checkWin();
      return true;
    }

    if (!this.canPlaceOnTableau(top, toIndex)) return false;
    if (from === "tableau" && fromIndex === toIndex) return false;

    this.removeFromSource(from, fromIndex, cards.length);
    this.tableau[toIndex].push(...cards);
    if (from === "tableau") this.flipTopTableauIfNeeded(fromIndex);
    this.moves++;
    return true;
  }

  removeFromSource(from, fromIndex, count) {
    if (from === "waste") {
      this.waste.pop();
    } else {
      this.tableau[fromIndex].splice(-count, count);
    }
  }

  drawFromStock() {
    if (this.stock.length > 0) {
      const drawn = [];
      for (let n = 0; n < 3 && this.stock.length > 0; n++) {
        const card = this.stock.pop();
        card.faceUp = true;
        drawn.push(card);
      }
      this.waste.push(...drawn);
      this.moves++;
      return true;
    }
    if (this.waste.length === 0) return false;
    while (this.waste.length > 0) {
      const card = this.waste.pop();
      card.faceUp = false;
      this.stock.push(card);
    }
    this.stockCycles++;
    this.moves++;
    return true;
  }

  autoMoveToFoundation(from, fromIndex) {
    let card;
    if (from === "waste") {
      if (!this.waste.length) return false;
      card = this.waste[this.waste.length - 1];
    } else {
      const pile = this.tableau[fromIndex];
      if (!pile.length || !pile[pile.length - 1].faceUp) return false;
      card = pile[pile.length - 1];
    }
    const f = this.findFoundationForCard(card);
    if (f < 0) return false;
    return this.tryMove(from, fromIndex, "foundation", f, 1);
  }
}