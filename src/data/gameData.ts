export type HeroId = 'cyber' | 'crimson' | 'frost' | 'jade';
export type DifficultyId = 'normal' | 'hard' | 'king';
export type DungeonId = 'sanctum' | 'catacombs' | 'cathedral' | 'bossrush' | 'endless';
export type EquipSlot = 'weapon' | 'armor' | 'accessory' | 'core';
export type Rarity = 'rare' | 'unique' | 'legendary' | 'epic';
export type SetId = 'thunder' | 'shadow' | 'asura';

export interface SetBonusSpec {
  id: SetId;
  name: string;
  enName: string;
  color: string;
  badge: string;
  bonus2: string;
  bonus4: string;
}

export const GEAR_SETS: Record<SetId, SetBonusSpec> = {
  thunder: {
    id: 'thunder',
    name: '天御雷霆套',
    enName: 'SKY THUNDER',
    color: '#00e5ff',
    badge: '⚡ 天御',
    bonus2: '2件套：攻击力 +12%，普攻命中 35% 概率召唤天雷轰击（额外 80% 攻击电伤 + 破韧）',
    bonus4: '4件套：全技能伤害 +25%，天雷触发率升至 65% 并连锁弹射邻近敌人！',
  },
  shadow: {
    id: 'shadow',
    name: '大幽魂暗影套',
    enName: 'ABYSS SHADOW',
    color: '#d946ef',
    badge: '🌑 幽魂',
    bonus2: '2件套：技能冷却 -15%，暴击率 +12%',
    bonus4: '4件套：觉醒充能 +45%，释放 Q/E/R 获得 2.0s 暗影疾速与 +22% 技能增伤！',
  },
  asura: {
    id: 'asura',
    name: '血月修罗套',
    enName: 'BLOOD ASURA',
    color: '#ff3858',
    badge: '🩸 修罗',
    bonus2: '2件套：最大生命 +18%，攻击命中吸血 +4 HP',
    bonus4: '4件套：生命低于 55% 时攻击力飙升 +35% 并持续回复血盾，重击必爆猩红烈焰！',
  },
};

export interface EnemyCodexEntry {
  type: 'stalker' | 'wraith' | 'reaper' | 'heavy' | 'boss' | 'boss_blade' | 'boss_archon';
  name: string;
  tier: string;
  spriteKey: string;
  desc: string;
  weakness: string;
}

export const ENEMY_CODEX: EnemyCodexEntry[] = [
  { type: 'stalker', name: '赛博潜行刺客', tier: '暗杀', spriteKey: 'stalker', desc: '高速穿梭于廊道间的隐匿机械忍者，蓄力后发动超高速居合突袭。', weakness: '浮空上挑可轻松打断其突刺节奏。' },
  { type: 'wraith', name: '幽冥能面怨灵', tier: '术士', spriteKey: 'wraith', desc: '悬浮空中的裂纹能面妖灵，擅长在远距离释放紫红幽冥魂球。', weakness: '普攻可将魂球弹反（DEFLECT）秒杀本体！' },
  { type: 'reaper', name: '深渊镰刀收割者', tier: '死神', spriteKey: 'reaper', desc: '手执猩红巨镰的深渊死神，擅长跨纵深大范围收割挥斩。', weakness: '闪避触发「极限魔女时间」可反打一套满爆发。' },
  { type: 'heavy', name: '蚀界重甲领骑', tier: '重装 / 精英', spriteKey: 'heavy', desc: '身披黑曜圣甲的骑士，蓄力重砸期间拥有金色霸体。', weakness: '利用 R 无色大招迅速打空黄色韧性条破防！' },
  { type: 'boss', name: '深渊绯红之瞳', tier: '领主 · 蚀界圣堂', spriteKey: 'boss', desc: '盘踞于洛兰蚀界圣堂深处的深渊之眼，掌握 Z 轴死光扫射与绯红陨石阵。', weakness: '看清地面红道上下走位躲避激光，弹反血球极速充能觉醒！' },
  { type: 'boss_blade', name: '幽冥千刃剑魔', tier: '专属领主 · 咒印墓穴', spriteKey: 'reaper', desc: '咒印墓穴深处苏醒的剑道怨灵领主，精通三段高速全屏残影瞬斩与剑阵围剿。', weakness: '瞬斩前红线预警极明显，冲刺触发极限魔女时间是最佳破口！' },
  { type: 'boss_archon', name: '血月圣堂大主教', tier: '终极领主 · 血月大教堂', spriteKey: 'boss', desc: '血月教堂最高裁决者，能召唤双轨神圣裁决光束矩阵与五重血月天罚。', weakness: '狂暴二阶段迅速开启 F 一次觉醒冻结并打崩韧性条！' },
];

export interface TitleBonus {
  id: string;
  name: string;
  reqText: string;
  bonusText: string;
  atk?: number;
  crit?: number;
  maxHp?: number;
}

