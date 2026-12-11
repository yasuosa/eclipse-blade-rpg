import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Gamepad2,
  LogOut,
  Maximize2,
  Minimize2,
  Music,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { GearItem, HeroId, RARITY_META, rollEquipmentDrop } from '../data/gameData';
import { MOBA_HERO_KITS, MOBA_SHOP_ITEMS } from '../data/mobaData';
import { bgmPlayer } from '../engine/bgm';
import { MobaEndSummary, MobaEngine, MobaHudSnapshot } from '../engine/MobaEngine';
import { TouchSettings } from '../state/useGameStore';
import { LoadingOverlay } from './LoadingOverlay';

export interface MobaRewardPayload {
  won: boolean;
  goldEarned: number;
  shardsEarned: number;
  expEarned: number;
  kills: number;
  droppedGear: GearItem[];
}

interface MobaViewProps {
  heroId: HeroId;
  audioEnabled: boolean;
  bgmEnabled: boolean;
  touchSettings: TouchSettings;
  onToggleAudio: () => void;
  onToggleBgm: () => void;
  onCommitMobaRewards: (payload: MobaRewardPayload) => void;
  onExitToTown: () => void;
}

const fmtClock = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const MobaView: React.FC<MobaViewProps> = ({
  heroId,
  audioEnabled,
  bgmEnabled,
  touchSettings,
  onToggleAudio,
  onToggleBgm,
  onCommitMobaRewards,
  onExitToTown,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MobaEngine | null>(null);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPidRef = useRef<number | null>(null);

  const [hud, setHud] = useState<MobaHudSnapshot | null>(null);
  const [announce, setAnnounce] = useState<{ title: string; sub: string; color: string } | null>(null);
  const [killFeed, setKillFeed] = useState<{ id: string; killer: string; victim: string; killerTeam: 'blue' | 'red' }[]>([]);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopMsg, setShopMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ data: MobaEndSummary; rewardGear: GearItem } | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [isFs, setIsFs] = useState<boolean>(() => Boolean(typeof document !== 'undefined' && document.fullscreenElement));
  const [use3D, setUse3D] = useState<boolean>(true);
  const [touchMode, setTouchMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= 960 || window.matchMedia('(pointer: coarse)').matches;
  });

  const kit = MOBA_HERO_KITS[heroId];

  useEffect(() => {
    engineRef.current?.setAudio(audioEnabled);
  }, [audioEnabled]);

  useEffect(() => {
    engineRef.current?.setHaptics(touchSettings.haptics);
  }, [touchSettings.haptics]);

  useEffect(() => {
    engineRef.current?.setUse3DModels(use3D);
  }, [use3D]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') setShopOpen((v) => !v);
      else if (e.code === 'Escape') setShopOpen(false);
    };
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    const onResize = () => {
      if (window.innerWidth <= 960 || window.matchMedia('(pointer: coarse)').matches) {
        setTouchMode(true);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let annTimer: number | undefined;
    setSummary(null);
    setKillFeed([]);
    setShopOpen(false);

    const eng = new MobaEngine(
      host,
      { heroId, audioEnabled, hapticsEnabled: touchSettings.haptics },
      {
        onHudUpdate: (snap) => setHud(snap),
        onBgmMode: (mode) => bgmPlayer.setMode(mode),
        onAnnounce: (title, sub, color) => {
          setAnnounce({ title, sub, color });
          window.clearTimeout(annTimer);
          annTimer = window.setTimeout(() => setAnnounce(null), 3200);
        },
        onKillFeed: (entry) => {
          setKillFeed((prev) => [entry, ...prev].slice(0, 4));
          window.setTimeout(() => {
            setKillFeed((prev) => prev.filter((x) => x.id !== entry.id));
          }, 5500);
        },
        onMatchEnd: (data) => {
          const rewardGear = rollEquipmentDrop({
            guaranteedMinRarity: data.won ? 'legendary' : 'unique',
            epicRateBonus: data.won ? 0.55 : 0.25,
            tierScale: 1.25,
          });
          setSummary({ data, rewardGear });
        },
      }
    );
    engineRef.current = eng;
    eng.start();

    return () => {
      window.clearTimeout(annTimer);
      eng.destroy();
      engineRef.current = null;
    };
  }, [heroId, runNonce]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const handleSettle = (rematch: boolean) => {
    if (summary) {
      const d = summary.data;
      onCommitMobaRewards({
        won: d.won,
        goldEarned: (d.won ? 680 : 280) + d.kills * 45 + d.turretsDestroyed * 80,
        shardsEarned: (d.won ? 36 : 14) + d.kills * 3,
        expEarned: (d.won ? 360 : 150) + d.kills * 25 + Math.round(d.cs * 1.5),
        kills: d.kills,
        droppedGear: [summary.rewardGear],
      });
    }
    if (rematch) setRunNonce((n) => n + 1);
    else onExitToTown();
  };

  // Mobile Joystick handlers
  const updateStick = (cx: number, cy: number) => {
    const el = stickRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = cx - (r.left + r.width * 0.5);
    const dy = cy - (r.top + r.height * 0.5);
    const maxR = 42;
    const d = Math.hypot(dx, dy);
    const c = Math.min(maxR, d);
    const a = Math.atan2(dy, dx);
    const kx = d > 1 ? Math.cos(a) * c : 0;
    const ky = d > 1 ? Math.sin(a) * c : 0;
    setKnob({ x: kx, y: ky, active: true });
    engineRef.current?.setTouchMove(kx / maxR, ky / maxR);
  };

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width);
    const ny = (e.clientY - r.top) / Math.max(1, r.height);
    engineRef.current?.moveCameraToMinimap(nx, ny);
  };

  const p = hud?.player;

  return (
    <div className="dungeon-screen moba-screen">
      <LoadingOverlay />
      <div ref={hostRef} className="dungeon-canvas-wrap" />

      {/* 1. TOP CENTER LoL SCOREBOARD BAR */}
      <div className="moba-top-bar">
        <div className="moba-score-pill">
          <span style={{ color: '#38bdf8', fontWeight: 900, fontSize: 16 }}>{hud?.blueKills ?? 0}</span>
          <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'ui-monospace, monospace' }}>
            {fmtClock(hud?.elapsedSec ?? 0)}
          </span>
          <span style={{ color: '#ff3858', fontWeight: 900, fontSize: 16 }}>{hud?.redKills ?? 0}</span>
        </div>

        {p && (
          <div className="moba-kda-pill">
            <span>⚔️ {p.kills} / {p.deaths} / {p.assists}</span>
            <span>🌾 {p.cs} 补刀</span>
            <span style={{ color: '#ffd43b' }}>🪙 {p.gold}</span>
            <span className="hud-fps-pill" style={{ color: '#5cff9d' }}>{hud?.fps ?? 60} FPS</span>
          </div>
        )}
      </div>

      {/* 2. TOP-RIGHT SYSTEM CONTROLS */}
      <div className="moba-top-right">
        <div className="hud-ctrl-bar">
          <button
            className={`btn-gold ${shopOpen ? 'active' : ''}`}
            style={{ padding: '5px 10px', fontSize: 11.5 }}
            onClick={() => setShopOpen((v) => !v)}
            title="打开峡谷装备商店 [P]"
          >
            <ShoppingBag size={13} /> 商店 [P]
          </button>
          <button
            className={`btn-ghost ${use3D ? 'active-touch-btn' : ''}`}
            style={{ padding: '5px 9px', fontSize: 11, borderColor: use3D ? '#00e5ff' : undefined, color: use3D ? '#7dd3fc' : undefined }}
            onClick={() => setUse3D((v) => !v)}
            title="切换 3D 立体峡谷英雄建模 / 2D 逐帧动漫精灵"
          >
            <Box size={13} /> {use3D ? '3D模型' : '2D逐帧'}
          </button>
          <button
            className={`icon-btn ${touchMode ? 'active-touch-btn' : ''}`}
            onClick={() => setTouchMode((v) => !v)}
            title="切换手机摇杆触控模式"
          >
            <Gamepad2 size={15} />
          </button>
          <button
            className={`icon-btn hud-desktop-only ${bgmEnabled ? 'active-touch-btn' : ''}`}
            onClick={onToggleBgm}
            title="动态 BGM 开关"
          >
            <Music size={15} />
          </button>
          <button className="icon-btn hud-desktop-only" onClick={onToggleAudio} title="音效开关">
            {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button className="icon-btn hud-desktop-only" onClick={toggleFullscreen} title="全屏模式">
            {isFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button className="btn-ghost" onClick={onExitToTown} style={{ padding: '5px 9px', fontSize: 11.5 }}>
            <LogOut size={13} /> 城镇
          </button>
        </div>

        {/* Kill Feed */}
        {killFeed.length > 0 && (
          <div className="moba-killfeed">
            {killFeed.map((kf) => (
              <div key={kf.id} className="moba-kf-item" style={{ borderLeftColor: kf.killerTeam === 'blue' ? '#00e5ff' : '#ff3858' }}>
                <strong style={{ color: kf.killerTeam === 'blue' ? '#38bdf8' : '#ff6b81' }}>{kf.killer}</strong>
                <span> ⚔️ </span>
                <span>{kf.victim}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. CENTER ANNOUNCER BANNER (First Blood / Double Kill / Turret / Baron) */}
      {announce && (
        <div className="moba-announcer" style={{ borderColor: announce.color }}>
          <div style={{ fontSize: 18, fontWeight: 900, color: announce.color }}>{announce.title}</div>
          <div style={{ fontSize: 11.5, color: '#e2e8f0', marginTop: 2 }}>{announce.sub}</div>
        </div>
      )}

      {/* Active Buffs Strip (Top-Left) */}
      {p && (p.inBrush || p.hasBlueBuff || p.hasRedBuff || p.hasBaronBuff || p.recallT > 0) && (
        <div className="moba-buff-corner">
          {p.inBrush && <span className="buff-pill gp">🌿 草丛隐匿中</span>}
          {p.hasBlueBuff && <span className="buff-pill witch">🔵 蓝Buff (CDR/回蓝)</span>}
          {p.hasRedBuff && <span className="buff-pill asura">🔴 红Buff (灼烧减速)</span>}
          {p.hasBaronBuff && <span className="buff-pill shadow">🐉 男爵之手 (+35%ATK)</span>}
          {p.recallT > 0 && <span className="buff-pill witch">🌀 回城读条 {p.recallT.toFixed(1)}s</span>}
        </div>
      )}

      {/* Respawn Countdown Banner */}
      {p && p.respawnT > 0 && (
        <div className="moba-respawn-banner">
          💀 阵亡复活倒计时：<strong>{Math.ceil(p.respawnT)}s</strong>（可按 [P] 提前购买装备！）
        </div>
      )}

      {/* 4. BOTTOM-RIGHT INTERACTIVE 3D TACTICAL RIFT MINIMAP */}
      {hud && !touchMode && (
        <div className="moba-minimap" onClick={handleMinimapClick} title="点击小地图快速前往该位置">
          <img
            src={ASSETS_MANIFEST.moba.riftMinimap}
            alt="Eclipse Rift 3D Minimap"
            className="moba-minimap-bg"
            draggable={false}
          />
          <svg viewBox={`0 0 ${hud.minimap.w} ${hud.minimap.h}`} className="moba-minimap-svg">
            {/* Jungle Camps */}
            {hud.minimap.camps.map((c, idx) =>
              c.alive ? (
                <circle
                  key={idx}
                  cx={c.x}
                  cy={c.y}
                  r={c.kind === 'baron' ? 66 : 44}
                  fill={c.kind === 'baron' ? '#e879f9' : c.kind === 'blue_buff' ? '#38bdf8' : '#ff6b81'}
                  stroke="#05050a"
                  strokeWidth={14}
                />
              ) : null
            )}

            {/* Minions */}
            {hud.minimap.minions.map((m, idx) => (
              <circle key={idx} cx={m.x} cy={m.y} r={22} fill={m.team === 'blue' ? '#38bdf8' : '#ff3858'} opacity={0.9} />
            ))}

            {/* Structures */}
            {hud.minimap.structures.map((s, idx) =>
              s.alive ? (
                <rect
                  key={idx}
                  x={s.x - (s.kind === 'nexus' ? 58 : 38)}
                  y={s.y - (s.kind === 'nexus' ? 58 : 38)}
                  width={s.kind === 'nexus' ? 116 : 76}
                  height={s.kind === 'nexus' ? 116 : 76}
                  rx={14}
                  fill={s.team === 'blue' ? '#00e5ff' : '#ff2442'}
                  stroke="#fff"
                  strokeWidth={14}
                />
              ) : null
            )}

            {/* 8 Champions */}
            {hud.minimap.heroes.map((h, idx) =>
              h.alive ? (
                <circle
                  key={idx}
                  cx={h.x}
                  cy={h.y}
                  r={h.isPlayer ? 66 : 50}
                  fill={h.isPlayer ? '#5cff9d' : h.team === 'blue' ? '#00e5ff' : '#ff2442'}
                  stroke="#fff"
                  strokeWidth={h.isPlayer ? 22 : 14}
                />
              ) : null
            )}

            {/* Camera Viewport Box */}
            <rect
              x={hud.minimap.camX}
              y={hud.minimap.camY}
              width={hud.minimap.viewW}
              height={hud.minimap.viewH}
              fill="none"
              stroke="#ffffff"
              strokeWidth={24}
              opacity={0.85}
            />
          </svg>
        </div>
      )}

      {/* 5. BOTTOM-CENTER AUTHENTIC LoL CHAMPION HUD (Desktop) */}
      {p && !touchMode && (
        <div className="moba-bottom-hud">
          {/* Champion Portrait + Stats */}
          <div className="moba-champ-box">
            <div style={{ position: 'relative' }}>
              <img
                src={ASSETS_MANIFEST.portraits[heroId]}
                alt={kit.name}
                style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${kit.accent}` }}
              />
              <span className="moba-lv-badge">{p.lv}</span>
            </div>
            <div style={{ fontSize: 10.5, fontFamily: 'ui-monospace, monospace', display: 'flex', flexDirection: 'column', gap: 2, whiteSpace: 'nowrap' }}>
              <strong style={{ color: kit.accent, fontSize: 12 }}>{kit.name}</strong>
              <span>⚔️ 攻击 {p.atk}</span>
              <span>👟 移速 {p.speed}</span>
            </div>
          </div>

          {/* Center Q/W/E/R + Summoner Spells + HP/MP Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 360 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 7, justifyContent: 'center' }}>
              {kit.skills.map((sk) => {
                const lv = p.skillLevels[sk.slot];
                const cd = p.skillCds[sk.slot];
                const canUp = p.skillPoints > 0 && (sk.slot < 3 || p.lv >= 4) && lv < (sk.slot === 3 ? 3 : 5);
                const iconUrl = ASSETS_MANIFEST.skillIcons[sk.iconKey as keyof typeof ASSETS_MANIFEST.skillIcons];
                return (
                  <div key={sk.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    {canUp && (
                      <button
                        className="moba-skill-up-btn"
                        onClick={() => engineRef.current?.upgradePlayerSkill(sk.slot)}
                        title={`升级 [${sk.key}] ${sk.name}`}
                      >
                        +
                      </button>
                    )}
                    <button
                      className={`skill-slot-btn ${lv === 0 ? 'locked' : ''}`}
                      style={{ borderColor: sk.isUlt ? '#ffd43b' : kit.accent, opacity: lv === 0 ? 0.45 : 1 }}
                      onClick={() => engineRef.current?.triggerSkill(sk.slot)}
                      title={`[${sk.key}] ${sk.name} (MP ${sk.mp})：${sk.desc}`}
                    >
                      <img src={iconUrl} alt={sk.name} />
                      <span className="skill-key-tag">{sk.key}</span>
                      {cd > 0 && <div className="skill-cd-mask">{cd.toFixed(1)}</div>}
                    </button>
                    <div className="moba-skill-pips">
                      {Array.from({ length: sk.slot === 3 ? 3 : 5 }).map((_, i) => (
                        <span key={i} className={i < lv ? 'on' : ''} />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Summoner Spells [D] Flash, [F] Ignite, [B] Recall */}
              <div style={{ display: 'flex', gap: 5, marginLeft: 6, paddingBottom: 8 }}>
                <button
                  className="skill-slot-btn"
                  style={{ width: 40, height: 40, borderColor: '#ffd43b' }}
                  onClick={() => engineRef.current?.triggerFlash()}
                  title="[D] 召唤师技能 · 闪现 FLASH (CD 18s)"
                >
                  <span style={{ fontSize: 17 }}>⚡</span>
                  <span className="skill-key-tag">D</span>
                  {p.flashCd > 0 && <div className="skill-cd-mask" style={{ fontSize: 11 }}>{Math.ceil(p.flashCd)}</div>}
                </button>
                <button
                  className="skill-slot-btn"
                  style={{ width: 40, height: 40, borderColor: '#ff6b35' }}
                  onClick={() => engineRef.current?.triggerIgnite()}
                  title="[F] 召唤师技能 · 引燃 IGNITE (CD 16s)"
                >
                  <span style={{ fontSize: 17 }}>🔥</span>
                  <span className="skill-key-tag">F</span>
                  {p.igniteCd > 0 && <div className="skill-cd-mask" style={{ fontSize: 11 }}>{Math.ceil(p.igniteCd)}</div>}
                </button>
                <button
                  className="skill-slot-btn"
                  style={{ width: 40, height: 40, borderColor: '#38bdf8' }}
                  onClick={() => engineRef.current?.triggerRecall()}
                  title="[B] 回城 RECALL（回泉水秒回状态）"
                >
                  <span style={{ fontSize: 17 }}>🌀</span>
                  <span className="skill-key-tag">B</span>
                </button>
              </div>
            </div>

            {/* Classic LoL Wide HP & MP Bars */}
            <div className="moba-bars-col">
              <div className="moba-bar-track hp">
                <div className="moba-bar-fill hp" style={{ width: `${(p.hp / Math.max(1, p.maxHp)) * 100}%` }} />
                <span>{p.hp} / {p.maxHp}{p.shield > 0 ? ` (+🛡${p.shield})` : ''}</span>
              </div>
              <div className="moba-bar-track mp">
                <div className="moba-bar-fill mp" style={{ width: `${(p.mp / Math.max(1, p.maxMp)) * 100}%` }} />
                <span>{p.mp} / {p.maxMp}</span>
              </div>
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center', fontFamily: 'ui-monospace, monospace' }}>
              右键移动/锁定平A · WASD也可走位 · Q/W/E/R 技能 · D闪现 · F引燃 · B回城 · P装备商店
            </div>
          </div>

          {/* 6-Slot LoL Items + Gold Shop Button */}
          <div className="moba-items-box">
            <div className="moba-item-grid">
              {Array.from({ length: 6 }).map((_, idx) => {
                const it = p.items[idx];
                return (
                  <div
                    key={idx}
                    className="moba-item-slot"
                    style={{ borderColor: it ? it.color : undefined }}
                    title={it ? `${it.name}：${it.desc}` : '空装备槽（按 P 打开商店购买）'}
                  >
                    {it ? <img src={it.iconUrl} alt={it.name} className="moba-item-img" draggable={false} /> : null}
                  </div>
                );
              })}
            </div>
            <button className="moba-gold-btn" onClick={() => setShopOpen((v) => !v)}>
              🪙 {p.gold} G · 商店 [P]
            </button>
          </div>
        </div>
      )}

      {/* 6. MOBILE MOBA TOUCH CONTROLS (Wild Rift / 王者荣耀 Layout!) */}
      {p && touchMode && (
        <div className="touch-controls-layer">
          <div
            className="touch-left-zone"
            style={{ transform: `scale(${touchSettings.scale})`, transformOrigin: 'bottom left', opacity: touchSettings.opacity }}
          >
            <div className="touch-pot-row">
              <button className="touch-mini-btn" onPointerDown={(e) => { e.preventDefault(); engineRef.current?.triggerRecall(); }}>🌀</button>
              <button className="touch-mini-btn" onPointerDown={(e) => { e.preventDefault(); setShopOpen(true); }}>🛒</button>
              {p.skillPoints > 0 && (
                <button
                  className="touch-mini-btn"
                  style={{ borderColor: '#ffd43b', color: '#ffd43b', fontSize: 11, fontWeight: 900 }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    const nextSlot: (0 | 1 | 2 | 3) = p.lv >= 4 && p.skillLevels[3] === 0 ? 3 : ([0, 1, 2] as const).find((s) => p.skillLevels[s] < 5) ?? 0;
                    engineRef.current?.upgradePlayerSkill(nextSlot);
                  }}
                >
                  +SP
                </button>
              )}
            </div>
            <div
              ref={stickRef}
              className={`touch-stick-base ${knob.active ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                if (stickPidRef.current !== null) return;
                stickPidRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.pointerId !== stickPidRef.current) return;
                e.preventDefault();
                updateStick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (e.pointerId !== stickPidRef.current) return;
                stickPidRef.current = null;
                setKnob({ x: 0, y: 0, active: false });
                engineRef.current?.setTouchMove(0, 0);
              }}
            >
              <div className="touch-stick-cross" />
              <div className="touch-stick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
            </div>
          </div>

          <div
            className="touch-right-zone"
            style={{ transform: `scale(${touchSettings.scale})`, transformOrigin: 'bottom right', opacity: touchSettings.opacity }}
          >
            <div className="touch-skill-arc">
              {kit.skills.map((sk) => {
                const cd = p.skillCds[sk.slot];
                const iconUrl = ASSETS_MANIFEST.skillIcons[sk.iconKey as keyof typeof ASSETS_MANIFEST.skillIcons];
                return (
                  <button
                    key={sk.key}
                    className={`touch-skill-btn ${sk.isUlt ? 'ult' : ''}`}
                    style={{ borderColor: sk.isUlt ? '#ffd43b' : kit.accent, opacity: p.skillLevels[sk.slot] === 0 ? 0.5 : 1 }}
                    onPointerDown={(e) => { e.preventDefault(); engineRef.current?.triggerSkill(sk.slot); }}
                  >
                    <img src={iconUrl} alt={sk.name} draggable={false} />
                    <span className="skill-key-tag">{sk.key}</span>
                    {cd > 0 && <div className="skill-cd-mask">{cd.toFixed(1)}</div>}
                  </button>
                );
              })}
            </div>
            <div className="touch-combat-cluster">
              <button className="touch-act-btn" style={{ borderColor: '#ffd43b', color: '#ffd43b' }} onPointerDown={(e) => { e.preventDefault(); engineRef.current?.triggerFlash(); }}>
                <span>⚡</span><small>闪现</small>
                {p.flashCd > 0 && <div className="skill-cd-mask">{Math.ceil(p.flashCd)}</div>}
              </button>
              <button className="touch-act-btn" style={{ borderColor: '#ff6b35', color: '#ff6b35' }} onPointerDown={(e) => { e.preventDefault(); engineRef.current?.triggerIgnite(); }}>
                <span>🔥</span><small>引燃</small>
                {p.igniteCd > 0 && <div className="skill-cd-mask">{Math.ceil(p.igniteCd)}</div>}
              </button>
              <button className="touch-act-btn" style={{ borderColor: '#38bdf8', color: '#38bdf8' }} onPointerDown={(e) => { e.preventDefault(); engineRef.current?.triggerAttackStructure(); }}>
                <span>🏰</span><small>推塔</small>
              </button>
              <button
                className="touch-atk-btn"
                style={{ borderColor: kit.accent }}
                onPointerDown={(e) => { e.preventDefault(); engineRef.current?.setTouchHoldAttack(true); }}
                onPointerUp={() => engineRef.current?.setTouchHoldAttack(false)}
                onPointerCancel={() => engineRef.current?.setTouchHoldAttack(false)}
              >
                <span style={{ fontSize: 22 }}>⚔️</span>
                <span style={{ fontSize: 11, fontWeight: 900 }}>普攻</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. IN-MATCH LoL ITEM SHOP MODAL [P] */}
      {shopOpen && p && (
        <div className="modal-backdrop" onClick={() => setShopOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900, color: '#ffd43b' }}>🛒 蚀界峡谷装备商店 // RIFT SHOP</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                  当前持有金币：<strong style={{ color: '#ffd43b' }}>🪙 {p.gold} G</strong> · 已装备 {p.items.length} / 6 件
                </div>
              </div>
              <button className="btn-ghost" onClick={() => setShopOpen(false)}>关闭 [Esc]</button>
            </div>

            {shopMsg && (
              <div style={{ padding: '7px 12px', borderRadius: 8, background: 'rgba(16,42,36,0.75)', border: '1px solid #5cff9d', fontSize: 12, fontWeight: 800 }}>
                {shopMsg}
              </div>
            )}

            <div className="moba-shop-grid">
              {MOBA_SHOP_ITEMS.map((item) => {
                const canBuy = p.gold >= item.cost && p.items.length < 6;
                return (
                  <div key={item.id} className="moba-shop-card" style={{ borderColor: canBuy ? item.color : 'rgba(255,255,255,0.12)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div className="moba-shop-icon-wrap" style={{ borderColor: item.color }}>
                        <img src={item.iconUrl} alt={item.name} className="moba-shop-icon-img" draggable={false} />
                      </div>
                      <span style={{ fontSize: 13.5, fontWeight: 900, color: '#ffd43b' }}>🪙 {item.cost}G</span>
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 900, color: item.color }}>{item.name}</div>
                    <div style={{ fontSize: 10, fontFamily: 'ui-monospace, monospace', color: 'var(--text-dim)' }}>{item.en}</div>
                    <div style={{ fontSize: 11.5, color: '#e2e8f0', lineHeight: 1.4 }}>{item.desc}</div>
                    <button
                      className="btn-gold"
                      style={{ width: '100%', marginTop: 'auto', padding: '6px 10px', fontSize: 12 }}
                      disabled={!canBuy}
                      onClick={() => {
                        const res = engineRef.current?.buyItem(item.id);
                        if (res) setShopMsg(res.msg);
                      }}
                    >
                      立即购买
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 8. VICTORY / DEFEAT COMMERCIAL SETTLEMENT MODAL */}
      {summary && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: '0.14em', color: summary.data.won ? '#00e5ff' : '#ff3858' }}>
                {summary.data.won ? '🏆 VICTORY · 峡谷胜利' : '💀 DEFEAT · 基地沦陷'}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-dim)', marginTop: 4 }}>
                对局时长 {fmtClock(summary.data.durationSec)} · 蓝方 {summary.data.blueKills} VS {summary.data.redKills} 红方 · 综合评分 {summary.data.mvpScore}
              </div>
            </div>

            <div className="stat-grid-mini">
              <div className="stat-mini">
                <div className="stat-mini-k">K / D / A</div>
                <div className="stat-mini-v" style={{ color: '#00e5ff' }}>
                  {summary.data.kills} / {summary.data.deaths} / {summary.data.assists}
                </div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">补刀 CS / 推塔</div>
                <div className="stat-mini-v" style={{ color: '#ffd43b' }}>
                  {summary.data.cs} / {summary.data.turretsDestroyed}
                </div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">城镇战利品</div>
                <div className="stat-mini-v" style={{ color: '#5cff9d' }}>
                  +{(summary.data.won ? 680 : 280) + summary.data.kills * 45}G
                </div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-k">装备奖励</div>
                <div className="stat-mini-v" style={{ color: RARITY_META[summary.rewardGear.rarity].color, fontSize: 12 }}>
                  [{RARITY_META[summary.rewardGear.rarity].label}] {summary.rewardGear.name}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="btn-ghost" onClick={() => handleSettle(true)}>🔄 再开一局 4v4 峡谷</button>
              <button className="btn-primary" onClick={() => handleSettle(false)}>🏰 领取全部奖励返回城镇</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
