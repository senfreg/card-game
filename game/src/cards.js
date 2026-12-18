// cards.js — the 60-card collection and the 12 stall rivals.
// Three alleys, three ways to score:
//   grill  烧烤巷 — raw points, biggest fire wins the crowd
//   tea    奶茶巷 — sweetness must land inside the target band
//   ring   套圈巷 — hit-rate cards, settled with a dice roll each round
//   shout  通用招揽 — six one-off tricks that bend a round

export const ALLEYS = [
  { id: 'grill', zh: '烧烤巷', en: 'GRILL ALLEY', rule: '比点数 · raw points', color: '#ff7a3c', deep: '#7a2b12' },
  { id: 'tea', zh: '奶茶巷', en: 'BUBBLE TEA LANE', rule: '甜度 12–16 命中区间', color: '#ffb3d1', deep: '#7a2b4d' },
  { id: 'ring', zh: '套圈巷', en: 'RING TOSS ROW', rule: '命中率掷骰 · dice swing', color: '#ffd94d', deep: '#7a5a12' },
];

const grillNames = [
  ['炭火羊肉串', 'Charcoal Lamb Skewers'], ['孜然牛肉串', 'Cumin Beef Skewers'],
  ['烤鸡翅', 'Glazed Chicken Wings'], ['蒜蓉生蚝', 'Garlic Oysters'],
  ['烤茄子', 'Smoky Eggplant'], ['玉米棒子', 'Butter Corn Cob'],
  ['烤鱿鱼须', 'Squid Tentacle Grill'], ['五花肉卷', 'Pork Belly Rolls'],
  ['烤年糕', 'Crispy Rice Cakes'], ['金针菇培根', 'Enoki Bacon Wraps'],
  ['烤扇贝', 'Scallop Shells'], ['鸡心串', 'Chicken Heart Skewers'],
  ['烤韭菜', 'Charred Chives'], ['牛板筋', 'Beef Tendon Skewers'],
  ['烤土豆片', 'Crispy Potato Slices'], ['蜜汁排骨', 'Honey Ribs'],
  ['烤大虾', 'King Prawn Grill'], ['镇摊烤全羊', 'Whole Lamb Feast'],
];
const teaNames = [
  ['珍珠奶茶', 'Pearl Milk Tea'], ['杨枝甘露', 'Mango Pomelo Sago'],
  ['芋泥波波', 'Taro Boba'], ['柠檬茶', 'Iced Lemon Tea'],
  ['草莓鲜奶', 'Strawberry Milk'], ['抹茶拿铁', 'Matcha Latte'],
  ['黑糖珍珠', 'Brown Sugar Boba'], ['椰椰芒芒', 'Coconut Mango'],
  ['葡萄冻冻', 'Grape Jelly Tea'], ['西瓜冰沙', 'Watermelon Slush'],
  ['桂花酒酿', 'Osmanthus Rice Wine'], ['芝士奶盖', 'Cheese Foam Tea'],
  ['百香果双响炮', 'Passionfruit Duo'], ['红豆布丁', 'Red Bean Pudding'],
  ['乌龙奶茶', 'Oolong Milk Tea'], ['荔枝玫瑰', 'Lychee Rose'],
  ['咸蛋黄奶茶', 'Salted Yolk Tea'], ['镇店三层塔', 'Triple Tower Tea'],
];
const ringNames = [
  ['套中玩偶熊', 'Plush Bear Toss'], ['套中可乐', 'Soda Bottle Ring'],
  ['套中金鱼缸', 'Goldfish Bowl'], ['套中遥控车', 'RC Car Prize'],
  ['套中大西瓜', 'Watermelon Ring'], ['套中陶瓷猫', 'Ceramic Cat'],
  ['套中风车', 'Pinwheel Prize'], ['套中存钱罐', 'Piggy Bank Toss'],
  ['套中水晶球', 'Crystal Ball'], ['套中竹蜻蜓', 'Bamboo Copter'],
  ['套中糖画', 'Sugar Painting'], ['套中灯笼', 'Lantern Prize'],
  ['套中八音盒', 'Music Box'], ['套中望远镜', 'Telescope Toss'],
  ['套中滑板', 'Skateboard Ring'], ['套中无人机', 'Drone Prize'],
  ['套中金元宝', 'Gold Ingot'], ['镇摊夜明珠', 'Night Pearl'],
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
    note: i === 17 ? '镇摊之作，整条巷子都亮了' : '炭火正旺，人气直涨',
  })),
  ...alleyCards('tea', teaNames, (i) => ({
    cost: i < 6 ? 1 : i < 13 ? 2 : 3,
    value: 2 + (i % 6),
    note: '甜度凑进 12–16 区间有加成',
  })),
  ...alleyCards('ring', ringNames, (i) => ({
    cost: i < 6 ? 1 : i < 13 ? 2 : 3,
    value: 4 + Math.round(i * 0.6),
    hit: Math.max(35, 88 - i * 3),
    note: '回合末掷骰，套中才算人气',
  })),
  { id: 'shout-1', alley: 'shout', zh: '大声吆喝', en: 'Loud Hawking', cost: 1, value: 0, effect: 'draw', note: '抽 2 张牌 · draw 2' },
  { id: 'shout-2', alley: 'shout', zh: '免费试吃', en: 'Free Samples', cost: 1, value: 0, effect: 'samples', note: '三条巷子各 +2 人气' },
  { id: 'shout-3', alley: 'shout', zh: '排队托儿', en: 'Queue Plants', cost: 2, value: 0, effect: 'block', note: '封住对手本回合主攻巷' },
  { id: 'shout-4', alley: 'shout', zh: '限时折扣', en: 'Flash Discount', cost: 0, value: 0, effect: 'energy', note: '+2 备货能量 · +2 energy' },
  { id: 'shout-5', alley: 'shout', zh: '灯笼秀', en: 'Lantern Show', cost: 2, value: 0, effect: 'lantern', note: '你领先的巷子 +5 人气' },
  { id: 'shout-6', alley: 'shout', zh: '套圈教学', en: 'Toss Coaching', cost: 1, value: 0, effect: 'surehit', note: '下一次套圈必中' },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// 12 stall rivals, alley-mouth vendor to Night Market King.
