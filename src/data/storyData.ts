import { HeroId } from './gameData';

// =========================================================================
// 1. CLASS ADVANCEMENT (转职一转 Lv.3 + 二次觉醒 Lv.8)
// =========================================================================
export type JobBranchId =
  | 'cyber_thunder'
  | 'cyber_chrono'
  | 'crimson_berserk'
  | 'crimson_kensei'
  | 'frost_empress'
  | 'frost_paladin'
  | 'jade_exorcist'
  | 'jade_tempest';

export interface JobSpec {
  id: JobBranchId;
  heroId: HeroId;
  name: string;
  enName: string;
  awaken2Name: string;
  awaken2En: string;
  color: string;
  badge: string;
  tagline: string;
  lore: string;
  bonusesText: string[];
  awaken2BonusText: string;
  // Concrete stat & combat modifiers applied live in DungeonEngine!
  atkPct?: number;
  hpPct?: number;
  critAdd?: number;
  cdrAdd?: number;
  skillDmgAdd?: number;
  lifestealAdd?: number;
  killHealAdd?: number;
  speedAdd?: number;
  rangePct?: number;
  shieldAdd?: number;
  staggerAdd?: number;
  energyMulAdd?: number;
  witchBonusSec?: number;
  extraWisp?: number;
  jobThunderProc?: number;
}

