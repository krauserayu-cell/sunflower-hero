/* js/levels_ch1_3.js — 第 1～12 關（World 1-1 ～ 3-4）關卡建置與專屬機關 */
'use strict';

    function buildLevel() {
      if (window._pendingPartyStage && typeof isPartyStage === 'function' && isPartyStage(window._pendingPartyStage)) {
        currentStage = Number(window._pendingPartyStage);
        window._pendingPartyStage = 0;
      }
      if (typeof applyStageWorldBounds === 'function') applyStageWorldBounds(currentStage);
      pickStageLandmarks((typeof isPartyStage === 'function' && isPartyStage(currentStage)) ? 1 : currentStage);
      meleeSlashes = [];
      ceilingBlocks = [];
      piranhaPlants = [];
      elevators = [];
      exitPipe = null;
      secretRoofWarp = null;
      if (typeof isPkArenaStage === 'function' && isPkArenaStage(currentStage)) {
        buildPartyPkArenaLevel();
        return;
      }
      if (typeof isBossPinataStage === 'function' && isBossPinataStage(currentStage)) {
        buildPartyBossPinataLevel();
        return;
      }
      if (typeof isRelayStage === 'function' && isRelayStage(currentStage)) {
        buildPartyRelayLevel();
        return;
      }
      if (typeof isFloorLavaStage === 'function' && isFloorLavaStage(currentStage)) {
        buildPartyFloorLavaLevel();
        return;
      }
      if (typeof isCoinRushStage === 'function' && isCoinRushStage(currentStage)) {
        buildPartyCoinRushLevel();
        return;
      }
      if (typeof isPartyStage === 'function' && isPartyStage(currentStage)) {
        buildPartyParkourLevel();
        return;
      }
      if (currentStage === 2) {
        buildLevelStage2();
        return;
      }
      fireBars = [];
      castleBridge = null;
      castleAxe = null;
      castleEnding = { active: false, phase: 'collapse', timer: 0, textStep: 0 };
      castlePreFireTimer = 0;
      lavaJumpers = [];
      w2_4AxeLocks = 0;
      w2_4SealBlocks = [];
      w2_4FreezeTimer = 0;
      w3_1RevealBlocks = [];
      w3_1ClonePhase = false;
      w3_1CloneTriggers = [];
      w3_2StarBlock = null;
      w3_2StarCooldown = 0;
      w3_2KoopaDropTimer = 0;
      w3_2ChargeTimer = 0;
      w3_2ChargeWindup = 0;
      w3_2Charging = 0;
      w3_2ChargeDir = -1;
      balanceLifts = [];
      w3_3BossScale = null;
      w3_3WeightBlocks = [];
      w3_3TrialActive = false;
      w3_3BossSide = 1;
      w3_3TrialTriggers = [];
      w3_3RedKoopaTimer = 0;
      w3_4FireWallLocks = 0;
      w3_4FrostBlocks = [];
      w3_4FrostTimer = 0;
      w4_1LakituRespawn = 0;
      w4_1LightningBlocks = [];
      w4_1GroundedTimer = 0;
      w4_1BossDropTimer = 0;
      w4_1LightningFx = { timer: 0, x: 0 };
      w4_2WarpPipes = [];
      w4_2JamBlocks = [];
      w4_2WarpTimer = 0;
      w4_2WarnTimer = 0;
      w4_2TargetPipeIdx = 1;
      w4_2ArmorBreakTimer = 0;
      w4_3FanBlocks = [];
      w4_3GoldMushroomTimer = 0;
      w4_3SporeTimer = 0;
      w4_3WindFxTimer = 0;
      w4_4IllusionLocks = 0;
      w4_4RuneBlocks = [];
      w4_4SwapTimer = 0;
      w4_4Maze1Loops = 0;
      w4_4Maze2Loops = 0;
      billBlasters = [];
      bulletBills = [];
      w5_1RadarBlocks = [];
      w5_1ArmorBreakTimer = 0;
      w5_1RadarFxTimer = 0;
      w5_2SlamBlocks = [];
      w5_2SlamTimer = 0;
      w5_2SlamFxTimer = 0;
      w5_2BossHammerCd = 0;
      w5_2BossDeckTimer = 0;
      w5_3SkyBillTimer = 0;
      w5_3BeaconBlocks = [];
      w5_3WindBreakTimer = 0;
      w5_3BeaconFxTimer = 0;
      w5_3BossBillTimer = 0;
      w5_4ClockBlocks = [];
      w5_4ReverseTimer = 0;
      w5_4OverdriveTimer = 0;
      w5_4AxeLocks = 0;
      w5_4ClockHitCd = 0;
      w6_1MirrorBlocks = [];
      w6_1SpotlightTimer = 0;
      w6_1ScanAngle = 0;
      w6_1ScanPenaltyCd = 0;
      w6_1FreezePraiseCd = 0;
      w6_1SpinyTimer = 0;
      w6_1DawnFxTimer = 0;
      w6_2BossPipes = [];
      w6_2ValveBlocks = [];
      w6_2FlushTimer = 0;
      w6_2GeyserFxTimer = 0;
      w6_2PopTimer = 0;
      w6_2WarnTimer = 0;
      w6_2ActivePipeIdx = 2;
      w6_3SkyBillTimer = 0;
      w6_3BossBillTimer = 0;
      w6_3CoilBlocks = [];
      w6_3OverloadTimer = 0;
      w6_3BoltFx = { timer: 0, x: 7930 };
      w6_3SlamTimer = 0;
      w6_3BossAirSlam = false;
      w6_4AnvilBlocks = [];
      w6_4MagnetTimer = 0;
      w6_4AxeLocks = 0;
      w6_4HammerCd = 0;
      w6_4AnvilFx = { timer: 0, x: 7930 };
      w7_1BellBlocks = [];
      w7_1LightState = 'green';
      w7_1LightTimer = 5.0;
      w7_1LightWarn = 0;
      w7_1BreakTimer = 0;
      w7_1BellFxTimer = 0;
      w7_1RedPenaltyCd = 0;
      w7_1RedPraiseCd = 0;
      w7_1HammerCd = 0;
      w7_2SonarBlocks = [];
      w7_2TideDir = -1;
      w7_2TideTimer = 6.0;
      w7_2BubbleCd = 1.8;
      w7_2BreakTimer = 0;
      w7_2SonarFxTimer = 0;
      w7_2MinionCd = 5.5;
      w7_3NetBlocks = [];
      w7_3FishTimer = 0.9;
      w7_3BossFishTimer = 1.6;
      w7_3GoldFishTimer = 2.0;
      w7_3BreakTimer = 0;
      w7_3NetFxTimer = 0;
      w7_3WaveCd = 2.6;
      w7_4CompassBlocks = [];
      w7_4AxeLocks = 0;
      w7_4CompassStep = 0;
      w7_4BreakTimer = 0;
      w7_4CompassFxTimer = 0;
      w7_4GeyserCd = 2.6;
      w7_4Geysers = [];
      w7_4HammerCd = 2.2;
      w7_4Maze1Loops = 0;
      w7_4Maze2Loops = 0;
      w2VineBlock = null;
      w2VineActive = false;
      if (currentStage === 3) {
        buildLevelStage3();
        return;
      }
      if (currentStage === 4) {
        buildLevelStage4();
        return;
      }
      if (currentStage === 5) {
        buildLevelStage2_1();
        return;
      }
      if (currentStage === 6) {
        buildLevelStage2_2();
        return;
      }
      if (currentStage === 7) {
        buildLevelStage2_3();
        return;
      }
      if (currentStage === 8) {
        buildLevelStage2_4();
        return;
      }
      if (currentStage === 9) {
        buildLevelStage3_1();
        return;
      }
      if (currentStage === 10) {
        buildLevelStage3_2();
        return;
      }
      if (currentStage === 11) {
        buildLevelStage3_3();
        return;
      }
      if (currentStage === 12) {
        buildLevelStage3_4();
        return;
      }
      if (currentStage === 13) {
        buildLevelStage4_1();
        return;
      }
      if (currentStage === 14) {
        buildLevelStage4_2();
        return;
      }
      if (currentStage === 15) {
        buildLevelStage4_3();
        return;
      }
      if (currentStage === 16) {
        buildLevelStage4_4();
        return;
      }
      if (currentStage === 17) {
        buildLevelStage5_1();
        return;
      }
      if (currentStage === 18) {
        buildLevelStage5_2();
        return;
      }
      if (currentStage === 19) {
        buildLevelStage5_3();
        return;
      }
      if (currentStage === 20) {
        buildLevelStage5_4();
        return;
      }
      if (currentStage === 21) {
        buildLevelStage6_1();
        return;
      }
      if (currentStage === 22) {
        buildLevelStage6_2();
        return;
      }
      if (currentStage === 23) {
        buildLevelStage6_3();
        return;
      }
      if (currentStage === 24) {
        buildLevelStage6_4();
        return;
      }
      if (currentStage === 25) {
        buildLevelStage7_1();
        return;
      }
      if (currentStage === 26) {
        buildLevelStage7_2();
        return;
      }
      if (currentStage === 27) {
        buildLevelStage7_3();
        return;
      }
      if (currentStage === 28) {
        buildLevelStage7_4();
        return;
      }
      if (currentStage === 29) {
        buildLevelStage8_1();
        return;
      }
      if (currentStage === 30) {
        buildLevelStage8_2();
        return;
      }
      if (currentStage === 31) {
        buildLevelStage8_3();
        return;
      }
      if (currentStage === 32) {
        buildLevelStage8_4();
        return;
      }
      if (currentStage === 33) {
        buildLevelStage9_1();
        return;
      }
      if (currentStage === 34) {
        buildLevelStage9_2();
        return;
      }
      if (currentStage === 35) {
        buildLevelStage9_3();
        return;
      }
      if (currentStage === 36) {
        buildLevelStage9_4();
        return;
      }
      if (currentStage === 37) {
        buildLevelStage10_1();
        return;
      }
      if (currentStage === 38) {
        buildLevelStage10_2();
        return;
      }
      if (currentStage === 39) {
        buildLevelStage10_3();
        return;
      }
      if (currentStage === 40) {
        buildLevelStage10_4();
        return;
      }
      if (currentStage === 41) {
        buildLevelStage11_1();
        return;
      }
      if (currentStage === 42) {
        buildLevelStage11_2();
        return;
      }
      if (currentStage === 43) {
        buildLevelStage11_3();
        return;
      }
      if (currentStage === 44) {
        buildLevelStage11_4();
        return;
      }
      if (currentStage === 45) { buildLevelStage12_1(); return; }
      if (currentStage === 46) { buildLevelStage12_2(); return; }
      if (currentStage === 47) { buildLevelStage12_3(); return; }
      if (currentStage === 48) { buildLevelStage12_4(); return; }
      if (currentStage === 49) { buildLevelStage13_1(); return; }
      if (currentStage === 50 && typeof buildLevelStage13_2 === 'function') { buildLevelStage13_2(); return; }
      if (currentStage === 51 && typeof buildLevelStage13_3 === 'function') { buildLevelStage13_3(); return; }
      if (currentStage === 52 && typeof buildLevelStage13_4 === 'function') { buildLevelStage13_4(); return; }
      if (currentStage === 53 && typeof buildLevelStage14_1 === 'function') { buildLevelStage14_1(); return; }
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      // 1. 操場大洞（5 處）
      pits = [
        { x1: 1480, x2: 1650 },
        { x1: 2980, x2: 3170 },
        { x1: 4520, x2: 4720 },
        { x1: 6040, x2: 6230 },
        { x1: 7160, x2: 7340 }
      ];

      // 2. 綠色水管（第 2 根與第 5 根為隱藏金幣密室入口）
      pipes = [
        { x: 960,  w: 76, h: 86,  secret: false, entered: false },
        { x: 1860, w: 76, h: 112, secret: true,  entered: false },
        { x: 2660, w: 76, h: 96,  secret: false, entered: false },
        { x: 3820, w: 76, h: 122, secret: false, entered: false },
        { x: 5260, w: 76, h: 100, secret: true,  entered: false },
        { x: 6460, w: 76, h: 118, secret: false, entered: false },
        { x: 6940, w: 76, h: 92,  secret: false, entered: false }
      ];

      // 3 & 4. 隨機生成「麥塊草地浮空平台」與「紅棕普通磚塊／問號方塊列」（嚴格禁止重疊且保持安全間距）
      platforms = [];
      blocks = [];
      const occupiedZones = [];
      const MIN_GAP = 140;

      function canPlaceRange(x1, x2, checkPipes = true) {
        if (checkPipes) {
          for (const p of pipes) {
            if (x2 > p.x - 85 && x1 < p.x + p.w + 85) return false;
          }
        }
        for (const z of occupiedZones) {
          if (x2 > z.x1 - MIN_GAP && x1 < z.x2 + MIN_GAP) return false;
        }
        return true;
      }

      function addBlockRow(startX, y, pattern) {
        for (let i = 0; i < pattern.length; i++) {
          const ch = pattern[i];
          if (ch === 'B' || ch === '?') {
            blocks.push({
              x: startX + i * BLOCK_SIZE,
              y,
              w: BLOCK_SIZE,
              h: BLOCK_SIZE,
              type: ch === '?' ? 'qblock' : 'brick',
              used: false,
              broken: false,
              bumpY: 0
            });
          }
        }
        occupiedZones.push({ x1: startX, x2: startX + pattern.length * BLOCK_SIZE });
      }

      function addPlatform(x, y, cols) {
        const w = cols * BLOCK_SIZE;
        platforms.push({ x, y, cols, w, h: BLOCK_SIZE });
        occupiedZones.push({ x1: x, x2: x + w });
      }

      // 開場固定保留第一組新手問號磚塊
      addBlockRow(420, 398, 'B?B');

      // 在關卡主路徑隨機穿插生成麥塊草地平台與普通磚塊列
      const blockPatterns = ['B?B', 'BB?B', 'B?BB', 'B?B?B', 'BB?BB', 'BBB'];
      let cursorX = 720;
      let qRowCount = 1;
      let lastKind = 'block';

      while (cursorX < 7060) {
        const preferPlatform = lastKind === 'block' ? (Math.random() < 0.65) : (Math.random() < 0.35);
        let placed = false;

        for (let attempt = 0; attempt < 8; attempt++) {
          const candX = cursorX + attempt * 55 + Math.floor(Math.random() * 45);
          if (candX > 7020) break;

          if (preferPlatform) {
            const cols = 3 + Math.floor(Math.random() * 3);
            const candW = cols * BLOCK_SIZE;
            const candY = 392 + Math.floor(Math.random() * 34);
            if (canPlaceRange(candX, candX + candW, true)) {
              addPlatform(candX, candY, cols);
              cursorX = candX + candW + MIN_GAP + Math.floor(Math.random() * 90);
              lastKind = 'platform';
              placed = true;
              break;
            }
          } else {
            let pat = blockPatterns[Math.floor(Math.random() * blockPatterns.length)];
            if (qRowCount < 7 && !pat.includes('?')) pat = 'B?B';
            const candW = pat.length * BLOCK_SIZE;
            const candY = 376 + Math.floor(Math.random() * 26);
            const overAnyPit = pits.some((pit) => candX + candW > pit.x1 - 30 && candX < pit.x2 + 30);
            if (!overAnyPit && canPlaceRange(candX, candX + candW, true)) {
              addBlockRow(candX, candY, pat);
              if (pat.includes('?')) qRowCount++;
              cursorX = candX + candW + MIN_GAP + Math.floor(Math.random() * 90);
              lastKind = 'block';
              placed = true;
              break;
            }
          }
        }

        if (!placed) {
          cursorX += 160;
        }
      }

      // 保留大魔王競技場戰術高台
      addPlatform(7860, 432, 4);

      // 5. 終點經典階梯石塊
      stairs = [];
      const stairStartX = 8460;
      for (let step = 0; step < 5; step++) {
        for (let h = 0; h <= step; h++) {
          stairs.push({
            x: stairStartX + step * BLOCK_SIZE,
            y: GROUND_Y - (h + 1) * BLOCK_SIZE,
            w: BLOCK_SIZE,
            h: BLOCK_SIZE
          });
        }
      }

      // 6. 金幣配置
      coins = [];
      function addCoinLine(x0, y, count, dx = 48) {
        for (let i = 0; i < count; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.6 });
        }
      }
      function addCoinArc(cx, peakY, count = 5) {
        for (let i = 0; i < count; i++) {
          const t = (i / (count - 1)) * 2 - 1;
          coins.push({ x: cx + t * 92, y: peakY + t * t * 56, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinLine(260, GROUND_Y - 38, 3);
      for (const pit of pits) {
        addCoinArc((pit.x1 + pit.x2) / 2, 340, 5);
      }
      for (const p of platforms) {
        if (p.x < BOSS_ARENA_X) {
          addCoinLine(p.x + 24, p.y - 44, Math.min(4, p.cols));
        }
      }

      // 7. 小怪、中怪隨機生成與大魔王配置
      enemies = [];
      function spawnEnemy(typeKey, x, y = GROUND_Y) {
        const def = ENEMY_DEFS[typeKey];
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey,
          def,
          x,
          y,
          vx: -def.speed,
          vy: 0,
          w: def.w,
          h: def.h,
          hp: def.hp,
          maxHp: def.hp,
          facing: -1,
          dead: false,
          dying: false,
          koTimer: 0,
          squashTimer: 0,
          hitFlash: 0,
          animTime: Math.random() * 5,
          baseY: y,
          shellState: null, // null | 'idle' | 'carried' | 'sliding'
          shellSpin: 0,
          bossJumpTimer: 2.0,
          dodgeCooldown: 0,
          attackCooldown: 1.8,
          counterPending: false
        };
        enemies.push(e);
        return e;
      }

      const smallPool = ['small1', 'small2', 'small4', 'monster1'];
      const midPool = ['monster2', 'monster3', 'monster4'];

      function isSafeGroundEnemyX(x) {
        for (const pit of pits) {
          if (x > pit.x1 - 50 && x < pit.x2 + 50) return false;
        }
        for (const p of pipes) {
          if (x > p.x - 48 && x < p.x + p.w + 48) return false;
        }
        return true;
      }

      let enemyX = 620;
      while (enemyX < 7060) {
        const midChance = enemyX < 1700 ? 0.12 : 0.34;
        const pool = Math.random() < midChance ? midPool : smallPool;
        const pickedKey = pool[Math.floor(Math.random() * pool.length)];

        if (pickedKey === 'small4') {
          const flyY = 310 + Math.floor(Math.random() * 55);
          spawnEnemy('small4', enemyX, flyY);
        } else {
          let safeX = enemyX;
          let found = false;
          for (let tries = 0; tries < 6; tries++) {
            if (isSafeGroundEnemyX(safeX)) {
              found = true;
              break;
            }
            safeX += 70;
          }
          if (found && safeX < 7080) {
            spawnEnemy(pickedKey, safeX, GROUND_Y);
            enemyX = safeX;
          }
        }
        enemyX += 270 + Math.floor(Math.random() * 170);
      }

      // 終極大魔王：魔鬼教頭
      bossRef = spawnEnemy('bigmonster1', 8160, GROUND_Y);

      // 8. 第二階段新機關：向日葵存檔旗（中段 & 魔王前）
      checkpoints = [
        { x: 4200, y: GROUND_Y, activated: false, label: '中段操場存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '魔王決戰前存檔點' }
      ];
      activeCheckpoint = null;

      // 9. 動態移動平台（橫跨大洞與高空路線）
      movingPlatforms = [
        { baseX: 1500, baseY: 468, x: 1500, y: 468, prevX: 1500, prevY: 468, dx: 0, dy: 0, w: 120, h: 22, axis: 'x', range: 85, speed: 1.55, phase: 0 },
        { baseX: 3015, baseY: 452, x: 3015, y: 452, prevX: 3015, prevY: 452, dx: 0, dy: 0, w: 120, h: 22, axis: 'y', range: 64, speed: 1.75, phase: 1.2 },
        { baseX: 6065, baseY: 460, x: 6065, y: 460, prevX: 6065, prevY: 460, dx: 0, dy: 0, w: 124, h: 22, axis: 'x', range: 92, speed: 1.65, phase: 2.1 }
      ];

      // 10. 操場彈簧跳箱
      springs = [
        { x: 1365, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 2865, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 4405, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 6825, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      // 11. 空中隱藏金幣磚（從下方頂到才現身）
      [1220, 2320, 3560, 5020, 6660].forEach((hx) => {
        blocks.push({
          x: hx, y: 344, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type: 'hiddenCoin', hidden: true, revealed: false, used: false, broken: false, bumpY: 0
        });
      });

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 6B: 第 2 關「東勢國小地下秘道（World 1-2）」關卡建置
       ================================================================ */
    function buildLevelStage2() {
      inUnderwaterSection = false;
      w2_2Corals = [];
      inUndergroundSection = true;

      // 1. 地下深淵大洞（6 處，搭配循環升降電梯與高低石柱）
      pits = [
        { x1: 1420, x2: 1620 },
        { x1: 2480, x2: 2660 },
        { x1: 3240, x2: 3580 }, // 雙循環電梯深淵 1
        { x1: 4580, x2: 4780 },
        { x1: 5720, x2: 6080 }, // 雙循環電梯深淵 2（可搭乘向上電梯跳上天花板捷徑！）
        { x1: 6860, x2: 7020 }
      ];

      // 2. 地下綠色水管（多根帶有上下探頭的食人花，第 3 根為秘密金庫入口）
      pipes = [
        { x: 1120, w: 76, h: 92,  secret: false, entered: false, hasPlant: true },
        { x: 2040, w: 76, h: 118, secret: false, entered: false, hasPlant: true },
        { x: 2860, w: 76, h: 96,  secret: true,  entered: false, hasPlant: false },
        { x: 4040, w: 76, h: 124, secret: false, entered: false, hasPlant: true },
        { x: 5120, w: 76, h: 102, secret: false, entered: false, hasPlant: true },
        { x: 6460, w: 76, h: 116, secret: false, entered: false, hasPlant: true }
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.4,
        rise: 0, // 0 = 躲在水管內, 1 = 完全探出頭
        dead: false
      }));

      // 3. 天花板藍磚牆（貫穿地下洞穴頂部，預留缺口供向上電梯躍上屋頂捷徑）
      ceilingBlocks = [];
      for (let cx = 240; cx < 6980; cx += BLOCK_SIZE) {
        if ((cx >= 1720 && cx <= 1980) || (cx >= 5840 && cx <= 6180)) continue;
        ceilingBlocks.push({ x: cx, y: 84, w: BLOCK_SIZE, h: 42 });
      }
      // 天花板屋頂傳說寶庫入口（致敬 World 1-2 Warp Zone）
      secretRoofWarp = { x: 6780, y: 84, triggered: false };

      // 4. 地下高低石柱平台、磚塊迷宮與問號方塊
      platforms = [];
      blocks = [];
      function addUgPlatform(x, y, cols) {
        platforms.push({ x, y, cols, w: cols * BLOCK_SIZE, h: BLOCK_SIZE, underground: true });
      }
      function addUgBlocks(startX, y, pattern, starIdx = -1) {
        for (let i = 0; i < pattern.length; i++) {
          const ch = pattern[i];
          if (ch === 'B' || ch === '?') {
            blocks.push({
              x: startX + i * BLOCK_SIZE,
              y,
              w: BLOCK_SIZE,
              h: BLOCK_SIZE,
              type: ch === '?' ? 'qblock' : 'brick',
              used: false,
              broken: false,
              bumpY: 0,
              underground: true,
              givesStar: (i === starIdx)
            });
          }
        }
      }

      // 開場地下問號列
      addUgBlocks(440, 398, 'B?B?B');
      // 高低藍石柱台階（World 1-2 經典設計）
      addUgPlatform(760, 488, 2);
      addUgPlatform(900, 420, 2);
      // 夾縫磚塊迷宮＋向日葵無敵星星磚
      addUgBlocks(1680, 426, 'BBBB');
      addUgBlocks(1728, 282, 'B?B', 1); // 頂層問號磚內藏無敵星星！
      addUgPlatform(2220, 440, 4);
      addUgBlocks(3680, 426, 'B?BB?B');
      addUgPlatform(4260, 448, 5);
      addUgBlocks(4860, 412, 'BB?BB');
      addUgPlatform(5420, 440, 4);
      addUgBlocks(6240, 426, 'B?B?B');
      // 屋頂捷徑上的獎勵問號磚
      addUgBlocks(6420, 228, 'B?B');

      // 魔王競技場戰術高台（地表）
      addUgPlatform(7860, 432, 4);

      // 5. 連續上下循環升降電梯（World 1-2 經典機關）
      elevators = [
        // 第一組雙循環電梯
        { x: 3260, y: 200, w: 112, h: 20, vy: 115, minY: 140, maxY: 650, dir: 1 },
        { x: 3430, y: 520, w: 112, h: 20, vy: 115, minY: 140, maxY: 650, dir: -1 },
        // 第二組雙循環電梯（右側向上電梯可直達天花板屋頂捷徑）
        { x: 5740, y: 240, w: 112, h: 20, vy: 120, minY: 135, maxY: 650, dir: 1 },
        { x: 5910, y: 540, w: 112, h: 20, vy: 130, minY: 135, maxY: 650, dir: -1 }
      ];

      // 6. 地下出口橫向水管（走進去鑽出地表決戰巨大魔鬼教頭）
      exitPipe = { x: 7140, y: GROUND_Y - 110, w: 96, h: 110, entered: false };

      // 7. 終點經典階梯石塊（地表）
      stairs = [];
      const stairStartX = 8460;
      for (let step = 0; step < 5; step++) {
        for (let h = 0; h <= step; h++) {
          stairs.push({
            x: stairStartX + step * BLOCK_SIZE,
            y: GROUND_Y - (h + 1) * BLOCK_SIZE,
            w: BLOCK_SIZE,
            h: BLOCK_SIZE
          });
        }
      }

      // 8. 地下金幣與屋頂傳說寶庫金幣
      coins = [];
      function addCoinLine(x0, y, count, dx = 46) {
        for (let i = 0; i < count; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.6 });
        }
      }
      addCoinLine(280, GROUND_Y - 40, 3);
      addCoinLine(775, 442, 2);
      addCoinLine(915, 374, 2);
      addCoinLine(1695, 378, 4);
      addCoinLine(2245, 394, 4);
      addCoinLine(4285, 402, 5);
      addCoinLine(5445, 394, 4);
      // 天花板屋頂傳說寶庫（12 枚高空金幣）
      addCoinLine(6220, 44, 12, 46);

      // 9. 地下巡邏敵人配置
      enemies = [];
      function spawnEnemy2(typeKey, x, y = GROUND_Y) {
        const def = ENEMY_DEFS[typeKey];
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed * 1.08, vy: 0,
          w: def.w, h: def.h, hp: def.hp, maxHp: def.hp,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.8, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false
        };
        enemies.push(e);
        return e;
      }

      const stage2Spawns = [
        ['small1', 640], ['small2', 1320], ['monster2', 1920], ['small4', 2570, 330],
        ['monster3', 3080], ['small2', 3880], ['monster4', 4420], ['small4', 4680, 320],
        ['monster2', 5320], ['small1', 5560], ['monster4', 6380], ['small2', 6680]
      ];
      for (const [k, sx, sy] of stage2Spawns) {
        spawnEnemy2(k, sx, sy || GROUND_Y);
      }

      // 第 2 關終極頭目：巨大化・魔鬼教頭（30 滴血、可放 3 次大招！）
      bossRef = spawnEnemy2('giantboss1', 8160, GROUND_Y);

      // 10. 向日葵存檔旗（地下中段 + 出水管後魔王決戰前）
      checkpoints = [
        { x: 4180, y: GROUND_Y, activated: false, label: '地下秘道中段存檔點' },
        { x: 7420, y: GROUND_Y, activated: false, label: '巨大魔王決戰前存檔點' }
      ];
      activeCheckpoint = null;

      movingPlatforms = [];

      // 11. 彈簧跳箱（地下捷徑＋巨大魔王競技場左右兩側高跳台！）
      springs = [
        { x: 1625, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 5640, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 7500, y: GROUND_Y, w: 54, h: 38, compress: 0 }, // 競技場左側彈簧（方便跳踩巨大教頭）
        { x: 8330, y: GROUND_Y, w: 54, h: 38, compress: 0 }  // 競技場右側彈簧
      ];

      // 12. 空中隱藏金幣磚
      [1260, 2740, 4960, 6580].forEach((hx) => {
        blocks.push({
          x: hx, y: 344, w: BLOCK_SIZE, h: BLOCK_SIZE,
          type: 'hiddenCoin', hidden: true, revealed: false, used: false, broken: false, bumpY: 0, underground: true
        });
      });

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    /* ================================================================
       SECTION 6C: 第 3 關「樹頂高空與 30 血魔王大亂鬥（World 1-3）」
       ================================================================ */
    let midBossQuizQueue = [];
    let bossUltQuizState = { active: false, target: 3, streak: 0 };

    function buildLevelStage3() {
      inUnderwaterSection = false;
      w2_2Corals = [];
      inUndergroundSection = false;
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };

      // 致敬 NES World 1-3 樹頂高空：保留起點紅磚平地（0~560）與終點競技場平地（7420+），中間全程無底藍天深谷
      pits = [
        { x1: 560, x2: 7420 }
      ];

      pipes = [];

      // 還原影片 World 1-3 經典「前後重疊」巨木高台動線（由低到高層疊、單向穿透樹幹）
      platforms = [
        // 段落 1：起點紅磚地躍上第一組前後重疊樹台
        { x: 660,  y: 472, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 960,  y: 440, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 1080, y: 312, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false }, // 疊在後方的高樹台
        { x: 1360, y: 500, cols: 3, w: 3 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 1600, y: 424, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 1920, y: 320, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 2220, y: 468, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },

        // 段落 2：上下往復浮台 ＋ 懸空問號磚 ＋ 右側高樹台（4 枚金幣）
        { x: 2980, y: 332, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 3320, y: 464, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },

        // 段落 3：樹間飛天龜深淵 ＋ 中段存檔高樹 ＋ 雙橫向移動踏板
        { x: 3740, y: 360, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 4060, y: 432, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false }, // 中段存檔樹台

        // 段落 4：高台踢龜殼 ＋ 終點接駁踏板
        { x: 5440, y: 396, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 5820, y: 472, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },
        { x: 6160, y: 344, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: true },
        { x: 6560, y: 448, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true, hasCloud: false },

        // 終點魔王大亂鬥競技場戰術高台（x >= 7420）
        { x: 7660, y: 430, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE, treeTrunk: false, hasCloud: false },
        { x: 8140, y: 430, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE, treeTrunk: false, hasCloud: false }
      ];

      // 經典懸空問號方塊（含影片中上下浮台旁的關鍵道具磚）
      blocks = [
        { x: 1152, y: 184, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2820, y: 304, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 }, // 上下浮台旁懸空問號磚
        { x: 4180, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 6256, y: 212, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 競技場補給問號磚
        { x: 7932, y: 285, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, comeback: true }
      ];

      // 致敬 World 1-3 經典橘色條紋移動踏板（上下往復＋連續雙橫向往復＋終點接駁）
      movingPlatforms = [
        // 段落 2：上下往復浮台（接往懸空問號磚與右側高樹台）
        { baseX: 2560, baseY: 396, x: 2560, y: 396, prevX: 2560, prevY: 396, dx: 0, dy: 0, w: 108, h: 16, axis: 'y', range: 86, speed: 1.45, phase: 0, classic13: true },
        // 段落 3：連續兩座左右往復窄踏板
        { baseX: 4580, baseY: 416, x: 4580, y: 416, prevX: 4580, prevY: 416, dx: 0, dy: 0, w: 108, h: 16, axis: 'x', range: 96, speed: 1.55, phase: 0.4, classic13: true },
        { baseX: 5040, baseY: 376, x: 5040, y: 376, prevX: 5040, prevY: 376, dx: 0, dy: 0, w: 108, h: 16, axis: 'x', range: 96, speed: 1.55, phase: 2.6, classic13: true },
        // 段落 4：終點水平接駁踏板（把玩家送回 x=7420 競技場平地）
        { baseX: 7040, baseY: 468, x: 7040, y: 468, prevX: 7040, prevY: 468, dx: 0, dy: 0, w: 112, h: 16, axis: 'x', range: 110, speed: 1.5, phase: 1.2, classic13: true }
      ];

      springs = [
        { x: 7500, y: GROUND_Y, w: 54, h: 38, compress: 0 },
        { x: 8330, y: GROUND_Y, w: 54, h: 38, compress: 0 }
      ];

      checkpoints = [
        { x: 4140, y: 432, activated: false, label: '第3關樹梢中段存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '30血魔王大亂鬥存檔點' }
      ];
      activeCheckpoint = null;

      // 依影片節奏配置金幣（樹頂排幣＋雙橫向踏板空中雙金幣）
      coins = [];
      function addCoinRow3(x0, y, cnt, dx = 42) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow3(1110, 268, 3);  // 雙層疊樹上層 3 枚金幣
      addCoinRow3(1960, 276, 3);  // 階梯高樹 3 枚金幣
      addCoinRow3(3015, 288, 4);  // 問號磚右側高樹 4 枚金幣
      addCoinRow3(4600, 344, 2);  // 橫向踏板 1 上方雙金幣
      addCoinRow3(5060, 304, 2);  // 橫向踏板 2 上方雙金幣
      addCoinRow3(6200, 300, 4);  // 終段高樹 4 枚金幣

      enemies = [];
      function spawnEnemy3(typeKey, x, y, customHp = null, isArenaBrawl = false, verticalFloat = false) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: verticalFloat ? 0 : -def.speed * (isArenaBrawl ? 1.15 : 1.0),
          vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.7, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false,
          isArenaBrawl,
          verticalFloat
        };
        enemies.push(e);
        return e;
      }

      // 沿途經典敵人配置：樹頂邊緣自動折返的烏龜／蘑菇怪 ＋ 樹幹間上下浮動的紅飛天龜
      spawnEnemy3('small2', 1140, 312);                 // 雙層疊樹上層巡邏烏龜
      spawnEnemy3('small1', 1680, 424);                 // 中段樹台蘑菇怪
      spawnEnemy3('small1', 1750, 424);                 // 雙蘑菇怪
      spawnEnemy3('small2', 2020, 320);                 // 高樹台烏龜
      spawnEnemy3('small4', 3600, 355, null, false, true); // 樹間上下浮動飛天龜 1
      spawnEnemy3('small2', 5540, 396);                 // 寬樹台踢龜殼烏龜
      spawnEnemy3('small4', 6040, 345, null, false, true); // 樹間上下浮動飛天龜 2
      spawnEnemy3('small2', 6660, 448);                 // 終段樹台烏龜

      // 終點保留向日葵英雄特色：3 隻 10 血中怪 ＋ 1 隻 30 血巨大魔鬼教頭大亂鬥！
      spawnEnemy3('monster2', 7720, GROUND_Y, 10, true);
      spawnEnemy3('monster3', 7960, GROUND_Y, 10, true);
      spawnEnemy3('monster4', 8220, GROUND_Y, 10, true);
      bossRef = spawnEnemy3('giantboss1', 8120, GROUND_Y, 30, true);

      // 終點經典階梯石塊（6 階，還原 1-3 終點大階梯）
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
       SECTION 6D: 第 4 關「魔王城堡與熔岩橋最終對決（World 1-4）」
       ================================================================ */
    let fireBars = [];
    let castleBridge = null;
    let castleAxe = null;
    let castleEnding = { active: false, phase: 'collapse', timer: 0, textStep: 0 };
    let castlePreFireTimer = 0;

    function buildLevelStage4() {
      inUnderwaterSection = false;
      w2_2Corals = [];
      inUndergroundSection = false;
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      castlePreFireTimer = 1.6;

      // 致敬 NES World 1-4 城堡熔岩深淵（起點後熔岩、問號火棒台左右雙熔岩、中後段熔岩、最終熔岩吊橋）
      pits = [
        { x1: 680,  x2: 830 },
        { x1: 1260, x2: 1450 },
        { x1: 1580, x2: 1760 },
        { x1: 4460, x2: 4660 },
        { x1: 6260, x2: 6450 },
        { x1: 7520, x2: 8340 } // 最終魔王熔岩吊橋大深淵
      ];

      pipes = [];

      // 城堡天花板灰石磚（還原 1-4 壓迫感廊道與高低落差）
      ceilingBlocks = [];
      for (let cx = 0; cx < 8880; cx += BLOCK_SIZE) {
        let ceilRows = 2; // 預設頂部 2 層灰磚 (y = 0..96)
        if (cx >= 1880 && cx <= 4260) ceilRows = 4; // 旋轉火棒狹窄迴廊
        else if (cx >= 6500 && cx <= 7400) ceilRows = 3; // 魔王房前通道
        for (let r = 0; r < ceilRows; r++) {
          ceilingBlocks.push({ x: cx, y: r * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      // 起點經典下樓梯石塊 + 後段台階
      stairs = [
        // 起點下樓梯（致敬 1-4 開場階梯）
        { x: 60,  y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 204, y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        // 隱藏金幣凹室兩側高台
        { x: 4720, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE * 2, h: BLOCK_SIZE, castleStone: true },
        { x: 5620, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE * 2, h: BLOCK_SIZE, castleStone: true }
      ];

      // 熔岩橋上方的經典 3 格浮空跳台（讓英雄可以跳過魔鬼教頭去斬斷鎖鏈斧頭！）
      platforms = [
        { x: 7830, y: 422, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true }
      ];

      // 經典問號方塊（含 1-4 第一個旋轉火棒上方的關鍵道具磚 ＋ 凹室 3 顆隱藏金幣磚）
      blocks = [
        { x: 1492, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 }, // 第一火棒正上方問號磚
        { x: 3560, y: 396, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 6680, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 凹室 3 顆經典隱藏金幣磚（致敬 1-4 0:48 處）
        { x: 4980, y: 422, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'hiddenCoin', hidden: true, revealed: false, used: false, broken: false, bumpY: 0 },
        { x: 5140, y: 422, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'hiddenCoin', hidden: true, revealed: false, used: false, broken: false, bumpY: 0 },
        { x: 5300, y: 422, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'hiddenCoin', hidden: true, revealed: false, used: false, broken: false, bumpY: 0 },
        // 熔岩橋競技場補給問號磚
        { x: 7902, y: 258, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, comeback: true }
      ];

      // 經典旋轉火棒（Fire Bars）：含石座與順/逆時針旋轉火球鏈
      fireBars = [
        // 1. 熔岩台座上的第一根旋轉火棒（配合上方問號磚）
        { cx: 1516, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 0.4, speed: 1.55, mounted: 'floor' },
        // 2~4. 狹窄石廊天花板倒掛旋轉火棒
        { cx: 2180, cy: 216, count: 6, spacing: 26, angle: 1.2, speed: 1.65, mounted: 'ceiling' },
        { cx: 2560, cy: 216, count: 6, spacing: 26, angle: 3.1, speed: -1.65, mounted: 'ceiling' },
        { cx: 2940, cy: 216, count: 6, spacing: 26, angle: 0.2, speed: 1.75, mounted: 'ceiling' },
        // 5~8. 地板與天花板高低交錯旋轉火棒
        { cx: 3320, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 2.0, speed: -1.65, mounted: 'floor' },
        { cx: 3740, cy: 216, count: 6, spacing: 26, angle: 0.9, speed: 1.7, mounted: 'ceiling' },
        { cx: 4060, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 4.1, speed: 1.75, mounted: 'floor' },
        // 9. 終段預告火球後的最後一道火棒守門
        { cx: 6020, cy: GROUND_Y - 24, count: 6, spacing: 26, angle: 1.5, speed: -1.8, mounted: 'floor' }
      ];

      // 熔岩吊橋與右側金色斬斷斧頭（AXE）
      castleBridge = {
        x: 7520,
        y: GROUND_Y,
        w: 780,
        h: 26,
        segments: 13,
        collapsing: false,
        collapsedCount: 0,
        collapseTimer: 0,
        intact: true
      };

      castleAxe = {
        x: 8308,
        y: GROUND_Y - 58,
        w: 44,
        h: 52,
        triggered: false
      };

      movingPlatforms = [];
      springs = [
        { x: 7540, y: GROUND_Y, w: 50, h: 34, compress: 0 } // 橋頭助跳彈簧（方便跳上浮台或閃避）
      ];

      checkpoints = [
        { x: 4280, y: GROUND_Y, activated: false, label: '城堡火棒迴廊中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '熔岩橋最終對決前存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow4(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow4(960, GROUND_Y - 46, 4);
      addCoinRow4(2320, GROUND_Y - 46, 3);
      addCoinRow4(3860, GROUND_Y - 46, 3);
      addCoinRow4(5800, GROUND_Y - 46, 4);
      addCoinRow4(6960, GROUND_Y - 46, 4);

      enemies = [];
      function spawnEnemy4(typeKey, x, y = GROUND_Y) {
        const def = ENEMY_DEFS[typeKey];
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed,
          vy: 0,
          w: def.w, h: def.h,
          hp: def.hp, maxHp: def.hp,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false
        };
        enemies.push(e);
        return e;
      }

      // 城堡守衛小怪（少量點綴，主角焦點放在火棒與熔岩魔王）
      spawnEnemy4('monster1', 1080, GROUND_Y);
      spawnEnemy4('small2', 5460, GROUND_Y);
      spawnEnemy4('monster4', 6900, GROUND_Y);

      // 最終大魔王：終極・熔岩魔鬼教頭（40 滴血・可硬剛擊倒，或智取斬斷右側斧頭讓他墜入熔岩！）
      bossRef = spawnEnemy4('finalboss1', 8060, GROUND_Y);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    function startCastleAxeEnding(actor = players[0], fromRemote = false) {
      if (castleEnding.active || gameState === 'win') return;
      if (activeQuiz) {
        if (quizResolveTimer) { clearTimeout(quizResolveTimer); quizResolveTimer = null; }
        if (ultQuizCountdown) { clearInterval(ultQuizCountdown); ultQuizCountdown = null; }
        activeQuiz = null;
        quizLocked = false;
        const qm = document.getElementById('quizModal');
        if (qm) qm.style.display = 'none';
      }
      bonusRoom.active = false;
      w2CloudRoom.active = false;
      players.forEach((p) => { if (p) p.quizShield = false; });

      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('axeWin', {
          stage: currentStage,
          score,
          coinCount,
          timeLeft: Math.max(0, Math.round(timeLeft)),
          winnerName: actor ? (actor.displayName || actor.hero.name) : ''
        });
      }

      if (castleAxe) castleAxe.triggered = true;
      if (castleBridge) {
        castleBridge.collapsing = true;
        castleBridge.collapseTimer = 0.08;
      }
      bossArenaLocked = false;
      bossAttacks = [];
      w7_4Geysers = [];
      document.getElementById('bossHpWrap').style.display = 'none';
      castleEnding = { active: true, phase: 'collapse', timer: 0, textStep: 0 };
      gameState = 'castleEnd';
      score += 2500;
      updateHud();

      playSuccessMusic();
      if (currentStage === 36) {
        if (typeof window.preloadW94HelpBgm === 'function') window.preloadW94HelpBgm();
        if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      }
      playSfx('brick');
      shakeTime = 0.7;
      flashAlpha = 0.75;
      if (castleAxe) spawnParticles(castleAxe.x + 20, castleAxe.y + 20, '#fde047', 26, true);
      if (bossRef && !bossRef.dead) {
        const axeCry = (bossRef.def && bossRef.def.sheetKey === 'bigmonster2')
          ? '😱 住手啊！主任還沒巡完堂──！'
          : '😱 住手啊！貧僧還沒改完聯絡簿──！';
        addFloatText(bossRef.x, bossRef.y - bossRef.h - 32, axeCry, '#fde047');
      }
      showToast('🪓 鎖鏈斬斷！熔岩吊橋崩塌！', 3200);
    }

    function updateCastleEnding(dt) {
      if (!castleEnding.active) return;
      if (castleEnding.phase === 'collapse') {
        if (castleBridge && castleBridge.collapsedCount < castleBridge.segments) {
          castleBridge.collapseTimer -= dt;
          if (castleBridge.collapseTimer <= 0) {
            castleBridge.collapseTimer = 0.075;
            const segW = castleBridge.w / castleBridge.segments;
            const segX = castleBridge.x + (castleBridge.segments - 1 - castleBridge.collapsedCount) * segW;
            castleBridge.collapsedCount++;
            spawnParticles(segX + segW / 2, castleBridge.y, '#ef4444', 10, true);
            playSfx('brick');
          }
        } else if (castleBridge) {
          castleBridge.intact = false;
        }

        // 讓大魔王墜落進熔岩深淵
        if (bossRef && !bossRef.dead) {
          bossRef.vy += GRAVITY * 0.9 * dt;
          bossRef.y += bossRef.vy * dt;
          if (bossRef.y > GROUND_Y + 70 && !bossRef._lavaSplashed) {
            bossRef._lavaSplashed = true;
            spawnParticles(bossRef.x, GROUND_Y + 28, '#f97316', 36, true);
            spawnParticles(bossRef.x, GROUND_Y + 28, '#fde047', 20, true);
            playSfx('firework');
          }
          if (bossRef.y > VIEW_H + 120) {
            bossRef.dead = true;
          }
        }

        // 英雄安全站立在橋右側石地等待崩塌結束
        for (const p of players) {
          if (!p.koPlaying) {
            p.inBubble = false;
            p.crouching = false;
            p.crouchLerp = 0;
            if (p.x < 8370) p.x += 260 * dt;
            p.y = Math.min(GROUND_Y, p.y + 420 * dt);
            p.facing = 1;
          }
        }

        const bridgeDone = !castleBridge || castleBridge.collapsedCount >= castleBridge.segments;
        const bossDone = !bossRef || bossRef.dead;
        if (bridgeDone && bossDone) {
          castleEnding.phase = 'walk';
          castleEnding.timer = 0;
        }
      } else if (castleEnding.phase === 'walk') {
        camX += (Math.min(LEVEL_WIDTH - VIEW_W, 8220) - camX) * Math.min(1, dt * 3.5);
        for (const p of players) {
          p.vx = 175;
          p.x += p.vx * dt;
          p.y = GROUND_Y;
          p.runTime += dt * 9.5;
          p.facing = 1;
        }
        const isRescueStage = (currentStage === 12 || currentStage === 16 || currentStage === 20 || currentStage === 24 || currentStage === 28 || currentStage === 32);
        const stopX = currentStage === 36 ? 8620 : (isRescueStage ? 8760 : 8710);
        if (players[0].x >= stopX) {
          for (const p of players) p.vx = 0;
          castleEnding.phase = 'tribute';
          if (currentStage === 36) {
            // 🎬 第 36 關（9-4）華麗過場：同步播放 mp3/9-4help.mp3 ＋ 1×4 揮手／哭哭精靈圖 5 幕演出！
            castleEnding.timer = 16.5;
            castleEnding.ayuElapsed = 0;
            castleEnding.ayuX = 8940;
            castleEnding.ayuY = GROUND_Y;
            castleEnding.m1X = 9580;
            castleEnding.m2X = 9740;
            castleEnding.m1Facing = -1;
            castleEnding.m2Facing = -1;
            castleEnding.vortexX = 9460;
            castleEnding.act2Done = false;
            castleEnding.act3Done = false;
            castleEnding.act4Done = false;
            castleEnding.act5Done = false;
            castleEnding.vortexBoomDone = false;
            if (typeof stopSuccessMusic === 'function') stopSuccessMusic();
            if (typeof pauseBgm === 'function') pauseBgm();
            if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
            if (typeof window.playW94HelpBgm === 'function') {
              window.playW94HelpBgm();
            } else {
              playSfx('win');
            }
          } else {
            castleEnding.timer = isRescueStage ? 4.8 : 3.6;
            playSfx('win');
          }
        }
      } else if (castleEnding.phase === 'tribute') {
        castleEnding.timer -= dt;
        if (currentStage === 36) {
          castleEnding.ayuElapsed = (castleEnding.ayuElapsed || 0) + dt;
          const t = castleEnding.ayuElapsed;
          camX += (Math.min(LEVEL_WIDTH - VIEW_W, 8340) - camX) * Math.min(1, dt * 3.2);

          if (t < 3.4) {
            // 第 1 幕：溫馨重逢，修仙金光靈塵飄升
            if (Math.random() < 0.28) {
              spawnParticles(
                castleEnding.ayuX + (Math.random() - 0.5) * 120,
                GROUND_Y - 24 - Math.random() * 145,
                Math.random() < 0.65 ? '#fde047' : '#fef9c3',
                3,
                true
              );
            }
          } else if (t < 5.2) {
            // 第 2 幕：正當小武老師走向主角準備返校，城堡突然劇烈震動閃紅光！
            if (t < 4.1) {
              castleEnding.ayuX = Math.max(8870, castleEnding.ayuX - 95 * dt);
            }
            if (t >= 4.0 && !castleEnding.act2Done) {
              castleEnding.act2Done = true;
              shakeTime = 0.78;
              flashAlpha = 0.45;
              playSfx('bossWarn');
              for (const p of players) { if (p) p.facing = 1; }
            }
            if (t >= 4.05 && Math.random() < 0.30) {
              shakeTime = Math.max(shakeTime, 0.22);
              spawnParticles(camX + 160 + Math.random() * 960, 32, '#cbd5e1', 3, true);
            }
          } else if (t < 8.8) {
            // 第 3 幕：雙大魔王狂奔衝入包夾小武老師（思進在左 8720、俊志在右 9030）！
            if (!castleEnding.act3Done) {
              castleEnding.act3Done = true;
              shakeTime = 0.58;
              flashAlpha = 0.38;
              playSfx('bossWarn');
              shockwaves.push({ x: 8900, y: GROUND_Y - 40, r: 24, maxR: 300, alpha: 0.92, color: '#ef4444' });
              spawnParticles(8750, GROUND_Y - 88, '#ef4444', 20, true);
              spawnParticles(9040, GROUND_Y - 88, '#a855f7', 20, true);
            }
            castleEnding.m1X = Math.max(8720, castleEnding.m1X - 660 * dt);
            castleEnding.m2X = Math.max(9030, castleEnding.m2X - 580 * dt);
            // 思進衝過小武老師後轉身朝右包夾，形成標準一左一右包夾陣型
            castleEnding.m1Facing = (castleEnding.m1X <= 8745) ? 1 : -1;
            castleEnding.m2Facing = -1;
            // 雙魔王氣場把主角群震退一小步
            if (castleEnding.m1X < 8980) {
              for (const p of players) {
                if (p && p.x > 8510) {
                  p.x = Math.max(8510, p.x - 165 * dt);
                  if (Math.random() < 0.25) spawnParticles(p.x - 14, GROUND_Y - 8, '#e2e8f0', 1, false);
                }
              }
            }
          } else if (t < 12.6) {
            // 第 4 幕：一左一右架起哭哭小武老師，大笑衝進右側紫黑傳送渦流消失！
            if (!castleEnding.act4Done) {
              castleEnding.act4Done = true;
              shakeTime = 0.48;
              flashAlpha = 0.50;
              playSfx('fireball');
              shockwaves.push({ x: castleEnding.ayuX, y: GROUND_Y - 88, r: 24, maxR: 260, alpha: 0.95, color: '#c084fc' });
              spawnParticles(castleEnding.ayuX, GROUND_Y - 90, '#c084fc', 30, true);
            }
            castleEnding.m1Facing = 1;
            castleEnding.m2Facing = 1;
            if (t < 11.2) {
              const runSpd = 212;
              castleEnding.m1X += runSpd * dt;
              castleEnding.ayuX = castleEnding.m1X + 148;
              castleEnding.ayuY = GROUND_Y - 38 - Math.abs(Math.sin(t * 14)) * 12;
              castleEnding.m2X = castleEnding.m1X + 296;
            } else {
              // 🌀 平滑螺旋吸入右側紫黑傳送渦流中心 (9460, GROUND_Y - 105)
              const k = Math.min(1, dt * 5.2);
              castleEnding.m1X += (castleEnding.vortexX - castleEnding.m1X) * k;
              castleEnding.ayuX += (castleEnding.vortexX - castleEnding.ayuX) * k;
              castleEnding.m2X += (castleEnding.vortexX - castleEnding.m2X) * k;
              castleEnding.ayuY += ((GROUND_Y - 92) - castleEnding.ayuY) * k;
            }
            // 主角群著急往前追趕
            for (const p of players) {
              if (p && p.x < 8790) {
                p.x += 130 * dt;
                p.runTime += dt * 11;
                p.facing = 1;
              }
            }
            if (t >= 11.75 && !castleEnding.vortexBoomDone) {
              castleEnding.vortexBoomDone = true;
              flashAlpha = 0.56;
              shakeTime = 0.36;
              shockwaves.push({ x: castleEnding.vortexX, y: GROUND_Y - 105, r: 20, maxR: 290, alpha: 0.96, color: '#e879f9' });
              spawnParticles(castleEnding.vortexX, GROUND_Y - 105, '#e879f9', 38, true);
              spawnParticles(castleEnding.vortexX, GROUND_Y - 105, '#38bdf8', 20, true);
            }
          } else {
            // 第 5 幕：冬夜新篇章震撼預告《為了寒假作業，拯救小武老師大作戰！》
            if (!castleEnding.act5Done) {
              castleEnding.act5Done = true;
              playSfx('ult');
              flashAlpha = 0.54;
              shakeTime = 0.34;
              spawnParticles(8980, 260, '#38bdf8', 36, true);
              spawnParticles(8980, 260, '#fde047', 28, true);
            }
          }

          if (castleEnding.timer <= 0) {
            if (typeof window.stopW94HelpBgm === 'function') window.stopW94HelpBgm();
            const heroNames = players.map((p) => p.hero.name).join(' 與 ');
            showEndModal(true, `${heroNames} 突破 9-4 暗黑熔岩要塞、冰封擊敗俊志主任並順利找到小武老師！沒想到魔鬼教頭「思進老師」與「俊志主任」聯手突襲再度抓走小武老師！新篇章【❄️ 為了寒假作業，拯救小武老師大作戰！】即將展開！`);
          }
          return;
        }

        const isRescueStage = (currentStage === 12 || currentStage === 16 || currentStage === 20 || currentStage === 24 || currentStage === 28 || currentStage === 32);
        castleEnding.textStep = isRescueStage
          ? (castleEnding.timer < 3.0 ? 2 : 1)
          : (castleEnding.timer < 2.2 ? 2 : 1);
        if (Math.random() < 0.08) {
          const pCol = currentStage === 28 ? '#38bdf8' : (currentStage === 24 ? '#38bdf8' : (currentStage === 20 ? '#f472b6' : (currentStage === 16 ? '#c084fc' : (currentStage === 12 ? '#f472b6' : '#fde047'))));
          spawnParticles(8520 + Math.random() * 480, 160 + Math.random() * 140, pCol, 12, true);
        }
        if (castleEnding.timer <= 0) {
          const heroNames = players.map((p) => p.hero.name).join(' 與 ');
          showEndModal(true, currentStage === 32 ? `${heroNames} 突破 8-4 無限水管迷宮與水下火棒深海城堡，在水火雙重奏最終戰解封 3 顆星光水晶並斬斷熔岩吊橋，擊敗 8-4 終極元素魔王・俊志主任，成功解救並解鎖第 14 位英雄【🧹 萁（魔法少女）】！` : (currentStage === 28 ? `${heroNames} 破解 7-4 雙重三層無限迷宮、依【下→中→上】啟動迷宮羅盤斬斷熔岩吊橋，擊敗 7-4 迷宮大魔導・俊志主任，並在城堡深處成功解救了田徑飛毛腿－宸！` : (currentStage === 24 ? `${heroNames} 啟動磁力鐵砧反彈滿天鐵鎚、熔斷鎖鏈斬斷熔岩吊橋，擊敗 6-4 烈焰鐵鎚・俊志主任，並在城堡深處成功解救了排球王牌－翊！` : (currentStage === 20 ? `${heroNames} 逆轉 12 連超長烈焰時鐘、斬斷熔岩吊橋，擊敗 5-4 烈焰鐘擺大帝魔鬼教頭，並在城堡深處成功解救了城堡公主－卉！` : (currentStage === 16 ? `${heroNames} 識破 4-4 無限迴廊與假斧頭幻影，擊敗迷宮幻術師魔鬼教頭，並在城堡深處成功解救了蘑菇女孩－芳！` : (currentStage === 12 ? `${heroNames} 擊敗 3-4 烈焰大帝魔鬼教頭，在城堡深處成功解救了蘑菇女孩，完成全 12 關大制霸！` : (currentStage === 8 ? `${heroNames} 解除 3 道魔法封印並斬斷烈焰吊橋，擊敗 2-4 烈焰暴君魔鬼教頭！` : `${heroNames} 斬斷熔岩吊橋鎖鏈，徹底擊敗終極・熔岩魔鬼教頭！`)))))));
        }
      }
    }

    /* ================================================================
       SECTION 6E: 第 5 關「經典 World 2-1（魔豆藤蔓雲端天堂＋大彈簧飛躍＋魔鬼教頭最終對決）」
       ================================================================ */
    let w2CastleDecor = null;
    let w2VineBlock = null;
    let w2VineActive = false;
    let w2VineTopY = 384;
    let w2CloudRoom = { active: false, timer: 0, coins: [], cloudX: 110, cloudY: 470, cloudW: 156, returnX: 5840, returnY: 220 };
    let w2BossFinalPhase = false;
    let w2BossSummonTimer = 0;

    function buildLevelStage2_1() {
      inUnderwaterSection = false;
      w2_2Corals = [];
      inUndergroundSection = false;
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w2VineActive = false;
      w2VineTopY = 384;
      w2CloudRoom = { active: false, timer: 0, coins: [], cloudX: 110, cloudY: 470, cloudW: 156, returnX: 5840, returnY: 220 };
      w2BossFinalPhase = false;
      w2BossSummonTimer = 5.5;

      // 1. 起點經典紅磚小城堡
      w2CastleDecor = { x: 20, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 2-1 經典深淵（中段飛天龜小深淵 ＋ 後段「2-1 招牌紅白大彈簧」超寬深淵！）
      pits = [
        { x1: 5040, x2: 5260 }, // 飛天龜深淵
        { x1: 6350, x2: 6760 }  // 2-1 經典大彈簧超寬深淵（踩大彈簧一飛沖天越過！）
      ];

      // 3. 2-1 經典連環高低綠水管（4 根食人花水管 ＋ 第 3 根為地下藍磚秘密金庫）
      pipes = [
        { x: 1920, w: 76, h: 92,  secret: false, entered: false, hasPlant: true },
        { x: 2360, w: 76, h: 126, secret: false, entered: false, hasPlant: true },
        { x: 2820, w: 76, h: 108, secret: true,  entered: false, hasPlant: false }, // 2-1 地下金幣密室入口
        { x: 3260, w: 76, h: 136, secret: false, entered: false, hasPlant: true },
        { x: 4740, w: 76, h: 96,  secret: false, entered: false, hasPlant: true }
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.45,
        rise: 0,
        dead: false
      }));

      // 4. 2-1 經典雙層紅磚高空平台與大彈簧落腳高台
      platforms = [
        // 場景一：5 連問號磚上方的高空紅磚道
        { x: 960,  y: 254, cols: 6, w: 6 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 場景三：魔豆藤蔓附近的雙層紅磚走道
        { x: 3560, y: 428, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 4160, y: 396, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 場景四：飛天龜深淵後段雙層紅磚橋
        { x: 5420, y: 424, cols: 6, w: 6 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 5516, y: 284, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 場景四：大彈簧飛躍超寬深淵後的高空落腳紅磚台
        { x: 6780, y: 364, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 場景五：魔鬼教頭最終對決競技場左右高台
        { x: 7640, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8160, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 5. 2-1 經典高磚牆與階梯（開場石階 ＋ 中段高磚柱 ＋ 大彈簧後6格巨牆 ＋ 終點8階高塔階梯）
      stairs = [];
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 560 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let h = 0; h < 4; h++) {
        stairs.push({ x: 1680, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        stairs.push({ x: 1728, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let h = 0; h < 6; h++) {
        stairs.push({ x: 6760, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8440 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 2-1 經典方塊列（招牌 5 連問號磚「?????」＋ 魔豆藤蔓方塊「🌱」）
      w2VineBlock = {
        x: 3964, y: 384, w: BLOCK_SIZE, h: BLOCK_SIZE,
        type: 'qblock', vineTrigger: true, used: false, broken: false, bumpY: 0
      };

      blocks = [
        // 場景一：經典 5 連問號方塊（? ? ? ? ?）＋ 兩側紅磚
        { x: 960,  y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1008, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1056, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1104, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1152, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1200, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1248, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 場景二：水管陣間的無敵星星問號磚
        { x: 2590, y: 372, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        // 場景三：2-1 招牌魔豆藤蔓磚（左右包紅磚，頂到就長出藤蔓直衝雲端天堂！）
        { x: 3916, y: 384, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        w2VineBlock,
        { x: 4012, y: 384, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 場景四：大彈簧前補給問號磚
        { x: 5980, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 6028, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 6076, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 場景五：魔王最終對決競技場中央補給問號磚
        { x: 7932, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, comeback: true }
      ];

      movingPlatforms = [
        { baseX: 5090, baseY: 454, x: 5090, y: 454, prevX: 5090, prevY: 454, dx: 0, dy: 0, w: 112, h: 18, axis: 'x', range: 58, speed: 1.5, phase: 0, classic13: true }
      ];

      // 7. 2-1 經典名場面：超寬深淵前的「紅白超級大彈簧（Springboard）」＋ 競技場助跳彈簧
      springs = [
        { x: 6260, y: GROUND_Y, w: 58, h: 46, compress: 0, boostVy: -1120, isW2Spring: true, label: '🦘 2-1 大彈簧飛躍！' },
        { x: 7520, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4560, y: GROUND_Y, activated: false, label: '2-1 魔豆高台中段存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '魔鬼教頭最終對決存檔點' }
      ];
      activeCheckpoint = null;

      // 8. 金幣引導動線（高空紅磚道金幣 ＋ 大彈簧飛躍拋物線彩虹金幣弧線！）
      coins = [];
      function addCoinRow21(x0, y, cnt, dx = 46) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      function addCoinArc21(cx, peakY, count = 7, span = 150, drop = 110) {
        for (let i = 0; i < count; i++) {
          const t = (i / (count - 1)) * 2 - 1;
          coins.push({ x: cx + t * span, y: peakY + t * t * drop, r: 16, collected: false, bob: i * 0.4 });
        }
      }
      addCoinRow21(1000, 206, 5);
      addCoinRow21(3590, 380, 4);
      addCoinRow21(5540, 236, 4);
      addCoinArc21(6550, 178, 7, 195, 130);

      enemies = [];
      function spawnEnemy21(typeKey, x, y = GROUND_Y, customHp = null, verticalFloat = false) {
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
          bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.45, counterPending: false,
          verticalFloat
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy21('small1', 900);
      spawnEnemy21('small1', 1120);
      spawnEnemy21('small2', 1480);
      spawnEnemy21('small4', 2140, 330);
      spawnEnemy21('monster2', 3060);
      spawnEnemy21('small2', 3680, 428);
      spawnEnemy21('small4', 4940, 330, null, true);
      spawnEnemy21('small4', 5340, 310, null, true);
      spawnEnemy21('monster3', 5620, 424);
      spawnEnemy21('small2', 6120);
      spawnEnemy21('small1', 7140);

      // 2-1 最終頭目：24 血教鞭魔神
      bossRef = spawnEnemy21('w2boss1', 8140, GROUND_Y, 24);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }

    function enterW2CloudRoom() {
      w2CloudRoom.active = true;
      w2CloudRoom.timer = 15.0;
      w2CloudRoom.cloudX = 110;
      w2CloudRoom.cloudY = 470;
      w2CloudRoom.cloudW = 156;
      w2CloudRoom.returnX = currentStage === 22 ? 6420 : (currentStage === 9 ? 6680 : 5840);
      w2CloudRoom.returnY = 180;
      w2CloudRoom.coins = [];

      for (let i = 0; i < 14; i++) {
        const cx = 240 + i * 68;
        const arc = Math.sin((i / 13) * Math.PI) * 75;
        w2CloudRoom.coins.push({ x: cx, y: 375 - arc, r: 16, collected: false, bob: i * 0.4 });
        w2CloudRoom.coins.push({ x: cx, y: 295 - arc, r: 16, collected: false, bob: i * 0.4 + 1.2 });
      }

      players.forEach((p, idx) => {
        if (!p.koPlaying) {
          p.inBubble = false;
          p.crouching = false;
          p.crouchLerp = 0;
          p.x = 165 + idx * 44;
          p.y = w2CloudRoom.cloudY;
          p.vx = 0;
          p.vy = 0;
          p.onGround = true;
          p.jumpsLeft = p.maxJumps;
        }
      });
      playSfx('powerup');
      flashAlpha = 0.65;
      showToast('☁️ 登上 2-1「天空雲端金幣天堂」！乘著移動雲朵收滿金幣直達後段！', 3400);
    }

    function exitW2CloudRoom() {
      w2CloudRoom.active = false;
      players.forEach((p, idx) => {
        if (!p.koPlaying) {
          p.x = w2CloudRoom.returnX + idx * 42;
          p.y = w2CloudRoom.returnY;
          p.vx = 0;
          p.vy = 0;
          p.invulnTimer = 2.6;
          p.jumpsLeft = p.maxJumps;
        }
      });
      camX = Math.max(0, w2CloudRoom.returnX - VIEW_W * 0.35);
      playSfx('pipe');
      flashAlpha = 0.55;
      showToast('🌤️ 從雲端空降 2-1 後段！前方就是 2-1 經典紅白大彈簧！', 3000);
    }

    function updateW2CloudRoom(dt) {
      w2CloudRoom.timer -= dt;
      const cloudSpd = 128;
      const dxCloud = cloudSpd * dt;
      w2CloudRoom.cloudX += dxCloud;

      if (w2CloudRoom.timer <= 0 || w2CloudRoom.cloudX > VIEW_W - 80) {
        exitW2CloudRoom();
        return;
      }

      for (const p of getAlivePlayers()) {
        if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
        const pk = playerKeys[p.slot];
        const pj = joyInputs[p.slot];
        const moveAxis = (pk.right ? 1 : 0) - (pk.left ? 1 : 0) + (Math.abs(pj.x) > 0.15 ? pj.x : 0);
        const clampedMove = Math.max(-1, Math.min(1, moveAxis));
        p.vx = clampedMove * 330;
        if (Math.abs(clampedMove) > 0.1) {
          p.facing = clampedMove > 0 ? 1 : -1;
          p.runTime += dt * 10;
        }

        const dims = getPlayerDims(p);
        const prevY = p.y;
        p.x = Math.max(46, Math.min(VIEW_W - 46, p.x + p.vx * dt));
        p.vy += GRAVITY * dt;
        if (p.hero.key === 'hero1' && !p.onGround && p.vy > 150 && p.isHoldingJump) p.vy = Math.min(p.vy, 175);
        p.y += p.vy * dt;
        p.onGround = false;

        if (p.vy >= 0 && p.x + dims.w * 0.4 > w2CloudRoom.cloudX && p.x - dims.w * 0.4 < w2CloudRoom.cloudX + w2CloudRoom.cloudW) {
          if (prevY <= w2CloudRoom.cloudY + 18 && p.y >= w2CloudRoom.cloudY - 4) {
            p.y = w2CloudRoom.cloudY;
            p.x = Math.min(VIEW_W - 46, p.x + dxCloud);
            p.vy = 0;
            p.onGround = true;
          }
        }
        if (p.y > VIEW_H + 20) {
          exitW2CloudRoom();
          return;
        }

        if (p.onGround) {
          p.jumpsLeft = p.maxJumps;
          p.coyoteTimer = 0.11;
          if (p.jumpBufferTimer > 0) doJump(p);
        }

        for (const c of w2CloudRoom.coins) {
          if (c.collected) continue;
          if (Math.hypot(p.x - c.x, (p.y - dims.h * 0.5) - c.y) < dims.w * 0.55 + c.r) {
            c.collected = true;
            coinCount++;
            score += 70;
            p.energy = Math.min(100, p.energy + (p.hero.key === 'hero3' ? 2.2 : 1.5));
            playSfx('coin');
            spawnParticles(c.x, c.y, '#facc15', 8);
            updateHud();
          }
        }
      }
    }

    function drawW2CloudRoom(nowSec) {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      if (currentStage === 9 || currentStage === 22) {
        grad.addColorStop(0, '#020617');
        grad.addColorStop(0.6, '#0f172a');
        grad.addColorStop(1, '#1e1b4b');
      } else {
        grad.addColorStop(0, '#3b82f6');
        grad.addColorStop(0.6, '#60a5fa');
        grad.addColorStop(1, '#bae6fd');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      if (currentStage === 9 || currentStage === 22) {
        ctx.fillStyle = '#fef08a';
        for (let s = 0; s < 36; s++) {
          const sx = (s * 137) % VIEW_W;
          const sy = (s * 73) % (VIEW_H - 180);
          const sr = (s % 3 === 0) ? 2.5 : 1.5;
          ctx.globalAlpha = 0.4 + 0.5 * Math.sin(nowSec * 3 + s);
          ctx.fillRect(sx, sy, sr, sr);
        }
        ctx.globalAlpha = 1;
      }

      for (let i = 0; i < 6; i++) {
        const bx = ((i * 250 - nowSec * 36) % (VIEW_W + 240) + (VIEW_W + 240)) % (VIEW_W + 240) - 100;
        const by = 130 + (i % 3) * 140;
        if (!drawSkyCloudSprite(bx + 28, by, i, nowSec, 82, 0.85)) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath();
          ctx.arc(bx, by, 28, 0, Math.PI * 2);
          ctx.arc(bx + 28, by - 12, 34, 0, Math.PI * 2);
          ctx.arc(bx + 58, by, 28, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(VIEW_W / 2 - 260, 84, 520, 46, 999);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`☁️ 2-1 天空雲端金幣天堂｜乘雲飛行中 (${Math.max(0, Math.ceil(w2CloudRoom.timer))}s)`, VIEW_W / 2, 115);
      ctx.restore();

      ctx.save();
      const clx = w2CloudRoom.cloudX;
      const cly = w2CloudRoom.cloudY;
      const clw = w2CloudRoom.cloudW;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(clx, cly, clw, 28, 14);
      ctx.fill(); ctx.stroke();
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(clx + 22 + k * 37, cly + 4, 20, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#0284c7';
      ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('☁️ 雲朵快車 ➡', clx + clw / 2, cly + 20);
      ctx.restore();

      for (const c of w2CloudRoom.coins) {
        if (c.collected) continue;
        const sy = c.y + Math.sin(nowSec * 5 + c.bob) * 5;
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(c.x, sy, c.r, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(c.x, sy, c.r * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const savedCam = camX;
      camX = 0;
      drawPlayer(nowSec);
      drawProjectilesAndFx(nowSec);
      camX = savedCam;
    }

    /* ================================================================
       SECTION 6F: 第 6 關「經典 World 2-2（深海珊瑚游泳關＋白魷魚＆泡泡魚＋深海魔鬼教頭決戰）」
       ================================================================ */
    function buildLevelStage2_2() {
      inUndergroundSection = false;
      inUnderwaterSection = true;
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w2_2BossSummonTimer = 5.5;

      // 1. 經典 2-2 深海漩渦深淵（4 處，上方有吸力氣流與誘人金幣！）
      pits = [
        { x1: 1840, x2: 2080, whirlpool: true },
        { x1: 3120, x2: 3340, whirlpool: true },
        { x1: 4520, x2: 4780, whirlpool: true },
        { x1: 5820, x2: 6060, whirlpool: true }
      ];

      // 2. 地表出口裝飾水管（浮出水面時呈現經典 2-2 出水畫面）
      pipes = [
        { x: 7360, w: 76, h: 86, secret: false, entered: false, surfaceOnly: true }
      ];
      piranhaPlants = [];

      // 3. 深海珊瑚浮空平台 ＋ 地表魔王競技場戰術高台
      platforms = [
        { x: 640,  y: 448, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 1360, y: 400, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 2440, y: 310, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 2740, y: 432, cols: 4, w: 4 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 3680, y: 450, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 5180, y: 444, cols: 3, w: 3 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 6460, y: 318, cols: 4, w: 4 * BLOCK_SIZE, h: 32, coralDeck: true },
        { x: 6620, y: 446, cols: 4, w: 4 * BLOCK_SIZE, h: 32, coralDeck: true },
        // 地表魔鬼教頭決戰場左右紅磚高台
        { x: 7640, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8160, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 4. 深海天花板珊瑚垂岩（營造經典 2-2 窄道潛水通道）
      ceilingBlocks = [];
      function addCoralCeiling(startX, cols, rows = 2) {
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
      addCoralCeiling(2240, 3, 2);
      addCoralCeiling(4320, 4, 2);
      addCoralCeiling(4960, 5, 2);
      addCoralCeiling(6940, 5, 3);

      // 5. 深海高珊瑚牆（包圍漩渦深淵）＋ 終點經典 8 階高塔階梯
      stairs = [];
      function addCoralPillar(x, heightBlocks) {
        for (let h = 0; h < heightBlocks; h++) {
          stairs.push({
            x, y: GROUND_Y - (h + 1) * BLOCK_SIZE,
            w: BLOCK_SIZE, h: BLOCK_SIZE, coralStone: true
          });
        }
      }
      addCoralPillar(1744, 2);
      addCoralPillar(1792, 4);
      addCoralPillar(2080, 4);
      addCoralPillar(2128, 2);
      addCoralPillar(3072, 3);
      addCoralPillar(3340, 3);
      addCoralPillar(4472, 3);
      addCoralPillar(4780, 3);
      addCoralPillar(5772, 5);
      addCoralPillar(6060, 5);
      addCoralPillar(6984, 1);
      addCoralPillar(7032, 2);

      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8440 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 深海問號方塊（答題補火焰花／向日葵／護盾）＋ 競技場補給磚
      blocks = [
        { x: 1080, y: 380, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2540, y: 420, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 3920, y: 340, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 5440, y: 350, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 7932, y: 276, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, comeback: true }
      ];

      // 7. 深海出口橫向水管（游進去立即浮出地面決戰魔鬼教頭！）
      exitPipe = { x: 7080, y: GROUND_Y - 148, w: 96, h: 96, entered: false, underwaterExit: true };

      // 8. 粉紅分支珊瑚裝飾
      w2_2Corals = [
        { x: 380,  y: GROUND_Y, h: 120 },
        { x: 960,  y: GROUND_Y, h: 150 },
        { x: 1410, y: 400,      h: 82 },
        { x: 1600, y: GROUND_Y, h: 135 },
        { x: 2490, y: 310,      h: 78 },
        { x: 2940, y: GROUND_Y, h: 140 },
        { x: 3730, y: 450,      h: 96 },
        { x: 4280, y: GROUND_Y, h: 130 },
        { x: 5230, y: 444,      h: 86 },
        { x: 5580, y: GROUND_Y, h: 125 },
        { x: 6510, y: 318,      h: 80 }
      ];

      waterBubbles = [];
      for (let i = 0; i < 24; i++) {
        waterBubbles.push({
          x: Math.random() * VIEW_W,
          y: 120 + Math.random() * (GROUND_Y - 140),
          r: 3 + Math.random() * 5,
          vy: 26 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2
        });
      }

      movingPlatforms = [];
      springs = [
        { x: 7520, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4120, y: GROUND_Y, activated: false, label: '2-2 深海漩渦中段存檔點', underwater: true },
        { x: 7420, y: GROUND_Y, activated: false, label: '2-2 深海魔鬼教頭決戰存檔點', underwater: false }
      ];
      activeCheckpoint = null;

      // 9. 經典 2-2 海底金幣動線
      coins = [];
      function addCoinRow22(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow22(500,  GROUND_Y - 34, 2);
      addCoinRow22(820,  260, 3);
      addCoinRow22(1220, GROUND_Y - 34, 3);
      addCoinRow22(1910, 446, 3);
      addCoinRow22(3185, 452, 3);
      addCoinRow22(3690, 520, 3);
      [
        [4570, 460], [4610, 505], [4650, 515], [4690, 505], [4730, 460]
      ].forEach(([cx, cy], idx) => {
        coins.push({ x: cx, y: cy, r: 16, collected: false, bob: idx * 0.4 });
      });
      addCoinRow22(5890, 385, 3);
      addCoinRow22(5890, 465, 3);

      // 10. 經典海底敵人（白魷魚 Blooper ＋ 紅／銀泡泡魚 Cheep-Cheep）
      enemies = [];
      function spawnEnemy22(typeKey, x, y = GROUND_Y, customHp = null) {
        const def = ENEMY_DEFS[typeKey];
        const hpVal = customHp !== null ? customHp : def.hp;
        const e = {
          id: Math.random().toString(36).slice(2),
          typeKey, def, x, y,
          vx: -def.speed,
          vy: 0,
          w: def.w, h: def.h,
          hp: hpVal, maxHp: hpVal,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 5, baseY: y,
          shellState: null, shellSpin: 0,
          bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.4, counterPending: false,
          blooperTimer: 0.6 + Math.random() * 0.9,
          blooperDash: 0
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy22('blooper',   740,  360);
      spawnEnemy22('blooper',   1520, 340);
      spawnEnemy22('blooper',   1720, 430);
      spawnEnemy22('cheepRed',  2220, 270);
      spawnEnemy22('cheepGray', 2480, 420);
      spawnEnemy22('blooper',   2680, 300);
      spawnEnemy22('cheepRed',  3020, 340);
      spawnEnemy22('cheepGray', 3280, 460);
      spawnEnemy22('blooper',   3580, 310);
      spawnEnemy22('blooper',   3840, 400);
      spawnEnemy22('cheepRed',  4160, 280);
      spawnEnemy22('cheepGray', 4420, 410);
      spawnEnemy22('cheepRed',  4880, 340);
      spawnEnemy22('blooper',   5260, 300);
      spawnEnemy22('cheepGray', 5580, 450);
      spawnEnemy22('cheepRed',  6120, 280);
      spawnEnemy22('cheepGold', 3520, 260);
      spawnEnemy22('cheepGray', 6420, 420);
      spawnEnemy22('cheepGold', 5760, 270);
      spawnEnemy22('cheepRed',  6780, 350);

      // 地表最終大魔王：2-2 深海霸主・魔鬼教頭（28 血）
      bossRef = spawnEnemy22('w2_2boss1', 8140, GROUND_Y, 28);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6G: 第 7 關「經典 World 2-3（飛魚天空長橋＋黃金答題砲台破防戰）」
       ================================================================ */
    function spawnFlyingCheep(x, vx, vy, variant = 'red') {
      const v = (variant === true || variant === 'gold')
        ? 'gold'
        : (variant === 'green' ? 'green' : 'red');
      const isGold = (v === 'gold');
      const isGreen = (v === 'green');
      const baseDef = ENEMY_DEFS.cheepFly;
      const def = isGold
        ? { ...baseDef, name: '黃金飛天魚', score: 320, sheetKey: 'flyfish2', color: '#facc15' }
        : (isGreen
          ? { ...baseDef, name: '綠飛天魚', score: 250, sheetKey: 'flyfish1', color: '#22c55e' }
          : baseDef);
      enemies.push({
        id: Math.random().toString(36).slice(2),
        typeKey: 'cheepFly', def,
        x, y: VIEW_H + 28,
        vx, vy,
        w: isGold ? def.w + 8 : def.w,
        h: isGold ? def.h + 8 : def.h,
        hp: 1, maxHp: 1,
        facing: vx >= 0 ? 1 : -1,
        dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: Math.random() * 5, baseY: VIEW_H + 28,
        shellState: null, shellSpin: 0,
        fishVariant: v,
        goldenFish: isGold
      });
    }

    function activateNextW23Cannon(excludeIdx = -1) {
      if (!w2_3CannonBlocks.length) return;
      const choices = w2_3CannonBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w2_3ActiveCannonIdx = nextIdx;
      w2_3CannonBlocks.forEach((b, i) => {
        b.cannonActive = (i === nextIdx);
        b.used = !b.cannonActive;
      });
    }

    function buildLevelStage2_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w2_3FishTimer = 1.2;
      w2_3BossFishTimer = 2.6;
      w2_3ShieldBreakTimer = 0;
      w2_3CannonBlocks = [];

      // 1. 起點經典紅磚城堡（或東勢國小司令台）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 全程幾乎都是高空海域（僅保留起點地、起點綠島、中段綠島、決戰與終點地面）
      pits = [
        { x1: 240,  x2: 336 },  // 起點小海溝
        { x1: 640,  x2: 3560 }, // 前半段天空長橋海域
        { x1: 3860, x2: 7340 }  // 後半段天空長橋＋迷你浮橋海域
      ];

      pipes = [];
      piranhaPlants = [];
      ceilingBlocks = [];

      // 3. 經典 2-3 紅白格子天空長橋（頂部綠波浪護欄＋下方石柱支撐）與迷你浮橋
      platforms = [
        // 前半段天空長橋（00:05 ~ 00:18）
        { x: 640,  y: 416, cols: 14, w: 14 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [640 + 13 * BLOCK_SIZE] },
        { x: 1420, y: 416, cols: 14, w: 14 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [1420, 1420 + 13 * BLOCK_SIZE] },
        { x: 2220, y: 416, cols: 12, w: 12 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [2220, 2220 + 11 * BLOCK_SIZE] },
        // 中段高起橋段（00:20 經典單顆問號磚橋面！）
        { x: 2940, y: 368, cols: 10, w: 10 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [2940, 2940 + 9 * BLOCK_SIZE] },

        // 後半段迷你浮橋＋階梯長橋（00:31 ~ 00:48）
        { x: 3960, y: 424, cols: 3,  w: 3 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] }, // 00:31 懸空迷你浮橋
        { x: 4220, y: 400, cols: 15, w: 15 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [4220, 4220 + 14 * BLOCK_SIZE] },
        { x: 5040, y: 452, cols: 12, w: 12 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [5040, 5040 + 11 * BLOCK_SIZE] },
        { x: 5720, y: 388, cols: 10, w: 10 * BLOCK_SIZE, h: 26, skyBridge: true, pillars: [5720, 5720 + 9 * BLOCK_SIZE] },
        // 00:44 經典三連迷你跳板浮橋！
        { x: 6320, y: 444, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        { x: 6520, y: 444, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        { x: 6720, y: 444, cols: 2,  w: 2 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [] },
        // 終段長橋（銜接降落階梯）
        { x: 6920, y: 416, cols: 8,  w: 8 * BLOCK_SIZE,  h: 26, skyBridge: true, pillars: [6920] }
      ];

      // 4. 起點 4 階上橋石階、終段下橋石階 ＋ 終點經典 8 階高塔石階
      stairs = [];
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      // 下橋 3 階石階（00:48）
      for (let s = 0; s < 3; s++) {
        const colH = 3 - s;
        for (let h = 0; h < colH; h++) {
          stairs.push({ x: 7304 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      // 終點 8 階高塔石階（00:51）
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 5. 2-3 經典單顆問號方塊（00:20）＋ 魔王決戰「3 座黃金答題砲台磚」
      const cannon1 = { x: 7560, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCannon: true, cannonIdx: 0, cannonActive: false, used: true, broken: false, bumpY: 0 };
      const cannon2 = { x: 7932, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCannon: true, cannonIdx: 1, cannonActive: true,  used: false, broken: false, bumpY: 0 };
      const cannon3 = { x: 8280, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossCannon: true, cannonIdx: 2, cannonActive: false, used: true, broken: false, bumpY: 0 };
      w2_3CannonBlocks = [cannon1, cannon2, cannon3];
      w2_3ActiveCannonIdx = 1;

      blocks = [
        // 00:20 經典橋上單顆問號道具磚
        { x: 3156, y: 236, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 後半段補給問號磚
        { x: 5260, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        cannon1, cannon2, cannon3
      ];

      movingPlatforms = [];
      springs = [];

      checkpoints = [
        { x: 3710, y: GROUND_Y, activated: false, label: '2-3 飛魚長橋中段綠島存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '2-3 黃金砲台破防戰存檔點' }
      ];
      activeCheckpoint = null;

      // 6. 還原影片中 2-3 經典高空金幣排（4連、5連、3連、6連）
      coins = [];
      function addCoinRow23(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow23(1060, 290, 4); // 00:07 4 枚金幣
      addCoinRow23(1680, 286, 5); // 00:11 5 枚金幣
      addCoinRow23(2540, 290, 3); // 00:15 3 枚金幣
      addCoinRow23(3050, 258, 1); // 00:20 問號磚左側金幣
      addCoinRow23(3360, 258, 3); // 00:20 問號磚右側 3 枚金幣
      addCoinRow23(4520, 280, 5); // 00:34 5 枚金幣
      addCoinRow23(5360, 336, 3); // 00:38 3 枚金幣
      addCoinRow23(6310, 326, 6); // 00:43 迷你浮橋上方 6 枚金幣
      addCoinRow23(6680, 336, 3); // 00:44 3 枚金幣

      // 7. 敵人：沿途由飛魚生成器即時從海面躍出，終點為「2-3 飛魚霸主・金鐘魔鬼教頭」
      enemies = [];
      const bDef = ENEMY_DEFS.w2_3boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w2_3boss1', def: bDef,
        x: 7960, y: 320,
        vx: -135, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: 320,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 2.0, dodgeCooldown: 0, attackCooldown: 2.2, counterPending: false,
        hoverBoss: true,
        shielded: true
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
       SECTION 6H: 第 8 關「經典 World 2-4（烈焰熔岩城堡＋三鎖封印斬斧戰）」
       ================================================================ */
    function activateNextW24Seal(excludeIdx = -1) {
      if (!w2_4SealBlocks.length) return;
      if (w2_4AxeLocks <= 0) {
        w2_4SealBlocks.forEach((b) => { b.sealActive = false; b.used = true; });
        return;
      }
      const choices = w2_4SealBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w2_4SealBlocks.forEach((b, i) => {
        b.sealActive = (i === nextIdx);
        b.used = !b.sealActive;
      });
    }

    function breakOneW24SealLock(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7932);
      const by = blk ? blk.y : 340;
      w2_4AxeLocks = Math.max(0, w2_4AxeLocks - 1);
      w2_4FreezeTimer = 4.5;
      score += 350;
      if (actor) actor.energy = Math.min(100, actor.energy + 14);
      playSfx('ult');
      shakeTime = 0.4;
      flashAlpha = 0.55;
      spawnParticles(bx, by - 12, '#38bdf8', 24, true);
      shockwaves.push({ x: bx, y: by, r: 16, maxR: 260, alpha: 0.95, color: '#38bdf8' });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.2);
        damageEnemy(bossRef, 5, '❄️ 冰霜破印衝擊 -5！', actor);
      }

      if (w2_4AxeLocks <= 0) {
        if (castleAxe) {
          spawnParticles(castleAxe.x + 22, castleAxe.y + 24, '#fde047', 34, true);
          shockwaves.push({ x: castleAxe.x + 22, y: castleAxe.y + 24, r: 20, maxR: 240, alpha: 1, color: '#facc15' });
        }
        addFloatText(bx, by - 26, '🔓 3 道封印全數解除！快衝去斬斷金色斧頭！', '#fde047');
        showToast('🔓 太神啦！3 道鎖鏈全數崩碎！快衝向右側斬斷金色斧頭讓魔鬼教頭墜入熔岩！', 3800);
      } else {
        addFloatText(bx, by - 26, `🔑 解除 1 道封印（剩 ${w2_4AxeLocks} 道）＋凍結熔岩火球 4.5s！`, '#7dd3fc');
        showToast(`❄️ 成功解鎖！斬斧還剩 ${w2_4AxeLocks} 道封印，熔岩跳躍火球已凍結 4.5 秒！`, 3200);
      }
      activateNextW24Seal(blk ? blk.sealIdx : -1);
    }

    function buildLevelStage2_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      castlePreFireTimer = 1.8;
      w2_4AxeLocks = 3;
      w2_4FreezeTimer = 0;
      w2_4SealBlocks = [];

      // 1. 經典 World 2-4 熔岩深淵：
      //    開場超寬熔岩池(00:05~00:17)、雙循環電梯深淵(00:27~00:31)、
      //    後段連續熔岩跳石缺口(00:35~00:46)、最終魔王熔岩吊橋(00:49~01:05)
      pits = [
        { x1: 620,  x2: 1620 }, // 開場超寬熔岩池（搭配 3 座浮石島＋Podoboo 跳躍火球）
        { x1: 3740, x2: 4260 }, // 雙循環垂直升降電梯深淵
        { x1: 5220, x2: 5420 }, // 熔岩跳石缺口 1
        { x1: 5560, x2: 5780 }, // 熔岩跳石缺口 2
        { x1: 6320, x2: 6500 }, // 魔王前深凹缺口 1
        { x1: 6760, x2: 6940 }, // 魔王前深凹缺口 2
        { x1: 7520, x2: 8340 }  // 最終熔岩吊橋大深淵
      ];

      pipes = [];
      piranhaPlants = [];

      // 2. 城堡灰石天花板（還原 2-4 開場高頂、雙層火棒窄廊、電梯高室、魔王吊橋低頂）
      ceilingBlocks = [];
      for (let cx = 0; cx < 8880; cx += BLOCK_SIZE) {
        let ceilRows = 2;
        if (cx >= 1860 && cx <= 3540) ceilRows = 3; // 雙層火棒廊道頂部
        else if (cx >= 3720 && cx <= 4280) ceilRows = 1; // 電梯區挑高
        else if (cx >= 6300 && cx <= 7420) ceilRows = 3; // 魔王房前通道
        for (let r = 0; r < ceilRows; r++) {
          ceilingBlocks.push({ x: cx, y: r * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      // 3. 經典灰石階梯與熔岩跳石柱
      stairs = [
        // 開場 3 階下樓梯（00:02）
        { x: 40,  y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 184, y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        // 開場熔岩池右側上岸石牆（00:16）
        { x: 1620, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE * 2, h: BLOCK_SIZE, castleStone: true },
        // 電梯前起跳高台（00:27）
        { x: 3560, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        // 熔岩跳石柱（00:42~00:46）
        { x: 5124, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 2, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 5420, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 5780, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true }
      ];

      // 4. 經典浮石島、雙層火棒分隔層與最終吊橋左側灰石高台
      platforms = [
        // 00:07~00:15 開場熔岩池上的 3 座灰磚浮島（左低、中高、右低）
        { x: 780,  y: 486, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true },
        { x: 1030, y: 404, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true },
        { x: 1320, y: 486, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true },
        // 00:18~00:25 經典「上下雙層旋轉火棒廊道」中間灰石分隔層！
        { x: 1940, y: 392, cols: 32, w: 32 * BLOCK_SIZE, h: 28, castlePlatform: true },
        // 00:51~01:05 最終熔岩吊橋左側經典灰石高台（與右側橙色移動踏板搭配！）
        { x: 7580, y: 422, cols: 4, w: 4 * BLOCK_SIZE, h: 28, castlePlatform: true }
      ];

      // 5. 00:27~00:31 經典雙循環垂直升降電梯（左向下、右向上，直通安全高台）
      elevators = [
        { x: 3820, y: 210, w: 108, h: 18, vy: 118, minY: 130, maxY: 645, dir: 1 },
        { x: 4030, y: 520, w: 108, h: 18, vy: 118, minY: 130, maxY: 645, dir: -1 }
      ];

      // 6. 00:51~01:05 經典 2-4 魔王吊橋上方「橫向移動橙色踏板」！
      movingPlatforms = [
        { baseX: 8040, baseY: 416, x: 8040, y: 416, prevX: 8040, prevY: 416, dx: 0, dy: 0, w: 112, h: 18, axis: 'x', range: 96, speed: 1.55, phase: 0, classic13: true }
      ];

      // 7. 問號方塊：00:08 開場中島道具問號磚 ＋ 2-4 魔王決戰「3 座金鑰封印解鎖磚」
      const seal1 = { x: 7652, y: 280, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSealKey: true, sealIdx: 0, sealActive: false, used: true, broken: false, bumpY: 0 };
      const seal2 = { x: 7928, y: 336, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSealKey: true, sealIdx: 1, sealActive: true,  used: false, broken: false, bumpY: 0 };
      const seal3 = { x: 8164, y: 278, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossSealKey: true, sealIdx: 2, sealActive: false, used: true, broken: false, bumpY: 0 };
      w2_4SealBlocks = [seal1, seal2, seal3];

      blocks = [
        // 00:08 開場熔岩中島正上方的招牌道具問號磚
        { x: 1078, y: 266, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 00:34 金幣火球室中央磚塊（上方 3 金幣、下方 3 金幣）
        { x: 4680, y: 408, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 魔王前補給問號磚
        { x: 7120, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        seal1, seal2, seal3
      ];

      // 8. 經典旋轉火棒（00:18~00:31 上下雙層交錯火棒廊道 ＋ 電梯前後守門火棒）
      fireBars = [
        // 上層天花板與分隔層火棒
        { cx: 2140, cy: 406, count: 6, spacing: 24, angle: 0.3, speed: 1.55, mounted: 'floor' },
        { cx: 2480, cy: 170, count: 6, spacing: 24, angle: 2.1, speed: -1.6, mounted: 'ceiling' },
        { cx: 2820, cy: 406, count: 6, spacing: 24, angle: 1.1, speed: 1.65, mounted: 'floor' },
        { cx: 3180, cy: 170, count: 6, spacing: 24, angle: 3.8, speed: -1.65, mounted: 'ceiling' },
        // 下層通道交錯火棒
        { cx: 2310, cy: GROUND_Y - 24, count: 5, spacing: 24, angle: 1.5, speed: -1.55, mounted: 'floor' },
        { cx: 2990, cy: GROUND_Y - 24, count: 5, spacing: 24, angle: 4.0, speed: 1.6, mounted: 'floor' },
        // 00:27~00:31 電梯入口上方與出口守門火棒
        { cx: 3680, cy: 360, count: 5, spacing: 24, angle: 0.8, speed: 1.65, mounted: 'ceiling' },
        { cx: 4320, cy: GROUND_Y - 24, count: 5, spacing: 24, angle: 2.5, speed: -1.65, mounted: 'floor' }
      ];

      // 9. 經典 Podoboo 垂直跳躍熔岩火球（開場熔岩池、跳石缺口、最終吊橋下！）
      lavaJumpers = [
        { x: 700,  y: VIEW_H + 30, vy: 0, wait: 0.4, launchVy: -940, active: false },
        { x: 1520, y: VIEW_H + 30, vy: 0, wait: 1.3, launchVy: -960, active: false },
        { x: 5320, y: VIEW_H + 30, vy: 0, wait: 0.6, launchVy: -920, active: false },
        { x: 5670, y: VIEW_H + 30, vy: 0, wait: 1.5, launchVy: -920, active: false },
        { x: 7740, y: VIEW_H + 30, vy: 0, wait: 0.9, launchVy: -950, active: false, arenaOnly: true },
        { x: 8140, y: VIEW_H + 30, vy: 0, wait: 2.0, launchVy: -950, active: false, arenaOnly: true }
      ];

      // 10. 最終熔岩吊橋與三鎖封印的金色斧頭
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
        { x: 4380, y: GROUND_Y, activated: false, label: '2-4 電梯迴廊中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '2-4 三鎖封印斬斧戰存檔點' }
      ];
      activeCheckpoint = null;

      // 11. 00:32~00:35 經典金幣室（上排 3 枚＋下排 3 枚）＋雙層廊道獎勵金幣
      coins = [];
      function addCoinRow24(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow24(2580, 344, 3);
      addCoinRow24(4640, 396, 3); // 00:33 上排 3 枚金幣
      addCoinRow24(4640, 534, 3); // 00:33 下排 3 枚金幣
      addCoinRow24(6020, GROUND_Y - 46, 4);

      // 12. 敵人：最終 36 血「2-4 烈焰暴君・封印魔鬼教頭」
      enemies = [];
      const bDef = ENEMY_DEFS.w2_4boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w2_4boss1', def: bDef,
        x: 8060, y: GROUND_Y,
        vx: -bDef.speed, vy: 0,
        w: bDef.w, h: bDef.h,
        hp: bDef.hp, maxHp: bDef.hp,
        facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
        animTime: 0, baseY: GROUND_Y,
        shellState: null, shellSpin: 0,
        bossJumpTimer: 1.4, dodgeCooldown: 0, attackCooldown: 1.4, counterPending: false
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
       SECTION 6I: 第 9 關「經典 World 3-1（星夜雪林＋鐵鎚兄弟＋影分身點名戰）」
       ================================================================ */
    function startW31ShadowClonePhase() {
      if (!bossRef || bossRef.dead || bossRef.dying || w3_1ClonePhase) return;
      w3_1ClonePhase = true;
      bossRef.phantomShield = true;

      // 清除舊殘留分身
      enemies = enemies.filter((m) => m.def.kind !== 'shadowClone');

      // 3 個站位（左紅磚高台、中上紅磚高台、右紅磚高台），隨機分配本尊與 2 具紫色影分身！
      const spots = [
        { x: 7700, y: 448 },
        { x: 7930, y: 316 },
        { x: 8180, y: 448 }
      ];
      for (let i = spots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [spots[i], spots[j]] = [spots[j], spots[i]];
      }
      bossRef.x = spots[0].x;
      bossRef.y = spots[0].y;
      bossRef.vx = 0;
      bossRef.vy = 0;

      const cDef = ENEMY_DEFS.shadowClone;
      for (let k = 1; k <= 2; k++) {
        enemies.push({
          id: 'clone_' + k + '_' + Math.random().toString(36).slice(2),
          typeKey: 'shadowClone', def: cDef,
          x: spots[k].x, y: spots[k].y,
          vx: 0, vy: 0,
          w: cDef.w, h: cDef.h,
          hp: cDef.hp, maxHp: cDef.hp,
          facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
          animTime: Math.random() * 4, baseY: spots[k].y,
          shellState: null, shellSpin: 0,
          hammerCd: 1.4 + k * 0.7
        });
        spawnParticles(spots[k].x, spots[k].y - 70, '#a855f7', 20, true);
      }

      // 隨機點亮 1 座「🌟 星光顯影問號磚」
      if (w3_1RevealBlocks.length > 0) {
        const pickIdx = Math.floor(Math.random() * w3_1RevealBlocks.length);
        w3_1RevealBlocks.forEach((b, idx) => {
          b.revealActive = (idx === pickIdx);
          b.used = !b.revealActive;
        });
      }

      shakeTime = 0.45;
      flashAlpha = 0.6;
      playSfx('bossWarn');
      shockwaves.push({ x: bossRef.x, y: bossRef.y - 80, r: 20, maxR: 320, alpha: 0.95, color: '#a855f7' });
      addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '✨ 星夜影分身術！真身在哪裡呢？', '#e879f9');
      showToast('🌟 魔鬼教頭發動【星夜影分身術】！快頂發光的「🌟 星光顯影磚」答題破除幻影！', 3800);
    }

    function shatterW31ShadowClones(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 316;
      w3_1ClonePhase = false;
      w3_1RevealBlocks.forEach((b) => { b.revealActive = false; b.used = true; });

      // 全場紫色影分身爆裂化為星光粒子
      for (const m of enemies) {
        if (!m.dead && m.def.kind === 'shadowClone') {
          m.dead = true;
          spawnParticles(m.x, m.y - 70, '#e879f9', 26, true);
          addFloatText(m.x, m.y - 110, '💥 幻影破滅！', '#e879f9');
        }
      }

      score += 400;
      if (actor) actor.energy = Math.min(100, actor.energy + 14);
      playSfx('ult');
      shakeTime = 0.5;
      flashAlpha = 0.65;
      shockwaves.push({ x: bx, y: by, r: 20, maxR: 340, alpha: 1, color: '#fde047' });

      // 掉落 1 顆補給道具（隨機護盾或無敵星星）
      const giftType = Math.random() < 0.45 ? 'star' : 'shield';
      powerups.push({ type: giftType, x: bx, y: by - 24, vx: 60, vy: -220, r: 20 });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.phantomShield = false;
        bossRef.stunTimer = 3.2;
        bossRef.y = GROUND_Y;
        bossRef.vy = 0;
        spawnParticles(bossRef.x, bossRef.y - 80, '#fde047', 34, true);
        damageEnemy(bossRef, 6, '🌟 星光破魔雨 -6！', actor);
        if (!bossRef.dead && !bossRef.dying) {
          showToast('🌟 破影成功！真身遭星光重擊 -6 並暈眩 3.2 秒，快趁機連踩輸出！', 3400);
        }
      }
    }

    function buildLevelStage3_1() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w2VineActive = false;
      w2VineTopY = 310;
      w2CloudRoom = { active: false, timer: 0, coins: [], cloudX: 110, cloudY: 470, cloudW: 156, returnX: 6760, returnY: 180 };
      w3_1ClonePhase = false;
      w3_1CloneTriggers = [22, 14, 6];
      w3_1RevealBlocks = [];

      // 1. 起點經典紅磚小城堡（影片 00:02）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 3-1 經典深淵（00:46 夜空跨水紅白橋水域 ＋ 00:51 橋尾窄水溝 ＋ 01:18 彈簧高跳深淵 ＋ 02:25 階梯前深淵）
      pits = [
        { x1: 2780, x2: 3260, waterBridgePit: true }, // 00:46 夜空跨水橋下方藍水池
        { x1: 3320, x2: 3420, waterBridgePit: true }, // 00:51 橋尾窄水溝
        { x1: 5360, x2: 5560 },                       // 01:18 大彈簧後深淵
        { x1: 6960, x2: 7120 }                        // 02:26 魔王前高牆後缺口
      ];

      // 3. 3-1 經典「銀白水管陣」（00:18~00:44，第 2 根銀白水管可按 ↓ 進入地下藍磚秘密金庫！）
      pipes = [
        { x: 1620, w: 76, h: 96,  secret: false, entered: false, hasPlant: true,  silverPipe: true },
        { x: 1940, w: 76, h: 126, secret: true,  entered: false, hasPlant: true,  silverPipe: true }, // 00:26 地下藍磚秘密金庫入口
        { x: 2360, w: 76, h: 86,  secret: false, entered: false, hasPlant: false, silverPipe: true }, // 00:44 秘室出口水管
        { x: 3860, w: 76, h: 116, secret: false, entered: false, hasPlant: true,  silverPipe: true }  // 00:58 鐵鎚兄弟前銀水管
      ];

      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.4,
        rise: 0,
        dead: false
      }));

      // 4. 3-1 經典跨水橋、雙層紅磚鐵鎚兄弟高台、彈簧雙層磚與魔王雙層競技場
      platforms = [
        // 00:47 經典夜空跨水紅白橋（橋面高於水面，上方有 3 隻巡邏蘑菇怪）
        { x: 2780, y: 440, cols: 10, w: 10 * BLOCK_SIZE, h: 24, skyBridge: true, pillars: [] },
        // 01:00 經典 3-1「鐵鎚兄弟」雙層紅磚高台！
        { x: 4220, y: 440, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 4540, y: 440, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 01:21 大彈簧高空雙層落腳磚
        { x: 5480, y: 380, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 5480, y: 246, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 02:16 雲端降落後的紅磚高台
        { x: 6620, y: 416, cols: 4, w: 4 * BLOCK_SIZE, h: 28, brickDeck: true },
        // 魔王戰場：經典 3-1 雙層紅磚鐵鎚陣競技場（左高台、中上高台、右高台）
        { x: 7580, y: 448, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 7810, y: 316, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8060, y: 448, cols: 5, w: 5 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 5. 經典石階（00:46 上橋 4 階 ＋ 00:52 橋尾 3 格石柱 ＋ 01:25 魔豆旁 6 階大金字塔 ＋ 02:28 招牌 8 階雙烏龜高塔！）
      stairs = [];
      for (let s = 0; s < 4; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 2588 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      for (let h = 0; h < 3; h++) {
        stairs.push({ x: 3260, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        stairs.push({ x: 3420, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      // 01:25 魔豆高台旁 6 階大石階
      for (let s = 0; s < 6; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 6040 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }
      // 02:26 魔王前 5 格高石牆
      for (let h = 0; h < 5; h++) {
        stairs.push({ x: 6912, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      // 02:28 終點傳說「雙烏龜 8 階大階梯」（拉旗前！）
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 問號方塊：開場 3 顆錯落問號磚(00:05)、橋後無敵星星磚(00:55)、雙層鐵鎚上層問號磚(01:02)、魔豆藤蔓磚(01:35)、競技場 3 座「🌟 星光顯影問號磚」
      w2VineBlock = {
        x: 5832, y: 310, w: BLOCK_SIZE, h: BLOCK_SIZE,
        type: 'qblock', vineTrigger: true, used: false, broken: false, bumpY: 0
      };

      const rev1 = { x: 7676, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossRevealStar: true, revIdx: 0, revealActive: false, used: true, broken: false, bumpY: 0 };
      const rev2 = { x: 7906, y: 184, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossRevealStar: true, revIdx: 1, revealActive: false, used: true, broken: false, bumpY: 0 };
      const rev3 = { x: 8156, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossRevealStar: true, revIdx: 2, revealActive: false, used: true, broken: false, bumpY: 0 };
      w3_1RevealBlocks = [rev1, rev2, rev3];

      blocks = [
        // 00:05 開場經典 3 顆高低錯落問號方塊
        { x: 520,  y: 410, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 660,  y: 362, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 800,  y: 362, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        // 00:16 銀水管前紅磚列
        { x: 1120, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 1168, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 1216, y: 398, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 00:55 跨水橋後「無敵星星」招牌磚！
        { x: 3580, y: 384, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 3628, y: 384, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 01:02 鐵鎚兄弟上層經典「磚-?-磚-磚-?-磚」長列！
        { x: 4220, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4268, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4316, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4364, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4412, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 4460, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 4508, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        // 01:35 魔豆藤蔓方塊（頂到直通 3-1 夜空雲端金幣天堂！）
        { x: 5784, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5832, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        { x: 5880, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick',  used: false, broken: false, bumpY: 0 },
        w2VineBlock,
        // 競技場 3 座星光顯影問號磚
        rev1, rev2, rev3
      ];

      movingPlatforms = [];

      // 7. 01:18 經典紅白大彈簧 ＋ 競技場兩側助跳彈簧
      springs = [
        { x: 5260, y: GROUND_Y, w: 56, h: 44, compress: 0, boostVy: -1080, isW2Spring: true, label: '🦘 3-1 星夜大彈簧！' },
        { x: 7500, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8330, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4920, y: GROUND_Y, activated: false, label: '3-1 鐵鎚高台中段存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '3-1 影分身點名戰存檔點' }
      ];
      activeCheckpoint = null;

      // 8. 星夜金幣配置
      coins = [];
      function addCoinRow31(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow31(1420, 340, 3);
      addCoinRow31(2920, 340, 4);
      addCoinRow31(4290, 386, 4);
      addCoinRow31(5500, 198, 4);
      addCoinRow31(6640, 368, 4);

      // 9. 敵人配置：開場雙飛天龜(00:08)、跨水橋 3 蘑菇怪(00:48)、橋後烏龜(00:56)、雙層紅磚 2 隻鐵鎚兄弟(01:00)、終點 8 階大階梯雙烏龜(02:29)！
      enemies = [];
      function spawnEnemy31(typeKey, x, y = GROUND_Y, customHp = null) {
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
          bossJumpTimer: 1.5, dodgeCooldown: 0, attackCooldown: 1.45, counterPending: false,
          hammerCd: 1.4 + Math.random() * 0.9,
          hopCd: 2.0 + Math.random() * 1.2
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy31('small4', 860, 360);
      spawnEnemy31('small4', 1020, 340);
      spawnEnemy31('small1', 1800, GROUND_Y);
      // 00:48 夜空跨水橋上的 3 隻蘑菇怪
      spawnEnemy31('small1', 2920, 440);
      spawnEnemy31('small1', 3010, 440);
      spawnEnemy31('small1', 3100, 440);
      // 00:55 橋後蘑菇怪＋綠龜
      spawnEnemy31('small1', 3540, GROUND_Y);
      spawnEnemy31('small2', 3720, GROUND_Y);
      // 01:00 3-1 招牌「雙鐵鎚兄弟」站上雙層紅磚高台！
      spawnEnemy31('hammerBro', 4340, 440);
      spawnEnemy31('hammerBro', 4660, 440);
      spawnEnemy31('small1', 5760, GROUND_Y);
      spawnEnemy31('small2', 6480, GROUND_Y);
      // 02:29 傳說級「8 階大階梯 2 隻下樓綠烏龜」（打敗魔王後拉旗前可踩龜殼連彈！）
      spawnEnemy31('small2', 8640, GROUND_Y - 5 * BLOCK_SIZE);
      spawnEnemy31('small2', 8760, GROUND_Y - 7 * BLOCK_SIZE);

      // 3-1 終極頭目：30 血「3-1 鐵鎚魔鬼教頭・影分身大師」
      bossRef = spawnEnemy31('w3_1boss1', 8140, GROUND_Y, 30);

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6J: 第 10 關「經典 World 3-2（星夜狂奔＋10連金幣星磚＋三連龜殼全壘打＋龜殼保齡球衝鋒戰）」
       ================================================================ */
    function buildLevelStage3_2() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w3_2StarCooldown = 0;
      w3_2KoopaDropTimer = 2.6;
      w3_2ChargeTimer = 3.2;
      w3_2ChargeWindup = 0;
      w3_2Charging = 0;
      w3_2ChargeDir = -1;

      // 1. 起點經典紅磚小城堡（影片 00:02）
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 經典 World 3-2 深淵（影片中幾乎全程高速平地，僅中段無敵星後與小石島兩側有深淵）
      pits = [
        { x1: 2740, x2: 2920 }, // 00:31 雙格石柱＋無敵星磚後深淵
        { x1: 4860, x2: 5000 }, // 00:40 小石柱島左側深淵
        { x1: 5260, x2: 5400 }  // 00:42 小石柱島右側深淵
      ];

      // 3. 經典 3-2 銀白食人花水管（影片 00:50，上方排 4 枚金幣）
      pipes = [
        { x: 6320, w: 76, h: 118, secret: false, entered: false, hasPlant: true, silverPipe: true }
      ];
      piranhaPlants = pipes.filter((p) => p.hasPlant).map((p, idx) => ({
        pipe: p,
        x: p.x + p.w / 2,
        baseY: GROUND_Y - p.h,
        w: 44,
        h: 54,
        phase: idx * 1.4,
        rise: 0,
        dead: false
      }));

      // 4. 競技場兩側安全閃避高台（供玩家跳上閃避「暴走戰車衝鋒」！）
      platforms = [
        { x: 7560, y: 440, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true },
        { x: 8160, y: 440, cols: 3, w: 3 * BLOCK_SIZE, h: 28, brickDeck: true }
      ];

      // 5. 還原影片 3-2 經典石柱與石階配置：
      //    00:11 單顆石塊 → 00:13 3格高石柱 → 00:18 2格石柱×2夾縫 → 00:41 深淵小島2格石柱 → 01:00 終點8階大階梯！
      stairs = [];
      stairs.push({ x: 1460, y: GROUND_Y - BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      for (let h = 0; h < 3; h++) {
        stairs.push({ x: 1780, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let h = 0; h < 2; h++) {
        stairs.push({ x: 2380, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        stairs.push({ x: 2640, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let h = 0; h < 2; h++) {
        stairs.push({ x: 5096, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
      }
      for (let s = 0; s < 8; s++) {
        for (let h = 0; h <= s; h++) {
          stairs.push({ x: 8448 + s * BLOCK_SIZE, y: GROUND_Y - (h + 1) * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE });
        }
      }

      // 6. 問號方塊與經典雙層磚：
      //    00:15 3格石柱正上方問號磚 ＋ 00:22 夾縫 10 連金幣磚＆頂層無敵星磚 ＋ 00:41 小石柱頂端磚 ＋ 競技場「⭐ 星光充能磚」！
      w3_2StarBlock = {
        x: 7910, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE,
        type: 'qblock', bossStarCharge: true, starReady: true,
        used: false, broken: false, bumpY: 0
      };

      blocks = [
        { x: 1780, y: 280, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2510, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick', multiCoins: 10, used: false, broken: false, bumpY: 0 },
        { x: 2510, y: 244, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 5096, y: 316, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'brick', used: false, broken: false, bumpY: 0 },
        { x: 6760, y: 392, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        w3_2StarBlock
      ];

      movingPlatforms = [];
      springs = [
        { x: 7490, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4460, y: GROUND_Y, activated: false, label: '3-2 星夜衝刺中段存檔點' },
        { x: 7380, y: GROUND_Y, activated: false, label: '3-2 龜殼保齡球衝鋒戰存檔點' }
      ];
      activeCheckpoint = null;

      // 7. 還原影片 3-2 經典金幣配置（00:12 三連金幣 ＋ 00:50 銀水管正上方四連金幣！）
      coins = [];
      function addCoinRow32(x0, y, cnt, dx = 44) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow32(1590, 446, 3);
      addCoinRow32(3420, 430, 4);
      addCoinRow32(5620, 430, 3);
      addCoinRow32(6286, 336, 4);

      // 8. 還原影片 3-2 招牌「高速烏龜＆蘑菇怪狂潮」與「三連綠烏龜全壘打」！
      enemies = [];
      function spawnEnemy32(typeKey, x, y = GROUND_Y, customHp = null) {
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
          bossJumpTimer: 1.8, dodgeCooldown: 0, attackCooldown: 1.6, counterPending: false
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy32('small2', 520);
      spawnEnemy32('small1', 760);
      spawnEnemy32('small1', 830);
      spawnEnemy32('small2', 1040);
      spawnEnemy32('small2', 1120);
      spawnEnemy32('small2', 1340);

      spawnEnemy32('small2', 1940);
      spawnEnemy32('small1', 2140);
      spawnEnemy32('small1', 2210);
      spawnEnemy32('small2', 2460);

      spawnEnemy32('small4', 3180, 355);
      spawnEnemy32('small2', 3520);
      spawnEnemy32('small1', 3820);
      spawnEnemy32('small1', 3890);
      spawnEnemy32('small1', 3960);
      spawnEnemy32('small2', 4260);
      spawnEnemy32('small1', 4620);
      spawnEnemy32('small1', 4690);

      spawnEnemy32('small2', 5580);
      spawnEnemy32('small2', 5650);
      spawnEnemy32('small2', 5720);
      spawnEnemy32('small2', 5980);
      spawnEnemy32('small2', 6050);

      spawnEnemy32('small2', 6580);
      spawnEnemy32('small1', 6660);
      spawnEnemy32('small1', 6730);
      spawnEnemy32('small2', 6940);
      spawnEnemy32('small1', 7060);
      spawnEnemy32('small1', 7130);

      // 3-2 最終頭目：32 血「3-2 鐵甲戰車・魔鬼教頭」（自帶鐵甲霸體，靠龜殼保齡球或答題無敵星破防重擊！）
      bossRef = spawnEnemy32('w3_2boss1', 8120, GROUND_Y, 32);
      bossRef.ironArmor = true;

      powerups = [];
      projectiles = [];
      bossAttacks = [];
      shockwaves = [];
      particles = [];
      floatTexts = [];
    }


    /* ================================================================
       SECTION 6K: 第 11 關「經典 World 3-3（高空天平樹梢＋智慧紅烏龜＋天平砝碼反擊戰）」
       ================================================================ */
    function startW33BalanceTrial() {
      if (!bossRef || bossRef.dead || bossRef.dying || !w3_3BossScale || w3_3TrialActive) return;
      w3_3TrialActive = true;
      bossRef.scaleShield = true;
      w3_3BossSide = Math.random() < 0.5 ? 0 : 1; // 0: 魔王佔左盤, 1: 魔王佔右盤

      w3_3BossScale.y1 = w3_3BossSide === 0 ? 452 : 348;
      w3_3BossScale.y2 = w3_3BossSide === 1 ? 452 : 348;
      w3_3BossScale.vy = 0;

      bossRef.x = w3_3BossSide === 0
        ? (w3_3BossScale.x1 + w3_3BossScale.w1 * 0.5)
        : (w3_3BossScale.x2 + w3_3BossScale.w2 * 0.5);
      bossRef.y = w3_3BossSide === 0 ? w3_3BossScale.y1 : w3_3BossScale.y2;
      bossRef.vx = 0;
      bossRef.vy = 0;

      const targetIdx = w3_3BossSide === 0 ? 1 : 0;
      w3_3WeightBlocks.forEach((b, idx) => {
        b.weightActive = (idx === targetIdx);
        b.used = !b.weightActive;
      });

      shakeTime = 0.4;
      flashAlpha = 0.55;
      playSfx('bossWarn');
      shockwaves.push({ x: bossRef.x, y: bossRef.y - 70, r: 18, maxR: 280, alpha: 0.95, color: '#facc15' });
      addFloatText(bossRef.x, bossRef.y - bossRef.h - 26, '⚖️ 成績天平壓頂！看你們的分數夠不夠重！', '#fde047');
      showToast('⚖️ 魔鬼教頭發動【天平審判】！快跳上被抬高的另一側天平盤，頂發光的黃金砝碼磚答題彈飛他！', 3800);
    }

    function dropW33GoldenWeight(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 260;
      w3_3TrialActive = false;
      w3_3WeightBlocks.forEach((b) => { b.weightActive = false; b.used = true; });

      if (w3_3BossScale) {
        w3_3BossScale.y1 = w3_3BossSide === 0 ? 270 : 485;
        w3_3BossScale.y2 = w3_3BossSide === 1 ? 270 : 485;
        w3_3BossScale.vy = 0;
      }

      score += 450;
      if (actor) actor.energy = Math.min(100, actor.energy + 15);
      playSfx('ult');
      shakeTime = 0.55;
      flashAlpha = 0.7;
      spawnParticles(bx, by + 30, '#fde047', 30, true);
      shockwaves.push({ x: bx, y: by + 20, r: 20, maxR: 300, alpha: 1, color: '#facc15' });
      addFloatText(bx, by - 24, '💯 100分黃金砝碼落下！天平大反轉！', '#fde047');

      const gift = Math.random() < 0.45 ? 'star' : 'shield';
      powerups.push({ type: gift, x: bx, y: by - 20, vx: (w3_3BossSide === 0 ? -50 : 50), vy: -220, r: 20 });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.scaleShield = false;
        bossRef.stunTimer = 3.2;
        bossRef.vy = -560;
        spawnParticles(bossRef.x, bossRef.y - 70, '#ef4444', 32, true);
        damageEnemy(bossRef, 6, '⚖️ 天平彈飛重摔 -6！', actor);
        if (!bossRef.dead && !bossRef.dying) {
          showToast('💯 太神啦！100 分黃金砝碼把魔鬼教頭彈飛重摔 -6 並暈眩 3.2 秒！快趁機輸出！', 3400);
        }
      }
    }

    function buildLevelStage3_3() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      w3_3TrialActive = false;
      w3_3BossSide = 1;
      w3_3TrialTriggers = [24, 16, 8];
      w3_3RedKoopaTimer = 3.6;
      w3_3WeightBlocks = [];

      // 1. 起點經典紅磚小城堡／司令台
      w2CastleDecor = { x: 18, y: GROUND_Y - 196, w: 184, h: 196 };

      // 2. 致敬 World 3-3 全程高空樹頂深谷（僅保留起點平地 0~560 與終點競技場平地 7420+）
      pits = [
        { x1: 560, x2: 7420 }
      ];

      pipes = [];
      piranhaPlants = [];
      ceilingBlocks = [];

      // 3. 還原 World 3-3 經典高空層疊巨木樹台動線（紅烏龜巡邏在窄樹台上不會掉下去！）
      platforms = [
        { x: 650,  y: 468, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 930,  y: 392, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 1240, y: 484, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 1520, y: 348, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 1860, y: 444, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },

        { x: 2820, y: 360, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 3180, y: 464, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 3500, y: 340, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },

        { x: 3960, y: 432, cols: 6, w: 6 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 4420, y: 356, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 4780, y: 452, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 5220, y: 344, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },

        { x: 6220, y: 392, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 6600, y: 460, cols: 4, w: 4 * BLOCK_SIZE, h: 32, treeTrunk: true },
        { x: 6960, y: 388, cols: 5, w: 5 * BLOCK_SIZE, h: 32, treeTrunk: true }
      ];

      // 4. World 3-3 招牌機關：「天平滑輪升降梯（Balance Lifts）」× 2 ＋ 競技場巨型雙盤天平！
      w3_3BossScale = {
        x1: 7580, y1: 404, w1: 156,
        x2: 8100, y2: 404, w2: 156,
        h: 22,
        pulleyY: 162,
        minY: 265,
        maxY: 492,
        vy: 0,
        detached: false,
        detachTimer: 0,
        isBossScale: true
      };

      balanceLifts = [
        {
          x1: 2220, y1: 410, w1: 118,
          x2: 2560, y2: 330, w2: 118,
          h: 18, pulleyY: 168, minY: 220, maxY: 548,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 410, initY2: 330
        },
        {
          x1: 5560, y1: 396, w1: 118,
          x2: 5920, y2: 324, w2: 118,
          h: 18, pulleyY: 164, minY: 215, maxY: 548,
          vy: 0, detached: false, detachTimer: 0, isBossScale: false,
          initY1: 396, initY2: 324
        },
        w3_3BossScale
      ];

      movingPlatforms = [
        { baseX: 7260, baseY: 468, x: 7260, y: 468, prevX: 7260, prevY: 468, dx: 0, dy: 0, w: 108, h: 16, axis: 'x', range: 76, speed: 1.5, phase: 0, classic13: true }
      ];

      // 5. 經典懸空問號磚 ＋ 競技場左右「⚖️ 黃金砝碼問號磚」
      const wtLeft  = { x: 7634, y: 214, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWeightQuiz: true, wtIdx: 0, weightActive: false, used: true, broken: false, bumpY: 0 };
      const wtRight = { x: 8154, y: 214, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossWeightQuiz: true, wtIdx: 1, weightActive: false, used: true, broken: false, bumpY: 0 };
      w3_3WeightBlocks = [wtLeft, wtRight];

      blocks = [
        { x: 1600, y: 216, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2920, y: 224, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', givesStar: true, used: false, broken: false, bumpY: 0 },
        { x: 4080, y: 296, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 6320, y: 256, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        wtLeft, wtRight
      ];

      springs = [
        { x: 7490, y: GROUND_Y, w: 50, h: 36, compress: 0 },
        { x: 8340, y: GROUND_Y, w: 50, h: 36, compress: 0 }
      ];

      checkpoints = [
        { x: 4120, y: 432, activated: false, label: '3-3 天平樹梢中段存檔點' },
        { x: 7455, y: GROUND_Y, activated: false, label: '3-3 天平砝碼反擊戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow33(x0, y, cnt, dx = 42) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow33(980,  344, 4);
      addCoinRow33(1560, 298, 4);
      addCoinRow33(2360, 272, 4);
      addCoinRow33(3530, 292, 3);
      addCoinRow33(4820, 404, 4);
      addCoinRow33(5710, 266, 4);
      addCoinRow33(6990, 340, 4);

      enemies = [];
      function spawnEnemy33(typeKey, x, y = GROUND_Y, customHp = null, verticalFloat = false) {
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
          bossJumpTimer: 1.6, dodgeCooldown: 0, attackCooldown: 1.5, counterPending: false,
          verticalFloat
        };
        enemies.push(e);
        return e;
      }

      spawnEnemy33('small5', 1020, 392);
      spawnEnemy33('small1', 1320, 484);
      spawnEnemy33('small5', 1620, 348);
      spawnEnemy33('small5', 2920, 360);
      spawnEnemy33('small4', 3400, 345, null, true);
      spawnEnemy33('small5', 3580, 340);
      spawnEnemy33('small5', 4500, 356);
      spawnEnemy33('small5', 4880, 452);
      spawnEnemy33('small1', 4960, 452);
      spawnEnemy33('small4', 5120, 340, null, true);
      spawnEnemy33('small5', 5300, 344);
      spawnEnemy33('small5', 6320, 392);
      spawnEnemy33('small4', 6860, 355, null, true);
      spawnEnemy33('small5', 7060, 388);

      bossRef = spawnEnemy33('w3_3boss1', 8140, GROUND_Y, 32);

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
       SECTION 6L: 第 12 關「經典 World 3-4（雙火棒熔岩堡＋冰霜滅火斬斧戰）」
       ================================================================ */
    function activateNextW34Frost(excludeIdx = -1) {
      if (!w3_4FrostBlocks.length) return;
      const choices = w3_4FrostBlocks.map((_, i) => i).filter((i) => i !== excludeIdx);
      const nextIdx = choices.length ? choices[Math.floor(Math.random() * choices.length)] : 0;
      w3_4FrostBlocks.forEach((b, i) => {
        b.frostActive = (i === nextIdx);
        b.used = !b.frostActive;
      });
    }

    function triggerW34FrostExtinguish(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7930);
      const by = blk ? blk.y : 310;
      w3_4FrostTimer = 5.2;
      if (w3_4FireWallLocks > 0) w3_4FireWallLocks--;
      score += 400;
      if (actor) actor.energy = Math.min(100, actor.energy + 14);
      playSfx('ult');
      shakeTime = 0.45;
      flashAlpha = 0.65;
      spawnParticles(bx, by - 12, '#7dd3fc', 30, true);
      shockwaves.push({ x: bx, y: by, r: 20, maxR: 340, alpha: 1, color: '#38bdf8' });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.0);
        bossRef.frozenTimer = 3.0;
        damageEnemy(bossRef, 6, '❄️ 寒冰滅火破甲 -6！', actor);
      }

      if (w3_4FireWallLocks <= 0) {
        if (castleAxe) {
          spawnParticles(castleAxe.x + 22, castleAxe.y + 24, '#38bdf8', 32, true);
          shockwaves.push({ x: castleAxe.x + 22, y: castleAxe.y + 24, r: 18, maxR: 240, alpha: 1, color: '#fde047' });
        }
        addFloatText(bx, by - 26, '🔓 烈焰結界全數熄滅！快趁魔王結冰衝去斬斷金色斧頭！', '#fde047');
        showToast('❄️ 太神啦！全場火棒熄滅 5 秒、魔王結冰，右側金色斧頭結界已解開！快去斬斷它！', 3800);
      } else {
        addFloatText(bx, by - 26, `❄️ 冰霜滅火成功！火棒熄滅 5 秒（斧頭火牆剩 ${w3_4FireWallLocks} 層）`, '#7dd3fc');
        showToast(`❄️ 冰霜雨降臨！護衛火棒熄滅 5 秒、魔王結冰 -6！再答對 ${w3_4FireWallLocks} 次即可解開斧頭火牆！`, 3400);
      }
      activateNextW34Frost(blk ? blk.frostIdx : -1);
    }

    function buildLevelStage3_4() {
      inUndergroundSection = false;
      inUnderwaterSection = false;
      w2_2Corals = [];
      waterBubbles = [];
      midBossQuizQueue = [];
      bossUltQuizState = { active: false, target: 3, streak: 0 };
      castlePreFireTimer = 1.6;
      w3_4FireWallLocks = 2;
      w3_4FrostTimer = 0;
      w3_4FrostBlocks = [];

      // 1. 還原影片 World 3-4 經典熔岩深淵分佈：
      //    00:05~00:09 四連火棒石柱深淵 → 00:11 三連問號磚旁窄熔岩 → 00:28~00:42 五連熔岩跳石柱 → 00:48 最終熔岩吊橋！
      pits = [
        { x1: 680,  x2: 830 },
        { x1: 990,  x2: 1140 },
        { x1: 1300, x2: 1450 },
        { x1: 1610, x2: 1760 },
        { x1: 2260, x2: 2400 },
        { x1: 4220, x2: 4380 },
        { x1: 4540, x2: 4720 },
        { x1: 4880, x2: 5060 },
        { x1: 5220, x2: 5400 },
        { x1: 5560, x2: 5740 },
        { x1: 7520, x2: 8340 }
      ];

      pipes = [];
      piranhaPlants = [];

      // 2. 城堡灰石天花板（還原 3-4 開場高頂、雙火棒門廊壓迫感頂部、U型槽低頂、魔王房與終點解救石室）
      ceilingBlocks = [];
      for (let cx = 0; cx < 9640; cx += BLOCK_SIZE) {
        let ceilRows = 2;
        if (cx >= 2560 && cx <= 3760) ceilRows = 3;
        else if (cx >= 6100 && cx <= 7400) ceilRows = 3;
        for (let r = 0; r < ceilRows; r++) {
          ceilingBlocks.push({ x: cx, y: r * BLOCK_SIZE, w: BLOCK_SIZE, h: BLOCK_SIZE, castleStone: true });
        }
      }

      // 3. 經典灰石階梯與 U 型躲火凹槽（還原影片 00:02 開場下樓梯 ＋ 00:43 經典 U 型安全躲火槽！）
      stairs = [
        { x: 40,   y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 184,  y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        { x: 1920, y: GROUND_Y - BLOCK_SIZE,     w: BLOCK_SIZE * 2, h: BLOCK_SIZE,     castleStone: true },
        { x: 6180, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true },
        { x: 6468, y: GROUND_Y - BLOCK_SIZE * 2, w: BLOCK_SIZE * 3, h: BLOCK_SIZE * 2, castleStone: true }
      ];

      platforms = [
        { x: 7580, y: 422, cols: 3, w: 3 * BLOCK_SIZE, h: 28, castlePlatform: true }
      ];

      // 4. 00:49 最終熔岩吊橋上方的經典「橫向移動橙色踏板」！
      movingPlatforms = [
        { baseX: 7980, baseY: 416, x: 7980, y: 416, prevX: 7980, prevY: 416, dx: 0, dy: 0, w: 112, h: 18, axis: 'x', range: 110, speed: 1.6, phase: 0, classic13: true }
      ];

      // 5. 問號方塊：00:10 招牌「三連問號磚（? ? ?）」＋ 競技場 3 座「❄️ 冰霜滅火問號磚」！
      const fr1 = { x: 7630, y: 282, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossFrostSwitch: true, frostIdx: 0, frostActive: false, used: true,  broken: false, bumpY: 0 };
      const fr2 = { x: 7930, y: 278, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossFrostSwitch: true, frostIdx: 1, frostActive: true,  used: false, broken: false, bumpY: 0 };
      const fr3 = { x: 8176, y: 282, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', bossFrostSwitch: true, frostIdx: 2, frostActive: false, used: true,  broken: false, bumpY: 0 };
      w3_4FrostBlocks = [fr1, fr2, fr3];

      blocks = [
        { x: 2060, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2108, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 2156, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        { x: 7060, y: 400, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 },
        fr1, fr2, fr3
      ];

      // 6. 還原影片 3-4 最具代表性的「四連石柱火棒 ＋ 3 組上下對稱雙火棒門廊 ＋ 競技場雙護衛火棒」！
      fireBars = [
        { cx: 910,  cy: GROUND_Y - 24, count: 6, spacing: 24, angle: 0.4, speed: 1.55,  mounted: 'floor' },
        { cx: 1220, cy: GROUND_Y - 24, count: 6, spacing: 24, angle: 1.8, speed: -1.6,  mounted: 'floor' },
        { cx: 1530, cy: GROUND_Y - 24, count: 6, spacing: 24, angle: 3.1, speed: 1.65,  mounted: 'floor' },
        { cx: 1840, cy: GROUND_Y - 24, count: 6, spacing: 24, angle: 0.9, speed: -1.6,  mounted: 'floor' },
        { cx: 2680, cy: 170,           count: 6, spacing: 23, angle: 0.2, speed: 1.6,   mounted: 'ceiling' },
        { cx: 2680, cy: GROUND_Y - 24, count: 6, spacing: 23, angle: 3.3, speed: -1.6,  mounted: 'floor' },
        { cx: 3120, cy: 170,           count: 6, spacing: 23, angle: 1.7, speed: -1.65, mounted: 'ceiling' },
        { cx: 3120, cy: GROUND_Y - 24, count: 6, spacing: 23, angle: 4.8, speed: 1.65,  mounted: 'floor' },
        { cx: 3560, cy: 170,           count: 6, spacing: 23, angle: 0.8, speed: 1.7,   mounted: 'ceiling' },
        { cx: 3560, cy: GROUND_Y - 24, count: 6, spacing: 23, angle: 3.9, speed: -1.7,  mounted: 'floor' },
        { cx: 7660, cy: GROUND_Y - 24, count: 5, spacing: 23, angle: 0.5, speed: 1.55,  mounted: 'floor',   arenaGuard: true },
        { cx: 8220, cy: 170,           count: 5, spacing: 23, angle: 2.6, speed: -1.55, mounted: 'ceiling', arenaGuard: true }
      ];

      // 7. 經典 Podoboo 垂直跳躍熔岩火球
      lavaJumpers = [
        { x: 1065, y: VIEW_H + 30, vy: 0, wait: 0.5, launchVy: -940, active: false },
        { x: 1685, y: VIEW_H + 30, vy: 0, wait: 1.4, launchVy: -940, active: false },
        { x: 4300, y: VIEW_H + 30, vy: 0, wait: 0.4, launchVy: -930, active: false },
        { x: 4630, y: VIEW_H + 30, vy: 0, wait: 1.1, launchVy: -940, active: false },
        { x: 4970, y: VIEW_H + 30, vy: 0, wait: 1.8, launchVy: -930, active: false },
        { x: 5310, y: VIEW_H + 30, vy: 0, wait: 0.7, launchVy: -940, active: false },
        { x: 5650, y: VIEW_H + 30, vy: 0, wait: 1.5, launchVy: -930, active: false },
        { x: 7860, y: VIEW_H + 30, vy: 0, wait: 1.1, launchVy: -950, active: false, arenaOnly: true }
      ];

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
        { x: 4020, y: GROUND_Y, activated: false, label: '3-4 雙火棒門廊中段存檔點' },
        { x: 7340, y: GROUND_Y, activated: false, label: '3-4 冰霜滅火斬斧戰存檔點' }
      ];
      activeCheckpoint = null;

      coins = [];
      function addCoinRow34(x0, y, cnt, dx = 42) {
        for (let i = 0; i < cnt; i++) {
          coins.push({ x: x0 + i * dx, y, r: 16, collected: false, bob: i * 0.5 });
        }
      }
      addCoinRow34(3660, 356, 3);
      addCoinRow34(5880, GROUND_Y - 46, 3);
      addCoinRow34(6350, GROUND_Y - 46, 3);

      enemies = [];
      const bDef = ENEMY_DEFS.w3_4boss1;
      bossRef = {
        id: Math.random().toString(36).slice(2),
        typeKey: 'w3_4boss1', def: bDef,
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


