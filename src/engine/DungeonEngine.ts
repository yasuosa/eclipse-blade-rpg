import { Application, Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import {
  DIFFICULTIES,
  DifficultyId,
  DUNGEONS,
  DungeonId,
  GearItem,
  HERO_KITS,
  HeroId,
  RARITY_META,
  rollEquipmentDrop,
  ROOM_THEMES,
  RoomTheme,
  RUN_RELIC_POOL,
  RunRelic,
} from '../data/gameData';
import { ComputedHeroStats } from '../state/useGameStore';
import { LoadedPixiBundle, loadPixiBundle } from './PixiAssetLoader';
import { playSfx } from './sfx';

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const Z_MIN = 374;
const Z_MAX = 602;
const Z_MID = 490;

export interface MinimapRoom {
  id: string;
  gx: number;
  gy: number;
  kind: 'start' | 'combat' | 'treasure' | 'shrine' | 'elite' | 'boss';
  visited: boolean;
  cleared: boolean;
  doors: { N: string | null; S: string | null; W: string | null; E: string | null };
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  shield: number;
  energy: number;
  lv: number;
  exp: number;
  nextExp: number;
  gold: number;
  shards: number;
  potHp: number;
  potMp: number;
  skillCds: [number, number, number, number];
  skillMaxCds: [number, number, number, number];
  dashCd: number;
  launchCd: number;
  comboHits: number;
  comboRank: { letter: string; label: string; color: string };
  roomLabel: string;
  roomCleared: boolean;
  aliveEnemies: number;
  wave: number;
  fps: number;
  target: {
    name: string;
    tier: string;
    hp: number;
    ghostHp: number;
    maxHp: number;
    hpBars: number;
    stagger: number;
    maxStagger: number;
    brokenT: number;
    isBoss: boolean;
  } | null;
  minimap: {
    cols: number;
    rows: number;
    curRoomId: string;
    rooms: MinimapRoom[];
  };
  relics: RunRelic[];
}

export interface DungeonEndSummary {
  won: boolean;
  grade: string;
  sec: number;
  kills: number;
  maxCombo: number;
  techScore: number;
  goldEarned: number;
  shardsEarned: number;
  expEarned: number;
  wave: number;
  droppedGear: GearItem[];
  potHpLeft: number;
  potMpLeft: number;
  noHit: boolean;
}

export interface DungeonEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onBanner: (text: string) => void;
  onCutIn: (heroId: HeroId, ultName: string, accent: string) => void;
  onGearDrop: (item: GearItem) => void;
  onShrineChoices: (choices: RunRelic[]) => void;
  onDungeonEnd: (summary: DungeonEndSummary) => void;
}

export interface DungeonStartConfig {
  heroId: HeroId;
  dungeonId: DungeonId;
  difficultyId: DifficultyId;
  stats: ComputedHeroStats;
  potHp: number;
  potMp: number;
  audioEnabled: boolean;
}

interface EnemyEntity {
  id: string;
  type: 'stalker' | 'heavy' | 'reaper' | 'wraith' | 'boss';
  name: string;
  tier: string;
  x: number;
  z: number;
  alt: number;
  baseAlt: number;
  vx: number;
  vz: number;
  vAlt: number;
  w: number;
  h: number;
  facing: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  hpBars: number;
  stagger: number;
  maxStagger: number;
  superArmor: boolean;
  brokenT: number;
  dmg: number;
  state: string;
  timer: number;
  atkCycle: number;
  hurtT: number;
  frozenT: number;
  burnT: number;
  phase2: boolean;
  phase: number;
  homeX: number;
  laserActive: number;
  laserZ: number;
  // Pixi nodes
  root: Container;
  spr: Sprite;
  flashSpr: Sprite;
  hpBarGfx: Graphics;
  statusGfx: Graphics;
  warnTxt: Text;
}

interface CrateEntity {
  x: number;
  z: number;
  kind: 'supply' | 'chest' | 'shrine';
  broken: boolean;
  root: Container;
  spr: Sprite;
  glow?: Sprite;
  circle?: Sprite;
}

interface LootEntity {
  x: number;
  z: number;
  alt: number;
  vx: number;
  vz: number;
  vAlt: number;
  kind: 'gold' | 'shard' | 'hp_orb' | 'mp_orb' | 'potion_hp' | 'gear';
  val: number;
  gear?: GearItem;
  age: number;
  root: Container;
  spr: Sprite;
  beam?: Sprite;
  glow: Sprite;
  label?: Text;
}

interface RoomState {
  id: string;
  gx: number;
  gy: number;
  kind: 'start' | 'combat' | 'treasure' | 'shrine' | 'elite' | 'boss';
  doors: { N: string | null; S: string | null; W: string | null; E: string | null };
  width: number;
  themeIdx: number;
  theme: RoomTheme;
  enemies: EnemyEntity[];
  crates: CrateEntity[];
  loots: LootEntity[];
  torches: { x: number; y: number }[];
  visited: boolean;
  cleared: boolean;
}

interface Projectile {
  friendly: boolean;
  homing?: boolean;
  pierce?: boolean;
  hitIds?: Set<EnemyEntity>;
  projKind: 'wraith' | 'boss' | 'wisp' | 'wave';
  x: number;
  z: number;
  alt: number;
  vx: number;
  vz: number;
  dmg: number;
  lifesteal?: number;
  color: number;
  r: number;
  zTol: number;
  life: number;
  spr: Sprite;
}

interface SkillZone {
  kind: 'vortex' | 'torii' | 'pillar' | 'hail' | 'cyclone';
  x: number;
  z: number;
  vx?: number;
  r: number;
  zR: number;
  color: number;
  life: number;
  maxLife: number;
  tick: number;
  dmg: number;
  stagger: number;
  circleWrap: Container;
  circleSpr: Sprite;
  cycloneSpr?: Sprite;
}

interface VfxBurst {
  spr: Sprite;
  life: number;
  maxLife: number;
  scale: number;
  isUlt: boolean;
}

interface GhostTrail {
  spr: Sprite;
  life: number;
}

interface FloatPopup {
  txt: Text;
  vx: number;
  vy: number;
  age: number;
  life: number;
  isCrit: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  kind: 'spark' | 'dust' | 'shard';
}

export class DungeonEngine {
  private container: HTMLElement;
  private cfg: DungeonStartConfig;
  private cbs: DungeonEngineCallbacks;
  private app: Application | null = null;
  private bundle: LoadedPixiBundle | null = null;
  private destroyed = false;
  private paused = false;
  private ended = false;
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchHoldAttack = false;

  // Scene layers
  private bgLayer = new Container();
  private worldLayer = new Container();
  private floorLayer = new Container();
  private gateLayer = new Container();
  private warnGfx = new Graphics();
  private zoneLayer = new Container();
  private entityLayer = new Container();
  private vfxLayer = new Container();
  private fxGfx = new Graphics();
  private floatLayer = new Container();
  private overlayGfx = new Graphics();

  // Persistent sprites
  private bgSprA: Sprite | null = null;
  private bgSprB: Sprite | null = null;
  private bgTintGfx = new Graphics();
  private floorContainer = new Container();
  private centerCircleWrap = new Container();
  private centerCircle: Sprite | null = null;
  private brazierLayer = new Container();
  private heroRoot = new Container();
  private heroShadowGfx = new Graphics();
  private heroAuraSpr: Sprite | null = null;
  private heroPrevSpr: Sprite | null = null;
  private heroCurSpr: Sprite | null = null;
  private heroFlashSpr: Sprite | null = null;
  private heroStatusGfx = new Graphics();

  // Dungeon map & active room
  private rooms: Record<string, RoomState> = {};
  private mapCols = 1;
  private mapRows = 1;
  private curRoomId = '0,0';
  private room!: RoomState;
  private wave = 1;

  // Player & combat state
  private kit = HERO_KITS.cyber;
  private dungeonSpec = DUNGEONS[0];
  private diffSpec = DIFFICULTIES.normal;
  private runStartMs = performance.now();
  private camX = 0;
  private shake = 0;
  private hitStop = 0;
  private hitStopCd = 0;
  private timeSlow = 0;
  private zapFlash = 0;
  private roomFadeT = 0;
  private levelUpT = 0;
  private timeSec = 0;
  private lastHudMs = 0;
  private fpsSmooth = 60;

  private gold = 0;
  private shards = 0;
  private expEarned = 0;
  private kills = 0;
  private techScore = 0;
  private comboHits = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private tookDamage = false;
  private droppedGear: GearItem[] = [];
  private relics: RunRelic[] = [];
  private lastTarget: EnemyEntity | null = null;
  private targetHideT = 0;

  private p = {
    x: 220, z: Z_MID, alt: 0, vx: 0, vz: 0, vAlt: 0,
    facing: 1, jumpsLeft: 2,
    lv: 1, exp: 0, nextExp: 90,
    hp: 120, maxHp: 120, mp: 100, maxMp: 100,
    shield: 0, energy: 45,
    atk: 24, range: 108, speed: 365,
    potHp: 3, potMp: 2,
    combo: 0, atkT: 0, atkDur: 0.22, atkCd: 0, atkKind: 'combo', comboResetT: 0,
    launchCd: 0, skillCds: [0, 0, 0, 0] as [number, number, number, number],
    dashT: 0, dashCd: 0, invulnT: 0, superArmorT: 0, hurtT: 0, plunge: false,
    idlePhase: 0, runPhase: 0, lastRunIdx: -1, prevMoveSign: 0,
    animCur: 0, animPrev: 0, animBlend: 1, animSqX: 1, animSqY: 1, animTilt: 0, runGhostT: 0,
  };

  private mods = {
    lifesteal: 0, killHeal: 0, cdrMul: 1, mpRegen: 5.2, staggerMul: 1,
    dashCdMul: 1, dashDmg: 0, maxJumps: 2, roomShield: 0,
    autoWisp: 0, wispTimer: 1.8, critChance: 0.2, energyMul: 1, skillDmgMul: 1,
  };

  private projectiles: Projectile[] = [];
  private zones: SkillZone[] = [];
  private warnings: { x: number; z: number; r: number; zR: number; t: number; dur: number; dmg: number }[] = [];
  private vfxBursts: VfxBurst[] = [];
  private ghosts: GhostTrail[] = [];
  private shockwaves: { x: number; z: number; r: number; maxR: number; color: number; life: number }[] = [];
  private bolts: { x1: number; y1: number; x2: number; y2: number; color: number; life: number }[] = [];
  private slashes: { x: number; y: number; facing: number; radius: number; combo: number; color: number; life: number }[] = [];
  private particles: Particle[] = [];
  private floats: FloatPopup[] = [];

  // Input handlers
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;

  constructor(container: HTMLElement, cfg: DungeonStartConfig, cbs: DungeonEngineCallbacks) {
    this.container = container;
    this.cfg = cfg;
    this.cbs = cbs;
    this.kit = HERO_KITS[cfg.heroId];
    this.dungeonSpec = DUNGEONS.find((d) => d.id === cfg.dungeonId) || DUNGEONS[0];
    this.diffSpec = DIFFICULTIES[cfg.difficultyId] || DIFFICULTIES.normal;

    const st = cfg.stats;
    const isRush = cfg.dungeonId === 'bossrush';
    this.p.lv = st.lv;
    this.p.maxHp = st.maxHp;
    this.p.hp = st.maxHp;
    this.p.maxMp = st.maxMp;
    this.p.mp = st.maxMp;
    this.p.shield = st.startShield + (isRush ? 25 : 0);
    this.p.energy = isRush ? 100 : 40;
    this.p.atk = st.atk;
    this.p.range = st.range;
    this.p.speed = st.speed;
    this.p.potHp = cfg.potHp;
    this.p.potMp = cfg.potMp;

    this.mods.lifesteal = st.lifesteal;
    this.mods.killHeal = cfg.heroId === 'crimson' ? 6 : 0;
    this.mods.cdrMul = st.cdrMul;
    this.mods.critChance = st.critChance;
    this.mods.skillDmgMul = st.skillDmgMul;
    this.mods.roomShield = st.startShield;
    this.mods.autoWisp = cfg.heroId === 'jade' ? 1 : 0;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onContextMenuBound = (e) => e.preventDefault();
  }