export const JOB_CATALOG: Record<HeroId, [JobSpec, JobSpec]> = {
  cyber: [
    {
      id: 'cyber_thunder',
      heroId: 'cyber',
      name: '雷霆剑豪',
      enName: 'THUNDER SLAYER',
      awaken2Name: '真 · 天穹剑极',
      awaken2En: 'NEO: SKY SOVEREIGN',
      color: '#00e5ff',
      badge: '⚡ 雷霆剑豪',
      tagline: '高频电磁过载 · 普攻落雷破韧流',
      lore: '将体内零号脉冲反应堆解锁至超频态，每一记刀锋斩击都会牵引高空电磁落雷，正面撕碎一切领主霸体。',
      bonusesText: ['攻击力 +18%', '普攻 28% 概率追加天雷斩击', '全技能破韧效率 +25%'],
      awaken2BonusText: '二次觉醒【真·天穹剑极】：全伤害 +22% · 觉醒充能 +35% · 进图获 +25 电磁护盾',
      atkPct: 0.18,
      staggerAdd: 0.25,
      jobThunderProc: 0.28,
    },
    {
      id: 'cyber_chrono',
      heroId: 'cyber',
      name: '时空影舞',
      enName: 'CHRONO PHANTOM',
      awaken2Name: '真 · 零时支配者',
      awaken2En: 'NEO: CHRONO RULER',
      color: '#a855f7',
      badge: '⏱️ 时空影舞',
      tagline: '极限冷却缩减 · 魔女时停刺杀流',
      lore: '舍弃正面硬拼，将神经反射同步至亚光速频段；在敌人攻击落下的毫厘瞬间切入时空夹缝，以无限连招收割全场。',
      bonusesText: ['技能冷却 -18%', '暴击率 +16%', '极限闪避魔女时间延长 +0.55s'],
      awaken2BonusText: '二次觉醒【真·零时支配者】：全伤害 +22% · 冲刺冷却 -25% · 觉醒充能 +35%',
      cdrAdd: 0.18,
      critAdd: 0.16,
      witchBonusSec: 0.55,
      speedAdd: 28,
    },
  ],
  crimson: [
    {
      id: 'crimson_berserk',
      heroId: 'crimson',
      name: '血狱狂魔',
      enName: 'BLOOD BERSERKER',
      awaken2Name: '真 · 猩红帝血',
      awaken2En: 'NEO: CRIMSON EMPEROR',
      color: '#ff2442',
      badge: '🩸 血狱狂魔',
      tagline: '以血换血 · 巨幅攻距吸血狂战流',
      lore: '完全解放猩红妖刀中封印的蚀月魔血，刀气化作吞噬生机的血海，越战越狂、在枪林弹雨中屹立不倒。',
      bonusesText: ['攻击力 +22%', '命中吸血 +6 HP', '斩击攻击范围 +15%'],
      awaken2BonusText: '二次觉醒【真·猩红帝血】：全伤害 +22% · 击杀额外回复 +14 HP · 最大生命 +18%',
      atkPct: 0.22,
      lifestealAdd: 6,
      rangePct: 0.15,
    },
    {
      id: 'crimson_kensei',
      heroId: 'crimson',
      name: '绯红剑圣',
      enName: 'CRIMSON KENSEI',
      awaken2Name: '真 · 拔刀断罪',
      awaken2En: 'NEO: IAIDO SAINT',
      color: '#fb7185',
      badge: '🗡️ 绯红剑圣',
      tagline: '极致暴击居合 · 高频无色大招流',
      lore: '以绝对冷静驾驭妖刀杀意，将百年居合奥义融于瞬间拔刀，刀光起落间暴击贯穿领主核心。',
      bonusesText: ['暴击率 +20%', '技能冷却 -14%', '全技能伤害 +18%'],
      awaken2BonusText: '二次觉醒【真·拔刀断罪】：全伤害 +22% · 觉醒充能 +40% · 破韧效率 +25%',
      critAdd: 0.20,
      cdrAdd: 0.14,
      skillDmgAdd: 0.18,
    },
  ],
  frost: [
    {
      id: 'frost_empress',
      heroId: 'frost',
      name: '凛冬女皇',
      enName: 'WINTER EMPRESS',
      awaken2Name: '真 · 绝对零度',
      awaken2En: 'NEO: ABSOLUTE ZERO',
      color: '#38bdf8',
      badge: '❄️ 凛冬女皇',
      tagline: '全屏极寒爆发 · 永冬法术掌控流',
      lore: '执掌极地冰晶王冠，每一次挥剑都会引动零下百度的暴雪领域，将深渊大军凝固为晶莹冰雕。',
      bonusesText: ['全技能伤害 +26%', '进图初始护盾 +45', '技能冷却 -12%'],
      awaken2BonusText: '二次觉醒【真·绝对零度】：全伤害 +22% · 初始护盾额外 +55 · 暴击 +12%',
      skillDmgAdd: 0.26,
      shieldAdd: 45,
      cdrAdd: 0.12,
    },
    {
      id: 'frost_paladin',
      heroId: 'frost',
      name: '极冰圣骑',
      enName: 'FROST PALADIN',
      awaken2Name: '真 · 霜穹圣盾',
      awaken2En: 'NEO: GLACIAL AEGIS',
      color: '#7dd3fc',
      badge: '🛡️ 极冰圣骑',
      tagline: '不动冰铠 · 高血高攻硬撼领主流',
      lore: '将寒冰结晶锻造为贴身圣铠，兼顾强悍生存与重剑突进，无惧血月大主教的狂暴裁决光束。',
      bonusesText: ['最大生命 +28%', '攻击力 +16%', '破韧效率 +25%'],
      awaken2BonusText: '二次觉醒【真·霜穹圣盾】：全伤害 +22% · 初始护盾 +60 · 命中吸血 +5 HP',
      hpPct: 0.28,
      atkPct: 0.16,
      staggerAdd: 0.25,
    },
  ],
  jade: [
    {
      id: 'jade_exorcist',
      heroId: 'jade',
      name: '冥炎鬼神',
      enName: 'NETHER EXORCIST',
      awaken2Name: '真 · 百鬼夜行王',
      awaken2En: 'NEO: YAKSHA SOVEREIGN',
      color: '#18f2a8',
      badge: '🔥 冥炎鬼神',
      tagline: '无限鬼火召唤 · 冥炎领域轰炸流',
      lore: '与幽冥鸟居的古老鬼神缔结血契，漫天翠焰鬼火自动索敌轰炸，举手投足化作百鬼夜行炼狱。',
      bonusesText: ['全技能伤害 +28%', '自动追踪鬼火数量 +1', '觉醒充能 +25%'],
      awaken2BonusText: '二次觉醒【真·百鬼夜行王】：全伤害 +22% · 额外鬼火 +1 · 技能冷却 -12%',
      skillDmgAdd: 0.28,
      extraWisp: 1,
      energyMulAdd: 0.25,
    },
    {
      id: 'jade_tempest',
      heroId: 'jade',
      name: '翠影疾风',
      enName: 'JADE TEMPEST',
      awaken2Name: '真 · 岚刃剑仙',
      awaken2En: 'NEO: GALE BLADE',
      color: '#34d399',
      badge: '🌿 翠影疾风',
      tagline: '御风鬼步 · 极致移速暴击旋风流',
      lore: '化身为穿梭于竹林暗夜的翠绿疾风，鬼步踏雪无痕，以狂风暴雨般的连段与旋风斩席卷战场。',
      bonusesText: ['移速 +48', '技能冷却 -18%', '暴击率 +16%'],
      awaken2BonusText: '二次觉醒【真·岚刃剑仙】：全伤害 +22% · 攻击力 +16% · 魔女时间 +0.4s',
      speedAdd: 48,
      cdrAdd: 0.18,
      critAdd: 0.16,
      witchBonusSec: 0.4,
    },
  ],
};

