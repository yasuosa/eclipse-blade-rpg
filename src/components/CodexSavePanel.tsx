import React, { useState } from 'react';
import { Award, BookOpen, Check, Copy, Download, Sliders, Upload } from 'lucide-react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { ENEMY_CODEX, GEAR_SETS, SetId, TITLE_CATALOG } from '../data/gameData';
import { ComputedHeroStats, GameSave, TouchSettings } from '../state/useGameStore';

interface CodexSavePanelProps {
  save: GameSave;
  stats: ComputedHeroStats;
  onToggleAudio: () => void;
  onToggleBgm: () => void;
  onUpdateTouch: (patch: Partial<TouchSettings>) => void;
  onExportSave: () => string;
  onImportSave: (code: string) => { ok: boolean; message: string };
}

export const CodexSavePanel: React.FC<CodexSavePanelProps> = ({
  save,
  stats,
  onToggleAudio,
  onToggleBgm,
  onUpdateTouch,
  onExportSave,
  onImportSave,
}) => {
  const [importText, setImportText] = useState('');
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopySave = async () => {
    const code = onExportSave();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setSaveMsg({ ok: true, text: '✅ 存档码已复制到剪贴板！可在手机/PC 任意浏览器粘贴恢复。' });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setImportText(code);
      setSaveMsg({ ok: true, text: '📋 存档码已生成在下方输入框中，请手动全选复制保存。' });
    }
  };

  const handleImport = () => {
    if (!importText.trim()) {
      setSaveMsg({ ok: false, text: '请先在下方粘贴存档码后再点击导入。' });
      return;
    }
    const res = onImportSave(importText);
    setSaveMsg({ ok: res.ok, text: res.message });
    if (res.ok) setImportText('');
  };

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <BookOpen size={18} color="var(--accent)" />
            深渊图鉴 · 成就称号 · 跨设备存档 &amp; 手感定制 // CODEX &amp; SYSTEM
          </div>
          <div className="panel-sub">
            解锁永久属性称号、查阅 3 大领主弱点、一键导入导出存档码，并自定义移动触控手势与动态 BGM。
          </div>
        </div>
      </div>

      {/* 1. Permanent Achievement Titles + Active Set Overview */}
      <div className="box-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Award size={16} color="#ffd43b" />
            永久成就称号（已解锁 {stats.unlockedTitles.length} / {TITLE_CATALOG.length} · 属性全英雄生效）
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-dim)', fontFamily: 'ui-monospace, monospace' }}>
            极限闪避 {save.records.witchDodges || 0} · 最高强化 +{save.records.maxEnhanceReached || 0} · 连击 {save.records.maxCombo}
          </div>
        </div>

        <div className="codex-title-grid">
          {TITLE_CATALOG.map((t) => {
            const unlocked = stats.unlockedTitles.includes(t.id);
            return (
              <div
                key={t.id}
                className="title-card"
                style={{
                  borderColor: unlocked ? 'rgba(255, 212, 59, 0.55)' : 'rgba(255,255,255,0.1)',
                  background: unlocked ? 'rgba(42, 30, 12, 0.45)' : 'rgba(10, 9, 18, 0.65)',
                  opacity: unlocked ? 1 : 0.62,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 900, color: unlocked ? '#ffd43b' : '#cbd5e1' }}>
                    🏅 {t.name}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: unlocked ? '#5cff9d' : '#94a3b8' }}>
                    {unlocked ? '✓ 已激活' : '未解锁'}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{t.reqText}</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#00e5ff' }}>加成：{t.bonusText}</div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {(['thunder', 'shadow', 'asura'] as SetId[]).map((sid) => {
            const meta = GEAR_SETS[sid];
            const cnt = stats.sets[sid] || 0;
            return (
              <div
                key={sid}
                style={{
                  flex: '1 1 200px',
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'rgba(8,7,16,0.72)',
                  border: `1px solid ${cnt >= 2 ? meta.color : 'rgba(255,255,255,0.1)'}`,
                  fontSize: 11,
                }}
              >
                <div style={{ fontWeight: 900, color: meta.color, marginBottom: 3 }}>
                  {meta.badge} · {meta.name} ({cnt}/4)
                </div>
                <div style={{ opacity: cnt >= 2 ? 1 : 0.48, color: cnt >= 2 ? '#e2e8f0' : '#94a3b8' }}>
                  {meta.bonus2}
                </div>
                <div style={{ opacity: cnt >= 4 ? 1 : 0.45, color: cnt >= 4 ? '#ffd43b' : '#94a3b8', marginTop: 2 }}>
                  {meta.bonus4}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Monster & 3-Boss Tactical Codex */}
      <div className="box-panel">
        <div style={{ fontSize: 13.5, fontWeight: 900 }}>
          👹 深渊魔物 &amp; 三大副本领主图鉴（一图一领主）
        </div>
        <div className="codex-monster-grid">
          {ENEMY_CODEX.map((m) => {
            const kills = save.records.enemyKills?.[m.type] || 0;
            const spriteInfo =
              ASSETS_MANIFEST.enemies[m.spriteKey as keyof typeof ASSETS_MANIFEST.enemies] ||
              ASSETS_MANIFEST.enemies.stalker;
            const isBoss = m.type.startsWith('boss');
            return (
              <div
                key={m.type}
                className="codex-card"
                style={{
                  borderColor: isBoss ? 'rgba(255, 56, 88, 0.42)' : 'rgba(255,255,255,0.1)',
                }}
              >
                <div
                  className="codex-thumb"
                  style={{
                    backgroundImage: `url(${spriteInfo.url})`,
                    backgroundSize: `${spriteInfo.frames * 100}% 100%`,
                    backgroundPosition: '0% 50%',
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 900, color: isBoss ? '#ff6b81' : '#f1f5f9' }}>
                      {m.name}
                    </span>
                    <span style={{ fontSize: 10.5, fontFamily: 'ui-monospace, monospace', color: '#ffd43b' }}>
                      斩杀 {kills}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--accent)', fontWeight: 700, margin: '2px 0' }}>
                    {m.tier}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', lineHeight: 1.45 }}>{m.desc}</div>
                  <div style={{ fontSize: 10.5, color: '#5cff9d', marginTop: 3 }}>💡 弱点：{m.weakness}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Audio / BGM & Mobile Touch HUD Customizer */}
      <div className="box-panel">
        <div style={{ fontSize: 13.5, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 7 }}>
          <Sliders size={16} color="var(--accent)" />
          音画体验 &amp; 移动端触控手感自定义（支持 Xbox / PS 手柄直连）
        </div>
        <div className="sys-controls-grid">
          <div className="sys-toggle-row">
            <button className={`btn-ghost ${save.audioEnabled ? 'active-touch-btn' : ''}`} onClick={onToggleAudio}>
              🔊 战斗音效：{save.audioEnabled ? '开启' : '关闭'}
            </button>
            <button className={`btn-ghost ${save.bgmEnabled ? 'active-touch-btn' : ''}`} onClick={onToggleBgm}>
              🎵 动态合成 BGM：{save.bgmEnabled ? '开启' : '关闭'}
            </button>
            <button
              className={`btn-ghost ${save.touchSettings.haptics ? 'active-touch-btn' : ''}`}
              onClick={() => onUpdateTouch({ haptics: !save.touchSettings.haptics })}
            >
              📳 打击震动反馈：{save.touchSettings.haptics ? '开启' : '关闭'}
            </button>
          </div>

          <div className="sys-slider-row">
            <label>
              <span>触控摇杆与技能盘缩放：<strong>{Math.round(save.touchSettings.scale * 100)}%</strong></span>
              <input
                type="range"
                min={0.8}
                max={1.25}
                step={0.05}
                value={save.touchSettings.scale}
                onChange={(e) => onUpdateTouch({ scale: parseFloat(e.target.value) })}
              />
            </label>
            <label>
              <span>触控按键透明度：<strong>{Math.round(save.touchSettings.opacity * 100)}%</strong></span>
              <input
                type="range"
                min={0.45}
                max={1.0}
                step={0.05}
                value={save.touchSettings.opacity}
                onChange={(e) => onUpdateTouch({ opacity: parseFloat(e.target.value) })}
              />
            </label>
          </div>
        </div>
      </div>

      {/* 4. Cross-Device Save Code Export / Import */}
      <div className="box-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 900 }}>
            ☁️ 跨设备存档码（手机 ↔ PC 一键转移全部装备、强化与战绩）
          </div>
          <button className="btn-gold" onClick={handleCopySave} style={{ padding: '7px 14px', fontSize: 12 }}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? '已复制存档码' : '一键复制我的存档码'}
          </button>
        </div>

        <textarea
          className="save-code-area"
          rows={3}
          placeholder="在此粘贴从其他设备导出的存档码，然后点击下方「导入并覆盖当前存档」..."
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn-primary" style={{ padding: '8px 16px', fontSize: 12.5 }} onClick={handleImport}>
            <Upload size={14} />
            导入并恢复存档
          </button>
          <button
            className="btn-ghost"
            style={{ padding: '8px 14px', fontSize: 12 }}
            onClick={() => setImportText(onExportSave())}
          >
            <Download size={14} />
            在框内显示明文存档码
          </button>
        </div>

        {saveMsg && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 800,
              background: saveMsg.ok ? 'rgba(20, 62, 46, 0.55)' : 'rgba(72, 16, 28, 0.55)',
              border: `1px solid ${saveMsg.ok ? '#5cff9d' : '#ff3858'}`,
            }}
          >
            {saveMsg.text}
          </div>
        )}
      </div>
    </>
  );
};
