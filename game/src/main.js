// Tidebound Duels entry point: input, turn flow, sea backdrop, screenshot scenes.
import {
  endPlayerTurn, finishRivalTurn, newMatch, playCard, rivalStep, startPlayerTurn,
} from './engine.js';
import { cardById } from './cards.js';
import { renderEnd, renderTable, renderTitle } from './render.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let state = newMatch(seed);
let floaters = '';
let busy = false;

function announce(text) { status.textContent = text; }

function draw() {
  if (state.phase === 'title') app.innerHTML = renderTitle(state);
  else if (state.phase === 'over') app.innerHTML = renderEnd(state);
  else app.innerHTML = renderTable(state, { floaters });
  bindButtons();
}

function bindButtons() {
  const start = document.getElementById('start-btn');
  if (start) start.addEventListener('click', startMatch);
  const again = document.getElementById('again-btn');
  if (again) again.addEventListener('click', () => { state = newMatch(seed + state.round + 1); startMatch(); });
  const restart = document.getElementById('restart-btn');
  if (restart) restart.addEventListener('click', () => { state = newMatch(seed + Date.now() % 997); startMatch(); });
  const end = document.getElementById('end-turn-btn');
  if (end) end.addEventListener('click', onEndTurn);
  app.querySelectorAll('.player-hand .card').forEach((el) => {
    el.addEventListener('click', () => onPlayCard(Number(el.dataset.handIndex)));
  });
}

function startMatch() {
  state.phase = 'player';
  startPlayerTurn(state);
  sfx.deal();
  announce('Your turn. Play cards with the mouse or keys 1 to 5.');
  draw();
}

function showEvents(events) {
  floaters = events.map((ev, i) => {
    const left = 38 + i * 13;
    if (ev.type === 'damage' && ev.amount > 0) {
      sfx.hit();
      return `<span class="floater" style="left:${left}%;color:${ev.who === 'rival' ? '#ffd166' : '#ff8fa3'}">-${ev.amount}</span>`;
    }
    if (ev.type === 'heal') { sfx.heal(); return `<span class="floater" style="left:${left}%;color:#7dff9a">+${ev.amount} ♥</span>`; }
    if (ev.type === 'shield') { sfx.shield(); return `<span class="floater" style="left:${left}%;color:#9ad1ff">🛡 +${ev.amount}</span>`; }
    if (ev.type === 'poison') { sfx.poison(); return `<span class="floater" style="left:${left}%;color:#d9a8ff">☠ ${ev.amount}</span>`; }
    if (ev.type === 'surge') { sfx.surge(); return `<span class="floater" style="left:${left}%;color:#ffe29a">⚡ +1</span>`; }
    return '';
  }).join('');
  if (events.some((e) => e.type === 'damage' && e.who === 'player' && e.amount >= 8)) {
    app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
  }
}

function checkOver() {
  if (state.phase !== 'over') return false;
  if (state.winner === 'player') sfx.win(); else sfx.lose();
  announce(state.winner === 'player' ? 'Victory!' : 'Defeat.');
  draw();
  return true;
}

function onPlayCard(index) {
  if (busy || state.phase !== 'player') return;
  const card = cardById(state.player.hand[index] || '');
  if (!card || card.cost > state.player.energy) return;
  const events = playCard(state, 'player', index);
  sfx.play(state.player.chain);
  showEvents(events);
  announce(`Played ${card.name}.`);
  draw();
  checkOver();
}

async function onEndTurn() {
  if (busy || state.phase !== 'player') return;
  busy = true;
  endPlayerTurn(state);
  floaters = '';
  draw();
  await sleep(650);
  let guard = 0;
  while (guard < 8) {
    guard += 1;
    const events = rivalStep(state);
    if (!events) break;
    sfx.play(state.rival.chain);
    showEvents(events);
    draw();
    if (checkOver()) { busy = false; return; }
    await sleep(820);
  }
  finishRivalTurn(state);
  floaters = '';
  busy = false;
  if (!checkOver()) { announce(`Round ${state.round}. Your turn.`); draw(); }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (state.phase === 'title' || state.phase === 'over')) {
    if (state.phase === 'over') state = newMatch(seed + state.round + 1);
    startMatch();
  } else if (e.key === ' ' && state.phase === 'player') {
    e.preventDefault();
    onEndTurn();
  } else if (/^[1-8]$/.test(e.key) && state.phase === 'player') {
    onPlayCard(Number(e.key) - 1);
  } else if ((e.key === 'r' || e.key === 'R') && state.phase !== 'title') {
    state = newMatch(seed + Date.now() % 997);
    startMatch();
  }
});

// Animated moonlit sea behind the table (canvas, no assets).
function paintSea() {
  const canvas = document.getElementById('sea');
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 137.5) % 1, y: (i * 89.3) % 0.45, r: (i % 3) * 0.6 + 0.6,
  }));
  function frame(t) {
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t / 900 + s.x * 9));
      ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let layer = 0; layer < 3; layer += 1) {
      ctx.fillStyle = ['rgba(18,80,120,.35)', 'rgba(14,64,100,.45)', 'rgba(8,44,74,.6)'][layer];
      ctx.beginPath();
      const base = h * (0.78 + layer * 0.07);
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 24) {
        ctx.lineTo(x, base + Math.sin(x / 130 + t / (700 + layer * 260)) * (9 + layer * 4));
      }
      ctx.lineTo(w, h);
      ctx.closePath(); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Deterministic scenes for the entry screenshots (?shot=battle|title|victory|defeat).
function stageShot(kind) {
  state = newMatch(seed);
  if (kind === 'title') { state.phase = 'title'; draw(); return; }
  startMatch();
  if (kind === 'battle') {
    state.round = 4;
    state.player.hp = 31; state.player.shield = 7; state.player.energy = 4; state.player.maxEnergy = 5;
    state.rival.hp = 26; state.rival.shield = 5; state.rival.poison = 3;
    state.player.hand = ['pyre-heart', 'cinder-jab', 'moonwell', 'oakwall', 'tempest'];
    state.player.lastSuit = 'ember'; state.player.chain = 2; state.player.bestChain = 2;
    state.lastPlay = { side: 'player', card: cardById('flare-lance'), resonance: true, chain: 2 };
    state.intent = 'assault';
    state.log = ['You: Flare Lance — resonance x2!', 'Captain Vess: Tide Shell', 'You: Ash Venom'];
    state.score = 640;
    floaters = '<span class="floater" style="left:46%;color:#ffd166">-13</span>';
    draw();
  } else if (kind === 'victory' || kind === 'defeat') {
    state.round = 9;
    state.player.bestChain = 4;
    state.player.damageDealt = kind === 'victory' ? 58 : 39;
    state.player.hp = kind === 'victory' ? 18 : 0;
    state.rival.hp = kind === 'victory' ? 0 : 14;
    state.winner = kind === 'victory' ? 'player' : 'rival';
    state.phase = 'over';
    state.score = kind === 'victory' ? 1415 : 640;
    draw();
  }
  window.__shotReady = true;
}

paintSea();
if (params.get('shot')) stageShot(params.get('shot'));
else { draw(); window.__shotReady = true; }