export const TITLE_CATALOG: TitleBonus[] = [
  { id: 'first_blood', name: '蚀界初醒者', reqText: '默认初始称号', bonusText: 'HP +10', maxHp: 10 },
  { id: 'slayer_50', name: '百魔斩灭者', reqText: '累计斩杀 50 名魔物', bonusText: '攻击 +6', atk: 6 },
  { id: 'combo_30', name: '华丽连段宗师', reqText: '单局达成 30+ HITS 连击', bonusText: '暴击 +6%', crit: 0.06 },
  { id: 'forge_10', name: '凯丽之友 (+10)', reqText: '任意装备强化至 +10 及以上', bonusText: '攻击 +8 · HP +20', atk: 8, maxHp: 20 },
  { id: 'boss_hunter', name: '深渊破界者', reqText: '通关任意地下城 3 次以上', bonusText: '攻击 +10 · 暴击 +5%', atk: 10, crit: 0.05 },
  { id: 'witch_master', name: '时间支配者', reqText: '累计触发 5 次极限闪避', bonusText: '暴击 +8%', crit: 0.08 },
];

export interface SkillSpec {
  slot: 0 | 1 | 2 | 3;
  key: 'Q' | 'E' | 'R' | 'F';
  altKey: string;
  id: string;
  iconKey: string;
  name: string;
  enName: string;
  cd: number;
  mp: number;
  isUlt: boolean;
  baseMult: number;
  multText: string;
  tags: string[];
  desc: string;
  comboTip: string;
}

export interface HeroKit {
  id: HeroId;
  name: string;
  classTitle: string;
  tag: string;
  weaponType: string;
  maxHp: number;
  maxMp: number;
  speed: number;
  atk: number;
  range: number;
  passive: string;
  accent: string;
  alt: string;
  hex: number;
  altHex: number;
  rgb: [number, number, number];
  skills: [SkillSpec, SkillSpec, SkillSpec, SkillSpec];
}

export interface DungeonSpec {
  id: DungeonId;
  name: string;
  enName: string;
  recLv: string;
  recGs: number;
  rooms: number;
  themes: number[];
  bossTheme: number;
  baseScale: number;
  goldBase: number;
  shardBase: number;
  badge: string;
  desc: string;
  dropHint: string;
}

export interface DifficultySpec {
  id: DifficultyId;
  label: string;
  short: string;
  hpMul: number;
  dmgMul: number;
  epicRate: number;
  rewardMul: number;
  color: string;
}

export interface GearStats {
  atk?: number;
  maxHp?: number;
  crit?: number;      // e.g. 0.08 = +8%
  cdr?: number;       // e.g. 0.08 = -8% cooldown
  speed?: number;
  lifesteal?: number;
  skillDmg?: number;  // e.g. 0.12 = +12% skill damage
}

export interface GearItem {
  uid: string;
  name: string;
  slot: EquipSlot;
  rarity: Rarity;
  setId?: SetId;
  enhance: number; // 0..15
  baseStats: GearStats;
  flavor: string;
  createdAt: number;
}

export interface RoomTheme {
  name: string;
  tintHex: number;
  tintAlpha: number;
  flame: string;
  flameHex: number;
  rune: string;
  runeHex: number;
  weather: 'cyber' | 'crypt' | 'ash' | 'ember' | 'snow' | 'jade';
  rayHex: number;
  rayAlpha: number;
  carpetHex?: number;
}

export const ROOM_THEMES: Record<number, RoomTheme> = {
  1: { name: '外殿 · 霓虹蚀界圣堂', tintHex: 0x061224, tintAlpha: 0.28, flame: '#00e5ff', flameHex: 0x00e5ff, rune: '#00e5ff', runeHex: 0x00e5ff, weather: 'cyber', rayHex: 0x00e5ff, rayAlpha: 0.11 },
  2: { name: '地窟 · 幽冥咒印墓穴', tintHex: 0x1a082a, tintAlpha: 0.34, flame: '#d946ef', flameHex: 0xd946ef, rune: '#d946ef', runeHex: 0xd946ef, weather: 'crypt', rayHex: 0xc084fc, rayAlpha: 0.10 },
  3: { name: '内殿 · 血月断罪教堂', tintHex: 0x28060e, tintAlpha: 0.34, flame: '#ff304f', flameHex: 0xff304f, rune: '#ff3858', runeHex: 0xff3858, weather: 'ash',   rayHex: 0xff3858, rayAlpha: 0.13, carpetHex: 0x6b0b1d },
  4: { name: '王座 · 深渊绯红圣坛', tintHex: 0x34040c, tintAlpha: 0.38, flame: '#ff1e3c', flameHex: 0xff1e3c, rune: '#ff2442', runeHex: 0xff2442, weather: 'ember', rayHex: 0xff2442, rayAlpha: 0.14, carpetHex: 0x4c0714 },
  5: { name: '雪域 · 霜月废墟圣堂', tintHex: 0x071a2b, tintAlpha: 0.30, flame: '#7dd3fc', flameHex: 0x7dd3fc, rune: '#bae6fd', runeHex: 0xbae6fd, weather: 'snow',  rayHex: 0xbae6fd, rayAlpha: 0.12 },
  6: { name: '幽庭 · 百鬼翠炎鸟居', tintHex: 0x06201a, tintAlpha: 0.32, flame: '#18f2a8', flameHex: 0x18f2a8, rune: '#18f2a8', runeHex: 0x18f2a8, weather: 'jade',  rayHex: 0x18f2a8, rayAlpha: 0.10 },
};

