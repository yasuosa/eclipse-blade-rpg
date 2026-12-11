import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, LogOut, Maximize2, Minimize2, Music, Sliders, Volume2, VolumeX } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import {
  DIFFICULTIES,
  DifficultyId,
  DUNGEONS,
  DungeonId,
  GearItem,
  HERO_KITS,
  HeroId,
  RARITY_META,
  rollEquipmentDrop,
  RunRelic,
} from '../data/gameData';
import { bgmPlayer } from '../engine/bgm';
import { DungeonEndSummary, DungeonEngine, HudSnapshot } from '../engine/DungeonEngine';
import { playSfx } from '../engine/sfx';
import { ComputedHeroStats, TouchSettings } from '../state/useGameStore';
import { LoadingOverlay } from './LoadingOverlay';
import { MobileTouchControls } from './MobileTouchControls';

export interface DungeonRewardPayload {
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
}

interface DungeonViewProps {
  heroId: HeroId;
  dungeonId: DungeonId;
  difficultyId: DifficultyId;
  stats: ComputedHeroStats;
  potHp: number;
  potMp: number;
  audioEnabled: boolean;
  bgmEnabled: boolean;
  touchSettings: TouchSettings;
  onToggleAudio: () => void;
  onToggleBgm: () => void;
  onUpdateTouch: (patch: Partial<TouchSettings>) => void;
  onCommitRewards: (payload: DungeonRewardPayload) => void;
  onExitToTown: () => void;
}

const HP_BAR_COLORS = ['#ef233c', '#ff7b00', '#ffd166', '#2ec4b6', '#3a86ff', '#9b5de5', '#ff4d9e'];

interface FlipOption {
  icon: string;
  label: string;
  sub: string;
  gold?: number;
  shards?: number;
  gear?: GearItem;
  title?: string;
}

