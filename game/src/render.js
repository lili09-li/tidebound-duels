// DOM rendering for Tidebound Duels: title, table, hands, end screens.
// Cards are real DOM so values stay crisp and readable at thumbnail size.

import { SUITS, cardById } from './cards.js';
import { INTENT_LABEL, nextTideSuit, previewPlay, tideSuit } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(state, fighter, cardId, opts = {}) {
  const card = cardById(cardId);
  const suit = SUITS[card.suit];
  const { resonance, tideBonus, value } = previewPlay(state, fighter, card);
  const affordable = card.cost <= fighter.energy;
  const classes = ['card', `suit-${card.suit}`];
  if (opts.faceDown) classes.push('face-down');
  if (opts.playable && affordable) classes.push('playable');
  if (opts.playable && !affordable) classes.push('unaffordable');
  if (resonance && opts.playable) classes.push('resonant');
  if (opts.mini) classes.push('mini');
  if (opts.faceDown) {
    return `<div class="${classes.join(' ')}" aria-hidden="true">
      <div class="card-back-glyph">≋</div><div class="card-back-name">TIDEBOUND</div></div>`;
  }
  const bonusNote = value !== card.value
    ? `<span class="bonus">→ ${value}${resonance ? ' resonance!' : ''}${tideBonus ? ' tide' : ''}</span>` : '';
  return `<button type="button" class="${classes.join(' ')}" data-hand-index="${opts.index ?? ''}"
      style="--suit:${suit.color};--deep:${suit.deep}"
      aria-label="${esc(card.name)}, cost ${card.cost}, ${esc(card.text)}">
    <span class="card-top"><span class="cost" title="Energy cost">${card.cost}</span>
      <span class="suit-glyph" title="${suit.name}">${suit.glyph}</span></span>
    <span class="card-art art-${card.kind}">${suit.glyph}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-value">${card.value}${bonusNote}</span>
    <span class="card-text">${esc(card.text)}</span>
    <span class="card-suit">${suit.name} · ${suit.tag}</span>
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ''}
  </button>`;
}

function fighterBar(state, side) {
  const f = state[side];
  const pct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
  const pips = Array.from({ length: f.maxEnergy }, (_, i) =>
    `<span class="pip${i < f.energy ? ' on' : ''}"></span>`).join('');
  return `<div class="fighter ${side}">
    <div class="fighter-head">
      <span class="fighter-name">${side === 'rival' ? '⚓' : '🧭'} ${esc(f.name)}</span>
      <span class="hp-num">♥ ${f.hp}<small>/${f.maxHp}</small></span>
      ${f.shield ? `<span class="badge shield-badge">🛡 ${f.shield}</span>` : ''}
      ${f.poison ? `<span class="badge poison-badge">☠ ${f.poison}</span>` : ''}
      <span class="energy" title="Energy">${pips}</span>
      <span class="pile">🂠 ${f.deck.length} · discard ${f.discard.length}</span>
    </div>
    <div class="hp-bar"><div class="hp-fill ${pct <= 30 ? 'low' : ''}" style="width:${pct}%"></div></div>
  </div>`;
}

function tideBanner(state) {
  const now = SUITS[tideSuit(state)];
  const next = SUITS[nextTideSuit(state)];
  return `<div class="tide-banner" title="Favoured suit deals +2. It rotates every round.">
    <span class="tide-label">TIDE</span>
    <span class="tide-now" style="color:${now.color}">${now.glyph} ${now.name} +2</span>
    <span class="tide-next">next ${next.glyph} ${next.name}</span>
  </div>`;
}

