import React, { useRef, useState } from 'react';
import { ArrowUpCircle, Play, Sparkles, Square } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HeroId } from '../data/gameData';
import { DojoPreviewCanvas, DojoStageHandle } from '../engine/DojoPreviewCanvas';

interface SkillsDojoPanelProps {
  heroId: HeroId;
  sp: number;
  gold: number;
  skillLevels: [number, number, number, number];
  weaponEnhance: number;
  audioEnabled: boolean;
  onUpgradeSkill: (slot: 0 | 1 | 2 | 3) => void;
}

export const SkillsDojoPanel: React.FC<SkillsDojoPanelProps> = ({
  heroId,
  sp,
  gold,
  skillLevels,
  weaponEnhance,
  audioEnabled,
  onUpgradeSkill,
}) => {
  const dojoRef = useRef<DojoStageHandle | null>(null);
  const [activeSlot, setActiveSlot] = useState<number>(-1);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const kit = HERO_KITS[heroId];

  const toggleAuto = () => {
    const next = !autoPlaying;
    setAutoPlaying(next);
    dojoRef.current?.setAutoDemo(next);
  };

  const castDemo = (slot: number) => {
    if (autoPlaying) {
      setAutoPlaying(false);
      dojoRef.current?.setAutoDemo(false);
    }
    setActiveSlot(slot);
    dojoRef.current?.triggerSkill(slot);
  };

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <Sparkles size={18} color="var(--accent)" />
            技能加点树 &amp; WebGL2 实时演武馆 // SKILLS &amp; DOJO
          </div>
          <div className="panel-sub">
            升级技能将永久提高实战伤害倍率 (+18%/级) 并缩短冷却 (-5%/级) · 点击任意技能卡片即刻在上方演武场试招！
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="res-pill" style={{ borderColor: 'rgba(92,255,157,0.4)', color: '#5cff9d' }}>
            可用技能点 SP：{sp}
          </span>
          <button className="btn-ghost" onClick={() => castDemo(-1)}>
            ⚔️ 普攻+浮空上挑
          </button>
          <button className={`btn-ghost ${autoPlaying ? 'active' : ''}`} onClick={toggleAuto}>
            {autoPlaying ? <Square size={13} /> : <Play size={13} />}
            {autoPlaying ? '停止连招演示' : '自动全技能演示'}
          </button>
        </div>
      </div>

      {/* Live PixiJS WebGL2 2.5D Dojo Stage */}
      <div className="dojo-box">
        <DojoPreviewCanvas
          ref={dojoRef}
          heroId={heroId}
          mode="dojo"
          weaponEnhance={weaponEnhance}
          audioEnabled={audioEnabled}
          onSkillActive={setActiveSlot}
        />
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 12,
            padding: '4px 10px',
            borderRadius: 6,
            background: 'rgba(6,5,14,0.82)',
            border: '1px solid rgba(255,255,255,0.14)',
            fontSize: 11,
            fontWeight: 800,
            color: 'var(--accent)',
            pointerEvents: 'none',
          }}
        >
          WebGL2 20帧实时演武场 · {kit.name}（点击下方技能试招）
        </div>
      </div>

      {/* 4 Skill Upgrade + Demo Cards */}
      <div className="skill-cards-grid">
        {kit.skills.map((sk) => {
          const lv = skillLevels[sk.slot];
          const dmgBonusPct = (lv - 1) * 18;
          const effCd = (sk.cd * Math.max(0.75, 1 - (lv - 1) * 0.05)).toFixed(1);
          const upGold = 120 * lv;
          const canUp = sp >= 1 && lv < 5 && gold >= upGold;
          const iconUrl = ASSETS_MANIFEST.skillIcons[sk.iconKey as keyof typeof ASSETS_MANIFEST.skillIcons];

          return (
            <div
              key={sk.id}
              className={`skill-card ${activeSlot === sk.slot ? 'active' : ''}`}
              onClick={() => castDemo(sk.slot)}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ position: 'relative', width: 58, height: 58, borderRadius: 10, overflow: 'hidden', border: `1.5px solid ${kit.accent}`, flexShrink: 0 }}>
                  <img src={iconUrl} alt={sk.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <span className="skill-key-tag" style={{ fontSize: 11 }}>{sk.key}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 14.5, fontWeight: 900, color: sk.isUlt ? '#ffd43b' : '#fff' }}>
                      [{sk.key}] {sk.name}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 900, color: '#5cff9d', fontFamily: 'ui-monospace, monospace' }}>
                      Lv.{lv} / 5
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                    {sk.tags.map((tg) => (
                      <span
                        key={tg}
                        style={{
                          fontSize: 10,
                          padding: '1px 6px',
                          borderRadius: 4,
                          background: 'rgba(255,255,255,0.08)',
                          color: kit.accent,
                        }}
                      >
                        {tg}
                      </span>
                    ))}
                    <span style={{ fontSize: 10.5, color: 'var(--text-dim)', marginLeft: 'auto' }}>
                      CD {effCd}s · {sk.isUlt ? '觉醒100%' : `MP ${sk.mp}`}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 12, color: 'rgba(225,220,240,0.85)', lineHeight: 1.55 }}>{sk.desc}</div>
              <div style={{ fontSize: 11, color: '#ffd43b' }}>
                💡 {sk.comboTip}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: '#5cff9d' }}>
                  倍率 {sk.multText} {dmgBonusPct > 0 ? `(+${dmgBonusPct}% 技能强化)` : ''}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn-ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      castDemo(sk.slot);
                    }}
                  >
                    ▶ 试招
                  </button>
                  <button
                    className="btn-primary"
                    style={{ padding: '6px 11px', fontSize: 11.5 }}
                    disabled={!canUp}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpgradeSkill(sk.slot);
                    }}
                  >
                    <ArrowUpCircle size={13} />
                    {lv >= 5 ? 'MAX' : `升级 (1 SP · ${upGold}G)`}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};
