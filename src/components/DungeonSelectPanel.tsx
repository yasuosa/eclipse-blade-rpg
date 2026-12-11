import React from 'react';
import { Flame, ShieldAlert, Swords, Trophy } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { DIFFICULTIES, DifficultyId, DUNGEONS, DungeonId } from '../data/gameData';

interface DungeonSelectPanelProps {
  selectedDungeon: DungeonId;
  selectedDiff: DifficultyId;
  onSelectDungeon: (id: DungeonId) => void;
  onSelectDiff: (id: DifficultyId) => void;
  onLaunch: () => void;
  gearScore: number;
  grades: Partial<Record<DungeonId, string>>;
  potHp: number;
  potMp: number;
  onBuyPotion: (kind: 'hp' | 'mp') => void;
  gold: number;
}

export const DungeonSelectPanel: React.FC<DungeonSelectPanelProps> = ({
  selectedDungeon,
  selectedDiff,
  onSelectDungeon,
  onSelectDiff,
  onLaunch,
  gearScore,
  grades,
  potHp,
  potMp,
  onBuyPotion,
  gold,
}) => {
  const curDungeon = DUNGEONS.find((d) => d.id === selectedDungeon) || DUNGEONS[0];
  const curDiff = DIFFICULTIES[selectedDiff];
  const reqGs = Math.round(curDungeon.recGs * curDiff.hpMul);
  const underGeared = gearScore < reqGs;

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <Swords size={18} color="var(--accent)" />
            地下城远征选图 // DUNGEON MISSIONS
          </div>
          <div className="panel-sub">
            2.5D 八向自由走位 · 多房间分支小地图 · 实时掉落可穿戴史诗装备与强化晶石
          </div>
        </div>
        <button className="btn-primary" onClick={onLaunch}>
          <Flame size={16} />
          出征【{curDungeon.name.split('·')[0].trim()}】
        </button>
      </div>

      {/* Difficulty Selector */}
      <div className="diff-row">
        {(['normal', 'hard', 'king'] as DifficultyId[]).map((id) => {
          const d = DIFFICULTIES[id];
          const active = selectedDiff === id;
          return (
            <button
              key={id}
              className={`diff-btn ${active ? 'active' : ''}`}
              style={{ borderColor: active ? d.color : undefined }}
              onClick={() => onSelectDiff(id)}
            >
              <div style={{ fontSize: 13, fontWeight: 900, color: d.color }}>{d.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 3 }}>
                敌强 ×{d.hpMul.toFixed(1)} · 史诗爆率 {Math.round(d.epicRate * 100)}% · 赏金 ×{d.rewardMul.toFixed(1)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Dungeon Mission Grid */}
      <div className="dungeon-list">
        {DUNGEONS.map((dg) => {
          const bgKey = String(dg.themes[0]) as keyof typeof ASSETS_MANIFEST.stageBgs;
          const bgUrl = ASSETS_MANIFEST.stageBgs[bgKey] || ASSETS_MANIFEST.stageBgs['1'];
          const sel = dg.id === selectedDungeon;
          const bestGrade = grades[dg.id];
          const rec = Math.round(dg.recGs * curDiff.hpMul);

          return (
            <button
              key={dg.id}
              className={`dungeon-card ${sel ? 'selected' : ''}`}
              onClick={() => onSelectDungeon(dg.id)}
            >
              <div className="dungeon-card-banner" style={{ backgroundImage: `url(${bgUrl})` }}>
                {bestGrade && <span className="dungeon-grade-tag">{bestGrade}</span>}
                <span
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: 8,
                    zIndex: 2,
                    fontSize: 10.5,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: 'rgba(6,5,14,0.84)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: 'var(--accent)',
                  }}
                >
                  {dg.badge}
                </span>
              </div>
              <div style={{ padding: '11px 13px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 14, fontWeight: 900 }}>{dg.name}</div>
                  <span style={{ fontSize: 11, fontFamily: 'ui-monospace, monospace', color: gearScore >= rec ? '#5cff9d' : '#ff922b' }}>
                    推荐战力 {rec}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-dim)', lineHeight: 1.5 }}>{dg.desc}</div>
                <div style={{ fontSize: 11, color: '#ffd43b', marginTop: 2 }}>{dg.dropHint}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pre-Battle Supply & Readiness Strip */}
      <div className="box-panel" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {underGeared ? (
            <ShieldAlert size={20} color="#ff922b" />
          ) : (
            <Trophy size={20} color="#5cff9d" />
          )}
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800 }}>
              {underGeared
                ? `当前战力 ${gearScore} 低于推荐 ${reqGs} — 建议先去「装备锻造」强化武器或加点技能！`
                : `战力达标（${gearScore} / 推荐 ${reqGs}）— 已做好深渊出征准备！`}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
              行囊药水：❤️ 生命圣药 ×{potHp}（[1]快捷键） · 💧 魔力灵药 ×{potMp}（[2]快捷键）
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-ghost" disabled={gold < 60} onClick={() => onBuyPotion('hp')}>
            +2 ❤️ 生命药 (60G)
          </button>
          <button className="btn-ghost" disabled={gold < 60} onClick={() => onBuyPotion('mp')}>
            +2 💧 魔力药 (60G)
          </button>
        </div>
      </div>
    </>
  );
};
