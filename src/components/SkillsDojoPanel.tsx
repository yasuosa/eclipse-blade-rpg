import React, { useRef, useState } from 'react';
import { ArrowUpCircle, CheckCircle2, Crown, GitBranch, Lock, Play, RotateCcw, Sparkles, Square } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HeroId } from '../data/gameData';
import {
  findJobSpec,
  JOB_CATALOG,
  JobBranchId,
  SKILL_TREE_NODES,
  TreeNodeId,
} from '../data/storyData';
import { DojoPreviewCanvas, DojoStageHandle } from '../engine/DojoPreviewCanvas';
import { HeroProgression } from '../state/useGameStore';

interface SkillsDojoPanelProps {
  heroId: HeroId;
  heroProg: HeroProgression;
  gold: number;
  shards: number;
  weaponEnhance: number;
  audioEnabled: boolean;
  onUpgradeSkill: (slot: 0 | 1 | 2 | 3) => void;
  onUpgradeTreeNode: (nodeId: TreeNodeId) => { ok: boolean; message: string };
  onResetTree: () => number;
  onAdvanceJob: (jobId: JobBranchId) => { ok: boolean; message: string };
  onAwakenSecond: () => { ok: boolean; message: string };
}

type SubView = 'tree' | 'job' | 'dojo';

// Node center percentages aligned to 3-column grid (16.7%, 50%, 83.3%) for pixel-accurate SVG edges
const NODE_POS: Record<TreeNodeId, { x: number; y: number }> = {
  sword_mastery: { x: 16.7, y: 14 },
  vital_body: { x: 83.3, y: 14 },
  crit_edge: { x: 16.7, y: 40 },
  stagger_break: { x: 50, y: 40 },
  swift_flow: { x: 83.3, y: 40 },
  job_wrath: { x: 16.7, y: 66 },
  job_chrono: { x: 83.3, y: 66 },
  neo_transcend: { x: 50, y: 90 },
};

