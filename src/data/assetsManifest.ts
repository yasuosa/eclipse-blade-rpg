// Auto-generated static asset manifest for PixiJS v8 + React commercial build
export interface HeroSpriteLayout {
  idle: number[];
  dash: number;
  jump: number;
  run: number[];
  windup: number;
  smear: number;
  hit1: number;
  hit2: number;
  hit3: number;
  launch: number;
  finisher: number;
}

export interface EnemySpriteSpec {
  url: string;
  cellW: number;
  cellH: number;
  frames: number;
}

export const ASSETS_MANIFEST = {
  "heroes": {
    "version": 2,
    "cellW": 400,
    "cellH": 320,
    "cols": 5,
    "rows": 4,
    "anchorRatio": 0.4,
    "layout": {
      "idle": [
        0,
        1,
        2
      ],
      "dash": 3,
      "jump": 4,
      "run": [
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12
      ],
      "windup": 13,
      "smear": 14,
      "hit1": 15,
      "hit2": 16,
      "hit3": 17,
      "launch": 18,
      "finisher": 19
    },
    "sheets": {
      "cyber": "./assets/heroes/atlas_cyber.webp",
      "crimson": "./assets/heroes/atlas_crimson.webp",
      "frost": "./assets/heroes/atlas_frost.webp",
      "jade": "./assets/heroes/atlas_jade.webp"
    }
  },
  "enemies": {
    "stalker": {
      "url": "./assets/enemies/enemy_stalker.webp",
      "cellW": 360,
      "cellH": 280,
      "frames": 3
    },
    "heavy": {
      "url": "./assets/enemies/enemy_heavy.webp",
      "cellW": 400,
      "cellH": 340,
      "frames": 3
    },
    "boss": {
      "url": "./assets/enemies/enemy_boss.webp",
      "cellW": 520,
      "cellH": 480,
      "frames": 2
    },
    "wraith": {
      "url": "./assets/enemies/enemy_wraith.webp",
      "cellW": 360,
      "cellH": 320,
      "frames": 3
    },
    "reaper": {
      "url": "./assets/enemies/enemy_reaper.webp",
      "cellW": 400,
      "cellH": 320,
      "frames": 3
    }
  },
  "stageBgs": {
    "1": "./assets/stages/stage_1.jpg",
    "2": "./assets/stages/stage_2.jpg",
    "3": "./assets/stages/stage_3.jpg",
    "4": "./assets/stages/stage_4.jpg",
    "5": "./assets/stages/stage_5.jpg",
    "6": "./assets/stages/stage_6.jpg"
  },
  "vfx": {
    "cyber": "./assets/vfx/vfx_cyber.webp",
    "crimson": "./assets/vfx/vfx_crimson.webp",
    "frost": "./assets/vfx/vfx_frost.webp",
    "jade": "./assets/vfx/vfx_jade.webp"
  },
  "ultVfx": {
    "cyber": "./assets/vfx/ult_cyber.webp",
    "crimson": "./assets/vfx/ult_crimson.webp",
    "frost": "./assets/vfx/ult_frost.webp",
    "jade": "./assets/vfx/ult_jade.webp"
  },
  "skillIcons": {
    "cyber_0": "./assets/icons/skill_cyber_0.webp",
    "cyber_1": "./assets/icons/skill_cyber_1.webp",
    "cyber_2": "./assets/icons/skill_cyber_2.webp",
    "cyber_3": "./assets/icons/skill_cyber_3.webp",
    "crimson_0": "./assets/icons/skill_crimson_0.webp",
    "crimson_1": "./assets/icons/skill_crimson_1.webp",
    "crimson_2": "./assets/icons/skill_crimson_2.webp",
    "crimson_3": "./assets/icons/skill_crimson_3.webp",
    "frost_0": "./assets/icons/skill_frost_0.webp",
    "frost_1": "./assets/icons/skill_frost_1.webp",
    "frost_2": "./assets/icons/skill_frost_2.webp",
    "frost_3": "./assets/icons/skill_frost_3.webp",
    "jade_0": "./assets/icons/skill_jade_0.webp",
    "jade_1": "./assets/icons/skill_jade_1.webp",
    "jade_2": "./assets/icons/skill_jade_2.webp",
    "jade_3": "./assets/icons/skill_jade_3.webp"
  },
  "props": {
    "gateSealed": "./assets/props/prop_gateSealed.webp",
    "gateOpen": "./assets/props/prop_gateOpen.webp",
    "gateFloor": "./assets/props/prop_gateFloor.webp",
    "brazier": "./assets/props/prop_brazier.webp",
    "chest": "./assets/props/prop_chest.webp",
    "shrine": "./assets/props/prop_shrine.webp",
    "urn": "./assets/props/prop_urn.webp",
    "floorTile": "./assets/props/prop_floorTile.jpg",
    "lootGold": "./assets/props/prop_lootGold.webp",
    "lootHp": "./assets/props/prop_lootHp.webp",
    "lootMp": "./assets/props/prop_lootMp.webp",
    "lootEpic": "./assets/props/prop_lootEpic.webp",
    "projWraith": "./assets/props/prop_projWraith.webp",
    "projBoss": "./assets/props/prop_projBoss.webp",
    "projWisp": "./assets/props/prop_projWisp.webp",
    "magicCircle": "./assets/props/prop_magicCircle.webp",
    "dummy": "./assets/props/prop_dummy.webp",
    "pillar": "./assets/props/prop_pillar.webp",
    "statue": "./assets/props/prop_statue.webp",
    "banner": "./assets/props/prop_banner.webp",
    "barrel": "./assets/props/prop_barrel.webp",
    "fountain": "./assets/props/prop_fountain.webp",
    "spike": "./assets/props/prop_spike.webp",
    "crystal": "./assets/props/prop_crystal.webp",
    "chandelier": "./assets/props/prop_chandelier.webp"
  },
  "portraits": {
    "cyber": "./assets/portraits/portrait_cyber.jpg",
    "crimson": "./assets/portraits/portrait_crimson.jpg",
    "frost": "./assets/portraits/portrait_frost.jpg",
    "jade": "./assets/portraits/portrait_jade.jpg"
  },
  "scenes": {
    "cyber": "./assets/scenes/scene_cyber.jpg",
    "crimson": "./assets/scenes/scene_crimson.jpg",
    "frost": "./assets/scenes/scene_frost.jpg",
    "jade": "./assets/scenes/scene_jade.jpg"
  },
  "moba": {
    "riftMap": "./assets/moba/rift_3d_map.jpg",
    "riftMinimap": "./assets/moba/rift_minimap.jpg",
    "turretBlue": "./assets/moba/turret_blue.webp",
    "turretRed": "./assets/moba/turret_red.webp",
    "nexusBlue": "./assets/moba/nexus_blue.webp",
    "nexusRed": "./assets/moba/nexus_red.webp",
    "minionBlue": "./assets/moba/minion_blue.webp",
    "minionRed": "./assets/moba/minion_red.webp",
    "minionSiege": "./assets/moba/minion_siege.webp",
    "brush3d": "./assets/moba/brush_3d.webp",
    "golemBlue": "./assets/moba/golem_blue.webp",
    "golemRed": "./assets/moba/golem_red.webp",
    "baron3d": "./assets/moba/baron_3d.webp",
    "tree3d": "./assets/moba/tree_3d.webp",
    "hero3d": {
      "cyber": "./assets/moba/hero3d_cyber.webp",
      "crimson": "./assets/moba/hero3d_crimson.webp",
      "frost": "./assets/moba/hero3d_frost.webp",
      "jade": "./assets/moba/hero3d_jade.webp"
    },
    "items": {
      "boots": "./assets/moba/item_boots.webp",
      "botrk": "./assets/moba/item_botrk.webp",
      "deathcap": "./assets/moba/item_deathcap.webp",
      "infinity": "./assets/moba/item_infinity.webp",
      "randuin": "./assets/moba/item_randuin.webp",
      "ga": "./assets/moba/item_ga.webp"
    }
  }
} as const;
