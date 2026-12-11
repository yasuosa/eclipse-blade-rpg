import { HeroId } from './gameData';

export const RIFT_W = 2600;
export const RIFT_H = 1800;

export type MobaTeam = 'blue' | 'red';
export type LaneId = 'top' | 'mid' | 'bot';

export interface MobaSkillDef {
  slot: 0 | 1 | 2 | 3;
  key: 'Q' | 'W' | 'E' | 'R';
  name: string;
  iconKey: string;
  cd: number;
  mp: number;
  range: number;
  isUlt?: boolean;
  desc: string;
}

export interface MobaHeroKit {
  id: HeroId;
  name: string;
  role: string;
  attackRange: number;
  isRanged: boolean;
  baseHp: number;
  hpPerLv: number;
  baseMp: number;
  baseAtk: number;
  atkPerLv: number;
  baseSpeed: number;
  accent: string;
  hex: number;
  skills: [MobaSkillDef, MobaSkillDef, MobaSkillDef, MobaSkillDef];
}

export const MOBA_HERO_KITS: Record<HeroId, MobaHeroKit> = {
  cyber: {
    id: 'cyber',
    name: '零号 · 脉冲',
    role: '中单刺客 / 战士',
    attackRange: 118,
    isRanged: false,
    baseHp: 640,
    hpPerLv: 78,
    baseMp: 340,
    baseAtk: 64,
    atkPerLv: 7,
    baseSpeed: 292,
    accent: '#00e5ff',
    hex: 0x00e5ff,
    skills: [
      { slot: 0, key: 'Q', name: '脉冲闪斩', iconKey: 'cyber_0', cd: 5.0, mp: 35, range: 260, desc: '向指针方向高频突刺，斩断沿途全部敌人并附带额外电伤。' },
      { slot: 1, key: 'W', name: '过载力场', iconKey: 'cyber_1', cd: 9.0, mp: 45, range: 0, desc: '立即获得高额能量护盾与 3.5 秒移速/攻速爆发。' },
      { slot: 2, key: 'E', name: '磁暴引力涡', iconKey: 'cyber_2', cd: 10.5, mp: 55, range: 360, desc: '在目标点引爆磁暴奇点，强力拉扯敌人至中心并减速。' },
      { slot: 3, key: 'R', name: '天基轨道雷狱', iconKey: 'cyber_3', cd: 36.0, mp: 100, range: 440, isUlt: true, desc: '召唤天基雷光巨柱轰击大范围敌军，造成巨额爆发与眩晕！' },
    ],
  },
  crimson: {
    id: 'crimson',
    name: '猩红 · 蚀影',
    role: '上单狂战 / 重装',
    attackRange: 122,
    isRanged: false,
    baseHp: 740,
    hpPerLv: 92,
    baseMp: 300,
    baseAtk: 68,
    atkPerLv: 8,
    baseSpeed: 282,
    accent: '#ff2442',
    hex: 0xff2442,
    skills: [
      { slot: 0, key: 'Q', name: '血月剑气', iconKey: 'crimson_0', cd: 5.5, mp: 30, range: 380, desc: '向前劈出穿透血月波，命中敌人回复自身生命值。' },
      { slot: 1, key: 'W', name: '嗜血狂怒', iconKey: 'crimson_1', cd: 9.5, mp: 40, range: 0, desc: '激活 4 秒狂血态：攻击力 +30%、移速暴涨并附带高额吸血。' },
      { slot: 2, key: 'E', name: '猩红魔爪', iconKey: 'crimson_2', cd: 11.0, mp: 50, range: 310, desc: '将前方区域内的敌方英雄强行拉至身前并短暂禁锢。' },
      { slot: 3, key: 'R', name: '血狱断罪斩', iconKey: 'crimson_3', cd: 34.0, mp: 90, range: 260, isUlt: true, desc: '重劈目标区域，目标已损失生命越高伤害越恐怖，击杀回复巨额生命！' },
    ],
  },
  frost: {
    id: 'frost',
    name: '霜华 · 雪姬',
    role: '法师 / 强控',
    attackRange: 275,
    isRanged: true,
    baseHp: 580,
    hpPerLv: 68,
    baseMp: 420,
    baseAtk: 56,
    atkPerLv: 6,
    baseSpeed: 276,
    accent: '#7dd3fc',
    hex: 0x7dd3fc,
    skills: [
      { slot: 0, key: 'Q', name: '寒冰穿刺', iconKey: 'frost_0', cd: 4.5, mp: 35, range: 460, desc: '发射远程冰晶长矛，命中造成伤害并减速 40%。' },
      { slot: 1, key: 'W', name: '永冬冰盾', iconKey: 'frost_1', cd: 9.5, mp: 45, range: 210, desc: '生成坚固寒冰护盾，并冻结周围近身敌人 1.2 秒。' },
      { slot: 2, key: 'E', name: '暴雪陨星阵', iconKey: 'frost_2', cd: 10.0, mp: 60, range: 430, desc: '在指定区域召唤暴雪风暴，持续造成范围冰霜伤害与减速。' },
      { slot: 3, key: 'R', name: '绝对零度裁决', iconKey: 'frost_3', cd: 38.0, mp: 100, range: 440, isUlt: true, desc: '引爆超大范围极寒新星，冻结全部敌军 1.8 秒并造成毁灭伤害！' },
    ],
  },
  jade: {
    id: 'jade',
    name: '幽篁 · 翠焰',
    role: '射手 / 游走法师',
    attackRange: 295,
    isRanged: true,
    baseHp: 560,
    hpPerLv: 66,
    baseMp: 380,
    baseAtk: 60,
    atkPerLv: 7,
    baseSpeed: 296,
    accent: '#18f2a8',
    hex: 0x18f2a8,
    skills: [
      { slot: 0, key: 'Q', name: '鬼火三连矢', iconKey: 'jade_0', cd: 4.2, mp: 30, range: 440, desc: '向目标方向扇形释放 3 团追踪翠焰鬼火，附带灼烧。' },
      { slot: 1, key: 'W', name: '鬼步隐遁', iconKey: 'jade_1', cd: 8.5, mp: 35, range: 0, desc: '瞬移一小段并获得 3 秒高额移速与闪避加速。' },
      { slot: 2, key: 'E', name: '幽冥鸟居阵', iconKey: 'jade_2', cd: 10.5, mp: 55, range: 390, desc: '展开翠焰鸟居结界，持续灼烧并减速范围内敌人。' },
      { slot: 3, key: 'R', name: '百鬼夜行齐射', iconKey: 'jade_3', cd: 35.0, mp: 100, range: 480, isUlt: true, desc: '召唤 8 团高能追踪鬼火自动锁定周围全部敌方英雄轰炸！' },
    ],
  },
};

