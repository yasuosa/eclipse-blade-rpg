import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Flame,
  Hammer,
  Home,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  ScrollText,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS_MANIFEST } from './data/assetsManifest';
import { DifficultyId, DungeonId, HERO_KITS, HeroId } from './data/gameData';
import { QUEST_CATALOG } from './data/storyData';
import { bgmPlayer } from './engine/bgm';
import { DojoPreviewCanvas } from './engine/DojoPreviewCanvas';
import { buildQuestContext, expForNextLevel, useGameStore } from './state/useGameStore';
import { CodexSavePanel } from './components/CodexSavePanel';
import { DungeonSelectPanel } from './components/DungeonSelectPanel';
import { DungeonView } from './components/DungeonView';
import { GearForgePanel } from './components/GearForgePanel';
import { HeroSelectPanel } from './components/HeroSelectPanel';
import { LoadingOverlay } from './components/LoadingOverlay';
import { MobaView } from './components/MobaView';
import { QuestStoryPanel } from './components/QuestStoryPanel';
import { SkillsDojoPanel } from './components/SkillsDojoPanel';

type HubTab = 'dungeons' | 'quests' | 'forge' | 'skills' | 'heroes' | 'codex';
type ScreenMode = 'home' | 'hub' | 'dungeon' | 'moba';

