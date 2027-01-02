/* js/levels_ch4_7.js — 第 13～28 關（World 4-1 ～ 7-4）關卡建置與專屬機關 */
'use strict';

    /* ================================================================
       SECTION 6M: 第 13 關「經典 World 4-1（雲端刺龜草原＋氣象雷雲空襲戰）」
       ================================================================ */
    function spawnLakitu41(x) {
      const def = ENEMY_DEFS.lakitu;
      const e = {
        id: 'lak_' + Math.random().toString(36).slice(2),
        typeKey: 'lakitu', def,
        x, y: 175, vx: 0, vy: 0,
        w: def.w, h: def.h, hp: 1, maxHp: 1,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 175, shellState: null, shellSpin: 0,
        dropTimer: 2.2
      };
      enemies.push(e);
      return e;
    }

    function spawnSpinyEgg41(x, y, vx = 0, vy = -210) {
      const def = ENEMY_DEFS.spinyEgg;
      enemies.push({
        id: 'egg_' + Math.random().toString(36).slice(2),
        typeKey: 'spinyEgg', def,
        x, y, vx, vy,
        w: def.w, h: def.h, hp: 1, maxHp: 1,
        facing: vx >= 0 ? 1 : -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: y, shellState: null, shellSpin: 0
      });
    }

    function activateNextW41Lightning(excludeIdx = -1) {
      if (!w4_1LightningBlocks.length) return;
      const choices = w4_1LightningBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w4_1LightningBlocks.forEach((b, i) => {
        b.lightActive = (i === nextIdx);
        b.used = !b.lightActive;
      });
    }

    function strikeW41BossCloud(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 420;
      score += 420;
      if (actor) actor.energy = Math.min(100, actor.energy + 14);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by - 14, '#38bdf8', 24, true);
      shockwaves.push({ x: bx, y: by, r: 18, maxR: 260, alpha: 0.95, color: '#fde047' });

      for (const m of enemies) {
        if (!m.dead && (m.def.kind === 'spiny' || m.def.kind === 'spinyEgg') && m.x >= BOSS_ARENA_MIN_X - 60) {
          m.dead = true;
          spawnParticles(m.x, m.y - 20, '#fde047', 16, true);
          addFloatText(m.x, m.y - 36, '⚡ 雷擊清除！', '#fde047');
        }
      }

      const gift = (actor && actor.powerState < 2) ? 'fireflower' : 'star';
      powerups.push({ type: gift, x: bx, y: by - 24, vx: 0, vy: -220, r: 20 });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        w4_1LightningFx = { timer: 0.55, x: bossRef.x };
        bossRef.cloudShield = false;
        w4_1GroundedTimer = 4.2;
        bossRef.stunTimer = 3.5;
        bossRef.y = GROUND_Y;
        bossRef.vy = 0;
        spawnParticles(bossRef.x, bossRef.y - 80, '#fde047', 36, true);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 70, r: 24, maxR: 320, alpha: 1, color: '#38bdf8' });
        damageEnemy(bossRef, 6, '⚡ 天雷擊落雷雲 -6！', actor);
        if (!bossRef.dead && !bossRef.dying) {
          showToast('⚡ 命中！魔鬼教頭的雷雲被天雷轟碎並墜地暈眩 3.5 秒！快趁機連踩輸出！', 3400);
        }
      }
      activateNextW41Lightning(blk ? blk.lightIdx : -1);
    }

    function buildLevelStage4_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w4_1LakituRespawn = 0;
      w4_1GroundedTimer = 0;
      w4_1BossDropTimer = 2.2;
      w4_1LightningFx = { timer: 0, x: 0 };
      w4_1LightningBlocks = [];

      // 1. 起點經典紅磚小城堡（影片 00:02）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 還原影片 World 4-1 經典深淵（開場雙問號磚後窄洞、2x2問號磚後窄洞、雙層遮雨棚下深淵、終段雙窄洞）
      pits = [
        { x1: 1120, x2: 1250 },
        { x1: 2140, x2: 2290 },
        { x1: 4860, x2: 5030 },
        { x1: 6320, x2: 6460 },
        { x1: 6680, x2: 6820 }
      ];

      // 3. 還原影片 4-1 經典綠色食人花水管（第 3 根為 01:08 地下秘密金幣室入口！）
      pipes = [
        { x: 640,  w: 76, h: 98,  secret: false, entered: false, hasPlant: true },
        { x: 3260, w: 76, h: 116, secret: false, entered: false, hasPlant: true },
        { x: 3740, w: 76, h: 128, secret: true,  entered: false, hasPlant: true },
        { x: 5840, w: 76, h: 102, secret: false, entered: false, hasPlant: true }
      ];
      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.35,
        rise: 0,
        dead: false
      }));

      // 4. 競技場兩側安全磚台（方便踩上閃避刺刺龜並追擊頂避雷磚！）
      platforms = [
        { x: 7540, y: 446, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8180, y: 446, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 5. 還原影片 4-1 經典 3 格高石柱（00:52 & 02:22）與終點 8 階大階梯（02:26）
      stairs = [];
      for (let h = 0; h < 3; h++) {
        stairs.push({ x: 2940, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        stairs.push({ x: 6600, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 還原影片 4-1 招牌方塊配置
      const lt1 = { x: 7588, y: 312, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossLightning: true, lightIdx: 0, lightActive: false, used: true,  broken: false, bumpY: 0 };
      const lt2 = { x: 7916, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossLightning: true, lightIdx: 1, lightActive: true,  used: false, broken: false, bumpY: 0 };
      const lt3 = { x: 8228, y: 312, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossLightning: true, lightIdx: 2, lightActive: false, used: true,  broken: false, bumpY: 0 };
      w4_1LightningBlocks = [lt1, lt2, lt3];

      blocks = [
        { x: 860,  y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 860,  y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1740, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1836, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1740, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1836, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2480, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2528, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2576, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2624, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4720, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4768, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4816, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4864, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4912, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4960, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 5008, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 5056, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4816, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4864, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 4912, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4960, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        lt1, lt2, lt3,
        { x: 8868, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick', multiCoins: 10, used: false, broken: false, bumpY: 0 }
      ];

      movingPlatforms = [];
      springs = [
        { x: 7490, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4280, y: GROUND_Y, activated: false, label: '4-1 雙層遮雨棚中段存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '4-1 氣象雷雲空襲戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow41(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow41(1420, 444, 4);
      addCoinRow41(3010, 326, 4);
      addCoinRow41(3420, 344, 4);
      addCoinRow41(3900, 344, 4);

      enemies = [];
      spawnLakitu41(980);

      const bDef = ENEMY_DEFS.w4_1boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w4_1boss1', def: bDef,
        x: 7980, y: 295,
        vx: -165, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 295,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.8, counterPending: false,
        cloudRider: true,
        cloudShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    // =========================================================================
    // 🌉 第 46 關（12-2）：遺跡河道・鐵橋突圍 — 解救人質＋裝甲車＋武裝直升機決戰
    // =========================================================================
    function buildLevelStage12_2() {
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(46);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 段河道斷橋深溝（低層為木筏跳台）
      pits = [
        { x1: 2150, x2: 2560 },
        { x1: 5560, x2: 5960 },
        { x1: 8660, x2: 9080 }
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [],
        pickups: [],
        turrets: [],
        bridges: [],
        flameNozzles: [],
        laserGates: [],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        snowTank: null,
        ufoBoss: null,
        miniUfos: [],
        flameMechaBoss: null,
        minecarts: [],
        mechClaws: [],
        spikeGates: [],
        hangarGateBoss: null,
        hivePods: [],
        hiveSpawns: [],
        acidVents: [],
        alienEyes: [],
        hiveHeartBoss: null,
        stage12: {
          active: true,
          stageType: '12_2',
          grenades: 10,
          playerGrenades: [],
          bossTriggered: false,
          bossBarrelCd: 8.5,
          barrels: [
            { id: 'b122_1',  x: 920,   y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_2',  x: 1790,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_3',  x: 3100,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_4',  x: 4050,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_5',  x: 5260,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_6',  x: 6220,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_7',  x: 7670,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_8',  x: 8420,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_9',  x: 9740,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b122_10', x: 10760, y: GROUND_Y, w: 88, h: 114, hp: 4, maxHp: 4, exploded: false, flash: 0 },
            { id: 'b122_11', x: 11140, y: GROUND_Y, w: 88, h: 114, hp: 4, maxHp: 4, exploded: false, flash: 0 }
          ],
          crates: [
            { id: 'c122_1', x: 520,   y: GROUND_Y - 130, w: 76, h: 76, hp: 3, broken: false, reward: 'S',    flash: 0 },
            { id: 'c122_2', x: 1380,  y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'BOMB', flash: 0 },
            { id: 'c122_3', x: 2980,  y: GROUND_Y - 135, w: 76, h: 76, hp: 3, broken: false, reward: 'L',    flash: 0 },
            { id: 'c122_4', x: 4520,  y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'BOMB', flash: 0 },
            { id: 'c122_5', x: 6820,  y: GROUND_Y - 220, w: 76, h: 76, hp: 3, broken: false, reward: 'F',    flash: 0 },
            { id: 'c122_6', x: 8060,  y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'HEAL', flash: 0 },
            { id: 'c122_7', x: 9540,  y: GROUND_Y - 140, w: 76, h: 76, hp: 3, broken: false, reward: 'S',    flash: 0 },
            { id: 'c122_8', x: 10540, y: GROUND_Y - 130, w: 76, h: 76, hp: 4, broken: false, reward: 'BOMB', flash: 0 }
          ],
          sandbags: [
            { x: 1260, y: GROUND_Y, w: 84, h: 38 },
            { x: 3260, y: GROUND_Y, w: 84, h: 38 },
            { x: 5120, y: GROUND_Y, w: 84, h: 38 },
            { x: 7480, y: GROUND_Y, w: 84, h: 38 },
            { x: 9640, y: GROUND_Y, w: 84, h: 38 }
          ],
          bunkers: [
            { id: 'bk122_1', x: 1920, y: GROUND_Y, w: 112, h: 92, hp: 18, maxHp: 18, cd: 1.5, flash: 0, dead: false },
            { id: 'bk122_2', x: 4180, y: GROUND_Y, w: 112, h: 92, hp: 20, maxHp: 20, cd: 1.4, flash: 0, dead: false },
            { id: 'bk122_3', x: 7800, y: GROUND_Y, w: 112, h: 92, hp: 22, maxHp: 22, cd: 1.35, flash: 0, dead: false }
          ],
          hostages: (() => {
            const basePool = ['yichen', 'zongsheng', 'xiaowu_fake'];
            const picked = [
              'yichen',
              'zongsheng',
              'xiaowu_fake',
              basePool[Math.floor(Math.random() * basePool.length)]
            ];
            for (let i = picked.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = picked[i]; picked[i] = picked[j]; picked[j] = tmp;
            }
            return [
              { id: 'h122_1', x: 1180, y: GROUND_Y,       teacherType: picked[0], isAyu: picked[0] === 'xiaowu_fake', state: 'tied', reward: 'BOMB', timer: 0, runDir: -1, animT: 0 },
              { id: 'h122_2', x: 3480, y: GROUND_Y - 220, teacherType: picked[1], isAyu: picked[1] === 'xiaowu_fake', state: 'tied', reward: 'S',    timer: 0, runDir: -1, animT: 0 },
              { id: 'h122_3', x: 6960, y: GROUND_Y - 220, teacherType: picked[2], isAyu: picked[2] === 'xiaowu_fake', state: 'tied', reward: 'BOMB', timer: 0, runDir: -1, animT: 0 },
              { id: 'h122_4', x: 9380, y: GROUND_Y,       teacherType: picked[3], isAyu: picked[3] === 'xiaowu_fake', state: 'tied', reward: 'HEAL', timer: 0, runDir: -1, animT: 0 }
            ];
          })(),
          vehicle: {
            x: 4760,
            y: GROUND_Y,
            w: 248,
            h: 156,
            hp: 4,
            maxHp: 4,
            facing: 1,
            mounted: false,
            driver: null,
            alive: true,
            destroyed: false,
            dismountCd: 0,
            wheelPhase: 0,
            flash: 0
          },
          jeepBoss: {
            id: 'jeep122_1',
            x: 6580,
            y: GROUND_Y,
            minX: 6040,
            maxX: 6780,
            w: 184,
            h: 110,
            hp: 75,
            maxHp: 75,
            dir: -1,
            state: 'patrol',
            timer: 1.5,
            burstLeft: 0,
            burstCd: 0,
            engaged: false,
            flash: 0,
            dead: false
          },
          pickups: [],
          soldiers: [
            { id: 's122_1',  type: 'scout',  x: 1020, y: GROUND_Y,       dir: -1, hp: 6,  maxHp: 6,  w: 76, h: 96, state: 'patrol', timer: 0.9, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_2',  type: 'rpg',    x: 1500, y: GROUND_Y - 135, dir: -1, hp: 8,  maxHp: 8,  w: 80, h: 98, state: 'aim',    timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_3',  type: 'shield', x: 2040, y: GROUND_Y,       dir: -1, hp: 14, maxHp: 14, w: 84, h: 102, state: 'guard', timer: 1.5, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's122_4',  type: 'scout',  x: 2920, y: GROUND_Y,       dir: -1, hp: 7,  maxHp: 7,  w: 76, h: 96, state: 'patrol', timer: 0.8, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_5',  type: 'rpg',    x: 3440, y: GROUND_Y - 220, dir: -1, hp: 8,  maxHp: 8,  w: 80, h: 98, state: 'aim',    timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_6',  type: 'shield', x: 3920, y: GROUND_Y,       dir: -1, hp: 15, maxHp: 15, w: 84, h: 102, state: 'guard', timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's122_7',  type: 'scout',  x: 5200, y: GROUND_Y,       dir: -1, hp: 8,  maxHp: 8,  w: 76, h: 96, state: 'patrol', timer: 0.7, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_8',  type: 'rpg',    x: 5360, y: GROUND_Y - 135, dir: -1, hp: 9,  maxHp: 9,  w: 80, h: 98, state: 'aim',    timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_9',  type: 'shield', x: 7380, y: GROUND_Y,       dir: -1, hp: 16, maxHp: 16, w: 84, h: 102, state: 'guard', timer: 1.35, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's122_10', type: 'rpg',    x: 7560, y: GROUND_Y - 140, dir: -1, hp: 9,  maxHp: 9,  w: 80, h: 98, state: 'aim',    timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_11', type: 'shield', x: 8360, y: GROUND_Y,       dir: -1, hp: 18, maxHp: 18, w: 84, h: 102, state: 'guard', timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's122_12', type: 'rpg',    x: 9520, y: GROUND_Y - 140, dir: -1, hp: 10, maxHp: 10, w: 80, h: 98, state: 'aim',    timer: 1.1, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's122_13', type: 'shield', x: 9920, y: GROUND_Y,       dir: -1, hp: 18, maxHp: 18, w: 84, h: 102, state: 'guard', timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false, blocking: true }
          ],
          paraTriggers: [
            { triggerX: 1620, spawnX: 2100, count: 2, triggered: false },
            { triggerX: 3650, spawnX: 4160, count: 2, triggered: false },
            { triggerX: 7020, spawnX: 7520, count: 3, triggered: false },
            { triggerX: 9120, spawnX: 9660, count: 3, triggered: false }
          ],
          enemyProjectiles: [],
          explosions: [],
          tankBoss: null,
          heliBoss: {
            x: 11180,
            y: 205,
            baseY: 205,
            w: 300,
            h: 165,
            facingRight: false,
            rotorPhase: 0,
            hoverT: 0,
            state: 'cruise',
            phaseIdx: 0,
            timer: 2.2,
            burstLeft: 0,
            burstCd: 0,
            vx: -120,
            flash: 0,
            halfHpAnnounced: false,
            dead: false,
            smokeCd: 0
          }
        }
      };

      platforms = [
        { x: 420,   y: GROUND_Y - 130, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 880,   y: GROUND_Y - 215, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 1380,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2180,  y: GROUND_Y - 105, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2400,  y: GROUND_Y - 175, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2860,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 3360,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 3940,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5260,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5600,  y: GROUND_Y - 105, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5810,  y: GROUND_Y - 175, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 6760,  y: GROUND_Y - 220, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 7440,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 7980,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8700,  y: GROUND_Y - 110, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8920,  y: GROUND_Y - 180, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 9420,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 9940,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 10520, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 10860, y: GROUND_Y - 210, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 11180, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true }
      ];

      blocks = [];
      const addBlk122 = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk122(660,   GROUND_Y - 235, 'qblock');
      addBlk122(3120,  GROUND_Y - 245, 'qblock');
      addBlk122(4920,  GROUND_Y - 235, 'qblock');
      addBlk122(7560,  GROUND_Y - 245, 'qblock');
      addBlk122(10240, GROUND_Y - 245, 'qblock');

      checkpoints = [
        { x: 4620,  y: GROUND_Y, activated: false, label: '12-2 鐵橋中段・裝甲車補給站' },
        { x: 10380, y: GROUND_Y, activated: false, label: '12-2 武裝直升機決戰前線' }
      ];
      activeCheckpoint = null;

      coins = [];
      const addCoinArc122 = (startX, count, step, baseY, arcH = 26) => {
        for (let i = 0; i < count; i++) {
          const t = count > 1 ? i / (count - 1) : 0.5;
          coins.push({
            x: startX + i * step,
            y: baseY - Math.sin(t * Math.PI) * arcH,
            r: 14, collected: false, phase: i * 0.45
          });
        }
      };
      addCoinArc122(460,  4, 48, GROUND_Y - 175, 22);
      addCoinArc122(2220, 5, 58, GROUND_Y - 220, 40);
      addCoinArc122(5620, 5, 58, GROUND_Y - 220, 40);
      addCoinArc122(8720, 5, 58, GROUND_Y - 225, 42);

      enemies = [];
      const bDef = ENEMY_DEFS.w12_2boss || ENEMY_DEFS.w12_1boss;
      bossRef = {
        id: 'boss122_' + Math.random().toString(36).slice(2),
        typeKey: 'w12_2boss', def: bDef,
        x: 11180, y: 205,
        vx: 0, vy: 0,
        w: 300, h: 165,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 205,
        isContraWallBoss: true,
        isContraRiverHeli: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      if (typeof window.VipLiveCam === 'function') {
        const vipImg = (window._w12Assets && window._w12Assets.vipStand) ? window._w12Assets.vipStand : null;
        window.vipCam = new window.VipLiveCam(vipImg);
      }

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    // =========================================================================
    // 📖 第 47 關（12-3）：遺跡核心 — 國語課本大魔王【破封印・合書芯】最終決戰
    // =========================================================================
    function buildLevelStage12_3() {
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(47);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      pipes = [];
      stairs = [];

      // 4 處遺跡核心符文深溝（搭配青銅升降石台橫越！）
      pits = [
        { x1: 1860, x2: 2340 },
        { x1: 4540, x2: 5000 },
        { x1: 7280, x2: 7780 },
        { x1: 9360, x2: 9780 }
      ];

      // 青銅升降石台（跨越遺跡深溝與高空墨漬防線）
      movingPlatforms = [
        { x: 1960, y: GROUND_Y - 75,  baseX: 1960, baseY: GROUND_Y - 75,  w: 150, h: 26, axis: 'y', range: 72,  speed: 1.85, phase: 0.2, dx: 0, dy: 0, ruinBronzeLift: true },
        { x: 2150, y: GROUND_Y - 125, baseX: 2150, baseY: GROUND_Y - 125, w: 144, h: 26, axis: 'y', range: 68,  speed: 2.05, phase: 2.2, dx: 0, dy: 0, ruinBronzeLift: true },
        { x: 4680, y: GROUND_Y - 95,  baseX: 4720, baseY: GROUND_Y - 95,  w: 162, h: 26, axis: 'x', range: 135, speed: 1.65, phase: 0.0, dx: 0, dy: 0, ruinBronzeLift: true },
        { x: 7380, y: GROUND_Y - 78,  baseX: 7380, baseY: GROUND_Y - 78,  w: 150, h: 26, axis: 'y', range: 82,  speed: 1.95, phase: 0.5, dx: 0, dy: 0, ruinBronzeLift: true },
        { x: 7590, y: GROUND_Y - 135, baseX: 7590, baseY: GROUND_Y - 135, w: 148, h: 26, axis: 'y', range: 78,  speed: 2.15, phase: 2.7, dx: 0, dy: 0, ruinBronzeLift: true },
        { x: 9490, y: GROUND_Y - 102, baseX: 9510, baseY: GROUND_Y - 102, w: 160, h: 26, axis: 'x', range: 118, speed: 1.80, phase: 1.1, dx: 0, dy: 0, ruinBronzeLift: true }
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [],
        pickups: [],
        turrets: [],
        bridges: [],
        flameNozzles: [],
        laserGates: [],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        snowTank: null,
        ufoBoss: null,
        miniUfos: [],
        flameMechaBoss: null,
        minecarts: [],
        mechClaws: [],
        spikeGates: [],
        hangarGateBoss: null,
        hivePods: [],
        hiveSpawns: [],
        acidVents: [],
        alienEyes: [],
        hiveHeartBoss: null,
        stage12: {
          active: true,
          stageType: '12_3',
          grenades: 12,
          playerGrenades: [],
          bossTriggered: false,
          bossBarrelCd: 9.0,
          barrels: [
            { id: 'b123_1',  x: 1020,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_2',  x: 2760,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_3',  x: 3820,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_4',  x: 5620,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_5',  x: 6680,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_6',  x: 8420,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_7',  x: 10020, y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b123_8',  x: 10680, y: GROUND_Y, w: 88, h: 114, hp: 4, maxHp: 4, exploded: false, flash: 0 },
            { id: 'b123_9',  x: 11060, y: GROUND_Y, w: 88, h: 114, hp: 4, maxHp: 4, exploded: false, flash: 0 }
          ],
          crates: [
            { id: 'c123_1', x: 540,   y: GROUND_Y - 135, w: 76, h: 76, hp: 3, broken: false, reward: 'S',    flash: 0 },
            { id: 'c123_2', x: 1460,  y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'BOMB', flash: 0 },
            { id: 'c123_3', x: 3180,  y: GROUND_Y - 145, w: 76, h: 76, hp: 3, broken: false, reward: 'L',    flash: 0 },
            { id: 'c123_4', x: 5280,  y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'HEAL', flash: 0 },
            { id: 'c123_5', x: 6420,  y: GROUND_Y - 210, w: 76, h: 76, hp: 3, broken: false, reward: 'F',    flash: 0 },
            { id: 'c123_6', x: 8160,  y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'BOMB', flash: 0 },
            { id: 'c123_7', x: 9920,  y: GROUND_Y - 140, w: 76, h: 76, hp: 3, broken: false, reward: 'S',    flash: 0 },
            { id: 'c123_8', x: 10540, y: GROUND_Y - 135, w: 76, h: 76, hp: 4, broken: false, reward: 'HEAL', flash: 0 }
          ],
          sandbags: [],
          bunkers: [],
          hostages: [],
          vehicle: null,
          jeepBoss: null,
          pickups: [],
          inkPuddles: [],
          typoTablets: [],
          sealVictory: null,
          soldiers: [
            // 前段：暴走習作頁＋硯台墨砲兵＋既有偵察／盾牌兵混編
            { id: 's123_1',  type: 'runaway_page', x: 960,  y: GROUND_Y - 185, baseY: GROUND_Y - 185, dir: -1, hp: 7,  maxHp: 7,  w: 88, h: 92,  state: 'hover', timer: 1.1, frame: 0, animT: 0, flash: 0, dead: false, vx: 0, vy: 0 },
            { id: 's123_2',  type: 'ink_cannon',   x: 1320, y: GROUND_Y,       dir: -1, hp: 11, maxHp: 11, w: 96, h: 108, state: 'aim',   timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's123_3',  type: 'scout',        x: 1620, y: GROUND_Y,       dir: -1, hp: 7,  maxHp: 7,  w: 76, h: 96,  state: 'patrol', timer: 0.9, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's123_4',  type: 'runaway_page', x: 2560, y: GROUND_Y - 195, baseY: GROUND_Y - 195, dir: -1, hp: 8,  maxHp: 8,  w: 88, h: 92,  state: 'hover', timer: 1.0, frame: 0, animT: 0, flash: 0, dead: false, vx: 0, vy: 0 },
            { id: 's123_5',  type: 'stamp_heavy',  x: 2980, y: GROUND_Y,       dir: -1, hp: 20, maxHp: 20, w: 112, h: 124, state: 'march', timer: 1.5, frame: 0, animT: 0, flash: 0, dead: false, vy: 0 },
            { id: 's123_6',  type: 'ink_cannon',   x: 3440, y: GROUND_Y - 145, dir: -1, hp: 12, maxHp: 12, w: 96, h: 108, state: 'aim',   timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's123_7',  type: 'shield',       x: 3960, y: GROUND_Y,       dir: -1, hp: 16, maxHp: 16, w: 84, h: 102, state: 'guard', timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's123_8',  type: 'runaway_page', x: 4320, y: GROUND_Y - 210, baseY: GROUND_Y - 210, dir: -1, hp: 8,  maxHp: 8,  w: 88, h: 92,  state: 'hover', timer: 0.9, frame: 0, animT: 0, flash: 0, dead: false, vx: 0, vy: 0 },
            // 中段：墨漬防線＋硃砂印章重裝兵＋火箭筒兵高台火力
            { id: 's123_9',  type: 'ink_cannon',   x: 5480, y: GROUND_Y,       dir: -1, hp: 13, maxHp: 13, w: 96, h: 108, state: 'aim',   timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's123_10', type: 'stamp_heavy',  x: 5940, y: GROUND_Y,       dir: -1, hp: 22, maxHp: 22, w: 112, h: 124, state: 'march', timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, vy: 0 },
            { id: 's123_11', type: 'runaway_page', x: 6320, y: GROUND_Y - 190, baseY: GROUND_Y - 190, dir: -1, hp: 9,  maxHp: 9,  w: 88, h: 92,  state: 'hover', timer: 1.0, frame: 0, animT: 0, flash: 0, dead: false, vx: 0, vy: 0 },
            { id: 's123_12', type: 'rpg',          x: 6840, y: GROUND_Y - 140, dir: -1, hp: 10, maxHp: 10, w: 80, h: 98,  state: 'aim',   timer: 1.25, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's123_13', type: 'ink_cannon',   x: 7080, y: GROUND_Y,       dir: -1, hp: 13, maxHp: 13, w: 96, h: 108, state: 'aim',   timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false },
            // 後段：雙重印章重裝兵＋暴走習作頁突擊
            { id: 's123_14', type: 'runaway_page', x: 8020, y: GROUND_Y - 200, baseY: GROUND_Y - 200, dir: -1, hp: 9,  maxHp: 9,  w: 88, h: 92,  state: 'hover', timer: 0.9, frame: 0, animT: 0, flash: 0, dead: false, vx: 0, vy: 0 },
            { id: 's123_15', type: 'stamp_heavy',  x: 8560, y: GROUND_Y,       dir: -1, hp: 24, maxHp: 24, w: 112, h: 124, state: 'march', timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false, vy: 0 },
            { id: 's123_16', type: 'ink_cannon',   x: 8960, y: GROUND_Y - 140, dir: -1, hp: 14, maxHp: 14, w: 96, h: 108, state: 'aim',   timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's123_17', type: 'shield',       x: 9160, y: GROUND_Y,       dir: -1, hp: 18, maxHp: 18, w: 84, h: 102, state: 'guard', timer: 1.25, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's123_18', type: 'stamp_heavy',  x: 10080, y: GROUND_Y,      dir: -1, hp: 24, maxHp: 24, w: 112, h: 124, state: 'march', timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false, vy: 0 }
          ],
          paraTriggers: [
            { triggerX: 3560, spawnX: 4060, count: 2, triggered: false },
            { triggerX: 8220, spawnX: 8740, count: 2, triggered: false }
          ],
          enemyProjectiles: [],
          explosions: [],
          tankBoss: null,
          heliBoss: null,
          bookBoss: {
            x: 11210,
            y: GROUND_Y - 165,
            baseX: 11210,
            baseY: GROUND_Y - 165,
            w: 310,
            h: 250,
            facingRight: false,
            hoverT: 0,
            frame: 0,
            state: 'sealed',      // 'sealed' | 'telegraph' | 'exposed' | 'transition'
            sealLayer: 1,         // 1 -> 2 -> 3（三層破封印・合書芯）
            shieldOpen: false,
            breakTimer: 0,
            atkIdx: 0,
            timer: 2.0,
            activePart: null,     // { kind: 'brush'|'stamp', x, y, r, hp, maxHp, timer, maxTimer, flash }
            phase2Done: false,
            phase3Done: false,
            flash: 0,
            dead: false
          }
        }
      };

      platforms = [
        { x: 420,   y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 900,   y: GROUND_Y - 215, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 1440,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2540,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 3080,  y: GROUND_Y - 145, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 3680,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 4160,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5360,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5900,  y: GROUND_Y - 215, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 6360,  y: GROUND_Y - 210, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 6760,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8060,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8520,  y: GROUND_Y - 215, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8880,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 9880,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        // Boss 決戰區專屬三座【書籤跳台】（躲避硃砂震波＆墨漬，高空射擊錯別字石牌！）
        { x: 10480, y: GROUND_Y - 135, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, bookmarkPlat: true },
        { x: 10810, y: GROUND_Y - 222, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, bookmarkPlat: true },
        { x: 11120, y: GROUND_Y - 135, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, bookmarkPlat: true }
      ];

      blocks = [];
      const addBlk123 = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk123(680,   GROUND_Y - 235, 'qblock');
      addBlk123(3260,  GROUND_Y - 245, 'qblock');
      addBlk123(5560,  GROUND_Y - 240, 'qblock');
      addBlk123(8240,  GROUND_Y - 245, 'qblock');
      addBlk123(10220, GROUND_Y - 240, 'qblock');

      checkpoints = [
        { x: 5120,  y: GROUND_Y, activated: false, label: '12-3 遺跡核心中段・墨漬防線' },
        { x: 10380, y: GROUND_Y, activated: false, label: '12-3 國語課本大魔王決戰祭壇' }
      ];
      activeCheckpoint = null;

      coins = [];
      const addCoinArc123 = (startX, count, step, baseY, arcH = 28) => {
        for (let i = 0; i < count; i++) {
          const t = count > 1 ? i / (count - 1) : 0.5;
          coins.push({
            x: startX + i * step,
            y: baseY - Math.sin(t * Math.PI) * arcH,
            r: 14, collected: false, phase: i * 0.45
          });
        }
      };
      addCoinArc123(480,  4, 48, GROUND_Y - 180, 22);
      addCoinArc123(1960, 5, 62, GROUND_Y - 220, 38);
      addCoinArc123(4640, 5, 60, GROUND_Y - 215, 36);
      addCoinArc123(7420, 5, 62, GROUND_Y - 225, 42);
      addCoinArc123(9460, 4, 62, GROUND_Y - 210, 36);

      enemies = [];
      const bDef = ENEMY_DEFS.w12_3boss || ENEMY_DEFS.w12_2boss;
      bossRef = {
        id: 'boss123_' + Math.random().toString(36).slice(2),
        typeKey: 'w12_3boss', def: bDef,
        x: 11210, y: GROUND_Y - 165,
        vx: 0, vy: 0,
        w: 310, h: 250,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y - 165,
        isContraWallBoss: true,
        isContraMandarinBook: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      if (typeof window.VipLiveCam === 'function') {
        const vipImg = (window._w12Assets && window._w12Assets.vipStand) ? window._w12Assets.vipStand : null;
        window.vipCam = new window.VipLiveCam(vipImg);
      }

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6N: 第 14 關「經典 World 4-2（地下黑甲秘道＋時空傳送門戰神）」
       ================================================================ */
    function activateNextW42Jam(excludeIdx = -1) {
      if (!w4_2JamBlocks.length) return;
      const choices = w4_2JamBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w4_2JamBlocks.forEach((b, i) => {
        b.jamActive = (i === nextIdx);
        b.used = !b.jamActive;
      });
    }

    function triggerW42WarpJam(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7920);
      const by = blk ? blk.y : 290;
      w4_2ArmorBreakTimer = 5.0;
      w4_2WarnTimer = 0;
      w4_2WarpTimer = 5.2;
      score += 450;
      if (actor) actor.energy = Math.min(100, actor.energy + 15);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by - 14, '#c084fc', 28, true);
      shockwaves.push({ x: bx, y: by, r: 20, maxR: 320, alpha: 1, color: '#a855f7' });

      // 全場防炎黑甲蟲震翻成可踢的黑甲龜殼！
      for (const m of enemies) {
        if (!m.dead && !m.dying && m.def.buzzy && m.x >= BOSS_ARENA_MIN_X - 60) {
          m.shellState = 'idle';
          m.vx = 0;
          spawnParticles(m.x, m.y - 20, '#38bdf8', 12, true);
          addFloatText(m.x, m.y - 36, '🐢 震翻成殼！快踢他！', '#7dd3fc');
        }
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.inWarpPipe = false;
        bossRef.stunTimer = 3.2;
        bossRef.vy = -440;
        spawnParticles(bossRef.x, bossRef.y - 70, '#fde047', 34, true);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 70, r: 24, maxR: 300, alpha: 1, color: '#fde047' });
        damageEnemy(bossRef, 6, '🌀 時空反噬・防炎破甲 -6！', actor);
        if (!bossRef.dead && !bossRef.dying) {
          showToast('🌀 干擾成功！傳送門反噬震飛魔鬼教頭 -6，防炎黑甲碎裂 5 秒！快趁機連踩或火球連發！', 3600);
        }
      }
      activateNextW42Jam(blk ? blk.jamIdx : -1);
    }

    function buildLevelStage4_2() {
      inUnderwaterSection = false;
      w2_2Corals = [];
      inUndergroundSection = true;
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w4_2WarpTimer = 3.2;
      w4_2WarnTimer = 0;
      w4_2TargetPipeIdx = 1;
      w4_2ArmorBreakTimer = 0;

      // 1. 還原影片 World 4-2 經典地下深淵：
      //    00:09~00:13 開場三連窄跳坑 → 00:36 第一循環電梯深淵 → 01:58 雙循環電梯深淵 → 02:27 出口前深淵
      pits = [
        { x1: 580,  x2: 690 },
        { x1: 810,  x2: 920 },
        { x1: 1040, x2: 1150 },
        { x1: 2460, x2: 2740 },
        { x1: 5100, x2: 5460 },
        { x1: 6620, x2: 6760 }
      ];

      // 2. 還原影片 4-2 經典食人花綠水管群（第 3 根 x=3840 為 01:36 地下秘密金幣密室入口！）
      pipes = [
        { x: 3180, w: 76, h: 92,  secret: false, entered: false, hasPlant: true },
        { x: 3500, w: 76, h: 132, secret: false, entered: false, hasPlant: true },
        { x: 3840, w: 76, h: 98,  secret: true,  entered: false, hasPlant: true },
        { x: 4460, w: 76, h: 94,  secret: false, entered: false, hasPlant: true },
        { x: 4780, w: 76, h: 122, secret: false, entered: false, hasPlant: true },
        { x: 6500, w: 76, h: 128, secret: false, entered: false, hasPlant: true }
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.35,
        rise: 0,
        dead: false
      }));

      // 3. 地下藍磚天花板（於第一電梯與第二電梯處留缺口，還原影片 00:39~01:12 招牌屋頂 Warp Zone 捷徑！）
      ceilingBlocks = [];
      for (let cx = 240; cx < 6980; cx += BLOCK_SIZE) {
        if ((cx >= 2480 && cx <= 2780) || (cx >= 5180 && cx <= 5480)) continue;
        ceilingBlocks.push({ x: cx, y: 84, w: BLOCK_SIZE, h: 42 });
      }
      secretRoofWarp = { x: 6780, y: 84, triggered: false };

      // 4. 地下藍磚平台（含 00:15 開場洞室高台、00:38 屋頂跳板、02:07 招牌 10 連金幣高台）
      platforms = [
        { x: 1320, y: 468, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE, underground: true },
        { x: 1620, y: 420, cols: 6, w: 6 * BLOCK_SIZE, h: BLOCK_SIZE, underground: true },
        { x: 2820, y: 316, cols: 3, w: 3 * BLOCK_SIZE, h: 32, underground: true },
        { x: 5640, y: 428, cols: 8, w: 8 * BLOCK_SIZE, h: 32, underground: true }
      ];

      // 5. 還原影片 4-2 循環垂直升降電梯 ＋ 地表競技場左右兩座戰術電梯！
      elevators = [
        { x: 2540, y: 460, w: 112, h: 20, vy: 120, minY: 135, maxY: 645, dir: -1 },
        { x: 5140, y: 200, w: 112, h: 20, vy: 118, minY: 135, maxY: 645, dir: 1 },
        { x: 5310, y: 520, w: 112, h: 20, vy: 126, minY: 135, maxY: 645, dir: -1 },
        { x: 7490, y: 460, w: 102, h: 18, vy: 115, minY: 340, maxY: 540, dir: -1 },
        { x: 8280, y: 360, w: 102, h: 18, vy: 115, minY: 340, maxY: 540, dir: 1 }
      ];

      // 6. 地表競技場「3 座時空傳送水管」（魔鬼教頭會穿梭於此！）
      w4_2WarpPipes = [
        { x: 7620, w: 72, h: 74, label: '左傳送門' },
        { x: 7905, w: 72, h: 74, label: '中傳送門' },
        { x: 8170, w: 72, h: 74, label: '右傳送門' }
      ];

      // 7. 地下問號磚與經典方塊配置
      const jam1 = { x: 7580, y: 212, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWarpJam: true, jamIdx: 0, jamActive: true,  used: false, broken: false, bumpY: 0 };
      const jam2 = { x: 8220, y: 212, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWarpJam: true, jamIdx: 1, jamActive: false, used: true,  broken: false, bumpY: 0 };
      w4_2JamBlocks = [jam1, jam2];

      blocks = [
        { x: 1464, y: 348, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2040, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2088, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2040, y: 268, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2088, y: 268, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2220, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2268, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 2316, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, underground: true },
        { x: 3420, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick', multiCoins: 10, used: false, broken: false, bumpY: 0, underground: true },
        { x: 5560, y: 428, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0, underground: true },
        jam1, jam2
      ];

      // 8. 地下出口橫向水管（02:32 鑽出地面迎戰時空傳送門魔鬼教頭！）
      exitPipe = { x: 7080, y: GROUND_Y - 110, w: 96, h: 110, entered: false };

      // 9. 經典藍石階梯（01:59、02:20）＋ 地表終點 8 階橙磚大階梯（02:37）
      stairs = [];
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 4900 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
          stairs.push({ x: 6180 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 10. 經典金幣配置
      coins = [];
      function addCoinRow42(x0, y, cnt, dx = 40) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow42(1380, GROUND_Y - 38, 3, 42);
      addCoinRow42(5656, 374, 10, 38);
      addCoinRow42(6200, 44, 12, 46);

      // 11. 敵人配置
      enemies = [];
      function spawnEnemy42(typeKey, x, y = GROUND_Y, customHp = null) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed, vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.55, counterPending: false
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy42('small1', 1700, 420);
      spawnEnemy42('small1', 1765, 420);
      spawnEnemy42('small1', 1830, 420);
      spawnEnemy42('small2', 3320, GROUND_Y);
      spawnEnemy42('buzzy',  3660, GROUND_Y);
      spawnEnemy42('buzzy',  4040, GROUND_Y);
      spawnEnemy42('buzzy',  4620, GROUND_Y);
      spawnEnemy42('buzzy',  5020, GROUND_Y);
      spawnEnemy42('small2', 5760, GROUND_Y);
      spawnEnemy42('small2', 5860, GROUND_Y);
      spawnEnemy42('buzzy',  6380, GROUND_Y);

      bossRef = spawnEnemy42('w4_2boss1', 7940, GROUND_Y, 36);
      bossRef.fireproofArmor = true;
      bossRef.inWarpPipe = false;

      checkpoints = [
        { x: 4180, y: GROUND_Y, activated: false, label: '4-2 水管黑甲蟲中段存檔點' },
        { x: 7420, y: GROUND_Y, activated: false, label: '4-2 時空傳送門戰神存檔點' }
      ];
      activeCheckpoint = null;

      movingPlatforms = [];
      springs = [];
      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6O: 第 15 關「經典 World 4-3（巨菇天平高空＋巨菇彈跳・迷霧孢子風暴戰）」
       ================================================================ */
    function activateNextW43Fan(excludeIdx = -1) {
      if (!w4_3FanBlocks.length) return;
      const choices = w4_3FanBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w4_3FanBlocks.forEach((b, i) => {
        b.fanActive = (i === nextIdx);
        b.used = !b.fanActive;
      });
    }

    function triggerW43WindFan(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7920);
      const by = blk ? blk.y : 220;
      w4_3GoldMushroomTimer = 5.5;
      w4_3WindFxTimer = 0.85;
      w4_3SporeTimer = 4.2;
      score += 450;
      if (actor) actor.energy = Math.min(100, actor.energy + 15);
      playSfx('ult');
      shakeTime = 0.5;
      flashAlpha = 0.7;
      spawnParticles(bx, by, '#fde047', 26, true);
      shockwaves.push({ x: bx, y: by, r: 20, maxR: 340, alpha: 1, color: '#facc15' });

      let clearedSpores = 0;
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        if (bossAttacks[i].kind === 'spore') {
          spawnParticles(bossAttacks[i].x, bossAttacks[i].y, '#c084fc', 8, true);
          bossAttacks.splice(i, 1);
          clearedSpores++;
        }
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.sporeShield = false;
        bossRef.stunTimer = 3.2;
        bossRef.vy = -420;
        spawnParticles(bossRef.x, bossRef.y - 70, '#f97316', 32, true);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 70, r: 22, maxR: 300, alpha: 1, color: '#f97316' });
        damageEnemy(bossRef, 6, clearedSpores > 0 ? '🌪️ 孢子逆風反彈 -6！' : '🌪️ 黃金強風破盾 -6！', actor);
        if (!bossRef.dead && !bossRef.dying) {
          showToast('🌪️ 向日葵超級風扇啟動！孢子逆風轟退魔王 -6 並啟動 5.5 秒【黃金超級彈跳菇】！', 3600);
        }
      }
      activateNextW43Fan(blk ? blk.fanIdx : -1);
    }

    function buildLevelStage4_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w4_3GoldMushroomTimer = 0;
      w4_3SporeTimer = 2.2;
      w4_3WindFxTimer = 0;
      w4_3FanBlocks = [];

      // 1. 起點經典紅磚小城堡（影片 00:02）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 致敬 World 4-3 全程高空萬丈深谷（僅保留起點平地 0~560 與終點競技場平地 7420+）
      pits = [
        { x1: 560, x2: 7420 }
      ];

      pipes = [];
      piranhaPlants = [];
      ceilingBlocks = [];

      // 3. 還原影片 World 4-3 招牌「橘紅圓點巨大香菇高台」動線（00:04 ~ 01:02）
      //    ＋ 競技場 3 朵「高彈性巨型香菇傘台」（踩上去直接彈飛高空！）
      platforms = [
        { x: 640,  y: 488, cols: 4, w: 4 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 880,  y: 312, cols: 4, w: 4 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 1120, y: 428, cols: 6, w: 6 * BLOCK_SIZE, h: 32, mushroomCap: true },

        { x: 1520, y: 296, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 1760, y: 452, cols: 5, w: 5 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 2040, y: 316, cols: 4, w: 4 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 2300, y: 428, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 2560, y: 388, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },

        { x: 3560, y: 472, cols: 5, w: 5 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 3820, y: 360, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 4040, y: 276, cols: 4, w: 4 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 4240, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 4440, y: 332, cols: 5, w: 5 * BLOCK_SIZE, h: 32, mushroomCap: true },

        { x: 4860, y: 468, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 5520, y: 452, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 5760, y: 412, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },

        { x: 6260, y: 444, cols: 4, w: 4 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 6480, y: 344, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 6720, y: 472, cols: 4, w: 4 * BLOCK_SIZE, h: 32, mushroomCap: true },
        { x: 6960, y: 412, cols: 3, w: 3 * BLOCK_SIZE, h: 32, mushroomCap: true },

        // 競技場（x >= 7420）：3 朵「高彈性巨型香菇傘台」（左、中、右，踩上彈飛高空頂風扇磚！）
        { x: 7530, y: 468, cols: 3, w: 3 * BLOCK_SIZE, h: 30, mushroomCap: true, bouncyMushroom: true },
        { x: 7856, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 30, mushroomCap: true, bouncyMushroom: true },
        { x: 8180, y: 468, cols: 3, w: 3 * BLOCK_SIZE, h: 30, mushroomCap: true, bouncyMushroom: true }
      ];

      // 4. 還原影片 4-3 最經典機關：「第一組天平滑輪梯（00:31）」＋「連環雙組天平滑輪梯（00:46~00:56）」！
      balanceLifts = [
        {
          x1: 2780, y1: 340, w1: 112,
          x2: 3080, y2: 430, w2: 112,
          h: 18, pulleyY: 164, minY: 215, maxY: 548,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 340, initY2: 430
        },
        {
          x1: 4720, y1: 350, w1: 112,
          x2: 5040, y2: 410, w2: 112,
          h: 18, pulleyY: 162, minY: 215, maxY: 548,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 350, initY2: 410
        },
        {
          x1: 5260, y1: 310, w1: 112,
          x2: 5580, y2: 440, w2: 112,
          h: 18, pulleyY: 162, minY: 215, maxY: 548,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 310, initY2: 440
        },
        {
          x1: 5940, y1: 370, w1: 112,
          x2: 6120, y2: 430, w2: 112,
          h: 18, pulleyY: 166, minY: 220, maxY: 548,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 370, initY2: 430
        }
      ];

      // 5. 還原影片 00:36 階梯短浮台 ＋ 01:03 終點前「上下移動浮台」！
      movingPlatforms = [
        { baseX: 3280, baseY: 436, x: 3280, y: 436, prevX: 3280, prevY: 436, dx: 0, dy: 0, w: 96, h: 16, axis: 'x', range: 46, speed: 1.45, phase: 0, classic13: true },
        { baseX: 7210, baseY: 448, x: 7210, y: 448, prevX: 7210, prevY: 448, dx: 0, dy: 0, w: 110, h: 16, axis: 'y', range: 90, speed: 1.55, phase: 0.5, classic13: true }
      ];

      // 6. 問號方塊：00:25 經典高空單顆道具問號磚 ＋ 競技場高空 3 座「🌪️ 黃金風扇答題磚」！
      const fan1 = { x: 7578, y: 204, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWindFan: true, fanIdx: 0, fanActive: false, used: true,  broken: false, bumpY: 0 };
      const fan2 = { x: 7904, y: 180, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWindFan: true, fanIdx: 1, fanActive: true,  used: false, broken: false, bumpY: 0 };
      const fan3 = { x: 8228, y: 204, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWindFan: true, fanIdx: 2, fanActive: false, used: true,  broken: false, bumpY: 0 };
      w4_3FanBlocks = [fan1, fan2, fan3];

      blocks = [
        { x: 2112, y: 174, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4520, y: 196, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        fan1, fan2, fan3
      ];

      springs = [];

      checkpoints = [
        { x: 4120, y: 276, activated: false, label: '4-3 連環天平中段存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '4-3 巨菇孢子風暴戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow43(x0, y, cnt, dx = 40) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow43(916,  264, 3);
      addCoinRow43(1240, 380, 2);
      addCoinRow43(1816, 404, 3);
      addCoinRow43(2860, 290, 2);
      addCoinRow43(3848, 312, 2);
      addCoinRow43(4076, 228, 3);
      addCoinRow43(4276, 384, 1);
      addCoinRow43(5460, 274, 2);
      addCoinRow43(6296, 396, 3);

      enemies = [];
      function spawnEnemy43(typeKey, x, y = GROUND_Y, customHp = null, verticalFloat = false) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: verticalFloat ? 0 : -def.speed,
          vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false,
          verticalFloat
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy43('small5', 1200, 428);
      spawnEnemy43('small5', 1310, 428);
      spawnEnemy43('small4', 1660, 310, null, true);
      spawnEnemy43('small5', 1880, 452);
      spawnEnemy43('small5', 3680, 472);
      spawnEnemy43('small5', 4540, 332);
      spawnEnemy43('small4', 5200, 320, null, true);
      spawnEnemy43('small5', 6800, 472);

      bossRef = spawnEnemy43('w4_3boss1', 8080, GROUND_Y, 36);
      bossRef.sporeShield = true;

      stairs = [];
      for (let s = 0; s < 6; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6P: 第 16 關「經典 World 4-4（無限迴廊迷宮城堡＋迷宮幻影・真偽符文斬斧戰）」
       ================================================================ */
    function shuffleW44Runes(excludeIdx = -1) {
      if (!w4_4RuneBlocks.length) return;
      if (w4_4IllusionLocks <= 0) {
        w4_4RuneBlocks.forEach((b) => { b.runeTrue = false; b.used = true; });
        return;
      }
      const choices = w4_4RuneBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const trueIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w4_4RuneBlocks.forEach((b, i) => {
        b.runeTrue = (i === trueIdx);
        b.used = false;
      });
    }

    function breakW44IllusionRune(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7920);
      const by = blk ? blk.y : 260;
      if (w4_4IllusionLocks > 0) w4_4IllusionLocks--;
      score += 500;
      if (actor) actor.energy = Math.min(100, actor.energy + 16);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by - 12, '#34d399', 28, true);
      shockwaves.push({ x: bx, y: by, r: 22, maxR: 350, alpha: 1, color: '#34d399' });

      // 破幻聖光：將全場魔王火球轉化成閃亮金幣雨！
      let converted = 0;
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        if (bossAttacks[i].kind === 'castleFire' || bossAttacks[i].kind === 'fire') {
          coins.push({ x: bossAttacks[i].x, y: bossAttacks[i].y, r: 16, collected: false, bob: i * 0.4 });
          spawnParticles(bossAttacks[i].x, bossAttacks[i].y, '#facc15', 10, true);
          bossAttacks.splice(i, 1);
          converted++;
        }
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.2);
        bossRef.vy = -380;
        spawnParticles(bossRef.x, bossRef.y - 75, '#34d399', 34, true);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 75, r: 24, maxR: 310, alpha: 1, color: '#fde047' });
        damageEnemy(bossRef, 7, converted > 0 ? '✨ 破幻聖光＋火球化幣 -7！' : '✨ 破幻聖光重擊 -7！', actor);
      }

      if (w4_4IllusionLocks <= 0) {
        if (castleAxe) {
          spawnParticles(castleAxe.x + 22, castleAxe.y + 24, '#fde047', 36, true);
          shockwaves.push({ x: castleAxe.x + 22, y: castleAxe.y + 24, r: 22, maxR: 260, alpha: 1, color: '#34d399' });
        }
        addFloatText(bx, by - 28, '🔓 迷宮幻影全數破除！真・金色斬斧現身，快去斬斷鎖鏈！', '#fde047');
        showToast('🔓 太神啦！假斧頭幻影徹底碎裂！快衝向右側斬斷【真・金色斬斧】讓魔鬼教頭墜入熔岩！', 4000);
      } else {
        addFloatText(bx, by - 28, `✨ 破除 1 層迷宮幻影（剩 ${w4_4IllusionLocks} 層）！`, '#6ee7b7');
        showToast(`✨ 破幻聖光命中！魔王受創 -7 並暈眩 3.2 秒，再破解 ${w4_4IllusionLocks} 座翠綠真符文磚即可現出真斧頭！`, 3600);
      }
      shuffleW44Runes(blk ? blk.runeIdx : -1);
    }

    function buildLevelStage4_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      castlePreFireTimer = 1.7;
      w4_4IllusionLocks = 2;
      w4_4SwapTimer = 7.0;
      w4_4Maze1Loops = 0;
      w4_4Maze2Loops = 0;
      w4_4RuneBlocks = [];

      // 1. 還原影片 World 4-4 經典熔岩深淵：
      //    00:03 開場雙熔岩坑 → 00:34 熔岩階梯攀爬雙坑 → 01:20 最終魔王熔岩吊橋！
      pits = [
        { x1: 420,  x2: 560 },
        { x1: 680,  x2: 820 },
        { x1: 2860, x2: 3020 },
        { x1: 3140, x2: 3340 },
        { x1: 7520, x2: 8340 }
      ];

      // 2. 還原影片 00:09 第一迷宮下層的經典「銀白食人花水管」！
      pipes = [
        { x: 1620, w: 76, h: 106, secret: false, entered: false, hasPlant: true, silverPipe: true }
      ];
      piranhaPlants = pipes.map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.3,
        rise: 0,
        dead: false
      }));

      // 3. 城堡灰石天花板
      ceilingBlocks = [];
      for (let cx = 0; cx < 9640; cx += BLOCK_SIZE) {
        let ceilRows = 2;
        if (cx >= 6380 && cx <= 7400) ceilRows = 3;
        for (let r = 0; r < ceilRows; r++) {
          ceilingBlocks.push({ x: cx, y: r * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      // 4. 還原影片 4-4 經典灰石階梯與 U 型安全凹槽：
      //    00:03 開場階梯、00:22 迷宮 1 起跳台階、00:34 熔岩攀爬階梯、01:20 魔王吊橋前 U 型安全凹槽！
      stairs = [
        // 00:03 開場 3 階下樓梯
        { x: 40,   y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 184,  y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        // 00:06 第一迷宮入口起跳階梯（方便跳上上層「Right Way」！）
        { x: 900,  y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        { x: 996,  y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        // 00:34 熔岩攀爬雙坑石柱與上岸高台
        { x: 3020, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 3340, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        // 01:20 魔王熔岩吊橋前經典 U 型躲火凹槽！
        { x: 7100, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 7360, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true }
      ];

      // 5. 還原影片 4-4 招牌迷宮多層石橋結構：
      //    - 第一迷宮（00:07~00:32）：上層「Right Way」長廊（橫跨銀水管與雙火棒上方）
      //    - 熔岩攀爬浮石（00:35）
      //    - 第二迷宮（00:38~01:18）：經典「上・中・下」三層火棒迴廊（僅最下層為 Right Way！）
      //    - 最終競技場：上方雙座迷宮符文石台（左、右，搭配移動踏板切換！）
      platforms = [
        // 第一迷宮上層石道（Right Way！橫跨 1140 ~ 2560）
        { x: 1140, y: 344, cols: 8,  w: 8 * BLOCK_SIZE,  h: 30, castlePlatform: true },
        { x: 1580, y: 344, cols: 20, w: 20 * BLOCK_SIZE, h: 30, castlePlatform: true },

        // 00:35 熔岩攀爬區浮空跳石
        { x: 2880, y: 452, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, castlePlatform: true },
        { x: 3120, y: 376, cols: 3,  w: 3 * BLOCK_SIZE,  h: 26, castlePlatform: true },

        // 第二迷宮三層火棒迴廊（3820 ~ 6040）：上層 y=264、中層 y=424（走這兩層會觸發無限迴廊！）、最下層 GROUND_Y 為正解！
        { x: 3820, y: 424, cols: 46, w: 46 * BLOCK_SIZE, h: 26, castlePlatform: true },
        { x: 3820, y: 264, cols: 46, w: 46 * BLOCK_SIZE, h: 26, castlePlatform: true },

        // 競技場迷宮雙石台（讓玩家跳上去搶頂 3 座真假迷宮符文磚！）
        { x: 7580, y: 432, cols: 3,  w: 3 * BLOCK_SIZE,  h: 26, castlePlatform: true },
        { x: 8100, y: 432, cols: 3,  w: 3 * BLOCK_SIZE,  h: 26, castlePlatform: true }
      ];

      // 6. 競技場中央橫向移動踏板（銜接左右迷宮石台與中央符文磚）
      movingPlatforms = [
        { baseX: 7870, baseY: 420, x: 7870, y: 420, prevX: 7870, prevY: 420, dx: 0, dy: 0, w: 108, h: 18, axis: 'x', range: 84, speed: 1.55, phase: 0, classic13: true }
      ];

      // 7. 問號方塊：中段補給磚 ＋ 競技場高空 3 座「🔮 迷宮真假符文答題磚」！
      const r1 = { x: 7628, y: 288, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossMazeRune: true, runeIdx: 0, runeTrue: false, used: false, broken: false, bumpY: 0 };
      const r2 = { x: 7904, y: 274, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossMazeRune: true, runeIdx: 1, runeTrue: true,  used: false, broken: false, bumpY: 0 };
      const r3 = { x: 8148, y: 288, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossMazeRune: true, runeIdx: 2, runeTrue: false, used: false, broken: false, bumpY: 0 };
      w4_4RuneBlocks = [r1, r2, r3];

      blocks = [
        { x: 1820, y: 214, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3560, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 6560, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        r1, r2, r3
      ];

      // 8. 還原影片 4-4 經典旋轉火棒：
      //    - 第一迷宮（00:15~00:30）：2 座交錯旋轉火棒
      //    - 第二迷宮（00:42~01:16）：三層迴廊交錯旋轉火棒
      //    - 最終熔岩吊橋正中央（01:20~01:25）：影片最經典的「熔岩橋中央旋轉火棒」（會隨魔王空間錯亂逆向旋轉！）
      fireBars = [
        // 第一迷宮雙火棒（上下層皆會掃到）
        { cx: 2040, cy: 360, count: 6, spacing: 24, angle: 0.4, speed: 1.55,  mounted: 'floor' },
        { cx: 2320, cy: 360, count: 6, spacing: 24, angle: 2.6, speed: -1.6,  mounted: 'floor' },

        // 第二迷宮三層交錯火棒
        { cx: 4320, cy: 438, count: 5, spacing: 23, angle: 0.6, speed: 1.55,  mounted: 'floor' },
        { cx: 4760, cy: 278, count: 5, spacing: 23, angle: 2.1, speed: -1.6,  mounted: 'floor' },
        { cx: 5180, cy: 438, count: 5, spacing: 23, angle: 3.5, speed: 1.65,  mounted: 'floor' },
        { cx: 5620, cy: GROUND_Y - 24, count: 5, spacing: 23, angle: 1.2, speed: -1.55, mounted: 'floor' },

        // 01:20 招牌「熔岩吊橋中央旋轉火棒」
        { cx: 7860, cy: GROUND_Y - 12, count: 5, spacing: 24, angle: 0.8, speed: 1.5, mounted: 'floor', bridgeBar44: true }
      ];

      // 9. 經典 Podoboo 垂直跳躍熔岩火球（開場熔岩、攀爬熔岩、01:21 吊橋右側跳躍火球！）
      lavaJumpers = [
        { x: 490,  y: VIEW_H + 30, vy: 0, wait: 0.6, launchVy: -920, active: false },
        { x: 3240, y: VIEW_H + 30, vy: 0, wait: 1.2, launchVy: -940, active: false },
        { x: 8080, y: VIEW_H + 30, vy: 0, wait: 1.0, launchVy: -950, active: false, arenaOnly: true }
      ];

      // 10. 最終熔岩吊橋與「幻影結界金色斬斧」
      castleBridge = {
        x: 7520, y: GROUND_Y, w: 780, h: 26,
        segments: 13, collapsing: false, collapsedCount: 0, collapseTimer: 0, intact: true
      };
      castleAxe = {
        x: 8308, y: GROUND_Y - 58, w: 44, h: 52, triggered: false
      };

      springs = [
        { x: 7540, y: GROUND_Y, w: 50, h: 34, compress: 0 }
      ];

      checkpoints = [
        { x: 3440, y: GROUND_Y, activated: false, label: '4-4 三層火棒迷宮中段存檔點' },
        { x: 7260, y: GROUND_Y, activated: false, label: '4-4 迷宮幻影斬斧戰存檔點' }
      ];
      activeCheckpoint = null;

      // 11. 路線引導金幣（放在正確路線上，給細心觀察的小朋友小小暗號！）
      coins = [];
      function addCoinRow44(x0, y, cnt, dx = 42) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow44(1220, 296, 3); // 第一迷宮上層引導金幣
      addCoinRow44(4100, GROUND_Y - 46, 3); // 第二迷宮最下層引導金幣
      addCoinRow44(5380, GROUND_Y - 46, 3);
      addCoinRow44(6740, GROUND_Y - 46, 4);

      // 12. 終極頭目：40 血「4-4 迷宮幻術師・魔鬼教頭」
      enemies = [];
      const bDef = ENEMY_DEFS.w4_4boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w4_4boss1', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.4, dodgeCooldown: 0, attackCooldown: 1.35, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6Q: 第 17 關「經典 World 5-1（砲彈雪原＋砲彈刺客初登場＋雷達反彈飛彈戰）」
       ================================================================ */
    function activateNextW51Radar(excludeIdx = -1) {
      if (!w5_1RadarBlocks.length) return;
      const choices = w5_1RadarBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w5_1RadarBlocks.forEach((b, i) => {
        b.radarActive = (i === nextIdx);
        b.used = !b.radarActive;
      });
    }

    function triggerW51RadarCounter(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7920);
      const by = blk ? blk.y : 310;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('radarCounter', { x: Math.round(bx), y: Math.round(by) });
      }
      w5_1ArmorBreakTimer = 4.5;
      w5_1RadarFxTimer = 1.6;
      score += 480;
      if (actor) actor.energy = Math.min(100, actor.energy + 16);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#38bdf8', 28, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 460, alpha: 1, color: '#38bdf8' });

      // 將場上所有飛行中的黑鐵砲彈刺客 180° 反轉變身為「🌻 黃金向日葵追蹤飛彈」！
      let reversedCnt = 0;
      for (const bb of bulletBills) {
        if (!bb.dead && !bb.reversed) {
          bb.reversed = true;
          bb.homing = true;
          bb.speed = 620;
          bb.life = 4.2;
          bb.owner = actor;
          reversedCnt++;
          spawnParticles(bb.x, bb.y, '#fde047', 12, true);
        }
      }
      // 不足 3 枚自動從雷達磚補射黃金追蹤飛彈，保證超爽齊射反擊！
      while (reversedCnt < 3) {
        bulletBills.push({
          x: bx + (reversedCnt - 1) * 56,
          y: by - 26 - (reversedCnt % 2) * 32,
          vx: 0,
          vy: -160,
          w: 50,
          h: 34,
          reversed: true,
          homing: true,
          speed: 620,
          animTime: Math.random() * 4,
          life: 4.2,
          dead: false,
          owner: actor
        });
        reversedCnt++;
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.cannonArmor = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.6);
        addFloatText(bx, by - 28, `📡 雷達反彈啟動！${reversedCnt} 枚黃金飛彈鎖定轟炸！`, '#7dd3fc');
        showToast(`📡 雷達鎖定成功！${reversedCnt} 枚向日葵追蹤飛彈倒飛轟炸魔鬼教頭並破甲 4.5 秒！`, 3400);
      }
      activateNextW51Radar(blk ? blk.radarIdx : -1);
    }

    function buildLevelStage5_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      billBlasters = [];
      bulletBills = [];
      w5_1RadarBlocks = [];
      w5_1ArmorBreakTimer = 0;
      w5_1RadarFxTimer = 0;

      // 1. 起點經典紅磚城堡／司令台（影片 00:02）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 還原 NES World 5-1 經典深淵配置
      pits = [
        { x1: 1460, x2: 1620 }, // 00:12 兩根銀白食人花水管之間的深淵
        { x1: 2980, x2: 3160 }, // 00:25 倒 L 型石塊拱橋下方深淵
        { x1: 3920, x2: 4060 }, // 00:32 第一座砲彈發射台後高牆深淵
        { x1: 5260, x2: 5460 }  // 00:41 4 格高牆與懸空銀水管之間的深淵
      ];

      // 3. 經典銀白食人花水管（含 00:45 架在石台上的懸空銀白水管秘室入口！）
      pipes = [
        { x: 1340, w: 76, h: 108, secret: false, entered: false, hasPlant: true,  silverPipe: true },
        { x: 1660, w: 76, h: 108, secret: false, entered: false, hasPlant: true,  silverPipe: true },
        { x: 5540, w: 76, h: 100, baseY: GROUND_Y - 152, secret: true, entered: false, hasPlant: true, silverPipe: true },
        { x: 5980, w: 76, h: 96,  secret: false, entered: false, hasPlant: true,  silverPipe: true },
        { x: 6420, w: 76, h: 92,  secret: false, entered: false, hasPlant: true,  silverPipe: true }
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.4,
        rise: 0,
        dead: false
      }));

      // 4. 懸空銀水管底座石台 ＋ 競技場 3 座戰術高台
      platforms = [
        { x: 5530, y: GROUND_Y - 152, cols: 2, w: 2 * BLOCK_SIZE, h: 36, brickDeck: true },
        { x: 7560, y: 448, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7856, y: 380, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8160, y: 448, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 5. 還原 NES World 5-1 經典石塊陣：倒 L 拱橋、4 格高石牆、終點斷層階梯＋懸空 2×5 石柱高塔！
      stairs = [];
      for (let h = 0; h < 4; h++) {
        stairs.push({ x: 2820, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let c = 1; c <= 4; c++) {
        stairs.push({ x: 2820 + c * BLOCK_SIZE, y: GROUND_Y - 4 * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let h = 0; h < 4; h++) {
        stairs.push({ x: 4060, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let h = 0; h < 4; h++) {
        stairs.push({ x: 4920, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let s = 0; s < 5; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8440 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let c = 0; c < 2; c++) {
        for (let h = 2; h < 7; h++) {
          stairs.push({ x: 8740 + c * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 問號磚與紅磚（含倒 L 拱橋上方無敵星磚 ＋ 競技場 3 座 📡 雷達反擊答題磚）
      const rad1 = { x: 7608, y: 312, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossRadar: true, radarIdx: 0, radarActive: false, used: true,  broken: false, bumpY: 0 };
      const rad2 = { x: 7904, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossRadar: true, radarIdx: 1, radarActive: true,  used: false, broken: false, bumpY: 0 };
      const rad3 = { x: 8208, y: 312, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossRadar: true, radarIdx: 2, radarActive: false, used: true,  broken: false, bumpY: 0 };
      w5_1RadarBlocks = [rad1, rad2, rad3];

      blocks = [
        { x: 1080, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2868, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 2916, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 2964, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5040, y: 372, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5088, y: 372, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 5136, y: 372, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 6760, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        rad1, rad2, rad3
      ];

      // 7. 5-1 招牌機關：「黑鐵砲彈發射台（Bill Blasters）」沿途 3 座 ＋ 競技場左右雙層砲台（下層常駐＋二階段上層啟動）
      billBlasters = [
        { x: 3740, y: GROUND_Y - 100, w: 60, h: 100, cd: 1.5, interval: 2.9, arena: false, dir: -1, active: true,  animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 5780, y: GROUND_Y - 100, w: 60, h: 100, cd: 1.9, interval: 2.8, arena: false, dir: -1, active: true,  animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 6700, y: GROUND_Y - 100, w: 60, h: 100, cd: 1.6, interval: 2.7, arena: false, dir: -1, active: true,  animState: 'idle', animTimer: 0, fireDir: -1 },
        // 競技場左右下層砲台（貼齊邊界，留出 x=7516..8348 寬敞走位區）
        { x: 7456, y: GROUND_Y - 104, w: 60, h: 104, cd: 1.4, interval: 2.5, arena: true, dir: 1,  tier: 'lower', active: true,  animState: 'idle', animTimer: 0, fireDir: 1 },
        { x: 8348, y: GROUND_Y - 104, w: 60, h: 104, cd: 2.2, interval: 2.5, arena: true, dir: -1, tier: 'lower', active: true,  animState: 'idle', animTimer: 0, fireDir: -1 },
        // 魔王二階段（HP <= 18）啟動的雙層疊加砲台
        { x: 7456, y: GROUND_Y - 196, w: 60, h: 92,  cd: 1.8, interval: 2.6, arena: true, dir: 1,  tier: 'upper', active: false, animState: 'idle', animTimer: 0, fireDir: 1 },
        { x: 8348, y: GROUND_Y - 196, w: 60, h: 92,  cd: 2.6, interval: 2.6, arena: true, dir: -1, tier: 'upper', active: false, animState: 'idle', animTimer: 0, fireDir: -1 }
      ];

      movingPlatforms = [];
      springs = [];

      checkpoints = [
        { x: 4320, y: GROUND_Y, activated: false, label: '5-1 砲彈高牆中段存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '5-1 砲彈司令雷達反擊戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow51(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow51(1476, 360, 3);
      addCoinRow51(2870, 344, 4);
      addCoinRow51(4560, 440, 4);
      addCoinRow51(5540, 260, 4);
      addCoinRow51(6960, 430, 4);

      enemies = [];
      function spawnEnemy51(typeKey, x, y = GROUND_Y, customHp = null) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed, vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.8, dodgeCooldown: 0, attackCooldown: 1.9, counterPending: false
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy51('small2', 460);
      spawnEnemy51('small1', 740);
      spawnEnemy51('small1', 805);
      spawnEnemy51('small1', 870);
      spawnEnemy51('small2', 1020);
      spawnEnemy51('small4', 1940, 355);
      spawnEnemy51('small1', 2220);
      spawnEnemy51('small1', 2290);
      spawnEnemy51('small2', 2480);
      spawnEnemy51('small4', 2680, 355);
      spawnEnemy51('small1', 3320);
      spawnEnemy51('small1', 3390);
      spawnEnemy51('small1', 3460);
      spawnEnemy51('small1', 4220);
      spawnEnemy51('small1', 4290);
      spawnEnemy51('small2', 4520);
      spawnEnemy51('small2', 4740);
      spawnEnemy51('small4', 6880, 345);
      spawnEnemy51('small4', 7140, 340);

      bossRef = spawnEnemy51('w5_1boss1', 8040, GROUND_Y, 36);
      bossRef.cannonArmor = true;

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6Q: 第 18 關「經典 World 5-2（彈簧鐵鎚雪原＋雙層彈簧鐵鎚扣殺戰）」
       ================================================================ */
    function activateNextW52SlamBlock(excludeIdx = -1) {
      if (!w5_2SlamBlocks.length) return;
      const choices = w5_2SlamBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w5_2SlamBlocks.forEach((b, i) => {
        b.slamActive = (i === nextIdx);
        b.used = !b.slamActive;
      });
    }

    function triggerW52SpringSlam(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 220;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('springSlam', { x: Math.round(bx), y: Math.round(by) });
      }
      w5_2SlamTimer = 6.5;
      w5_2SlamFxTimer = 1.4;
      score += 500;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#fde047', 30, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 480, alpha: 1, color: '#f59e0b' });

      // 將場上飛行的魔王鐵鎚全部震成金幣！
      let clearedHammers = 0;
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        if (ba.kind === 'hammer') {
          coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
          spawnParticles(ba.x, ba.y, '#fde047', 8);
          bossAttacks.splice(i, 1);
          clearedHammers++;
        }
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.hammerShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.4);
        damageEnemy(bossRef, 4, '⚡ 鐵鎚護盾碎裂 -4！', actor);
        addFloatText(bx, by - 26, `⚡ 彈跳扣殺啟動 6.5 秒！${clearedHammers > 0 ? `(${clearedHammers}鐵鎚變金幣)` : ''}`, '#fde047');
        showToast('⚡ 旋轉鐵鎚護盾已擊碎！快踩超級大彈簧從高空施展【💥 天降流星扣殺 -5】轟炸魔鬼教頭！', 3800);
      }
      activateNextW52SlamBlock(blk ? blk.slamIdx : -1);
    }

    function buildLevelStage5_2() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      billBlasters = [];
      bulletBills = [];
      w5_2SlamBlocks = [];
      w5_2SlamTimer = 0;
      w5_2SlamFxTimer = 0;
      w5_2BossHammerCd = 2.0;
      w5_2BossDeckTimer = 4.2;
      w2VineBlock = null;
      w2VineActive = false;

      // 1. 起點經典紅磚城堡／東勢國小司令台（影片 00:03）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 還原 NES World 5-2 經典深淵（含終點招牌「三段斷層階梯柱」間深淵！）
      pits = [
        { x1: 2560, x2: 2700 }, // 00:41 4階石梯與5格石牆之間的深淵
        { x1: 3740, x2: 3860 }, // 00:58 浮空紅磚道後方深淵
        { x1: 5060, x2: 5200 }, // 01:14 雙層鐵鎚陣與3格石柱之間深淵
        { x1: 6260, x2: 6440 }, // 01:38 高空紅龜紅磚台下方深淵
        { x1: 7060, x2: 7200 }, // 01:58 銀水管右側深淵
        { x1: 8536, x2: 8608 }, // 02:05 終點斷層階梯柱 1 與 2 之間深淵
        { x1: 8704, x2: 8776 }  // 02:08 終點斷層階梯柱 2 與 3 之間深淵
      ];

      // 3. 經典銀白食人花水管（第 1 根還原 00:28 / 02:16 秘密海底金幣密室入口！）
      pipes = [
        { x: 2040, w: 76, h: 112, secret: true,  underwaterBonus: true, entered: false, hasPlant: true, silverPipe: true },
        { x: 4380, w: 76, h: 102, secret: false, entered: false, hasPlant: true, silverPipe: true },
        { x: 6960, w: 76, h: 108, secret: false, entered: false, hasPlant: true, silverPipe: true }
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.4,
        rise: 0,
        dead: false
      }));

      // 4. 還原 5-2 招牌雙層紅磚高台 ＋ 魔王「雙層彈簧鐵鎚競技場」高台
      platforms = [
        // 00:12 大彈簧旁雙層紅磚高台
        { x: 1120, y: 440, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 1120, y: 300, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 00:50 5連問號磚右側階梯式浮空紅磚
        { x: 3420, y: 316, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 3580, y: 424, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 01:08 雙層鐵鎚兄弟交錯紅磚高台
        { x: 4620, y: 440, cols: 6, w: 6 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 4620, y: 300, cols: 6, w: 6 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 01:39 紅殼烏龜與雙飛天龜浮空紅磚
        { x: 6340, y: 448, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 6460, y: 320, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 01:54 終段銀水管上方懸空紅磚
        { x: 6940, y: 312, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 競技場雙層紅磚高台（左、右兩座，魔王會跳上高台居高臨下丟鐵鎚！）
        { x: 7540, y: 432, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8140, y: 432, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 5. 還原 World 5-2 經典石塊陣：
      //    00:05 起點 4 階石梯(頂端架高台砲彈台) → 00:26 鐵鎚金字塔 → 00:40 4階梯＋5格高牆 → 01:15 3格石柱 → 02:05 終點三段斷層階梯柱！
      stairs = [];
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 420 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      // 00:07 砲台延伸平台石塊
      stairs.push({ x: 420 + 4 * BLOCK_SIZE, y: GROUND_Y - 4 * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      stairs.push({ x: 420 + 5 * BLOCK_SIZE, y: GROUND_Y - 4 * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });

      // 00:26 4 階金字塔（左升 4 階、右降 3 階）
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 1640 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 3; s++) {
        for (let h = 0; h < 3 - s; h++) {
          stairs.push({ x: 1832 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 00:40 4 階上梯 → 深淵 → 5 格高石牆
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 2368 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let c = 0; c < 2; c++) {
        for (let h = 0; h < 5; h++) {
          stairs.push({ x: 2700 + c * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 01:15 黑甲蟲陣前的 3 格石柱
      for (let h = 0; h < 3; h++) {
        stairs.push({ x: 5200, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }

      // 02:05 經典 World 5-2 終點「三段斷層階梯柱」（2格 → 4格 → 6格 → 8格，柱間帶深淵！）
      for (let s = 0; s < 2; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8440 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 2; s++) {
        for (let h = 0; h < 3 + s; h++) {
          stairs.push({ x: 8608 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 3; s++) {
        for (let h = 0; h < 6 + Math.min(2, s); h++) {
          stairs.push({ x: 8776 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 問號方塊、00:45 經典 5 連問號磚、01:23 無敵星星磚、01:29 10連金幣磚 ＋ 競技場 3 座高空「⚡ 彈跳扣殺答題磚」
      const slm1 = { x: 7604, y: 224, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSpringSlam: true, slamIdx: 0, slamActive: false, used: true,  broken: false, bumpY: 0 };
      const slm2 = { x: 7908, y: 196, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSpringSlam: true, slamIdx: 1, slamActive: true,  used: false, broken: false, bumpY: 0 };
      const slm3 = { x: 8204, y: 224, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSpringSlam: true, slamIdx: 2, slamActive: false, used: true,  broken: false, bumpY: 0 };
      w5_2SlamBlocks = [slm1, slm2, slm3];

      blocks = [
        // 00:22 上層紅磚右側道具問號磚
        { x: 1312, y: 268, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 00:45 經典 5 連問號磚（上方有鐵鎚兄弟巡邏！）
        { x: 3040, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3088, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3136, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3184, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3232, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 01:23 雙層紅磚右側無敵星星磚（吃星星橫掃 3 隻黑甲蟲！）
        { x: 4920, y: 268, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        // 01:29 黑甲蟲陣後方 10 連金幣磚 ＋ 補血問號磚
        { x: 5820, y: 424, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick', multiCoins: 10, used: false, broken: false, bumpY: 0 },
        { x: 5868, y: 424, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 01:52 銀水管前單顆道具問號磚
        { x: 6820, y: 408, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        slm1, slm2, slm3
      ];

      // 7. 5-2 招牌黑鐵砲彈發射台：00:05 起點 4 階石梯高台砲台 ＋ 01:02 中段地面砲台！
      billBlasters = [
        { x: 608,  y: GROUND_Y - 4 * BLOCK_SIZE - 98, w: 60, h: 98,  cd: 1.4, interval: 2.8, arena: false, dir: 1,  active: true, animState: 'idle', animTimer: 0, fireDir: 1 },
        { x: 4160, y: GROUND_Y - 100,                 w: 60, h: 100, cd: 1.5, interval: 2.7, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 }
      ];

      movingPlatforms = [];

      // 8. 5-2 招牌「紅白超級大彈簧（Springboard）」：00:11 沿途雙層磚彈簧 ＋ 競技場左／中／右 3 座超級大彈簧！
      springs = [
        { x: 960,  y: GROUND_Y, w: 56, h: 44, compress: 0, boostVy: -1020, isW2Spring: true, label: '🦘 5-2 大彈簧！' },
        { x: 7530, y: GROUND_Y, w: 56, h: 44, compress: 0, boostVy: -1040, isW2Spring: true, label: '⚡ 扣殺彈跳！' },
        { x: 7904, y: GROUND_Y, w: 56, h: 44, compress: 0, boostVy: -1080, isW2Spring: true, label: '⚡ 衝向閃電磚！' },
        { x: 8276, y: GROUND_Y, w: 56, h: 44, compress: 0, boostVy: -1040, isW2Spring: true, label: '⚡ 扣殺彈跳！' }
      ];

      checkpoints = [
        { x: 3920, y: GROUND_Y, activated: false, label: '5-2 雙層鐵鎚陣中段存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '5-2 彈簧鐵鎚扣殺戰存檔點' }
      ];
      activeCheckpoint = null;

      // 9. 還原影片 5-2 經典金幣分佈
      coins = [];
      function addCoinRow52(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow52(760,  260, 3); // 00:08 砲台上方高空 3 金幣
      addCoinRow52(1140, 392, 3); // 00:13 下層紅磚 3 金幣
      addCoinRow52(3440, 268, 2); // 00:50 浮空紅磚 2 金幣
      addCoinRow52(3590, 536, 2); // 00:54 地面 2 金幣
      addCoinRow52(6955, 264, 2); // 01:54 銀水管上空紅磚 2 金幣

      // 10. 還原影片 5-2 經典敵人陣容（綠龜、飛天龜、3處鐵鎚兄弟、蘑菇怪、3隻防炎黑甲蟲、紅殼烏龜！）
      enemies = [];
      function spawnEnemy52(typeKey, x, y = GROUND_Y, customHp = null) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed, vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.6, dodgeCooldown: 0, attackCooldown: 1.7, counterPending: false,
          hammerCd: 1.5 + Math.random() * 0.8,
          hopCd: 2.0 + Math.random() * 1.0
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy52('small2', 820);
      spawnEnemy52('small4', 1420, 370);
      spawnEnemy52('hammerBro', 1784, GROUND_Y - 4 * BLOCK_SIZE); // 00:26 金字塔頂鐵鎚兄弟
      spawnEnemy52('small1', 2220);
      spawnEnemy52('small1', 2290);
      spawnEnemy52('hammerBro', 3136, 400); // 00:46 5連問號磚鐵鎚兄弟
      spawnEnemy52('small4', 4040, 355);
      // 01:08 雙層紅磚「雙鐵鎚兄弟」
      spawnEnemy52('hammerBro', 4740, 440);
      spawnEnemy52('hammerBro', 4880, 300);
      // 01:16 3 隻「防炎黑甲蟲（Buzzy Beetles）」巡邏陣！
      spawnEnemy52('buzzy', 5360);
      spawnEnemy52('buzzy', 5440);
      spawnEnemy52('buzzy', 5520);
      // 01:40 高空紅殼烏龜 ＋ 雙飛天龜
      spawnEnemy52('small5', 6540, 320);
      spawnEnemy52('small4', 6560, 380);
      spawnEnemy52('small4', 6700, 360);
      spawnEnemy52('small4', 7260, 350);

      // 5-2 終極頭目：38 血「5-2 鐵鎚彈跳王・魔鬼教頭」（自帶旋轉鐵鎚護盾，需踩超級大彈簧頂高空閃電磚破盾並施展天降扣殺！）
      bossRef = spawnEnemy52('w5_2boss1', 8040, GROUND_Y, 38);
      bossRef.hammerShield = true;

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6R: 第 19 關「經典 World 5-3（砲彈樹頂高空＋空戰氣流接力空襲戰）」
       ================================================================ */
    function activateNextW53Beacon(excludeIdx = -1) {
      if (!w5_3BeaconBlocks.length) return;
      const choices = w5_3BeaconBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w5_3BeaconBlocks.forEach((b, i) => {
        b.beaconActive = (i === nextIdx);
        b.used = !b.beaconActive;
      });
    }

    function triggerW53SkyBeacon(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 250;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('skyBeacon', { x: Math.round(bx), y: Math.round(by) });
      }
      w5_3WindBreakTimer = 6.0;
      w5_3BeaconFxTimer = 1.5;
      score += 520;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#38bdf8', 30, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 480, alpha: 1, color: '#38bdf8' });

      // 發射 3 枚「向日葵空對空追蹤飛彈」直接鎖定轟炸空襲總司令！
      for (let k = -1; k <= 1; k++) {
        bulletBills.push({
          x: bx + k * 54,
          y: by - 28 - Math.abs(k) * 20,
          vx: k * 140,
          vy: -220,
          w: 50,
          h: 34,
          reversed: true,
          homing: true,
          speed: 650,
          animTime: Math.random() * 4,
          life: 4.2,
          dead: false,
          owner: actor
        });
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.windBarrier = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.5);
        bossRef.vy = 220;
        damageEnemy(bossRef, 5, '✈️ 空襲信標鎖定 -5！', actor);
        addFloatText(bx, by - 28, '✈️ 破除暴風護盾 6 秒！空中踩砲彈自動反彈轟炸魔王！', '#7dd3fc');
        showToast('✈️ 暴風氣流護盾擊碎！6 秒內踩爆任何黑鐵砲彈都會反彈轟炸魔王 (-3血)！', 3800);
      }
      activateNextW53Beacon(blk ? blk.beaconIdx : -1);
    }

    function buildLevelStage5_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      billBlasters = [];
      bulletBills = [];
      w5_3SkyBillTimer = 1.6;
      w5_3BeaconBlocks = [];
      w5_3WindBreakTimer = 0;
      w5_3BeaconFxTimer = 0;
      w5_3BossBillTimer = 1.8;
      w2VineBlock = null;
      w2VineActive = false;

      // 1. 起點經典紅磚城堡／東勢國小司令台（影片 00:02）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 致敬 NES World 5-3：起點橘磚平地（0~560）與終點競技場平地（7420+），中間全程高空樹頂深谷！
      pits = [
        { x1: 560, x2: 7420 }
      ];

      pipes = [];
      piranhaPlants = [];

      // 3. 忠實還原影片 World 5-3 前後層疊巨木樹頂高台（00:05 ~ 01:17）
      platforms = [
        // 段落 1（00:05~00:13）：起點低樹台 → 寬中樹台 → 層疊紅殼烏龜 3 金幣高樹台
        { x: 660,  y: 472, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 960,  y: 432, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 1080, y: 312, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 1360, y: 496, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        // 段落 2（00:14~00:21）：中段雙雲樹台 → 高樹雙蘑菇怪
        { x: 1600, y: 404, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 1920, y: 308, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 2220, y: 468, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        // 段落 3（00:26~00:46）：上下踏板＋單顆懸空問號磚＋4金幣窄高樹＋紅飛天龜深淵＋蘑菇高樹
        { x: 2980, y: 324, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 3320, y: 468, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 3740, y: 368, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 4040, y: 420, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        // 段落 4（01:00~01:16）：雙橫向踏板後紅龜高樹 → 紅飛天龜3金幣矮樹 → 雙窄石樹踏腳台
        { x: 5440, y: 464, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 5640, y: 360, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 6040, y: 492, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 6320, y: 416, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 6620, y: 416, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true }
      ];

      // 4. 還原影片 00:26 經典「上下踏板旁懸空道具問號磚」＋ 競技場 3 座高空「✈️ 空襲信標答題磚」
      const bcn1 = { x: 7604, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSkyBeacon: true, beaconIdx: 0, beaconActive: false, used: true,  broken: false, bumpY: 0 };
      const bcn2 = { x: 7908, y: 258, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSkyBeacon: true, beaconIdx: 1, beaconActive: true,  used: false, broken: false, bumpY: 0 };
      const bcn3 = { x: 8204, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSkyBeacon: true, beaconIdx: 2, beaconActive: false, used: true,  broken: false, bumpY: 0 };
      w5_3BeaconBlocks = [bcn1, bcn2, bcn3];

      blocks = [
        // 00:26 上下移動踏板旁的經典單顆懸空問號磚（必出道具！）
        { x: 2820, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 中段與後段補給問號磚
        { x: 4180, y: 284, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 5760, y: 224, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        bcn1, bcn2, bcn3
      ];

      // 5. 經典橘色條紋移動踏板（00:24 上下踏板 ＋ 00:50 雙橫向踏板 ＋ 01:16 終點接駁踏板 ＋ 競技場左右 2 座空戰移動踏板！）
      movingPlatforms = [
        { baseX: 2560, baseY: 396, x: 2560, y: 396, prevX: 2560, prevY: 396, dx: 0, dy: 0, w: 108, h: 16, axis: 'y', range: 88,  speed: 1.45, phase: 0,   classic13: true },
        { baseX: 4580, baseY: 416, x: 4580, y: 416, prevX: 4580, prevY: 416, dx: 0, dy: 0, w: 108, h: 16, axis: 'x', range: 96,  speed: 1.55, phase: 0.4, classic13: true },
        { baseX: 5040, baseY: 376, x: 5040, y: 376, prevX: 5040, prevY: 376, dx: 0, dy: 0, w: 108, h: 16, axis: 'x', range: 96,  speed: 1.55, phase: 2.6, classic13: true },
        { baseX: 7040, baseY: 452, x: 7040, y: 452, prevX: 7040, prevY: 452, dx: 0, dy: 0, w: 112, h: 16, axis: 'x', range: 112, speed: 1.5,  phase: 1.2, classic13: true },
        { baseX: 7680, baseY: 432, x: 7680, y: 432, prevX: 7680, prevY: 432, dx: 0, dy: 0, w: 118, h: 16, axis: 'x', range: 90,  speed: 1.45, phase: 0,   classic13: true },
        { baseX: 8120, baseY: 432, x: 8120, y: 432, prevX: 8120, prevY: 432, dx: 0, dy: 0, w: 118, h: 16, axis: 'x', range: 90,  speed: 1.45, phase: 3.1, classic13: true }
      ];

      springs = [];

      checkpoints = [
        { x: 4140, y: 420, activated: false, label: '5-3 雙橫向踏板中段存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '5-3 空戰氣流接力戰存檔點' }
      ];
      activeCheckpoint = null;

      // 6. 忠實還原影片 World 5-3 金幣位置
      coins = [];
      function addCoinRow53(x0, y, cnt, dx = 42) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow53(1110, 268, 3);
      addCoinRow53(1410, 452, 1);
      addCoinRow53(1720, 292, 2);
      addCoinRow53(3015, 280, 4);
      addCoinRow53(4600, 344, 2);
      addCoinRow53(5060, 304, 2);
      addCoinRow53(6064, 448, 3);
      addCoinRow53(6480, 310, 2);

      // 7. 還原影片 World 5-3 敵人配置（紅殼烏龜、雙蘑菇怪、兩隻垂直飛天龜、終點階梯前紅殼烏龜！）
      enemies = [];
      function spawnEnemy53(typeKey, x, y, customHp = null, verticalFloat = false) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: verticalFloat ? 0 : -def.speed,
          vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.8, dodgeCooldown: 0, attackCooldown: 2.0, counterPending: false,
          verticalFloat
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy53('small5', 1180, 312);
      spawnEnemy53('small1', 1980, 308);
      spawnEnemy53('small1', 2060, 308);
      spawnEnemy53('small4', 3600, 355, null, true);
      spawnEnemy53('small1', 4260, 420);
      spawnEnemy53('small5', 5780, 360);
      spawnEnemy53('small4', 6100, 375, null, true);
      spawnEnemy53('small5', 8360, GROUND_Y);

      // 5-3 終極頭目：40 血「5-3 空襲總司令・魔鬼教頭」（駕馭高空飛空艇＋暴風氣流護盾！）
      const bDef = ENEMY_DEFS.w5_3boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w5_3boss1', def: bDef,
        x: 7960, y: 295,
        vx: -145, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 295,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 2.2, counterPending: false,
        airAce: true,
        windBarrier: true
      };
      enemies.push(bossRef);

      // 8. 終點經典 6 階石梯（01:20 還原 World 5-3 終點大階梯）
      stairs = [];
      const stairStartX = 8440;
      for (let step = 0; step < 6; step++) {
        for (let h = 0; h <= step; h++) {
          stairs.push({
            x: stairStartX + step * BLOCK_SIZE,
            y: GROUND_Y - (h + 1) * BLOCK_SIZE,
            w: BLOCK_SIZE,
            h: BLOCK_SIZE
          });
        }
      }

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6S: 第 20 關「經典 World 5-4（烈焰鐘擺城堡＋12連超長火棒時鐘逆轉戰）」
       ================================================================ */
    function activateNextW54Clock(excludeIdx = -1) {
      if (!w5_4ClockBlocks.length) return;
      const choices = w5_4ClockBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w5_4ClockBlocks.forEach((b, i) => {
        b.clockActive = (i === nextIdx);
        b.used = !b.clockActive;
      });
    }

    function triggerW54ClockReverse(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 290;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('clockReverse', { x: Math.round(bx), y: Math.round(by) });
      }
      w5_4ReverseTimer = 5.5;
      w5_4OverdriveTimer = 0;
      w5_4AxeLocks = Math.max(0, w5_4AxeLocks - 1);
      score += 550;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#38bdf8', 30, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 480, alpha: 1, color: '#38bdf8' });

      // 將場上魔王火球震成金幣並凍結熔岩跳火球！
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
        spawnParticles(ba.x, ba.y, '#fde047', 6);
        bossAttacks.splice(i, 1);
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.clockArmor = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.2);
        damageEnemy(bossRef, 5, '⏱️ 時鐘逆轉震擊 -5！', actor);
      }

      if (w5_4AxeLocks <= 0) {
        if (castleAxe) {
          spawnParticles(castleAxe.x + 22, castleAxe.y + 24, '#fde047', 34, true);
          shockwaves.push({ x: castleAxe.x + 22, y: castleAxe.y + 24, r: 20, maxR: 260, alpha: 1, color: '#facc15' });
        }
        addFloatText(bx, by - 26, '🔓 高壓熔岩閘門全開＋火棒逆轉反斬魔王 5.5 秒！', '#fde047');
        showToast('⏱️ 時鐘逆轉成功！12連火棒化為冰藍光劍反斬魔王，右側金色斧頭已完全解鎖！', 3800);
      } else {
        addFloatText(bx, by - 26, `⏱️ 火棒逆轉反斬 5.5 秒！（斧頭閘門剩 ${w5_4AxeLocks} 道）`, '#7dd3fc');
        showToast(`⏱️ 齒輪逆轉啟動！超長火棒化為冰藍光劍反斬魔王（斧頭閘門剩 ${w5_4AxeLocks} 道）！`, 3400);
      }
      activateNextW54Clock(blk ? blk.clockIdx : -1);
    }

    function buildLevelStage5_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      castlePreFireTimer = 1.6;
      w5_4ClockBlocks = [];
      w5_4ReverseTimer = 0;
      w5_4OverdriveTimer = 0;
      w5_4AxeLocks = 2;
      w5_4ClockHitCd = 0;

      // 1. 忠實還原影片 NES World 5-4 熔岩深淵分佈
      pits = [
        { x1: 620,  x2: 1620 }, // 00:05 開場超寬熔岩池（3座浮島＋12連超長旋轉火棒）
        { x1: 3740, x2: 4260 }, // 00:25 雙循環垂直升降電梯深淵
        { x1: 5220, x2: 5420 }, // 00:36 熔岩跳石缺口 1（Podoboo 噴火）
        { x1: 5560, x2: 5780 }, // 00:39 熔岩跳石缺口 2（Podoboo 噴火）
        { x1: 7520, x2: 8340 }  // 00:52 最終魔王熔岩吊橋大深淵
      ];

      pipes = [];
      piranhaPlants = [];

      // 2. 城堡灰石天花板（還原 5-4 雙層火棒密閉廊道、電梯挑高室、魔王吊橋石頂）
      ceilingBlocks = [];
      for (let cx = 0; cx < 8880; cx += BLOCK_SIZE) {
        let ceilRows = 2;
        if (cx >= 1860 && cx <= 3540) ceilRows = 3;
        else if (cx >= 3720 && cx <= 4280) ceilRows = 1;
        else if (cx >= 6300 && cx <= 7420) ceilRows = 3;
        for (let r = 0; r < ceilRows; r++) {
          ceilingBlocks.push({ x: cx, y: r * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      // 3. 經典灰石階梯、熔岩跳石柱與 00:48 雙 U 型躲火槽石柱
      stairs = [
        { x: 40,  y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 184, y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        { x: 1620, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE * 2, h: BLOCK_SIZE, castleStone: true },
        { x: 3560, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 5124, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 5420, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 5780, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 6320, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 6600, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 6880, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true }
      ];

      // 4. 浮石島、00:14 雙層火棒分隔層與 00:52 吊橋左側高台
      platforms = [
        { x: 780,  y: 486, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true },
        { x: 1030, y: 404, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true },
        { x: 1320, y: 486, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true },
        { x: 1940, y: 392, cols: 32, w: 32 * BLOCK_SIZE, h: 28, castlePlatform: true },
        { x: 7580, y: 422, cols: 4, w: 4 * BLOCK_SIZE, h: 28, castlePlatform: true }
      ];

      // 5. 00:25~00:29 雙循環垂直升降電梯（左向下、右向上）
      elevators = [
        { x: 3820, y: 210, w: 108, h: 18, vy: 122, minY: 130, maxY: 645, dir: 1 },
        { x: 4030, y: 520, w: 108, h: 18, vy: 122, minY: 130, maxY: 645, dir: -1 }
      ];

      // 6. 00:54~01:01 經典 5-4 魔王吊橋上方「橫向移動橙色踏板」
      movingPlatforms = [
        { baseX: 8040, baseY: 416, x: 8040, y: 416, prevX: 8040, prevY: 416, dx: 0, dy: 0, w: 112, h: 18, axis: 'x', range: 104, speed: 1.6, phase: 0, classic13: true }
      ];

      // 7. 00:07 中島問號道具磚 ＋ 競技場 3 座「⏱️ 齒輪逆轉答題磚」
      const clk1 = { x: 7652, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossClockReverse: true, clockIdx: 0, clockActive: false, used: true,  broken: false, bumpY: 0 };
      const clk2 = { x: 7928, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossClockReverse: true, clockIdx: 1, clockActive: true,  used: false, broken: false, bumpY: 0 };
      const clk3 = { x: 8164, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossClockReverse: true, clockIdx: 2, clockActive: false, used: true,  broken: false, bumpY: 0 };
      w5_4ClockBlocks = [clk1, clk2, clk3];

      blocks = [
        { x: 1078, y: 266, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 7140, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        clk1, clk2, clk3
      ];

      // 8. World 5-4 招牌「12 連超長火棒」＋ 雙層密閉火棒廊道 ＋ 金幣室火棒 ＋ 競技場「12 連烈焰時鐘指針」
      fireBars = [
        { cx: 1102, cy: 418,           count: 11, spacing: 20, angle: 0.6, speed: 1.45,  mounted: 'floor' },
        { cx: 2060, cy: GROUND_Y - 24, count: 6,  spacing: 24, angle: 0.2, speed: 1.65,  mounted: 'floor' },
        { cx: 2240, cy: 406,           count: 6,  spacing: 24, angle: 1.6, speed: -1.65, mounted: 'floor' },
        { cx: 2460, cy: 170,           count: 6,  spacing: 24, angle: 2.8, speed: 1.7,   mounted: 'ceiling' },
        { cx: 2640, cy: GROUND_Y - 24, count: 6,  spacing: 24, angle: 0.9, speed: -1.7,  mounted: 'floor' },
        { cx: 2860, cy: 406,           count: 6,  spacing: 24, angle: 3.5, speed: 1.75,  mounted: 'floor' },
        { cx: 3100, cy: 170,           count: 6,  spacing: 24, angle: 1.1, speed: -1.75, mounted: 'ceiling' },
        { cx: 3260, cy: GROUND_Y - 24, count: 6,  spacing: 24, angle: 4.2, speed: 1.7,   mounted: 'floor' },
        { cx: 3680, cy: 360,           count: 6,  spacing: 24, angle: 0.7, speed: 1.75,  mounted: 'ceiling' },
        { cx: 4320, cy: GROUND_Y - 24, count: 6,  spacing: 24, angle: 2.4, speed: -1.75, mounted: 'floor' },
        { cx: 4724, cy: 486,           count: 6,  spacing: 24, angle: 0.5, speed: 1.65,  mounted: 'floor' },
        { cx: 7932, cy: 380,           count: 10, spacing: 22, angle: 0.4, speed: 1.55,  mounted: 'ceiling', clockBar: true }
      ];

      // 9. Podoboo 垂直跳躍熔岩火球
      lavaJumpers = [
        { x: 710,  y: VIEW_H + 30, vy: 0, wait: 0.3, launchVy: -960, active: false },
        { x: 1510, y: VIEW_H + 30, vy: 0, wait: 1.2, launchVy: -960, active: false },
        { x: 5320, y: VIEW_H + 30, vy: 0, wait: 0.5, launchVy: -940, active: false },
        { x: 5670, y: VIEW_H + 30, vy: 0, wait: 1.4, launchVy: -940, active: false },
        { x: 7740, y: VIEW_H + 30, vy: 0, wait: 0.8, launchVy: -960, active: false, arenaOnly: true },
        { x: 8140, y: VIEW_H + 30, vy: 0, wait: 1.9, launchVy: -960, active: false, arenaOnly: true }
      ];

      // 10. 最終熔岩吊橋與高壓熔岩閘門守護的金色斧頭
      castleBridge = {
        x: 7520, y: GROUND_Y, w: 780, h: 26,
        segments: 13, collapsing: false, collapsedCount: 0, collapseTimer: 0, intact: true
      };
      castleAxe = {
        x: 8308, y: GROUND_Y - 58, w: 44, h: 52, triggered: false
      };

      springs = [
        { x: 7540, y: GROUND_Y, w: 50, h: 34, compress: 0 }
      ];

      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '5-4 火棒金幣室中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '5-4 烈焰時鐘逆轉戰存檔點' }
      ];
      activeCheckpoint = null;

      // 11. 00:31 經典 6 金幣室（上排 3 枚＋下排 3 枚）＋雙層廊道金幣
      coins = [];
      function addCoinRow54(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow54(2580, 344, 3);
      addCoinRow54(4680, 396, 3);
      addCoinRow54(4680, 534, 3);
      addCoinRow54(6020, GROUND_Y - 46, 4);

      // 12. 終極頭目：42 血「5-4 烈焰鐘擺大帝・魔鬼教頭」
      enemies = [];
      const bDef = ENEMY_DEFS.w5_4boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w5_4boss1', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.4, dodgeCooldown: 0, attackCooldown: 1.35, counterPending: false,
        clockArmor: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6T: 第 21 關「經典 World 6-1（星夜刺龜高台＋俊志主任星夜探照燈反照戰）」
       ================================================================ */
    function activateNextW61Mirror(excludeIdx = -1) {
      if (!w6_1MirrorBlocks.length) return;
      const choices = w6_1MirrorBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w6_1MirrorBlocks.forEach((b, i) => {
        b.mirrorActive = (i === nextIdx);
        b.used = !b.mirrorActive;
      });
    }

    function triggerW61MirrorSpotlight(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 270;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('mirrorLight', { x: Math.round(bx), y: Math.round(by) });
      }
      w6_1SpotlightTimer = 6.2;
      w6_1DawnFxTimer = 1.6;
      score += 550;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.78;
      spawnParticles(bx, by, '#fde047', 30, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 520, alpha: 1, color: '#fde047' });

      // 將場上點名紅單與攻擊彈幕震成金幣！
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
        spawnParticles(ba.x, ba.y, '#fde047', 6);
        bossAttacks.splice(i, 1);
      }

      // 黃金聚光燈反照：把競技場內所有刺刺龜／刺刺蛋翻肚變成可踢的「🌟 黃金光球龜殼」！
      let flippedCount = 0;
      for (const m of enemies) {
        if (!m.dead && !m.dying && (m.def.kind === 'spiny' || m.def.kind === 'spinyEgg') && m.x >= BOSS_ARENA_MIN_X - 40) {
          m.def = ENEMY_DEFS.small2;
          m.typeKey = 'small2';
          m.shellState = 'idle';
          m.vx = 0;
          m.vy = -180;
          m.w = 40;
          m.h = 34;
          flippedCount++;
          spawnParticles(m.x, m.y - 20, '#fde047', 12, true);
        }
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.nightPatrolShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.0);
        damageEnemy(bossRef, 5, '☀️ 黃金聚光燈反照 -5！', actor);
      }

      addFloatText(bx, by - 26, flippedCount > 0 ? `☀️ 星夜破曉 6.2 秒！${flippedCount} 隻刺龜變可踢光球！` : '☀️ 星夜破曉 6.2 秒！俊志主任護盾碎裂！', '#fde047');
      showToast('☀️ 黃金聚光燈反照成功！暗夜護盾碎裂 (-5血)，場上刺龜已翻成可踢龜殼，快趁 6 秒狂轟俊志主任！', 3800);
      activateNextW61Mirror(blk ? blk.mirrorIdx : -1);
    }

    function buildLevelStage6_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w4_1LakituRespawn = 0;
      w6_1MirrorBlocks = [];
      w6_1SpotlightTimer = 0;
      w6_1ScanAngle = 0;
      w6_1ScanPenaltyCd = 0;
      w6_1FreezePraiseCd = 0;
      w6_1SpinyTimer = 2.6;
      w6_1DawnFxTimer = 0;

      // 1. 00:02 起點經典紅磚小城堡
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 忠實還原影片 NES World 6-1 深淵分佈
      pits = [
        { x1: 660,  x2: 810 },  // 00:06 開場雙問號磚後小缺口
        { x1: 1490, x2: 1710 }, // 00:12 第一階梯與懸空磚下深淵
        { x1: 2480, x2: 2630 }, // 00:37 中段三幣前缺口
        { x1: 3180, x2: 3350 }, // 00:42 五階石階後雙金幣深淵
        { x1: 4100, x2: 4250 }, // 00:52 雙層紅磚高台後缺口
        { x1: 8660, x2: 8775 }  // 01:28 經典 6-1 終點「雙斷層巨柱」中間大缺口！
      ];

      // 3. 01:02 經典單根食人花綠水管
      pipes = [
        { x: 4680, w: 76, h: 112, secret: false, entered: false, hasPlant: true }
      ];
      piranhaPlants = pipes.map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44, h: 54,
        phase: idx * 1.4,
        rise: 0,
        dead: false
      }));

      // 4. 還原影片 World 6-1 招牌多層階梯與終點「雙斷層 8 格高巨柱」
      stairs = [];
      for (let s = 0; s < 5; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 1080 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 5; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 2940 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      stairs.push({ x: 3420, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      stairs.push({ x: 3468, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      stairs.push({ x: 3468, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE, h: BLOCK_SIZE });
      for (let s = 0; s < 7; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 3560 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 5; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 5280 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 6; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 6320 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 5; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8420 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let h = 0; h < 8; h++) {
        stairs.push({ x: 8775, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        stairs.push({ x: 8775 + BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }

      // 5. 還原影片 6-1 經典多層浮空紅磚平台 ＋ 俊志主任競技場三座高台
      platforms = [
        { x: 3900, y: 248, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 3920, y: 400, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 5680, y: 428, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 6620, y: 276, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 6820, y: 364, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7020, y: 448, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7560, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7860, y: 372, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8160, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 6. 問號磚、經典 10 連金幣磚 ＋ 競技場 3 座「💡 反光鏡答題磚」
      const mir1 = { x: 7608, y: 286, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossMirrorLight: true, mirrorIdx: 0, mirrorActive: false, used: true,  broken: false, bumpY: 0 };
      const mir2 = { x: 7908, y: 226, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossMirrorLight: true, mirrorIdx: 1, mirrorActive: true,  used: false, broken: false, bumpY: 0 };
      const mir3 = { x: 8208, y: 286, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossMirrorLight: true, mirrorIdx: 2, mirrorActive: false, used: true,  broken: false, bumpY: 0 };
      w6_1MirrorBlocks = [mir1, mir2, mir3];

      blocks = [
        { x: 460,  y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 508,  y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1420, y: 266, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1468, y: 266, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1516, y: 266, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1740, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1788, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1836, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1884, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  multiCoins: 10, used: false, broken: false, bumpY: 0 },
        { x: 5520, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5568, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5664, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 5712, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        mir1, mir2, mir3
      ];

      movingPlatforms = [];
      springs = [
        { x: 7500, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4320, y: GROUND_Y, activated: false, label: '6-1 星夜高台中段存檔點' },
        { x: 7360, y: GROUND_Y, activated: false, label: '6-1 俊志主任星夜巡堂戰存檔點' }
      ];
      activeCheckpoint = null;

      // 7. 還原影片 6-1 經典空中金幣分佈
      coins = [];
      function addCoinRow61(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow61(2680, 444, 3);
      addCoinRow61(3225, 344, 2);
      addCoinRow61(4820, 404, 3);
      addCoinRow61(6640, 224, 3);

      // 8. 敵人：沿途雲上刺龜（Lakitu），終點迎戰新大魔王「俊志主任（bigmonster2）」
      enemies = [];
      spawnLakitu41(1340);

      const bDef = ENEMY_DEFS.w6_1boss2;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w6_1boss2', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false,
        nightPatrolShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6U: 第 22 關「經典 World 6-2（星夜水管迷宮＋俊志主任水管奇襲＆高壓水柱反擊戰）」
       ================================================================ */
    function activateNextW62Valve(excludeIdx = -1) {
      if (!w6_2ValveBlocks.length) return;
      const choices = w6_2ValveBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w6_2ValveBlocks.forEach((b, i) => {
        b.valveActive = (i === nextIdx);
        b.used = !b.valveActive;
      });
    }

    function triggerW62PipeFlush(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7908);
      const by = blk ? blk.y : 250;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('valveFlush', { x: Math.round(bx), y: Math.round(by) });
      }
      w6_2FlushTimer = 6.0;
      w6_2GeyserFxTimer = 2.0;
      w6_2WarnTimer = 0;
      score += 600;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.6;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#38bdf8', 28, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 540, alpha: 1, color: '#38bdf8' });

      // 4 根水管同步噴出黃金高壓水柱粒子！
      for (const wp of w6_2BossPipes) {
        spawnParticles(wp.x + wp.w * 0.5, GROUND_Y - wp.h - 20, '#fde047', 16, true);
        spawnParticles(wp.x + wp.w * 0.5, GROUND_Y - wp.h - 60, '#38bdf8', 16, true);
      }

      // 場上水球全部沖成金幣雨
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
        spawnParticles(ba.x, ba.y, '#fde047', 6);
        bossAttacks.splice(i, 1);
      }

      // 從左右水管噴出 2 顆可踢的防炎黑甲殼，方便玩家連環撞擊暈眩中的俊志主任！
      const bzDef = ENEMY_DEFS.buzzy;
      let existingShells = 0;
      for (let ei = 0; ei < enemies.length; ei++) {
        const em = enemies[ei];
        if (!em.dead && em.shellState && em.x >= BOSS_ARENA_MIN_X) existingShells++;
      }
      [7690, 8150].forEach((sx, si) => {
        if (existingShells < 3) {
          enemies.push({
            id: 'w62_sh_' + si + '_' + Math.random().toString(36).slice(2),
            typeKey: 'buzzy', def: bzDef,
            x: sx, y: GROUND_Y - 120,
            vx: 0, vy: -240,
            w: 40, h: 34, hp: 1, maxHp: 1,
            facing: si === 0 ? 1 : -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
            animTime: 0, baseY: GROUND_Y, shellState: 'idle', shellSpin: 0
          });
          existingShells++;
        }
      });

      // 把躲在水管裡的俊志主任直接沖飛到半空重摔落地並破盾！
      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.inWarpPipe = false;
        bossRef.pipePressureShield = false;
        bossRef.x = 7930;
        bossRef.y = Math.min(bossRef.y, 290);
        bossRef.vy = -360;
        bossRef.vx = 0;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.2);
        damageEnemy(bossRef, 5, '💦 高壓水柱沖飛 -5！', actor);
      }

      addFloatText(bx, by - 26, '💦 四管齊噴高壓水柱！俊志主任被沖飛破盾 6 秒！', '#7dd3fc');
      showToast('💦 水壓閥門啟動！4 根水管噴出黃金水柱沖飛俊志主任 (-5血＋暈眩)，快踢黑甲殼連擊！', 3800);
      activateNextW62Valve(blk ? blk.valveIdx : -1);
    }

    function buildLevelStage6_2() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w2VineActive = false;
      w2VineTopY = 310;
      w2CloudRoom = { active: false, timer: 0, coins: [], cloudX: 110, cloudY: 470, cloudW: 156, returnX: 6420, returnY: 180 };
      w6_2BossPipes = [];
      w6_2ValveBlocks = [];
      w6_2FlushTimer = 0;
      w6_2GeyserFxTimer = 0;
      w6_2PopTimer = 2.0;
      w6_2WarnTimer = 0;
      w6_2ActivePipeIdx = 2;

      // 1. 00:02 起點經典紅磚小城堡
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 忠實還原影片 NES World 6-2 深淵分佈（幾乎全程實地水管叢林，僅中段紅磚與雙階間各有 1 道窄缺口！）
      pits = [
        { x1: 3560, x2: 3700 }, // 01:49 高台紅磚右側缺口
        { x1: 4220, x2: 4320 }  // 02:00 隱藏磚後窄缺口
      ];

      // 3. 忠實還原 World 6-2 招牌「超級水管迷宮」（沿途地面食人花水管 ＋ 懸空高台水管 ＋ 雙地下金庫入口 ＋ 終點階梯裂縫水管 ＋ 競技場 4 根奇襲水管！）
      const bp0 = { x: 7560, w: 72, h: 78,  secret: false, entered: false, hasPlant: false, arenaPipe: true };
      const bp1 = { x: 7780, w: 72, h: 112, secret: false, entered: false, hasPlant: false, arenaPipe: true };
      const bp2 = { x: 8000, w: 72, h: 112, secret: false, entered: false, hasPlant: false, arenaPipe: true };
      const bp3 = { x: 8220, w: 72, h: 78,  secret: false, entered: false, hasPlant: false, arenaPipe: true };
      w6_2BossPipes = [bp0, bp1, bp2, bp3];

      pipes = [
        // 00:08~00:22 開場兩根食人花水管（第 1 根可按 ↓ 進入地下藍磚金幣秘室！）
        { x: 680,  w: 76, h: 108, secret: true,  entered: false, hasPlant: true },
        { x: 1140, w: 76, h: 108, secret: false, entered: false, hasPlant: true },
        // 00:48 經典懸空高台水管（架在磚塊上！）＋ 矮雙管
        { x: 1460, w: 76, h: 74,  baseY: 418, secret: false, entered: false, hasPlant: true },
        { x: 1620, w: 72, h: 66,  secret: false, entered: false, hasPlant: false },
        { x: 1700, w: 72, h: 66,  secret: false, entered: false, hasPlant: false },
        // 00:53~01:05 防炎黑甲蟲巡邏水管陣（第 2 根高管可進秘密金庫！）
        { x: 2040, w: 76, h: 108, secret: false, entered: false, hasPlant: true },
        { x: 2540, w: 76, h: 126, secret: true,  entered: false, hasPlant: true },
        // 02:49 第二座懸空高台水管 ＋ 02:56~03:05 魔豆藤蔓前階梯矮高水管陣
        { x: 2880, w: 76, h: 74,  baseY: 418, secret: false, entered: false, hasPlant: true },
        { x: 3260, w: 76, h: 86,  secret: false, entered: false, hasPlant: true },
        { x: 3780, w: 72, h: 72,  secret: false, entered: false, hasPlant: true },
        { x: 3920, w: 72, h: 72,  secret: false, entered: false, hasPlant: true },
        // 02:06 雙階梯夾心秘密水管（按 ↓ 進第二地下金庫！）
        { x: 4720, w: 76, h: 112, secret: true,  entered: false, hasPlant: true },
        // 03:00~03:11 魔豆藤蔓區三連高低水管
        { x: 5280, w: 76, h: 76,  secret: false, entered: false, hasPlant: true },
        { x: 5520, w: 76, h: 108, secret: false, entered: false, hasPlant: true },
        { x: 5760, w: 76, h: 136, secret: false, entered: false, hasPlant: true },
        // 03:45 第三座懸空高台水管 ＋ 03:54 招牌「三連步步高升食人花水管」！
        { x: 6480, w: 76, h: 74,  baseY: 418, secret: false, entered: false, hasPlant: true },
        { x: 6820, w: 72, h: 68,  secret: false, entered: false, hasPlant: false },
        { x: 6900, w: 72, h: 98,  secret: false, entered: false, hasPlant: true },
        { x: 6980, w: 72, h: 128, secret: false, entered: false, hasPlant: true },
        { x: 7180, w: 72, h: 98,  secret: false, entered: false, hasPlant: true },
        // 競技場 4 根奇襲水管
        bp0, bp1, bp2, bp3,
        // 04:05 經典 6-2 終點「嵌在 8 階石階正中央的食人花綠水管」！
        { x: 8564, w: 76, h: 126, secret: false, entered: false, hasPlant: true }
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
        w: 44, h: 54,
        phase: idx * 1.15,
        rise: 0,
        dead: false
      }));

      // 4. 經典階梯（02:04 雙階梯夾心水管 ＋ 04:05 終點招牌「左 2 階 → 食人花水管 → 右 6 階高塔」！）
      stairs = [];
      // 懸空水管下方支撐石塊（還原 00:48、02:49、03:45 雙磚底座！）
      [1450, 2870, 6470].forEach((fx) => {
        stairs.push({ x: fx, y: 418, w: BLOCK_SIZE, h: BLOCK_SIZE });
        stairs.push({ x: fx + BLOCK_SIZE, y: 418, w: BLOCK_SIZE, h: BLOCK_SIZE });
      });
      // 02:04 雙階梯夾心水管（左 3 階、右 3 階）
      for (let s = 0; s < 3; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 4540 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 3; s++) {
        const colH = 3 - s;
        for (let h = 0; h < colH; h++) {
          stairs.push({ x: 4820 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      // 04:05 經典 6-2 終點「左 2 階 → 中央食人花水管 → 右側 4~8 階高塔」！
      for (let s = 0; s < 2; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8468 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 5; s++) {
        const colH = 4 + s;
        for (let h = 0; h < colH; h++) {
          stairs.push({ x: 8640 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 5. 經典高空紅磚走道 ＋ 競技場兩側戰術高台
      platforms = [
        { x: 3280, y: 318, cols: 6, w: 6 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 6160, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 6160, y: 290, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 6. 經典磚塊：00:04 開場 3 磚、00:15 隱藏 10 連金幣磚、00:59 火焰花磚、02:00 隱藏星磚、03:03 魔豆藤蔓磚、競技場 3 座「🔧 水管加壓閥門答題磚」！
      w2VineBlock = {
        x: 5476, y: 310, w: BLOCK_SIZE, h: BLOCK_SIZE,
        type: 'qblock', vineTrigger: true, used: false, broken: false, bumpY: 0
      };

      const v1 = { x: 7572, y: 320, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossValve: true, valveIdx: 0, valveActive: false, used: true,  broken: false, bumpY: 0 };
      const v2 = { x: 7902, y: 274, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossValve: true, valveIdx: 1, valveActive: true,  used: false, broken: false, bumpY: 0 };
      const v3 = { x: 8232, y: 320, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossValve: true, valveIdx: 2, valveActive: false, used: true,  broken: false, bumpY: 0 };
      w6_2ValveBlocks = [v1, v2, v3];

      blocks = [
        // 00:04 開場 3 紅磚
        { x: 420,  y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 468,  y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 516,  y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 00:15 兩根水管中間的高空 10 連金幣磚！
        { x: 880,  y: 344, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 928,  y: 344, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  multiCoins: 10, used: false, broken: false, bumpY: 0 },
        { x: 976,  y: 344, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 00:59 黑甲蟲上方的火焰花道具磚
        { x: 2260, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2308, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 2356, y: 404, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 01:58 中段高空階梯磚＋無敵星星問號磚！
        { x: 4060, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4108, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 4156, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 03:03 魔豆藤蔓方塊（頂到直通 6-2 星夜雲端金幣天堂！）
        { x: 5380, y: 310, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5428, y: 310, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        w2VineBlock,
        // 競技場 3 座水管加壓閥門答題磚
        v1, v2, v3
      ];

      movingPlatforms = [];
      springs = [
        { x: 7490, y: GROUND_Y, w: 48, h: 36, compress: 0 },
        { x: 8330, y: GROUND_Y, w: 48, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '6-2 魔豆水管中段存檔點' },
        { x: 7360, y: GROUND_Y, activated: false, label: '6-2 俊志主任水管奇襲戰存檔點' }
      ];
      activeCheckpoint = null;

      // 7. 星夜金幣動線
      coins = [];
      function addCoinRow62(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow62(1630, 446, 3);
      addCoinRow62(3320, 268, 5);
      addCoinRow62(6190, 238, 4);
      addCoinRow62(6850, 386, 4);

      // 8. 還原影片 6-2 經典敵人：綠龜、防炎黑甲蟲、蘑菇怪、終點階梯飛天龜 ＋ 競技場新大魔王「俊志主任（bigmonster2）」！
      enemies = [];
      function spawnEnemy62(typeKey, x, y = GROUND_Y) {
        const def = ENEMY_DEFS[typeKey];
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed, vy: 0,
          w: def.w, h: def.h,
          hp: def.hp, maxHp: def.hp,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy62('small2', 940,  GROUND_Y); // 00:09 兩管之間綠烏龜
      spawnEnemy62('buzzy',  2280, GROUND_Y); // 00:53 防炎黑甲蟲 1
      spawnEnemy62('buzzy',  2410, GROUND_Y); // 01:02 防炎黑甲蟲 2
      spawnEnemy62('small1', 2740, GROUND_Y); // 02:45 蘑菇怪
      spawnEnemy62('small1', 3060, GROUND_Y); // 02:51 蘑菇怪
      spawnEnemy62('buzzy',  3460, GROUND_Y);
      spawnEnemy62('small2', 5060, GROUND_Y);
      spawnEnemy62('buzzy',  6020, GROUND_Y);
      spawnEnemy62('small1', 6660, GROUND_Y);
      // 04:05 終點階梯經典跳躍飛天龜！
      spawnEnemy62('small4', 8740, 310);

      const bDef = ENEMY_DEFS.w6_2boss2;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w6_2boss2', def: bDef,
        x: 8036, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false,
        pipePressureShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6V: 第 23 關「經典 World 6-3（星夜灰白高空＋大彈簧滑輪梯＋俊志主任雷霆彈跳戰）」
       ================================================================ */
    function activateNextW63Coil(excludeIdx = -1) {
      if (!w6_3CoilBlocks.length) return;
      const choices = w6_3CoilBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w6_3CoilBlocks.forEach((b, i) => {
        b.coilActive = (i === nextIdx);
        b.used = !b.coilActive;
      });
    }

    function triggerW63VoltOverload(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 210;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('voltOverload', { x: Math.round(bx), y: Math.round(by) });
      }
      w6_3OverloadTimer = 6.2;
      w6_3BoltFx = { timer: 1.4, x: (bossRef && !bossRef.dead) ? bossRef.x : 7930 };
      score += 650;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.65;
      flashAlpha = 0.78;
      spawnParticles(bx, by, '#38bdf8', 26, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 540, alpha: 1, color: '#38bdf8' });

      // 場上所有震地衝擊波全數磁化成金幣雨！
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        coins.push({ x: ba.x, y: ba.y - 12, r: 16, collected: false, bob: i * 0.4 });
        spawnParticles(ba.x, ba.y, '#fde047', 6);
        bossAttacks.splice(i, 1);
      }

      // 場上所有黑砲彈瞬間電磁逆轉追蹤轟向俊志主任！
      let reversedCount = 0;
      for (const bb of bulletBills) {
        if (!bb.dead && !bb.reversed) {
          bb.reversed = true;
          bb.homing = true;
          bb.speed = 560;
          bb.life = 4.2;
          reversedCount++;
          spawnParticles(bb.x, bb.y, '#38bdf8', 10, true);
        }
      }

      // 召雷劈中俊志主任：破除磁暴護盾＋重創 -6 血＋暈眩 3.0 秒！
      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.shockShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.0);
        spawnParticles(bossRef.x, bossRef.y - 90, '#fde047', 38, true);
        spawnParticles(bossRef.x, bossRef.y - 90, '#38bdf8', 24, true);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 80, r: 22, maxR: 320, alpha: 1, color: '#fde047' });
        damageEnemy(bossRef, 6, '⚡ 天雷磁暴過載 -6！', actor);
      }

      const revNote = reversedCount > 0 ? `＋反彈 ${reversedCount} 枚追蹤砲彈` : '';
      addFloatText(bx, by - 26, `⚡ 避雷充能引爆！破盾 6.2 秒${revNote}，快踩超充能彈簧流星扣殺！`, '#7dd3fc');
      showToast(`⚡ 電磁超載成功！天雷劈碎俊志主任護盾 (-6血${revNote})，踩兩側大彈簧跳踩造成加倍傷害！`, 4000);
      activateNextW63Coil(blk ? blk.coilIdx : -1);
    }

    function buildLevelStage6_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w6_3SkyBillTimer = 1.8;
      w6_3BossBillTimer = 2.4;
      w6_3CoilBlocks = [];
      w6_3OverloadTimer = 0;
      w6_3BoltFx = { timer: 0, x: 7930 };
      w6_3SlamTimer = 2.6;
      w6_3BossAirSlam = false;

      // 1. 00:02 起點經典灰白城堡／校園地標（站在灰白石磚地 0~560）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 忠實還原影片 NES World 6-3：全程高空無底深淵（僅起點 0~560 與終點競技場 7420+ 為實地灰石磚）
      pits = [
        { x1: 560, x2: 7420 }
      ];
      pipes = [];
      piranhaPlants = [];

      // 3. 忠實還原影片 6-3 招牌「灰白雪頂巨樹柱（snowTree: true）」動線！
      platforms = [
        // 00:05~00:14 開場三座高低錯落灰白雪樹柱（低 → 高 → 低）＋ 接第一座垂直升降梯後的雙柱
        { x: 640,  y: 492, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 840,  y: 384, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 1030, y: 492, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 1380, y: 392, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        // 00:15 第一座大彈簧所在的低雪樹柱 ＋ 右側落地小柱
        { x: 1710, y: 496, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 2100, y: 496, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 2380, y: 428, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        // 00:26 雙連環天平滑輪梯起跳巨柱 ＋ 00:30 雙層高雪柱（3 枚金幣）
        { x: 2880, y: 396, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 3860, y: 388, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 4060, y: 278, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true }, // 中段存檔高樹柱
        // 00:32~00:42 經典黑夜砲彈刺客連襲雪柱群！
        { x: 4320, y: 424, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 4580, y: 486, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 4840, y: 486, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 5080, y: 368, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        // 00:43 第二座大彈簧低雪柱 ＋ 00:50 第三座滑輪梯落地雙高柱
        { x: 5400, y: 496, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 6260, y: 312, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        { x: 6460, y: 408, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        // 00:56 終段「極高雪白獨木柱」（銜接競技場平地）
        { x: 7220, y: 344, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, snowTree: true },
        // 競技場左右灰白雪樹戰術高台（躲避俊志主任震地波＋衝向避雷磚！）
        { x: 7560, y: 412, cols: 3, w: 3 * BLOCK_SIZE, h: 28, treeTrunk: true, snowTree: true },
        { x: 8160, y: 412, cols: 3, w: 3 * BLOCK_SIZE, h: 28, treeTrunk: true, snowTree: true }
      ];

      // 4. 00:07~00:58 忠實還原 6-3 招牌「橘框窄條移動浮台群」＋ 競技場中央橫向移動踏板！
      movingPlatforms = [
        // 00:07~00:14 第一座上下往復窄浮台
        { baseX: 1185, baseY: 360, x: 1185, y: 360, prevX: 1185, prevY: 360, dx: 0, dy: 0, w: 96, h: 16, axis: 'y', range: 110, speed: 1.5, phase: 0, classic13: true },
        // 00:17~00:25 第一大彈簧上方的三座高空階梯窄浮台（含 7 連金幣與唯一問號火焰花磚！）
        { baseX: 1940, baseY: 274, x: 1940, y: 274, prevX: 1940, prevY: 274, dx: 0, dy: 0, w: 96, h: 16, axis: 'x', range: 46, speed: 1.35, phase: 0.2, classic13: true },
        { baseX: 2210, baseY: 332, x: 2210, y: 332, prevX: 2210, prevY: 332, dx: 0, dy: 0, w: 96, h: 16, axis: 'x', range: 48, speed: 1.45, phase: 1.8, classic13: true },
        { baseX: 2560, baseY: 286, x: 2560, y: 286, prevX: 2560, prevY: 286, dx: 0, dy: 0, w: 96, h: 16, axis: 'y', range: 52, speed: 1.5, phase: 0.9, classic13: true },
        // 00:44 第二大彈簧上方接駁浮台
        { baseX: 5640, baseY: 316, x: 5640, y: 316, prevX: 5640, prevY: 316, dx: 0, dy: 0, w: 96, h: 16, axis: 'x', range: 54, speed: 1.5, phase: 0.5, classic13: true },
        // 00:52~00:56 終段極限窄浮台連跳衝刺（3 座交替橫向窄浮台）
        { baseX: 6680, baseY: 382, x: 6680, y: 382, prevX: 6680, prevY: 382, dx: 0, dy: 0, w: 92, h: 16, axis: 'x', range: 56, speed: 1.6, phase: 0.1, classic13: true },
        { baseX: 6890, baseY: 334, x: 6890, y: 334, prevX: 6890, prevY: 334, dx: 0, dy: 0, w: 92, h: 16, axis: 'y', range: 64, speed: 1.65, phase: 1.7, classic13: true },
        { baseX: 7070, baseY: 386, x: 7070, y: 386, prevX: 7070, prevY: 386, dx: 0, dy: 0, w: 92, h: 16, axis: 'x', range: 44, speed: 1.55, phase: 2.8, classic13: true },
        // 競技場中央高空移動踏板（通往中央最高避雷磚！）
        { baseX: 7876, baseY: 332, x: 7876, y: 332, prevX: 7876, prevY: 332, dx: 0, dy: 0, w: 112, h: 16, axis: 'x', range: 96, speed: 1.65, phase: 0.4, classic13: true }
      ];

      // 5. 00:26~00:29 經典「雙連環天平滑輪梯」＋ 00:47 第三座高空天平滑輪梯！
      balanceLifts = [
        {
          x1: 3140, y1: 320, w1: 102,
          x2: 3360, y2: 396, w2: 102,
          h: 18, pulleyY: 168, minY: 224, maxY: 540,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 320, initY2: 396
        },
        {
          x1: 3530, y1: 344, w1: 102,
          x2: 3720, y2: 410, w2: 102,
          h: 18, pulleyY: 168, minY: 224, maxY: 540,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 344, initY2: 410
        },
        {
          x1: 5860, y1: 354, w1: 102,
          x2: 6080, y2: 418, w2: 102,
          h: 18, pulleyY: 166, minY: 220, maxY: 540,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 354, initY2: 418
        }
      ];

      // 6. 00:15 & 00:43 招牌「雪樹柱大彈簧」＋ 競技場左右「⚡ 超充能雷霆大彈簧」！
      springs = [
        { x: 1756, y: 496, w: 52, h: 42, compress: 0, boostVy: -1080, isW2Spring: true, label: '🦘 6-3 星夜大彈簧！' },
        { x: 5446, y: 496, w: 52, h: 42, compress: 0, boostVy: -1080, isW2Spring: true, label: '🦘 6-3 星夜大彈簧！' },
        { x: 7500, y: GROUND_Y, w: 56, h: 42, compress: 0, boostVy: -1060, label: '⚡ 雷霆彈跳！' },
        { x: 8324, y: GROUND_Y, w: 56, h: 42, compress: 0, boostVy: -1060, label: '⚡ 雷霆彈跳！' }
      ];

      // 7. 00:22 經典 6-3 唯一空中問號道具磚 ＋ 競技場高空 3 座「⚡ 避雷充能答題磚」！
      const c1 = { x: 7608, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCoil: true, coilIdx: 0, coilActive: false, used: true,  broken: false, bumpY: 0 };
      const c2 = { x: 7908, y: 196, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCoil: true, coilIdx: 1, coilActive: true,  used: false, broken: false, bumpY: 0 };
      const c3 = { x: 8208, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCoil: true, coilIdx: 2, coilActive: false, used: true,  broken: false, bumpY: 0 };
      w6_3CoilBlocks = [c1, c2, c3];

      blocks = [
        // 00:22 影片中懸浮在高空窄浮台正上方的經典單顆問號道具磚！
        { x: 2440, y: 214, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 中段補給無敵星問號磚（砲彈連襲前）
        { x: 4108, y: 148, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        c1, c2, c3
      ];

      // 8. 終點經典「極高雪白柱飛躍拉旗」前的 5 階灰白石階（方便擊敗俊志主任後高跳拉旗！）
      stairs = [];
      for (let s = 0; s < 5; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8516 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      checkpoints = [
        { x: 4130, y: 278, activated: false, label: '6-3 星夜砲彈高台中段存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '6-3 俊志主任雷霆彈跳戰存檔點' }
      ];
      activeCheckpoint = null;

      // 9. 忠實還原影片 6-3 金幣排（00:08 雙金幣、00:18 7連金幣、00:27 滑輪2金幣、00:30 3金幣、00:36 3+4金幣、00:54 2+2金幣！）
      coins = [];
      function addCoinRow63(x0, y, cnt, dx = 42) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow63(1208, 198, 2); // 00:08 垂直梯上 2 枚金幣
      addCoinRow63(2010, 224, 7); // 00:18 彈簧高空招牌 7 連金幣！
      addCoinRow63(3250, 286, 2); // 00:27 滑輪梯 1 間 2 枚金幣
      addCoinRow63(3630, 294, 2); // 00:28 滑輪梯 2 間 2 枚金幣
      addCoinRow63(4075, 226, 3); // 00:30 高樹柱頂 3 枚金幣
      addCoinRow63(4610, 396, 3); // 00:36 砲彈區 3 枚金幣
      addCoinRow63(4850, 396, 4); // 00:37 砲彈區 4 枚金幣
      addCoinRow63(5970, 306, 2); // 00:48 滑輪梯 3 間 2 枚金幣
      addCoinRow63(6880, 246, 2); // 00:53 終段浮台 2 枚金幣
      addCoinRow63(7240, 272, 2); // 00:55 終段高柱前 2 枚金幣

      // 10. 敵人：沿途由黑夜空中砲彈生成器（w6_3SkyBillTimer）不斷發射砲彈刺客，終點迎戰「6-3 雷霆彈跳・俊志主任」！
      enemies = [];
      const bDef = ENEMY_DEFS.w6_3boss2;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w6_3boss2', def: bDef,
        x: 8040, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false,
        shockShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6W: 第 24 關「經典 World 6-4（烈焰鐵鎚堡＋俊志主任磁力鐵砧反彈斬斧戰）」
       ================================================================ */
    function activateNextW64Anvil(excludeIdx = -1) {
      if (!w6_4AnvilBlocks.length) return;
      const choices = w6_4AnvilBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w6_4AnvilBlocks.forEach((b, i) => {
        b.anvilActive = (i === nextIdx);
        b.used = !b.anvilActive;
      });
    }

    function triggerW64MagnetAnvil(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 420;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('anvilMagnet', { x: Math.round(bx), y: Math.round(by) });
      }
      w6_4MagnetTimer = 5.8;
      w6_4AxeLocks = Math.max(0, w6_4AxeLocks - 1);
      w6_4AnvilFx = { timer: 1.4, x: (bossRef && !bossRef.dead) ? bossRef.x : 8060 };
      score += 700;
      if (actor) actor.energy = Math.min(100, actor.energy + 18);
      playSfx('ult');
      shakeTime = 0.65;
      flashAlpha = 0.75;
      spawnParticles(bx, by, '#facc15', 26, true);
      shockwaves.push({ x: bx, y: by, r: 22, maxR: 520, alpha: 1, color: '#38bdf8' });

      // 招牌磁力反彈：場上所有正在飛的鐵鎚與火球瞬間反轉，化為黃金反擊彈幕轟向俊志主任！
      let reflected = 0;
      const targetX = (bossRef && !bossRef.dead) ? bossRef.x : 8080;
      const targetY = (bossRef && !bossRef.dead) ? (bossRef.y - bossRef.h * 0.55) : (GROUND_Y - 90);
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        const ang = Math.atan2(targetY - ba.y, targetX - ba.x);
        const spd = 620;
        projectiles.push({
          x: ba.x, y: ba.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          r: 16, bounces: 99, life: 2.2, owner: actor || players[0],
          kind: 'beam', color: '#fde047'
        });
        spawnParticles(ba.x, ba.y, '#38bdf8', 8, true);
        bossAttacks.splice(i, 1);
        reflected++;
      }

      // 黃金大鐵砧天降重擊：破除俊志主任「🔥 熔岩鐵鎚結界」並暈眩 2.8 秒！
      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.hammerForgeShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.8);
        spawnParticles(bossRef.x, bossRef.y - 95, '#f97316', 36, true);
        spawnParticles(bossRef.x, bossRef.y - 95, '#fde047', 24, true);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 80, r: 24, maxR: 320, alpha: 1, color: '#facc15' });
        damageEnemy(bossRef, 6, '🔨 黃金鐵砧磁力反擊 -6！', actor);
      }

      const refNote = reflected > 0 ? `＋反彈 ${reflected} 枚鐵鎚火球` : '';
      if (w6_4AxeLocks <= 0) {
        if (castleAxe) {
          spawnParticles(castleAxe.x + 22, castleAxe.y + 24, '#fde047', 38, true);
          shockwaves.push({ x: castleAxe.x + 22, y: castleAxe.y + 24, r: 20, maxR: 260, alpha: 1, color: '#fde047' });
        }
        addFloatText(bx, by - 26, `🔓 熔岩鎖鏈全斷${refNote}！快衝去斬斷金色斧頭！`, '#fde047');
        showToast(`🔓 磁力鐵砧破盾成功 (${refNote})！斬斧鎖鏈全數熔斷，快趁機衝過去斬斷金色斧頭讓俊志主任墜入熔岩！`, 4000);
      } else {
        addFloatText(bx, by - 26, `🧲 磁力反彈破盾 5.8s${refNote}（斬斧鎖剩 ${w6_4AxeLocks} 道）！`, '#7dd3fc');
        showToast(`🧲 磁力鐵砧啟動！鐵鎚反彈砸爆主任結界 (-6血${refNote})，斬斧還剩 ${w6_4AxeLocks} 道鎖鏈！`, 3600);
      }
      activateNextW64Anvil(blk ? blk.anvilIdx : -1);
    }

    function buildLevelStage6_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      castlePreFireTimer = 1.6;
      w6_4AnvilBlocks = [];
      w6_4MagnetTimer = 0;
      w6_4AxeLocks = 2;
      w6_4HammerCd = 1.8;
      w6_4AnvilFx = { timer: 0, x: 7930 };

      // 1. 忠實還原影片 NES World 6-4 熔岩深淵分佈：
      //    00:04 起點熔岩、00:08 雙熔岩問號火棒台、00:14 低頂迴廊熔岩、00:32 最終熔岩吊橋！
      pits = [
        { x1: 600,  x2: 780 },  // 00:04 起點下樓梯後第一道熔岩
        { x1: 1180, x2: 1360 }, // 00:07 雙熔岩左池（Podoboo 噴火）
        { x1: 1520, x2: 1720 }, // 00:09 雙熔岩右池（Podoboo 噴火）
        { x1: 2700, x2: 2860 }, // 00:14 低頂火棒迴廊中段熔岩（Podoboo 突襲）
        { x1: 7520, x2: 8340 }  // 00:32 最終俊志主任熔岩吊橋大深淵
      ];

      pipes = [];
      piranhaPlants = [];

      // 2. 忠實還原 6-4 灰石天花板（00:12~00:19 低矮壓迫感火棒迴廊、00:28~00:31 躲火低頂道、00:32 吊橋高頂）
      ceilingBlocks = [];
      for (let cx = 0; cx < 8880; cx += BLOCK_SIZE) {
        let ceilRows = 2;
        if (cx >= 1880 && cx <= 3640) ceilRows = 4;      // 00:12 低頂 4 連火棒迴廊
        else if (cx >= 3840 && cx <= 5560) ceilRows = 2; // 00:20 上下交錯火棒大廳
        else if (cx >= 5840 && cx <= 7400) ceilRows = 3; // 00:28 預告火球降落走廊
        for (let r = 0; r < ceilRows; r++) {
          ceilingBlocks.push({ x: cx, y: r * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      // 3. 忠實還原 00:02 開場下樓梯 ＋ 00:28~00:31 三段高低錯落躲火灰石牆
      stairs = [
        // 00:02 起點經典下樓梯
        { x: 40,  y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 184, y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        // 00:28~00:31 預告火球前經典三段高低石台（可躲避水平火球）
        { x: 5820, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 4, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 6260, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 4, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 6700, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 4, h: BLOCK_SIZE * 2, castleStone: true }
      ];

      // 4. 忠實還原影片 6-4 特色：熔岩吊橋上「無上層石台」，展現最純粹刺激的鐵鎚閃避對決！
      platforms = [];
      elevators = [];
      movingPlatforms = [];

      // 5. 00:08 雙熔岩中央唯一問號道具磚 ＋ 競技場左右 2 座「🛡️ 磁力鐵砧答題磚」
      const anv1 = { x: 7660, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossAnvil: true, anvilIdx: 0, anvilActive: true,  used: false, broken: false, bumpY: 0 };
      const anv2 = { x: 8112, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossAnvil: true, anvilIdx: 1, anvilActive: false, used: true,  broken: false, bumpY: 0 };
      w6_4AnvilBlocks = [anv1, anv2];

      blocks = [
        // 00:08 經典雙熔岩中央火棒座正上方的單顆問號道具磚！
        { x: 1416, y: 386, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 00:29 降落走廊補給問號磚
        { x: 7100, y: 410, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        anv1, anv2
      ];

      // 6. 忠實還原影片 6-4 招牌兩大旋轉火棒試煉！
      fireBars = [
        // 00:05~00:10 前段：天花板守門火棒 → 雙熔岩中央地板火棒 → 上岸天花板火棒
        { cx: 1020, cy: 196, count: 6, spacing: 24, angle: 0.5, speed: 1.65, mounted: 'ceiling' },
        { cx: 1440, cy: GROUND_Y - 24, count: 6, spacing: 24, angle: 1.8, speed: -1.65, mounted: 'floor' },
        { cx: 1780, cy: 204, count: 6, spacing: 24, angle: 3.1, speed: 1.7, mounted: 'ceiling' },
        // 00:12~00:19 低頂火棒迴廊（4 連天花板順逆交錯火棒！）
        { cx: 2140, cy: 216, count: 6, spacing: 25, angle: 0.4, speed: 1.75, mounted: 'ceiling' },
        { cx: 2520, cy: 216, count: 6, spacing: 25, angle: 2.2, speed: -1.75, mounted: 'ceiling' },
        { cx: 3040, cy: 216, count: 6, spacing: 25, angle: 1.1, speed: 1.8, mounted: 'ceiling' },
        { cx: 3420, cy: 216, count: 6, spacing: 25, angle: 3.6, speed: -1.8, mounted: 'ceiling' },
        // 00:20~00:26 上下交錯火棒大廳（地板 → 天花板 → 地板 → 天花板 → 地板，5 連節奏穿行！）
        { cx: 4040, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 0.8, speed: 1.75, mounted: 'floor' },
        { cx: 4380, cy: 176, count: 6, spacing: 26, angle: 2.5, speed: -1.75, mounted: 'ceiling' },
        { cx: 4720, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 4.1, speed: 1.8, mounted: 'floor' },
        { cx: 5060, cy: 176, count: 6, spacing: 26, angle: 1.4, speed: -1.8, mounted: 'ceiling' },
        { cx: 5400, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 3.2, speed: 1.85, mounted: 'floor' }
      ];

      // 7. 忠實還原影片 6-4 經典 Podoboo 垂直跳躍熔岩火球（雙熔岩、迴廊缺口、00:36~00:46 吊橋下噴火！）
      lavaJumpers = [
        { x: 1270, y: VIEW_H + 30, vy: 0, wait: 0.4, launchVy: -940, active: false },
        { x: 1620, y: VIEW_H + 30, vy: 0, wait: 1.2, launchVy: -940, active: false },
        { x: 2780, y: VIEW_H + 30, vy: 0, wait: 0.8, launchVy: -820, active: false },
        { x: 7740, y: VIEW_H + 30, vy: 0, wait: 1.0, launchVy: -950, active: false, arenaOnly: true },
        { x: 8080, y: VIEW_H + 30, vy: 0, wait: 2.1, launchVy: -950, active: false, arenaOnly: true }
      ];

      // 8. 經典 6-4 熔岩吊橋與雙鎖金色斧頭
      castleBridge = {
        x: 7520, y: GROUND_Y, w: 780, h: 26,
        segments: 13, collapsing: false, collapsedCount: 0, collapseTimer: 0, intact: true
      };
      castleAxe = {
        x: 8308, y: GROUND_Y - 58, w: 44, h: 52, triggered: false
      };

      // 橋頭助跳彈簧（方便躍過俊志主任或衝去斬斧）
      springs = [
        { x: 7536, y: GROUND_Y, w: 50, h: 34, compress: 0 }
      ];

      checkpoints = [
        { x: 3760, y: GROUND_Y, activated: false, label: '6-4 交錯火棒殿中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '6-4 俊志主任鐵鎚斬斧戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow64(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow64(860,  GROUND_Y - 46, 3);
      addCoinRow64(2280, GROUND_Y - 46, 3);
      addCoinRow64(4180, GROUND_Y - 46, 3);
      addCoinRow64(4860, GROUND_Y - 46, 3);
      addCoinRow64(6040, GROUND_Y - 46, 4);

      // 9. 終極大魔王：6-4 烈焰鐵鎚・俊志主任（46 血・首次會拋出 6-4 招牌旋轉鐵鎚暴雨！）
      enemies = [];
      const bDef = ENEMY_DEFS.w6_4boss2;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w6_4boss2', def: bDef,
        x: 8080, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.35, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false,
        hammerForgeShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6W: 第 25 關「World 7-1 砲彈鐵鎚城」（致敬 NES 7-1 經典場景＋俊志主任「紅綠燈口令＆砲彈節拍反擊戰」）
       ================================================================ */
    function activateNextW71Bell(excludeIdx = -1) {
      if (!w7_1BellBlocks.length) return;
      const cands = [0, 1, 2].filter((idx) => idx !== excludeIdx);
      const nextIdx = cands[Math.floor(Math.random() * cands.length)];
      w7_1BellBlocks.forEach((b, idx) => {
        b.bellActive = (idx === nextIdx);
        b.used = !b.bellActive;
      });
    }

    function triggerW71BellReverse(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 270;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('w71BellReverse', { x: Math.round(bx), y: Math.round(by) });
      }
      w7_1BreakTimer = 6.5;
      w7_1BellFxTimer = 1.8;
      w7_1LightState = 'green';
      w7_1LightTimer = 5.0;
      w7_1LightWarn = 0;
      score += 650;
      if (actor) actor.energy = Math.min(100, actor.energy + 22);
      playSfx('ult');
      shakeTime = 0.6;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#fde047', 34, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 560, alpha: 1, color: '#4ade80' });

      // 將場上彈幕震成金幣雨
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
        spawnParticles(ba.x, ba.y, '#fde047', 6);
        bossAttacks.splice(i, 1);
      }

      // 全場黑鐵砲彈 180° 逆轉變成「黃金追蹤飛彈」轟炸俊志主任！
      let revCount = 0;
      for (const bb of bulletBills) {
        if (bb.dead || bb.reversed) continue;
        bb.reversed = true;
        bb.homing = true;
        bb.owner = actor || players[0];
        bb.speed = 560;
        bb.vx = -bb.vx;
        bb.vy = -120;
        bb.life = 4.5;
        revCount++;
        spawnParticles(bb.x, bb.y, '#fde047', 10, true);
      }
      if (revCount < 2) {
        for (let k = revCount; k < 2; k++) {
          bulletBills.push({
            x: bx + (k === 0 ? -48 : 48),
            y: by - 14,
            w: 50, h: 34,
            vx: k === 0 ? -320 : 320,
            vy: -140,
            dir: k === 0 ? -1 : 1,
            speed: 560,
            reversed: true,
            homing: true,
            owner: actor || players[0],
            animTime: 0,
            dead: false,
            life: 4.5
          });
          revCount++;
        }
      }

      // 額外空降 1 隻防炎黑甲蟲，踩扁踢殼給主任吃連擊！
      const bDefZ = ENEMY_DEFS.buzzy;
      enemies.push({
        id: Math.random().toString(36).slice(2),
        typeKey: 'buzzy', def: bDefZ,
        x: bx < 7930 ? 7720 : 8140, y: 240,
        vx: -bDefZ.speed, vy: 0,
        w: bDefZ.w, h: bDefZ.h,
        hp: 1, maxHp: 1, facing: -1,
        dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
      });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.commandShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.2);
        damageEnemy(bossRef, 6, '🎺 下課鐘聲震波 -6！', actor);
      }

      addFloatText(bx, by - 26, `🎺 下課鐘響 6.5 秒！${revCount} 發黃金砲彈反擊！`, '#4ade80');
      showToast(`🎺 下課鐘聲大反擊！俊志主任破防暈眩 (-6血)，${revCount} 發砲彈 180° 調頭變黃金追蹤飛彈轟炸！`, 3800);
      activateNextW71Bell(blk ? blk.bellIdx : -1);
    }

    function buildLevelStage7_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w7_1BellBlocks = [];
      w7_1LightState = 'green';
      w7_1LightTimer = 5.0;
      w7_1LightWarn = 0;
      w7_1BreakTimer = 0;
      w7_1BellFxTimer = 0;
      w7_1RedPenaltyCd = 0;
      w7_1RedPraiseCd = 0;
      w7_1HammerCd = 2.0;

      // 1. 起點經典紅磚小城堡
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 還原 NES World 7-1 經典深淵配置（搭配大彈簧與高台飛躍）
      pits = [
        { x1: 1120, x2: 1270 },
        { x1: 2340, x2: 2490 },
        { x1: 3760, x2: 3930 },
        { x1: 4780, x2: 5010 },
        { x1: 5940, x2: 6100 },
        { x1: 7020, x2: 7180 }
      ];

      // 3. 綠色水管（x=3420 為經典 7-1 地下金幣密室秘密水管！）
      pipes = [
        { x: 960,  w: 76, h: 92,  secret: false, entered: false, hasPlant: true },
        { x: 3420, w: 76, h: 112, secret: true,  entered: false, hasPlant: false },
        { x: 4520, w: 76, h: 104, secret: false, entered: false, hasPlant: true },
        { x: 5060, w: 76, h: 128, secret: false, entered: false, hasPlant: true }
      ];
      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44, h: 54,
        phase: idx * 1.4,
        rise: 0,
        dead: false
      }));

      // 4. 還原 NES World 7-1 招牌石階（含終點經典 8 階大階梯！）
      stairs = [];
      stairs.push({ x: 460, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      stairs.push({ x: 508, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      stairs.push({ x: 508, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE, h: BLOCK_SIZE });
      for (let h = 0; h < 2; h++) stairs.push({ x: 6220, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      for (let h = 0; h < 3; h++) stairs.push({ x: 6460, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      for (let h = 0; h < 4; h++) stairs.push({ x: 6720, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8456 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 5. 還原 World 7-1 雙層紅磚鐵鎚高台 ＋ 俊志主任司令台競技場三高台
      platforms = [
        { x: 1460, y: 416, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 1860, y: 344, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 2640, y: 376, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 5300, y: 408, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 5340, y: 266, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7580, y: 428, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7860, y: 364, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8140, y: 428, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 6. 問號磚、經典無敵星磚 ＋ 競技場 3 座「🎺 下課鐘節拍磚」
      const bell1 = { x: 7628, y: 280, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossBell71: true, bellIdx: 0, bellActive: false, used: true,  broken: false, bumpY: 0 };
      const bell2 = { x: 7908, y: 218, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossBell71: true, bellIdx: 1, bellActive: true,  used: false, broken: false, bumpY: 0 };
      const bell3 = { x: 8188, y: 280, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossBell71: true, bellIdx: 2, bellActive: false, used: true,  broken: false, bumpY: 0 };
      w7_1BellBlocks = [bell1, bell2, bell3];

      blocks = [
        { x: 720,  y: 410, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 768,  y: 410, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 816,  y: 410, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 2736, y: 420, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2784, y: 420, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  multiCoins: 8, used: false, broken: false, bumpY: 0 },
        { x: 3180, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3228, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 5390, y: 158, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 5438, y: 158, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 6900, y: 380, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        bell1, bell2, bell3
      ];

      // 7. World 7-1 靈魂機關：階梯式「黑鐵砲彈發射台（Bill Blasters）」沿途 6 座 ＋ 競技場左右雙層砲台！
      billBlasters = [
        { x: 580,  y: GROUND_Y - 104, w: 60, h: 104, cd: 1.4, interval: 2.8, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 1320, y: GROUND_Y - 96,  w: 60, h: 96,  cd: 1.7, interval: 2.7, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 1740, y: GROUND_Y - 136, w: 60, h: 136, cd: 1.2, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 2140, y: GROUND_Y - 104, w: 60, h: 104, cd: 2.0, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 6280, y: GROUND_Y - 112, w: 60, h: 112, cd: 1.5, interval: 2.5, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 6520, y: GROUND_Y - 144, w: 60, h: 144, cd: 2.2, interval: 2.5, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 7456, y: GROUND_Y - 104, w: 60, h: 104, cd: 1.5, interval: 2.5, arena: true, dir: 1,  tier: 'lower', active: true,  animState: 'idle', animTimer: 0, fireDir: 1 },
        { x: 8348, y: GROUND_Y - 104, w: 60, h: 104, cd: 2.3, interval: 2.5, arena: true, dir: -1, tier: 'lower', active: true,  animState: 'idle', animTimer: 0, fireDir: -1 },
        { x: 7456, y: GROUND_Y - 196, w: 60, h: 92,  cd: 1.9, interval: 2.5, arena: true, dir: 1,  tier: 'upper', active: false, animState: 'idle', animTimer: 0, fireDir: 1 },
        { x: 8348, y: GROUND_Y - 196, w: 60, h: 92,  cd: 2.7, interval: 2.5, arena: true, dir: -1, tier: 'upper', active: false, animState: 'idle', animTimer: 0, fireDir: -1 }
      ];

      movingPlatforms = [];
      springs = [
        { x: 4680, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 7526, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8288, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4320, y: GROUND_Y, activated: false, label: '7-1 大彈簧鐵鎚中段存檔點' },
        { x: 7360, y: GROUND_Y, activated: false, label: '7-1 俊志主任紅綠燈砲彈戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow71(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow71(1490, 364, 4);
      addCoinRow71(1890, 292, 4);
      addCoinRow71(3980, 444, 4);
      for (let i = 0; i < 6; i++) {
        const t = (i / 5) * 2 - 1;
        coins.push({ x: 4895 + t * 125, y: 256 + t * t * 88, r: 16, collected: false, bob: i * 0.5 });
      }
      addCoinRow71(6320, 340, 4);

      enemies = [];
      function spawnEnemy71(typeKey, x, y = GROUND_Y) {
        const def = ENEMY_DEFS[typeKey];
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed, vy: 0,
          w: def.w, h: def.h,
          hp: def.hp, maxHp: def.hp,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          patrolMinX: x - 110, patrolMaxX: x + 110,
          hammerCd: 1.5 + Math.random() * 0.9,
          hopCd: 2.0 + Math.random() * 1.1
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy71('buzzy', 840);
      spawnEnemy71('buzzy', 1560);
      spawnEnemy71('buzzy', 1980);
      spawnEnemy71('hammerBro', 2780, 376);
      spawnEnemy71('small4', 3260, 330);
      spawnEnemy71('small5', 4060);
      spawnEnemy71('small4', 4940, 310);
      spawnEnemy71('hammerBro', 5420, 408);
      spawnEnemy71('hammerBro', 5480, 266);
      spawnEnemy71('buzzy', 5820);
      spawnEnemy71('buzzy', 6640);
      spawnEnemy71('small5', 6880);

      const bDef = ENEMY_DEFS.w7_1boss2;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w7_1boss2', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0,
        bossJumpTimer: 2.2, dodgeCooldown: 0, attackCooldown: 2.0, counterPending: false,
        commandShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 6Z: 第 26 關「經典 World 7-2（深海珊瑚游泳關＋俊志主任深海氣泡聲納戰）」
       ================================================================ */
    function activateNextW72Sonar(excludeIdx = -1) {
      if (!w7_2SonarBlocks.length) return;
      const choices = w7_2SonarBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w7_2SonarBlocks.forEach((b, idx) => {
        b.sonarActive = (idx === nextIdx);
        b.used = !b.sonarActive;
      });
    }

    function triggerW72SonarBurst(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 250;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('w72SonarBurst', { x: Math.round(bx), y: Math.round(by) });
      }
      w7_2BreakTimer = 6.5;
      w7_2SonarFxTimer = 1.5;
      score += 680;
      if (actor) actor.energy = Math.min(100, actor.energy + 20);
      playSfx('ult');
      shakeTime = 0.58;
      flashAlpha = 0.72;
      spawnParticles(bx, by, '#38bdf8', 30, true);
      shockwaves.push({ x: bx, y: by, r: 22, maxR: 540, alpha: 1, color: '#38bdf8' });
      shockwaves.push({ x: bx, y: by, r: 10, maxR: 340, alpha: 0.9, color: '#fde047' });

      // 將場上所有漂浮水泡瞬間轉化為「🌟 黃金追蹤泡泡彈」轟炸俊志主任！
      let goldCnt = 0;
      for (const ba of bossAttacks) {
        if (ba.kind === 'bubbleOrb') {
          ba.kind = 'goldBubble';
          ba.electric = false;
          ba.speed = 540;
          ba.life = 4.5;
          ba.owner = actor || players[0];
          goldCnt++;
          spawnParticles(ba.x, ba.y, '#fde047', 10, true);
        }
      }
      while (goldCnt < 3) {
        bossAttacks.push({
          kind: 'goldBubble',
          x: bx + (goldCnt - 1) * 52,
          y: by - 16,
          vx: (goldCnt - 1) * 140,
          vy: -160,
          r: 20,
          speed: 540,
          life: 4.5,
          owner: actor || players[0]
        });
        goldCnt++;
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.bubbleShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.6);
        damageEnemy(bossRef, 5, '🫧 深海聲納共振破盾 -5！', actor || players[0]);
      }

      addFloatText(bx, by - 28, `🫧 聲納破盾 6.5 秒！${goldCnt} 顆黃金泡泡彈鎖定轟炸！`, '#7dd3fc');
      showToast(`🫧 深海聲納共振成功！高壓水泡護盾碎裂 6.5 秒，${goldCnt} 顆黃金泡泡彈鎖定轟炸俊志主任！`, 3800);
      activateNextW72Sonar(blk ? blk.sonarIdx : -1);
    }

    function buildLevelStage7_2() {
      inUndergroundSection = false;
      inUnderwaterSection = true;
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w7_2SonarBlocks = [];
      w7_2TideDir = -1;
      w7_2TideTimer = 6.0;
      w7_2BubbleCd = 1.8;
      w7_2BreakTimer = 0;
      w7_2SonarFxTimer = 0;
      w7_2MinionCd = 5.5;

      // 1. 忠實還原 NES World 7-2 三大深海漩渦深淵（雙高牆漩渦 #1、低頂弧形5金幣漩渦 #2、雙高牆6金幣深淵 #3）
      pits = [
        { x1: 2140, x2: 2420, whirlpool: true },
        { x1: 4220, x2: 4540, whirlpool: true },
        { x1: 5480, x2: 5780, whirlpool: true }
      ];

      // 2. 地表出口裝飾綠水管（浮出水面時還原 7-2 晴朗白晝出水畫面）
      pipes = [
        { x: 7360, w: 76, h: 86, secret: false, entered: false, surfaceOnly: true }
      ];
      piranhaPlants = [];

      // 3. 忠實還原影片 World 7-2 珊瑚浮空平台動線 ＋ 地表競技場戰術高台
      platforms = [
        { x: 680,  y: 446, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 1460, y: 446, cols: 2, w: 2 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 2740, y: 318, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 3340, y: 458, cols: 2, w: 2 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 3740, y: 404, cols: 2, w: 2 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 6260, y: 318, cols: 4, w: 4 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 6420, y: 448, cols: 4, w: 4 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 7560, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8160, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 4. 還原影片 World 7-2 珊瑚天井垂岩（漩渦 #1 後垂岩、漩渦 #2 低頂潛水隧道、終點出口上方珊瑚牆）
      ceilingBlocks = [];
      function addCoralCeiling72(startX, cols, rows = 2) {
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            ceilingBlocks.push({
              x: startX + c * BLOCK_SIZE,
              y: 108 + r * BLOCK_SIZE,
              w: BLOCK_SIZE,
              h: BLOCK_SIZE,
              coralStone: true
            });
          }
        }
      }
      addCoralCeiling72(2520, 2, 2);
      addCoralCeiling72(4220, 7, 2);
      addCoralCeiling72(6920, 6, 3);

      // 5. 還原影片 World 7-2 階梯珊瑚壁（包夾三座深海漩渦）＋ 地表經典 8 階紅磚高塔階梯
      stairs = [];
      function addCoralPillar72(x, heightBlocks) {
        for (let h = 0; h < heightBlocks; h++) {
          stairs.push({
            x, y: GROUND_Y - (h + 1) * BLOCK_SIZE,
            w: BLOCK_SIZE, h: BLOCK_SIZE, coralStone: true
          });
        }
      }
      addCoralPillar72(2044, 2);
      addCoralPillar72(2092, 4);
      addCoralPillar72(2420, 4);
      addCoralPillar72(2468, 2);
      addCoralPillar72(4124, 2);
      addCoralPillar72(4172, 3);
      addCoralPillar72(4540, 3);
      addCoralPillar72(4588, 2);
      addCoralPillar72(5432, 5);
      addCoralPillar72(5780, 5);
      addCoralPillar72(6984, 1);
      addCoralPillar72(7032, 2);

      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8440 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 深海補給問號磚 ＋ 競技場高空 3 座「🫧 深海聲納共振答題磚」（踩藍泡泡跳起頂！）
      const sn1 = { x: 7608, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSonar72: true, sonarIdx: 0, sonarActive: false, used: true,  broken: false, bumpY: 0 };
      const sn2 = { x: 7908, y: 210, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSonar72: true, sonarIdx: 1, sonarActive: true,  used: false, broken: false, bumpY: 0 };
      const sn3 = { x: 8208, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSonar72: true, sonarIdx: 2, sonarActive: false, used: true,  broken: false, bumpY: 0 };
      w7_2SonarBlocks = [sn1, sn2, sn3];

      blocks = [
        { x: 1120, y: 376, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2980, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4860, y: 348, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 6040, y: 356, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        sn1, sn2, sn3
      ];

      // 7. 經典深海綠色出口水管（游進去立即浮出晴朗地面迎戰俊志主任！）
      exitPipe = { x: 7080, y: GROUND_Y - 148, w: 96, h: 96, entered: false, underwaterExit: true };

      // 8. 粉紅分支珊瑚景觀
      w2_2Corals = [
        { x: 410,  y: GROUND_Y, h: 126 },
        { x: 1060, y: GROUND_Y, h: 158 },
        { x: 1496, y: 446,      h: 78 },
        { x: 1740, y: GROUND_Y, h: 138 },
        { x: 2786, y: 318,      h: 82 },
        { x: 3120, y: GROUND_Y, h: 136 },
        { x: 3380, y: 458,      h: 118 },
        { x: 3940, y: GROUND_Y, h: 128 },
        { x: 4880, y: GROUND_Y, h: 112 },
        { x: 5040, y: GROUND_Y, h: 132 },
        { x: 6320, y: 318,      h: 84 }
      ];

      waterBubbles = [];
      for (let i = 0; i < 26; i++) {
        waterBubbles.push({
          x: Math.random() * VIEW_W,
          y: 120 + Math.random() * (GROUND_Y - 140),
          r: 3 + Math.random() * 5,
          vy: 28 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2
        });
      }

      movingPlatforms = [];
      springs = [];

      checkpoints = [
        { x: 4040, y: GROUND_Y, activated: false, label: '7-2 深海漩渦中段存檔點', underwater: true },
        { x: 7420, y: GROUND_Y, activated: false, label: '7-2 俊志主任深海氣泡聲納戰存檔點', underwater: false }
      ];
      activeCheckpoint = null;

      // 9. 忠實還原影片 World 7-2 經典海底金幣動線
      coins = [];
      function addCoinRow72(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow72(530,  GROUND_Y - 34, 2);
      addCoinRow72(900,  262, 3);
      addCoinRow72(1240, GROUND_Y - 34, 3);
      addCoinRow72(2236, 444, 3);
      addCoinRow72(3326, 526, 3);
      addCoinRow72(3716, 332, 3);
      [
        [4280, 452], [4330, 502], [4380, 514], [4430, 502], [4480, 452]
      ].forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 16, collected: false, bob: idx * 0.4 });
      });
      addCoinRow72(5586, 386, 3);
      addCoinRow72(5586, 472, 3);

      // 10. 忠實還原 World 7-2 更高密度的深海白魷魚（Blooper）與紅／銀泡泡魚（Cheep-Cheep）魚群！
      enemies = [];
      function spawnEnemy72(typeKey, x, y = GROUND_Y, customHp = null) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed * (typeKey === 'cheepRed' ? 1.15 : 1.0),
          vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.8, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false,
          blooperTimer: 0.5 + Math.random() * 0.8,
          blooperDash: 0
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy72('blooper',   760,  390);
      spawnEnemy72('blooper',   1020, 290);
      spawnEnemy72('blooper',   1520, 350);
      spawnEnemy72('blooper',   1720, 310);
      spawnEnemy72('blooper',   1960, 420);
      spawnEnemy72('blooper',   2320, 300);
      spawnEnemy72('cheepRed',  2540, 290);
      spawnEnemy72('cheepGray', 2680, 240);
      spawnEnemy72('blooper',   2720, 350);
      spawnEnemy72('cheepRed',  3140, 430);
      spawnEnemy72('cheepRed',  3260, 260);
      spawnEnemy72('blooper',   3380, 350);
      spawnEnemy72('cheepRed',  3620, 380);
      spawnEnemy72('cheepGray', 3860, 460);
      spawnEnemy72('cheepGray', 4020, 290);
      spawnEnemy72('cheepRed',  4360, 370);
      spawnEnemy72('cheepRed',  4680, 320);
      spawnEnemy72('cheepRed',  4840, 470);
      spawnEnemy72('blooper',   5280, 290);
      spawnEnemy72('cheepRed',  5580, 350);
      spawnEnemy72('cheepGray', 5660, 460);
      spawnEnemy72('blooper',   5920, 260);
      spawnEnemy72('blooper',   6180, 420);
      spawnEnemy72('cheepRed',  6340, 330);
      spawnEnemy72('cheepRed',  6520, 410);
      spawnEnemy72('cheepGold', 2960, 250);
      spawnEnemy72('cheepGold', 4980, 270);
      spawnEnemy72('cheepGray', 6760, 440);
      spawnEnemy72('cheepGold', 6620, 260);
      spawnEnemy72('blooper',   6840, 310);

      // 7-2 壓軸大魔王：48 血「7-2 深海氣泡大師・俊志主任（bigmonster2）」
      bossRef = spawnEnemy72('w7_2boss2', 8080, GROUND_Y, 48);
      bossRef.bubbleShield = true;

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 6AA: 第 27 關「經典 World 7-3（飛魚狂潮大橋＋俊志主任黃金漁網・飛魚扣殺戰）」
       ================================================================ */
    function activateNextW73Net(excludeIdx = -1) {
      if (!w7_3NetBlocks.length) return;
      const choices = w7_3NetBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w7_3NetBlocks.forEach((b, idx) => {
        b.netActive = (idx === nextIdx);
        b.used = !b.netActive;
      });
    }

    function launchGoldenFishMissile(x, y, actor = players[0], dmg = 3, label = '🏐 黃金飛魚扣殺！') {
      bossAttacks.push({
        kind: 'goldFish',
        x, y,
        vx: (bossRef && bossRef.x < x) ? -320 : 320,
        vy: -240,
        r: 22,
        speed: 640,
        dmg,
        label,
        life: 4.2,
        owner: actor || players[0]
      });
    }

    function triggerW73GoldenNet(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 270;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('w73NetCast', { x: Math.round(bx), y: Math.round(by) });
      }
      w7_3BreakTimer = 6.5;
      w7_3NetFxTimer = 1.6;
      score += 720;
      if (actor) actor.energy = Math.min(100, actor.energy + 20);
      playSfx('ult');
      shakeTime = 0.58;
      flashAlpha = 0.74;
      spawnParticles(bx, by, '#facc15', 32, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 560, alpha: 1, color: '#facc15' });
      shockwaves.push({ x: bx, y: by, r: 12, maxR: 360, alpha: 0.9, color: '#38bdf8' });

      let caughtCnt = 0;
      for (const m of enemies) {
        if (!m.dead && !m.dying && m.def.kind === 'cheepFly' && m.x >= BOSS_ARENA_MIN_X - 80) {
          m.dead = true;
          spawnParticles(m.x, m.y - 20, '#fde047', 14, true);
          launchGoldenFishMissile(m.x, m.y - 20, actor || players[0], 2, '🎣 黃金漁網反彈 -2！');
          caughtCnt++;
        }
      }
      while (caughtCnt < 3) {
        launchGoldenFishMissile(
          bx + (caughtCnt - 1) * 58,
          by - 18,
          actor || players[0],
          2,
          '🎣 黃金飛魚導彈 -2！'
        );
        caughtCnt++;
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.galeShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.8);
        damageEnemy(bossRef, 5, '🎣 黃金漁網破盾 -5！', actor || players[0]);
      }

      addFloatText(bx, by - 28, `🎣 黃金漁網捕獲！${caughtCnt} 尾黃金飛魚追蹤反殺！`, '#fde047');
      showToast(`🎣 黃金漁網啟動！海風護盾碎裂 6.5 秒，${caughtCnt} 尾黃金飛魚導彈鎖定轟炸俊志主任！`, 3800);
      activateNextW73Net(blk ? blk.netIdx : -1);
    }

    function buildLevelStage7_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w7_3NetBlocks = [];
      w7_3FishTimer = 0.85;
      w7_3BossFishTimer = 1.6;
      w7_3GoldFishTimer = 1.9;
      w7_3BreakTimer = 0;
      w7_3NetFxTimer = 0;
      w7_3WaveCd = 2.6;

      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      pits = [
        { x1: 240,  x2: 336 },
        { x1: 640,  x2: 3560 },
        { x1: 3860, x2: 7340 }
      ];

      pipes = [];
      piranhaPlants = [];
      ceilingBlocks = [];

      platforms = [
        { x: 640,  y: 416, cols: 14, w: 14 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [640 + 13 * BLOCK_SIZE] },
        { x: 1420, y: 416, cols: 14, w: 14 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [1420, 1420 + 13 * BLOCK_SIZE] },
        { x: 2220, y: 416, cols: 12, w: 12 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [2220, 2220 + 11 * BLOCK_SIZE] },
        { x: 2940, y: 368, cols: 10, w: 10 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [2940, 2940 + 9 * BLOCK_SIZE] },

        { x: 3960, y: 424, cols: 3,  w: 3 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        { x: 4220, y: 400, cols: 15, w: 15 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [4220, 4220 + 14 * BLOCK_SIZE] },
        { x: 5040, y: 452, cols: 12, w: 12 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [5040, 5040 + 11 * BLOCK_SIZE] },
        { x: 5720, y: 388, cols: 10, w: 10 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [5720, 5720 + 9 * BLOCK_SIZE] },
        { x: 6320, y: 444, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        { x: 6520, y: 444, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        { x: 6720, y: 444, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        { x: 6920, y: 416, cols: 8,  w: 8 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [6920] },

        { x: 7550, y: 432, cols: 3,  w: 3 * BLOCK_SIZE,  h: 24, skyBridge: true, pillars: [] },
        { x: 8170, y: 432, cols: 3,  w: 3 * BLOCK_SIZE,  h: 24, skyBridge: true, pillars: [] }
      ];

      stairs = [];
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 3; s++) {
        const colH = 3 - s;
        for (let h = 0; h < colH; h++) {
          stairs.push({ x: 7304 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      const net1 = { x: 7598, y: 268, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossNet73: true, netIdx: 0, netActive: false, used: true,  broken: false, bumpY: 0 };
      const net2 = { x: 7908, y: 236, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossNet73: true, netIdx: 1, netActive: true,  used: false, broken: false, bumpY: 0 };
      const net3 = { x: 8218, y: 268, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossNet73: true, netIdx: 2, netActive: false, used: true,  broken: false, bumpY: 0 };
      w7_3NetBlocks = [net1, net2, net3];

      blocks = [
        { x: 3156, y: 236, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4520, y: 264, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 5260, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        net1, net2, net3
      ];

      movingPlatforms = [];

      springs = [
        { x: 7500, y: GROUND_Y, w: 50, h: 36, compress: 0, boostVy: -940 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0, boostVy: -940 }
      ];

      checkpoints = [
        { x: 3710, y: GROUND_Y, activated: false, label: '7-3 飛魚長橋中段綠島存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '7-3 俊志主任黃金漁網飛魚扣殺戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow73(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow73(1060, 290, 4);
      addCoinRow73(1680, 286, 5);
      addCoinRow73(2540, 290, 3);
      addCoinRow73(3050, 258, 1);
      addCoinRow73(3360, 258, 3);
      addCoinRow73(4520, 280, 5);
      addCoinRow73(5360, 336, 3);
      addCoinRow73(6310, 326, 6);
      addCoinRow73(6680, 336, 3);

      enemies = [];
      function spawnEnemy73(typeKey, x, y = GROUND_Y, customHp = null) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed, vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.7, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy73('small2', 1120, 416);
      spawnEnemy73('small4', 1860, 340);
      spawnEnemy73('small2', 2580, 416);
      spawnEnemy73('small5', 3220, 368);
      spawnEnemy73('small4', 4480, 320);
      spawnEnemy73('small2', 4740, 400);
      spawnEnemy73('small2', 5340, 452);
      spawnEnemy73('small4', 5980, 310);
      spawnEnemy73('small5', 7060, 416);

      bossRef = spawnEnemy73('w7_3boss2', 8080, GROUND_Y, 50);
      bossRef.galeShield = true;

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 6AB: 第 28 關「經典 World 7-4（雙重三層無限迷宮城堡＋俊志主任迷宮羅盤熔岩戰）」
       ================================================================ */
    function updateW74CompassGlow() {
      if (!w7_4CompassBlocks.length) return;
      const targetIdx = w7_4CompassStep % w7_4CompassBlocks.length;
      w7_4CompassBlocks.forEach((b, idx) => {
        b.compassActive = (idx === targetIdx);
        b.used = !b.compassActive;
      });
    }

    function triggerW74CompassBreak(blk, actor = players[0], fromRemote = false) {
      const bx = blk ? (blk.x + (blk.w || 0) / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 330;
      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('w74CompassBreak', { x: Math.round(bx), y: Math.round(by) });
      }
      w7_4BreakTimer = 6.2;
      w7_4CompassFxTimer = 1.6;
      w7_4CompassStep = (w7_4CompassStep + 1) % 3;
      if (w7_4AxeLocks > 0) w7_4AxeLocks--;
      score += 780;
      if (actor) actor.energy = Math.min(100, actor.energy + 22);
      playSfx('ult');
      shakeTime = 0.6;
      flashAlpha = 0.76;
      spawnParticles(bx, by, '#c084fc', 32, true);
      spawnParticles(bx, by, '#fde047', 24, true);
      shockwaves.push({ x: bx, y: by, r: 24, maxR: 560, alpha: 1, color: '#c084fc' });
      shockwaves.push({ x: bx, y: by, r: 12, maxR: 360, alpha: 0.9, color: '#fde047' });

      // 清除場上所有熔岩火柱與飛來鐵鎚／火球並化為金幣！
      w7_4Geysers = [];
      let clearedBullets = 0;
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        if (ba.kind === 'hammer' || ba.kind === 'castleFire') {
          spawnParticles(ba.x, ba.y, '#fde047', 10, true);
          bossAttacks.splice(i, 1);
          coinCount += 1;
          clearedBullets++;
        }
      }

      // 發射 3 道「🧭 羅盤星光追蹤彈」反轟俊志主任！
      for (let k = 0; k < 3; k++) {
        bossAttacks.push({
          kind: 'goldBubble',
          x: bx + (k - 1) * 56,
          y: by - 14,
          vx: (k - 1) * 150,
          vy: -190,
          r: 20,
          speed: 580,
          life: 4.4,
          owner: actor || players[0]
        });
      }

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.labyrinthShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.5);
        damageEnemy(bossRef, 6, '🧭 迷宮羅盤震爆破盾 -6！', actor || players[0]);
      }

      if (w7_4AxeLocks <= 0) {
        if (castleAxe) {
          spawnParticles(castleAxe.x + 22, castleAxe.y + 24, '#fde047', 36, true);
          shockwaves.push({ x: castleAxe.x + 22, y: castleAxe.y + 24, r: 20, maxR: 260, alpha: 1, color: '#c084fc' });
        }
        addFloatText(bx, by - 30, '🔓 三層羅盤鎖全破！快衝去斬斷金色斧頭！', '#fde047');
        showToast('🔓 三層迷宮羅盤鎖全數解除！快衝到吊橋最右側斬斷金色斧頭，或趁破盾痛擊俊志主任！', 4200);
      } else {
        const nextNames = ['1️⃣ 下層藍羅盤', '2️⃣ 中層綠羅盤', '3️⃣ 上層金羅盤'];
        const nextLbl = nextNames[w7_4CompassStep % 3];
        addFloatText(bx, by - 30, `🧭 羅盤破盾 6.2 秒！剩 ${w7_4AxeLocks} 鎖（下一座：${nextLbl}）`, '#e9d5ff');
        showToast(`🧭 羅盤空間震爆成功！護盾碎裂 6.2 秒（斧頭鎖剩 ${w7_4AxeLocks} 道，下一座請頂【${nextLbl}】）！`, 3800);
      }
      updateW74CompassGlow();
    }

    function buildLevelStage7_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w7_4CompassBlocks = [];
      w7_4AxeLocks = 3;
      w7_4CompassStep = 0;
      w7_4BreakTimer = 0;
      w7_4CompassFxTimer = 0;
      w7_4GeyserCd = 2.6;
      w7_4Geysers = [];
      w7_4HammerCd = 2.2;
      w7_4Maze1Loops = 0;
      w7_4Maze2Loops = 0;

      // 1. 忠實還原影片 World 7-4 熔岩池配置（起點跳台熔岩、迷宮1後雙火棒熔岩、最終大魔王熔岩吊橋）
      pits = [
        { x1: 480,  x2: 880,  lava: true }, // 00:06 起點熔岩池（雙浮台＋跳躍火球）
        { x1: 3180, x2: 3420, lava: true }, // 00:45 迷宮1出口熔岩池 #1（上方懸掛火棒）
        { x1: 3500, x2: 3740, lava: true }, // 00:48 迷宮1出口熔岩池 #2
        { x1: 7500, x2: 8300, lava: true }  // 01:37 最終大魔王熔岩吊橋池
      ];

      pipes = [];
      piranhaPlants = [];

      // 2. 城堡灰石天花板與經典 7-4 低頂垂岩
      ceilingBlocks = [];
      for (let x = 0; x < LEVEL_WIDTH; x += BLOCK_SIZE) {
        ceilingBlocks.push({ x, y: 0, w: BLOCK_SIZE, h: BLOCK_SIZE });
        ceilingBlocks.push({ x, y: BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      function addCeilingDrop74(startX, cols, rows) {
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            ceilingBlocks.push({ x: startX + c * BLOCK_SIZE, y: BLOCK_SIZE * (2 + r), w: BLOCK_SIZE, h: BLOCK_SIZE });
          }
        }
      }
      addCeilingDrop74(880, 3, 2);   // 00:10 起點熔岩後低頂灰岩
      addCeilingDrop74(2980, 3, 1);  // 00:42 迷宮1出口垂岩（避開上層出口，保留 150px 淨空不卡頭）
      addCeilingDrop74(6080, 3, 2);  // 01:21 迷宮2出口垂岩

      // 3. 浮空石台：起點 2 座熔岩跳台 ＋ 兩座三層迷宮分層地板 ＋ 競技場三層階梯跳台（對應 下/中/上 羅盤磚）
      platforms = [
        // 00:07 起點熔岩池上方雙浮台
        { x: 545,  y: 446, cols: 2, w: 2 * BLOCK_SIZE, h: 28, castleStone: true },
        { x: 715,  y: 410, cols: 2, w: 2 * BLOCK_SIZE, h: 28, castleStone: true },

        // 00:15~00:41 第一座三層迷宮（正確路線：下層 → 中層 → 上層）
        { x: 1580, y: 442, cols: 8,  w: 8 * BLOCK_SIZE,  h: 28, castleStone: true }, // 中層前段
        { x: 2040, y: 442, cols: 11, w: 11 * BLOCK_SIZE, h: 28, castleStone: true }, // 中層後段
        { x: 1740, y: 294, cols: 10, w: 10 * BLOCK_SIZE, h: 28, castleStone: true }, // 上層前段
        { x: 2300, y: 294, cols: 14, w: 14 * BLOCK_SIZE, h: 28, castleStone: true }, // 上層出口段

        // 00:45 迷宮1出口雙熔岩池上方跳台
        { x: 3220, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castleStone: true },
        { x: 3540, y: 432, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castleStone: true },

        // 00:50~01:21 第二座三層迷宮（正確路線：下層 → 中層 → 上層）
        { x: 4360, y: 442, cols: 7,  w: 7 * BLOCK_SIZE,  h: 28, castleStone: true }, // 中層前段
        { x: 4840, y: 442, cols: 11, w: 11 * BLOCK_SIZE, h: 28, castleStone: true }, // 中層後段
        { x: 4460, y: 294, cols: 8,  w: 8 * BLOCK_SIZE,  h: 28, castleStone: true }, // 上層前段
        { x: 5200, y: 294, cols: 17, w: 17 * BLOCK_SIZE, h: 28, castleStone: true }, // 上層出口段

        // 01:37 競技場左右與中層戰術石台（方便踩上中層與上層去頂 1下→2中→3上 迷宮羅盤磚！）
        { x: 7560, y: 468, cols: 3, w: 3 * BLOCK_SIZE, h: 24, castleStone: true },
        { x: 8100, y: 468, cols: 3, w: 3 * BLOCK_SIZE, h: 24, castleStone: true },
        { x: 7820, y: 368, cols: 3, w: 3 * BLOCK_SIZE, h: 24, castleStone: true }
      ];

      // 4. 階梯與經典 01:22~01:36 四連 U 型深溝躲火槽（U-Trenches）！
      stairs = [];
      function addStoneCol74(x, hBlocks) {
        for (let h = 0; h < hBlocks; h++) {
          stairs.push({ x, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      // 00:02 起點三階降落台
      addStoneCol74(48, 3);
      addStoneCol74(96, 3);
      addStoneCol74(144, 2);
      addStoneCol74(192, 1);

      // 00:11 熔岩池後上升階梯進入第一迷宮
      addStoneCol74(1140, 1);
      addStoneCol74(1188, 2);
      addStoneCol74(1236, 3);
      addStoneCol74(1284, 3);
      addStoneCol74(1332, 3);

      // 00:42 迷宮1出口落腳石柱
      addStoneCol74(3060, 2);
      addStoneCol74(3108, 2);

      // 01:22~01:36 招牌「四連 U 型深溝躲火槽」（落進溝裡可完美蹲躲水平魔王火球！）
      const uPillars = [
        [6340, 2], [6388, 2],
        // 溝槽 #1 (6436..6532)
        [6532, 2], [6580, 2],
        // 溝槽 #2 (6628..6724)
        [6724, 2], [6772, 2],
        // 溝槽 #3 (6820..6916)
        [6916, 2], [6964, 2],
        // 溝槽 #4 (7012..7108)
        [7108, 2], [7156, 2], [7204, 1]
      ];
      uPillars.forEach(([ux, uh]) => addStoneCol74(ux, uh));

      // 5. 沿途補給問號磚 ＋ 競技場「1️⃣ 下層藍 → 2️⃣ 中層綠 → 3️⃣ 上層金」三層迷宮羅盤答題磚！
      const cp1 = { x: 7608, y: 348, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCompass74: true, compassIdx: 0, compassTier: '1️⃣ 下層藍羅盤', compassCol: '#38bdf8', compassActive: true,  used: false, broken: false, bumpY: 0 };
      const cp2 = { x: 8148, y: 298, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCompass74: true, compassIdx: 1, compassTier: '2️⃣ 中層綠羅盤', compassCol: '#4ade80', compassActive: false, used: true,  broken: false, bumpY: 0 };
      const cp3 = { x: 7868, y: 214, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCompass74: true, compassIdx: 2, compassTier: '3️⃣ 上層金羅盤', compassCol: '#facc15', compassActive: false, used: true,  broken: false, bumpY: 0 };
      w7_4CompassBlocks = [cp1, cp2, cp3];

      blocks = [
        { x: 1000, y: 428, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3820, y: 428, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 6220, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        cp1, cp2, cp3
      ];

      // 6. 還原影片 00:46 迷宮1出口上方懸掛旋轉火棒 ＋ 迷宮2防線火棒
      fireBars = [
        { cx: 3340, cy: 364, angle: 0.4, speed: 2.1, count: 6, spacing: 24 },
        { cx: 3610, cy: 364, angle: 3.1, speed: -2.1, count: 6, spacing: 24 }
      ];

      // 7. 還原影片 00:07 起點熔岩跳躍火球 ＋ 01:36 吊橋熔岩跳躍火球（Podoboo）
      lavaJumpers = [
        { x: 660,  y: VIEW_H + 20, vy: 0, active: false, wait: 0.7, launchVy: -900 },
        { x: 3460, y: VIEW_H + 20, vy: 0, active: false, wait: 1.0, launchVy: -920 },
        { x: 7800, y: VIEW_H + 20, vy: 0, active: false, wait: 1.3, launchVy: -910, arenaOnly: true },
        { x: 8060, y: VIEW_H + 20, vy: 0, active: false, wait: 2.1, launchVy: -910, arenaOnly: true }
      ];

      // 8. 最終熔岩吊橋與金色斧頭（被 3 層迷宮羅盤鎖封印！）
      castleBridge = {
        x: 7500, y: GROUND_Y, w: 800, h: 28,
        segments: 16, intact: true, collapsing: false, collapsedCount: 0, collapseTimer: 0
      };
      castleAxe = {
        x: 8320, y: GROUND_Y - 58, w: 46, h: 52, triggered: false
      };

      movingPlatforms = [];
      springs = [];

      checkpoints = [
        { x: 3980, y: GROUND_Y, activated: false, label: '7-4 第二迷宮入口存檔點' },
        { x: 7420, y: GROUND_Y, activated: false, label: '7-4 俊志主任迷宮羅盤熔岩戰存檔點' }
      ];
      activeCheckpoint = null;

      // 9. 金幣引導動線（微妙提示迷宮正確層級：下→中→上！）
      coins = [];
      function addCoinRow74(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow74(565,  390, 2); // 起點浮台
      addCoinRow74(1620, GROUND_Y - 38, 3); // 迷宮1 下層起點
      addCoinRow74(2120, 392, 3);           // 迷宮1 中層
      addCoinRow74(2580, 244, 3);           // 迷宮1 上層出口
      addCoinRow74(4420, GROUND_Y - 38, 3); // 迷宮2 下層起點
      addCoinRow74(4920, 392, 3);           // 迷宮2 中層
      addCoinRow74(5560, 244, 3);           // 迷宮2 上層出口
      addCoinRow74(6480, GROUND_Y - 40, 1); // U型躲火槽獎勵幣
      addCoinRow74(6868, GROUND_Y - 40, 1);

      // 10. 7-4 壓軸大魔王：52 血「7-4 迷宮大魔導・俊志主任（bigmonster2）」
      enemies = [];
      const bDef = ENEMY_DEFS.w7_4boss2;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w7_4boss2', def: bDef,
        x: 8060, y: GROUND_Y, vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 1.8, counterPending: false,
        labyrinthShield: true
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    function resetGame(keepProgress = false) {
      stopAllVoiceAudios();
      if (typeof disposeLobbyHybrid3DShowcases === 'function') disposeLobbyHybrid3DShowcases();
      const _bhp = document.getElementById('bossHpWrap');
      if (_bhp) _bhp.classList.remove('boss-berserk');
      stopGameOverMusic();
      stopSuccessMusic();
      stopStarMusic(true);
      // 🔒 進關最終鎖關守門員（單人／同機雙人模式：禁止跳過未解鎖關卡或殘留老師跳關傳送點）
      const isTeacherOrVip = teacherUnlocked || (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
      const isPartyPending = !!(window._pendingPartyStage && typeof PARTY_STAGE_META_MAP !== 'undefined' && PARTY_STAGE_META_MAP[window._pendingPartyStage]);
      let preset = keepProgress
        ? (STAGE_START_PRESETS[currentStage] || 's2_start')
        : (teacherSettings.spawnPreset || 's1_start');
      currentStage = resolveStageFromPreset(preset);
      if (!isTeacherOrVip && !(onlineCoop && onlineCoop.inMatch) && !isPartyPending) {
        const stuUnlocked = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
        if (currentStage > stuUnlocked || /_(mid|boss)$/.test(String(preset))) {
          currentStage = Math.min(currentStage, stuUnlocked);
          preset = STAGE_START_PRESETS[currentStage] || 's1_start';
          teacherSettings.spawnPreset = preset;
          saveTeacherSettings();
        }
      }

      const prevPlayers = keepProgress ? players.slice() : [];
      if (onlineCoop.inMatch && Array.isArray(onlineCoop.roster) && onlineCoop.roster.length > 0) {
        players = onlineCoop.roster.map((m, idx) => {
          const pl = createPlayer(idx, m.heroIdx || 0, m.name || `隊員${idx + 1}`);
          pl.peerUid = m.uid || '';
          pl.isRemote = (m.uid !== onlineCoop.myUid);
          if (m.cosmetics && typeof m.cosmetics === 'object') {
            pl.cosmetics = {
              hat: String(m.cosmetics.hat || ''),
              back: String(m.cosmetics.back || ''),
              aura: String(m.cosmetics.aura || ''),
              style: String(m.cosmetics.style || '')
            };
            Object.values(pl.cosmetics).forEach((cid) => { if (cid) getCosmeticOptionalSprite(cid); });
          }
          pl.ch10ArmorId = String(m.armorId || '');
          return pl;
        });
      } else {
        players = gameMode === 2
          ? [createPlayer(0, selectedHeroIdx), createPlayer(1, selectedHeroIdx2)]
          : [createPlayer(0, selectedHeroIdx)];
      }

      const initPow = Number(teacherSettings.startPower || 0);
      const savedCarry = (carriedStageItems && carriedStageItems.active) ? carriedStageItems : null;
      // 一旦進入新關卡即消耗暫存，若本關中途退出或死亡就不會保留
      carriedStageItems = null;
      let carriedLabelsToast = [];
      players.forEach((np, i) => {
        const savedSlot = savedCarry
          ? ((np.peerUid && savedCarry.slots.find((s) => s.peerUid && s.peerUid === np.peerUid)) || savedCarry.slots[i] || null)
          : null;
        if (savedSlot) {
          np.powerState = Math.max(initPow, Number(savedSlot.powerState || 0));
          np.hasShield = !!savedSlot.hasShield || (np.hero.key === 'hero8');
          np.hasBamboo = !!savedSlot.hasBamboo;
          np.hasWings = !!savedSlot.hasWings && !np.hasBamboo;
          if (np.hasBamboo) np.bambooFuel = 100;
          np.energy = Math.min(100, Number(savedSlot.energy || 0));
          if (!np.isRemote && carriedLabelsToast.length === 0) {
            carriedLabelsToast = formatCarriedItemLabels(savedSlot);
          }
        } else if (keepProgress && prevPlayers[i]) {
          const op = prevPlayers[i];
          np.powerState = Math.max(initPow, op.powerState);
          np.hasShield = op.hasShield || (np.hero.key === 'hero8');
          np.hasBamboo = !!op.hasBamboo;
          np.hasWings = !!op.hasWings && !np.hasBamboo;
          if (np.hasBamboo) np.bambooFuel = 100;
          np.energy = Math.min(100, Number(op.energy || 0));
          if (!np.isRemote && carriedLabelsToast.length === 0) {
            carriedLabelsToast = formatCarriedItemLabels(op);
          }
        } else {
          np.powerState = initPow;
        }
        np.targetScale = np.powerState >= 1 ? SCALE_BIG : SCALE_SMALL;
        np.visualScale = np.targetScale;
      });
      player = getLocalPlayer() || players[0];
      const _localWardrobe = getStudentWardrobe();
      players.forEach((pl) => {
        if (!pl.isRemote) {
          pl.cosmetics = { ..._localWardrobe.equipped };
          Object.values(pl.cosmetics).forEach((cid) => { if (cid) getCosmeticOptionalSprite(cid); });
          const _locAr = (typeof getEquippedCh10Armor === 'function') ? getEquippedCh10Armor(currentStudent) : null;
          pl.ch10ArmorId = _locAr ? _locAr.id : '';
        } else if (!pl.cosmetics) {
          pl.cosmetics = { hat: '', back: '', aura: '', style: '' };
        }
        const initCombat = getPlayerCombatStats(pl);
        pl.maxHp = initCombat.maxHp;
        pl.hp = initCombat.maxHp;
        pl.regenTimer = 5.0;
      });
      if (onlineCoop.inMatch) {
        startOnlineCoopMatchSync();
      }

      playerKeys.forEach((k) => { k.left = k.right = k.up = k.down = k.attack = false; });
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      joyInputs.forEach((j) => { j.active = false; j.x = 0; j.y = 0; j.upTriggered = false; });

      camX = 0;
      if (!keepProgress) {
        score = 0;
        coinCount = 0;
        quizStreak = 0;
        runQuizStats = { total: 0, correct: 0, wrong: 0, wrongs: [], history: [] };
      }
      timeLeft = Number(teacherSettings.timeLimit || LEVEL_TIME_LIMIT);
      shakeTime = 0;
      flashAlpha = 0;
      hitStopTimer = 0;
      quizLocked = false;
      if (quizResolveTimer) { clearTimeout(quizResolveTimer); quizResolveTimer = null; }
      lastRunSummary = null;
      rainbowBridges = [];
      miniBots = [];
      activeCheckpoint = null;
      bossPhase2 = false;
      bossReviveUsed = false;
      contraRoadReviveUsed = false;
      contraRoadReviveFails = 0;
      bossSummonCd = 0;
      bossSupply20Spawned = false;
      bossSupply10Spawned = false;
      bonusRoom = { active: false, timer: 0, coins: [], qblock: null, returnX: 0, returnY: 0, pipeRef: null };
      sunflowerSpawnsLeft = 2;
      fireFlowerSpawnsLeft = 1;
      bossArenaLocked = false;
      bossIntroDone = false;
      bossIntroTimer = 0;
      bossFightTimer = 0;
      bossUltUsed = false;
      cutIn.active = false;
      cutIn.actor = null;
      bossCutIn.active = false;
      activeQuiz = null;
      flagAnim.active = false;
      flagAnim.phase = 'slide';
      flagAnim.flagY = 165;
      flagAnim.timer = 0;

      initSkyCloudSeeds();
      initPropTreeSeeds();
      initPropHillSeeds();
      if (onlineCoop.inMatch) {
        const origRandom = Math.random;
        let seed = ((Number(onlineCoop.roomCode) || 1234) * 1337 + currentStage * 97) >>> 0;
        Math.random = function () {
          seed = (seed + 0x6D2B79F5) >>> 0;
          let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        try {
          if (currentStage === 53 && typeof buildLevelStage14_1 === 'function') buildLevelStage14_1();
          else if (currentStage === 52 && typeof buildLevelStage13_4 === 'function') buildLevelStage13_4();
        else if (currentStage === 53 && typeof buildLevelStage14_1 === 'function') buildLevelStage14_1();
        else if (currentStage === 52 && typeof buildLevelStage13_4 === 'function') buildLevelStage13_4();
        else if (currentStage === 51 && typeof buildLevelStage13_3 === 'function') buildLevelStage13_3();
          else if (currentStage === 50 && typeof buildLevelStage13_2 === 'function') buildLevelStage13_2();
          else buildLevel();
        } finally {
          Math.random = origRandom;
        }
      } else {
        if (currentStage === 51 && typeof buildLevelStage13_3 === 'function') buildLevelStage13_3();
        else if (currentStage === 50 && typeof buildLevelStage13_2 === 'function') buildLevelStage13_2();
        else buildLevel();
      }
      enemies.forEach((e, idx) => { e._syncIdx = idx; });
      blocks.forEach((b, idx) => { b._syncIdx = idx; });
      coins.forEach((c, idx) => { c._syncIdx = idx; });

      // 🛍️ 套用並消耗學生於「道具商城」裝備的開場特殊道具
      activeRunBuffs = { magnet: false, doubleCoin: false };
      let shopAppliedNames = [];
      if (!keepProgress && currentStudent && Array.isArray(currentStudent.equippedItems) && currentStudent.equippedItems.length > 0) {
        const usedIds = currentStudent.equippedItems.slice();
        currentStudent.equippedItems = [];
        saveStudentSession(currentStudent);
        if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
          cloudStudentApi({
            action: 'shopSync',
            account: currentStudent.account,
            bankCoins: Number(currentStudent.bankCoins || 0),
            equippedItems: []
          }, 6000).catch(() => {});
        }
        usedIds.forEach((itemId) => {
          const itemDef = SHOP_ITEMS.find((it) => it.id === itemId);
          if (itemDef) shopAppliedNames.push(`${itemDef.icon}${itemDef.name}`);
          if (itemId === 'big') {
            players.forEach((p) => { p.powerState = Math.max(1, p.powerState); p.targetScale = SCALE_BIG; p.visualScale = SCALE_BIG; });
          } else if (itemId === 'fire') {
            players.forEach((p) => { p.powerState = 2; p.targetScale = SCALE_BIG; p.visualScale = SCALE_BIG; });
          } else if (itemId === 'shield') {
            players.forEach((p) => { p.hasShield = true; });
          } else if (itemId === 'time') {
            if (timeLeft < 9000) timeLeft += 60;
          } else if (itemId === 'magnet') {
            activeRunBuffs.magnet = true;
          } else if (itemId === 'battery') {
            players.forEach((p) => { p.energy = 100; });
          } else if (itemId === 'star') {
            players.forEach((p) => { p.starTimer = Math.max(p.starTimer, 10.0); p.invulnTimer = Math.max(p.invulnTimer, 10.0); });
          } else if (itemId === 'doubleCoin') {
            activeRunBuffs.doubleCoin = true;
          }
        });
      }

      // 🛡️ 第 10 章戰術防具開場特效（傳說裝甲自帶開場 1 層能量護盾！）
      if (typeof isContraStage === 'function' && isContraStage() && typeof getEquippedCh10Armor === 'function') {
        const eqAr = getEquippedCh10Armor(currentStudent);
        if (eqAr) {
          if (eqAr.startShield) {
            players.forEach((p) => { if (p && !p.isRemote) p.hasShield = true; });
          }
          shopAppliedNames.push(`${eqAr.icon}${eqAr.name}(-${eqAr.dmgReducePct}%)`);
        }
      }

      // 套用老師後台魔王血量難度倍率
      const hpMult = Number(teacherSettings.bossHpMult || 1);
      if (bossRef && hpMult !== 1) {
        bossRef.maxHp = Math.max(3, Math.round(bossRef.maxHp * hpMult));
        bossRef.hp = bossRef.maxHp;
      }
      bossUltsRemaining = (currentStage >= 2) ? 3 : 1;
      bossUltNextHp = bossRef
        ? ((currentStage >= 2) ? Math.round(bossRef.maxHp * 0.8) : Math.round(bossRef.maxHp * 0.6))
        : 6;
      activeBossUltType = 1;
      bossUltQuizState = { active: false, target: 3, streak: 0 };

      // 執行老師後台跳關傳送點
      let jumpToast = '';
      if (preset.endsWith('_mid')) {
        const cp = checkpoints[0];
        if (cp) {
          cp.activated = true;
          activeCheckpoint = cp;
          players.forEach((p, idx) => { p.x = cp.x - idx * 46; p.y = ((currentStage === 6 || currentStage === 26) ? 340 : (cp.y || GROUND_Y)); });
          camX = Math.max(0, cp.x - VIEW_W * 0.35);
          jumpToast = `🚩 已跳關至「${cp.label}」！`;
        }
      } else if (preset.endsWith('_boss')) {
        if (currentStage === 2 || currentStage === 14) {
          inUndergroundSection = false;
          if (exitPipe) exitPipe.entered = true;
        }
        if (currentStage === 6 || currentStage === 26) {
          inUnderwaterSection = false;
          if (exitPipe) exitPipe.entered = true;
        }
        const cp = checkpoints[1] || checkpoints[0];
        if (cp) {
          cp.activated = true;
          activeCheckpoint = cp;
        }
        const bossSpawnX = (currentStage === 17 || currentStage === 25) ? (BOSS_ARENA_MIN_X + 125) : (BOSS_ARENA_MIN_X + 35);
        players.forEach((p, idx) => { p.x = bossSpawnX + ((currentStage === 17 || currentStage === 25) ? idx * 36 : -idx * 46); p.y = GROUND_Y; });
        camX = BOSS_ARENA_CAM_X;
        if (currentStage === 53) {
          inUnderwaterSection = false;
          contraState.weapon = 'S'; contraState.rapid = true;
          if (contraState.stage13) { contraState.stage13.scrollDist = contraState.stage13.bossTriggerDist - 80; contraState.stage13.introTimer = 0; contraState.stage13.bulletTimeGauge = 100; }
          players.forEach((p) => { if (p) p.swordLv = Math.max(2, p.swordLv || 1); });
          jumpToast = '🐲 已跳關至第 53 關（14-1）大魔王【時空裂縫守門龍・魔導機械巨龍】！按 ⚔️ 彈反 3 顆巨型火球破除龍鱗護盾！';
        } else if (currentStage === 52) {
          inUnderwaterSection = false;
          contraState.weapon = 'S'; contraState.rapid = true;
          if (contraState.stage13) { contraState.stage13.scrollDist = contraState.stage13.bossTriggerDist - 80; contraState.stage13.introTimer = 0; contraState.stage13.bombs = 3; }
          jumpToast = '☠️ 已跳關至第 52 關（13-4）最終大魔王【雙魔合體星際母艦】！四階段地獄死鬥，救出小武老師領寒假作業！';
        } else if (currentStage === 52) {
        playSfx('bossWarn');
        showToast('🚀 13-4 零作業要塞・終極艦橋啟動！最高難度地獄級突圍，轟爆雙魔合體星際母艦救回小武老師！', 5200);
      } else if (currentStage === 51) {
          inUnderwaterSection = false;
          contraState.weapon = 'S'; contraState.rapid = true;
          if (contraState.stage13) { contraState.stage13.scrollDist = contraState.stage13.bossTriggerDist - 80; contraState.stage13.introTimer = 0; contraState.stage13.bombs = 3; }
          jumpToast = '💠 已跳關至第 51 關（13-3）幾何能源總核・圓心角魔方矩陣決戰！擊破角度水晶、閃避 180° 半圓雷射！';
        } else if (currentStage === 50) {
          inUnderwaterSection = false;
          contraState.weapon = 'S'; contraState.rapid = true;
          if (contraState.stage13) { contraState.stage13.scrollDist = contraState.stage13.bossTriggerDist - 80; contraState.stage13.introTimer = 0; contraState.stage13.bombs = 2; }
          jumpToast = '🤖 已跳關至第 50 關（13-2）零重力防衛核心・磁暴雙臂機甲決戰！注意極性發電機與 35 秒狂暴倒數！';
        } else if (currentStage === 49) {
          inUnderwaterSection = false;
          contraState.weapon = 'S'; contraState.rapid = true;
          if (contraState.stage13) { contraState.stage13.scrollDist = contraState.stage13.bossTriggerDist - 120; contraState.stage13.introTimer = 0; contraState.stage13.bombs = 6; }
          jumpToast = '🛰️ 已跳關至第 49 關（13-1）軌道攔截衛星・雙子砲台決戰！按 [E/C] 發射🌟星際震盪彈清彈！';
        } else if (currentStage === 48) {
          inUnderwaterSection = false;
          contraState.weapon = 'S'; contraState.rapid = true;
          if (contraState.stage12) contraState.stage12.grenades = 20;
          camX = 9200;
          players.forEach((p, idx) => { p.x = 9650 + idx * 80; p.y = GROUND_Y; p.inSlugVehicle = true; });
          jumpToast = '🌋 已跳關至第 48 關（12-4）遺跡崩塌逃亡戰後段！油桶炸退巨型鑽頭車衝出曙光！';
        } else if (currentStage === 47) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          if (contraState.stage12) contraState.stage12.grenades = 15;
          jumpToast = '📖 已跳關至第 47 關（12-3）「國語課本大魔王最終決戰」！射破錯別字石牌或打斷毛筆／印章掀開護盾，趁【合書芯】狂轟 2.5 倍破防傷害！';
        } else if (currentStage === 46) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          if (contraState.stage12) contraState.stage12.grenades = 15;
          jumpToast = '🚁 已跳關至第 46 關（12-2）「遺跡重裝武裝直升機決戰」！已配發【S 五向散彈＋15 顆手榴彈】，按 E/C 丟手榴彈並引爆油桶破防！';
        } else if (currentStage === 45) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          if (contraState.stage12) contraState.stage12.grenades = 15;
          jumpToast = '🚜 已跳關至第 45 關（12-1）「遺跡重裝叢林坦克決戰」！已配發【S 五向散彈槍＋15 顆手榴彈】，看準油桶炸下去，思進老師與俊志主任正在實況轉播！';
        } else if (currentStage === 44) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🫀 已跳關至第 44 關（11-4）「異形母巢終極心臟決戰」！已配發【S 五向散彈槍＋R 射速加倍】，趁肋骨護甲全開打出 1.45 倍破防集中火力！';
        } else if (currentStage === 43) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🚪 已跳關至第 43 關（11-3）「機庫裝甲核心閘門決戰」！已配發【S 五向散彈槍＋R 射速加倍】，閉門防禦減傷 0.45 倍、趁核心全開打出 1.4 倍破防集中輸出！';
        } else if (currentStage === 42) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🤖 已跳關至第 42 關（11-2）「巨型重裝火焰機甲決戰」！已配發【S 五向散彈槍＋R 射速加倍】，跳上高台閃避烈焰噴射，趁過熱散熱期打出 1.35 倍破防輸出！';
        } else if (currentStage === 41) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          if (contraState.snowTank) contraState.snowTank.dead = true;
          jumpToast = '🛸 已跳關至第 41 關（11-1）「浮空幽浮母艦決戰」！已配發【S 五向散彈槍＋R 射速加倍】，小心空投小飛碟與垂直猩紅電漿光柱！';
        } else if (currentStage === 40) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🫀 已跳關至第 40 關（10-4）「異星機械心臟決戰」！魔鬼教頭與俊志主任正抓著哭哭的小武老師！集火轟爆異星心臟！';
        } else if (currentStage === 39) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🗿 已跳關至第 39 關（10-3）「異星機械魔像決戰」！已配發【S 五向散彈槍＋R 射速加倍】，閃避雙能量爪與烈焰吐息！';
        } else if (currentStage === 38) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🤖 已跳關至第 38 關（10-2）「基地主控核心決戰」！已配發【S 五向散彈槍＋R 射速加倍】，小心高傷雷射與散彈！';
        } else if (currentStage === 37) {
          inUnderwaterSection = false;
          contraState.weapon = 'S';
          contraState.rapid = true;
          jumpToast = '🌴 已跳關至第 37 關（10-1）「要塞防禦牆決戰」！已配發【S 五向散彈槍＋R 射速加倍】，轟爆中央紅色核心破門通關！';
        } else if (currentStage === 36) {
          inUnderwaterSection = false;
          jumpToast = '❄️ 已跳關至第 36 關（9-4）「主任極凍洩洪閘門冰封大決戰」！熔岩漲潮時跳上高台撞開【❄️ 極凍洩洪閘門】冰封全場與主任！';
        } else if (currentStage === 35) {
          inUnderwaterSection = false;
          jumpToast = '🏀 已跳關至第 35 關（9-3）「主任城堡跳板空中灌籃破城戰」！踩【🟢 超級綠彈簧】飛上藍天撞破【⚡ 破城重錘光球】灌籃砸爆城樓！';
        } else if (currentStage === 34) {
          inUnderwaterSection = true;
          jumpToast = '🪞 已跳關至第 34 關（9-2）「主任水晶鏡面折射雷射破陣戰」！躲在珊瑚長橋上下穿梭，趁蓄力時啟動【🪞 水晶反光板】180° 折射破盾！';
        } else if (currentStage === 33) {
          inUnderwaterSection = true;
          jumpToast = '💦 已跳關至第 33 關（9-1）「主任上下倒掛水管反向沖飛戰」！對抗上下水流，衝撞主任正對面的【🌟 黃金水壓閥門】把主任沖飛破盾！';
        } else if (currentStage === 32) {
          jumpToast = '🌟 已跳關至第 32 關（8-4）「星光解封＋水火雙重奏最終戰」！頂發光星光水晶召喚魔法少女「萁」聯手破盾，或趁淹水模式猛攻斬斧！';
        } else if (currentStage === 31) {
          jumpToast = '⚾ 已跳關至第 31 關（8-3）「俊志主任全壘打＋頂磚震落戰」！揮擊反彈【🌟 黃金鐵鎚】全壘打，或鑽到主任腳下【頂紅磚震落】破盾爆打！';
        } else if (currentStage === 30) {
          jumpToast = '🏐 已跳關至第 30 關（8-2）「俊志主任大彈簧排球殺球戰」！踩左右大彈簧起跳把【🏐 黃金排球】殺回天空擊落教官雲！';
        } else if (currentStage === 29) {
          jumpToast = '🚦 已跳關至第 29 關（8-1）「俊志主任口哨紅綠燈攻防戰」！綠燈猛攻、紅燈立正別動，乖乖站好就讓主任暈眩破防！';
        } else if (currentStage === 28) {
          jumpToast = '🧭 已跳關至第 28 關（7-4）「俊志主任迷宮羅盤熔岩戰」！依【1️⃣下→2️⃣中→3️⃣上】頂發光羅盤磚破盾解鎖斧頭，小心熔岩預告火柱！';
        } else if (currentStage === 27) {
          jumpToast = '🎣 已跳關至第 27 關（7-3）「俊志主任黃金漁網飛魚扣殺戰」！空中踩爆「🌟 黃金飛魚」直接扣殺破盾，或頂發光漁網燈塔磚把全場飛魚一網反擊！';
        } else if (currentStage === 26) {
          jumpToast = '🫧 已跳關至第 26 關（7-2）「俊志主任深海氣泡聲納戰」！踩藍泡泡當空中跳板頂發光聲納磚，震碎護盾並將全場泡泡化成黃金追蹤彈！';
        } else if (currentStage === 25) {
          jumpToast = '🚦 已跳關至第 25 關（7-1）「俊志主任紅綠燈砲彈節拍戰」！紅燈別動拿能量，趁綠燈頂發光下課鐘磚把砲彈 180° 反彈轟爆主任！';
        } else if (currentStage === 24) {
          jumpToast = '🔨 已跳關至第 24 關（6-4）「俊志主任鐵鎚反彈斬斧戰」！閃躲鐵鎚暴雨，頂發光磁力鐵砧磚反砸主任並熔斷斬斧鎖鏈！';
        } else if (currentStage === 23) {
          jumpToast = '⚡ 已跳關至第 23 關（6-3）「俊志主任雷霆彈跳戰」！閃躲震地波、踩大彈簧頂高空避雷磚答題召雷破盾並觸發流星扣殺！';
        } else if (currentStage === 22) {
          jumpToast = '💦 已跳關至第 22 關（6-2）「俊志主任水管奇襲戰」！閃躲水管突襲水球，頂發光閥門磚答題噴出高壓水柱沖飛主任破盾！';
        } else if (currentStage === 21) {
          jumpToast = '🔦 已跳關至第 21 關（6-1）「俊志主任星夜巡堂戰」！紅光掃到要蹲下靜止，頂發光反光鏡磚發射黃金聚光燈破盾！';
        } else if (currentStage === 20) {
          jumpToast = '⏱️ 已跳關至第 20 關（5-4）「烈焰時鐘逆轉戰」！搭移動踏板頂齒輪磚逆轉 12 連超長火棒反斬魔王，解鎖斬斧！';
        } else if (currentStage === 19) {
          jumpToast = '✈️ 已跳關至第 19 關（5-3）「空戰氣流接力戰」！搭移動踏板頂發光空襲信標破盾，空中連踩黑砲彈反彈轟爆魔王！';
        } else if (currentStage === 18) {
          jumpToast = '🔨 已跳關至第 18 關（5-2）「彈簧鐵鎚扣殺戰」！踩超級大彈簧頂高空發光閃電磚答題破盾，施展天降扣殺轟爆魔王！';
        } else if (currentStage === 17) {
          jumpToast = '📡 已跳關至第 17 關（5-1）「砲彈反擊雷達戰」！踩黑砲彈當跳板、頂發光雷達磚答題把全場砲彈 180° 反彈轟爆魔王！';
        } else if (currentStage === 16) {
          jumpToast = '🔮 已跳關至第 16 關（4-4）「迷宮幻影斬斧戰」！跳上迷宮石台頂翠綠真符文磚答題破幻，解開假斧頭結界！';
        } else if (currentStage === 15) {
          jumpToast = '🍄 已跳關至第 15 關（4-3）「巨菇孢子風暴戰」！踩彈性巨菇高跳頂黃金風扇磚，逆風吹飛孢子重創魔王！';
        } else if (currentStage === 14) {
          jumpToast = '🌀 已跳關至第 14 關（4-2）「時空傳送門戰神」！搭兩側電梯頂干擾磚震飛黑甲魔王，或踢黑甲殼破防！';
        } else if (currentStage === 13) {
          jumpToast = '⚡ 已跳關至第 13 關（4-1）「氣象雷雲空襲戰」！頂發光避雷答題磚召雷擊落魔鬼教頭的雷雲！';
        } else if (currentStage === 12) {
          jumpToast = '❄️ 已跳關至第 12 關（3-4）「冰霜滅火斬斧戰」！踩移動浮台頂冰霜磚答題熄滅雙火棒並解開斧頭火牆！';
        } else if (currentStage === 11) {
          jumpToast = '⚖️ 已跳關至第 11 關（3-3）「天平砝碼反擊戰」！跳上被抬高的天平盤頂發光磚答題彈飛魔王！';
        } else if (currentStage === 10) {
          jumpToast = '🐢 已跳關至第 10 關（3-2）「龜殼保齡球衝鋒戰」！踩空降綠龜踢殼破甲，或頂星光磚變無敵星撞爆他！';
        } else if (currentStage === 9) {
          jumpToast = '🌟 已跳關至第 9 關（3-1）「影分身點名戰」！小心旋轉鐵鎚，頂發光星光磚答題破除分身！';
        } else if (currentStage === 8) {
          jumpToast = '🔐 已跳關至第 8 關（2-4）「三鎖封印斬斧戰」！踩移動浮台頂發光金鑰磚答題解鎖斬橋！';
        } else if (currentStage === 7) {
          jumpToast = '🎯 已跳關至第 7 關（2-3）「黃金砲台破防戰」！搶頂發光砲台磚答題發射向日葵巨砲！';
        } else if (currentStage === 6) {
          jumpToast = '🐙 已跳關至第 6 關（2-2）「深海霸主・魔鬼教頭」地表決戰！擊倒後爬上 8 階高塔拉旗！';
        } else if (currentStage === 5) {
          jumpToast = '⚡ 已跳關至第 5 關（2-1）「魔鬼教頭最終對決」！擊倒 24 血教鞭魔神並衝向 8 階高塔拉旗！';
        } else if (currentStage === 4) {
          jumpToast = '🌋 已跳關至第 4 關「熔岩橋最終對決」！衝過去斬斷金色斧頭或擊倒 40 血魔鬼教頭！';
        } else if (currentStage === 3) {
          jumpToast = '⚔️ 已跳關至第 3 關「3 隻 10 血中怪＋30 血魔王」大亂鬥現場！';
        } else if (currentStage === 2) {
          jumpToast = '👑 已跳關至第 2 關「巨大化魔鬼教頭」決戰現場！';
        } else {
          jumpToast = '👹 已跳關至第 1 關「魔鬼教頭」決戰現場！';
        }
      } else if (currentStage === 28) {
        players.forEach((p, idx) => { p.x = 110 - idx * 28; p.y = GROUND_Y - BLOCK_SIZE * 3; });
      } else if (currentStage === 27) {
        players.forEach((p, idx) => { p.x = 165 - idx * 40; p.y = GROUND_Y; });
      } else if (currentStage === 26) {
        players.forEach((p, idx) => { p.x = 180 - idx * 44; p.y = 320; });
      } else if (currentStage === 25) {
        players.forEach((p, idx) => { p.x = 220 - idx * 44; p.y = GROUND_Y; });
      } else if (currentStage === 24) {
        players.forEach((p, idx) => { p.x = 120 - idx * 32; p.y = GROUND_Y - BLOCK_SIZE * 2; });
      } else if (currentStage === 23) {
        players.forEach((p, idx) => { p.x = 220 - idx * 44; p.y = GROUND_Y; });
      } else if (currentStage === 22) {
        players.forEach((p, idx) => { p.x = 220 - idx * 44; p.y = GROUND_Y; });
      } else if (currentStage === 21) {
        players.forEach((p, idx) => { p.x = 220 - idx * 44; p.y = GROUND_Y; });
      } else if (currentStage === 20) {
        players.forEach((p, idx) => { p.x = 100 + idx * 42; p.y = GROUND_Y - BLOCK_SIZE * 2; });
      } else if (currentStage === 19) {
        players.forEach((p, idx) => { p.x = 180 - idx * 44; p.y = GROUND_Y; });
      } else if (currentStage === 18) {
        players.forEach((p, idx) => { p.x = 165 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 17) {
        players.forEach((p, idx) => { p.x = 165 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 16) {
        players.forEach((p, idx) => { p.x = 100 + idx * 42; p.y = GROUND_Y - BLOCK_SIZE * 2; });
      } else if (currentStage === 15) {
        players.forEach((p, idx) => { p.x = 175 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 13) {
        players.forEach((p, idx) => { p.x = 165 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 12) {
        players.forEach((p, idx) => { p.x = 100 + idx * 42; p.y = GROUND_Y - BLOCK_SIZE * 2; });
      } else if (currentStage === 11) {
        players.forEach((p, idx) => { p.x = 175 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 10) {
        players.forEach((p, idx) => { p.x = 165 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 9) {
        players.forEach((p, idx) => { p.x = 165 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 8) {
        players.forEach((p, idx) => { p.x = 100 + idx * 42; p.y = GROUND_Y - BLOCK_SIZE * 2; });
      } else if (currentStage === 7) {
        players.forEach((p, idx) => { p.x = 165 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 6) {
        players.forEach((p, idx) => { p.x = 180 - idx * 44; p.y = 300; });
      } else if (currentStage === 5) {
        players.forEach((p, idx) => { p.x = 175 - idx * 42; p.y = GROUND_Y; });
      } else if (currentStage === 4) {
        players.forEach((p, idx) => { p.x = 110 + idx * 42; p.y = GROUND_Y - BLOCK_SIZE * 2; });
      } else if (currentStage === 3) {
        players.forEach((p, idx) => { p.x = 190 - idx * 46; p.y = GROUND_Y; });
      }

      // 跳關支援裝備配發
      if (!preset.endsWith('_start') && teacherSettings.jumpGear !== 'none') {
        players.forEach((p) => {
          if (teacherSettings.jumpGear === 'fire') {
            p.powerState = 2;
          } else {
            p.powerState = Math.max(1, p.powerState);
          }
          p.targetScale = SCALE_BIG;
          p.visualScale = SCALE_BIG;
          p.hasShield = true;
        });
      }

      stopMenuMusic();
      gameState = 'playing';
      document.getElementById('startOverlay').style.display = 'none';
      document.getElementById('endModal').style.display = 'none';
      document.getElementById('quizModal').style.display = 'none';
      document.getElementById('bossHpWrap').style.display = 'none';
      document.getElementById('hud').style.display = 'flex';
      document.getElementById('hudP1Tag').style.display = gameMode === 2 ? 'inline-block' : 'none';
      document.getElementById('hudP2Box').style.display = gameMode === 2 ? 'flex' : 'none';
      const isTouchCapable = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      const hideTouch = (teacherSettings.hideTouch === 'auto' || teacherSettings.hideTouch === undefined)
        ? (!isTouchCapable && gameMode === 1)
        : !!teacherSettings.hideTouch;
      document.getElementById('touchControls').style.display = (!hideTouch && gameMode === 1) ? 'flex' : 'none';
      document.getElementById('touchControls2P').style.display = (!hideTouch && gameMode === 2) ? 'flex' : 'none';
      document.getElementById('btnPause').textContent = '❚❚';
      hudLastTimeSec = -1;
      hudLastProg = -1;

      const stTag = document.getElementById('hudStageTag');
      if (stTag) {
        const [tagTxt, tagCol] = STAGE_HUD_META[currentStage] || STAGE_HUD_META[1];
        const dMode = (teacherSettings && teacherSettings.difficultyMode) || 'standard';
        stTag.textContent = dMode === 'demon' ? `${tagTxt}・🔥魔鬼` : (dMode === 'easy' ? `${tagTxt}・🌱輕鬆` : tagTxt);
        stTag.style.color = dMode === 'demon' ? '#fb7185' : tagCol;
      }
      updateHud();
      playBgm(true);
      if (carriedLabelsToast.length > 0) {
        setTimeout(() => {
          showToast(`🎒 延續上一關過關裝備：${carriedLabelsToast.join('、')}！`, 3600);
        }, shopAppliedNames.length > 0 ? 1100 : 450);
      }
      if (shopAppliedNames.length > 0) {
        setTimeout(() => {
          showToast(`🛍️ 開場神裝已啟動：${shopAppliedNames.join('、')}！`, 3600);
        }, 450);
      }
      if (jumpToast) {
        playSfx('checkpoint');
        showToast(jumpToast, 3200);
      } else if (currentStage === 28) {
        playSfx('bossWarn');
        showToast('🧭 踏入第七章最終城堡第 28 關（7-4）「迷宮熔岩堡」！牢記雙迷宮口訣【下→中→上】穿越無限迴廊與 U 型躲火槽，終點迎戰【俊志主任・迷宮羅盤熔岩戰】！', 5000);
      } else if (currentStage === 27) {
        playSfx('bossWarn');
        showToast('🎣 衝上第七章第 27 關（7-3）「飛魚狂潮大橋」！閃躲海面躍出的密集紅飛魚與巡橋烏龜，終點迎戰【俊志主任・黃金漁網飛魚扣殺戰】！', 4800);
      } else if (currentStage === 26) {
        playSfx('swim');
        showToast('🫧 潛入第七章第 26 關（7-2）「深海珊瑚海」！按跳躍鍵無限划水穿越白魷魚群與三道金幣漩渦，浮出水面迎戰【俊志主任・深海氣泡聲納戰】！', 4800);
      } else if (currentStage === 25) {
        playSfx('checkpoint');
        showToast('🚦 踏入第七章第 25 關（7-1）「砲彈鐵鎚城」！穿越黑鐵砲彈階梯、防炎黑甲蟲與大彈簧深淵，終點迎戰【俊志主任・紅綠燈砲彈節拍戰】！', 4800);
      } else if (currentStage === 24) {
        playSfx('checkpoint');
        showToast('🔨 踏入第六章最終城堡第 24 關（6-4）「烈焰鐵鎚堡」！穿越低頂火棒迴廊與交錯火棒殿，在熔岩吊橋迎戰【俊志主任・鐵鎚反彈斬斧戰】！', 4800);
      } else if (currentStage === 23) {
        playSfx('checkpoint');
        showToast('❄️ 踏上第 23 關（6-3）「星夜灰白高空」！大彈簧、雙連環天平滑輪梯與黑夜砲彈連襲，終點迎戰【俊志主任・雷霆彈跳戰】！', 4600);
      } else if (currentStage === 22) {
        playSfx('checkpoint');
        showToast('🟢 踏入第 22 關（6-2）「星夜水管迷宮」！小心食人花與防炎黑甲蟲，探索秘密水管與魔豆雲端天堂，終點迎戰【俊志主任・水管奇襲戰】！', 4600);
      } else if (currentStage === 21) {
        playSfx('checkpoint');
        showToast('🔦 踏入第 21 關（6-1）「星夜刺龜高台」！小心夜空雲上刺龜空襲，終點迎戰全新大魔王【俊志主任・星夜探照燈戰】！', 4600);
      } else if (currentStage === 20) {
        playSfx('bossWarn');
        showToast('🔥 踏入第 20 關（5-4）「烈焰鐘擺城堡」！小心 12 連超長旋轉火棒與雙層火棒廊道，終點迎戰【烈焰時鐘逆轉戰】！', 4600);
      } else if (currentStage === 19) {
        playSfx('checkpoint');
        showToast('✈️ 踏上第 19 關（5-3）「砲彈樹頂高空」！小心空中隨時飛來的黑鐵砲彈（可踩踏借力），終點迎戰【空戰氣流接力戰】！', 4600);
      } else if (currentStage === 18) {
        playSfx('checkpoint');
        showToast('🦘 踏入第 18 關（5-2）「彈簧鐵鎚雪原」！大彈簧、雙層鐵鎚陣與秘密海底水管等你探索，終點迎戰【彈簧鐵鎚扣殺戰】！', 4600);
      } else if (currentStage === 17) {
        playSfx('checkpoint');
        showToast('💣 踏入第 17 關（5-1）「砲彈雪原」！小心黑鐵砲彈刺客（可踩踏當跳板），終點迎戰【砲彈反擊雷達戰】！', 4600);
      } else if (currentStage === 16) {
        playSfx('bossWarn');
        showToast('🏰 踏入第 16 關（4-4）「迷宮幻術城堡」！走錯層會落入無限迴廊，終點迎戰【迷宮幻影・真偽符文斬斧戰】！', 4600);
      } else if (currentStage === 15) {
        playSfx('checkpoint');
        showToast('🍄 踏上第 15 關（4-3）「巨菇天平高空」！在橘紅巨菇與連環天平滑輪間跳躍，終點迎戰【巨菇孢子風暴戰】！', 4600);
      } else if (currentStage === 14) {
        playSfx('pipe');
        showToast('🌀 潛入第 14 關（4-2）「地下黑甲秘道」！防炎黑甲蟲免疫火球（用踩的！），搭電梯可走屋頂秘道，終點迎戰【時空傳送門戰神】！', 4600);
      } else if (currentStage === 13) {
        playSfx('checkpoint');
        showToast('☁️ 踏入第 13 關（4-1）「雲端刺龜草原」！小心頭頂雲上刺龜丟出的刺刺蛋（不可踩踏），終點迎戰【氣象雷雲空襲戰】！', 4500);
      } else if (currentStage === 12) {
        playSfx('bossWarn');
        showToast('🔥 踏入第 12 關（3-4）「雙火棒熔岩堡」！小心上下對稱雙火棒與 U 型躲火槽，終點迎戰【冰霜滅火斬斧戰】！', 4400);
      } else if (currentStage === 11) {
        playSfx('checkpoint');
        showToast('⚖️ 登上第 11 關（3-3）「高空天平樹梢」！紅殼烏龜智慧巡邏，小心天平滑輪梯，終點迎戰【天平砝碼反擊戰】！', 4400);
      } else if (currentStage === 10) {
        playSfx('checkpoint');
        showToast('⚡ 踏入第 10 關（3-2）「星夜狂奔」！夾縫磚有 10 連金幣與無敵星，終點迎戰【龜殼保齡球衝鋒戰】！', 4200);
      } else if (currentStage === 9) {
        playSfx('checkpoint');
        showToast('🌙 踏入第 9 關（3-1）「星夜雪林」！小心雙層紅磚鐵鎚兄弟，終點迎戰【影分身點名戰】！', 4200);
      } else if (currentStage === 8) {
        playSfx('bossWarn');
        showToast('🔥 踏入第 8 關（2-4）「烈焰熔岩城堡」！小心跳躍火球與雙層火棒，終點解鎖 3 道封印斬斷斧頭！', 4200);
      } else if (currentStage === 7) {
        playSfx('bossWarn');
        showToast('🐟 衝上第 7 關（2-3）「飛魚天空長橋」！小心海面躍出的紅飛魚，終點有黃金砲台破防戰！', 4000);
      } else if (currentStage === 6) {
        playSfx('swim');
        showToast('🌊 潛入第 6 關（2-2）「深海珊瑚海」！按跳躍鍵無限划水游泳，穿越水管挑戰深海魔鬼教頭！', 4000);
      } else if (currentStage === 5) {
        playSfx('bossWarn');
        showToast('🌱 踏入第 5 關（2-1）！尋找魔豆藤蔓登上雲端天堂，再踩超級大彈簧飛越深淵！', 3800);
      } else if (currentStage === 4) {
        playSfx('bossWarn');
        showToast('🏰 踏入最終關卡 1-4「魔王城堡」！閃避旋轉火棒，衝向熔岩橋斬斷金色斧頭！', 3800);
      } else if (currentStage === 51) {
        playSfx('bossWarn');
        showToast('📐 13-3 幾何能源核心室啟動！看準扇形安全缺口穿越、撞擊【❓答題神裝箱】升級裝備救小武老師！', 5000);
      } else if (currentStage === 50) {
        playSfx('bossWarn');
        showToast('⚡ 13-2 硬核無重力廊道啟動！撞牆扣血、中彈降級、不可消紫彈＋紅藍極性護盾，全力以赴！', 5000);
      } else if (currentStage === 49) {
        playSfx('bossWarn');
        showToast('🌌 星際戰機啟航！360° 閃避隕石、擊毀敵機升級武裝，按 [E/C] 發射🌟星際震盪彈清彈！', 4500);
      } else if (currentStage === 3) {
        playSfx('jump');
        showToast('🌲 登上第 3 關「樹頂高空」！打倒 10 血中怪答題拿道具，再迎戰 30 血魔王大亂鬥！', 3600);
      } else if (currentStage === 2) {
        playSfx('pipe');
        showToast('🚇 潛入第 2 關「地下秘道」！小心食人花與循環電梯，終點有巨大化魔鬼教頭！', 3400);
      } else {
        showToast(gameMode === 2
          ? '👥 雙人合作出發！互助救援、一起打敗魔鬼教頭吧！'
          : '🌻 出發！頂問號磚塊答題拿向日葵長大吧！');
      }
    }



    /* ================================================================
       SECTION 6Z: 第 29 關「World 8-1 極速長城」（致敬 NES 8-1 經典場景＋俊志主任「體能測驗・口哨紅綠燈攻防戰」）
       ================================================================ */
    function buildLevelStage8_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];

      // 重置 8-1 體能測驗・主任口哨紅綠燈狀態
      w8_1LightState = 'green';
      w8_1LightTimer = 6.0;
      w8_1RedViolated = false;
      w8_1ViolationCd = 0;
      w8_1RedScanFlash = 0;
      w8_1HammerCd = 2.0;
      w8_1WaveCd = 3.2;

      // 1. 經典 8-1 窄溝、孤島深淵與招牌「4 根斷層獨立階梯柱」無底洞
      pits = [
        { x1: 1180, x2: 1320 }, // 開場窄溝
        { x1: 2680, x2: 2820 }, // 細柱飛天龜溝
        { x1: 5260, x2: 5560 }, // 孤島窄柱大深淵 1
        { x1: 5650, x2: 5930 }, // 孤島窄柱大深淵 2
        { x1: 6380, x2: 6500 }, // 4 根斷層階梯柱之間隙 1
        { x1: 6580, x2: 6700 }, // 間隙 2
        { x1: 6780, x2: 6900 }, // 間隙 3
        { x1: 6980, x2: 7100 }  // 間隙 4（跳完直達魔王競技場）
      ];

      // 2. 8-1 經典食人花水管群（含中段地下雙層金幣密室入口＋三階梯食人花水管）
      pipes = [
        { x: 760,  w: 76, h: 96,  secret: false, entered: false },
        { x: 1520, w: 76, h: 122, secret: true,  entered: false }, // 地下雙層金幣密室水管
        { x: 3580, w: 76, h: 84,  secret: false, entered: false }, // 三階梯食人花水管 1
        { x: 3780, w: 76, h: 112, secret: false, entered: false }, // 三階梯食人花水管 2
        { x: 3980, w: 76, h: 140, secret: false, entered: false }  // 三階梯食人花水管 3
      ];
      pipes.filter((p) => !p.secret).forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 3. 平台：8-1 孤島石柱、細柱高台、4 根斷層獨立階梯柱＋魔王戰兩側閃避高台
      platforms = [
        // 細柱磚牆高台（夾飛天綠龜）
        { x: 2420, y: GROUND_Y - 128, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 2920, y: GROUND_Y - 156, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        // 孤島窄柱大斷崖落腳石柱
        { x: 5560, y: GROUND_Y - 18,  cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 5760, y: GROUND_Y - 76,  cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        // 終點招牌「4 根斷層獨立階梯柱」
        { x: 6500, y: GROUND_Y - 64,  cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6700, y: GROUND_Y - 116, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6900, y: GROUND_Y - 168, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 7100, y: GROUND_Y - 216, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        // 俊志主任「體能測驗・紅綠燈攻防戰」兩側高台
        { x: 7520, y: GROUND_Y - 135, cols: 3, w: 3 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 8220, y: GROUND_Y - 135, cols: 3, w: 3 * BLOCK_SIZE, h: BLOCK_SIZE }
      ];

      // 4. 磚塊與問號方塊（含經典無敵星磚、連頂金幣磚與魔王房前補給磚）
      blocks = [];
      const addBlk = (x, y, kind = 'brick', reward = 'coin') => {
        const bType = kind === 'question' ? 'qblock' : 'brick';
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type: bType,
          givesStar: reward === 'star',
          multiCoins: reward === 'multi' ? 8 : 0,
          used: false, broken: false, bumpY: 0
        });
      };
      // 開場補強問號磚
      addBlk(520,  GROUND_Y - 156, 'question', 'mushroom');
      addBlk(568,  GROUND_Y - 156, 'brick', 'coin');
      addBlk(616,  GROUND_Y - 156, 'question', 'coin');
      // 細柱區隱藏連頂金幣磚
      addBlk(2740, GROUND_Y - 210, 'question', 'coin');
      // 經典無敵星衝刺磚列（頂出無敵星一路撞飛怪群與三連水管！）
      for (let i = 0; i < 6; i++) {
        addBlk(3200 + i * BLOCK_SIZE, GROUND_Y - 160, i === 2 ? 'question' : 'brick', i === 2 ? 'star' : 'coin');
      }
      // 中段存檔點附近火力補給磚
      addBlk(4520, GROUND_Y - 156, 'question', 'fire');
      addBlk(4568, GROUND_Y - 156, 'question', 'shield');
      // 大階梯前金幣磚
      addBlk(5020, GROUND_Y - 168, 'question', 'coin');
      addBlk(5068, GROUND_Y - 168, 'question', 'coin');
      // 魔王競技場入口前神裝補給
      addBlk(7260, GROUND_Y - 156, 'question', 'fire');
      addBlk(7308, GROUND_Y - 156, 'question', 'shield');

      // 5. 經典實心大階梯（孤島深淵前）
      stairs = [
        { x: 4860, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 4908, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 4956, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 5004, y: GROUND_Y - 192, w: 48, h: 192 }
      ];

      // 6. 中段存檔旗（x=4380）
      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '8-1 無敵星衝刺中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '8-1 主任口哨紅綠燈競技場' }
      ];
      activeCheckpoint = null;

      // 7. 沿途金幣引導線（孤島深淵與 4 根獨立柱跳躍弧線）
      coins = [];
      for (let i = 0; i < 5; i++) {
        coins.push({ x: 900 + i * 44, y: GROUND_Y - 120, r: 14, collected: false, bob: i * 0.5 });
      }
      const arcPts = [
        [5380, GROUND_Y - 150], [5460, GROUND_Y - 180], [5600, GROUND_Y - 120],
        [5800, GROUND_Y - 170], [6540, GROUND_Y - 140], [6740, GROUND_Y - 190],
        [6940, GROUND_Y - 240], [7140, GROUND_Y - 280]
      ];
      arcPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.6 });
      });

      // 8. 8-1 經典密集敵人配置（防炎黑甲蟲、飛天綠龜、成群栗寶寶）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e81_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 95), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      // 開場黑甲蟲（不怕火球）＋栗寶寶（使用正確 ENEMY_DEFS 鍵名：small1 / small4 / small5 / buzzy）
      spawnEn('buzzy', 640);
      spawnEn('small1', 1020);
      spawnEn('buzzy', 1420);
      spawnEn('small1', 1840);
      spawnEn('small1', 1910);
      // 細柱區飛天綠龜
      spawnEn('small4', 2620, GROUND_Y - 180);
      spawnEn('small4', 2860, GROUND_Y - 200);
      // 無敵星衝刺大軍（讓學生吃無敵星爽撞！）
      spawnEn('small1', 3440);
      spawnEn('small1', 3500);
      spawnEn('buzzy', 3700);
      spawnEn('small1', 3900);
      spawnEn('buzzy', 4160);
      spawnEn('small1', 4240);
      // 後半段甲蟲與紅烏龜
      spawnEn('buzzy', 4740);
      spawnEn('small5', 5140);
      spawnEn('small4', 6080, GROUND_Y - 170);
      spawnEn('buzzy', 6260);

      // 9. 終點競技場大魔王：8-1 體能總教官・俊志主任（bigmonster2）
      const bDef = ENEMY_DEFS.w8_1boss2 || ENEMY_DEFS.w7_4boss2;
      bossRef = {
        id: 'boss81_' + Math.random().toString(36).slice(2),
        typeKey: 'w8_1boss2', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 7A: 第 30 關「World 8-2 雲端砲塔」（致敬 NES 8-2 經典場景＋俊志主任「雲端空投・大彈簧排球殺球戰」）
       ================================================================ */
    function buildLevelStage8_2() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      movingPlatforms = [];

      // 重置 8-2 雲端空投・大彈簧排球殺球戰狀態
      w8_2CloudMode = true;
      w8_2GroundTimer = 0;
      w8_2DropCd = 1.6;
      w8_2DropCount = 0;
      w8_2Balls = [];
      w8_2SpikeFxTimer = 0;

      // 1. 經典 8-2 窄溝與孤立細柱深淵
      pits = [
        { x1: 1220, x2: 1360 }, // 雙階高梯間隙
        { x1: 2140, x2: 2290 }, // 大彈簧下層窄溝 1
        { x1: 2540, x2: 2680 }, // 大彈簧下層窄溝 2
        { x1: 4980, x2: 5120 }, // 食人花水管後深淵
        { x1: 5620, x2: 5840 }, // 孤立砲塔懸崖深淵
        { x1: 6520, x2: 6660 }, // 終點招牌細柱前深淵
        { x1: 6760, x2: 6900 }  // 細柱後雙格高塔前深淵
      ];

      // 2. 招牌「超級大彈簧」（中段飛上長磚道 ＋ 魔王房左右排球殺球雙大彈簧！）
      springs = [
        { x: 1860, y: GROUND_Y, w: 48, h: 42, power: -960, compress: 0, isW2Spring: true },
        { x: 7530, y: GROUND_Y, w: 50, h: 42, power: -960, compress: 0, isW2Spring: true },
        { x: 8330, y: GROUND_Y, w: 50, h: 42, power: -960, compress: 0, isW2Spring: true }
      ];

      // 3. 食人花水管群＋地下金幣密室入口（x=4720）
      pipes = [
        { x: 4160, w: 76, h: 96,  secret: false, entered: false },
        { x: 4440, w: 76, h: 120, secret: false, entered: false },
        { x: 4720, w: 76, h: 136, secret: true,  entered: false } // 8-2 藍磚地下金幣密室
      ];
      pipes.filter((p) => !p.secret).forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 4. 8-2 密集黑鐵砲彈發射塔（補齊 active/dir/animState 確保正常開砲！）
      billBlasters = [
        { x: 3060, y: GROUND_Y - 120, w: 60, h: 120, cd: 1.6, interval: 2.8, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 3440, y: GROUND_Y - 168, w: 60, h: 168, cd: 2.2, interval: 2.7, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 3820, y: GROUND_Y - 120, w: 60, h: 120, cd: 1.4, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 5480, y: GROUND_Y - 144, w: 60, h: 144, cd: 1.8, interval: 2.8, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 }
      ];

      // 5. 平台：上層長磚道、孤立細柱與雙格高塔
      platforms = [
        // 大彈簧上層長磚秘寶道
        { x: 1960, y: GROUND_Y - 240, cols: 7, w: 7 * BLOCK_SIZE, h: BLOCK_SIZE },
        // 孤立懸崖落腳柱
        { x: 5680, y: GROUND_Y - 72,  cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        // 終點招牌：1 格細柱 → 2 格高塔
        { x: 6660, y: GROUND_Y - 130, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6900, y: GROUND_Y - 196, cols: 3, w: 3 * BLOCK_SIZE, h: BLOCK_SIZE }
      ];

      // 6. 磚塊與問號方塊（含 4 連問號磚、上層獎勵磚與魔王房前神裝補給）
      blocks = [];
      const addBlk = (x, y, kind = 'brick', reward = 'coin') => {
        const bType = kind === 'question' ? 'qblock' : 'brick';
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type: bType,
          givesStar: reward === 'star',
          multiCoins: reward === 'multi' ? 8 : 0,
          used: false, broken: false, bumpY: 0
        });
      };
      // 雙階高梯前 4 連問號金幣＋蘑菇磚
      addBlk(1420, GROUND_Y - 156, 'question', 'mushroom');
      addBlk(1468, GROUND_Y - 156, 'question', 'coin');
      addBlk(1516, GROUND_Y - 156, 'question', 'coin');
      addBlk(1564, GROUND_Y - 156, 'question', 'coin');
      // 大彈簧上層秘寶磚
      addBlk(2140, GROUND_Y - 360, 'question', 'fire');
      addBlk(2236, GROUND_Y - 360, 'question', 'shield');
      // 中段存檔點附近補給磚
      addBlk(4560, GROUND_Y - 160, 'question', 'fire');
      // 魔王房入口前神裝補給
      addBlk(7220, GROUND_Y - 156, 'question', 'fire');
      addBlk(7268, GROUND_Y - 156, 'question', 'shield');

      // 7. 經典實心高階梯（開場雲上刺龜階梯＋後半段黑甲蟲大階梯＋終點 4 階小梯）
      stairs = [
        { x: 960,  y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 1008, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 1056, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 1104, y: GROUND_Y - 192, w: 48, h: 192 },
        { x: 6040, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 6088, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 6136, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 6340, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 6388, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 6436, y: GROUND_Y - 144, w: 48, h: 144 }
      ];

      // 8. 存檔旗（中段 x=4380 ＋ 魔王房門口 x=7340）
      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '8-2 黑鐵砲塔中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '8-2 主任雲端排球殺球競技場' }
      ];
      activeCheckpoint = null;

      // 9. 金幣引導線
      coins = [];
      for (let i = 0; i < 6; i++) {
        coins.push({ x: 1990 + i * 48, y: GROUND_Y - 290, r: 14, collected: false, bob: i * 0.5 });
      }
      const guidePts = [
        [5710, GROUND_Y - 140], [6700, GROUND_Y - 200], [6960, GROUND_Y - 260],
        [7555, GROUND_Y - 220], [8355, GROUND_Y - 220]
      ];
      guidePts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.6 });
      });

      // 10. 8-2 經典敵人（飛天綠龜、雲上刺龜、防炎黑甲蟲、紅殼烏龜）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e82_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 95), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      // 開場飛天綠龜＋雲上刺龜空襲
      spawnEn('small4', 660, GROUND_Y - 160);
      spawnEn('lakitu', 1120, 145);
      // 大彈簧下層飛天龜陣
      spawnEn('small4', 2380, GROUND_Y - 170);
      spawnEn('small1', 2780);
      // 黑鐵砲塔區防炎黑甲蟲狂潮
      spawnEn('buzzy', 3240);
      spawnEn('buzzy', 3620);
      spawnEn('buzzy', 3980);
      // 後半段黑甲蟲與紅烏龜
      spawnEn('buzzy', 5260);
      spawnEn('small5', 5960);
      spawnEn('buzzy', 6240);

      // 11. 終點競技場大魔王：8-2 雲端空投教官・俊志主任（bigmonster2）
      const bDef = ENEMY_DEFS.w8_2boss2 || ENEMY_DEFS.w8_1boss2;
      bossRef = {
        id: 'boss82_' + Math.random().toString(36).slice(2),
        typeKey: 'w8_2boss2', def: bDef,
        x: 7940, y: 265,
        vx: -145, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 265,
        hoverBoss: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 1.8, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 7B: 第 31 關「World 8-3 鐵鎚城牆」（完整還原 NES 8-3：紅磚城牆要塞＋黑鐵砲彈塔＋兩組雙層紅磚鐵鎚兄弟＋平地雙組鐵鎚陣＋5階空中單格浮空階梯＋俊志主任全壘打＆頂磚震落雙破防戰）
       ================================================================ */
    function buildLevelStage8_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];

      // 重置 8-3 方案 A + 方案 B 雙破防魔王戰狀態
      w8_3BreakTimer = 0;
      w8_3HammerCd = 1.35;
      w8_3ThrowCount = 0;
      w8_3TierJumpCd = 3.0;
      w8_3BossTier = 1;
      w8_3GoldHammers = [];
      w8_3HomerunFxTimer = 0;

      // 1. 經典 8-3 深溝與終點「5 階空中單格浮空階梯」大深淵
      pits = [
        { x1: 1120, x2: 1260 }, // 前哨砲彈城牆後深溝
        { x1: 2380, x2: 2540 }, // 第一組鐵鎚兄弟四階梯後深溝
        { x1: 2980, x2: 3120 }, // 雙城牆窄道間隙 1
        { x1: 3220, x2: 3360 }, // 單格細柱後深溝 2
        { x1: 4220, x2: 4360 }, // 第二組鐵鎚兄弟後深溝
        { x1: 6360, x2: 7160 }  // 8-3 招牌「5 階空中單格浮空階梯」大深淵！
      ];

      // 2. 8-3 食人花水管群（前哨、第二鐵鎚陣後、平地城牆雙鐵鎚陣之間）
      pipes = [
        { x: 960,  w: 76, h: 108, secret: false, entered: false },
        { x: 4060, w: 76, h: 116, secret: false, entered: false },
        { x: 5260, w: 76, h: 104, secret: false, entered: false }
      ];
      pipes.forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 3. 8-3 經典黑鐵砲彈發射塔（現在於 render.js 完整顯現並正常發射黑鐵砲彈，不再是透明空氣牆！）
      billBlasters = [
        { x: 540,  y: GROUND_Y - 104, w: 60, h: 104, cd: 1.2, interval: 2.5, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 760,  y: GROUND_Y - 144, w: 60, h: 144, cd: 2.0, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 2660, y: GROUND_Y - 112, w: 60, h: 112, cd: 1.5, interval: 2.5, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 4540, y: GROUND_Y - 120, w: 60, h: 120, cd: 1.6, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        // 魔王競技場最右側支援砲塔（增加城牆攻防壓迫感！）
        { x: 8340, y: GROUND_Y - 128, w: 60, h: 128, cd: 2.4, interval: 3.4, arena: true,  dir: -1, active: true, animState: 'idle', animTimer: 0 }
      ];

      // 4. 平台：窄石柱、雙格石牆與招牌「5 階空中單格浮空階梯＋雙格起跳台」
      platforms = [
        { x: 3120, y: GROUND_Y - 88,  cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 3360, y: GROUND_Y - 132, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6420, y: GROUND_Y - 64,  cols: 1, w: BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6560, y: GROUND_Y - 112, cols: 1, w: BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6700, y: GROUND_Y - 160, cols: 1, w: BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6840, y: GROUND_Y - 208, cols: 1, w: BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 6980, y: GROUND_Y - 248, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE }
      ];

      // 5. 磚塊與問號方塊（含兩組雙層紅磚鐵鎚陣、隱藏10連金幣磚、魔王房雙層可頂紅磚陣！）
      blocks = [];
      const addBlk = (x, y, type = 'brick', extra = {}) => {
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type, used: false, broken: false, bumpY: 0,
          ...extra
        });
      };

      // 第一組雙層紅磚（x=1520..1808，鐵鎚兄弟穩穩站在上頭巡邏！）
      for (let i = 0; i < 6; i++) {
        addBlk(1520 + i * BLOCK_SIZE, GROUND_Y - 136, 'brick');
      }
      for (let i = 0; i < 5; i++) {
        addBlk(1568 + i * BLOCK_SIZE, GROUND_Y - 268, i === 2 ? 'qblock' : 'brick');
      }

      // 第二組雙層紅磚（x=3560..3848）
      for (let i = 0; i < 6; i++) {
        addBlk(3560 + i * BLOCK_SIZE, GROUND_Y - 136, 'brick');
      }
      for (let i = 0; i < 5; i++) {
        addBlk(3608 + i * BLOCK_SIZE, GROUND_Y - 268, i === 2 ? 'qblock' : 'brick');
      }

      // 城牆盡頭招牌「10 連金幣紅磚」＋ 浮空階梯前補給磚
      addBlk(6120, GROUND_Y - 168, 'brick', { multiCoins: 10 });
      addBlk(6220, GROUND_Y - 168, 'qblock');
      // 魔王競技場入口前神裝補給
      addBlk(7240, GROUND_Y - 156, 'qblock');
      addBlk(7288, GROUND_Y - 156, 'qblock');

      // 🧱 魔王房核心機關（方案 B）：上下雙層紅磚陣（不可敲碎，鑽到主任腳下起跳頂磚即可震落破盾！）
      for (let i = 0; i < 9; i++) {
        addBlk(7680 + i * BLOCK_SIZE, GROUND_Y - 128, 'brick', { w83BossBrick: true, indestructible: true });
      }
      for (let i = 0; i < 6; i++) {
        addBlk(7752 + i * BLOCK_SIZE, GROUND_Y - 252, 'brick', { w83BossBrick: true, indestructible: true });
      }

      // 6. 經典實心四階階梯（第一組鐵鎚陣後）
      stairs = [
        { x: 2140, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 2188, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 2236, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 2284, y: GROUND_Y - 192, w: 48, h: 192 }
      ];

      // 7. 存檔旗
      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '8-3 平地城牆鐵鎚陣中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '8-3 主任全壘打＋頂磚震落競技場' }
      ];
      activeCheckpoint = null;

      // 8. 金幣引導線（浮空單格階梯跳躍弧線）
      coins = [];
      const arc83 = [
        [6444, GROUND_Y - 124], [6584, GROUND_Y - 172], [6724, GROUND_Y - 220],
        [6864, GROUND_Y - 268], [7004, GROUND_Y - 308], [7052, GROUND_Y - 308]
      ];
      arc83.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.6 });
      });

      // 9. 8-3 經典鐵鎚兄弟總動員＋飛天綠龜（每隻皆配獨立 patrolMinX / patrolMaxX，絕不擠成一團！）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 95, maxX = x + 95, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e83_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 75), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX,
          patrolMaxX: maxX,
          hammerCd: 1.2 + Math.random() * 1.0,
          hopCd: 2.2 + Math.random() * 1.2,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      // 前哨飛天綠龜
      spawnEn('small4', 860, GROUND_Y - 165, 780, 940);
      // 第一組雙層紅磚鐵鎚兄弟（穩站上下紅磚巡邏，可用頂磚震飛！）
      spawnEn('hammerBro', 1620, GROUND_Y - 136, 1545, 1785);
      spawnEn('hammerBro', 1710, GROUND_Y - 268, 1590, 1785);
      // 雙城牆段飛天綠龜
      spawnEn('small4', 2840, GROUND_Y - 170, 2740, 2940);
      // 第二組雙層紅磚鐵鎚兄弟
      spawnEn('hammerBro', 3660, GROUND_Y - 136, 3585, 3825);
      spawnEn('hammerBro', 3740, GROUND_Y - 268, 3630, 3825);
      // 平地紅磚城牆：兩組正面對決地面鐵鎚兄弟（各自拉開巡邏區間，交錯壓制！）
      spawnEn('hammerBro', 4780, GROUND_Y, 4660, 4900);
      spawnEn('hammerBro', 5060, GROUND_Y, 4950, 5190);
      spawnEn('hammerBro', 5540, GROUND_Y, 5420, 5680);
      spawnEn('hammerBro', 5880, GROUND_Y, 5740, 6020);

      // 10. 終點競技場大魔王：8-3 鐵鎚總教官・俊志主任（bigmonster2，身穿鋼鐵城牆護盾）
      const bDef = ENEMY_DEFS.w8_3boss2 || ENEMY_DEFS.w8_2boss2;
      bossRef = {
        id: 'boss83_' + Math.random().toString(36).slice(2),
        typeKey: 'w8_3boss2', def: bDef,
        x: 7920, y: GROUND_Y - 128,
        vx: -145, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y - 128,
        w83SteelSuit: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.8, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 7C: 第 32 關「World 8-4 終極迷宮堡」（完整還原 NES 8-4：無限迴廊水管迷宮＋隱藏磚高空水管＋紅飛魚突襲＋水下旋轉火棒白魷魚＋星光解封＆水火雙重奏最終戰）
       ================================================================ */
    function buildLevelStage8_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];

      // 重置 8-4 終極迷宮與魔王戰狀態
      w8_4Crystals = [];
      w8_4AxeLocks = 3;
      w8_4ActiveCrystalIdx = 0;
      w8_4BreakTimer = 0;
      w8_4FloodMode = false;
      w8_4FloodTimer = 7.5;
      w8_4AssistFxTimer = 0;
      w8_4AssistX = 7600;
      w8_4BossAtkCd = 1.35;
      w8_4MazeLoops = 0;

      // 0. 城堡石磚天花板（貫穿全關營造壓迫感，第 4 區水下城堡增設石磚窄門！）
      for (let cx = 0; cx < 8500; cx += BLOCK_SIZE) {
        ceilingBlocks.push({ x: cx, y: 0, w: BLOCK_SIZE, h: BLOCK_SIZE });
        ceilingBlocks.push({ x: cx, y: BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      // 第 4 區水下深海城堡窄門石柱（上方垂落＋下方突起，致敬影片 01:44 水下火棒窄門）
      for (const gx of [4960, 5420]) {
        for (let r = 0; r < 3; r++) {
          ceilingBlocks.push({ x: gx, y: BLOCK_SIZE * (2 + r), w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 1. 熔岩深溝配置（嚴格對應 NES 8-4 五大區段）
      pits = [
        { x1: 580,  x2: 860 },   // 第 1 區：起點高階梯熔岩池
        { x1: 1180, x2: 1440 },  // 第 1 區：浮台熔岩池（後方即第 3 根正確水管）
        { x1: 2560, x2: 2880 },  // 第 2 區：隱藏磚高空水管前大熔岩池
        { x1: 3920, x2: 4220 },  // 第 3 區：紅飛魚突襲熔岩池
        { x1: 6320, x2: 6580 },  // 第 5 區：熔岩跳火球池
        { x1: 7480, x2: 8310 }   // 第 6 區：最終熔岩吊橋下方大熔岩海
      ];

      // 2. 8-4 經典無限迴廊水管迷宮群（站上正確水管按 ↓ 傳送至下一區；走過頭就會觸發無限迴廊彈回！）
      pipes = [
        // --- 第 1 區（x=0..1860）---
        { x: 960,  w: 76, h: 96,  secret: false, entered: false },
        { x: 1520, w: 76, h: 116, secret: false, entered: false, w84WarpToX: 2040, w84WarpToY: GROUND_Y - 120, w84Section: 1, w84Label: '第2區：黑甲蟲與隱藏磚高空水管' },
        { x: 1700, w: 76, h: 96,  secret: false, entered: false }, // 陷阱假水管（引導走過頭）

        // --- 第 2 區（x=1960..3480）---
        { x: 2020, w: 76, h: 86,  secret: false, entered: false, noPlant: true }, // 第 2 區登場水管
        { x: 2340, w: 76, h: 108, secret: false, entered: false },
        // 經典高空懸浮水管（太高跳不上去，必須先頂出前方隱藏磚當踏腳石再跳上按 ↓！）
        { x: 3060, w: 76, h: 118, baseY: GROUND_Y - 110, secret: false, entered: false, noPlant: true, w84WarpToX: 3580, w84WarpToY: GROUND_Y - 120, w84Section: 2, w84Label: '第3區：紅飛魚陸地突襲' },

        // --- 第 3 區（x=3580..4640）---
        { x: 3560, w: 76, h: 86,  secret: false, entered: false, noPlant: true }, // 第 3 區登場水管（拉開與右側水管間距至 164px 防卡死）
        { x: 3800, w: 76, h: 104, secret: false, entered: false },
        { x: 4320, w: 76, h: 122, secret: false, entered: false, w84WarpToX: 4820, w84WarpToY: 320, w84ToWater: true, w84Section: 3, w84Label: '第4區：水下旋轉火棒深海城堡' },
        { x: 4480, w: 76, h: 92,  secret: false, entered: false }, // 陷阱假水管

        // --- 第 4 區水下深海城堡出口水管（x=5840，站上或游入按 ↓／自動傳送回第 5 區）---
        { x: 5840, w: 76, h: 120, secret: false, entered: false, noPlant: true, w84WarpToX: 6160, w84WarpToY: GROUND_Y - 120, w84ToWater: false, w84Section: 4, w84Label: '第5區：鐵鎚兄弟與最終熔岩吊橋' },

        // --- 第 5 區登場水管 ---
        { x: 6140, w: 76, h: 86,  secret: false, entered: false, noPlant: true }
      ];

      // 正確初始化所有食人花（使用引擎標準的 w/h/phase/rise 欄位！）
      pipes.filter((p) => !p.noPlant).forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.25,
          rise: 0,
          dead: false
        });
      });

      // 3. 經典「水下旋轉火棒」＋ 第 5 區守門火棒 ＋ 最終熔岩吊橋守護火棒
      fireBars = [
        // 第 4 區水下深海城堡 3 座旋轉火棒（含窄門上下交錯火棒！）
        { cx: 5000, cy: 365, angle: 0.3, speed: 2.2, count: 6, spacing: 24 },
        { cx: 5260, cy: 280, angle: 2.5, speed: -2.3, count: 6, spacing: 24 },
        { cx: 5540, cy: 375, angle: 1.2, speed: 2.2, count: 6, spacing: 24 },
        // 第 5 區終點試煉火棒
        { cx: 6680, cy: 380, angle: 0.8, speed: -2.3, count: 6, spacing: 24 },
        // 第 6 區最終熔岩吊橋中央守護火棒（水火雙重奏期間持續威脅！）
        { cx: 7890, cy: 392, angle: 1.5, speed: 1.9, count: 5, spacing: 22 }
      ];

      // 4. 熔岩跳躍火球（Podoboo）
      lavaJumpers = [
        { x: 720,  y: VIEW_H + 20, vy: 0, active: false, wait: 0.6, launchVy: -920 },
        { x: 1310, y: VIEW_H + 20, vy: 0, active: false, wait: 0.9, launchVy: -920 },
        { x: 2720, y: VIEW_H + 20, vy: 0, active: false, wait: 0.8, launchVy: -940 },
        { x: 4070, y: VIEW_H + 20, vy: 0, active: false, wait: 0.7, launchVy: -920 },
        { x: 6450, y: VIEW_H + 20, vy: 0, active: false, wait: 0.7, launchVy: -940 },
        { x: 7740, y: VIEW_H + 20, vy: 0, active: false, wait: 1.1, launchVy: -920 },
        { x: 8060, y: VIEW_H + 20, vy: 0, active: false, wait: 1.8, launchVy: -920 }
      ];

      // 5. 浮空平台與移動浮台
      platforms = [
        { x: 1260, y: GROUND_Y - 82, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE }, // 第 1 區熔岩池浮台
        { x: 2680, y: GROUND_Y - 82, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE }  // 第 2 區熔岩池浮台
      ];
      movingPlatforms = [
        { x: 7580, y: GROUND_Y - 135, w: 128, h: 24, minX: 7530, maxX: 8180, vx: 125, vy: 0, axis: 'x' }
      ];

      // 6. 磚塊、第 2 區經典「隱藏磚踏腳石」與「🌟 3 顆星光封印水晶」
      blocks = [];
      const addBlk = (x, y, type = 'brick', extra = {}) => {
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type, used: false, broken: false, bumpY: 0,
          ...extra
        });
      };
      addBlk(1060, GROUND_Y - 156, 'qblock');
      // 🧱 影片 01:07 招牌機關：第 2 區高空水管前方的「隱藏踏腳磚」（頂出來才能跳上高空水管！）
      addBlk(2950, GROUND_Y - 144, 'hiddenCoin', { hidden: true, revealed: false, w84StepHint: true });
      addBlk(3696, GROUND_Y - 224, 'qblock'); // 拉高問號磚避免變大英雄卡在雙水管之間
      addBlk(6240, GROUND_Y - 156, 'qblock'); // 第 5 區補給
      addBlk(7240, GROUND_Y - 156, 'qblock'); // 最終吊橋前神裝補給
      addBlk(7288, GROUND_Y - 156, 'qblock');

      const c1 = { x: 7620, y: GROUND_Y - 258, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', w84Crystal: true, crystalIdx: 0, elemName: '🔥 烈焰水晶', used: false, broken: false, bumpY: 0 };
      const c2 = { x: 7890, y: GROUND_Y - 294, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', w84Crystal: true, crystalIdx: 1, elemName: '🌊 深海水晶', used: false, broken: false, bumpY: 0 };
      const c3 = { x: 8160, y: GROUND_Y - 258, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', w84Crystal: true, crystalIdx: 2, elemName: '🌪️ 鐵鎚水晶', used: false, broken: false, bumpY: 0 };
      w8_4Crystals = [c1, c2, c3];
      blocks.push(c1, c2, c3);

      // 7. 起點灰磚高階梯＋第 4 區水下底部突起石柱
      stairs = [
        { x: 380,  y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 428,  y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 476,  y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 5160, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 5640, y: GROUND_Y - 96,  w: 48, h: 96 }
      ];

      // 8. 最終熔岩吊橋與金色斧頭（需解封 3 顆星光水晶才可斬斷！）
      castleBridge = {
        x: 7500, y: GROUND_Y, w: 800, h: 28,
        segments: 16, intact: true, collapsing: false, collapsedCount: 0, collapseTimer: 0
      };
      castleAxe = {
        x: 8320, y: GROUND_Y - 58, w: 46, h: 52, triggered: false
      };

      // 9. 存檔旗（中段設於水下深海城堡入口，魔王房前設於最終吊橋口）
      checkpoints = [
        { x: 4780, y: GROUND_Y, activated: false, label: '8-4 水下火棒深海城堡入口' },
        { x: 7380, y: GROUND_Y, activated: false, label: '8-4 星光解封最終熔岩吊橋' }
      ];
      activeCheckpoint = null;

      // 10. 金幣引導線（標示第 4 區水下安全航道）
      coins = [];
      for (let i = 0; i < 6; i++) {
        coins.push({ x: 4880 + i * 145, y: 245 + (i % 2) * 110, r: 14, collected: false, bob: i * 0.5 });
      }

      // 11. 8-4 全明星高強度敵人陣容（栗寶寶＋黑甲蟲＋飛天紅龜＋4隻白魷魚＋雙鐵鎚兄弟守門員）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e84_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 95), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      // 第 1 區
      spawnEn('small1', 900);
      spawnEn('small1', 1090);
      spawnEn('small5', 1620);
      // 第 2 區：防炎黑甲蟲＋飛天綠龜
      spawnEn('buzzy', 2220);
      spawnEn('buzzy', 2460);
      spawnEn('small4', 2740, GROUND_Y - 175);
      spawnEn('buzzy', 3180);
      // 第 3 區：陸地紅飛魚突襲外加巡邏小怪
      spawnEn('small5', 3760);
      spawnEn('buzzy', 4250);
      // 第 4 區水下深海城堡：4 隻追蹤白魷魚！
      spawnEn('blooper', 4940, 260);
      spawnEn('blooper', 5180, 310);
      spawnEn('blooper', 5460, 250);
      spawnEn('blooper', 5680, 300);
      // 第 5 區：最後守門雙鐵鎚兄弟＋黑甲蟲！
      spawnEn('buzzy', 6620);
      spawnEn('hammerBro', 6860, GROUND_Y);
      spawnEn('hammerBro', 7020, GROUND_Y);

      // 12. 最終大魔王：8-4 終極元素魔王・俊志主任（bigmonster2）
      const bDef = ENEMY_DEFS.w8_4boss2 || ENEMY_DEFS.w8_3boss2;
      bossRef = {
        id: 'boss84_' + Math.random().toString(36).slice(2),
        typeKey: 'w8_4boss2', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        w84ElemShield: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.35, dodgeCooldown: 0, attackCooldown: 1.35, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8A: 第 33 關「World 9-1 奇幻深海」（致敬 Lost Levels 9-1：藍天白雲卻全程水下游泳＋上下倒掛食人花水管＋水中砲彈塔＆雲上刺龜＋雙層珊瑚礁鐵鎚兄弟＋俊志主任「夢幻水壓・上下倒掛水管反向沖飛戰」）
       ================================================================ */
    function buildLevelStage9_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false; // 起點石室為陸地，鑽進 x=600 水管後潛入奇幻水下藍天世界！
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];

      // 重置 9-1 方案 A：夢幻水壓・上下倒掛水管反向沖飛戰狀態
      w9_1TopPipes = [];
      w9_1BotPipes = [];
      w9_1BossPipeIdx = 1;
      w9_1BossOnTop = true;
      w9_1WarpTimer = 4.2;
      w9_1BreakTimer = 0;
      w9_1CurrentDir = 0;
      w9_1CurrentTimer = 4.0;
      w9_1JetFx = null;
      w9_1AtkCd = 1.5;

      // 0. 起點石室天花板（x=0..720），進入奇幻水下世界後恢復開闊藍天白雲！
      for (let cx = 0; cx < 720; cx += BLOCK_SIZE) {
        ceilingBlocks.push({ x: cx, y: 0, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }

      // 1. 深淵配置（起點石室分隔溝 ＋ 珊瑚礁中段深溝）
      pits = [
        { x1: 720,  x2: 860 },  // 分隔起點石室與奇幻水下世界
        { x1: 2380, x2: 2560 }, // 水中電梯深淵
        { x1: 5460, x2: 5640 }  // 珊瑚礁後深淵
      ];

      // 2. 9-1 經典水管群（含起點入水水管、中段上下倒掛雙向水管群、魔王房 3 上 3 下夢幻水管！）
      const arenaTop0 = { x: 7620, w: 76, h: 112, baseY: 112, inverted: true,  arenaPipe91: true, pipeIdx: 0, noPlant: true, secret: false, entered: false };
      const arenaTop1 = { x: 7920, w: 76, h: 112, baseY: 112, inverted: true,  arenaPipe91: true, pipeIdx: 1, noPlant: true, secret: false, entered: false };
      const arenaTop2 = { x: 8220, w: 76, h: 112, baseY: 112, inverted: true,  arenaPipe91: true, pipeIdx: 2, noPlant: true, secret: false, entered: false };
      const arenaBot0 = { x: 7620, w: 76, h: 112,             inverted: false, arenaPipe91: true, pipeIdx: 0, noPlant: true, secret: false, entered: false };
      const arenaBot1 = { x: 7920, w: 76, h: 112,             inverted: false, arenaPipe91: true, pipeIdx: 1, noPlant: true, secret: false, entered: false };
      const arenaBot2 = { x: 8220, w: 76, h: 112,             inverted: false, arenaPipe91: true, pipeIdx: 2, noPlant: true, secret: false, entered: false };
      w9_1TopPipes = [arenaTop0, arenaTop1, arenaTop2];
      w9_1BotPipes = [arenaBot0, arenaBot1, arenaBot2];

      pipes = [
        // 起點石室入水水管（站上去按 ↓ 潛入奇幻水下藍天世界！）
        { x: 600,  w: 76, h: 110, secret: false, entered: false, noPlant: true, w91DivePipe: true },
        // 中段上下倒掛交錯食人花水管群（影片 00:19 招牌地形）
        { x: 2740, w: 76, h: 120, baseY: 120, inverted: true,  secret: false, entered: false, noPlant: true },
        { x: 2940, w: 76, h: 116,             inverted: false, secret: false, entered: false },
        { x: 3180, w: 76, h: 136, baseY: 136, inverted: true,  secret: false, entered: false, noPlant: true },
        { x: 3400, w: 76, h: 124,             inverted: false, secret: false, entered: false },
        // 魔王房 3 上 3 下夢幻水壓水管
        arenaTop0, arenaTop1, arenaTop2,
        arenaBot0, arenaBot1, arenaBot2
      ];
      pipes.filter((p) => !p.noPlant).forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 3. 水中黑鐵砲彈發射台（架在 7 連問號磚上 ＋ 高台砲彈塔，影片 00:14 & 00:34）
      billBlasters = [
        { x: 1740, y: GROUND_Y - 296, w: 60, h: 120, cd: 1.5, interval: 2.7, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 4580, y: GROUND_Y - 168, w: 60, h: 120, cd: 1.8, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 }
      ];

      // 4. 水中循環升降平台（影片 00:16）＋ 雙層粉紅珊瑚礁平台（影片 00:39）
      movingPlatforms = [
        { x: 2420, y: 340, w: 112, h: 24, minY: 180, maxY: 480, vx: 0, vy: 95, axis: 'y' }
      ];
      platforms = [
        // 雙層粉紅珊瑚礁（水中鐵鎚兄弟據點！）
        { x: 4920, y: GROUND_Y - 132, cols: 6, w: 6 * BLOCK_SIZE, h: BLOCK_SIZE },
        { x: 4992, y: GROUND_Y - 264, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
        // 綠磚砲彈高台底座
        { x: 4550, y: GROUND_Y - 48,  cols: 3, w: 3 * BLOCK_SIZE, h: BLOCK_SIZE }
      ];

      // 5. 磚塊與問號方塊（影片 00:14 招牌 7 連問號磚列 ＋ 魔王房前神裝補給）
      blocks = [];
      const addBlk = (x, y, type = 'brick', extra = {}) => {
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type, used: false, broken: false, bumpY: 0,
          ...extra
        });
      };
      // 7 連問號磚列
      for (let i = 0; i < 7; i++) {
        addBlk(1560 + i * BLOCK_SIZE, GROUND_Y - 176, (i % 2 === 0) ? 'qblock' : 'brick');
      }
      addBlk(3720, GROUND_Y - 180, 'qblock');
      addBlk(4420, GROUND_Y - 180, 'qblock');
      addBlk(7240, GROUND_Y - 180, 'qblock');
      addBlk(7288, GROUND_Y - 180, 'qblock');

      // 6. 起點石室 6 階棕石階梯（影片 00:01）＋ 水下 8 階綠磚大階梯（影片 00:45）
      stairs = [
        { x: 220, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 268, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 316, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 364, y: GROUND_Y - 192, w: 48, h: 192 },
        { x: 6560, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 6608, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 6656, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 6704, y: GROUND_Y - 192, w: 48, h: 192 },
        { x: 6752, y: GROUND_Y - 240, w: 48, h: 240 }
      ];

      // 7. 存檔旗
      checkpoints = [
        { x: 4340, y: GROUND_Y, activated: false, label: '9-1 珊瑚礁與雲上刺龜中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '9-1 主任上下倒掛水管反向沖飛競技場' }
      ];
      activeCheckpoint = null;

      // 8. 金幣引導線
      coins = [];
      for (let i = 0; i < 6; i++) {
        coins.push({ x: 2800 + i * 110, y: 260 + (i % 2) * 80, r: 14, collected: false, bob: i * 0.5 });
      }

      // 9. 9-1 經典超現實混搭敵人（飛天紅龜、水中雲上刺龜、防炎黑甲蟲、雙層珊瑚礁鐵鎚兄弟、雙白魷魚）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 95, maxX = x + 95, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e91_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 80), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.4 + Math.random() * 1.0,
          hopCd: 2.2 + Math.random() * 1.2,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      // 開場飛天龜
      spawnEn('small4', 1240, 290, 1120, 1380);
      spawnEn('small4', 2140, 250, 2020, 2260);
      // 中段水中雲上刺龜＋防炎黑甲蟲
      spawnEn('lakitu', 3980, 150, 3820, 4240);
      spawnEn('buzzy',  4120, GROUND_Y, 3920, 4280);
      // 雙層粉紅珊瑚礁：水中鐵鎚兄弟！
      spawnEn('hammerBro', 5040, GROUND_Y - 132, 4950, 5180);
      spawnEn('hammerBro', 5080, GROUND_Y - 264, 5015, 5160);
      // 珊瑚礁後雙白魷魚＋黑甲蟲＋飛天龜
      spawnEn('blooper', 5820, 260, 5680, 6080);
      spawnEn('blooper', 6120, 300, 5940, 6360);
      spawnEn('buzzy',   6260, GROUND_Y, 6060, 6460);
      spawnEn('small4',  6880, 240, 6760, 7040);

      // 10. 終點競技場大魔王：9-1 夢幻水壓教官・俊志主任（bigmonster2）
      const bDef = ENEMY_DEFS.w9_1boss2 || ENEMY_DEFS.w8_4boss2;
      bossRef = {
        id: 'boss91_' + Math.random().toString(36).slice(2),
        typeKey: 'w9_1boss2', def: bDef,
        x: arenaTop1.x + arenaTop1.w * 0.5, y: 235,
        vx: 0, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 235,
        hoverBoss: true,
        w91PipeShield: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8B: 第 34 關「World 9-2 珊瑚長橋」（致敬 Lost Levels 9-2：無底深淵4連倒掛食人花水管＋水中雲上刺龜追擊＋雙層粉紅珊瑚礁長橋＋巨型粉紅樹台3連金幣列＋俊志主任「方案C 水晶鏡面折射雷射破陣戰」）
       ================================================================ */
    function buildLevelStage9_2() {
      inUndergroundSection = false;
      inUnderwaterSection = true; // 9-2 全程於藍天白雲下水下游泳！
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];

      // 重置 9-2 方案 C：水晶鏡面折射雷射破陣戰狀態
      w9_2Phase = 'idle';
      w9_2PhaseTimer = 1.8;
      w9_2LaserLane = 0;
      w9_2MirrorActive = false;
      w9_2MirrorX = 7680;
      w9_2MirrorY = 215;
      w9_2BreakTimer = 0;
      w9_2ReflectFxTimer = 0;
      w9_2OrbCd = 1.8;

      // 0. 影片 00:04 招牌「無底深淵 4 連倒掛水管」上方綠珊瑚磚天花板（x=680..2260）
      for (let cx = 680; cx < 2260; cx += BLOCK_SIZE) {
        ceilingBlocks.push({ x: cx, y: 0, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }

      // 1. 9-2 超長無底深淵配置（起點短岸後即無底深淵，考驗全程精準划水，中段與樹台區皆懸空於深淵之上！）
      pits = [
        { x1: 680,  x2: 2420 }, // 4 連倒掛食人花水管大深淵
        { x1: 2740, x2: 4300 }, // 雙層粉紅珊瑚礁上下水管大深淵
        { x1: 4620, x2: 6420 }  // 4 座巨型粉紅樹頂高台大深淵
      ];

      // 2. 9-2 經典水管群（開場直立食人花水管 ＋ 4 連倒掛水管 ＋ 珊瑚礁上下雙向交錯水管）
      pipes = [
        // 開場高聳直立食人花水管（影片 00:02）
        { x: 480,  w: 76, h: 128, inverted: false, secret: false, entered: false },
        // 無底深淵 4 連倒掛食人花水管（影片 00:04～00:08）
        { x: 920,  w: 76, h: 124, baseY: 172, inverted: true, secret: false, entered: false, noPlant: true },
        { x: 1260, w: 76, h: 152, baseY: 200, inverted: true, secret: false, entered: false, noPlant: true },
        { x: 1620, w: 76, h: 132, baseY: 180, inverted: true, secret: false, entered: false, noPlant: true },
        { x: 1960, w: 76, h: 160, baseY: 208, inverted: true, secret: false, entered: false, noPlant: true },
        // 粉紅珊瑚礁上下雙向水管迷陣（影片 00:11～00:20）
        { x: 2960, w: 76, h: 108, baseY: GROUND_Y - 148, inverted: false, secret: false, entered: false },
        { x: 3260, w: 76, h: 112, baseY: GROUND_Y - 148 + 112, inverted: true, secret: false, entered: false, noPlant: true },
        { x: 3680, w: 76, h: 104, baseY: GROUND_Y - 196, inverted: false, secret: false, entered: false },
        { x: 3960, w: 76, h: 116, baseY: GROUND_Y - 196 + 116, inverted: true, secret: false, entered: false, noPlant: true }
      ];
      pipes.filter((p) => !p.noPlant).forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 3. 平台：雙層粉紅珊瑚礁長橋 ＋ 4 座巨型粉紅樹頂高台 ＋ 魔王房中央 2 條「珊瑚長橋掩體」！
      platforms = [
        // 中段粉紅珊瑚礁長橋（影片 00:11～00:20）
        { x: 2840, y: GROUND_Y - 148, cols: 11, w: 11 * BLOCK_SIZE, h: BLOCK_SIZE, coral92: true },
        { x: 3560, y: GROUND_Y - 196, cols: 12, w: 12 * BLOCK_SIZE, h: BLOCK_SIZE, coral92: true },
        // 後半段 4 座高低錯落「巨型粉紅樹頂高台」（影片 00:21～00:25）
        { x: 4740, y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE, pinkTree92: true },
        { x: 5160, y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE, pinkTree92: true },
        { x: 5600, y: GROUND_Y - 156, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE, pinkTree92: true },
        { x: 6020, y: GROUND_Y - 236, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE, pinkTree92: true },
        // 🪞 魔王房核心地形（方案 C）：兩條懸浮粉紅珊瑚礁長橋掩體（切出上／中／下三條水中雷射閃避航道！）
        { x: 7660, y: 278, cols: 6, w: 6 * BLOCK_SIZE, h: 32, coral92: true },
        { x: 7660, y: 448, cols: 6, w: 6 * BLOCK_SIZE, h: 32, coral92: true }
      ];

      // 4. 問號補給磚（沿途＋魔王房前神裝補給）
      blocks = [];
      const addBlk = (x, y, type = 'qblock', extra = {}) => {
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type, used: false, broken: false, bumpY: 0,
          ...extra
        });
      };
      addBlk(2540, GROUND_Y - 180, 'qblock');
      addBlk(4460, GROUND_Y - 180, 'qblock');
      addBlk(7240, GROUND_Y - 180, 'qblock');
      addBlk(7288, GROUND_Y - 180, 'qblock');

      // 5. 水下 8 階綠磚大階梯（影片 00:26）
      stairs = [
        { x: 6560, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 6608, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 6656, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 6704, y: GROUND_Y - 192, w: 48, h: 192 },
        { x: 6752, y: GROUND_Y - 240, w: 48, h: 240 }
      ];

      // 6. 存檔旗
      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '9-2 珊瑚長橋與粉紅樹台中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '9-2 主任水晶鏡面折射雷射競技場' }
      ];
      activeCheckpoint = null;

      // 7. 影片 00:23 招牌「巨型粉紅樹頂 3 連金幣列」！
      coins = [];
      const treeCoinBases = [
        [4810, GROUND_Y - 184],
        [5230, GROUND_Y - 264],
        [5670, GROUND_Y - 200],
        [6090, GROUND_Y - 280]
      ];
      treeCoinBases.forEach(([tx, ty], tIdx) => {
        for (let k = 0; k < 3; k++) {
          coins.push({ x: tx + k * 42, y: ty, r: 14, collected: false, bob: (tIdx * 3 + k) * 0.45 });
        }
      });

      // 8. 9-2 經典敵人（水中雲上刺龜全程空襲＋珊瑚礁刺刺龜＋深海白魷魚＋飛天紅龜）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e92_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 85), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      // 4 連倒掛水管深淵：水中雲上刺龜追擊＋白魷魚
      spawnEn('lakitu',  1120, 140, 860, 2320);
      spawnEn('blooper', 1520, 320, 1280, 1840);
      // 粉紅珊瑚礁長橋：刺刺龜巡邏＋第二隻雲上刺龜
      spawnEn('spiny',   3120, GROUND_Y - 148, 2880, 3320);
      spawnEn('lakitu',  3480, 140, 2900, 4240);
      spawnEn('spiny',   3820, GROUND_Y - 196, 3600, 4080);
      // 粉紅樹台區：飛天紅龜＋白魷魚
      spawnEn('small4',  5020, 240, 4840, 5240);
      spawnEn('blooper', 5480, 290, 5260, 5740);
      spawnEn('small4',  5920, 220, 5740, 6160);

      // 9. 終點競技場大魔王：9-2 珊瑚雷射教官・俊志主任（bigmonster2，展開水晶折射護盾！）
      const bDef = ENEMY_DEFS.w9_2boss2 || ENEMY_DEFS.w9_1boss2;
      bossRef = {
        id: 'boss92_' + Math.random().toString(36).slice(2),
        typeKey: 'w9_2boss2', def: bDef,
        x: 8240, y: 265,
        vx: 0, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 265,
        hoverBoss: true,
        w92LaserShield: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8C: 第 35 關「World 9-3 藍天城堡」（致敬 Lost Levels 9-3：藍天白雲卻是灰磚城堡＋空中吊橋旋轉火棒＋砲彈鐵鎚城牆＋高空彈簧細柱＋俊志主任「方案B 城堡跳板空中灌籃破城戰」）
       ================================================================ */
    function buildLevelStage9_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false; // 9-3 結束水下游泳，重返藍天白雲戶外「天空城堡」！
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];

      // 重置 9-3 方案 B：城堡跳板空中灌籃破城戰狀態
      w9_3BreakTimer = 0;
      w9_3OrbActive = false;
      w9_3OrbX = 8160;
      w9_3OrbY = 155;
      w9_3OrbCd = 1.4;
      w9_3DunkFxTimer = 0;
      w9_3DunkX = 8160;
      w9_3AtkCd = 1.55;

      // 1. 藍天城堡深淵配置（起點熔岩溝、空中旋轉火棒吊橋深淵、高空彈簧細柱深淵）
      pits = [
        { x1: 680,  x2: 920 },   // 開場城堡熔岩溝
        { x1: 1520, x2: 2480 },  // 空中城堡吊橋＋旋轉火棒大深淵
        { x1: 3780, x2: 4040 },  // 砲彈城牆深溝
        { x1: 5040, x2: 6180 }   // 高空彈簧跳板＋灰磚細柱大深淵！
      ];

      // 2. 9-3 食人花水管群
      pipes = [
        { x: 1060, w: 76, h: 112, inverted: false, secret: false, entered: false },
        { x: 2740, w: 76, h: 118, inverted: false, secret: false, entered: false },
        { x: 4680, w: 76, h: 108, inverted: false, secret: false, entered: false }
      ];
      pipes.forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 3. 空中城堡旋轉火棒＋熔岩跳火球（9-3 招牌「戶外藍天旋轉火棒」！）
      fireBars = [
        { cx: 1780, cy: GROUND_Y - 120, angle: 0.4, speed: 2.2, count: 6, spacing: 24 },
        { cx: 2220, cy: GROUND_Y - 140, angle: 2.6, speed: -2.3, count: 6, spacing: 24 },
        { cx: 3480, cy: GROUND_Y - 170, angle: 1.2, speed: 2.1, count: 5, spacing: 24 }
      ];
      lavaJumpers = [
        { x: 800,  y: VIEW_H + 20, vy: 0, active: false, wait: 0.7, launchVy: -920 },
        { x: 1980, y: VIEW_H + 20, vy: 0, active: false, wait: 1.0, launchVy: -940 },
        { x: 3910, y: VIEW_H + 20, vy: 0, active: false, wait: 0.8, launchVy: -920 }
      ];

      // 4. 黑鐵砲彈發射台（中段城牆＋魔王房高空城樓支援砲塔！）
      billBlasters = [
        { x: 2980, y: GROUND_Y - 120, w: 60, h: 120, cd: 1.5, interval: 2.6, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 4160, y: GROUND_Y - 136, w: 60, h: 136, cd: 1.8, interval: 2.5, arena: false, dir: -1, active: true, animState: 'idle', animTimer: 0 },
        { x: 8340, y: GROUND_Y - 310, w: 60, h: 120, cd: 2.2, interval: 3.1, arena: true,  dir: -1, active: true, animState: 'idle', animTimer: 0 }
      ];

      // 5. 平台：空中城堡吊橋、高空彈簧窄柱、以及魔王房右側「🏰 藍天高空城樓」！
      platforms = [
        // 空中城堡吊橋段（x=1560..2440）
        { x: 1580, y: GROUND_Y - 96,  cols: 4, w: 4 * BLOCK_SIZE, h: 28, castleBridge93: true },
        { x: 2040, y: GROUND_Y - 120, cols: 4, w: 4 * BLOCK_SIZE, h: 28, castleBridge93: true },
        // 高空彈簧細柱段（x=5040..6180）
        { x: 5260, y: GROUND_Y - 150, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE, castleBridge93: true },
        { x: 5540, y: GROUND_Y - 210, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE, castleBridge93: true },
        { x: 5820, y: GROUND_Y - 160, cols: 2, w: 2 * BLOCK_SIZE, h: BLOCK_SIZE, castleBridge93: true },
        // 🏰 魔王房核心城樓（方案 B）：俊志主任居高臨下駐守於此！
        { x: 8040, y: GROUND_Y - 190, cols: 6, w: 6 * BLOCK_SIZE, h: 36, tower93: true }
      ];

      // 6. 超級彈簧跳板（中段飛躍深淵跳板 ＋ 魔王房 2 顆「🟢 超級綠彈簧」飛天灌籃！）
      springs = [
        { x: 4960, y: GROUND_Y, w: 46, h: 42, power: -1080, compress: 0, label: '🟢 飛躍深淵跳板！' },
        { x: 7620, y: GROUND_Y, w: 50, h: 44, power: -1160, compress: 0, superSpring93: true, label: '🟢 藍天飛天彈簧！撞破高空光球灌籃！' },
        { x: 7860, y: GROUND_Y, w: 50, h: 44, power: -1160, compress: 0, superSpring93: true, label: '🟢 藍天飛天彈簧！撞破高空光球灌籃！' }
      ];

      // 7. 磚塊與雙層灰磚城牆（鐵鎚兄弟據點＋魔王房前補給）
      blocks = [];
      const addBlk = (x, y, type = 'brick', extra = {}) => {
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type, used: false, broken: false, bumpY: 0,
          ...extra
        });
      };
      addBlk(1240, GROUND_Y - 156, 'qblock');
      // 雙層城牆紅磚陣（x=3240..3528）
      for (let i = 0; i < 6; i++) addBlk(3240 + i * BLOCK_SIZE, GROUND_Y - 136, 'brick');
      for (let i = 0; i < 4; i++) addBlk(3288 + i * BLOCK_SIZE, GROUND_Y - 264, i === 1 ? 'qblock' : 'brick');
      addBlk(4520, GROUND_Y - 156, 'qblock');
      addBlk(7240, GROUND_Y - 156, 'qblock');
      addBlk(7288, GROUND_Y - 156, 'qblock');

      // 8. 經典灰磚終點 8 階大階梯
      stairs = [
        { x: 6460, y: GROUND_Y - 48,  w: 48, h: 48 },
        { x: 6508, y: GROUND_Y - 96,  w: 48, h: 96 },
        { x: 6556, y: GROUND_Y - 144, w: 48, h: 144 },
        { x: 6604, y: GROUND_Y - 192, w: 48, h: 192 },
        { x: 6652, y: GROUND_Y - 240, w: 48, h: 240 }
      ];

      // 9. 存檔旗
      checkpoints = [
        { x: 4380, y: GROUND_Y, activated: false, label: '9-3 砲彈鐵鎚城牆中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '9-3 主任城堡跳板空中灌籃競技場' }
      ];
      activeCheckpoint = null;

      // 10. 金幣引導線（標示高空彈簧飛躍弧線）
      coins = [];
      const arc93 = [
        [5080, GROUND_Y - 240], [5160, GROUND_Y - 280], [5320, GROUND_Y - 220],
        [5580, GROUND_Y - 280], [5860, GROUND_Y - 230]
      ];
      arc93.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.55 });
      });

      // 11. 9-3 敵人配置（防炎黑甲蟲、雙層城牆鐵鎚兄弟、飛天紅龜）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 100, maxX = x + 100, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e93_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 85), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.3 + Math.random() * 0.9,
          hopCd: 2.2 + Math.random() * 1.2,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      spawnEn('buzzy',     560,  GROUND_Y, 380, 650);
      spawnEn('buzzy',     1320, GROUND_Y, 1180, 1480);
      spawnEn('small4',    1920, 250, 1780, 2100);
      spawnEn('hammerBro', 3340, GROUND_Y - 136, 3260, 3490);
      spawnEn('hammerBro', 3380, GROUND_Y - 264, 3300, 3460);
      spawnEn('buzzy',     4480, GROUND_Y, 4340, 4640);
      spawnEn('small4',    5420, 210, 5260, 5620);
      spawnEn('small4',    5740, 190, 5580, 5940);
      spawnEn('hammerBro', 6320, GROUND_Y, 6220, 6420);

      // 12. 終點競技場大魔王：9-3 藍天城樓教官・俊志主任（bigmonster2，駐守高空城樓並展開城樓護盾！）
      const bDef = ENEMY_DEFS.w9_3boss2 || ENEMY_DEFS.w9_2boss2;
      bossRef = {
        id: 'boss93_' + Math.random().toString(36).slice(2),
        typeKey: 'w9_3boss2', def: bDef,
        x: 8160, y: GROUND_Y - 190,
        vx: -110, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y - 190,
        hoverBoss: true,
        w93TowerShield: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8D: 第 36 關「World 9-4 暗黑熔岩要塞」（第九章大結局！還原超長巨型旋轉火棒＋雙層磚塊迷陣＋熔岩豎井移動浮台雙火棒攀爬＋三連火棒＆黑甲蟲窄橋＋鐵鎚兄弟石柱＋俊志主任「方案C 熔岩漲潮・極凍洩洪閘門冰封大決戰」＋黃金斬斧！）
       ================================================================ */
    function buildLevelStage9_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];

      // 重置 9-4 方案 C：熔岩漲潮・極凍洩洪閘門冰封大決戰狀態
      w9_4TideState = 'calm';
      w9_4TideTimer = 2.6;
      w9_4LavaY = GROUND_Y + 46;
      w9_4FreezeTimer = 0;
      w9_4CryoFxTimer = 0;
      w9_4GateActive = false;
      w9_4GateSide = 0;
      w9_4GateX = 7650;
      w9_4GateY = GROUND_Y - 255;
      w9_4AtkCd = 1.45;

      // 0. 暗黑灰磚要塞天花板（保留熔岩豎井與魔王高台區挑高視野）
      for (let cx = 0; cx < 2920; cx += BLOCK_SIZE) {
        ceilingBlocks.push({ x: cx, y: 0, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let cx = 3840; cx < 7380; cx += BLOCK_SIZE) {
        ceilingBlocks.push({ x: cx, y: 0, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }

      // 1. 熔岩深溝配置（開場巨棒熔岩溝、熔岩豎井、黑甲蟲窄橋深淵、鐵鎚兄弟石柱深淵、多柱熔岩跳躍、最終吊橋熔岩池）
      pits = [
        { x1: 960,  x2: 1180 }, // 開場熔岩溝
        { x1: 2980, x2: 3740 }, // 熔岩豎井（移動浮台＋雙火棒攀爬）
        { x1: 4760, x2: 5140 }, // 防炎黑甲蟲窄橋熔岩溝
        { x1: 5280, x2: 5900 }, // 浮空鐵鎚兄弟石柱深淵
        { x1: 6340, x2: 7180 }, // 終極多柱熔岩跳躍區
        { x1: 7500, x2: 8300 }  // 最終熔岩吊橋下方的熔岩池！
      ];

      // 2. 灰白食人花水管（影片 00:26）
      pipes = [
        { x: 4580, w: 76, h: 112, inverted: false, secret: false, entered: false }
      ];
      pipes.forEach((p, idx) => {
        piranhaPlants.push({
          x: p.x + p.w * 0.5,
          baseY: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h,
          w: 44, h: 54,
          phase: idx * 1.35,
          rise: 0,
          dead: false
        });
      });

      // 3. 9-4 招牌高密度旋轉火棒陣（含開場雙向火棒、影片 00:05 超長 9 球巨型火棒、熔岩豎井雙火棒、三連火棒、窄巷火棒）
      fireBars = [
        { cx: 520,  cy: GROUND_Y - 110, angle: 0.3, speed:  2.2, count: 6, spacing: 23 },
        { cx: 840,  cy: 112,            angle: 2.2, speed: -2.2, count: 6, spacing: 23 },
        { cx: 1360, cy: GROUND_Y - 190, angle: 0.8, speed:  1.75, count: 9, spacing: 22 }, // 超長巨型火棒！
        { cx: 3040, cy: GROUND_Y - 165, angle: 1.5, speed:  2.1, count: 5, spacing: 22 },
        { cx: 3680, cy: GROUND_Y - 175, angle: 3.1, speed: -2.1, count: 5, spacing: 22 },
        { cx: 4040, cy: GROUND_Y - 115, angle: 0.2, speed:  2.3, count: 5, spacing: 22 },
        { cx: 4240, cy: GROUND_Y - 150, angle: 2.0, speed: -2.3, count: 5, spacing: 22 },
        { cx: 4440, cy: GROUND_Y - 115, angle: 1.1, speed:  2.3, count: 5, spacing: 22 },
        { cx: 6040, cy: 118,            angle: 0.6, speed:  2.2, count: 5, spacing: 22 },
        { cx: 6180, cy: GROUND_Y - 115, angle: 2.7, speed: -2.2, count: 5, spacing: 22 }
      ];

      // 4. 熔岩跳躍火球
      lavaJumpers = [
        { x: 1070, y: VIEW_H + 20, vy: 0, active: false, wait: 0.6, launchVy: -900 },
        { x: 3360, y: VIEW_H + 20, vy: 0, active: false, wait: 0.9, launchVy: -920 },
        { x: 6560, y: VIEW_H + 20, vy: 0, active: false, wait: 0.7, launchVy: -910 },
        { x: 6860, y: VIEW_H + 20, vy: 0, active: false, wait: 1.1, launchVy: -910 }
      ];

      // 5. 橫向移動浮台（熔岩豎井浮台 ＋ 魔王房高空極凍洩洪浮台！）
      movingPlatforms = [
        { x: 3140, y: GROUND_Y - 88,  w: 118, h: 24, minX: 3040, maxX: 3560, vx: 120, vy: 0, axis: 'x' },
        { x: 7850, y: GROUND_Y - 210, w: 126, h: 24, minX: 7785, maxX: 8010, vx: 110, vy: 0, axis: 'x' }
      ];

      // 6. 懸空灰磚平台（階梯細台、黑甲蟲窄橋、鐵鎚石柱、多柱熔岩跳躍 ＋ 魔王房「🌋 漲潮避難高台＆極凍閘門台」！）
      platforms = [
        // 磚塊迷陣後錯落細台（影片 00:13）
        { x: 2560, y: GROUND_Y - 96,  cols: 2, w: 2 * BLOCK_SIZE, h: 28 },
        { x: 2740, y: GROUND_Y - 168, cols: 2, w: 2 * BLOCK_SIZE, h: 28 },
        // 黑甲蟲窄橋（影片 00:28）
        { x: 4780, y: GROUND_Y - 64,  cols: 7, w: 7 * BLOCK_SIZE, h: 28 },
        // 浮空鐵鎚兄弟石柱陣（影片 00:34）
        { x: 5360, y: GROUND_Y - 130, cols: 3, w: 3 * BLOCK_SIZE, h: 32 },
        { x: 5620, y: GROUND_Y - 190, cols: 3, w: 3 * BLOCK_SIZE, h: 32 },
        // 終極多柱熔岩跳躍（影片 00:43）
        { x: 6420, y: GROUND_Y - 68,  cols: 2, w: 2 * BLOCK_SIZE, h: 32 },
        { x: 6660, y: GROUND_Y - 112, cols: 2, w: 2 * BLOCK_SIZE, h: 32 },
        { x: 6900, y: GROUND_Y - 76,  cols: 2, w: 2 * BLOCK_SIZE, h: 32 },
        // ❄️ 魔王房（方案 C）：左右兩座「漲潮避難高台」＋ 兩座低矮跳板短柱（讓玩家在熔岩漲潮時秒跳上高台撞極凍閘門！）
        { x: 7540, y: GROUND_Y - 92,  cols: 2, w: 96,  h: 26, fortress94: true },
        { x: 8160, y: GROUND_Y - 92,  cols: 2, w: 96,  h: 26, fortress94: true },
        { x: 7560, y: GROUND_Y - 188, cols: 4, w: 192, h: 28, fortress94: true },
        { x: 8090, y: GROUND_Y - 188, cols: 4, w: 192, h: 28, fortress94: true }
      ];

      // 7. 雙層問號磚塊迷陣（影片 00:07～00:10）＋ 魔王房前雙神裝補給
      blocks = [];
      const addBlk = (x, y, type = 'brick', extra = {}) => {
        blocks.push({
          x, y, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type, used: false, broken: false, bumpY: 0,
          ...extra
        });
      };
      // 下層交錯磚列
      for (let i = 0; i < 8; i++) {
        addBlk(1680 + i * BLOCK_SIZE, GROUND_Y - 144, (i === 1 || i === 4 || i === 7) ? 'qblock' : 'brick');
      }
      // 上層交錯磚列（含火焰花補給）
      for (let i = 0; i < 6; i++) {
        addBlk(1776 + i * BLOCK_SIZE, GROUND_Y - 268, (i === 2 || i === 5) ? 'qblock' : 'brick');
      }
      addBlk(5460, GROUND_Y - 40,  'qblock'); // 石柱區下層繞道補給
      addBlk(7240, GROUND_Y - 156, 'qblock'); // 最終吊橋前神裝補給
      addBlk(7288, GROUND_Y - 156, 'qblock');

      // 8. 最終熔岩吊橋與金色斧頭（需擊敗俊志主任才可斬斷吊橋完成第九章大結局！）
      castleBridge = {
        x: 7500, y: GROUND_Y, w: 800, h: 28,
        segments: 16, intact: true, collapsing: false, collapsedCount: 0, collapseTimer: 0
      };
      castleAxe = {
        x: 8320, y: GROUND_Y - 58, w: 46, h: 52, triggered: false
      };

      // 9. 存檔旗
      checkpoints = [
        { x: 3900, y: GROUND_Y, activated: false, label: '9-4 三連火棒與黑甲蟲窄橋中段存檔點' },
        { x: 7360, y: GROUND_Y, activated: false, label: '9-4 主任極凍洩洪閘門冰封最終決戰' }
      ];
      activeCheckpoint = null;

      // 10. 金幣引導線（標示熔岩豎井與多柱跳躍安全落點）
      coins = [];
      const guide94 = [
        [3180, GROUND_Y - 150], [3320, GROUND_Y - 175], [3460, GROUND_Y - 150],
        [6460, GROUND_Y - 135], [6700, GROUND_Y - 178], [6940, GROUND_Y - 142]
      ];
      guide94.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 11. 9-4 暗黑要塞敵人配置（防炎黑甲蟲群、紅龜、浮空石柱鐵鎚兄弟）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 95, maxX = x + 95, extra = {}) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e94_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 85), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.3 + Math.random() * 0.9,
          hopCd: 2.2 + Math.random() * 1.2,
          shellState: null, shellSpin: 0,
          ...extra
        });
      };
      spawnEn('buzzy',     1860, GROUND_Y, 1680, 2120);
      spawnEn('buzzy',     4880, GROUND_Y - 64, 4795, 5095);
      spawnEn('buzzy',     5020, GROUND_Y - 64, 4795, 5095);
      spawnEn('small2',    5200, GROUND_Y, 5150, 5265);
      spawnEn('hammerBro', 5420, GROUND_Y - 130, 5375, 5495);
      spawnEn('hammerBro', 5680, GROUND_Y - 190, 5635, 5755);

      // 12. 第九章最終大魔王：9-4 暗黑熔岩教官・俊志主任（bigmonster2，開啟熔岩炎魔護盾！）
      const bDef = ENEMY_DEFS.w9_4boss2 || ENEMY_DEFS.w9_3boss2;
      bossRef = {
        id: 'boss94_' + Math.random().toString(36).slice(2),
        typeKey: 'w9_4boss2', def: bDef,
        x: 8140, y: GROUND_Y,
        vx: -115, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        w94LavaShield: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 1.4, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8E: 第 37 關「World 10-1 叢林突擊」（新篇章《拯救小武老師大作戰》！忠實還原魂斗羅 1 代 AREA 1：8 方向無限射擊＋↓跳下穿平台＋飛天膠囊 M/S/L/R 神槍＋雙爆破鐵橋＋360° 旋轉砲台＋巨型藍色要塞防禦牆大魔王！）
       ================================================================ */
    function buildLevelStage10_1() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(37);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 初始化 10-1 魂斗羅叢林模式狀態（獨立拉長 1.4 倍：主路線 0~10640，魔王要塞 x=11300）
      contraState = {
        active: true,
        weapon: 'N',
        rapid: false,
        capsules: [
          { x: 1120,  y: 168, baseY: 168, vx: 135, kind: 'R', triggeredAtX: 560,   active: false, dead: false, phase: 0.0 },
          { x: 2180,  y: 156, baseY: 156, vx: 145, kind: 'M', triggeredAtX: 1620,  active: false, dead: false, phase: 1.1 },
          { x: 4160,  y: 158, baseY: 158, vx: 148, kind: 'S', triggeredAtX: 3580,  active: false, dead: false, phase: 2.2 },
          { x: 6420,  y: 162, baseY: 162, vx: 145, kind: 'L', triggeredAtX: 5840,  active: false, dead: false, phase: 0.7 },
          { x: 8040,  y: 156, baseY: 156, vx: 142, kind: 'R', triggeredAtX: 7460,  active: false, dead: false, phase: 1.5 },
          { x: 9280,  y: 160, baseY: 160, vx: 145, kind: 'M', triggeredAtX: 8720,  active: false, dead: false, phase: 2.6 },
          { x: 10460, y: 155, baseY: 155, vx: 130, kind: 'S', triggeredAtX: 9980,  active: false, dead: false, phase: 1.8 }
        ],
        pickups: [],
        // 牆面 360° 旋轉砲台（type: 'wall'）與岩壁重型固定砲塔（type: 'cannon'）
        turrets: [
          { x: 1620, y: GROUND_Y - 120, r: 36, hp: 6, maxHp: 6, type: 'wall',   angle: Math.PI, cd: 1.5,  dead: false, hitFlash: 0 },
          { x: 3060, y: GROUND_Y - 160, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.7,  dead: false, hitFlash: 0 },
          { x: 3920, y: GROUND_Y - 110, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.5,  dead: false, hitFlash: 0 },
          { x: 4940, y: GROUND_Y - 180, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.55, dead: false, hitFlash: 0 },
          { x: 6320, y: GROUND_Y - 150, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.5,  dead: false, hitFlash: 0 },
          { x: 7060, y: GROUND_Y - 210, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.4,  dead: false, hitFlash: 0 },
          { x: 7860, y: GROUND_Y - 135, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.4,  dead: false, hitFlash: 0 },
          { x: 8920, y: GROUND_Y - 165, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 9320, y: GROUND_Y - 130, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 9920, y: GROUND_Y - 190, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.35, dead: false, hitFlash: 0 }
        ],
        // 三座經典「爆破鐵橋」（1.4 倍長路線配置，踏上後橋身 4 節連續引爆崩塌！）
        bridges: [
          {
            x: 2360, y: GROUND_Y - 130, segW: 96, segCount: 4,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.42
          },
          {
            x: 5720, y: GROUND_Y - 140, segW: 96, segCount: 4,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.38
          },
          {
            x: 8300, y: GROUND_Y - 135, segW: 96, segCount: 4,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.36
          }
        ],
        // 關底大魔王：巨型藍色要塞防禦牆（位移 +3040px 至 x=11300，核心 x=11335）
        wallBoss: {
          x: 11300,
          coreX: 11335, coreY: GROUND_Y - 76, coreR: 46,
          cannon1Y: GROUND_Y - 196, cannon2Y: GROUND_Y - 246,
          cannonCd: 1.35, sniperCd: 1.75,
          breached: false, explodeTimer: 0, explodeTick: 0
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 1. 叢林水面峽谷（搭配三座爆破鐵橋與要塞前護城河）
      pits = [
        { x1: 2320, x2: 2780 }, // 第一爆破鐵橋水面峽谷
        { x1: 5680, x2: 6140 }, // 第二爆破鐵橋水面峽谷
        { x1: 8260, x2: 8720 }, // 第三爆破鐵橋水面峽谷
        { x1: 9420, x2: 9680 }  // 要塞前護城河
      ];

      // 2. 魂斗羅招牌多層叢林草地單向平台（1.4 倍完整鋪排，支援 ↑ 跳上、↓＋跳 下穿！）
      platforms = [
        // 開場叢林高台陣地
        { x: 340,   y: GROUND_Y - 130, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 820,   y: GROUND_Y - 240, cols: 5, w: 5 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 1260,  y: GROUND_Y - 130, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 1780,  y: GROUND_Y - 130, cols: 8, w: 8 * BLOCK_SIZE, h: 26, contraJungle: true },
        // 第一鐵橋後雙層陣地
        { x: 2840,  y: GROUND_Y - 130, cols: 7, w: 7 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 3340,  y: GROUND_Y - 240, cols: 5, w: 5 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 3820,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 4320,  y: GROUND_Y - 220, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 4820,  y: GROUND_Y - 135, cols: 7, w: 7 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 5280,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 26, contraJungle: true },
        // 第二鐵橋後叢林狙擊區
        { x: 6200,  y: GROUND_Y - 140, cols: 7, w: 7 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 6680,  y: GROUND_Y - 250, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 7160,  y: GROUND_Y - 130, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 7640,  y: GROUND_Y - 220, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 8000,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 26, contraJungle: true },
        // 第三鐵橋後要塞前哨防線
        { x: 8780,  y: GROUND_Y - 135, cols: 7, w: 7 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 9120,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 9460,  y: GROUND_Y - 120, cols: 4, w: 4 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 9780,  y: GROUND_Y - 160, cols: 6, w: 6 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 10180, y: GROUND_Y - 210, cols: 4, w: 4 * BLOCK_SIZE, h: 26, contraJungle: true },
        // 魔王戰場高低掩體平台（與要塞牆維持原本完美相對距離！）
        { x: 10660, y: GROUND_Y - 128, cols: 4, w: 4 * BLOCK_SIZE, h: 26, contraJungle: true },
        { x: 10940, y: GROUND_Y - 210, cols: 4, w: 4 * BLOCK_SIZE, h: 26, contraJungle: true }
      ];

      // 3. 補給問號磚（可答題補血＋集氣）
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(1980,  GROUND_Y - 260, 'qblock');
      addBlk(5380,  GROUND_Y - 156, 'qblock');
      addBlk(7920,  GROUND_Y - 156, 'qblock');
      addBlk(10300, GROUND_Y - 156, 'qblock');
      addBlk(10348, GROUND_Y - 156, 'qblock');

      // 4. 存檔旗
      checkpoints = [
        { x: 5560,  y: GROUND_Y, activated: false, label: '10-1 第二爆破鐵橋中段存檔點' },
        { x: 10420, y: GROUND_Y, activated: false, label: '10-1 叢林要塞防禦牆決戰入口' }
      ];
      activeCheckpoint = null;

      // 5. 金幣導引線
      coins = [];
      const coinPts = [
        [460,  GROUND_Y - 180], [540,  GROUND_Y - 180], [920,  GROUND_Y - 290], [1000, GROUND_Y - 290],
        [2480, GROUND_Y - 190], [2600, GROUND_Y - 190], [4420, GROUND_Y - 270], [4500, GROUND_Y - 270],
        [5840, GROUND_Y - 200], [5960, GROUND_Y - 200], [8420, GROUND_Y - 195], [8540, GROUND_Y - 195],
        [9520, GROUND_Y - 180], [9600, GROUND_Y - 180]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 6. 叢林伏兵巡邏隊（1.4 倍完整巡邏配置）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e101_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 95), vy: 0,
          w: def.w, h: def.h,
          hp: def.hp || 1, maxHp: def.hp || 1,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.5 + Math.random() * 0.8,
          hopCd: 2.2 + Math.random() * 1.0,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    680,  GROUND_Y, 500, 920);
      spawnEn('small2',    1160, GROUND_Y, 960, 1420);
      spawnEn('hammerBro', 1920, GROUND_Y - 130, 1800, 2120);
      spawnEn('small1',    3080, GROUND_Y - 130, 2880, 3160);
      spawnEn('small2',    3560, GROUND_Y, 3320, 3760);
      spawnEn('hammerBro', 4020, GROUND_Y - 140, 3840, 4100);
      spawnEn('small1',    4980, GROUND_Y - 135, 4840, 5140);
      spawnEn('small2',    5380, GROUND_Y, 5160, 5500);
      spawnEn('small1',    6400, GROUND_Y - 140, 6220, 6520);
      spawnEn('hammerBro', 6840, GROUND_Y - 250, 6700, 6940);
      spawnEn('small2',    7340, GROUND_Y - 130, 7180, 7440);
      spawnEn('hammerBro', 7800, GROUND_Y - 220, 7660, 7920);
      spawnEn('small1',    8960, GROUND_Y - 135, 8800, 9100);
      spawnEn('hammerBro', 9940, GROUND_Y - 160, 9800, 10040);

      // 7. 終點大魔王：10-1 叢林要塞・防禦牆核心（鎖定在右側要塞內 x=11335）
      const bDef = ENEMY_DEFS.w10_1boss || ENEMY_DEFS.w9_4boss2;
      bossRef = {
        id: 'boss101_' + Math.random().toString(36).slice(2),
        typeKey: 'w10_1boss', def: bDef,
        x: 11335, y: GROUND_Y,
        vx: 0, vy: 0,
        w: 112, h: 156,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        isContraWallBoss: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8F: 第 38 關「World 10-2 基地內部」（忠實融合魂斗羅 2 關基地核心防線！3 道通電雷射閘門＋紅色核心節點＋週期高壓電地板＋重型 360° 旋轉砲台＋關底「🤖 基地主控核心・雙重雷射系統」大魔王！）
       ================================================================ */
    function buildLevelStage10_2() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(38);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 基地內部無掉落深淵，但有 6 處高壓電地板與 4 道高壓雷射閘門封鎖線（1.4 倍加長路線：0~10640，主控室 x=11180）
      pits = [];

      contraState = {
        active: true,
        weapon: 'M', // 攻入基地內部初始配發 M 高速機槍，搭配過熱控溫進入高強度火力交戰！
        rapid: false,
        capsules: [
          { x: 960,   y: 160, baseY: 160, vx: 138, kind: 'R', triggeredAtX: 460,  active: false, dead: false, phase: 0.2 },
          { x: 2680,  y: 152, baseY: 152, vx: 145, kind: 'S', triggeredAtX: 2100, active: false, dead: false, phase: 1.4 },
          { x: 4960,  y: 156, baseY: 156, vx: 148, kind: 'L', triggeredAtX: 4400, active: false, dead: false, phase: 2.3 },
          { x: 7160,  y: 154, baseY: 154, vx: 142, kind: 'R', triggeredAtX: 6600, active: false, dead: false, phase: 0.9 },
          { x: 8960,  y: 158, baseY: 158, vx: 145, kind: 'M', triggeredAtX: 8400, active: false, dead: false, phase: 1.9 },
          { x: 10360, y: 152, baseY: 152, vx: 136, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.6 }
        ],
        pickups: [],
        // 10 座基地 360° 旋轉砲台＆重型砲塔（搭配過熱系統微調血量與射擊間隔）
        turrets: [
          { x: 1120, y: GROUND_Y - 195, r: 36, hp: 6, maxHp: 6, type: 'wall',   angle: Math.PI, cd: 1.45, dead: false, hitFlash: 0 },
          { x: 2120, y: GROUND_Y - 150, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.50, dead: false, hitFlash: 0 },
          { x: 3240, y: GROUND_Y - 230, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.40, dead: false, hitFlash: 0 },
          { x: 4380, y: GROUND_Y - 145, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.45, dead: false, hitFlash: 0 },
          { x: 5420, y: GROUND_Y - 220, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 6580, y: GROUND_Y - 150, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 7420, y: GROUND_Y - 225, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.35, dead: false, hitFlash: 0 },
          { x: 8460, y: GROUND_Y - 150, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.35, dead: false, hitFlash: 0 },
          { x: 9220, y: GROUND_Y - 215, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 9920, y: GROUND_Y - 155, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 }
        ],
        bridges: [],
        wallBoss: null,
        // 🚧 4 道基地高壓雷射閘門（紅核血量依武器過熱節奏微調為 6/7/8/9，控溫點放拆核更順手！）
        securityGates: [
          {
            id: 'gate1', x: 2540, label: '第 1 區外圍雷射防線', open: false,
            cores: [
              { id: 'g1_c1', x: 2512, y: GROUND_Y - 95,  r: 26, hp: 6, maxHp: 6, dead: false, hitFlash: 0 },
              { id: 'g1_c2', x: 2512, y: GROUND_Y - 225, r: 26, hp: 6, maxHp: 6, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'gate2', x: 5080, label: '第 2 區能源通道閘門', open: false,
            cores: [
              { id: 'g2_c1', x: 5052, y: GROUND_Y - 95,  r: 26, hp: 7, maxHp: 7, dead: false, hitFlash: 0 },
              { id: 'g2_c2', x: 5052, y: GROUND_Y - 225, r: 26, hp: 7, maxHp: 7, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'gate3', x: 7680, label: '第 3 區核心中樞防線', open: false,
            cores: [
              { id: 'g3_c1', x: 7652, y: GROUND_Y - 88,  r: 26, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'g3_c2', x: 7652, y: GROUND_Y - 190, r: 26, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'g3_c3', x: 7652, y: GROUND_Y - 292, r: 26, hp: 8, maxHp: 8, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'gate4', x: 9820, label: '主控室最終封鎖閘門', open: false,
            cores: [
              { id: 'g4_c1', x: 9792, y: GROUND_Y - 88,  r: 26, hp: 9, maxHp: 9, dead: false, hitFlash: 0 },
              { id: 'g4_c2', x: 9792, y: GROUND_Y - 190, r: 26, hp: 9, maxHp: 9, dead: false, hitFlash: 0 },
              { id: 'g4_c3', x: 9792, y: GROUND_Y - 292, r: 26, hp: 9, maxHp: 9, dead: false, hitFlash: 0 }
            ]
          }
        ],
        // ⚡ 6 處基地地板週期性高壓電陷阱（4.0 秒循環，預警拉長至 0.9 秒，跳上鋼架閃避更流暢！）
        shockFloors: [
          { x1: 1380, x2: 1620, phase: 0.0 },
          { x1: 3420, x2: 3680, phase: 1.4 },
          { x1: 5680, x2: 5940, phase: 0.7 },
          { x1: 6820, x2: 7080, phase: 2.1 },
          { x1: 8220, x2: 8480, phase: 1.1 },
          { x1: 9020, x2: 9260, phase: 2.6 }
        ],
        // 🧠 10-2 關底大魔王：基地主控核心・雙重雷射守護系統（位移 +3040px 至 x=11180）
        baseCoreBoss: {
          centerX: 11180,
          eyeX: 11180, eyeY: GROUND_Y - 235,
          movePhase: 0,
          orbCd: 1.15,
          laserCd: 3.4,
          laserCharge: 0,
          laserFire: 0,
          laserTargetX: 10860,
          laserTargetX2: null,
          breached: false,
          explodeTimer: 0,
          explodeTick: 0
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 基地內部雙層金屬鋼架走道（22 座，1.4 倍完整鋪排，支援 ↑ 跳上、↓＋跳 向下穿越！）
      platforms = [
        // 第 1 區
        { x: 360,   y: GROUND_Y - 125, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 820,   y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 1340,  y: GROUND_Y - 130, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 1920,  y: GROUND_Y - 210, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        // 第 2 區
        { x: 2780,  y: GROUND_Y - 135, cols: 7, w: 7 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 3360,  y: GROUND_Y - 130, cols: 7, w: 7 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 3880,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 4460,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        // 第 3 區
        { x: 5280,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 5640,  y: GROUND_Y - 235, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 6180,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 6760,  y: GROUND_Y - 135, cols: 7, w: 7 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 7220,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        // 第 4 區（主控室前最終防線）
        { x: 7920,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 8180,  y: GROUND_Y - 230, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 8620,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 8980,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 9380,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 10020, y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        // 10-2 主控室三層戰術鋼台（閃避雙重掃射雷射＋斜射主腦核心！）
        { x: 10620, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 10900, y: GROUND_Y - 225, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true },
        { x: 10660, y: GROUND_Y - 290, cols: 3, w: 3 * BLOCK_SIZE, h: 24, contraJungle: true, contraBaseMetal: true }
      ];

      // 補給問號磚（可答題回血補能量！）
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(2680,  GROUND_Y - 156, 'qblock');
      addBlk(5220,  GROUND_Y - 156, 'qblock');
      addBlk(7820,  GROUND_Y - 156, 'qblock');
      addBlk(10260, GROUND_Y - 156, 'qblock');
      addBlk(10308, GROUND_Y - 156, 'qblock');

      checkpoints = [
        { x: 5540,  y: GROUND_Y, activated: false, label: '10-2 基地中段核心區存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '10-2 基地主控室大魔王入口' }
      ];
      activeCheckpoint = null;

      coins = [];
      const coinPts = [
        [480,  GROUND_Y - 175], [560,  GROUND_Y - 175], [1460, GROUND_Y - 180], [1540, GROUND_Y - 180],
        [3480, GROUND_Y - 180], [3560, GROUND_Y - 180], [5760, GROUND_Y - 285], [5840, GROUND_Y - 285],
        [6880, GROUND_Y - 185], [6960, GROUND_Y - 185], [8300, GROUND_Y - 280], [8380, GROUND_Y - 280],
        [9100, GROUND_Y - 185], [9180, GROUND_Y - 185]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 基地內部巡邏衛兵（14 隻，依 1.4 倍長度均勻配置）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 115, maxX = x + 115) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e102_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 105), vy: 0,
          w: def.w, h: def.h,
          hp: (def.hp || 1) + 2, maxHp: (def.hp || 1) + 2,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.35 + Math.random() * 0.6,
          hopCd: 2.0 + Math.random() * 0.9,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    720,  GROUND_Y, 540, 960);
      spawnEn('hammerBro', 1520, GROUND_Y - 130, 1380, 1600);
      spawnEn('small2',    2020, GROUND_Y, 1840, 2260);
      spawnEn('hammerBro', 2980, GROUND_Y - 135, 2820, 3080);
      spawnEn('small1',    3780, GROUND_Y, 3680, 4080);
      spawnEn('hammerBro', 4620, GROUND_Y - 140, 4500, 4740);
      spawnEn('small2',    5480, GROUND_Y, 5300, 5660);
      spawnEn('hammerBro', 6320, GROUND_Y - 135, 6200, 6460);
      spawnEn('small1',    7180, GROUND_Y, 7040, 7420);
      spawnEn('hammerBro', 8060, GROUND_Y - 135, 7940, 8180);
      spawnEn('small2',    8740, GROUND_Y, 8560, 8920);
      spawnEn('hammerBro', 9480, GROUND_Y - 225, 9400, 9600);
      spawnEn('small1',    10060, GROUND_Y, 9920, 10220);

      // 10-2 終點大魔王：基地主控核心（位移至 x=11180）
      const bDef = ENEMY_DEFS.w10_2boss || ENEMY_DEFS.w10_1boss;
      bossRef = {
        id: 'boss102_' + Math.random().toString(36).slice(2),
        typeKey: 'w10_2boss', def: bDef,
        x: 11180, y: GROUND_Y - 165,
        vx: 0, vy: 0,
        w: 130, h: 140,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y - 165,
        isContraWallBoss: true,
        isContraBaseCore: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8G: 第 39 關「World 10-3 飛瀑懸崖」（致敬魂斗羅 3 關瀑布懸崖！多層石崖跳躍＋2 座深淵爆破石橋＋高空滾落巨石陷阱＋密集重型旋轉砲台＋關底大魔王「🗿 異星機械魔像・烈焰雙爪核心」！）
       ================================================================ */
    function buildLevelStage10_3() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(39);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 三座大瀑布深淵（上方皆有連環爆破石橋）＋ 3 處峽谷裂縫（1.4 倍加長路線：0~10640，魔像決戰 x=11250）
      pits = [
        { x1: 1520, x2: 1980 }, // 第 1 座爆破懸崖石橋
        { x1: 3420, x2: 3640 }, // 峽谷裂縫 1
        { x1: 4960, x2: 5440 }, // 第 2 座爆破懸崖石橋
        { x1: 6780, x2: 7000 }, // 峽谷裂縫 2
        { x1: 8360, x2: 8840 }, // 第 3 座爆破懸崖石橋
        { x1: 9640, x2: 9860 }  // 魔像前峽谷裂縫 3
      ];

      contraState = {
        active: true,
        weapon: 'M', // 10-3 開局配發 M 高速機槍，搭配過熱控溫輕鬆擊碎落石與砲台
        rapid: false,
        capsules: [
          { x: 960,   y: 155, baseY: 155, vx: 142, kind: 'R', triggeredAtX: 440,  active: false, dead: false, phase: 0.3 },
          { x: 2760,  y: 148, baseY: 148, vx: 148, kind: 'S', triggeredAtX: 2200, active: false, dead: false, phase: 1.5 },
          { x: 4720,  y: 152, baseY: 152, vx: 150, kind: 'L', triggeredAtX: 4200, active: false, dead: false, phase: 2.2 },
          { x: 6980,  y: 154, baseY: 154, vx: 144, kind: 'R', triggeredAtX: 6420, active: false, dead: false, phase: 1.0 },
          { x: 8960,  y: 156, baseY: 156, vx: 146, kind: 'M', triggeredAtX: 8420, active: false, dead: false, phase: 2.5 },
          { x: 10360, y: 150, baseY: 150, vx: 138, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.8 }
        ],
        pickups: [],
        // 10 座懸崖 360° 旋轉砲台＆重型砲塔（配合過熱系統平衡血量與射擊間隔）
        turrets: [
          { x: 1080, y: GROUND_Y - 195, r: 36, hp: 6, maxHp: 6, type: 'wall',   angle: Math.PI, cd: 1.42, dead: false, hitFlash: 0 },
          { x: 2260, y: GROUND_Y - 240, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.45, dead: false, hitFlash: 0 },
          { x: 3060, y: GROUND_Y - 155, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 4020, y: GROUND_Y - 235, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 4740, y: GROUND_Y - 145, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.35, dead: false, hitFlash: 0 },
          { x: 5860, y: GROUND_Y - 220, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.34, dead: false, hitFlash: 0 },
          { x: 6560, y: GROUND_Y - 150, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 7660, y: GROUND_Y - 230, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 },
          { x: 9120, y: GROUND_Y - 155, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.28, dead: false, hitFlash: 0 },
          { x: 9960, y: GROUND_Y - 235, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.26, dead: false, hitFlash: 0 }
        ],
        // 3 座跨越瀑布深淵的「連環爆破懸崖石橋」
        bridges: [
          {
            id: 'wb1', x: 1510, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.38
          },
          {
            id: 'wb2', x: 4950, y: GROUND_Y - 18, segCount: 6, segW: 84,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.36
          },
          {
            id: 'wb3', x: 8350, y: GROUND_Y - 18, segCount: 6, segW: 84,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.34
          }
        ],
        // 🪨 9 處高空懸崖落石觸發點（間隔與血量配合過熱系統優化，控溫點放爽快擊碎巨石！）
        boulderSpawners: [
          { x: 1280, cd: 1.6, interval: 3.0, warn: 0 },
          { x: 2660, cd: 1.5, interval: 2.9, warn: 0 },
          { x: 3920, cd: 1.8, interval: 2.8, warn: 0 },
          { x: 5620, cd: 1.5, interval: 2.7, warn: 0 },
          { x: 6460, cd: 1.7, interval: 2.8, warn: 0 },
          { x: 7420, cd: 1.5, interval: 2.6, warn: 0 },
          { x: 8120, cd: 1.6, interval: 2.6, warn: 0 },
          { x: 9160, cd: 1.5, interval: 2.5, warn: 0 },
          { x: 9980, cd: 1.4, interval: 2.5, warn: 0 }
        ],
        boulders: [],
        wallBoss: null,
        securityGates: [],
        shockFloors: [],
        baseCoreBoss: null,
        // 🗿 10-3 關底大魔王：巨型異星機械魔像（位移 +3040px 至 x=11250，半血升級雙層電漿吐息！）
        waterfallBoss: {
          x: 11250,
          y: GROUND_Y - 210,
          mouthX: 11188,
          mouthY: GROUND_Y - 200,
          armPhase: 0,
          armShotCd: 1.35,
          breathCd: 3.6,
          breathCharge: 0,
          breathFire: 0,
          breathY: GROUND_Y - 135,
          breathY2: null,
          breached: false,
          explodeTimer: 0,
          explodeTick: 0
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 多層次飛瀑懸崖石階（22 座，1.4 倍完整鋪排，支援 ↑ 攀升、↓＋跳 向下穿越！）
      platforms = [
        // 第 1 瀑布段
        { x: 340,   y: GROUND_Y - 120, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 660,   y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 1020,  y: GROUND_Y - 130, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        // 第 1 爆破石橋後
        { x: 2120,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 2560,  y: GROUND_Y - 245, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 2980,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 3380,  y: GROUND_Y - 115, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 3820,  y: GROUND_Y - 220, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 4360,  y: GROUND_Y - 130, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        // 第 2 爆破石橋後
        { x: 5560,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 6020,  y: GROUND_Y - 240, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 6720,  y: GROUND_Y - 125, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 7220,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 7740,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        // 第 3 爆破石橋後（魔像前峭壁高台）
        { x: 8960,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 9320,  y: GROUND_Y - 235, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 9600,  y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 9960,  y: GROUND_Y - 215, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 10180, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        // 10-3 異星魔像決戰區三層懸崖戰術石台（高低閃避雙層烈焰吐息＋斜射魔像嘴部核心！）
        { x: 10540, y: GROUND_Y - 125, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 10790, y: GROUND_Y - 225, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true },
        { x: 10560, y: GROUND_Y - 310, cols: 3, w: 3 * BLOCK_SIZE, h: 24, contraJungle: true, contraCliffStone: true }
      ];

      // 懸崖補給問號磚
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(2380,  GROUND_Y - 160, 'qblock');
      addBlk(4560,  GROUND_Y - 160, 'qblock');
      addBlk(7280,  GROUND_Y - 160, 'qblock');
      addBlk(10220, GROUND_Y - 160, 'qblock');
      addBlk(10268, GROUND_Y - 160, 'qblock');

      checkpoints = [
        { x: 5680,  y: GROUND_Y, activated: false, label: '10-3 飛瀑懸崖中段高台存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '10-3 異星機械魔像決戰入口' }
      ];
      activeCheckpoint = null;

      coins = [];
      const coinPts = [
        [720,  GROUND_Y - 270], [800,  GROUND_Y - 270], [1680, GROUND_Y - 95],  [1760, GROUND_Y - 95],
        [2640, GROUND_Y - 295], [2720, GROUND_Y - 295], [5120, GROUND_Y - 95],  [5200, GROUND_Y - 95],
        [6100, GROUND_Y - 290], [6180, GROUND_Y - 290], [8520, GROUND_Y - 95],  [8600, GROUND_Y - 95],
        [9400, GROUND_Y - 285], [9480, GROUND_Y - 285]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 懸崖巡邏守衛（12 隻，依 1.4 倍長度均勻配置）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e103_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 110), vy: 0,
          w: def.w, h: def.h,
          hp: (def.hp || 1) + 2, maxHp: (def.hp || 1) + 2,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.30 + Math.random() * 0.6,
          hopCd: 1.9 + Math.random() * 0.9,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    780,  GROUND_Y, 620, 980);
      spawnEn('hammerBro', 2220, GROUND_Y - 135, 2140, 2360);
      spawnEn('small2',    2860, GROUND_Y, 2700, 3080);
      spawnEn('hammerBro', 3960, GROUND_Y - 220, 3840, 4080);
      spawnEn('small1',    4540, GROUND_Y, 4380, 4700);
      spawnEn('hammerBro', 5720, GROUND_Y - 140, 5580, 5820);
      spawnEn('small2',    6320, GROUND_Y, 6140, 6500);
      spawnEn('hammerBro', 7340, GROUND_Y - 225, 7240, 7440);
      spawnEn('small1',    7920, GROUND_Y, 7760, 8100);
      spawnEn('hammerBro', 9120, GROUND_Y - 140, 8980, 9220);
      spawnEn('small2',    9480, GROUND_Y, 9320, 9600);
      spawnEn('hammerBro', 10040, GROUND_Y - 215, 9980, 10160);

      // 10-3 關底大魔王：巨型異星機械魔像（位移至 x=11250）
      const bDef = ENEMY_DEFS.w10_3boss || ENEMY_DEFS.w10_2boss;
      bossRef = {
        id: 'boss103_' + Math.random().toString(36).slice(2),
        typeKey: 'w10_3boss', def: bDef,
        x: 11250, y: GROUND_Y - 110,
        vx: 0, vy: 0,
        w: 160, h: 210,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y - 110,
        isContraWallBoss: true,
        isContraWaterfallBoss: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 8H: 第 40 關「World 10-4 異星機械巢穴」（第十章最高潮・魂斗羅異星巢穴終極致敬！
       異星孵化囊＋2 座爆破毒池橋＋2 道雷射閘門＋3 處高壓電地板＋8 座旋轉砲台＋關底大魔王「🫀 異星機械心臟」，
       魔王房高台現場呈現「魔鬼教頭思進老師＆俊志主任一左一右抓著哭哭的小武老師」，小武老師大喊：「為了寒假作業，你們要快點救我出去啊！」，
       轟爆異星心臟後觸發 4 幕未完待續過場動畫，開啟第 11 章伏筆！）
       ================================================================ */
    function buildLevelStage10_4() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(40);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 座異星毒液深淵（上方皆有連環爆破鋼橋，1.4 倍加長路線：0~10640，心臟核心室 x=11260）
      pits = [
        { x1: 1680, x2: 2140 }, // 第 1 座爆破毒池橋
        { x1: 5040, x2: 5500 }, // 第 2 座爆破毒池橋
        { x1: 8300, x2: 8760 }  // 第 3 座爆破毒池橋
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [
          { x: 920,   y: 152, baseY: 152, vx: 145, kind: 'R', triggeredAtX: 420,  active: false, dead: false, phase: 0.4 },
          { x: 2740,  y: 148, baseY: 148, vx: 148, kind: 'S', triggeredAtX: 2180, active: false, dead: false, phase: 1.6 },
          { x: 4720,  y: 152, baseY: 152, vx: 150, kind: 'L', triggeredAtX: 4240, active: false, dead: false, phase: 2.4 },
          { x: 6960,  y: 150, baseY: 150, vx: 144, kind: 'R', triggeredAtX: 6420, active: false, dead: false, phase: 0.9 },
          { x: 8960,  y: 154, baseY: 154, vx: 146, kind: 'M', triggeredAtX: 8420, active: false, dead: false, phase: 2.1 },
          { x: 10360, y: 150, baseY: 150, vx: 138, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.6 }
        ],
        pickups: [],
        // 10 座巢穴 360° 旋轉砲台＆重型砲塔（配合武器過熱節奏微調血量與冷卻）
        turrets: [
          { x: 1120, y: GROUND_Y - 195, r: 36, hp: 6, maxHp: 6, type: 'wall',   angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 2380, y: GROUND_Y - 235, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.40, dead: false, hitFlash: 0 },
          { x: 3180, y: GROUND_Y - 150, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.35, dead: false, hitFlash: 0 },
          { x: 3960, y: GROUND_Y - 240, r: 40, hp: 8, maxHp: 8, type: 'cannon', angle: Math.PI, cd: 1.34, dead: false, hitFlash: 0 },
          { x: 4740, y: GROUND_Y - 150, r: 36, hp: 7, maxHp: 7, type: 'wall',   angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 5760, y: GROUND_Y - 220, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 },
          { x: 6340, y: GROUND_Y - 155, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.28, dead: false, hitFlash: 0 },
          { x: 7520, y: GROUND_Y - 230, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.26, dead: false, hitFlash: 0 },
          { x: 9120, y: GROUND_Y - 155, r: 36, hp: 8, maxHp: 8, type: 'wall',   angle: Math.PI, cd: 1.25, dead: false, hitFlash: 0 },
          { x: 9960, y: GROUND_Y - 230, r: 40, hp: 9, maxHp: 9, type: 'cannon', angle: Math.PI, cd: 1.22, dead: false, hitFlash: 0 }
        ],
        // 3 座跨越毒液深淵的「連環爆破鋼橋」
        bridges: [
          {
            id: 'al_b1', x: 1670, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.36
          },
          {
            id: 'al_b2', x: 5030, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.34
          },
          {
            id: 'al_b3', x: 8290, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.32
          }
        ],
        // 3 道異星高壓雷射閘門（紅核血量配合過熱系統平衡為 7 / 8 / 9，點放控溫拆核更順暢！）
        securityGates: [
          {
            id: 'g104_1', x: 3560, label: '巢穴外圍雷射牆', open: false,
            cores: [
              { id: 'g104_1a', x: 3532, y: GROUND_Y - 92,  r: 26, hp: 7, maxHp: 7, dead: false, hitFlash: 0 },
              { id: 'g104_1b', x: 3532, y: GROUND_Y - 218, r: 26, hp: 7, maxHp: 7, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'g104_2', x: 6620, label: '巢穴中樞高壓閘門', open: false,
            cores: [
              { id: 'g104_2a', x: 6592, y: GROUND_Y - 88,  r: 26, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'g104_2b', x: 6592, y: GROUND_Y - 190, r: 26, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'g104_2c', x: 6592, y: GROUND_Y - 292, r: 26, hp: 8, maxHp: 8, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'g104_3', x: 9780, label: '異星心臟室最終封鎖門', open: false,
            cores: [
              { id: 'g104_3a', x: 9752, y: GROUND_Y - 88,  r: 26, hp: 9, maxHp: 9, dead: false, hitFlash: 0 },
              { id: 'g104_3b', x: 9752, y: GROUND_Y - 190, r: 26, hp: 9, maxHp: 9, dead: false, hitFlash: 0 },
              { id: 'g104_3c', x: 9752, y: GROUND_Y - 292, r: 26, hp: 9, maxHp: 9, dead: false, hitFlash: 0 }
            ]
          }
        ],
        // 5 處高壓電地板陷阱（共用 4.0s 循環與 0.9s 黃光預警）
        shockFloors: [
          { x1: 1240, x2: 1480, phase: 0.0 },
          { x1: 4380, x2: 4620, phase: 1.2 },
          { x1: 5980, x2: 6220, phase: 2.0 },
          { x1: 7420, x2: 7660, phase: 0.8 },
          { x1: 9040, x2: 9280, phase: 2.5 }
        ],
        // 🟣 6 顆脈動「異星孵化囊」（放著不管會週期噴出追蹤紅紫電漿球，血量 6~8 配合過熱系統爽快轟爆！）
        alienPods: [
          { id: 'pod1', x: 1440, y: GROUND_Y - 240, r: 30, hp: 6, maxHp: 6, cd: 1.9, dead: false, hitFlash: 0 },
          { id: 'pod2', x: 2940, y: GROUND_Y - 260, r: 30, hp: 7, maxHp: 7, cd: 1.8, dead: false, hitFlash: 0 },
          { id: 'pod3', x: 4540, y: GROUND_Y - 250, r: 30, hp: 7, maxHp: 7, cd: 1.75, dead: false, hitFlash: 0 },
          { id: 'pod4', x: 6080, y: GROUND_Y - 260, r: 30, hp: 8, maxHp: 8, cd: 1.7, dead: false, hitFlash: 0 },
          { id: 'pod5', x: 7780, y: GROUND_Y - 250, r: 30, hp: 8, maxHp: 8, cd: 1.65, dead: false, hitFlash: 0 },
          { id: 'pod6', x: 9320, y: GROUND_Y - 260, r: 30, hp: 8, maxHp: 8, cd: 1.6, dead: false, hitFlash: 0 }
        ],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        // 🫀 10-4 關底大魔王：異星機械心臟 ＋ 上方人質高台（位移 +3040px 至 x=11260，半血升級雙層紫紅光束！）
        alienHeartBoss: {
          x: 11260,
          y: GROUND_Y - 165,
          pulsePhase: 0,
          orbCd: 1.25,
          beamCd: 3.4,
          beamCharge: 0,
          beamFire: 0,
          beamY: GROUND_Y - 140,
          beamY2: null,
          podSpawnCd: 5.0,
          hostageX: 11095,
          hostageY: GROUND_Y - 350,
          breached: false
        },
        // 🎬 10-4 過關後 4 幕未完待續過場動畫（同步平移至 x=11095 / 渦流 x=11405！）
        cutscene104: {
          active: false,
          elapsed: 0,
          duration: 14.8,
          m1X: 10985,
          m2X: 11205,
          ayuX: 11095,
          ayuY: GROUND_Y - 350,
          vortexX: 11405,
          vortexY: GROUND_Y - 265,
          explodeTick: 0,
          act2Done: false,
          act3Done: false,
          act4Done: false,
          finished: false
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 異星機械肋骨高台（22 座，1.4 倍完整鋪排，支援 ↑ 攀升、↓＋跳 下穿！）
      platforms = [
        // 第 1 毒池區
        { x: 340,   y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 760,   y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 1200,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 第 1 爆破毒池橋後
        { x: 2260,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 2740,  y: GROUND_Y - 235, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 3140,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 3740,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 4320,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 4680,  y: GROUND_Y - 235, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 第 2 爆破毒池橋後
        { x: 5620,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 5940,  y: GROUND_Y - 235, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 6300,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 6840,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 7360,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 7740,  y: GROUND_Y - 235, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 第 3 爆破毒池橋後（核心室前最終防線）
        { x: 8880,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 9240,  y: GROUND_Y - 235, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 9500,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 9980,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 10-4 核心巢穴三層戰術平台（閃避異星心臟雙層紫紅射線＋仰射高台與心臟！）
        { x: 10540, y: GROUND_Y - 125, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 10790, y: GROUND_Y - 220, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 10550, y: GROUND_Y - 305, cols: 3, w: 3 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true }
      ];

      // 補給問號磚
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(2520,  GROUND_Y - 160, 'qblock');
      addBlk(4220,  GROUND_Y - 160, 'qblock');
      addBlk(7240,  GROUND_Y - 160, 'qblock');
      addBlk(10200, GROUND_Y - 160, 'qblock');
      addBlk(10248, GROUND_Y - 160, 'qblock');

      checkpoints = [
        { x: 5720,  y: GROUND_Y, activated: false, label: '10-4 異星巢穴中段防線存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '10-4 異星機械心臟核心室入口' }
      ];
      activeCheckpoint = null;

      coins = [];
      const coinPts = [
        [820,  GROUND_Y - 275], [900,  GROUND_Y - 275], [1820, GROUND_Y - 95],  [1900, GROUND_Y - 95],
        [2820, GROUND_Y - 285], [2900, GROUND_Y - 285], [5180, GROUND_Y - 95],  [5260, GROUND_Y - 95],
        [6040, GROUND_Y - 285], [6120, GROUND_Y - 285], [8440, GROUND_Y - 95],  [8520, GROUND_Y - 95],
        [9320, GROUND_Y - 285], [9400, GROUND_Y - 285]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 巢穴巡邏守衛（12 隻，依 1.4 倍長度均勻配置）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e104_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 115), vy: 0,
          w: def.w, h: def.h,
          hp: (def.hp || 1) + 3, maxHp: (def.hp || 1) + 3,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.25 + Math.random() * 0.55,
          hopCd: 1.85 + Math.random() * 0.85,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    780,  GROUND_Y, 620, 980);
      spawnEn('hammerBro', 1320, GROUND_Y - 135, 1220, 1460);
      spawnEn('small2',    2540, GROUND_Y, 2380, 2740);
      spawnEn('hammerBro', 3240, GROUND_Y - 140, 3160, 3360);
      spawnEn('small1',    4040, GROUND_Y, 3860, 4220);
      spawnEn('hammerBro', 4800, GROUND_Y - 235, 4700, 4900);
      spawnEn('small2',    5820, GROUND_Y, 5660, 5980);
      spawnEn('hammerBro', 6400, GROUND_Y - 135, 6320, 6500);
      spawnEn('small1',    7120, GROUND_Y, 6940, 7300);
      spawnEn('hammerBro', 7840, GROUND_Y - 235, 7760, 7960);
      spawnEn('small2',    8960, GROUND_Y, 8820, 9100);
      spawnEn('hammerBro', 9580, GROUND_Y - 135, 9520, 9700);

      // 10-4 關底大魔王：巨型異星機械心臟（位移至 x=11260）
      const bDef = ENEMY_DEFS.w10_4boss || ENEMY_DEFS.w10_3boss;
      bossRef = {
        id: 'boss104_' + Math.random().toString(36).slice(2),
        typeKey: 'w10_4boss', def: bDef,
        x: 11260, y: GROUND_Y - 70,
        vx: 0, vy: 0,
        w: 170, h: 190,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y - 70,
        isContraWallBoss: true,
        isContraAlienHeart: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 9A: 第 41 關「World 11-1 冰原突擊（Snow Field）」
       （第十一章開幕・極光雪夜冰原＋前景動態飄雪＋2 座爆破冰原管橋＋
       管橋中魔王「🛡️ 雪地裝甲坦克 1×4」＋關底大魔王「🛸 浮空幽浮母艦 1×4」！）
       ================================================================ */
    function buildLevelStage11_1() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(41);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 座極地冰溝深淵（上方皆為連環爆破鋼鐵管橋，1.4 倍加長路線：0~10640，幽浮母艦決戰 x=11120）
      pits = [
        { x1: 1840, x2: 2300 }, // 第 1 座爆破冰原管橋
        { x1: 4920, x2: 5380 }, // 第 2 座爆破冰原管橋（過橋即進入雪地裝甲坦克防線！）
        { x1: 8360, x2: 8820 }  // 第 3 座爆破冰原管橋
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [
          { x: 960,   y: 150, baseY: 150, vx: 145, kind: 'R', triggeredAtX: 460,  active: false, dead: false, phase: 0.3 },
          { x: 2880,  y: 148, baseY: 148, vx: 148, kind: 'S', triggeredAtX: 2340, active: false, dead: false, phase: 1.5 },
          { x: 4540,  y: 146, baseY: 146, vx: 144, kind: 'L', triggeredAtX: 4040, active: false, dead: false, phase: 2.2 },
          { x: 5940,  y: 148, baseY: 148, vx: 142, kind: 'R', triggeredAtX: 5460, active: false, dead: false, phase: 1.0 },
          { x: 8960,  y: 150, baseY: 150, vx: 146, kind: 'M', triggeredAtX: 8420, active: false, dead: false, phase: 2.4 },
          { x: 10360, y: 148, baseY: 148, vx: 138, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.8 }
        ],
        pickups: [],
        // 10 座極地旋轉砲台＆重型砲塔（配合武器過熱節奏微調血量與冷卻）
        turrets: [
          { x: 1180, y: GROUND_Y - 195, r: 36, hp: 7,  maxHp: 7,  type: 'wall',   angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 2560, y: GROUND_Y - 230, r: 40, hp: 8,  maxHp: 8,  type: 'cannon', angle: Math.PI, cd: 1.38, dead: false, hitFlash: 0 },
          { x: 3360, y: GROUND_Y - 155, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.34, dead: false, hitFlash: 0 },
          { x: 4320, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 7060, y: GROUND_Y - 155, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 },
          { x: 7660, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.28, dead: false, hitFlash: 0 },
          { x: 8120, y: GROUND_Y - 155, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.26, dead: false, hitFlash: 0 },
          { x: 9160, y: GROUND_Y - 220, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.24, dead: false, hitFlash: 0 },
          { x: 9640, y: GROUND_Y - 155, r: 36, hp: 9,  maxHp: 9,  type: 'wall',   angle: Math.PI, cd: 1.22, dead: false, hitFlash: 0 },
          { x: 10020, y: GROUND_Y - 235, r: 40, hp: 10, maxHp: 10, type: 'cannon', angle: Math.PI, cd: 1.20, dead: false, hitFlash: 0 }
        ],
        // 3 座跨越極地冰溝的「連環爆破鋼鐵管橋」
        bridges: [
          {
            id: 'snow_b1', x: 1830, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.36
          },
          {
            id: 'snow_b2', x: 4910, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.34
          },
          {
            id: 'snow_b3', x: 8350, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.32
          }
        ],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        // 🛡️ 11-1 管橋中魔王：雪地裝甲坦克（配置於中段存檔點 x=5680 正前方防線 x=5940~6520！）
        snowTank: {
          id: 'snow_tank_11_1',
          x: 6320,
          y: GROUND_Y,
          minX: 5940,
          maxX: 6520,
          w: 205,
          h: 116,
          hp: 105,
          maxHp: 105,
          state: 'advance',
          stateTimer: 1.7,
          dir: -1,
          engaged: false,
          dead: false,
          hitFlash: 0
        },
        // 🛸 11-1 關底大魔王：浮空幽浮母艦（位移 +3040px 至 x=11120，半血升級三光束陣列！）
        ufoBoss: {
          x: 11120,
          y: 162,
          baseY: 162,
          minX: 10580,
          maxX: 11300,
          vx: -125,
          hoverPhase: 0,
          state: 'hover',
          stateTimer: 2.1,
          cycleIdx: 0,
          orbCd: 1.35,
          beamX: 10900,
          wingBeamOffset: 220,
          breached: false,
          explodeTick: 0
        },
        miniUfos: [],
        wallCleared: false,
        clearTimer: 0
      };

      // 極地冰原鋼鐵戰術高台（22 座，1.4 倍完整鋪排，支援 ↑ 攀升、↓＋跳 下穿！）
      platforms = [
        // 第 1 管橋前
        { x: 380,   y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 820,   y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 1320,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        // 第 1～2 管橋之間
        { x: 2420,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 2900,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 3360,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 3880,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 4380,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        // 中段：雪地裝甲坦克戰術高台區（跳上高台躲重砲、斜射轟爆裝甲！）
        { x: 5800,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 6160,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 6680,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        // 坦克防線後～第 3 管橋
        { x: 7220,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 7640,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 8000,  y: GROUND_Y - 220, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        // 第 3 管橋後～幽浮母艦前哨
        { x: 8940,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 9340,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 9740,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 10040, y: GROUND_Y - 225, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 10220, y: GROUND_Y - 130, cols: 3, w: 3 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        // 11-1 極光冰原幽浮母艦決戰三層鋼鐵高台（左右閃避三光束陣列＋仰射母艦核心！）
        { x: 10530, y: GROUND_Y - 125, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 10860, y: GROUND_Y - 185, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true },
        { x: 11180, y: GROUND_Y - 125, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraSnowField: true }
      ];

      // 補給問號磚
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(2680,  GROUND_Y - 160, 'qblock');
      addBlk(5580,  GROUND_Y - 160, 'qblock');
      addBlk(7820,  GROUND_Y - 160, 'qblock');
      addBlk(10200, GROUND_Y - 160, 'qblock');
      addBlk(10248, GROUND_Y - 160, 'qblock');

      checkpoints = [
        { x: 5680,  y: GROUND_Y, activated: false, label: '11-1 冰原管橋・雪地裝甲坦克防線' },
        { x: 10380, y: GROUND_Y, activated: false, label: '11-1 極光冰原・浮空幽浮母艦決戰入口' }
      ];
      activeCheckpoint = null;

      coins = [];
      const coinPts = [
        [880,  GROUND_Y - 270], [960,  GROUND_Y - 270], [1980, GROUND_Y - 95],  [2060, GROUND_Y - 95],
        [2960, GROUND_Y - 280], [3040, GROUND_Y - 280], [5060, GROUND_Y - 95],  [5140, GROUND_Y - 95],
        [6220, GROUND_Y - 275], [6300, GROUND_Y - 275], [8500, GROUND_Y - 95],  [8580, GROUND_Y - 95],
        [9400, GROUND_Y - 280], [9480, GROUND_Y - 280]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 極地巡邏守衛（12 隻，依 1.4 倍長度均勻配置）
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e111_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 118), vy: 0,
          w: def.w, h: def.h,
          hp: (def.hp || 1) + 3, maxHp: (def.hp || 1) + 3,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.25 + Math.random() * 0.55,
          hopCd: 1.85 + Math.random() * 0.85,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    840,  GROUND_Y, 660, 1020);
      spawnEn('hammerBro', 1420, GROUND_Y - 135, 1340, 1560);
      spawnEn('small2',    2660, GROUND_Y, 2480, 2860);
      spawnEn('hammerBro', 3480, GROUND_Y - 140, 3380, 3620);
      spawnEn('small1',    4020, GROUND_Y, 3860, 4200);
      spawnEn('hammerBro', 4520, GROUND_Y - 135, 4400, 4640);
      spawnEn('small2',    6860, GROUND_Y, 6700, 7020);
      spawnEn('hammerBro', 7340, GROUND_Y - 230, 7240, 7440);
      spawnEn('small1',    7820, GROUND_Y, 7660, 8000);
      spawnEn('hammerBro', 9080, GROUND_Y - 135, 8960, 9200);
      spawnEn('small2',    9520, GROUND_Y, 9360, 9680);
      spawnEn('hammerBro', 9860, GROUND_Y - 140, 9760, 9960);

      // 11-1 關底大魔王：浮空幽浮母艦（位移至 x=11120）
      const bDef = ENEMY_DEFS.w11_1boss || ENEMY_DEFS.w10_4boss;
      bossRef = {
        id: 'boss111_' + Math.random().toString(36).slice(2),
        typeKey: 'w11_1boss', def: bDef,
        x: 11120, y: 225,
        vx: 0, vy: 0,
        w: 230, h: 135,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 225,
        isContraWallBoss: true,
        isContraUfoBoss: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 9B: 第 42 關「World 11-2 極地能源核心廠（Arctic Energy Core）」
       （1.4 倍加長路線・3 座能源深淵爆破管橋＋9 座火焰噴嘴陷阱＋6 道可摧毀高壓雷射防線＋
       方案 A 關底大魔王「🤖 巨型重裝火焰機甲 1×4」：踏步推進 → 紅金蓄能 →
       橫掃烈焰噴射 / 熔核火球齊射 → 過熱散熱 1.35 倍破防輸出期！）
       ================================================================ */
    function buildLevelStage11_2() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(42);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 座能源熔溝深淵（上方為爆破鋼鐵管橋）
      pits = [
        { x1: 1920, x2: 2380 },
        { x1: 5480, x2: 5940 },
        { x1: 8460, x2: 8920 }
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [
          { x: 960,   y: 150, baseY: 150, vx: 146, kind: 'R', triggeredAtX: 460,  active: false, dead: false, phase: 0.2 },
          { x: 2860,  y: 148, baseY: 148, vx: 148, kind: 'S', triggeredAtX: 2340, active: false, dead: false, phase: 1.4 },
          { x: 4680,  y: 146, baseY: 146, vx: 144, kind: 'L', triggeredAtX: 4160, active: false, dead: false, phase: 2.1 },
          { x: 6420,  y: 148, baseY: 148, vx: 145, kind: 'R', triggeredAtX: 5920, active: false, dead: false, phase: 0.9 },
          { x: 9020,  y: 150, baseY: 150, vx: 146, kind: 'M', triggeredAtX: 8500, active: false, dead: false, phase: 2.3 },
          { x: 10360, y: 148, baseY: 148, vx: 140, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.6 }
        ],
        pickups: [],
        turrets: [
          { x: 1220, y: GROUND_Y - 195, r: 36, hp: 7,  maxHp: 7,  type: 'wall',   angle: Math.PI, cd: 1.36, dead: false, hitFlash: 0 },
          { x: 2640, y: GROUND_Y - 230, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.34, dead: false, hitFlash: 0 },
          { x: 3720, y: GROUND_Y - 160, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 5040, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 },
          { x: 6820, y: GROUND_Y - 155, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.28, dead: false, hitFlash: 0 },
          { x: 7860, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.26, dead: false, hitFlash: 0 },
          { x: 9380, y: GROUND_Y - 160, r: 36, hp: 9,  maxHp: 9,  type: 'wall',   angle: Math.PI, cd: 1.24, dead: false, hitFlash: 0 },
          { x: 10040, y: GROUND_Y - 235, r: 40, hp: 10, maxHp: 10, type: 'cannon', angle: Math.PI, cd: 1.20, dead: false, hitFlash: 0 }
        ],
        bridges: [
          {
            id: 'core_b1', x: 1910, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.35
          },
          {
            id: 'core_b2', x: 5470, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.33
          },
          {
            id: 'core_b3', x: 8450, y: GROUND_Y - 18, segCount: 6, segW: 80,
            triggered: false, explodedCount: 0, timer: 0, segInterval: 0.32
          }
        ],
        // 🔥 11-2 火焰噴嘴陷阱（地面垂直噴口＋爐壁水平噴口，循環：待機 1.2s → 黃紅預警 0.85s → 烈焰噴射 1.35s）
        flameNozzles: [
          { id: 'fn1', x: 940,  y: GROUND_Y,       dir: 'up',   len: 175, phase: 0.0,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn2', x: 1560, y: GROUND_Y - 120, dir: 'left', len: 215, phase: 1.1,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn3', x: 3180, y: GROUND_Y,       dir: 'up',   len: 185, phase: 0.6,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn4', x: 4220, y: GROUND_Y - 130, dir: 'left', len: 215, phase: 2.0,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn5', x: 5160, y: GROUND_Y,       dir: 'up',   len: 180, phase: 1.5,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn6', x: 6560, y: GROUND_Y,       dir: 'up',   len: 185, phase: 0.4,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn7', x: 7440, y: GROUND_Y - 125, dir: 'left', len: 220, phase: 2.4,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn8', x: 8160, y: GROUND_Y,       dir: 'up',   len: 185, phase: 1.2,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' },
          { id: 'fn9', x: 9580, y: GROUND_Y,       dir: 'up',   len: 190, phase: 0.8,  cycle: 3.4, warnStart: 1.2, fireStart: 2.05, state: 'idle' }
        ],
        // ⚡ 11-2 高壓雷射防線（具獨立發射器節點血量，開槍擊爆可永久關閉並加分；循環：關閉 1.4s → 預告 0.8s → 高壓雷射 1.4s）
        laserGates: [
          { id: 'lg1', x: 2820, topY: GROUND_Y - 290, botY: GROUND_Y, hp: 14, maxHp: 14, phase: 0.0, cycle: 3.6, warnStart: 1.4, fireStart: 2.2, state: 'off', dead: false, hitFlash: 0 },
          { id: 'lg2', x: 4580, topY: GROUND_Y - 290, botY: GROUND_Y, hp: 15, maxHp: 15, phase: 1.3, cycle: 3.6, warnStart: 1.4, fireStart: 2.2, state: 'off', dead: false, hitFlash: 0 },
          { id: 'lg3', x: 6260, topY: GROUND_Y - 290, botY: GROUND_Y, hp: 15, maxHp: 15, phase: 0.6, cycle: 3.6, warnStart: 1.4, fireStart: 2.2, state: 'off', dead: false, hitFlash: 0 },
          { id: 'lg4', x: 7180, topY: GROUND_Y - 290, botY: GROUND_Y, hp: 16, maxHp: 16, phase: 2.1, cycle: 3.6, warnStart: 1.4, fireStart: 2.2, state: 'off', dead: false, hitFlash: 0 },
          { id: 'lg5', x: 9220, topY: GROUND_Y - 290, botY: GROUND_Y, hp: 16, maxHp: 16, phase: 1.0, cycle: 3.6, warnStart: 1.4, fireStart: 2.2, state: 'off', dead: false, hitFlash: 0 },
          { id: 'lg6', x: 9920, topY: GROUND_Y - 290, botY: GROUND_Y, hp: 18, maxHp: 18, phase: 2.4, cycle: 3.6, warnStart: 1.4, fireStart: 2.2, state: 'off', dead: false, hitFlash: 0 }
        ],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        snowTank: null,
        ufoBoss: null,
        miniUfos: [],
        // 🤖 11-2 方案 A 關底大魔王：巨型重裝火焰機甲（1×4：踏步推進 → 紅金蓄能 → 烈焰噴射 / 熔核火球齊射 → 過熱散熱 1.35 倍破防！）
        flameMechaBoss: {
          x: 11220,
          y: GROUND_Y,
          minX: 10740,
          maxX: 11340,
          dir: -1,
          state: 'march',
          stateTimer: 2.0,
          attackToggle: 0,
          orbCd: 1.25,
          barrageFired: false,
          breached: false,
          explodeTick: 0,
          // 🏟️ 高處雙魔王鋼鐵觀戰台（思進教頭＆俊志主任輪流說風涼話、嘲笑跳動、激怒主角 💢、爆機落荒而逃！）
          spectatorDeck: {
            x: 11180,
            y: GROUND_Y - 352,
            state: 'watch',
            tauntTimer: 1.8,
            bubbleTimer: 0,
            tauntIndex: 0,
            speaker: 0,
            currentLine: '',
            laughPhase: 0,
            angerTimer: 0,
            fleeOffsetX: 0,
            fleeVx: 0,
            fleeDelay: 0,
            lines: [
              { who: 0, text: '哈哈！就憑你們也想打爆火焰機甲？別做夢啦！' },
              { who: 1, text: '小武老師的寒假作業我先收走啦～哇哈哈哈！' },
              { who: 0, text: '閃躲那麼慢，等等就被烤成向日葵脆餅喔！' },
              { who: 1, text: '這台重裝機甲可是花了全校經費打造的，投降吧！' },
              { who: 0, text: '哎呀差點就被燒到了呢～要不要先回教室罰站？' },
              { who: 1, text: '教頭你看，他們氣到頭頂冒青筋了！哈哈哈！' }
            ]
          }
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 極地能源核心廠工業鋼鐵單向高台（支援 ↑ 攀升、↓＋跳 下穿）
      platforms = [
        { x: 360,   y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 820,   y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 1320,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 2480,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 2980,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 3440,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 3960,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 4720,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 5100,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 6040,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 6440,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 6880,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 7340,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 7780,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 9020,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 9440,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 9840,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 10140, y: GROUND_Y - 225, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        // 11-2 反應爐核心大廳三座戰術高台（方便跳上閃避火焰機甲橫掃烈焰噴射！）
        { x: 10540, y: GROUND_Y - 135, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 10860, y: GROUND_Y - 210, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true },
        { x: 11160, y: GROUND_Y - 140, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraCoreFactory: true }
      ];

      // 補給問號磚
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(2680,  GROUND_Y - 160, 'qblock');
      addBlk(5360,  GROUND_Y - 160, 'qblock');
      addBlk(7680,  GROUND_Y - 160, 'qblock');
      addBlk(10200, GROUND_Y - 160, 'qblock');
      addBlk(10248, GROUND_Y - 160, 'qblock');

      checkpoints = [
        { x: 5640,  y: GROUND_Y, activated: false, label: '11-2 高壓雷射防線中段存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '11-2 反應爐核心大廳・火焰機甲決戰入口' }
      ];
      activeCheckpoint = null;

      coins = [];
      const coinPts = [
        [880,  GROUND_Y - 270], [960,  GROUND_Y - 270], [2060, GROUND_Y - 95],  [2140, GROUND_Y - 95],
        [3040, GROUND_Y - 280], [3120, GROUND_Y - 280], [5620, GROUND_Y - 95],  [5700, GROUND_Y - 95],
        [6500, GROUND_Y - 275], [6580, GROUND_Y - 275], [8600, GROUND_Y - 95],  [8680, GROUND_Y - 95],
        [9500, GROUND_Y - 280], [9580, GROUND_Y - 280]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 能源核心廠巡邏守衛
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e112_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 120), vy: 0,
          w: def.w, h: def.h,
          hp: (def.hp || 1) + 4, maxHp: (def.hp || 1) + 4,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.22 + Math.random() * 0.55,
          hopCd: 1.85 + Math.random() * 0.85,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    860,  GROUND_Y, 680, 1060);
      spawnEn('hammerBro', 1420, GROUND_Y - 135, 1340, 1560);
      spawnEn('small2',    2660, GROUND_Y, 2480, 2860);
      spawnEn('hammerBro', 3560, GROUND_Y - 140, 3460, 3700);
      spawnEn('small1',    4380, GROUND_Y, 4220, 4560);
      spawnEn('hammerBro', 4840, GROUND_Y - 135, 4740, 4960);
      spawnEn('small2',    6160, GROUND_Y, 6000, 6340);
      spawnEn('hammerBro', 6960, GROUND_Y - 140, 6880, 7100);
      spawnEn('small1',    7920, GROUND_Y, 7760, 8100);
      spawnEn('hammerBro', 9120, GROUND_Y - 135, 9020, 9260);
      spawnEn('small2',    9660, GROUND_Y, 9500, 9820);
      spawnEn('hammerBro', 9940, GROUND_Y - 140, 9860, 10060);

      // 11-2 關底大魔王：巨型重裝火焰機甲
      const bDef = ENEMY_DEFS.w11_2boss || ENEMY_DEFS.w11_1boss;
      bossRef = {
        id: 'boss112_' + Math.random().toString(36).slice(2),
        typeKey: 'w11_2boss', def: bDef,
        x: 11220, y: GROUND_Y,
        vx: 0, vy: 0,
        w: 220, h: 205,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        isContraWallBoss: true,
        isContraFlameMecha: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 9C: 第 43 關「World 11-3 冰原要塞・兵工機庫（Hangar）」
       （1.4 倍加長路線・3 段高速自動礦車軌道＋7 座伸縮機械爪＋4 道尖刺裝甲防爆門＋
       關底大魔王「🚪 機庫裝甲核心閘門 1×4」：閉鎖防禦 0.45 倍減傷＆雙管重砲 →
       裂縫充能預警 → 核心全開 1.4 倍破防＆扇形電漿波 → 爆機＆雙魔王逃往 11-4！）
       ================================================================ */
    function buildLevelStage11_3() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(43);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 段冰原機庫深淵（上方鋪設高速自動礦車鋼軌！）
      pits = [
        { x1: 1720, x2: 2560 },
        { x1: 5220, x2: 6120 },
        { x1: 8280, x2: 9140 }
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [
          { x: 920,   y: 150, baseY: 150, vx: 146, kind: 'R', triggeredAtX: 440,  active: false, dead: false, phase: 0.2 },
          { x: 2920,  y: 148, baseY: 148, vx: 148, kind: 'S', triggeredAtX: 2420, active: false, dead: false, phase: 1.4 },
          { x: 4720,  y: 146, baseY: 146, vx: 144, kind: 'L', triggeredAtX: 4220, active: false, dead: false, phase: 2.1 },
          { x: 6680,  y: 148, baseY: 148, vx: 146, kind: 'R', triggeredAtX: 6160, active: false, dead: false, phase: 0.9 },
          { x: 9380,  y: 150, baseY: 150, vx: 146, kind: 'M', triggeredAtX: 8860, active: false, dead: false, phase: 2.3 },
          { x: 10360, y: 148, baseY: 148, vx: 140, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.6 }
        ],
        pickups: [],
        turrets: [
          { x: 1320, y: GROUND_Y - 195, r: 36, hp: 7,  maxHp: 7,  type: 'wall',   angle: Math.PI, cd: 1.36, dead: false, hitFlash: 0 },
          { x: 2820, y: GROUND_Y - 230, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.34, dead: false, hitFlash: 0 },
          { x: 3920, y: GROUND_Y - 160, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 4740, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 },
          { x: 6960, y: GROUND_Y - 155, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.28, dead: false, hitFlash: 0 },
          { x: 7520, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.26, dead: false, hitFlash: 0 },
          { x: 9440, y: GROUND_Y - 160, r: 36, hp: 9,  maxHp: 9,  type: 'wall',   angle: Math.PI, cd: 1.24, dead: false, hitFlash: 0 },
          { x: 10140, y: GROUND_Y - 235, r: 40, hp: 10, maxHp: 10, type: 'cannon', angle: Math.PI, cd: 1.20, dead: false, hitFlash: 0 }
        ],
        bridges: [],
        flameNozzles: [],
        laserGates: [],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        snowTank: null,
        ufoBoss: null,
        miniUfos: [],
        flameMechaBoss: null,

        // 🚃 11-3 機關一：高速自動礦車軌道（3 段，跳上即高速奔馳，抵達終點後自動折返避免卡關！）
        minecarts: [
          {
            id: 'mc1', x: 1650, minX: 1650, maxX: 2560, y: GROUND_Y - 22, w: 112, h: 30,
            speed: 255, dir: 1, state: 'idle', waitTimer: 0, wheelAngle: 0, dx: 0
          },
          {
            id: 'mc2', x: 5150, minX: 5150, maxX: 6120, y: GROUND_Y - 22, w: 112, h: 30,
            speed: 270, dir: 1, state: 'idle', waitTimer: 0, wheelAngle: 0, dx: 0
          },
          {
            id: 'mc3', x: 8210, minX: 8210, maxX: 9140, y: GROUND_Y - 22, w: 112, h: 30,
            speed: 285, dir: 1, state: 'idle', waitTimer: 0, wheelAngle: 0, dx: 0
          }
        ],

        // 🦾 11-3 機關二：伸縮機械爪（7 座，待機 → 黃紅預警線 → 急速下撲 → 收回；開槍命中爪頭可擊退加分！）
        mechClaws: [
          { id: 'claw1', x: 1080, topY: 72, maxExt: 380, ext: 36, state: 'idle', timer: 1.1, hitFlash: 0, stunCd: 0 },
          { id: 'claw2', x: 2960, topY: 72, maxExt: 390, ext: 36, state: 'idle', timer: 1.6, hitFlash: 0, stunCd: 0 },
          { id: 'claw3', x: 4160, topY: 72, maxExt: 385, ext: 36, state: 'idle', timer: 0.9, hitFlash: 0, stunCd: 0 },
          { id: 'claw4', x: 4860, topY: 72, maxExt: 395, ext: 36, state: 'idle', timer: 1.4, hitFlash: 0, stunCd: 0 },
          { id: 'claw5', x: 6720, topY: 72, maxExt: 390, ext: 36, state: 'idle', timer: 1.2, hitFlash: 0, stunCd: 0 },
          { id: 'claw6', x: 7660, topY: 72, maxExt: 395, ext: 36, state: 'idle', timer: 0.8, hitFlash: 0, stunCd: 0 },
          { id: 'claw7', x: 9640, topY: 72, maxExt: 390, ext: 36, state: 'idle', timer: 1.3, hitFlash: 0, stunCd: 0 }
        ],

        // 🚧 11-3 機關三：尖刺裝甲防爆門（4 道，門前帶鋼刺不可硬撞，需轟爆所有紅色門鎖核心破門！）
        spikeGates: [
          {
            id: 'sg1', x: 3560, label: '機庫 A 區防爆門', open: false,
            cores: [
              { id: 'sg1_c1', x: 3528, y: GROUND_Y - 95,  r: 25, hp: 7, maxHp: 7, dead: false, hitFlash: 0 },
              { id: 'sg1_c2', x: 3528, y: GROUND_Y - 215, r: 25, hp: 7, maxHp: 7, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'sg2', x: 6460, label: '機庫 B 區防爆門', open: false,
            cores: [
              { id: 'sg2_c1', x: 6428, y: GROUND_Y - 95,  r: 25, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'sg2_c2', x: 6428, y: GROUND_Y - 215, r: 25, hp: 8, maxHp: 8, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'sg3', x: 7960, label: '裝甲通道防爆門', open: false,
            cores: [
              { id: 'sg3_c1', x: 7928, y: GROUND_Y - 88,  r: 25, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'sg3_c2', x: 7928, y: GROUND_Y - 190, r: 25, hp: 8, maxHp: 8, dead: false, hitFlash: 0 },
              { id: 'sg3_c3', x: 7928, y: GROUND_Y - 292, r: 25, hp: 8, maxHp: 8, dead: false, hitFlash: 0 }
            ]
          },
          {
            id: 'sg4', x: 9960, label: '核心閘門前哨防爆門', open: false,
            cores: [
              { id: 'sg4_c1', x: 9928, y: GROUND_Y - 88,  r: 25, hp: 9, maxHp: 9, dead: false, hitFlash: 0 },
              { id: 'sg4_c2', x: 9928, y: GROUND_Y - 190, r: 25, hp: 9, maxHp: 9, dead: false, hitFlash: 0 },
              { id: 'sg4_c3', x: 9928, y: GROUND_Y - 292, r: 25, hp: 9, maxHp: 9, dead: false, hitFlash: 0 }
            ]
          }
        ],

        // 🚪 11-3 關底大魔王：機庫裝甲核心閘門 (1×4)
        // 三段開合攻防：closed (0.45倍減傷＋地面雙管重砲) → charge (裂縫充能預警) → open (1.4倍破防＋扇形電漿核心波) → breached (第4格爆機)
        hangarGateBoss: {
          x: 11260,
          y: GROUND_Y,
          state: 'closed',       // 'closed' | 'charge' | 'open'
          stateTimer: 2.8,
          turretCd: 1.15,
          waveCd: 0.9,
          breached: false,
          explodeTick: 0,
          // 🏟️ 高處雙魔王觀戰台（思進教頭＆俊志主任嘲諷、激怒主角 💢、爆機撤退至 11-4 最終巢穴！）
          spectatorDeck: {
            x: 11210,
            y: GROUND_Y - 352,
            state: 'watch',
            tauntTimer: 1.6,
            bubbleTimer: 0,
            tauntIndex: 0,
            speaker: 0,
            currentLine: '',
            laughPhase: 0,
            angerTimer: 0,
            fleeOffsetX: 0,
            fleeVx: 0,
            fleeDelay: 0,
            lines: [
              { who: 0, text: '哈哈！這道機庫裝甲閘門厚到子彈都彈開，別白費力氣啦！' },
              { who: 1, text: '等門關起來慢慢吃雙管重砲吧～小武老師在 11-4 等你們喔！' },
              { who: 0, text: '剛剛被機械爪夾到是不是很痛啊？哈哈哈哈！' },
              { who: 1, text: '看你們在礦車上晃來晃去，這學期體育課要重修啦！' },
              { who: 0, text: '門打開也不一定打得爆核心，趕快回家寫寒假作業吧！' },
              { who: 1, text: '教頭你看，他們氣到頭頂冒青筋了！再多撐一下！' }
            ]
          }
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 兵工機庫鋼鐵戰術單向高台（支援 ↑ 攀升、↓＋跳 下穿）
      platforms = [
        { x: 360,   y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 820,   y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 1280,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 2660,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 3120,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 3740,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 4280,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 4680,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 6180,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 6620,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 7060,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 7480,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 9220,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 9540,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 10060, y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        // 11-3 機庫裝甲核心閘門決戰區三座戰術高台（方便躲避雙管重砲並平射核心！）
        { x: 10540, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 10840, y: GROUND_Y - 215, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true },
        { x: 10580, y: GROUND_Y - 290, cols: 3, w: 3 * BLOCK_SIZE, h: 24, contraJungle: true, contraHangar: true }
      ];

      // 補給問號磚
      blocks = [];
      const addBlk = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk(2740,  GROUND_Y - 160, 'qblock');
      addBlk(4960,  GROUND_Y - 160, 'qblock');
      addBlk(7240,  GROUND_Y - 160, 'qblock');
      addBlk(10220, GROUND_Y - 160, 'qblock');
      addBlk(10268, GROUND_Y - 160, 'qblock');

      checkpoints = [
        { x: 5040,  y: GROUND_Y, activated: false, label: '11-3 礦車防線中段存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '11-3 機庫裝甲核心閘門決戰入口' }
      ];
      activeCheckpoint = null;

      coins = [];
      const coinPts = [
        [1920, GROUND_Y - 95], [2040, GROUND_Y - 95], [2160, GROUND_Y - 95], [2280, GROUND_Y - 95],
        [5420, GROUND_Y - 95], [5540, GROUND_Y - 95], [5660, GROUND_Y - 95], [5780, GROUND_Y - 95],
        [8480, GROUND_Y - 95], [8600, GROUND_Y - 95], [8720, GROUND_Y - 95], [8840, GROUND_Y - 95],
        [3180, GROUND_Y - 280], [6680, GROUND_Y - 275], [9600, GROUND_Y - 280]
      ];
      coinPts.forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 14, collected: false, bob: idx * 0.5 });
      });

      // 兵工機庫巡邏守衛
      enemies = [];
      const spawnEn = (typeKey, x, y = GROUND_Y, minX = x - 110, maxX = x + 110) => {
        const def = ENEMY_DEFS[typeKey] || ENEMY_DEFS.small1;
        enemies.push({
          id: 'e113_' + Math.random().toString(36).slice(2),
          typeKey, def,
          x, y,
          vx: -(def.speed || 122), vy: 0,
          w: def.w, h: def.h,
          hp: (def.hp || 1) + 4, maxHp: (def.hp || 1) + 4,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y,
          patrolMinX: minX, patrolMaxX: maxX,
          hammerCd: 1.20 + Math.random() * 0.55,
          hopCd: 1.85 + Math.random() * 0.85,
          shellState: null, shellSpin: 0
        });
      };
      spawnEn('small1',    840,  GROUND_Y, 660, 1020);
      spawnEn('hammerBro', 1420, GROUND_Y - 135, 1320, 1540);
      spawnEn('small2',    2820, GROUND_Y, 2660, 3020);
      spawnEn('hammerBro', 3220, GROUND_Y - 230, 3140, 3340);
      spawnEn('small1',    4020, GROUND_Y, 3840, 4220);
      spawnEn('hammerBro', 4780, GROUND_Y - 135, 4700, 4920);
      spawnEn('small2',    6260, GROUND_Y, 6160, 6400);
      spawnEn('hammerBro', 7180, GROUND_Y - 140, 7080, 7320);
      spawnEn('small1',    7740, GROUND_Y, 7560, 7880);
      spawnEn('hammerBro', 9360, GROUND_Y - 135, 9240, 9480);
      spawnEn('small2',    9760, GROUND_Y, 9620, 9880);
      spawnEn('hammerBro', 10160, GROUND_Y - 140, 10080, 10260);

      // 11-3 關底大魔王：機庫裝甲核心閘門
      const bDef = ENEMY_DEFS.w11_3boss || ENEMY_DEFS.w11_2boss;
      bossRef = {
        id: 'boss113_' + Math.random().toString(36).slice(2),
        typeKey: 'w11_3boss', def: bDef,
        x: 11260, y: GROUND_Y,
        vx: 0, vy: 0,
        w: 315, h: 328,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        isContraWallBoss: true,
        isContraHangarGate: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 9D: 第 44 關「World 11-4 異形巢穴・最終母巢核心（Alien's Lair）」
       （1.4 倍加長路線・8 座異形孢子囊＋異形幼蟲孵化＋7 座生化毒霧噴口＋
       5 座異形神經眼球砲塔＋關底大魔王「🫀 異形母巢終極心臟 1×4」：
       肋骨護甲脈動 0.5 倍減傷 → 裂縫高溫充能 → 肋骨全開 1.45 倍破防＆青藍電漿核心波 →
       心臟大爆破＆雙魔王徹底潰敗落荒而逃！）
       ================================================================ */
    function buildLevelStage11_4() {
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(44);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 段生化酸液深淵（上方有異形肋骨跳台跨越）
      pits = [
        { x1: 2180, x2: 2640 },
        { x1: 5620, x2: 6100 },
        { x1: 8680, x2: 9160 }
      ];

      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [
          { x: 960,   y: 148, baseY: 148, vx: 146, kind: 'R', triggeredAtX: 460,  active: false, dead: false, phase: 0.3 },
          { x: 2980,  y: 146, baseY: 146, vx: 148, kind: 'S', triggeredAtX: 2460, active: false, dead: false, phase: 1.5 },
          { x: 4860,  y: 148, baseY: 148, vx: 144, kind: 'L', triggeredAtX: 4340, active: false, dead: false, phase: 2.2 },
          { x: 6780,  y: 146, baseY: 146, vx: 146, kind: 'R', triggeredAtX: 6260, active: false, dead: false, phase: 0.8 },
          { x: 9380,  y: 150, baseY: 150, vx: 146, kind: 'M', triggeredAtX: 8860, active: false, dead: false, phase: 2.0 },
          { x: 10360, y: 148, baseY: 148, vx: 140, kind: 'S', triggeredAtX: 9880, active: false, dead: false, phase: 0.5 }
        ],
        pickups: [],
        turrets: [
          { x: 1480, y: GROUND_Y - 190, r: 36, hp: 8,  maxHp: 8,  type: 'wall',   angle: Math.PI, cd: 1.32, dead: false, hitFlash: 0 },
          { x: 3260, y: GROUND_Y - 225, r: 40, hp: 9,  maxHp: 9,  type: 'cannon', angle: Math.PI, cd: 1.30, dead: false, hitFlash: 0 },
          { x: 4320, y: GROUND_Y - 165, r: 36, hp: 9,  maxHp: 9,  type: 'wall',   angle: Math.PI, cd: 1.28, dead: false, hitFlash: 0 },
          { x: 5340, y: GROUND_Y - 230, r: 40, hp: 10, maxHp: 10, type: 'cannon', angle: Math.PI, cd: 1.26, dead: false, hitFlash: 0 },
          { x: 6960, y: GROUND_Y - 165, r: 36, hp: 9,  maxHp: 9,  type: 'wall',   angle: Math.PI, cd: 1.24, dead: false, hitFlash: 0 },
          { x: 7860, y: GROUND_Y - 230, r: 40, hp: 10, maxHp: 10, type: 'cannon', angle: Math.PI, cd: 1.22, dead: false, hitFlash: 0 },
          { x: 9540, y: GROUND_Y - 165, r: 36, hp: 10, maxHp: 10, type: 'wall',   angle: Math.PI, cd: 1.20, dead: false, hitFlash: 0 },
          { x: 10180,y: GROUND_Y - 235, r: 40, hp: 11, maxHp: 11, type: 'cannon', angle: Math.PI, cd: 1.16, dead: false, hitFlash: 0 }
        ],
        bridges: [],
        flameNozzles: [],
        laserGates: [],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        snowTank: null,
        ufoBoss: null,
        miniUfos: [],
        flameMechaBoss: null,
        minecarts: [],
        mechClaws: [],
        spikeGates: [],
        hangarGateBoss: null,

        // 🥚 11-4 機關一：異形孢子囊（8 座，定期孵化衝鋒異形幼蟲，開槍轟爆孢子囊 +450 分永久封鎖！）
        hivePods: [
          { id: 'hp1', x: 1180, y: GROUND_Y - 28,  r: 30, hp: 10, maxHp: 10, cd: 2.2, dead: false, hitFlash: 0, ceiling: false },
          { id: 'hp2', x: 2040, y: 86,             r: 30, hp: 10, maxHp: 10, cd: 2.4, dead: false, hitFlash: 0, ceiling: true  },
          { id: 'hp3', x: 3560, y: GROUND_Y - 28,  r: 30, hp: 11, maxHp: 11, cd: 2.1, dead: false, hitFlash: 0, ceiling: false },
          { id: 'hp4', x: 4680, y: 88,             r: 30, hp: 11, maxHp: 11, cd: 2.3, dead: false, hitFlash: 0, ceiling: true  },
          { id: 'hp5', x: 6420, y: GROUND_Y - 28,  r: 30, hp: 12, maxHp: 12, cd: 2.0, dead: false, hitFlash: 0, ceiling: false },
          { id: 'hp6', x: 7420, y: 86,             r: 30, hp: 12, maxHp: 12, cd: 2.2, dead: false, hitFlash: 0, ceiling: true  },
          { id: 'hp7', x: 8460, y: GROUND_Y - 28,  r: 30, hp: 12, maxHp: 12, cd: 2.0, dead: false, hitFlash: 0, ceiling: false },
          { id: 'hp8', x: 9820, y: 86,             r: 30, hp: 13, maxHp: 13, cd: 1.9, dead: false, hitFlash: 0, ceiling: true  }
        ],
        hiveSpawns: [], // 孵化出來的異形幼蟲（可被玩家子彈擊爆 +120 分！）

        // 🧬 11-4 機關二：生化毒霧噴口（7 座，休眠 → 紫綠冒泡預警 0.85s → 高壓生化酸柱噴發 1.3s！）
        acidVents: [
          { id: 'av1', x: 1680, y: GROUND_Y, height: 220, w: 46, timer: 0.6, state: 'idle' },
          { id: 'av2', x: 3020, y: GROUND_Y, height: 235, w: 46, timer: 1.5, state: 'idle' },
          { id: 'av3', x: 4060, y: GROUND_Y, height: 225, w: 46, timer: 0.9, state: 'idle' },
          { id: 'av4', x: 5440, y: GROUND_Y, height: 240, w: 46, timer: 1.8, state: 'idle' },
          { id: 'av5', x: 6780, y: GROUND_Y, height: 235, w: 46, timer: 0.5, state: 'idle' },
          { id: 'av6', x: 8040, y: GROUND_Y, height: 240, w: 46, timer: 1.4, state: 'idle' },
          { id: 'av7', x: 9420, y: GROUND_Y, height: 230, w: 46, timer: 1.0, state: 'idle' }
        ],

        // 👁️ 11-4 機關三：異形神經眼球砲塔（5 座，三向紫紅神經彈，獨立血條可擊爆 +600 分！）
        hiveEyes: [
          { id: 'he1', x: 1860, y: GROUND_Y - 265, r: 34, hp: 14, maxHp: 14, cd: 1.9, dead: false, hitFlash: 0 },
          { id: 'he2', x: 3820, y: GROUND_Y - 275, r: 34, hp: 15, maxHp: 15, cd: 1.8, dead: false, hitFlash: 0 },
          { id: 'he3', x: 5260, y: GROUND_Y - 280, r: 34, hp: 16, maxHp: 16, cd: 1.75, dead: false, hitFlash: 0 },
          { id: 'he4', x: 7220, y: GROUND_Y - 275, r: 34, hp: 16, maxHp: 16, cd: 1.7, dead: false, hitFlash: 0 },
          { id: 'he5', x: 9960, y: GROUND_Y - 280, r: 34, hp: 18, maxHp: 18, cd: 1.65, dead: false, hitFlash: 0 }
        ],

        // 🫀 11-4 關底大魔王：異形母巢終極心臟 (1×4)
        // 四段史詩攻防：shell (肋骨護甲 0.5倍減傷＋孵化幼蟲＆神經孢子彈) → charge (高溫充能預警) → exposed (肋骨全開 1.45倍破防＋青藍電漿核心波) → breached (心臟碎裂大爆破！)
        hiveHeartBoss: {
          x: 11260,
          y: GROUND_Y,
          state: 'shell',        // 'shell' | 'charge' | 'exposed'
          stateTimer: 2.6,
          podCd: 1.35,
          waveCd: 0.75,
          breached: false,
          explodeTick: 0,
          // 🏟️ 高處雙魔王觀戰台（第十一章最終決戰：對話氣泡位於平台正下方永不遮血條！）
          spectatorDeck: {
            x: 11200,
            y: GROUND_Y - 352,
            state: 'watch',
            tauntTimer: 1.4,
            bubbleTimer: 0,
            tauntIndex: 0,
            speaker: 0,
            currentLine: '',
            laughPhase: 0,
            angerTimer: 0,
            fleeOffsetX: 0,
            fleeVx: 0,
            fleeDelay: 0,
            lines: [
              { who: 0, text: '歡迎來到 11-4 最終巢穴！這顆母巢心臟是不滅的，哈哈哈！' },
              { who: 1, text: '能一路打到這裡算你們有兩把刷子，但今天就要把你們留在巢穴寫評量！' },
              { who: 0, text: '肋骨護甲合起來打不動吧？乖乖閃異形幼蟲跟毒霧啦！' },
              { who: 1, text: '教頭你看，他們被電漿波追得滿場跑，笑死我了！' },
              { who: 0, text: '還想救小武老師？先過這顆終極心臟這關再說吧！' },
              { who: 1, text: '喂教頭…心臟肋骨張開時他們火力好猛，真的撐得住嗎！？' }
            ]
          }
        },
        wallCleared: false,
        clearTimer: 0
      };

      // 異形巢穴生物肋骨戰術單向高台（支援 ↑ 攀升、↓＋跳 下穿）
      platforms = [
        { x: 420,   y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 860,   y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 1360,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 跨越第一段酸液深淵（2180~2640）的兩座生物肋骨跳台
        { x: 2220,  y: GROUND_Y - 110, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 2460,  y: GROUND_Y - 185, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 2820,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 3360,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 3920,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 4460,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 4920,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 跨越第二段酸液深淵（5620~6100）的兩座生物肋骨跳台
        { x: 5660,  y: GROUND_Y - 115, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 5900,  y: GROUND_Y - 190, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 6320,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 6820,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 7420,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 7980,  y: GROUND_Y - 230, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 跨越第三段酸液深淵（8680~9160）的兩座生物肋骨跳台
        { x: 8720,  y: GROUND_Y - 115, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 8960,  y: GROUND_Y - 190, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 9380,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 9940,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        // 11-4 最終母巢核心大廳三座戰術高台（方便躲避幼蟲＆電漿波並平射心臟核心！）
        { x: 10540, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 10840, y: GROUND_Y - 215, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true },
        { x: 10580, y: GROUND_Y - 290, cols: 3, w: 3 * BLOCK_SIZE, h: 24, contraJungle: true, contraAlienLair: true }
      ];

      // 補給問號磚（無敵星＋補血＋武器彈藥答題支援）
      qBlocks = [
        { x: 640,   y: GROUND_Y - 235, w: BLOCK_SIZE, h: BLOCK_SIZE, used: false, reward: 'mushroom', bump: 0 },
        { x: 3100,  y: GROUND_Y - 245, w: BLOCK_SIZE, h: BLOCK_SIZE, used: false, reward: 'flower',   bump: 0 },
        { x: 5060,  y: GROUND_Y - 245, w: BLOCK_SIZE, h: BLOCK_SIZE, used: false, reward: 'mushroom', bump: 0 },
        { x: 7560,  y: GROUND_Y - 245, w: BLOCK_SIZE, h: BLOCK_SIZE, used: false, reward: 'star',     bump: 0 },
        { x: 10260, y: GROUND_Y - 245, w: BLOCK_SIZE, h: BLOCK_SIZE, used: false, reward: 'mushroom', bump: 0 }
      ];

      // 2 個存檔點
      checkpoints = [
        { x: 5120,  y: GROUND_Y, activated: false, label: '11-4 深層異形卵室中段存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '11-4 最終母巢核心大廳入口' }
      ];

      // 金幣導引線
      coins = [];
      const addCoinArc = (startX, count, step, baseY, arcH = 26) => {
        for (let i = 0; i < count; i++) {
          const t = count > 1 ? i / (count - 1) : 0.5;
          coins.push({
            x: startX + i * step,
            y: baseY - Math.sin(t * Math.PI) * arcH,
            r: 14, collected: false, phase: i * 0.45
          });
        }
      };
      addCoinArc(460,  4, 48, GROUND_Y - 175, 22);
      addCoinArc(2260, 5, 62, GROUND_Y - 220, 40);
      addCoinArc(3960, 4, 52, GROUND_Y - 185, 24);
      addCoinArc(5700, 5, 62, GROUND_Y - 225, 42);
      addCoinArc(7460, 4, 52, GROUND_Y - 185, 24);
      addCoinArc(8760, 5, 62, GROUND_Y - 225, 42);
      addCoinArc(9420, 4, 50, GROUND_Y - 185, 22);

      // 異形巢穴地面／高台守衛敵人
      enemies = [];
      const spawnEn = (typeKey, x, y, minX, maxX) => {
        const def = ENEMY_DEFS[typeKey];
        if (!def) return;
        enemies.push({
          id: 'e114_' + Math.random().toString(36).slice(2),
          typeKey, def, x, y, vx: -(def.speed || 95), vy: 0,
          w: def.w, h: def.h, hp: def.hp, maxHp: def.hp,
          facing: -1, patrolMin: minX, patrolMax: maxX,
          dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: y, shellState: null, shellSpin: 0,
          shootTimer: 1.5 + Math.random() * 1.1
        });
      };
      spawnEn('small1',    1020, GROUND_Y, 820, 1140);
      spawnEn('hammerBro', 1480, GROUND_Y - 135, 1380, 1620);
      spawnEn('small2',    1920, GROUND_Y, 1740, 2060);
      spawnEn('small1',    2940, GROUND_Y - 135, 2840, 3080);
      spawnEn('hammerBro', 3480, GROUND_Y - 225, 3380, 3600);
      spawnEn('small2',    4260, GROUND_Y, 4120, 4440);
      spawnEn('hammerBro', 4580, GROUND_Y - 225, 4480, 4700);
      spawnEn('small1',    5040, GROUND_Y - 135, 4940, 5140);
      spawnEn('small2',    6540, GROUND_Y, 6360, 6680);
      spawnEn('hammerBro', 7540, GROUND_Y - 140, 7440, 7680);
      spawnEn('small1',    8240, GROUND_Y, 8100, 8400);
      spawnEn('hammerBro', 9520, GROUND_Y - 140, 9400, 9640);
      spawnEn('small2',    10060, GROUND_Y - 225, 9960, 10160);

      // 11-4 關底大魔王：異形母巢終極心臟
      const bDef = ENEMY_DEFS.w11_4boss || ENEMY_DEFS.w11_3boss;
      bossRef = {
        id: 'boss114_' + Math.random().toString(36).slice(2),
        typeKey: 'w11_4boss', def: bDef,
        x: 11260, y: GROUND_Y,
        vx: 0, vy: 0,
        w: 330, h: 350,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        isContraWallBoss: true,
        isContraHiveHeart: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    // =========================================================================
    // 🌿 第 45 關（12-1）：叢林遺跡 — 遺跡重裝叢林坦克決戰（完整對齊引擎架構）
    // =========================================================================
    function buildLevelStage12_1() {
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(45);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      movingPlatforms = [];
      pipes = [];
      stairs = [];

      // 3 段叢林遺跡深溝（使用引擎標準 { x1, x2 } 格式）
      pits = [
        { x1: 2180, x2: 2560 },
        { x1: 5620, x2: 6020 },
        { x1: 8680, x2: 9080 }
      ];

      // 完整初始化 contraState，包含所有既有陣列避免其他模組讀取 undefined，並掛載 stage12 專屬資料
      contraState = {
        active: true,
        weapon: 'M',
        rapid: false,
        capsules: [],
        pickups: [],
        turrets: [],
        bridges: [],
        flameNozzles: [],
        laserGates: [],
        securityGates: [],
        shockFloors: [],
        alienPods: [],
        boulderSpawners: [],
        boulders: [],
        wallBoss: null,
        baseCoreBoss: null,
        waterfallBoss: null,
        alienHeartBoss: null,
        cutscene104: null,
        snowTank: null,
        ufoBoss: null,
        miniUfos: [],
        flameMechaBoss: null,
        minecarts: [],
        mechClaws: [],
        spikeGates: [],
        hangarGateBoss: null,
        hivePods: [],
        hiveSpawns: [],
        acidVents: [],
        alienEyes: [],
        hiveHeartBoss: null,
        stage12: {
          active: true,
          stageType: '12_1',
          grenades: 10,
          playerGrenades: [],
          bossTriggered: false,
          // 加大版紅色爆炸油桶 (88x114)
          barrels: [
            { id: 'b12_1',  x: 880,   y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_2',  x: 1520,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_3',  x: 2040,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_4',  x: 3120,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_5',  x: 3760,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_6',  x: 4460,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_7',  x: 5260,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_8',  x: 6420,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_9',  x: 7260,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_10', x: 8240,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_11', x: 9660,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b12_12', x: 10840, y: GROUND_Y, w: 88, h: 114, hp: 4, maxHp: 4, exploded: false, flash: 0 }
          ],
          // UP 武器強化箱
          crates: [
            { id: 'c12_1', x: 520,   y: GROUND_Y - 125, w: 76, h: 76, hp: 3, broken: false, reward: 'S', flash: 0 },
            { id: 'c12_2', x: 1460,  y: GROUND_Y - 135, w: 76, h: 76, hp: 3, broken: false, reward: 'M', flash: 0 },
            { id: 'c12_3', x: 3440,  y: GROUND_Y - 220, w: 76, h: 76, hp: 3, broken: false, reward: 'L', flash: 0 },
            { id: 'c12_4', x: 4980,  y: GROUND_Y - 135, w: 76, h: 76, hp: 3, broken: false, reward: 'F', flash: 0 },
            { id: 'c12_5', x: 6880,  y: GROUND_Y - 220, w: 76, h: 76, hp: 3, broken: false, reward: 'S', flash: 0 },
            { id: 'c12_6', x: 9460,  y: GROUND_Y - 140, w: 76, h: 76, hp: 3, broken: false, reward: 'HEAL', flash: 0 },
            { id: 'c12_7', x: 10600, y: GROUND_Y - 130, w: 76, h: 76, hp: 4, broken: false, reward: 'L', flash: 0 }
          ],
          pickups: [],
          // 三種叢林遺跡雜兵（原圖朝右，往左移動時水平翻轉）
          soldiers: [
            { id: 's12_1',  type: 'scout',  x: 980,  y: GROUND_Y,       dir: -1, hp: 6,  maxHp: 6,  w: 76, h: 96, state: 'patrol', timer: 0.9, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's12_2',  type: 'scout',  x: 1380, y: GROUND_Y,       dir: -1, hp: 6,  maxHp: 6,  w: 76, h: 96, state: 'patrol', timer: 1.1, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's12_3',  type: 'scout',  x: 1520, y: GROUND_Y - 135, dir: -1, hp: 6,  maxHp: 6,  w: 76, h: 96, state: 'crouch', timer: 0.7, frame: 2, animT: 0, flash: 0, dead: false },
            { id: 's12_4',  type: 'shield', x: 2090, y: GROUND_Y,       dir: -1, hp: 14, maxHp: 14, w: 84, h: 102, state: 'guard',  timer: 1.5, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's12_5',  type: 'scout',  x: 2980, y: GROUND_Y,       dir: -1, hp: 7,  maxHp: 7,  w: 76, h: 96, state: 'patrol', timer: 0.8, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's12_6',  type: 'shield', x: 3680, y: GROUND_Y,       dir: -1, hp: 14, maxHp: 14, w: 84, h: 102, state: 'guard',  timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's12_7',  type: 'scout',  x: 4040, y: GROUND_Y - 140, dir: -1, hp: 7,  maxHp: 7,  w: 76, h: 96, state: 'crouch', timer: 0.8, frame: 2, animT: 0, flash: 0, dead: false },
            { id: 's12_8',  type: 'shield', x: 4540, y: GROUND_Y,       dir: -1, hp: 15, maxHp: 15, w: 84, h: 102, state: 'guard',  timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's12_9',  type: 'scout',  x: 5340, y: GROUND_Y,       dir: -1, hp: 8,  maxHp: 8,  w: 76, h: 96, state: 'patrol', timer: 0.7, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's12_10', type: 'shield', x: 6490, y: GROUND_Y,       dir: -1, hp: 16, maxHp: 16, w: 84, h: 102, state: 'guard',  timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's12_11', type: 'scout',  x: 6960, y: GROUND_Y,       dir: -1, hp: 8,  maxHp: 8,  w: 76, h: 96, state: 'patrol', timer: 0.7, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's12_12', type: 'shield', x: 7340, y: GROUND_Y,       dir: -1, hp: 16, maxHp: 16, w: 84, h: 102, state: 'guard',  timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's12_13', type: 'scout',  x: 7560, y: GROUND_Y - 140, dir: -1, hp: 8,  maxHp: 8,  w: 76, h: 96, state: 'crouch', timer: 0.6, frame: 2, animT: 0, flash: 0, dead: false },
            { id: 's12_14', type: 'shield', x: 8320, y: GROUND_Y,       dir: -1, hp: 18, maxHp: 18, w: 84, h: 102, state: 'guard',  timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's12_15', type: 'scout',  x: 9540, y: GROUND_Y,       dir: -1, hp: 9,  maxHp: 9,  w: 76, h: 96, state: 'patrol', timer: 0.65, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's12_16', type: 'shield', x: 9980, y: GROUND_Y,       dir: -1, hp: 18, maxHp: 18, w: 84, h: 102, state: 'guard',  timer: 1.25, frame: 0, animT: 0, flash: 0, dead: false, blocking: true }
          ],
          paraTriggers: [
            { triggerX: 1650, spawnX: 2140, count: 2, triggered: false },
            { triggerX: 3500, spawnX: 4060, count: 2, triggered: false },
            { triggerX: 6050, spawnX: 6620, count: 3, triggered: false },
            { triggerX: 8950, spawnX: 9520, count: 3, triggered: false }
          ],
          enemyProjectiles: [],
          explosions: [],
          // 關底 Boss：遺跡重裝叢林坦克（對齊 BOSS_ARENA 座標，原圖朝左）
          tankBoss: {
            x: 11260,
            y: GROUND_Y,
            w: 290,
            h: 215,
            facingRight: false,
            frame: 0,
            state: 'idle',
            timer: 1.2,
            burstLeft: 0,
            burstCd: 0,
            recoilX: 0,
            flash: 0,
            halfHpAnnounced: false,
            dead: false,
            smokeCd: 0
          }
        }
      };

      // 叢林遺跡單向戰術石台（完全對齊引擎 platforms 結構）
      platforms = [
        { x: 420,   y: GROUND_Y - 125, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 860,   y: GROUND_Y - 215, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 1360,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2200,  y: GROUND_Y - 110, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2420,  y: GROUND_Y - 180, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2820,  y: GROUND_Y - 135, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 3360,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 3920,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 4460,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 4920,  y: GROUND_Y - 135, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5650,  y: GROUND_Y - 115, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 5880,  y: GROUND_Y - 185, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 6320,  y: GROUND_Y - 140, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 6820,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 7420,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 7980,  y: GROUND_Y - 225, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8710,  y: GROUND_Y - 115, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 8930,  y: GROUND_Y - 185, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 9380,  y: GROUND_Y - 140, cols: 6, w: 6 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 9940,  y: GROUND_Y - 220, cols: 5, w: 5 * BLOCK_SIZE, h: 24, contraJungle: true },
        // Boss 競技場戰術高台（閃避坦克主砲平射）
        { x: 10540, y: GROUND_Y - 130, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 10840, y: GROUND_Y - 215, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true }
      ];

      blocks = [];
      const addBlk12 = (x, y, type = 'qblock') => {
        blocks.push({ x, y, w: BLOCK_SIZE, h: BLOCK_SIZE, type, used: false, broken: false, bumpY: 0 });
      };
      addBlk12(640,   GROUND_Y - 235, 'qblock');
      addBlk12(3100,  GROUND_Y - 245, 'qblock');
      addBlk12(5060,  GROUND_Y - 245, 'qblock');
      addBlk12(7560,  GROUND_Y - 245, 'qblock');
      addBlk12(10260, GROUND_Y - 245, 'qblock');

      checkpoints = [
        { x: 5120,  y: GROUND_Y, activated: false, label: '12-1 叢林遺跡中段存檔點' },
        { x: 10380, y: GROUND_Y, activated: false, label: '12-1 重裝坦克決戰前線' }
      ];
      activeCheckpoint = null;

      coins = [];
      const addCoinArc = (startX, count, step, baseY, arcH = 26) => {
        for (let i = 0; i < count; i++) {
          const t = count > 1 ? i / (count - 1) : 0.5;
          coins.push({
            x: startX + i * step,
            y: baseY - Math.sin(t * Math.PI) * arcH,
            r: 14, collected: false, phase: i * 0.45
          });
        }
      };
      addCoinArc(460,  4, 48, GROUND_Y - 175, 22);
      addCoinArc(2240, 5, 58, GROUND_Y - 220, 40);
      addCoinArc(3960, 4, 52, GROUND_Y - 185, 24);
      addCoinArc(5680, 5, 58, GROUND_Y - 225, 42);
      addCoinArc(7460, 4, 52, GROUND_Y - 185, 24);
      addCoinArc(8740, 5, 58, GROUND_Y - 225, 42);

      // 關底大魔王 bossRef（完整對齊引擎 Boss 血條、傷害與勝利結算系統！）
      enemies = [];
      const bDef = ENEMY_DEFS.w12_1boss || ENEMY_DEFS.w11_4boss;
      bossRef = {
        id: 'boss121_' + Math.random().toString(36).slice(2),
        typeKey: 'w12_1boss', def: bDef,
        x: 11260, y: GROUND_Y,
        vx: 0, vy: 0,
        w: 290, h: 215,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        isContraWallBoss: true,
        isContraJungleTank: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);

      if (typeof window.VipLiveCam === 'function') {
        const vipImg = (window._w12Assets && window._w12Assets.vipStand) ? window._w12Assets.vipStand : null;
        window.vipCam = new window.VipLiveCam(vipImg);
      }

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }



    // ========================================================================
    // 🌋 第 48 關（12-4）：遺跡崩塌逃亡戰 — 巨型鑽頭裝甲車追擊＋前進第13章過場動畫
    // ========================================================================
    function buildLevelStage12_4() {
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(48);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      pipes = [];
      stairs = [];
      movingPlatforms = [];

      LEVEL_WIDTH = 12800;
      FLAG_X = 12650;
      CASTLE_X = 12720;
      BOSS_TRIGGER_X = 3800;
      BOSS_ARENA_MIN_X = 0;
      BOSS_ARENA_MAX_X = 12600;
      BOSS_ARENA_CAM_X = 10900;

      pits = [
        { x1: 1620, x2: 1740 },
        { x1: 3320, x2: 3445 },
        { x1: 5080, x2: 5210 },
        { x1: 6880, x2: 7010 },
        { x1: 8680, x2: 8810 },
        { x1: 10280, x2: 10410 }
      ];

      platforms = [
        { x: 1080, y: GROUND_Y - 135, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 2480, y: GROUND_Y - 145, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 4240, y: GROUND_Y - 135, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 6020, y: GROUND_Y - 150, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 7820, y: GROUND_Y - 140, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 9520, y: GROUND_Y - 145, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true },
        { x: 11260, y: GROUND_Y - 140, cols: 4, w: 4 * BLOCK_SIZE, h: 24, contraJungle: true }
      ];

      blocks = [
        { x: 1160, y: GROUND_Y - 275, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', content: 'fireflower', used: false, bumpY: 0 },
        { x: 4320, y: GROUND_Y - 275, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', content: 'shield',     used: false, bumpY: 0 },
        { x: 7900, y: GROUND_Y - 280, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', content: 'sunflower',  used: false, bumpY: 0 }
      ];

      checkpoints = [
        { x: 4800, y: GROUND_Y, activated: false, label: '12-4 崩塌中段・鑽頭車追擊起點' },
        { x: 9200, y: GROUND_Y, activated: false, label: '12-4 遺跡出口前段・最後衝刺' }
      ];
      activeCheckpoint = null;

      coins = [];
      for (let i = 0; i < 18; i++) {
        coins.push({ x: 860 + i * 600, y: GROUND_Y - 110 - (i % 3) * 35, r: 14, collected: false, phase: i * 0.5 });
      }

      contraState = {
        active: true,
        weapon: 'S',
        rapid: true,
        turrets: [], bridges: [], capsules: [], pickups: [],
        securityGates: [], shockFloors: [], alienPods: [],
        boulderSpawners: [], boulders: [],
        wallBoss: null, baseCoreBoss: null, waterfallBoss: null, alienHeartBoss: null,
        snowTank: null, miniUfos: [], ufoBoss: null,
        flameNozzles: [], laserGates: [], flameMechaBoss: null,
        minecarts: [], mechClaws: [], spikeGates: [], hangarGateBoss: null,
        hivePods: [], hiveSpawns: [], acidVents: [], hiveEyes: [], hiveHeartBoss: null,
        wallCleared: false,
        stage12: {
          active: true,
          isEscape124: true,
          grenades: 25,
          barrels: [
            { id: 'b124_1',  x: 1180,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_2',  x: 2150,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_3',  x: 2980,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_4',  x: 3920,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_5',  x: 4720,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_6',  x: 5680,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_7',  x: 6460,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_8',  x: 7420,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_9',  x: 8260,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_10', x: 9240,  y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_11', x: 10020, y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 },
            { id: 'b124_12', x: 11220, y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0 }
          ],
          crates: [
            { id: 'c124_1', x: 980,   y: GROUND_Y,       w: 76, h: 76, hp: 3, broken: false, reward: 'S',    flash: 0 },
            { id: 'c124_2', x: 2560,  y: GROUND_Y - 145, w: 76, h: 76, hp: 3, broken: false, reward: 'BOMB', flash: 0 },
            { id: 'c124_3', x: 4320,  y: GROUND_Y - 135, w: 76, h: 76, hp: 3, broken: false, reward: 'HEAL', flash: 0 },
            { id: 'c124_4', x: 6100,  y: GROUND_Y - 150, w: 76, h: 76, hp: 3, broken: false, reward: 'L',    flash: 0 },
            { id: 'c124_5', x: 7900,  y: GROUND_Y - 140, w: 76, h: 76, hp: 3, broken: false, reward: 'HEAL', flash: 0 },
            { id: 'c124_6', x: 9600,  y: GROUND_Y - 145, w: 76, h: 76, hp: 3, broken: false, reward: 'BOMB', flash: 0 },
            { id: 'c124_7', x: 11340, y: GROUND_Y - 140, w: 76, h: 76, hp: 3, broken: false, reward: 'HEAL', flash: 0 }
          ],
          bunkers: [
            { id: 'bk124_1', x: 2260, y: GROUND_Y, w: 112, h: 92, hp: 16, maxHp: 16, cd: 1.6, flash: 0, dead: false },
            { id: 'bk124_2', x: 5840, y: GROUND_Y, w: 112, h: 92, hp: 18, maxHp: 18, cd: 1.5, flash: 0, dead: false },
            { id: 'bk124_3', x: 8980, y: GROUND_Y, w: 112, h: 92, hp: 20, maxHp: 20, cd: 1.45, flash: 0, dead: false }
          ],
          soldiers: [
            { id: 's124_1',  type: 'scout',        x: 920,   y: GROUND_Y,       dir: -1, hp: 6,  maxHp: 6,  w: 76, h: 96,  state: 'patrol', timer: 0.9, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_2',  type: 'rpg',          x: 1140,  y: GROUND_Y - 135, dir: -1, hp: 8,  maxHp: 8,  w: 80, h: 98,  state: 'aim',    timer: 1.5, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_3',  type: 'shield',       x: 1480,  y: GROUND_Y,       dir: -1, hp: 12, maxHp: 12, w: 84, h: 102, state: 'guard',  timer: 1.5, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's124_4',  type: 'scout',        x: 1960,  y: GROUND_Y,       dir: -1, hp: 7,  maxHp: 7,  w: 76, h: 96,  state: 'patrol', timer: 0.8, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_5',  type: 'rpg',          x: 2560,  y: GROUND_Y - 145, dir: -1, hp: 8,  maxHp: 8,  w: 80, h: 98,  state: 'aim',    timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_6',  type: 'runaway_page', x: 2860,  y: GROUND_Y - 195, baseY: GROUND_Y - 195, dir: -1, hp: 7, maxHp: 7, w: 72, h: 72, state: 'fly', timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_7',  type: 'shield',       x: 3180,  y: GROUND_Y,       dir: -1, hp: 14, maxHp: 14, w: 84, h: 102, state: 'guard',  timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's124_8',  type: 'scout',        x: 3740,  y: GROUND_Y,       dir: -1, hp: 8,  maxHp: 8,  w: 76, h: 96,  state: 'patrol', timer: 0.8, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_9',  type: 'rpg',          x: 4340,  y: GROUND_Y - 135, dir: -1, hp: 9,  maxHp: 9,  w: 80, h: 98,  state: 'aim',    timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_10', type: 'shield',       x: 4920,  y: GROUND_Y,       dir: -1, hp: 14, maxHp: 14, w: 84, h: 102, state: 'guard',  timer: 1.4, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's124_11', type: 'scout',        x: 5560,  y: GROUND_Y,       dir: -1, hp: 8,  maxHp: 8,  w: 76, h: 96,  state: 'patrol', timer: 0.8, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_12', type: 'rpg',          x: 6120,  y: GROUND_Y - 150, dir: -1, hp: 9,  maxHp: 9,  w: 80, h: 98,  state: 'aim',    timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_13', type: 'runaway_page', x: 6720,  y: GROUND_Y - 200, baseY: GROUND_Y - 200, dir: -1, hp: 8, maxHp: 8, w: 72, h: 72, state: 'fly', timer: 1.2, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_14', type: 'shield',       x: 7580,  y: GROUND_Y,       dir: -1, hp: 15, maxHp: 15, w: 84, h: 102, state: 'guard',  timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false, blocking: true },
            { id: 's124_15', type: 'rpg',          x: 7940,  y: GROUND_Y - 140, dir: -1, hp: 10, maxHp: 10, w: 80, h: 98,  state: 'aim',    timer: 1.3, frame: 0, animT: 0, flash: 0, dead: false },
            { id: 's124_16', type: 'scout',        x: 9420,  y: GROUND_Y,       dir: -1, hp: 9,  maxHp: 9,  w: 76, h: 96,  state: 'patrol', timer: 0.8, frame: 0, animT: 0, flash: 0, dead: false }
          ],
          paraTriggers: [
            { triggerX: 1750, spawnX: 2220, count: 2, triggered: false },
            { triggerX: 5200, spawnX: 5680, count: 2, triggered: false },
            { triggerX: 8200, spawnX: 8680, count: 2, triggered: false }
          ],
          hostages: [], typoTablets: [], inkPuddles: [], sandbags: [],
          vehicle: null, jeepBoss: null, tankBoss: null, heliBoss: null, bookBoss: null,
          sealVictory: null, bossTriggered: false,
          enemyProjectiles: [], playerGrenades: [], explosions: [], pickups: [],
          boulders124: [],
          rockWarnTimer: 2.6,
          scrollSpeed: 95,
          rearTurretCd: 0,
          barrelRespawnCd: 6.5,
          drillBoss: {
            engaged: false,
            x: -400, y: GROUND_Y, w: 300, h: 185,
            state: 'chase', timer: 2.4, missileCd: 2.6, lungeCd: 5.5, lungeTimer: 0,
            knockback: 0, flash: 0, dead: false, enraged: false, wheelPhase: 0
          },
          cutscene124: {
            active: false, elapsed: 0, duration: 13.2,
            act2Done: false, act3Done: false, act4Done: false, finished: false,
            explodeTick: 0, ayuX: 0, ayuY: GROUND_Y, m1X: 0, m2X: 0, vortexX: 0, vortexY: GROUND_Y - 220
          }
        }
      };

      enemies = [];
      const bDef = ENEMY_DEFS.w12_4boss || ENEMY_DEFS.w12_3boss;
      bossRef = {
        id: 'boss124_' + Math.random().toString(36).slice(2),
        typeKey: 'w12_4boss', def: bDef,
        x: -400, y: GROUND_Y,
        vx: 0, vy: 0,
        w: 300, h: 185,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: 1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        isContraWallBoss: true,
        isContraDrillPursuer: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);
      if (typeof ensureEnemyRpgStats === 'function') ensureEnemyRpgStats(bossRef);
      bossArenaLocked = false;
      const hpWrap = document.getElementById('bossHpWrap');
      if (hpWrap) hpWrap.style.display = 'none';

      if (Array.isArray(players)) {
        players.forEach((p, idx) => {
          if (!p) return;
          p.x = 340 + idx * 85;
          p.y = GROUND_Y;
          p.vx = 0; p.vy = 0;
          p.facing = 1;
          p.inSlugVehicle = true;
        });
      }
      camX = 0;
      if (typeof showToast === 'function') {
        showToast('🌋 12-4 遺跡崩塌逃亡戰！先駕戰車開主砲 [E/C] 突破沿途敵軍防線，小心後方有東西正在逼近……', 4200);
      }
    }



    // ========================================================================
    // 🌌 第 49 關（13-1）：星際秘密基地・隕石帶突圍戰（360° 向日葵星際戰機射擊！）
    // ========================================================================








    function syncCh13JumpBtnVisibility() {
      const isSpace13 = (typeof currentStage !== 'undefined' && (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53));
      document.querySelectorAll('button').forEach((btn) => {
        const txt = (btn.textContent || '').trim();
        const id = (btn.id || '').toLowerCase();
        if (txt.includes('跳躍') || id.includes('jump')) {
          if (isSpace13) {
            if (btn.dataset._origDisp === undefined) btn.dataset._origDisp = btn.style.display || '';
            btn.style.display = 'none';
          } else if (btn.dataset._origDisp !== undefined) {
            btn.style.display = btn.dataset._origDisp;
          }
        }
      });
    }

    function ensureCh13KeyListener() {
      if (window._ch13InputBoundV5) return;
      window._ch13InputBoundV5 = true;
      window._ch13Keys = {
        up: false, down: false, left: false, right: false, fire: false,
        p2Up: false, p2Down: false, p2Left: false, p2Right: false, p2Fire: false,
        touchFire1: false, touchFire2: false
      };
      const mapCode = (code, val) => {
        if (code === 'KeyW') window._ch13Keys.up = val;
        if (code === 'KeyS') window._ch13Keys.down = val;
        if (code === 'KeyA') window._ch13Keys.left = val;
        if (code === 'KeyD') window._ch13Keys.right = val;
        if (code === 'Space' || code === 'KeyJ' || code === 'KeyZ' || code === 'KeyX' || code === 'KeyF' || code === 'KeyK') window._ch13Keys.fire = val;
        if (code === 'ArrowUp') window._ch13Keys.p2Up = val;
        if (code === 'ArrowDown') window._ch13Keys.p2Down = val;
        if (code === 'ArrowLeft') window._ch13Keys.p2Left = val;
        if (code === 'ArrowRight') window._ch13Keys.p2Right = val;
        if (code === 'Numpad0' || code === 'Enter' || code === 'Period' || code === 'Slash') window._ch13Keys.p2Fire = val;
      };
      window.addEventListener('keydown', (e) => {
        mapCode(e.code, true);
        if (typeof currentStage !== 'undefined' && (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53)) {
          if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'KeyF') {
            if (typeof fireStage13Fighter === 'function' && Array.isArray(players) && players[0]) fireStage13Fighter(players[0]);
          }
          if (e.code === 'KeyQ' || e.code === 'KeyU' || e.code === 'KeyR') {
            e.preventDefault();
            e.stopPropagation();
            if (typeof triggerStage13Ultimate === 'function' && Array.isArray(players) && players[0]) triggerStage13Ultimate(players[0]);
          }
        }
      }, true);
      window.addEventListener('keyup', (e) => mapCode(e.code, false));
      window.addEventListener('blur', () => {
        Object.keys(window._ch13Keys).forEach((k) => { window._ch13Keys[k] = false; });
      });

      const isAtkBtn = (el) => {
        if (!el || typeof el.closest !== 'function') return null;
        const btn = el.closest('button');
        if (!btn) return null;
        const txt = (btn.textContent || '').trim();
        const id = (btn.id || '').toLowerCase();
        if (txt.includes('普攻') || id.includes('attack') || id.includes('atk')) return btn;
        return null;
      };
      const isUltBtn = (el) => {
        if (!el || typeof el.closest !== 'function') return null;
        const btn = el.closest('button');
        if (!btn) return null;
        const txt = (btn.textContent || '').trim();
        const id = (btn.id || '').toLowerCase();
        if (txt.includes('絕招') || id.includes('ult')) return btn;
        return null;
      };
      const onDown = (e) => {
        if (typeof currentStage === 'undefined' || (currentStage !== 49 && currentStage !== 50 && currentStage !== 51 && currentStage !== 52)) return;
        const uBtn = isUltBtn(e.target);
        if (uBtn) {
          // 徹底阻斷原本的陸地版絕招按鈕事件，防止重複觸發或誤開 cutin！
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          const isP2 = (uBtn.id || '').includes('2');
          const targetP = Array.isArray(players) ? (isP2 ? players[1] : players[0]) : null;
          if (targetP && typeof triggerStage13Ultimate === 'function') {
            triggerStage13Ultimate(targetP);
          }
          return;
        }
        const btn = isAtkBtn(e.target);
        if (!btn) return;
        const isP2 = (btn.id || '').includes('2');
        window._ch13Keys[isP2 ? 'touchFire2' : 'touchFire1'] = true;
        const targetP = Array.isArray(players) ? (isP2 ? players[1] : players[0]) : null;
        if (targetP && typeof fireStage13Fighter === 'function') fireStage13Fighter(targetP);
      };
      const onClickCapture = (e) => {
        if (typeof currentStage === 'undefined' || (currentStage !== 49 && currentStage !== 50 && currentStage !== 51 && currentStage !== 52)) return;
        if (isUltBtn(e.target)) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        }
      };
      const onUp = () => {
        if (!window._ch13Keys) return;
        window._ch13Keys.touchFire1 = false;
        window._ch13Keys.touchFire2 = false;
      };
      document.addEventListener('pointerdown', onDown, true);
      document.addEventListener('touchstart', onDown, { capture: true, passive: false });
      document.addEventListener('click', onClickCapture, true);
      document.addEventListener('pointerup', onUp, true);
      document.addEventListener('pointercancel', onUp, true);
      document.addEventListener('touchend', onUp, true);
    }

    function buildLevelStage13_1() {
      ensureCh13KeyListener();
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(49);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      pipes = [];
      stairs = [];
      movingPlatforms = [];
      platforms = [];
      blocks = [];
      pits = [];
      checkpoints = [];
      activeCheckpoint = null;
      coins = [];

      LEVEL_WIDTH = 12800;
      FLAG_X = 12650;
      CASTLE_X = 12720;
      BOSS_TRIGGER_X = 7200;
      BOSS_ARENA_MIN_X = 0;
      BOSS_ARENA_MAX_X = 12600;
      BOSS_ARENA_CAM_X = 7200;

      // 生成動態星空視差種子
      const stars = [];
      for (let i = 0; i < 85; i++) {
        stars.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          r: 1 + Math.random() * 2.2,
          spd: 35 + Math.random() * 145,
          tw: Math.random() * Math.PI * 2
        });
      }

      contraState = {
        active: true,
        weapon: 'S',
        rapid: true,
        turrets: [], bridges: [], capsules: [], pickups: [],
        securityGates: [], shockFloors: [], alienPods: [],
        boulderSpawners: [], boulders: [],
        wallBoss: null, baseCoreBoss: null, waterfallBoss: null, alienHeartBoss: null,
        snowTank: null, miniUfos: [], ufoBoss: null,
        flameNozzles: [], laserGates: [], flameMechaBoss: null,
        minecarts: [], mechClaws: [], spikeGates: [], hangarGateBoss: null,
        hivePods: [], hiveSpawns: [], acidVents: [], hiveEyes: [], hiveHeartBoss: null,
        wallCleared: false,
        stage12: { active: false },
        stage13: {
          active: true,
          stageCode: '13-1',
          scrollDist: 0,
          bossTriggerDist: 6400,
          scrollSpeed: 155,
          introTimer: 5.2,
          bombs: 5,
          bombFlash: 0,
          stars: stars,
          asteroids: [],
          drones: [],
          mines: [],
          pickups: [],
          enemyBullets: [],
          explosions: [],
          spawnAstCd: 1.1,
          spawnDroneCd: 2.2,
          spawnMineCd: 4.8,
          spawnOrbCd: 8.5,
          bossEngaged: false,
          satBoss: {
            x: VIEW_W + 240,
            y: VIEW_H * 0.46,
            baseY: VIEW_H * 0.46,
            w: 260,
            h: 250,
            state: 'cruise',
            timer: 2.0,
            shotCd: 1.2,
            beamTimer: 0,
            flash: 0,
            dead: false,
            enraged: false,
            hoverT: 0
          },
          victoryCs: {
            active: false,
            t: 0,
            duration: 6.2,
            explodeTick: 0,
            finished: false
          }
        }
      };

      enemies = [];
      const bDef = ENEMY_DEFS.w13_1boss || ENEMY_DEFS.w12_4boss;
      bossRef = {
        id: 'boss131_' + Math.random().toString(36).slice(2),
        typeKey: 'w13_1boss', def: bDef,
        x: VIEW_W + 240, y: VIEW_H * 0.46,
        vx: 0, vy: 0,
        w: 260, h: 250,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: VIEW_H * 0.46,
        isContraWallBoss: true,
        isSpaceBoss131: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);
      if (typeof ensureEnemyRpgStats === 'function') ensureEnemyRpgStats(bossRef);
      bossArenaLocked = false;
      const hpWrap = document.getElementById('bossHpWrap');
      if (hpWrap) hpWrap.style.display = 'none';

      // 全員駕駛向日葵星際戰機從左上紫金裂縫飛出！
      if (Array.isArray(players)) {
        players.forEach((p, idx) => {
          if (!p) return;
          p.x = 180 + idx * 55;
          p.y = 285 + idx * 95;
          p.vx = 0; p.vy = 0;
          p.facing = 1;
          p.onGround = false;
          p.inSlugVehicle = false;
          p.spaceShieldTimer = 2.0;
        });
      }
      camX = 0;
      if (typeof updateHud === 'function') updateHud();
      if (typeof showToast === 'function') {
        showToast('🌌 第 13 章啟航！上下左右自由飛行、開火掃射隕石與無人機，按 [E/C] 發射🌟星際震盪彈清彈！', 4500);
      }
    }



    // ========================================================================
    // ⚡ 第 50 關（13-2）：無重力太空廊道（硬核高難度版・狹窄廊道＋液壓閘門＋極性護盾＋引力黑洞＋磁暴雙臂機甲）
    // ========================================================================
    function buildLevelStage13_2() {
      ensureCh13KeyListener();
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(50);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      pipes = [];
      stairs = [];
      movingPlatforms = [];
      platforms = [];
      blocks = [];
      pits = [];
      checkpoints = [];
      activeCheckpoint = null;
      coins = [];

      LEVEL_WIDTH = 12800;
      FLAG_X = 12650;
      CASTLE_X = 12720;
      BOSS_TRIGGER_X = 7600;
      BOSS_ARENA_MIN_X = 0;
      BOSS_ARENA_MAX_X = 12600;
      BOSS_ARENA_CAM_X = 7600;

      const stars = [];
      for (let i = 0; i < 65; i++) {
        stars.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          r: 1 + Math.random() * 2.0,
          spd: 65 + Math.random() * 175,
          tw: Math.random() * Math.PI * 2
        });
      }

      contraState = {
        active: true,
        weapon: 'S',
        rapid: true,
        turrets: [], bridges: [], capsules: [], pickups: [],
        securityGates: [], shockFloors: [], alienPods: [],
        boulderSpawners: [], boulders: [],
        wallBoss: null, baseCoreBoss: null, waterfallBoss: null, alienHeartBoss: null,
        snowTank: null, miniUfos: [], ufoBoss: null,
        flameNozzles: [], laserGates: [], flameMechaBoss: null,
        minecarts: [], mechClaws: [], spikeGates: [], hangarGateBoss: null,
        hivePods: [], hiveSpawns: [], acidVents: [], hiveEyes: [], hiveHeartBoss: null,
        wallCleared: false,
        stage12: { active: false },
        stage13: {
          active: true,
          stageCode: '13-2',
          isHardcore132: true,
          scrollDist: 0,
          bossTriggerDist: 7200,
          scrollSpeed: 182,
          introTimer: 4.2,
          bombs: 1,
          maxBombs: 2,
          bombFlash: 0,
          stars: stars,
          asteroids: [],
          drones: [],
          mines: [],
          strikers: [],
          carriers: [],
          frigates: [],
          ringOrbs: [],
          pickups: [],
          playerBullets: [],
          enemyBullets: [],
          explosions: [],
          sparks: [],
          // 🔥 13-2 硬核專屬陣列與狀態
          gates: [],          // 伸縮液壓閘門
          gravWells: [],      // 無重力黑洞引力井
          wallLasers: [],     // 牆壁預警交叉雷射
          polarityUnits: [],  // 紅／藍極性護盾精英砲塔
          windActive: false,
          windTimer: 9.0,
          windDur: 0,
          spawnGateCd: 3.4,
          spawnGravCd: 5.5,
          spawnLaserCd: 4.2,
          spawnPolCd: 2.6,
          spawnCarrierCd: 6.0,
          bossEngaged: false,
          satBoss: null,
          // 🤖 13-2 關底大魔王：⚡ 零重力防衛核心・磁暴雙臂機甲（三階段硬核機制！）
          mechaBoss: {
            x: VIEW_W + 260,
            y: VIEW_H * 0.5,
            baseY: VIEW_H * 0.5,
            w: 280,
            h: 270,
            phase: 1, // 1:空間壓縮(100~65%), 2:磁暴黑洞雙極性盾(65~30%), 3:35秒失壓自爆狂暴(30~0%)
            hoverT: 0,
            shotCd: 1.1,
            laserCd: 3.0,
            laserWarn: 0,
            laserFire: 0,
            laserY1: 240,
            laserY2: 480,
            shieldActive: false,
            shieldBreakTimer: 0,
            genRed: { alive: false, x: 960, y: 210, hp: 380, maxHp: 380, flash: 0 },
            genBlue: { alive: false, x: 960, y: 510, hp: 380, maxHp: 380, flash: 0 },
            blackHole: { active: false, x: 640, y: 360, r: 44, pull: 255, spin: 0 },
            selfDestructTimer: 35.0,
            debrisCd: 0.7,
            flash: 0,
            dead: false
          },
          victoryCs: {
            active: false,
            t: 0,
            duration: 5.8,
            explodeTick: 0,
            finished: false
          }
        }
      };

      enemies = [];
      const bDef = ENEMY_DEFS.w13_2boss || ENEMY_DEFS.w13_1boss;
      bossRef = {
        id: 'boss132_' + Math.random().toString(36).slice(2),
        typeKey: 'w13_2boss', def: bDef,
        x: VIEW_W + 260, y: VIEW_H * 0.5,
        vx: 0, vy: 0,
        w: 280, h: 270,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: VIEW_H * 0.5,
        isContraWallBoss: true,
        isSpaceBoss132: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);
      if (typeof ensureEnemyRpgStats === 'function') ensureEnemyRpgStats(bossRef);
      bossArenaLocked = false;
      const hpWrap = document.getElementById('bossHpWrap');
      if (hpWrap) hpWrap.style.display = 'none';

      if (Array.isArray(players)) {
        players.forEach((p, idx) => {
          if (!p) return;
          p.x = 170 + idx * 55;
          p.y = 320 + idx * 75;
          p.vx = 0; p.vy = 0;
          p.facing = 1;
          p.onGround = false;
          p.inSlugVehicle = false;
          p.spaceShieldTimer = 1.6;
          p.raidenMain = idx % 2 === 0 ? 'RED' : 'BLUE';
          p.raidenMainLv = 2;
        });
      }
      camX = 0;
      if (typeof updateHud === 'function') updateHud();
    }

    // ========================================================================
    // 📐 第 51 關（13-3）：幾何能源核心室（扇形安全缺口雷射＋稜鏡分束砲塔＋答題神裝＋圓心角魔方矩陣）
    // ========================================================================
    function buildLevelStage13_3() {
      ensureCh13KeyListener();
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(51);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      castleBridge = null;
      castleAxe = null;
      fireBars = [];
      lavaJumpers = [];
      balanceLifts = [];
      billBlasters = [];
      bulletBills = [];
      rainbowBridges = [];
      miniBots = [];
      springs = [];
      pipes = [];
      stairs = [];
      movingPlatforms = [];
      platforms = [];
      blocks = [];
      pits = [];
      checkpoints = [];
      activeCheckpoint = null;
      coins = [];

      LEVEL_WIDTH = 12800;
      FLAG_X = 12650;
      CASTLE_X = 12720;
      BOSS_TRIGGER_X = 7600;
      BOSS_ARENA_MIN_X = 0;
      BOSS_ARENA_MAX_X = 12600;
      BOSS_ARENA_CAM_X = 7600;

      const stars = [];
      for (let i = 0; i < 72; i++) {
        stars.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          r: 1.2 + Math.random() * 2.2,
          spd: 75 + Math.random() * 190,
          tw: Math.random() * Math.PI * 2
        });
      }

      contraState = {
        active: true,
        weapon: 'S',
        rapid: true,
        turrets: [], bridges: [], capsules: [], pickups: [],
        securityGates: [], shockFloors: [], alienPods: [],
        boulderSpawners: [], boulders: [],
        wallBoss: null, baseCoreBoss: null, waterfallBoss: null, alienHeartBoss: null,
        snowTank: null, miniUfos: [], ufoBoss: null,
        flameNozzles: [], laserGates: [], flameMechaBoss: null,
        minecarts: [], mechClaws: [], spikeGates: [], hangarGateBoss: null,
        hivePods: [], hiveSpawns: [], acidVents: [], hiveEyes: [], hiveHeartBoss: null,
        wallCleared: false,
        stage12: { active: false },
        stage13: {
          active: true,
          stageCode: '13-3',
          isGeoCore133: true,
          scrollDist: 0,
          bossTriggerDist: 7400,
          scrollSpeed: 188,
          introTimer: 4.0,
          bombs: 2,
          maxBombs: 3,
          bombFlash: 0,
          stars: stars,
          asteroids: [],
          drones: [],
          mines: [],
          strikers: [],
          carriers: [],
          frigates: [],
          ringOrbs: [],
          pickups: [],
          playerBullets: [],
          enemyBullets: [],
          explosions: [],
          sparks: [],
          // 📐 13-3 幾何能源核心室專屬機關
          sectorGates: [],     // 旋轉扇形安全缺口能量環（90° / 120° / 180°）
          prismTurrets: [],    // 紅藍極性幾何稜鏡砲塔
          spawnSectorCd: 3.4,
          spawnPrismCd: 2.2,
          spawnCarrierCd: 6.2,
          spawnQuizPodCd: 4.5,
          bossEngaged: false,
          satBoss: null,
          mechaBoss: null,
          // 💠 13-3 關底大魔王：📐 幾何能源總核・圓心角魔方矩陣（三階段！）
          geoBoss: {
            x: VIEW_W + 260,
            y: VIEW_H * 0.5,
            w: 270,
            h: 270,
            phase: 1, // 1:扇形旋轉光刃(100~66%), 2:三角度水晶護盾(66~33%), 3:180°半圓掃蕩超載(33~0%)
            hoverT: 0,
            bladeAngle: 0,
            shotCd: 1.15,
            sweepCd: 3.8,
            sweepWarn: 0,
            sweepFire: 0,
            sweepHalf: 'TOP', // 'TOP' | 'BOTTOM'
            shieldActive: false,
            shieldBreakTimer: 0,
            crystals: [
              { id: 'c90',  angle: 0,               degLabel: '90°',  pol: 'RED',  alive: false, hp: 360, maxHp: 360, x: 960, y: 200, flash: 0 },
              { id: 'c120', angle: Math.PI * 2 / 3, degLabel: '120°', pol: 'BLUE', alive: false, hp: 360, maxHp: 360, x: 960, y: 360, flash: 0 },
              { id: 'c150', angle: Math.PI * 4 / 3, degLabel: '150°', pol: 'RED',  alive: false, hp: 360, maxHp: 360, x: 960, y: 520, flash: 0 }
            ],
            flash: 0,
            dead: false
          },
          victoryCs: {
            active: false,
            t: 0,
            duration: 5.8,
            explodeTick: 0,
            finished: false
          }
        }
      };

      enemies = [];
      const bDef = ENEMY_DEFS.w13_3boss || ENEMY_DEFS.w13_2boss;
      bossRef = {
        id: 'boss133_' + Math.random().toString(36).slice(2),
        typeKey: 'w13_3boss', def: bDef,
        x: VIEW_W + 260, y: VIEW_H * 0.5,
        vx: 0, vy: 0,
        w: 290, h: 290,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: VIEW_H * 0.5,
        isContraWallBoss: true,
        isSpaceBoss133: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);
      if (typeof ensureEnemyRpgStats === 'function') ensureEnemyRpgStats(bossRef);
      bossArenaLocked = false;
      const hpWrap = document.getElementById('bossHpWrap');
      if (hpWrap) hpWrap.style.display = 'none';

      if (Array.isArray(players)) {
        players.forEach((p, idx) => {
          if (!p) return;
          p.x = 170 + idx * 55;
          p.y = 320 + idx * 75;
          p.vx = 0; p.vy = 0;
          p.facing = 1;
          p.onGround = false;
          p.inSlugVehicle = false;
          p.spaceShieldTimer = 1.8;
          p.raidenMain = idx % 2 === 0 ? 'RED' : 'BLUE';
          p.raidenMainLv = 2;
          p.raidenSub = 'H';
          p.raidenSubLv = 1;
          p._spaceFireCd = 0;
          p._subFireCd = 0;
          p.spaceBeamTimer = 0;
          p.spaceUltCd = 0;
          p.grenadeCd = 0;
          p._space13Exploded = false;
          p.energy = 25;
        });
      }
      syncCh13JumpBtnVisibility();
      if (typeof updateHud === 'function') updateHud();
    }

    function buildLevelStage13_4() {
      ensureCh13KeyListener();
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(52);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = []; waterBubbles = []; ceilingBlocks = []; piranhaPlants = [];
      elevators = []; exitPipe = null; secretRoofWarp = null; castleBridge = null; castleAxe = null;
      fireBars = []; lavaJumpers = []; balanceLifts = []; billBlasters = []; bulletBills = [];
      rainbowBridges = []; miniBots = []; springs = []; pipes = []; stairs = [];
      movingPlatforms = []; platforms = []; blocks = []; pits = [];
      checkpoints = []; activeCheckpoint = null; coins = [];

      LEVEL_WIDTH = 12800;
      FLAG_X = 12650;
      CASTLE_X = 12720;
      BOSS_TRIGGER_X = 8000;
      BOSS_ARENA_MIN_X = 0;
      BOSS_ARENA_MAX_X = 12600;
      BOSS_ARENA_CAM_X = 8000;

      const stars = [];
      for (let i = 0; i < 86; i++) {
        stars.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          r: 1.2 + Math.random() * 2.4,
          spd: 95 + Math.random() * 240,
          tw: Math.random() * Math.PI * 2
        });
      }

      contraState = {
        active: true,
        weapon: 'S',
        rapid: true,
        turrets: [], bridges: [], capsules: [], pickups: [],
        securityGates: [], shockFloors: [], alienPods: [],
        boulderSpawners: [], boulders: [],
        wallBoss: null, baseCoreBoss: null, waterfallBoss: null, alienHeartBoss: null,
        snowTank: null, miniUfos: [], ufoBoss: null,
        flameNozzles: [], laserGates: [], flameMechaBoss: null,
        minecarts: [], mechClaws: [], spikeGates: [], hangarGateBoss: null,
        hivePods: [], hiveSpawns: [], acidVents: [], hiveEyes: [], hiveHeartBoss: null,
        wallCleared: false,
        stage12: { active: false },
        stage13: {
          active: true,
          stageCode: '13-4',
          isFinalBridge134: true,
          scrollDist: 0,
          bossTriggerDist: 7800,
          scrollSpeed: 215,
          introTimer: 4.2,
          bombs: 2,
          maxBombs: 3,
          bombFlash: 0,
          stars: stars,
          asteroids: [], drones: [], mines: [], strikers: [], carriers: [], frigates: [], ringOrbs: [],
          pickups: [], playerBullets: [], enemyBullets: [], explosions: [], sparks: [],
          // 🚀 13-4 終極艦橋最高難度複合機關
          gravWells: [],
          polarityUnits: [],
          prismTurrets: [],
          wallLasers: [],
          spawnWellCd: 4.4,
          spawnPolarityCd: 2.3,
          spawnPrismCd: 2.7,
          spawnLaserCd: 3.4,
          spawnQuizPodCd: 5.2,
          bossEngaged: false,
          satBoss: null,
          mechaBoss: null,
          geoBoss: null,
          // ☠️ 13-4 最終大魔王：雙魔合體星際母艦（四階段地獄級死鬥！）
          finalBoss: {
            x: VIEW_W + 300,
            y: VIEW_H * 0.48,
            w: 320,
            h: 320,
            phase: 1, // 1:雙臂雷射+螺旋彈幕(100~75%), 2:黑洞+紅藍極性護盾(75~50%), 3:180°半圓掃蕩+三連雷射(50~25%), 4:45秒自爆狂暴+雙黑洞+360°蓮花(25~0%)
            hoverT: 0,
            spiralAngle: 0,
            shotCd: 1.0,
            laserCd: 3.2,
            laserWarn: 0,
            laserFire: 0,
            laserY1: 190,
            laserY2: 450,
            sweepCd: 3.6,
            sweepWarn: 0,
            sweepFire: 0,
            sweepHalf: 'TOP',
            shieldActive: false,
            genRed:  { x: VIEW_W - 350, y: 185, hp: 220, maxHp: 220, alive: false, flash: 0 },
            genBlue: { x: VIEW_W - 350, y: 495, hp: 220, maxHp: 220, alive: false, flash: 0 },
            blackHole1: { x: VIEW_W * 0.48, y: VIEW_H * 0.46, r: 44, pull: 250, active: false, spin: 0 },
            blackHole2: { x: VIEW_W * 0.30, y: VIEW_H * 0.28, r: 36, pull: 190, active: false, spin: 0 },
            // 🔧 部位破壞系統：上下兩門巨型磁軌砲（雙砲全毀 → 中央核心過載 1.5 倍弱點傷害！）
            cannonTop: { x: VIEW_W + 170, y: VIEW_H * 0.34, hp: 360, maxHp: 360, alive: true, flash: 0 },
            cannonBot: { x: VIEW_W + 170, y: VIEW_H * 0.62, hp: 360, maxHp: 360, alive: true, flash: 0 },
            coreOverload: false,
            selfDestructTimer: 45.0,
            selfDestructMax: 45.0,
            flash: 0,
            dead: false
          },
          // 🌻 P4 狂暴期「向日葵救援編隊」支援戰機陣列
          rescueSquad: [],
          // 🎬 13-4 過關後 4 幕震撼續集動畫（16 秒：獲救發寒假作業 → 雙魔王開裂縫奇襲 → 哭哭被架走 → 第 14 章預告！）
          victoryCs: {
            active: false,
            t: 0,
            duration: 16.0,
            explodeTick: 0,
            act2Triggered: false,
            act3Triggered: false,
            act4Triggered: false,
            ayuX: VIEW_W * 0.64,
            ayuY: VIEW_H * 0.48,
            m1X: VIEW_W + 140,
            m2X: VIEW_W + 220,
            vortexX: VIEW_W - 115,
            vortexY: VIEW_H * 0.46,
            finished: false
          },
          liveComms: {
            channel: 'vip',
            timer: 6.5,
            showTimer: 4.2,
            switchCd: 8.5,
            lineIdx: 0,
            angerTimer: 0,
            text: '思進教頭：「竟然殺進 13-4 終極艦橋了！這是最高難度地獄防線，你們絕對救不出小武老師！」'
          },
          vipTaunts: [
            '思進教頭：「竟然殺進 13-4 終極艦橋了！這是最高難度地獄防線，休想拿到寒假作業！」',
            '俊志主任：「黑洞引力＋紅藍極性護盾＋不可消紫彈全開！向日葵英雄今天別想過關！」',
            '思進教頭：「哈哈哈哈！看你們在雙重雷射裡手忙腳亂的樣子，寒假作業永遠沒收！」',
            '俊志主任：「啟動雙魔合體星際母艦！四階段最高難度火力，讓他們見識終極絕望！」'
          ],
          xiaowuSOS: [
            '小武老師：「嗚嗚...我就被關在終極艦橋最裡面！快撞【❓答題神裝箱】升級滿裝救我！」',
            '小武老師：「大家加油！救出我就能拿到熱騰騰的【📚 寒假作業大禮包】喔～快衝啊！」',
            '小武老師：「小心不可消紫彈跟黑洞吸力！撐過四階段轟爆母艦就能把我救出來啦！」'
          ],
          gameOverTimer: 0,
          gameOverTriggered: false,
          medals: 0,
          combo: 0,
          comboTimer: 0
        }
      };

      enemies = [];
      const bDef = ENEMY_DEFS.w13_4boss || ENEMY_DEFS.w13_3boss;
      bossRef = {
        id: 'boss_13_4',
        typeKey: 'w13_4boss', def: bDef,
        x: VIEW_W + 300, y: VIEW_H * 0.48,
        vx: 0, vy: 0,
        w: 320, h: 320,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: VIEW_H * 0.48,
        isContraWallBoss: true,
        isSpaceBoss134: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);
      if (typeof ensureEnemyRpgStats === 'function') ensureEnemyRpgStats(bossRef);
      bossArenaLocked = false;
      const hpWrap = document.getElementById('bossHpWrap');
      if (hpWrap) hpWrap.style.display = 'none';

      if (Array.isArray(players)) {
        players.forEach((p, idx) => {
          if (!p) return;
          p.x = 165 + idx * 55;
          p.y = 320 + idx * 75;
          p.vx = 0; p.vy = 0;
          p.facing = 1;
          p.onGround = false;
          p.inSlugVehicle = false;
          p.spaceShieldTimer = 2.0;
          p.raidenMain = idx % 2 === 0 ? 'RED' : 'BLUE';
          p.raidenMainLv = 3;
          p.raidenSub = 'H';
          p.raidenSubLv = 1;
          p._spaceFireCd = 0;
          p._subFireCd = 0;
          p.spaceBeamTimer = 0;
          p.spaceUltCd = 0;
          p.grenadeCd = 0;
          p._space13Exploded = false;
          p.energy = 35;
        });
      }
      syncCh13JumpBtnVisibility();
      if (typeof updateHud === 'function') updateHud();
    }



    // 🐉 第 53 關（14-1）：時空裂縫・雲海魔導島（⚔️ 光劍斬擊彈反 × ⏳ 擦彈子彈時間 × 魔導機械巨龍！）
    function buildLevelStage14_1() {
      ensureCh13KeyListener();
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(53);
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();

      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = []; waterBubbles = []; ceilingBlocks = []; piranhaPlants = [];
      elevators = []; exitPipe = null; secretRoofWarp = null; castleBridge = null; castleAxe = null;
      fireBars = []; lavaJumpers = []; balanceLifts = []; billBlasters = []; bulletBills = [];
      rainbowBridges = []; miniBots = []; springs = []; pipes = []; stairs = [];
      movingPlatforms = []; platforms = []; blocks = []; pits = [];
      checkpoints = []; activeCheckpoint = null; coins = [];

      LEVEL_WIDTH = 12800;
      FLAG_X = 12650;
      CASTLE_X = 12720;
      BOSS_TRIGGER_X = 8000;
      BOSS_ARENA_MIN_X = 0;
      BOSS_ARENA_MAX_X = 12600;
      BOSS_ARENA_CAM_X = 8000;

      // 雲海魔導光粒
      const stars = [];
      for (let i = 0; i < 64; i++) {
        stars.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          r: 1.4 + Math.random() * 2.8,
          spd: 60 + Math.random() * 140,
          tw: Math.random() * Math.PI * 2
        });
      }

      contraState = {
        active: true,
        weapon: 'S',
        rapid: true,
        turrets: [], bridges: [], capsules: [], pickups: [],
        securityGates: [], shockFloors: [], alienPods: [],
        boulderSpawners: [], boulders: [],
        wallBoss: null, baseCoreBoss: null, waterfallBoss: null, alienHeartBoss: null,
        snowTank: null, miniUfos: [], ufoBoss: null,
        flameNozzles: [], laserGates: [], flameMechaBoss: null,
        minecarts: [], mechClaws: [], spikeGates: [], hangarGateBoss: null,
        hivePods: [], hiveSpawns: [], acidVents: [], hiveEyes: [], hiveHeartBoss: null,
        wallCleared: false,
        stage12: { active: false },
        stage13: {
          active: true,
          stageCode: '14-1',
          isMagitech141: true,
          scrollDist: 0,
          bossTriggerDist: 7200,
          scrollSpeed: 195,
          introTimer: 3.8,
          bombs: 0,
          maxBombs: 0,
          bombFlash: 0,
          // ⚔️ 14-1 核心新系統：擦彈集氣 × 子彈時間 ＋ 光劍彈反頓幀
          bulletTimeGauge: 0,       // 0 ~ 100
          bulletTimeTimer: 0,       // > 0 時進入 4.5s 子彈時間（敵彈減速 75%）
          bulletTimeMax: 4.5,
          hitStopTimer: 0,          // 完美彈反頓幀 0.08s
          parryCount: 0,            // 累計彈反成功次數
          grazeCount: 0,            // 累計擦彈次數
          swordSlashes: [],         // 畫面上的半月光劍刀光陣列
          stars: stars,
          asteroids: [], drones: [], mines: [], strikers: [], carriers: [], frigates: [], ringOrbs: [],
          pickups: [], playerBullets: [], enemyBullets: [], explosions: [], sparks: [],
          // 🐉 14-1 專屬敵人陣列
          wyverns: [],              // 小型魔導飛龍（吐可彈反火球）
          runePillars: [],          // 浮空符文石柱
          prismTurrets: [],         // 魔導符文砲塔（散彈練擦彈）
          gargoyles: [],            // 符文石像鬼（舉盾，吃彈反火球直接破防秒殺）
          spawnWyvernCd: 1.6,
          spawnPillarCd: 4.2,
          spawnTurretCd: 3.2,
          spawnGargoyleCd: 4.5,
          spawnQuizPodCd: 5.5,
          bossEngaged: false,
          satBoss: null,
          mechaBoss: null,
          geoBoss: null,
          finalBoss: null,
          // 🐲 14-1 關底大魔王：時空裂縫守門龍・魔導機械巨龍
          dragonBoss: {
            x: VIEW_W + 320,
            y: VIEW_H * 0.48,
            w: 320,
            h: 300,
            phase: 1,               // 1:100~65%, 2:65~30%, 3:30~0%
            hoverT: 0,
            animT: 0,
            // 🛡️ 龍鱗魔導護盾（3 層，彈反 3 顆巨型火球震碎 → 8 秒破防暈眩！）
            shieldLayers: 3,
            maxShieldLayers: 3,
            stunTimer: 0,
            // 🔥 巨型可彈反魔導火球蓄力狀態
            fireballCd: 2.4,
            fireballCharge: 0,      // > 0 時張口蓄力（顯示金紅提示圈）
            fireballBurstLeft: 0,   // Phase 2 二連發 / Phase 3 三連發計數
            fireballBurstGap: 0,
            // 羽翼扇形彈幕 & 龍息橫掃雷射
            wingShotCd: 1.8,
            breathCd: 5.2,
            breathWarn: 0,
            breathFire: 0,
            breathY: VIEW_H * 0.5,
            breathDir: 1,
            spiralAngle: 0,
            flash: 0,
            dead: false
          },
          // 🎬 14-1 過關 4 秒彩蛋動畫（巨龍墜落雲海 → 雙魔跳傘逃往 14-2 蒸汽時計塔！）
          victoryCs: {
            active: false,
            t: 0,
            duration: 5.5,
            explodeTick: 0,
            dragonY: VIEW_H * 0.48,
            chuteX: VIEW_W * 0.72,
            chuteY: VIEW_H * 0.32,
            finished: false
          },
          liveComms: {
            channel: 'vip',
            timer: 6.0,
            showTimer: 4.5,
            switchCd: 8.0,
            lineIdx: 0,
            angerTimer: 0,
            text: '思進教頭：「哈哈！歡迎來到異世界雲海魔導島！按 ⚔️ 光劍也別想擋住我的魔導機械龍！」'
          },
          vipTaunts: [
            '思進教頭：「哈哈！歡迎來到異世界雲海魔導島！我的魔導機械龍可不是太空飛船打得穿的！」',
            '俊志主任：「龍鱗魔導護盾啟動！一般子彈根本抓癢，寒假作業我就先收著啦！」',
            '思進教頭：「看招！巨型魔導火球連發！有種就把我的火球砍回來啊！」'
          ],
          xiaowuSOS: [
            '小武老師：「大家！火球飛到面前時按【⚔️ 光劍斬擊】就能完美彈反，還會立刻重置冷卻喔！」',
            '小武老師：「貼著子彈邊緣飛過可以【⚡擦彈】集氣，滿格就會開啟超帥的【⏳ 子彈時間】！」',
            '小武老師：「彈反 3 顆大火球就能震碎巨龍的護盾！快趁暈眩時全力輸出救老師！」'
          ],
          gameOverTimer: 0,
          gameOverTriggered: false,
          medals: 0,
          combo: 0,
          comboTimer: 0
        }
      };

      enemies = [];
      const bDef = ENEMY_DEFS.w14_1boss || ENEMY_DEFS.w13_4boss;
      bossRef = {
        id: 'boss_14_1',
        typeKey: 'w14_1boss', def: bDef,
        x: VIEW_W + 320, y: VIEW_H * 0.48,
        vx: 0, vy: 0,
        w: 320, h: 300,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: VIEW_H * 0.48,
        isContraWallBoss: true,
        isMagitechBoss141: true,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 99, dodgeCooldown: 99, attackCooldown: 99, counterPending: false
      };
      enemies.push(bossRef);
      if (typeof ensureEnemyRpgStats === 'function') ensureEnemyRpgStats(bossRef);
      bossArenaLocked = false;
      const hpWrap = document.getElementById('bossHpWrap');
      if (hpWrap) hpWrap.style.display = 'none';

      if (Array.isArray(players)) {
        players.forEach((p, idx) => {
          if (!p) return;
          p.x = 165 + idx * 55;
          p.y = 320 + idx * 75;
          p.vx = 0; p.vy = 0;
          p.facing = 1;
          p.onGround = false;
          p.inSlugVehicle = false;
          p.spaceShieldTimer = 2.0;
          p.raidenMain = idx % 2 === 0 ? 'RED' : 'BLUE';
          p.raidenMainLv = 3;
          p.raidenSub = 'H';
          p.raidenSubLv = 1;
          p.swordLv = 1;       // ⚔️ 14-1 光劍等級 (1:蒼藍光劍, 2:烈焰大劍, 3:黃金斬艦刀)
          p.swordCd = 0;
          p.swordAnim = 0;
          p.grazeFxTimer = 0;
          p.grenadeCd = 0;
          p._spaceFireCd = 0;
          p._subFireCd = 0;
          p.spaceBeamTimer = 0;
        });
      }
      camX = 0;
      if (typeof syncCh13JumpBtnVisibility === 'function') syncCh13JumpBtnVisibility();
      if (typeof updateHud === 'function') updateHud();
      if (typeof showToast === 'function') {
        showToast('🐉 第 53 關（14-1）雲海魔導島！按 ⚔️ 光劍彈反大火球、貼彈擦彈開啟 ⏳ 子彈時間！', 4800);
      }
    }