export function renderTitle(state) {
  const suitRow = Object.values(SUITS).map((s) =>
    `<span class="title-suit" style="color:${s.color}">${s.glyph} ${s.name}</span>`).join('');
  const sample = ['pyre-heart', 'moonwell', 'oakwall', 'tempest']
    .map((id, i) => cardHtml(state, state.player, id, { index: i })).join('');
  return `<section class="screen title-screen">
    <h1 class="game-title">TIDEBOUND<br><span>DUELS</span></h1>
    <p class="tagline">A resonance card duel against Captain Vess. Chain one suit to
      amplify every card, ride the rotating tide, and read her telegraphed intent.</p>
    <div class="title-suits">${suitRow}</div>
    <div class="title-cards">${sample}</div>
    <button id="start-btn" class="big-btn" type="button">⚔ &nbsp;Start the duel&nbsp; <small>(Enter)</small></button>
    <p class="howto">Click a card or press <b>1–5</b> to play it · <b>Space</b> ends your turn ·
      same suit twice = <b>resonance +3</b> · favoured tide suit = <b>+2</b></p>
  </section>`;
}

export function renderTable(state, ui) {
  const rivalHand = state.rival.hand.map((id, i) =>
    cardHtml(state, state.rival, id, { faceDown: true, index: i })).join('');
  const playerHand = state.player.hand.map((id, i) =>
    cardHtml(state, state.player, id, {
      index: i, playable: state.phase === 'player', keyHint: i + 1,
    })).join('');
  const last = state.lastPlay
    ? cardHtml(state, state[state.lastPlay.side], state.lastPlay.card.id, { mini: true })
    : '<div class="last-empty">No card played yet</div>';
  const chain = state.player.chain > 1
    ? `<div class="chain-banner">RESONANCE ×${state.player.chain}</div>` : '';
  const log = state.log.map((l) => `<div>${esc(l)}</div>`).join('');
  return `<section class="screen table-screen">
    <header class="top-bar">
      <span class="brand">≋ TIDEBOUND DUELS</span>
      <span class="round-pill">Round ${state.round}</span>
      ${tideBanner(state)}
      <span class="score-pill">Score ${state.score}</span>
      <button id="restart-btn" class="small-btn" type="button">↻ Restart</button>
    </header>
    ${fighterBar(state, 'rival')}
    <div class="rival-row">
      <div class="hand rival-hand">${rivalHand}</div>
      <div class="intent" title="What Captain Vess plans next turn">
        <span class="intent-label">CAPTAIN VESS INTENDS</span>
        <span class="intent-text">${INTENT_LABEL[state.intent]}</span>
      </div>
    </div>
    <div class="table-middle">
      <div class="last-play"><span class="last-label">LAST PLAYED</span>${last}</div>
      <div class="table-center">${chain}
        <div class="turn-banner">${state.phase === 'player' ? 'Your turn — chain a suit!' : 'Captain Vess is playing…'}</div>
        <div class="floaters">${ui.floaters}</div>
      </div>
      <div class="battle-log">${log}</div>
    </div>
    ${fighterBar(state, 'player')}
    <div class="player-row">
      <div class="hand player-hand">${playerHand || '<div class="empty-hand">Hand empty — end your turn</div>'}</div>
      <button id="end-turn-btn" class="big-btn end-btn" type="button"
        ${state.phase !== 'player' ? 'disabled' : ''}>End turn ⏎<small>Space</small></button>
    </div>
  </section>`;
}

export function renderEnd(state) {
  const won = state.winner === 'player';
  const p = state.player;
  const r = state.rival;
  return `<section class="screen end-screen ${won ? 'victory' : 'defeat'}">
    <div class="end-glyph">${won ? '🏆' : '🌊'}</div>
    <h1 class="end-title">${won ? 'VICTORY!' : 'DEFEAT'}</h1>
    <p class="end-line">${won
      ? 'Captain Vess strikes her colours. The tide is yours.'
      : 'The sea takes another duellist. Captain Vess sails on.'}</p>
    <div class="end-stats">
      <div><b>${state.score}</b><span>final score</span></div>
      <div><b>${state.round}</b><span>rounds</span></div>
      <div><b>×${p.bestChain}</b><span>best resonance</span></div>
      <div><b>${p.damageDealt}</b><span>damage dealt</span></div>
      <div><b>♥ ${p.hp} – ${r.hp}</b><span>final life</span></div>
    </div>
    <button id="again-btn" class="big-btn" type="button">↻ &nbsp;Duel again&nbsp; <small>(Enter)</small></button>
  </section>`;
}
