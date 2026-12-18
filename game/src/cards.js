// Three alleys, three ways to score:

export const ALLEYS = [
  { id: 'grill', zh: 'GRILL', en: 'GRILL ALLEY', rule: 'Raw points win', color: '#ff7a3c', deep: '#7a2b12' },
  { id: 'tea', zh: 'BUBBLE TEA', en: 'BUBBLE TEA LANE', rule: 'Sweetness 12-16 band', color: '#ffb3d1', deep: '#7a2b4d' },
  { id: 'ring', zh: 'RING TOSS', en: 'RING TOSS ROW', rule: 'Hit-rate dice swing', color: '#ffd94d', deep: '#7a5a12' },
];

const grillNames = [
  ['Charcoal Lamb Skewers', 'Charcoal Lamb Skewers'], ['Cumin Beef Skewers', 'Cumin Beef Skewers'],
  ['Glazed Chicken Wings', 'Glazed Chicken Wings'], ['Garlic Oysters', 'Garlic Oysters'],
  ['Smoky Eggplant', 'Smoky Eggplant'], ['Butter Corn Cob', 'Butter Corn Cob'],
  ['Squid Tentacle Grill', 'Squid Tentacle Grill'], ['Pork Belly Rolls', 'Pork Belly Rolls'],
  ['Crispy Rice Cakes', 'Crispy Rice Cakes'], ['Enoki Bacon Wraps', 'Enoki Bacon Wraps'],
  ['Scallop Shells', 'Scallop Shells'], ['Chicken Heart Skewers', 'Chicken Heart Skewers'],
  ['Charred Chives', 'Charred Chives'], ['Beef Tendon Skewers', 'Beef Tendon Skewers'],
  ['Crispy Potato Slices', 'Crispy Potato Slices'], ['Honey Ribs', 'Honey Ribs'],
  ['King Prawn Grill', 'King Prawn Grill'], ['Whole Lamb Feast', 'Whole Lamb Feast'],
];
const teaNames = [
  ['Pearl Milk Tea', 'Pearl Milk Tea'], ['Mango Pomelo Sago', 'Mango Pomelo Sago'],
  ['Taro Boba', 'Taro Boba'], ['Iced Lemon Tea', 'Iced Lemon Tea'],
  ['Strawberry Milk', 'Strawberry Milk'], ['Matcha Latte', 'Matcha Latte'],
  ['Brown Sugar Boba', 'Brown Sugar Boba'], ['Coconut Mango', 'Coconut Mango'],
  ['Grape Jelly Tea', 'Grape Jelly Tea'], ['Watermelon Slush', 'Watermelon Slush'],
  ['Osmanthus Rice Wine', 'Osmanthus Rice Wine'], ['Cheese Foam Tea', 'Cheese Foam Tea'],
  ['Passionfruit Duo', 'Passionfruit Duo'], ['Red Bean Pudding', 'Red Bean Pudding'],
  ['Oolong Milk Tea', 'Oolong Milk Tea'], ['Lychee Rose', 'Lychee Rose'],
  ['Salted Yolk Tea', 'Salted Yolk Tea'], ['Triple Tower Tea', 'Triple Tower Tea'],
];
const ringNames = [
  ['Plush Bear Toss', 'Plush Bear Toss'], ['Soda Bottle Ring', 'Soda Bottle Ring'],
  ['Goldfish Bowl', 'Goldfish Bowl'], ['RC Car Prize', 'RC Car Prize'],
  ['Watermelon Ring', 'Watermelon Ring'], ['Ceramic Cat', 'Ceramic Cat'],
  ['Pinwheel Prize', 'Pinwheel Prize'], ['Piggy Bank Toss', 'Piggy Bank Toss'],
  ['Crystal Ball', 'Crystal Ball'], ['Bamboo Copter', 'Bamboo Copter'],
  ['Sugar Painting', 'Sugar Painting'], ['Lantern Prize', 'Lantern Prize'],
  ['Music Box', 'Music Box'], ['Telescope Toss', 'Telescope Toss'],
  ['Skateboard Ring', 'Skateboard Ring'], ['Drone Prize', 'Drone Prize'],
  ['Gold Ingot', 'Gold Ingot'], ['Night Pearl', 'Night Pearl'],
];

