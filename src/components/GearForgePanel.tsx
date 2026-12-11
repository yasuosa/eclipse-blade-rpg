import React, { useState } from 'react';
import { Hammer, Package, Sparkles, Trash2 } from 'lucide-react';
import {
  calcGearScore,
  EquipSlot,
  GearItem,
  getEffectiveGearStats,
  getEnhanceRule,
  RARITY_META,
  SLOT_META,
} from '../data/gameData';
import { EnhanceResult } from '../state/useGameStore';

interface GearForgePanelProps {
  equipped: Record<EquipSlot, GearItem | null>;
  inventory: GearItem[];
  gold: number;
  shards: number;
  onEquip: (uid: string) => void;
  onUnequip: (slot: EquipSlot) => void;
  onDismantle: (uid: string) => void;
  onEnhance: (slot: EquipSlot) => EnhanceResult;
  onCraftBox: () => GearItem | null;
}

function formatStatsLine(item: GearItem): string[] {
  const s = getEffectiveGearStats(item);
  const out: string[] = [];
  if (s.atk > 0) out.push(`攻击 +${s.atk}`);
  if (s.maxHp > 0) out.push(`生命 +${s.maxHp}`);
  if (s.crit > 0) out.push(`暴击 +${Math.round(s.crit * 100)}%`);
  if (s.skillDmg > 0) out.push(`技伤 +${Math.round(s.skillDmg * 100)}%`);
  if (s.cdr > 0) out.push(`冷却 -${Math.round(s.cdr * 100)}%`);
  if (s.speed > 0) out.push(`移速 +${s.speed}`);
  if (s.lifesteal > 0) out.push(`吸血 +${s.lifesteal}`);
  return out;
}