  public async start(): Promise<void> {
    this.bundle = await loadPixiBundle();
    if (this.destroyed) return;

    const app = new Application();
    await app.init({
      resizeTo: this.container,
      backgroundColor: 0x050409,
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

    // Build Scene Graph
    this.entityLayer.sortableChildren = true;
    this.worldLayer.addChild(
      this.floorLayer,
      this.brazierLayer,
      this.gateLayer,
      this.warnGfx,
      this.zoneLayer,
      this.entityLayer,
      this.vfxLayer,
      this.fxGfx,
      this.floatLayer
    );
    app.stage.addChild(this.bgLayer, this.worldLayer, this.overlayGfx);

    // Background parallax pair
    this.bgSprA = new Sprite(this.bundle.stageBgs['1']);
    this.bgSprB = new Sprite(this.bundle.stageBgs['1']);
    this.bgLayer.addChild(this.bgSprA, this.bgSprB, this.bgTintGfx);

    // Floor + center rotating magic circle (2.5D flat perspective wrapper!)
    this.floorLayer.addChild(this.floorContainer);
    this.centerCircle = new Sprite(this.bundle.props.magicCircle);
    this.centerCircle.anchor.set(0.5);
    this.centerCircle.blendMode = 'add';
    this.centerCircleWrap.scale.set(1, 0.36);
    this.centerCircleWrap.addChild(this.centerCircle);
    this.floorLayer.addChild(this.centerCircleWrap);

    // Setup Hero Sprite Rig (WebGL2 Dual-Sprite Crossfade + Forge Aura + White Hit Flash!)
    const hFrames = this.bundle.heroFrames[this.cfg.heroId];
    this.heroAuraSpr = new Sprite(this.bundle.glowTex);
    this.heroAuraSpr.anchor.set(0.5);
    this.heroAuraSpr.blendMode = 'add';
    this.heroPrevSpr = new Sprite(hFrames[0]);
    this.heroCurSpr = new Sprite(hFrames[0]);
    this.heroFlashSpr = new Sprite(hFrames[0]);
    const ax = ASSETS_MANIFEST.heroes.anchorRatio;
    this.heroPrevSpr.anchor.set(ax, 1);
    this.heroCurSpr.anchor.set(ax, 1);
    this.heroFlashSpr.anchor.set(ax, 1);
    this.heroFlashSpr.blendMode = 'add';
    this.heroFlashSpr.alpha = 0;
    this.heroPrevSpr.alpha = 0;

    this.heroRoot.addChild(
      this.heroShadowGfx,
      this.heroAuraSpr,
      this.heroPrevSpr,
      this.heroCurSpr,
      this.heroFlashSpr,
      this.heroStatusGfx
    );
    this.entityLayer.addChild(this.heroRoot);

    // Build dungeon topology and enter Start room
    this.buildDungeonMap(1);
    this.enterRoom(this.curRoomId, null);
    this.cbs.onBanner(`⚔️ 进入副本：${this.dungeonSpec.name} [${this.diffSpec.short}]`);

    // Bind controls
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    app.canvas.addEventListener('mousedown', this.onMouseDownBound);
    app.canvas.addEventListener('contextmenu', this.onContextMenuBound);

    this.runStartMs = performance.now();
    app.ticker.add((ticker) => {
      if (this.destroyed || !this.app) return;
      const dtRaw = Math.min(0.04, ticker.deltaMS * 0.001);
      if (dtRaw > 0.001) this.fpsSmooth = lerp(this.fpsSmooth, 1 / dtRaw, 0.08);
      this.stepAndRender(dtRaw);
    });
  }

  public destroy(): void {
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    if (this.app) {
      this.app.canvas.removeEventListener('mousedown', this.onMouseDownBound);
      this.app.canvas.removeEventListener('contextmenu', this.onContextMenuBound);
      this.app.destroy({ removeView: true }, { children: true, texture: false });
      this.app = null;
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.keys.clear();
  }

  public setAudio(on: boolean): void {
    this.cfg.audioEnabled = on;
  }

  public setTouchMove(mx: number, mz: number): void {
    this.touchMoveX = clamp(mx, -1, 1);
    this.touchMoveZ = clamp(mz, -1, 1);
  }

  public setTouchHoldAttack(holding: boolean): void {
    this.touchHoldAttack = holding;
    if (holding && !this.paused && !this.ended) this.tryAttack();
  }

  public triggerAttackFromHud(): void {
    if (!this.paused && !this.ended) this.tryAttack();
  }

  public triggerJumpFromHud(): void {
    if (!this.paused && !this.ended) this.tryJump();
  }

  public triggerSkillFromHud(slot: 0 | 1 | 2 | 3): void {
    if (!this.paused && !this.ended) this.trySkill(slot);
  }

  public triggerLauncherFromHud(): void {
    if (!this.paused && !this.ended) this.tryLauncher();
  }

  public triggerDashFromHud(): void {
    if (!this.paused && !this.ended) this.tryDash();
  }

  public usePotion(kind: 'hp' | 'mp'): void {
    if (this.paused || this.ended) return;
    if (kind === 'hp') {
      if (this.p.potHp <= 0 || this.p.hp >= this.p.maxHp) return;
      this.p.potHp--;
      const heal = Math.round(this.p.maxHp * 0.45);
      this.p.hp = Math.min(this.p.maxHp, this.p.hp + heal);
      playSfx('coin', this.cfg.audioEnabled);
      this.spawnRing(this.p.x, this.p.z, 0x5cff9d, 70);
      this.spawnFloat(this.p.x, this.p.z - this.p.alt - 86, `+${heal} HP`, '#5cff9d', false);
    } else {
      if (this.p.potMp <= 0) return;
      this.p.potMp--;
      this.p.mp = Math.min(this.p.maxMp, this.p.mp + 65);
      this.p.energy = Math.min(100, this.p.energy + 35);
      playSfx('deflect', this.cfg.audioEnabled);
      this.spawnRing(this.p.x, this.p.z, 0x38bdf8, 70);
      this.spawnFloat(this.p.x, this.p.z - this.p.alt - 86, '+65 MP / +35% 觉醒', '#7dd3fc', false);
    }
  }

  public applyRelicChoice(relic: RunRelic): void {
    this.relics.push(relic);
    if (relic.id === 'vamp') { this.mods.lifesteal += 3; this.mods.killHeal += 8; }
    else if (relic.id === 'reach') { this.p.atk += 10; this.p.range = Math.round(this.p.range * 1.22); }
    else if (relic.id === 'cdr') { this.mods.cdrMul *= 0.76; this.mods.mpRegen += 5; }
    else if (relic.id === 'dash') { this.mods.dashCdMul *= 0.65; this.mods.dashDmg += 30; }
    else if (relic.id === 'shield') {
      this.p.maxHp += 35;
      this.p.hp = Math.min(this.p.maxHp, this.p.hp + 45);
      this.mods.roomShield += 32;
      this.p.shield += 32;
    } else if (relic.id === 'wisp') { this.mods.autoWisp += 1; }
    else if (relic.id === 'crit') { this.mods.critChance += 0.24; this.mods.staggerMul *= 1.4; this.mods.energyMul += 0.45; }
    playSfx('epic', this.cfg.audioEnabled);
    this.cbs.onBanner(`✨ 史诗祭坛赐福激活：【${relic.name}】`);
    this.paused = false;
  }

  // =========================================================================
  // Dungeon Map Generator & Room Lifecycle
  // =========================================================================
  private buildDungeonMap(waveNum: number): void {
    this.rooms = {};
    const makeKey = (x: number, y: number) => `${x},${y}`;

    if (this.dungeonSpec.id === 'bossrush') {
      this.rooms['0,0'] = this.buildRoom({ id: '0,0', gx: 0, gy: 0, kind: 'boss', doors: { N: null, S: null, W: null, E: null } }, 1);
      this.curRoomId = '0,0';
      this.mapCols = 1;
      this.mapRows = 1;
      return;
    }
    if (this.dungeonSpec.id === 'endless') {
      const kind = waveNum % 3 === 0 ? 'boss' : waveNum % 2 === 0 ? 'elite' : 'combat';
      this.rooms['0,0'] = this.buildRoom({ id: '0,0', gx: 0, gy: 0, kind, doors: { N: null, S: null, W: null, E: 'NEXT_WAVE' } }, waveNum);
      this.curRoomId = '0,0';
      this.mapCols = 1;
      this.mapRows = 1;
      return;
    }

    const layouts: Record<string, { gx: number; gy: number; kind: RoomState['kind'] }[]> = {
      sanctum: [
        { gx: 0, gy: 1, kind: 'start' }, { gx: 1, gy: 1, kind: 'combat' }, { gx: 1, gy: 0, kind: 'treasure' },
        { gx: 2, gy: 1, kind: 'combat' }, { gx: 2, gy: 2, kind: 'shrine' }, { gx: 2, gy: 0, kind: 'elite' },
        { gx: 3, gy: 1, kind: 'boss' },
      ],
      catacombs: [
        { gx: 0, gy: 1, kind: 'start' }, { gx: 1, gy: 1, kind: 'combat' }, { gx: 1, gy: 0, kind: 'combat' },
        { gx: 2, gy: 0, kind: 'treasure' }, { gx: 1, gy: 2, kind: 'shrine' }, { gx: 2, gy: 1, kind: 'elite' },
        { gx: 2, gy: 2, kind: 'combat' }, { gx: 3, gy: 1, kind: 'boss' },
      ],
      cathedral: [
        { gx: 0, gy: 1, kind: 'start' }, { gx: 0, gy: 0, kind: 'treasure' }, { gx: 1, gy: 1, kind: 'combat' },
        { gx: 1, gy: 0, kind: 'combat' }, { gx: 1, gy: 2, kind: 'combat' }, { gx: 2, gy: 0, kind: 'elite' },
        { gx: 2, gy: 1, kind: 'elite' }, { gx: 2, gy: 2, kind: 'shrine' }, { gx: 3, gy: 1, kind: 'boss' },
      ],
    };

    const nodes = layouts[this.dungeonSpec.id] || layouts.sanctum;
    const nodeMap = new Map(nodes.map((n) => [makeKey(n.gx, n.gy), n]));
    for (const n of nodes) {
      const id = makeKey(n.gx, n.gy);
      const doors: RoomState['doors'] = { N: null, S: null, W: null, E: null };
      const link = (dir: keyof RoomState['doors'], nx: number, ny: number) => {
        const nk = makeKey(nx, ny);
        const nb = nodeMap.get(nk);
        if (!nb) return;
        if ((n.kind === 'boss' && dir !== 'W') || (nb.kind === 'boss' && dir !== 'E')) return;
        doors[dir] = nk;
      };
      link('N', n.gx, n.gy - 1);
      link('S', n.gx, n.gy + 1);
      link('W', n.gx - 1, n.gy);
      link('E', n.gx + 1, n.gy);
      this.rooms[id] = this.buildRoom({ id, gx: n.gx, gy: n.gy, kind: n.kind, doors }, 1);
    }
    this.curRoomId = '0,1';
    this.mapCols = 4;
    this.mapRows = 3;
  }

  private buildRoom(
    spec: { id: string; gx: number; gy: number; kind: RoomState['kind']; doors: RoomState['doors'] },
    waveNum: number
  ): RoomState {
    const isBoss = spec.kind === 'boss';
    const width = isBoss ? 1520 : 1460;
    const themeIdx = isBoss
      ? this.dungeonSpec.bossTheme
      : this.dungeonSpec.themes[(spec.gx + spec.gy + waveNum) % this.dungeonSpec.themes.length];
    const theme = ROOM_THEMES[themeIdx] || ROOM_THEMES[1];
    const scaleHp = this.dungeonSpec.baseScale * this.diffSpec.hpMul * (1 + (waveNum - 1) * 0.24);
    const scaleDmg = (0.9 + this.dungeonSpec.baseScale * 0.16) * this.diffSpec.dmgMul * (1 + (waveNum - 1) * 0.14);

    const enemies: EnemyEntity[] = [];
    const crates: CrateEntity[] = [];
    const torches: { x: number; y: number }[] = [];
    for (let tx = 180; tx < width - 140; tx += 360) torches.push({ x: tx, y: Z_MIN });

    if (spec.kind === 'start') {
      crates.push(this.createCrate(960, 430, 'supply'));
      crates.push(this.createCrate(1060, 540, 'supply'));
    } else if (spec.kind === 'shrine') {
      crates.push(this.createCrate(width * 0.5, Z_MID - 12, 'shrine'));
    } else if (spec.kind === 'treasure') {
      crates.push(this.createCrate(width * 0.62, Z_MID, 'chest'));
      enemies.push(this.createEnemy('stalker', 720, 425, scaleHp, scaleDmg, false));
      enemies.push(this.createEnemy('reaper', 1080, 520, scaleHp, scaleDmg, true));
    } else if (spec.kind === 'elite') {
      crates.push(this.createCrate(340, 420, 'supply'));
      enemies.push(this.createEnemy('heavy', 860, 480, scaleHp, scaleDmg, true));
      enemies.push(this.createEnemy('reaper', 1120, 415, scaleHp, scaleDmg, true));
      enemies.push(this.createEnemy('wraith', 1180, 555, scaleHp, scaleDmg, false));
      enemies.push(this.createEnemy('stalker', 680, 545, scaleHp, scaleDmg, false));
    } else if (spec.kind === 'boss') {
      crates.push(this.createCrate(260, 425, 'supply'));
      crates.push(this.createCrate(1260, 560, 'supply'));
      enemies.push(this.createEnemy('boss', 1060, Z_MID, scaleHp, scaleDmg, true));
    } else {
      crates.push(this.createCrate(420, 405, 'supply'));
      const count = 4 + ((spec.gx + spec.gy) % 2);
      const laneZs = [408, 462, 518, 568, 440, 545];
      for (let i = 0; i < count; i++) {
        const ex = clamp(620 + i * 145 + (Math.random() - 0.5) * 45, 460, width - 220);
        const ez = laneZs[i % laneZs.length];
        const roll = (i + spec.gx + waveNum) % 4;
        const t: EnemyEntity['type'] = roll === 0 ? 'stalker' : roll === 1 ? 'wraith' : roll === 2 ? 'reaper' : 'heavy';
        enemies.push(this.createEnemy(t, ex, ez, scaleHp, scaleDmg, false));
      }
    }

    return {
      ...spec,
      width,
      themeIdx,
      theme,
      enemies,
      crates,
      loots: [],
      torches,
      visited: spec.kind === 'start',
      cleared: enemies.length === 0,
    };
  }

  private createCrate(x: number, z: number, kind: CrateEntity['kind']): CrateEntity {
    const b = this.bundle!;
    const root = new Container();
    const sh = new Graphics().ellipse(0, 3, 30, 9).fill({ color: 0x000000, alpha: 0.52 });
    root.addChild(sh);

    let circle: Sprite | undefined;
    let glow: Sprite | undefined;
    if (kind === 'shrine') {
      const wrap = new Container();
      wrap.scale.set(1, 0.36);
      circle = new Sprite(b.props.magicCircle);
      circle.anchor.set(0.5);
      circle.width = 168;
      circle.height = 168;
      circle.blendMode = 'add';
      circle.alpha = 0.52;
      wrap.addChild(circle);
      root.addChild(wrap);
    }
    if (kind === 'chest') {
      glow = new Sprite(b.glowTex);
      glow.anchor.set(0.5);
      glow.position.set(0, -34);
      glow.width = glow.height = 128;
      glow.tint = 0xffd166;
      glow.blendMode = 'add';
      glow.alpha = 0.52;
      root.addChild(glow);
    }

    const tex = kind === 'chest' ? b.props.chest : kind === 'shrine' ? b.props.shrine : b.props.urn;
    const spr = new Sprite(tex);
    spr.anchor.set(0.5, 1);
    const targetH = kind === 'shrine' ? 128 : kind === 'chest' ? 84 : 74;
    const sc = targetH / Math.max(1, tex.height);
    spr.scale.set(sc);
    spr.position.set(0, 8);
    root.addChild(spr);

    if (kind !== 'supply') {
      const lbl = new Text({
        text: kind === 'chest' ? '✨ 史诗宝箱 (斩击开启)' : '⛩️ 暗黑祭坛 (斩击赐福)',
        style: new TextStyle({
          fontFamily: '"PingFang SC", ui-monospace, sans-serif',
          fontSize: 12,
          fontWeight: '800',
          fill: kind === 'chest' ? '#ffd166' : '#00e5ff',
          stroke: { color: '#040308', width: 3.5 },
        }),
      });
      lbl.anchor.set(0.5, 1);
      lbl.position.set(0, -targetH - 2);
      root.addChild(lbl);
    }

    root.position.set(x, z);
    root.zIndex = z;
    return { x, z, kind, broken: false, root, spr, glow, circle };
  }

  private createEnemy(
    type: EnemyEntity['type'],
    x: number,
    z: number,
    scaleHp: number,
    scaleDmg: number,
    isElite: boolean
  ): EnemyEntity {
    const b = this.bundle!;
    const spec = b.enemyFrames[type] || b.enemyFrames.stalker;
    const root = new Container();
    const statusGfx = new Graphics();
    const spr = new Sprite(spec.frames[0]);
    const flashSpr = new Sprite(spec.frames[0]);
    const isBoss = type === 'boss';
    const isFloat = type === 'wraith' || type === 'reaper';

    spr.anchor.set(0.52, isBoss ? 0.54 : isFloat ? 0.78 : 1);
    flashSpr.anchor.copyFrom(spr.anchor);
    flashSpr.blendMode = 'add';
    flashSpr.alpha = 0;

    const drawH = isBoss ? 268 : type === 'heavy' ? 138 : type === 'reaper' ? 128 : type === 'wraith' ? 114 : 104;
    const baseSc = drawH / Math.max(1, spec.cellH);
    spr.scale.set(baseSc);
    flashSpr.scale.set(baseSc);

    const hpBarGfx = new Graphics();
    const warnTxt = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'ui-monospace, "PingFang SC", sans-serif',
        fontWeight: '900',
        fontSize: 18,
        fill: '#ff3858',
        stroke: { color: '#040308', width: 4 },
      }),
    });
    warnTxt.anchor.set(0.5, 1);

    root.addChild(statusGfx, spr, flashSpr, hpBarGfx, warnTxt);

    const baseHp = isBoss ? 920 : type === 'heavy' ? (isElite ? 260 : 165) : type === 'reaper' ? (isElite ? 190 : 120) : type === 'wraith' ? 84 : 96;
    const hp = Math.round(baseHp * scaleHp);
    const dmg = Math.round((isBoss ? 22 : type === 'heavy' ? 20 : type === 'reaper' ? 17 : type === 'wraith' ? 14 : 13) * scaleDmg);

