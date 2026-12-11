import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calcGearScore,
  DungeonId,
  EquipSlot,
  GearItem,
  getEffectiveGearStats,
  getEnhanceRule,
  HERO_KITS,
  HeroId,
  RARITY_META,
  reforgeGearAffixes,
  rollEquipmentDrop,
  SetId,
  TITLE_CATALOG,
} from '../data/gameData';
import {
  findJobSpec,
  JobBranchId,
  QUEST_CATALOG,
  QuestProgressContext,
  SKILL_TREE_NODES,
  TreeNodeId,
} from '../data/storyData';
import { playSfx, vibrate } from '../engine/sfx';

const SAVE_KEY = 'eclipse_blade_commercial_save_v1';

export interface HeroProgression {
  lv: number;
  exp: number;
  sp: number;
  skillLevels: [number, number, number, number];
  jobId: JobBranchId | null;
  awakened2: boolean;
  skillTree: Partial<Record<TreeNodeId, number>>;
}

export interface TouchSettings {
  scale: number;   // 0.8..1.25
  opacity: number; // 0.45..1.0
  haptics: boolean;
}

export interface SaveRecords {
  runs: number;
  clears: number;
  totalKills: number;
  maxCombo: number;
  bestEndlessWave: number;
  witchDodges: number;
  maxEnhanceReached: number;
  reforgeCount: number;
  claimedQuests: string[];
  enemyKills: Record<string, number>;
  dungeonGrades: Partial<Record<DungeonId, string>>;
  titles: string[];
}

export interface GameSave {
  activeHero: HeroId;
  audioEnabled: boolean;
  bgmEnabled: boolean;
  gold: number;
  shards: number;
  potHp: number;
  potMp: number;
  touchSettings: TouchSettings;
  heroes: Record<HeroId, HeroProgression>;
  equipped: Record<EquipSlot, GearItem | null>;
  inventory: GearItem[];
  records: SaveRecords;
}

export interface ActiveSetState {
  thunder: number;
  shadow: number;
  asura: number;
}

export interface ComputedHeroStats {
  lv: number;
  maxHp: number;
  maxMp: number;
  atk: number;
  speed: number;
  range: number;
  critChance: number;
  cdrMul: number;
  lifesteal: number;
  skillDmgMul: number;
  energyMul: number;
  startShield: number;
  weaponEnhance: number;
  gearScore: number;
  skillLevels: [number, number, number, number];
  sets: ActiveSetState;
  unlockedTitles: string[];
  staggerMul: number;
  dashCdMul: number;
  startEnergy: number;
  killHeal: number;
  witchBonusSec: number;
  extraWisp: number;
  jobThunderProc: number;
  jobTitle: string;
  jobBadge: string;
  jobColor: string;
}

export interface EnhanceResult {
  ok: boolean;
  message: string;
  newLevel: number;
}

export function expForNextLevel(lv: number): number {
  return Math.round(110 * Math.pow(1.28, lv - 1));
}

function createStarterSave(): GameSave {
  const starterWeapon: GearItem = {
    uid: 'starter_weapon_1',
    name: '流光脉冲太刀 · 初代',
    slot: 'weapon',
    rarity: 'unique',
    setId: 'thunder',
    enhance: 5,
    baseStats: { atk: 12, crit: 0.05, skillDmg: 0.06 },
    flavor: '蚀界猎魔人的制式神器太刀，自带「天御雷霆」套装印记！',
    createdAt: Date.now(),
  };
  const starterArmor: GearItem = {
    uid: 'starter_armor_1',
    name: '黑曜纳米战斗大衣',
    slot: 'armor',
    rarity: 'rare',
    enhance: 3,
    baseStats: { maxHp: 42, atk: 3, speed: 12 },
    flavor: '轻量化暗影战衣，兼顾机动性与深渊抗性。',
    createdAt: Date.now(),
  };
  const starterRing: GearItem = {
    uid: 'starter_ring_1',
    name: '暗金充能指环',
    slot: 'accessory',
    rarity: 'unique',
    setId: 'thunder',
    enhance: 2,
    baseStats: { crit: 0.05, cdr: 0.04, atk: 5 },
    flavor: '与天御太刀共鸣，穿戴即刻激活「天御雷霆 2 件套」落雷特效！',
    createdAt: Date.now(),
  };
  const bagBonus = rollEquipmentDrop({ forcedSlot: 'core', guaranteedMinRarity: 'epic', tierScale: 1.05 });

  const baseHero = (): HeroProgression => ({
    lv: 1,
    exp: 0,
    sp: 4,
    skillLevels: [1, 1, 1, 1],
    jobId: null,
    awakened2: false,
    skillTree: {},
  });

  return {
    activeHero: 'cyber',
    audioEnabled: true,
    bgmEnabled: true,
    gold: 960,
    shards: 52,
    potHp: 5,
    potMp: 4,
    touchSettings: { scale: 1.0, opacity: 0.88, haptics: true },
    heroes: {
      cyber: baseHero(),
      crimson: baseHero(),
      frost: baseHero(),
      jade: baseHero(),
    },
    equipped: {
      weapon: starterWeapon,
      armor: starterArmor,
      accessory: starterRing,
      core: null,
    },
    inventory: [bagBonus],
    records: {
      runs: 0,
      clears: 0,
      totalKills: 0,
      maxCombo: 0,
      bestEndlessWave: 0,
      witchDodges: 0,
      maxEnhanceReached: 5,
      reforgeCount: 0,
      claimedQuests: [],
      enemyKills: {},
      dungeonGrades: {},
      titles: ['蚀界初醒者'],
    },
  };
}

