import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { Application, Container, Graphics, Sprite, Text, TextStyle, TilingSprite } from 'pixi.js';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_KITS, HeroId } from '../data/gameData';
import { LoadedPixiBundle, loadPixiBundle } from './PixiAssetLoader';
import { playSfx } from './sfx';

export interface DojoStageHandle {
  triggerSkill: (idx: number) => void;
  setAutoDemo: (on: boolean) => void;
}

interface DojoPreviewCanvasProps {
  heroId: HeroId;
  mode: 'hub' | 'dojo';
  weaponEnhance?: number;
  audioEnabled?: boolean;
  onSkillActive?: (idx: number) => void;
  className?: string;
}

interface ActiveVfx {
  spr: Sprite;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface ActiveGhost {
  spr: Sprite;
  life: number;
}

interface FloatNum {
  txt: Text;
  vx: number;
  vy: number;
  age: number;
  life: number;
  crit: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const DojoPreviewCanvas = React.forwardRef<DojoStageHandle, DojoPreviewCanvasProps>(
  ({ heroId, mode, weaponEnhance = 0, audioEnabled = true, onSkillActive, className }, ref) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<(idx: number) => void>(() => {});
    const autoRef = useRef<(on: boolean) => void>(() => {});
    const propsRef = useRef({ heroId, weaponEnhance, audioEnabled, onSkillActive });
    propsRef.current = { heroId, weaponEnhance, audioEnabled, onSkillActive };

    useImperativeHandle(ref, () => ({
      triggerSkill: (idx: number) => triggerRef.current(idx),
      setAutoDemo: (on: boolean) => autoRef.current(on),
    }));

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      let destroyed = false;
      let app: Application | null = null;
      let roRef: ResizeObserver | null = null;

      (async () => {
        const bundle: LoadedPixiBundle = await loadPixiBundle();
        if (destroyed) return;

        app = new Application();
        await app.init({
          resizeTo: host,
          backgroundColor: 0x06050c,
          antialias: true,
          preference: 'webgl',
          resolution: Math.min(2, window.devicePixelRatio || 1),
          autoDensity: true,
        });
        if (destroyed) {
          app.destroy({ removeView: true }, { children: true, texture: false });
          return;
        }
        host.innerHTML = '';
        app.canvas.style.display = 'block';
        app.canvas.style.width = '100%';
        app.canvas.style.height = '100%';
        host.appendChild(app.canvas);

        roRef = new ResizeObserver(() => {
          if (!destroyed && app) app.resize();
        });
        roRef.observe(host);

        const L = ASSETS_MANIFEST.heroes.layout;
        const root = new Container();
        app.stage.addChild(root);

        // Background (true cover aspect-ratio!) + Floor (true aspect-locked TilingSprite!) + Rotating 2.5D Magic Circle + Braziers
        const bgSpr = new Sprite(bundle.stageBgs['1']);
        bgSpr.anchor.set(0.5, 1);
        bgSpr.alpha = 0.78;
        root.addChild(bgSpr);

        const floorSpr = new TilingSprite({ texture: bundle.props.floorTile, width: 640, height: 240 });
        root.addChild(floorSpr);

        const circleWrap = new Container();
        circleWrap.scale.set(1, 0.36);
        const circleSpr = new Sprite(bundle.props.magicCircle);
        circleSpr.anchor.set(0.5);
        circleSpr.blendMode = 'add';
        circleSpr.alpha = 0.42;
        circleWrap.addChild(circleSpr);
        root.addChild(circleWrap);

        const brazierL = new Sprite(bundle.props.brazier);
        const brazierR = new Sprite(bundle.props.brazier);
        brazierL.anchor.set(0.5, 1);
        brazierR.anchor.set(0.5, 1);
        const glowL = new Sprite(bundle.glowTex);
        const glowR = new Sprite(bundle.glowTex);
        glowL.anchor.set(0.5);
        glowR.anchor.set(0.5);
        glowL.blendMode = 'add';
        glowR.blendMode = 'add';
        root.addChild(glowL, glowR, brazierL, brazierR);

        // Dynamic Graphics layer (shadows, rings, lightning, sparks)
        const fxGfx = new Graphics();
        root.addChild(fxGfx);

        // Afterimage ghost layer
        const ghostLayer = new Container();
        root.addChild(ghostLayer);

        // Weapon Forge Aura Halo behind hero!
        const forgeGlow = new Sprite(bundle.glowTex);
        forgeGlow.anchor.set(0.5);
        forgeGlow.blendMode = 'add';
        root.addChild(forgeGlow);

        // Hero Dual-Sprite Crossfade pair
        const heroPrevSpr = new Sprite(bundle.heroFrames[propsRef.current.heroId][0]);
        const heroCurSpr = new Sprite(bundle.heroFrames[propsRef.current.heroId][0]);
        heroPrevSpr.anchor.set(ASSETS_MANIFEST.heroes.anchorRatio, 1);
        heroCurSpr.anchor.set(ASSETS_MANIFEST.heroes.anchorRatio, 1);
        heroPrevSpr.alpha = 0;
        root.addChild(heroPrevSpr, heroCurSpr);

        // Dojo Training Dummy (only visible in dojo mode!)
        const dummySpr = new Sprite(bundle.props.dummy);
        dummySpr.anchor.set(0.5, 1);
        dummySpr.visible = mode === 'dojo';
        root.addChild(dummySpr);

        // VFX & Floating Numbers
        const vfxLayer = new Container();
        const floatLayer = new Container();
        root.addChild(vfxLayer, floatLayer);

        // State
        let t = 0;
        let autoDemo = false;
        let autoTimer = 0.3;
        let autoStep = 0;
        let shake = 0;

        const hero = {
          x: 0, homeX: 0, z: 0, facing: 1,
          curF: 0, prevF: 0, blend: 1,
          atkT: 0, atkDur: 0.3, atkKind: 'combo',
          runPhase: 0, tilt: 0, sqX: 1, sqY: 1,
          hubFlourishT: 4.5,
        };
        const dummy = {
          x: 0, homeX: 0, z: 0, alt: 0, vAlt: 0, hurtT: 0, sway: 0, frozenT: 0,
        };

        const activeVfx: ActiveVfx[] = [];
        const ghosts: ActiveGhost[] = [];
        const floats: FloatNum[] = [];
        const sparks: Spark[] = [];
        const rings: { x: number; y: number; r: number; maxR: number; color: number; life: number }[] = [];
        const bolts: { x1: number; y1: number; x2: number; y2: number; color: number; life: number }[] = [];
        const embers = Array.from({ length: 24 }, () => ({
          x: Math.random(),
          y: Math.random(),
          sp: 0.04 + Math.random() * 0.08,
          r: 1.4 + Math.random() * 2.2,
          ph: Math.random() * 6.28,
        }));

        const spawnFloat = (x: number, y: number, label: string, color: string, crit: boolean) => {
          const style = new TextStyle({
            fontFamily: 'ui-monospace, "PingFang SC", sans-serif',
            fontWeight: '900',
            fontSize: crit ? 20 : 14,
            fill: color,
            stroke: { color: '#05040a', width: 4 },
          });
          const txt = new Text({ text: label, style });
          txt.anchor.set(0.5);
          txt.position.set(x, y);
          floatLayer.addChild(txt);
          floats.push({
            txt,
            vx: (Math.random() - 0.5) * 60,
            vy: crit ? -135 : -92,
            age: 0,
            life: 0.92,
            crit,
          });
        };

        const spawnVfx = (x: number, y: number, hid: HeroId, isUlt: boolean, scale: number, dur: number) => {
          const spr = new Sprite(isUlt ? bundle.ultVfx[hid] : bundle.vfx[hid]);
          spr.anchor.set(0.5);
          spr.blendMode = 'add';
          spr.position.set(x, y);
          vfxLayer.addChild(spr);
          activeVfx.push({ spr, life: dur, maxLife: dur, baseScale: scale });
        };

        const spawnGhost = (x: number, y: number, fIdx: number, color: number, dh: number) => {
          const frames = bundle.heroFrames[propsRef.current.heroId];
          const spr = new Sprite(frames[fIdx] || frames[0]);
          spr.anchor.set(ASSETS_MANIFEST.heroes.anchorRatio, 1);
          const sc = dh / ASSETS_MANIFEST.heroes.cellH;
          spr.scale.set(sc, sc);
          spr.position.set(x, y);
          spr.tint = color;
          spr.blendMode = 'add';
          spr.alpha = 0.58;
          ghostLayer.addChild(spr);
          ghosts.push({ spr, life: 0.34 });
        };

        const spawnSparks = (x: number, y: number, color: number, count: number) => {
          for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 110 + Math.random() * 210;
            sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, size: 8 + Math.random() * 8, life: 0.28 });
          }
        };

