// You run a night-market stall. Three alleys score three different ways;
// win two alleys to win the night. 60 cards, 12 stall rivals, 3 alleys.
import { ALLEYS, CARDS, RIVALS, NIGHTS, cardById, keywords, rarity } from './cards.js';
import {
  ROUNDS, HAND_SIZE, ENERGY_PER_ROUND, TEA_BAND,
  playerDeck, rivalDeck, alleyScore, sweetness, alleyLeaders,
  matchResult, rivalIntent, rivalPlays, rollToss,
} from './rules.js';
import { alleyOf, esc, cardArt, handCard, cardBack, alleyPanel, streetBackdrop, bigValue, portrait } from './render.js';
import { sfx } from './sound.js';

const app = document.getElementById('app');
const $ = (sel) => app.querySelector(sel);

const state = {
  screen: 'title', // title | map | battle | collection | result
  progress: loadProgress(),
  rivalIndex: 0,
  collectionFilter: 'all',
  match: null,
};

function loadProgress() {
  try { return Math.min(12, Math.max(0, Number(localStorage.getItem('nms-progress')) || 0)); }
  catch { return 0; }
}
function saveProgress() {
  try { localStorage.setItem('nms-progress', String(state.progress)); } catch { /* offline file */ }
}

function emptyBoard() {
  return {
    grill: { you: [], rival: [] },
    tea: { you: [], rival: [] },
    ring: { you: [], rival: [] },
  };
}
function emptyBonus() {
  return { grill: { you: 0, rival: 0 }, tea: { you: 0, rival: 0 }, ring: { you: 0, rival: 0 } };
}

function log(match, text, kind = '') {
  match.log.unshift({ text, kind });
  match.log = match.log.slice(0, 7);
}

function draw(match, side, count) {
  const deck = side === 'you' ? match.deck : match.rivalDeck;
  const hand = side === 'you' ? match.hand : match.rivalHand;
  for (let i = 0; i < count && deck.length && hand.length < 8; i++) hand.push(deck.pop());
}

function startMatch(rivalIndex) {
  const rival = RIVALS[rivalIndex];
  const match = {
    rival, rivalIndex, round: 1, energy: ENERGY_PER_ROUND,
    deck: playerDeck(), rivalDeck: rivalDeck(rival),
    hand: [], rivalHand: [], board: emptyBoard(), bonus: emptyBonus(),
    intent: rivalIntent(rival, 1), log: [], phase: 'play',
    blockedAlley: null, sureHit: false, banner: '', result: null, selected: -1,
  };
  // 12 rivals x 12 nights = 144 procedural duels: tonight's modifier is
  // seeded by rival + duel count and boosts one alley for both stalls.
  let duelCount = 0;
  try { duelCount = Number(localStorage.getItem('nms-duels')) || 0; localStorage.setItem('nms-duels', String(duelCount + 1)); } catch { /* offline */ }
  match.night = NIGHTS[(rivalIndex * 5 + duelCount) % NIGHTS.length];
  match.bonus[match.night.alley].you += match.night.bonus;
  match.bonus[match.night.alley].rival += match.night.bonus;
  draw(match, 'you', HAND_SIZE);
  draw(match, 'rival', HAND_SIZE);
  log(match, `ROUND 1 · ${rival.en}: "${rival.line}"`, 'head');
  log(match, `${match.night.name} — ${match.night.desc}`, 'intent');
  log(match, `Rival intent: attack ${alleyOf(match.intent.alley).en}, expected +${match.intent.expected}`, 'intent');
  state.match = match;
  state.rivalIndex = rivalIndex;
  state.screen = 'battle';
  sfx.deal();
  render();
}

function scores(match) {
  const out = {};
  for (const a of ALLEYS) {
    out[a.id] = {
      you: alleyScore(a.id, match.board[a.id].you, match.bonus[a.id].you),
      rival: alleyScore(a.id, match.board[a.id].rival, match.bonus[a.id].rival),
    };
  }
  return out;
}