export const DungeonView: React.FC<DungeonViewProps> = ({
  heroId,
  dungeonId,
  difficultyId,
  stats,
  potHp,
  potMp,
  audioEnabled,
  bgmEnabled,
  touchSettings,
  onToggleAudio,
  onToggleBgm,
  onUpdateTouch,
  onCommitRewards,
  onExitToTown,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DungeonEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [cutIn, setCutIn] = useState<{ heroId: HeroId; ultName: string; accent: string } | null>(null);
  const [toasts, setToasts] = useState<{ id: string; item: GearItem }[]>([]);
  const [shrineChoices, setShrineChoices] = useState<RunRelic[] | null>(null);
  const [summary, setSummary] = useState<DungeonEndSummary | null>(null);
  const [flipCards, setFlipCards] = useState<FlipOption[]>([]);
  const [pickedFlip, setPickedFlip] = useState<number | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [showTouchPrefs, setShowTouchPrefs] = useState(false);
  const [isFs, setIsFs] = useState<boolean>(() => Boolean(typeof document !== 'undefined' && document.fullscreenElement));
  const [touchMode, setTouchMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= 960 || window.matchMedia('(pointer: coarse)').matches;
  });
  const [showPortraitTip, setShowPortraitTip] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < window.innerHeight && window.innerWidth <= 768;
  });

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth <= 960 || window.matchMedia('(pointer: coarse)').matches;
      if (mobile) setTouchMode(true);
      setShowPortraitTip((prev) => prev && window.innerWidth < window.innerHeight);
    };
    const onFsChange = () => setIsFs(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const kit = HERO_KITS[heroId];
  const dgSpec = DUNGEONS.find((d) => d.id === dungeonId) || DUNGEONS[0];
  const diffSpec = DIFFICULTIES[difficultyId];

  useEffect(() => {
    engineRef.current?.setAudio(audioEnabled);
  }, [audioEnabled]);

  useEffect(() => {
    engineRef.current?.setHaptics(touchSettings.haptics);
  }, [touchSettings.haptics]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let bannerTimer: number | undefined;
    let cutTimer: number | undefined;

    setSummary(null);
    setShrineChoices(null);
    setPickedFlip(null);
    setToasts([]);

    const eng = new DungeonEngine(
      host,
      { heroId, dungeonId, difficultyId, stats, potHp, potMp, audioEnabled, hapticsEnabled: touchSettings.haptics },
      {
        onHudUpdate: (snap) => setHud(snap),
        onBgmMode: (mode) => bgmPlayer.setMode(mode),
        onBanner: (text) => {
          setBanner(text);
          window.clearTimeout(bannerTimer);
          bannerTimer = window.setTimeout(() => setBanner(null), 2600);
        },
        onCutIn: (hid, ultName, accent) => {
          setCutIn({ heroId: hid, ultName, accent });
          window.clearTimeout(cutTimer);
          cutTimer = window.setTimeout(() => setCutIn(null), 960);
        },
        onGearDrop: (item) => {
          const tid = `${item.uid}_${Math.random()}`;
          setToasts((prev) => [{ id: tid, item }, ...prev].slice(0, 4));
          window.setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== tid));
          }, 4200);
        },
        onShrineChoices: (choices) => setShrineChoices(choices),
        onDungeonEnd: (sum) => {
          setSummary(sum);
          if (sum.won) {
            const bonusGear = rollEquipmentDrop({
              guaranteedMinRarity: diffSpec.id === 'king' ? 'epic' : 'legendary',
              epicRateBonus: diffSpec.epicRate,
              tierScale: dgSpec.baseScale * 1.15,
            });
            const cards: FlipOption[] = [
              { icon: '✨', label: `[${RARITY_META[bonusGear.rarity].label}] ${bonusGear.name}`, sub: '黄金翻牌限定装备！', gear: bonusGear },
              { icon: '💎', label: '+45 深渊晶石', sub: '可用于装备强化至 +15', shards: 45 },
              { icon: '🪙', label: '+680 远征金币', sub: '直接入账城镇金库', gold: 680 },
              { icon: '👑', label: '蚀界剑圣勋章', sub: '永久称号 + 25 晶石', shards: 25, title: '蚀界剑圣' },
            ].sort(() => Math.random() - 0.5);
            setFlipCards(cards);
          } else {
            setFlipCards([]);
          }
        },
      }
    );
    engineRef.current = eng;
    eng.start();

    return () => {
      window.clearTimeout(bannerTimer);
      window.clearTimeout(cutTimer);
      eng.destroy();
      engineRef.current = null;
    };
  }, [heroId, dungeonId, difficultyId, runNonce]);

  const handleSettleExit = (replay: boolean) => {
    if (!summary) {
      onExitToTown();
      return;
    }
    const chosen = pickedFlip !== null ? flipCards[pickedFlip] : null;
    const allGear = [...summary.droppedGear, ...(chosen?.gear ? [chosen.gear] : [])];
    const payload = {
      won: summary.won,
      grade: summary.grade,
      goldEarned: summary.goldEarned + (chosen?.gold || 0),
      shardsEarned: summary.shardsEarned + (chosen?.shards || 0),
      expEarned: summary.expEarned,
      kills: summary.kills,
      maxCombo: summary.maxCombo,
      wave: summary.wave,
      witchDodges: summary.witchDodges,
      enemyKillsByType: summary.enemyKillsByType,
      droppedGear: allGear,
      potHpLeft: summary.potHpLeft,
      potMpLeft: summary.potMpLeft,
      title: chosen?.title,
    };
    onCommitRewards(payload);
    if (replay) {
      setRunNonce((n) => n + 1);
    } else {
      onExitToTown();
    }
  };

  // Multi-Bar Boss HP calculation
  const renderBossBar = () => {
    if (!hud?.target) return null;
    const t = hud.target;
    const perBar = t.maxHp / Math.max(1, t.hpBars);
    const barIdx = Math.min(t.hpBars - 1, Math.floor(Math.max(0, t.hp - 0.01) / perBar));
    const curFill = ((t.hp - barIdx * perBar) / perBar) * 100;
    const prevColor = barIdx > 0 ? HP_BAR_COLORS[(barIdx - 1) % HP_BAR_COLORS.length] : '#1c1018';
    const curColor = HP_BAR_COLORS[barIdx % HP_BAR_COLORS.length];

    return (
      <div className="boss-bar-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
          <div style={{ fontSize: 12.5, fontWeight: 900 }}>
            <span style={{ color: '#ff3858', marginRight: 6 }}>[{t.tier}]</span>
            {t.name}
          </div>
          <span style={{ fontSize: 14, fontWeight: 900, fontFamily: 'ui-monospace, monospace', color: '#ffd43b' }}>
            ×{barIdx + 1}
          </span>
        </div>
        <div className="boss-hp-track" style={{ background: prevColor }}>
          <div
            style={{
              height: '100%',
              width: `${Math.max(0, Math.min(100, curFill))}%`,
              background: curColor,
              transition: 'width 0.08s linear',
            }}
          />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 900, textShadow: '0 1px 3px #000' }}>
            {t.hp} / {t.maxHp}
          </div>
        </div>
        {t.maxStagger > 0 && (
          <div style={{ marginTop: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, color: '#fde047', marginBottom: 2 }}>
              <span>{t.brokenT > 0 ? '💥 破防 BREAK（全伤 1.45×）' : '韧性条 STAGGER'}</span>
              <span>{Math.round((t.stagger / t.maxStagger) * 100)}%</span>
            </div>
            <div style={{ height: 5, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(t.stagger / t.maxStagger) * 100}%`, background: '#fde047' }} />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="dungeon-screen">
      <LoadingOverlay />
      <div ref={hostRef} className="dungeon-canvas-wrap" />

      {/* Top-Left Hero Status + Multi-Bar Boss HP */}
      <div className="hud-top-left">
        <div className="hud-hero-chip">
          <img
            src={ASSETS_MANIFEST.portraits[heroId]}
            alt={kit.name}
            style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: `1.5px solid ${kit.accent}` }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 900 }}>
              {kit.name} <span style={{ color: '#ffd43b' }}>Lv.{hud?.lv ?? stats.lv}</span>
              {stats.weaponEnhance > 0 && (
                <span style={{ marginLeft: 6, color: stats.weaponEnhance >= 12 ? '#e879f9' : '#00e5ff', fontSize: 11 }}>
                  +{stats.weaponEnhance}
                </span>
              )}
            </div>
            <div
              className="hud-hero-room-sub"
              style={{ fontSize: 10.5, color: 'var(--text-dim)', fontFamily: 'ui-monospace, monospace' }}
            >
              {hud?.roomLabel || dgSpec.name} · 🪙{hud?.gold ?? 0} · 💎{hud?.shards ?? 0}
            </div>
            {/* Compact Mobile HP/MP/Energy bars directly under hero chip when Touch Controls replace bottom desktop HUD */}
            {touchMode && hud && (
              <div className="mobile-vitals-strip">
                <div className="mv-bar">
                  <div className="mv-fill hp" style={{ width: `${(hud.hp / Math.max(1, hud.maxHp)) * 100}%` }} />
                  <span>HP {hud.hp}/{hud.maxHp}{hud.shield > 0 ? ` +🛡${hud.shield}` : ''}</span>
                </div>
                <div className="mv-bar">
                  <div className="mv-fill mp" style={{ width: `${(hud.mp / Math.max(1, hud.maxMp)) * 100}%` }} />
                  <span>MP {hud.mp} · ⚡{hud.energy}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
        {renderBossBar()}
        {hud && (hud.witchTime > 0 || hud.shadowBuffT > 0 || hud.bannerBuffT > 0 || hud.asuraBerserk || hud.gamepadConnected) && (
          <div className="status-buff-row">
            {hud.witchTime > 0 && <span className="buff-pill witch">⏱️ 魔女时间 {hud.witchTime.toFixed(1)}s</span>}
            {hud.bannerBuffT > 0 && <span className="buff-pill asura">🚩 战旗狂暴 {hud.bannerBuffT.toFixed(1)}s</span>}
            {hud.shadowBuffT > 0 && <span className="buff-pill shadow">🌑 幽魂极速 {hud.shadowBuffT.toFixed(1)}s</span>}
            {hud.asuraBerserk && <span className="buff-pill asura">🩸 修罗狂化 +35%ATK</span>}
            {hud.gamepadConnected && <span className="buff-pill gp">🎮 手柄已连接</span>}
          </div>
        )}
        {hud && hud.relics.length > 0 && (
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {hud.relics.map((r, i) => (
              <span key={`${r.id}_${i}`} style={{ fontSize: 10.5, padding: '2px 7px', borderRadius: 6, background: 'rgba(10,8,18,0.86)', border: '1px solid rgba(255,212,59,0.4)' }}>
                {r.icon} {r.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Top-Right Controls, FPS Telemetry, Interactive Grid Minimap & DMC Combo */}
      <div className="hud-top-right">
        <div className="hud-ctrl-bar">
          <span className="res-pill hud-fps-pill" style={{ padding: '4px 9px', fontSize: 11, color: '#5cff9d' }}>
            WebGL2 · {hud?.fps ?? 60} FPS
          </span>
          <button
            className={`icon-btn hud-desktop-only ${touchMode ? 'active-touch-btn' : ''}`}
            onClick={() => setTouchMode((v) => !v)}
            title="开启/关闭手机虚拟摇杆与触控技能盘"
          >
            <Gamepad2 size={15} />
          </button>
          <button
            className={`icon-btn ${showTouchPrefs ? 'active-touch-btn' : ''}`}
            onClick={() => setShowTouchPrefs((v) => !v)}
            title="战斗设置（摇杆缩放、透明、震动、BGM/音效与全屏）"
          >
            <Sliders size={15} />
          </button>
          <button
            className={`icon-btn hud-desktop-only ${bgmEnabled ? 'active-touch-btn' : ''}`}
            onClick={onToggleBgm}
            title="开关动态合成 BGM"
          >
            <Music size={15} />
          </button>
          <button className="icon-btn hud-desktop-only" onClick={onToggleAudio} title="开关音效">
            {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button className="icon-btn hud-desktop-only" onClick={toggleFullscreen} title="切换全屏沉浸模式">
            {isFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button className="btn-ghost" onClick={() => onExitToTown()} style={{ padding: '6px 9px', fontSize: 11.5 }}>
            <LogOut size={13} /> 城镇
          </button>
        </div>

        {showTouchPrefs && (
          <div className="touch-settings-popover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, fontWeight: 900, color: 'var(--accent)' }}>
              <span>⚙️ 战斗与触控设置</span>
              <button onClick={() => setShowTouchPrefs(false)} style={{ color: '#94a3b8', fontSize: 13 }}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                className={`btn-ghost ${bgmEnabled ? 'active-touch-btn' : ''}`}
                style={{ justifyContent: 'center', fontSize: 11, padding: '5px 6px' }}
                onClick={onToggleBgm}
              >
                🎵 BGM：{bgmEnabled ? '开' : '关'}
              </button>
              <button
                className={`btn-ghost ${audioEnabled ? 'active-touch-btn' : ''}`}
                style={{ justifyContent: 'center', fontSize: 11, padding: '5px 6px' }}
                onClick={onToggleAudio}
              >
                🔊 音效：{audioEnabled ? '开' : '关'}
              </button>
              <button
                className={`btn-ghost ${touchMode ? 'active-touch-btn' : ''}`}
                style={{ justifyContent: 'center', fontSize: 11, padding: '5px 6px' }}
                onClick={() => setTouchMode((v) => !v)}
              >
                🎮 摇杆：{touchMode ? '开' : '关'}
              </button>
              <button
                className={`btn-ghost ${isFs ? 'active-touch-btn' : ''}`}
                style={{ justifyContent: 'center', fontSize: 11, padding: '5px 6px' }}
                onClick={toggleFullscreen}
              >
                ⛶ {isFs ? '退全屏' : '全屏'}
              </button>
            </div>
            {touchMode && (
              <>
                <label>
                  <span>按键缩放 {Math.round(touchSettings.scale * 100)}%</span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.05}
                    value={touchSettings.scale}
                    onChange={(e) => onUpdateTouch({ scale: parseFloat(e.target.value) })}
                  />
                </label>
                <label>
                  <span>按键透明 {Math.round(touchSettings.opacity * 100)}%</span>
                  <input
                    type="range"
                    min={0.45}
                    max={1}
                    step={0.05}
                    value={touchSettings.opacity}
                    onChange={(e) => onUpdateTouch({ opacity: parseFloat(e.target.value) })}
                  />
                </label>
                <button
                  className={`btn-ghost ${touchSettings.haptics ? 'active-touch-btn' : ''}`}
                  style={{ width: '100%', justifyContent: 'center', fontSize: 11, padding: '5px 8px' }}
                  onClick={() => onUpdateTouch({ haptics: !touchSettings.haptics })}
                >
                  📳 打击震动：{touchSettings.haptics ? '开' : '关'}
                </button>
              </>
            )}
          </div>
        )}

        {hud && (
          <div className="minimap-box">
            <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 4, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span>{diffSpec.short} · {hud.biomeName.split(' · ')[1] || '地下城'}</span>
              <span style={{ color: hud.roomCleared ? '#5cff9d' : '#ff6b81' }}>
                {hud.roomCleared ? '门已开' : `余敌 ${hud.aliveEnemies}`}
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${hud.minimap.cols}, 26px)`,
                gridTemplateRows: `repeat(${hud.minimap.rows}, 20px)`,
                gap: 6,
              }}
            >
              {Array.from({ length: hud.minimap.rows }).map((_, gy) =>
                Array.from({ length: hud.minimap.cols }).map((__, gx) => {
                  const rm = hud.minimap.rooms.find((r) => r.gx === gx && r.gy === gy);
                  if (!rm) return <div key={`${gx},${gy}`} />;
                  const isCur = rm.id === hud.minimap.curRoomId;
                  const bg = isCur
                    ? kit.accent
                    : rm.kind === 'boss'
                    ? 'rgba(255,36,66,0.48)'
                    : rm.kind === 'secret'
                    ? 'rgba(192,132,252,0.42)'
                    : rm.kind === 'fountain'
                    ? 'rgba(56,189,248,0.40)'
                    : rm.kind === 'treasure'
                    ? 'rgba(255,212,59,0.38)'
                    : rm.kind === 'shrine'
                    ? 'rgba(92,255,157,0.34)'
                    : rm.kind === 'elite'
                    ? 'rgba(251,146,60,0.34)'
                    : rm.cleared
                    ? 'rgba(255,255,255,0.24)'
                    : 'rgba(255,255,255,0.08)';
                  const sym =
                    rm.kind === 'boss'
                      ? '👹'
                      : rm.kind === 'secret'
                      ? '💎'
                      : rm.kind === 'fountain'
                      ? '💧'
                      : rm.kind === 'treasure'
                      ? '✨'
                      : rm.kind === 'shrine'
                      ? '⛩'
                      : rm.kind === 'elite'
                      ? '💀'
                      : isCur
                      ? '●'
                      : '';
                  return (
                    <div
                      key={rm.id}
                      style={{
                        position: 'relative',
                        borderRadius: 4,
                        background: bg,
                        border: isCur ? '1.5px solid #fff' : '1px solid rgba(255,255,255,0.22)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        color: isCur ? '#05040a' : '#fff',
                        fontWeight: 900,
                      }}
                    >
                      {sym}
                      {rm.doors.E && rm.doors.E !== 'NEXT_WAVE' && (
                        <span
                          style={{
                            position: 'absolute',
                            right: -7,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            width: 7,
                            height: 3,
                            background: rm.cleared ? 'rgba(92,255,157,0.85)' : 'rgba(255,255,255,0.35)',
                          }}
                        />
                      )}
                      {rm.doors.S && (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: -7,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: 3,
                            height: 7,
                            background: rm.cleared ? 'rgba(92,255,157,0.85)' : 'rgba(255,255,255,0.35)',
                          }}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {hud && hud.comboHits >= 2 && (
          <div className="combo-widget">
            <div style={{ fontSize: 44, fontWeight: 900, fontStyle: 'italic', lineHeight: 0.9, color: hud.comboRank.color, textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}>
              {hud.comboRank.letter}
            </div>
            <div style={{ fontSize: 16, fontWeight: 900, fontFamily: 'ui-monospace, monospace', color: '#fff' }}>
              {hud.comboHits} HITS
            </div>
            <div style={{ fontSize: 10, letterSpacing: '0.16em', color: hud.comboRank.color }}>{hud.comboRank.label}</div>
          </div>
        )}
      </div>

      {/* Center Status Banner */}
      {banner && <div className="hud-banner">{banner}</div>}

      {/* Left Epic Equipment Drop Toasts */}
      <div className="drop-toast-col">
        {toasts.map((t) => {
          const rm = RARITY_META[t.item.rarity];
          return (
            <div key={t.id} className="drop-toast" style={{ borderLeftColor: rm.color, color: rm.color }}>
              ✨ 拾取装备：[{rm.label}] {t.item.name}（通关自动入库）
            </div>
          );
        })}
      </div>

      {/* Awakening Full-Screen Portrait Cut-In */}
      {cutIn && (
        <div className="cutin-banner" style={{ borderColor: cutIn.accent }}>
          <img
            src={ASSETS_MANIFEST.portraits[cutIn.heroId]}
            alt={cutIn.ultName}
            style={{ width: 112, height: 112, borderRadius: 12, objectFit: 'cover', border: `2px solid ${cutIn.accent}` }}
          />
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.28em', color: cutIn.accent, fontWeight: 900 }}>
              NEO AWAKENING // 一次觉醒奥义
            </div>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: '0.08em', color: '#fff' }}>
              {cutIn.ultName}
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking Portrait Orientation Tip */}
      {showPortraitTip && (
        <div className="portrait-tip">
          <span>📱 横屏操控视野更佳（竖屏同样支持完整游玩）</span>
          <button onClick={() => setShowPortraitTip(false)}>✕</button>
        </div>
      )}

      {/* Bottom Controls: Desktop DNF Action Bar OR Multi-Touch DNF Mobile Controls */}
      {hud && !touchMode && (
        <div className="hud-bottom">
          {/* HP Orb */}
          <div className="orb-wrap" style={{ borderColor: '#ff3858' }}>
            <div className="orb-fill" style={{ height: `${(hud.hp / Math.max(1, hud.maxHp)) * 100}%`, background: 'linear-gradient(to top, #9f1239, #ff2e4c)' }} />
            <div className="orb-label">
              <span>{hud.hp}</span>
              <span style={{ fontSize: 9, opacity: 0.78 }}>/{hud.maxHp}</span>
              {hud.shield > 0 && <span style={{ fontSize: 9, color: '#7dd3fc' }}>🛡{hud.shield}</span>}
            </div>
          </div>

          {/* Center Hotbar + EXP + Controls Hint */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              {/* Quick Potions [1][2] */}
              <button className="skill-slot-btn" style={{ width: 42, height: 42 }} onClick={() => engineRef.current?.usePotion('hp')} title="[1] 生命圣药">
                <span style={{ fontSize: 18 }}>❤️</span>
                <span className="skill-key-tag">1</span>
                <span style={{ position: 'absolute', bottom: 1, right: 4, fontSize: 10, fontWeight: 900 }}>{hud.potHp}</span>
              </button>
              <button className="skill-slot-btn" style={{ width: 42, height: 42 }} onClick={() => engineRef.current?.usePotion('mp')} title="[2] 魔力灵药">
                <span style={{ fontSize: 18 }}>💧</span>
                <span className="skill-key-tag">2</span>
                <span style={{ position: 'absolute', bottom: 1, right: 4, fontSize: 10, fontWeight: 900 }}>{hud.potMp}</span>
              </button>

              {/* Launcher [K] & Dash [Shift] */}
              <button className="skill-slot-btn" style={{ width: 44, height: 44 }} onClick={() => engineRef.current?.triggerLauncherFromHud()} title="[K / 右键] 上挑浮空">
                <span style={{ fontSize: 11, fontWeight: 900, color: '#ffd43b' }}>上挑</span>
                <span className="skill-key-tag">K</span>
                {hud.launchCd > 0 && <div className="skill-cd-mask">{hud.launchCd.toFixed(1)}</div>}
              </button>
              <button className="skill-slot-btn" style={{ width: 44, height: 44 }} onClick={() => engineRef.current?.triggerDashFromHud()} title="[Shift / L] 瞬步冲刺">
                <span style={{ fontSize: 11, fontWeight: 900, color: '#7dd3fc' }}>瞬步</span>
                <span className="skill-key-tag">Sh</span>
                {hud.dashCd > 0 && <div className="skill-cd-mask">{hud.dashCd.toFixed(1)}</div>}
              </button>

              {/* 4 Painted Hero Skills [Q/E/R/F] */}
              {kit.skills.map((sk) => {
                const cd = hud.skillCds[sk.slot];
                const iconUrl = ASSETS_MANIFEST.skillIcons[sk.iconKey as keyof typeof ASSETS_MANIFEST.skillIcons];
                const ultReady = sk.isUlt && hud.energy >= 100;
                return (
                  <button
                    key={sk.id}
                    className="skill-slot-btn"
                    style={{
                      borderColor: ultReady ? '#ffd43b' : sk.isUlt ? 'rgba(255,212,59,0.4)' : kit.accent,
                      boxShadow: ultReady ? '0 0 18px rgba(255,212,59,0.65)' : undefined,
                    }}
                    onClick={() => engineRef.current?.triggerSkillFromHud(sk.slot)}
                    title={`[${sk.key}] ${sk.name}`}
                  >
                    <img src={iconUrl} alt={sk.name} />
                    <span className="skill-key-tag">{sk.key}</span>
                    {!sk.isUlt && cd > 0 && <div className="skill-cd-mask">{cd.toFixed(1)}</div>}
                    {sk.isUlt && hud.energy < 100 && <div className="skill-cd-mask">{hud.energy}%</div>}
                  </button>
                );
              })}
            </div>

            <div className="exp-track">
              <div className="exp-fill" style={{ width: `${(hud.exp / Math.max(1, hud.nextExp)) * 100}%` }} />
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center', fontFamily: 'ui-monospace, monospace' }}>
              WASD 八向移动 · Space 二段跳 · J/左键 三连斩 · K/右键 上挑浮空 · Shift 闪避 · Q/E/R/F 技能与觉醒
            </div>
          </div>

          {/* MP Orb */}
          <div className="orb-wrap" style={{ borderColor: '#38bdf8' }}>
            <div className="orb-fill" style={{ height: `${(hud.mp / Math.max(1, hud.maxMp)) * 100}%`, background: 'linear-gradient(to top, #075985, #38bdf8)' }} />
            <div className="orb-label">
              <span>{hud.mp}</span>
              <span style={{ fontSize: 9, opacity: 0.78 }}>/{hud.maxMp}</span>
              <span style={{ fontSize: 9, color: '#ffd43b' }}>⚡{hud.energy}%</span>
            </div>
          </div>
        </div>
      )}

      {hud && touchMode && (
        <MobileTouchControls
          heroId={heroId}
          hud={hud}
          touchSettings={touchSettings}
          onMove={(mx, mz) => engineRef.current?.setTouchMove(mx, mz)}
          onAttackHold={(h) => engineRef.current?.setTouchHoldAttack(h)}
          onJump={() => engineRef.current?.triggerJumpFromHud()}
          onLauncher={() => engineRef.current?.triggerLauncherFromHud()}
          onDash={() => engineRef.current?.triggerDashFromHud()}
          onSkill={(slot) => engineRef.current?.triggerSkillFromHud(slot)}
          onPotion={(kind) => engineRef.current?.usePotion(kind)}
        />
      )}

      {/* Shrine Relic Choice Modal */}
      {shrineChoices && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ fontSize: 19, fontWeight: 900, color: '#ffd43b' }}>⛩️ 暗黑祭坛 · 选择一项本局史诗赐福</div>
            <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>已自动恢复 35% 生命值并补充 1 瓶生命圣药！</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
              {shrineChoices.map((r) => (
                <button
                  key={r.id}
                  className="box-panel"
                  style={{ textAlign: 'left', cursor: 'pointer', borderColor: 'rgba(0,229,255,0.35)' }}
                  onClick={() => {
                    setShrineChoices(null);
                    engineRef.current?.applyRelicChoice(r);
                  }}
                >
                  <div style={{ fontSize: 28 }}>{r.icon}</div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--accent)' }}>{r.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-dim)', lineHeight: 1.5 }}>{r.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Commercial SSS 4-Card-Flip Settlement Modal */}
      {summary && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 21, fontWeight: 900, color: summary.won ? '#ffd43b' : '#ff3858' }}>
                  {summary.won ? '👑 地下城通关 // DUNGEON CLEAR' : '💀 挑战失败 // FALLEN IN THE ABYSS'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>
                  {dgSpec.name} [{diffSpec.short}] · 英雄【{kit.name}】
                </div>
              </div>
              <div style={{ fontSize: 48, fontWeight: 900, fontStyle: 'italic', color: '#ffd43b', lineHeight: 1 }}>
                {summary.grade}
              </div>
            </div>

            <div className="stat-grid-mini">
              <div className="stat-mini">
                <div className="stat-mini-k">通关用时</div>
                <div className="stat-mini-v">{summary.sec}s</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">最高连击 / 极限闪避</div>
                <div className="stat-mini-v" style={{ color: '#ffd43b' }}>{summary.maxCombo} · ⏱{summary.witchDodges}</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">获得金币 / 晶石</div>
                <div className="stat-mini-v" style={{ color: '#e879f9' }}>🪙{summary.goldEarned} · 💎{summary.shardsEarned}</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">获得经验</div>
                <div className="stat-mini-v" style={{ color: '#5cff9d' }}>+{summary.expEarned} EXP</div>
              </div>
            </div>

            {summary.droppedGear.length > 0 && (
              <div className="box-panel" style={{ padding: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 900, color: '#ffd43b' }}>
                  ✨ 本局拾取装备（{summary.droppedGear.length} 件，返回城镇自动存入装备行囊）：
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {summary.droppedGear.map((g) => (
                    <span
                      key={g.uid}
                      style={{
                        fontSize: 11.5,
                        fontWeight: 800,
                        padding: '3px 9px',
                        borderRadius: 6,
                        border: `1px solid ${RARITY_META[g.rarity].color}`,
                        color: RARITY_META[g.rarity].color,
                        background: RARITY_META[g.rarity].bg,
                      }}
                    >
                      [{RARITY_META[g.rarity].label}] {g.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {summary.won && flipCards.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#ffd43b', marginBottom: 8, textAlign: 'center' }}>
                  🎴 通关黄金翻牌 · 点击翻开一张额外奖励！
                </div>
                <div className="flip-grid">
                  {flipCards.map((fc, idx) => {
                    const revealed = pickedFlip !== null;
                    const chosen = pickedFlip === idx;
                    return (
                      <button
                        key={idx}
                        className={`flip-card ${revealed ? 'flipped' : ''}`}
                        style={{ opacity: revealed && !chosen ? 0.42 : 1 }}
                        onClick={() => {
                          if (pickedFlip !== null) return;
                          setPickedFlip(idx);
                          playSfx('epic', audioEnabled);
                        }}
                      >
                        <span style={{ fontSize: 26 }}>{revealed ? fc.icon : '🎴'}</span>
                        <span style={{ fontSize: 11.5, fontWeight: 900, color: chosen ? '#ffd43b' : '#fff', textAlign: 'center' }}>
                          {revealed ? fc.label : `神秘金卡 ${idx + 1}`}
                        </span>
                        {revealed && <span style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center' }}>{fc.sub}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn-ghost" onClick={() => handleSettleExit(true)}>
                🔄 再刷一次本图
              </button>
              <button className="btn-primary" onClick={() => handleSettleExit(false)}>
                🏰 领取全部战利品并返回城镇
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