        triggerRef.current = (idx: number) => {
          const { heroId: hid, audioEnabled: sfx, onSkillActive: cb } = propsRef.current;
          const kit = HERO_KITS[hid];
          const W = app!.screen.width;
          const H = app!.screen.height;
          const drawH = mode === 'hub' ? clamp(H * 0.72, 150, 340) : clamp(H * 0.88, 145, 228);

          if (cb) cb(idx);
          hero.x = hero.homeX;
          hero.facing = 1;

          const hitDummy = (mult: number, launchV: number, tag: string) => {
            if (mode !== 'dojo') return;
            const dmg = Math.round(kit.atk * mult * (1.25 + Math.random() * 0.2));
            dummy.hurtT = 0.24;
            dummy.sway = 1.0;
            dummy.x = clamp(dummy.x + 16, W * 0.55, W * 0.84);
            if (launchV > 0) dummy.vAlt = Math.max(dummy.vAlt, launchV);
            shake = Math.max(shake, mult > 3 ? 11 : 6);
            spawnFloat(dummy.x, dummy.z - dummy.alt - 74, `⚡${dmg}!`, '#ffd43b', true);
            if (tag) spawnFloat(dummy.x, dummy.z - dummy.alt - 98, tag, kit.accent, false);
            spawnSparks(dummy.x, dummy.z - dummy.alt - 42, kit.hex, 12);
          };

          if (idx === -1) {
            hero.atkDur = 0.48;
            hero.atkT = 0.48;
            hero.atkKind = 'launch';
            hero.x = mode === 'dojo' ? dummy.x - 76 : hero.homeX + 26;
            hero.sqX = 0.9;
            hero.sqY = 1.15;
            playSfx('slash', sfx);
            spawnVfx(hero.x + 56, hero.z - 52, hid, false, 0.56, 0.36);
            rings.push({ x: hero.x + 48, y: hero.z - 4, r: 10, maxR: 72, color: kit.hex, life: 1 });
            hitDummy(1.5, 360, '⬆ 浮空上挑 LAUNCH!');
            return;
          }

          if (idx === 0) {
            hero.atkDur = 0.40;
            hero.atkT = 0.40;
            hero.atkKind = 'skill_q';
            const sx = hero.x;
            const ex = mode === 'dojo' ? clamp(dummy.x + 44, W * 0.5, W * 0.88) : hero.homeX + 64;
            for (let k = 0; k < 4; k++) {
              spawnGhost(lerp(sx, ex, k / 4), hero.z + 6, k < 2 ? L.dash : L.smear, kit.hex, drawH);
            }
            hero.x = ex;
            bolts.push({ x1: sx, y1: hero.z - 46, x2: ex, y2: hero.z - 46, color: kit.hex, life: 0.35 });
            spawnVfx((sx + ex) * 0.5 + 18, hero.z - 48, hid, false, 0.68, 0.40);
            playSfx('crit', sfx);
            hitDummy(2.35, 180, `⚡ [${kit.skills[0].key}] ${kit.skills[0].name}`);
          } else if (idx === 1) {
            hero.atkDur = 0.44;
            hero.atkT = 0.44;
            hero.atkKind = 'skill_e';
            const tx = mode === 'dojo' ? dummy.x : hero.homeX + 54;
            rings.push({ x: tx, y: hero.z - 4, r: 12, maxR: 118, color: kit.hex, life: 1 });
            spawnVfx(tx, hero.z - 48, hid, false, 0.74, 0.46);
            if (hid === 'frost') dummy.frozenT = 2.0;
            playSfx('crit', sfx);
            hitDummy(2.15, 290, `🌀 [${kit.skills[1].key}] ${kit.skills[1].name}`);
          } else if (idx === 2) {
            hero.atkDur = 0.50;
            hero.atkT = 0.50;
            hero.atkKind = 'skill_r';
            const tx = mode === 'dojo' ? dummy.x : hero.homeX + 62;
            rings.push({ x: tx, y: hero.z - 6, r: 14, maxR: 138, color: kit.altHex, life: 1 });
            spawnVfx(tx, hero.z - 66, hid, true, 0.78, 0.72);
            playSfx('break', sfx);
            hitDummy(3.45, 310, `☄️ [${kit.skills[2].key}] ${kit.skills[2].name}`);
          } else {
            hero.atkDur = 0.60;
            hero.atkT = 0.60;
            hero.atkKind = 'ult';
            const tx = mode === 'dojo' ? dummy.x : hero.homeX + 46;
            rings.push({ x: tx, y: hero.z - 8, r: 16, maxR: 185, color: kit.hex, life: 1 });
            spawnVfx(tx, hero.z - 66, hid, true, 0.95, 0.92);
            bolts.push({ x1: hero.x + 18, y1: hero.z - 52, x2: tx, y2: hero.z - 48, color: kit.hex, life: 0.50 });
            playSfx('ult', sfx);
            hitDummy(4.5, 410, `👑 觉醒 · ${kit.skills[3].name}`);
          }
        };