export const HERO_ORDER: HeroId[] = ['cyber', 'crimson', 'frost', 'jade'];

export const HERO_KITS: Record<HeroId, HeroKit> = {
  cyber: {
    id: 'cyber',
    name: '零号 · 脉冲',
    classTitle: '剑影极客 // NEO: CYBER BLADE',
    tag: 'CYBER // BLADE',
    weaponType: '等离子高频光刀',
    maxHp: 120,
    maxMp: 100,
    speed: 375,
    atk: 21,
    range: 104,
    passive: '极速连斩 · 基础暴击 +25% · 雷弧穿透突进',
    accent: '#00e5ff',
    alt: '#ff2e93',
    hex: 0x00e5ff,
    altHex: 0xff2e93,
    rgb: [0, 229, 255],
    skills: [
      {
        slot: 0, key: 'Q', altKey: 'U', id: 'cyber_q', iconKey: 'cyber_0',
        name: '脉冲闪斩', enName: 'PULSE BLINK', cd: 3.5, mp: 12, isUlt: false, baseMult: 2.3, multText: '230%',
        tags: ['突进', '无敌', '穿刺'],
        desc: '化作高频赛博残影瞬间向前突进 245px，沿途拉出高压电弧斩断纵深通道上的全部敌人。',
        comboTip: '起手先手技：可穿身触发背击，接 K 上挑直接开启浮空连段。',
      },
      {
        slot: 1, key: 'E', altKey: 'I', id: 'cyber_e', iconKey: 'cyber_1',
        name: '磁暴引力涡', enName: 'EMP VORTEX', cd: 6.5, mp: 22, isUlt: false, baseMult: 0.55, multText: '55%×6',
        tags: ['聚怪', '浮空', '多段'],
        desc: '在前方投掷高能磁暴奇点，持续 1.7 秒强力吸附全房魔物至中心并高频感电挑空。',
        comboTip: 'DNF 核心聚怪技：吸成一团后秒接 R 天基轨道雷柱打满爆发。',
      },
      {
        slot: 2, key: 'R', altKey: 'O', id: 'cyber_r', iconKey: 'cyber_2',
        name: '天基轨道雷柱', enName: 'ORBITAL PILLAR', cd: 9.5, mp: 35, isUlt: false, baseMult: 1.15, multText: '115%×4',
        tags: ['无色大招', '破霸体', '爆发'],
        desc: '锁定前方坐标召唤青红天基雷光巨柱轰炸地面，造成 4 段毁灭电浆打击并大幅削减领主韧性条。',
        comboTip: '专克霸体精英与领主：迅速打崩黄色韧性条触发 1.45× 破防增伤。',
      },
      {
        slot: 3, key: 'F', altKey: 'P', id: 'cyber_f', iconKey: 'cyber_3',
        name: '觉醒 · 时停雷狱', enName: 'CHRONO DOMAIN', cd: 2.0, mp: 0, isUlt: true, baseMult: 4.2, multText: '420%+时停',
        tags: ['一次觉醒', '全屏时停', '原画演出'],
        desc: '觉醒能量满 100% 释放！触发全屏原画 Cut-In，冻结全房间时间 3.5 秒，高压天雷贯穿全场！',
        comboTip: 'Boss 狂暴大招前夕开启觉醒，无敌规避并反客为主打满爆发。',
      },
    ],
  },
  crimson: {
    id: 'crimson',
    name: '猩红 · 蚀影',
    classTitle: '血月修罗 // NEO: CRIMSON IAIDO',
    tag: 'CRIMSON // IAIDO',
    weaponType: '血月妖刀 · 大太刀',
    maxHp: 138,
    maxMp: 100,
    speed: 358,
    atk: 24,
    range: 118,
    passive: '超长太刀攻击距离 · 斩击自带吸血续航 · 狂战高爆发',
    accent: '#ef1e3a',
    alt: '#ffffff',
    hex: 0xef1e3a,
    altHex: 0xffffff,
    rgb: [239, 30, 58],
    skills: [
      {
        slot: 0, key: 'Q', altKey: 'U', id: 'crimson_q', iconKey: 'crimson_0',
        name: '猩红月牙波', enName: 'CRIMSON WAVE', cd: 3.6, mp: 12, isUlt: false, baseMult: 2.4, multText: '240%',
        tags: ['远程穿透', '吸血', '清线'],
        desc: '横挥血月太刀斩出巨型穿透猩红剑气波，横扫整条横向走廊，每命中一名敌人回复 8 HP。',
        comboTip: '远程消耗兼续航神技，敌人列队时一刀回满血线。',
      },
      {
        slot: 1, key: 'E', altKey: 'I', id: 'crimson_e', iconKey: 'crimson_1',
        name: '嗜血锁链斩', enName: 'BLOOD CHAINS', cd: 6.2, mp: 22, isUlt: false, baseMult: 1.95, multText: '195%',
        tags: ['聚怪拉拽', '浮空', '控场'],
        desc: '甩出多道猩红魔链将前方散落敌人强行拉至刀锋前，紧接爆发挑斩送入高空浮空。',
        comboTip: '专治远程术士与游走刺客，拉回后立刻接 R 血十字绝命爆。',
      },
      {
        slot: 2, key: 'R', altKey: 'O', id: 'crimson_r', iconKey: 'crimson_2',
        name: '血十字绝命爆', enName: 'SCARLET CROSS', cd: 9.5, mp: 35, isUlt: false, baseMult: 3.5, multText: '350%+破韧',
        tags: ['无色大招', '霸体', '巨额破防'],
        desc: '自身获得金色霸体，向前轰出巨型血月十字斩痕引爆全场，造成极高瞬间倍率与重创破韧。',
        comboTip: '霸体硬刚领主换血并瞬间击溃韧性条。',
      },
      {
        slot: 3, key: 'F', altKey: 'P', id: 'crimson_f', iconKey: 'crimson_3',
        name: '觉醒 · 血月终焉居合', enName: 'BLOOD ECLIPSE', cd: 2.0, mp: 0, isUlt: true, baseMult: 4.6, multText: '460%+回血',
        tags: ['一次觉醒', '全屏居合', '巨额吸血'],
        desc: '血月法阵笼罩殿堂，拔刀一闪斩断全房所有敌人，并基于命中目标数恢复巨量生命值！',
        comboTip: '高难深渊团本清场与 Boss 斩杀阶段的绝杀王牌。',
      },
    ],
  },
  frost: {
    id: 'frost',
    name: '霜华 · 雪姬',
    classTitle: '冰霜女武神 // NEO: SILVER VALKYRIE',
    tag: 'SILVER // ZERO',
    weaponType: '镀金霜晶细剑',
    maxHp: 126,
    maxMp: 100,
    speed: 354,
    atk: 20,
    range: 108,
    passive: '进图自带 28 点凛冬护盾 · 全技能附带极寒冰冻控制',
    accent: '#f5be3b',
    alt: '#bae6fd',
    hex: 0xf5be3b,
    altHex: 0xbae6fd,
    rgb: [245, 190, 59],
    skills: [
      {
        slot: 0, key: 'Q', altKey: 'U', id: 'frost_q', iconKey: 'frost_0',
        name: '极寒冰枪突刺', enName: 'GLACIAL LANCE', cd: 3.5, mp: 12, isUlt: false, baseMult: 2.3, multText: '230%+冰冻',
        tags: ['突进', '冰冻', '穿刺'],
        desc: '持镀金冰晶细剑高速穿刺突进，冻结沿途全部敌人 2 秒并拉开安全输出身位。',
        comboTip: '起手先冻住前排，随后从容衔接霜华绽放环与冰雨。',
      },
      {
        slot: 1, key: 'E', altKey: 'I', id: 'frost_e', iconKey: 'frost_1',
        name: '霜华绽放环', enName: 'FROST NOVA', cd: 6.5, mp: 22, isUlt: false, baseMult: 2.15, multText: '215%+22盾',
        tags: ['控场冻结', '护盾', '破围'],
        desc: '以自身为中心绽放金银冰霜法环，深度冻结四周 220px 敌人 2.8 秒并立刻生成 22 点凛冬圣盾。',
        comboTip: '被怪群包围时的解围神技，零伤通关必备。',
      },
      {
        slot: 2, key: 'R', altKey: 'O', id: 'frost_r', iconKey: 'frost_2',
        name: '冰棱圣枪天降', enName: 'GLACIER RAIN', cd: 9.8, mp: 35, isUlt: false, baseMult: 0.95, multText: '95%×5',
        tags: ['无色大招', '大范围', '破韧'],
        desc: '在前方大范围区域持续唤下 5 波冰晶圣枪雨，连续轰炸冻结并高效削减敌方韧性。',
        comboTip: '配合 E 技能冻结后再砸冰雨，目标吃满全额 5 段爆发。',
      },
      {
        slot: 3, key: 'F', altKey: 'P', id: 'frost_f', iconKey: 'frost_3',
        name: '觉醒 · 绝对零度王冠', enName: 'ABSOLUTE ZERO', cd: 2.0, mp: 0, isUlt: true, baseMult: 3.9, multText: '390%+4.5s冰封',
        tags: ['一次觉醒', '全屏冰封', '45护盾'],
        desc: '冰川暴风雪席卷整座大殿，将所有魔物与领主深度冰封 4.5 秒并叠加 45 点高额圣盾！',
        comboTip: '王者难度最稳控场觉醒，冰封后无压力倾泻全套连招。',
      },
    ],
  },
  jade: {
    id: 'jade',
    name: '幽篁 · 翠焰',
    classTitle: '幽冥鬼剑 // NEO: PHANTOM SHOGUN',
    tag: 'PHANTOM // WISP',
    weaponType: '幽冥翠焰打刀',
    maxHp: 122,
    maxMp: 100,
    speed: 370,
    atk: 20,
    range: 106,
    passive: '自动召唤追踪翠焰鬼火 · 幽冥灵魂持续灼烧高连击',
    accent: '#18f2a8',
    alt: '#a7ffeb',
    hex: 0x18f2a8,
    altHex: 0xa7ffeb,
    rgb: [24, 242, 168],
    skills: [
      {
        slot: 0, key: 'Q', altKey: 'U', id: 'jade_q', iconKey: 'jade_0',
        name: '翠焰瞬步斩', enName: 'SPIRIT DASH', cd: 3.4, mp: 12, isUlt: false, baseMult: 2.2, multText: '220%+2鬼火',
        tags: ['突进', '灼烧', '追踪弹'],
        desc: '刀身燃起幽绿鬼火高速穿梭斩击，灼烧路径敌人并额外释放 2 枚自动追踪翠焰鬼火。',
        comboTip: '鬼火会自动追猎不同 Z 轴的残血目标，轻松维持连击。',
      },
      {
        slot: 1, key: 'E', altKey: 'I', id: 'jade_e', iconKey: 'jade_1',
        name: '鸟居百鬼封阵', enName: 'TORII SEAL', cd: 6.4, mp: 22, isUlt: false, baseMult: 0.65, multText: '65%×5+4鬼火',
        tags: ['聚怪法阵', '灼烧', '鬼火'],
        desc: '在前方地面刻下暗黑翠焰法阵牵引周围亡魂，同时唤出 4 枚强化追踪鬼火连环轰击。',
        comboTip: '法阵聚怪配合鬼火齐射，瞬间拉满 SSS 连击评级。',
      },
      {
        slot: 2, key: 'R', altKey: 'O', id: 'jade_r', iconKey: 'jade_2',
        name: '翠炎龙卷岚', enName: 'EMERALD CYCLONE', cd: 9.5, mp: 35, isUlt: false, baseMult: 0.76, multText: '76%×6',
        tags: ['无色大招', '脱手推进', '浮空'],
        desc: '召唤巨型翠绿鬼火龙卷向前缓缓推进，将整条走廊的魔物卷入半空疯狂多段浮空连击。',
        comboTip: '强力脱手大招，放完即可自由跟进平 A 衔接空连！',
      },
      {
        slot: 3, key: 'F', altKey: 'P', id: 'jade_f', iconKey: 'jade_3',
        name: '觉醒 · 百鬼夜行龙炎', enName: 'SPIRIT DRAGON', cd: 2.0, mp: 0, isUlt: true, baseMult: 4.3, multText: '430%+8鬼火',
        tags: ['一次觉醒', '全屏灵龙', '疯狂连击'],
        desc: '翠焰灵龙咆哮贯穿全房，随后漫天绽放 8 枚高伤追踪鬼火追猎残敌，瞬间拉爆 30+ HITS！',
        comboTip: '全职业刷连击与清图最畅快的觉醒奥义。',
      },
    ],
  },
};

