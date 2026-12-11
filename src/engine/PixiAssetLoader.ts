import { Assets, Rectangle, Texture } from 'pixi.js';
import { ASSETS_MANIFEST } from '../data/assetsManifest';
import { HeroId } from '../data/gameData';

export interface LoadedMobaBundle {
  riftMap: Texture;
  turretBlue: Texture;
  turretRed: Texture;
  nexusBlue: Texture;
  nexusRed: Texture;
  minionBlue: Texture;
  minionRed: Texture;
  minionSiege: Texture;
  brush3d: Texture;
  golemBlue: Texture;
  golemRed: Texture;
  baron3d: Texture;
  tree3d: Texture;
  hero3d: Record<HeroId, Texture>;
}

export interface LoadedPixiBundle {
  heroFrames: Record<HeroId, Texture[]>;
  enemyFrames: Record<string, { frames: Texture[]; cellW: number; cellH: number }>;
  stageBgs: Record<string, Texture>;
  vfx: Record<HeroId, Texture>;
  ultVfx: Record<HeroId, Texture>;
  props: Record<string, Texture>;
  moba: LoadedMobaBundle;
  glowTex: Texture;
  beamTex: Texture;
}

let cachedBundle: LoadedPixiBundle | null = null;
let loadingPromise: Promise<LoadedPixiBundle> | null = null;
let currentProgress = 0;
const progressListeners = new Set<(pct: number) => void>();

export function isPixiBundleReady(): boolean {
  return cachedBundle !== null;
}

export function subscribeBundleProgress(fn: (pct: number) => void): () => void {
  progressListeners.add(fn);
  fn(cachedBundle ? 1 : currentProgress);
  return () => {
    progressListeners.delete(fn);
  };
}

function emitProgress(pct: number): void {
  currentProgress = pct;
  progressListeners.forEach((fn) => fn(pct));
}

function makeGlowTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return Texture.from(c);
}

function makeEpicBeamTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const vg = ctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, 'rgba(255,255,255,0)');
  vg.addColorStop(0.55, 'rgba(255,235,140,0.48)');
  vg.addColorStop(0.92, 'rgba(255,248,200,0.95)');
  vg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 48, 256);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(19, 32, 10, 220);
  return Texture.from(c);
}

function sliceGrid(baseTex: Texture, cols: number, rows: number, cellW: number, cellH: number, count: number): Texture[] {
  const out: Texture[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    out.push(
      new Texture({
        source: baseTex.source,
        frame: new Rectangle(col * cellW, row * cellH, cellW, cellH),
      })
    );
  }
  return out;
}

export function loadPixiBundle(): Promise<LoadedPixiBundle> {
  if (cachedBundle) {
    emitProgress(1);
    return Promise.resolve(cachedBundle);
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    emitProgress(0.06);
    const urls = new Set<string>();
    Object.values(ASSETS_MANIFEST.heroes.sheets).forEach((u) => urls.add(u));
    Object.values(ASSETS_MANIFEST.enemies).forEach((e) => urls.add(e.url));
    Object.values(ASSETS_MANIFEST.stageBgs).forEach((u) => urls.add(u));
    Object.values(ASSETS_MANIFEST.vfx).forEach((u) => urls.add(u));
    Object.values(ASSETS_MANIFEST.ultVfx).forEach((u) => urls.add(u));
    Object.values(ASSETS_MANIFEST.props).forEach((u) => urls.add(u));
    const M = ASSETS_MANIFEST.moba;
    urls.add(M.riftMap);
    urls.add(M.turretBlue);
    urls.add(M.turretRed);
    urls.add(M.nexusBlue);
    urls.add(M.nexusRed);
    urls.add(M.minionBlue);
    urls.add(M.minionRed);
    urls.add(M.minionSiege);
    urls.add(M.brush3d);
    urls.add(M.golemBlue);
    urls.add(M.golemRed);
    urls.add(M.baron3d);
    urls.add(M.tree3d);
    Object.values(M.hero3d).forEach((u) => urls.add(u));

    const loaded = (await Assets.load(Array.from(urls), (progress) => {
      emitProgress(0.08 + progress * 0.86);
    })) as Record<string, Texture>;

    const { cols, rows, cellW, cellH } = ASSETS_MANIFEST.heroes;
    const heroFrames = {} as Record<HeroId, Texture[]>;
    for (const id of ['cyber', 'crimson', 'frost', 'jade'] as HeroId[]) {
      const base = loaded[ASSETS_MANIFEST.heroes.sheets[id]];
      heroFrames[id] = sliceGrid(base, cols, rows, cellW, cellH, cols * rows);
    }

    const enemyFrames: LoadedPixiBundle['enemyFrames'] = {};
    for (const [id, spec] of Object.entries(ASSETS_MANIFEST.enemies)) {
      const base = loaded[spec.url];
      enemyFrames[id] = {
        frames: sliceGrid(base, spec.frames, 1, spec.cellW, spec.cellH, spec.frames),
        cellW: spec.cellW,
        cellH: spec.cellH,
      };
    }

    const stageBgs: Record<string, Texture> = {};
    for (const [k, u] of Object.entries(ASSETS_MANIFEST.stageBgs)) {
      stageBgs[k] = loaded[u];
    }

    const vfx = {} as Record<HeroId, Texture>;
    const ultVfx = {} as Record<HeroId, Texture>;
    for (const id of ['cyber', 'crimson', 'frost', 'jade'] as HeroId[]) {
      vfx[id] = loaded[ASSETS_MANIFEST.vfx[id]];
      ultVfx[id] = loaded[ASSETS_MANIFEST.ultVfx[id]];
    }

    const props: Record<string, Texture> = {};
    for (const [k, u] of Object.entries(ASSETS_MANIFEST.props)) {
      props[k] = loaded[u];
    }

    const moba: LoadedMobaBundle = {
      riftMap: loaded[M.riftMap],
      turretBlue: loaded[M.turretBlue],
      turretRed: loaded[M.turretRed],
      nexusBlue: loaded[M.nexusBlue],
      nexusRed: loaded[M.nexusRed],
      minionBlue: loaded[M.minionBlue],
      minionRed: loaded[M.minionRed],
      minionSiege: loaded[M.minionSiege],
      brush3d: loaded[M.brush3d],
      golemBlue: loaded[M.golemBlue],
      golemRed: loaded[M.golemRed],
      baron3d: loaded[M.baron3d],
      tree3d: loaded[M.tree3d],
      hero3d: {
        cyber: loaded[M.hero3d.cyber],
        crimson: loaded[M.hero3d.crimson],
        frost: loaded[M.hero3d.frost],
        jade: loaded[M.hero3d.jade],
      },
    };

    cachedBundle = {
      heroFrames,
      enemyFrames,
      stageBgs,
      vfx,
      ultVfx,
      props,
      moba,
      glowTex: makeGlowTexture(),
      beamTex: makeEpicBeamTexture(),
    };
    emitProgress(1);
    return cachedBundle;
  })();

  return loadingPromise;
}