function applyShout(match, card) {
  sfx.shout();
  if (card.effect === 'draw') { draw(match, 'you', 2); log(match, `Loud Hawking! You draw 2 cards`, 'you'); }
  if (card.effect === 'samples') {
    for (const a of ALLEYS) match.bonus[a.id].you += 2;
    log(match, `Free Samples: +2 popularity in every alley`, 'you');
  }
  if (card.effect === 'block') {
    match.blockedAlley = match.intent.alley;
    log(match, `Queue Plants block ${alleyOf(match.blockedAlley).en} — rival locked out this round!`, 'you');
  }
  if (card.effect === 'energy') { match.energy += 2; log(match, `Flash Discount: +2 prep energy`, 'you'); }
  if (card.effect === 'lantern') {
    const s = scores(match);
    const best = ALLEYS.map((a) => a.id).sort((x, y) => (s[y].you - s[y].rival) - (s[x].you - s[x].rival))[0];
    match.bonus[best].you += 5;
    log(match, `Lantern Show lights ${alleyOf(best).en}: +5 popularity`, 'you');
  }
  if (card.effect === 'surehit') { match.sureHit = true; log(match, `Toss Coaching: your next ring toss always lands`, 'you'); }
}

function playCard(index) {
  const match = state.match;
  if (!match || match.phase !== 'play') return;
  const card = cardById(match.hand[index]);
  if (!card) return;
  if (card.cost > match.energy) {
    log(match, `Not enough prep energy: ${card.en} costs ${card.cost}, you have ${match.energy}`, 'warn');
    render();
    return;
  }
  match.hand.splice(index, 1);
  match.energy -= card.cost;
  match.selected = -1;
  if (card.alley === 'shout') {
    applyShout(match, card);
  } else {
    match.board[card.alley].you.push({ card, pending: card.alley === 'ring', sure: match.sureHit && card.alley === 'ring' });
    if (card.alley === 'ring') match.sureHit = false;
    sfx.play();
    log(match, `You play ${card.en} in ${alleyOf(card.alley).en} (${card.value}${card.alley === 'tea' ? ' sweetness' : ' pts'})`, 'you');
  }
  render();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  const match = state.match;
  if (!match || match.phase !== 'play') return;
  match.phase = 'rival';
  match.banner = `${match.rival.en} is playing…`;
  render();
  await wait(650);

  const usable = match.rivalHand.filter((id) => cardById(id).alley !== match.blockedAlley);
  const plays = rivalPlays(usable, match.intent);
  for (const card of plays) {
    match.rivalHand.splice(match.rivalHand.indexOf(card.id), 1);
    match.board[card.alley].rival.push({ card, pending: card.alley === 'ring' });
    log(match, `${match.rival.en} plays ${card.en} in ${alleyOf(card.alley).en} (${card.value})`, 'rival');
    sfx.deal();
    render();
    await wait(420);
  }
  if (match.blockedAlley) log(match, `${alleyOf(match.blockedAlley).en} is jammed with a queue — rival detours`, 'you');
  match.blockedAlley = null;

  // Ring alley settles: every pending toss rolls against its hit rate.
  const pending = [
    ...match.board.ring.you.filter((p) => p.pending).map((p) => ({ p, side: 'You' })),
    ...match.board.ring.rival.filter((p) => p.pending).map((p) => ({ p, side: match.rival.en })),
  ];
  if (pending.length) {
    match.phase = 'settling';
    match.banner = 'RING TOSS SETTLING — DICE DECIDE THE CROWD!';
    sfx.dice();
    render();
    await wait(800);
    for (const { p, side } of pending) {
      const { roll, hit } = rollToss(p.card, Math.random, p.sure);
      p.pending = false; p.roll = roll; p.hit = hit;
      log(match, `Ring dice ${roll} vs ${p.card.hit}% hit rate: ${side} ${p.card.en} ${hit ? `LANDS! +${p.card.value} popularity` : 'misses, +1 onlooker'}`, hit ? 'hit' : 'miss');
      if (hit) sfx.hit(); else sfx.miss();
      render();
      await wait(520);
    }
  }
  match.banner = '';

  if (match.round >= ROUNDS) return finishMatch();
  match.round += 1;
  match.energy = ENERGY_PER_ROUND;
  draw(match, 'you', HAND_SIZE - match.hand.length);
  draw(match, 'rival', HAND_SIZE - match.rivalHand.length);
  match.intent = rivalIntent(match.rival, match.round);
  match.phase = 'play';
  log(match, `ROUND ${match.round} · prep energy refilled`, 'head');
  log(match, `Rival intent: attack ${alleyOf(match.intent.alley).en}, expected +${match.intent.expected}`, 'intent');
  sfx.deal();
  render();
}

function finishMatch() {
  const match = state.match;
  match.phase = 'over';
  match.result = matchResult(match.board, match.bonus);
  if (match.result.winner === 'you') {
    sfx.win();
    if (match.rivalIndex + 1 > state.progress) {
      state.progress = Math.min(12, match.rivalIndex + 1);
      saveProgress();
    }
  } else {
    sfx.lose();
  }
  state.screen = 'result';
  render();
}