export const DUNGEONS: DungeonSpec[] = [
  {
    id: 'sanctum', name: '洛兰暗廊 · 蚀界圣堂', enName: 'ECLIPSE SANCTUM',
    recLv: 'Lv.1+', recGs: 120, rooms: 8, themes: [1, 5, 2], bossTheme: 4, baseScale: 1.0,
    goldBase: 260, shardBase: 14,
    badge: '8 格多生态分支',
    desc: '经典 DNF 8 格多生态分支地下城：穿越霓虹圣堂与霜月废墟，含爆裂魔晶桶、地刺机关、灵泉与隐藏晶脉密室！',
    dropHint: '掉落：稀有 ~ 传说装备 · 密室必出深渊晶脉与史诗宝箱',
  },
  {
    id: 'catacombs', name: '咒印墓穴 · 幽冥回廊', enName: 'CURSED CATACOMBS',
    recLv: 'Lv.3+', recGs: 260, rooms: 9, themes: [2, 6, 3], bossTheme: 4, baseScale: 1.28,
    goldBase: 420, shardBase: 26,
    badge: '9 格团本 · 剑魔领主',
    desc: '幽紫地窟连接百鬼翠炎鸟居：密布地刺陷阱与狂暴战旗，终点迎战专属高速领主《幽冥千刃剑魔》！',
    dropHint: '掉落：神器 ~ 史诗装备 · 大量深渊强化晶石',
  },
  {
    id: 'cathedral', name: '血月大教堂 · 终焉王座', enName: 'BLOOD-MOON CATHEDRAL',
    recLv: 'Lv.5+', recGs: 420, rooms: 10, themes: [3, 6, 5], bossTheme: 4, baseScale: 1.56,
    goldBase: 680, shardBase: 45,
    badge: '10 格终极 · 血月主教',
    desc: '最高规格 10 格血月大教堂深渊团本：红毯圣殿、双密室与密集机关阵，终点直面《血月圣堂大主教》！',
    dropHint: '掉落：高概率传说 / 史诗毕业神装 · 翻牌双倍晶石',
  },
  {
    id: 'bossrush', name: '领主试炼 · 深渊绯红王座', enName: 'BOSS RUSH ARENA',
    recLv: 'BOSS', recGs: 220, rooms: 1, themes: [4], bossTheme: 4, baseScale: 1.22,
    goldBase: 380, shardBase: 28,
    badge: '直面领主 · 练刀刷装',
    desc: '跳过小怪直接空降深渊日蚀王座！满觉醒能量+狂暴战旗开局，畅快体验 12 管血条与破防斩杀！',
    dropHint: '掉落：领主专属史诗武器与蚀界核心高爆率',
  },
  {
    id: 'endless', name: '绝望之塔 · 无尽蚀界', enName: 'TOWER OF DESPAIR',
    recLv: '∞', recGs: 180, rooms: 99, themes: [1, 2, 3, 4, 5, 6], bossTheme: 4, baseScale: 1.0,
    goldBase: 220, shardBase: 16,
    badge: '无限爬塔 · 6大生态',
    desc: '每层随机切换 6 大圣堂/墓穴/血月/霜月/百鬼鸟居/王座舞台，机关与魔物逐层变强，每过一层吸收赐福冲击极限！',
    dropHint: '掉落：层数越高史诗爆率与金币翻倍叠加',
  },
];