export interface MobaShopItem {
  id: string;
  name: string;
  en: string;
  icon: string;
  iconUrl: string;
  cost: number;
  color: string;
  desc: string;
  atk?: number;
  maxHp?: number;
  speed?: number;
  attackSpeed?: number; // e.g. 0.20 = +20%
  crit?: number;
  lifesteal?: number;
  skillDmg?: number;
  cdr?: number;
  armor?: number; // flat damage reduction fraction e.g. 0.16
}

export const MOBA_SHOP_ITEMS: MobaShopItem[] = [
  {
    id: 'boots',
    name: '狂战士护胫',
    en: 'BERSERKER GREAVES',
    icon: '👢',
    iconUrl: './assets/moba/item_boots.webp',
    cost: 350,
    color: '#38bdf8',
    desc: '移速 +55 · 攻速 +22%',
    speed: 55,
    attackSpeed: 0.22,
  },
  {
    id: 'botrk',
    name: '破败蚀界之刃',
    en: 'BLADE OF ECLIPSE',
    icon: '🗡️',
    iconUrl: './assets/moba/item_botrk.webp',
    cost: 650,
    color: '#a855f7',
    desc: '攻击 +32 · 攻速 +25% · 生命偷取 +14%',
    atk: 32,
    attackSpeed: 0.25,
    lifesteal: 0.14,
  },
  {
    id: 'deathcap',
    name: '灭世者深渊魔帽',
    en: 'ABYSS DEATHCAP',
    icon: '🔮',
    iconUrl: './assets/moba/item_deathcap.webp',
    cost: 700,
    color: '#d946ef',
    desc: '技能伤害 +38% · 冷却缩减 +16% · 攻击 +18',
    skillDmg: 0.38,
    cdr: 0.16,
    atk: 18,
  },
  {
    id: 'infinity',
    name: '无尽斩影巨剑',
    en: 'INFINITY ECLIPSE',
    icon: '⚡',
    iconUrl: './assets/moba/item_infinity.webp',
    cost: 800,
    color: '#ffd43b',
    desc: '攻击 +48 · 暴击率 +28%',
    atk: 48,
    crit: 0.28,
  },
  {
    id: 'randuin',
    name: '黑曜圣堂重铠',
    en: 'OBSIDIAN AEGIS',
    icon: '🛡️',
    iconUrl: './assets/moba/item_randuin.webp',
    cost: 600,
    color: '#5cff9d',
    desc: '最大生命 +360 · 护甲免伤 +18%',
    maxHp: 360,
    armor: 0.18,
  },
  {
    id: 'ga',
    name: '蚀界核心 · 终焉神装',
    en: 'ECLIPSE SOVEREIGN',
    icon: '👑',
    iconUrl: './assets/moba/item_ga.webp',
    cost: 950,
    color: '#ff3858',
    desc: '攻击 +38 · 生命 +240 · 冷却 +15% · 吸血 +10%',
    atk: 38,
    maxHp: 240,
    cdr: 0.15,
    lifesteal: 0.10,
  },
];

