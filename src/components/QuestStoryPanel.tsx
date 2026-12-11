import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Gift, Lock, MessageSquare, ScrollText, Sparkles } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HeroId, RARITY_META } from '../data/gameData';
import { DialogueLine, QUEST_CATALOG, QuestSpec, WORLD_LORE_PROLOGUE } from '../data/storyData';
import { buildQuestContext, GameSave } from '../state/useGameStore';

interface QuestStoryPanelProps {
  save: GameSave;
  heroId: HeroId;
  onClaimQuest: (questId: string) => { ok: boolean; message: string };
  onJumpToTab: (tab: 'dungeons' | 'forge' | 'skills') => void;
}

const NPC_AVATAR_BADGE: Record<DialogueLine['avatar'], { icon: string; color: string }> = {
  seria: { icon: '🕊️', color: '#00e5ff' },
  kiri: { icon: '🔨', color: '#ffd43b' },
  gsd: { icon: '⚔️', color: '#c084fc' },
  hero: { icon: '⚡', color: '#ff3858' },
};

export const QuestStoryPanel: React.FC<QuestStoryPanelProps> = ({
  save,
  heroId,
  onClaimQuest,
  onJumpToTab,
}) => {
  const [storyModal, setStoryModal] = useState<{ quest: QuestSpec; step: number } | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const kit = HERO_KITS[heroId];

  const ctx = buildQuestContext(save, heroId);
  const claimedSet = new Set(save.records.claimedQuests || []);
  const mainQuests = QUEST_CATALOG.filter((q) => q.category === 'main');
  const bountyQuests = QUEST_CATALOG.filter((q) => q.category === 'bounty');
  const mainDoneCount = mainQuests.filter((q) => claimedSet.has(q.id)).length;

  const handleClaim = (q: QuestSpec) => {
    const res = onClaimQuest(q.id);
    setToast({ ok: res.ok, text: res.message });
    if (res.ok && q.category === 'main') {
      setStoryModal({ quest: q, step: 0 });
    }
  };

  const renderQuestCard = (q: QuestSpec) => {
    const claimed = claimedSet.has(q.id);
    const locked = Boolean(q.prereqQuestId && !claimedSet.has(q.prereqQuestId));
    const prog = q.getProgress(ctx);
    const ready = !claimed && !locked && prog.cur >= prog.target;
    const pct = Math.min(100, Math.round((prog.cur / Math.max(1, prog.target)) * 100));

    return (
      <div
        key={q.id}
        className={`quest-card ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''} ${locked ? 'locked' : ''}`}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span className="quest-tag" style={{ color: q.category === 'main' ? '#ffd43b' : '#00e5ff' }}>
                {q.chapterTag}
              </span>
              <span style={{ fontSize: 14, fontWeight: 900, color: claimed ? '#94a3b8' : '#f8fafc' }}>
                {q.title}
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 3 }}>
              发布人：<strong style={{ color: '#cbd5e1' }}>{q.npcName}</strong>（{q.npcRole}）
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
            <button
              className="btn-ghost"
              style={{ padding: '4px 9px', fontSize: 11 }}
              onClick={() => setStoryModal({ quest: q, step: 0 })}
              title="播放本章节剧情对话"
            >
              <MessageSquare size={12} /> 剧情
            </button>
            {claimed ? (
              <span className="quest-status-pill done">
                <CheckCircle2 size={12} /> 已完成
              </span>
            ) : locked ? (
              <span className="quest-status-pill lock">
                <Lock size={12} /> 未解锁
              </span>
            ) : ready ? (
              <button className="btn-gold" style={{ padding: '5px 12px', fontSize: 11.5 }} onClick={() => handleClaim(q)}>
                <Gift size={13} /> 领取奖励
              </button>
            ) : (
              <button
                className="btn-ghost"
                style={{ padding: '5px 10px', fontSize: 11, borderColor: 'rgba(0,229,255,0.4)', color: 'var(--accent)' }}
                onClick={() => {
                  if (q.id === 'main_ch1' || q.id === 'bounty_forge10') onJumpToTab('forge');
                  else if (q.id === 'main_ch2') onJumpToTab('skills');
                  else onJumpToTab('dungeons');
                }}
              >
                前往执行 →
              </button>
            )}
          </div>
        </div>

        <div style={{ fontSize: 12, color: 'rgba(226,232,240,0.84)', lineHeight: 1.5 }}>{q.summary}</div>

        {/* Objective & Progress Bar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
            <span style={{ color: ready ? '#5cff9d' : '#e2e8f0', fontWeight: 700 }}>🎯 {q.objectiveText}</span>
            <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 900, color: ready ? '#5cff9d' : '#ffd43b' }}>
              {prog.cur} / {prog.target}
            </span>
          </div>
          <div className="quest-prog-track">
            <div
              className="quest-prog-fill"
              style={{
                width: `${claimed ? 100 : pct}%`,
                background: claimed ? '#475569' : ready ? '#5cff9d' : 'linear-gradient(90deg, var(--accent), #ffd43b)',
              }}
            />
          </div>
        </div>

        {/* Reward Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
          <span className="quest-rew-pill">🪙 +{q.rewardGold}G</span>
          <span className="quest-rew-pill">💎 +{q.rewardShards}</span>
          <span className="quest-rew-pill" style={{ color: '#5cff9d' }}>⭐ +{q.rewardExp} EXP</span>
          {q.rewardSp && <span className="quest-rew-pill" style={{ color: '#00e5ff' }}>✨ +{q.rewardSp} SP</span>}
          {q.rewardGearRarity && (
            <span
              className="quest-rew-pill"
              style={{
                color: RARITY_META[q.rewardGearRarity].color,
                borderColor: RARITY_META[q.rewardGearRarity].color,
              }}
            >
              🎁 保底[{RARITY_META[q.rewardGearRarity].label}]装备
            </span>
          )}
          {q.rewardTitle && <span className="quest-rew-pill" style={{ color: '#ffd43b' }}>👑 称号：{q.rewardTitle}</span>}
        </div>
      </div>
    );
  };

  const curLine = storyModal ? storyModal.quest.dialogue[storyModal.step] : null;

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <ScrollText size={18} color="#ffd43b" />
            主线剧本 &amp; 深渊悬赏任务 // STORY &amp; QUESTS
          </div>
          <div className="panel-sub">
            跟随主线剧情讨伐三重深渊领主、完成 Lv.3 一转与 Lv.8 二次觉醒，赢取海量升级经验、SP 技能点与史诗毕业神装！
          </div>
        </div>
        <span className="res-pill" style={{ borderColor: 'rgba(255,212,59,0.45)', color: '#ffd43b' }}>
          <BookOpen size={14} /> 主线进度 {mainDoneCount} / {mainQuests.length}
        </span>
      </div>

      {/* World Lore Banner */}
      <div className="lore-banner">
        <div style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: '0.16em', color: 'var(--accent)', marginBottom: 4 }}>
          CHRONICLE // 《零号日蚀 · 苍穹裂隙》世界观序言
        </div>
        <div style={{ fontSize: 12.2, lineHeight: 1.65, color: 'rgba(236, 232, 248, 0.9)' }}>
          {WORLD_LORE_PROLOGUE}
        </div>
      </div>

      {toast && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 9,
            background: toast.ok ? 'rgba(20, 62, 46, 0.58)' : 'rgba(72, 16, 28, 0.58)',
            border: `1px solid ${toast.ok ? '#5cff9d' : '#ff3858'}`,
            fontSize: 12.5,
            fontWeight: 800,
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Main Story Chapters */}
      <div className="box-panel">
        <div style={{ fontSize: 13.5, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 7, color: '#ffd43b' }}>
          <Sparkles size={15} /> 主线史诗剧本（按章节推进 · 含剧情对话演出与高额升级经验）
        </div>
        <div className="quest-list">{mainQuests.map(renderQuestCard)}</div>
      </div>

      {/* Side Bounty Quests */}
      <div className="box-panel">
        <div style={{ fontSize: 13.5, fontWeight: 900, color: '#00e5ff' }}>
          ⚔️ 猎魔人悬赏委托（并行冲级 · 额外获取 SP 与毕业史诗）
        </div>
        <div className="quest-list">{bountyQuests.map(renderQuestCard)}</div>
      </div>

      {/* Visual Novel Story Dialogue Theatre Modal */}
      {storyModal && curLine && (
        <div className="modal-backdrop" onClick={() => setStoryModal(null)}>
          <div className="story-dialogue-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.18em', color: '#ffd43b' }}>
                {storyModal.quest.chapterTag} · {storyModal.quest.title}
              </span>
              <button className="btn-ghost" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setStoryModal(null)}>
                跳过剧情 ✕
              </button>
            </div>

            <div className="dialogue-stage">
              {curLine.avatar === 'hero' ? (
                <img
                  src={ASSETS_MANIFEST.portraits[heroId]}
                  alt={kit.name}
                  className="dialogue-portrait"
                  style={{ borderColor: kit.accent }}
                />
              ) : (
                <div
                  className="dialogue-npc-avatar"
                  style={{ borderColor: NPC_AVATAR_BADGE[curLine.avatar].color }}
                >
                  <span style={{ fontSize: 38 }}>{NPC_AVATAR_BADGE[curLine.avatar].icon}</span>
                </div>
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 900,
                      color: curLine.avatar === 'hero' ? kit.accent : NPC_AVATAR_BADGE[curLine.avatar].color,
                    }}
                  >
                    {curLine.avatar === 'hero' ? kit.name : curLine.speaker}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>{curLine.role}</span>
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.75, color: '#f8fafc' }}>「{curLine.text}」</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'ui-monospace, monospace' }}>
                对话 {storyModal.step + 1} / {storyModal.quest.dialogue.length}
              </span>
              {storyModal.step < storyModal.quest.dialogue.length - 1 ? (
                <button
                  className="btn-primary"
                  style={{ padding: '7px 18px', fontSize: 12.5 }}
                  onClick={() => setStoryModal({ ...storyModal, step: storyModal.step + 1 })}
                >
                  下一句 ▸
                </button>
              ) : (
                <button
                  className="btn-gold"
                  style={{ padding: '7px 18px', fontSize: 12.5 }}
                  onClick={() => setStoryModal(null)}
                >
                  明白，开始行动！
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