export const SkillsDojoPanel: React.FC<SkillsDojoPanelProps> = ({
  heroId,
  heroProg,
  gold,
  shards,
  weaponEnhance,
  audioEnabled,
  onUpgradeSkill,
  onUpgradeTreeNode,
  onResetTree,
  onAdvanceJob,
  onAwakenSecond,
}) => {
  const dojoRef = useRef<DojoStageHandle | null>(null);
  const [subView, setSubView] = useState<SubView>('tree');
  const [activeSlot, setActiveSlot] = useState<number>(-1);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const kit = HERO_KITS[heroId];
  const jobs = JOB_CATALOG[heroId];
  const activeJob = findJobSpec(heroProg.jobId);
  const tree = heroProg.skillTree || {};
  const spentTreeSp = Object.values(tree).reduce((a, b) => a + (b || 0), 0);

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
            天赋技能树 · 职业转职觉醒 &amp; 演武馆 // SKILL TREE &amp; CLASS
          </div>
          <div className="panel-sub">
            当前英雄【{kit.name} Lv.{heroProg.lv}】· {activeJob ? (heroProg.awakened2 ? `👑 ${activeJob.awaken2Name}` : activeJob.badge) : '未转职（Lv.3 解锁双分支一转 · Lv.8 解锁二次觉醒）'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="res-pill" style={{ borderColor: 'rgba(92,255,157,0.45)', color: '#5cff9d' }}>
            可用技能点 SP：{heroProg.sp}
          </span>
        </div>
      </div>

      {/* 3-Tab Sub-Switcher */}
      <div className="subtab-row">
        <button className={`subtab-btn ${subView === 'tree' ? 'active' : ''}`} onClick={() => setSubView('tree')}>
          <GitBranch size={14} /> 🌳 天赋技能树 ({spentTreeSp}/17)
        </button>
        <button className={`subtab-btn ${subView === 'job' ? 'active' : ''}`} onClick={() => setSubView('job')}>
          <Crown size={14} /> 👑 职业转职 &amp; 二次觉醒
          {heroProg.lv >= 3 && !heroProg.jobId && <span className="pulse-dot" />}
          {heroProg.lv >= 8 && heroProg.jobId && !heroProg.awakened2 && <span className="pulse-dot" />}
        </button>
        <button className={`subtab-btn ${subView === 'dojo' ? 'active' : ''}`} onClick={() => setSubView('dojo')}>
          <Play size={14} /> ⚔️ 主动技能 &amp; WebGL2 演武场
        </button>
      </div>

      {feedback && (
        <div
          style={{
            padding: '9px 14px',
            borderRadius: 9,
            background: feedback.ok ? 'rgba(20, 62, 46, 0.56)' : 'rgba(72, 16, 28, 0.56)',
            border: `1px solid ${feedback.ok ? '#5cff9d' : '#ff3858'}`,
            fontSize: 12.5,
            fontWeight: 800,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* ==================== VIEW 1: 4-TIER VISUAL SKILL TREE ==================== */}
      {subView === 'tree' && (
        <div className="box-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 900 }}>
              四阶剑道天赋树（点击节点消耗 1 SP 点亮 · 全部效果实时生效于地下城战斗）
            </div>
            <button
              className="btn-ghost"
              disabled={spentTreeSp === 0}
              onClick={() => {
                const refunded = onResetTree();
                if (refunded > 0) setFeedback({ ok: true, text: `🔄 天赋树已免费重置，返还 ${refunded} 点 SP！` });
              }}
              style={{ fontSize: 11.5, padding: '5px 10px' }}
            >
              <RotateCcw size={13} /> 免费洗点返还 SP
            </button>
          </div>

          {/* Interactive SVG-Connected 4-Tier Tree */}
          <div className="skill-tree-stage">
            <svg className="skill-tree-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              {SKILL_TREE_NODES.flatMap((node) =>
                node.parents.map((pid) => {
                  const p1 = NODE_POS[pid];
                  const p2 = NODE_POS[node.id];
                  const parentActive = (tree[pid] || 0) >= 1;
                  const childActive = (tree[node.id] || 0) >= 1;
                  return (
                    <line
                      key={`${pid}_${node.id}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={childActive ? '#ffd43b' : parentActive ? '#00e5ff' : 'rgba(255,255,255,0.16)'}
                      strokeWidth={childActive ? 0.9 : parentActive ? 0.65 : 0.45}
                      strokeDasharray={parentActive ? undefined : '1.4 1.2'}
                    />
                  );
                })
              )}
            </svg>

            {/* Tier Rows */}
            {([1, 2, 3, 4] as const).map((tier) => {
              const tierLabel =
                tier === 1
                  ? 'T1 基础剑道 (Lv.1)'
                  : tier === 2
                  ? 'T2 进阶战技 (Lv.2)'
                  : tier === 3
                  ? 'T3 一转奥义 (Lv.3+转职)'
                  : 'T4 二次觉醒终极 (Lv.8+二觉)';
              const nodes = SKILL_TREE_NODES.filter((n) => n.tier === tier);
              return (
                <div key={tier} className="tree-tier-row">
                  <div className="tree-tier-label">{tierLabel}</div>
                  <div className="tree-nodes-flex">
                    {nodes.map((n) => {
                      const rank = tree[n.id] || 0;
                      const maxed = rank >= n.maxRank;
                      const parentOk = n.parents.length === 0 || n.parents.some((pid) => (tree[pid] || 0) >= 1);
                      const lvOk = heroProg.lv >= n.reqLv;
                      const jobOk = !n.reqJob || Boolean(heroProg.jobId);
                      const awkOk = !n.reqAwaken2 || Boolean(heroProg.awakened2);
                      const unlocked = parentOk && lvOk && jobOk && awkOk;
                      const canUpgrade = unlocked && !maxed && heroProg.sp >= 1;

                      return (
                        <button
                          key={n.id}
                          className={`tree-node-card ${maxed ? 'maxed' : rank > 0 ? 'invested' : unlocked ? 'available' : 'locked'}`}
                          style={{ gridColumn: n.col + 1 }}
                          onClick={() => {
                            const res = onUpgradeTreeNode(n.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <span style={{ fontSize: 19 }}>{n.icon}</span>
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 900,
                                fontFamily: 'ui-monospace, monospace',
                                color: maxed ? '#ffd43b' : rank > 0 ? '#5cff9d' : unlocked ? '#00e5ff' : '#64748b',
                              }}
                            >
                              {maxed ? 'MAX' : `${rank}/${n.maxRank}`}
                            </span>
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 900, color: unlocked || rank > 0 ? '#fff' : '#94a3b8' }}>
                            {n.name}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#00e5ff', fontWeight: 700 }}>{n.perRankLabel}</div>
                          <div style={{ fontSize: 10, color: 'var(--text-dim)', lineHeight: 1.35 }}>
                            {unlocked ? (canUpgrade ? '点击消耗 1 SP 升级' : maxed ? '已达巅峰' : 'SP 不足') : !lvOk ? `需 Lv.${n.reqLv}` : !jobOk ? '需完成一转' : !awkOk ? '需二次觉醒' : '需先点亮前置节点'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: CLASS ADVANCEMENT & SECONDARY AWAKENING ==================== */}
      {subView === 'job' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Progression Milestone Stepper */}
          <div className="job-stepper">
            <div className="job-step done">
              <span className="job-step-badge">Lv.1</span>
              <strong>见习斩影</strong>
              <small>{kit.name}</small>
            </div>
            <div className="job-step-arrow">━━▶</div>
            <div className={`job-step ${heroProg.jobId ? 'done' : heroProg.lv >= 3 ? 'ready' : ''}`}>
              <span className="job-step-badge">Lv.3</span>
              <strong>一转双流派转职</strong>
              <small>{activeJob ? activeJob.name : heroProg.lv >= 3 ? '可立即免费转职！' : `还差 ${3 - heroProg.lv} 级`}</small>
            </div>
            <div className="job-step-arrow">━━▶</div>
            <div className={`job-step ${heroProg.awakened2 ? 'done' : heroProg.lv >= 8 && heroProg.jobId ? 'ready' : ''}`}>
              <span className="job-step-badge">Lv.8</span>
              <strong>二次觉醒 · 真形态</strong>
              <small>{heroProg.awakened2 && activeJob ? activeJob.awaken2Name : heroProg.lv >= 8 ? '可开启二觉仪式！' : `还差 ${Math.max(0, 8 - heroProg.lv)} 级`}</small>
            </div>
          </div>

          {/* 2 Branching Job Cards */}
          <div className="job-branch-grid">
            {jobs.map((job) => {
              const isSelected = heroProg.jobId === job.id;
              const isSwitch = Boolean(heroProg.jobId && heroProg.jobId !== job.id);
              const canPick = heroProg.lv >= 3 && (!isSwitch || gold >= 300) && !isSelected;

              return (
                <div
                  key={job.id}
                  className={`job-card ${isSelected ? 'selected' : ''}`}
                  style={{ borderColor: isSelected ? job.color : undefined }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 900, color: job.color }}>{job.badge}</div>
                      <div style={{ fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: 'var(--text-dim)' }}>
                        {job.enName}
                      </div>
                    </div>
                    {isSelected && (
                      <span style={{ fontSize: 11.5, fontWeight: 900, color: '#5cff9d', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircle2 size={14} /> 当前职业
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 12, fontWeight: 800, color: '#ffd43b' }}>{job.tagline}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-dim)', lineHeight: 1.55 }}>{job.lore}</div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 10px', borderRadius: 8, background: 'rgba(0,0,0,0.4)' }}>
                    <div style={{ fontSize: 10.5, fontWeight: 900, color: '#94a3b8' }}>一转核心被动：</div>
                    {job.bonusesText.map((line) => (
                      <div key={line} style={{ fontSize: 11.5, fontWeight: 800, color: '#5cff9d' }}>
                        ✦ {line}
                      </div>
                    ))}
                  </div>

                  <div style={{ fontSize: 11, color: '#e9d5ff', lineHeight: 1.45, padding: '7px 10px', borderRadius: 8, background: 'rgba(88, 28, 135, 0.24)', border: '1px solid rgba(192,132,252,0.28)' }}>
                    👑 {job.awaken2BonusText}
                  </div>

                  <button
                    className={isSelected ? 'btn-ghost' : 'btn-primary'}
                    style={{ width: '100%', justifyContent: 'center', marginTop: 'auto' }}
                    disabled={!canPick}
                    onClick={() => {
                      const res = onAdvanceJob(job.id);
                      setFeedback({ ok: res.ok, text: res.message });
                    }}
                  >
                    {isSelected ? (
                      '已转职此流派'
                    ) : heroProg.lv < 3 ? (
                      <>
                        <Lock size={13} /> 需等级 Lv.3 解锁一转
                      </>
                    ) : isSwitch ? (
                      `切换流派转修【${job.name}】(300G)`
                    ) : (
                      `👑 免费一转：【${job.name}】(+2 SP)`
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Secondary Awakening Ceremony Card (Lv.8) */}
          <div className="box-panel" style={{ borderColor: heroProg.awakened2 ? '#ffd43b' : 'rgba(192,132,252,0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#ffd43b', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Crown size={17} />
                  二次觉醒仪式（Lv.8 终极突破）
                  {activeJob ? ` · 目标：【${activeJob.awaken2Name}】` : ''}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 3 }}>
                  突破蚀界共振极限：永久解锁全伤 +22%、专属二觉终极特性、+3 SP 与技能树 T4 终极节点「终焉蚀界解放」！
                </div>
              </div>
              {heroProg.awakened2 ? (
                <span className="res-pill" style={{ borderColor: '#ffd43b', color: '#ffd43b' }}>
                  👑 二次觉醒已完全解放
                </span>
              ) : (
                <button
                  className="btn-gold"
                  disabled={heroProg.lv < 8 || !heroProg.jobId || gold < 600 || shards < 20}
                  onClick={() => {
                    const res = onAwakenSecond();
                    setFeedback({ ok: res.ok, text: res.message });
                  }}
                >
                  <Crown size={15} />
                  {heroProg.lv < 8
                    ? `需 Lv.8（当前 Lv.${heroProg.lv}）`
                    : !heroProg.jobId
                    ? '请先完成一转'
                    : '开启二次觉醒 (600G + 20💎)'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== VIEW 3: ACTIVE SKILLS & LIVE WEBGL2 DOJO ==================== */}
      {subView === 'dojo' && (
        <>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button className="btn-ghost" onClick={() => castDemo(-1)}>
              ⚔️ 普攻+浮空上挑
            </button>
            <button className={`btn-ghost ${autoPlaying ? 'active' : ''}`} onClick={toggleAuto}>
              {autoPlaying ? <Square size={13} /> : <Play size={13} />}
              {autoPlaying ? '停止连招演示' : '自动全技能演示'}
            </button>
          </div>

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

          <div className="skill-cards-grid">
            {kit.skills.map((sk) => {
              const lv = heroProg.skillLevels[sk.slot];
              const dmgBonusPct = (lv - 1) * 18;
              const effCd = (sk.cd * Math.max(0.75, 1 - (lv - 1) * 0.05)).toFixed(1);
              const upGold = 120 * lv;
              const canUp = heroProg.sp >= 1 && lv < 5 && gold >= upGold;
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
                      <img src={iconUrl} alt={sk.name} style={{ width: 100 + '%', height: '100%', objectFit: 'cover' }} />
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
                  <div style={{ fontSize: 11, color: '#ffd43b' }}>💡 {sk.comboTip}</div>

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
      )}
    </>
  );
};
