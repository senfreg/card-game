// render.js — card faces with hand-drawn SVG art, alley panels, popularity
// clash bars and the lantern-lit street backdrop. Pure string builders.
import { ALLEYS, keywords, rarity } from './cards.js';

export const alleyOf = (id) => ALLEYS.find((a) => a.id === id) || { zh: 'SHOUT', en: 'SHOUT TRICKS', color: '#7ee8c7', deep: '#14532d' };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// One little SVG scene per alley; the seed varies skewers / pearls / rings.
export function cardArt(card) {
  const n = Number(card.id.split('-')[1]) || 1;
  if (card.alley === 'grill') {
    const skewers = [0, 1, 2].map((k) => {
      const x = 26 + k * 24;
      const chunks = [0, 1, 2, 3].map((j) =>
        `<rect x="${x - 8}" y="${14 + j * 13}" width="16" height="11" rx="4" fill="${['#c1442e', '#e07840', '#8f5a2b', '#d94f30'][(j + k + n) % 4]}"/>`).join('');
      return `<line x1="${x}" y1="6" x2="${x}" y2="74" stroke="#d9b380" stroke-width="3"/>${chunks}`;
    }).join('');
    return `<svg viewBox="0 0 100 80" class="art">${skewers}
      <path d="M8 78 Q25 62 42 76 Q58 60 74 76 Q86 64 94 78 L94 80 L8 80Z" fill="#ff8a3c" opacity=".85"/>
      <path d="M20 78 Q34 68 50 77 Q66 67 82 78 L82 80 L20 80Z" fill="#ffd94d"/></svg>`;
  }
  if (card.alley === 'tea') {
    const pearls = [0, 1, 2, 3, 4, 5].map((j) =>
      `<circle cx="${34 + (j % 3) * 15}" cy="${62 + Math.floor(j / 3) * 9}" r="6" fill="#3a2430"/>`).join('');
    const hue = ['#f7c8a0', '#f9a8c9', '#b8e3c5', '#ffe08a', '#d9b8f0', '#ffb08a'][n % 6];
    return `<svg viewBox="0 0 100 80" class="art">
      <path d="M58 4 L44 30" stroke="#e5484d" stroke-width="6" stroke-linecap="round"/>
      <path d="M28 26 L72 26 L66 76 L34 76Z" fill="${hue}" stroke="#fff3" stroke-width="2"/>
      <path d="M28 26 L72 26 L70 40 L30 40Z" fill="#fff8ee" opacity=".9"/>${pearls}</svg>`;
  }
  if (card.alley === 'ring') {
    const rings = [0, 1, 2].map((k) =>
      `<ellipse cx="${30 + k * 20}" cy="${26 + k * 12}" rx="17" ry="7" fill="none" stroke="${['#ffd94d', '#ff7a9e', '#7ee8c7'][k]}" stroke-width="5"/>`).join('');
    return `<svg viewBox="0 0 100 80" class="art">${rings}
      <rect x="14" y="66" width="72" height="8" rx="3" fill="#8f5a2b"/>
      <circle cx="50" cy="58" r="10" fill="#e5484d"/><path d="M42 52 Q50 44 58 52" stroke="#ffd94d" stroke-width="4" fill="none"/></svg>`;
  }
  return `<svg viewBox="0 0 100 80" class="art">
    <path d="M18 34 L58 20 L58 58 L18 46Z" fill="#7ee8c7"/><rect x="12" y="32" width="10" height="16" rx="3" fill="#14532d"/>
    <path d="M66 26 Q78 40 66 54 M76 18 Q94 40 76 62" stroke="#ffd94d" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
}

export function bigValue(card) {
  if (card.alley === 'grill') return `${card.value}<small>pts</small>`;
  if (card.alley === 'tea') return `${card.value}<small>sweet</small>`;
  if (card.alley === 'ring') return `${card.value}<small>prize</small>`;
  return '★';
}

export function handCard(card, { selected = false, playable = true, index = 0 } = {}) {
  const a = alleyOf(card.alley);
  return `<button class="card alley-${card.alley} ${selected ? 'selected' : ''} ${playable ? '' : 'unplayable'}"
      data-action="play-card" data-index="${index}" style="--alley:${a.color};--deep:${a.deep}"
      title="${esc(card.en)} — ${esc(card.note)}">
    <span class="card-top"><span class="cost">${card.cost}</span><span class="card-alley">${a.zh}</span>
      <span class="card-value">${bigValue(card)}</span></span>
    ${cardArt(card)}
    <span class="card-name">${esc(card.en)}</span>
    <span class="kw-row">${keywords(card).map((k) => `<span class="kw">${k}</span>`).join('')}</span>
    <span class="card-stats"><b>${rarity(card)}</b><span>COST ${card.cost}</span><span>${card.alley === 'ring' ? `HIT ${card.hit}%` : `VAL ${card.value}`}</span></span>
    <span class="card-note">${esc(card.note)}</span>
    <span class="card-key">${index + 1}</span>
  </button>`;
}

export function miniCard(played, side) {
  const card = played.card;
  const a = alleyOf(card.alley);
  const badge = card.alley === 'ring'
    ? (played.pending ? '<span class="mini-badge pending">ROLLING…</span>'
      : played.hit ? `<span class="mini-badge hit">HIT ${played.roll}</span>`
        : `<span class="mini-badge miss">MISS ${played.roll}</span>`)
    : '';
  return `<span class="mini alley-${card.alley} side-${side}" style="--alley:${a.color};--deep:${a.deep}"
      title="${esc(card.en)} ${card.value}">
    <b>${card.value}</b><i>${esc(card.en)}</i><span class="mini-kw">${keywords(card)[0]}</span>${badge}</span>`;
}

export function cardBack(label = 'Rival hand') {
  return `<span class="card-back" title="${label}"><span class="back-lantern"></span></span>`;
}

// The two popularity bars crash into each other in the middle of the alley.
export function clashBar(you, rival) {
  const total = Math.max(1, you + rival);
  const youPct = you + rival === 0 ? 50 : Math.round((you / total) * 100);
  return `<div class="clash" aria-label="popularity ${you} to ${rival}">
    <span class="clash-you" style="width:${youPct}%"></span>
    <span class="clash-rival" style="width:${100 - youPct}%"></span>
    <span class="clash-score"><b>${you}</b> : <b>${rival}</b></span></div>`;
}

export function alleyPanel(alley, board, scores, leader, extra = '') {
  const a = alleyOf(alley);
  const lantern = leader === 'you' ? '🏮'.replace('🏮', '●') : '○';
  return `<section class="alley alley-${alley} lead-${leader}" style="--alley:${a.color};--deep:${a.deep}">
    <header><span class="alley-lantern ${leader === 'you' ? 'lit' : ''}">${lantern}</span>
      <span class="alley-title">${a.zh}<small>${a.en}</small></span>
      <span class="alley-rule">${a.rule}</span>${extra}</header>
    <div class="alley-side rival-side"><span class="side-tag rival-tag">RIVAL</span>
      <span class="mini-row">${board.rival.map((p) => miniCard(p, 'rival')).join('') || '<span class="empty-slot">Empty stall</span>'}</span></div>
    ${clashBar(scores.you, scores.rival)}
    <div class="alley-side you-side"><span class="side-tag you-tag">YOUR STALL</span>
      <span class="mini-row">${board.you.map((p) => miniCard(p, 'you')).join('') || '<span class="empty-slot">No cards yet</span>'}</span></div>
  </section>`;
}

export function streetBackdrop() {
  const lanterns = Array.from({ length: 14 }, (_, i) => {
    const x = 3 + i * 7.2;
    const y = 8 + Math.sin(i * 1.3) * 10;
    const c = ['#ff5a4d', '#ffb03c', '#ff7a9e', '#ffd94d'][i % 4];
    return `<span class="bg-lantern" style="left:${x}%;top:${y}px;--c:${c}"></span>`;
  }).join('');
  const crowd = Array.from({ length: 26 }, (_, i) =>
    `<span class="bg-head" style="left:${i * 4 + (i % 3)}%;height:${22 + (i * 7) % 16}px"></span>`).join('');
  return `<div class="backdrop" aria-hidden="true">${lanterns}<div class="crowd">${crowd}</div></div>`;
}

// Vendor portrait: a little stall-keeper with awning hat, coloured by focus.
export function portrait(rival, cls = '') {
  const a = alleyOf(rival.focus);
  const skin = ['#ffd9b3', '#f2b98a', '#e8a06a', '#c97e4f'][rival.power % 4];
  const hair = ['#2c1a12', '#5a3a1e', '#888', '#1c1238'][rival.power % 4];
  return `<svg viewBox="0 0 80 80" class="portrait ${cls}" aria-hidden="true">
    <path d="M6 22 Q40 2 74 22 L70 30 Q40 16 10 30Z" fill="${a.color}"/>
    <path d="M14 24 Q40 12 66 24" stroke="#fff6e8" stroke-width="5" fill="none"/>
    <circle cx="40" cy="42" r="17" fill="${skin}"/>
    <path d="M23 40 Q24 24 40 24 Q56 24 57 40 Q48 30 40 31 Q32 30 23 40Z" fill="${hair}"/>
    <circle cx="34" cy="43" r="2.2" fill="#2c1408"/><circle cx="46" cy="43" r="2.2" fill="#2c1408"/>
    <path d="M34 51 Q40 56 46 51" stroke="#a14a2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="29" cy="49" r="3.4" fill="#ff9e9e" opacity=".65"/><circle cx="51" cy="49" r="3.4" fill="#ff9e9e" opacity=".65"/>
    <path d="M18 80 Q22 62 40 62 Q58 62 62 80Z" fill="${a.deep}"/>
    <path d="M32 64 L48 64 L45 80 L35 80Z" fill="#fff6e8"/>
    <circle cx="40" cy="71" r="4" fill="${a.color}"/>
  </svg>`;
}