// ---------- screens ----------

function titleScreen() {
  const alleyCards = ALLEYS.map((a) => `
    <div class="rule-card" style="--alley:${a.color};--deep:${a.deep}">
      <b>${a.zh}</b><small>${a.en}</small><span>${a.rule}</span>
    </div>`).join('');
  const rivalStrip = RIVALS.map((r, i) =>
    `<span class="rival-chip ${i < state.progress ? 'cleared' : ''}">${i + 1}. ${r.zh}</span>`).join('');
  return `<main class="screen title-screen">
    <div class="title-sign">
      <div class="title-kicker">THREE ALLEYS — WHOSE STALL BURNS BRIGHTEST?</div>
      <h1>NIGHT MARKET</h1>
      <div class="title-en">NIGHT MARKET SHOWDOWN</div>
      <div class="title-stats">60 CARDS · 12 RIVALS · 144 PROCEDURAL DUELS</div>
      <p class="title-story">You inherit a stall in the old-street night market and fight the
        vendor across the street for tonight's crowd. Grill scores raw points, Bubble Tea
        must land the sweetness band, Ring Toss settles by dice — <b>win 2 alleys, win the night</b>.</p>
      <div class="title-buttons">
        <button class="big-btn primary" data-action="map">CAMPAIGN · 12 RIVALS</button>
        <button class="big-btn" data-action="quick">QUICK DUEL</button>
        <button class="big-btn" data-action="collection">COLLECTION · 60</button>
      </div>
      <div class="rule-row">${alleyCards}</div>
      <div class="rival-strip">${rivalStrip}</div>
      <div class="keys-hint">Click a card to play · Keys 1-5 play · Space ends turn · C collection · M map</div>
    </div>
  </main>`;
}

function mapScreen() {
  const nodes = RIVALS.map((r, i) => {
    const cleared = i < state.progress;
    const current = i === state.progress;
    const locked = i > state.progress;
    const a = alleyOf(r.focus);
    return `<button class="stall-node ${cleared ? 'cleared' : ''} ${current ? 'current' : ''} ${locked ? 'locked' : ''}"
        data-action="fight" data-index="${i}" ${locked ? 'disabled' : ''} style="--alley:${a.color}">
      <span class="stall-awning"></span>
      <span class="stall-no">${i + 1}</span>
      ${portrait(r, 'stall-portrait')}<span class="stall-name">${r.en}</span>
      <span class="stall-shop">${r.stall}</span>
      <span class="stall-focus">${a.zh} FOCUS · POWER ${r.power}/7 · 12 NIGHTS</span>
      <span class="stall-state">${cleared ? '★ CLEARED' : current ? '▶ TONIGHT' : 'LOCKED'}</span>
    </button>`;
  }).join('');
  return `<main class="screen map-screen">
    <header class="screen-head">
      <div><h2>NIGHT MARKET STREET</h2>
      <div class="head-sub">NIGHT MARKET SHOWDOWN — 60 CARDS · 12 RIVALS · 144 PROCEDURAL DUELS</div></div>
      <div class="head-actions">
        <span class="progress-pill">CLEARED ${state.progress} / 12 STALLS</span>
        <button class="small-btn" data-action="collection">COLLECTION 60</button>
        <button class="small-btn" data-action="title">TITLE</button>
      </div>
    </header>
    <div class="street">${nodes}</div>
    <p class="map-note">Fight from the gate granny to the Night Market King. Every rival telegraphs an intent alley — defend it, or steal another.</p>
  </main>`;
}