// value = popularity points (grill) / sweetness (tea) / prize points (ring)
// hit   = ring only, percent chance the toss lands
function alleyCards(alley, names, make) {
  return names.map(([zh, en], i) => ({ id: `${alley}-${i + 1}`, alley, zh, en, ...make(i) }));
}

export const CARDS = [
  ...alleyCards('grill', grillNames, (i) => ({
    cost: i < 6 ? 1 : i < 13 ? 2 : 3,
    value: 3 + Math.round(i * 0.55),
    note: i === 17 ? 'Signature dish — the whole alley lights up' : 'Charcoal roaring, crowd surging',
  })),
  ...alleyCards('tea', teaNames, (i) => ({
    cost: i < 6 ? 1 : i < 13 ? 2 : 3,
    value: 2 + (i % 6),
    note: 'Land sweetness in the 12-16 band for +7',
  })),
  ...alleyCards('ring', ringNames, (i) => ({
    cost: i < 6 ? 1 : i < 13 ? 2 : 3,
    value: 4 + Math.round(i * 0.6),
    hit: Math.max(35, 88 - i * 3),
    note: 'Dice at round end — land it for full points',
  })),
  { id: 'shout-1', alley: 'shout', zh: 'Loud Hawking', en: 'Loud Hawking', cost: 1, value: 0, effect: 'draw', note: 'Draw 2 cards' },
  { id: 'shout-2', alley: 'shout', zh: 'Free Samples', en: 'Free Samples', cost: 1, value: 0, effect: 'samples', note: '+2 popularity in every alley' },
  { id: 'shout-3', alley: 'shout', zh: 'Queue Plants', en: 'Queue Plants', cost: 2, value: 0, effect: 'block', note: 'Block the rival intent alley this round' },
  { id: 'shout-4', alley: 'shout', zh: 'Flash Discount', en: 'Flash Discount', cost: 0, value: 0, effect: 'energy', note: '+2 prep energy' },
  { id: 'shout-5', alley: 'shout', zh: 'Lantern Show', en: 'Lantern Show', cost: 2, value: 0, effect: 'lantern', note: '+5 in your leading alley' },
  { id: 'shout-6', alley: 'shout', zh: 'Toss Coaching', en: 'Toss Coaching', cost: 1, value: 0, effect: 'surehit', note: 'Your next ring toss always lands' },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// Keyword tags printed on every card face. Each tag names a real rule:
// grill scores raw points, tea pays +7 inside the 12-16 sweetness band,
// ring rolls dice against its hit rate, shout cards fire their effect.
export function keywords(card) {
  if (card.alley === 'grill') {
    const tags = [`SMOKE +${card.value}`];
    tags.push(card.value >= 11 ? 'HEAVY' : card.cost === 1 ? 'FAST' : 'CHARCOAL');
    if (card.cost === 3) tags.push('SIGNATURE');
    return tags;
  }
  if (card.alley === 'tea') {
    const tags = [`SWEET ${card.value}`, 'BAND 12-16 +7'];
    if (card.value >= 6) tags.push('SUGAR RUSH');
    return tags;
  }
  if (card.alley === 'ring') {
    const tags = [`DICE ${card.hit}%`, `PRIZE ${card.value}`];
    tags.push(card.hit >= 70 ? 'STEADY' : card.value >= 11 ? 'JACKPOT' : 'GAMBLE');
    return tags;
  }
  return {
    draw: ['DRAW 2', 'TEMPO'], samples: ['BUFF +2 x3', 'CROWD'],
    block: ['BLOCK INTENT', 'DENY'], energy: ['ENERGY +2', 'FREE'],
    lantern: ['BUFF +5', 'LEAD ALLEY'], surehit: ['SURE HIT', 'DICE 100%'],
  }[card.effect] || ['SHOUT'];
}

export function rarity(card) {
  if (card.cost >= 3) return 'LEGENDARY';
  if (card.cost === 2 && card.value >= 8) return 'EPIC';
  if (card.cost === 2 || card.value >= 7) return 'RARE';
  return 'COMMON';
}

// 12 stall rivals, alley-mouth vendor to Night Market King.
export const RIVALS = [
  { zh: 'Granny at the Gate', en: 'Granny at the Gate', stall: 'Tea-Egg Stand', focus: 'tea', power: 1, line: 'Get past Granny first.' },
  { zh: 'Skewer Kid', en: 'Skewer Kid', stall: 'Grab-a-Bunch Skewers', focus: 'grill', power: 1, line: 'My skewers are faster!' },
  { zh: 'Old Wang Rings', en: 'Old Wang Rings', stall: 'Wang Ring Toss', focus: 'ring', power: 2, line: 'I never miss a ring.' },
  { zh: 'Bubble Tea Beauty', en: 'Bubble Tea Beauty', stall: 'Beauty Tea Shop', focus: 'tea', power: 2, line: 'Sweetness answers to me.' },
  { zh: 'Charcoal Chen', en: 'Charcoal Chen', stall: 'Chen Grill', focus: 'grill', power: 3, line: 'Twenty years over this fire.' },
  { zh: 'Sugar Painter', en: 'Sugar Painter', stall: 'Sugar Painting Art', focus: 'ring', power: 3, line: 'One stroke, one ring, one soul.' },
  { zh: 'Market Landlady', en: 'Market Landlady', stall: 'Landlord of the Street', focus: 'tea', power: 4, line: 'Rent doubled — so did my crowd.' },
  { zh: 'Grill Twins', en: 'Grill Twins', stall: 'Twins Grill City', focus: 'grill', power: 4, line: 'Two of us, one of you.' },
  { zh: 'Ring Tyrant', en: 'Ring Tyrant', stall: 'Tyrant Ring Arena', focus: 'ring', power: 5, line: 'Nothing on that prize wall escapes me.' },
  { zh: 'Pearl Queen', en: 'Pearl Queen', stall: 'Queen Tea', focus: 'tea', power: 5, line: 'Two-hour queue, one perfect cup.' },
  { zh: 'Flame Mountain Chef', en: 'Flame Mountain Chef', stall: 'Flame Mountain Diner', focus: 'grill', power: 6, line: 'That smoke over the alley? My signboard.' },
  { zh: 'Night Market King', en: 'Night Market King', stall: 'Throne Diner', focus: 'ring', power: 7, line: 'Three alleys — whose stall burns brightest tonight?' },
];

// 12 night modifiers x 12 rivals = 144 procedural duels. Each night boosts
// one alley for BOTH stalls from the opening bell, reshaping every rematch.
export const NIGHTS = [
  { name: 'Rainy Night', alley: 'tea', bonus: 3, desc: 'Rain drives crowds to hot tea: Bubble Tea +3 both stalls' },
  { name: 'Festival Night', alley: 'grill', bonus: 3, desc: 'Festival crowds hunt skewers: Grill +3 both stalls' },
  { name: 'Prize Fair', alley: 'ring', bonus: 3, desc: 'Prize fair fever: Ring Toss +3 both stalls' },
  { name: 'Lantern Parade', alley: 'tea', bonus: 4, desc: 'Lantern parade thirst: Bubble Tea +4 both stalls' },
  { name: 'Charcoal Wind', alley: 'grill', bonus: 4, desc: 'Wind fans every grill: Grill +4 both stalls' },
  { name: 'Carnival Row', alley: 'ring', bonus: 4, desc: 'Carnival row opens: Ring Toss +4 both stalls' },
  { name: 'Midnight Rush', alley: 'grill', bonus: 2, desc: 'Midnight rush: Grill +2 both stalls' },
  { name: 'Pearl Harvest', alley: 'tea', bonus: 2, desc: 'Fresh pearls arrive: Bubble Tea +2 both stalls' },
  { name: 'Golden Rings', alley: 'ring', bonus: 2, desc: 'Golden rings tonight: Ring Toss +2 both stalls' },
  { name: 'Smoke Signal', alley: 'grill', bonus: 5, desc: 'Smoke over the street: Grill +5 both stalls' },
  { name: 'Sugar Moon', alley: 'tea', bonus: 5, desc: 'Sugar moon rising: Bubble Tea +5 both stalls' },
  { name: 'Jackpot Bell', alley: 'ring', bonus: 5, desc: 'Jackpot bell rings: Ring Toss +5 both stalls' },
];
