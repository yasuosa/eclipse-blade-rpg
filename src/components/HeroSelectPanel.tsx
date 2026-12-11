import React from 'react';
import { CheckCircle2, Users } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HERO_ORDER, HeroId } from '../data/gameData';
import { findJobSpec } from '../data/storyData';
import { HeroProgression } from '../state/useGameStore';

interface HeroSelectPanelProps {
  activeHero: HeroId;
  heroesProg: Record<HeroId, HeroProgression>;
  onSelectHero: (id: HeroId) => void;
}

export const HeroSelectPanel: React.FC<HeroSelectPanelProps> = ({
  activeHero,
  heroesProg,
  onSelectHero,
}) => {
  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <Users size={18} color="var(--accent)" />
            英雄觉醒名录 // HERO ROSTER
          </div>
          <div className="panel-sub">
            全 4 名暗黑动漫剑士均已实装 20 帧高清精灵动画 + 4 专属技能与全屏觉醒演出（共享仓库装备）
          </div>
        </div>
      </div>

      <div className="hero-cards-grid">
        {HERO_ORDER.map((id) => {
          const k = HERO_KITS[id];
          const p = heroesProg[id];
          const isCur = id === activeHero;
          const portrait = ASSETS_MANIFEST.portraits[id];
          const jobSpec = findJobSpec(p.jobId);
          const treePts = Object.values(p.skillTree || {}).reduce((a, b) => a + (b || 0), 0);
          return (
            <button
              key={id}
              className={`hero-select-card ${isCur ? 'active' : ''}`}
              style={{ borderColor: isCur ? k.accent : undefined }}
              onClick={() => onSelectHero(id)}
            >
              <div style={{ width: 96, height: 122, borderRadius: 9, overflow: 'hidden', flexShrink: 0, border: `1.5px solid ${k.accent}` }}>
                <img src={portrait} alt={k.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 15, fontWeight: 900, color: k.accent }}>{k.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#ffd43b' }}>Lv.{p.lv}</span>
                </div>
                <div style={{ fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: jobSpec ? jobSpec.color : 'var(--text-dim)', fontWeight: jobSpec ? 800 : 400 }}>
                  {jobSpec ? (p.awakened2 ? `👑 ${jobSpec.awaken2Name}` : jobSpec.badge) : `${k.classTitle} · 待转职`}
                </div>
                <div style={{ fontSize: 11, color: '#e2ddf0' }}>武器：{k.weaponType}</div>
                <div style={{ fontSize: 11, color: 'var(--text-dim)', lineHeight: 1.45 }}>{k.passive}</div>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                  <span style={{ color: '#5cff9d' }}>SP {p.sp} · 天赋 {treePts}/17</span>
                  {isCur && (
                    <span style={{ color: k.accent, display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800 }}>
                      <CheckCircle2 size={13} /> 当前出战
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
};