export const DIFFICULTIES: Record<DifficultyId, DifficultySpec> = {
  normal: { id: 'normal', label: '普通 NORMAL', short: '普通', hpMul: 1.0,  dmgMul: 1.0,  epicRate: 0.28, rewardMul: 1.0,  color: '#38bdf8' },
  hard:   { id: 'hard',   label: '冒险 HARD',   short: '冒险', hpMul: 1.40, dmgMul: 1.25, epicRate: 0.48, rewardMul: 1.45, color: '#f59e0b' },
  king:   { id: 'king',   label: '王者 KING',   short: '王者', hpMul: 1.85, dmgMul: 1.55, epicRate: 0.72, rewardMul: 2.10, color: '#ff2442' },
};

export const RARITY_META: Record<Rarity, { label: string; color: string; glow: string; bg: string; powerMul: number; dismantleShards: number }> = {
  rare:      { label: '稀有', color: '#38bdf8', glow: 'rgba(56,189,248,0.45)',  bg: 'rgba(14,42,68,0.65)',  powerMul: 1.0,  dismantleShards: 6 },
  unique:    { label: '神器', color: '#e879f9', glow: 'rgba(232,121,249,0.50)', bg: 'rgba(54,16,66,0.65)',  powerMul: 1.42, dismantleShards: 15 },
  legendary: { label: '传说', color: '#fb923c', glow: 'rgba(251,146,60,0.55)',  bg: 'rgba(68,30,10,0.68)',  powerMul: 1.92, dismantleShards: 32 },
  epic:      { label: '史诗', color: '#ffd43b', glow: 'rgba(255,212,59,0.72)',  bg: 'rgba(72,52,8,0.74)',   powerMul: 2.55, dismantleShards: 65 },
};