function collectionScreen() {
  const filters = [['all', 'ALL 60'], ['grill', 'GRILL 18'], ['tea', 'TEA 18'], ['ring', 'RING 18'], ['shout', 'SHOUT 6']];
  const shown = CARDS.filter((c) => state.collectionFilter === 'all' || c.alley === state.collectionFilter);
  const cells = shown.map((c) => {
    const a = alleyOf(c.alley);
    return `<div class="dex-card alley-${c.alley}" style="--alley:${a.color};--deep:${a.deep}" title="${esc(c.note)}">
      <span class="dex-top"><b>${c.cost}</b><span>${a.zh}</span><b>${bigValue(c)}</b></span>
      ${cardArt(c)}
      <span class="dex-name">${esc(c.en)}</span>
      <span class="dex-kw">${keywords(c).join(' · ')}</span>
      <span class="dex-en">${rarity(c)} · ${c.alley === 'ring' ? `HIT ${c.hit}%` : `VAL ${c.value}`} · COST ${c.cost}</span>
    </div>`;
  }).join('');
  return `<main class="screen dex-screen">
    <header class="screen-head">
      <div><h2>COLLECTION · 60 CARDS</h2>
      <div class="head-sub">GRILL 18 · BUBBLE TEA 18 · RING TOSS 18 · SHOUT TRICKS 6 — the whole set is your deck</div></div>
      <div class="head-actions">
        ${filters.map(([id, label]) => `<button class="small-btn ${state.collectionFilter === id ? 'active' : ''}" data-action="filter" data-filter="${id}">${label}</button>`).join('')}
        <button class="small-btn" data-action="back">BACK</button>
      </div>
    </header>
    <div class="dex-grid">${cells}</div>
  </main>`;
}

function battleScreen() {
  const match = state.match;
  const s = scores(match);
  const leaders = alleyLeaders(match.board, match.bonus);
  const wonAlleys = Object.values(leaders).filter((l) => l === 'you').length;
  const lostAlleys = Object.values(leaders).filter((l) => l === 'rival').length;
  const intentAlley = alleyOf(match.intent.alley);
  const panels = ALLEYS.map((a) => {
    const extra = a.id === 'tea'
      ? `<span class="tea-meter">YOU ${sweetness(match.board.tea.you)} / RIVAL ${sweetness(match.board.tea.rival)} · ${TEA_BAND[0]}-${TEA_BAND[1]}</span>`
      : a.id === match.intent.alley
        ? `<span class="intent-tag">INTENT ▶ ATTACK HERE +${match.intent.expected}</span>` : '';
    return alleyPanel(a.id, match.board[a.id], s[a.id], leaders[a.id], extra);
  }).join('');
  const hand = match.hand.map((id, i) => {
    const card = cardById(id);
    return handCard(card, { index: i, selected: match.selected === i, playable: card.cost <= match.energy && match.phase === 'play' });
  }).join('');
  const logHtml = match.log.map((l) => `<div class="log-line log-${l.kind}">${esc(l.text)}</div>`).join('');
  return `<main class="screen battle-screen">
    <div class="showdown-banner"><span class="banner-title">NIGHT MARKET SHOWDOWN</span>
      <span class="banner-badge">60 CARDS</span><span class="banner-badge">18+18+18+6</span>
      <span class="banner-badge">12 RIVALS</span><span class="banner-badge">12 NIGHTS</span>
      <span class="banner-badge hot">144 DUELS</span><span class="banner-badge">5 ROUNDS</span>
      <span class="banner-badge">WIN 2/3 ALLEYS</span>
      <span class="banner-night">${esc(match.night.name)}: ${esc(match.night.desc)}</span></div>
    <header class="battle-head">
      <div class="versus">
        <span class="you-name">YOUR STALL</span>
        <span class="alley-tally" title="alleys won">ALLEYS ${wonAlleys} : ${lostAlleys}</span>
        ${portrait(match.rival, 'versus-portrait')}<span class="rival-name">${match.rival.en} · ${match.rival.stall}</span>
      </div>
      <div class="battle-meta">
        <span class="meta-pill">ROUND ${match.round} / ${ROUNDS}</span>
        <span class="meta-pill energy">PREP ENERGY ${'●'.repeat(match.energy)}${'○'.repeat(Math.max(0, ENERGY_PER_ROUND - match.energy))} ${match.energy}</span>
        <span class="meta-pill intent-pill" style="--alley:${intentAlley.color}">INTENT: ${intentAlley.zh} +${match.intent.expected}</span>
        <span class="meta-pill">DECK ${match.deck.length} · 60 CARDS</span>
        <button class="small-btn" data-action="mute">${sfx.isMuted() ? 'SOUND ON' : 'MUTE'}</button>
        <button class="small-btn" data-action="map">MAP</button>
      </div>
    </header>
    <div class="rival-hand-row">
      <span class="rival-hand-label">${match.rival.en}'s hand</span>
      ${match.rivalHand.map(() => cardBack()).join('')}
      <span class="rival-line">"${match.rival.line}"</span>
      ${match.banner ? `<span class="banner">${esc(match.banner)}</span>` : ''}
    </div>
    <div class="alleys">${panels}</div>
    <div class="battle-bottom">
      <div class="hand-row">${hand || '<span class="empty-hand">Hand empty — end turn to draw</span>'}</div>
      <div class="side-col">
        <button class="big-btn primary end-turn" data-action="end-turn" ${match.phase !== 'play' ? 'disabled' : ''}>
          ${match.round >= ROUNDS ? 'END TURN · SETTLE THE NIGHT' : 'END TURN ▶'}</button>
        <div class="stat-grid">
          <span><b>${s.grill.you + s.tea.you + s.ring.you}</b><small>CROWD</small></span>
          <span><b>${s.grill.rival + s.tea.rival + s.ring.rival}</b><small>RIVAL</small></span>
          <span><b>${wonAlleys}:${lostAlleys}</b><small>ALLEYS</small></span>
          <span><b>${match.round}/${ROUNDS}</b><small>ROUND</small></span>
          <span><b>${match.energy}</b><small>ENERGY</small></span>
          <span><b>+${match.intent.expected}</b><small>INTENT</small></span>
          <span><b>${match.deck.length}</b><small>DECK</small></span>
          <span><b>${match.rivalDeck.length}</b><small>R-DECK</small></span>
          <span><b>${match.hand.length}</b><small>HAND</small></span>
          <span><b>${match.rivalHand.length}</b><small>R-HAND</small></span>
          <span><b>+${match.night.bonus}</b><small>NIGHT</small></span>
          <span><b>144</b><small>DUELS</small></span>
        </div>
        <div class="battle-log"><div class="log-title">BATTLE LOG · INTENT ▶ ${intentAlley.zh} +${match.intent.expected}</div>${logHtml}</div>
      </div>
    </div>
  </main>`;
}