export const RIVALS = [
  { zh: '巷口阿婆', en: 'Granny at the Gate', stall: '茶叶蛋小摊', focus: 'tea', power: 1, line: '先过阿婆这一关。' },
  { zh: '串串小哥', en: 'Skewer Kid', stall: '一把抓串串', focus: 'grill', power: 1, line: '我的串，比你的快！' },
  { zh: '套圈老王', en: 'Old Wang Rings', stall: '老王套圈', focus: 'ring', power: 2, line: '圈无虚发，懂吗？' },
  { zh: '奶茶西施', en: 'Bubble Tea Beauty', stall: '西施奶茶铺', focus: 'tea', power: 2, line: '甜度，我说了算。' },
  { zh: '炭火老陈', en: 'Charcoal Chen', stall: '老陈烧烤', focus: 'grill', power: 3, line: '火候是二十年练的。' },
  { zh: '糖画师傅', en: 'Sugar Painter', stall: '非遗糖画', focus: 'ring', power: 3, line: '一笔成画，一圈入魂。' },
  { zh: '夜市包租婆', en: 'Market Landlady', stall: '整条街的房东', focus: 'tea', power: 4, line: '租金翻倍，人气也翻倍。' },
  { zh: '烤串双子星', en: 'Grill Twins', stall: '双子烧烤城', focus: 'grill', power: 4, line: '我们两个人，你一个摊。' },
  { zh: '圈王小霸王', en: 'Ring Tyrant', stall: '霸王套圈场', focus: 'ring', power: 5, line: '奖品墙上没有我套不中的。' },
  { zh: '珍珠女王', en: 'Pearl Queen', stall: '女王的茶', focus: 'tea', power: 5, line: '排队两小时，只为一杯。' },
  { zh: '火焰山主厨', en: 'Flame Mountain Chef', stall: '火焰山大排档', focus: 'grill', power: 6, line: '整条巷子的烟都是我的招牌。' },
  { zh: '夜市之王', en: 'Night Market King', stall: '王座大排档', focus: 'ring', power: 7, line: '三条街巷，今晚谁的摊子最旺？' },
];
