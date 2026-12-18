// Tidebound Duels rules engine: pure state transitions, no DOM.
// Signature rules the player plans around:
//  - Resonance: playing a card whose suit matches your previous card this
//    turn adds +3 to its number and grows the chain. Order your hand.
//  - The Tide: one suit is favoured each round and rotates in a fixed,
//    shown order. Favoured cards hit for +2. You can see next round's tide.
//  - Intent: the rival telegraphs next turn's plan (assault / bulwark /
//    venom / mend), so you can guard, shatter or race it.

import { SUIT_KEYS, buildDeck, cardById } from './cards.js';

export const MAX_HP = 50;
export const RIVAL_HP = 62; // Captain Vess is the house champion: tougher hull, same cards.
export const HAND_SIZE = 5;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFighter(name, rng, maxHp = MAX_HP) {
  return {
    name, hp: maxHp, maxHp, shield: 0, poison: 0,
    energy: 3, maxEnergy: 3, deck: buildDeck(rng), hand: [], discard: [],
    lastSuit: null, chain: 0, bestChain: 0, cardsPlayed: 0, damageDealt: 0,
  };
}

export function newMatch(seed = 1) {
  const rng = mulberry32(seed);
  const state = {
    rng, seed, round: 1, phase: 'title', // title | player | rival | over
    player: makeFighter('You', rng),
    rival: makeFighter('Captain Vess', rng, RIVAL_HP),
    tideIndex: Math.floor(rng() * 4),
    intent: 'assault',
    log: [], lastPlay: null, winner: null, score: 0,
  };
  drawCards(state, state.player, HAND_SIZE);
  drawCards(state, state.rival, HAND_SIZE);
  state.intent = chooseIntent(state);
  return state;
}

export const tideSuit = (state) => SUIT_KEYS[state.tideIndex % 4];
export const nextTideSuit = (state) => SUIT_KEYS[(state.tideIndex + 1) % 4];

export function drawCards(state, fighter, count) {
  for (let i = 0; i < count; i += 1) {
    if (fighter.deck.length === 0) {
      fighter.deck = fighter.discard;
      fighter.discard = [];
      for (let k = fighter.deck.length - 1; k > 0; k -= 1) {
        const j = Math.floor(state.rng() * (k + 1));
        [fighter.deck[k], fighter.deck[j]] = [fighter.deck[j], fighter.deck[k]];
      }
      if (fighter.deck.length === 0) return;
    }
    if (fighter.hand.length < 8) fighter.hand.push(fighter.deck.pop());
  }
}

// What a card would do right now, including resonance and tide bonuses.
export function previewPlay(state, fighter, card) {
  const resonance = fighter.lastSuit === card.suit;
  const tideBonus = tideSuit(state) === card.suit ? 2 : 0;
  const bonus = (resonance ? 3 : 0) + tideBonus;
  return { resonance, tideBonus, bonus, value: card.value + bonus };
}

function applyDamage(state, attacker, defender, amount, events) {
  const blocked = Math.min(defender.shield, amount);
  defender.shield -= blocked;
  const through = amount - blocked;
  defender.hp = Math.max(0, defender.hp - through);
  attacker.damageDealt += through;
  events.push({ type: 'damage', who: defender === state.player ? 'player' : 'rival', amount: through, blocked });
  if (defender.hp <= 0) finishMatch(state, attacker === state.player ? 'player' : 'rival');
  return through;
}

export function playCard(state, side, handIndex) {
  const fighter = state[side];
  const foe = side === 'player' ? state.rival : state.player;
  const cardId = fighter.hand[handIndex];
  if (!cardId || state.phase === 'over') return [];
  const card = cardById(cardId);
  if (card.cost > fighter.energy) return [];
  const { resonance, bonus, value } = previewPlay(state, fighter, card);
  fighter.energy -= card.cost;
  fighter.hand.splice(handIndex, 1);
  fighter.discard.push(cardId);
  fighter.chain = resonance ? fighter.chain + 1 : 1;
  fighter.bestChain = Math.max(fighter.bestChain, fighter.chain);
  fighter.lastSuit = card.suit;
  fighter.cardsPlayed += 1;
  const events = [{ type: 'play', side, card, resonance, bonus, chain: fighter.chain }];

  if (card.kind === 'hit') applyDamage(state, fighter, foe, value, events);
  else if (card.kind === 'shatter') {
    applyDamage(state, fighter, foe, value + (foe.shield > 0 ? 6 : 0), events);
  } else if (card.kind === 'drain') {
    applyDamage(state, fighter, foe, value, events);
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + 4 + (resonance ? 2 : 0));
    events.push({ type: 'heal', side, amount: 4 + (resonance ? 2 : 0) });
  } else if (card.kind === 'guard') {
    fighter.shield += value;
    events.push({ type: 'shield', side, amount: value });
    if (card.id === 'static-veil') drawCards(state, fighter, 1);
  } else if (card.kind === 'mend') {
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + value);
    events.push({ type: 'heal', side, amount: value });
  } else if (card.kind === 'venom') {
    foe.poison += value;
    events.push({ type: 'poison', side, amount: value });
  } else if (card.kind === 'surge') {
    fighter.energy += 1;
    drawCards(state, fighter, 1);
    events.push({ type: 'surge', side, amount: 1 });
  }
  state.lastPlay = { side, card, resonance, chain: fighter.chain };
  pushLog(state, `${fighter.name}: ${card.name}${resonance ? ` — resonance x${fighter.chain}!` : ''}`);
  updateScore(state);
  return events;
}

