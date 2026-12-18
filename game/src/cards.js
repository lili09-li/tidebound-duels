// Card catalogue for Tidebound Duels: four suits told apart by colour AND shape.
// Ember = triangle, Tide = circle, Grove = diamond, Storm = star.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff6b4a', deep: '#7a2413', tag: 'burn bright' },
  tide:  { name: 'Tide',  glyph: '●', color: '#38b6ff', deep: '#0d3d63', tag: 'flow and mend' },
  grove: { name: 'Grove', glyph: '◆', color: '#57d977', deep: '#14532a', tag: 'root and shield' },
  storm: { name: 'Storm', glyph: '✦', color: '#c792ff', deep: '#3d1a63', tag: 'strike twice' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// kind: hit (damage), guard (shield), mend (heal), venom (poison stacks),
// surge (energy + draw), drain (damage + heal), shatter (damage, bonus vs shield)
export const CARDS = [
  { id: 'cinder-jab',    name: 'Cinder Jab',    suit: 'ember', cost: 1, kind: 'hit',     value: 6,  text: 'Deal 6 damage.' },
  { id: 'flare-lance',   name: 'Flare Lance',   suit: 'ember', cost: 2, kind: 'hit',     value: 10, text: 'Deal 10 damage.' },
  { id: 'pyre-heart',    name: 'Pyre Heart',    suit: 'ember', cost: 3, kind: 'hit',     value: 16, text: 'Deal 16 damage.' },
  { id: 'ember-ward',    name: 'Ember Ward',    suit: 'ember', cost: 1, kind: 'guard',   value: 7,  text: 'Gain 7 shield.' },
  { id: 'ash-venom',     name: 'Ash Venom',     suit: 'ember', cost: 1, kind: 'venom',   value: 3,  text: 'Poison 3: foe loses 3 HP each turn.' },
  { id: 'kindle',        name: 'Kindle',        suit: 'ember', cost: 0, kind: 'surge',   value: 1,  text: '+1 energy. Draw 1.' },

  { id: 'wave-slap',     name: 'Wave Slap',     suit: 'tide',  cost: 1, kind: 'hit',     value: 5,  text: 'Deal 5 damage.' },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  cost: 2, kind: 'drain',   value: 7,  text: 'Deal 7. Heal 4.' },
  { id: 'moonwell',      name: 'Moonwell',      suit: 'tide',  cost: 2, kind: 'mend',    value: 11, text: 'Heal 11 HP.' },
  { id: 'tide-shell',    name: 'Tide Shell',    suit: 'tide',  cost: 1, kind: 'guard',   value: 8,  text: 'Gain 8 shield.' },
  { id: 'riptide',       name: 'Riptide',       suit: 'tide',  cost: 3, kind: 'hit',     value: 14, text: 'Deal 14 damage.' },
  { id: 'drift',         name: 'Drift',         suit: 'tide',  cost: 0, kind: 'surge',   value: 1,  text: '+1 energy. Draw 1.' },

  { id: 'thorn-spear',   name: 'Thorn Spear',   suit: 'grove', cost: 1, kind: 'hit',     value: 6,  text: 'Deal 6 damage.' },
  { id: 'oakwall',       name: 'Oakwall',       suit: 'grove', cost: 2, kind: 'guard',   value: 13, text: 'Gain 13 shield.' },
  { id: 'sap-mend',      name: 'Sap Mend',      suit: 'grove', cost: 1, kind: 'mend',    value: 7,  text: 'Heal 7 HP.' },
  { id: 'briar-hex',     name: 'Briar Hex',     suit: 'grove', cost: 2, kind: 'venom',   value: 5,  text: 'Poison 5: foe loses 5 HP each turn.' },
  { id: 'root-crush',    name: 'Root Crush',    suit: 'grove', cost: 3, kind: 'shatter', value: 11, text: 'Deal 11. +6 vs shield.' },
  { id: 'seedling',      name: 'Seedling',      suit: 'grove', cost: 0, kind: 'guard',   value: 4,  text: 'Gain 4 shield.' },

  { id: 'spark-fang',    name: 'Spark Fang',    suit: 'storm', cost: 1, kind: 'hit',     value: 7,  text: 'Deal 7 damage.' },
  { id: 'gale-cut',      name: 'Gale Cut',      suit: 'storm', cost: 2, kind: 'shatter', value: 9,  text: 'Deal 9. +6 vs shield.' },
  { id: 'tempest',       name: 'Tempest',       suit: 'storm', cost: 3, kind: 'hit',     value: 15, text: 'Deal 15 damage.' },
  { id: 'static-veil',   name: 'Static Veil',   suit: 'storm', cost: 1, kind: 'guard',   value: 6,  text: 'Gain 6 shield. Draw 1.' },
  { id: 'storm-drain',   name: 'Storm Drain',   suit: 'storm', cost: 2, kind: 'drain',   value: 8,  text: 'Deal 8. Heal 4.' },
  { id: 'updraft',       name: 'Updraft',       suit: 'storm', cost: 0, kind: 'surge',   value: 1,  text: '+1 energy. Draw 1.' },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// A 32-card duelling deck: all 24 designs once, plus a second copy of the cheap core.
export function buildDeck(rng) {
  const ids = CARDS.map((c) => c.id);
  const extra = ['cinder-jab', 'wave-slap', 'thorn-spear', 'spark-fang',
                 'ember-ward', 'tide-shell', 'seedling', 'static-veil'];
  const deck = [...ids, ...extra].slice(0, 32);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