export function App() {
  const {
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
  } = useGameStore();

  // Default landing page: the full-screen interactive ASCII Portrait Homepage!
  const [screen, setScreen] = useState<ScreenMode>('home');
  const [tab, setTab] = useState<HubTab>('dungeons');
  const [selectedDungeon, setSelectedDungeon] = useState<DungeonId>('sanctum');
  const [selectedDiff, setSelectedDiff] = useState<DifficultyId>('normal');
  const [isFs, setIsFs] = useState<boolean>(() => Boolean(typeof document !== 'undefined' && document.fullscreenElement));

  const heroId = save.activeHero;
  const kit = HERO_KITS[heroId];
  const heroProg = save.heroes[heroId];
  const nextExp = expForNextLevel(heroProg.lv);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', kit.accent);
    document.documentElement.style.setProperty('--accent-alt', kit.alt);
  }, [kit.accent, kit.alt]);

  // Dynamic Procedural WebAudio BGM Lifecycle + Safe Gesture Unlock
  useEffect(() => {
    bgmPlayer.setEnabled(save.bgmEnabled && save.audioEnabled);
  }, [save.bgmEnabled, save.audioEnabled]);

  useEffect(() => {
    if (screen === 'hub') bgmPlayer.setMode('hub');
    else if (screen === 'home') bgmPlayer.setMode('off');
  }, [screen]);

  useEffect(() => {
    const unlock = () => bgmPlayer.unlock();
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  // Listen to messages from the Full-Screen Interactive ASCII Homepage iframe
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'ECLIPSE_HERO_SYNC' && ['cyber', 'crimson', 'frost', 'jade'].includes(d.heroId)) {
        selectHero(d.heroId as HeroId);
      } else if (d.type === 'ECLIPSE_NAV') {
        if (['cyber', 'crimson', 'frost', 'jade'].includes(d.heroId)) {
          selectHero(d.heroId as HeroId);
        }
        bgmPlayer.unlock();
        if (d.tab === 'play') {
          setScreen('dungeon');
        } else if (d.tab === 'moba') {
          setScreen('moba');
        } else {
          const validTabs: HubTab[] = ['dungeons', 'quests', 'forge', 'skills', 'heroes', 'codex'];
          setTab(validTabs.includes(d.tab) ? d.tab : 'dungeons');
          setScreen('hub');
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [selectHero]);

  // 1. FULL-SCREEN INTERACTIVE ASCII HOMEPAGE (Default Entry!)
  if (screen === 'home') {
    return (
      <div style={{ position: 'fixed', inset: 0, background: '#030304', overflow: 'hidden' }}>
        <iframe
          src={`./ascii-home.html?hero=${heroId}`}
          title="R — Interactive ASCII Homepage"
          style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
        />
      </div>
    );
  }

  // 2. FULL-SCREEN PIXIJS WEBGL2 2.5D DNF DUNGEON
  if (screen === 'dungeon') {
    return (
      <DungeonView
        heroId={heroId}
        dungeonId={selectedDungeon}
        difficultyId={selectedDiff}
        stats={activeStats}
        potHp={save.potHp}
        potMp={save.potMp}
        audioEnabled={save.audioEnabled}
        bgmEnabled={save.bgmEnabled}
        touchSettings={save.touchSettings}
        onToggleAudio={toggleAudio}
        onToggleBgm={toggleBgm}
        onUpdateTouch={updateTouchSettings}
        onCommitRewards={(rewards) => {
          commitDungeonRewards({
            heroId,
            dungeonId: selectedDungeon,
            ...rewards,
          });
        }}
        onExitToTown={() => setScreen('hub')}
      />
    );
  }

  // 2B. FULL-SCREEN 4v4 LEAGUE-STYLE MOBA MODE (蚀界峡谷 // ECLIPSE RIFT)
  if (screen === 'moba') {
    return (
      <MobaView
        heroId={heroId}
        audioEnabled={save.audioEnabled}
        bgmEnabled={save.bgmEnabled}
        touchSettings={save.touchSettings}
        onToggleAudio={toggleAudio}
        onToggleBgm={toggleBgm}
        onCommitMobaRewards={(rewards) => {
          commitDungeonRewards({
            heroId,
            dungeonId: 'sanctum',
            won: rewards.won,
            grade: rewards.won ? 'SSS' : 'A',
            goldEarned: rewards.goldEarned,
            shardsEarned: rewards.shardsEarned,
            expEarned: rewards.expEarned,
            kills: rewards.kills,
            maxCombo: 0,
            wave: 1,
            droppedGear: rewards.droppedGear,
            potHpLeft: save.potHp,
            potMpLeft: save.potMp,
          });
        }}
        onExitToTown={() => setScreen('hub')}
      />
    );
  }

  // 3. COMMERCIAL 3-COLUMN TOWN HUB
  return (
    <div className="client-shell">
      <LoadingOverlay />
      <div
        className="client-bg-scene"
        style={{ backgroundImage: `url(${ASSETS_MANIFEST.scenes[heroId]})` }}
      />
      <div className="client-bg-vignette" />

      {/* Top Commercial Client Bar */}
      <header className="top-bar">
        <div className="brand-group">
          <button
            className="btn-ghost home-back-btn"
            onClick={() => setScreen('home')}
            title="返回全屏动态 ASCII 首页"
            style={{ padding: '6px 10px' }}
          >
            <Home size={14} />
            <span className="home-back-txt">首页</span>
          </button>
          <div className="brand-logo">R</div>
          <div className="brand-text-wrap">
            <div className="brand-title">蚀界斩影 // ECLIPSE BLADE</div>
            <div className="brand-sub">WEBGL2 · PIXIJS v8 COMMERCIAL EDITION</div>
          </div>
        </div>

        <div className="res-group">
          <button
            className="btn-gold"
            style={{ padding: '5px 11px', fontSize: 11.5 }}
            onClick={() => setScreen('moba')}
            title="进入英雄联盟风格 4v4 蚀界峡谷 MOBA 对战"
          >
            🏟️ 峡谷 MOBA
          </button>
          <div className="res-pill gs" title="综合战力评分">
            ⚔️ <span className="res-lbl">战力 </span>{activeStats.gearScore}
          </div>
          <div className="res-pill gold" title="金币（用于强化、买药与开启装备罐）">
            🪙 {save.gold}
          </div>
          <div className="res-pill shard" title="深渊晶石（用于 +1~+15 强化装备）">
            💎 {save.shards}
          </div>
          <div className="res-pill stats-pill" style={{ color: '#94a3b8' }}>
            通关 {save.records.clears} · 斩敌 {save.records.totalKills}
          </div>
          <button
            className={`icon-btn ${save.bgmEnabled ? 'active-touch-btn' : ''}`}
            onClick={toggleBgm}
            title="动态合成 BGM 开关"
          >
            <Music size={15} />
          </button>
          <button className="icon-btn" onClick={toggleAudio} title="音效开关">
            {save.audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button className="icon-btn" onClick={toggleFullscreen} title="切换全屏沉浸模式">
            {isFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button
            className="icon-btn"
            title="重置本地存档"
            onClick={() => {
              if (window.confirm('确认重置当前本地商业存档（等级、装备与战绩将恢复初始状态）？')) {
                resetSave();
              }
            }}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </header>

      {/* Main 3-Column Commercial Game Client */}
      <div className="client-body">
        {/* Left Navigation Rail */}
        <nav className="nav-rail">
          <button className={`nav-item ${tab === 'dungeons' ? 'active' : ''}`} onClick={() => setTab('dungeons')}>
            <Swords size={20} />
            <span>副本出征</span>
          </button>
          <button className={`nav-item ${tab === 'quests' ? 'active' : ''}`} onClick={() => setTab('quests')}>
            <ScrollText size={20} />
            <span>剧情任务</span>
            {claimableQuests > 0 && <span className="nav-badge" style={{ background: '#d97706' }}>{claimableQuests}</span>}
          </button>
          <button className={`nav-item ${tab === 'forge' ? 'active' : ''}`} onClick={() => setTab('forge')}>
            <Hammer size={20} />
            <span>装备锻造</span>
            {save.inventory.length > 0 && <span className="nav-badge">{save.inventory.length}</span>}
          </button>
          <button className={`nav-item ${tab === 'skills' ? 'active' : ''}`} onClick={() => setTab('skills')}>
            <Sparkles size={20} />
            <span>技能转职</span>
            {heroProg.sp > 0 && <span className="nav-badge" style={{ background: '#16a34a' }}>{heroProg.sp}</span>}
          </button>
          <button className={`nav-item ${tab === 'heroes' ? 'active' : ''}`} onClick={() => setTab('heroes')}>
            <Users size={20} />
            <span>英雄名录</span>
          </button>
          <button className={`nav-item ${tab === 'codex' ? 'active' : ''}`} onClick={() => setTab('codex')}>
            <BookOpen size={20} />
            <span>图鉴存档</span>
          </button>
        </nav>

        {/* Center Live WebGL2 Hero Stage */}
        <section className={`hero-stage-col ${tab === 'forge' || tab === 'skills' || tab === 'codex' || tab === 'quests' ? 'mobile-collapse-stage' : ''}`}>
          <div className="hero-stage-canvas">
            <div className="hero-stage-overlay-top">
              <div className="hero-name-plate">
                <div style={{ fontSize: 16, fontWeight: 900, color: kit.accent, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>{kit.name}</span>
                  <span style={{ color: '#ffd43b', fontSize: 13 }}>Lv.{heroProg.lv}</span>
                  <span
                    style={{
                      fontSize: 10.5,
                      padding: '1px 6px',
                      borderRadius: 99,
                      background: 'rgba(0,0,0,0.65)',
                      border: `1px solid ${activeStats.jobColor}`,
                      color: activeStats.jobColor,
                    }}
                  >
                    {activeStats.jobBadge}
                  </span>
                </div>
                <div style={{ fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: 'var(--text-dim)', marginTop: 2 }}>
                  {activeStats.jobTitle}
                </div>
              </div>
              {activeStats.weaponEnhance > 0 && (
                <div
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    background: 'rgba(10,8,20,0.86)',
                    border: `1px solid ${activeStats.weaponEnhance >= 12 ? '#e879f9' : '#00e5ff'}`,
                    fontSize: 11.5,
                    fontWeight: 900,
                    color: activeStats.weaponEnhance >= 15 ? '#ffd43b' : activeStats.weaponEnhance >= 12 ? '#e879f9' : '#00e5ff',
                  }}
                >
                  ⚔️ 武器 +{activeStats.weaponEnhance}
                </div>
              )}
            </div>

            <DojoPreviewCanvas
              heroId={heroId}
              mode="hub"
              weaponEnhance={activeStats.weaponEnhance}
              audioEnabled={save.audioEnabled}
            />
          </div>

          <div className="hero-stats-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-dim)' }}>
              <span>英雄经验 EXP（升级 +2 SP 技能点）</span>
              <span style={{ fontFamily: 'ui-monospace, monospace' }}>
                {heroProg.exp} / {nextExp}
              </span>
            </div>
            <div className="exp-track">
              <div className="exp-fill" style={{ width: `${Math.min(100, (heroProg.exp / nextExp) * 100)}%` }} />
            </div>

            <div className="stat-grid-mini">
              <div className="stat-mini">
                <div className="stat-mini-k">攻击 ATK</div>
                <div className="stat-mini-v" style={{ color: '#ff6b81' }}>{activeStats.atk}</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">生命 HP</div>
                <div className="stat-mini-v" style={{ color: '#5cff9d' }}>{activeStats.maxHp}</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">暴击 CRIT</div>
                <div className="stat-mini-v" style={{ color: '#ffd43b' }}>{Math.round(activeStats.critChance * 100)}%</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">冷却 CDR</div>
                <div className="stat-mini-v" style={{ color: '#00e5ff' }}>-{Math.round((1 - activeStats.cdrMul) * 100)}%</div>
              </div>
            </div>

            {/* Active Main Story Quest Quick Tracker Strip */}
            {(() => {
              const claimed = new Set(save.records.claimedQuests || []);
              const curMain = QUEST_CATALOG.find((q) => q.category === 'main' && !claimed.has(q.id));
              if (!curMain) return null;
              const p = curMain.getProgress(buildQuestContext(save, heroId));
              const done = p.cur >= p.target;
              return (
                <button className={`active-quest-strip ${done ? 'ready' : ''}`} onClick={() => setTab('quests')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, width: '100%' }}>
                    <span style={{ fontSize: 11, fontWeight: 900, color: done ? '#5cff9d' : '#ffd43b' }}>
                      📜 {curMain.chapterTag} · {curMain.title}
                    </span>
                    <span style={{ fontSize: 10.5, fontWeight: 900, color: done ? '#5cff9d' : 'var(--accent)' }}>
                      {done ? '🎁 可领奖!' : `${p.cur}/${p.target}`}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-dim)', textAlign: 'left' }}>{curMain.objectiveText}</div>
                </button>
              );
            })()}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button className="btn-primary" style={{ width: '100%', padding: '11px 10px', fontSize: 13 }} onClick={() => setScreen('dungeon')}>
                <Flame size={15} />
                2.5D 深渊地下城
              </button>
              <button className="btn-gold" style={{ width: '100%', padding: '11px 10px', fontSize: 13 }} onClick={() => setScreen('moba')}>
                🏟️ 4v4 蚀界峡谷
              </button>
            </div>
          </div>
        </section>

        {/* Right Interactive Tab Workspace */}
        <main className="panel-col">
          {tab === 'dungeons' && (
            <DungeonSelectPanel
              selectedDungeon={selectedDungeon}
              selectedDiff={selectedDiff}
              onSelectDungeon={setSelectedDungeon}
              onSelectDiff={setSelectedDiff}
              onLaunch={() => setScreen('dungeon')}
              gearScore={activeStats.gearScore}
              grades={save.records.dungeonGrades}
              potHp={save.potHp}
              potMp={save.potMp}
              onBuyPotion={buyPotions}
              gold={save.gold}
            />
          )}
          {tab === 'quests' && (
            <QuestStoryPanel
              save={save}
              heroId={heroId}
              onClaimQuest={claimQuest}
              onJumpToTab={(t) => setTab(t)}
            />
          )}
          {tab === 'forge' && (
            <GearForgePanel
              equipped={save.equipped}
              inventory={save.inventory}
              sets={activeStats.sets}
              gold={save.gold}
              shards={save.shards}
              onEquip={equipItem}
              onUnequip={unequipSlot}
              onDismantle={dismantleItem}
              onEnhance={enhanceSlot}
              onReforge={reforgeSlot}
              onCraftBox={craftAbyssBox}
            />
          )}
          {tab === 'skills' && (
            <SkillsDojoPanel
              heroId={heroId}
              heroProg={heroProg}
              gold={save.gold}
              shards={save.shards}
              weaponEnhance={activeStats.weaponEnhance}
              audioEnabled={save.audioEnabled}
              onUpgradeSkill={(slot) => upgradeSkill(heroId, slot)}
              onUpgradeTreeNode={(nid) => upgradeTreeNode(heroId, nid)}
              onResetTree={() => resetSkillTree(heroId)}
              onAdvanceJob={(jid) => advanceJob(heroId, jid)}
              onAwakenSecond={() => awakenSecond(heroId)}
            />
          )}
          {tab === 'heroes' && (
            <HeroSelectPanel
              activeHero={heroId}
              heroesProg={save.heroes}
              onSelectHero={selectHero}
            />
          )}
          {tab === 'codex' && (
            <CodexSavePanel
              save={save}
              stats={activeStats}
              onToggleAudio={toggleAudio}
              onToggleBgm={toggleBgm}
              onUpdateTouch={updateTouchSettings}
              onExportSave={exportSaveCode}
              onImportSave={importSaveCode}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