function pushLog(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 6);
}

function updateScore(state) {
  const p = state.player;
  state.score = p.damageDealt * 10 + p.bestChain * 25 + Math.max(0, p.hp) * 5
    + (state.winner === 'player' ? 500 : 0);
}

function finishMatch(state, winner) {
  state.phase = 'over';
  state.winner = winner;
  updateScore(state);
}

export function startPlayerTurn(state) {
  const p = state.player;
  p.shield = 0;
  if (p.poison > 0) {
    p.hp = Math.max(0, p.hp - p.poison);
    pushLog(state, `Poison bites you for ${p.poison}.`);
    p.poison = Math.max(0, p.poison - 1);
    if (p.hp <= 0) { finishMatch(state, 'rival'); return; }
  }
  p.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  p.energy = p.maxEnergy;
  p.lastSuit = null;
  p.chain = 0;
  drawCards(state, p, Math.max(0, HAND_SIZE - p.hand.length));
  state.phase = 'player';
}

export function endPlayerTurn(state) {
  state.phase = 'rival';
  state.rival.shield = 0; // her shield covered your turn; now it lapses
  state.rival.lastSuit = null;
  state.rival.chain = 0;
}

// The rival telegraphs a plan; its hand is then played to match the plan,
// favouring resonance order and the favoured tide suit.
export function chooseIntent(state) {
  const r = state.rival;
  if (r.hp <= 14 && state.rng() < 0.75) return 'mend';
  if (state.player.shield >= 10 && state.rng() < 0.8) return 'shatter';
  const roll = state.rng();
  if (roll < 0.45) return 'assault';
  if (roll < 0.65) return 'bulwark';
  if (roll < 0.85) return 'venom';
  return 'mend';
}

export const INTENT_LABEL = {
  assault: '⚔ Assault — heavy damage coming',
  bulwark: '🛡 Bulwark — will raise a big shield',
  venom: '☠ Venom — poison incoming',
  mend: '✚ Mend — will heal itself',
  shatter: '💥 Shatter — breaks your shield',
};

const INTENT_KINDS = {
  assault: ['hit', 'shatter', 'drain'],
  bulwark: ['guard', 'mend'],
  venom: ['venom', 'hit'],
  mend: ['mend', 'guard', 'drain'],
  shatter: ['shatter', 'hit'],
};

// One rival card per call so the UI can animate them one by one.
// Returns events, or null when the rival is done.
export function rivalStep(state) {
  const r = state.rival;
  if (state.phase === 'over') return null;
  if (r.energy <= 0 || r.hand.length === 0) return null;
  const wanted = INTENT_KINDS[state.intent] || ['hit'];
  let best = -1;
  let bestScore = -Infinity;
  r.hand.forEach((id, i) => {
    const card = cardById(id);
    if (card.cost > r.energy) return;
    const { value, resonance } = previewPlay(state, r, card);
    let score = value + (resonance ? 4 : 0) - card.cost;
    if (wanted.includes(card.kind)) score += 9;
    if (card.kind === 'mend' && r.hp > r.maxHp - 8) score -= 12;
    if (card.kind === 'guard' && r.shield > 12) score -= 6;
    if ((card.kind === 'hit' || card.kind === 'shatter') && value >= state.player.hp + state.player.shield) score += 30; // take the kill
    if (card.kind === 'venom' && state.player.poison >= 6) score -= 5;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  if (best < 0) return null;
  // Stop early sometimes so the rival is beatable and turns stay snappy.
  if (bestScore < 2 && state.rng() < 0.35) return null; // she seldom wastes a turn
  return playCard(state, 'rival', best);
}

export function finishRivalTurn(state) {
  if (state.phase === 'over') return;
  const r = state.rival;
  if (r.poison > 0) {
    r.hp = Math.max(0, r.hp - r.poison);
    pushLog(state, `Poison bites Captain Vess for ${r.poison}.`);
    r.poison = Math.max(0, r.poison - 1);
    if (r.hp <= 0) { finishMatch(state, 'player'); return; }
  }
  r.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  r.energy = r.maxEnergy;
  drawCards(state, r, Math.max(0, HAND_SIZE - r.hand.length));
  state.round += 1;
  state.tideIndex += 1;
  state.intent = chooseIntent(state);
  startPlayerTurn(state);
}