// =========================================================================
// ECLIPSE RIFT 3D GEOMETRY (2600 x 1800 — Pixel-Aligned to rift_3d_map.jpg!)
// Blue Base: Bottom-Left | Red Base: Top-Right
// =========================================================================
export const FOUNTAINS = {
  blue: { x: 215, y: 1645, r: 155 },
  red: { x: 2315, y: 190, r: 155 },
};

export const LANE_WAYPOINTS: Record<LaneId, { x: number; y: number }[]> = {
  // Blue -> Red order (Red follows reversed) — strictly tracing the 3D carved stone roads & bridges!
  top: [
    { x: 325, y: 1180 },
    { x: 300, y: 740 },
    { x: 360, y: 310 },
    { x: 580, y: 225 },
    { x: 1180, y: 170 },
    { x: 1640, y: 185 },
    { x: 2040, y: 265 },
  ],
  mid: [
    { x: 560, y: 1385 },
    { x: 940, y: 1130 },
    { x: 1290, y: 900 },
    { x: 1655, y: 675 },
    { x: 1980, y: 420 },
  ],
  bot: [
    { x: 860, y: 1640 },
    { x: 1480, y: 1640 },
    { x: 2040, y: 1595 },
    { x: 2265, y: 1460 },
    { x: 2295, y: 1020 },
    { x: 2245, y: 580 },
    { x: 2165, y: 390 },
  ],
};

export interface TurretSpec {
  id: string;
  team: MobaTeam;
  kind: 'turret' | 'nexus';
  lane: LaneId | 'base';
  label: string;
  x: number;
  y: number;
  maxHp: number;
  atk: number;
  range: number;
}

