// main.js — Night Market Showdown 夜市三摊: screens, match flow, input.
// You run a night-market stall. Three alleys score three different ways;
// win two alleys to win the night. 60 cards, 12 stall rivals, 3 alleys.
import { ALLEYS, CARDS, RIVALS, cardById } from './cards.js';
import {
  ROUNDS, HAND_SIZE, ENERGY_PER_ROUND, TEA_BAND,
  playerDeck, rivalDeck, alleyScore, sweetness, alleyLeaders,
  matchResult, rivalIntent, rivalPlays, rollToss,
} from './rules.js';
import { alleyOf, esc, cardArt, handCard, cardBack, alleyPanel, streetBackdrop, bigValue } from './render.js';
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
  match.log = match.log.slice(0, 9);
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
  draw(match, 'you', HAND_SIZE);
  draw(match, 'rival', HAND_SIZE);
  log(match, `第 1 回合 · ${rival.zh}「${rival.line}」`, 'head');
  log(match, `对手意图：主攻${alleyOf(match.intent.alley).zh}，预计人气 +${match.intent.expected}`, 'intent');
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
  if (card.effect === 'draw') { draw(match, 'you', 2); log(match, `吆喝！你抽了 2 张牌`, 'you'); }
  if (card.effect === 'samples') {
    for (const a of ALLEYS) match.bonus[a.id].you += 2;
    log(match, `免费试吃：三条巷子各 +2 人气`, 'you');
  }
  if (card.effect === 'block') {
    match.blockedAlley = match.intent.alley;
    log(match, `排队托儿堵住了${alleyOf(match.blockedAlley).zh}，对手本回合进不去！`, 'you');
  }
  if (card.effect === 'energy') { match.energy += 2; log(match, `限时折扣：+2 备货能量`, 'you'); }
  if (card.effect === 'lantern') {
    const s = scores(match);
    const best = ALLEYS.map((a) => a.id).sort((x, y) => (s[y].you - s[y].rival) - (s[x].you - s[x].rival))[0];
    match.bonus[best].you += 5;
    log(match, `灯笼秀点亮${alleyOf(best).zh}：+5 人气`, 'you');
  }
  if (card.effect === 'surehit') { match.sureHit = true; log(match, `套圈教学：下一次套圈必中`, 'you'); }
}