        autoRef.current = (on: boolean) => {
          autoDemo = on;
          if (on) {
            autoTimer = 0.15;
            autoStep = 0;
          }
        };

        app.ticker.add((ticker) => {
          if (destroyed || !app) return;
          const dt = Math.min(0.04, ticker.deltaMS * 0.001);
          t += dt;
          shake *= Math.exp(-dt * 11);

          const W = app.screen.width;
          const H = app.screen.height;
          const { heroId: hid, weaponEnhance: enh } = propsRef.current;
          const kit = HERO_KITS[hid];
          const frames = bundle.heroFrames[hid];

          const floorY = mode === 'hub' ? H * 0.57 : H * 0.54;
          const groundZ = mode === 'hub' ? H * 0.84 : H * 0.82;
          hero.homeX = mode === 'hub' ? W * 0.50 : W * 0.27;
          hero.z = groundZ;
          if (hero.x === 0) hero.x = hero.homeX;
          dummy.homeX = W * 0.72;
          dummy.z = groundZ;
          if (dummy.x === 0) dummy.x = dummy.homeX;

          // TRUE aspect-ratio preserving cover for Gothic Cathedral Backdrop (ZERO horizontal squish!)
          const bgAreaH = floorY + 28;
          const bgCoverSc = Math.max(W / Math.max(1, bgSpr.texture.width), bgAreaH / Math.max(1, bgSpr.texture.height));
          bgSpr.scale.set(bgCoverSc);
          bgSpr.position.set(W * 0.5, bgAreaH);

          // TRUE aspect-ratio preserving horizontal tiling for Gothic Stone Flagstones (ZERO brick squish!)
          const flH = Math.max(40, H - floorY + 12);
          const flTileSc = flH / Math.max(1, floorSpr.texture.height);
          floorSpr.position.set(0, floorY);
          floorSpr.width = W;
          floorSpr.height = flH;
          floorSpr.tileScale.set(flTileSc, flTileSc);

          circleWrap.position.set(W * 0.5, groundZ - 2);
          const cRad = mode === 'hub' ? Math.min(W * 0.36, 185) : Math.min(W * 0.24, 128);
          circleSpr.width = cRad * 2;
          circleSpr.height = cRad * 2;
          circleSpr.rotation = t * 0.25;
          circleSpr.tint = kit.hex;

          const bScale = (mode === 'hub' ? clamp(H * 0.25, 62, 134) : clamp(H * 0.32, 62, 92)) / Math.max(1, brazierL.texture.height);
          brazierL.scale.set(bScale);
          brazierR.scale.set(bScale);
          brazierL.position.set(W * 0.14, floorY + 14);
          brazierR.position.set(W * 0.86, floorY + 14);

          const flick = 0.78 + Math.sin(t * 9.5) * 0.16;
          glowL.position.set(W * 0.14, floorY - brazierL.height * 0.68);
          glowR.position.set(W * 0.86, floorY - brazierR.height * 0.68);
          glowL.width = glowL.height = 132 * flick;
          glowR.width = glowR.height = 132 * flick;
          glowL.tint = glowR.tint = kit.hex;
          glowL.alpha = glowR.alpha = 0.42;

          // Auto demo in Dojo OR subtle periodic sword flourish in Hub!
          if (mode === 'dojo' && autoDemo) {
            autoTimer -= dt;
            if (autoTimer <= 0) {
              const seq = [-1, 0, 1, 2, 3];
              triggerRef.current(seq[autoStep % seq.length]);
              autoStep++;
              autoTimer = 2.05;
            }
          } else if (mode === 'hub') {
            hero.hubFlourishT -= dt;
            if (hero.hubFlourishT <= 0) {
              hero.hubFlourishT = 5.5 + Math.random() * 3.5;
              hero.atkDur = 0.42;
              hero.atkT = 0.42;
              hero.atkKind = 'combo';
              spawnVfx(hero.x + 58, hero.z - 70, hid, false, 0.72, 0.36);
            }
          }

          // Hero 20-Frame State Machine
          let nextF = hero.curF;
          if (hero.atkT > 0) {
            hero.atkT = Math.max(0, hero.atkT - dt);
            const prog = 1 - clamp(hero.atkT / Math.max(0.01, hero.atkDur), 0, 1);
            if (hero.atkKind === 'launch') nextF = prog < 0.22 ? L.windup : prog < 0.52 ? L.smear : L.launch;
            else if (hero.atkKind === 'skill_q') nextF = prog < 0.26 ? L.dash : prog < 0.68 ? L.smear : L.hit1;
            else if (hero.atkKind === 'skill_e') nextF = prog < 0.22 ? L.windup : prog < 0.62 ? L.launch : L.hit2;
            else if (hero.atkKind === 'combo') nextF = prog < 0.22 ? L.windup : prog < 0.58 ? L.smear : L.hit1;
            else nextF = prog < 0.18 ? L.windup : prog < 0.48 ? L.smear : prog < 0.74 ? L.hit3 : L.finisher;
            hero.tilt = lerp(hero.tilt, hero.atkKind === 'launch' ? -0.06 : 0.08, 1 - Math.exp(-dt * 14));
          } else {
            const dx = hero.homeX - hero.x;
            hero.x = lerp(hero.x, hero.homeX, 1 - Math.exp(-dt * 5.2));
            if (Math.abs(dx) > 5) {
              hero.runPhase += dt * 14.5;
              nextF = L.run[Math.floor(hero.runPhase) % L.run.length];
              hero.facing = dx >= 0 ? 1 : -1;
              hero.tilt = lerp(hero.tilt, 0.07, 1 - Math.exp(-dt * 12));
            } else {
              hero.facing = 1;
              const idleSeq = [L.idle[0], L.idle[1], L.idle[2], L.idle[1]];
              nextF = idleSeq[Math.floor(t * 4.0) % idleSeq.length];
              hero.tilt = lerp(hero.tilt, 0, 1 - Math.exp(-dt * 12));
            }
          }
          if (nextF !== hero.curF) {
            hero.prevF = hero.curF;
            hero.curF = nextF;
            hero.blend = 0;
          }
          hero.blend = Math.min(1, hero.blend + dt / 0.042);
          hero.sqX = lerp(hero.sqX, 1, 1 - Math.exp(-dt * 14));
          hero.sqY = lerp(hero.sqY, 1, 1 - Math.exp(-dt * 14));

          const drawH = mode === 'hub' ? clamp(H * 0.72, 150, 340) : clamp(H * 0.88, 145, 228);
          const sc = drawH / ASSETS_MANIFEST.heroes.cellH;
          const breath = hero.atkT <= 0 ? Math.sin(t * 3.4) * 0.015 : 0;

          heroCurSpr.texture = frames[hero.curF] || frames[0];
          heroPrevSpr.texture = frames[hero.prevF] || frames[0];
          heroCurSpr.position.set(hero.x, hero.z + 6);
          heroPrevSpr.position.set(hero.x, hero.z + 6);
          heroCurSpr.scale.set(sc * hero.facing * hero.sqX * (1 - breath * 0.5), sc * hero.sqY * (1 + breath));
          heroPrevSpr.scale.copyFrom(heroCurSpr.scale);
          heroCurSpr.rotation = hero.tilt * hero.facing;
          heroPrevSpr.rotation = heroCurSpr.rotation;

          if (hero.blend < 0.98 && hero.prevF !== hero.curF) {
            heroPrevSpr.alpha = (1 - hero.blend) * 0.42;
            heroCurSpr.alpha = clamp(0.68 + hero.blend * 0.32, 0, 1);
          } else {
            heroPrevSpr.alpha = 0;
            heroCurSpr.alpha = 1;
          }

          // Weapon Enhancement Forge Aura (+7/+10/+12/+15 WebGL additive glow!)
          if (enh >= 7) {
            const auraHex = enh >= 15 ? 0xffd43b : enh >= 12 ? 0xd946ef : enh >= 10 ? 0x00e5ff : 0x38bdf8;
            forgeGlow.visible = true;
            forgeGlow.tint = auraHex;
            forgeGlow.position.set(hero.x + 4, hero.z - drawH * 0.34);
            const pulse = 1 + Math.sin(t * 5.2) * 0.14;
            forgeGlow.width = forgeGlow.height = drawH * (enh >= 12 ? 0.95 : 0.72) * pulse;
            forgeGlow.alpha = enh >= 15 ? 0.55 : enh >= 12 ? 0.44 : 0.30;
          } else {
            forgeGlow.visible = false;
          }

          // Dummy Physics (Dojo)
          if (mode === 'dojo') {
            dummy.hurtT = Math.max(0, dummy.hurtT - dt);
            dummy.frozenT = Math.max(0, dummy.frozenT - dt);
            dummy.sway *= Math.exp(-dt * 10);
            if (dummy.alt > 0 || dummy.vAlt > 0) {
              dummy.alt += dummy.vAlt * dt;
              dummy.vAlt -= 1180 * dt;
              if (dummy.alt <= 0) {
                dummy.alt = 0;
                dummy.vAlt = 0;
              }
            } else {
              dummy.x = lerp(dummy.x, dummy.homeX, 1 - Math.exp(-dt * 3.5));
            }
            const dH = clamp(H * 0.46, 94, 126);
            const dSc = dH / Math.max(1, dummySpr.texture.height);
            dummySpr.scale.set(dSc);
            dummySpr.position.set(dummy.x, dummy.z - dummy.alt + 4);
            dummySpr.rotation = Math.sin(t * 28) * dummy.sway * 0.22;
            dummySpr.tint = dummy.hurtT > 0 ? 0xffbbbb : dummy.frozenT > 0 ? 0x8be9fd : 0xffffff;
          }

          // Update VFX, Ghosts, Sparks, Rings, Bolts, Floats
          for (let i = activeVfx.length - 1; i >= 0; i--) {
            const v = activeVfx[i];
            v.life -= dt;
            if (v.life <= 0) {
              vfxLayer.removeChild(v.spr);
              v.spr.destroy();
              activeVfx.splice(i, 1);
            } else {
              const p = 1 - v.life / v.maxLife;
              const pop = 0.78 + Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5) * 0.32;
              v.spr.scale.set(v.baseScale * pop);
              v.spr.alpha = clamp(1 - Math.max(0, p - 0.22) / 0.78, 0, 1);
            }
          }
          for (let i = ghosts.length - 1; i >= 0; i--) {
            const g = ghosts[i];
            g.life -= dt * 1.45;
            if (g.life <= 0) {
              ghostLayer.removeChild(g.spr);
              g.spr.destroy();
              ghosts.splice(i, 1);
            } else {
              g.spr.alpha = clamp(g.life * 1.6, 0, 0.55);
            }
          }
          for (let i = floats.length - 1; i >= 0; i--) {
            const fl = floats[i];
            fl.age += dt;
            fl.life -= dt;
            fl.txt.x += fl.vx * dt;
            fl.txt.y += fl.vy * dt;
            fl.vy += 320 * dt;
            const pop = 0.92 + (fl.crit ? 0.55 : 0.25) * Math.exp(-fl.age * 16);
            fl.txt.scale.set(pop);
            fl.txt.alpha = clamp(fl.life * 1.8, 0, 1);
            if (fl.life <= 0) {
              floatLayer.removeChild(fl.txt);
              fl.txt.destroy();
              floats.splice(i, 1);
            }
          }

          // Draw dynamic Graphics (ground shadows, rings, bolts, sparks, embers)
          fxGfx.clear();
          fxGfx.ellipse(hero.x, hero.z + 2, 32, 8).fill({ color: 0x000000, alpha: 0.58 });
          if (mode === 'dojo') {
            fxGfx.ellipse(dummy.x, dummy.z + 2, 24, 7).fill({ color: 0x000000, alpha: 0.56 });
          }

          for (const em of embers) {
            em.y -= em.sp * dt;
            if (em.y < 0) {
              em.y = 1;
              em.x = Math.random();
            }
            const ex = em.x * W + Math.sin(t * 2 + em.ph) * 14;
            const ey = em.y * H;
            fxGfx.circle(ex, ey, em.r).fill({ color: kit.hex, alpha: 0.35 + Math.sin(t * 4 + em.ph) * 0.2 });
          }

          for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i];
            r.r = lerp(r.r, r.maxR, 1 - Math.exp(-dt * 10));
            r.life -= dt * 2.2;
            if (r.life <= 0) rings.splice(i, 1);
            else fxGfx.ellipse(r.x, r.y, r.r, r.r * 0.34).stroke({ color: r.color, width: 2.6, alpha: clamp(r.life, 0, 1) });
          }
          for (let i = bolts.length - 1; i >= 0; i--) {
            const b = bolts[i];
            b.life -= dt;
            if (b.life <= 0) {
              bolts.splice(i, 1);
              continue;
            }
            fxGfx.moveTo(b.x1, b.y1);
            for (let k = 1; k < 7; k++) {
              const f = k / 7;
              fxGfx.lineTo(lerp(b.x1, b.x2, f) + (Math.random() - 0.5) * 18, lerp(b.y1, b.y2, f) + (Math.random() - 0.5) * 18);
            }
            fxGfx.lineTo(b.x2, b.y2);
            fxGfx.stroke({ color: b.color, width: 4.5, alpha: clamp(b.life * 3, 0, 1) });
          }
          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.life -= dt;
            if (sp.life <= 0) {
              sparks.splice(i, 1);
              continue;
            }
            const a = Math.atan2(sp.vy, sp.vx);
            const len = sp.size * clamp(sp.life * 4, 0.3, 1.3);
            fxGfx
              .moveTo(sp.x - Math.cos(a) * len, sp.y - Math.sin(a) * len)
              .lineTo(sp.x + Math.cos(a) * len * 0.5, sp.y + Math.sin(a) * len * 0.5)
              .stroke({ color: sp.color, width: 2.2, alpha: clamp(sp.life * 4, 0, 1) });
          }

          root.position.set(
            shake > 0.3 ? (Math.random() - 0.5) * shake : 0,
            shake > 0.3 ? (Math.random() - 0.5) * shake : 0
          );
        });
      })();

      return () => {
        destroyed = true;
        if (roRef) { roRef.disconnect(); roRef = null; }
        if (app) {
          app.destroy({ removeView: true }, { children: true, texture: false });
          app = null;
        }
      };
    }, [mode]);

    return <div ref={hostRef} className={className} style={{ width: '100%', height: '100%', overflow: 'hidden' }} />;
  }
);