export const SLOT_META: Record<EquipSlot, { label: string; en: string; icon: string }> = {
  weapon:    { label: '武器', en: 'WEAPON', icon: '⚔️' },
  armor:     { label: '战甲', en: 'ARMOR', icon: '🛡️' },
  accessory: { label: '饰品', en: 'ACCESSORY', icon: '💍' },
  core:      { label: '蚀界核心', en: 'ECLIPSE CORE', icon: '💠' },
};

const GEAR_NAMES: Record<EquipSlot, Record<Rarity, string[]>> = {
  weapon: {
    rare:      ['赛博精钢太刀', '暗纹破甲长刃', '冷冽寒铁细剑'],
    unique:    ['流光脉冲太刀', '妖刀 · 猩红村正', '霜语女武神刺剑', '翠岚幽影打刀'],
    legendary: ['荒古遗尘 · 破界太刀', '血月裁决大太刀', '绝对零度冰晶圣剑', '百鬼夜行翠炎妖刀'],
    epic:      ['太极天帝剑 · 蚀界极', '深渊绯红之瞳 · 斩神刀', '凛冬女皇的永恒冰刃', '鬼神降临 · 冥炎天丛云'],
  },
  armor: {
    rare:      ['战术纳米风衣', '黑曜轻甲外套', '暗纹天鹅绒礼甲'],
    unique:    ['魔战无双胸甲', '猩红伯爵战袍', '极地圣骑士轻铠'],
    legendary: ['大幽魂 · 暗影吞噬大衣', '天御雷霆脉冲战甲', '冰龙鳞甲 · 凛冬守护'],
    epic:      ['噩梦：地狱之路战甲', '深渊窥视者 · 永恒蚀界铠', '皇家裁决 · 苍穹黑曜大衣'],
  },
  accessory: {
    rare:      ['赛博充能指环', '暗金符文护符', '微光魔力耳坠'],
    unique:    ['冰雪公主的霜华手镯', '嗜血修罗骨戒', '幽冥鬼火勾玉'],
    legendary: ['恍惚之境 · 启明星辰', '血色残阳魂坠', '破晓曦光 · 疾风指环'],
    epic:      ['幸运三角 · 破极兵刃戒', '时间战争的残骸怀表', '深渊日蚀 · 命运轮回坠'],
  },
  core: {
    rare:      ['微光脉冲核心', '裂纹深渊魔石', '寒霜结晶核'],
    unique:    ['过载反应堆 · 蓝弧', '绯红共鸣魔核', '翡翠灵焰魂石'],
    legendary: ['军神的隐秘遗产 · 核心', '无尽贪食 · 血月之源', '极寒零度奇点核'],
    epic:      ['蚀界之主 · 终焉日蚀核', '神话：逆转结局 · 时空核', '创世脉冲 · 零号奇点'],
  },
};

