import React, { useRef, useState } from 'react';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HeroId } from '../data/gameData';
import { HudSnapshot } from '../engine/DungeonEngine';
import { TouchSettings } from '../state/useGameStore';

interface MobileTouchControlsProps {
  heroId: HeroId;
  hud: HudSnapshot;
  touchSettings: TouchSettings;
  onMove: (mx: number, mz: number) => void;
  onAttackHold: (holding: boolean) => void;
  onJump: () => void;
  onLauncher: () => void;
  onDash: () => void;
  onSkill: (slot: 0 | 1 | 2 | 3) => void;
  onPotion: (kind: 'hp' | 'mp') => void;
}

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  heroId,
  hud,
  touchSettings,
  onMove,
  onAttackHold,
  onJump,
  onLauncher,
  onDash,
  onSkill,
  onPotion,
}) => {
  const kit = HERO_KITS[heroId];
  const stickRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const [atkPressed, setAtkPressed] = useState(false);

  const MAX_R = 44;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(MAX_R, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 1 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 1 ? Math.sin(ang) * clamped : 0;
    setKnob({ x: kx, y: ky, active: true });
    onMove(kx / MAX_R, ky / MAX_R);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  const bindTap = (fn: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    },
  });

  const sc = touchSettings.scale;
  const op = touchSettings.opacity;

  return (
    <div className="touch-controls-layer" aria-label="Mobile Touch Controls">
      {/* Bottom-Left: Multi-Touch Analog Virtual Joystick */}
      <div
        className="touch-left-zone"
        style={{ transform: `scale(${sc})`, transformOrigin: 'bottom left', opacity: op }}
      >
        {/* Compact Quick Potions right above joystick */}
        <div className="touch-pot-row">
          <button className="touch-mini-btn" {...bindTap(() => onPotion('hp'))} aria-label="生命药水">
            <span>❤️</span>
            <span className="touch-cnt">{hud.potHp}</span>
          </button>
          <button className="touch-mini-btn" {...bindTap(() => onPotion('mp'))} aria-label="魔力药水">
            <span>💧</span>
            <span className="touch-cnt">{hud.potMp}</span>
          </button>
        </div>

        <div
          ref={stickRef}
          className={`touch-stick-base ${knob.active ? 'active' : ''}`}
          style={{ borderColor: knob.active ? kit.accent : undefined }}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
        >
          <div className="touch-stick-cross" />
          <div
            className="touch-stick-knob"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
              background: knob.active ? kit.accent : 'rgba(255,255,255,0.38)',
              boxShadow: knob.active ? `0 0 18px ${kit.accent}` : undefined,
            }}
          />
        </div>
      </div>

      {/* Bottom-Right: Authentic DNF Mobile Arc Skill & Combat Pad */}
      <div
        className="touch-right-zone"
        style={{ transform: `scale(${sc})`, transformOrigin: 'bottom right', opacity: op }}
      >
        {/* Row 1: 4 Painted Hero Skills (Q / E / R / F Awakening) */}
        <div className="touch-skill-arc">
          {kit.skills.map((sk) => {
            const cd = hud.skillCds[sk.slot];
            const iconUrl = ASSETS_MANIFEST.skillIcons[sk.iconKey as keyof typeof ASSETS_MANIFEST.skillIcons];
            const ultReady = sk.isUlt && hud.energy >= 100;
            return (
              <button
                key={sk.id}
                className={`touch-skill-btn ${sk.isUlt ? 'ult' : ''} ${ultReady ? 'ready' : ''}`}
                style={{ borderColor: ultReady ? '#ffd43b' : kit.accent }}
                {...bindTap(() => onSkill(sk.slot))}
              >
                <img src={iconUrl} alt={sk.name} draggable={false} />
                <span className="skill-key-tag">{sk.key}</span>
                {!sk.isUlt && cd > 0 && <div className="skill-cd-mask">{cd.toFixed(1)}</div>}
                {sk.isUlt && hud.energy < 100 && <div className="skill-cd-mask">{hud.energy}%</div>}
              </button>
            );
          })}
        </div>

        {/* Row 2: Utility Action Arc + Big Hold-to-Combo Attack Button */}
        <div className="touch-combat-cluster">
          <button className="touch-act-btn" style={{ borderColor: '#ffd43b', color: '#ffd43b' }} {...bindTap(onLauncher)}>
            <span>挑</span>
            <small>浮空</small>
            {hud.launchCd > 0 && <div className="skill-cd-mask">{hud.launchCd.toFixed(1)}</div>}
          </button>

          <button className="touch-act-btn" style={{ borderColor: '#7dd3fc', color: '#7dd3fc' }} {...bindTap(onDash)}>
            <span>闪</span>
            <small>瞬步</small>
            {hud.dashCd > 0 && <div className="skill-cd-mask">{hud.dashCd.toFixed(1)}</div>}
          </button>

          <button className="touch-act-btn" style={{ borderColor: '#a7f3d0', color: '#a7f3d0' }} {...bindTap(onJump)}>
            <span>跳</span>
            <small>二段</small>
          </button>

          <button
            className={`touch-atk-btn ${atkPressed ? 'pressed' : ''}`}
            style={{
              borderColor: kit.accent,
              boxShadow: atkPressed ? `0 0 28px ${kit.accent}` : `0 0 18px rgba(0,0,0,0.65)`,
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              setAtkPressed(true);
              onAttackHold(true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              setAtkPressed(false);
              onAttackHold(false);
            }}
            onPointerCancel={() => {
              setAtkPressed(false);
              onAttackHold(false);
            }}
          >
            <span style={{ fontSize: 22 }}>⚔️</span>
            <span style={{ fontSize: 11, fontWeight: 900 }}>连斩</span>
          </button>
        </div>
      </div>
    </div>
  );
};
