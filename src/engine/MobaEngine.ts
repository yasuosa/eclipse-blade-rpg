import { Application, Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HERO_ORDER, HeroId } from '../data/gameData';
import {
  FOUNTAINS,
  INITIAL_STRUCTURES,
  JUNGLE_CAMPS,
  LANE_WAYPOINTS,
  LaneId,
  MOBA_HERO_KITS,
  MOBA_SHOP_ITEMS,
  MobaHeroKit,
  MobaShopItem,
  MobaTeam,
  RIFT_BRUSHES,
  RIFT_H,
  RIFT_W,
} from '../data/mobaData';
import { EclipseShaderFilter } from './EclipseShaderFilter';
import { LoadedPixiBundle, loadPixiBundle } from './PixiAssetLoader';
import { playSfx, vibrate } from './sfx';

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const dist = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1);

export interface MobaHudSnapshot {
  elapsedSec: number;
  blueKills: number;
  redKills: number;
  fps: number;
  player: {
    heroId: HeroId;
    name: string;
    lv: number;
    exp: number;
    nextExp: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    shield: number;
    atk: number;
    speed: number;
    gold: number;
    kills: number;
    deaths: number;
    assists: number;
    cs: number;
    skillPoints: number;
    skillLevels: [number, number, number, number];
    skillCds: [number, number, number, number];
    flashCd: number;
    igniteCd: number;
    recallT: number;
    respawnT: number;
    inFountain: boolean;
    inBrush: boolean;
    hasBlueBuff: boolean;
    hasRedBuff: boolean;
    hasBaronBuff: boolean;
    items: MobaShopItem[];
  };
  minimap: {
    w: number;
    h: number;
    camX: number;
    camY: number;
    viewW: number;
    viewH: number;
    structures: { x: number; y: number; team: MobaTeam; kind: 'turret' | 'nexus'; alive: boolean }[];
    heroes: { x: number; y: number; team: MobaTeam; isPlayer: boolean; alive: boolean; heroId: HeroId }[];
    minions: { x: number; y: number; team: MobaTeam }[];
    camps: { x: number; y: number; kind: 'blue_buff' | 'red_buff' | 'baron'; alive: boolean }[];
  };
  scoreboard: {
    heroId: HeroId;
    name: string;
    team: MobaTeam;
    isPlayer: boolean;
    lv: number;
    kills: number;
    deaths: number;
    cs: number;
    alive: boolean;
  }[];
}

export interface MobaEndSummary {
  won: boolean;
  durationSec: number;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  turretsDestroyed: number;
  blueKills: number;
  redKills: number;
  mvpScore: number;
}

export interface MobaEngineCallbacks {
  onHudUpdate: (hud: MobaHudSnapshot) => void;
  onAnnounce: (title: string, sub: string, color: string) => void;
  onKillFeed: (entry: { id: string; killer: string; victim: string; killerTeam: MobaTeam }) => void;
  onMatchEnd: (summary: MobaEndSummary) => void;
  onBgmMode?: (mode: 'combat' | 'boss') => void;
}

export interface MobaStartConfig {
  heroId: HeroId;
  audioEnabled: boolean;
  hapticsEnabled: boolean;
}

interface ChampionEntity {
  id: string;
  heroId: HeroId;
  kit: MobaHeroKit;
  team: MobaTeam;
  lane: LaneId;
  isPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  lv: number;
  exp: number;
  nextExp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  shield: number;
  gold: number;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  killStreak: number;
  multiKill: number;
  multiKillT: number;
  skillPoints: number;
  skillLevels: [number, number, number, number];
  skillCds: [number, number, number, number];
  flashCd: number;
  igniteCd: number;
  atkCd: number;
  atkAnimT: number;
  recallT: number;
  respawnT: number;
  stunT: number;
  slowT: number;
  burnT: number;
  burnDmg: number;
  burnBy: ChampionEntity | null;
  wBuffT: number;
  blueBuffT: number;
  redBuffT: number;
  baronBuffT: number;
  inBrush: boolean;
  items: MobaShopItem[];
  moveTarget: { x: number; y: number } | null;
  attackTarget: CombatUnit | null;
  lastDamagedBy: ChampionEntity | null;
  lastDamagedAt: number;
  runPhase: number;
  hurtT: number;
  // Pixi nodes
  root: Container;
  spr: Sprite;
  shadow: Graphics;
  hpGfx: Graphics;
  lvTxt: Text;
}

interface MinionEntity {
  id: string;
  team: MobaTeam;
  lane: LaneId;
  wpIdx: number;
  isSiege: boolean;
  isRanged: boolean;
  x: number;
  y: number;
  facing: number;
  walkPhase: number;
  baseScale: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  atkCd: number;
  atkAnimT: number;
  hurtT: number;
  root: Container;
  spr: Sprite;
  shadow: Graphics;
  hpGfx: Graphics;
}

interface StructureEntity {
  id: string;
  team: MobaTeam;
  kind: 'turret' | 'nexus';
  lane: LaneId | 'base';
  label: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  atkCd: number;
  alive: boolean;
  target: CombatUnit | null;
  hurtT: number;
  root: Container;
  spr: Sprite;
  orb: Sprite;
  hpGfx: Graphics;
  rangeGfx: Graphics;
}

interface JungleEntity {
  id: string;
  kind: 'blue_buff' | 'red_buff' | 'baron';
  name: string;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  gold: number;
  exp: number;
  respawnSec: number;
  respawnT: number;
  alive: boolean;
  atkCd: number;
  aggro: ChampionEntity | null;
  hurtT: number;
  root: Container;
  spr: Sprite;
  hpGfx: Graphics;
}

type CombatUnit =
  | { uType: 'champ'; ref: ChampionEntity }
  | { uType: 'minion'; ref: MinionEntity }
  | { uType: 'struct'; ref: StructureEntity }
  | { uType: 'jungle'; ref: JungleEntity };

interface MobaProjectile {
  team: MobaTeam;
  owner: ChampionEntity | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  dmg: number;
  r: number;
  life: number;
  color: number;
  homingTarget?: CombatUnit;
  pierce?: boolean;
  hitSet?: Set<string>;
  slowSec?: number;
  burnSec?: number;
  lifestealPct?: number;
  spr: Sprite;
}

interface MobaZone {
  team: MobaTeam;
  owner: ChampionEntity;
  kind: 'vortex' | 'blizzard' | 'torii' | 'orbital' | 'frost_nova';
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  tick: number;
  dmg: number;
  pull?: boolean;
  stunSec?: number;
  slowSec?: number;
  color: number;
  spr: Sprite;
}

interface MobaFloat {
  txt: Text;
  vy: number;
  life: number;
}

interface ClickRipple {
  x: number;
  y: number;
  r: number;
  color: number;
  life: number;
}

interface MobaBurst {
  spr: Sprite;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  spin: number;
}

interface BrushClusterNode {
  zoneId: string;
  x: number;
  y: number;
  spr: Sprite;
  baseScale: number;
  phase: number;
}

interface AmbientMote {
  spr: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

export class MobaEngine {
  private container: HTMLElement;
  private cfg: MobaStartConfig;
  private cbs: MobaEngineCallbacks;
  private app: Application | null = null;
  private bundle: LoadedPixiBundle | null = null;
  private shaderFilter: EclipseShaderFilter | null = null;
  private destroyed = false;
  private ended = false;

  // Scene Layers
  private worldLayer = new Container();
  private mapLayer = new Container();
  private zoneLayer = new Container();
  private entityLayer = new Container();
  private vfxLayer = new Container();
  private fxGfx = new Graphics();
  private floatLayer = new Container();

  // Entities
  private champs: ChampionEntity[] = [];
  private player!: ChampionEntity;
  private minions: MinionEntity[] = [];
  private structures: StructureEntity[] = [];
  private camps: JungleEntity[] = [];
  private projectiles: MobaProjectile[] = [];
  private zones: MobaZone[] = [];
  private floats: MobaFloat[] = [];
  private ripples: ClickRipple[] = [];
  private bursts: MobaBurst[] = [];
  private brushNodes: BrushClusterNode[] = [];
  private mapCircles: { spr: Sprite; speed: number }[] = [];
  private motes: AmbientMote[] = [];
  private turretBeams: { x1: number; y1: number; x2: number; y2: number; color: number; life: number }[] = [];
  private use3DModels = true;

  // Match State
  private elapsedSec = 0;
  private waveTimer = 2.0; // First wave spawns right away at 2s!
  private waveNum = 0;
  private passiveGoldAcc = 0;
  private blueKills = 0;
  private redKills = 0;
  private firstBloodTaken = false;
  private playerTurretsDestroyed = 0;
  private camX = 0;
  private camY = 0;
  private shake = 0;
  private fxShock = 0;
  private fxChroma = 0;
  private fpsSmooth = 60;
  private lastHudMs = 0;

  // Input State
  private keys = new Set<string>();
  private mouseScreenX = 640;
  private mouseScreenY = 400;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchHoldAttack = false;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;

  constructor(container: HTMLElement, cfg: MobaStartConfig, cbs: MobaEngineCallbacks) {
    this.container = container;
    this.cfg = cfg;
    this.cbs = cbs;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onContextMenuBound = (e) => e.preventDefault();
  }

  public async start(): Promise<void> {
    this.bundle = await loadPixiBundle();
    if (this.destroyed) return;

    const app = new Application();
    await app.init({
      resizeTo: this.container,
      backgroundColor: 0x070b12,
      antialias: true,
      preference: 'webgl',
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    });
    if (this.destroyed) {
      app.destroy({ removeView: true }, { children: true, texture: false });
      return;
    }
    this.app = app;
    this.container.innerHTML = '';
    this.container.appendChild(app.canvas);

    this.entityLayer.sortableChildren = true;
    this.worldLayer.addChild(
      this.mapLayer,
      this.zoneLayer,
      this.entityLayer,
      this.vfxLayer,
      this.fxGfx,
      this.floatLayer
    );
    app.stage.addChild(this.worldLayer);
    try {
      this.shaderFilter = new EclipseShaderFilter();
    } catch {
      this.shaderFilter = null;
    }

    this.buildRiftMap();
    this.spawnStructures();
    this.spawnJungleCamps();
    this.spawnChampions();

    this.camX = clamp(this.player.x - app.screen.width * 0.5, 0, Math.max(0, RIFT_W - app.screen.width));
    this.camY = clamp(this.player.y - app.screen.height * 0.5, 0, Math.max(0, RIFT_H - app.screen.height));

    this.cbs.onBgmMode?.('combat');
    this.cbs.onAnnounce('🏟️ 欢迎来到蚀界峡谷 (4v4 MOBA)', '摧毁敌方水晶枢纽获胜 · 右键/WASD移动 · Q/W/E/R 技能 · D闪现 · P商店', '#00e5ff');

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    app.canvas.addEventListener('mousedown', this.onMouseDownBound);
    app.canvas.addEventListener('mousemove', this.onMouseMoveBound);
    app.canvas.addEventListener('contextmenu', this.onContextMenuBound);

    app.ticker.add((ticker) => {
      if (this.destroyed || !this.app) return;
      const dt = Math.min(0.04, ticker.deltaMS * 0.001);
      if (dt > 0.001) this.fpsSmooth = lerp(this.fpsSmooth, 1 / dt, 0.08);
      this.step(dt);
    });
    this.pushHud();
  }

  public destroy(): void {
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    if (this.app) {
      this.app.canvas.removeEventListener('mousedown', this.onMouseDownBound);
      this.app.canvas.removeEventListener('mousemove', this.onMouseMoveBound);
      this.app.canvas.removeEventListener('contextmenu', this.onContextMenuBound);
      this.app.destroy({ removeView: true }, { children: true, texture: false });
      this.app = null;
    }
  }

  public setAudio(on: boolean): void { this.cfg.audioEnabled = on; }
  public setHaptics(on: boolean): void { this.cfg.hapticsEnabled = on; }
  public setUse3DModels(on: boolean): void {
    this.use3DModels = on;
    if (!this.bundle) return;
    for (const ch of this.champs) {
      if (on) {
        const tex = this.bundle.moba.hero3d[ch.heroId];
        ch.spr.texture = tex;
        ch.spr.anchor.set(0.5, 0.94);
      } else {
        ch.spr.texture = this.bundle.heroFrames[ch.heroId][0];
        ch.spr.anchor.set(ASSETS_MANIFEST.heroes.anchorRatio, 0.94);
      }
    }
  }
  public setTouchMove(mx: number, my: number): void {
    this.touchMoveX = clamp(mx, -1, 1);
    this.touchMoveY = clamp(my, -1, 1);
    if (Math.hypot(mx, my) > 0.15 && this.player) {
      this.player.moveTarget = null;
      this.player.recallT = 0;
    }
  }
  public setTouchHoldAttack(h: boolean): void {
    this.touchHoldAttack = h;
    if (h) this.playerSmartAttack(false);
  }
  public triggerAttackStructure(): void { this.playerSmartAttack(true); }
  public triggerSkill(slot: 0 | 1 | 2 | 3): void { this.tryCastSkill(this.player, slot); }
  public triggerFlash(): void { this.tryFlash(this.player); }
  public triggerIgnite(): void { this.tryIgnite(this.player); }
  public triggerRecall(): void { this.tryRecall(this.player); }

  public upgradePlayerSkill(slot: 0 | 1 | 2 | 3): void {
    const p = this.player;
    if (!p || p.skillPoints <= 0) return;
    if (slot === 3 && p.lv < 4) return;
    const maxLv = slot === 3 ? 3 : 5;
    if (p.skillLevels[slot] >= maxLv) return;
    p.skillLevels[slot]++;
    p.skillPoints--;
    playSfx('forge_ok', this.cfg.audioEnabled);
    this.spawnFloat(p.x, p.y - 78, `⬆ [${p.kit.skills[slot].key}] Lv.${p.skillLevels[slot]}`, '#ffd43b');
    this.pushHud();
  }