const GEAR_FLAVORS: Record<Rarity, string[]> = {
  rare:      ['制式精工打造，经受过无数次深渊突袭的考验。'],
  unique:    ['散发着奇异的紫光魔力，唯有资深猎魔人能驾驭。'],
  legendary: ['传说中遗落在血月教堂深处的失落秘宝，蕴含破界之力。'],
  epic:      ['「金色光柱刺破深渊穹顶之时，命运的齿轮开始逆转。」'],
};

export function enhanceMultiplier(level: number): number {
  if (level <= 0) return 1;
  // Commercial escalating power curve: +10 = +75%, +12 = +115%, +15 = +195%!
  return 1 + level * 0.055 + Math.max(0, level - 7) * 0.055 + Math.max(0, level - 11) * 0.095;
}

export function getEnhanceRule(curLevel: number): {
  goldCost: number;
  shardCost: number;
  successRate: number;
  dropOnFail: number;
  auraLabel: string;
  auraColor: string;
} {
  const next = curLevel + 1;
  const goldCost = Math.round(90 * Math.pow(1.36, curLevel));
  const shardCost = Math.max(3, Math.round(4 + curLevel * 3.2 + Math.max(0, curLevel - 9) * 6));
  let successRate = 1.0;
  let dropOnFail = 0;
  if (next <= 7) successRate = 1.0;
  else if (next <= 10) { successRate = 0.78 - (next - 8) * 0.06; dropOnFail = 0; }
  else if (next <= 12) { successRate = 0.56 - (next - 11) * 0.06; dropOnFail = 1; }
  else { successRate = 0.42 - (next - 13) * 0.05; dropOnFail = 1; }

  let auraLabel = '凡铁微光';
  let auraColor = '#94a3b8';
  if (curLevel >= 15) { auraLabel = '★ 终极金虹神光 (+15)'; auraColor = '#ffd43b'; }
  else if (curLevel >= 12) { auraLabel = '⚡ 苍穹紫电光效 (+12)'; auraColor = '#d946ef'; }
  else if (curLevel >= 10) { auraLabel = '🔥 苍蓝魂炎光效 (+10)'; auraColor = '#00e5ff'; }
  else if (curLevel >= 7) { auraLabel = '✦ 冰蓝精炼光晕 (+7)'; auraColor = '#38bdf8'; }
  return { goldCost, shardCost, successRate, dropOnFail, auraLabel, auraColor };
}

export function getEffectiveGearStats(item: GearItem): Required<GearStats> {
  const m = enhanceMultiplier(item.enhance);
  const b = item.baseStats;
  return {
    atk: Math.round((b.atk || 0) * m),
    maxHp: Math.round((b.maxHp || 0) * m),
    crit: Number(((b.crit || 0) * (1 + item.enhance * 0.035)).toFixed(3)),
    cdr: Number(Math.min(0.28, (b.cdr || 0) * (1 + item.enhance * 0.025)).toFixed(3)),
    speed: Math.round((b.speed || 0) * (1 + item.enhance * 0.02)),
    lifesteal: Math.round((b.lifesteal || 0) * (1 + item.enhance * 0.04)),
    skillDmg: Number(((b.skillDmg || 0) * (1 + item.enhance * 0.045)).toFixed(3)),
  };
}

export function calcGearScore(item: GearItem): number {
  const s = getEffectiveGearStats(item);
  return Math.round(
    s.atk * 7.5 +
    s.maxHp * 1.15 +
    s.crit * 480 +
    s.cdr * 520 +
    s.speed * 1.4 +
    s.lifesteal * 18 +
    s.skillDmg * 500 +
    item.enhance * 14
  );
}

