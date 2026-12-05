export const SUITS = ["hearts", "diamonds", "clubs", "spades"];
export const SUIT_SYMBOL = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

export const RANK_LABEL = {
  1: "A",
  11: "J",
  12: "Q",
  13: "K",
};

export function rankLabel(rank) {
  return RANK_LABEL[rank] ?? String(rank);
}

export function isRed(suit) {
  return suit === "hearts" || suit === "diamonds";
}

/**
 * @returns {import('./game.js').Card[]}
 */
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank, faceUp: false });
    }
  }
  return deck;
}

export function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}