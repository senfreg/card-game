// rules.js — pure match logic: decks, alley scoring, rival intent and play.
// No DOM here; main.js owns state and render.js owns the picture.
import { CARDS, cardById } from './cards.js';

export const ROUNDS = 5;
export const HAND_SIZE = 5;
export const ENERGY_PER_ROUND = 3;
export const TEA_BAND = [12, 16]; // sweetness target band
export const TEA_BONUS = 7;

export function shuffled(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The player's deck is the full 60-card collection, shuffled.
export function playerDeck(rng) {
  return shuffled(CARDS.map((c) => c.id), rng);
}

// A rival's deck leans on their focus alley and grows with their power.
export function rivalDeck(rival, rng) {
  const focus = CARDS.filter((c) => c.alley === rival.focus);
  const others = CARDS.filter((c) => c.alley !== rival.focus && c.alley !== 'shout');
  const pool = [...focus, ...focus.slice(0, rival.power * 2), ...others];
  return shuffled(pool.map((c) => c.id), rng);
}

// A played card may be {id} (tests) or {card} (the live board).
export const playedCard = (p) => p.card || cardById(p.id);

// Popularity one side holds in one alley, from the cards lying there.
// played: [{id, hit}] — ring cards count only when their toss landed.
export function alleyScore(alley, played, bonus = 0) {
  if (alley === 'grill') {
    return played.reduce((s, p) => s + playedCard(p).value, 0) + bonus;
  }
  if (alley === 'tea') {
    const sweet = played.reduce((s, p) => s + playedCard(p).value, 0);
    if (sweet === 0) return bonus;
    if (sweet >= TEA_BAND[0] && sweet <= TEA_BAND[1]) return sweet + TEA_BONUS + bonus;
    if (sweet > TEA_BAND[1]) return Math.max(0, sweet - (sweet - TEA_BAND[1]) * 2) + bonus;
    return sweet + bonus;
  }
  // ring: landed tosses pay full prize points, misses still draw a crowd of 1
  return played.reduce((s, p) => s + (p.hit ? playedCard(p).value : 1), 0) + bonus;
}

export function sweetness(played) {
  return played.reduce((s, p) => s + playedCard(p).value, 0);
}

// Who leads each alley right now: 'you' | 'rival' | 'tie'
export function alleyLeaders(board, bonus) {
  const out = {};
  for (const alley of ['grill', 'tea', 'ring']) {
    const you = alleyScore(alley, board[alley].you, bonus[alley].you);
    const rival = alleyScore(alley, board[alley].rival, bonus[alley].rival);
    out[alley] = you > rival ? 'you' : rival > you ? 'rival' : 'tie';
  }
  return out;
}

export function matchResult(board, bonus) {
  const leaders = alleyLeaders(board, bonus);
  const won = Object.values(leaders).filter((l) => l === 'you').length;
  const lost = Object.values(leaders).filter((l) => l === 'rival').length;
  if (won >= 2) return { winner: 'you', won, lost, leaders };
  if (lost >= 2) return { winner: 'rival', won, lost, leaders };
  // 1–1 with a tied alley: total popularity across the street decides
  const total = (side) => ['grill', 'tea', 'ring']
    .reduce((s, a) => s + alleyScore(a, board[a][side], bonus[a][side]), 0);
  return { winner: total('you') >= total('rival') ? 'you' : 'rival', won, lost, leaders };
}

// The rival telegraphs next move: focus alley most rounds, sometimes a feint.
export function rivalIntent(rival, round, rng = Math.random) {
  const alleys = ['grill', 'tea', 'ring'];
  const alley = rng() < 0.62 ? rival.focus : alleys[Math.floor(rng() * 3)];
  const expected = 4 + rival.power + Math.floor(rng() * 5);
  return { alley, expected, round };
}

// Rival plays up to `energy` worth of cards from hand, favouring the intent
// alley. Returns the plays; caller applies ring dice and logging.
export function rivalPlays(handIds, intent, energy = ENERGY_PER_ROUND) {
  const hand = handIds.map(cardById).filter(Boolean);
  const sorted = [...hand].sort((a, b) => {
    const aFocus = a.alley === intent.alley ? 0 : 1;
    const bFocus = b.alley === intent.alley ? 0 : 1;
    return aFocus - bFocus || b.value - a.value;
  });
  const plays = [];
  let left = energy;
  for (const card of sorted) {
    if (card.alley === 'shout') continue;
    if (card.cost <= left) { plays.push(card); left -= card.cost; }
    if (left <= 0) break;
  }
  return plays;
}

// One ring toss: dice 1–100 against the card's hit rate.
export function rollToss(card, rng = Math.random, sureHit = false) {
  const roll = 1 + Math.floor(rng() * 100);
  return { roll, hit: sureHit || roll <= card.hit };
}