  public buyItem(itemId: string): { ok: boolean; msg: string } {
    const p = this.player;
    const item = MOBA_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!p || !item) return { ok: false, msg: '装备不存在' };
    if (p.items.length >= 6) return { ok: false, msg: '装备栏已满 (6/6)！' };
    if (p.gold < item.cost) return { ok: false, msg: `金币不足（还差 ${item.cost - Math.floor(p.gold)} G）` };
    p.gold -= item.cost;
    p.items.push(item);
    const oldMax = p.maxHp;
    this.recalcChampStats(p);
    p.hp = Math.min(p.maxHp, p.hp + Math.max(0, p.maxHp - oldMax));
    playSfx('coin', this.cfg.audioEnabled);
    this.spawnFloat(p.x, p.y - 84, `🛒 购入 ${item.icon} ${item.name}!`, item.color);
    this.pushHud();
    return { ok: true, msg: `✅ 已购入【${item.name}】！` };
  }

  public moveCameraToMinimap(normX: number, normY: number): void {
    if (!this.app) return;
    const wx = clamp(normX, 0, 1) * RIFT_W;
    const wy = clamp(normY, 0, 1) * RIFT_H;
    if (this.player && this.player.respawnT <= 0) {
      this.player.moveTarget = { x: clamp(wx, 70, RIFT_W - 70), y: clamp(wy, 70, RIFT_H - 70) };
      this.player.attackTarget = null;
      this.player.recallT = 0;
      this.ripples.push({ x: wx, y: wy, r: 8, color: 0x00e5ff, life: 0.45 });
    }
  }