export const INITIAL_STRUCTURES: TurretSpec[] = [
  // Blue Team Structures (Bottom-Left) — placed directly on carved stone base circles & lane chokepoints
  { id: 'blue_top_t1', team: 'blue', kind: 'turret', lane: 'top', label: '蓝方上路外塔', x: 305, y: 745, maxHp: 2800, atk: 155, range: 285 },
  { id: 'blue_mid_t1', team: 'blue', kind: 'turret', lane: 'mid', label: '蓝方中路外塔', x: 940, y: 1130, maxHp: 3000, atk: 165, range: 285 },
  { id: 'blue_bot_t1', team: 'blue', kind: 'turret', lane: 'bot', label: '蓝方下路外塔', x: 1530, y: 1635, maxHp: 2800, atk: 155, range: 285 },
  { id: 'blue_base_t', team: 'blue', kind: 'turret', lane: 'base', label: '蓝方高地门牙塔', x: 645, y: 1345, maxHp: 3400, atk: 185, range: 305 },
  { id: 'blue_nexus',  team: 'blue', kind: 'nexus',  lane: 'base', label: '蓝方水晶枢纽', x: 385, y: 1530, maxHp: 5200, atk: 0, range: 0 },

  // Red Team Structures (Top-Right)
  { id: 'red_top_t1',  team: 'red',  kind: 'turret', lane: 'top', label: '红方上路外塔', x: 1245, y: 170, maxHp: 2800, atk: 155, range: 285 },
  { id: 'red_mid_t1',  team: 'red',  kind: 'turret', lane: 'mid', label: '红方中路外塔', x: 1655, y: 675, maxHp: 3000, atk: 165, range: 285 },
  { id: 'red_bot_t1',  team: 'red',  kind: 'turret', lane: 'bot', label: '红方下路外塔', x: 2295, y: 1055, maxHp: 2800, atk: 155, range: 285 },
  { id: 'red_base_t',  team: 'red',  kind: 'turret', lane: 'base', label: '红方高地门牙塔', x: 1905, y: 505, maxHp: 3400, atk: 185, range: 305 },
  { id: 'red_nexus',   team: 'red',  kind: 'nexus',  lane: 'base', label: '红方水晶枢纽', x: 2145, y: 315, maxHp: 5200, atk: 0, range: 0 },
];

export interface BrushZone {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const RIFT_BRUSHES: BrushZone[] = [
  { id: 'b_mid_top', x: 1110, y: 745, rx: 86, ry: 48 },
  { id: 'b_mid_bot', x: 1475, y: 1055, rx: 86, ry: 48 },
  { id: 'b_top_lane', x: 760, y: 205, rx: 92, ry: 46 },
  { id: 'b_bot_lane', x: 1840, y: 1605, rx: 92, ry: 46 },
  { id: 'b_blue_jg', x: 865, y: 970, rx: 76, ry: 50 },
  { id: 'b_red_jg', x: 1735, y: 830, rx: 76, ry: 50 },
];

export interface JungleCampSpec {
  id: string;
  kind: 'blue_buff' | 'red_buff' | 'baron';
  name: string;
  x: number;
  y: number;
  maxHp: number;
  atk: number;
  gold: number;
  exp: number;
  respawnSec: number;
}

export const JUNGLE_CAMPS: JungleCampSpec[] = [
  { id: 'camp_blue', kind: 'blue_buff', name: '蔚蓝魔像 (蓝Buff)', x: 720, y: 880, maxHp: 980, atk: 46, gold: 160, exp: 180, respawnSec: 55 },
  { id: 'camp_red',  kind: 'red_buff',  name: '绯红魔像 (红Buff)', x: 1855, y: 840, maxHp: 980, atk: 48, gold: 160, exp: 180, respawnSec: 55 },
  { id: 'camp_baron', kind: 'baron',    name: '深渊大龙 // ECLIPSE BARON', x: 930, y: 562, maxHp: 2800, atk: 88, gold: 400, exp: 380, respawnSec: 85 },
];