export function rollEquipmentDrop(opts: {
  tierScale?: number;
  guaranteedMinRarity?: Rarity;
  forcedSlot?: EquipSlot;
  epicRateBonus?: number;
}): GearItem {
  const slots: EquipSlot[] = ['weapon', 'armor', 'accessory', 'core'];
  const slot = opts.forcedSlot || slots[Math.floor(Math.random() * slots.length)];
  const r = Math.random();
  const bonus = opts.epicRateBonus || 0;
  let rarity: Rarity = 'rare';
  if (r < 0.14 + bonus * 0.45) rarity = 'epic';
  else if (r < 0.36 + bonus * 0.55) rarity = 'legendary';
  else if (r < 0.68 + bonus * 0.30) rarity = 'unique';

  const order: Rarity[] = ['rare', 'unique', 'legendary', 'epic'];
  if (opts.guaranteedMinRarity && order.indexOf(rarity) < order.indexOf(opts.guaranteedMinRarity)) {
    rarity = opts.guaranteedMinRarity;
  }

  const mul = RARITY_META[rarity].powerMul * (opts.tierScale || 1.0) * (0.92 + Math.random() * 0.18);
  const baseStats: GearStats = {};

  if (slot === 'weapon') {
    baseStats.atk = Math.max(5, Math.round(8.5 * mul));
    baseStats.crit = Number((0.035 * mul).toFixed(3));
    if (rarity === 'legendary' || rarity === 'epic') {
      baseStats.skillDmg = Number((0.065 * mul).toFixed(3));
    }
    if (rarity === 'epic' && Math.random() < 0.6) {
      baseStats.lifesteal = Math.max(2, Math.round(1.6 * mul));
    }
  } else if (slot === 'armor') {
    baseStats.maxHp = Math.max(20, Math.round(34 * mul));
    baseStats.atk = Math.round(2.6 * mul);
    if (rarity !== 'rare') baseStats.speed = Math.round(10 * mul);
    if (rarity === 'epic') baseStats.lifesteal = Math.max(2, Math.round(1.4 * mul));
  } else if (slot === 'accessory') {
    baseStats.crit = Number((0.04 * mul).toFixed(3));
    baseStats.cdr = Number(Math.min(0.16, 0.035 * mul).toFixed(3));
    baseStats.atk = Math.round(3.8 * mul);
    if (rarity === 'legendary' || rarity === 'epic') baseStats.speed = Math.round(12 * mul);
  } else {
    baseStats.skillDmg = Number((0.075 * mul).toFixed(3));
    baseStats.atk = Math.round(4.4 * mul);
    baseStats.maxHp = Math.round(20 * mul);
    if (rarity === 'epic') baseStats.cdr = Number(Math.min(0.14, 0.045 * mul).toFixed(3));
  }

  const pool = GEAR_NAMES[slot][rarity];
  const name = pool[Math.floor(Math.random() * pool.length)];
  const flv = GEAR_FLAVORS[rarity][0];

  // Assign authentic DNF Set Synergy on Unique(35%), Legendary(80%), Epic(100%)!
  const setPool: SetId[] = ['thunder', 'shadow', 'asura'];
  let setId: SetId | undefined;
  if (rarity === 'epic' || (rarity === 'legendary' && Math.random() < 0.82) || (rarity === 'unique' && Math.random() < 0.35)) {
    setId = setPool[Math.floor(Math.random() * setPool.length)];
  }

  return {
    uid: `gear_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    slot,
    rarity,
    setId,
    enhance: rarity === 'epic' && Math.random() < 0.25 ? 3 : 0,
    baseStats,
    flavor: flv,
    createdAt: Date.now(),
  };
}

export function reforgeGearAffixes(item: GearItem): GearItem {
  const rerolled = rollEquipmentDrop({
    forcedSlot: item.slot,
    guaranteedMinRarity: item.rarity,
    tierScale: 1.12,
  });
  // Keep exact rarity, name, uid, enhance level; upgrade stats & potentially roll/keep a Set Tag!
  const sets: SetId[] = ['thunder', 'shadow', 'asura'];
  const nextSet = item.setId || (Math.random() < 0.65 ? sets[Math.floor(Math.random() * sets.length)] : undefined);
  return {
    ...item,
    setId: nextSet,
    baseStats: rerolled.baseStats,
  };
}

export interface RunRelic {
  id: string;
  icon: string;
  name: string;
  desc: string;
}

export const RUN_RELIC_POOL: RunRelic[] = [
  { id: 'vamp',   icon: '🩸', name: '猩红噬魂刃',   desc: '每次攻击命中吸血 +3 HP，击杀额外回血 +8 HP' },
  { id: 'reach',  icon: '⚔️', name: '太刀延伸核心', desc: '本局攻击力 +10，斩击横向与纵深范围扩大 22%' },
  { id: 'cdr',    icon: '⏱️', name: '魔战无双护肩', desc: '本局 Q/E/R 冷却缩短 24%，MP 回复翻倍' },
  { id: 'dash',   icon: '⚡', name: '残影爆裂冲刺', desc: '冲刺冷却缩短 35%，穿身冲刺沿途造成 30 电弧伤害' },
  { id: 'shield', icon: '❄️', name: '凛冬圣骑重甲', desc: '最大生命 +35 并回血 45，每进新房获 32 点护盾' },
  { id: 'wisp',   icon: '🏮', name: '伴生翠焰鬼火', desc: '每 2.0 秒自动唤出追踪翠焰鬼火追杀异轴敌人' },
  { id: 'crit',   icon: '💠', name: '破极兵刃核心', desc: '暴击率 +24%，破韧效率 +40%，觉醒充能 +45%' },
];