export function findJobSpec(jobId: JobBranchId | null | undefined): JobSpec | null {
  if (!jobId) return null;
  for (const list of Object.values(JOB_CATALOG)) {
    const found = list.find((j) => j.id === jobId);
    if (found) return found;
  }
  return null;
}

// =========================================================================
// 2. 4-TIER VISUAL SKILL TREE (真实树状前置依赖 + 实战属性注入)
// =========================================================================
export type TreeNodeId =
  | 'sword_mastery'
  | 'vital_body'
  | 'crit_edge'
  | 'swift_flow'
  | 'stagger_break'
  | 'job_wrath'
  | 'job_chrono'
  | 'neo_transcend';

export interface SkillTreeNodeSpec {
  id: TreeNodeId;
  tier: 1 | 2 | 3 | 4;
  col: number; // 0..2 horizontal grid positioning
  icon: string;
  name: string;
  maxRank: number;
  reqLv: number;
  reqJob?: boolean;
  reqAwaken2?: boolean;
  parents: TreeNodeId[];
  desc: (rank: number) => string;
  perRankLabel: string;
}

export const SKILL_TREE_NODES: SkillTreeNodeSpec[] = [
  {
    id: 'sword_mastery',
    tier: 1,
    col: 0,
    icon: '⚔️',
    name: '蚀界剑术精通',
    maxRank: 3,
    reqLv: 1,
    parents: [],
    perRankLabel: 'ATK +7 / 级',
    desc: (r) => `基础武器攻击力永久 +${r * 7}（下一级 +${(r + 1) * 7}）`,
  },
  {
    id: 'vital_body',
    tier: 1,
    col: 2,
    icon: '🛡️',
    name: '深渊体魄淬炼',
    maxRank: 3,
    reqLv: 1,
    parents: [],
    perRankLabel: 'HP +26 · 护盾 +10 / 级',
    desc: (r) => `最大生命 +${r * 26}，每房护盾 +${r * 10}`,
  },
  {
    id: 'crit_edge',
    tier: 2,
    col: 0,
    icon: '⚡',
    name: '致命刃芒',
    maxRank: 3,
    reqLv: 2,
    parents: ['sword_mastery'],
    perRankLabel: '暴击率 +6% / 级',
    desc: (r) => `全攻击暴击率 +${r * 6}%，更容易触发重击色差爆发`,
  },
  {
    id: 'stagger_break',
    tier: 2,
    col: 1,
    icon: '💥',
    name: '破极震击',
    maxRank: 3,
    reqLv: 2,
    parents: ['sword_mastery', 'vital_body'],
    perRankLabel: '破韧 +22% · 技伤 +8% / 级',
    desc: (r) => `削韧效率 +${r * 22}%，全技能伤害 +${r * 8}%`,
  },
  {
    id: 'swift_flow',
    tier: 2,
    col: 2,
    icon: '🌪️',
    name: '极速流转',
    maxRank: 3,
    reqLv: 2,
    parents: ['vital_body'],
    perRankLabel: '冷却 -6% · 移速 +16 / 级',
    desc: (r) => `技能冷却 -${r * 6}%，移动速度 +${r * 16}`,
  },
  {
    id: 'job_wrath',
    tier: 3,
    col: 0,
    icon: '🔥',
    name: '转职奥义 · 极意增幅',
    maxRank: 2,
    reqLv: 3,
    reqJob: true,
    parents: ['crit_edge', 'stagger_break'],
    perRankLabel: '技伤 +16% · 吸血 +3 / 级',
    desc: (r) => `【需一转】全技能伤害 +${r * 16}%，普攻命中吸血 +${r * 3} HP`,
  },
  {
    id: 'job_chrono',
    tier: 3,
    col: 2,
    icon: '⏳',
    name: '转职奥义 · 时空充能',
    maxRank: 2,
    reqLv: 3,
    reqJob: true,
    parents: ['stagger_break', 'swift_flow'],
    perRankLabel: '觉醒充能 +25% · 闪避CD -15% / 级',
    desc: (r) => `【需一转】觉醒充能速度 +${r * 25}%，瞬步闪避冷却 -${r * 15}%`,
  },
  {
    id: 'neo_transcend',
    tier: 4,
    col: 1,
    icon: '👑',
    name: '终焉蚀界解放',
    maxRank: 1,
    reqLv: 8,
    reqAwaken2: true,
    parents: ['job_wrath', 'job_chrono'],
    perRankLabel: 'ATK+22% · HP+20% · 进图满觉醒!',
    desc: () => '【需二次觉醒】最终攻击 +22%、生命 +20%、暴击 +10%，且每次进入地下城初始觉醒能量直接 100%！',
  },
];