function loadSave(): GameSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createStarterSave();
    const parsed = JSON.parse(raw) as Partial<GameSave>;
    const def = createStarterSave();
    const mergedHeroes = { ...def.heroes };
    for (const hid of ['cyber', 'crimson', 'frost', 'jade'] as HeroId[]) {
      mergedHeroes[hid] = {
        ...def.heroes[hid],
        ...(parsed.heroes?.[hid] || {}),
        skillTree: { ...(parsed.heroes?.[hid]?.skillTree || {}) },
      };
    }
    return {
      ...def,
      ...parsed,
      touchSettings: { ...def.touchSettings, ...(parsed.touchSettings || {}) },
      heroes: mergedHeroes,
      equipped: { ...def.equipped, ...(parsed.equipped || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : def.inventory,
      records: {
        ...def.records,
        ...(parsed.records || {}),
        claimedQuests: Array.isArray(parsed.records?.claimedQuests) ? parsed.records!.claimedQuests : [],
        enemyKills: { ...(parsed.records?.enemyKills || {}) },
      },
    };
  } catch {
    return createStarterSave();
  }
}

export function getUnlockedTitleIds(rec: SaveRecords): string[] {
  const out = new Set<string>(['first_blood']);
  if (rec.totalKills >= 50) out.add('slayer_50');
  if (rec.maxCombo >= 30) out.add('combo_30');
  if ((rec.maxEnhanceReached || 0) >= 10) out.add('forge_10');
  if (rec.clears >= 3) out.add('boss_hunter');
  if ((rec.witchDodges || 0) >= 5) out.add('witch_master');
  return Array.from(out);
}

export function buildQuestContext(save: GameSave, heroId: HeroId): QuestProgressContext {
  const prog = save.heroes[heroId];
  const treePointsSpent = Object.values(prog.skillTree || {}).reduce((acc, v) => acc + (v || 0), 0);
  const rec = save.records;
  return {
    heroLv: prog.lv,
    hasJob: Boolean(prog.jobId),
    hasAwaken2: Boolean(prog.awakened2),
    treePointsSpent,
    clears: rec.clears || 0,
    totalKills: rec.totalKills || 0,
    maxCombo: rec.maxCombo || 0,
    maxEnhance: rec.maxEnhanceReached || 0,
    reforgeCount: rec.reforgeCount || 0,
    witchDodges: rec.witchDodges || 0,
    bladeBossKills: rec.enemyKills?.boss_blade || 0,
    archonBossKills: rec.enemyKills?.boss_archon || 0,
    sanctumCleared: Boolean(rec.dungeonGrades?.sanctum),
    catacombsCleared: Boolean(rec.dungeonGrades?.catacombs),
    cathedralCleared: Boolean(rec.dungeonGrades?.cathedral),
  };
}

export function getClaimableQuestCount(save: GameSave): number {
  const ctx = buildQuestContext(save, save.activeHero);
  const claimed = new Set(save.records.claimedQuests || []);
  let count = 0;
  for (const q of QUEST_CATALOG) {
    if (claimed.has(q.id)) continue;
    if (q.prereqQuestId && !claimed.has(q.prereqQuestId)) continue;
    const p = q.getProgress(ctx);
    if (p.cur >= p.target) count++;
  }
  return count;
}