function playCard(index) {
  const match = state.match;
  if (!match || match.phase !== 'play') return;
  const card = cardById(match.hand[index]);
  if (!card) return;
  if (card.cost > match.energy) {
    log(match, `备货能量不够：${card.zh} 需要 ${card.cost}，你只剩 ${match.energy}`, 'warn');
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
    log(match, `你把「${card.zh}」摆上${alleyOf(card.alley).zh}（${card.value}${card.alley === 'tea' ? ' 甜度' : ' 点'}）`, 'you');
  }
  render();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  const match = state.match;
  if (!match || match.phase !== 'play') return;
  match.phase = 'rival';
  match.banner = `${match.rival.zh} 出牌中…`;
  render();
  await wait(650);

  const usable = match.rivalHand.filter((id) => cardById(id).alley !== match.blockedAlley);
  const plays = rivalPlays(usable, match.intent);
  for (const card of plays) {
    match.rivalHand.splice(match.rivalHand.indexOf(card.id), 1);
    match.board[card.alley].rival.push({ card, pending: card.alley === 'ring' });
    log(match, `${match.rival.zh} 在${alleyOf(card.alley).zh}摆上「${card.zh}」（${card.value}）`, 'rival');
    sfx.deal();
    render();
    await wait(420);
  }
  if (match.blockedAlley) log(match, `${alleyOf(match.blockedAlley).zh}被排队的人群堵住，对手绕道了`, 'you');
  match.blockedAlley = null;

  // Ring alley settles: every pending toss rolls against its hit rate.
  const pending = [
    ...match.board.ring.you.filter((p) => p.pending).map((p) => ({ p, side: '你' })),
    ...match.board.ring.rival.filter((p) => p.pending).map((p) => ({ p, side: match.rival.zh })),
  ];
  if (pending.length) {
    match.phase = 'settling';
    match.banner = '套圈巷结算中 — 掷骰定人气！';
    sfx.dice();
    render();
    await wait(800);
    for (const { p, side } of pending) {
      const { roll, hit } = rollToss(p.card, Math.random, p.sure);
      p.pending = false; p.roll = roll; p.hit = hit;
      log(match, `套圈骰 ${roll} vs 命中率 ${p.card.hit}%：${side}「${p.card.zh}」${hit ? `套中！+${p.card.value} 人气` : '落空，只 +1 围观'}`, hit ? 'hit' : 'miss');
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
  log(match, `第 ${match.round} 回合 · 备货能量回满`, 'head');
  log(match, `对手意图：主攻${alleyOf(match.intent.alley).zh}，预计人气 +${match.intent.expected}`, 'intent');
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
      <div class="title-kicker">三条街巷，今晚谁的摊子最旺？</div>
      <h1>夜市三摊</h1>
      <div class="title-en">NIGHT MARKET SHOWDOWN</div>
      <div class="title-stats">60 cards · 12 stall rivals · 3 alleys</div>
      <p class="title-story">你接手老街夜市的一个摊位，和对面摊主抢今晚的客流。
        烧烤巷比点数、奶茶巷凑甜度、套圈巷掷骰定胜负——<b>赢下 2 条巷子，赢整局</b>。</p>
      <div class="title-buttons">
        <button class="big-btn primary" data-action="map">开始战役 · 12 位摊主</button>
        <button class="big-btn" data-action="quick">快速对决</button>
        <button class="big-btn" data-action="collection">牌库图鉴 60</button>
      </div>
      <div class="rule-row">${alleyCards}</div>
      <div class="rival-strip">${rivalStrip}</div>
      <div class="keys-hint">鼠标点牌出牌 · 键盘 1–5 选牌 · 空格结束回合 · C 图鉴 · M 地图</div>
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
      <span class="stall-name">${r.zh}</span>
      <span class="stall-shop">${r.stall}</span>
      <span class="stall-focus">主攻 ${a.zh} · 实力 ${'●'.repeat(Math.ceil(r.power / 2))}</span>
      <span class="stall-state">${cleared ? '★ 已拿下' : current ? '▶ 今晚对手' : '未解锁'}</span>
    </button>`;
  }).join('');
  return `<main class="screen map-screen">
    <header class="screen-head">
      <div><h2>夜市街道 · 战役地图</h2>
      <div class="head-sub">NIGHT MARKET SHOWDOWN — 60 cards · 12 stall rivals · 3 alleys</div></div>
      <div class="head-actions">
        <span class="progress-pill">已拿下 ${state.progress} / 12 摊</span>
        <button class="small-btn" data-action="collection">图鉴 60</button>
        <button class="small-btn" data-action="title">标题屏</button>
      </div>
    </header>
    <div class="street">${nodes}</div>
    <p class="map-note">从巷口小贩一路打到夜市之王。每位摊主都有主攻巷子——看他的意图标签，提前布防或抢另一条巷。</p>
  </main>`;
}

function collectionScreen() {
  const filters = [['all', '全部 60'], ['grill', '烧烤 18'], ['tea', '奶茶 18'], ['ring', '套圈 18'], ['shout', '招揽 6']];
  const shown = CARDS.filter((c) => state.collectionFilter === 'all' || c.alley === state.collectionFilter);
  const cells = shown.map((c) => {
    const a = alleyOf(c.alley);
    return `<div class="dex-card alley-${c.alley}" style="--alley:${a.color};--deep:${a.deep}" title="${esc(c.note)}">
      <span class="dex-top"><b>${c.cost}</b><span>${a.zh}</span><b>${bigValue(c)}</b></span>
      ${cardArt(c)}
      <span class="dex-name">${esc(c.zh)}</span>
      <span class="dex-en">${c.alley === 'ring' ? `命中 ${c.hit}%` : esc(c.en)}</span>
    </div>`;
  }).join('');
  return `<main class="screen dex-screen">
    <header class="screen-head">
      <div><h2>牌库图鉴 · 60 张</h2>
      <div class="head-sub">烧烤 18 · 奶茶 18 · 套圈 18 · 通用招揽 6 — 整副牌就是你的牌库</div></div>
      <div class="head-actions">
        ${filters.map(([id, label]) => `<button class="small-btn ${state.collectionFilter === id ? 'active' : ''}" data-action="filter" data-filter="${id}">${label}</button>`).join('')}
        <button class="small-btn" data-action="back">返回</button>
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
      ? `<span class="tea-meter">甜度 你 ${sweetness(match.board.tea.you)} / 对手 ${sweetness(match.board.tea.rival)} · 区间 ${TEA_BAND[0]}–${TEA_BAND[1]}</span>`
      : a.id === match.intent.alley
        ? `<span class="intent-tag">对手意图 ▶ 主攻此巷 +${match.intent.expected}</span>` : '';
    return alleyPanel(a.id, match.board[a.id], s[a.id], leaders[a.id], extra);
  }).join('');
  const hand = match.hand.map((id, i) => {
    const card = cardById(id);
    return handCard(card, { index: i, selected: match.selected === i, playable: card.cost <= match.energy && match.phase === 'play' });
  }).join('');
  const logHtml = match.log.map((l) => `<div class="log-line log-${l.kind}">${esc(l.text)}</div>`).join('');
  return `<main class="screen battle-screen">
    <header class="battle-head">
      <div class="versus">
        <span class="you-name">你的摊位</span>
        <span class="alley-tally" title="巷子胜负">巷子 ${wonAlleys} : ${lostAlleys}</span>
        <span class="rival-name">${match.rival.zh} · ${match.rival.stall}</span>
      </div>
      <div class="battle-meta">
        <span class="meta-pill">第 ${match.round} / ${ROUNDS} 回合</span>
        <span class="meta-pill energy">备货能量 ${'●'.repeat(match.energy)}${'○'.repeat(Math.max(0, ENERGY_PER_ROUND - match.energy))} ${match.energy}</span>
        <span class="meta-pill intent-pill" style="--alley:${intentAlley.color}">对手意图：主攻${intentAlley.zh} +${match.intent.expected}</span>
        <span class="meta-pill">牌库 ${match.deck.length} · 60 cards</span>
        <button class="small-btn" data-action="mute">${sfx.isMuted() ? '开声' : '静音'}</button>
        <button class="small-btn" data-action="map">地图</button>
      </div>
    </header>
    <div class="rival-hand-row">
      <span class="rival-hand-label">${match.rival.zh}的手牌</span>
      ${match.rivalHand.map(() => cardBack()).join('')}
      <span class="rival-line">「${match.rival.line}」</span>
      ${match.banner ? `<span class="banner">${esc(match.banner)}</span>` : ''}
    </div>
    <div class="alleys">${panels}</div>
    <div class="battle-bottom">
      <div class="hand-row">${hand || '<span class="empty-hand">手牌打完了，结束回合补牌</span>'}</div>
      <div class="side-col">
        <button class="big-btn primary end-turn" data-action="end-turn" ${match.phase !== 'play' ? 'disabled' : ''}>
          ${match.round >= ROUNDS ? '结束回合 · 结算今晚' : '结束回合 ▶'}</button>
        <div class="battle-log"><div class="log-title">战斗日志 · BATTLE LOG</div>${logHtml}</div>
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
      <span class="report-verdict">${leader === 'you' ? '你的巷子 ★' : leader === 'rival' ? '对手的巷子' : '平分秋色'}</span>
      <span class="report-cards">你 ${match.board[a.id].you.length} 张 · 对手 ${match.board[a.id].rival.length} 张</span>
    </div>`;
  }).join('');
  const isKing = match.rivalIndex === RIVALS.length - 1;
  return `<main class="screen result-screen">
    <div class="result-card ${won ? 'won' : 'lost'}">
      <div class="result-kicker">${won ? (isKing ? '今晚夜市之王' : '今晚的摊王') : '今晚客流被抢走了'}</div>
      <h2>${won ? '胜利！三巷战报' : '惜败 · 三巷战报'}</h2>
      <p class="result-sub">对 ${match.rival.zh}（${match.rival.stall}）— 巷子 ${match.result.won} : ${match.result.lost}，
        ${won ? '赢下 2 条巷子，整条街都是你的灯火。' : '对手拿下 2 条巷子。看意图、守甜度区间、套圈留必中，再来一局。'}</p>
      <div class="report">${rows}</div>
      <div class="title-buttons">
        ${won && !isKing ? `<button class="big-btn primary" data-action="next-rival">下一位摊主 ▶ ${RIVALS[match.rivalIndex + 1].zh}</button>` : ''}
        <button class="big-btn ${won && !isKing ? '' : 'primary'}" data-action="rematch">再战一局</button>
        <button class="big-btn" data-action="map">战役地图</button>
        <button class="big-btn" data-action="collection">图鉴 60</button>
      </div>
      <div class="keys-hint">60 cards · 12 stall rivals · 3 alleys — 已拿下 ${state.progress} / 12 摊</div>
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
  startMatch(4); // 炭火老陈
  const m = state.match;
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
  m.banner = '套圈巷结算中 — 骰子在空中！';
  m.log = [
    { text: '套圈骰转动中：「套中灯笼」命中率 55%，套中 +11 人气', kind: 'hit' },
    { text: '对手意图：主攻烧烤巷，预计人气 +9', kind: 'intent' },
    { text: '你把「桂花酒酿」摆上奶茶巷，甜度凑进 12–16 区间！', kind: 'you' },
    { text: '炭火老陈 在烧烤巷摆上「烤扇贝」（9）', kind: 'rival' },
    { text: '套圈骰 42 vs 命中率 73%：你「套中陶瓷猫」套中！+7 人气', kind: 'hit' },
    { text: '第 4 回合 · 赢下 2 条巷子赢整局', kind: 'head' },
  ];
  render();
}

function shotVictory() {
  startMatch(11); // 夜市之王
  const m = state.match;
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