// =========================================================================
// 3. STORY SCRIPT & MAIN / BOUNTY QUESTS (世界观主线剧本 + 剧情对话演出)
// =========================================================================
export interface DialogueLine {
  speaker: string;
  role: string;
  avatar: 'seria' | 'kiri' | 'gsd' | 'hero';
  text: string;
}

export type QuestCategory = 'main' | 'bounty';

export interface QuestProgressContext {
  heroLv: number;
  hasJob: boolean;
  hasAwaken2: boolean;
  treePointsSpent: number;
  clears: number;
  totalKills: number;
  maxCombo: number;
  maxEnhance: number;
  reforgeCount: number;
  witchDodges: number;
  bladeBossKills: number;
  archonBossKills: number;
  sanctumCleared: boolean;
  catacombsCleared: boolean;
  cathedralCleared: boolean;
}

export interface QuestSpec {
  id: string;
  category: QuestCategory;
  chapterTag: string;
  title: string;
  npcName: string;
  npcRole: string;
  summary: string;
  objectiveText: string;
  prereqQuestId?: string;
  rewardGold: number;
  rewardShards: number;
  rewardExp: number;
  rewardSp?: number;
  rewardGearRarity?: 'unique' | 'legendary' | 'epic';
  rewardTitle?: string;
  dialogue: DialogueLine[];
  getProgress: (ctx: QuestProgressContext) => { cur: number; target: number };
}

export const WORLD_LORE_PROLOGUE =
  '公元 2099 年，「猩红蚀月」撕裂穹顶，将圣堂、墓穴、古神社与近未来赛博都市折叠为四重深渊裂隙。三名窃取天体神格的深渊领主正筹备终焉献祭——唯有觉醒蚀界共振因子的猎魔人，能够通过转职突破与剑道觉醒，斩断蚀月枷锁、重铸黎明。';