export function computeHeroStats(save: GameSave, heroId: HeroId): ComputedHeroStats {
  const kit = HERO_KITS[heroId];
  const prog = save.heroes[heroId];
  const lv = prog.lv;

  let atk = kit.atk + (lv - 1) * 4;
  let maxHp = kit.maxHp + (lv - 1) * 18;
  let speed = kit.speed;
  let range = kit.range;
  let critChance = heroId === 'cyber' ? 0.25 : 0.15;
  let cdrSum = 0;
  let lifesteal = heroId === 'crimson' ? 3 : 0;
  let killHeal = heroId === 'crimson' ? 6 : 0;
  let skillDmgSum = 0;
  let energyMul = 1.0;
  let startShield = heroId === 'frost' ? 28 + (lv - 1) * 4 : 0;
  let staggerMul = 1.0;
  let dashCdMul = 1.0;
  let startEnergy = 40;
  let witchBonusSec = 0;
  let extraWisp = 0;
  let jobThunderProc = 0;
  let gearScore = lv * 34;

  const sets: ActiveSetState = { thunder: 0, shadow: 0, asura: 0 };

  for (const slot of ['weapon', 'armor', 'accessory', 'core'] as EquipSlot[]) {
    const it = save.equipped[slot];
    if (!it) continue;
    const st = getEffectiveGearStats(it);
    atk += st.atk;
    maxHp += st.maxHp;
    critChance += st.crit;
    cdrSum += st.cdr;
    speed += st.speed;
    lifesteal += st.lifesteal;
    skillDmgSum += st.skillDmg;
    gearScore += calcGearScore(it);
    if (it.setId && Object.prototype.hasOwnProperty.call(sets, it.setId)) {
      sets[it.setId as SetId] += 1;
    }
  }

  // Apply 4-Tier Visual Skill Tree Nodes!
  const tree = prog.skillTree || {};
  const rSword = tree.sword_mastery || 0;
  const rVital = tree.vital_body || 0;
  const rCrit = tree.crit_edge || 0;
  const rStag = tree.stagger_break || 0;
  const rSwift = tree.swift_flow || 0;
  const rWrath = tree.job_wrath || 0;
  const rChrono = tree.job_chrono || 0;
  const rNeo = tree.neo_transcend || 0;

  atk += rSword * 7;
  maxHp += rVital * 26;
  startShield += rVital * 10;
  critChance += rCrit * 0.06;
  staggerMul += rStag * 0.22;
  skillDmgSum += rStag * 0.08 + rWrath * 0.16;
  cdrSum += rSwift * 0.06;
  speed += rSwift * 16;
  lifesteal += rWrath * 3;
  energyMul += rChrono * 0.25;
  dashCdMul *= Math.max(0.65, 1 - rChrono * 0.15);
  if (rNeo >= 1) {
    atk = Math.round(atk * 1.22);
    maxHp = Math.round(maxHp * 1.20);
    critChance += 0.10;
    startEnergy = 100;
  }
  const treeTotal = rSword + rVital + rCrit + rStag + rSwift + rWrath + rChrono + rNeo;
  gearScore += treeTotal * 28 + (rNeo >= 1 ? 120 : 0);

  // Apply Class Advancement (一转 Lv.3) & Secondary Awakening (二次觉醒 Lv.8)!
  const jobSpec = findJobSpec(prog.jobId);
  let jobTitle = kit.classTitle;
  let jobBadge = '未转职 · 见习斩影';
  let jobColor = kit.accent;

  if (jobSpec) {
    jobTitle = prog.awakened2 ? `${jobSpec.awaken2Name} // ${jobSpec.awaken2En}` : `${jobSpec.name} // ${jobSpec.enName}`;
    jobBadge = prog.awakened2 ? `👑 ${jobSpec.awaken2Name}` : jobSpec.badge;
    jobColor = jobSpec.color;
    if (jobSpec.atkPct) atk = Math.round(atk * (1 + jobSpec.atkPct));
    if (jobSpec.hpPct) maxHp = Math.round(maxHp * (1 + jobSpec.hpPct));
    if (jobSpec.critAdd) critChance += jobSpec.critAdd;
    if (jobSpec.cdrAdd) cdrSum += jobSpec.cdrAdd;
    if (jobSpec.skillDmgAdd) skillDmgSum += jobSpec.skillDmgAdd;
    if (jobSpec.lifestealAdd) lifesteal += jobSpec.lifestealAdd;
    if (jobSpec.killHealAdd) killHeal += jobSpec.killHealAdd;
    if (jobSpec.speedAdd) speed += jobSpec.speedAdd;
    if (jobSpec.rangePct) range = Math.round(range * (1 + jobSpec.rangePct));
    if (jobSpec.shieldAdd) startShield += jobSpec.shieldAdd;
    if (jobSpec.staggerAdd) staggerMul += jobSpec.staggerAdd;
    if (jobSpec.energyMulAdd) energyMul += jobSpec.energyMulAdd;
    if (jobSpec.witchBonusSec) witchBonusSec += jobSpec.witchBonusSec;
    if (jobSpec.extraWisp) extraWisp += jobSpec.extraWisp;
    if (jobSpec.jobThunderProc) jobThunderProc += jobSpec.jobThunderProc;
    gearScore += 140;

    if (prog.awakened2) {
      skillDmgSum += 0.22;
      atk = Math.round(atk * 1.12);
      energyMul += 0.35;
      startShield += 25;
      if (jobSpec.id === 'crimson_berserk') { killHeal += 14; maxHp = Math.round(maxHp * 1.18); }
      if (jobSpec.id === 'frost_empress') { startShield += 55; critChance += 0.12; }
      if (jobSpec.id === 'frost_paladin') { startShield += 60; lifesteal += 5; }
      if (jobSpec.id === 'jade_exorcist') { extraWisp += 1; cdrSum += 0.12; }
      if (jobSpec.id === 'cyber_chrono') { dashCdMul *= 0.75; }
      gearScore += 240;
    }
  }

  // Apply DNF Epic Set 2-piece & 4-piece Synergies!
  if (sets.thunder >= 2) { atk = Math.round(atk * 1.12); gearScore += 95; }
  if (sets.thunder >= 4) { skillDmgSum += 0.25; gearScore += 180; }
  if (sets.shadow >= 2) { cdrSum += 0.15; critChance += 0.12; gearScore += 95; }
  if (sets.shadow >= 4) { energyMul += 0.45; gearScore += 180; }
  if (sets.asura >= 2) { maxHp = Math.round(maxHp * 1.18); lifesteal += 4; gearScore += 95; }
  if (sets.asura >= 4) { gearScore += 180; }

  // Apply Permanent Achievement Title Bonuses!
  const unlockedTitles = getUnlockedTitleIds(save.records);
  for (const tid of unlockedTitles) {
    const tb = TITLE_CATALOG.find((t) => t.id === tid);
    if (!tb) continue;
    if (tb.atk) atk += tb.atk;
    if (tb.maxHp) maxHp += tb.maxHp;
    if (tb.crit) critChance += tb.crit;
    gearScore += 24;
  }

  const skillBonus = prog.skillLevels.reduce((acc, s) => acc + (s - 1) * 22, 0);
  gearScore += skillBonus;

  return {
    lv,
    maxHp,
    maxMp: kit.maxMp + (lv - 1) * 6,
    atk,
    speed: Math.min(520, speed),
    range,
    critChance: Math.min(0.92, critChance),
    cdrMul: Math.max(0.42, 1 - cdrSum),
    lifesteal,
    skillDmgMul: 1 + skillDmgSum,
    energyMul,
    startShield,
    weaponEnhance: save.equipped.weapon?.enhance || 0,
    gearScore,
    skillLevels: prog.skillLevels,
    sets,
    unlockedTitles,
    staggerMul,
    dashCdMul,
    startEnergy,
    killHeal,
    witchBonusSec,
    extraWisp,
    jobThunderProc,
    jobTitle,
    jobBadge,
    jobColor,
  };
}

