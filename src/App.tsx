import React, { useEffect, useState } from 'react';
import {
  Eye,
  Flame,
  Hammer,
  Home,
  RotateCcw,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS_MANIFEST } from './data/assetsManifest';
import { DifficultyId, DungeonId, HERO_KITS, HeroId } from './data/gameData';
import { DojoPreviewCanvas } from './engine/DojoPreviewCanvas';
import { expForNextLevel, useGameStore } from './state/useGameStore';
import { AsciiGalleryPanel } from './components/AsciiGalleryPanel';
import { DungeonSelectPanel } from './components/DungeonSelectPanel';
import { DungeonView } from './components/DungeonView';
import { GearForgePanel } from './components/GearForgePanel';
import { HeroSelectPanel } from './components/HeroSelectPanel';
import { SkillsDojoPanel } from './components/SkillsDojoPanel';

type HubTab = 'dungeons' | 'forge' | 'skills' | 'heroes' | 'ascii';
type ScreenMode = 'home' | 'hub' | 'dungeon';

export function App() {
  const {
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
  } = useGameStore();

  // Default landing page: the full-screen interactive ASCII Portrait Homepage!
  const [screen, setScreen] = useState<ScreenMode>('home');
  const [tab, setTab] = useState<HubTab>('dungeons');
  const [selectedDungeon, setSelectedDungeon] = useState<DungeonId>('sanctum');
  const [selectedDiff, setSelectedDiff] = useState<DifficultyId>('normal');

  const heroId = save.activeHero;
  const kit = HERO_KITS[heroId];
  const heroProg = save.heroes[heroId];
  const nextExp = expForNextLevel(heroProg.lv);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', kit.accent);
    document.documentElement.style.setProperty('--accent-alt', kit.alt);
  }, [kit.accent, kit.alt]);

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
        if (d.tab === 'play') {
          setScreen('dungeon');
        } else {
          const validTabs: HubTab[] = ['dungeons', 'forge', 'skills', 'heroes', 'ascii'];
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
          src={`/ascii-home.html?hero=${heroId}`}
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
        onToggleAudio={toggleAudio}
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

  // 3. COMMERCIAL 3-COLUMN TOWN HUB
  return (
    <div className="client-shell">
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
          <button className="icon-btn" onClick={toggleAudio} title="音效开关">
            {save.audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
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
          <button className={`nav-item ${tab === 'forge' ? 'active' : ''}`} onClick={() => setTab('forge')}>
            <Hammer size={20} />
            <span>装备锻造</span>
            {save.inventory.length > 0 && <span className="nav-badge">{save.inventory.length}</span>}
          </button>
          <button className={`nav-item ${tab === 'skills' ? 'active' : ''}`} onClick={() => setTab('skills')}>
            <Sparkles size={20} />
            <span>技能演武</span>
            {heroProg.sp > 0 && <span className="nav-badge" style={{ background: '#16a34a' }}>{heroProg.sp}</span>}
          </button>
          <button className={`nav-item ${tab === 'heroes' ? 'active' : ''}`} onClick={() => setTab('heroes')}>
            <Users size={20} />
            <span>英雄名录</span>
          </button>
          <button className={`nav-item ${tab === 'ascii' ? 'active' : ''}`} onClick={() => setTab('ascii')}>
            <Eye size={20} />
            <span>全屏首页</span>
          </button>
        </nav>

        {/* Center Live WebGL2 Hero Stage */}
        <section className={`hero-stage-col ${tab === 'forge' || tab === 'skills' || tab === 'ascii' ? 'mobile-collapse-stage' : ''}`}>
          <div className="hero-stage-canvas">
            <div className="hero-stage-overlay-top">
              <div className="hero-name-plate">
                <div style={{ fontSize: 16, fontWeight: 900, color: kit.accent }}>
                  {kit.name} <span style={{ color: '#ffd43b', fontSize: 13 }}>Lv.{heroProg.lv}</span>
                </div>
                <div style={{ fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: 'var(--text-dim)', marginTop: 2 }}>
                  {kit.classTitle}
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

            <button className="btn-primary" style={{ width: '100%', padding: '12px 16px', fontSize: 14 }} onClick={() => setScreen('dungeon')}>
              <Flame size={17} />
              立即进入 2.5D 深渊地下城
            </button>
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
          {tab === 'forge' && (
            <GearForgePanel
              equipped={save.equipped}
              inventory={save.inventory}
              gold={save.gold}
              shards={save.shards}
              onEquip={equipItem}
              onUnequip={unequipSlot}
              onDismantle={dismantleItem}
              onEnhance={enhanceSlot}
              onCraftBox={craftAbyssBox}
            />
          )}
          {tab === 'skills' && (
            <SkillsDojoPanel
              heroId={heroId}
              sp={heroProg.sp}
              gold={save.gold}
              skillLevels={heroProg.skillLevels}
              weaponEnhance={activeStats.weaponEnhance}
              audioEnabled={save.audioEnabled}
              onUpgradeSkill={(slot) => upgradeSkill(heroId, slot)}
            />
          )}
          {tab === 'heroes' && (
            <HeroSelectPanel
              activeHero={heroId}
              heroesProg={save.heroes}
              onSelectHero={selectHero}
            />
          )}
          {tab === 'ascii' && (
            <AsciiGalleryPanel
              heroId={heroId}
              onSelectHero={selectHero}
              onOpenFullscreen={() => setScreen('home')}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