export const QUEST_CATALOG: QuestSpec[] = [
  // ---- MAIN STORY CHAPTERS (5 Acts) ----
  {
    id: 'main_ch0',
    category: 'main',
    chapterTag: '序章 · ACT 0',
    title: '蚀月降临 · 初探洛兰暗廊',
    npcName: '守望者 · 赛丽亚',
    npcRole: '圣堂避难所引路人',
    summary: '洛兰圣堂外殿的封印刚刚碎裂，大量赛博潜行刺客与怨灵正涌出裂隙。',
    objectiveText: '通关任意地下城 1 次（推荐：洛兰暗廊 · 蚀界圣堂）',
    rewardGold: 420,
    rewardShards: 18,
    rewardExp: 160,
    rewardSp: 1,
    dialogue: [
      {
        speaker: '守望者 · 赛丽亚',
        role: '圣堂避难所引路人',
        avatar: 'seria',
        text: '你终于醒了！刚才猩红蚀月的波动直接震碎了「洛兰暗廊」的外层结界，深渊绯红之瞳正在圣坛深处复苏！',
      },
      {
        speaker: '当前出战英雄',
        role: '蚀界斩影猎魔人',
        avatar: 'hero',
        text: '兵器还在鸣响……既然结界已经撕裂，就由我先一步踏入圣堂，把那群潜伏在暗影里的魔物彻底清扫干净。',
      },
      {
        speaker: '守望者 · 赛丽亚',
        role: '圣堂避难所引路人',
        avatar: 'seria',
        text: '小心廊道里新出现的「周期地刺陷阱」，不过你也可以斩爆「爆裂魔晶桶」反杀魔物！平安归来后，我会把避难所军资与技能点交给你。',
      },
    ],
    getProgress: (c) => ({ cur: Math.min(1, c.clears), target: 1 }),
  },
  {
    id: 'main_ch1',
    category: 'main',
    chapterTag: '第一章 · ACT I',
    title: '凯丽的锻造炉 · 淬刃破霸体',
    npcName: '锻造宗师 · 凯丽',
    npcRole: '深渊锻造炉主理人',
    summary: '深层墓穴的精英重甲骑士身怀金色霸体，必须先强化兵器或重铸史诗套装词条。',
    objectiveText: '将任意装备强化至 +6 及以上（或完成 1 次深渊词条重铸）',
    prereqQuestId: 'main_ch0',
    rewardGold: 560,
    rewardShards: 28,
    rewardExp: 220,
    rewardGearRarity: 'legendary',
    dialogue: [
      {
        speaker: '锻造宗师 · 凯丽',
        role: '深渊锻造炉主理人',
        avatar: 'kiri',
        text: '哟，从洛兰暗廊活着走出来的新人！不错嘛——不过单靠手里的初始兵器，遇到咒印墓穴里的霸体领骑可是会崩刃的。',
      },
      {
        speaker: '锻造宗师 · 凯丽',
        role: '深渊锻造炉主理人',
        avatar: 'kiri',
        text: '来我的深渊锻造炉把武器冲上 +6（或洗一次深渊词条），顺便凑齐「天御 / 幽魂 / 修罗」两件套！成了我额外送你一件传说级神装！',
      },
    ],
    getProgress: (c) => ({
      cur: c.maxEnhance >= 6 || c.reforgeCount >= 1 ? 1 : 0,
      target: 1,
    }),
  },
  {
    id: 'main_ch2',
    category: 'main',
    chapterTag: '第二章 · ACT II',
    title: '命运分歧 · 一转觉醒试炼',
    npcName: '剑圣导师 · G.S.D',
    npcRole: '暗黑演武馆宗师',
    summary: '角色达到 Lv.3 后共振因子迎来首次突破，是时候抉择专属转职流派并点亮技能树！',
    objectiveText: '英雄升至 Lv.3 完成【一转转职】，并在技能树点亮至少 2 个节点',
    prereqQuestId: 'main_ch1',
    rewardGold: 780,
    rewardShards: 36,
    rewardExp: 300,
    rewardSp: 3,
    dialogue: [
      {
        speaker: '剑圣导师 · G.S.D',
        role: '暗黑演武馆宗师',
        avatar: 'gsd',
        text: '听见你剑锋里的风声了吗？你的蚀界共振因子已经触及第一道境界壁垒——再进一步，便能脱离凡胎剑士，踏入真正的「转职」领域。',
      },
      {
        speaker: '当前出战英雄',
        role: '蚀界斩影猎魔人',
        avatar: 'hero',
        text: '两条截然不同的觉醒之路……无论是极致爆发，还是掌控时空与元素，我都将以此刃贯彻到底。',
      },
      {
        speaker: '剑圣导师 · G.S.D',
        role: '暗黑演武馆宗师',
        avatar: 'gsd',
        text: '去「技能转职」页面完成你的一转抉择，并点亮技能树节点。完成后我会传授你额外的 3 点珍贵 SP！',
      },
    ],
    getProgress: (c) => ({
      cur: (c.hasJob ? 1 : 0) + (c.treePointsSpent >= 2 ? 1 : 0),
      target: 2,
    }),
  },
  {
    id: 'main_ch3',
    category: 'main',
    chapterTag: '第三章 · ACT III',
    title: '幽冥剑冢 · 讨伐千刃剑魔',
    npcName: '守望者 · 赛丽亚',
    npcRole: '圣堂避难所引路人',
    summary: '第二使徒「幽冥千刃剑魔」已盘踞在咒印墓穴深处，率领百鬼鸟居的死神收割灵魂。',
    objectiveText: '通关【咒印墓穴 · 幽冥回廊】击败幽冥千刃剑魔（或累计斩杀 25 魔物）',
    prereqQuestId: 'main_ch2',
    rewardGold: 1120,
    rewardShards: 52,
    rewardExp: 460,
    rewardSp: 2,
    rewardGearRarity: 'epic',
    dialogue: [
      {
        speaker: '守望者 · 赛丽亚',
        role: '圣堂避难所引路人',
        avatar: 'seria',
        text: '不好了！咒印墓穴连接上了异界「百鬼翠炎鸟居」，第二使徒【幽冥千刃剑魔】刚刚苏醒——它的三段残影瞬斩连精英骑士团都挡不住！',
      },
      {
        speaker: '剑圣导师 · G.S.D',
        role: '暗黑演武馆宗师',
        avatar: 'gsd',
        text: '看清它瞬斩前的红光起手，用冲刺触发「极限闪避 · 魔女时间」便可反客为主。去吧，拿下它后，你的史诗神装与二觉契机就在眼前！',
      },
    ],
    getProgress: (c) => ({
      cur: c.catacombsCleared || c.bladeBossKills >= 1 ? 25 : Math.min(25, c.totalKills),
      target: 25,
    }),
  },
  {
    id: 'main_ch4',
    category: 'main',
    chapterTag: '终章 · FINALE',
    title: '血月断罪 · 二次觉醒终焉之战',
    npcName: '守望者 · 赛丽亚',
    npcRole: '圣堂避难所引路人',
    summary: '大主教正在血月大教堂举行终焉献祭！达成 Lv.8 二次觉醒，直面最高裁决者！',
    objectiveText: '达成【二次觉醒（Lv.8）】并通关【血月大教堂】或累计通关 5 次',
    prereqQuestId: 'main_ch3',
    rewardGold: 2200,
    rewardShards: 95,
    rewardExp: 800,
    rewardSp: 3,
    rewardGearRarity: 'epic',
    rewardTitle: '蚀界破晓之刃',
    dialogue: [
      {
        speaker: '守望者 · 赛丽亚',
        role: '圣堂避难所引路人',
        avatar: 'seria',
        text: '天穹的猩红日蚀已经到达顶峰……【血月圣堂大主教】正在十重血月教堂深处咏唱终焉裁决！',
      },
      {
        speaker: '当前出战英雄',
        role: '蚀界斩影猎魔人',
        avatar: 'hero',
        text: '这就是最后一战了。当我的二次觉醒彻底解放之时，连血月本身也将被一刀两断！',
      },
    ],
    getProgress: (c) => ({
      cur: (c.hasAwaken2 ? 1 : 0) + (c.cathedralCleared || c.archonBossKills >= 1 || c.clears >= 5 ? 1 : 0),
      target: 2,
    }),
  },

  // ---- SIDE / BOUNTY QUESTS (High-Reward Parallel Progression!) ----
  {
    id: 'bounty_combo',
    category: 'bounty',
    chapterTag: '演武悬赏',
    title: '华丽连段 · S 级剑技演练',
    npcName: '剑圣导师 · G.S.D',
    npcRole: '暗黑演武馆宗师',
    summary: '善用浮空上挑 [K] 与聚怪技 [E] 衔接大招，打出如行云流水般的华丽连击。',
    objectiveText: '任意单局达成 18+ HITS 最高连击',
    rewardGold: 340,
    rewardShards: 16,
    rewardExp: 180,
    rewardSp: 1,
    dialogue: [
      {
        speaker: '剑圣导师 · G.S.D',
        role: '暗黑演武馆宗师',
        avatar: 'gsd',
        text: '真正的动作猎魔人从不站桩互砍——用 [K] 浮空、[E] 聚怪把连击数推上 18 HITS 以上，我便赠予你额外的技能研习点！',
      },
    ],
    getProgress: (c) => ({ cur: Math.min(18, c.maxCombo), target: 18 }),
  },
  {
    id: 'bounty_witch',
    category: 'bounty',
    chapterTag: '技巧悬赏',
    title: '时空行者 · 魔女时间掌握',
    npcName: '剑圣导师 · G.S.D',
    npcRole: '暗黑演武馆宗师',
    summary: '在敌人攻击或弹幕命中前的极限瞬间冲刺，触发全场 0.16× 慢动作魔女时间。',
    objectiveText: '累计触发 2 次【极限闪避 · 魔女时间】',
    rewardGold: 420,
    rewardShards: 22,
    rewardExp: 220,
    dialogue: [
      {
        speaker: '剑圣导师 · G.S.D',
        role: '暗黑演武馆宗师',
        avatar: 'gsd',
        text: '生死一线时的极限瞬步会令周遭时空冻结——去实战中成功触发 2 次魔女时间，向我证明你的反应神经！',
      },
    ],
    getProgress: (c) => ({ cur: Math.min(2, c.witchDodges), target: 2 }),
  },
  {
    id: 'bounty_slayer',
    category: 'bounty',
    chapterTag: '讨伐悬赏',
    title: '深渊清道夫 · 魔物肃清令',
    npcName: '守望者 · 赛丽亚',
    npcRole: '圣堂避难所引路人',
    summary: '持续肃清各层地下城涌出的深渊魔物，赢取丰厚远征赏金与升级经验。',
    objectiveText: '累计斩杀 30 名深渊魔物',
    rewardGold: 520,
    rewardShards: 26,
    rewardExp: 320,
    dialogue: [
      {
        speaker: '守望者 · 赛丽亚',
        role: '圣堂避难所引路人',
        avatar: 'seria',
        text: '避难所外围的魔物侦察队越来越密集了，拜托你累计清理 30 名深渊魔物，这是工会的双倍悬赏！',
      },
    ],
    getProgress: (c) => ({ cur: Math.min(30, c.totalKills), target: 30 }),
  },
  {
    id: 'bounty_forge10',
    category: 'bounty',
    chapterTag: '锻造悬赏',
    title: '凯丽的执念 · 霓虹神光 +10',
    npcName: '锻造宗师 · 凯丽',
    npcRole: '深渊锻造炉主理人',
    summary: '武器强化至 +10 即可觉醒蓝光粒子拖尾，战力飙升！',
    objectiveText: '任意装备强化达到 +10 及以上',
    rewardGold: 880,
    rewardShards: 48,
    rewardExp: 360,
    rewardGearRarity: 'epic',
    dialogue: [
      {
        speaker: '锻造宗师 · 凯丽',
        role: '深渊锻造炉主理人',
        avatar: 'kiri',
        text: '想见识武器挥砍时的霓虹流光特效吗？冲上 +10 给我看看，本小姐私藏的史诗神装直接归你！',
      },
    ],
    getProgress: (c) => ({ cur: Math.min(10, c.maxEnhance), target: 10 }),
  },
];