export const GearForgePanel: React.FC<GearForgePanelProps> = ({
  equipped,
  inventory,
  gold,
  shards,
  onEquip,
  onUnequip,
  onDismantle,
  onEnhance,
  onCraftBox,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot>('weapon');
  const [forgeMsg, setForgeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [boxItem, setBoxItem] = useState<GearItem | null>(null);

  const curItem = equipped[selectedSlot];
  const rule = curItem ? getEnhanceRule(curItem.enhance) : null;

  const handleForge = () => {
    const res = onEnhance(selectedSlot);
    setForgeMsg({ ok: res.ok, text: res.message });
  };

  const handleCraft = () => {
    const dropped = onCraftBox();
    if (dropped) {
      setBoxItem(dropped);
      setForgeMsg({
        ok: true,
        text: `✨ 深渊魔盒开启：获得 [${RARITY_META[dropped.rarity].label}] ${dropped.name}！`,
      });
    }
  };

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="panel-h2">
            <Hammer size={18} color="var(--gold)" />
            装备纸娃娃 &amp; 凯丽式 +15 强化锻造炉 // GEAR &amp; FORGE
          </div>
          <div className="panel-sub">
            副本领主与宝箱掉落的真实装备均永久入库 · 武器强化至 +7/+10/+12/+15 解锁 WebGL2 实战光效！
          </div>
        </div>
        <button className="btn-gold" disabled={gold < 320 || shards < 20} onClick={handleCraft}>
          <Sparkles size={15} />
          开启深渊装备罐 (320G + 20💎)
        </button>
      </div>

      {forgeMsg && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 9,
            background: forgeMsg.ok ? 'rgba(20, 62, 46, 0.55)' : 'rgba(72, 16, 28, 0.55)',
            border: `1px solid ${forgeMsg.ok ? '#5cff9d' : '#ff3858'}`,
            fontSize: 13,
            fontWeight: 800,
          }}
        >
          {forgeMsg.text}
        </div>
      )}

      <div className="forge-layout">
        {/* Left: 4 Equipped Slots */}
        <div className="box-panel">
          <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: '0.06em' }}>
            已穿戴装备槽（点击任一部位进入右侧强化）
          </div>
          <div className="equip-grid">
            {(['weapon', 'armor', 'accessory', 'core'] as EquipSlot[]).map((slot) => {
              const it = equipped[slot];
              const sm = SLOT_META[slot];
              const rm = it ? RARITY_META[it.rarity] : null;
              const isSel = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  className={`gear-slot-card ${isSel ? 'selected' : ''}`}
                  style={{
                    borderColor: isSel ? '#ffd43b' : rm ? rm.color : undefined,
                    background: rm ? rm.bg : undefined,
                  }}
                  onClick={() => setSelectedSlot(slot)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                    <span style={{ opacity: 0.78 }}>{sm.icon} {sm.label}</span>
                    {it && (
                      <span style={{ color: rm!.color, fontWeight: 900 }}>
                        {rm!.label} {it.enhance > 0 ? `+${it.enhance}` : ''}
                      </span>
                    )}
                  </div>
                  {it ? (
                    <>
                      <div style={{ fontSize: 13.5, fontWeight: 900, color: rm!.color }}>{it.name}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
                        {formatStatsLine(it).map((line) => (
                          <span
                            key={line}
                            style={{
                              fontSize: 10.5,
                              padding: '1px 6px',
                              borderRadius: 4,
                              background: 'rgba(0,0,0,0.45)',
                              color: '#e8e4f5',
                            }}
                          >
                            {line}
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10.5, opacity: 0.75 }}>
                        <span>战力 +{calcGearScore(it)}</span>
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            onUnequip(slot);
                          }}
                          style={{ color: '#94a3b8', textDecoration: 'underline' }}
                        >
                          卸下
                        </span>
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-dim)', padding: '14px 0' }}>空槽位 · 从下方背包穿戴</div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Blacksmith +1~+15 Forge */}
        <div className="box-panel">
          <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: '0.06em' }}>
            凯丽式深渊锻造炉 · {SLOT_META[selectedSlot].label}强化
          </div>
          {curItem && rule ? (
            <div className="anvil-stage">
              <div style={{ fontSize: 11, color: rule.auraColor, fontWeight: 800 }}>{rule.auraLabel}</div>
              <div style={{ fontSize: 17, fontWeight: 900, color: RARITY_META[curItem.rarity].color }}>
                {curItem.enhance > 0 ? `+${curItem.enhance} ` : ''}
                {curItem.name}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>{curItem.flavor}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, margin: '4px 0' }}>
                {formatStatsLine(curItem).map((st) => (
                  <span key={st} style={{ fontSize: 11.5, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: 'rgba(0,0,0,0.55)', color: '#5cff9d' }}>
                    {st}
                  </span>
                ))}
              </div>

              {curItem.enhance < 15 ? (
                <>
                  <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 4, fontSize: 11.5 }}>
                    <div className="stat-mini">
                      <div className="stat-mini-k">成功率</div>
                      <div className="stat-mini-v" style={{ color: rule.successRate >= 0.75 ? '#5cff9d' : '#ffd43b' }}>
                        {Math.round(rule.successRate * 100)}%
                      </div>
                    </div>
                    <div className="stat-mini">
                      <div className="stat-mini-k">消耗金币</div>
                      <div className="stat-mini-v" style={{ color: gold >= rule.goldCost ? '#ffd43b' : '#ff3858' }}>
                        {rule.goldCost} G
                      </div>
                    </div>
                    <div className="stat-mini">
                      <div className="stat-mini-k">深渊晶石</div>
                      <div className="stat-mini-v" style={{ color: shards >= rule.shardCost ? '#e879f9' : '#ff3858' }}>
                        {rule.shardCost} 💎
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 10.5, color: rule.dropOnFail > 0 ? '#ff922b' : '#5cff9d' }}>
                    {rule.dropOnFail > 0 ? '⚠ 高阶冲击：失败时强化等级 -1（永不碎毁）' : '🛡 安全强化区间：失败不掉级'}
                  </div>
                  <button
                    className="btn-gold"
                    style={{ width: '100%', marginTop: 4 }}
                    disabled={gold < rule.goldCost || shards < rule.shardCost}
                    onClick={handleForge}
                  >
                    <Hammer size={16} />
                    开始强化 (+{curItem.enhance} → +{curItem.enhance + 1})
                  </button>
                </>
              ) : (
                <div style={{ color: '#ffd43b', fontWeight: 900, fontSize: 14, padding: 10 }}>
                  👑 已达终极强化 +15 · 金虹神光完全觉醒！
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-dim)', fontSize: 12.5 }}>
              请先为【{SLOT_META[selectedSlot].label}】穿戴装备后再进行强化。
            </div>
          )}
        </div>
      </div>

      {/* Inventory Grid */}
      <div className="box-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13.5, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Package size={16} color="var(--accent)" />
            装备行囊 ({inventory.length} / 48)
          </div>
          {boxItem && (
            <span style={{ fontSize: 11.5, color: RARITY_META[boxItem.rarity].color, fontWeight: 800 }}>
              最新获得：{boxItem.name}
            </span>
          )}
        </div>

        {inventory.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-dim)', fontSize: 12.5 }}>
            行囊空空如也 — 去刷地下城领主、开启秘宝宝箱，或点击右上角「开启深渊装备罐」获取史诗神装！
          </div>
        ) : (
          <div className="inv-grid">
            {inventory.map((it) => {
              const rm = RARITY_META[it.rarity];
              const sm = SLOT_META[it.slot];
              const curEq = equipped[it.slot];
              const diffGs = calcGearScore(it) - (curEq ? calcGearScore(curEq) : 0);
              return (
                <div
                  key={it.uid}
                  className="gear-slot-card"
                  style={{ borderColor: rm.color, background: rm.bg }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
                    <span>{sm.icon} {sm.label}</span>
                    <span style={{ color: rm.color, fontWeight: 900 }}>
                      {rm.label} {it.enhance > 0 ? `+${it.enhance}` : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 900, color: rm.color }}>{it.name}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {formatStatsLine(it).map((st) => (
                      <span key={st} style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: 'rgba(0,0,0,0.45)' }}>
                        {st}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: 10.5, color: diffGs >= 0 ? '#5cff9d' : '#ff6b81', fontWeight: 800 }}>
                    战力 {calcGearScore(it)} ({diffGs >= 0 ? `+${diffGs} ▲` : `${diffGs} ▼`})
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button
                      className="btn-ghost"
                      style={{ flex: 1, justifyContent: 'center', padding: '5px 8px', fontSize: 11, borderColor: rm.color, color: '#fff' }}
                      onClick={() => onEquip(it.uid)}
                    >
                      穿戴装备
                    </button>
                    <button
                      className="btn-ghost"
                      style={{ padding: '5px 8px', fontSize: 11, color: '#e879f9' }}
                      title={`分解获得 ${rm.dismantleShards + it.enhance * 4} 深渊晶石`}
                      onClick={() => onDismantle(it.uid)}
                    >
                      <Trash2 size={12} /> +{rm.dismantleShards + it.enhance * 4}💎
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
