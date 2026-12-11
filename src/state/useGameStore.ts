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
  rollEquipmentDrop,
} from '../data/gameData';
import { playSfx } from '../engine/sfx';

const SAVE_KEY = 'eclipse_blade_commercial_save_v1';

export interface HeroProgression {
  lv: number;
  exp: number;
  sp: number;
  skillLevels: [number, number, number, number]; // Lv.1..5 per Q/E/R/F
}

export interface SaveRecords {
  runs: number;
  clears: number;
  totalKills: number;
  maxCombo: number;
  bestEndlessWave: number;
  dungeonGrades: Partial<Record<DungeonId, string>>;
  titles: string[];
}

export interface GameSave {
  activeHero: HeroId;
  audioEnabled: boolean;
  gold: number;
  shards: number;
  potHp: number;
  potMp: number;
  heroes: Record<HeroId, HeroProgression>;
  equipped: Record<EquipSlot, GearItem | null>;
  inventory: GearItem[];
  records: SaveRecords;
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
  startShield: number;
  weaponEnhance: number;
  gearScore: number;
  skillLevels: [number, number, number, number];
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
    enhance: 5,
    baseStats: { atk: 11, crit: 0.05, skillDmg: 0.06 },
    flavor: '蚀界猎魔人的制式神器太刀，可在锻造炉强化至 +15 觉醒光效！',
    createdAt: Date.now(),
  };
  const starterArmor: GearItem = {
    uid: 'starter_armor_1',
    name: '黑曜纳米战斗大衣',
    slot: 'armor',
    rarity: 'rare',
    enhance: 3,
    baseStats: { maxHp: 38, atk: 3, speed: 12 },
    flavor: '轻量化暗影战衣，兼顾机动性与深渊抗性。',
    createdAt: Date.now(),
  };
  const starterRing: GearItem = {
    uid: 'starter_ring_1',
    name: '暗金充能指环',
    slot: 'accessory',
    rarity: 'rare',
    enhance: 2,
    baseStats: { crit: 0.04, cdr: 0.04, atk: 4 },
    flavor: '加速技能冷却循环与暴击充能。',
    createdAt: Date.now(),
  };
  const bagBonus = rollEquipmentDrop({ forcedSlot: 'core', guaranteedMinRarity: 'unique', tierScale: 1.05 });

  const baseHero = (): HeroProgression => ({ lv: 1, exp: 0, sp: 3, skillLevels: [1, 1, 1, 1] });

  return {
    activeHero: 'cyber',
    audioEnabled: true,
    gold: 880,
    shards: 42,
    potHp: 5,
    potMp: 4,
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
    return {
      ...def,
      ...parsed,
      heroes: { ...def.heroes, ...(parsed.heroes || {}) },
      equipped: { ...def.equipped, ...(parsed.equipped || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : def.inventory,
      records: { ...def.records, ...(parsed.records || {}) },
    };
  } catch {
    return createStarterSave();
  }
}

export function computeHeroStats(save: GameSave, heroId: HeroId): ComputedHeroStats {
  const kit = HERO_KITS[heroId];
  const prog = save.heroes[heroId];
  const lv = prog.lv;

  let atk = kit.atk + (lv - 1) * 4;
  let maxHp = kit.maxHp + (lv - 1) * 18;
  let speed = kit.speed;
  let critChance = heroId === 'cyber' ? 0.25 : 0.15;
  let cdrSum = 0;
  let lifesteal = heroId === 'crimson' ? 3 : 0;
  let skillDmgSum = 0;
  let gearScore = lv * 32;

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
  }

  const skillBonus = prog.skillLevels.reduce((acc, s) => acc + (s - 1) * 22, 0);
  gearScore += skillBonus;

  return {
    lv,
    maxHp,
    maxMp: kit.maxMp + (lv - 1) * 6,
    atk,
    speed: Math.min(480, speed),
    range: kit.range,
    critChance: Math.min(0.85, critChance),
    cdrMul: Math.max(0.55, 1 - cdrSum),
    lifesteal,
    skillDmgMul: 1 + skillDmgSum,
    startShield: heroId === 'frost' ? 28 + (lv - 1) * 4 : 0,
    weaponEnhance: save.equipped.weapon?.enhance || 0,
    gearScore,
    skillLevels: prog.skillLevels,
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

  const selectHero = useCallback((heroId: HeroId) => {
    playSfx('click', save.audioEnabled);
    setSave((s) => ({ ...s, activeHero: heroId }));
  }, [save.audioEnabled]);

  const toggleAudio = useCallback(() => {
    setSave((s) => ({ ...s, audioEnabled: !s.audioEnabled }));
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
    const item = rollEquipmentDrop({ guaranteedMinRarity: 'unique', epicRateBonus: 0.42, tierScale: 1.15 });
    playSfx(item.rarity === 'epic' ? 'epic' : 'forge_ok', save.audioEnabled);
    setSave((s) => ({
      ...s,
      gold: s.gold - GOLD_COST,
      shards: s.shards - SHARD_COST,
      inventory: [item, ...s.inventory].slice(0, 48),
    }));
    return item;
  }, [save.gold, save.shards, save.audioEnabled]);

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

    setSave((s) => {
      const cur = s.equipped[slot];
      if (!cur) return s;
      return {
        ...s,
        gold: s.gold - rule.goldCost,
        shards: s.shards - rule.shardCost,
        equipped: { ...s.equipped, [slot]: { ...cur, enhance: nextLv } },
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

  const upgradeSkill = useCallback((heroId: HeroId, slotIdx: 0 | 1 | 2 | 3): boolean => {
    const prog = save.heroes[heroId];
    const curLv = prog.skillLevels[slotIdx];
    const goldCost = 120 * curLv;
    if (prog.sp < 1 || curLv >= 5 || save.gold < goldCost) return false;
    playSfx('forge_ok', save.audioEnabled);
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

      return {
        ...s,
        gold: s.gold + payload.goldEarned,
        shards: s.shards + payload.shardsEarned,
        potHp: Math.max(2, payload.potHpLeft),
        potMp: Math.max(2, payload.potMpLeft),
        heroes: { ...s.heroes, [payload.heroId]: hp },
        inventory: [...payload.droppedGear, ...s.inventory].slice(0, 48),
        records: {
          runs: s.records.runs + 1,
          clears: s.records.clears + (payload.won ? 1 : 0),
          totalKills: s.records.totalKills + payload.kills,
          maxCombo: Math.max(s.records.maxCombo, payload.maxCombo),
          bestEndlessWave: Math.max(s.records.bestEndlessWave, payload.wave),
          dungeonGrades: grades,
          titles,
        },
      };
    });
  }, []);

  const resetSave = useCallback(() => {
    const fresh = createStarterSave();
    setSave(fresh);
  }, []);

  return {
    save,
    activeStats,
    selectHero,
    toggleAudio,
    equipItem,
    unequipSlot,
    dismantleItem,
    craftAbyssBox,
    enhanceSlot,
    upgradeSkill,
    buyPotions,
    commitDungeonRewards,
    resetSave,
  };
}