function resultScreen() {
  const match = state.match;
  const s = scores(match);
  const won = match.result.winner === 'you';
  const rows = ALLEYS.map((a) => {
    const leader = match.result.leaders[a.id];
    return `<div class="report-row lead-${leader}" style="--alley:${a.color}">
      <span class="report-alley">${a.zh}<small>${a.en}</small></span>
      <span class="report-score"><b>${s[a.id].you}</b> : <b>${s[a.id].rival}</b></span>
      <span class="report-verdict">${leader === 'you' ? 'YOUR ALLEY ★' : leader === 'rival' ? "RIVAL'S ALLEY" : 'DEAD HEAT'}</span>
      <span class="report-cards">YOU ${match.board[a.id].you.length} cards · RIVAL ${match.board[a.id].rival.length} cards</span>
    </div>`;
  }).join('');
  const isKing = match.rivalIndex === RIVALS.length - 1;
  return `<main class="screen result-screen">
    <div class="result-card ${won ? 'won' : 'lost'}">
      <div class="result-kicker">${won ? (isKing ? 'NIGHT MARKET KING' : 'STALL CHAMPION TONIGHT') : 'THE CROWD WENT ACROSS THE STREET'}</div>
      <h2>${won ? 'VICTORY! THREE-ALLEY REPORT' : 'DEFEAT · THREE-ALLEY REPORT'}</h2>
      <p class="result-sub">vs ${match.rival.en} (${match.rival.stall}) — alleys ${match.result.won} : ${match.result.lost}.
        ${won ? 'Two alleys taken — the whole street glows for you.' : 'Rival took two alleys. Read the intent, guard the sweetness band, save your sure hit.'}</p>
      <div class="report">${rows}</div>
      <div class="title-buttons">
        ${won && !isKing ? `<button class="big-btn primary" data-action="next-rival">NEXT RIVAL ▶ ${RIVALS[match.rivalIndex + 1].en}</button>` : ''}
        <button class="big-btn ${won && !isKing ? '' : 'primary'}" data-action="rematch">REMATCH</button>
        <button class="big-btn" data-action="map">CAMPAIGN MAP</button>
        <button class="big-btn" data-action="collection">COLLECTION 60</button>
      </div>
      <div class="keys-hint">60 CARDS · 12 RIVALS · 144 PROCEDURAL DUELS — CLEARED ${state.progress} / 12 STALLS</div>
    </div>
  </main>`;
}

function render() {
  const screens = { title: titleScreen, map: mapScreen, battle: battleScreen, collection: collectionScreen, result: resultScreen };
  app.innerHTML = streetBackdrop() + screens[state.screen]();
}