  // =========================================================================
  // 1. AAA 3D-PAINTED WEBGL2 ECLIPSE RIFT ARENA (2600 x 1800)
  // =========================================================================
  private buildRiftMap(): void {
    const b = this.bundle!;

    // 1. Full-Bleed 2K Hand-Painted 3D Summoner's Rift Terrain Texture
    const terrainSpr = new Sprite(b.moba.riftMap);
    terrainSpr.position.set(0, 0);
    terrainSpr.width = RIFT_W;
    terrainSpr.height = RIFT_H;
    this.mapLayer.addChild(terrainSpr);

    // 2. Subtle Glowing Fountain Rings & Baron Pit Abyssal Rim Overlay
    const g = new Graphics();
    g.circle(FOUNTAINS.blue.x, FOUNTAINS.blue.y, FOUNTAINS.blue.r)
      .fill({ color: 0x00e5ff, alpha: 0.08 })
      .stroke({ color: 0x38bdf8, width: 3, alpha: 0.72 });
    g.circle(FOUNTAINS.red.x, FOUNTAINS.red.y, FOUNTAINS.red.r)
      .fill({ color: 0xff2442, alpha: 0.08 })
      .stroke({ color: 0xff3858, width: 3, alpha: 0.72 });
    // Baron Pit glowing purple aura ring
    g.circle(930, 562, 128)
      .fill({ color: 0x581c87, alpha: 0.14 })
      .stroke({ color: 0xd946ef, width: 2.5, alpha: 0.55 });
    this.mapLayer.addChild(g);

    // 3. Rotating Arcane Magic Circles (Center Crossroads, Blue/Red Nexuses, Baron Pit)
    const addCircle = (x: number, y: number, r: number, tint: number, alpha: number, speed: number) => {
      const sp = new Sprite(b.props.magicCircle);
      sp.anchor.set(0.5);
      sp.position.set(x, y);
      sp.width = sp.height = r * 2;
      sp.tint = tint;
      sp.blendMode = 'add';
      sp.alpha = alpha;
      this.mapLayer.addChild(sp);
      this.mapCircles.push({ spr: sp, speed });
    };
    addCircle(1290, 900, 148, 0x38bdf8, 0.24, 0.18);
    addCircle(385, 1530, 175, 0x00e5ff, 0.34, 0.25);
    addCircle(2145, 315, 175, 0xff2442, 0.34, -0.25);
    addCircle(930, 562, 118, 0xd946ef, 0.45, -0.35);

    // 4. Depth-Sorted 3D Swaying Stealth Brush Clusters (Real 3D Foliage!)
    this.brushNodes = [];
    const brTex = b.moba.brush3d;
    for (const br of RIFT_BRUSHES) {
      const offsets: [number, number, number][] = [
        [-br.rx * 0.42, 4, 0.92],
        [0, -6, 1.08],
        [br.rx * 0.42, 6, 0.94],
      ];
      for (const [ox, oy, scMul] of offsets) {
        const spr = new Sprite(brTex);
        spr.anchor.set(0.5, 0.82);
        const baseScale = (92 / Math.max(1, brTex.height)) * scMul;
        spr.scale.set(baseScale);
        spr.position.set(br.x + ox, br.y + oy);
        spr.zIndex = br.y + oy + 8;
        this.entityLayer.addChild(spr);
        this.brushNodes.push({
          zoneId: br.id,
          x: br.x + ox,
          y: br.y + oy,
          spr,
          baseScale,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    // 5. Depth-Sorted 3D Pine & Crystal Cliff Props along Jungle Borders (Real Y-Depth!)
    const treeTex = b.moba.tree3d;
    const treePlacements: [number, number, number, number][] = [
      [530, 560, 160, 1],
      [620, 1020, 145, -1],
      [1040, 1340, 155, 1],
      [1495, 445, 155, -1],
      [1975, 760, 150, 1],
      [2050, 1250, 160, -1],
      [1260, 390, 140, 1],
      [1350, 1430, 145, -1],
    ];
    for (const [tx, ty, targetH, flip] of treePlacements) {
      const sp = new Sprite(treeTex);
      sp.anchor.set(0.5, 0.86);
      const sc = targetH / Math.max(1, treeTex.height);
      sp.scale.set(sc * flip, sc);
      sp.position.set(tx, ty);
      sp.zIndex = ty;
      this.entityLayer.addChild(sp);
    }

    // 6. Floating Ambient Rift Fireflies & River Mist Sparkles
    this.motes = [];
    const moteColors = [0x38bdf8, 0x5cff9d, 0xf0abfc, 0xffd43b];
    for (let i = 0; i < 42; i++) {
      const spr = new Sprite(b.glowTex);
      spr.anchor.set(0.5);
      const sz = 10 + Math.random() * 16;
      spr.width = spr.height = sz;
      spr.tint = moteColors[i % moteColors.length];
      spr.blendMode = 'add';
      spr.alpha = 0.25 + Math.random() * 0.35;
      const mx = Math.random() * RIFT_W;
      const my = Math.random() * RIFT_H;
      spr.position.set(mx, my);
      this.vfxLayer.addChild(spr);
      this.motes.push({
        spr,
        x: mx,
        y: my,
        vx: (Math.random() - 0.5) * 24,
        vy: -10 - Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnStructures(): void {
    const b = this.bundle!;
    for (const spec of INITIAL_STRUCTURES) {
      const root = new Container();
      const rangeGfx = new Graphics();
      const isNexus = spec.kind === 'nexus';
      const col = spec.team === 'blue' ? 0x00e5ff : 0xff2442;

      const baseShadow = new Graphics()
        .ellipse(0, 8, isNexus ? 86 : 48, isNexus ? 36 : 20)
        .fill({ color: 0x000000, alpha: 0.54 });

      const tex = isNexus
        ? spec.team === 'blue' ? b.moba.nexusBlue : b.moba.nexusRed
        : spec.team === 'blue' ? b.moba.turretBlue : b.moba.turretRed;

      const spr = new Sprite(tex);
      spr.anchor.set(0.5, isNexus ? 0.78 : 0.88);
      const targetH = isNexus ? 215 : 168;
      spr.scale.set(targetH / Math.max(1, tex.height));

      const orb = new Sprite(b.glowTex);
      orb.anchor.set(0.5);
      orb.position.set(0, isNexus ? -74 : -124);
      orb.width = orb.height = isNexus ? 170 : 108;
      orb.tint = col;
      orb.blendMode = 'add';
      orb.alpha = 0.52;

      const hpGfx = new Graphics();
      root.addChild(rangeGfx, baseShadow, spr, orb, hpGfx);
      root.position.set(spec.x, spec.y);
      root.zIndex = spec.y;
      this.entityLayer.addChild(root);

      this.structures.push({
        ...spec,
        hp: spec.maxHp,
        atkCd: 0,
        alive: true,
        target: null,
        hurtT: 0,
        root,
        spr,
        orb,
        hpGfx,
        rangeGfx,
      });
    }
  }

  private spawnJungleCamps(): void {
    const b = this.bundle!;
    for (const c of JUNGLE_CAMPS) {
      const root = new Container();
      const sh = new Graphics()
        .ellipse(0, 8, c.kind === 'baron' ? 76 : 44, c.kind === 'baron' ? 28 : 18)
        .fill({ color: 0x000000, alpha: 0.56 });

      const tex =
        c.kind === 'baron'
          ? b.moba.baron3d
          : c.kind === 'blue_buff'
            ? b.moba.golemBlue
            : b.moba.golemRed;

      const spr = new Sprite(tex);
      spr.anchor.set(0.5, 0.88);
      const drawH = c.kind === 'baron' ? 210 : 138;
      spr.scale.set(drawH / Math.max(1, tex.height));

      const hpGfx = new Graphics();
      const lbl = new Text({
        text: c.kind === 'baron' ? '🐉 深渊大龙 · ECLIPSE BARON' : c.kind === 'blue_buff' ? '🔵 蔚蓝魔像 (蓝Buff)' : '🔴 绯红魔像 (红Buff)',
        style: new TextStyle({
          fontFamily: '"PingFang SC", ui-monospace, sans-serif',
          fontSize: 11.5,
          fontWeight: '900',
          fill: c.kind === 'baron' ? '#f0abfc' : c.kind === 'blue_buff' ? '#38bdf8' : '#ff6b81',
          stroke: { color: '#040308', width: 3.2 },
        }),
      });
      lbl.anchor.set(0.5, 1);
      lbl.position.set(0, c.kind === 'baron' ? -198 : -136);

      root.addChild(sh, spr, hpGfx, lbl);
      root.position.set(c.x, c.y);
      root.zIndex = c.y;
      this.entityLayer.addChild(root);

      this.camps.push({
        ...c,
        homeX: c.x,
        homeY: c.y,
        hp: c.maxHp,
        respawnT: 0,
        alive: true,
        atkCd: 0,
        aggro: null,
        hurtT: 0,
        root,
        spr,
        hpGfx,
      });
    }
  }

  private spawnChampions(): void {
    const playerHero = this.cfg.heroId;
    const others = HERO_ORDER.filter((h) => h !== playerHero);
    // Assign 4v4 lanes: Player goes Mid; allies cover Top, Mid-support/Roam, Bot; enemies mirror all 4!
    const blueRoster: { heroId: HeroId; lane: LaneId; isPlayer: boolean }[] = [
      { heroId: playerHero, lane: 'mid', isPlayer: true },
      { heroId: others[0], lane: 'top', isPlayer: false },
      { heroId: others[1], lane: 'bot', isPlayer: false },
      { heroId: others[2], lane: 'mid', isPlayer: false },
    ];
    const redRoster: { heroId: HeroId; lane: LaneId; isPlayer: boolean }[] = [
      { heroId: playerHero, lane: 'mid', isPlayer: false },
      { heroId: others[0], lane: 'top', isPlayer: false },
      { heroId: others[1], lane: 'bot', isPlayer: false },
      { heroId: others[2], lane: 'mid', isPlayer: false },
    ];

    blueRoster.forEach((r, idx) => {
      const ch = this.createChampion(r.heroId, 'blue', r.lane, r.isPlayer, idx);
      this.champs.push(ch);
      if (r.isPlayer) this.player = ch;
    });
    redRoster.forEach((r, idx) => {
      const ch = this.createChampion(r.heroId, 'red', r.lane, false, idx);
      this.champs.push(ch);
    });
  }

  private createChampion(heroId: HeroId, team: MobaTeam, lane: LaneId, isPlayer: boolean, idx: number): ChampionEntity {
    const b = this.bundle!;
    const kit = MOBA_HERO_KITS[heroId];
    const base = FOUNTAINS[team];
    const ang = (idx / 4) * Math.PI * 2;
    const sx = base.x + Math.cos(ang) * 65;
    const sy = base.y + Math.sin(ang) * 50;

    const root = new Container();
    const shadow = new Graphics();
    const tex3d = b.moba.hero3d[heroId];
    const spr = new Sprite(this.use3DModels ? tex3d : b.heroFrames[heroId][0]);
    spr.anchor.set(this.use3DModels ? 0.5 : ASSETS_MANIFEST.heroes.anchorRatio, 0.94);
    const sc = this.use3DModels ? 114 / Math.max(1, tex3d.height) : 104 / ASSETS_MANIFEST.heroes.cellH;
    spr.scale.set(sc);
    if (team === 'red') spr.tint = 0xffccd6;

    const hpGfx = new Graphics();
    const lvTxt = new Text({
      text: '1',
      style: new TextStyle({
        fontFamily: 'ui-monospace, sans-serif',
        fontSize: 10,
        fontWeight: '900',
        fill: '#ffd43b',
        stroke: { color: '#040308', width: 2.5 },
      }),
    });
    lvTxt.anchor.set(0.5);

    root.addChild(shadow, spr, hpGfx, lvTxt);
    root.position.set(sx, sy);
    root.zIndex = sy;
    this.entityLayer.addChild(root);

    const ch: ChampionEntity = {
      id: `${team}_${heroId}_${idx}`,
      heroId,
      kit,
      team,
      lane,
      isPlayer,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      facing: team === 'blue' ? 1 : -1,
      lv: 1,
      exp: 0,
      nextExp: 180,
      hp: kit.baseHp,
      maxHp: kit.baseHp,
      mp: kit.baseMp,
      maxMp: kit.baseMp,
      shield: 0,
      gold: 500, // Classic LoL 500G starting gold!
      kills: 0,
      deaths: 0,
      assists: 0,
      cs: 0,
      killStreak: 0,
      multiKill: 0,
      multiKillT: 0,
      skillPoints: 1, // Plus Q starts at Lv.1 so instant combat works smoothly!
      skillLevels: [1, 0, 0, 0],
      skillCds: [0, 0, 0, 0],
      flashCd: 0,
      igniteCd: 0,
      atkCd: 0,
      atkAnimT: 0,
      recallT: 0,
      respawnT: 0,
      stunT: 0,
      slowT: 0,
      burnT: 0,
      burnDmg: 0,
      burnBy: null,
      wBuffT: 0,
      blueBuffT: 0,
      redBuffT: 0,
      baronBuffT: 0,
      inBrush: false,
      items: [],
      moveTarget: null,
      attackTarget: null,
      lastDamagedBy: null,
      lastDamagedAt: 0,
      runPhase: 0,
      hurtT: 0,
      root,
      spr,
      shadow,
      hpGfx,
      lvTxt,
    };
    this.recalcChampStats(ch);
    return ch;
  }

  private getChampComputed(ch: ChampionEntity) {
    let atk = ch.kit.baseAtk + (ch.lv - 1) * ch.kit.atkPerLv;
    let maxHp = ch.kit.baseHp + (ch.lv - 1) * ch.kit.hpPerLv;
    let speed = ch.kit.baseSpeed;
    let atkSpd = 1.0 + (ch.lv - 1) * 0.03;
    let crit = 0.08;
    let lifesteal = 0;
    let skillDmg = 1.0;
    let cdr = 0;
    let armor = 0;

    for (const it of ch.items) {
      if (it.atk) atk += it.atk;
      if (it.maxHp) maxHp += it.maxHp;
      if (it.speed) speed += it.speed;
      if (it.attackSpeed) atkSpd += it.attackSpeed;
      if (it.crit) crit += it.crit;
      if (it.lifesteal) lifesteal += it.lifesteal;
      if (it.skillDmg) skillDmg += it.skillDmg;
      if (it.cdr) cdr += it.cdr;
      if (it.armor) armor += it.armor;
    }
    if (ch.wBuffT > 0) {
      speed += 75;
      atkSpd += 0.35;
      if (ch.heroId === 'crimson') { atk = Math.round(atk * 1.3); lifesteal += 0.22; }
    }
    if (ch.blueBuffT > 0) cdr += 0.20;
    if (ch.baronBuffT > 0) atk = Math.round(atk * 1.35);
    if (ch.slowT > 0) speed *= 0.62;

    return {
      atk,
      maxHp,
      speed,
      atkCd: Math.max(0.32, 0.92 / atkSpd),
      crit: Math.min(0.85, crit),
      lifesteal,
      skillDmg,
      cdrMul: Math.max(0.45, 1 - cdr),
      armor: Math.min(0.55, armor),
    };
  }

  private recalcChampStats(ch: ChampionEntity): void {
    const st = this.getChampComputed(ch);
    ch.maxHp = st.maxHp;
    ch.maxMp = ch.kit.baseMp + (ch.lv - 1) * 28;
    if (ch.hp > ch.maxHp) ch.hp = ch.maxHp;
  }

  // =========================================================================
  // 2. INPUTS (LoL Right-Click + WASD + Q/W/E/R + D Flash / F Ignite / B Recall)
  // =========================================================================
  private getMouseWorld(): { x: number; y: number } {
    return { x: this.camX + this.mouseScreenX, y: this.camY + this.mouseScreenY };
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.app) return;
    const r = this.app.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - r.left;
    this.mouseScreenY = e.clientY - r.top;
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.ended || !this.player || this.player.respawnT > 0) return;
    this.handleMouseMove(e);
    const mw = this.getMouseWorld();

    if (e.button === 2) {
      // Classic LoL Right-Click: Lock enemy target OR Move to ground!
      this.player.recallT = 0;
      const clickedEnemy = this.findEnemyNearPoint(this.player.team, mw.x, mw.y, 64);
      if (clickedEnemy) {
        this.player.attackTarget = clickedEnemy;
        this.player.moveTarget = null;
        this.ripples.push({ x: mw.x, y: mw.y, r: 8, color: 0xff3858, life: 0.4 });
      } else {
        this.player.attackTarget = null;
        this.player.moveTarget = { x: clamp(mw.x, 55, RIFT_W - 55), y: clamp(mw.y, 55, RIFT_H - 55) };
        this.ripples.push({ x: mw.x, y: mw.y, r: 8, color: 0x5cff9d, life: 0.42 });
      }
    } else if (e.button === 0) {
      // Left-Click: Smart attack-move toward cursor!
      const clickedEnemy = this.findEnemyNearPoint(this.player.team, mw.x, mw.y, 90);
      if (clickedEnemy) {
        this.player.attackTarget = clickedEnemy;
        this.player.recallT = 0;
      } else {
        this.playerSmartAttack(false);
      }
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.ended) return;
    this.keys.add(e.code);
    if (e.repeat || !this.player || this.player.respawnT > 0) return;
    if (e.code === 'KeyQ') this.tryCastSkill(this.player, 0);
    else if (e.code === 'KeyW') this.tryCastSkill(this.player, 1);
    else if (e.code === 'KeyE') this.tryCastSkill(this.player, 2);
    else if (e.code === 'KeyR') this.tryCastSkill(this.player, 3);
    else if (e.code === 'KeyD') this.tryFlash(this.player);
    else if (e.code === 'KeyF') this.tryIgnite(this.player);
    else if (e.code === 'KeyB') this.tryRecall(this.player);
    else if (e.code === 'KeyA') this.playerSmartAttack(false);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private playerSmartAttack(prioritizeStructure: boolean): void {
    const p = this.player;
    if (!p || p.respawnT > 0 || p.stunT > 0) return;
    p.recallT = 0;
    const range = p.kit.attackRange + 140;
    let best: CombatUnit | null = null;
    if (prioritizeStructure) {
      best = this.findNearestEnemy(p.team, p.x, p.y, range + 90, 'struct') || this.findNearestEnemy(p.team, p.x, p.y, range, 'minion');
    }
    if (!best) {
      best =
        this.findNearestEnemy(p.team, p.x, p.y, range, 'champ') ||
        this.findNearestEnemy(p.team, p.x, p.y, range, 'minion') ||
        this.findNearestEnemy(p.team, p.x, p.y, range + 60, 'struct') ||
        this.findNearestEnemy(p.team, p.x, p.y, range + 40, 'jungle');
    }
    if (best) {
      p.attackTarget = best;
      const pos = this.getUnitPos(best);
      if (dist(p.x, p.y, pos.x, pos.y) <= p.kit.attackRange + 32) {
        this.performBasicAttack(p, best);
      }
    }
  }

  // =========================================================================
  // 3. CHAMPION SKILLS (Q/W/E/R), SUMMONER SPELLS (D/F) & RECALL (B)
  // =========================================================================
  private getAimPoint(ch: ChampionEntity, range: number): { x: number; y: number } {
    if (ch.isPlayer && Math.hypot(this.touchMoveX, this.touchMoveY) < 0.1) {
      const mw = this.getMouseWorld();
      const d = dist(ch.x, ch.y, mw.x, mw.y);
      if (d > 8 && d < 1200) {
        const clamped = Math.min(range || 320, d);
        const a = Math.atan2(mw.y - ch.y, mw.x - ch.x);
        return { x: ch.x + Math.cos(a) * clamped, y: ch.y + Math.sin(a) * clamped };
      }
    }
    // Smart aim toward nearest enemy hero or minion (for AI & Mobile Touch!)
    const tgt =
      this.findNearestEnemy(ch.team, ch.x, ch.y, (range || 320) + 120, 'champ') ||
      this.findNearestEnemy(ch.team, ch.x, ch.y, (range || 320) + 60, 'minion') ||
      this.findNearestEnemy(ch.team, ch.x, ch.y, (range || 320) + 60, 'jungle');
    if (tgt) return this.getUnitPos(tgt);
    return { x: ch.x + ch.facing * (range || 240), y: ch.y };
  }

  private tryCastSkill(ch: ChampionEntity, slot: 0 | 1 | 2 | 3): void {
    if (!ch || ch.respawnT > 0 || ch.stunT > 0) return;
    let sLv = ch.skillLevels[slot];
    // Auto-unlock basic skills if player clicks them with spare SP for smooth UX!
    if (sLv <= 0 && ch.skillPoints > 0 && (slot < 3 || ch.lv >= 4)) {
      ch.skillLevels[slot] = 1;
      ch.skillPoints--;
      sLv = 1;
    }
    if (sLv <= 0) {
      if (ch.isPlayer) this.spawnFloat(ch.x, ch.y - 70, slot === 3 ? 'R 技能 Lv.4 解锁!' : '请先点击 + 学习该技能', '#94a3b8');
      return;
    }
    const sk = ch.kit.skills[slot];
    if (ch.skillCds[slot] > 0) return;
    if (ch.mp < sk.mp) {
      if (ch.isPlayer) this.spawnFloat(ch.x, ch.y - 70, '蓝量不足!', '#38bdf8');
      return;
    }

    const st = this.getChampComputed(ch);
    ch.mp -= sk.mp;
    ch.skillCds[slot] = sk.cd * st.cdrMul * Math.max(0.75, 1 - (sLv - 1) * 0.06);
    ch.recallT = 0;
    ch.atkAnimT = 0.28;
    const aim = this.getAimPoint(ch, sk.range || 280);
    const ang = Math.atan2(aim.y - ch.y, aim.x - ch.x);
    if (Math.abs(aim.x - ch.x) > 4) ch.facing = aim.x >= ch.x ? 1 : -1;
    const pow = st.skillDmg * (1 + (sLv - 1) * 0.22);

    if (ch.isPlayer) {
      playSfx(sk.isUlt ? 'ult' : 'crit', this.cfg.audioEnabled);
      vibrate(sk.isUlt ? [22, 30, 38] : 12, this.cfg.hapticsEnabled);
      if (sk.isUlt) {
        this.fxShock = 1.0;
        this.fxChroma = 0.85;
        this.shake = 16;
      }
    }

    // ---- HERO-SPECIFIC MOBA SKILL IMPLEMENTATIONS ----
    if (slot === 0) {
      // [Q] Primary Poke / Dash
      if (ch.heroId === 'cyber') {
        const sx = ch.x; const sy = ch.y;
        const nx = clamp(ch.x + Math.cos(ang) * 245, 55, RIFT_W - 55);
        const ny = clamp(ch.y + Math.sin(ang) * 245, 55, RIFT_H - 55);
        ch.x = nx; ch.y = ny;
        this.turretBeams.push({ x1: sx, y1: sy - 24, x2: nx, y2: ny - 24, color: 0x00e5ff, life: 0.28 });
        this.damageEnemiesInArea(ch, (sx + nx) * 0.5, (sy + ny) * 0.5, 145, Math.round((85 + st.atk * 1.15) * pow));
      } else if (ch.heroId === 'crimson') {
        this.spawnProjectile({
          team: ch.team, owner: ch, x: ch.x, y: ch.y - 18, vx: Math.cos(ang) * 660, vy: Math.sin(ang) * 660,
          speed: 660, dmg: Math.round((80 + st.atk * 1.1) * pow), r: 34, life: 0.65, color: 0xff2442, pierce: true, hitSet: new Set(), lifestealPct: 0.35,
        });
      } else if (ch.heroId === 'frost') {
        this.spawnProjectile({
          team: ch.team, owner: ch, x: ch.x, y: ch.y - 18, vx: Math.cos(ang) * 720, vy: Math.sin(ang) * 720,
          speed: 720, dmg: Math.round((78 + st.atk * 1.05) * pow), r: 22, life: 0.72, color: 0x7dd3fc, slowSec: 2.2,
        });
      } else {
        for (let k = -1; k <= 1; k++) {
          const a2 = ang + k * 0.22;
          this.spawnProjectile({
            team: ch.team, owner: ch, x: ch.x, y: ch.y - 18, vx: Math.cos(a2) * 580, vy: Math.sin(a2) * 580,
            speed: 580, dmg: Math.round((46 + st.atk * 0.65) * pow), r: 16, life: 0.85, color: 0x18f2a8, burnSec: 2.5,
          });
        }
      }
      return;
    }

    if (slot === 1) {
      // [W] Defensive Shield / Steroid / Blink
      ch.wBuffT = 3.8;
      if (ch.heroId === 'cyber') {
        ch.shield = Math.min(ch.maxHp * 0.6, ch.shield + Math.round((130 + ch.lv * 18) * pow));
        this.ripples.push({ x: ch.x, y: ch.y, r: 20, color: 0x00e5ff, life: 0.4 });
      } else if (ch.heroId === 'crimson') {
        this.ripples.push({ x: ch.x, y: ch.y, r: 24, color: 0xff2442, life: 0.45 });
        this.spawnFloat(ch.x, ch.y - 76, '🩸 嗜血狂怒!', '#ff4d6d');
      } else if (ch.heroId === 'frost') {
        ch.shield = Math.min(ch.maxHp * 0.6, ch.shield + Math.round((150 + ch.lv * 20) * pow));
        this.spawnZone({ team: ch.team, owner: ch, kind: 'frost_nova', x: ch.x, y: ch.y, r: 175, life: 0.55, maxLife: 0.55, tick: 0.02, dmg: Math.round((68 + st.atk * 0.8) * pow), stunSec: 1.2, color: 0xbae6fd });
      } else {
        ch.x = clamp(ch.x + Math.cos(ang) * 165, 55, RIFT_W - 55);
        ch.y = clamp(ch.y + Math.sin(ang) * 165, 55, RIFT_H - 55);
        this.ripples.push({ x: ch.x, y: ch.y, r: 18, color: 0x18f2a8, life: 0.4 });
      }
      return;
    }

    if (slot === 2) {
      // [E] Crowd Control / Area Zone
      if (ch.heroId === 'cyber') {
        this.spawnZone({ team: ch.team, owner: ch, kind: 'vortex', x: aim.x, y: aim.y, r: 155, life: 1.8, maxLife: 1.8, tick: 0.1, dmg: Math.round((34 + st.atk * 0.42) * pow), pull: true, slowSec: 1.4, color: 0x00e5ff });
      } else if (ch.heroId === 'crimson') {
        // Crimson Hook Pull!
        this.ripples.push({ x: aim.x, y: aim.y, r: 22, color: 0xff2442, life: 0.45 });
        const victims = this.findEnemiesInArea(ch.team, aim.x, aim.y, 165);
        for (const u of victims) {
          if (u.uType === 'champ') {
            u.ref.x = lerp(u.ref.x, ch.x + Math.cos(ang) * 65, 0.82);
            u.ref.y = lerp(u.ref.y, ch.y + Math.sin(ang) * 65, 0.82);
            u.ref.stunT = Math.max(u.ref.stunT, 0.9);
          }
          this.applyDamage(ch, u, Math.round((95 + st.atk * 1.0) * pow), false);
        }
      } else if (ch.heroId === 'frost') {
        this.spawnZone({ team: ch.team, owner: ch, kind: 'blizzard', x: aim.x, y: aim.y, r: 170, life: 2.2, maxLife: 2.2, tick: 0.15, dmg: Math.round((38 + st.atk * 0.48) * pow), slowSec: 1.8, color: 0x7dd3fc });
      } else {
        this.spawnZone({ team: ch.team, owner: ch, kind: 'torii', x: aim.x, y: aim.y, r: 160, life: 2.2, maxLife: 2.2, tick: 0.15, dmg: Math.round((36 + st.atk * 0.48) * pow), slowSec: 1.4, color: 0x18f2a8 });
      }
      return;
    }

    // [R] ULTIMATE ABILITY!
    this.spawnFloat(ch.x, ch.y - 84, `👑 ${sk.name}!`, ch.kit.accent);
    this.spawnBurst(aim.x, aim.y - 18, this.bundle!.ultVfx[ch.heroId], ch.kit.hex, 0.55, 1.35, 0.52, 2.2);
    if (ch.heroId === 'cyber') {
      this.spawnZone({ team: ch.team, owner: ch, kind: 'orbital', x: aim.x, y: aim.y, r: 220, life: 1.25, maxLife: 1.25, tick: 0.08, dmg: Math.round((95 + st.atk * 1.15) * pow), stunSec: 1.25, color: 0x00e5ff });
    } else if (ch.heroId === 'crimson') {
      this.ripples.push({ x: aim.x, y: aim.y, r: 40, color: 0xff2442, life: 0.65 });
      const victims = this.findEnemiesInArea(ch.team, aim.x, aim.y, 210);
      for (const u of victims) {
        const missingRatio = u.uType === 'champ' ? 1 - u.ref.hp / Math.max(1, u.ref.maxHp) : 0.25;
        const dmg = Math.round((190 + st.atk * 2.1) * pow * (1 + missingRatio * 0.85));
        this.applyDamage(ch, u, dmg, true);
        if (u.uType === 'champ' && u.ref.hp <= 0) {
          ch.hp = Math.min(ch.maxHp, ch.hp + Math.round(ch.maxHp * 0.35));
        }
      }
    } else if (ch.heroId === 'frost') {
      this.spawnZone({ team: ch.team, owner: ch, kind: 'frost_nova', x: aim.x, y: aim.y, r: 245, life: 0.9, maxLife: 0.9, tick: 0.05, dmg: Math.round((210 + st.atk * 2.0) * pow), stunSec: 1.8, color: 0xbae6fd });
    } else {
      const enemies = this.findEnemiesInArea(ch.team, ch.x, ch.y, 540);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tgt = enemies.length > 0 ? enemies[i % enemies.length] : undefined;
        this.spawnProjectile({
          team: ch.team, owner: ch, x: ch.x + Math.cos(a) * 32, y: ch.y + Math.sin(a) * 24 - 16,
          vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, speed: 520,
          dmg: Math.round((78 + st.atk * 0.92) * pow), r: 16, life: 2.2, color: 0x18f2a8, homingTarget: tgt, burnSec: 3.0,
        });
      }
    }
  }

  private tryFlash(ch: ChampionEntity): void {
    if (!ch || ch.respawnT > 0 || ch.stunT > 0 || ch.flashCd > 0) return;
    ch.flashCd = 18.0;
    ch.recallT = 0;
    const aim = this.getAimPoint(ch, 260);
    const ang = Math.atan2(aim.y - ch.y, aim.x - ch.x);
    this.ripples.push({ x: ch.x, y: ch.y, r: 14, color: 0xffd43b, life: 0.4 });
    ch.x = clamp(ch.x + Math.cos(ang) * 255, 55, RIFT_W - 55);
    ch.y = clamp(ch.y + Math.sin(ang) * 255, 55, RIFT_H - 55);
    this.ripples.push({ x: ch.x, y: ch.y, r: 18, color: 0xffd43b, life: 0.45 });
    if (ch.isPlayer) {
      playSfx('dash', this.cfg.audioEnabled);
      vibrate(14, this.cfg.hapticsEnabled);
      this.spawnFloat(ch.x, ch.y - 74, '⚡ 闪现 FLASH!', '#ffd43b');
    }
  }

  private tryIgnite(ch: ChampionEntity): void {
    if (!ch || ch.respawnT > 0 || ch.igniteCd > 0) return;
    const tgt = this.findNearestEnemy(ch.team, ch.x, ch.y, 440, 'champ');
    if (!tgt || tgt.uType !== 'champ') {
      if (ch.isPlayer) this.spawnFloat(ch.x, ch.y - 70, '范围内无敌方英雄!', '#94a3b8');
      return;
    }
    ch.igniteCd = 16.0;
    tgt.ref.burnT = 4.0;
    tgt.ref.burnDmg = 28 + ch.lv * 9;
    tgt.ref.burnBy = ch;
    this.ripples.push({ x: tgt.ref.x, y: tgt.ref.y, r: 16, color: 0xff6b35, life: 0.5 });
    if (ch.isPlayer) {
      playSfx('crit', this.cfg.audioEnabled);
      this.spawnFloat(tgt.ref.x, tgt.ref.y - 76, '🔥 引燃 IGNITE!', '#ff6b35');
    }
  }

  private tryRecall(ch: ChampionEntity): void {
    if (!ch || ch.respawnT > 0 || ch.stunT > 0 || ch.recallT > 0) return;
    ch.moveTarget = null;
    ch.attackTarget = null;
    ch.recallT = 2.4;
    if (ch.isPlayer) {
      playSfx('deflect', this.cfg.audioEnabled);
      this.spawnFloat(ch.x, ch.y - 74, '🌀 正在回城...', '#38bdf8');
    }
  }

  // =========================================================================
  // 4. MAIN 60-144 FPS MOBA SIMULATION LOOP
  // =========================================================================
  private step(dt: number): void {
    if (!this.app || !this.bundle) return;
    if (!this.ended) {
      this.elapsedSec += dt;
      this.passiveGoldAcc += dt * 4.5;
      if (this.passiveGoldAcc >= 1) {
        const gAdd = Math.floor(this.passiveGoldAcc);
        this.passiveGoldAcc -= gAdd;
        for (const ch of this.champs) ch.gold += gAdd;
      }

      // Spawn 3-Lane Minion Waves every 16s
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.waveTimer = 16.0;
        this.waveNum++;
        this.spawnMinionWaves(this.waveNum % 3 === 0);
      }

      this.updateChampions(dt);
      this.updateMinions(dt);
      this.updateStructures(dt);
      this.updateJungleCamps(dt);
      this.updateProjectiles(dt);
      this.updateZones(dt);
    }

    this.shake *= Math.exp(-dt * 12);
    this.fxShock = Math.max(0, this.fxShock - dt * 1.9);
    this.fxChroma = Math.max(0, this.fxChroma - dt * 3.0);

    this.renderVisuals(dt);

    const nowMs = performance.now();
    if (nowMs - this.lastHudMs > 60) {
      this.lastHudMs = nowMs;
      this.pushHud();
    }
  }

  private spawnMinionWaves(withSiege: boolean): void {
    const b = this.bundle!;
    const lanes: LaneId[] = ['top', 'mid', 'bot'];
    for (const team of ['blue', 'red'] as MobaTeam[]) {
      const nexus = this.structures.find((s) => s.team === team && s.kind === 'nexus');
      if (!nexus || !nexus.alive) continue;
      for (const lane of lanes) {
        const wps = LANE_WAYPOINTS[lane];
        const startPt = team === 'blue' ? wps[0] : wps[wps.length - 1];
        const count = withSiege ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const isSiege = withSiege && i === count - 1;
          const isRanged = !isSiege && i === 2;
          const offX = (Math.random() - 0.5) * 52;
          const offY = (Math.random() - 0.5) * 52;
          const root = new Container();
          const shadow = new Graphics();
          const tex = isSiege
            ? b.moba.minionSiege
            : team === 'blue'
              ? b.moba.minionBlue
              : b.moba.minionRed;
          const spr = new Sprite(tex);
          spr.anchor.set(0.5, 0.88);
          const targetH = isSiege ? 68 : isRanged ? 48 : 56;
          const baseScale = targetH / Math.max(1, tex.height);
          spr.scale.set(baseScale);
          if (isSiege && team === 'red') spr.tint = 0xff9fb0;
          else if (isRanged) spr.tint = team === 'blue' ? 0xc8f4ff : 0xffd1da;

          const shRx = isSiege ? 28 : 19;
          shadow.ellipse(0, 4, shRx, shRx * 0.42).fill({ color: 0x000000, alpha: 0.48 });
          shadow.ellipse(0, 4, shRx + 2, shRx * 0.44).stroke({
            color: team === 'blue' ? 0x38bdf8 : 0xff3858,
            width: isSiege ? 2 : 1.2,
            alpha: 0.65,
          });

          const hpGfx = new Graphics();
          root.addChild(shadow, spr, hpGfx);
          root.position.set(startPt.x + offX, startPt.y + offY);
          root.zIndex = startPt.y + offY;
          this.entityLayer.addChild(root);

          const scaleHp = 1 + this.waveNum * 0.05;
          const maxHp = Math.round((isSiege ? 480 : isRanged ? 190 : 280) * scaleHp);
          this.minions.push({
            id: `m_${team}_${lane}_${Math.random().toString(36).slice(2, 7)}`,
            team,
            lane,
            wpIdx: team === 'blue' ? 1 : wps.length - 2,
            isSiege,
            isRanged,
            x: startPt.x + offX,
            y: startPt.y + offY,
            facing: team === 'blue' ? 1 : -1,
            walkPhase: Math.random() * Math.PI * 2,
            baseScale,
            hp: maxHp,
            maxHp,
            atk: Math.round((isSiege ? 32 : isRanged ? 18 : 14) * (1 + this.waveNum * 0.03)),
            range: isSiege ? 195 : isRanged ? 175 : 58,
            atkCd: Math.random() * 0.4,
            atkAnimT: 0,
            hurtT: 0,
            root,
            spr,
            shadow,
            hpGfx,
          });
        }
      }
    }
  }

  private updateChampions(dt: number): void {
    const L = ASSETS_MANIFEST.heroes.layout;
    for (const ch of this.champs) {
      if (ch.respawnT > 0) {
        ch.respawnT -= dt;
        ch.root.visible = false;
        if (ch.respawnT <= 0) {
          const ft = FOUNTAINS[ch.team];
          ch.x = ft.x + (Math.random() - 0.5) * 60;
          ch.y = ft.y + (Math.random() - 0.5) * 50;
          ch.hp = ch.maxHp;
          ch.mp = ch.maxMp;
          ch.shield = 0;
          ch.stunT = 0;
          ch.burnT = 0;
          ch.moveTarget = null;
          ch.attackTarget = null;
          ch.root.visible = true;
          if (ch.isPlayer) this.spawnFloat(ch.x, ch.y - 76, '✨ 复活归来!', '#5cff9d');
        }
        continue;
      }

      // Cooldowns & Buffs
      for (let i = 0; i < 4; i++) ch.skillCds[i] = Math.max(0, ch.skillCds[i] - dt);
      ch.flashCd = Math.max(0, ch.flashCd - dt);
      ch.igniteCd = Math.max(0, ch.igniteCd - dt);
      ch.atkCd = Math.max(0, ch.atkCd - dt);
      ch.atkAnimT = Math.max(0, ch.atkAnimT - dt);
      ch.stunT = Math.max(0, ch.stunT - dt);
      ch.slowT = Math.max(0, ch.slowT - dt);
      ch.wBuffT = Math.max(0, ch.wBuffT - dt);
      ch.blueBuffT = Math.max(0, ch.blueBuffT - dt);
      ch.redBuffT = Math.max(0, ch.redBuffT - dt);
      ch.baronBuffT = Math.max(0, ch.baronBuffT - dt);
      ch.hurtT = Math.max(0, ch.hurtT - dt);
      if (ch.multiKillT > 0) {
        ch.multiKillT -= dt;
        if (ch.multiKillT <= 0) ch.multiKill = 0;
      }

      // Fountain Rapid Heal + Passive Regen
      const ft = FOUNTAINS[ch.team];
      const inFountain = dist(ch.x, ch.y, ft.x, ft.y) <= ft.r;
      if (inFountain) {
        ch.hp = Math.min(ch.maxHp, ch.hp + ch.maxHp * 0.28 * dt);
        ch.mp = Math.min(ch.maxMp, ch.mp + ch.maxMp * 0.35 * dt);
      } else {
        ch.hp = Math.min(ch.maxHp, ch.hp + (2.5 + ch.lv * 0.4) * dt);
        ch.mp = Math.min(ch.maxMp, ch.mp + (ch.blueBuffT > 0 ? 22 : 7.5) * dt);
      }

      // Burn DoT (Ignite / Red Buff / Jade Fire)
      if (ch.burnT > 0) {
        ch.burnT -= dt;
        if (Math.random() < dt * 3) {
          this.applyDamage(ch.burnBy, { uType: 'champ', ref: ch }, Math.round(ch.burnDmg * 0.33), false);
          if (ch.respawnT > 0) continue;
        }
      }

      // Brush Stealth Check
      ch.inBrush = RIFT_BRUSHES.some((b) => Math.abs(ch.x - b.x) < b.rx && Math.abs(ch.y - b.y) < b.ry);

      // Recall Channeling
      if (ch.recallT > 0) {
        ch.recallT -= dt;
        ch.vx = 0; ch.vy = 0;
        if (ch.recallT <= 0) {
          ch.x = ft.x;
          ch.y = ft.y;
          ch.hp = ch.maxHp;
          ch.mp = ch.maxMp;
          this.ripples.push({ x: ch.x, y: ch.y, r: 22, color: 0x00e5ff, life: 0.55 });
          if (ch.isPlayer) playSfx('clear', this.cfg.audioEnabled);
        }
        continue;
      }

      if (ch.stunT > 0) {
        ch.vx = 0; ch.vy = 0;
        continue;
      }

      const st = this.getChampComputed(ch);
      let mx = 0; let my = 0;

      if (ch.isPlayer) {
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
        if (Math.hypot(this.touchMoveX, this.touchMoveY) > 0.1) {
          mx = this.touchMoveX;
          my = this.touchMoveY;
        }
        if (Math.hypot(mx, my) > 0.08) {
          ch.moveTarget = null;
          ch.attackTarget = null;
          const len = Math.hypot(mx, my);
          mx /= len; my /= len;
        } else if (ch.attackTarget && this.isUnitAlive(ch.attackTarget)) {
          const tp = this.getUnitPos(ch.attackTarget);
          const d = dist(ch.x, ch.y, tp.x, tp.y);
          if (d <= ch.kit.attackRange + (ch.attackTarget.uType === 'struct' ? 46 : 18)) {
            if (ch.atkCd <= 0) this.performBasicAttack(ch, ch.attackTarget);
          } else {
            mx = (tp.x - ch.x) / Math.max(1, d);
            my = (tp.y - ch.y) / Math.max(1, d);
          }
        } else if (ch.moveTarget) {
          const d = dist(ch.x, ch.y, ch.moveTarget.x, ch.moveTarget.y);
          if (d < 12) {
            ch.moveTarget = null;
          } else {
            mx = (ch.moveTarget.x - ch.x) / d;
            my = (ch.moveTarget.y - ch.y) / d;
          }
        }
        if (this.touchHoldAttack && ch.atkCd <= 0) {
          this.playerSmartAttack(false);
        }
      } else {
        // Smart AI Champion Brain (Buy items, Lane push, Kite turrets, Teamfight, Retreat when low!)
        const dir = this.runChampionAI(ch, dt);
        mx = dir.mx;
        my = dir.my;
      }

      ch.vx = mx * st.speed;
      ch.vy = my * st.speed;
      ch.x = clamp(ch.x + ch.vx * dt, 52, RIFT_W - 52);
      ch.y = clamp(ch.y + ch.vy * dt, 52, RIFT_H - 52);
      if (Math.abs(ch.vx) > 8) ch.facing = ch.vx > 0 ? 1 : -1;

      // Update Champion Animation (3D Procedural Stride OR 20-Frame 2D Anime Atlas)
      const spd = Math.hypot(ch.vx, ch.vy);
      if (spd > 20) ch.runPhase += dt * 11.5;
      if (this.use3DModels) {
        const tex3d = this.bundle!.moba.hero3d[ch.heroId];
        if (ch.spr.texture !== tex3d) {
          ch.spr.texture = tex3d;
          ch.spr.anchor.set(0.5, 0.94);
        }
      } else {
        const frames = this.bundle!.heroFrames[ch.heroId];
        let fIdx: number = L.idle[Math.floor(this.elapsedSec * 4) % L.idle.length];
        if (ch.atkAnimT > 0) fIdx = L.hit1;
        else if (spd > 20) fIdx = L.run[Math.floor(ch.runPhase) % L.run.length];
        ch.spr.texture = frames[fIdx] || frames[0];
        ch.spr.anchor.set(ASSETS_MANIFEST.heroes.anchorRatio, 0.94);
      }
    }
  }

  private runChampionAI(ch: ChampionEntity, _dt: number): { mx: number; my: number } {
    // Auto-level skills & auto-buy items when affordable
    if (ch.skillPoints > 0) {
      const order: (0 | 1 | 2 | 3)[] = ch.lv >= 4 ? [3, 0, 2, 1] : [0, 2, 1, 0];
      for (const s of order) {
        const maxLv = s === 3 ? 3 : 5;
        if ((s < 3 || ch.lv >= 4) && ch.skillLevels[s] < maxLv) {
          ch.skillLevels[s]++;
          ch.skillPoints--;
          break;
        }
      }
    }
    if (ch.items.length < 6) {
      const nextItem = MOBA_SHOP_ITEMS[ch.items.length];
      if (nextItem && ch.gold >= nextItem.cost) {
        ch.gold -= nextItem.cost;
        ch.items.push(nextItem);
        this.recalcChampStats(ch);
      }
    }

    const ft = FOUNTAINS[ch.team];
    // 1. Retreat cleanly when HP drops below 40% so matches stay tactical instead of feeding!
    if (ch.hp < ch.maxHp * 0.40) {
      const d = dist(ch.x, ch.y, ft.x, ft.y);
      if (d > 140) return { mx: (ft.x - ch.x) / d, my: (ft.y - ch.y) / d };
      return { mx: 0, my: 0 };
    }

    // 2. Danger check: step out of enemy turret range if no allied minions tanking!
    for (const s of this.structures) {
      if (!s.alive || s.team === ch.team || s.kind !== 'turret') continue;
      const dTur = dist(ch.x, ch.y, s.x, s.y);
      if (dTur < s.range + 34) {
        const allyMinionTanking = this.minions.some((m) => m.team === ch.team && m.hp > 0 && dist(m.x, m.y, s.x, s.y) < s.range - 10);
        if (!allyMinionTanking || s.target?.ref === ch) {
          return { mx: (ch.x - s.x) / Math.max(1, dTur), my: (ch.y - s.y) / Math.max(1, dTur) };
        }
      }
    }

    // 3. Engage nearby minions first (real LoL laning!) or enemy champions when safe
    const enemyMinion = this.findNearestEnemy(ch.team, ch.x, ch.y, 330, 'minion');
    const enemyChamp = this.findNearestEnemy(ch.team, ch.x, ch.y, 350, 'champ');
    const enemyStruct = this.findNearestEnemy(ch.team, ch.x, ch.y, 370, 'struct');
    const target = (enemyChamp && ch.hp > ch.maxHp * 0.58) ? enemyChamp : enemyMinion || enemyChamp || enemyStruct;

    if (target) {
      const tp = this.getUnitPos(target);
      const d = dist(ch.x, ch.y, tp.x, tp.y);
      if (target.uType === 'champ' && d < 360) {
        if (ch.skillLevels[3] > 0 && ch.skillCds[3] <= 0 && target.ref.hp < target.ref.maxHp * 0.72) this.tryCastSkill(ch, 3);
        else if (ch.skillLevels[2] > 0 && ch.skillCds[2] <= 0) this.tryCastSkill(ch, 2);
        else if (ch.skillLevels[0] > 0 && ch.skillCds[0] <= 0) this.tryCastSkill(ch, 0);
        else if (ch.skillLevels[1] > 0 && ch.skillCds[1] <= 0 && ch.hp < ch.maxHp * 0.75) this.tryCastSkill(ch, 1);
      } else if (target.uType === 'minion' && ch.skillCds[0] <= 0 && ch.mp > ch.maxMp * 0.45 && d < 280) {
        this.tryCastSkill(ch, 0);
      }

      if (d <= ch.kit.attackRange + (target.uType === 'struct' ? 42 : 14)) {
        if (ch.atkCd <= 0) this.performBasicAttack(ch, target);
        return { mx: 0, my: 0 };
      }
      return { mx: (tp.x - ch.x) / Math.max(1, d), my: (tp.y - ch.y) / Math.max(1, d) };
    }

    // 4. March along assigned lane toward enemy Nexus
    const wps = LANE_WAYPOINTS[ch.lane];
    const ordered = ch.team === 'blue' ? wps : [...wps].reverse();
    let dest = ordered[ordered.length - 1];
    for (let i = 0; i < ordered.length; i++) {
      const wp = ordered[i];
      if (dist(ch.x, ch.y, wp.x, wp.y) > 165) {
        // Pick first waypoint ahead toward enemy nexus
        const enemyNexus = this.structures.find((s) => s.team !== ch.team && s.kind === 'nexus');
        if (enemyNexus && dist(wp.x, wp.y, enemyNexus.x, enemyNexus.y) < dist(ch.x, ch.y, enemyNexus.x, enemyNexus.y)) {
          dest = wp;
          break;
        }
      }
    }
    const d = dist(ch.x, ch.y, dest.x, dest.y);
    if (d < 40) return { mx: 0, my: 0 };
    return { mx: (dest.x - ch.x) / d, my: (dest.y - ch.y) / d };
  }

  private performBasicAttack(ch: ChampionEntity, target: CombatUnit): void {
    const st = this.getChampComputed(ch);
    ch.atkCd = st.atkCd;
    ch.atkAnimT = 0.22;
    const tp = this.getUnitPos(target);
    if (Math.abs(tp.x - ch.x) > 4) ch.facing = tp.x >= ch.x ? 1 : -1;

    const isCrit = Math.random() < st.crit;
    const dmg = Math.round(st.atk * (isCrit ? 1.65 : 1.0));

    if (ch.kit.isRanged) {
      const ang = Math.atan2(tp.y - ch.y, tp.x - ch.x);
      this.spawnProjectile({
        team: ch.team,
        owner: ch,
        x: ch.x,
        y: ch.y - 24,
        vx: Math.cos(ang) * 620,
        vy: Math.sin(ang) * 620,
        speed: 640,
        dmg,
        r: 12,
        life: 0.9,
        color: ch.kit.hex,
        homingTarget: target,
        slowSec: ch.redBuffT > 0 ? 1.5 : 0,
        burnSec: ch.redBuffT > 0 ? 2.5 : 0,
        lifestealPct: st.lifesteal,
      });
    } else {
      this.applyDamage(ch, target, dmg, isCrit);
      // Spawn vivid slash arc VFX burst at strike point!
      this.spawnBurst(
        lerp(ch.x, tp.x, 0.65),
        lerp(ch.y, tp.y, 0.65) - 24,
        this.bundle!.vfx[ch.heroId],
        isCrit ? 0xffd43b : ch.kit.hex,
        0.26,
        isCrit ? 0.68 : 0.48,
        0.22,
        ch.facing * 4.5
      );
      if (st.lifesteal > 0) ch.hp = Math.min(ch.maxHp, ch.hp + Math.round(dmg * st.lifesteal));
      if (ch.redBuffT > 0 && target.uType === 'champ') {
        target.ref.slowT = Math.max(target.ref.slowT, 1.5);
        target.ref.burnT = Math.max(target.ref.burnT, 2.5);
        target.ref.burnDmg = 24;
        target.ref.burnBy = ch;
      }
      if (ch.isPlayer) playSfx('slash', this.cfg.audioEnabled);
    }
  }

  private updateMinions(dt: number): void {
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (m.hp <= 0) {
        this.entityLayer.removeChild(m.root);
        m.root.destroy({ children: true });
        this.minions.splice(i, 1);
        continue;
      }
      m.atkCd = Math.max(0, m.atkCd - dt);
      m.atkAnimT = Math.max(0, m.atkAnimT - dt);
      m.hurtT = Math.max(0, m.hurtT - dt);

      const tgt =
        this.findNearestEnemy(m.team, m.x, m.y, 210, 'minion') ||
        this.findNearestEnemy(m.team, m.x, m.y, 210, 'struct') ||
        this.findNearestEnemy(m.team, m.x, m.y, 190, 'champ');

      if (tgt) {
        const tp = this.getUnitPos(tgt);
        const d = dist(m.x, m.y, tp.x, tp.y);
        if (Math.abs(tp.x - m.x) > 3) m.facing = tp.x >= m.x ? 1 : -1;
        if (d <= m.range + (tgt.uType === 'struct' ? 38 : 14)) {
          if (m.atkCd <= 0) {
            m.atkCd = 1.15;
            m.atkAnimT = 0.22;
            if (m.isRanged || m.isSiege) {
              this.spawnProjectile({
                team: m.team, owner: null, x: m.x, y: m.y - 22, vx: 0, vy: 0, speed: 480,
                dmg: m.atk, r: m.isSiege ? 13 : 9, life: 1.0, color: m.team === 'blue' ? 0x38bdf8 : 0xff3858, homingTarget: tgt,
              });
            } else {
              this.applyDamage(null, tgt, m.atk, false);
            }
          }
          continue;
        }
        const vx = ((tp.x - m.x) / Math.max(1, d)) * 128;
        const vy = ((tp.y - m.y) / Math.max(1, d)) * 128;
        m.x += vx * dt;
        m.y += vy * dt;
        m.walkPhase += dt * 9.5;
      } else {
        const wps = LANE_WAYPOINTS[m.lane];
        const wp = wps[clamp(m.wpIdx, 0, wps.length - 1)];
        const d = dist(m.x, m.y, wp.x, wp.y);
        if (d < 46) {
          m.wpIdx = m.team === 'blue' ? Math.min(wps.length - 1, m.wpIdx + 1) : Math.max(0, m.wpIdx - 1);
        } else {
          const vx = ((wp.x - m.x) / d) * 134;
          const vy = ((wp.y - m.y) / d) * 134;
          if (Math.abs(vx) > 4) m.facing = vx >= 0 ? 1 : -1;
          m.x += vx * dt;
          m.y += vy * dt;
          m.walkPhase += dt * 10;
        }
      }
    }
  }

  private updateStructures(dt: number): void {
    for (const s of this.structures) {
      if (!s.alive) continue;
      s.hurtT = Math.max(0, s.hurtT - dt);
      if (s.kind !== 'turret') continue;
      s.atkCd = Math.max(0, s.atkCd - dt);

      // Validate current target
      if (s.target) {
        if (!this.isUnitAlive(s.target)) s.target = null;
        else {
          const tp = this.getUnitPos(s.target);
          if (dist(s.x, s.y, tp.x, tp.y) > s.range + 20) s.target = null;
        }
      }

      // LoL Turret Aggro: Prioritize minions unless an enemy champ attacks an allied champ inside range!
      if (!s.target) {
        s.target =
          this.findNearestEnemy(s.team, s.x, s.y, s.range, 'minion') ||
          this.findNearestEnemy(s.team, s.x, s.y, s.range, 'champ');
      }

      if (s.target && s.atkCd <= 0) {
        s.atkCd = 1.05;
        const tp = this.getUnitPos(s.target);
        this.turretBeams.push({
          x1: s.x,
          y1: s.y - 124,
          x2: tp.x,
          y2: tp.y - 26,
          color: s.team === 'blue' ? 0x00e5ff : 0xff2442,
          life: 0.28,
        });
        this.spawnBurst(tp.x, tp.y - 26, this.bundle!.glowTex, s.team === 'blue' ? 0x00e5ff : 0xff2442, 0.45, 1.35, 0.24, 0);
        this.applyDamage(null, s.target, s.atk, false);
        if (s.target.uType === 'champ' && s.target.ref.isPlayer) {
          playSfx('hurt', this.cfg.audioEnabled);
        }
      }
    }
  }

  private updateJungleCamps(dt: number): void {
    for (const c of this.camps) {
      c.hurtT = Math.max(0, c.hurtT - dt);
      if (!c.alive) {
        c.respawnT -= dt;
        c.root.visible = false;
        if (c.respawnT <= 0) {
          c.alive = true;
          c.hp = c.maxHp;
          c.x = c.homeX;
          c.y = c.homeY;
          c.aggro = null;
          c.root.visible = true;
        }
        continue;
      }

      c.atkCd = Math.max(0, c.atkCd - dt);
      if (c.aggro && (c.aggro.respawnT > 0 || dist(c.x, c.y, c.aggro.x, c.aggro.y) > 360 || dist(c.x, c.y, c.homeX, c.homeY) > 260)) {
        c.aggro = null;
      }
      if (c.aggro) {
        const d = dist(c.x, c.y, c.aggro.x, c.aggro.y);
        if (d <= (c.kind === 'baron' ? 165 : 88)) {
          if (c.atkCd <= 0) {
            c.atkCd = 1.25;
            this.applyDamage(null, { uType: 'champ', ref: c.aggro }, c.atk, false);
          }
        } else {
          c.x += ((c.aggro.x - c.x) / d) * 145 * dt;
          c.y += ((c.aggro.y - c.y) / d) * 145 * dt;
        }
      } else {
        const dh = dist(c.x, c.y, c.homeX, c.homeY);
        if (dh > 10) {
          c.x += ((c.homeX - c.x) / dh) * 160 * dt;
          c.y += ((c.homeY - c.y) / dh) * 160 * dt;
        }
        c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.08 * dt);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.homingTarget && this.isUnitAlive(pr.homingTarget)) {
        const tp = this.getUnitPos(pr.homingTarget);
        const a = Math.atan2(tp.y - 18 - pr.y, tp.x - pr.x);
        pr.vx = Math.cos(a) * pr.speed;
        pr.vy = Math.sin(a) * pr.speed;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.spr.position.set(pr.x, pr.y);
      if (Math.hypot(pr.vx, pr.vy) > 5) pr.spr.rotation = Math.atan2(pr.vy, pr.vx);

      let dead = pr.life <= 0 || pr.x < 0 || pr.x > RIFT_W || pr.y < 0 || pr.y > RIFT_H;
      if (!dead) {
        if (pr.homingTarget) {
          if (this.isUnitAlive(pr.homingTarget)) {
            const tp = this.getUnitPos(pr.homingTarget);
            if (dist(pr.x, pr.y, tp.x, tp.y - 16) < 28 + pr.r) {
              this.onProjHit(pr, pr.homingTarget);
              dead = true;
            }
          } else {
            dead = true;
          }
        } else {
          const hits = this.findEnemiesInArea(pr.team, pr.x, pr.y + 12, pr.r + 22);
          for (const h of hits) {
            const hid = this.getUnitId(h);
            if (pr.hitSet?.has(hid)) continue;
            this.onProjHit(pr, h);
            if (pr.pierce && pr.hitSet) pr.hitSet.add(hid);
            else { dead = true; break; }
          }
        }
      }

      if (dead) {
        this.vfxLayer.removeChild(pr.spr);
        pr.spr.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private onProjHit(pr: MobaProjectile, target: CombatUnit): void {
    this.applyDamage(pr.owner, target, pr.dmg, false);
    if (pr.owner && pr.lifestealPct && pr.lifestealPct > 0) {
      pr.owner.hp = Math.min(pr.owner.maxHp, pr.owner.hp + Math.round(pr.dmg * pr.lifestealPct));
    }
    if (target.uType === 'champ') {
      if (pr.slowSec) target.ref.slowT = Math.max(target.ref.slowT, pr.slowSec);
      if (pr.burnSec) {
        target.ref.burnT = Math.max(target.ref.burnT, pr.burnSec);
        target.ref.burnDmg = 26;
        target.ref.burnBy = pr.owner;
      }
    }
  }

  private updateZones(dt: number): void {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.life -= dt;
      z.tick -= dt;
      z.spr.rotation = this.elapsedSec * 2.2;
      z.spr.alpha = clamp((z.life / z.maxLife) * 0.85, 0, 0.85);
      if (z.tick <= 0) {
        z.tick = z.kind === 'frost_nova' ? 9.9 : 0.34;
        const enemies = this.findEnemiesInArea(z.team, z.x, z.y, z.r);
        for (const e of enemies) {
          this.applyDamage(z.owner, e, z.dmg, false);
          if (e.uType === 'champ') {
            if (z.pull) {
              e.ref.x = lerp(e.ref.x, z.x, 0.42);
              e.ref.y = lerp(e.ref.y, z.y, 0.42);
            }
            if (z.stunSec) e.ref.stunT = Math.max(e.ref.stunT, z.stunSec);
            if (z.slowSec) e.ref.slowT = Math.max(e.ref.slowT, z.slowSec);
          }
        }
      }
      if (z.life <= 0) {
        this.zoneLayer.removeChild(z.spr);
        z.spr.destroy();
        this.zones.splice(i, 1);
      }
    }
  }

  // =========================================================================
  // 5. DAMAGE, KILLS, TURRET AGGRO, LEVELING & VICTORY RESOLUTION
  // =========================================================================
  private applyDamage(attacker: ChampionEntity | null, target: CombatUnit, rawDmg: number, isCrit: boolean): void {
    if (this.ended) return;

    if (target.uType === 'champ') {
      const v = target.ref;
      if (v.respawnT > 0) return;
      const st = this.getChampComputed(v);
      // Soften non-player AI burst slightly so player skillshots & plays carry the game!
      const aiScale = attacker && !attacker.isPlayer ? 0.72 : 1.0;
      let dmg = Math.max(1, Math.round(rawDmg * aiScale * (1 - st.armor)));
      v.recallT = 0;
      v.hurtT = 0.16;

      // Trigger LoL Turret Aggro if attacker hits an enemy champ under their turret!
      if (attacker && attacker.team !== v.team) {
        v.lastDamagedBy = attacker;
        v.lastDamagedAt = this.elapsedSec;
        for (const tur of this.structures) {
          if (tur.alive && tur.kind === 'turret' && tur.team === v.team && dist(attacker.x, attacker.y, tur.x, tur.y) <= tur.range) {
            tur.target = { uType: 'champ', ref: attacker };
          }
        }
      }

      if (v.shield > 0) {
        const ab = Math.min(v.shield, dmg);
        v.shield -= ab;
        dmg -= ab;
      }
      v.hp -= dmg;
      if (attacker?.isPlayer || v.isPlayer) {
        this.spawnFloat(v.x, v.y - 68, isCrit ? `⚡${dmg}!` : `${dmg}`, v.isPlayer ? '#ff4d6d' : isCrit ? '#ffd43b' : '#fff');
      }

      if (v.hp <= 0) {
        v.hp = 0;
        v.deaths++;
        v.killStreak = 0;
        v.respawnT = 7.5 + v.lv * 1.1;
        const killer = attacker || (this.elapsedSec - v.lastDamagedAt < 7 ? v.lastDamagedBy : null);
        if (v.team === 'red') this.blueKills++;
        else this.redKills++;

        if (killer) {
          killer.kills++;
          killer.killStreak++;
          killer.multiKill = killer.multiKillT > 0 ? killer.multiKill + 1 : 1;
          killer.multiKillT = 8.0;
          const bounty = !this.firstBloodTaken ? 400 : 300;
          killer.gold += bounty;
          this.grantExp(killer, 210 + v.lv * 28);
          // Nearby allies get assist + shared EXP
          for (const ally of this.champs) {
            if (ally !== killer && ally.team === killer.team && ally.respawnT <= 0 && dist(ally.x, ally.y, v.x, v.y) < 520) {
              ally.assists++;
              ally.gold += 110;
              this.grantExp(ally, 95);
            }
          }

          this.cbs.onKillFeed({
            id: `kf_${Date.now()}_${Math.random()}`,
            killer: killer.kit.name,
            victim: v.kit.name,
            killerTeam: killer.team,
          });

          if (!this.firstBloodTaken) {
            this.firstBloodTaken = true;
            playSfx('epic', this.cfg.audioEnabled);
            this.cbs.onAnnounce('🩸 FIRST BLOOD · 一血诞生！', `${killer.kit.name} 击杀了 ${v.kit.name} (+400G)`, '#ff3858');
          } else if (killer.multiKill >= 2) {
            const label = killer.multiKill === 2 ? '🔥 DOUBLE KILL · 双杀！' : killer.multiKill === 3 ? '⚡ TRIPLE KILL · 三杀！' : '👑 QUADRA KILL · 四杀超神！';
            playSfx('epic', this.cfg.audioEnabled);
            this.cbs.onAnnounce(label, `${killer.kit.name} 无人可挡！`, '#ffd43b');
          } else if (killer.isPlayer) {
            playSfx('clear', this.cfg.audioEnabled);
            this.spawnFloat(v.x, v.y - 92, `+${bounty} G 击杀!`, '#ffd43b');
          }
        }
      }
      return;
    }

    if (target.uType === 'minion') {
      const m = target.ref;
      m.hp -= rawDmg;
      m.hurtT = 0.14;
      if (m.hp <= 0) {
        const goldVal = m.isSiege ? 62 : 28;
        if (attacker) {
          attacker.cs++;
          attacker.gold += goldVal;
          if (attacker.isPlayer) {
            playSfx('coin', this.cfg.audioEnabled);
            this.spawnFloat(m.x, m.y - 34, `+${goldVal}G`, '#ffd43b');
          }
        }
        // Grant minion EXP to nearby opposite-team champions
        for (const ch of this.champs) {
          if (ch.team !== m.team && ch.respawnT <= 0 && dist(ch.x, ch.y, m.x, m.y) < 420) {
            this.grantExp(ch, m.isSiege ? 85 : 44);
          }
        }
      }
      return;
    }

    if (target.uType === 'struct') {
      const s = target.ref;
      if (!s.alive) return;
      // Classic LoL Backdoor Protection: 65% damage reduction when no hostile minions are near the turret!
      const hasMinionWave = this.minions.some((m) => m.team !== s.team && m.hp > 0 && dist(m.x, m.y, s.x, s.y) < 330);
      const effDmg = Math.max(1, Math.round(rawDmg * (hasMinionWave ? 1.0 : 0.35)));
      s.hp -= effDmg;
      s.hurtT = 0.16;
      if (attacker?.isPlayer) this.spawnFloat(s.x, s.y - 90, `-${effDmg}`, hasMinionWave ? '#ffd43b' : '#94a3b8');
      if (s.hp <= 0) {
        s.hp = 0;
        s.alive = false;
        s.root.visible = false;
        this.shake = 18;
        this.fxShock = 0.9;
        playSfx('break', this.cfg.audioEnabled);
        if (attacker?.team === 'blue') this.playerTurretsDestroyed++;
        for (const ch of this.champs) {
          if (ch.team !== s.team) {
            ch.gold += 250;
            this.grantExp(ch, 160);
          }
        }
        if (s.kind === 'nexus') {
          this.finishMatch(s.team === 'red');
        } else {
          this.cbs.onAnnounce(`🏰 防御塔摧毁！`, `${s.label}已被夷为平地！（全队 +250G）`, s.team === 'red' ? '#00e5ff' : '#ff3858');
        }
      }
      return;
    }

    if (target.uType === 'jungle') {
      const c = target.ref;
      if (!c.alive) return;
      c.hp -= rawDmg;
      c.hurtT = 0.15;
      if (attacker) c.aggro = attacker;
      if (attacker?.isPlayer) this.spawnFloat(c.x, c.y - 78, `${rawDmg}`, '#f0abfc');
      if (c.hp <= 0) {
        c.alive = false;
        c.respawnT = c.respawnSec;
        c.root.visible = false;
        if (attacker) {
          attacker.cs += 2;
          attacker.gold += c.gold;
          this.grantExp(attacker, c.exp);
          if (c.kind === 'blue_buff') {
            attacker.blueBuffT = 45;
            if (attacker.isPlayer) this.spawnFloat(attacker.x, attacker.y - 84, '🔵 蓝 Buff 激活 (冷却-20%·回蓝!)', '#38bdf8');
          } else if (c.kind === 'red_buff') {
            attacker.redBuffT = 45;
            if (attacker.isPlayer) this.spawnFloat(attacker.x, attacker.y - 84, '🔴 红 Buff 激活 (普攻灼烧减速!)', '#ff6b81');
          } else if (c.kind === 'baron') {
            playSfx('epic', this.cfg.audioEnabled);
            this.fxShock = 1.0;
            this.fxChroma = 0.85;
            for (const ally of this.champs) {
              if (ally.team === attacker.team) {
                ally.baronBuffT = 60;
                ally.gold += 400;
                this.grantExp(ally, 320);
              }
            }
            this.cbs.onAnnounce('🐉 深渊大龙已被击杀！', `${attacker.team === 'blue' ? '蓝方' : '红方'}全队获得【男爵之手 +35% ATK · 60s】+400G！`, '#e879f9');
          }
        }
      }
    }
  }

  private grantExp(ch: ChampionEntity, amount: number): void {
    if (ch.lv >= 18) return;
    ch.exp += amount;
    while (ch.lv < 18 && ch.exp >= ch.nextExp) {
      ch.exp -= ch.nextExp;
      ch.lv++;
      ch.skillPoints++;
      ch.nextExp = Math.round(ch.nextExp * 1.24);
      const prevMax = ch.maxHp;
      this.recalcChampStats(ch);
      ch.hp = Math.min(ch.maxHp, ch.hp + (ch.maxHp - prevMax) + 40);
      ch.mp = Math.min(ch.maxMp, ch.mp + 50);
      if (ch.isPlayer) {
        playSfx('epic', this.cfg.audioEnabled);
        this.spawnFloat(ch.x, ch.y - 92, `★ LEVEL UP! Lv.${ch.lv} (+1 技能点)`, '#ffd43b');
      }
    }
  }

  private finishMatch(won: boolean): void {
    if (this.ended) return;
    this.ended = true;
    playSfx(won ? 'epic' : 'hurt', this.cfg.audioEnabled);
    const p = this.player;
    const mvpScore = Math.round(50 + p.kills * 12 + p.assists * 5 - p.deaths * 6 + p.cs * 0.4 + this.playerTurretsDestroyed * 15);
    this.cbs.onMatchEnd({
      won,
      durationSec: Math.max(1, Math.round(this.elapsedSec)),
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      cs: p.cs,
      turretsDestroyed: this.playerTurretsDestroyed,
      blueKills: this.blueKills,
      redKills: this.redKills,
      mvpScore,
    });
  }

  // =========================================================================
  // 6. QUERY & VFX HELPERS + RENDERING
  // =========================================================================
  private getUnitPos(u: CombatUnit): { x: number; y: number } {
    return { x: u.ref.x, y: u.ref.y };
  }
  private getUnitId(u: CombatUnit): string {
    return u.ref.id;
  }
  private isUnitAlive(u: CombatUnit): boolean {
    if (u.uType === 'champ') return u.ref.respawnT <= 0;
    if (u.uType === 'minion') return u.ref.hp > 0;
    return u.ref.alive;
  }

  private findEnemyNearPoint(myTeam: MobaTeam, x: number, y: number, r: number): CombatUnit | null {
    for (const ch of this.champs) {
      if (ch.team !== myTeam && ch.respawnT <= 0 && dist(ch.x, ch.y, x, y) <= r) return { uType: 'champ', ref: ch };
    }
    for (const s of this.structures) {
      if (s.alive && s.team !== myTeam && dist(s.x, s.y, x, y) <= r + 35) return { uType: 'struct', ref: s };
    }
    for (const m of this.minions) {
      if (m.team !== myTeam && m.hp > 0 && dist(m.x, m.y, x, y) <= r) return { uType: 'minion', ref: m };
    }
    for (const c of this.camps) {
      if (c.alive && dist(c.x, c.y, x, y) <= r + 35) return { uType: 'jungle', ref: c };
    }
    return null;
  }

  private findNearestEnemy(myTeam: MobaTeam, x: number, y: number, range: number, kind: CombatUnit['uType']): CombatUnit | null {
    let best: CombatUnit | null = null;
    let bestD = range;
    if (kind === 'champ') {
      for (const ch of this.champs) {
        if (ch.team === myTeam || ch.respawnT > 0) continue;
        // Stealth brush check: hidden unless searcher is close inside brush
        if (ch.inBrush && dist(x, y, ch.x, ch.y) > 155) continue;
        const d = dist(x, y, ch.x, ch.y);
        if (d < bestD) { bestD = d; best = { uType: 'champ', ref: ch }; }
      }
    } else if (kind === 'minion') {
      for (const m of this.minions) {
        if (m.team === myTeam || m.hp <= 0) continue;
        const d = dist(x, y, m.x, m.y);
        if (d < bestD) { bestD = d; best = { uType: 'minion', ref: m }; }
      }
    } else if (kind === 'struct') {
      for (const s of this.structures) {
        if (s.team === myTeam || !s.alive) continue;
        const d = dist(x, y, s.x, s.y);
        if (d < bestD) { bestD = d; best = { uType: 'struct', ref: s }; }
      }
    } else {
      for (const c of this.camps) {
        if (!c.alive) continue;
        const d = dist(x, y, c.x, c.y);
        if (d < bestD) { bestD = d; best = { uType: 'jungle', ref: c }; }
      }
    }
    return best;
  }

  private findEnemiesInArea(myTeam: MobaTeam, x: number, y: number, r: number): CombatUnit[] {
    const out: CombatUnit[] = [];
    for (const ch of this.champs) if (ch.team !== myTeam && ch.respawnT <= 0 && dist(x, y, ch.x, ch.y) <= r) out.push({ uType: 'champ', ref: ch });
    for (const m of this.minions) if (m.team !== myTeam && m.hp > 0 && dist(x, y, m.x, m.y) <= r) out.push({ uType: 'minion', ref: m });
    for (const c of this.camps) if (c.alive && dist(x, y, c.x, c.y) <= r + 35) out.push({ uType: 'jungle', ref: c });
    for (const s of this.structures) if (s.alive && s.team !== myTeam && dist(x, y, s.x, s.y) <= r + 32) out.push({ uType: 'struct', ref: s });
    return out;
  }

  private damageEnemiesInArea(owner: ChampionEntity, x: number, y: number, r: number, dmg: number): void {
    for (const u of this.findEnemiesInArea(owner.team, x, y, r)) {
      this.applyDamage(owner, u, dmg, false);
    }
  }

  private spawnProjectile(spec: Omit<MobaProjectile, 'spr'>): void {
    const b = this.bundle!;
    const tex = spec.r >= 20 ? (b.props.projBoss || b.glowTex) : spec.r >= 13 ? (b.props.projWraith || b.glowTex) : (b.props.projWisp || b.glowTex);
    const spr = new Sprite(tex);
    spr.anchor.set(0.5);
    const sz = Math.max(24, spec.r * 2.9);
    spr.width = sz;
    spr.height = sz;
    spr.tint = spec.color;
    spr.blendMode = 'add';
    spr.position.set(spec.x, spec.y);
    if (Math.hypot(spec.vx, spec.vy) > 1) spr.rotation = Math.atan2(spec.vy, spec.vx);
    this.vfxLayer.addChild(spr);
    this.projectiles.push({ ...spec, spr });
  }

  private spawnBurst(
    x: number,
    y: number,
    tex: Texture | undefined,
    tint: number,
    startScale: number,
    endScale: number,
    life: number,
    spin: number
  ): void {
    if (!tex) return;
    const spr = new Sprite(tex);
    spr.anchor.set(0.5);
    spr.position.set(x, y);
    spr.scale.set(startScale);
    spr.tint = tint;
    spr.blendMode = 'add';
    spr.alpha = 0.92;
    this.vfxLayer.addChild(spr);
    this.bursts.push({ spr, life, maxLife: life, startScale, endScale, spin });
  }

  private spawnZone(spec: Omit<MobaZone, 'spr'>): void {
    const spr = new Sprite(this.bundle!.props.magicCircle);
    spr.anchor.set(0.5);
    spr.width = spr.height = spec.r * 2;
    spr.tint = spec.color;
    spr.blendMode = 'add';
    spr.position.set(spec.x, spec.y);
    this.zoneLayer.addChild(spr);
    this.zones.push({ ...spec, spr });
  }

  private spawnFloat(x: number, y: number, text: string, color: string): void {
    if (this.floats.length > 26) {
      const old = this.floats.shift()!;
      this.floatLayer.removeChild(old.txt);
      old.txt.destroy();
    }
    const txt = new Text({
      text,
      style: new TextStyle({
        fontFamily: 'ui-monospace, "PingFang SC", sans-serif',
        fontSize: 14,
        fontWeight: '900',
        fill: color,
        stroke: { color: '#040308', width: 3.5 },
      }),
    });
    txt.anchor.set(0.5);
    txt.position.set(x + (Math.random() - 0.5) * 18, y);
    this.floatLayer.addChild(txt);
    this.floats.push({ txt, vy: -52, life: 0.9 });
  }

  private renderVisuals(dt: number): void {
    if (!this.app) return;
    const viewW = this.app.screen.width;
    const viewH = this.app.screen.height;
    const targetCamX = clamp(this.player.x - viewW * 0.5, 0, Math.max(0, RIFT_W - viewW));
    const targetCamY = clamp(this.player.y - viewH * 0.5, 0, Math.max(0, RIFT_H - viewH));
    this.camX = lerp(this.camX, targetCamX, 1 - Math.exp(-dt * 8));
    this.camY = lerp(this.camY, targetCamY, 1 - Math.exp(-dt * 8));

    const sx = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    this.worldLayer.position.set(-this.camX + sx, -this.camY + sy);

    // 0. Animate 3D Rift Atmosphere (Magic Circles, Swaying 3D Brushes, Ambient Fireflies)
    for (const mc of this.mapCircles) {
      mc.spr.rotation += mc.speed * dt;
    }
    for (const bn of this.brushNodes) {
      const sway = Math.sin(this.elapsedSec * 2.1 + bn.phase) * 0.045;
      bn.spr.skew.x = sway;
      const playerNear = this.player && dist(this.player.x, this.player.y, bn.x, bn.y) < 115;
      bn.spr.alpha = lerp(bn.spr.alpha, playerNear ? 0.56 : 0.96, 1 - Math.exp(-dt * 8));
    }
    for (const mt of this.motes) {
      mt.x += (mt.vx + Math.sin(this.elapsedSec * 1.4 + mt.phase) * 14) * dt;
      mt.y += mt.vy * dt;
      if (mt.y < 0) mt.y = RIFT_H;
      if (mt.x < 0) mt.x = RIFT_W;
      if (mt.x > RIFT_W) mt.x = 0;
      mt.spr.position.set(mt.x, mt.y);
      mt.spr.alpha = 0.22 + 0.28 * (0.5 + 0.5 * Math.sin(this.elapsedSec * 3 + mt.phase));
    }

    // 1. Champions visual sync (3D Procedural Locomotion + Buff Orbs + Hit Flash + Overhead Bars)
    for (const ch of this.champs) {
      if (ch.respawnT > 0) continue;
      ch.root.position.set(ch.x, ch.y);
      ch.root.zIndex = ch.y;

      const spd = Math.hypot(ch.vx, ch.vy);
      if (this.use3DModels) {
        const tex3d = this.bundle!.moba.hero3d[ch.heroId];
        const baseSc = 114 / Math.max(1, tex3d.height);
        const bob = spd > 18 ? Math.abs(Math.sin(ch.runPhase * 0.9)) * 7 : Math.sin(this.elapsedSec * 3.2 + ch.x) * 2;
        const squash = spd > 18 ? 1 + Math.sin(ch.runPhase * 1.8) * 0.045 : 1 + Math.sin(this.elapsedSec * 3.2) * 0.018;
        const atkPunch = ch.atkAnimT > 0 ? 1 + (ch.atkAnimT / 0.25) * 0.14 : 1;
        ch.spr.y = -bob;
        ch.spr.scale.set(baseSc * ch.facing * (2 - squash) * atkPunch, baseSc * squash * atkPunch);
        ch.spr.rotation = spd > 18 ? ch.facing * Math.sin(ch.runPhase * 0.9) * 0.065 : ch.atkAnimT > 0 ? ch.facing * 0.14 : 0;
      } else {
        const sc = 104 / ASSETS_MANIFEST.heroes.cellH;
        ch.spr.y = 0;
        ch.spr.rotation = 0;
        ch.spr.scale.set(sc * ch.facing, sc);
      }

      if (ch.hurtT > 0) ch.spr.tint = 0xffffff;
      else ch.spr.tint = ch.team === 'red' ? 0xffd2db : 0xffffff;

      const hiddenFromPlayer = ch.team === 'red' && ch.inBrush && dist(ch.x, ch.y, this.player.x, this.player.y) > 155;
      ch.root.visible = !hiddenFromPlayer;
      ch.spr.alpha = ch.inBrush ? 0.56 : 1.0;

      // Ground Ring + Recall Circle + Buff Auras + Orbiting Buff Orbs
      ch.shadow.clear();
      ch.shadow.ellipse(0, 5, 29, 12).fill({ color: 0x000000, alpha: 0.54 });
      const ringCol = ch.isPlayer ? 0x5cff9d : ch.team === 'blue' ? 0x00e5ff : 0xff2442;
      ch.shadow.ellipse(0, 5, 31, 13).stroke({ color: ringCol, width: ch.isPlayer ? 2.6 : 1.6, alpha: 0.9 });
      if (ch.wBuffT > 0) ch.shadow.ellipse(0, 5, 39, 17).stroke({ color: ch.kit.hex, width: 2.2, alpha: 0.78 });
      if (ch.recallT > 0) ch.shadow.ellipse(0, 5, 46, 20).stroke({ color: 0x38bdf8, width: 3.2 });
      if (ch.baronBuffT > 0) ch.shadow.ellipse(0, 5, 38, 17).stroke({ color: 0xe879f9, width: 2.6 });
      if (ch.blueBuffT > 0) {
        const a = this.elapsedSec * 3.2;
        ch.shadow.circle(Math.cos(a) * 34, -22 + Math.sin(a) * 14, 5.5).fill({ color: 0x38bdf8, alpha: 0.95 });
      }
      if (ch.redBuffT > 0) {
        const a = this.elapsedSec * 3.2 + Math.PI;
        ch.shadow.circle(Math.cos(a) * 34, -22 + Math.sin(a) * 14, 5.5).fill({ color: 0xff4d6d, alpha: 0.95 });
      }

      // LoL Overhead Segmented HP + MP Bar + Lv Badge
      const bw = 68;
      const bx = -bw * 0.5;
      const by = -118;
      ch.hpGfx.clear();
      ch.hpGfx.rect(bx - 1, by - 1, bw + 2, 12.5).fill({ color: 0x05050a, alpha: 0.9 });
      const hpCol = ch.isPlayer ? 0x22c55e : ch.team === 'blue' ? 0x38bdf8 : 0xff2e4c;
      ch.hpGfx.rect(bx, by, bw * clamp(ch.hp / ch.maxHp, 0, 1), 7).fill({ color: hpCol });
      // Crisp LoL-style 250-HP segment ticks
      for (let t = 1; t < 4; t++) {
        ch.hpGfx.moveTo(bx + (bw * t) / 4, by).lineTo(bx + (bw * t) / 4, by + 7).stroke({ color: 0x05050a, width: 1, alpha: 0.6 });
      }
      if (ch.shield > 0) {
        ch.hpGfx.rect(bx, by, bw * clamp(ch.shield / ch.maxHp, 0, 1), 7).fill({ color: 0xe2e8f0, alpha: 0.72 });
      }
      ch.hpGfx.rect(bx, by + 8, bw * clamp(ch.mp / ch.maxMp, 0, 1), 3).fill({ color: 0x38bdf8 });
      ch.lvTxt.text = `${ch.lv}`;
      ch.lvTxt.position.set(bx - 10, by + 5);
    }

    // 2. 3D Armored Minions & Siege Cannons Locomotion + HP Bars
    for (const m of this.minions) {
      m.root.position.set(m.x, m.y);
      m.root.zIndex = m.y;
      const bounce = Math.abs(Math.sin(m.walkPhase)) * (m.isSiege ? 2.5 : 5.5);
      const atkSc = m.atkAnimT > 0 ? 1.14 : 1.0;
      m.spr.y = -bounce;
      m.spr.scale.set(m.baseScale * m.facing * atkSc, m.baseScale * (m.atkAnimT > 0 ? 0.94 : 1.0));
      m.spr.rotation = m.isSiege ? 0 : m.facing * Math.sin(m.walkPhase) * 0.08;
      if (m.hurtT > 0) m.spr.tint = 0xffffff;
      else if (m.isSiege && m.team === 'red') m.spr.tint = 0xff9fb0;
      else if (m.isRanged) m.spr.tint = m.team === 'blue' ? 0xc8f4ff : 0xffd1da;
      else m.spr.tint = 0xffffff;

      m.hpGfx.clear();
      if (m.hp < m.maxHp) {
        const bw = m.isSiege ? 44 : 30;
        const by = m.isSiege ? -72 : -58;
        m.hpGfx.rect(-bw * 0.5, by, bw, 4.5).fill({ color: 0x05050a, alpha: 0.85 });
        m.hpGfx.rect(-bw * 0.5, by, bw * clamp(m.hp / m.maxHp, 0, 1), 4.5).fill({ color: m.team === 'blue' ? 0x38bdf8 : 0xff3858 });
      }
    }

    // 3. 3D Crystal Structures HP Bars, Crystal Glow & LoL Turret Aggro Range Circle!
    for (const s of this.structures) {
      if (!s.alive) continue;
      s.orb.alpha = 0.42 + 0.24 * Math.sin(this.elapsedSec * 4.2);
      s.spr.tint = s.hurtT > 0 ? 0xfff5d6 : 0xffffff;
      s.hpGfx.clear();
      const bw = s.kind === 'nexus' ? 132 : 92;
      const by = s.kind === 'nexus' ? -178 : -168;
      s.hpGfx.rect(-bw * 0.5, by, bw, 9).fill({ color: 0x05050a, alpha: 0.9 });
      s.hpGfx.rect(-bw * 0.5 + 1, by + 1, (bw - 2) * clamp(s.hp / s.maxHp, 0, 1), 7).fill({ color: s.team === 'blue' ? 0x00e5ff : 0xff2442 });

      s.rangeGfx.clear();
      if (s.kind === 'turret' && s.team === 'red' && dist(this.player.x, this.player.y, s.x, s.y) < s.range + 190) {
        const aggroPlayer = s.target?.ref === this.player;
        s.rangeGfx.circle(0, 0, s.range).stroke({ color: aggroPlayer ? 0xff2442 : 0xffd43b, width: aggroPlayer ? 3.2 : 1.8, alpha: aggroPlayer ? 0.78 : 0.36 });
      }
    }

    // 4. 3D Jungle Golems & Abyssal Baron Breathing + HP Bars
    for (const c of this.camps) {
      if (!c.alive) continue;
      c.root.position.set(c.x, c.y);
      c.root.zIndex = c.y;
      const tex = c.kind === 'baron' ? this.bundle!.moba.baron3d : c.kind === 'blue_buff' ? this.bundle!.moba.golemBlue : this.bundle!.moba.golemRed;
      const baseSc = (c.kind === 'baron' ? 210 : 138) / Math.max(1, tex.height);
      const breath = 1 + Math.sin(this.elapsedSec * 2.6 + c.homeX) * 0.032;
      c.spr.scale.set(baseSc * (2 - breath), baseSc * breath);
      c.spr.tint = c.hurtT > 0 ? 0xffffff : 0xffffff;
      c.hpGfx.clear();
      const bw = c.kind === 'baron' ? 124 : 74;
      const by = c.kind === 'baron' ? -190 : -130;
      c.hpGfx.rect(-bw * 0.5, by, bw, 7).fill({ color: 0x05050a, alpha: 0.86 });
      c.hpGfx.rect(-bw * 0.5 + 1, by + 1, (bw - 2) * clamp(c.hp / c.maxHp, 0, 1), 5).fill({ color: c.kind === 'baron' ? 0xe879f9 : 0xffd43b });
    }

    // 5. Click Ripples, Turret Laser Beams, Expanding VFX Bursts, Player Aim Indicator & Floats
    this.fxGfx.clear();

    // Subtle LoL Ground Aim Vector Arrow from Player toward Cursor (Desktop!)
    if (this.player && this.player.respawnT <= 0 && Math.hypot(this.touchMoveX, this.touchMoveY) < 0.1) {
      const mw = this.getMouseWorld();
      const ad = dist(this.player.x, this.player.y, mw.x, mw.y);
      if (ad > 42 && ad < 900) {
        const ang = Math.atan2(mw.y - this.player.y, mw.x - this.player.x);
        const ax = this.player.x + Math.cos(ang) * 52;
        const ay = this.player.y + Math.sin(ang) * 32;
        this.fxGfx
          .moveTo(ax, ay)
          .lineTo(ax + Math.cos(ang) * 16, ay + Math.sin(ang) * 12)
          .stroke({ color: this.player.kit.hex, width: 2.5, alpha: 0.55 });
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const bs = this.bursts[i];
      bs.life -= dt;
      const t = 1 - clamp(bs.life / bs.maxLife, 0, 1);
      const scNow = lerp(bs.startScale, bs.endScale, t);
      bs.spr.scale.set(scNow);
      bs.spr.rotation += bs.spin * dt;
      bs.spr.alpha = (1 - t) * 0.92;
      if (bs.life <= 0) {
        this.vfxLayer.removeChild(bs.spr);
        bs.spr.destroy();
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life -= dt;
      rp.r += dt * 70;
      this.fxGfx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.55).stroke({ color: rp.color, width: 2.2, alpha: clamp(rp.life * 2.2, 0, 1) });
      if (rp.life <= 0) this.ripples.splice(i, 1);
    }
    for (let i = this.turretBeams.length - 1; i >= 0; i--) {
      const bm = this.turretBeams[i];
      bm.life -= dt;
      const al = clamp(bm.life * 3.8, 0, 1);
      this.fxGfx.moveTo(bm.x1, bm.y1).lineTo(bm.x2, bm.y2).stroke({ color: bm.color, width: 8, alpha: al * 0.45 });
      this.fxGfx.moveTo(bm.x1, bm.y1).lineTo(bm.x2, bm.y2).stroke({ color: 0xffffff, width: 2.6, alpha: al });
      if (bm.life <= 0) this.turretBeams.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.life -= dt;
      fl.txt.y += fl.vy * dt;
      fl.txt.alpha = clamp(fl.life * 1.8, 0, 1);
      if (fl.life <= 0) {
        this.floatLayer.removeChild(fl.txt);
        fl.txt.destroy();
        this.floats.splice(i, 1);
      }
    }

    // 6. Optional GLSL Post-Process Shockwave Filter on Ultimates / Turret Falls!
    if (this.shaderFilter) {
      const fp = { shock: this.fxShock, chroma: this.fxChroma, witch: 0, rage: 0, cx: 0.5, cy: 0.5, aspect: viewW / Math.max(1, viewH) };
      if (this.shaderFilter.isActive(fp)) {
        this.shaderFilter.setState(this.elapsedSec, fp);
        if (!this.app.stage.filters || this.app.stage.filters.length === 0) this.app.stage.filters = [this.shaderFilter];
      } else if (this.app.stage.filters && this.app.stage.filters.length > 0) {
        this.app.stage.filters = null;
      }
    }
  }

  private pushHud(): void {
    if (!this.app || !this.player) return;
    const p = this.player;
    const st = this.getChampComputed(p);
    const ft = FOUNTAINS.blue;
    this.cbs.onHudUpdate({
      elapsedSec: Math.floor(this.elapsedSec),
      blueKills: this.blueKills,
      redKills: this.redKills,
      fps: Math.round(this.fpsSmooth),
      player: {
        heroId: p.heroId,
        name: p.kit.name,
        lv: p.lv,
        exp: Math.floor(p.exp),
        nextExp: p.nextExp,
        hp: Math.ceil(p.hp),
        maxHp: p.maxHp,
        mp: Math.floor(p.mp),
        maxMp: p.maxMp,
        shield: Math.round(p.shield),
        atk: st.atk,
        speed: Math.round(st.speed),
        gold: Math.floor(p.gold),
        kills: p.kills,
        deaths: p.deaths,
        assists: p.assists,
        cs: p.cs,
        skillPoints: p.skillPoints,
        skillLevels: [...p.skillLevels] as [number, number, number, number],
        skillCds: [...p.skillCds] as [number, number, number, number],
        flashCd: p.flashCd,
        igniteCd: p.igniteCd,
        recallT: p.recallT,
        respawnT: p.respawnT,
        inFountain: dist(p.x, p.y, ft.x, ft.y) <= ft.r,
        inBrush: p.inBrush,
        hasBlueBuff: p.blueBuffT > 0,
        hasRedBuff: p.redBuffT > 0,
        hasBaronBuff: p.baronBuffT > 0,
        items: [...p.items],
      },
      minimap: {
        w: RIFT_W,
        h: RIFT_H,
        camX: this.camX,
        camY: this.camY,
        viewW: this.app.screen.width,
        viewH: this.app.screen.height,
        structures: this.structures.map((s) => ({ x: s.x, y: s.y, team: s.team, kind: s.kind, alive: s.alive })),
        heroes: this.champs.map((c) => ({ x: c.x, y: c.y, team: c.team, isPlayer: c.isPlayer, alive: c.respawnT <= 0, heroId: c.heroId })),
        minions: this.minions.map((m) => ({ x: m.x, y: m.y, team: m.team })),
        camps: this.camps.map((c) => ({ x: c.x, y: c.y, kind: c.kind, alive: c.alive })),
      },
      scoreboard: this.champs.map((c) => ({
        heroId: c.heroId,
        name: c.kit.name,
        team: c.team,
        isPlayer: c.isPlayer,
        lv: c.lv,
        kills: c.kills,
        deaths: c.deaths,
        cs: c.cs,
        alive: c.respawnT <= 0,
      })),
    });
  }
}