    return {
      id: `${type}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      name: isBoss
        ? '深渊绯红之瞳 // THE CRIMSON ARCHON'
        : type === 'heavy'
        ? isElite ? '狂暴蚀界重甲领骑' : '蚀界重甲骑士'
        : type === 'reaper'
        ? isElite ? '猩红死神收割者' : '深渊镰刀收割者'
        : type === 'wraith'
        ? '幽冥能面怨灵'
        : '赛博潜行刺客',
      tier: isBoss ? '领主 BOSS' : isElite ? '精英 ELITE' : type === 'heavy' ? '重装' : type === 'reaper' ? '死神' : type === 'wraith' ? '术士' : '暗杀',
      x, z,
      alt: isBoss ? 95 : type === 'wraith' ? 46 : type === 'reaper' ? 24 : 0,
      baseAlt: isBoss ? 95 : type === 'wraith' ? 46 : type === 'reaper' ? 24 : 0,
      vx: 0, vz: 0, vAlt: 0,
      w: isBoss ? 124 : type === 'heavy' ? 64 : type === 'reaper' ? 58 : 48,
      h: isBoss ? 172 : type === 'heavy' ? 114 : type === 'reaper' ? 105 : 90,
      facing: -1,
      hp, maxHp: hp, ghostHp: hp,
      hpBars: isBoss ? 12 : isElite ? 4 : type === 'heavy' || type === 'reaper' ? 2 : 1,
      stagger: isBoss ? 130 : isElite ? 70 : type === 'heavy' ? 45 : 30,
      maxStagger: isBoss ? 130 : isElite ? 70 : type === 'heavy' ? 45 : 30,
      superArmor: isBoss,
      brokenT: 0,
      dmg,
      state: isBoss || type === 'wraith' ? 'hover' : type === 'reaper' ? 'glide' : 'patrol',
      timer: 0.7 + Math.random() * 0.7,
      atkCycle: 0,
      hurtT: 0, frozenT: 0, burnT: 0, phase2: false,
      phase: Math.random() * 6,
      homeX: x,
      laserActive: 0, laserZ: z,
      root, spr, flashSpr, hpBarGfx, statusGfx, warnTxt,
    };
  }

  private enterRoom(roomId: string, fromDir: 'N' | 'S' | 'W' | 'E' | null): void {
    if (roomId === 'NEXT_WAVE') {
      this.wave++;
      this.buildDungeonMap(this.wave);
      roomId = this.curRoomId;
    }
    const rm = this.rooms[roomId];
    if (!rm || !this.bundle) return;

    // Detach previous room entities without destroying rooms we may revisit
    if (this.room) {
      for (const e of this.room.enemies) this.entityLayer.removeChild(e.root);
      for (const c of this.room.crates) this.entityLayer.removeChild(c.root);
      for (const l of this.room.loots) this.entityLayer.removeChild(l.root);
    }

    // Clear transient projectiles / zones / warnings
    for (const pr of this.projectiles) { this.vfxLayer.removeChild(pr.spr); pr.spr.destroy(); }
    this.projectiles.length = 0;
    for (const z of this.zones) {
      this.zoneLayer.removeChild(z.circleWrap); z.circleWrap.destroy({ children: true });
      if (z.cycloneSpr) { this.zoneLayer.removeChild(z.cycloneSpr); z.cycloneSpr.destroy(); }
    }
    this.zones.length = 0;
    this.warnings.length = 0;
    this.slashes.length = 0;

    this.curRoomId = roomId;
    this.room = rm;
    rm.visited = true;
    this.roomFadeT = 0.34;

    // Swap backdrop texture & rebuild tiled floor + braziers + gates for this room
    const bgTex = this.bundle.stageBgs[String(rm.themeIdx)] || this.bundle.stageBgs['1'];
    if (this.bgSprA && this.bgSprB) {
      this.bgSprA.texture = bgTex;
      this.bgSprB.texture = bgTex;
    }

    this.floorContainer.removeChildren().forEach((c) => c.destroy());
    const flTex = this.bundle.props.floorTile;
    const flTop = Z_MIN - 14;
    const flH = Z_MAX - Z_MIN + 56;
    const tileW = flH * (flTex.width / Math.max(1, flTex.height));
    for (let tx = 0; tx < rm.width; tx += tileW - 1) {
      const s = new Sprite(flTex);
      s.position.set(tx, flTop);
      s.width = tileW;
      s.height = flH;
      this.floorContainer.addChild(s);
    }
    const flTint = new Graphics()
      .rect(0, flTop, rm.width, flH + 120).fill({ color: rm.theme.tintHex, alpha: rm.theme.tintAlpha })
      .rect(0, flTop + flH - 4, rm.width, 160).fill({ color: 0x06050a });
    this.floorContainer.addChild(flTint);

    // Center rotating gothic magic circle (flat 2.5D ellipse via wrapper scale!)
    if (this.centerCircle) {
      this.centerCircleWrap.position.set(rm.width * 0.5, Z_MID);
      const rad = rm.kind === 'boss' ? 245 : 185;
      this.centerCircle.width = rad * 2;
      this.centerCircle.height = rad * 2;
      this.centerCircle.tint = rm.theme.runeHex;
      this.centerCircle.alpha = rm.kind === 'boss' ? 0.55 : rm.kind === 'shrine' ? 0.44 : 0.24;
    }

    // Braziers along Z_MIN
    this.brazierLayer.removeChildren().forEach((c) => c.destroy());
    const brTex = this.bundle.props.brazier;
    for (const tc of rm.torches) {
      if (rm.doors.N && Math.abs(tc.x - rm.width * 0.5) < 110) continue;
      const bh = 114;
      const bw = bh * (brTex.width / Math.max(1, brTex.height));
      const g = new Sprite(this.bundle.glowTex);
      g.anchor.set(0.5);
      g.position.set(tc.x, tc.y - bh + 28);
      g.width = g.height = 158;
      g.tint = rm.theme.flameHex;
      g.blendMode = 'add';
      g.alpha = 0.40;
      const br = new Sprite(brTex);
      br.anchor.set(0.5, 1);
      br.position.set(tc.x, tc.y + 8);
      br.width = bw;
      br.height = bh;
      this.brazierLayer.addChild(g, br);
    }

    this.rebuildGates();

    // Attach room entities
    for (const c of rm.crates) if (!c.broken) this.entityLayer.addChild(c.root);
    for (const l of rm.loots) this.entityLayer.addChild(l.root);
    for (const e of rm.enemies) if (e.hp > 0) this.entityLayer.addChild(e.root);

    // Reposition hero at entry doorway
    this.p.alt = 0; this.p.vAlt = 0; this.p.vx = 0; this.p.vz = 0; this.p.plunge = false;
    this.p.shield = Math.max(this.p.shield, this.mods.roomShield);
    if (fromDir === 'W') { this.p.x = rm.width - 168; this.p.z = Z_MID; this.p.facing = -1; }
    else if (fromDir === 'E') { this.p.x = 168; this.p.z = Z_MID; this.p.facing = 1; }
    else if (fromDir === 'N') { this.p.x = rm.width * 0.5; this.p.z = Z_MAX - 42; }
    else if (fromDir === 'S') { this.p.x = rm.width * 0.5; this.p.z = Z_MIN + 44; }
    else { this.p.x = 220; this.p.z = Z_MID; this.p.facing = 1; }
    this.camX = clamp(this.p.x - 500, 0, Math.max(0, rm.width - 1000));

    if (rm.kind === 'boss') {
      const b = rm.enemies.find((e) => e.type === 'boss' && e.hp > 0);
      if (b) { this.lastTarget = b; this.targetHideT = 999; }
      this.cbs.onBanner('👹 WARNING · 深渊领主《深渊绯红之瞳》降临！');
    } else if (rm.kind === 'treasure' && !rm.cleared) {
      this.cbs.onBanner('✨ 秘宝宝箱房 · 击溃守卫斩开史诗宝箱！');
    } else if (rm.kind === 'shrine') {
      this.cbs.onBanner('⛩️ 暗黑祭坛 · 斩击祭坛获取史诗蚀界赐福！');
    } else if (rm.kind === 'elite' && !rm.cleared) {
      this.cbs.onBanner('💀 精英守卫房 · 注意敌方金色霸体与地面红圈预警！');
    }
    this.pushHud(true);
  }

  private rebuildGates(): void {
    if (!this.bundle || !this.room) return;
    this.gateLayer.removeChildren().forEach((c) => c.destroy());
    const rm = this.room;
    const open = rm.cleared;
    const archTex = open ? this.bundle.props.gateOpen : this.bundle.props.gateSealed;
    const floorTex = this.bundle.props.gateFloor;

    const addArch = (x: number, z: number, label: string, isNorth: boolean, flipX: number) => {
      const ah = isNorth ? 168 : 182;
      const aw = ah * (archTex.width / Math.max(1, archTex.height));
      const c = new Container();
      c.position.set(x, z);
      const sh = new Graphics().ellipse(0, 4, 54, 14).fill({ color: 0x000000, alpha: 0.55 });
      c.addChild(sh);
      if (open) {
        const gl = new Sprite(this.bundle!.glowTex);
        gl.anchor.set(0.5);
        gl.position.set(0, -ah * 0.45);
        gl.width = aw * 1.35;
        gl.height = ah * 1.1;
        gl.tint = rm.theme.runeHex;
        gl.blendMode = 'add';
        gl.alpha = 0.46;
        c.addChild(gl);
      }
      const sp = new Sprite(archTex);
      sp.anchor.set(0.5, 1);
      sp.position.set(0, 12);
      sp.width = aw;
      sp.height = ah;
      sp.scale.x *= flipX;
      c.addChild(sp);

      if (isNorth) {
        const fl = new Sprite(floorTex);
        fl.anchor.set(0.5);
        fl.width = 128;
        fl.height = 128 * (floorTex.height / Math.max(1, floorTex.width));
        fl.alpha = open ? 0.95 : 0.35;
        c.addChild(fl);
      }

      const txt = new Text({
        text: open ? label : '🔒 击杀全敌解锁',
        style: new TextStyle({
          fontFamily: '"PingFang SC", ui-monospace, sans-serif',
          fontSize: 12,
          fontWeight: '900',
          fill: open ? '#ffffff' : '#ff6b81',
          stroke: { color: '#040308', width: 3.5 },
        }),
      });
      txt.anchor.set(0.5, 1);
      txt.position.set(0, isNorth ? -168 : -178);
      c.addChild(txt);
      this.gateLayer.addChild(c);
    };

    if (rm.doors.W) addArch(62, Z_MID + 20, '← 前往西殿', false, 1);
    if (rm.doors.E) addArch(rm.width - 62, Z_MID + 20, rm.doors.E === 'NEXT_WAVE' ? '下一层 →' : '前往东殿 →', false, -1);
    if (rm.doors.N) addArch(rm.width * 0.5, Z_MIN + 14, '↑ 前往北殿', true, 1);
    if (rm.doors.S) {
      const c = new Container();
      c.position.set(rm.width * 0.5, Z_MAX + 4);
      const fl = new Sprite(floorTex);
      fl.anchor.set(0.5);
      fl.width = 166;
      fl.height = 166 * (floorTex.height / Math.max(1, floorTex.width));
      fl.alpha = open ? 0.98 : 0.36;
      c.addChild(fl);
      const txt = new Text({
        text: open ? '↓ 前往南殿' : '🔒 封印',
        style: new TextStyle({
          fontFamily: '"PingFang SC", ui-monospace, sans-serif',
          fontSize: 12, fontWeight: '900',
          fill: open ? '#ffffff' : '#ff6b81',
          stroke: { color: '#040308', width: 3.5 },
        }),
      });
      txt.anchor.set(0.5, 1);
      txt.position.set(0, -8);
      c.addChild(txt);
      this.gateLayer.addChild(c);
    }
  }

  // =========================================================================
  // Input & Player Combat Actions
  // =========================================================================
  private handleKeyDown(e: KeyboardEvent): void {
    if (this.paused || this.ended) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space') this.tryJump();
    else if (e.code === 'KeyJ') this.tryAttack();
    else if (e.code === 'KeyK') this.tryLauncher();
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') this.tryDash();
    else if (e.code === 'KeyQ' || e.code === 'KeyU') this.trySkill(0);
    else if (e.code === 'KeyE' || e.code === 'KeyI') this.trySkill(1);
    else if (e.code === 'KeyR' || e.code === 'KeyO') this.trySkill(2);
    else if (e.code === 'KeyF' || e.code === 'KeyP') this.trySkill(3);
    else if (e.code === 'Digit1') this.usePotion('hp');
    else if (e.code === 'Digit2') this.usePotion('mp');
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.paused || this.ended) return;
    if (e.button === 0) this.tryAttack();
    else if (e.button === 2) this.tryLauncher();
  }

  private tryJump(): void {
    const p = this.p;
    if (p.alt <= 2 || p.jumpsLeft > 0) {
      const isAir = p.alt > 2;
      p.vAlt = isAir ? 595 : 660;
      p.jumpsLeft = isAir ? p.jumpsLeft - 1 : this.mods.maxJumps - 1;
      p.animSqX = 0.82;
      p.animSqY = 1.22;
      playSfx('jump', this.cfg.audioEnabled);
      this.spawnRing(p.x, p.z, this.kit.hex, isAir ? 50 : 32);
    }
  }

  private tryDash(): void {
    const p = this.p;
    if (p.dashCd > 0 || p.dashT > 0) return;
    let dx = 0; let dz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dz += 1;
    if (dx === 0 && dz === 0 && (Math.abs(this.touchMoveX) > 0.12 || Math.abs(this.touchMoveZ) > 0.12)) {
      dx = this.touchMoveX;
      dz = this.touchMoveZ;
    }
    if (dx === 0 && dz === 0) dx = p.facing;
    else {
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      if (Math.abs(dx) > 0.1) p.facing = dx > 0 ? 1 : -1;
    }
    p.dashT = 0.17;
    p.dashCd = 0.56 * this.mods.dashCdMul;
    p.invulnT = Math.max(p.invulnT, 0.26);
    p.vx = dx * 960;
    p.vz = dz * 620;
    p.animSqX = 1.24;
    p.animSqY = 0.82;
    playSfx('dash', this.cfg.audioEnabled);
    this.spawnSparks(p.x, p.z - p.alt - 42, this.kit.hex, 8);
  }

  private tryLauncher(): void {
    const p = this.p;
    if (p.launchCd > 0) return;
    p.launchCd = 0.72;
    p.atkT = 0.28; p.atkDur = 0.28; p.combo = 1; p.atkKind = 'launch';
    p.vx += p.facing * 145;
    p.animSqX = 0.88; p.animSqY = 1.18; p.animTilt = -0.09;
    playSfx('slash', this.cfg.audioEnabled);

    const hitX = p.x + p.facing * 64;
    this.slashes.push({ x: p.x + p.facing * 26, y: p.z - p.alt - 46, facing: p.facing, radius: p.range * 1.05, combo: 1, color: 0xffd166, life: 1.0 });

    for (const e of this.room.enemies) {
      if (e.hp <= 0) continue;
      if (Math.abs(e.x - hitX) < p.range * 0.72 + e.w * 0.5 && Math.abs(e.z - p.z) < 58 && Math.abs(e.alt - p.alt) < 120) {
        const launched = !e.superArmor && e.type !== 'boss';
        this.hitEnemy(e, Math.round(p.atk * 1.3), false, p.facing * 120, launched ? 510 : 0, 14);
        if (launched) {
          this.techScore += 25;
          this.spawnFloat(e.x, e.z - e.alt - 94, '⬆ 浮空 LAUNCH!', '#ffd166', false);
        }
        p.mp = Math.min(p.maxMp, p.mp + 5);
        p.energy = Math.min(100, p.energy + 10 * this.mods.energyMul);
      }
    }
    this.checkCrateHits(hitX, p.z, p.range * 0.8, 60);
  }

  private tryAttack(): void {
    const p = this.p;
    if (p.atkCd > 0) return;

    if (p.alt > 24 && !p.plunge && (this.keys.has('KeyS') || this.keys.has('ArrowDown'))) {
      p.plunge = true; p.vAlt = -1120; p.atkT = 0.36; p.atkDur = 0.36; p.combo = 2; p.atkKind = 'plunge';
      playSfx('dash', this.cfg.audioEnabled);
      this.spawnFloat(p.x, p.z - p.alt - 78, '⬇ 坠星重劈!', this.kit.accent, false);
      return;
    }

    const L = ASSETS_MANIFEST.heroes.layout;
    p.combo = p.comboResetT > 0 ? (p.combo + 1) % 3 : 0;
    p.atkKind = 'combo';
    p.atkDur = p.combo === 2 ? 0.30 : 0.22;
    p.atkT = p.atkDur;
    p.atkCd = p.combo === 2 ? 0.24 : 0.15;
    p.comboResetT = 0.82;
    p.vx += p.facing * (p.combo === 2 ? 235 : 120);
    p.animSqX = p.combo === 2 ? 1.18 : 1.11;
    p.animSqY = p.combo === 2 ? 0.88 : 0.94;
    p.animTilt = p.combo === 2 ? 0.10 : 0.06;

    this.spawnGhost(p.x - p.facing * 12, p.z, p.alt, p.facing, p.combo === 0 ? L.smear : p.combo === 1 ? L.hit2 : L.finisher, 0.22);
    playSfx('slash', this.cfg.audioEnabled);

    const reach = p.range * (p.combo === 2 ? 1.24 : 1.0);
    const hitX = p.x + p.facing * (reach * 0.54);
    const isHeavy = p.combo === 2;
    this.slashes.push({ x: p.x + p.facing * 20, y: p.z - p.alt - 46, facing: p.facing, radius: reach, combo: p.combo, color: isHeavy ? this.kit.altHex : this.kit.hex, life: 1.0 });

    if (isHeavy) {
      this.spawnVfx(p.x + p.facing * 56, p.z - p.alt - 48, this.cfg.heroId, false, p.facing, 0.95, 0.30);
    }

    // 1. Deflect enemy projectiles
    for (const proj of this.projectiles) {
      if (proj.friendly) continue;
      if (Math.abs(proj.x - hitX) < reach * 0.78 && Math.abs(proj.z - p.z) < 62) {
        proj.friendly = true;
        proj.vx = p.facing * Math.max(540, Math.abs(proj.vx) * 1.65);
        proj.vz *= -0.25;
        proj.dmg = Math.round(p.atk * 2.2);
        proj.spr.tint = this.kit.hex;
        this.hitStop = 0.05; this.shake = 12; this.techScore += 60;
        p.energy = Math.min(100, p.energy + 22 * this.mods.energyMul);
        this.addComboHit(2);
        playSfx('deflect', this.cfg.audioEnabled);
        this.spawnFloat(proj.x, proj.z - proj.alt - 26, '✦ 弹反 DEFLECT!', '#00ffdd', true);
        this.spawnSparks(proj.x, proj.z - proj.alt - 20, 0x00ffdd, 10);
      }
    }

    this.checkCrateHits(hitX, p.z, reach * 0.78, 56);

    const rankTier = this.getComboRank().tier;
    for (const e of this.room.enemies) {
      if (e.hp <= 0) continue;
      if (Math.abs(e.x - hitX) < reach * 0.68 + e.w * 0.5 && Math.abs(e.z - p.z) < 56 && Math.abs(e.alt - p.alt) < 125) {
        const isCrit = isHeavy || Math.random() < this.mods.critChance + rankTier * 0.03;
        const dmg = Math.round(p.atk * (isHeavy ? 1.55 : 1.0) * (isCrit && !isHeavy ? 1.48 : 1.0));
        const juggleLift = e.alt > 10 ? 270 : isHeavy ? 140 : 0;
        this.hitEnemy(e, dmg, isCrit, p.facing * (isHeavy ? 290 : 140), juggleLift, isHeavy ? 14 : 6);
        p.mp = Math.min(p.maxMp, p.mp + 4);
        p.energy = Math.min(100, p.energy + (isCrit ? 12 : 8) * (this.mods.energyMul + rankTier * 0.08));
        if (this.mods.lifesteal > 0) p.hp = Math.min(p.maxHp, p.hp + this.mods.lifesteal);
        if (this.cfg.heroId === 'frost') e.frozenT = Math.max(e.frozenT, 1.2);
        if (this.cfg.heroId === 'jade') e.burnT = 3.5;
      }
    }
  }

  private getSkillMaxCd(slotIdx: 0 | 1 | 2 | 3): number {
    const sk = this.kit.skills[slotIdx];
    const spLv = this.cfg.stats.skillLevels[slotIdx] || 1;
    return Number((sk.cd * this.mods.cdrMul * Math.max(0.75, 1 - (spLv - 1) * 0.05)).toFixed(2));
  }

  private getSkillPowerMul(slotIdx: 0 | 1 | 2 | 3): number {
    const spLv = this.cfg.stats.skillLevels[slotIdx] || 1;
    return this.mods.skillDmgMul * (1 + (spLv - 1) * 0.18);
  }

  private trySkill(slotIdx: 0 | 1 | 2 | 3): void {
    const p = this.p;
    const sk = this.kit.skills[slotIdx];
    const hid = this.cfg.heroId;
    const L = ASSETS_MANIFEST.heroes.layout;

    if (sk.isUlt) {
      if (p.energy < 100) {
        this.spawnFloat(p.x, p.z - p.alt - 80, `觉醒充能 ${Math.round(p.energy)}%`, '#94a3b8', false);
        return;
      }
      p.energy = 0;
    } else {
      if (p.skillCds[slotIdx] > 0) return;
      if (p.mp < sk.mp) {
        this.spawnFloat(p.x, p.z - p.alt - 80, 'MP 不足!', '#38bdf8', false);
        return;
      }
      p.mp -= sk.mp;
      p.skillCds[slotIdx] = this.getSkillMaxCd(slotIdx);
    }

    const pow = this.getSkillPowerMul(slotIdx);
    p.atkDur = sk.isUlt ? 0.52 : slotIdx === 2 ? 0.38 : 0.34;
    p.atkT = p.atkDur;
    p.combo = 2;
    p.atkKind = sk.isUlt ? 'ult' : slotIdx === 0 ? 'skill_q' : slotIdx === 1 ? 'skill_e' : 'skill_r';
    p.invulnT = Math.max(p.invulnT, sk.isUlt ? 1.0 : 0.28);
    p.animSqX = 1.16; p.animSqY = 0.88; p.animTilt = 0.10;
    this.shake = Math.max(this.shake, sk.isUlt ? 22 : slotIdx === 2 ? 16 : 12);
    playSfx(sk.isUlt ? 'ult' : 'crit', this.cfg.audioEnabled);
    this.spawnFloat(p.x, p.z - p.alt - 92, `${sk.isUlt ? '👑 ' : '⚡ '}${sk.name}!`, this.kit.accent, false);

    if (slotIdx === 0) {
      if (hid === 'crimson') {
        this.spawnVfx(p.x + p.facing * 50, p.z - 46, 'crimson', false, p.facing, 1.25, 0.34);
        this.spawnProjectile({
          friendly: true, pierce: true, hitIds: new Set(), projKind: 'wave',
          x: p.x + p.facing * 44, z: p.z, alt: p.alt, vx: p.facing * 650, vz: 0,
          dmg: Math.round(p.atk * 2.4 * pow), lifesteal: 8, color: 0xff2442, r: 42, zTol: 72, life: 1.05,
        });
      } else {
        const sx = p.x;
        const ex = clamp(p.x + p.facing * 245, 72, this.room.width - 72);
        for (let k = 0; k < 4; k++) {
          this.spawnGhost(lerp(sx, ex, k / 4), p.z, p.alt, p.facing, k < 2 ? L.dash : L.smear, 0.30 - k * 0.04);
        }
        if (hid === 'cyber') this.bolts.push({ x1: sx, y1: p.z - 44, x2: ex, y2: p.z - 44, life: 0.36, color: 0x00e5ff });
        this.spawnVfx((sx + ex) * 0.5, p.z - 46, hid, false, p.facing, 1.32, 0.38);
        p.x = ex;
        const lo = Math.min(sx, ex) - 50;
        const hi = Math.max(sx, ex) + 50;
        for (const e of this.room.enemies) {
          if (e.hp > 0 && e.x >= lo && e.x <= hi && Math.abs(e.z - p.z) < 76) {
            this.hitEnemy(e, Math.round(p.atk * 2.3 * pow), true, p.facing * 220, 180, 18);
            if (hid === 'frost') e.frozenT = Math.max(e.frozenT, 2.0);
            if (hid === 'jade') e.burnT = 4.0;
            p.energy = Math.min(100, p.energy + 12 * this.mods.energyMul);
          }
        }
        if (hid === 'jade') {
          for (let w = 0; w < 2; w++) {
            this.spawnProjectile({
              friendly: true, homing: true, projKind: 'wisp',
              x: p.x, z: p.z + (w === 0 ? -24 : 24), alt: 40, vx: p.facing * 240, vz: 0,
              dmg: Math.round(p.atk * 1.0 * pow), color: 0x18f2a8, r: 10, zTol: 55, life: 2.6,
            });
          }
        }
      }
      return;
    }

    if (slotIdx === 1) {
      if (hid === 'cyber') {
        const zx = clamp(p.x + p.facing * 170, 110, this.room.width - 110);
        this.spawnZone('vortex', zx, p.z, 175, 115, this.kit.hex, 1.7, Math.round(p.atk * 0.55 * pow), 8);
      } else if (hid === 'crimson') {
        const pullX = clamp(p.x + p.facing * 88, 90, this.room.width - 90);
        this.spawnVfx(pullX, p.z - 46, 'crimson', false, p.facing, 1.32, 0.40);
        for (const e of this.room.enemies) {
          if (e.hp > 0 && Math.abs(e.x - (p.x + p.facing * 180)) < 240 && Math.abs(e.z - p.z) < 125) {
            this.bolts.push({ x1: p.x + p.facing * 22, y1: p.z - 42, x2: e.x, y2: e.z - 42, life: 0.34, color: 0xff2442 });
            if (e.type !== 'boss') { e.x = lerp(e.x, pullX, 0.78); e.z = lerp(e.z, p.z, 0.72); }
            this.hitEnemy(e, Math.round(p.atk * 1.95 * pow), true, 0, e.type === 'boss' ? 0 : 420, 22);
            p.energy = Math.min(100, p.energy + 10 * this.mods.energyMul);
          }
        }
      } else if (hid === 'frost') {
        p.shield = Math.min(p.maxHp, p.shield + 22);
        this.spawnRing(p.x, p.z, 0xbae6fd, 225);
        this.spawnVfx(p.x, p.z - 44, 'frost', false, p.facing, 1.48, 0.48);
        for (const e of this.room.enemies) {
          if (e.hp > 0 && Math.hypot((e.x - p.x) * 0.85, (e.z - p.z) * 1.45) < 220) {
            e.frozenT = Math.max(e.frozenT, 2.8);
            this.hitEnemy(e, Math.round(p.atk * 2.15 * pow), true, (e.x >= p.x ? 1 : -1) * 160, 220, 20);
            p.energy = Math.min(100, p.energy + 10 * this.mods.energyMul);
          }
        }
      } else {
        const zx = clamp(p.x + p.facing * 155, 110, this.room.width - 110);
        this.spawnZone('torii', zx, p.z, 165, 110, 0x18f2a8, 1.75, Math.round(p.atk * 0.65 * pow), 8);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          this.spawnProjectile({
            friendly: true, homing: true, projKind: 'wisp',
            x: p.x + Math.cos(a) * 36, z: p.z + Math.sin(a) * 26, alt: 44,
            vx: Math.cos(a) * 230, vz: Math.sin(a) * 140,
            dmg: Math.round(p.atk * 1.05 * pow), color: 0x18f2a8, r: 10, zTol: 55, life: 3.0,
          });
        }
      }
      return;
    }

    if (slotIdx === 2) {
      if (hid === 'cyber') {
        const zx = clamp(p.x + p.facing * 185, 110, this.room.width - 110);
        this.spawnVfx(zx, p.z - 98, 'cyber', true, p.facing, 1.45, 0.82);
        this.spawnZone('pillar', zx, p.z, 155, 105, this.kit.hex, 0.92, Math.round(p.atk * 1.15 * pow), 20);
      } else if (hid === 'crimson') {
        p.superArmorT = Math.max(p.superArmorT, 0.75);
        const zx = clamp(p.x + p.facing * 145, 100, this.room.width - 100);
        this.spawnVfx(zx, p.z - 54, 'crimson', true, p.facing, 1.55, 0.68);
        this.spawnRing(zx, p.z, 0xff2442, 210);
        this.hitStop = 0.055;
        for (const e of this.room.enemies) {
          if (e.hp > 0 && Math.hypot((e.x - zx) * 0.85, (e.z - p.z) * 1.35) < 210) {
            this.hitEnemy(e, Math.round(p.atk * 3.5 * pow), true, p.facing * 320, 320, 56);
            e.burnT = Math.max(e.burnT, 3.0);
            p.energy = Math.min(100, p.energy + 16 * this.mods.energyMul);
          }
        }
      } else if (hid === 'frost') {
        const zx = clamp(p.x + p.facing * 195, 120, this.room.width - 120);
        this.spawnZone('hail', zx, p.z, 195, 120, 0xbae6fd, 1.45, Math.round(p.atk * 0.95 * pow), 16);
      } else {
        this.spawnZone('cyclone', clamp(p.x + p.facing * 75, 90, this.room.width - 90), p.z, 130, 92, 0x18f2a8, 1.9, Math.round(p.atk * 0.76 * pow), 12, p.facing * 235);
      }
      return;
    }

    // SLOT 3 [F]: AWAKENING ULTIMATE + FULL-SCREEN PORTRAIT CUT-IN!
    this.cbs.onCutIn(hid, sk.name, this.kit.accent);
    this.zapFlash = 0.54;
    this.hitStop = 0.08;
    const cx = clamp(p.x + p.facing * 160, 180, this.room.width - 180);
    this.spawnVfx(cx, p.z - 88, hid, true, p.facing, 2.1, 1.05);
    this.spawnRing(p.x, p.z, this.kit.hex, 440);

    if (hid === 'cyber') {
      this.timeSlow = 3.5;
      for (const e of this.room.enemies) {
        if (e.hp <= 0) continue;
        this.bolts.push({ x1: p.x, y1: p.z - 54, x2: e.x, y2: e.z - e.alt - 42, life: 0.56, color: 0x00e5ff });
        this.hitEnemy(e, Math.round(p.atk * 4.2 * pow), true, 0, 260, 62);
      }
    } else if (hid === 'crimson') {
      this.slashes.push({ x: p.x, y: p.z - 48, facing: p.facing, radius: 520, combo: 2, color: 0xff2442, life: 1.4 });
      let heal = 0;
      for (const e of this.room.enemies) {
        if (e.hp <= 0) continue;
        this.hitEnemy(e, Math.round(p.atk * 4.6 * pow), true, p.facing * 360, 280, 66);
        heal += 12;
      }
      if (heal > 0) {
        p.hp = Math.min(p.maxHp, p.hp + Math.min(54, heal));
        this.spawnFloat(p.x, p.z - 76, `+${Math.min(54, heal)} HP`, '#5cff9d', false);
      }
    } else if (hid === 'frost') {
      p.shield = Math.min(p.maxHp, p.shield + 45);
      for (const e of this.room.enemies) {
        if (e.hp <= 0) continue;
        e.frozenT = 4.5;
        this.hitEnemy(e, Math.round(p.atk * 3.9 * pow), true, (e.x >= p.x ? 1 : -1) * 200, 200, 58);
      }
    } else {
      for (const e of this.room.enemies) {
        if (e.hp <= 0) continue;
        e.burnT = 5.5;
        this.hitEnemy(e, Math.round(p.atk * 3.6 * pow), true, 0, 320, 50);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        this.spawnProjectile({
          friendly: true, homing: true, projKind: 'wisp',
          x: p.x + Math.cos(a) * 55, z: p.z + Math.sin(a) * 35, alt: 48,
          vx: Math.cos(a) * 280, vz: Math.sin(a) * 160,
          dmg: Math.round(p.atk * 1.4 * pow), color: 0x18f2a8, r: 11, zTol: 60, life: 3.6,
        });
      }
    }
  }

  // =========================================================================
  // Combat Resolution, Loot Drops & Enemy Damage
  // =========================================================================
  private checkCrateHits(hitX: number, hitZ: number, rX: number, rZ: number): void {
    for (const cr of this.room.crates) {
      if (cr.broken) continue;
      if (Math.abs(cr.x - hitX) < rX && Math.abs(cr.z - hitZ) < rZ) {
        cr.broken = true;
        this.entityLayer.removeChild(cr.root);
        playSfx('crit', this.cfg.audioEnabled);
        this.spawnSparks(cr.x, cr.z - 26, cr.kind === 'chest' ? 0xffd166 : this.kit.hex, 14);
        if (cr.kind === 'shrine') {
          this.paused = true;
          this.p.hp = Math.min(this.p.maxHp, this.p.hp + Math.round(this.p.maxHp * 0.35));
          this.p.potHp++;
          const picks = RUN_RELIC_POOL.slice().sort(() => Math.random() - 0.5).slice(0, 3);
          this.cbs.onShrineChoices(picks);
        } else if (cr.kind === 'chest') {
          const gear = rollEquipmentDrop({
            guaranteedMinRarity: 'unique',
            epicRateBonus: this.diffSpec.epicRate * 0.65,
            tierScale: this.dungeonSpec.baseScale,
          });
          this.spawnLoot(cr.x, cr.z, 'gear', 0, gear);
          this.spawnLoot(cr.x - 36, cr.z + 10, 'gold', 95);
          this.spawnLoot(cr.x + 36, cr.z - 10, 'shard', 10);
        } else {
          this.spawnLoot(cr.x, cr.z, Math.random() < 0.55 ? 'hp_orb' : 'mp_orb', 24);
          this.spawnLoot(cr.x + 18, cr.z + 6, 'gold', 30);
        }
      }
    }
  }

  private spawnLoot(x: number, z: number, kind: LootEntity['kind'], val = 20, gear?: GearItem): void {
    const b = this.bundle!;
    const a = Math.random() * Math.PI * 2;
    const sp = 55 + Math.random() * 85;
    const root = new Container();

    const sh = new Graphics().ellipse(0, 2, 14, 4.5).fill({ color: 0x000000, alpha: 0.48 });
    root.addChild(sh);

    const isBigGear = kind === 'gear' && gear && (gear.rarity === 'epic' || gear.rarity === 'legendary');
    const colHex =
      kind === 'gear' && gear
        ? parseInt(RARITY_META[gear.rarity].color.replace('#', ''), 16)
        : kind === 'gold'
        ? 0xffd166
        : kind === 'shard'
        ? 0xe879f9
        : kind === 'hp_orb' || kind === 'potion_hp'
        ? 0xff3858
        : 0x38bdf8;

    let beam: Sprite | undefined;
    if (isBigGear) {
      beam = new Sprite(b.beamTex);
      beam.anchor.set(0.5, 1);
      beam.width = gear!.rarity === 'epic' ? 56 : 40;
      beam.height = 420;
      beam.tint = colHex;
      beam.blendMode = 'add';
      beam.alpha = 0.85;
      root.addChild(beam);
    }

    const glow = new Sprite(b.glowTex);
    glow.anchor.set(0.5);
    glow.width = glow.height = kind === 'gear' ? 70 : 44;
    glow.tint = colHex;
    glow.blendMode = 'add';
    glow.alpha = 0.62;
    root.addChild(glow);

    const tex =
      kind === 'gear'
        ? b.props.lootEpic
        : kind === 'gold'
        ? b.props.lootGold
        : kind === 'hp_orb' || kind === 'potion_hp'
        ? b.props.lootHp
        : b.props.lootMp;
    const spr = new Sprite(tex);
    spr.anchor.set(0.5);
    const lh = kind === 'gear' ? 48 : 34;
    spr.height = lh;
    spr.width = lh * (tex.width / Math.max(1, tex.height));
    root.addChild(spr);

    let label: Text | undefined;
    if (kind === 'gear' && gear) {
      const rm = RARITY_META[gear.rarity];
      label = new Text({
        text: `[${rm.label}] ${gear.name}`,
        style: new TextStyle({
          fontFamily: '"PingFang SC", ui-monospace, sans-serif',
          fontSize: 12,
          fontWeight: '900',
          fill: rm.color,
          stroke: { color: '#040308', width: 3.5 },
        }),
      });
      label.anchor.set(0.5, 1);
      label.position.set(0, -48);
      root.addChild(label);
    }

    const lz = clamp(z, Z_MIN + 14, Z_MAX - 10);
    root.position.set(x, lz);
    root.zIndex = lz;
    this.entityLayer.addChild(root);

    this.room.loots.push({
      x, z: lz, alt: 18,
      vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.45,
      vAlt: kind === 'gear' ? 430 : 280,
      kind, val, gear, age: 0, root, spr, beam, glow, label,
    });
    if (isBigGear) playSfx('epic', this.cfg.audioEnabled);
  }

  private hitEnemy(
    e: EnemyEntity,
    rawDmg: number,
    isCrit: boolean,
    knockVx: number,
    launchVAlt = 0,
    staggerDmg = 8,
    allowHitStop = true
  ): void {
    const p = this.p;
    let dmg = rawDmg;
    const tags: string[] = [];

    const isCounter = e.state === 'windup' || e.state === 'attack' || e.state === 'laserCharge';
    const isBack = (p.x > e.x && e.facing < 0) || (p.x < e.x && e.facing > 0);
    const isAir = e.alt > 16;

    if (e.brokenT > 0) dmg = Math.round(dmg * 1.45);
    if (isCounter) { dmg = Math.round(dmg * 1.25); tags.push('破招 COUNTER!'); this.techScore += 35; }
    else if (isBack) { dmg = Math.round(dmg * 1.15); tags.push('背击 BACK!'); this.techScore += 20; }
    if (isAir) { dmg = Math.round(dmg * 1.15); tags.push('浮空 AERIAL!'); this.techScore += 18; }

    e.hp -= dmg;
    e.hurtT = 0.20;
    this.lastTarget = e;
    this.targetHideT = 5.5;

    if (e.brokenT <= 0 && e.maxStagger > 0) {
      e.stagger = Math.max(0, e.stagger - staggerDmg * this.mods.staggerMul);
      if (e.stagger <= 0 && (e.type === 'boss' || e.hpBars >= 2)) {
        e.brokenT = 3.2;
        e.superArmor = false;
        e.state = e.type === 'boss' ? 'hover' : 'patrol';
        e.laserActive = 0;
        this.hitStop = 0.06; this.shake = 18; this.techScore += 120;
        playSfx('break', this.cfg.audioEnabled);
        this.spawnRing(e.x, e.z, 0xfde047, 130);
        this.spawnFloat(e.x, e.z - e.alt - 112, '💥 破防 BREAK! (1.45×)', '#fde047', true);
      }
    }

    if (!e.superArmor && e.type !== 'boss') {
      e.vx = knockVx;
      if (launchVAlt > 0) e.vAlt = Math.max(e.vAlt, launchVAlt);
    }

    this.shake = Math.max(this.shake, isCrit ? 9 : 4);
    if (isCrit && allowHitStop && this.hitStopCd <= 0) {
      this.hitStop = 0.025;
      this.hitStopCd = 0.28;
    }
    playSfx(isCrit ? 'crit' : 'hit', this.cfg.audioEnabled);

    const sy = e.z - e.alt - e.h * 0.55;
    this.addComboHit(1);
    this.spawnFloat(e.x, sy - 16, isCrit ? `⚡${dmg}!` : `${dmg}`, isCrit ? '#ffd43b' : '#ffffff', isCrit);
    if (tags.length > 0 && Math.random() < 0.72) {
      this.spawnFloat(e.x, sy - 42, tags[0], '#00ffdd', false);
    }
    this.spawnSparks(e.x, sy, isCrit ? 0xffe066 : this.kit.hex, isCrit ? 9 : 5);

    if (e.type === 'boss' && !e.phase2 && e.hp <= e.maxHp * 0.5 && e.hp > 0) {
      e.phase2 = true;
      e.superArmor = true;
      this.zapFlash = 0.58;
      this.shake = 22;
      this.cbs.onBanner('☠️ PHASE II · 深渊绯红之瞳进入狂暴状态！');
      this.spawnFloat(e.x, e.z - e.alt - 115, '☠️ 深渊狂暴!', '#ff2e4c', true);
    }

    if (e.hp <= 0) {
      this.onEnemyKilled(e);
    }
  }

  private onEnemyKilled(e: EnemyEntity): void {
    this.entityLayer.removeChild(e.root);
    this.kills++;
    const sy = e.z - e.alt - e.h * 0.5;
    this.zapFlash = Math.max(this.zapFlash, e.type === 'boss' ? 0.65 : 0.20);
    this.spawnSparks(e.x, sy, 0xff2e4c, e.type === 'boss' ? 24 : 12);
    if (this.mods.killHeal > 0) this.p.hp = Math.min(this.p.maxHp, this.p.hp + this.mods.killHeal);
    this.p.energy = Math.min(100, this.p.energy + 14 * this.mods.energyMul);

    const expGain = Math.round((e.type === 'boss' ? 140 : e.hpBars >= 2 ? 48 : 24) * this.diffSpec.rewardMul);
    this.expEarned += expGain;
    this.gainInRunExp(expGain);

    this.spawnLoot(e.x, e.z, 'gold', Math.round((e.type === 'boss' ? 220 : e.hpBars >= 2 ? 55 : 22) * this.diffSpec.rewardMul));
    if (e.hpBars >= 2 || Math.random() < 0.35) {
      this.spawnLoot(e.x - 20, e.z + 8, 'shard', e.type === 'boss' ? 16 : e.hpBars >= 2 ? 6 : 2);
    }
    if (Math.random() < 0.28) {
      this.spawnLoot(e.x + 20, e.z, Math.random() < 0.55 ? 'hp_orb' : 'mp_orb', 24);
    }

    // REAL EQUIPMENT DROPS (Guaranteed high rarity from Boss, high chance from Elites!)
    if (e.type === 'boss') {
      const g1 = rollEquipmentDrop({
        guaranteedMinRarity: this.diffSpec.id === 'king' ? 'epic' : 'legendary',
        epicRateBonus: this.diffSpec.epicRate,
        tierScale: this.dungeonSpec.baseScale * 1.15,
      });
      this.spawnLoot(e.x, e.z - 6, 'gear', 0, g1);
    } else if (e.hpBars >= 2 && Math.random() < this.diffSpec.epicRate * 0.85) {
      const g2 = rollEquipmentDrop({
        guaranteedMinRarity: 'unique',
        epicRateBonus: this.diffSpec.epicRate * 0.45,
        tierScale: this.dungeonSpec.baseScale,
      });
      this.spawnLoot(e.x, e.z - 6, 'gear', 0, g2);
    }
  }

  private gainInRunExp(amount: number): void {
    this.p.exp += amount;
    while (this.p.exp >= this.p.nextExp) {
      this.p.exp -= this.p.nextExp;
      this.p.lv++;
      this.p.nextExp = Math.round(this.p.nextExp * 1.35);
      this.p.maxHp += 14;
      this.p.atk += 3;
      this.p.hp = Math.min(this.p.maxHp, this.p.hp + Math.round(this.p.maxHp * 0.35));
      this.p.mp = this.p.maxMp;
      this.levelUpT = 1.1;
      playSfx('epic', this.cfg.audioEnabled);
      this.spawnRing(this.p.x, this.p.z, 0xffd166, 140);
      this.spawnFloat(this.p.x, this.p.z - this.p.alt - 98, `★ LEVEL UP! Lv.${this.p.lv}`, '#ffd166', true);
    }
  }

  private damagePlayer(dmg: number, pushDir: number): void {
    const p = this.p;
    if (p.invulnT > 0 || p.dashT > 0 || this.paused || this.ended) return;
    p.invulnT = 0.68;
    p.hurtT = 0.26;
    if (p.superArmorT <= 0) {
      p.vx = pushDir * 240;
      p.vAlt = 190;
    }
    this.shake = 15;
    this.hitStop = 0.04;
    playSfx('hurt', this.cfg.audioEnabled);

    let rem = dmg;
    if (p.shield > 0) {
      const ab = Math.min(p.shield, rem);
      p.shield -= ab;
      rem -= ab;
    }
    if (rem > 0) {
      this.tookDamage = true;
      this.comboHits = 0;
      this.comboTimer = 0;
      p.hp = Math.max(0, p.hp - rem);
      this.spawnFloat(p.x, p.z - p.alt - 72, `-${rem} HP`, '#ff4d63', true);
    } else {
      this.spawnFloat(p.x, p.z - p.alt - 72, '❄ 护盾格挡', '#7dd3fc', false);
    }
    if (p.hp <= 0) this.finishDungeon(false);
  }

  private finishDungeon(won: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.paused = true;
    const sec = Math.max(1, Math.round((performance.now() - this.runStartMs) / 1000));
    const pts = (won ? 50 : 15) + Math.min(30, this.maxCombo * 0.9) + Math.min(25, this.techScore * 0.08) + (!this.tookDamage && won ? 25 : 0) - Math.max(0, (sec - 95) * 0.15);
    const grade = !won ? 'B' : pts >= 98 ? 'SSS' : pts >= 84 ? 'SS' : pts >= 70 ? 'S' : pts >= 56 ? 'A' : 'B';

    // Collect any remaining dropped gear in the final Boss room automatically so player never loses Boss loot!
    if (won && this.room) {
      for (const lt of this.room.loots) {
        if (lt.kind === 'gear' && lt.gear) {
          this.droppedGear.push(lt.gear);
          this.cbs.onGearDrop(lt.gear);
        } else if (lt.kind === 'gold') {
          this.gold += lt.val;
        } else if (lt.kind === 'shard') {
          this.shards += lt.val;
        }
      }
      this.room.loots.length = 0;
    }

    const bonusGold = won ? Math.round(this.dungeonSpec.goldBase * this.diffSpec.rewardMul) : 0;
    const bonusShards = won ? Math.round(this.dungeonSpec.shardBase * this.diffSpec.rewardMul) : 0;

    this.cbs.onDungeonEnd({
      won,
      grade,
      sec,
      kills: this.kills,
      maxCombo: this.maxCombo,
      techScore: this.techScore,
      goldEarned: this.gold + bonusGold,
      shardsEarned: this.shards + bonusShards,
      expEarned: this.expEarned + (won ? 120 : 30),
      wave: this.wave,
      droppedGear: this.droppedGear,
      potHpLeft: this.p.potHp,
      potMpLeft: this.p.potMp,
      noHit: won && !this.tookDamage,
    });
  }

  // =========================================================================
  // VFX / Projectile / Zone / Float Helpers
  // =========================================================================
  private addComboHit(n = 1): void {
    this.comboHits += n;
    if (this.comboHits > this.maxCombo) this.maxCombo = this.comboHits;
    this.comboTimer = 3.8;
  }

  private getComboRank(): { tier: number; letter: string; label: string; color: string } {
    const h = this.comboHits;
    if (h >= 38) return { tier: 6, letter: 'SSS', label: 'ECLIPSE GOD!', color: '#ff2e93' };
    if (h >= 28) return { tier: 5, letter: 'SS',  label: 'STYLISH!',     color: '#ffd43b' };
    if (h >= 20) return { tier: 4, letter: 'S',   label: 'SAVAGE',       color: '#ff6b35' };
    if (h >= 14) return { tier: 3, letter: 'A',   label: 'APEX',         color: '#ff3858' };
    if (h >= 9)  return { tier: 2, letter: 'B',   label: 'BRUTAL',       color: '#c084fc' };
    if (h >= 5)  return { tier: 1, letter: 'C',   label: 'CRUEL',        color: '#00e5ff' };
    return { tier: 0, letter: 'D', label: 'DEADLY', color: '#94a3b8' };
  }

  private spawnVfx(x: number, y: number, key: HeroId, isUlt: boolean, facing: number, scale: number, dur: number): void {
    if (!this.bundle) return;
    const tex = isUlt ? this.bundle.ultVfx[key] : this.bundle.vfx[key];
    const spr = new Sprite(tex);
    spr.anchor.set(0.5);
    spr.blendMode = 'add';
    spr.position.set(x, y);
    const baseW = isUlt ? 240 : 175;
    const baseSc = (baseW * scale) / Math.max(1, tex.width);
    spr.scale.set(baseSc * facing, baseSc);
    this.vfxLayer.addChild(spr);
    this.vfxBursts.push({ spr, life: dur, maxLife: dur, scale: baseSc, isUlt });
  }

  private spawnGhost(x: number, z: number, alt: number, facing: number, frame: number, life: number): void {
    if (!this.bundle) return;
    const frames = this.bundle.heroFrames[this.cfg.heroId];
    const spr = new Sprite(frames[frame] || frames[0]);
    spr.anchor.set(ASSETS_MANIFEST.heroes.anchorRatio, 1);
    const sc = 156 / ASSETS_MANIFEST.heroes.cellH;
    spr.scale.set(sc * facing, sc);
    spr.position.set(x, z - alt + 6);
    spr.zIndex = z - 0.5;
    spr.tint = this.kit.hex;
    spr.blendMode = 'add';
    spr.alpha = 0.58;
    this.entityLayer.addChild(spr);
    this.ghosts.push({ spr, life });
  }

  private spawnProjectile(spec: Omit<Projectile, 'spr'>): void {
    if (!this.bundle) return;
    let tex = this.bundle.glowTex;
    let w = 48;
    if (spec.projKind === 'wave') { tex = this.bundle.vfx.crimson; w = 136; }
    else if (spec.projKind === 'wraith') { tex = this.bundle.props.projWraith; w = 62; }
    else if (spec.projKind === 'boss') { tex = this.bundle.props.projBoss; w = 58; }
    else if (spec.projKind === 'wisp') { tex = this.bundle.props.projWisp; w = 46; }
    const spr = new Sprite(tex);
    spr.anchor.set(0.5);
    spr.blendMode = 'add';
    const sc = w / Math.max(1, tex.width);
    spr.scale.set(sc * (spec.vx >= 0 ? 1 : -1), sc);
    spr.position.set(spec.x, spec.z - spec.alt);
    this.vfxLayer.addChild(spr);
    this.projectiles.push({ ...spec, spr });
  }

  private spawnZone(
    kind: SkillZone['kind'],
    x: number,
    z: number,
    r: number,
    zR: number,
    color: number,
    life: number,
    dmg: number,
    stagger: number,
    vx?: number
  ): void {
    if (!this.bundle) return;
    const circleWrap = new Container();
    circleWrap.position.set(x, z);
    circleWrap.scale.set(1, (zR * 0.68) / Math.max(1, r));
    const circleSpr = new Sprite(this.bundle.props.magicCircle);
    circleSpr.anchor.set(0.5);
    circleSpr.width = r * 2;
    circleSpr.height = r * 2;
    circleSpr.tint = color;
    circleSpr.blendMode = 'add';
    circleWrap.addChild(circleSpr);
    this.zoneLayer.addChild(circleWrap);

    let cycloneSpr: Sprite | undefined;
    if (kind === 'cyclone') {
      cycloneSpr = new Sprite(this.bundle.ultVfx.jade);
      cycloneSpr.anchor.set(0.5, 1);
      cycloneSpr.position.set(x, z + 10);
      cycloneSpr.width = 210;
      cycloneSpr.height = 230;
      cycloneSpr.blendMode = 'add';
      this.zoneLayer.addChild(cycloneSpr);
    }

    this.zones.push({ kind, x, z, vx, r, zR, color, life, maxLife: life, tick: 0.04, dmg, stagger, circleWrap, circleSpr, cycloneSpr });
  }

  private spawnRing(x: number, z: number, color: number, maxR: number): void {
    if (this.shockwaves.length > 16) this.shockwaves.shift();
    this.shockwaves.push({ x, z, r: 10, maxR, color, life: 1 });
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    if (this.particles.length > 110) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 200 + Math.random() * 340;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, size: 10 + Math.random() * 14, life: 0.16 + Math.random() * 0.12, kind: 'spark' });
    }
  }

  private spawnFootDust(x: number, z: number, dirX: number, count: number, color = 0xd2cde8): void {
    if (this.particles.length > 110) return;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: z + (Math.random() - 0.5) * 4,
        vx: dirX * (35 + Math.random() * 60) + (Math.random() - 0.5) * 35,
        vy: -(18 + Math.random() * 34),
        color, size: 4.5 + Math.random() * 4.5, life: 0.24 + Math.random() * 0.14, kind: 'dust',
      });
    }
  }

  private spawnFloat(x: number, y: number, text: string, color: string, isCrit: boolean): void {
    if (this.floats.length > 30) {
      const old = this.floats.shift()!;
      this.floatLayer.removeChild(old.txt);
      old.txt.destroy();
    }
    const txt = new Text({
      text,
      style: new TextStyle({
        fontFamily: 'ui-monospace, "PingFang SC", sans-serif',
        fontWeight: '900',
        fontSize: isCrit ? 22 : 15,
        fill: color,
        stroke: { color: '#040308', width: isCrit ? 5 : 3.5 },
      }),
    });
    txt.anchor.set(0.5);
    txt.position.set(x + (Math.random() - 0.5) * 20, y);
    this.floatLayer.addChild(txt);
    this.floats.push({
      txt,
      vx: (Math.random() - 0.5) * (isCrit ? 110 : 62),
      vy: isCrit ? -195 : -132,
      age: 0,
      life: isCrit ? 1.05 : 0.85,
      isCrit,
    });
  }

  // =========================================================================
  // 60-144 FPS Main Simulation & WebGL2 Render Step
  // =========================================================================
  private stepAndRender(dtRaw: number): void {
    if (!this.app || !this.bundle || !this.room) return;
    this.timeSec += dtRaw;

    if (this.hitStopCd > 0) this.hitStopCd = Math.max(0, this.hitStopCd - dtRaw);
    let frozenStep = false;
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dtRaw);
      frozenStep = true;
    }

    const dt = this.paused || frozenStep ? 0 : dtRaw;
    const eDt = dt * (this.timeSlow > 0 ? 0.22 : 1.0);
    const p = this.p;
    const rm = this.room;
    const L = ASSETS_MANIFEST.heroes.layout;

    if (!this.paused && !frozenStep) {
      if (this.timeSlow > 0) this.timeSlow = Math.max(0, this.timeSlow - dt);
      if (this.zapFlash > 0) this.zapFlash = Math.max(0, this.zapFlash - dt * 2.2);
      if (this.roomFadeT > 0) this.roomFadeT = Math.max(0, this.roomFadeT - dt * 1.4);
      if (this.levelUpT > 0) this.levelUpT = Math.max(0, this.levelUpT - dt);
      if (this.targetHideT > 0) this.targetHideT = Math.max(0, this.targetHideT - dt);
      this.shake *= Math.exp(-dt * 12);

      // Cooldowns & MP Regen
      p.atkT = Math.max(0, p.atkT - dt);
      p.atkCd = Math.max(0, p.atkCd - dt);
      p.comboResetT = Math.max(0, p.comboResetT - dt);
      p.launchCd = Math.max(0, p.launchCd - dt);
      for (let k = 0; k < 4; k++) p.skillCds[k] = Math.max(0, p.skillCds[k] - dt);
      p.dashCd = Math.max(0, p.dashCd - dt);
      p.invulnT = Math.max(0, p.invulnT - dt);
      p.superArmorT = Math.max(0, p.superArmorT - dt);
      p.hurtT = Math.max(0, p.hurtT - dt);
      p.mp = Math.min(p.maxMp, p.mp + this.mods.mpRegen * dt);

      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - dt);
        if (this.comboTimer <= 0) this.comboHits = 0;
      }

      // Support hold-to-combo on mobile touch attack button!
      if (this.touchHoldAttack && p.atkCd <= 0 && p.dashT <= 0) {
        this.tryAttack();
      }

      // 8-Way Movement (Keyboard + Smooth Multi-Touch Analog Stick!)
      if (p.dashT > 0) {
        p.dashT -= dt;
        this.spawnGhost(p.x, p.z, p.alt, p.facing, p.alt > 8 ? L.jump : L.dash, 0.24);
        if (this.mods.dashDmg > 0) {
          for (const e of rm.enemies) {
            if (e.hp > 0 && e.hurtT <= 0 && Math.abs(e.x - p.x) < 60 && Math.abs(e.z - p.z) < 46) {
              this.hitEnemy(e, this.mods.dashDmg, false, p.facing * 180, 0, 8);
            }
          }
        }
      } else {
        let mx = 0; let mz = 0;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;
        if (mx !== 0 && mz !== 0) { mx *= 0.7071; mz *= 0.7071; }
        if (mx === 0 && mz === 0 && (Math.abs(this.touchMoveX) > 0.08 || Math.abs(this.touchMoveZ) > 0.08)) {
          mx = this.touchMoveX;
          mz = this.touchMoveZ;
        }
        if (Math.abs(mx) > 0.08) {
          const newSign = mx > 0 ? 1 : -1;
          if (p.alt <= 2 && p.prevMoveSign !== 0 && newSign !== p.prevMoveSign && Math.abs(p.vx) > 220) {
            p.animSqX = 1.15; p.animSqY = 0.88;
            this.spawnFootDust(p.x, p.z, -newSign, 3, this.kit.hex);
          }
          p.prevMoveSign = newSign;
          p.facing = newSign;
        }
        const accel = 1 - Math.exp(-dt * 20);
        p.vx = Math.abs(mx) > 0.05 ? lerp(p.vx, mx * p.speed, accel) : p.vx * Math.exp(-dt * 16);
        p.vz = Math.abs(mz) > 0.05 ? lerp(p.vz, mz * p.speed * 0.68, accel) : p.vz * Math.exp(-dt * 16);
      }

      p.x = clamp(p.x + p.vx * dt, 62, rm.width - 62);
      p.z = clamp(p.z + p.vz * dt, Z_MIN + 10, Z_MAX);

      // Jump & Plunge Gravity
      if (p.alt > 0 || p.vAlt !== 0) {
        p.alt += p.vAlt * dt;
        p.vAlt -= 1720 * dt;
        if (p.plunge && Math.random() < dt * 28) {
          this.spawnGhost(p.x, p.z, p.alt, p.facing, L.hit3, 0.22);
        }
        if (p.alt <= 0) {
          p.alt = 0; p.vAlt = 0; p.jumpsLeft = this.mods.maxJumps;
          p.animSqX = 1.24; p.animSqY = 0.78;
          this.spawnFootDust(p.x, p.z, 0, 4);
          if (p.plunge) {
            p.plunge = false; this.shake = 18; this.hitStop = 0.05;
            playSfx('crit', this.cfg.audioEnabled);
            this.spawnRing(p.x, p.z, this.kit.hex, 175);
            this.spawnVfx(p.x, p.z - 40, this.cfg.heroId, false, p.facing, 1.45, 0.40);
            for (const e of rm.enemies) {
              if (e.hp > 0 && Math.abs(e.x - p.x) < 170 && Math.abs(e.z - p.z) < 95) {
                this.hitEnemy(e, Math.round(p.atk * 2.1), true, (e.x >= p.x ? 1 : -1) * 240, 340, 26);
              }
            }
          }
        }
      }

      // Commercial 20-Frame Hero Animation State Machine
      const moveSpd = Math.hypot(p.vx, p.vz * 1.3);
      const idleArr = [L.idle[0], L.idle[1], L.idle[2], L.idle[1]];
      let runFrame: number = L.run[0];
      if (p.alt <= 2 && moveSpd > 26 && p.dashT <= 0) {
        p.runPhase += dt * Math.max(6.5, moveSpd / 24.5);
        const runIdx = Math.floor(p.runPhase) % L.run.length;
        runFrame = L.run[runIdx];
        if (runIdx !== p.lastRunIdx) {
          p.lastRunIdx = runIdx;
          if (runIdx === 0 || runIdx === 4) {
            this.spawnFootDust(p.x - p.facing * 8, p.z + 2, -p.facing, 2);
          }
        }
        p.runGhostT -= dt;
        if (moveSpd > p.speed * 0.85 && p.runGhostT <= 0) {
          p.runGhostT = 0.095;
          this.spawnGhost(p.x, p.z, p.alt, p.facing, runFrame, 0.11);
        }
      } else {
        p.runPhase = 0;
        p.lastRunIdx = -1;
        p.idlePhase += dt * 4.2;
      }

      let targetFrame: number = idleArr[Math.floor(p.idlePhase) % idleArr.length];
      if (p.atkT > 0) {
        const prog = 1 - clamp(p.atkT / Math.max(0.01, p.atkDur), 0, 1);
        if (p.atkKind === 'plunge') targetFrame = L.hit3;
        else if (p.atkKind === 'launch') targetFrame = prog < 0.22 ? L.windup : L.launch;
        else if (p.atkKind === 'skill_q') targetFrame = prog < 0.24 ? L.dash : prog < 0.65 ? L.smear : L.hit1;
        else if (p.atkKind === 'skill_e') targetFrame = prog < 0.22 ? L.windup : prog < 0.62 ? L.launch : L.hit2;
        else if (p.atkKind === 'skill_r' || p.atkKind === 'ult') targetFrame = prog < 0.18 ? L.windup : prog < 0.48 ? L.smear : prog < 0.74 ? L.hit3 : L.finisher;
        else if (p.combo === 0) targetFrame = prog < 0.22 ? L.windup : prog < 0.56 ? L.smear : L.hit1;
        else if (p.combo === 1) targetFrame = prog < 0.18 ? L.windup : prog < 0.56 ? L.hit2 : L.smear;
        else targetFrame = prog < 0.18 ? L.windup : prog < 0.52 ? L.hit3 : L.finisher;
      } else if (p.dashT > 0) targetFrame = L.dash;
      else if (p.alt > 6) targetFrame = p.vAlt > 220 ? L.run[3] : L.jump;
      else if (moveSpd > 28) targetFrame = runFrame;

      if (targetFrame !== p.animCur) { p.animPrev = p.animCur; p.animCur = targetFrame; p.animBlend = 0; }
      p.animBlend = Math.min(1, p.animBlend + dt / (p.atkT > 0 ? 0.022 : moveSpd > 28 ? 0.036 : 0.075));
      const targetTilt = p.dashT > 0 ? 0.14 : p.atkT > 0 ? (p.atkKind === 'launch' ? -0.07 : 0.07) : p.alt <= 2 ? clamp((moveSpd / p.speed) * 0.068, 0, 0.075) : clamp(-p.vAlt * 0.00018, -0.08, 0.08);
      const spr = 1 - Math.exp(-dt * 15);
      p.animSqX = lerp(p.animSqX, 1, spr);
      p.animSqY = lerp(p.animSqY, 1, spr);
      p.animTilt = lerp(p.animTilt, targetTilt, 1 - Math.exp(-dt * 16));

      // Auto-Wisp Passive
      if (this.mods.autoWisp > 0) {
        this.mods.wispTimer -= dt;
        if (this.mods.wispTimer <= 0) {
          this.mods.wispTimer = Math.max(1.1, 2.2 - this.mods.autoWisp * 0.35);
          if (rm.enemies.some((e) => e.hp > 0)) {
            this.spawnProjectile({
              friendly: true, homing: true, projKind: 'wisp',
              x: p.x, z: p.z, alt: 46, vx: p.facing * 240, vz: 0,
              dmg: Math.round(p.atk * 0.85), color: 0x18f2a8, r: 9, zTol: 55, life: 2.8,
            });
          }
        }
      }

      // Active Skill Zones
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        z.life -= dt;
        if (z.vx) z.x = clamp(z.x + z.vx * dt, 70, rm.width - 70);
        z.circleWrap.position.set(z.x, z.z);
        z.circleSpr.rotation = this.timeSec * (z.kind === 'vortex' ? 2.6 : 1.1);
        z.circleSpr.alpha = clamp(z.life / Math.min(0.45, z.maxLife), 0, 1) * 0.85;
        if (z.cycloneSpr) z.cycloneSpr.position.set(z.x, z.z + 10);

        for (const e of rm.enemies) {
          if (e.hp <= 0) continue;
          if (Math.abs(e.x - z.x) < z.r && Math.abs(e.z - z.z) < z.zR && (z.kind === 'vortex' || z.kind === 'torii') && e.type !== 'boss') {
            e.x = lerp(e.x, z.x, 1 - Math.exp(-dt * 5.2));
            e.z = lerp(e.z, z.z, 1 - Math.exp(-dt * 5.2));
          }
        }
        z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = z.kind === 'pillar' ? 0.19 : 0.24;
          if (z.kind === 'hail') {
            const hx = z.x + (Math.random() - 0.5) * z.r * 1.2;
            const hz = clamp(z.z + (Math.random() - 0.5) * z.zR, Z_MIN + 12, Z_MAX - 10);
            this.spawnVfx(hx, hz - 44, 'frost', false, 1, 1.0, 0.36);
            this.spawnRing(hx, hz, 0xbae6fd, 68);
          }
          for (const e of rm.enemies) {
            if (e.hp > 0 && Math.abs(e.x - z.x) < z.r && Math.abs(e.z - z.z) < z.zR) {
              const lift = z.kind === 'cyclone' || z.kind === 'vortex' ? 235 : 0;
              this.hitEnemy(e, z.dmg, true, z.vx ? Math.sign(z.vx) * 110 : 0, lift, z.stagger, false);
              if (z.kind === 'hail') e.frozenT = Math.max(e.frozenT, 1.6);
              if (z.kind === 'torii' || z.kind === 'cyclone') e.burnT = 4.0;
              p.energy = Math.min(100, p.energy + 3.5 * this.mods.energyMul);
            }
          }
        }
        if (z.life <= 0) {
          this.zoneLayer.removeChild(z.circleWrap); z.circleWrap.destroy({ children: true });
          if (z.cycloneSpr) { this.zoneLayer.removeChild(z.cycloneSpr); z.cycloneSpr.destroy(); }
          this.zones.splice(i, 1);
        }
      }

      // Ground Warnings
      for (let i = this.warnings.length - 1; i >= 0; i--) {
        const w = this.warnings[i];
        w.t += eDt;
        if (w.t >= w.dur) {
          this.shake = Math.max(this.shake, 13);
          playSfx('crit', this.cfg.audioEnabled);
          this.spawnRing(w.x, w.z, 0xff2442, w.r);
          this.spawnVfx(w.x, w.z - 42, 'crimson', false, 1, 1.15, 0.36);
          if (Math.abs(p.x - w.x) < w.r * 0.92 && Math.abs(p.z - w.z) < w.zR * 0.92 && p.alt < 75) {
            this.damagePlayer(w.dmg, p.x >= w.x ? 1 : -1);
          }
          this.warnings.splice(i, 1);
        }
      }

      // Enemy AI & Physics
      let aliveCount = 0;
      for (const e of rm.enemies) {
        if (e.hp <= 0) continue;
        aliveCount++;
        e.hurtT = Math.max(0, e.hurtT - dt);
        e.frozenT = Math.max(0, e.frozenT - dt);
        e.ghostHp = lerp(e.ghostHp, Math.max(0, e.hp), 1 - Math.exp(-dt * 6));
        if (e.brokenT > 0) {
          e.brokenT -= dt;
          if (e.brokenT <= 0) { e.stagger = e.maxStagger; if (e.type === 'boss') e.superArmor = true; }
        }
        if (e.burnT > 0) {
          e.burnT -= dt;
          if (Math.random() < dt * 2.5) {
            e.hp -= 6;
            if (e.hp <= 0) { aliveCount--; this.onEnemyKilled(e); continue; }
          }
        }

        const stepDt = eDt * (e.frozenT > 0 ? 0.32 : 1.0);
        if (e.type !== 'boss' && e.type !== 'wraith') {
          if (e.alt > e.baseAlt || e.vAlt !== 0) {
            e.alt += e.vAlt * stepDt;
            e.vAlt -= 1360 * stepDt;
            if (e.alt <= e.baseAlt) { e.alt = e.baseAlt; e.vAlt = 0; }
          }
        }

        e.x = clamp(e.x + e.vx * stepDt, 76, rm.width - 76);
        e.z = clamp(e.z + e.vz * stepDt, Z_MIN + 14, Z_MAX - 4);
        e.vx *= Math.exp(-stepDt * 7.5);
        e.vz *= Math.exp(-stepDt * 7.5);

        if (e.brokenT > 0 || (e.type !== 'boss' && e.type !== 'wraith' && e.alt > e.baseAlt + 14)) continue;

        const dx = p.x - e.x;
        const dz = p.z - e.z;
        const distX = Math.abs(dx);
        const distZ = Math.abs(dz);
        e.facing = dx >= 0 ? 1 : -1;

        if (e.type === 'stalker' || e.type === 'heavy') {
          e.timer -= stepDt;
          if (e.state === 'windup') {
            if (e.type === 'heavy') e.superArmor = true;
            if (e.timer <= 0) {
              e.state = 'attack'; e.timer = 0.34;
              if (e.type === 'stalker') e.vx = e.facing * 540;
              else {
                e.superArmor = false; this.shake = 12;
                this.spawnRing(e.x, e.z, 0xff3858, 150);
                if (distX < 145 && distZ < 76 && p.alt < 65) this.damagePlayer(e.dmg, e.facing);
              }
            }
          } else if (e.state === 'attack') {
            if (e.type === 'stalker' && distX < 62 && distZ < 44 && p.alt < 55) this.damagePlayer(e.dmg, e.facing);
            if (e.timer <= 0) { e.state = 'patrol'; e.timer = 1.05; }
          } else {
            const spd = e.type === 'heavy' ? 128 : 185;
            if (distX < 620) {
              if (distX > 76) e.vx = lerp(e.vx, e.facing * spd, 1 - Math.exp(-stepDt * 5));
              if (distZ > 16) e.vz = lerp(e.vz, Math.sign(dz) * spd * 0.65, 1 - Math.exp(-stepDt * 5));
            }
            if (distX < (e.type === 'heavy' ? 135 : 155) && distZ < 46 && e.timer <= 0) {
              e.state = 'windup'; e.timer = e.type === 'heavy' ? 0.72 : 0.46;
              if (e.type === 'heavy') this.warnings.push({ x: e.x, z: e.z, r: 145, zR: 78, t: 0, dur: 0.72, dmg: e.dmg });
            }
          }
        } else if (e.type === 'reaper') {
          e.phase += stepDt * 2.8;
          e.alt = 24 + Math.sin(e.phase) * 10;
          e.timer -= stepDt;
          if (e.state === 'windup') {
            if (e.timer <= 0) { e.state = 'attack'; e.timer = 0.36; e.vx = e.facing * 590; playSfx('slash', this.cfg.audioEnabled); }
          } else if (e.state === 'attack') {
            if (distX < 92 && distZ < 52 && p.alt < 75) this.damagePlayer(e.dmg, e.facing);
            if (e.timer <= 0) { e.state = 'glide'; e.timer = 1.2; }
          } else {
            if (distX < 640) {
              if (distX > 115) e.vx = lerp(e.vx, e.facing * 185, 1 - Math.exp(-stepDt * 5));
              if (distZ > 18) e.vz = lerp(e.vz, Math.sign(dz) * 125, 1 - Math.exp(-stepDt * 5));
            }
            if (distX < 215 && distZ < 50 && e.timer <= 0) { e.state = 'windup'; e.timer = 0.54; }
          }
        } else if (e.type === 'wraith') {
          e.phase += stepDt * 2.6;
          e.alt = 46 + Math.sin(e.phase) * 14;
          if (e.state === 'hover' && distX < 620) {
            if (distX > 240) e.x += e.facing * 82 * stepDt;
            if (distZ > 22) e.z += Math.sign(dz) * 65 * stepDt;
          }
          e.timer -= stepDt;
          if (e.state === 'charge') {
            if (e.timer <= 0) {
              e.state = 'cast'; e.timer = 0.34;
              const ang = Math.atan2(p.z - e.z, p.x - e.x);
              this.spawnProjectile({
                friendly: false, projKind: 'wraith', x: e.x + e.facing * 26, z: e.z, alt: 44,
                vx: Math.cos(ang) * 340, vz: Math.sin(ang) * 210, dmg: e.dmg, color: 0xe838ff, r: 12, zTol: 36, life: 3.1,
              });
            }
          } else if (e.state === 'cast') {
            if (e.timer <= 0) { e.state = 'hover'; e.timer = 1.65; }
          } else if (e.timer <= 0 && distX < 620) { e.state = 'charge'; e.timer = 0.50; }
        } else if (e.type === 'boss') {
          const targetX = clamp(p.x + (p.x > rm.width * 0.5 ? -340 : 340), 260, rm.width - 260);
          const targetZ = clamp(lerp(e.z, p.z, 0.5), Z_MIN + 45, Z_MAX - 45);
          e.x = lerp(e.x, targetX, 1 - Math.exp(-stepDt * (e.phase2 ? 2.1 : 1.4)));
          e.z = lerp(e.z, targetZ, 1 - Math.exp(-stepDt * 1.5));
          e.alt = 92 + Math.sin(this.timeSec * 2.1) * 18;
          if (e.laserActive > 0) e.laserActive -= stepDt;
          e.timer -= stepDt;

          if (e.state === 'laserCharge') {
            if (e.timer <= 0) { e.state = 'laserFire'; e.timer = 0.68; e.laserActive = 0.68; this.shake = 14; playSfx('ult', this.cfg.audioEnabled); }
          } else if (e.state === 'laserFire') {
            if (Math.abs(p.z - e.laserZ) < 42 && p.alt < 90) this.damagePlayer(e.dmg, dx >= 0 ? 1 : -1);
            if (e.timer <= 0) { e.state = 'hover'; e.timer = e.phase2 ? 1.2 : 1.7; }
          } else if (e.timer <= 0) {
            e.atkCycle = (e.atkCycle + 1) % 3;
            if (e.atkCycle === 0) {
              const cnt = e.phase2 ? 5 : 3;
              for (let k = 0; k < cnt; k++) {
                const spread = (k - (cnt - 1) / 2) * 0.28;
                const baseA = Math.atan2(p.z - e.z, p.x - e.x) + spread;
                this.spawnProjectile({
                  friendly: false, projKind: 'boss', x: e.x, z: e.z, alt: 46,
                  vx: Math.cos(baseA) * 355, vz: Math.sin(baseA) * 220, dmg: e.dmg - 4, color: 0xff2442, r: 13, zTol: 42, life: 3.4,
                });
              }
              e.timer = e.phase2 ? 1.4 : 1.85;
            } else if (e.atkCycle === 1) {
              e.state = 'laserCharge'; e.laserZ = p.z; e.timer = e.phase2 ? 0.72 : 0.90;
            } else {
              const mCnt = e.phase2 ? 4 : 3;
              for (let k = 0; k < mCnt; k++) {
                const mx = k === 0 ? p.x : clamp(p.x + (Math.random() - 0.5) * 440, 140, rm.width - 140);
                const mz = k === 0 ? p.z : clamp(Z_MIN + 35 + Math.random() * (Z_MAX - Z_MIN - 60), Z_MIN + 25, Z_MAX - 20);
                this.warnings.push({ x: mx, z: mz, r: 95, zR: 52, t: 0, dur: 0.95 + k * 0.14, dmg: e.dmg });
              }
              e.timer = e.phase2 ? 1.55 : 2.0;
            }
          }
        }
      }

      // Room Clear & 4-Way Portal Transitions
      if (aliveCount === 0 && !rm.cleared) {
        rm.cleared = true;
        this.rebuildGates();
        if (rm.kind === 'boss' && this.dungeonSpec.id !== 'endless') {
          playSfx('clear', this.cfg.audioEnabled);
          setTimeout(() => { if (!this.destroyed && !this.ended) this.finishDungeon(true); }, 780);
        } else {
          playSfx('clear', this.cfg.audioEnabled);
          this.zapFlash = 0.28;
          this.cbs.onBanner(this.dungeonSpec.id === 'endless' ? `⚡ 第 ${this.wave} 层肃清 · 向东侧传送门前往下一层！` : '⚡ ROOM CLEAR · 传送光门已开启（按小地图前往下一房）！');
        }
      }

      if (rm.cleared && this.roomFadeT <= 0.05) {
        const d = rm.doors;
        if (d.E && p.x > rm.width - 86 && Math.abs(p.z - Z_MID) < 62) {
          if (d.E === 'NEXT_WAVE') {
            this.paused = true;
            this.cbs.onShrineChoices(RUN_RELIC_POOL.slice().sort(() => Math.random() - 0.5).slice(0, 3));
            this.enterRoom('NEXT_WAVE', 'E');
          } else this.enterRoom(d.E, 'E');
        } else if (d.W && p.x < 86 && Math.abs(p.z - Z_MID) < 62) this.enterRoom(d.W, 'W');
        else if (d.N && Math.abs(p.x - rm.width * 0.5) < 70 && p.z < Z_MIN + 22) this.enterRoom(d.N, 'N');
        else if (d.S && Math.abs(p.x - rm.width * 0.5) < 70 && p.z > Z_MAX - 10) this.enterRoom(d.S, 'S');
      }

      // Bouncing 2.5D Loots & Real Gear Pickup!
      for (let i = rm.loots.length - 1; i >= 0; i--) {
        const lt = rm.loots[i];
        lt.age += dt;
        if (lt.alt > 0 || lt.vAlt !== 0) {
          lt.x = clamp(lt.x + lt.vx * dt, 80, rm.width - 80);
          lt.z = clamp(lt.z + lt.vz * dt, Z_MIN + 14, Z_MAX - 8);
          lt.alt += lt.vAlt * dt;
          lt.vAlt -= 1180 * dt;
          if (lt.alt <= 0) {
            lt.alt = 0;
            lt.vAlt = Math.abs(lt.vAlt) > 120 ? -lt.vAlt * 0.36 : 0;
            lt.vx *= 0.45; lt.vz *= 0.45;
          }
        }
        const dist = Math.hypot(lt.x - p.x, (lt.z - p.z) * 1.4);
        if (lt.age > 0.30 && dist < 86) {
          lt.x = lerp(lt.x, p.x, 1 - Math.exp(-dt * 14));
          lt.z = lerp(lt.z, p.z, 1 - Math.exp(-dt * 14));
        }
        const bob = Math.sin(this.timeSec * 5 + lt.x) * 2.5;
        lt.root.position.set(lt.x, lt.z);
        lt.root.zIndex = lt.z;
        lt.spr.y = -lt.alt - 16 + bob;
        lt.glow.y = -lt.alt - 16 + bob;
        if (lt.label) lt.label.y = -lt.alt - 46 + bob;

        if (lt.age > 0.35 && dist < 36) {
          this.entityLayer.removeChild(lt.root);
          lt.root.destroy({ children: true });
          rm.loots.splice(i, 1);

          if (lt.kind === 'gold') {
            this.gold += lt.val; playSfx('coin', this.cfg.audioEnabled);
            this.spawnFloat(p.x, p.z - 68, `+${lt.val} G`, '#ffd166', false);
          } else if (lt.kind === 'shard') {
            this.shards += lt.val; playSfx('coin', this.cfg.audioEnabled);
            this.spawnFloat(p.x, p.z - 68, `+${lt.val} 💎晶石`, '#e879f9', false);
          } else if (lt.kind === 'hp_orb') {
            p.hp = Math.min(p.maxHp, p.hp + 26); playSfx('coin', this.cfg.audioEnabled);
            this.spawnFloat(p.x, p.z - 68, '+26 HP', '#5cff9d', false);
          } else if (lt.kind === 'mp_orb') {
            p.mp = Math.min(p.maxMp, p.mp + 32); p.energy = Math.min(100, p.energy + 18); playSfx('coin', this.cfg.audioEnabled);
            this.spawnFloat(p.x, p.z - 68, '+32 MP', '#7dd3fc', false);
          } else if (lt.kind === 'gear' && lt.gear) {
            this.droppedGear.push(lt.gear);
            playSfx('epic', this.cfg.audioEnabled);
            this.cbs.onGearDrop(lt.gear);
            const rMeta = RARITY_META[lt.gear.rarity];
            this.spawnFloat(p.x, p.z - 90, `✨ 获得 [${rMeta.label}] ${lt.gear.name}`, rMeta.color, true);
          }
        }
      }

      // Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.homing && pr.friendly) {
          const tgt = rm.enemies.find((e) => e.hp > 0);
          if (tgt) {
            const ang = Math.atan2(tgt.z - pr.z, tgt.x - pr.x);
            pr.vx = lerp(pr.vx, Math.cos(ang) * 470, 1 - Math.exp(-dt * 6));
            pr.vz = lerp(pr.vz, Math.sin(ang) * 320, 1 - Math.exp(-dt * 6));
          }
        }
        pr.x += pr.vx * (pr.friendly ? dt : eDt);
        pr.z += pr.vz * (pr.friendly ? dt : eDt);
        pr.spr.position.set(pr.x, pr.z - pr.alt);
        if (pr.projKind === 'boss' || pr.projKind === 'wisp') pr.spr.rotation = this.timeSec * 4.5;

        let remove = pr.life <= 0 || pr.x < 0 || pr.x > rm.width;
        if (!remove) {
          if (pr.friendly) {
            for (const e of rm.enemies) {
              if (e.hp <= 0 || (pr.pierce && pr.hitIds?.has(e))) continue;
              if (Math.abs(pr.x - e.x) < e.w * 0.55 + pr.r && Math.abs(pr.z - e.z) < pr.zTol) {
                this.hitEnemy(e, pr.dmg, true, Math.sign(pr.vx) * 190, 0, 12);
                if (pr.lifesteal) {
                  p.hp = Math.min(p.maxHp, p.hp + pr.lifesteal);
                  this.spawnFloat(p.x, p.z - 76, `+${pr.lifesteal} HP`, '#5cff9d', false);
                }
                if (pr.pierce && pr.hitIds) pr.hitIds.add(e);
                else { remove = true; break; }
              }
            }
          } else if (Math.abs(pr.x - p.x) < 26 + pr.r && Math.abs(pr.z - p.z) < pr.zTol && p.alt < 70) {
            this.damagePlayer(pr.dmg, Math.sign(pr.vx) || 1);
            remove = true;
          }
        }
        if (remove) {
          this.vfxLayer.removeChild(pr.spr);
          pr.spr.destroy();
          this.projectiles.splice(i, 1);
        }
      }

      // VFX Bursts, Ghosts, Particles, Floats
      for (let i = this.vfxBursts.length - 1; i >= 0; i--) {
        const vb = this.vfxBursts[i];
        vb.life -= dt;
        if (vb.life <= 0) { this.vfxLayer.removeChild(vb.spr); vb.spr.destroy(); this.vfxBursts.splice(i, 1); }
        else {
          const prog = 1 - vb.life / vb.maxLife;
          const pop = 0.78 + Math.sin(Math.min(1, prog * 2.2) * Math.PI * 0.5) * 0.34;
          vb.spr.scale.set(Math.sign(vb.spr.scale.x) * vb.scale * pop, vb.scale * pop);
          vb.spr.alpha = prog < 0.14 ? prog / 0.14 : clamp(1 - (prog - 0.14) / 0.86, 0, 1);
        }
      }
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        const g = this.ghosts[i];
        g.life -= dt * 1.45;
        if (g.life <= 0) { this.entityLayer.removeChild(g.spr); g.spr.destroy(); this.ghosts.splice(i, 1); }
        else g.spr.alpha = clamp(g.life * 1.6, 0, 0.58);
      }
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt * 5.2;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r = lerp(sw.r, sw.maxR, 1 - Math.exp(-dt * 12));
        sw.life -= dt * 2.6;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        if (pt.kind === 'spark') { pt.vx *= Math.exp(-dt * 4.5); pt.vy *= Math.exp(-dt * 4.5); }
        else if (pt.kind === 'dust') { pt.vx *= Math.exp(-dt * 5.5); pt.vy *= Math.exp(-dt * 4.0); pt.size += dt * 14; }
        else pt.vy += 400 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const fl = this.floats[i];
        fl.age += dt; fl.life -= dt;
        fl.txt.x += fl.vx * dt; fl.txt.y += fl.vy * dt; fl.vy += 380 * dt;
        const pop = (fl.isCrit ? 1.05 : 0.94) + (fl.isCrit ? 0.72 : 0.35) * Math.exp(-fl.age * 16);
        fl.txt.scale.set(pop);
        fl.txt.alpha = clamp(fl.life * 1.85, 0, 1);
        if (fl.life <= 0) { this.floatLayer.removeChild(fl.txt); fl.txt.destroy(); this.floats.splice(i, 1); }
      }
    }

    // =========================================================================
    // Update WebGL2 Transforms, Sprites & Graphics
    // =========================================================================
    const viewW = this.app.screen.width;
    const viewH = this.app.screen.height;
    const isPortrait = viewW < viewH;
    const isCompactLandscape = !isPortrait && viewH < 520;
    const worldScale = isPortrait
      ? clamp(Math.min(viewH / 760, viewW / 580), 0.54, 1.05)
      : isCompactLandscape
      ? clamp(viewH / 620, 0.56, 0.92)
      : clamp(viewH / 700, 0.78, 1.32);
    const visibleW = viewW / worldScale;
    const targetCamX = clamp(p.x - visibleW * 0.48 + p.facing * (isPortrait ? 32 : 50), 0, Math.max(0, rm.width - visibleW));
    this.camX = lerp(this.camX, targetCamX, 1 - Math.exp(-dtRaw * 8));
    // Leave clean space at bottom on portrait phones for virtual joystick & action buttons!
    const bottomAnchor = isPortrait ? 0.78 : isCompactLandscape ? 0.90 : 0.88;
    const worldOffY = viewH * bottomAnchor - Z_MAX * worldScale;

    const sx = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;

    // 1. Parallax Backdrop
    if (this.bgSprA && this.bgSprB) {
      const wallBottom = worldOffY + (Z_MIN + 46) * worldScale;
      const bh = Math.max(viewH * 0.74, wallBottom * 1.15);
      const bw = bh * (this.bgSprA.texture.width / Math.max(1, this.bgSprA.texture.height));
      const scrollX = -((this.camX * worldScale * 0.35) % bw);
      const alpha = this.timeSlow > 0 ? 0.40 : 0.84;
      this.bgSprA.position.set(scrollX + sx * 0.4, wallBottom - bh * 0.82 + sy * 0.4);
      this.bgSprA.width = bw + 1; this.bgSprA.height = bh; this.bgSprA.alpha = alpha;
      this.bgSprB.position.set(scrollX + bw + sx * 0.4, wallBottom - bh * 0.82 + sy * 0.4);
      this.bgSprB.width = bw + 1; this.bgSprB.height = bh; this.bgSprB.alpha = alpha;
    }
    this.bgTintGfx.clear().rect(0, 0, viewW, viewH).fill({ color: rm.theme.tintHex, alpha: rm.theme.tintAlpha });

    this.worldLayer.position.set(-this.camX * worldScale + sx, worldOffY + sy);
    this.worldLayer.scale.set(worldScale);

    // 2. Rotate Center Circle & Shrine Circles
    if (this.centerCircle) this.centerCircle.rotation = this.timeSec * (rm.kind === 'boss' ? 0.35 : 0.14);
    for (const cr of rm.crates) {
      if (!cr.broken && cr.circle) cr.circle.rotation = this.timeSec * 0.6;
    }

    // 3. Update Hero Visuals (20-Frame Crossfade + Forge Aura + Shadow)
    const hFrames = this.bundle.heroFrames[this.cfg.heroId];
    const hSc = 156 / ASSETS_MANIFEST.heroes.cellH;
    let bobY = 0; let bSqY = 1; let bSqX = 1;
    if (p.alt <= 2 && p.atkT <= 0 && p.dashT <= 0) {
      if (p.animCur >= 5 && p.animCur <= 12) {
        const ph = (p.animCur - 5) % 4;
        bobY = ph === 1 ? 2.5 : ph === 3 ? -4.5 : ph === 2 ? -1.5 : 0;
      } else if (p.animCur <= 2) {
        const br = Math.sin(this.timeSec * 3.4);
        bSqY = 1 + br * 0.014; bSqX = 1 - br * 0.008;
      }
    }
    this.heroRoot.position.set(p.x, p.z);
    this.heroRoot.zIndex = p.z;

    const shSc = clamp(1 - p.alt / 260, 0.45, 1);
    this.heroShadowGfx.clear().ellipse(0, 2, 26 * shSc, 7.5 * shSc).fill({ color: 0x000000, alpha: 0.58 });

    if (this.heroCurSpr && this.heroPrevSpr && this.heroFlashSpr && this.heroAuraSpr) {
      const yPos = -p.alt + 6 + bobY;
      this.heroCurSpr.texture = hFrames[p.animCur] || hFrames[0];
      this.heroPrevSpr.texture = hFrames[p.animPrev] || hFrames[0];
      this.heroFlashSpr.texture = this.heroCurSpr.texture;

      this.heroCurSpr.position.set(0, yPos);
      this.heroPrevSpr.position.set(0, yPos);
      this.heroFlashSpr.position.set(0, yPos);

      this.heroCurSpr.scale.set(hSc * p.facing * p.animSqX * bSqX, hSc * p.animSqY * bSqY);
      this.heroPrevSpr.scale.copyFrom(this.heroCurSpr.scale);
      this.heroFlashSpr.scale.copyFrom(this.heroCurSpr.scale);
      this.heroCurSpr.rotation = p.animTilt * p.facing;
      this.heroPrevSpr.rotation = this.heroCurSpr.rotation;
      this.heroFlashSpr.rotation = this.heroCurSpr.rotation;

      if (p.animBlend < 0.98 && p.animPrev !== p.animCur) {
        this.heroPrevSpr.alpha = (1 - p.animBlend) * 0.42;
        this.heroCurSpr.alpha = clamp(0.68 + p.animBlend * 0.32, 0, 1);
      } else {
        this.heroPrevSpr.alpha = 0;
        this.heroCurSpr.alpha = 1;
      }
      this.heroFlashSpr.alpha = p.hurtT > 0 && Math.floor(this.timeSec * 30) % 2 === 0 ? 0.78 : 0;

      // Weapon Forge Enhancement Aura (+7/+10/+12/+15)
      const enh = this.cfg.stats.weaponEnhance;
      if (enh >= 7) {
        this.heroAuraSpr.visible = true;
        this.heroAuraSpr.tint = enh >= 15 ? 0xffd43b : enh >= 12 ? 0xd946ef : enh >= 10 ? 0x00e5ff : 0x38bdf8;
        this.heroAuraSpr.position.set(0, yPos - 54);
        const pulse = 1 + Math.sin(this.timeSec * 5.2) * 0.14;
        this.heroAuraSpr.width = this.heroAuraSpr.height = (enh >= 12 ? 128 : 96) * pulse;
        this.heroAuraSpr.alpha = enh >= 15 ? 0.52 : enh >= 12 ? 0.40 : 0.28;
      } else {
        this.heroAuraSpr.visible = false;
      }
    }

    // Hero shield / super armor / level-up pillar
    this.heroStatusGfx.clear();
    if (p.superArmorT > 0) this.heroStatusGfx.ellipse(0, -p.alt - 48, 36, 52).stroke({ color: 0xffd166, width: 3 });
    if (p.shield > 0) this.heroStatusGfx.ellipse(0, -p.alt - 48, 34, 48).stroke({ color: 0xb4e8ff, width: 2.2, alpha: 0.72 });
    if (this.levelUpT > 0) this.heroStatusGfx.rect(-42, -360, 84, 370).fill({ color: 0xffd73c, alpha: clamp(this.levelUpT * 0.5, 0, 0.55) });

    // 4. Update Enemy Sprites, Gait Polish & Overhead HP Bars
    for (const e of rm.enemies) {
      if (e.hp <= 0) continue;
      e.root.position.set(e.x, e.z);
      e.root.zIndex = e.z;

      const spec = this.bundle.enemyFrames[e.type] || this.bundle.enemyFrames.stalker;
      let fIdx = 0;
      if (e.type === 'boss') fIdx = e.phase2 || e.state === 'laserCharge' || e.state === 'laserFire' ? 1 : 0;
      else if (e.type === 'wraith') fIdx = e.state === 'charge' ? 1 : e.state === 'cast' ? 2 : 0;
      else fIdx = e.state === 'windup' ? 1 : e.state === 'attack' ? 2 : 0;

      const drawH = e.type === 'boss' ? 268 : e.type === 'heavy' ? 138 : e.type === 'reaper' ? 128 : e.type === 'wraith' ? 114 : 104;
      const baseSc = drawH / Math.max(1, spec.cellH);
      const eSpd = Math.hypot(e.vx, e.vz);
      let gaitY = 0; let gaitTilt = 0; let gSqX = 1; let gSqY = 1;
      if (e.type === 'stalker' || e.type === 'heavy') {
        if (e.alt > 14) gaitTilt = clamp(-e.vAlt * 0.00055, -0.32, 0.24);
        else if (e.hurtT > 0) { gaitTilt = 0.16; gSqX = 0.90; gSqY = 1.09; }
        else if (e.state === 'windup') { gaitTilt = 0.11; gSqX = 1.09; gSqY = 0.91; }
        else if (e.state === 'attack') { gaitTilt = -0.15; gSqX = 1.12; gSqY = 0.92; }
        else if (eSpd > 22) {
          const cyc = this.timeSec * (e.type === 'heavy' ? 7.5 : 12.5) + e.homeX * 0.05;
          gaitY = -Math.abs(Math.sin(cyc)) * (e.type === 'heavy' ? 4.5 : 6.5);
          gaitTilt = -0.075 + Math.sin(cyc) * 0.035;
          gSqX = 1 + Math.cos(cyc * 2) * 0.035;
          gSqY = 1 - Math.cos(cyc * 2) * 0.035;
        }
      } else if (e.type !== 'boss') {
        gaitTilt = e.hurtT > 0 ? 0.18 : e.state === 'attack' ? -0.16 : clamp(-e.vx * e.facing * 0.0003, -0.12, 0.12);
      }

      e.spr.texture = spec.frames[fIdx] || spec.frames[0];
      e.flashSpr.texture = e.spr.texture;
      const faceSign = e.type === 'boss' ? 1 : -e.facing;
      e.spr.position.set(0, -e.alt + gaitY + (e.type === 'boss' ? 0 : 4));
      e.flashSpr.position.copyFrom(e.spr.position);
      e.spr.scale.set(baseSc * faceSign * gSqX, baseSc * gSqY);
      e.flashSpr.scale.copyFrom(e.spr.scale);
      e.spr.rotation = gaitTilt * faceSign;
      e.flashSpr.rotation = e.spr.rotation;
      e.spr.tint = e.frozenT > 0 ? 0x8be9fd : 0xffffff;
      e.flashSpr.alpha = e.hurtT > 0 ? 0.72 : 0;

      // Shadow, super armor, boss halo & compact HP bar
      const eSh = clamp(1 - e.alt / 260, 0.45, 1);
      e.statusGfx.clear();
      e.statusGfx.ellipse(0, 2, (e.type === 'boss' ? 54 : e.type === 'heavy' ? 34 : 24) * eSh, 8 * eSh).fill({ color: 0x000000, alpha: 0.56 });
      if (e.superArmor && e.type !== 'boss') {
        e.statusGfx.ellipse(0, -e.alt - e.h * 0.45, e.w * 0.72, e.h * 0.56).stroke({ color: 0xffd166, width: 2.6 });
      }
      if (e.type === 'boss') {
        e.statusGfx.circle(0, -e.alt - 36, 118).stroke({ color: e.phase2 ? 0xff2442 : 0xef1e3a, width: 2.5, alpha: 0.65 });
      }
      if (e.frozenT > 0 && e.type !== 'boss') {
        e.statusGfx.poly([-24, -e.alt, -16, -e.alt - e.h * 0.9, 16, -e.alt - e.h * 0.9, 24, -e.alt]).fill({ color: 0x7dd3fc, alpha: 0.34 }).stroke({ color: 0xe0f2fe, width: 1.5 });
      }

      e.hpBarGfx.clear();
      if (e.type !== 'boss') {
        const bw = e.hpBars >= 2 ? 68 : 48;
        const bx = -bw * 0.5;
        const by = -e.alt - e.h - 14;
        e.hpBarGfx.rect(bx, by, bw, 6).fill({ color: 0x000000, alpha: 0.78 });
        e.hpBarGfx.rect(bx + 1, by + 1, (bw - 2) * clamp(e.hp / e.maxHp, 0, 1), 4).fill({ color: e.hpBars >= 2 ? 0xff7b00 : 0xff2e4c });
        if (e.hpBars >= 2) {
          e.hpBarGfx.rect(bx, by + 7, bw, 3).fill({ color: 0x000000, alpha: 0.75 });
          e.hpBarGfx.rect(bx, by + 7, bw * clamp(e.stagger / e.maxStagger, 0, 1), 3).fill({ color: 0xfde047 });
        }
      }

      e.warnTxt.position.set(0, -e.alt - e.h - 22);
      if (e.brokenT > 0) { e.warnTxt.text = '💫 破防 STUN'; e.warnTxt.style.fill = '#fde047'; e.warnTxt.style.fontSize = 13; }
      else if (e.state === 'windup' || e.state === 'charge') { e.warnTxt.text = '!'; e.warnTxt.style.fill = '#ff3858'; e.warnTxt.style.fontSize = 22; }
      else e.warnTxt.text = '';
    }

    // 5. Warnings, Boss Laser, Shockwaves, Slashes, Bolts & Particles
    this.warnGfx.clear();
    for (const w of this.warnings) {
      const prog = clamp(w.t / w.dur, 0, 1);
      this.warnGfx.ellipse(w.x, w.z, w.r, w.zR).fill({ color: 0xff183a, alpha: 0.18 }).stroke({ color: 0xff2a48, width: 2.5, alpha: 0.92 });
      this.warnGfx.ellipse(w.x, w.z, w.r * prog, w.zR * prog).fill({ color: 0xff2442, alpha: 0.42 });
    }
    for (const e of rm.enemies) {
      if (e.hp > 0 && e.type === 'boss') {
        if (e.state === 'laserCharge') {
          this.warnGfx.rect(0, e.laserZ - 38, rm.width, 76).fill({ color: 0xff1e3c, alpha: 0.25 }).stroke({ color: 0xff3858, width: 2.5 });
        } else if (e.laserActive > 0) {
          this.warnGfx
            .rect(0, e.laserZ - 48, rm.width, 96).fill({ color: 0xff1e3c, alpha: 0.42 })
            .rect(0, e.laserZ - 26, rm.width, 52).fill({ color: 0xff1e3c, alpha: 0.92 })
            .rect(0, e.laserZ - 10, rm.width, 20).fill({ color: 0xffffff, alpha: 0.95 });
        }
      }
    }
    for (const sw of this.shockwaves) {
      this.warnGfx.ellipse(sw.x, sw.z, sw.r, sw.r * 0.36).stroke({ color: sw.color, width: 3, alpha: clamp(sw.life, 0, 1) });
    }

    this.fxGfx.clear();
    for (const sl of this.slashes) {
      const a1 = sl.combo === 1 ? -1.25 : -1.15;
      const a2 = sl.combo === 1 ? 0.9 : 0.95;
      const r = sl.radius * 0.72;
      const alpha = clamp(sl.life, 0, 1) * (sl.radius < 240 ? 0.55 : 0.95);
      // Draw arc polyline oriented by facing
      const steps = 10;
      for (let k = 0; k <= steps; k++) {
        const ang = lerp(a1, a2, k / steps);
        const px = sl.x + Math.cos(ang) * r * sl.facing;
        const py = sl.y + Math.sin(ang) * r;
        if (k === 0) this.fxGfx.moveTo(px, py);
        else this.fxGfx.lineTo(px, py);
      }
      this.fxGfx.stroke({ color: sl.color, width: sl.combo === 2 ? 20 * sl.life : 12 * sl.life, cap: 'round', alpha });
    }
    for (const b of this.bolts) {
      this.fxGfx.moveTo(b.x1, b.y1);
      for (let s = 1; s < 8; s++) {
        const f = s / 8;
        this.fxGfx.lineTo(lerp(b.x1, b.x2, f) + (Math.random() - 0.5) * 24, lerp(b.y1, b.y2, f) + (Math.random() - 0.5) * 24);
      }
      this.fxGfx.lineTo(b.x2, b.y2);
      this.fxGfx.stroke({ color: b.color, width: 6, alpha: clamp(b.life * 3, 0, 1) });
    }
    for (const pt of this.particles) {
      if (pt.kind === 'spark') {
        const a = Math.atan2(pt.vy, pt.vx);
        const len = pt.size * clamp(pt.life * 4.5, 0.3, 1.3);
        this.fxGfx
          .moveTo(pt.x - Math.cos(a) * len, pt.y - Math.sin(a) * len)
          .lineTo(pt.x + Math.cos(a) * len * 0.6, pt.y + Math.sin(a) * len * 0.6)
          .stroke({ color: pt.color, width: 2.5, alpha: clamp(pt.life * 4.2, 0, 1) });
      } else {
        this.fxGfx.ellipse(pt.x, pt.y, pt.size, pt.size * 0.52).fill({ color: pt.color, alpha: clamp(pt.life * 2.2, 0, 0.65) });
      }
    }

    // 6. Screen-space flash & room shutter
    this.overlayGfx.clear();
    if (this.zapFlash > 0.04) {
      this.overlayGfx.rect(0, 0, viewW, viewH).fill({ color: this.kit.hex, alpha: this.zapFlash * 0.20 });
    }
    if (this.roomFadeT > 0.01) {
      this.overlayGfx.rect(0, 0, viewW, viewH).fill({ color: 0x030206, alpha: clamp(this.roomFadeT * 2.4, 0, 0.92) });
    }

    // 7. Throttled 20Hz React HUD Sync
    const nowMs = performance.now();
    if (nowMs - this.lastHudMs > 50) {
      this.lastHudMs = nowMs;
      this.pushHud(false);
    }
  }

  private pushHud(force: boolean): void {
    if (!this.room && !force) return;
    const rm = this.room;
    const rank = this.getComboRank();
    const tgt = this.lastTarget && this.lastTarget.hp > 0 && this.targetHideT > 0 ? this.lastTarget : null;
    const alive = rm.enemies.filter((e) => e.hp > 0).length;

    const kindLabel: Record<RoomState['kind'], string> = {
      start: '起始圣殿', combat: '魔物战区', treasure: '秘宝宝箱房', shrine: '暗黑祭坛', elite: '精英守卫房', boss: '领主王座',
    };

    this.cbs.onHudUpdate({
      hp: Math.ceil(this.p.hp),
      maxHp: this.p.maxHp,
      mp: Math.floor(this.p.mp),
      maxMp: this.p.maxMp,
      shield: Math.round(this.p.shield),
      energy: Math.floor(this.p.energy),
      lv: this.p.lv,
      exp: this.p.exp,
      nextExp: this.p.nextExp,
      gold: this.gold,
      shards: this.shards,
      potHp: this.p.potHp,
      potMp: this.p.potMp,
      skillCds: [...this.p.skillCds] as [number, number, number, number],
      skillMaxCds: [this.getSkillMaxCd(0), this.getSkillMaxCd(1), this.getSkillMaxCd(2), this.getSkillMaxCd(3)],
      dashCd: this.p.dashCd,
      launchCd: this.p.launchCd,
      comboHits: this.comboHits,
      comboRank: { letter: rank.letter, label: rank.label, color: rank.color },
      roomLabel: `${this.dungeonSpec.name} · ${kindLabel[rm.kind]}`,
      roomCleared: rm.cleared,
      aliveEnemies: alive,
      wave: this.wave,
      fps: Math.round(this.fpsSmooth),
      target: tgt
        ? {
            name: tgt.name,
            tier: tgt.tier,
            hp: Math.max(0, Math.ceil(tgt.hp)),
            ghostHp: Math.max(0, tgt.ghostHp),
            maxHp: tgt.maxHp,
            hpBars: tgt.hpBars,
            stagger: tgt.stagger,
            maxStagger: tgt.maxStagger,
            brokenT: tgt.brokenT,
            isBoss: tgt.type === 'boss',
          }
        : null,
      minimap: {
        cols: this.mapCols,
        rows: this.mapRows,
        curRoomId: this.curRoomId,
        rooms: Object.values(this.rooms).map((r) => ({
          id: r.id,
          gx: r.gx,
          gy: r.gy,
          kind: r.kind,
          visited: r.visited,
          cleared: r.cleared,
          doors: r.doors,
        })),
      },
      relics: this.relics,
    });
  }
}