export function useGameStore() {
  const [save, setSave] = useState<GameSave>(() => loadSave());

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // ignore quota errors
    }
  }, [save]);

  const activeStats = useMemo(() => computeHeroStats(save, save.activeHero), [save]);
  const claimableQuests = useMemo(() => getClaimableQuestCount(save), [save]);

  const selectHero = useCallback((heroId: HeroId) => {
    playSfx('click', save.audioEnabled);
    setSave((s) => ({ ...s, activeHero: heroId }));
  }, [save.audioEnabled]);

  const toggleAudio = useCallback(() => {
    setSave((s) => ({ ...s, audioEnabled: !s.audioEnabled }));
  }, []);

  const toggleBgm = useCallback(() => {
    setSave((s) => ({ ...s, bgmEnabled: !s.bgmEnabled }));
  }, []);

  const updateTouchSettings = useCallback((patch: Partial<TouchSettings>) => {
    setSave((s) => ({ ...s, touchSettings: { ...s.touchSettings, ...patch } }));
  }, []);

  const equipItem = useCallback((uid: string) => {
    setSave((s) => {
      const idx = s.inventory.findIndex((i) => i.uid === uid);
      if (idx === -1) return s;
      const item = s.inventory[idx];
      const prev = s.equipped[item.slot];
      const nextInv = s.inventory.slice();
      nextInv.splice(idx, 1);
      if (prev) nextInv.unshift(prev);
      playSfx('coin', s.audioEnabled);
      return {
        ...s,
        equipped: { ...s.equipped, [item.slot]: item },
        inventory: nextInv,
      };
    });
  }, []);

  const unequipSlot = useCallback((slot: EquipSlot) => {
    setSave((s) => {
      const prev = s.equipped[slot];
      if (!prev) return s;
      playSfx('click', s.audioEnabled);
      return {
        ...s,
        equipped: { ...s.equipped, [slot]: null },
        inventory: [prev, ...s.inventory],
      };
    });
  }, []);

  const dismantleItem = useCallback((uid: string) => {
    setSave((s) => {
      const idx = s.inventory.findIndex((i) => i.uid === uid);
      if (idx === -1) return s;
      const item = s.inventory[idx];
      const shardsGain = RARITY_META[item.rarity].dismantleShards + item.enhance * 4;
      const goldGain = Math.round(shardsGain * 12);
      const nextInv = s.inventory.slice();
      nextInv.splice(idx, 1);
      playSfx('coin', s.audioEnabled);
      return {
        ...s,
        shards: s.shards + shardsGain,
        gold: s.gold + goldGain,
        inventory: nextInv,
      };
    });
  }, []);

  const craftAbyssBox = useCallback((): GearItem | null => {
    const GOLD_COST = 320;
    const SHARD_COST = 20;
    if (save.gold < GOLD_COST || save.shards < SHARD_COST) return null;
    const item = rollEquipmentDrop({ guaranteedMinRarity: 'unique', epicRateBonus: 0.48, tierScale: 1.18 });
    playSfx(item.rarity === 'epic' ? 'epic' : 'forge_ok', save.audioEnabled);
    vibrate([15, 30, 20], save.touchSettings.haptics);
    setSave((s) => ({
      ...s,
      gold: s.gold - GOLD_COST,
      shards: s.shards - SHARD_COST,
      inventory: [item, ...s.inventory].slice(0, 48),
    }));
    return item;
  }, [save.gold, save.shards, save.audioEnabled, save.touchSettings.haptics]);

  const enhanceSlot = useCallback((slot: EquipSlot): EnhanceResult => {
    const target = save.equipped[slot];
    if (!target) return { ok: false, message: '该部位尚未装备道具', newLevel: 0 };
    if (target.enhance >= 15) return { ok: false, message: '已达最高强化等级 +15！', newLevel: 15 };
    const rule = getEnhanceRule(target.enhance);
    if (save.gold < rule.goldCost) return { ok: false, message: `金币不足（需 ${rule.goldCost} G）`, newLevel: target.enhance };
    if (save.shards < rule.shardCost) return { ok: false, message: `深渊晶石不足（需 ${rule.shardCost} 💎）`, newLevel: target.enhance };

    const success = Math.random() < rule.successRate;
    const nextLv = success ? target.enhance + 1 : Math.max(0, target.enhance - rule.dropOnFail);
    playSfx(success ? 'forge_ok' : 'forge_fail', save.audioEnabled);
    vibrate(success ? [16, 28, 22] : 40, save.touchSettings.haptics);

    setSave((s) => {
      const cur = s.equipped[slot];
      if (!cur) return s;
      return {
        ...s,
        gold: s.gold - rule.goldCost,
        shards: s.shards - rule.shardCost,
        equipped: { ...s.equipped, [slot]: { ...cur, enhance: nextLv } },
        records: {
          ...s.records,
          maxEnhanceReached: Math.max(s.records.maxEnhanceReached || 0, nextLv),
        },
      };
    });

    return {
      ok: success,
      message: success
        ? `✨ 强化成功！【${target.name}】升至 +${nextLv}！`
        : rule.dropOnFail > 0
        ? `💥 强化失败，等级回退至 +${nextLv}`
        : `⚠ 强化失败，装备等级保持 +${nextLv}（未降级）`,
      newLevel: nextLv,
    };
  }, [save]);

  const reforgeSlot = useCallback((slot: EquipSlot): { ok: boolean; message: string } => {
    const target = save.equipped[slot];
    if (!target) return { ok: false, message: '该部位尚未装备道具' };
    const GOLD_COST = 160;
    const SHARD_COST = 12;
    if (save.gold < GOLD_COST || save.shards < SHARD_COST) {
      return { ok: false, message: `资源不足（需 ${GOLD_COST} G + ${SHARD_COST} 💎）` };
    }
    const nextItem = reforgeGearAffixes(target);
    playSfx('forge_ok', save.audioEnabled);
    vibrate(18, save.touchSettings.haptics);
    setSave((s) => ({
      ...s,
      gold: s.gold - GOLD_COST,
      shards: s.shards - SHARD_COST,
      equipped: { ...s.equipped, [slot]: nextItem },
      records: { ...s.records, reforgeCount: (s.records.reforgeCount || 0) + 1 },
    }));
    return {
      ok: true,
      message: `🔮 词条重铸完成！【${nextItem.name}】属性已刷新${nextItem.setId ? '并携带套装羁绊' : ''}！`,
    };
  }, [save]);

  const upgradeSkill = useCallback((heroId: HeroId, slotIdx: 0 | 1 | 2 | 3): boolean => {
    const prog = save.heroes[heroId];
    const curLv = prog.skillLevels[slotIdx];
    const goldCost = 120 * curLv;
    if (prog.sp < 1 || curLv >= 5 || save.gold < goldCost) return false;
    playSfx('forge_ok', save.audioEnabled);
    vibrate(14, save.touchSettings.haptics);
    setSave((s) => {
      const hp = s.heroes[heroId];
      const nextSkills: [number, number, number, number] = [...hp.skillLevels];
      nextSkills[slotIdx] = Math.min(5, nextSkills[slotIdx] + 1);
      return {
        ...s,
        gold: s.gold - goldCost,
        heroes: {
          ...s.heroes,
          [heroId]: { ...hp, sp: hp.sp - 1, skillLevels: nextSkills },
        },
      };
    });
    return true;
  }, [save]);

  const buyPotions = useCallback((kind: 'hp' | 'mp') => {
    const cost = 60;
    if (save.gold < cost) return;
    playSfx('coin', save.audioEnabled);
    setSave((s) => ({
      ...s,
      gold: s.gold - cost,
      potHp: kind === 'hp' ? Math.min(15, s.potHp + 2) : s.potHp,
      potMp: kind === 'mp' ? Math.min(15, s.potMp + 2) : s.potMp,
    }));
  }, [save.gold, save.audioEnabled]);

  const commitDungeonRewards = useCallback((payload: {
    heroId: HeroId;
    dungeonId: DungeonId;
    won: boolean;
    grade: string;
    goldEarned: number;
    shardsEarned: number;
    expEarned: number;
    kills: number;
    maxCombo: number;
    wave: number;
    witchDodges?: number;
    enemyKillsByType?: Record<string, number>;
    droppedGear: GearItem[];
    potHpLeft: number;
    potMpLeft: number;
    title?: string;
  }) => {
    setSave((s) => {
      const hp = { ...s.heroes[payload.heroId] };
      hp.exp += payload.expEarned;
      while (hp.exp >= expForNextLevel(hp.lv)) {
        hp.exp -= expForNextLevel(hp.lv);
        hp.lv += 1;
        hp.sp += 2;
      }

      const grades = { ...s.records.dungeonGrades };
      if (payload.won) {
        const order: Record<string, number> = { B: 1, A: 2, S: 3, SS: 4, SSS: 5 };
        const prev = grades[payload.dungeonId];
        if (!prev || (order[payload.grade] || 0) > (order[prev] || 0)) {
          grades[payload.dungeonId] = payload.grade;
        }
      }
      const titles = [...s.records.titles];
      if (payload.title && !titles.includes(payload.title)) titles.push(payload.title);

      const mergedKills = { ...(s.records.enemyKills || {}) };
      if (payload.enemyKillsByType) {
        for (const [k, v] of Object.entries(payload.enemyKillsByType)) {
          mergedKills[k] = (mergedKills[k] || 0) + v;
        }
      }

      return {
        ...s,
        gold: s.gold + payload.goldEarned,
        shards: s.shards + payload.shardsEarned,
        potHp: Math.max(2, payload.potHpLeft),
        potMp: Math.max(2, payload.potMpLeft),
        heroes: { ...s.heroes, [payload.heroId]: hp },
        inventory: [...payload.droppedGear, ...s.inventory].slice(0, 48),
        records: {
          ...s.records,
          runs: s.records.runs + 1,
          clears: s.records.clears + (payload.won ? 1 : 0),
          totalKills: s.records.totalKills + payload.kills,
          maxCombo: Math.max(s.records.maxCombo, payload.maxCombo),
          bestEndlessWave: Math.max(s.records.bestEndlessWave, payload.wave),
          witchDodges: (s.records.witchDodges || 0) + (payload.witchDodges || 0),
          enemyKills: mergedKills,
          dungeonGrades: grades,
          titles,
        },
      };
    });
  }, []);

  const exportSaveCode = useCallback((): string => {
    const json = JSON.stringify(save);
    return btoa(unescape(encodeURIComponent(json)));
  }, [save]);

  const importSaveCode = useCallback((code: string): { ok: boolean; message: string } => {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const parsed = JSON.parse(json) as Partial<GameSave>;
      if (!parsed || typeof parsed !== 'object' || !parsed.heroes || !parsed.equipped) {
        return { ok: false, message: '存档码格式无效，请检查是否完整复制' };
      }
      const def = createStarterSave();
      setSave({
        ...def,
        ...parsed,
        touchSettings: { ...def.touchSettings, ...(parsed.touchSettings || {}) },
        heroes: { ...def.heroes, ...parsed.heroes },
        equipped: { ...def.equipped, ...parsed.equipped },
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : def.inventory,
        records: { ...def.records, ...(parsed.records || {}) },
      });
      playSfx('epic', true);
      return { ok: true, message: '✅ 跨设备存档导入成功！等级、装备与战绩已完全同步。' };
    } catch {
      return { ok: false, message: '❌ 存档码解码失败，请确认粘贴无多余空格或截断。' };
    }
  }, []);

  const advanceJob = useCallback((heroId: HeroId, jobId: JobBranchId): { ok: boolean; message: string } => {
    const prog = save.heroes[heroId];
    if (prog.lv < 3) return { ok: false, message: '需要英雄等级达到 Lv.3 才可进行一转转职！' };
    if (prog.jobId === jobId) return { ok: false, message: '当前已处于该转职流派。' };
    const isSwitch = prog.jobId !== null;
    const cost = isSwitch ? 300 : 0;
    if (save.gold < cost) return { ok: false, message: `切换转职流派需要 ${cost} G！` };
    const spec = findJobSpec(jobId);
    if (!spec || spec.heroId !== heroId) return { ok: false, message: '转职分支与当前英雄不匹配。' };

    playSfx('epic', save.audioEnabled);
    vibrate([20, 30, 35], save.touchSettings.haptics);
    setSave((s) => {
      const hp = s.heroes[heroId];
      return {
        ...s,
        gold: s.gold - cost,
        heroes: {
          ...s.heroes,
          [heroId]: { ...hp, jobId, sp: hp.sp + (isSwitch ? 0 : 2) },
        },
      };
    });
    return {
      ok: true,
      message: isSwitch
        ? `🔄 流派切换成功！已转修【${spec.name}】！`
        : `👑 恭喜完成一转转职【${spec.name}】！（获赠 +2 SP 技能点）`,
    };
  }, [save]);

  const awakenSecond = useCallback((heroId: HeroId): { ok: boolean; message: string } => {
    const prog = save.heroes[heroId];
    if (prog.lv < 8) return { ok: false, message: '需要英雄等级达到 Lv.8 才可突破二次觉醒！' };
    if (!prog.jobId) return { ok: false, message: '请先完成 Lv.3 一转转职！' };
    if (prog.awakened2) return { ok: false, message: '该英雄已完成二次觉醒！' };
    const GOLD_COST = 600;
    const SHARD_COST = 20;
    if (save.gold < GOLD_COST || save.shards < SHARD_COST) {
      return { ok: false, message: `二次觉醒仪式需要 ${GOLD_COST} G + ${SHARD_COST} 💎！` };
    }
    const spec = findJobSpec(prog.jobId)!;
    playSfx('epic', save.audioEnabled);
    vibrate([25, 35, 50], save.touchSettings.haptics);
    setSave((s) => {
      const hp = s.heroes[heroId];
      return {
        ...s,
        gold: s.gold - GOLD_COST,
        shards: s.shards - SHARD_COST,
        heroes: {
          ...s.heroes,
          [heroId]: { ...hp, awakened2: true, sp: hp.sp + 3 },
        },
      };
    });
    return {
      ok: true,
      message: `👑 二次觉醒解放！【${spec.awaken2Name}】降临，额外获赠 +3 SP！`,
    };
  }, [save]);

  const upgradeTreeNode = useCallback((heroId: HeroId, nodeId: TreeNodeId): { ok: boolean; message: string } => {
    const node = SKILL_TREE_NODES.find((n) => n.id === nodeId);
    if (!node) return { ok: false, message: '天赋节点不存在' };
    const prog = save.heroes[heroId];
    const curRank = prog.skillTree?.[nodeId] || 0;
    if (curRank >= node.maxRank) return { ok: false, message: '该天赋已点满！' };
    if (prog.lv < node.reqLv) return { ok: false, message: `需要等级 Lv.${node.reqLv}` };
    if (node.reqJob && !prog.jobId) return { ok: false, message: '需先完成 Lv.3 一转转职解锁！' };
    if (node.reqAwaken2 && !prog.awakened2) return { ok: false, message: '需先完成 Lv.8 二次觉醒解锁！' };
    const hasParent =
      node.parents.length === 0 || node.parents.some((pid) => (prog.skillTree?.[pid] || 0) >= 1);
    if (!hasParent) return { ok: false, message: '需先点亮至少 1 项前置天赋节点！' };
    if (prog.sp < 1) return { ok: false, message: '可用技能点 SP 不足（升级或完成任务获取 SP）' };

    playSfx('forge_ok', save.audioEnabled);
    vibrate(14, save.touchSettings.haptics);
    setSave((s) => {
      const hp = s.heroes[heroId];
      return {
        ...s,
        heroes: {
          ...s.heroes,
          [heroId]: {
            ...hp,
            sp: hp.sp - 1,
            skillTree: { ...(hp.skillTree || {}), [nodeId]: curRank + 1 },
          },
        },
      };
    });
    return { ok: true, message: `✨ 天赋【${node.name}】升至 ${curRank + 1}/${node.maxRank}！` };
  }, [save]);

  const resetSkillTree = useCallback((heroId: HeroId): number => {
    const prog = save.heroes[heroId];
    const spent = Object.values(prog.skillTree || {}).reduce((acc, v) => acc + (v || 0), 0);
    if (spent <= 0) return 0;
    playSfx('coin', save.audioEnabled);
    setSave((s) => {
      const hp = s.heroes[heroId];
      return {
        ...s,
        heroes: {
          ...s.heroes,
          [heroId]: { ...hp, sp: hp.sp + spent, skillTree: {} },
        },
      };
    });
    return spent;
  }, [save]);

  const claimQuest = useCallback((questId: string): { ok: boolean; message: string; gear?: GearItem } => {
    const q = QUEST_CATALOG.find((x) => x.id === questId);
    if (!q) return { ok: false, message: '任务不存在' };
    const claimed = save.records.claimedQuests || [];
    if (claimed.includes(questId)) return { ok: false, message: '该任务奖励已领取' };
    if (q.prereqQuestId && !claimed.includes(q.prereqQuestId)) {
      return { ok: false, message: '请先完成前置主线章节！' };
    }
    const ctx = buildQuestContext(save, save.activeHero);
    const prog = q.getProgress(ctx);
    if (prog.cur < prog.target) return { ok: false, message: '任务目标尚未达成！' };

    let bonusGear: GearItem | undefined;
    if (q.rewardGearRarity) {
      bonusGear = rollEquipmentDrop({
        guaranteedMinRarity: q.rewardGearRarity,
        epicRateBonus: q.rewardGearRarity === 'epic' ? 1.0 : 0.45,
        tierScale: 1.25,
      });
    }

    playSfx('epic', save.audioEnabled);
    vibrate([18, 28, 30], save.touchSettings.haptics);

    setSave((s) => {
      const hid = s.activeHero;
      const hp = { ...s.heroes[hid] };
      hp.exp += q.rewardExp;
      if (q.rewardSp) hp.sp += q.rewardSp;
      while (hp.exp >= expForNextLevel(hp.lv)) {
        hp.exp -= expForNextLevel(hp.lv);
        hp.lv += 1;
        hp.sp += 2;
      }
      const nextTitles = [...s.records.titles];
      if (q.rewardTitle && !nextTitles.includes(q.rewardTitle)) nextTitles.push(q.rewardTitle);
      return {
        ...s,
        gold: s.gold + q.rewardGold,
        shards: s.shards + q.rewardShards,
        heroes: { ...s.heroes, [hid]: hp },
        inventory: bonusGear ? [bonusGear, ...s.inventory].slice(0, 48) : s.inventory,
        records: {
          ...s.records,
          claimedQuests: [...(s.records.claimedQuests || []), questId],
          titles: nextTitles,
        },
      };
    });

    return {
      ok: true,
      message: `🎁 任务【${q.title}】完成！获得 +${q.rewardGold}G · +${q.rewardShards}💎 · +${q.rewardExp}EXP${q.rewardSp ? ` · +${q.rewardSp}SP` : ''}${bonusGear ? ` · [${RARITY_META[bonusGear.rarity].label}] ${bonusGear.name}` : ''}`,
      gear: bonusGear,
    };
  }, [save]);

  const resetSave = useCallback(() => {
    const fresh = createStarterSave();
    setSave(fresh);
  }, []);

  return {
    save,
    activeStats,
    claimableQuests,
    selectHero,
    toggleAudio,
    toggleBgm,
    updateTouchSettings,
    equipItem,
    unequipSlot,
    dismantleItem,
    craftAbyssBox,
    enhanceSlot,
    reforgeSlot,
    upgradeSkill,
    advanceJob,
    awakenSecond,
    upgradeTreeNode,
    resetSkillTree,
    claimQuest,
    buyPotions,
    commitDungeonRewards,
    exportSaveCode,
    importSaveCode,
    resetSave,
  };
}
