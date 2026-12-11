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
import { playSfx, vibrate } from '../engine/sfx';

const SAVE_KEY = 'eclipse_blade_commercial_save_v1';

export interface HeroProgression {
  lv: number;
  exp: number;
  sp: number;
  skillLevels: [number, number, number, number];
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

  const baseHero = (): HeroProgression => ({ lv: 1, exp: 0, sp: 3, skillLevels: [1, 1, 1, 1] });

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
    return {
      ...def,
      ...parsed,
      touchSettings: { ...def.touchSettings, ...(parsed.touchSettings || {}) },
      heroes: { ...def.heroes, ...(parsed.heroes || {}) },
      equipped: { ...def.equipped, ...(parsed.equipped || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : def.inventory,
      records: {
        ...def.records,
        ...(parsed.records || {}),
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
  let energyMul = 1.0;
  let gearScore = lv * 32;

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
    speed: Math.min(480, speed),
    range: kit.range,
    critChance: Math.min(0.88, critChance),
    cdrMul: Math.max(0.48, 1 - cdrSum),
    lifesteal,
    skillDmgMul: 1 + skillDmgSum,
    energyMul,
    startShield: heroId === 'frost' ? 28 + (lv - 1) * 4 : 0,
    weaponEnhance: save.equipped.weapon?.enhance || 0,
    gearScore,
    skillLevels: prog.skillLevels,
    sets,
    unlockedTitles,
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

  const resetSave = useCallback(() => {
    const fresh = createStarterSave();
    setSave(fresh);
  }, []);

  return {
    save,
    activeStats,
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
    buyPotions,
    commitDungeonRewards,
    exportSaveCode,
    importSaveCode,
    resetSave,
  };
}