// ---------- input ----------

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'title') { state.screen = 'title'; render(); }
  if (action === 'map') { state.screen = 'map'; render(); }
  if (action === 'collection') { state.returnTo = state.screen; state.screen = 'collection'; render(); }
  if (action === 'back') { state.screen = state.returnTo === 'collection' ? 'title' : (state.returnTo || 'title'); render(); }
  if (action === 'filter') { state.collectionFilter = el.dataset.filter; render(); }
  if (action === 'quick') startMatch(Math.min(state.progress, RIVALS.length - 1));
  if (action === 'fight') startMatch(Number(el.dataset.index));
  if (action === 'play-card') playCard(Number(el.dataset.index));
  if (action === 'end-turn') endTurn();
  if (action === 'rematch') startMatch(state.match.rivalIndex);
  if (action === 'next-rival') startMatch(Math.min(RIVALS.length - 1, state.match.rivalIndex + 1));
  if (action === 'mute') { sfx.toggleMute(); render(); }
});

window.addEventListener('keydown', (e) => {
  if (state.screen === 'battle' && state.match) {
    if (/^[1-8]$/.test(e.key)) playCard(Number(e.key) - 1);
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endTurn(); }
  }
  if (e.key === 'c' || e.key === 'C') { state.returnTo = state.screen; state.screen = 'collection'; render(); }
  if (e.key === 'm' || e.key === 'M') { state.screen = 'map'; render(); }
  if (e.key === 'Escape') { state.screen = 'title'; render(); }
});

// ---------- screenshot presets (?shot=1..4, real game states) ----------

function placed(id, opts = {}) {
  return { card: cardById(id), ...opts };
}

function shotBattleClimax() {
  startMatch(4);   const m = state.match;
  m.round = 4;
  m.energy = 2;
  m.board.grill.you = [placed('grill-9'), placed('grill-13'), placed('grill-6')];
  m.board.grill.rival = [placed('grill-11'), placed('grill-7')];
  m.board.tea.you = [placed('tea-5'), placed('tea-11'), placed('tea-3')];
  m.board.tea.rival = [placed('tea-8'), placed('tea-14')];
  m.board.ring.you = [placed('ring-6', { hit: true, roll: 42 }), placed('ring-12', { pending: true })];
  m.board.ring.rival = [placed('ring-9', { hit: true, roll: 18 }), placed('ring-4', { hit: false, roll: 91 })];
  m.hand = ['grill-16', 'tea-16', 'ring-15', 'shout-3', 'grill-4'];
  m.rivalHand = ['grill-15', 'tea-10', 'ring-8', 'grill-3', 'tea-2'];
  m.intent = { alley: 'grill', expected: 9, round: 4 };
  m.phase = 'settling';
  m.banner = 'RING TOSS SETTLING — DICE IN THE AIR!';
  m.log = [
    { text: 'Ring dice spinning: Lantern Prize 55% hit rate, lands for +11', kind: 'hit' },
    { text: 'Rival intent: attack GRILL ALLEY, expected +9', kind: 'intent' },
    { text: 'You play Osmanthus Rice Wine — sweetness lands in the 12-16 band!', kind: 'you' },
    { text: 'Charcoal Chen plays Scallop Shells in GRILL ALLEY (9)', kind: 'rival' },
    { text: 'Ring dice 42 vs 73%: your Ceramic Cat LANDS! +7 popularity', kind: 'hit' },
    { text: 'ROUND 4 · Win 2 alleys, win the night', kind: 'head' },
  ];
  render();
}

function shotVictory() {
  startMatch(11);   const m = state.match;
  m.round = ROUNDS;
  m.board.grill.you = [placed('grill-18'), placed('grill-12'), placed('grill-8')];
  m.board.grill.rival = [placed('grill-14'), placed('grill-10')];
  m.board.tea.you = [placed('tea-17'), placed('tea-9'), placed('tea-4')];
  m.board.tea.rival = [placed('tea-15'), placed('tea-13'), placed('tea-7')];
  m.board.ring.you = [placed('ring-18', { hit: true, roll: 23 }), placed('ring-10', { hit: true, roll: 51 })];
  m.board.ring.rival = [placed('ring-16', { hit: false, roll: 88 }), placed('ring-5', { hit: true, roll: 30 })];
  state.progress = 12;
  m.result = matchResult(m.board, m.bonus);
  m.phase = 'over';
  state.screen = 'result';
  render();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === '1') shotBattleClimax();
else if (shot === '2') { state.progress = Math.max(state.progress, 5); state.screen = 'map'; render(); }
else if (shot === '3') { state.screen = 'collection'; render(); }
else if (shot === '4') shotVictory();
else render();
