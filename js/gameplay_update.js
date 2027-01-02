/* js/gameplay_update.js — 主更新迴圈、物理移動、敵人與魔王 AI、投射物彈道引擎、隱藏密室 */
'use strict';

    /* ================================================================
       SECTION 9: 主遊戲更新迴圈 (update)
       ================================================================ */
    function update(dt) {
      if (currentStage === 53 && typeof updateStage14_1 === 'function') {
        if (updateStage14_1(dt)) {
          if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
          if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
          if (typeof updateParticlesAndTexts === 'function') updateParticlesAndTexts(dt);
          return;
        }
      }
      if (currentStage === 52 && typeof updateStage13_4 === 'function') {
        if (updateStage13_4(dt)) {
          if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
          if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
          if (typeof updateParticlesAndTexts === 'function') updateParticlesAndTexts(dt);
          return;
        }
      }
      if (currentStage === 51 && typeof updateStage13_3 === 'function') {
        if (updateStage13_3(dt)) {
          if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
          if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
          if (typeof updateParticlesAndTexts === 'function') updateParticlesAndTexts(dt);
          return;
        }
      }
      if (currentStage === 50 && typeof updateStage13_2 === 'function') {
        if (updateStage13_2(dt)) {
          if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
          if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
          if (typeof updateParticlesAndTexts === 'function') updateParticlesAndTexts(dt);
          return;
        }
      }
      if (currentStage === 49 && typeof updateStage13_1 === 'function') {
        if (updateStage13_1(dt)) {
          if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
          if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
          if (typeof updateParticlesAndTexts === 'function') updateParticlesAndTexts(dt);
          return;
        }
      }
      if ((currentStage >= 45 && currentStage <= 48) && typeof updateStage12_1 === 'function') { updateStage12_1(dt); }
      if (currentStage === 48 && typeof updateStage12_4 === 'function') {
        updateStage12_4(dt);
        if (typeof contraState !== 'undefined' && contraState && contraState.stage12 && contraState.stage12.cutscene124 && contraState.stage12.cutscene124.active) {
          if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
          if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
          if (typeof updateParticlesAndTexts === 'function') updateParticlesAndTexts(dt);
          return;
        }
      }
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
      if (hitStopTimer > 0) {
        hitStopTimer = Math.max(0, hitStopTimer - dt);
        return;
      }

      if (gameState === 'cutin') {
        // 🚀 16人狂扁大魔王極致順暢模式：大招不暫停、不播全屏過場，改用精簡頂部橫幅並瞬間開炸！
        if (typeof isBossPinataStage === 'function' && isBossPinataStage() && typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode()) {
          const fastActor = cutIn.actor || players[0];
          if (fastActor && typeof bossPinataState !== 'undefined') {
            const aName = fastActor.displayName || (fastActor.hero && fastActor.hero.name) || '向日葵英雄';
            const uName = (fastActor.hero && fastActor.hero.ultName) || '專屬必殺技';
            bossPinataState.ultMiniBanner = {
              text: `⚡ ${aName} 發動【${uName}】！`,
              color: (fastActor.hero && fastActor.hero.color) || '#fde047',
              timer: 1.85,
              maxTimer: 1.85
            };
          }
          cutIn.timer = 0;
        }
        cutIn.timer -= dt;
        for (const p of cutIn.petals) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += 3.5 * dt;
          if (p.x > VIEW_W + 20) p.x = -20;
        }
        if (cutIn.timer <= 0) {
          const actor = cutIn.actor || players[0];
          const pkFromRem = !!cutIn.pkFromRemote;
          cutIn.active = false;
          cutIn.pkFromRemote = false;
          gameState = 'playing';
          if (typeof isPkArenaStage === 'function' && isPkArenaStage() && typeof executePkHeroUltimate === 'function') {
            executePkHeroUltimate(actor, pkFromRem);
            return;
          }
          if (actor) {
            actor.spTimer = actor.hero.ultDuration || 7.5;
            actor.ultBurstDuration = 0.72;
            actor.ultBurstTimer = 0.72;
            actor.afterimages = [];
            actor.afterimageCd = 0;
            actor.auraParticleCd = 0;
            if (!(typeof isBossPinataStage === 'function' && isBossPinataStage() && typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode())) hitStopTimer = 0.07;
            shakeTime = Math.max(shakeTime, 0.42);
            flashAlpha = Math.max(flashAlpha, 0.65);
            shockwaves.push({ x: actor.x, y: actor.y - 60, r: 30, maxR: 420, alpha: 1, color: actor.hero.color || '#fde047' });
            shockwaves.push({ x: actor.x, y: actor.y - 60, r: 12, maxR: 260, alpha: 0.95, color: '#fde047' });
            spawnParticles(actor.x, actor.y - 50, '#fde047', 22, true);
            spawnParticles(actor.x, actor.y - 50, actor.hero.color || '#f97316', 18, true);
            // 第一階段必殺演出搭配真實位移，避免原地比劃
            if (!inUnderwaterSection) {
              if (actor.hero.key === 'hero1') {
                actor.vy = Math.min(actor.vy, -360);
                actor.vx = actor.facing * 420;
              } else if (actor.hero.key === 'hero5') {
                actor.vx = actor.facing * 520;
              } else if (actor.hero.key === 'hero13') {
                actor.vx = actor.facing * 560;
              } else if (actor.hero.key === 'hero14') {
                actor.vy = Math.min(actor.vy, -240);
                actor.vx = actor.facing * 480;
              } else if (actor.hero.key === 'hero15') {
                actor.vy = Math.min(actor.vy, -200);
                actor.vx = actor.facing * 360;
              } else {
                actor.vy = Math.min(actor.vy, -220);
                actor.vx = actor.facing * 260;
              }
            }
            const hk = actor.hero.key;
            if (hk === 'hero1') {
              // 小睿睿：飛天俯衝流星火雨轟炸前方敵人
              for (let m = 0; m < 6; m++) {
                projectiles.push({
                  kind: 'fireball', owner: actor,
                  x: actor.x + actor.facing * (90 + m * 95),
                  y: 120 - m * 35,
                  vx: actor.facing * 260, vy: 420, r: 16, color: '#38bdf8', bounces: 2, life: 2.2
                });
              }
              showToast('🦸 小睿睿發動飛天俯衝！流星火雨轟炸前方並展開 8 秒巨人無敵！');
            } else if (hk === 'hero2') {
              // 小晴大招：開場巨型貫穿六芒星硬幣（清彈幕）＋召喚雙台「小睿睿浮游機甲」連射魔法硬幣 10 秒
              const uDims = getPlayerDims(actor);
              projectiles.push({
                kind: 'magicCoin',
                isUltMegaCoin: true,
                pierce: true,
                clearsBossAttacks: true,
                hitIds: new Set(),
                bonusDmg: 2,
                owner: actor,
                x: actor.x + actor.facing * (uDims.w * 0.65),
                y: actor.y - uDims.h * 0.6,
                vx: actor.facing * 720,
                vy: 0,
                r: 34,
                color: '#fde047',
                bounces: 99,
                life: 2.2,
                animTime: 0,
                pingStep: 3
              });
              playCoinPingSfx(3);
              shockwaves.push({ x: actor.x + actor.facing * 40, y: actor.y - uDims.h * 0.6, r: 16, maxR: 220, alpha: 0.95, color: '#facc15' });
              const bot1 = { owner: actor, isRuiRuiBot: true, isLeadBot: true, offsetX: 58, offsetY: -22, x: actor.x + actor.facing * 58, y: actor.y - 140, life: 10.0, maxLife: 10.0, fireCd: 0.28, animTime: 0, fireAnimTimer: 0, finaleFired: false };
              const bot2 = { owner: actor, isRuiRuiBot: true, isLeadBot: false, offsetX: 98, offsetY: 22, x: actor.x + actor.facing * 98, y: actor.y - 110, life: 10.0, maxLife: 10.0, fireCd: 0.54, animTime: 1.5, fireAnimTimer: 0, finaleFired: false };
              miniBots.push(bot1, bot2);
              spawnParticles(bot1.x, bot1.y, '#38bdf8', 14, true);
              spawnParticles(bot2.x, bot2.y, '#38bdf8', 14, true);
              addFloatText(actor.x, actor.y - uDims.h - 26, '🤖 小睿睿浮游機甲出擊！', '#38bdf8');
              showToast('🤖🪙 小晴發射超電磁六芒星巨幣，並召喚雙台「小睿睿浮游機甲」連射魔法硬幣 10 秒！', 3800);
            } else if (hk === 'hero3') {
              // 呈呈：愛情玫瑰花魅力風暴（震飛周圍怪物並灑出向日葵金幣雨）
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 420) {
                  damageEnemy(e, e.def.tier === 'boss' ? 2 : 3, '🌹 玫瑰風暴！', actor);
                }
              }
              for (let k = 0; k < 8; k++) {
                coins.push({ x: actor.x - 140 + k * 48, y: actor.y - 140 - (k % 2) * 40, r: 16, collected: false, bob: k * 0.5 });
              }
              showToast('🌹 呈呈愛情玫瑰花風暴！擊退敵人並灑出向日葵金幣雨！');
            } else if (hk === 'hero6') {
              // 神筆小馨馨：畫出加長限時彩虹天橋
              rainbowBridges.push({ x: actor.x - 40, y: Math.min(GROUND_Y - 14, actor.y + 6), w: 380, h: 18, life: 9.0, maxLife: 9.0 });
              showToast('🌈 神筆小馨馨畫出彩虹天橋！9 秒內腳下自動鋪橋不怕掉洞！');
            } else if (hk === 'hero7') {
              // 蔡捷捷：星光迪斯可音浪震暈全屏敵人 4.5 秒並全隊加速
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 980) {
                  e.stunTimer = 4.5;
                  addFloatText(e.x, e.y - e.h - 24, '💫 音浪震暈！', '#e879f9');
                }
              }
              for (const pl of getAlivePlayers()) {
                pl.invulnTimer = Math.max(pl.invulnTimer, 4.5);
              }
              showToast('🎵 蔡捷捷星光迪斯可！全場敵人震暈 4.5 秒任你連踩！');
            } else if (hk === 'hero8') {
              // 榕妹妹：全隊補上藍色護盾＋4 秒聖盾無敵
              for (const pl of getAlivePlayers()) {
                pl.hasShield = true;
                pl.invulnTimer = Math.max(pl.invulnTimer, 4.0);
                addFloatText(pl.x, pl.y - 95, '🐻 聖盾守護＋無敵！', '#38bdf8');
              }
              showToast('🐻 榕妹妹熊抱舞力全開！全隊補滿護盾並無敵 4 秒！');
            } else if (hk === 'hero9') {
              // 煊（蘑菇女孩）：煊光蘑菇大爆發（6 枚星光蘑菇能量波橫掃全場＋全隊補護盾）
              const d9 = getPlayerDims(actor);
              for (let k = 0; k < 6; k++) {
                projectiles.push({
                  kind: 'laser', pierce: true, hitIds: new Set(), owner: actor,
                  x: actor.x + actor.facing * (40 + k * 28),
                  y: actor.y - d9.h * 0.45 - (k - 2.5) * 26,
                  vx: actor.facing * (700 + k * 24),
                  vy: (k - 2.5) * 38,
                  r: 15, color: '#f472b6', bounces: 99, life: 1.8
                });
              }
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 460) {
                  damageEnemy(e, e.def.tier === 'boss' ? 4 : 4, '🍄 煊光蘑菇大爆發！', actor);
                }
              }
              for (const pl of getAlivePlayers()) {
                pl.hasShield = true;
                addFloatText(pl.x, pl.y - 95, '✨🍄 煊光守護！', '#f472b6');
              }
              showToast('🍄 煊發動【煊光蘑菇大爆發】！星光蘑菇能量波橫掃全場並展開 8.5 秒閃耀無敵！');
            } else if (hk === 'hero10') {
              // 芳（蘑菇女孩）：紫韻星辰・蘑菇幻境爆發（6 枚紫金星光蘑菇彈幕＋震暈敵人 3 秒＋全隊補護盾）
              const d10 = getPlayerDims(actor);
              shockwaves.push({ x: actor.x, y: actor.y - d10.h * 0.5, r: 24, maxR: 380, alpha: 1, color: '#c084fc' });
              spawnParticles(actor.x, actor.y - d10.h * 0.5, '#e879f9', 30, true);
              for (let k = 0; k < 6; k++) {
                projectiles.push({
                  kind: 'laser', pierce: true, hitIds: new Set(), owner: actor,
                  x: actor.x + actor.facing * (42 + k * 28),
                  y: actor.y - d10.h * 0.45 - (k - 2.5) * 28,
                  vx: actor.facing * (720 + k * 26),
                  vy: (k - 2.5) * 40,
                  r: 16, color: '#c084fc', bounces: 99, life: 1.9
                });
              }
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 480) {
                  e.stunTimer = Math.max(e.stunTimer || 0, 3.0);
                  damageEnemy(e, e.def.tier === 'boss' ? 5 : 4, '🔮 紫韻星辰・蘑菇幻境爆發！', actor);
                }
              }
              for (const pl of getAlivePlayers()) {
                pl.hasShield = true;
                addFloatText(pl.x, pl.y - 95, '🔮🍄 紫韻幻境守護！', '#e9d5ff');
              }
              showToast('🔮 芳發動【紫韻星辰・蘑菇幻境爆發】！星光蘑菇彈幕橫掃並震暈敵人，展開 8.5 秒幻境無敵！');
            } else if (hk === 'hero11') {
              // 卉（城堡公主）：薔薇星冠・皇家聖光審判（8道粉金星光劍雨＋彈幕變金幣＋震暈3.5秒＋全隊護盾）
              const d11 = getPlayerDims(actor);
              shockwaves.push({ x: actor.x, y: actor.y - d11.h * 0.5, r: 26, maxR: 440, alpha: 1, color: '#f472b6' });
              shockwaves.push({ x: actor.x, y: actor.y - d11.h * 0.5, r: 14, maxR: 320, alpha: 0.95, color: '#fde047' });
              spawnParticles(actor.x, actor.y - d11.h * 0.5, '#f9a8d4', 24, true);
              spawnParticles(actor.x, actor.y - d11.h * 0.5, '#fde047', 20, true);
              for (let k = 0; k < 8; k++) {
                projectiles.push({
                  kind: 'laser', pierce: true, hitIds: new Set(), owner: actor,
                  x: actor.x + actor.facing * (38 + k * 24),
                  y: actor.y - d11.h * 0.48 - (k - 3.5) * 24,
                  vx: actor.facing * (760 + k * 24),
                  vy: (k - 3.5) * 34,
                  r: 17, color: (k % 2 === 0 ? '#f472b6' : '#fde047'), bounces: 99, life: 2.0
                });
              }
              for (let i = bossAttacks.length - 1; i >= 0; i--) {
                const ba = bossAttacks[i];
                coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
                spawnParticles(ba.x, ba.y, '#fde047', 6);
                bossAttacks.splice(i, 1);
              }
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 520) {
                  e.stunTimer = Math.max(e.stunTimer || 0, 3.5);
                  damageEnemy(e, e.def.tier === 'boss' ? 5 : 4, '👑 薔薇星冠・皇家聖光審判！', actor);
                }
              }
              for (const pl of getAlivePlayers()) {
                pl.hasShield = true;
                addFloatText(pl.x, pl.y - 95, '👑✨ 薔薇星冠守護！', '#fbcfe8');
              }
              showToast('👑 卉發動【薔薇星冠・皇家聖光審判】！8道粉金星光劍雨橫掃、彈幕化為金幣，展開 9 秒聖光無敵！');
            } else if (hk === 'hero12') {
              // 翊（排球王牌）：蒼穹飛翼・雷霆流星殺球（6顆貫穿彈地火焰排球＋彈幕變金幣＋震暈3.5秒＋全隊護盾）
              const d12 = getPlayerDims(actor);
              shockwaves.push({ x: actor.x, y: actor.y - d12.h * 0.5, r: 28, maxR: 460, alpha: 1, color: '#38bdf8' });
              shockwaves.push({ x: actor.x, y: actor.y - d12.h * 0.5, r: 16, maxR: 340, alpha: 0.95, color: '#facc15' });
              spawnParticles(actor.x, actor.y - d12.h * 0.5, '#38bdf8', 24, true);
              spawnParticles(actor.x, actor.y - d12.h * 0.5, '#facc15', 22, true);
              for (let k = 0; k < 6; k++) {
                projectiles.push({
                  kind: 'fireball', isVolleyBall: true, pierce: true, hitIds: new Set(), owner: actor,
                  x: actor.x + actor.facing * (44 + k * 28),
                  y: actor.y - d12.h * 0.58 - (k % 3) * 26,
                  vx: actor.facing * (640 + k * 28),
                  vy: -240 - (k % 3) * 60,
                  r: 22, color: '#f97316', bounces: 7, life: 2.8, animTime: k * 0.15
                });
              }
              for (let i = bossAttacks.length - 1; i >= 0; i--) {
                const ba = bossAttacks[i];
                coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
                spawnParticles(ba.x, ba.y, '#fde047', 6);
                bossAttacks.splice(i, 1);
              }
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 540) {
                  e.stunTimer = Math.max(e.stunTimer || 0, 3.5);
                  damageEnemy(e, e.def.tier === 'boss' ? 5 : 4, '🏐⚡ 蒼穹飛翼・雷霆流星殺球！', actor);
                }
              }
              for (const pl of getAlivePlayers()) {
                pl.hasShield = true;
                addFloatText(pl.x, pl.y - 95, '🏐⚡ 蒼穹飛翼守護！', '#7dd3fc');
              }
              showToast('🏐 翊發動【蒼穹飛翼・雷霆流星殺球】！6顆火焰排球流星橫掃、彈幕化為金幣，展開 9 秒蒼穹無敵！');
            } else if (hk === 'hero14') {
          // 🧹 萁（魔法少女）：萁星閃耀・彗星旋風大掃除！（3支巨大彗星掃帚橫掃＋6道星光流星雨＋清彈幕＋震暈3.5秒＋全隊護盾＋9秒彗星無敵）
          const d14 = getPlayerDims(actor);
          const dir14 = actor.facing || 1;
          bossAttacks = [];
          shockwaves.push({ x: actor.x, y: actor.y - d14.h * 0.5, r: 28, maxR: 520, alpha: 1, color: '#fde047' });
          shockwaves.push({ x: actor.x, y: actor.y - d14.h * 0.5, r: 16, maxR: 380, alpha: 0.95, color: '#c084fc' });
          spawnParticles(actor.x, actor.y - d14.h * 0.5, '#fde047', 36, true);
          spawnParticles(actor.x, actor.y - d14.h * 0.5, '#e879f9', 24, true);

          // 1) 釋放 3 支超巨大化「彗星魔法掃帚」扇形橫掃全場並清除沿途彈幕！
          const broomOffsets = [
            { dy: -110, vy: -40, r: 44, spd: 760 },
            { dy: -55,  vy: 0,   r: 56, spd: 820 },
            { dy: -10,  vy: 35,  r: 44, spd: 760 }
          ];
          for (const bs of broomOffsets) {
            projectiles.push({
              kind: 'laser',
              weaponKey: 'hero14',
              weaponMode: 'magicBroom',
              weaponCfg: HERO_WEAPONS.hero14,
              isMagicBroom: true,
              isGiantBroom: true,
              isUltBroom: true,
              clearsBossAttacks: true,
              pierce: true,
              blockBullets: true,
              hitIds: new Set(),
              owner: actor,
              dir: dir14,
              x: actor.x + dir14 * 46,
              y: actor.y + bs.dy,
              vx: dir14 * bs.spd,
              vy: bs.vy,
              r: bs.r,
              color: '#fde047',
              bounces: 0,
              life: 2.6,
              age: 0,
              animTime: 0
            });
          }

          // 2) 召喚 6 道「🌟 萁星閃耀・流星雨」從高空斜落轟炸前方敵人！
          for (let m = 0; m < 6; m++) {
            projectiles.push({
              kind: 'fireball',
              owner: actor,
              isStarComet: true,
              x: actor.x + dir14 * (80 + m * 105),
              y: 90 - m * 28,
              vx: dir14 * 280,
              vy: 460,
              r: 20,
              color: m % 2 === 0 ? '#fde047' : '#e879f9',
              bounces: 2,
              life: 2.5
            });
          }

          // 3) 震暈場上敵人 3.5 秒並造成星光衝擊傷害 ＋ 全隊補護盾
          for (const en of enemies) {
            if (!en || en.dead || en.dying) continue;
            en.stunTimer = Math.max(en.stunTimer || 0, 3.5);
            damageEnemy(en, 6, '🧹🌟 彗星旋風大掃除 -6！', actor, false, { source: 'ult' });
          }
          for (const pl of players) {
            if (pl && !pl.koPlaying) {
              pl.hasShield = true;
              pl.shieldHp = Math.max(pl.shieldHp || 0, 1);
            }
          }
          addFloatText(actor.x, actor.y - d14.h - 24, '🧹🌟 萁星閃耀・彗星旋風大掃除！！', '#fde047');
          showToast('🧹🌟 萁發動【萁星閃耀・彗星旋風大掃除】！3 支巨大彗星掃帚＋星光流星雨橫掃全場，展開 9 秒彗星無敵！');
        } else if (hk === 'hero15') {
          // 🚀 豪哥（第一滴血）：第一滴血・煉獄火神轟炸！（3枚超巨型破盾RPG火箭＋6枚高空燃燒彈雨＋清彈幕＋震暈3.5秒＋全隊護盾＋9秒狂戰無敵）
          const d15 = getPlayerDims(actor);
          const dir15 = actor.facing || 1;
          bossAttacks = [];
          shockwaves.push({ x: actor.x, y: actor.y - d15.h * 0.5, r: 30, maxR: 540, alpha: 1, color: '#ef4444' });
          shockwaves.push({ x: actor.x, y: actor.y - d15.h * 0.5, r: 18, maxR: 400, alpha: 0.95, color: '#facc15' });
          spawnParticles(actor.x, actor.y - d15.h * 0.5, '#ef4444', 36, true);
          spawnParticles(actor.x, actor.y - d15.h * 0.5, '#f97316', 28, true);

          // 1) 齊射 3 枚超巨型破盾「烈焰 RPG 火箭彈」扇形橫掃全場並清除沿途彈幕
          const rocketOffsets = [
            { dy: -105, vy: -45, r: 38, spd: 800 },
            { dy: -55,  vy: 0,   r: 48, spd: 860 },
            { dy: -12,  vy: 35,  r: 38, spd: 800 }
          ];
          for (const rk of rocketOffsets) {
            projectiles.push({
              kind: 'laser',
              weaponKey: 'hero15',
              weaponMode: 'heavyBreak',
              weaponCfg: HERO_WEAPONS.hero15,
              clearsBossAttacks: true,
              pierce: true,
              breakShield: true,
              blockBullets: true,
              hitIds: new Set(),
              owner: actor,
              dir: dir15,
              x: actor.x + dir15 * 48,
              y: actor.y + rk.dy,
              vx: dir15 * rk.spd,
              vy: rk.vy,
              r: rk.r,
              color: '#ef4444',
              bounces: 0,
              life: 2.5,
              age: 0,
              animTime: 0
            });
          }

          // 2) 高空降下 6 枚「🔥 煉獄燃燒彈雨」轟炸前方
          for (let m = 0; m < 6; m++) {
            projectiles.push({
              kind: 'fireball',
              owner: actor,
              x: actor.x + dir15 * (85 + m * 105),
              y: 85 - m * 28,
              vx: dir15 * 300,
              vy: 480,
              r: 22,
              color: m % 2 === 0 ? '#ef4444' : '#facc15',
              bounces: 2,
              life: 2.5
            });
          }

          // 3) 震暈場上敵人 3.5 秒並造成烈焰爆破傷害 ＋ 全隊補護盾
          for (const en of enemies) {
            if (!en || en.dead || en.dying) continue;
            en.stunTimer = Math.max(en.stunTimer || 0, 3.5);
            damageEnemy(en, 7, '🚀🔥 煉獄火神轟炸 -7！', actor, false, { source: 'ult' });
          }
          for (const pl of players) {
            if (pl && !pl.koPlaying) {
              pl.hasShield = true;
              pl.shieldHp = Math.max(pl.shieldHp || 0, 1);
            }
          }
          addFloatText(actor.x, actor.y - d15.h - 24, '🚀🔥 他們先動手的！第一滴血・煉獄火神轟炸！！', '#fde047');
          showToast('🚀🔥 豪哥：「他們先動手的！紅頭帶一綁，全場清空——第一滴血・煉獄火神轟炸！！」');
        } else if (hk === 'hero13') {
              // 宸（田徑飛毛腿）：超音速・蒼雷疾走（6道貫穿蒼雷電光波＋彈幕變金幣＋震暈3.5秒＋全隊護盾＋540極速碎磚）
              const d13 = getPlayerDims(actor);
              shockwaves.push({ x: actor.x, y: actor.y - d13.h * 0.5, r: 30, maxR: 500, alpha: 1, color: '#38bdf8' });
              shockwaves.push({ x: actor.x, y: actor.y - d13.h * 0.5, r: 16, maxR: 360, alpha: 0.95, color: '#fde047' });
              spawnParticles(actor.x, actor.y - d13.h * 0.5, '#38bdf8', 26, true);
              spawnParticles(actor.x, actor.y - d13.h * 0.5, '#fde047', 22, true);
              // 釋放 3 支誇張巨大化橢圓蒼雷巨棒（1 支超巨無霸主棒 ＋ 2 支上下對稱大型巨棒，橫掃 650px 並清除沿途彈幕！）
              const ultBatonSpecs = [
                { r: 66, rx: 325, ry: 110, dur: 1.68, arcSign: 1,  mega: true,  bonusDmg: 2, col: '#fde047', anim: 0 },
                { r: 46, rx: 285, ry: 138, dur: 1.48, arcSign: 1,  mega: false, bonusDmg: 1, col: '#38bdf8', anim: 0.18 },
                { r: 46, rx: 285, ry: 138, dur: 1.48, arcSign: -1, mega: false, bonusDmg: 1, col: '#38bdf8', anim: 0.36 }
              ];
              const ultStartX = actor.x + actor.facing * 42;
              const ultStartY = actor.y - d13.h * 0.56;
              for (const bs of ultBatonSpecs) {
                projectiles.push({
                  kind: 'laser',
                  isRelayBaton: true,
                  isUltBaton: true,
                  isUltMegaBaton: bs.mega,
                  clearsBossAttacks: true,
                  pierce: true,
                  hitIds: new Set(),
                  owner: actor,
                  dir: actor.facing,
                  arcSign: bs.arcSign,
                  anchorX: ultStartX,
                  anchorY: ultStartY,
                  rx: bs.rx,
                  ry: bs.ry,
                  orbitTime: 0,
                  orbitDur: bs.dur,
                  returnPhase: false,
                  bonusDmg: bs.bonusDmg,
                  x: ultStartX,
                  y: ultStartY,
                  vx: actor.facing * 920,
                  vy: 0,
                  r: bs.r,
                  color: bs.col,
                  bounces: 99,
                  life: bs.dur + 0.6,
                  animTime: bs.anim
                });
              }
              for (let i = bossAttacks.length - 1; i >= 0; i--) {
                const ba = bossAttacks[i];
                coins.push({ x: ba.x, y: ba.y, r: 16, collected: false, bob: i * 0.4 });
                spawnParticles(ba.x, ba.y, '#38bdf8', 6);
                bossAttacks.splice(i, 1);
              }
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 560) {
                  e.stunTimer = Math.max(e.stunTimer || 0, 3.5);
                  damageEnemy(e, e.def.tier === 'boss' ? 5 : 4, '⚡ 超音速・蒼雷疾走！', actor);
                }
              }
              for (const pl of getAlivePlayers()) {
                pl.hasShield = true;
                addFloatText(pl.x, pl.y - 95, '⚡💙 蒼雷極速守護！', '#7dd3fc');
              }
              showToast('⚡ 宸發動【超音速・蒼雷疾走】！超巨大化蒼雷接力棒橢圓橫掃 650px、彈幕化為金幣，展開 9 秒 540 極速音爆無敵！');
            } else if (hk === 'hero5') {
              showToast('🌀 佑佑變身超音速戰鬥陀螺！510 極速狂飆撞碎紅磚！');
            } else if (hk === 'hero4') {
              for (const e of enemies) {
                if (!e.dead && !e.dying && Math.abs(e.x - actor.x) < 520) {
                  damageEnemy(e, e.def.tier === 'boss' ? 4 : 4, '🎨 靈感大爆發！', actor);
                }
              }
              showToast('🖌️ 喬喬萬色調色盤・靈感大爆發！520px 內敵人全數重創震飛！');
            } else {
              showToast(`⚡ ${actor.hero.name}・${actor.hero.ultName} 啟動！橫掃全場！`);
            }
          }
          flashAlpha = 0.85;
          shakeTime = 0.35;
          updateBgmVolume();
          updateHud();
        }
        return;
      }

      // 🥊 Stage 106 格鬥招式慢動作（波動拳／昇龍拳氣勢慢鏡）
      if (typeof isPkArenaStage === 'function' && isPkArenaStage() && typeof pkState !== 'undefined' && (pkState.slowMoTimer || 0) > 0) {
        pkState.slowMoTimer = Math.max(0, pkState.slowMoTimer - dt);
        dt = dt * (pkState.slowMoScale || 0.4);
      }

      if (gameState === 'bossIntro') {
        bossIntroTimer -= dt;
        if (bossIntroTimer <= 0) {
          gameState = 'playing';
          if (isBossActionMode()) applyPreBossScholarBuff();
          updateBgmVolume();
          updateBossHud();
        }
        return;
      }

      if (gameState === 'bossCutin') {
        bossCutIn.timer -= dt;
        if (bossCutIn.timer <= 0) {
          bossCutIn.active = false;
          gameState = 'playing';
          if (bossRef) triggerBossAnim(bossRef, 'super', 0.85);
          openQuiz('bossUlt', null, getLocalPlayer() || players[0]);
        }
        return;
      }

      if (gameState === 'flag') {
        updateFlagAnim(dt);
        updateParticlesAndTexts(dt);
        return;
      }

      if (gameState === 'castleEnd') {
        updateCastleEnding(dt);
        updateParticlesAndTexts(dt);
        return;
      }

      if (gameState !== 'playing' || !players.length) return;

      // 秘密金幣水管密室專屬更新迴圈
      if (bonusRoom.active) {
        updateBonusRoom(dt);
        updateParticlesAndTexts(dt);
        updateDynamicHud();
        return;
      }

      // 第 5 關（2-1）藤蔓雲端天堂專屬更新迴圈
      if (w2CloudRoom.active) {
        updateW2CloudRoom(dt);
        updateParticlesAndTexts(dt);
        updateDynamicHud();
        return;
      }

      // 若全部玩家都在 KO 播放中
      const allKo = players.every((p) => p.koPlaying);
      if (allKo) {
        let maxKo = 0;
        for (const p of players) {
          p.koTimer -= dt;
          p.vy += GRAVITY * dt;
          p.y = Math.min(GROUND_Y, p.y + p.vy * dt);
          if (p.koTimer > maxKo) maxKo = p.koTimer;
        }
        updateParticlesAndTexts(dt);
        if (maxKo <= 0) {
          showEndModal(false, players[0].koReason || '向日葵英雄倒下了，再接再厲！');
        }
        return;
      }

      if (typeof isBossPinataStage === 'function' && isBossPinataStage() && typeof bossPinataState !== 'undefined' && bossPinataState.endAtMs > 0) {
        timeLeft = Math.max(0, (bossPinataState.endAtMs - Date.now()) / 1000);
      } else {
        timeLeft -= dt;
      }
      const isTimedPartyMode = (typeof isPartyStage === 'function' && isPartyStage());
      if (timeLeft <= 0) {
        timeLeft = 0;
        if (!isTimedPartyMode) {
          updateHud();
          for (const p of players) {
            p.inBubble = false;
            p.koPlaying = true;
            p.koTimer = 0.9;
            p.koReason = '時間到！300 秒挑戰結束！';
            p.vy = -220;
          }
          playGameOverMusic();
          return;
        }
      }

      // 更新動態移動平台與彈簧壓縮動畫
      for (const mp of movingPlatforms) {
        mp.prevX = mp.x;
        mp.prevY = mp.y;
        mp.phase += dt * mp.speed;
        if (mp.axis === 'x') mp.x = mp.baseX + Math.sin(mp.phase) * mp.range;
        else mp.y = mp.baseY + Math.sin(mp.phase) * mp.range;
        mp.dx = mp.x - mp.prevX;
        mp.dy = mp.y - mp.prevY;
      }
      for (const sp of springs) {
        if (sp.compress > 0) sp.compress = Math.max(0, sp.compress - dt * 4.5);
      }

      // 更新第 11 關（3-3）經典天平滑輪升降梯（踩一邊降、另一邊升！）
      const aliveForLifts = getAlivePlayers();
      for (const bl of balanceLifts) {
        bl.dy1 = 0;
        bl.dy2 = 0;
        if (bl.detached) {
          bl.y1 += 260 * dt;
          bl.y2 += 260 * dt;
          bl.detachTimer -= dt;
          if (bl.detachTimer <= 0) {
            bl.detached = false;
            bl.y1 = bl.initY1 || 400;
            bl.y2 = bl.initY2 || 330;
            bl.vy = 0;
          }
          continue;
        }
        let wLeft = 0, wRight = 0;
        for (const pl of aliveForLifts) {
          const pd = getPlayerDims(pl);
          if (pl.onGround && Math.abs(pl.y - bl.y1) <= 10 && pl.x + pd.w * 0.35 > bl.x1 && pl.x - pd.w * 0.35 < bl.x1 + bl.w1) wLeft += 1;
          if (pl.onGround && Math.abs(pl.y - bl.y2) <= 10 && pl.x + pd.w * 0.35 > bl.x2 && pl.x - pd.w * 0.35 < bl.x2 + bl.w2) wRight += 1;
        }
        if (bl.isBossScale && w3_3TrialActive && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w3_3BossSide === 0) wLeft += 1.4;
          else wRight += 1.4;
        }
        const diff = wLeft - wRight;
        if (diff !== 0) {
          const targetVy = diff * (bl.isBossScale ? 72 : 128);
          bl.vy += (targetVy - bl.vy) * Math.min(1, dt * 6);
        } else {
          bl.vy *= Math.pow(0.05, dt);
          if (Math.abs(bl.vy) < 4) bl.vy = 0;
        }
        const prev1 = bl.y1, prev2 = bl.y2;
        bl.y1 = Math.max(bl.minY, Math.min(bl.maxY, bl.y1 + bl.vy * dt));
        bl.y2 = Math.max(bl.minY, Math.min(bl.maxY, bl.y2 - bl.vy * dt));
        bl.dy1 = bl.y1 - prev1;
        bl.dy2 = bl.y2 - prev2;
        if (!bl.isBossScale && ((bl.y1 >= bl.maxY && diff > 0) || (bl.y2 >= bl.maxY && diff < 0))) {
          bl.detached = true;
          bl.detachTimer = 3.2;
          playSfx('brick');
          addFloatText(bl.x1 + bl.w1 * 0.5, bl.y1 - 18, '⚠️ 繩索脫落！快跳！', '#fb7185');
        }
      }

      // 更新第2關循環升降電梯與水管食人花
      for (const el of elevators) {
        el.prevY = el.y;
        el.y += el.dir * el.vy * dt;
        if (el.dir > 0 && el.y > el.maxY) {
          el.y = el.minY;
          el.dy = 0;
        } else if (el.dir < 0 && el.y < el.minY) {
          el.y = el.maxY;
          el.dy = 0;
        } else {
          el.dy = el.y - el.prevY;
        }
      }

      const aliveForPlants = getAlivePlayers();
      for (const pp of piranhaPlants) {
        if (pp.dead) continue;
        const nearestP = getNearestAlivePlayer(pp.x);
        if (nearestP) {
          pp.facing = nearestP.x < pp.x ? -1 : 1;
        } else if (!pp.facing) {
          pp.facing = -1;
        }
        pp.phase += dt * 2.1;
        const rawWave = Math.sin(pp.phase);
        const playerNearTop = aliveForPlants.some((pl) => Math.abs(pl.x - pp.x) < 62 && pl.y <= pp.baseY + 12);
        if (pp.rise <= 0.05 && playerNearTop) {
          pp.rise = 0;
        } else {
          pp.rise = Math.max(0, rawWave);
        }
      }

      const solids = [
        ...pipes.map((p) => ({ x: p.x, y: (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h, w: p.w, h: p.h, pipeRef: p })),
        ...billBlasters.filter((bl) => bl.active !== false).map((bl) => ({ x: bl.x, y: bl.y, w: bl.w, h: bl.h })),
        ...stairs,
        ...ceilingBlocks,
        ...blocks.filter((b) => !b.broken && (!b.hidden || b.revealed))
      ];
      if (exitPipe) {
        solids.push({ x: exitPipe.x, y: exitPipe.y, w: exitPipe.w, h: exitPipe.h });
      }

      // 逐一更新所有玩家（含泡泡救援與連線隊友平滑插值）
      for (const p of players) {
        if (p.isRemote) {
          updateRemoteCoopPlayer(p, dt);
          continue;
        }
        if (p.koPlaying) continue;

        if (p.inBubble) {
          const ally = players.find((o) => o !== p && !o.koPlaying && !o.inBubble);
          if (!ally) continue;
          p.bubbleTimer -= dt;
          const targetX = ally.x - ally.facing * 58;
          const targetY = Math.max(170, ally.y - 98);
          p.x += (targetX - p.x) * Math.min(1, dt * 3.8);
          p.y += (targetY - p.y) * Math.min(1, dt * 3.8);
          const allyDims = getPlayerDims(ally);
          const touched = Math.hypot(ally.x - p.x, (ally.y - allyDims.h * 0.5) - p.y) < 62;
          const autoPop = p.bubbleTimer <= 0 && !isOverPit(ally.x);
          if (touched || autoPop) {
            p.inBubble = false;
            const resStats = getPlayerCombatStats(p);
            p.maxHp = resStats.maxHp;
            p.hp = Math.max(Math.round(resStats.maxHp * 0.7), Number(p.hp || 0));
            p.x = ally.x;
            p.y = Math.min(GROUND_Y, ally.y - 20);
            p.vy = -240;
            p.invulnTimer = 2.2;
            p.jumpsLeft = 2;
            playSfx('powerup');
            spawnParticles(p.x, p.y - 24, '#7dd3fc', 16, true);
            addFloatText(p.x, p.y - 70, `🫧 ${p.label} 救援成功！`, '#38bdf8');
            updateHud();
          }
          continue;
        }

        p.visualScale += (p.targetScale - p.visualScale) * Math.min(1, dt * 10);
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.starTimer > 0) {
          p.starTimer = Math.max(0, p.starTimer - dt);
          if (Math.random() < 0.45) {
            const cols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80'];
            spawnParticles(p.x + (Math.random() - 0.5) * 30, p.y - Math.random() * 60, cols[Math.floor(Math.random() * cols.length)], 1);
          }
          if (p.starTimer <= 0 && starMusicPlaying && !hasAnyStarPlayer()) {
            stopStarMusic(true);
            playBgm(false);
          }
        }
        if (p.stompGraceTimer > 0) p.stompGraceTimer = Math.max(0, p.stompGraceTimer - dt);
        if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
        if (p.grenadeCd > 0) p.grenadeCd = Math.max(0, p.grenadeCd - dt);
        if (p.meleeCooldown > 0) p.meleeCooldown = Math.max(0, p.meleeCooldown - dt);
        if (p.headbuttCd > 0) p.headbuttCd = Math.max(0, p.headbuttCd - dt);
        if (p.sunflowerBuffTimer > 0) {
          p.sunflowerBuffTimer = Math.max(0, p.sunflowerBuffTimer - dt);
          if (p.sunflowerBuffTimer === 0) updateHud();
        }
        if (p.ultCooldown > 0) {
          const prevSec = Math.ceil(p.ultCooldown);
          p.ultCooldown = Math.max(0, p.ultCooldown - dt);
          if (Math.ceil(p.ultCooldown) !== prevSec) updateHud();
        }
        if (p.atkAnimTimer > 0) p.atkAnimTimer = Math.max(0, p.atkAnimTimer - dt);
        if (p.dropTimer > 0) p.dropTimer = Math.max(0, p.dropTimer - dt);
        if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
        if (p.allyBounceCd > 0) p.allyBounceCd = Math.max(0, p.allyBounceCd - dt);
        if (p.ultBurstTimer > 0) {
          p.ultBurstTimer = Math.max(0, p.ultBurstTimer - dt);
        }
        if (p.afterimages && p.afterimages.length > 0) {
          for (let ai = p.afterimages.length - 1; ai >= 0; ai--) {
            p.afterimages[ai].alpha -= dt * (p.afterimages[ai].decay || 3.4);
            if (p.afterimages[ai].alpha <= 0) p.afterimages.splice(ai, 1);
          }
        }
        // 紙娃娃氣場／足跡特效粒子（本地與連線隊友共用函式）
        emitCosmeticAuraParticles(p, dt);

        if (p.spTimer > 0) {
          p.spTimer = Math.max(0, p.spTimer - dt);
          // 第二階段黃金覺醒：持續升騰金焰氣場粒子＋移動殘影
          p.auraParticleCd = (p.auraParticleCd || 0) - dt;
          if (p.auraParticleCd <= 0) {
            p.auraParticleCd = 0.055;
            const dNow = getPlayerDims(p);
            particles.push({
              x: p.x + (Math.random() - 0.5) * dNow.w * 1.15,
              y: p.y - Math.random() * dNow.h * 0.85,
              vx: (Math.random() - 0.5) * 45 - p.vx * 0.12,
              vy: -95 - Math.random() * 110,
              size: 4 + Math.random() * 5,
              color: Math.random() < 0.55 ? '#fde047' : (p.hero.color || '#f97316'),
              life: 0.32 + Math.random() * 0.22,
              maxLife: 0.54
            });
          }
          p.afterimageCd = (p.afterimageCd || 0) - dt;
          if (p.afterimageCd <= 0 && (Math.abs(p.vx) > 65 || Math.abs(p.vy) > 90 || p.ultBurstTimer > 0)) {
            p.afterimageCd = p.ultBurstTimer > 0 ? 0.045 : 0.065;
            p._captureAfterimage = true;
          }
          // 神筆小馨馨大招期間持續在腳下補畫彩虹橋
          if (p.hero.key === 'hero6') {
            const hasNearby = rainbowBridges.some((rb) => p.x + 80 > rb.x && p.x + 80 < rb.x + rb.w && Math.abs(rb.y - Math.min(GROUND_Y - 14, p.y + 6)) < 60);
            if (!hasNearby) {
              rainbowBridges.push({ x: p.x - 20, y: Math.min(GROUND_Y - 14, p.y + 6), w: 240, h: 18, life: 6.5, maxLife: 6.5 });
            }
          }
          if (p.spTimer === 0) updateHud();
        }

        const pk = playerKeys[p.slot];
        const pj = joyInputs[p.slot];
        const holdingDown = p.quizShield ? false : !!(pk.down || pj.y > 0.55);
        const moveAxis = p.quizShield ? 0 : ((pk.right ? 1 : 0) - (pk.left ? 1 : 0) + (Math.abs(pj.x) > 0.15 ? pj.x : 0));
        const clampedMove = Math.max(-1, Math.min(1, moveAxis));
        const pCosCombat = getPlayerCombatStats(p);
        if (pCosCombat.regen > 0 && !p.koPlaying && !p.inBubble && p.hp < pCosCombat.maxHp) {
          p.regenTimer = (p.regenTimer ?? 5.0) - dt;
          if (p.regenTimer <= 0) {
            p.regenTimer = 5.0;
            healPlayer(p, pCosCombat.regen, `🏆 聖光回血 +${pCosCombat.regen}`);
            updateHud();
          }
        }
        const heroBase = (p.hero.speed || 345) + (pCosCombat.spdBonus || 0);
        const baseSpd = p.starTimer > 0 ? Math.max(450, heroBase + 85) : heroBase;
        const rawMaxSpeed = p.spTimer > 0 ? (p.hero.key === 'hero13' ? 540 : (p.hero.key === 'hero5' ? 510 : Math.max(440, heroBase + 75))) : baseSpd;
        if ((p.inkSlowTimer || 0) > 0) p.inkSlowTimer = Math.max(0, p.inkSlowTimer - dt);
        const inkMult = (p.inkSlowTimer || 0) > 0 ? 0.56 : 1.0;
        const maxSpeed = Math.round((inUnderwaterSection ? rawMaxSpeed * 0.74 : rawMaxSpeed) * inkMult);

        // 經典瑪利歐蹲下動作：在地面按「下」（S / ↓ / 搖桿往下）即可壓低身姿閃避火焰攻擊
        const wasCrouching = !!p.crouching;
        p.crouching = holdingDown && p.onGround && p.spTimer <= 0 && !inUnderwaterSection;
        if (p.crouching && !wasCrouching) {
          spawnParticles(p.x, p.y, '#e2e8f0', 4);
        }
        const targetCrouch = p.crouching ? 1 : 0;
        p.crouchLerp = (p.crouchLerp || 0) + (targetCrouch - (p.crouchLerp || 0)) * Math.min(1, dt * 18);
        if (p.crouching) {
          p.crouchAnimTime = (p.crouchAnimTime || 0) + dt * 6;
        } else {
          p.crouchAnimTime = 0;
        }

        if (inUnderwaterSection) {
          if (p.swimStrokeTimer > 0) {
            p.swimStrokeTimer = Math.max(0, p.swimStrokeTimer - dt);
            p.swimAnimTime = (p.swimAnimTime || 0) + dt * 11;
          } else if (Math.abs(clampedMove) > 0.1) {
            p.swimAnimTime = (p.swimAnimTime || 0) + dt * 6.5;
          } else {
            p.swimAnimTime = (p.swimAnimTime || 0) + dt * 3.2;
          }
        }

        if (p.crouching) {
          // 蹲下時自動煞車停穩（避免觸控搖桿往下拉時誤滑進熔岩），但仍可左右轉向
          p.vx *= Math.pow(0.0015, dt);
          if (Math.abs(p.vx) < 8) p.vx = 0;
          if (Math.abs(clampedMove) > 0.25) p.facing = clampedMove > 0 ? 1 : -1;
        } else {
          p.vx = clampedMove * maxSpeed;
          if (Math.abs(clampedMove) > 0.1) {
            p.facing = clampedMove > 0 ? 1 : -1;
            p.runTime += dt * (p.spTimer > 0 ? 13 : 10);
          }
        }

        if (holdingDown) {
          p.dropTimer = 0.22;
          if (!p.onGround && p.vy < 420) p.vy += 900 * dt;
        }

        const dims = getPlayerDims(p);
        const prevX = p.x;
        const prevY = p.y;

        p.x += p.vx * dt;
        const baseMinX = bossArenaLocked ? BOSS_ARENA_MIN_X : 28;
        const baseMaxX = bossArenaLocked ? BOSS_ARENA_MAX_X : (LEVEL_WIDTH - 40);
        const minX = gameMode === 2 ? Math.max(baseMinX, camX + 34) : baseMinX;
        const maxX = gameMode === 2 ? Math.min(baseMaxX, camX + VIEW_W - 34) : baseMaxX;
        if (p.x < minX) p.x = minX;
        if (p.x > maxX) p.x = maxX;

        const bumpH = Math.min(dims.h, 96);
        for (const s of solids) {
          // 磚塊下方走過寬容：只要角色腳底位於磚塊底緣下方（含變大／巨人狀態），皆可順暢走入磚塊底下不卡側邊
          const isQOrBrick = (s.type === 'brick' || s.type === 'qblock' || s.type === 'hiddenCoin');
          const isBrickUnderpass = isQOrBrick && (
            (p.y - bumpH) >= s.y + s.h - 24 ||
            p.y >= s.y + s.h + 48
          );
          if (!isBrickUnderpass && p.y > s.y + 10 && (p.y - dims.h) < s.y + s.h - 10) {
            if (p.x + dims.w * 0.45 > s.x && p.x - dims.w * 0.45 < s.x + s.w) {
              if (prevX <= s.x) p.x = s.x - dims.w * 0.45;
              else if (prevX >= s.x + s.w) p.x = s.x + s.w + dims.w * 0.45;
            }
          }
        }

        const wasOnGround = p.onGround;
        if (inUnderwaterSection) {
          const overWhirl = pits.some((pit) => pit.whirlpool && p.x > pit.x1 + 8 && p.x < pit.x2 - 8);
          p.vy += GRAVITY * (overWhirl ? 0.52 : 0.23) * dt;
          const maxSink = overWhirl ? 310 : 175;
          if (p.vy > maxSink) p.vy = maxSink;
          if (holdingDown && p.vy < 250) p.vy += 320 * dt;
          if (Math.random() < 0.04) {
            waterBubbles.push({
              x: p.x - camX + p.facing * 10,
              y: p.y - dims.h * 0.78,
              r: 2.5 + Math.random() * 3,
              vy: 52 + Math.random() * 35,
              phase: Math.random() * Math.PI * 2,
              temp: true
            });
          }
        } else {
          p.vy += GRAVITY * dt;
          if (p.hasBamboo) {
            if (p.bambooSfxCd > 0) p.bambooSfxCd = Math.max(0, p.bambooSfxCd - dt);
            if (p.onGround) {
              p.bambooFlying = false;
              if ((p.bambooFuel ?? 100) < 100) {
                p.bambooFuel = Math.min(100, (p.bambooFuel ?? 0) + 68 * dt);
              }
            } else {
              if (p.isHoldingJump && (p.bambooFuel ?? 0) > 0) {
                p.bambooFlying = true;
                // 按住跳躍平穩等速上升，容易精準控制高度
                p.vy += (-265 - p.vy) * Math.min(1, dt * 11.5);
                p.bambooFuel = Math.max(0, (p.bambooFuel ?? 100) - 25 * dt);
                if (p.bambooSfxCd <= 0) {
                  p.bambooSfxCd = 0.16;
                  playSfx('bamboo');
                }
                if (Math.random() < 0.32) {
                  spawnParticles(p.x + (Math.random() - 0.5) * 32, p.y - dims.h - 14, '#fef08a', 1);
                }
              } else {
                p.bambooFlying = false;
                // 沒按跳躍或電力耗盡時緩緩降落（電量歸零時略快一點提醒落地充電）
                const maxDescend = holdingDown ? 275 : ((p.bambooFuel ?? 0) > 0 ? 132 : 178);
                if (p.vy > maxDescend) p.vy = maxDescend;
              }
            }
            const bmSpd = p.bambooFlying ? 22 : (!p.onGround ? 12 : 5.5);
            p.bambooAnimTime = (p.bambooAnimTime || 0) + dt * bmSpd;
            if (p === (getLocalPlayer() || players[0])) {
              const bmEl = getCachedEl('hudBambooBadge');
              if (bmEl) {
                const bmPct = Math.round(p.bambooFuel ?? 100);
                const wantBmTxt = `🚁 ${bmPct}%`;
                if (bmEl.textContent !== wantBmTxt) bmEl.textContent = wantBmTxt;
              }
            }
          } else if (p.hasWings) {
            if (p.wingFlapTimer > 0) p.wingFlapTimer = Math.max(0, p.wingFlapTimer - dt);
            if (p.wingHoldCd > 0) p.wingHoldCd = Math.max(0, p.wingHoldCd - dt);
            if (!p.onGround) {
              // 持續按住跳躍鍵也會規律自動拍翅飛翔（兼顧連點與觸控長按）
              if (p.isHoldingJump && p.wingHoldCd <= 0 && p.vy > -180) {
                p.vy = -410;
                p.wingFlapTimer = 0.26;
                p.wingHoldCd = 0.22;
                playSfx('jump');
                spawnParticles(p.x - p.facing * 10, p.y - dims.h * 0.55, '#38bdf8', 4);
              }
              // 沒按跳躍時：魔法翅膀自動張開緩緩降落
              const maxGlideVy = holdingDown ? 260 : 125;
              if (p.vy > maxGlideVy) {
                p.vy = maxGlideVy;
                if (Math.random() < 0.22) spawnParticles(p.x + (Math.random() - 0.5) * 26, p.y - dims.h * 0.55, '#bae6fd', 1);
              }
            }
          } else if (p.hero.key === 'hero1' && !p.onGround && p.vy > 150 && p.isHoldingJump) {
            // 小睿睿天賦：空中長按跳躍鍵可紅色披風緩降滑翔
            p.vy = Math.min(p.vy, 175);
            if (Math.random() < 0.25) spawnParticles(p.x - p.facing * 14, p.y - dims.h * 0.5, '#38bdf8', 1);
          }
        }
        if (p.hasWings) {
          const wingAnimSpeed = (p.wingFlapTimer > 0 || (!p.onGround && p.vy < -60)) ? 14 : (!p.onGround ? 7.5 : 3.8);
          p.wingAnimTime = (p.wingAnimTime || 0) + dt * wingAnimSpeed;
        }
        p.y += p.vy * dt;
        if (inUnderwaterSection) {
          const waterTopLimit = 114 + dims.h;
          if (p.y < waterTopLimit) {
            p.y = waterTopLimit;
            if (p.vy < 0) p.vy = 0;
          }
        } else if (p.hasWings || p.hasBamboo) {
          const skyTopLimit = inUndergroundSection ? (140 + dims.h) : (48 + dims.h);
          if (p.y < skyTopLimit) {
            p.y = skyTopLimit;
            if (p.vy < 0) p.vy = 0;
          }
        }
        p.onGround = false;

        if (!isOverPit(p.x) && p.y >= GROUND_Y && prevY <= GROUND_Y + 24 && p.vy >= 0) {
          p.y = GROUND_Y;
          p.vy = 0;
          p.onGround = true;
        }

        if (p.y > VIEW_H + 80) {
          const fallMsg = (currentStage === 6 || currentStage === 26)
            ? `${p.hero.name} 被深海漩渦捲進海底深淵了！`
            : ((currentStage === 7 || currentStage === 27)
              ? `${p.hero.name} 掉進飛魚大海了！`
              : ((isCastleStage())
              ? `${p.hero.name} 掉進滾燙熔岩池了！`
              : ((currentStage === 3 || currentStage === 11 || currentStage === 15 || currentStage === 19 || currentStage === 23)
                ? (currentStage === 23 ? `${p.hero.name} 墜落進星夜深谷了！` : `${p.hero.name} 掉進高空深谷了！`)
                : ((currentStage === 2 || currentStage === 14)
                  ? `${p.hero.name} 掉進地下深淵了！`
                  : ((currentStage === 17 || currentStage === 18) ? `${p.hero.name} 掉進雪原深溝了！` : `${p.hero.name} 掉進操場大洞了！`)))));
          triggerPlayerKO(p, fallMsg);
          continue;
        }

        if (p.vy >= 0 && p.dropTimer <= 0) {
          if ((p.contraDropTimer || 0) > 0) p.contraDropTimer = Math.max(0, p.contraDropTimer - dt);
        for (const plat of platforms) {
            if (plat.contraJungle && (p.contraDropTimer || 0) > 0) continue;
            if (p.x + dims.w * 0.38 > plat.x && p.x - dims.w * 0.38 < plat.x + plat.w) {
              if (prevY <= plat.y + 12 && p.y >= plat.y) {
                p.y = plat.y;
                if (plat.bouncyMushroom) {
                  const isGold = w4_3GoldMushroomTimer > 0;
                  p.vy = isGold ? -910 : -830;
                  p.onGround = false;
                  p.jumpsLeft = p.maxJumps;
                  if (isGold) p.invulnTimer = Math.max(p.invulnTimer, 0.85);
                  playSfx('spring');
                  spawnParticles(p.x, plat.y, isGold ? '#fde047' : '#f97316', 12, true);
                  addFloatText(p.x, plat.y - 24, isGold ? '🌟 黃金超級彈跳！' : '🍄 巨菇高跳！', isGold ? '#fde047' : '#fb923c');
                } else {
                  p.vy = 0;
                  p.onGround = true;
                }
              }
            }
          }
          // 踩上神筆小馨馨畫出的彩虹墨水橋
          for (const rb of rainbowBridges) {
            if (p.x + dims.w * 0.38 > rb.x && p.x - dims.w * 0.38 < rb.x + rb.w) {
              if (prevY <= rb.y + 14 && p.y >= rb.y) {
                p.y = rb.y;
                p.vy = 0;
                p.onGround = true;
              }
            }
          }
          // 踩上動態移動平台（跟隨平台位移）
          for (const mp of movingPlatforms) {
            if (p.x + dims.w * 0.38 > mp.x && p.x - dims.w * 0.38 < mp.x + mp.w) {
              if (prevY <= mp.y + 16 && p.y >= mp.y - 4) {
                p.y = mp.y;
                p.x += mp.dx;
                p.vy = 0;
                p.onGround = true;
              }
            }
          }
          // 踩上第2關連續循環升降電梯
          for (const el of elevators) {
            if (p.x + dims.w * 0.38 > el.x && p.x - dims.w * 0.38 < el.x + el.w) {
              if (prevY <= el.y + 18 && p.y >= el.y - 6) {
                p.y = el.y;
                p.vy = 0;
                p.onGround = true;
              }
            }
          }
          // 踩上第 11 關（3-3）天平滑輪升降梯雙平台
          for (const bl of balanceLifts) {
            if (p.x + dims.w * 0.38 > bl.x1 && p.x - dims.w * 0.38 < bl.x1 + bl.w1) {
              if (prevY <= bl.y1 + 20 && p.y >= bl.y1 - 8) {
                p.y = bl.y1;
                p.vy = 0;
                p.onGround = true;
              }
            }
            if (p.x + dims.w * 0.38 > bl.x2 && p.x - dims.w * 0.38 < bl.x2 + bl.w2) {
              if (prevY <= bl.y2 + 20 && p.y >= bl.y2 - 8) {
                p.y = bl.y2;
                p.vy = 0;
                p.onGround = true;
              }
            }
          }
        }

        // 踩上操場彈簧跳箱（超高彈跳）
        for (const sp of springs) {
          const spTop = sp.y - sp.h;
          if (p.vy >= 0 && p.x + dims.w * 0.4 > sp.x && p.x - dims.w * 0.4 < sp.x + sp.w && prevY <= spTop + 18 && p.y >= spTop) {
            p.y = spTop;
            p.vy = sp.boostVy || -940;
            if (sp.boostVx) p.vx = sp.boostVx;
            p.onGround = false;
            p.jumpsLeft = Math.max(1, p.maxJumps - 1);
            sp.compress = 1.0;
            const isSuperSpring = (currentStage === 18 && w5_2SlamTimer > 0) || (currentStage === 23 && w6_3OverloadTimer > 0);
            if (isSuperSpring) {
              p.springSlamReady = true;
            }
            playSfx('spring');
            spawnParticles(sp.x + sp.w / 2, spTop, isSuperSpring ? '#38bdf8' : (sp.isW2Spring ? '#ef4444' : '#facc15'), 18, true);
            addFloatText(sp.x + sp.w / 2, spTop - 18, isSuperSpring ? '⚡ 超充能流星扣殺！砸向魔王！' : (sp.label || '🦘 超級彈跳！'), '#fde047');
          }
        }

        // 頂到空中隱藏金幣磚（相容變大／巨人與偏低磚塊）
        if (p.vy < 0) {
          for (const blk of blocks) {
            if (!blk.hidden || blk.revealed || blk.broken) continue;
            if (p.x + dims.w * 0.46 > blk.x && p.x - dims.w * 0.46 < blk.x + blk.w) {
              const stdHit = (prevY - bumpH) >= blk.y + blk.h - 26 && (p.y - bumpH) <= blk.y + blk.h + 4;
              const lowHit = prevY >= blk.y + blk.h + 18 && (p.y - dims.h) <= blk.y + blk.h + 6 && p.y > blk.y + 8;
              if (stdHit || lowHit) {
                const safePushY = blk.y + blk.h + bumpH;
                p.y = (!isOverPit(p.x) && safePushY > GROUND_Y) ? GROUND_Y : Math.max(p.y, safePushY);
                p.vy = 60;
                hitBlockFromBelow(blk, p);
              }
            }
          }
        }

        for (const s of solids) {
          const hitHalfW = (s.type === 'qblock' || s.type === 'brick') ? dims.w * 0.46 : dims.w * 0.42;
          if (p.x + hitHalfW > s.x && p.x - hitHalfW < s.x + s.w) {
            if (p.vy >= 0 && prevY <= s.y + 14 && p.y >= s.y) {
              p.y = s.y;
              p.vy = 0;
              p.onGround = true;
            } else if (p.vy < 0) {
              const isInteractiveBlock = (s.type === 'qblock' || s.type === 'brick');
              const isActiveQBlock = (s.type === 'qblock' && (!s.used || s.comeback || s.bossCannon || s.bossSealKey || s.bossRevealStar || s.bossWeightQuiz || s.bossFrostSwitch || s.bossLightning || s.bossWarpJam || s.bossWindFan || s.bossMazeRune || s.bossRadar || s.bossSpringSlam || s.bossSkyBeacon || s.bossClockReverse || s.bossMirrorLight || s.bossValve || s.bossCoil || s.bossAnvil || s.bossBell71 || s.bossSonar72 || s.bossNet73 || s.bossCompass74 || s.w84Crystal));
              const stdHeadBump = (prevY - bumpH) >= s.y + s.h - (isInteractiveBlock ? 26 : 16) && (p.y - bumpH) <= s.y + s.h + (isInteractiveBlock ? 4 : 0);
              const lowQBlockBump = isActiveQBlock && prevY >= s.y + s.h + 18 && (p.y - dims.h) <= s.y + s.h + 6 && p.y > s.y + 8;
              if (stdHeadBump || lowQBlockBump) {
                const safePushY = s.y + s.h + bumpH;
                p.y = (!isOverPit(p.x) && safePushY > GROUND_Y) ? GROUND_Y : Math.max(p.y, safePushY);
                p.vy = 60;
                if (isInteractiveBlock) {
                  hitBlockFromBelow(s, p);
                }
              }
            }
          }
        }

        // 佑佑戰鬥陀螺 ＆ 宸超音速蒼雷疾走大招：靠近即可震碎紅磚
        if (p.spTimer > 0 && (p.hero.key === 'hero5' || p.hero.key === 'hero13')) {
          for (const blk of blocks) {
            if (!blk.broken && blk.type === 'brick' && Math.abs(p.x - (blk.x + blk.w / 2)) < dims.w * 0.72 && Math.abs((p.y - dims.h * 0.5) - (blk.y + blk.h / 2)) < dims.h * 0.65) {
              blk.broken = true;
              score += 50;
              playSfx('brick');
              spawnParticles(blk.x + blk.w / 2, blk.y + blk.h / 2, p.hero.key === 'hero13' ? '#38bdf8' : '#b45309', 12, true);
              addFloatText(blk.x + blk.w / 2, blk.y - 8, p.hero.key === 'hero13' ? '⚡ 音爆碎磚 +50' : '🌀 陀螺碎磚 +50', p.hero.key === 'hero13' ? '#7dd3fc' : '#bef264');
            }
          }
        }

        // 落地重置連踩與跳躍次數，離地給予 0.11 秒土狼時間
        if (p.onGround) {
          if (p.springSlamReady && currentStage === 18) {
            p.springSlamReady = false;
            if (w5_2SlamTimer > 0 && bossRef && !bossRef.dead && !bossRef.dying && Math.abs(p.x - bossRef.x) < 220 && Math.abs(p.y - bossRef.y) < 170) {
              shakeTime = 0.38;
              flashAlpha = 0.45;
              spawnParticles(p.x, p.y, '#fde047', 24, true);
              shockwaves.push({ x: p.x, y: p.y, r: 16, maxR: 220, alpha: 0.95, color: '#f59e0b' });
              damageEnemy(bossRef, 5, '💥 超級彈跳扣殺 -5！', p);
            }
          }
          p.jumpsLeft = p.maxJumps;
          p.coyoteTimer = 0.11;
          p.stompCombo = 0;
          if (p.jumpBufferTimer > 0) {
            doJump(p);
          }
        } else if (wasOnGround && p.vy >= 0) {
          p.coyoteTimer = 0.11;
        }

        // 呈呈天賦 或 🛍️ 超級吸金磁鐵：吸引附近金幣與道具
        if (p.hero.key === 'hero3' || activeRunBuffs.magnet) {
          const magRange = (p.hero.key === 'hero3' && activeRunBuffs.magnet) ? 360 : (p.hero.key === 'hero3' ? 280 : 260);
          for (const c of coins) {
            if (c.collected) continue;
            const dx = p.x - c.x;
            const dy = (p.y - dims.h * 0.5) - c.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 4 && dist < magRange) {
              c.x += (dx / dist) * 400 * dt;
              c.y += (dy / dist) * 400 * dt;
            }
          }
          for (const pw of powerups) {
            const dx = p.x - pw.x;
            const dy = (p.y - dims.h * 0.5) - pw.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 4 && dist < 240) {
              pw.x += (dx / dist) * 240 * dt;
              pw.y += (dy / dist) * 240 * dt;
            }
          }
        }

        // 吃金幣
        for (const c of coins) {
          if (c.collected) continue;
          if (Math.hypot(p.x - c.x, (p.y - dims.h * 0.5) - c.y) < dims.w * 0.55 + c.r) {
            c.collected = true;
            coinCount++;
            score += 50;
            p.energy = Math.min(100, p.energy + (p.hero.key === 'hero3' ? 2.2 : 1.5));
            playSfx('coin');
            spawnParticles(c.x, c.y, '#facc15', 7);
            if (onlineCoop.inMatch && c._syncIdx !== undefined) {
              broadcastCoopAction('coin', { idx: c._syncIdx });
            }
            updateHud();
          }
        }

        // 連線組隊：本地存活玩家碰觸「遠端泡泡隊友」立即廣播救援！
        if (onlineCoop.inMatch && !p.isRemote && !p.inBubble && !p.koPlaying) {
          for (const rp of players) {
            if (!rp || !rp.isRemote || !rp.inBubble || rp.disconnected) continue;
            if (Math.hypot(p.x - rp.x, (p.y - dims.h * 0.5) - rp.y) < 74) {
              const nowMs = Date.now();
              if (!rp._lastRescueSent || nowMs - rp._lastRescueSent > 1200) {
                rp._lastRescueSent = nowMs;
                rp.inBubble = false;
                playSfx('powerup');
                spawnParticles(rp.x, rp.y - 24, '#7dd3fc', 18, true);
                addFloatText(rp.x, rp.y - 72, `🫧 已救援 ${rp.label}！`, '#4ade80');
                broadcastCoopAction('rescue', {
                  targetUid: rp.peerUid,
                  x: Math.round(p.x),
                  y: Math.round(p.y)
                });
              }
            }
          }
        }

        // 觸發向日葵存檔旗
        for (const cp of checkpoints) {
          if (!cp.activated && p.x >= cp.x - 16) {
            cp.activated = true;
            activeCheckpoint = cp;
            score += 150;
            playSfx('checkpoint');
            spawnParticles(cp.x, cp.y - 70, '#facc15', 22, true);
            addFloatText(cp.x, cp.y - 110, '🚩 存檔完成！+150', '#4ade80');
            showToast(`🚩 已啟動「${cp.label}」！倒下可從此處復活！`);
            updateHud();
          }
        }

        // 站在秘密水管或 8-4 正確迷宮水管上方按「下」傳送！
        if ((p.onGround || (currentStage === 32 && inUnderwaterSection)) && (pk.down || pj.y > 0.55)) {
          for (const pipe of pipes) {
            const pipeTop = (pipe.baseY !== undefined ? pipe.baseY : GROUND_Y) - pipe.h;
            if (pipe.secret && !pipe.entered) {
              if (Math.abs(p.y - pipeTop) < 10 && p.x > pipe.x + 8 && p.x < pipe.x + pipe.w - 8) {
                enterBonusRoom(pipe);
                return;
              }
            }
            if (currentStage === 33 && pipe.w91DivePipe && Math.abs(p.y - pipeTop) < 16 && p.x > pipe.x - 4 && p.x < pipe.x + pipe.w + 4) {
              playSfx('pipe');
              flashAlpha = 0.65;
              inUnderwaterSection = true;
              players.forEach((pl, idx) => {
                if (!pl.koPlaying) {
                  pl.inBubble = false;
                  pl.x = 920 + idx * 32;
                  pl.y = 300;
                  pl.vx = 0; pl.vy = -80;
                }
              });
              camX = Math.max(0, 920 - VIEW_W * 0.25);
              showToast('🌊 潛入 9-1 奇幻深海藍天！按跳躍鍵自由划水，小心倒掛水管與水中砲彈！', 3400);
              return;
            }
            if (currentStage === 32 && pipe.w84WarpToX && Math.abs(p.y - pipeTop) < 28 && p.x > pipe.x - 4 && p.x < pipe.x + pipe.w + 4) {
              playSfx('pipe');
              flashAlpha = 0.65;
              const toWater = !!pipe.w84ToWater;
              inUnderwaterSection = toWater;
              players.forEach((pl, idx) => {
                if (!pl.koPlaying) {
                  pl.inBubble = false;
                  pl.x = pipe.w84WarpToX + idx * 28;
                  pl.y = pipe.w84WarpToY || (GROUND_Y - 120);
                  pl.vx = 0; pl.vy = -120;
                }
              });
              camX = Math.max(0, pipe.w84WarpToX - VIEW_W * 0.25);
              score += 300;
              showToast(`🟢 鑽進 8-4 正確水管！前往【${pipe.w84Label || '下一區'}】！`, 3000);
              return;
            }
          }
        }

        // 第2關水管食人花碰撞判定
        for (const pp of piranhaPlants) {
          if (pp.dead || pp.rise <= 0.18) continue;
          const topY = pp.baseY - pp.h * pp.rise;
          if (Math.abs(p.x - pp.x) < dims.w * 0.4 + pp.w * 0.38 && p.y > topY + 6 && (p.y - dims.h) < pp.baseY) {
            if (p.spTimer > 0 || p.starTimer > 0) {
              pp.dead = true;
              score += 200;
              playSfx('stomp');
              spawnParticles(pp.x, topY + 20, '#ef4444', 14, true);
              addFloatText(pp.x, topY, '🌿 撞飛食人花！+200', '#fde047');
              updateHud();
            } else {
              hurtPlayer(p, '被水管食人花咬到了！');
            }
          }
        }

        // 第2關天花板屋頂傳說寶庫捷徑（致敬 World 1-2 Warp Zone）
        if (secretRoofWarp && !secretRoofWarp.triggered && p.y <= 92 && p.x >= secretRoofWarp.x) {
          secretRoofWarp.triggered = true;
          score += 1000;
          coinCount += 10;
          playSfx('win');
          flashAlpha = 0.7;
          players.forEach((pl, idx) => {
            if (!pl.koPlaying) {
              pl.inBubble = false;
              pl.x = 7060 - idx * 42;
              pl.y = GROUND_Y;
              pl.vy = 0;
              pl.energy = Math.min(100, pl.energy + 35);
              pl.hasShield = true;
            }
          });
          addFloatText(7060, GROUND_Y - 110, '🌟 發現天花板傳說寶庫！+1000分 & 絕招滿格！', '#fde047');
          showToast('🌟 厲害！發現 World 1-2 天花板秘道，直接傳送至出口並補滿絕招！', 3400);
          updateHud();
          break;
        }

        // 第2關地下出口水管 & 第6關（2-2）深海出口水管 → 鑽出地表決戰魔鬼教頭！
        if ((inUndergroundSection || inUnderwaterSection) && exitPipe && !exitPipe.entered) {
          const hitPipeY = inUnderwaterSection
            ? (p.y >= exitPipe.y + 8 && (p.y - dims.h) <= exitPipe.y + exitPipe.h + 12)
            : (p.y >= exitPipe.y + 10);
          if (p.x + dims.w * 0.5 >= exitPipe.x - 8 && hitPipeY) {
            const wasWater = inUnderwaterSection;
            exitPipe.entered = true;
            inUndergroundSection = false;
            inUnderwaterSection = false;
            playSfx('pipe');
            flashAlpha = 0.75;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) {
                pl.inBubble = false;
                pl.x = 7415 - idx * 44;
                pl.y = GROUND_Y - 112;
                pl.vx = 0;
                pl.vy = -280;
                pl.invulnTimer = 2.4;
              }
            });
            camX = 7240;
            showToast(wasWater
              ? (currentStage === 26
                ? '☀️ 浮出 7-2 深海回到地面！前方就是「🫧 7-2 深海氣泡大師・俊志主任」聲納決戰！'
                : '☀️ 浮出深海回到地面！前方就是「2-2 深海霸主・魔鬼教頭」決戰！')
              : '☀️ 鑽出地下秘道！前方就是巨大化魔鬼教頭！', 3600);
            break;
          }
        }
      }

      // 雙人合作彩蛋：踩隊友頭頂借力高跳
      if (gameMode === 2 && players.length === 2) {
        const [p0, p1] = players;
        if (p0 && p1 && !p0.koPlaying && !p1.koPlaying && !p0.inBubble && !p1.inBubble) {
          const pairs = [[p0, p1], [p1, p0]];
          for (const [jumper, base] of pairs) {
            if (jumper.vy > 80 && jumper.allyBounceCd <= 0) {
              const bDims = getPlayerDims(base);
              const baseTop = base.y - bDims.h;
              if (Math.abs(jumper.x - base.x) < 36 && jumper.y >= baseTop - 8 && jumper.y <= baseTop + 26) {
                jumper.y = baseTop - 4;
                jumper.vy = -770;
                jumper.onGround = false;
                jumper.jumpsLeft = Math.max(1, jumper.maxJumps - 1);
                jumper.allyBounceCd = 0.28;
                playSfx('spring');
                spawnParticles(base.x, baseTop, '#f472b6', 12, true);
                addFloatText(jumper.x, baseTop - 22, '🤝 隊友借力高跳！', '#7dd3fc');
                break;
              }
            }
          }
        }
      }

      for (const blk of blocks) {
        if (blk.bumpY < 0) blk.bumpY = Math.min(0, blk.bumpY + 95 * dt);
      }

      // 第二階段連線同步：定期推送本地玩家狀態至 Firebase
      if (onlineCoop.inMatch) {
        syncLocalCoopState(dt);
      }

      // 攝影機跟隨（連線模式各平板自由跟隨自己；雙人同機追存活隊員加權中心）
      const aliveList = getAlivePlayers();
      const isSingleScreenParty = (typeof isBossPinataStage === 'function' && isBossPinataStage())
        || (typeof isCoinRushStage === 'function' && isCoinRushStage())
        || (typeof isFloorLavaStage === 'function' && isFloorLavaStage())
        || (typeof isPkArenaStage === 'function' && isPkArenaStage());
      if (isSingleScreenParty) {
        camX = 0;
      } else if (bossArenaLocked) {
        camX += (BOSS_ARENA_CAM_X - camX) * Math.min(1, dt * 6);
      } else if (onlineCoop.inMatch) {
        const lp = getLocalPlayer();
        const camTargetP = (lp && !lp.koPlaying && !lp.inBubble) ? lp : (aliveList[0] || lp);
        if (camTargetP) {
          const targetCam = Math.max(0, Math.min(LEVEL_WIDTH - VIEW_W, camTargetP.x - VIEW_W * 0.38));
          camX += (targetCam - camX) * Math.min(1, dt * 8);
        }
      } else if (aliveList.length > 0) {
        let focusX = aliveList[0].x;
        if (aliveList.length > 1) {
          const maxPX = Math.max(...aliveList.map((p) => p.x));
          const minPX = Math.min(...aliveList.map((p) => p.x));
          focusX = maxPX * 0.62 + minPX * 0.38;
        }
        const targetCam = Math.max(0, Math.min(LEVEL_WIDTH - VIEW_W, focusX - VIEW_W * 0.38));
        camX += (targetCam - camX) * Math.min(1, dt * 7);
      }

      // 保底檢查：只要大魔王已經被擊倒、倒地中或不存在，立即解除結界封鎖
      if (bossArenaLocked && (!bossRef || bossRef.dead || bossRef.dying || bossRef.hp <= 0)) {
        bossArenaLocked = false;
        bossIntroDone = true;
        bossAttacks = [];
        const hpWrap = document.getElementById('bossHpWrap');
        if (hpWrap) hpWrap.style.display = 'none';
      }

      // 觸發大魔王登場（連線模式僅由本地主角實地走到觸發線才觸發，避免遠端舊座標誤觸）
      const bossTriggerList = onlineCoop.inMatch ? aliveList.filter((p) => !p.isRemote) : aliveList;
      if (!bossIntroDone && bossRef && !bossRef.dead && !bossRef.dying && bossRef.hp > 0 && bossTriggerList.some((p) => p.x >= BOSS_TRIGGER_X)) {
        bossIntroDone = true;
        bossArenaLocked = true;
        bossIntroTimer = 1.6;
        gameState = 'bossIntro';
        // 雙人合作時將落後的隊友直接傳送進競技場一起決戰
        const minArenaX = currentStage === 17 ? (BOSS_ARENA_MIN_X + 125) : (BOSS_ARENA_MIN_X + 60);
        for (const p of players) {
          if (p.x < minArenaX - 20) {
            p.x = minArenaX + p.slot * 38;
            p.y = GROUND_Y;
          }
        }
        if (onlineCoop.inMatch) {
          broadcastCoopAction('bossStart', { stage: currentStage });
        }
        playBossAudio('in', bossRef);
        updateBgmVolume();
        return;
      }

      // 更新道具並判定任一存活玩家拾取
      for (let i = powerups.length - 1; i >= 0; i--) {
        const pw = powerups[i];
        const prevPwY = pw.y;
        if (pw.type === 'wing' || pw.type === 'bamboo') {
          pw.floatTime = (pw.floatTime || 0) + dt;
          if (pw.floatTime < 0.35) {
            pw.vy += GRAVITY * 0.45 * dt;
          } else {
            pw.vy = Math.sin(pw.floatTime * 5.2) * 52;
            pw.vx *= Math.pow(0.88, dt * 10);
            if (Math.abs(pw.vx) < 28) pw.vx = 28;
          }
          pw.x += pw.vx * dt;
          pw.y += pw.vy * dt;
          if (pw.y > GROUND_Y - 46) pw.y = GROUND_Y - 46;
        } else {
          pw.vy += GRAVITY * 0.7 * dt;
          pw.x += pw.vx * dt;
          pw.y += pw.vy * dt;
        }
        const isStarHop = (pw.type === 'star');
        if (isStarHop && Math.abs(pw.vx || 0) < 90) {
          pw.vx = (pw.vx < 0 ? -1 : 1) * 145;
        }
        if (!isOverPit(pw.x) && prevPwY + pw.r <= GROUND_Y + 14 && pw.y + pw.r >= GROUND_Y) {
          pw.y = GROUND_Y - pw.r;
          if (isStarHop) {
            pw.vy = -420;
            spawnParticles(pw.x, GROUND_Y - 4, '#fde047', 4);
          } else {
            pw.vy = 0;
          }
        }
        if (pw.y - pw.r > GROUND_Y + 110 || pw.y > VIEW_H + 40) {
          powerups.splice(i, 1);
          continue;
        }
        for (const blk of blocks) {
          if (!blk.broken && pw.x > blk.x && pw.x < blk.x + blk.w && pw.vy >= 0 && pw.y + pw.r >= blk.y && pw.y < blk.y + 18) {
            pw.y = blk.y - pw.r;
            if (isStarHop) {
              pw.vy = -420;
              spawnParticles(pw.x, blk.y - 2, '#fde047', 4);
            } else {
              pw.vy = 0;
            }
          }
        }
        for (const plat of platforms) {
          if (pw.x > plat.x && pw.x < plat.x + plat.w && pw.vy >= 0 && prevPwY + pw.r <= plat.y + 14 && pw.y + pw.r >= plat.y) {
            pw.y = plat.y - pw.r;
            if (isStarHop) {
              pw.vy = -420;
              spawnParticles(pw.x, plat.y - 2, '#fde047', 4);
            } else {
              pw.vy = 0;
            }
          }
        }
        if (isStarHop) {
          for (const pipe of pipes) {
            const pipeTop = (pipe.baseY !== undefined ? pipe.baseY : GROUND_Y) - pipe.h;
            if (pw.y + pw.r > pipeTop + 8 && pw.y - pw.r < (pipe.baseY !== undefined ? pipe.baseY : GROUND_Y)) {
              if (pw.vx > 0 && pw.x + pw.r > pipe.x && pw.x < pipe.x + 18) {
                pw.x = pipe.x - pw.r;
                pw.vx = -Math.abs(pw.vx);
              } else if (pw.vx < 0 && pw.x - pw.r < pipe.x + pipe.w && pw.x > pipe.x + pipe.w - 18) {
                pw.x = pipe.x + pipe.w + pw.r;
                pw.vx = Math.abs(pw.vx);
              }
            }
          }
        }
        let picked = false;
        for (const p of aliveList) {
          const pDims = getPlayerDims(p);
          if (Math.hypot(p.x - pw.x, (p.y - pDims.h * 0.5) - pw.y) < pDims.w * 0.55 + pw.r) {
            powerups.splice(i, 1);
            if (pw.type === 'sunflower') {
              playSfx('growth');
              p.powerState = Math.max(1, p.powerState);
              p.targetScale = SCALE_BIG;
              p.sunflowerBuffTimer = 15.0;
              const sHeal = Math.round(getPlayerCombatStats(p).maxHp * 0.4);
              const sGained = healPlayer(p, sHeal, `🌻 回復 +${sHeal} HP！攻防強化 15 秒！`);
              if (sGained <= 0) {
                addFloatText(p.x, p.y - getPlayerDims(p).h - 22, '🌻 滿血強化！ATK+5・DEF+4 (15秒)', '#fde047');
              }
              showToast(sGained > 0
                ? `🌻 ${p.hero.name} 吃下向日葵！補血 +${sGained} HP、ATK+5、DEF+4！`
                : `🌻 ${p.hero.name} 吃下向日葵！ATK+5、DEF+4 強化 15 秒！`, 2600);
            } else if (pw.type === 'fireflower') {
              playSfx('growth');
              p.powerState = 2;
              p.targetScale = SCALE_BIG;
              const fHeal = Math.round(getPlayerCombatStats(p).maxHp * 0.25);
              healPlayer(p, fHeal);
              addFloatText(p.x, p.y - 86, `🔥 解鎖遠程攻擊！ATK+4！`, '#fb923c');
              showToast(`🔥 ${p.hero.name} 吃下火焰花！解鎖遠距離攻擊並提升攻擊力！`, 2600);
            } else if (pw.type === 'shield') {
              playSfx('growth');
              p.hasShield = true;
              addFloatText(p.x, p.y - 80, `🛡️ ${p.hero.name} 獲得護盾！`, '#38bdf8');
            } else if (pw.type === 'wing') {
              playSfx('powerup');
              if (p.hasBamboo) {
                score += 200;
                p.bambooFuel = 100;
                spawnParticles(p.x, p.y - 54, '#fde047', 18, true);
                addFloatText(p.x, p.y - 88, `🚁 已裝備竹蜻蜓！翅膀轉化 +200分＆電力充飽！`, '#fde047');
                showToast(`🚁 ${p.hero.name} 已裝備更進階的竹蜻蜓！魔法翅膀自動轉化為 +200 分並充飽電力！`, 3200);
              } else {
                p.hasWings = true;
                p.wingDropUsed = true;
                p.wingFlapTimer = 0.45;
                spawnParticles(p.x, p.y - 54, '#38bdf8', 22, true);
                spawnParticles(p.x, p.y - 54, '#bae6fd', 14, true);
                addFloatText(p.x, p.y - 88, `🪽 ${p.hero.name} 獲得魔法翅膀！連按跳躍飛翔！`, '#38bdf8');
                showToast(`🪽 ${p.hero.name} 裝備魔法翅膀！一直按跳躍即可空中飛翔，放開會緩緩降落！`, 3400);
              }
            } else if (pw.type === 'bamboo') {
              playSfx('powerup');
              const upgradedFromWings = !!p.hasWings;
              p.hasWings = false;
              p.wingFlapTimer = 0;
              p.wingHoldCd = 0;
              p.hasBamboo = true;
              p.bambooDropUsed = true;
              p.bambooFuel = 100;
              spawnParticles(p.x, p.y - 76, '#facc15', 22, true);
              spawnParticles(p.x, p.y - 76, '#fef08a', 14, true);
              if (upgradedFromWings) {
                score += 200;
                addFloatText(p.x, p.y - 92, `🚁 魔法翅膀升級為竹蜻蜓！+200分！`, '#fde047');
                showToast(`🚁 ${p.hero.name} 的魔法翅膀升級替換為「竹蜻蜓」（額外 +200 分）！按住跳躍平穩飛行、落地自動充電、頭頂還可彈飛鐵鎚與刺刺蛋！`, 4200);
              } else {
                addFloatText(p.x, p.y - 92, `🚁 ${p.hero.name} 戴上竹蜻蜓！按住跳躍飛翔！`, '#fde047');
                showToast(`🚁 ${p.hero.name} 戴上竹蜻蜓！按住跳躍鍵平穩飛翔（落地自動回充），頭頂還能彈飛鐵鎚與刺刺蛋！`, 4000);
              }
            } else if (pw.type === 'star') {
              playSfx('powerup');
              p.starTimer = 8.5;
              p.invulnTimer = 8.5;
              playStarMusic();
              addFloatText(p.x, p.y - 88, `⭐ ${p.hero.name} 無敵星星衝刺！`, '#fde047');
              showToast(`⭐ ${p.hero.name} 吃到無敵星星！8.5 秒撞怪秒殺、撞魔王 4 倍傷害！`);
            } else {
              playSfx('powerup');
            }
            score += 200;
            updateHud();
            picked = true;
            break;
          }
        }
        if (picked) continue;
      }

      // 更新彩虹墨水橋壽命
      for (let i = rainbowBridges.length - 1; i >= 0; i--) {
        rainbowBridges[i].life -= dt;
        if (rainbowBridges[i].life <= 0) rainbowBridges.splice(i, 1);
      }

      // 更新小晴召喚的「小睿睿浮游機甲」
      for (let i = miniBots.length - 1; i >= 0; i--) {
        const bot = miniBots[i];
        bot.life -= dt;
        if (bot.life <= 0 || !bot.owner || bot.owner.koPlaying) {
          spawnParticles(bot.x, bot.y, '#38bdf8', 10, true);
          miniBots.splice(i, 1);
          continue;
        }
        const dir = bot.owner.facing >= 0 ? 1 : -1;
        const tx = bot.owner.x + dir * (bot.offsetX || 58);
        const ty = bot.owner.y - getPlayerDims(bot.owner).h + (bot.offsetY ?? -22);
        bot.x += (tx - bot.x) * Math.min(1, dt * 8.5);
        bot.y += (ty - bot.y) * Math.min(1, dt * 8.5);
        bot.animTime = (bot.animTime || 0) + dt * 7;
        if (bot.fireAnimTimer > 0) bot.fireAnimTimer = Math.max(0, bot.fireAnimTimer - dt);

        // 噴射推進器青藍粒子
        if (Math.random() < (IS_MOBILE_BROWSER ? 0.14 : 0.28)) {
          spawnParticles(bot.x - dir * 4, bot.y + 26, '#38bdf8', 1);
        }

        // 大招收尾最後 0.75 秒：合體發射終結巨型六芒星硬幣！
        if (bot.isLeadBot && !bot.finaleFired && bot.life <= 0.75) {
          bot.finaleFired = true;
          bot.fireAnimTimer = 0.45;
          projectiles.push({
            kind: 'magicCoin',
            isUltMegaCoin: true,
            pierce: true,
            clearsBossAttacks: true,
            hitIds: new Set(),
            bonusDmg: 2,
            owner: bot.owner,
            x: bot.x + dir * 28,
            y: bot.y + 4,
            vx: dir * 760,
            vy: 0,
            r: 32,
            color: '#e879f9',
            bounces: 99,
            life: 2.2,
            animTime: 0,
            pingStep: 3
          });
          playCoinPingSfx(3);
          shockwaves.push({ x: bot.x + dir * 24, y: bot.y, r: 12, maxR: 160, alpha: 0.9, color: '#e879f9' });
          addFloatText(bot.x, bot.y - 34, '🪙⚡ 小睿睿機甲・終結巨幣！', '#fde047');
        }

        bot.fireCd -= dt;
        if (bot.fireCd <= 0 && bot.life > 0.75) {
          bot.fireCd = 0.48;
          bot.fireAnimTimer = 0.22;
          if (projectiles.length < 45) {
            projectiles.push({
              kind: 'magicCoin',
              fromBot: true,
              ricochetsLeft: 1,
              hitIds: new Set(),
              bonusDmg: 0,
              owner: bot.owner,
              x: bot.x + dir * 26,
              y: bot.y + 2,
              vx: dir * 660,
              vy: 0,
              r: 14,
              color: '#facc15',
              bounces: 2,
              life: 1.5,
              animTime: 0,
              pingStep: 1
            });
          }
          playCoinPingSfx(bot.isLeadBot ? 0 : 1);
        }
      }

      // 第 4 關、第 8 關（2-4）& 第 12 關（3-4）：更新城堡旋轉火棒並判定燙傷
      if (w3_4FrostTimer > 0) w3_4FrostTimer = Math.max(0, w3_4FrostTimer - dt);
      if ((isCastleStage()) && fireBars.length > 0) {
        const aliveForFire = getAlivePlayers();
        if (currentStage === 20) {
          if (w5_4ReverseTimer > 0) {
            w5_4ReverseTimer = Math.max(0, w5_4ReverseTimer - dt);
            if (w5_4ReverseTimer === 0 && bossRef && !bossRef.dead && !bossRef.dying) {
              bossRef.clockArmor = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🔥 過載護甲重啟！快頂發光齒輪逆轉磚！', '#fde047');
            }
          }
          if (w5_4OverdriveTimer > 0) w5_4OverdriveTimer = Math.max(0, w5_4OverdriveTimer - dt);
          if (w5_4ClockHitCd > 0) w5_4ClockHitCd = Math.max(0, w5_4ClockHitCd - dt);
        }
        for (const fb of fireBars) {
          if (fb.arenaGuard && w3_4FrostTimer > 0) continue; // 冰霜滅火期間護衛火棒熄滅凍結！
          const isReversedClock = !!(fb.clockBar && w5_4ReverseTimer > 0);
          const spdMult = isReversedClock ? -2.0 : ((fb.clockBar && w5_4OverdriveTimer > 0) ? 1.85 : 1.0);
          fb.angle += fb.speed * spdMult * dt;

          if (isReversedClock) {
            // 5-4 逆轉冰藍光劍火棒：不傷玩家，掃過魔鬼教頭時直接反噬斬擊 -2！
            if (bossRef && !bossRef.dead && !bossRef.dying && w5_4ClockHitCd <= 0) {
              const bx = bossRef.x;
              const by = bossRef.y - bossRef.h * 0.5;
              for (let k = 1; k <= fb.count; k++) {
                const fx = fb.cx + Math.cos(fb.angle) * (k * fb.spacing);
                const fy = fb.cy + Math.sin(fb.angle) * (k * fb.spacing);
                if (Math.hypot(bx - fx, by - fy) < bossRef.w * 0.5 + 16) {
                  w5_4ClockHitCd = 0.85;
                  spawnParticles(fx, fy, '#38bdf8', 18, true);
                  damageEnemy(bossRef, 2, '⚡ 逆轉火棒斬擊 -2！', players[0]);
                  break;
                }
              }
            }
            continue;
          }

          for (const p of aliveForFire) {
            const pDims = getPlayerDims(p);
            const px = p.x;
            const py = p.y - pDims.h * 0.5;
            for (let k = 1; k <= fb.count; k++) {
              const fx = fb.cx + Math.cos(fb.angle) * (k * fb.spacing);
              const fy = fb.cy + Math.sin(fb.angle) * (k * fb.spacing);
              if (Math.hypot(px - fx, py - fy) < pDims.w * 0.42 + 11) {
                hurtPlayer(p, '被城堡旋轉火棒燙到了！');
                break;
              }
            }
          }
        }
      }

      // 第 8 關（2-4）& 第 12 關（3-4）：更新 Podoboo 垂直跳躍熔岩火球（答對解鎖／冰霜題時凍結！）
      if ((currentStage === 8 || currentStage === 12 || currentStage === 16 || currentStage === 20 || currentStage === 24 || currentStage === 28) && lavaJumpers.length > 0) {
        if (w2_4FreezeTimer > 0) w2_4FreezeTimer = Math.max(0, w2_4FreezeTimer - dt);
        const lavaFrozen = (w2_4FreezeTimer > 0 || w3_4FrostTimer > 0 || w5_4ReverseTimer > 0 || w6_4MagnetTimer > 0 || w7_4BreakTimer > 0);
        const aliveForLava = getAlivePlayers();
        for (const lj of lavaJumpers) {
          if (lj.arenaOnly && !bossArenaLocked) continue;
          if (lavaFrozen) {
            if (lj.active) {
              lj.y = Math.min(VIEW_H + 40, lj.y + 520 * dt);
              if (lj.y >= VIEW_H + 35) lj.active = false;
            }
            continue;
          }
          if (!lj.active) {
            lj.wait -= dt;
            if (lj.wait <= 0) {
              lj.active = true;
              lj.y = VIEW_H + 16;
              lj.vy = lj.launchVy || -940;
            }
          } else {
            lj.vy += GRAVITY * 0.62 * dt;
            lj.y += lj.vy * dt;
            if (lj.vy > 0 && lj.y > VIEW_H + 40) {
              lj.active = false;
              lj.wait = lj.arenaOnly ? (bossPhase2 ? 1.1 : 1.7) : (1.1 + Math.random() * 0.6);
            } else {
              for (const p of aliveForLava) {
                const pDims = getPlayerDims(p);
                if (Math.hypot(p.x - lj.x, (p.y - pDims.h * 0.5) - lj.y) < pDims.w * 0.42 + 16) {
                  hurtPlayer(p, '被熔岩中躍出的火球燙到了！');
                }
              }
            }
          }
        }
      }

      // 第 4 關 & 第 8 關後半段（x > 4500）：致敬城堡畫面外飛來的預告火球
      if ((isCastleStage()) && !bossArenaLocked && !castleEnding.active) {
        const leadHero = getAlivePlayers()[0];
        if (leadHero && leadHero.x > 4600 && leadHero.x < 7350) {
          castlePreFireTimer -= dt;
          if (castlePreFireTimer <= 0) {
            castlePreFireTimer = 2.4 + Math.random() * 0.8;
            const fireHeights = [GROUND_Y - 34, GROUND_Y - 78, GROUND_Y - 120];
            const targetY = fireHeights[Math.floor(Math.random() * fireHeights.length)];
            bossAttacks.push({
              kind: 'castleFire',
              x: camX + VIEW_W + 30,
              y: targetY,
              vx: -340,
              vy: 0,
              r: 16,
              life: 4.5
            });
            playSfx('fireball');
          }
        }
      }

      // 第 5 關（2-1）：魔豆藤蔓逐節向上生長動畫，靠近按 ↑ 即可爬進雲端金幣天堂
      if ((currentStage === 5 || currentStage === 9 || currentStage === 22) && w2VineActive && w2VineBlock && !w2CloudRoom.active) {
        if (w2VineTopY > 64) {
          w2VineTopY = Math.max(64, w2VineTopY - 260 * dt);
        }
        const vineX = w2VineBlock.x + w2VineBlock.w / 2;
        const climber = getAlivePlayers().find((p) =>
          Math.abs(p.x - vineX) < 38 &&
          p.y <= w2VineBlock.y + 24 &&
          (playerKeys[p.slot].up || joyInputs[p.slot].y < -0.45 || p.y < 150)
        );
        if (climber) {
          enterW2CloudRoom();
          return;
        }
      }











      // 🌴 第 37～41 關（10-1～11-1）：魂斗羅槍戰全機制更新（含獨立武器連射與過熱系統）
      if (typeof isContraStage === 'function' && isContraStage() && typeof contraState !== 'undefined' && contraState.active) {
        const aliveListC = getAlivePlayers();
        const leadC = aliveListC[0] || players[0];

        // 0. 獨立武器連射與過熱系統更新（與竹蜻蜓能量完全獨立，防單點狂點繞過）
        const localC = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
        if (localC && !localC.koPlaying && !localC.inBubble && typeof updateWeaponSystem === 'function' && typeof weaponHeat !== 'undefined') {
          const wTypeH = contraState.weapon || 'N';
          const rapidH = !!contraState.rapid;
          const baseCdMap = { N: 0.16, M: 0.11, S: 0.21, L: 0.23 };
          const baseHeatMap = { N: 7.5, M: 6.5, S: 10.5, L: 12.0 };
          weaponHeat.fireCooldown = (baseCdMap[wTypeH] || 0.13) * (rapidH ? 0.78 : 1.0);
          weaponHeat.heatPerShot = (baseHeatMap[wTypeH] || 8) * (rapidH ? 0.85 : 1.0);
          const atkHeld = !localC.quizShield && !!(playerKeys[localC.slot] && playerKeys[localC.slot].attack);
          const muzPos = (typeof getContraMuzzlePos === 'function')
            ? getContraMuzzlePos(localC)
            : { x: localC.x + (localC.facing || 1) * 32, y: localC.y - 52 };
          updateWeaponSystem(dt, atkHeld, muzPos, () => fireContraWeapon(localC, true));
        }

        // 1. 爆破鐵橋物理站立＋踩踏連環引爆崩塌！
        for (const br of contraState.bridges) {
          for (let s = br.explodedCount; s < br.segCount; s++) {
            const sx1 = br.x + s * br.segW;
            const sx2 = sx1 + br.segW;
            for (const p of aliveListC) {
              if (p.contraDropTimer > 0) continue;
              const dims = getPlayerDims(p);
              if (p.x + dims.w * 0.35 > sx1 && p.x - dims.w * 0.35 < sx2 && p.vy >= 0 && p.y >= br.y - 6 && p.y <= br.y + 24) {
                p.y = br.y;
                p.vy = 0;
                p.onGround = true;
                p.jumpsLeft = p.maxJumps;
                if (!br.triggered) {
                  br.triggered = true;
                  br.timer = 0.28;
                  showToast('💥 警告！前方爆破鐵橋引爆中！全速往前衝刺跳躍！', 2200);
                }
              }
            }
          }
          if (br.triggered && br.explodedCount < br.segCount) {
            br.timer -= dt;
            if (br.timer <= 0) {
              br.timer = br.segInterval;
              const ex = br.x + br.explodedCount * br.segW + br.segW * 0.5;
              br.explodedCount++;
              shakeTime = Math.max(shakeTime, 0.25);
              playSfx('brick');
              shockwaves.push({ x: ex, y: br.y, r: 12, maxR: 92, alpha: 0.9, color: '#f97316' });
              spawnParticles(ex, br.y, '#ef4444', 18, true);
              spawnParticles(ex, br.y - 10, '#fde047', 12, true);
            }
          }
        }

        // 2. 飛天武器膠囊（波浪飛行，被打爆掉落帶翅膀的 M/S/L/R 武器徽章！）
        for (const cap of contraState.capsules) {
          if (cap.dead) continue;
          if (!cap.active && leadC && leadC.x >= cap.triggeredAtX) {
            cap.active = true;
            cap.x = camX - 40;
          }
          if (!cap.active) continue;
          cap.phase += dt * 4.2;
          cap.x += cap.vx * dt;
          cap.y = cap.baseY + Math.sin(cap.phase) * 44;
          if (cap.x > camX + VIEW_W + 180) cap.dead = true;
        }

        // 3. 掉落的武器徽章（M/S/L/R）重力彈跳與拾取
        for (let i = contraState.pickups.length - 1; i >= 0; i--) {
          const pk = contraState.pickups[i];
          pk.vy += GRAVITY * 0.62 * dt;
          pk.x += pk.vx * dt;
          pk.y += pk.vy * dt;
          // 落到地面或叢林平台就停住方便拾取
          if (!isOverPit(pk.x) && pk.y >= GROUND_Y - 18) {
            pk.y = GROUND_Y - 18; pk.vy = 0; pk.vx *= 0.85;
          } else {
            for (const pl of platforms) {
              if (pk.x > pl.x && pk.x < pl.x + pl.w && pk.vy > 0 && pk.y >= pl.y - 18 && pk.y <= pl.y + 16) {
                pk.y = pl.y - 18; pk.vy = 0; pk.vx *= 0.85;
              }
            }
          }
          let picked = false;
          for (const p of aliveListC) {
            if (Math.hypot(p.x - pk.x, (p.y - 46) - pk.y) < 54) {
              picked = true;
              playSfx('powerup');
              spawnParticles(pk.x, pk.y, '#fde047', 18, true);
              if (pk.kind === 'R') {
                contraState.rapid = true;
                addFloatText(p.x, p.y - 96, '⚡ 獲得【R 射速加倍】！', '#fde047');
                showToast('⚡ 獲得魂斗羅【R 射速加倍】！連射速度與彈速大幅提升！', 2600);
              } else {
                contraState.weapon = pk.kind;
                const wNameMap = { M: '💥 M 高速機槍', S: '🔥 S 傳說五向散彈槍', L: '⚡ L 貫穿雷射光束' };
                const wn = wNameMap[pk.kind] || pk.kind;
                addFloatText(p.x, p.y - 96, `🔫 裝備【${wn}】！`, '#7dd3fc');
                showToast(`🔫 裝備【${wn}】！RPG 血條制保護：被打扣血也不會沒收神槍！`, 2800);
              }
              break;
            }
          }
          if (picked || pk.y > VIEW_H + 80) contraState.pickups.splice(i, 1);
        }

        // 4. 牆面 360° 旋轉砲台＆岩壁固定砲塔（在畫面內鎖定英雄開火）
        for (const tu of contraState.turrets) {
          if (tu.dead) continue;
          if (tu.hitFlash > 0) tu.hitFlash = Math.max(0, tu.hitFlash - dt);
          if (tu.x < camX - 80 || tu.x > camX + VIEW_W + 80 || !leadC) continue;
          tu.angle = Math.atan2((leadC.y - 44) - tu.y, leadC.x - tu.x);
          tu.cd -= dt;
          if (tu.cd <= 0) {
            tu.cd = tu.type === 'cannon' ? 1.85 : 2.15;
            const spd = tu.type === 'cannon' ? 310 : 280;
            bossAttacks.push({
              kind: 'contraOrb', attackerName: '叢林砲台',
              x: tu.x + Math.cos(tu.angle) * 26,
              y: tu.y + Math.sin(tu.angle) * 26,
              vx: Math.cos(tu.angle) * spd,
              vy: Math.sin(tu.angle) * spd,
              r: 10, life: 3.4, customDmg: 125
            });
            playSfx('fireball');
          }
        }

        // 5. 關底大魔王「🏰 巨型藍色要塞防禦牆」AI 與破門連環爆破結局！
        const wb = contraState.wallBoss;
        if (wb && bossRef) {
          if (!wb.breached) {
            // 強制讓要塞核心保持在防禦牆底層中央位置
            bossRef.x = wb.coreX;
            bossRef.y = GROUND_Y;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              // (a) 中層雙管砲台齊射
              wb.cannonCd -= dt;
              if (wb.cannonCd <= 0) {
                wb.cannonCd = 1.45;
                const cy = Math.random() < 0.5 ? wb.cannon1Y : wb.cannon2Y;
                const ang = Math.atan2((leadC.y - 42) - cy, leadC.x - wb.x);
                bossAttacks.push({
                  kind: 'contraOrb', attackerName: '要塞雙管砲台',
                  x: wb.x - 18, y: cy,
                  vx: Math.cos(ang) * 320, vy: Math.sin(ang) * 320,
                  r: 12, life: 3.2, customDmg: 158
                });
                if (bossRef.hp < bossRef.maxHp * 0.55) {
                  bossAttacks.push({
                    kind: 'contraOrb', attackerName: '要塞雙管砲台',
                    x: wb.x - 18, y: wb.cannon2Y,
                    vx: -280, vy: -220,
                    r: 12, life: 3.2, customDmg: 158, gravityOrb: true
                  });
                }
                playSfx('fireball');
              }
              // (b) 頂層城牆：思進老師＆俊志主任狙擊干擾！
              wb.sniperCd -= dt;
              if (wb.sniperCd <= 0) {
                wb.sniperCd = 2.05;
                const sx = wb.x + 25 + (Math.random() < 0.5 ? 0 : 75);
                const sy = GROUND_Y - 340;
                const ang = Math.atan2((leadC.y - 40) - sy, leadC.x - sx);
                bossAttacks.push({
                  kind: 'contraOrb', attackerName: '高台雙魔王狙擊',
                  x: sx, y: sy,
                  vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340,
                  r: 11, life: 3.4, customDmg: 142
                });
              }
            }

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              wb.breached = true;
              wb.explodeTimer = 3.2;
              wb.explodeTick = 0;
              bossAttacks = [];
              bossRef.dead = true;
              document.getElementById('bossHpWrap').style.display = 'none';
              playSuccessMusic();
              shakeTime = 0.85;
              flashAlpha = 0.72;
              showToast('💥🔥 要塞防禦牆核心轟爆！城門炸開了！準備衝入 10-2 基地內部救小武老師！', 3400);
            }
          } else if (!contraState.wallCleared) {
            wb.explodeTimer -= dt;
            wb.explodeTick -= dt;
            if (wb.explodeTick <= 0 && wb.explodeTimer > 0.7) {
              wb.explodeTick = 0.18;
              const ex = wb.x + Math.random() * 140;
              const ey = GROUND_Y - 40 - Math.random() * 260;
              playSfx('brick');
              shakeTime = Math.max(shakeTime, 0.22);
              shockwaves.push({ x: ex, y: ey, r: 16, maxR: 110, alpha: 0.9, color: '#f97316' });
              spawnParticles(ex, ey, '#ef4444', 16, true);
              spawnParticles(ex, ey, '#fde047', 12, true);
            }
            // 英雄自動奔向炸開的要塞大門！
            for (const p of aliveListC) {
              if (p.x < wb.coreX + 10) {
                p.x += 175 * dt;
                p.runTime += dt * 11;
                p.facing = 1;
              }
            }
            if (wb.explodeTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 化身叢林特戰隊，以 8 向火力與傳說神槍突破雙爆破鐵橋與旋轉砲台陣，成功轟爆【🏰 10-1 叢林要塞防禦牆核心】並攻入基地大門！距離救回小武老師又邁進一大步！`);
            }
          }
        }

        // 6. 第 38 關（10-2）基地內部專屬機關：3 道通電雷射閘門 ＋ 高壓電地板 ＋ 基地主控核心大魔王！
        if (Array.isArray(contraState.securityGates) && contraState.securityGates.length > 0) {
          for (const gate of contraState.securityGates) {
            if (gate.open) continue;
            let aliveCores = 0;
            for (const c of gate.cores) {
              if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
              if (!c.dead) aliveCores++;
            }
            if (aliveCores === 0) {
              gate.open = true;
              shakeTime = Math.max(shakeTime, 0.42);
              flashAlpha = Math.max(flashAlpha, 0.35);
              playSfx('ult');
              shockwaves.push({ x: gate.x, y: GROUND_Y - 180, r: 22, maxR: 220, alpha: 0.95, color: '#38bdf8' });
              spawnParticles(gate.x, GROUND_Y - 160, '#38bdf8', 28, true);
              addFloatText(gate.x, GROUND_Y - 260, `🔓 ${gate.label}解除！全速推進！`, '#7dd3fc');
              showToast(`🔓 【${gate.label}】全部紅色核心已摧毀！高壓雷射牆關閉，繼續衝鋒！`, 2400);
            } else {
              // 雷射閘門封鎖玩家前進，硬撞會被高壓電彈開並扣血！
              for (const p of aliveListC) {
                const dims = getPlayerDims(p);
                if (p.x + dims.w * 0.42 >= gate.x - 10 && p.x < gate.x + 28) {
                  p.x = gate.x - 10 - dims.w * 0.42;
                  p.vx = Math.min(p.vx, -160);
                  if ((p.invulnTimer || 0) <= 0 && typeof hurtPlayer === 'function') {
                    hurtPlayer(p, `撞上了【${gate.label}】高壓雷射光牆！先轟爆紅色核心！`, 145);
                  }
                }
              }
            }
          }
        }

        // 7. 基地地板週期性高壓電陷阱（每 4.0 秒循環：0~2.0s 安全、2.0~2.9s 黃光預警、2.9~4.0s 高壓放電！）
        if (Array.isArray(contraState.shockFloors) && contraState.shockFloors.length > 0) {
          const nowT = performance.now() * 0.001;
          for (const sf of contraState.shockFloors) {
            const cyc = (nowT + sf.phase) % 4.0;
            sf._state = cyc >= 2.9 ? 'active' : (cyc >= 2.0 ? 'warn' : 'safe');
            if (sf._state === 'active') {
              for (const p of aliveListC) {
                if (p.onGround && p.y >= GROUND_Y - 6 && p.x > sf.x1 + 8 && p.x < sf.x2 - 8) {
                  if ((p.invulnTimer || 0) <= 0 && typeof hurtPlayer === 'function') {
                    p.vy = -420;
                    p.onGround = false;
                    hurtPlayer(p, '踩到基地【⚡ 高壓電陷阱地板】觸電重傷！', 155);
                  }
                }
              }
            }
          }
        }

        // 8. 第 38 關（10-2）關底大魔王「🧠 基地主控核心・雙重雷射系統」AI 與爆炸通關！
        const bc = contraState.baseCoreBoss;
        if (bc && bossRef && bossRef.isContraBaseCore) {
          if (!bc.breached) {
            bc.movePhase += dt * 1.65;
            bc.eyeX = bc.centerX + Math.sin(bc.movePhase) * 145;
            bc.eyeY = GROUND_Y - 235 + Math.cos(bc.movePhase * 1.7) * 28;
            bossRef.x = bc.eyeX;
            bossRef.y = bc.eyeY + 70;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              // (a) 兩側核心散射紅金彈幕
              bc.orbCd -= dt;
              if (bc.orbCd <= 0) {
                const enraged = bossRef.hp < bossRef.maxHp * 0.5;
                bc.orbCd = enraged ? 1.05 : 1.35;
                const ang = Math.atan2((leadC.y - 44) - bc.eyeY, leadC.x - bc.eyeX);
                const spread = enraged ? [-0.26, 0, 0.26] : [-0.16, 0.16];
                spread.forEach((off) => {
                  bossAttacks.push({
                    kind: 'contraOrb', attackerName: '基地主控核心',
                    x: bc.eyeX, y: bc.eyeY + 18,
                    vx: Math.cos(ang + off) * 350, vy: Math.sin(ang + off) * 350,
                    r: 12, life: 3.4, customDmg: 158
                  });
                });
                playSfx('fireball');
              }

              // (b) 週期性垂直極光雷射柱（半血狂暴升級為雙道毀滅雷射！蓄力 1.15s 警示紅線 → 轟射 0.85s！）
              const enragedLaser = bossRef.hp < bossRef.maxHp * 0.5;
              if (bc.laserFire > 0) {
                bc.laserFire -= dt;
                for (const p of aliveListC) {
                  const hitMain = Math.abs(p.x - bc.laserTargetX) < 34;
                  const hitSub = (typeof bc.laserTargetX2 === 'number') && Math.abs(p.x - bc.laserTargetX2) < 34;
                  if ((hitMain || hitSub) && (p.invulnTimer || 0) <= 0 && typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '遭基地主控核心【⚡ 毀滅雷射光柱】正面轟中！', 195);
                  }
                }
              } else if (bc.laserCharge > 0) {
                bc.laserCharge -= dt;
                if (bc.laserCharge <= 0) {
                  bc.laserFire = 0.85;
                  shakeTime = Math.max(shakeTime, 0.35);
                  playSfx('ult');
                  spawnParticles(bc.laserTargetX, GROUND_Y - 12, '#38bdf8', 22, true);
                  if (typeof bc.laserTargetX2 === 'number') {
                    spawnParticles(bc.laserTargetX2, GROUND_Y - 12, '#38bdf8', 22, true);
                  }
                }
              } else {
                bc.laserCd -= dt;
                if (bc.laserCd <= 0) {
                  const minLx = BOSS_ARENA_MIN_X + 105;
                  const maxLx = BOSS_ARENA_MAX_X - 190;
                  bc.laserCd = enragedLaser ? 2.85 : 3.25;
                  bc.laserCharge = 1.15;
                  bc.laserTargetX = Math.max(minLx, Math.min(maxLx, leadC.x));
                  if (enragedLaser) {
                    const secOffset = (bc.laserTargetX > (minLx + maxLx) * 0.5) ? -220 : 220;
                    bc.laserTargetX2 = Math.max(minLx, Math.min(maxLx, bc.laserTargetX + secOffset));
                  } else {
                    bc.laserTargetX2 = null;
                  }
                  playSfx('bossWarn');
                }
              }
            }

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              bc.breached = true;
              bc.explodeTimer = 3.4;
              bc.explodeTick = 0;
              bc.laserCharge = 0;
              bc.laserFire = 0;
              bossAttacks = [];
              bossRef.dead = true;
              document.getElementById('bossHpWrap').style.display = 'none';
              playSuccessMusic();
              shakeTime = 0.9;
              flashAlpha = 0.78;
              showToast('💥🧠 基地主控核心徹底摧毀！全基地警報解除，準備挺進 10-3！', 3600);
            }
          } else if (!contraState.wallCleared) {
            bc.explodeTimer -= dt;
            bc.explodeTick -= dt;
            if (bc.explodeTick <= 0 && bc.explodeTimer > 0.7) {
              bc.explodeTick = 0.16;
              const ex = bc.centerX + (Math.random() - 0.5) * 280;
              const ey = GROUND_Y - 80 - Math.random() * 240;
              playSfx('brick');
              shakeTime = Math.max(shakeTime, 0.24);
              shockwaves.push({ x: ex, y: ey, r: 18, maxR: 125, alpha: 0.92, color: '#38bdf8' });
              spawnParticles(ex, ey, '#38bdf8', 16, true);
              spawnParticles(ex, ey, '#fde047', 14, true);
            }
            if (bc.explodeTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 突破 10-2 基地內部 4 道高壓雷射防線與 6 處高壓電陷阱，在高強度彈幕中成功轟爆【🧠 基地主控核心・雙重雷射守護系統】！距離救出小武老師只差最後幾步！`);
            }
          }
        }

        // 9. 第 39 關（10-3）懸崖滾落巨石陷阱（頂部預警 → 高速旋轉滾落，玩家可開火擊碎賺分！）
        if (Array.isArray(contraState.boulderSpawners) && contraState.boulderSpawners.length > 0 && leadC) {
          for (const sp of contraState.boulderSpawners) {
            if (Math.abs(leadC.x - sp.x) < 760) {
              if (sp.warn > 0) {
                sp.warn -= dt;
                if (sp.warn <= 0) {
                  contraState.boulders.push({
                    id: 'bld_' + Math.random().toString(36).slice(2),
                    x: sp.x + (Math.random() - 0.5) * 40,
                    y: 78,
                    vx: (leadC.x < sp.x ? -1 : 1) * (55 + Math.random() * 65),
                    vy: 80,
                    r: 26,
                    hp: 2.0,
                    rot: 0,
                    hitFlash: 0
                  });
                }
              } else {
                sp.cd -= dt;
                if (sp.cd <= 0) {
                  sp.cd = sp.interval;
                  sp.warn = 0.80;
                }
              }
            }
          }
        }
        if (Array.isArray(contraState.boulders)) {
          for (let i = contraState.boulders.length - 1; i >= 0; i--) {
            const b = contraState.boulders[i];
            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
            b.vy += 680 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.rot += (b.vx >= 0 ? 7 : -7) * dt;
            // 落到地面會彈跳一次並滾落出畫面
            if (b.y + b.r >= GROUND_Y && !b.bounced) {
              b.y = GROUND_Y - b.r;
              b.vy = -310;
              b.bounced = true;
              spawnParticles(b.x, GROUND_Y - 6, '#a8a29e', 8, true);
              playSfx('brick');
            }
            if (b.y > VIEW_H + 80) {
              contraState.boulders.splice(i, 1);
              continue;
            }
            for (const p of aliveListC) {
              if ((p.invulnTimer || 0) > 0) continue;
              const dims = getPlayerDims(p);
              if (Math.hypot(p.x - b.x, (p.y - dims.h * 0.5) - b.y) < b.r + dims.w * 0.38) {
                contraState.boulders.splice(i, 1);
                spawnParticles(b.x, b.y, '#a8a29e', 14, true);
                if (typeof hurtPlayer === 'function') {
                  hurtPlayer(p, '被 10-3 懸崖【🪨 高空滾落巨石】砸中重傷！', 145);
                }
                break;
              }
            }
          }
        }

        // 10. 第 39 關（10-3）關底大魔王「🗿 異星機械魔像・烈焰雙爪核心」AI 與連環大爆炸！
        const wfb = contraState.waterfallBoss;
        if (wfb && bossRef && bossRef.isContraWaterfallBoss) {
          if (!wfb.breached) {
            wfb.armPhase += dt * 2.15;
            bossRef.x = wfb.x;
            bossRef.y = wfb.y + 95;
            bossRef.vx = 0;
            bossRef.vy = 0;
            wfb.mouthX = wfb.x - 54;
            wfb.mouthY = wfb.y - 8 + Math.sin(wfb.armPhase * 0.8) * 10;

            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              const enraged = bossRef.hp < bossRef.maxHp * 0.5;
              // 計算雙機械能量爪尖端位置（上下兩條擺盪機械觸手）
              const claw1X = wfb.x - 175 + Math.cos(wfb.armPhase) * 78;
              const claw1Y = GROUND_Y - 265 + Math.sin(wfb.armPhase * 1.4) * 58;
              const claw2X = wfb.x - 195 + Math.sin(wfb.armPhase * 1.15) * 86;
              const claw2Y = GROUND_Y - 115 + Math.cos(wfb.armPhase * 1.3) * 48;
              wfb._c1x = claw1X; wfb._c1y = claw1Y;
              wfb._c2x = claw2X; wfb._c2y = claw2Y;

              // 碰觸雙爪造成高傷
              for (const p of aliveListC) {
                if ((p.invulnTimer || 0) > 0) continue;
                const dims = getPlayerDims(p);
                const pyC = p.y - dims.h * 0.5;
                if (Math.hypot(p.x - claw1X, pyC - claw1Y) < 34 || Math.hypot(p.x - claw2X, pyC - claw2Y) < 34) {
                  if (typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '被異星機械魔像【⚡ 機械能量巨爪】掃擊重創！', 155);
                  }
                }
              }

              // (a) 雙爪週期發射紫紅能量彈（狂暴時雙爪齊射！）
              wfb.armShotCd -= dt;
              if (wfb.armShotCd <= 0) {
                wfb.armShotCd = enraged ? 1.05 : 1.38;
                const emitters = enraged ? [[claw1X, claw1Y], [claw2X, claw2Y]] : [[Math.random() < 0.5 ? claw1X : claw2X, Math.random() < 0.5 ? claw1Y : claw2Y]];
                for (const [ex, ey] of emitters) {
                  const ang = Math.atan2((leadC.y - 44) - ey, leadC.x - ex);
                  const spreads = enraged ? [-0.18, 0, 0.18] : [-0.12, 0.12];
                  spreads.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '異星機械魔像',
                      x: ex, y: ey,
                      vx: Math.cos(ang + off) * 355, vy: Math.sin(ang + off) * 355,
                      r: 12, life: 3.4, customDmg: 150
                    });
                  });
                }
                playSfx('fireball');
              }

              // (b) 魔像張口「🔥 紫紅烈焰電漿吐息」（半血狂暴升級為高低雙層電漿吐息！蓄力 1.2s → 轟射 0.95s！）
              if (wfb.breathFire > 0) {
                wfb.breathFire -= dt;
                const breathYs = [wfb.breathY];
                if (typeof wfb.breathY2 === 'number') breathYs.push(wfb.breathY2);
                for (const p of aliveListC) {
                  if ((p.invulnTimer || 0) > 0) continue;
                  const dims = getPlayerDims(p);
                  const pTop = p.y - dims.h;
                  const hitBreath = breathYs.some((by) => p.x < wfb.mouthX && p.x > wfb.mouthX - 760 && p.y > by - 38 && pTop < by + 38);
                  if (hitBreath && typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '遭異星機械魔像【🔥 紫紅烈焰電漿吐息】正面吞噬！', 210);
                  }
                }
              } else if (wfb.breathCharge > 0) {
                wfb.breathCharge -= dt;
                if (wfb.breathCharge <= 0) {
                  wfb.breathFire = 0.95;
                  shakeTime = Math.max(shakeTime, 0.45);
                  playSfx('ult');
                  spawnParticles(wfb.mouthX - 40, wfb.breathY, '#e879f9', 26, true);
                  spawnParticles(wfb.mouthX - 40, wfb.breathY, '#fb7185', 22, true);
                  if (typeof wfb.breathY2 === 'number') {
                    spawnParticles(wfb.mouthX - 40, wfb.breathY2, '#e879f9', 24, true);
                    spawnParticles(wfb.mouthX - 40, wfb.breathY2, '#fb7185', 20, true);
                  }
                }
              } else {
                wfb.breathCd -= dt;
                if (wfb.breathCd <= 0) {
                  wfb.breathCd = enraged ? 2.95 : 3.55;
                  wfb.breathCharge = 1.2;
                  wfb.breathY = Math.max(GROUND_Y - 290, Math.min(GROUND_Y - 56, leadC.y - 44));
                  if (enraged) {
                    const secY = (wfb.breathY > GROUND_Y - 175) ? (wfb.breathY - 145) : (wfb.breathY + 145);
                    wfb.breathY2 = Math.max(GROUND_Y - 300, Math.min(GROUND_Y - 56, secY));
                  } else {
                    wfb.breathY2 = null;
                  }
                  playSfx('bossWarn');
                }
              }
            }

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              wfb.breached = true;
              wfb.explodeTimer = 3.6;
              wfb.explodeTick = 0;
              wfb.breathCharge = 0;
              wfb.breathFire = 0;
              bossAttacks = [];
              bossRef.dead = true;
              document.getElementById('bossHpWrap').style.display = 'none';
              playSuccessMusic();
              shakeTime = 0.95;
              flashAlpha = 0.82;
              showToast('💥🗿 巨型異星機械魔像徹底瓦解！全速衝向 10-4 最終巢穴拯救小武老師！', 3800);
            }
          } else if (!contraState.wallCleared) {
            wfb.explodeTimer -= dt;
            wfb.explodeTick -= dt;
            if (wfb.explodeTick <= 0 && wfb.explodeTimer > 0.7) {
              wfb.explodeTick = 0.15;
              const ex = wfb.x + (Math.random() - 0.5) * 240;
              const ey = wfb.y + (Math.random() - 0.5) * 240;
              playSfx('brick');
              shakeTime = Math.max(shakeTime, 0.25);
              shockwaves.push({ x: ex, y: ey, r: 20, maxR: 140, alpha: 0.94, color: '#e879f9' });
              spawnParticles(ex, ey, '#e879f9', 18, true);
              spawnParticles(ex, ey, '#fde047', 16, true);
            }
            if (wfb.explodeTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 勇闖 10-3 飛瀑懸崖、擊碎高空落石與三座爆破石橋，並合力轟爆【🗿 異星機械魔像・烈焰雙爪核心】！小武老師就在前方的最終關卡 10-4 等著大家！`);
            }
          }
        }

        // 11. 第 40 關（10-4）異星孵化囊（週期發射紅紫電漿球，可提前開火轟爆！）
        if (Array.isArray(contraState.alienPods) && contraState.alienPods.length > 0 && leadC) {
          for (const pod of contraState.alienPods) {
            if (pod.dead) continue;
            if (pod.hitFlash > 0) pod.hitFlash = Math.max(0, pod.hitFlash - dt);
            if (pod.x < camX - 80 || pod.x > camX + VIEW_W + 80) continue;
            pod.cd -= dt;
            if (pod.cd <= 0) {
              pod.cd = 2.05;
              const ang = Math.atan2((leadC.y - 44) - pod.y, leadC.x - pod.x);
              bossAttacks.push({
                kind: 'contraOrb', attackerName: '異星孵化囊',
                x: pod.x, y: pod.y,
                vx: Math.cos(ang) * 320, vy: Math.sin(ang) * 320,
                r: 11, life: 3.4, customDmg: 135
              });
              spawnParticles(pod.x, pod.y, '#ec4899', 8, true);
              playSfx('fireball');
            }
          }
        }

        // 12. 第 40 關（10-4）關底大魔王「🫀 異星機械心臟」AI ＋ 過關後 4 幕未完待續過場動畫！
        const ahb = contraState.alienHeartBoss;
        const cs104 = contraState.cutscene104;
        if (ahb && bossRef && bossRef.isContraAlienHeart) {
          if (!ahb.breached) {
            ahb.pulsePhase += dt * 3.2;
            bossRef.x = ahb.x;
            bossRef.y = ahb.y + 85;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              const enraged = bossRef.hp < bossRef.maxHp * 0.5;
              // (a) 異星心臟脈衝扇形電漿彈幕（半血狂暴 5 發扇形齊射！）
              ahb.orbCd -= dt;
              if (ahb.orbCd <= 0) {
                ahb.orbCd = enraged ? 1.15 : 1.48;
                const ang = Math.atan2((leadC.y - 44) - ahb.y, leadC.x - ahb.x);
                const fan = enraged ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.24, 0, 0.24];
                fan.forEach((off) => {
                  bossAttacks.push({
                    kind: 'contraOrb', attackerName: '異星機械心臟',
                    x: ahb.x - 42, y: ahb.y,
                    vx: Math.cos(ang + off) * 365, vy: Math.sin(ang + off) * 365,
                    r: 12, life: 3.5, customDmg: 155
                  });
                });
                playSfx('fireball');
              }

              // (b) 異星心臟極限「⚡ 紫紅毀滅光束」（半血狂暴升級為高低雙層紫紅毀滅光束！蓄力 1.2s → 橫向轟射 0.95s！）
              if (ahb.beamFire > 0) {
                ahb.beamFire -= dt;
                const beamYs = [ahb.beamY];
                if (typeof ahb.beamY2 === 'number') beamYs.push(ahb.beamY2);
                for (const p of aliveListC) {
                  if ((p.invulnTimer || 0) > 0) continue;
                  const dims = getPlayerDims(p);
                  const pTop = p.y - dims.h;
                  const hitBeam = beamYs.some((by) => p.x < ahb.x && p.x > ahb.x - 820 && p.y > by - 40 && pTop < by + 40);
                  if (hitBeam && typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '遭異星機械心臟【⚡ 紫紅毀滅光束】正面貫穿！', 220);
                  }
                }
              } else if (ahb.beamCharge > 0) {
                ahb.beamCharge -= dt;
                if (ahb.beamCharge <= 0) {
                  ahb.beamFire = 0.95;
                  shakeTime = Math.max(shakeTime, 0.48);
                  playSfx('ult');
                  spawnParticles(ahb.x - 60, ahb.beamY, '#ec4899', 28, true);
                  spawnParticles(ahb.x - 60, ahb.beamY, '#c084fc', 24, true);
                  if (typeof ahb.beamY2 === 'number') {
                    spawnParticles(ahb.x - 60, ahb.beamY2, '#ec4899', 26, true);
                    spawnParticles(ahb.x - 60, ahb.beamY2, '#c084fc', 22, true);
                  }
                }
              } else {
                ahb.beamCd -= dt;
                if (ahb.beamCd <= 0) {
                  ahb.beamCd = enraged ? 2.85 : 3.45;
                  ahb.beamCharge = 1.2;
                  ahb.beamY = Math.max(GROUND_Y - 285, Math.min(GROUND_Y - 54, leadC.y - 44));
                  if (enraged) {
                    const secBy = (ahb.beamY > GROUND_Y - 175) ? (ahb.beamY - 145) : (ahb.beamY + 145);
                    ahb.beamY2 = Math.max(GROUND_Y - 295, Math.min(GROUND_Y - 54, secBy));
                  } else {
                    ahb.beamY2 = null;
                  }
                  playSfx('bossWarn');
                }
              }
            }

            // 擊破異星機械心臟 → 正式啟動 10-4 過關後 4 幕未完待續過場動畫！
            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              ahb.breached = true;
              ahb.beamCharge = 0;
              ahb.beamFire = 0;
              bossAttacks = [];
              projectiles = [];
              bossRef.dead = true;
              document.getElementById('bossHpWrap').style.display = 'none';
              if (cs104) {
                cs104.active = true;
                cs104.elapsed = 0;
                cs104.m1X = ahb.hostageX - 110;
                cs104.m2X = ahb.hostageX + 110;
                cs104.ayuX = ahb.hostageX;
                cs104.ayuY = ahb.hostageY;
                cs104.vortexX = ahb.x + 145;
                cs104.explodeTick = 0;
                cs104.act2Done = false;
                cs104.act3Done = false;
                cs104.act4Done = false;
                cs104.finished = false;
              }
              if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
              playSuccessMusic();
              shakeTime = 0.95;
              flashAlpha = 0.85;
              showToast('💥🫀 異星機械心臟轟爆了！快衝上去救小武老師！', 3000);
            }
          } else if (cs104 && cs104.active && !cs104.finished) {
            // 🎬 10-4 過關後 4 幕過場動畫更新（全長 14.8 秒）
            cs104.elapsed += dt;
            const t4 = cs104.elapsed;
            // 讓英雄群無敵且自動面向右側高台
            for (const p of aliveListC) {
              p.invulnTimer = Math.max(p.invulnTimer || 0, 1.0);
              p.facing = 1;
            }

            if (t4 < 3.2) {
              // 第 1 幕（0.0s~3.2s）：異星心臟連環爆破，英雄們歡呼衝向高台！
              cs104.explodeTick -= dt;
              if (cs104.explodeTick <= 0) {
                cs104.explodeTick = 0.22;
                const ex = ahb.x + (Math.random() - 0.5) * 190;
                const ey = ahb.y + (Math.random() - 0.5) * 190;
                playSfx('brick');
                shakeTime = Math.max(shakeTime, 0.22);
                shockwaves.push({ x: ex, y: ey, r: 18, maxR: 135, alpha: 0.94, color: '#ec4899' });
                spawnParticles(ex, ey, '#ec4899', 16, true);
                spawnParticles(ex, ey, '#fde047', 12, true);
              }
              for (const p of aliveListC) {
                if (p.x < BOSS_ARENA_MIN_X + 365) {
                  p.x += 135 * dt;
                  p.runTime += dt * 10;
                }
              }
            } else if (t4 < 6.8) {
              // 第 2 幕（3.2s~6.8s）：雙魔王啟動「第 11 章未知時空逃脫門」，一左一右把小武老師拉起！
              if (!cs104.act2Done) {
                cs104.act2Done = true;
                shakeTime = 0.65;
                flashAlpha = 0.48;
                playSfx('bossWarn');
                if (typeof stopSuccessMusic === 'function') stopSuccessMusic();
                if (typeof window.playW94HelpBgm === 'function') window.playW94HelpBgm();
                shockwaves.push({ x: cs104.vortexX, y: cs104.vortexY, r: 24, maxR: 260, alpha: 0.96, color: '#a855f7' });
              }
              cs104.ayuY = (GROUND_Y - 350) - 22 - Math.abs(Math.sin(t4 * 12)) * 10;
            } else if (t4 < 10.6) {
              // 第 3 幕（6.8s~10.6s）：雙魔王架著哭喊的小武老師衝進右側巨型時空裂縫消失！
              if (!cs104.act3Done) {
                cs104.act3Done = true;
                shakeTime = 0.5;
                flashAlpha = 0.52;
                playSfx('fireball');
                spawnParticles(cs104.ayuX, cs104.ayuY, '#c084fc', 30, true);
              }
              const k = Math.min(1, dt * 1.45);
              cs104.m1X += (cs104.vortexX - cs104.m1X) * k;
              cs104.ayuX += (cs104.vortexX - cs104.ayuX) * k;
              cs104.m2X += (cs104.vortexX - cs104.m2X) * k;
              cs104.ayuY += (cs104.vortexY - cs104.ayuY) * k;
              for (const p of aliveListC) {
                if (p.x < BOSS_ARENA_MIN_X + 525) {
                  p.x += 120 * dt;
                  p.runTime += dt * 11;
                }
              }
            } else {
              // 第 4 幕（10.6s~14.8s）：第十章完・第十一章震撼預告！
              if (!cs104.act4Done) {
                cs104.act4Done = true;
                playSfx('ult');
                flashAlpha = 0.6;
                shakeTime = 0.35;
                spawnParticles(ahb.hostageX - 35, 260, '#fde047', 34, true);
                spawnParticles(ahb.hostageX - 35, 260, '#38bdf8', 34, true);
              }
            }

            if (t4 >= cs104.duration) {
              cs104.finished = true;
              cs104.active = false;
              contraState.wallCleared = true;
              if (typeof window.stopW94HelpBgm === 'function') window.stopW94HelpBgm();
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 勇闖 10-4 異星機械巢穴，合力轟爆【🫀 異星機械心臟】！沒想到魔鬼教頭思進老師與俊志主任在最後一刻啟動時空裂縫，帶著大喊「為了寒假作業，快點救我出去啊！」的小武老師遁入未知領域——【🔥 第十一章・全新大冒險】未完待續！`);
            }
          }
        }

        // 13. 第 41 關（11-1）管橋中魔王「🛡️ 雪地裝甲坦克（1×4）」AI：
        //     履帶推進（格1）→ 紅光蓄能（格2）→ 重砲轟射（格3）→ 砲管冒煙後座力（格4）
        const tank11 = contraState.snowTank;
        if (tank11 && !tank11.dead && leadC) {
          if (tank11.hitFlash > 0) tank11.hitFlash = Math.max(0, tank11.hitFlash - dt);
          if (!tank11.engaged && leadC.x >= tank11.minX - 460) {
            tank11.engaged = true;
            playSfx('bossWarn');
            showToast('🛡️ 管橋中魔王【雪地裝甲坦克】轟隆現身！跳上高台閃避紅光重砲、集火轟爆裝甲！', 3400);
          }
          if (tank11.engaged) {
            tank11.stateTimer -= dt;
            if (tank11.state === 'advance') {
              tank11.x += tank11.dir * 82 * dt;
              if (tank11.x <= tank11.minX) { tank11.x = tank11.minX; tank11.dir = 1; }
              else if (tank11.x >= tank11.maxX) { tank11.x = tank11.maxX; tank11.dir = -1; }
              if (tank11.stateTimer <= 0) {
                tank11.state = 'charge';
                tank11.stateTimer = 1.05;
                playSfx('bossWarn');
              }
            } else if (tank11.state === 'charge') {
              if (tank11.stateTimer <= 0) {
                tank11.state = 'fire';
                tank11.stateTimer = 0.45;
                shakeTime = Math.max(shakeTime, 0.28);
                playSfx('ult');
                const muzzleX = tank11.x - 92;
                const muzzleY = tank11.y - 72;
                const enragedT = tank11.hp < tank11.maxHp * 0.5;
                const shells = enragedT ? [-0.14, 0, 0.14] : [0];
                shells.forEach((off) => {
                  bossAttacks.push({
                    kind: 'contraOrb', attackerName: '雪地裝甲坦克重砲',
                    x: muzzleX, y: muzzleY,
                    vx: Math.cos(Math.PI + off) * 470, vy: Math.sin(Math.PI + off) * 470,
                    r: 15, life: 3.2, customDmg: 165
                  });
                });
                spawnParticles(muzzleX, muzzleY, '#fb923c', 20, true);
                spawnParticles(muzzleX, muzzleY, '#ef4444', 14, true);
              }
            } else if (tank11.state === 'fire') {
              if (tank11.stateTimer <= 0) {
                tank11.state = 'recoil';
                tank11.stateTimer = 0.85;
                tank11.x = Math.min(tank11.maxX, tank11.x + 18);
              }
            } else if (tank11.state === 'recoil') {
              if (tank11.stateTimer <= 0) {
                tank11.state = 'advance';
                tank11.stateTimer = tank11.hp < tank11.maxHp * 0.5 ? 1.25 : 1.75;
              }
            }
            for (const p of aliveListC) {
              if ((p.invulnTimer || 0) > 0) continue;
              const dims = getPlayerDims(p);
              if (Math.abs(p.x - tank11.x) < tank11.w * 0.44 + dims.w * 0.36 && p.y > tank11.y - tank11.h + 14 && (p.y - dims.h) < tank11.y) {
                if (typeof hurtPlayer === 'function') {
                  hurtPlayer(p, '遭【雪地裝甲坦克】履帶撞擊！', 145);
                }
              }
            }
          }
        }

        // 14. 第 41 關（11-1）關底大魔王「🛸 浮空幽浮母艦（1×4）」AI ＋ 小飛碟群更新！
        if (Array.isArray(contraState.miniUfos) && contraState.miniUfos.length > 0) {
          for (let mi = contraState.miniUfos.length - 1; mi >= 0; mi--) {
            const mu = contraState.miniUfos[mi];
            if (mu.dead) { contraState.miniUfos.splice(mi, 1); continue; }
            mu.life -= dt;
            mu.phase += dt * 6;
            if (mu.hitFlash > 0) mu.hitFlash = Math.max(0, mu.hitFlash - dt);
            if (leadC) {
              const targetX = leadC.x;
              const targetY = leadC.y - 48;
              const dx = targetX - mu.x;
              const dy = targetY - mu.y;
              const dist = Math.max(1, Math.hypot(dx, dy));
              mu.vx += (dx / dist) * 260 * dt;
              mu.vy += (dy / dist) * 260 * dt;
              const spd = Math.hypot(mu.vx, mu.vy);
              if (spd > 230) { mu.vx = (mu.vx / spd) * 230; mu.vy = (mu.vy / spd) * 230; }
            }
            mu.x += mu.vx * dt;
            mu.y += mu.vy * dt + Math.sin(mu.phase) * 22 * dt;
            mu.y = Math.max(84, Math.min(GROUND_Y - 26, mu.y));
            for (const p of aliveListC) {
              if ((p.invulnTimer || 0) > 0) continue;
              const dims = getPlayerDims(p);
              if (Math.hypot(p.x - mu.x, (p.y - dims.h * 0.5) - mu.y) < mu.r + 22) {
                mu.dead = true;
                spawnParticles(mu.x, mu.y, '#38bdf8', 14, true);
                if (typeof hurtPlayer === 'function') {
                  hurtPlayer(p, '遭幽浮母艦空投的【偵察小飛碟】撞擊！', 125);
                }
                break;
              }
            }
            if (mu.life <= 0 || mu.x < camX - 180 || mu.x > camX + VIEW_W + 220) {
              contraState.miniUfos.splice(mi, 1);
            }
          }
        }

        const ufo = contraState.ufoBoss;
        if (ufo && bossRef && bossRef.isContraUfoBoss) {
          if (!ufo.breached) {
            ufo.hoverPhase += dt * 3.1;
            const enragedUfo = bossRef.hp < bossRef.maxHp * 0.5;
            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              ufo.stateTimer -= dt;
              if (ufo.state === 'hover') {
                ufo.x += ufo.vx * (enragedUfo ? 1.28 : 1.0) * dt;
                if (ufo.x <= ufo.minX) { ufo.x = ufo.minX; ufo.vx = Math.abs(ufo.vx); }
                else if (ufo.x >= ufo.maxX) { ufo.x = ufo.maxX; ufo.vx = -Math.abs(ufo.vx); }
                ufo.y = ufo.baseY + Math.sin(ufo.hoverPhase) * 18;

                ufo.orbCd -= dt;
                if (ufo.orbCd <= 0) {
                  ufo.orbCd = enragedUfo ? 1.05 : 1.45;
                  const ang = Math.atan2((leadC.y - 44) - (ufo.y + 42), leadC.x - ufo.x);
                  const fan = enragedUfo ? [-0.28, 0, 0.28] : [-0.18, 0.18];
                  fan.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '浮空幽浮母艦',
                      x: ufo.x, y: ufo.y + 42,
                      vx: Math.cos(ang + off) * 355, vy: Math.sin(ang + off) * 355,
                      r: 11, life: 3.4, customDmg: 145
                    });
                  });
                  playSfx('fireball');
                }

                if (ufo.stateTimer <= 0) {
                  ufo.cycleIdx = (ufo.cycleIdx + 1) % 2;
                  if (ufo.cycleIdx === 1) {
                    ufo.state = 'deploy';
                    ufo.stateTimer = 1.15;
                    playSfx('coin');
                    const spawnCnt = enragedUfo ? 3 : 2;
                    for (let k = 0; k < spawnCnt; k++) {
                      if (contraState.miniUfos.length >= 5) break;
                      contraState.miniUfos.push({
                        id: 'mufo_' + Math.random().toString(36).slice(2),
                        x: ufo.x + (k - (spawnCnt - 1) * 0.5) * 44,
                        y: ufo.y + 62,
                        vx: (k - (spawnCnt - 1) * 0.5) * 90,
                        vy: 120,
                        r: 20, hp: 2.2, maxHp: 2.2, life: 9.5,
                        phase: Math.random() * 6, hitFlash: 0, dead: false
                      });
                    }
                    spawnParticles(ufo.x, ufo.y + 56, '#38bdf8', 18, true);
                  } else {
                    ufo.state = 'charge';
                    ufo.stateTimer = enragedUfo ? 0.95 : 1.15;
                    ufo.beamX = Math.max(ufo.minX, Math.min(ufo.maxX, leadC.x));
                    playSfx('bossWarn');
                  }
                }
              } else if (ufo.state === 'deploy') {
                ufo.y = ufo.baseY + Math.sin(ufo.hoverPhase * 1.4) * 10;
                if (ufo.stateTimer <= 0) {
                  ufo.state = 'charge';
                  ufo.stateTimer = enragedUfo ? 0.95 : 1.15;
                  ufo.beamX = Math.max(ufo.minX, Math.min(ufo.maxX, leadC.x));
                  playSfx('bossWarn');
                }
              } else if (ufo.state === 'charge') {
                ufo.x += (ufo.beamX - ufo.x) * Math.min(1, dt * 6.5);
                ufo.y = ufo.baseY - 8 + Math.sin(ufo.hoverPhase * 4) * 5;
                if (ufo.stateTimer <= 0) {
                  ufo.state = 'beam';
                  ufo.stateTimer = enragedUfo ? 1.25 : 1.05;
                  shakeTime = Math.max(shakeTime, 0.52);
                  playSfx('ult');
                  spawnParticles(ufo.x, ufo.y + 68, '#ef4444', 28, true);
                  spawnParticles(ufo.x, GROUND_Y - 12, '#f43f5e', 24, true);
                }
              } else if (ufo.state === 'beam') {
                if (enragedUfo) {
                  ufo.x += (leadC.x > ufo.x ? 1 : -1) * 72 * dt;
                  ufo.x = Math.max(ufo.minX, Math.min(ufo.maxX, ufo.x));
                }
                ufo.y = ufo.baseY - 10;
                const wingOff = ufo.wingBeamOffset || 220;
                for (const p of aliveListC) {
                  if ((p.invulnTimer || 0) > 0) continue;
                  const hitCenter = Math.abs(p.x - ufo.x) < 54;
                  const hitWings = enragedUfo && (Math.abs(p.x - (ufo.x - wingOff)) < 26 || Math.abs(p.x - (ufo.x + wingOff)) < 26);
                  if ((hitCenter || hitWings) && p.y > ufo.y + 42) {
                    if (typeof hurtPlayer === 'function') {
                      hurtPlayer(p, hitCenter ? '遭浮空幽浮母艦【⚡ 垂直猩紅電漿光柱】正面轟擊！' : '遭浮空幽浮母艦【⚡ 雙側翼護衛雷射】掃中重傷！', hitCenter ? 215 : 165);
                    }
                  }
                }
                if (ufo.stateTimer <= 0) {
                  ufo.state = 'hover';
                  ufo.stateTimer = enragedUfo ? 1.75 : 2.35;
                }
              }
            } else {
              ufo.y = ufo.baseY + Math.sin(ufo.hoverPhase) * 14;
            }

            bossRef.x = ufo.x;
            bossRef.y = ufo.y + 65;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              ufo.breached = true;
              bossRef.dead = true;
              bossAttacks = [];
              contraState.miniUfos = [];
              contraState.clearTimer = 2.3;
              document.getElementById('bossHpWrap').style.display = 'none';
              shakeTime = 0.85;
              flashAlpha = 0.7;
              playSfx('ult');
              spawnParticles(ufo.x, ufo.y, '#ef4444', 36, true);
              spawnParticles(ufo.x, ufo.y, '#38bdf8', 32, true);
              shockwaves.push({ x: ufo.x, y: ufo.y, r: 18, maxR: 220, alpha: 0.98, color: '#38bdf8' });
              showToast('💥🛸 浮空幽浮母艦核心徹底引爆！極光冰原防線突破成功！', 3600);
            }
          } else if (!contraState.wallCleared) {
            contraState.clearTimer -= dt;
            ufo.explodeTick += dt;
            if (ufo.explodeTick >= 0.24) {
              ufo.explodeTick = 0;
              const ex = ufo.x + (Math.random() - 0.5) * 190;
              const ey = ufo.y + (Math.random() - 0.5) * 85;
              spawnParticles(ex, ey, Math.random() < 0.5 ? '#fde047' : '#ef4444', 18, true);
              playSfx('brick');
            }
            if (contraState.clearTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 迎著極光雪夜勇闖 11-1 冰原突擊、衝破三座爆破冰原管橋，擊毀管橋中魔王【🛡️ 雪地裝甲坦克】並合力轟爆關底大魔王【🛸 浮空幽浮母艦】！小武老師的線索就在更深處的冰原基地！`);
            }
          }
        }

        // 15. 第 42 關（11-2）極地能源核心廠：火焰噴嘴陷阱 ＋ 可擊毀高壓雷射防線 ＋ 巨型重裝火焰機甲 (1×4) AI！
        if (Array.isArray(contraState.flameNozzles) && contraState.flameNozzles.length > 0) {
          const nowT112 = performance.now() * 0.001;
          for (const fn of contraState.flameNozzles) {
            const cyc = (nowT112 + fn.phase) % fn.cycle;
            fn.state = cyc >= fn.fireStart ? 'fire' : (cyc >= fn.warnStart ? 'warn' : 'idle');
            if (fn.state === 'fire') {
              for (const p of aliveListC) {
                if ((p.invulnTimer || 0) > 0) continue;
                const dims = getPlayerDims(p);
                let hitFn = false;
                if (fn.dir === 'up') {
                  hitFn = Math.abs(p.x - fn.x) < 28 + dims.w * 0.34 && p.y > fn.y - fn.len && (p.y - dims.h) < fn.y;
                } else {
                  hitFn = p.x < fn.x && p.x > fn.x - fn.len && p.y > fn.y - 26 && (p.y - dims.h) < fn.y + 26;
                }
                if (hitFn && typeof hurtPlayer === 'function') {
                  hurtPlayer(p, '遭 11-2 能源廠【🔥 火焰噴嘴陷阱】烈焰灼傷！', 155);
                }
              }
            }
          }
        }

        if (Array.isArray(contraState.laserGates) && contraState.laserGates.length > 0) {
          const nowT112L = performance.now() * 0.001;
          for (const lg of contraState.laserGates) {
            if (lg.dead) continue;
            if (lg.hitFlash > 0) lg.hitFlash = Math.max(0, lg.hitFlash - dt);
            const cyc = (nowT112L + lg.phase) % lg.cycle;
            lg.state = cyc >= lg.fireStart ? 'active' : (cyc >= lg.warnStart ? 'warn' : 'off');
            if (lg.state === 'active') {
              for (const p of aliveListC) {
                if ((p.invulnTimer || 0) > 0) continue;
                const dims = getPlayerDims(p);
                if (Math.abs(p.x - lg.x) < 22 + dims.w * 0.32 && p.y > lg.topY && (p.y - dims.h) < lg.botY) {
                  if (typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '誤觸 11-2【⚡ 高壓雷射防線】！（可開槍摧毀上下發射器永久關閉）', 170);
                  }
                }
              }
            }
          }
        }

        const fm = contraState.flameMechaBoss;
        if (fm && bossRef && bossRef.isContraFlameMecha) {
          if (!fm.breached) {
            const enragedFm = bossRef.hp < bossRef.maxHp * 0.5;
            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              // 🏟️ 高處雙魔王觀戰台：思進教頭＆俊志主任輪流說風涼話、嘲笑跳動與激怒主角 💢
              const sd = fm.spectatorDeck;
              if (sd) {
                sd.laughPhase += dt * 11;
                if (sd.angerTimer > 0) sd.angerTimer = Math.max(0, sd.angerTimer - dt);
                if (sd.bubbleTimer > 0) {
                  sd.bubbleTimer = Math.max(0, sd.bubbleTimer - dt);
                  if (sd.bubbleTimer <= 0 && sd.state === 'taunt') sd.state = 'watch';
                }
                sd.tauntTimer -= dt;
                if (sd.tauntTimer <= 0 && sd.lines && sd.lines.length) {
                  const entry = sd.lines[sd.tauntIndex % sd.lines.length];
                  sd.tauntIndex += 1;
                  sd.speaker = entry.who;
                  sd.currentLine = entry.text;
                  sd.state = 'taunt';
                  sd.bubbleTimer = 3.2;
                  sd.tauntTimer = 4.6;
                  sd.angerTimer = 2.6;
                  for (const ap of aliveListC) ap.angerFxTimer = 2.6;
                }
              }
              fm.stateTimer -= dt;
              if (fm.state === 'march') {
                const spd = enragedFm ? 118 : 88;
                fm.x += fm.dir * spd * dt;
                if (fm.x <= fm.minX) { fm.x = fm.minX; fm.dir = 1; }
                else if (fm.x >= fm.maxX) { fm.x = fm.maxX; fm.dir = -1; }

                fm.orbCd -= dt;
                if (fm.orbCd <= 0) {
                  fm.orbCd = enragedFm ? 0.95 : 1.32;
                  const muzzleX = fm.x - 95;
                  const muzzleY = fm.y - 125;
                  const ang = Math.atan2((leadC.y - 46) - muzzleY, leadC.x - muzzleX);
                  const fan = enragedFm ? [-0.22, 0, 0.22] : [-0.12, 0.12];
                  fan.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '巨型重裝火焰機甲',
                      x: muzzleX, y: muzzleY,
                      vx: Math.cos(ang + off) * 380, vy: Math.sin(ang + off) * 380,
                      r: 12, life: 3.2, customDmg: 155
                    });
                  });
                  playSfx('fireball');
                }

                if (fm.stateTimer <= 0) {
                  fm.state = 'charge';
                  fm.stateTimer = enragedFm ? 0.95 : 1.15;
                  fm.barrageFired = false;
                  playSfx('bossWarn');
                }
              } else if (fm.state === 'charge') {
                if (fm.stateTimer <= 0) {
                  fm.attackToggle = (fm.attackToggle + 1) % 2;
                  if (fm.attackToggle === 1) {
                    fm.state = 'flamethrower';
                    fm.stateTimer = enragedFm ? 1.55 : 1.35;
                    shakeTime = Math.max(shakeTime, 0.45);
                    playSfx('ult');
                    spawnParticles(fm.x - 105, fm.y - 78, '#fb923c', 26, true);
                    spawnParticles(fm.x - 105, fm.y - 78, '#ef4444', 20, true);
                  } else {
                    fm.state = 'barrage';
                    fm.stateTimer = 0.85;
                    fm.barrageFired = true;
                    shakeTime = Math.max(shakeTime, 0.36);
                    playSfx('ult');
                    const count = enragedFm ? 6 : 4;
                    for (let k = 0; k < count; k++) {
                      const vx = -(250 + k * 68 + Math.random() * 25);
                      const vy = -(340 + (k % 3) * 85);
                      bossAttacks.push({
                        kind: 'contraOrb', attackerName: '火焰機甲熔核火球',
                        x: fm.x - 86, y: fm.y - 155,
                        vx, vy, grav: 580,
                        r: 14, life: 3.6, customDmg: 165
                      });
                    }
                    spawnParticles(fm.x - 86, fm.y - 155, '#fde047', 24, true);
                  }
                }
              } else if (fm.state === 'flamethrower') {
                const jetX1 = fm.x - 535;
                const jetX2 = fm.x - 85;
                const jetTop = fm.y - 118;
                const jetBot = fm.y - 14;
                if (Math.random() < 0.45) {
                  spawnParticles(jetX1 + Math.random() * (jetX2 - jetX1), jetTop + Math.random() * (jetBot - jetTop), '#fb923c', 2, false);
                }
                for (const p of aliveListC) {
                  if ((p.invulnTimer || 0) > 0) continue;
                  const dims = getPlayerDims(p);
                  if (p.x > jetX1 && p.x < jetX2 && p.y > jetTop && (p.y - dims.h) < jetBot) {
                    if (typeof hurtPlayer === 'function') {
                      hurtPlayer(p, '遭巨型重裝火焰機甲【🔥 超溫烈焰噴射】正面吞噬！快跳上鋼鐵高台！', 195);
                    }
                  }
                }
                if (fm.stateTimer <= 0) {
                  fm.state = 'vent';
                  fm.stateTimer = 1.15;
                  spawnParticles(fm.x, fm.y - 175, '#e2e8f0', 18, true);
                  addFloatText(fm.x, fm.y - 220, '💨 機甲過熱散熱中！1.35 倍破防輸出！', '#fde047');
                }
              } else if (fm.state === 'barrage') {
                if (fm.stateTimer <= 0) {
                  fm.state = 'vent';
                  fm.stateTimer = 1.05;
                  spawnParticles(fm.x, fm.y - 175, '#e2e8f0', 16, true);
                  addFloatText(fm.x, fm.y - 220, '💨 機甲過熱散熱中！1.35 倍破防輸出！', '#fde047');
                }
              } else if (fm.state === 'vent') {
                if (Math.random() < 0.35) {
                  spawnParticles(fm.x + (Math.random() - 0.5) * 90, fm.y - 170, '#cbd5e1', 1, false);
                }
                if (fm.stateTimer <= 0) {
                  fm.state = 'march';
                  fm.stateTimer = enragedFm ? 1.55 : 2.15;
                }
              }

              // 機甲本體接觸傷害
              for (const p of aliveListC) {
                if ((p.invulnTimer || 0) > 0) continue;
                const dims = getPlayerDims(p);
                if (Math.abs(p.x - fm.x) < 92 + dims.w * 0.36 && p.y > fm.y - 190 && (p.y - dims.h) < fm.y) {
                  if (typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '遭【🤖 巨型重裝火焰機甲】重裝衝撞！', 155);
                  }
                }
              }
            }

            bossRef.x = fm.x;
            bossRef.y = fm.y;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              fm.breached = true;
              bossRef.dead = true;
              bossAttacks = [];
              contraState.clearTimer = 3.0;
              if (fm.spectatorDeck) {
                const sd = fm.spectatorDeck;
                sd.state = 'panic';
                sd.speaker = 0;
                sd.currentLine = '慘了！！火焰機甲爆了！！主任快溜啊──！！';
                sd.bubbleTimer = 3.0;
                sd.angerTimer = 0;
                sd.fleeDelay = 0.55;
                sd.fleeVx = 0;
                sd.fleeOffsetX = 0;
              }
              document.getElementById('bossHpWrap').style.display = 'none';
              shakeTime = 0.9;
              flashAlpha = 0.75;
              playSfx('ult');
              spawnParticles(fm.x, fm.y - 105, '#fb923c', 38, true);
              spawnParticles(fm.x, fm.y - 105, '#fde047', 34, true);
              shockwaves.push({ x: fm.x, y: fm.y - 105, r: 20, maxR: 250, alpha: 0.98, color: '#fb923c' });
              showToast('💥🤖 巨型重裝火焰機甲核心徹底熔毀！高處雙魔王嚇到落荒而逃！', 3800);
            }
          } else if (!contraState.wallCleared) {
            contraState.clearTimer -= dt;
            fm.explodeTick += dt;
            if (fm.spectatorDeck) {
              const sd = fm.spectatorDeck;
              sd.laughPhase += dt * 18;
              if (sd.fleeDelay > 0) {
                sd.fleeDelay = Math.max(0, sd.fleeDelay - dt);
              } else {
                sd.state = 'flee';
                sd.fleeVx = Math.min(460, sd.fleeVx + 720 * dt);
                sd.fleeOffsetX += sd.fleeVx * dt;
                if (sd.fleeOffsetX > 95) {
                  sd.speaker = 1;
                  sd.currentLine = '教頭等等我！我們去下一關設陷阱──！';
                }
                if (Math.random() < 0.45) {
                  spawnParticles(sd.x + sd.fleeOffsetX - 30, sd.y - 8, '#e2e8f0', 2, false);
                }
              }
            }
            if (fm.explodeTick >= 0.22) {
              fm.explodeTick = 0;
              const ex = fm.x + (Math.random() - 0.5) * 180;
              const ey = fm.y - 30 - Math.random() * 170;
              spawnParticles(ex, ey, Math.random() < 0.5 ? '#fde047' : '#fb923c', 18, true);
              playSfx('brick');
            }
            if (contraState.clearTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 勇闖 11-2 極地能源核心廠，突破火焰噴嘴與高壓雷射防線，並趁過熱破防合力轟爆【🤖 巨型重裝火焰機甲】！小武老師的蹤跡就在更前方的冰原要塞深處！`);
            }
          }
        }

        // 16. 第 43 關（11-3）冰原要塞・兵工機庫：高速自動礦車 ＋ 伸縮機械爪 ＋ 尖刺裝甲防爆門 ＋ 機庫裝甲核心閘門 (1×4) AI！
        if (Array.isArray(contraState.minecarts) && contraState.minecarts.length > 0) {
          for (const mc of contraState.minecarts) {
            const prevX = mc.x;
            let someoneRiding = false;
            for (const p of aliveListC) {
              if (p.contraDropTimer > 0) continue;
              const dims = getPlayerDims(p);
              if (p.x + dims.w * 0.36 > mc.x && p.x - dims.w * 0.36 < mc.x + mc.w && p.vy >= 0 && p.y >= mc.y - 8 && p.y <= mc.y + 24) {
                p.y = mc.y;
                p.vy = 0;
                p.onGround = true;
                p.jumpsLeft = p.maxJumps;
                someoneRiding = true;
                if (mc.state === 'idle') {
                  mc.state = 'forward';
                  mc.dir = 1;
                  playSfx('spring');
                  addFloatText(mc.x + mc.w * 0.5, mc.y - 36, '🚃 礦車啟動！全速衝過深淵！', '#fde047');
                }
              }
            }

            if (mc.state === 'forward') {
              mc.x += mc.speed * dt;
              mc.wheelAngle += dt * 14;
              if (mc.x >= mc.maxX) {
                mc.x = mc.maxX;
                mc.state = 'waitEnd';
                mc.waitTimer = 1.6;
              }
            } else if (mc.state === 'waitEnd') {
              mc.waitTimer -= dt;
              if (mc.waitTimer <= 0) {
                mc.state = 'return';
                mc.dir = -1;
              }
            } else if (mc.state === 'return') {
              mc.x -= (mc.speed * 0.85) * dt;
              mc.wheelAngle -= dt * 11;
              if (mc.x <= mc.minX) {
                mc.x = mc.minX;
                mc.state = 'idle';
                mc.dir = 1;
              }
            }

            mc.dx = mc.x - prevX;
            if (mc.dx !== 0 && someoneRiding) {
              for (const p of aliveListC) {
                const dims = getPlayerDims(p);
                if (p.onGround && Math.abs(p.y - mc.y) <= 8 && p.x + dims.w * 0.36 > prevX - 10 && p.x - dims.w * 0.36 < prevX + mc.w + 10) {
                  p.x += mc.dx;
                }
              }
            }
          }
        }

        if (Array.isArray(contraState.mechClaws) && contraState.mechClaws.length > 0) {
          for (const cl of contraState.mechClaws) {
            if (cl.hitFlash > 0) cl.hitFlash = Math.max(0, cl.hitFlash - dt);
            if (cl.stunCd > 0) cl.stunCd = Math.max(0, cl.stunCd - dt);
            if (cl.x < camX - 240 || cl.x > camX + VIEW_W + 240) continue;

            if (cl.state === 'idle') {
              cl.ext = Math.max(36, cl.ext - 160 * dt);
              cl.timer -= dt;
              if (cl.timer <= 0) {
                cl.state = 'warn';
                cl.timer = 0.72;
                playSfx('bossWarn');
              }
            } else if (cl.state === 'warn') {
              cl.timer -= dt;
              if (cl.timer <= 0) {
                cl.state = 'strike';
                cl.timer = 0.65;
                playSfx('brick');
              }
            } else if (cl.state === 'strike') {
              cl.ext = Math.min(cl.maxExt, cl.ext + 920 * dt);
              if (cl.ext >= cl.maxExt) {
                cl.timer -= dt;
                if (cl.timer <= 0) {
                  cl.state = 'retract';
                }
              }
            } else if (cl.state === 'retract') {
              cl.ext = Math.max(36, cl.ext - 340 * dt);
              if (cl.ext <= 36) {
                cl.state = 'idle';
                cl.timer = 1.35;
              }
            }

            // 爪頭碰撞傷害判定
            const clawHeadY = cl.topY + cl.ext;
            if (cl.ext > 65) {
              for (const p of aliveListC) {
                if ((p.invulnTimer || 0) > 0) continue;
                const dims = getPlayerDims(p);
                if (Math.abs(p.x - cl.x) < 28 + dims.w * 0.34 && p.y > clawHeadY - 26 && (p.y - dims.h) < clawHeadY + 26) {
                  if (typeof hurtPlayer === 'function') {
                    hurtPlayer(p, '被兵工機庫【🦾 伸縮機械爪】夾擊重創！（開槍打爪頭可暫時擊退）', 155);
                  }
                }
              }
            }
          }
        }

        if (Array.isArray(contraState.spikeGates) && contraState.spikeGates.length > 0) {
          for (const sg of contraState.spikeGates) {
            if (sg.open) continue;
            let aliveCores = 0;
            for (const c of sg.cores) {
              if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
              if (!c.dead) aliveCores++;
            }
            if (aliveCores === 0) {
              sg.open = true;
              shakeTime = Math.max(shakeTime, 0.45);
              flashAlpha = Math.max(flashAlpha, 0.36);
              playSfx('ult');
              shockwaves.push({ x: sg.x, y: GROUND_Y - 170, r: 22, maxR: 230, alpha: 0.95, color: '#fb923c' });
              spawnParticles(sg.x, GROUND_Y - 160, '#fb923c', 30, true);
              addFloatText(sg.x, GROUND_Y - 260, `💥 ${sg.label}破門成功！全速衝鋒！`, '#fde047');
              showToast(`💥 【${sg.label}】全部門鎖核心已轟爆！防爆鋼門開啟！`, 2400);
            } else {
              for (const p of aliveListC) {
                const dims = getPlayerDims(p);
                if (p.x + dims.w * 0.42 >= sg.x - 18 && p.x < sg.x + 32) {
                  p.x = sg.x - 18 - dims.w * 0.42;
                  p.vx = Math.min(p.vx, -190);
                  p.vy = Math.min(p.vy, -240);
                  if ((p.invulnTimer || 0) <= 0 && typeof hurtPlayer === 'function') {
                    hurtPlayer(p, `撞上了【🚧 ${sg.label}】防爆鋼刺！請先點放轟爆紅色門鎖核心！`, 155);
                  }
                }
              }
            }
          }
        }

        const hg = contraState.hangarGateBoss;
        if (hg && bossRef && bossRef.isContraHangarGate) {
          if (!hg.breached) {
            const enragedHg = bossRef.hp < bossRef.maxHp * 0.5;
            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              // 🏟️ 高處雙魔王觀戰台嘲諷與主角 💢 怒氣
              const sd = hg.spectatorDeck;
              if (sd) {
                sd.laughPhase += dt * 11;
                if (sd.angerTimer > 0) sd.angerTimer = Math.max(0, sd.angerTimer - dt);
                if (sd.bubbleTimer > 0) {
                  sd.bubbleTimer = Math.max(0, sd.bubbleTimer - dt);
                  if (sd.bubbleTimer <= 0 && sd.state === 'taunt') sd.state = 'watch';
                }
                sd.tauntTimer -= dt;
                if (sd.tauntTimer <= 0 && sd.lines && sd.lines.length) {
                  const entry = sd.lines[sd.tauntIndex % sd.lines.length];
                  sd.tauntIndex += 1;
                  sd.speaker = entry.who;
                  sd.currentLine = entry.text;
                  sd.state = 'taunt';
                  sd.bubbleTimer = 3.2;
                  sd.tauntTimer = 4.6;
                  sd.angerTimer = 2.6;
                  for (const ap of aliveListC) ap.angerFxTimer = 2.6;
                }
              }

              hg.stateTimer -= dt;
              if (hg.state === 'closed') {
                // 閉鎖防禦（0.45 倍減傷，地面雙管重砲開火！）
                hg.turretCd -= dt;
                if (hg.turretCd <= 0) {
                  hg.turretCd = enragedHg ? 0.85 : 1.18;
                  const muzzleX = hg.x - 122;
                  const muzzleY = hg.y - 54;
                  const ang = Math.atan2((leadC.y - 46) - muzzleY, leadC.x - muzzleX);
                  const fan = enragedHg ? [-0.18, 0, 0.18] : [-0.08, 0.08];
                  fan.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '機庫地面雙管重砲',
                      x: muzzleX, y: muzzleY,
                      vx: Math.cos(ang + off) * 395, vy: Math.sin(ang + off) * 395,
                      r: 12, life: 3.2, customDmg: 155
                    });
                  });
                  playSfx('fireball');
                  spawnParticles(muzzleX, muzzleY, '#fb923c', 10, true);
                }
                if (hg.stateTimer <= 0) {
                  hg.state = 'charge';
                  hg.stateTimer = enragedHg ? 0.95 : 1.15;
                  playSfx('bossWarn');
                  addFloatText(hg.x - 180, hg.y - 190, '⚡ 裂縫充能中！準備集火！', '#fde047');
                }
              } else if (hg.state === 'charge') {
                if (Math.random() < 0.45) {
                  spawnParticles(hg.x - 20 + (Math.random() - 0.5) * 36, hg.y - 125 + (Math.random() - 0.5) * 110, '#fde047', 1, false);
                }
                if (hg.stateTimer <= 0) {
                  hg.state = 'open';
                  hg.stateTimer = enragedHg ? 3.1 : 3.6;
                  hg.waveCd = 0.45;
                  shakeTime = Math.max(shakeTime, 0.35);
                  playSfx('ult');
                  addFloatText(hg.x - 180, hg.y - 195, '🔥 核心全開！1.4 倍破防！', '#38bdf8');
                }
              } else if (hg.state === 'open') {
                // 核心全開（1.4 倍破防集中輸出 ＋ 扇形電漿核心波！）
                hg.waveCd -= dt;
                if (hg.waveCd <= 0) {
                  hg.waveCd = enragedHg ? 0.85 : 1.18;
                  const coreX = hg.x - 18;
                  const coreY = hg.y - 165;
                  const ang = Math.atan2((leadC.y - 46) - coreY, leadC.x - coreX);
                  const spreads = enragedHg ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.28, 0, 0.28];
                  spreads.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '機庫電漿核心波',
                      x: coreX, y: coreY,
                      vx: Math.cos(ang + off) * 375, vy: Math.sin(ang + off) * 375,
                      r: 13, life: 3.4, customDmg: 165
                    });
                  });
                  playSfx('fireball');
                  spawnParticles(coreX, coreY, '#38bdf8', 14, true);
                }
                if (hg.stateTimer <= 0) {
                  hg.state = 'closed';
                  hg.stateTimer = enragedHg ? 2.1 : 2.7;
                  playSfx('brick');
                }
              }
            }

            bossRef.x = hg.x;
            bossRef.y = hg.y;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              hg.breached = true;
              bossRef.dead = true;
              bossAttacks = [];
              contraState.clearTimer = 3.2;
              if (hg.spectatorDeck) {
                const sd = hg.spectatorDeck;
                sd.state = 'panic';
                sd.speaker = 0;
                sd.currentLine = '哇啊啊！機庫核心閘門被轟爛了！！快撤退到 11-4 最終巢穴！！';
                sd.bubbleTimer = 3.2;
                sd.angerTimer = 0;
                sd.fleeDelay = 0.5;
                sd.fleeVx = 0;
                sd.fleeOffsetX = 0;
              }
              document.getElementById('bossHpWrap').style.display = 'none';
              shakeTime = 0.95;
              flashAlpha = 0.78;
              playSfx('ult');
              spawnParticles(hg.x, hg.y - 120, '#38bdf8', 36, true);
              spawnParticles(hg.x, hg.y - 120, '#fb923c', 36, true);
              shockwaves.push({ x: hg.x, y: hg.y - 120, r: 24, maxR: 260, alpha: 0.98, color: '#38bdf8' });
              showToast('💥🚪 機庫裝甲核心閘門徹底爆破！雙魔王恐慌撤退至 11-4 最終巢穴！', 3800);
            }
          } else if (!contraState.wallCleared) {
            contraState.clearTimer -= dt;
            hg.explodeTick += dt;
            if (hg.spectatorDeck) {
              const sd = hg.spectatorDeck;
              sd.laughPhase += dt * 18;
              if (sd.fleeDelay > 0) {
                sd.fleeDelay = Math.max(0, sd.fleeDelay - dt);
              } else {
                sd.state = 'flee';
                sd.fleeVx = Math.min(480, sd.fleeVx + 750 * dt);
                sd.fleeOffsetX += sd.fleeVx * dt;
                if (sd.fleeOffsetX > 95) {
                  sd.speaker = 1;
                  sd.currentLine = '教頭等等我！11-4 最終巢穴我們一定要守住啊──！';
                }
                if (Math.random() < 0.45) {
                  spawnParticles(sd.x + sd.fleeOffsetX - 30, sd.y - 8, '#e2e8f0', 2, false);
                }
              }
            }
            if (hg.explodeTick >= 0.20) {
              hg.explodeTick = 0;
              const ex = hg.x + (Math.random() - 0.5) * 190;
              const ey = hg.y - 30 - Math.random() * 190;
              spawnParticles(ex, ey, Math.random() < 0.5 ? '#fde047' : '#ef4444', 18, true);
              playSfx('brick');
            }
            if (contraState.clearTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 突破 11-3 冰原要塞・兵工機庫，搭乘高速礦車跨越深淵、閃過伸縮機械爪與尖刺防爆門，並轟爆關底大魔王【🚪 機庫裝甲核心閘門】！雙魔王已逃往 11-4 最終巢穴！`);
            }
          }
        }

        // 17. 第 44 關（11-4）異形巢穴・最終母巢核心：異形孢子囊＋幼蟲孵化＋生化毒霧噴口＋異形神經眼球砲塔＋異形母巢終極心臟 (1×4) AI！
        if (Array.isArray(contraState.hivePods) && contraState.hivePods.length > 0) {
          for (const hp of contraState.hivePods) {
            if (hp.dead) continue;
            if (hp.hitFlash > 0) hp.hitFlash = Math.max(0, hp.hitFlash - dt);
            if (!leadC || Math.abs(hp.x - leadC.x) > 760) continue;
            hp.cd -= dt;
            if (hp.cd <= 0) {
              hp.cd = 3.2 + Math.random() * 0.9;
              if (contraState.hiveSpawns && contraState.hiveSpawns.length < 10) {
                const dir = leadC.x < hp.x ? -1 : 1;
                contraState.hiveSpawns.push({
                  id: 'hs_' + Math.random().toString(36).slice(2),
                  x: hp.x,
                  y: hp.ceiling ? (hp.y + 28) : (GROUND_Y - 18),
                  vx: dir * (165 + Math.random() * 45),
                  vy: hp.ceiling ? 120 : -240,
                  r: 18,
                  hp: 2,
                  life: 7.5,
                  hitFlash: 0,
                  hopTimer: 0.7 + Math.random() * 0.6
                });
                spawnParticles(hp.x, hp.y, '#e879f9', 8, true);
              }
            }
          }
        }

        if (Array.isArray(contraState.hiveSpawns) && contraState.hiveSpawns.length > 0) {
          for (let i = contraState.hiveSpawns.length - 1; i >= 0; i--) {
            const sp = contraState.hiveSpawns[i];
            sp.life -= dt;
            if (sp.hitFlash > 0) sp.hitFlash = Math.max(0, sp.hitFlash - dt);
            sp.vy += GRAVITY * 0.65 * dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            if (sp.y >= GROUND_Y - 16) {
              sp.y = GROUND_Y - 16;
              sp.vy = 0;
              sp.hopTimer -= dt;
              if (sp.hopTimer <= 0) {
                sp.hopTimer = 0.85 + Math.random() * 0.55;
                sp.vy = -340;
                if (leadC) sp.vx = (leadC.x < sp.x ? -1 : 1) * (175 + Math.random() * 45);
              }
            }
            for (const p of aliveListC) {
              if (Math.hypot(p.x - sp.x, (p.y - 36) - sp.y) < sp.r + 22) {
                hurtPlayer(p, '異形幼蟲飛撲', 140, sp.x);
                sp.life = 0;
                spawnParticles(sp.x, sp.y, '#e879f9', 10, true);
                break;
              }
            }
            if (sp.life <= 0 || sp.hp <= 0 || sp.y > VIEW_H + 100) {
              contraState.hiveSpawns.splice(i, 1);
            }
          }
        }

        if (Array.isArray(contraState.acidVents) && contraState.acidVents.length > 0) {
          for (const av of contraState.acidVents) {
            av.timer -= dt;
            if (av.state === 'idle' && av.timer <= 0) {
              av.state = 'warn';
              av.timer = 0.85;
            } else if (av.state === 'warn' && av.timer <= 0) {
              av.state = 'spray';
              av.timer = 1.30;
              if (leadC && Math.abs(av.x - leadC.x) < 640) playSfx('fireball');
            } else if (av.state === 'spray' && av.timer <= 0) {
              av.state = 'idle';
              av.timer = 1.55;
            }
            if (av.state === 'spray') {
              for (const p of aliveListC) {
                if (Math.abs(p.x - av.x) < av.w * 0.5 + 16 && p.y > av.y - av.height && p.y - 60 < av.y) {
                  hurtPlayer(p, '高壓生化酸柱', 165, av.x);
                }
              }
            }
          }
        }

        if (Array.isArray(contraState.hiveEyes) && contraState.hiveEyes.length > 0) {
          for (const he of contraState.hiveEyes) {
            if (he.dead) continue;
            if (he.hitFlash > 0) he.hitFlash = Math.max(0, he.hitFlash - dt);
            if (!leadC || Math.abs(he.x - leadC.x) > 740) continue;
            he.cd -= dt;
            if (he.cd <= 0) {
              he.cd = 1.85;
              const ang = Math.atan2((leadC.y - 46) - he.y, leadC.x - he.x);
              [-0.22, 0, 0.22].forEach((off) => {
                bossAttacks.push({
                  kind: 'contraOrb', attackerName: '異形神經眼球砲塔',
                  x: he.x, y: he.y,
                  vx: Math.cos(ang + off) * 355, vy: Math.sin(ang + off) * 355,
                  r: 11, life: 3.2, customDmg: 150
                });
              });
              playSfx('fireball');
              spawnParticles(he.x, he.y, '#e879f9', 8, true);
            }
          }
        }

        const hh = contraState.hiveHeartBoss;
        if (hh && bossRef && bossRef.isContraHiveHeart) {
          if (!hh.breached) {
            const enragedHh = bossRef.hp < bossRef.maxHp * 0.5;
            if (bossArenaLocked && !bossRef.dead && !bossRef.dying && leadC) {
              // 🏟️ 高處雙魔王觀戰台嘲諷與主角 💢 怒氣
              const sd = hh.spectatorDeck;
              if (sd) {
                sd.laughPhase += dt * 11;
                if (sd.angerTimer > 0) sd.angerTimer = Math.max(0, sd.angerTimer - dt);
                if (sd.bubbleTimer > 0) {
                  sd.bubbleTimer = Math.max(0, sd.bubbleTimer - dt);
                  if (sd.bubbleTimer <= 0 && sd.state === 'taunt') sd.state = 'watch';
                }
                sd.tauntTimer -= dt;
                if (sd.tauntTimer <= 0 && sd.lines && sd.lines.length) {
                  const entry = sd.lines[sd.tauntIndex % sd.lines.length];
                  sd.tauntIndex += 1;
                  sd.speaker = entry.who;
                  sd.currentLine = entry.text;
                  sd.state = 'taunt';
                  sd.bubbleTimer = 3.2;
                  sd.tauntTimer = 4.6;
                  sd.angerTimer = 2.6;
                  for (const ap of aliveListC) ap.angerFxTimer = 2.6;
                }
              }

              hh.stateTimer -= dt;
              if (hh.state === 'shell') {
                // 肋骨護甲脈動（0.5 倍減傷，發射三向神經孢子彈＋孵化異形幼蟲！）
                hh.podCd -= dt;
                if (hh.podCd <= 0) {
                  hh.podCd = enragedHh ? 1.05 : 1.45;
                  const muzzleX = hh.x - 110;
                  const muzzleY = hh.y - 175;
                  const ang = Math.atan2((leadC.y - 46) - muzzleY, leadC.x - muzzleX);
                  const fan = enragedHh ? [-0.26, 0, 0.26] : [-0.14, 0.14];
                  fan.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '母巢神經孢子彈',
                      x: muzzleX, y: muzzleY,
                      vx: Math.cos(ang + off) * 385, vy: Math.sin(ang + off) * 385,
                      r: 12, life: 3.4, customDmg: 155
                    });
                  });
                  if (contraState.hiveSpawns && contraState.hiveSpawns.length < 4 && Math.random() < 0.65) {
                    contraState.hiveSpawns.push({
                      id: 'hsb_' + Math.random().toString(36).slice(2),
                      x: hh.x - 95, y: hh.y - 42,
                      vx: -210 - Math.random() * 50, vy: -260,
                      r: 18, hp: 2, life: 7.5, hitFlash: 0, hopTimer: 0.7
                    });
                  }
                  playSfx('fireball');
                  spawnParticles(muzzleX, muzzleY, '#e879f9', 10, true);
                }
                if (hh.stateTimer <= 0) {
                  hh.state = 'charge';
                  hh.stateTimer = enragedHh ? 0.90 : 1.10;
                  playSfx('bossWarn');
                  addFloatText(hh.x - 180, hh.y - 210, '⚡ 母巢高溫充能！準備集火核心！', '#fde047');
                }
              } else if (hh.state === 'charge') {
                if (Math.random() < 0.5) {
                  spawnParticles(hh.x - 20 + (Math.random() - 0.5) * 60, hh.y - 170 + (Math.random() - 0.5) * 120, '#fb923c', 2, false);
                }
                if (hh.stateTimer <= 0) {
                  hh.state = 'exposed';
                  hh.stateTimer = enragedHh ? 3.2 : 3.7;
                  hh.waveCd = 0.42;
                  shakeTime = Math.max(shakeTime, 0.4);
                  playSfx('ult');
                  addFloatText(hh.x - 185, hh.y - 215, '🫀 肋骨全開！1.45 倍核心破防！', '#38bdf8');
                }
              } else if (hh.state === 'exposed') {
                // 肋骨全開核心曝露（1.45 倍破防集中輸出 ＋ 5～7 向青藍電漿核心波！）
                hh.waveCd -= dt;
                if (hh.waveCd <= 0) {
                  hh.waveCd = enragedHh ? 0.78 : 1.08;
                  const coreX = hh.x - 12;
                  const coreY = hh.y - 175;
                  const ang = Math.atan2((leadC.y - 46) - coreY, leadC.x - coreX);
                  const spreads = enragedHh
                    ? [-0.52, -0.34, -0.17, 0, 0.17, 0.34, 0.52]
                    : [-0.36, -0.18, 0, 0.18, 0.36];
                  spreads.forEach((off) => {
                    bossAttacks.push({
                      kind: 'contraOrb', attackerName: '母巢青藍電漿核心波',
                      x: coreX, y: coreY,
                      vx: Math.cos(ang + off) * 385, vy: Math.sin(ang + off) * 385,
                      r: 13, life: 3.5, customDmg: 170
                    });
                  });
                  playSfx('fireball');
                  spawnParticles(coreX, coreY, '#38bdf8', 16, true);
                }
                if (hh.stateTimer <= 0) {
                  hh.state = 'shell';
                  hh.stateTimer = enragedHh ? 2.0 : 2.6;
                  playSfx('brick');
                }
              }
            }

            bossRef.x = hh.x;
            bossRef.y = hh.y;
            bossRef.vx = 0;
            bossRef.vy = 0;

            if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
              hh.breached = true;
              bossRef.dead = true;
              bossAttacks = [];
              contraState.hiveSpawns = [];
              contraState.clearTimer = 3.6;
              if (hh.spectatorDeck) {
                const sd = hh.spectatorDeck;
                sd.state = 'panic';
                sd.speaker = 0;
                sd.currentLine = '不可能！！終極母巢心臟竟然碎裂了！！快撤退啊──！！';
                sd.bubbleTimer = 3.6;
                sd.angerTimer = 0;
                sd.fleeDelay = 0.55;
                sd.fleeVx = 0;
                sd.fleeOffsetX = 0;
              }
              document.getElementById('bossHpWrap').style.display = 'none';
              shakeTime = 1.25;
              flashAlpha = 0.88;
              playSfx('ult');
              spawnParticles(hh.x, hh.y - 160, '#e879f9', 44, true);
              spawnParticles(hh.x, hh.y - 160, '#fb923c', 44, true);
              spawnParticles(hh.x, hh.y - 160, '#38bdf8', 32, true);
              shockwaves.push({ x: hh.x, y: hh.y - 160, r: 28, maxR: 320, alpha: 1.0, color: '#e879f9' });
              showToast('💥🫀 異形母巢終極心臟徹底粉碎！第十一章大魔王全線潰敗！', 4400);
            }
          } else if (!contraState.wallCleared) {
            contraState.clearTimer -= dt;
            hh.explodeTick += dt;
            if (hh.spectatorDeck) {
              const sd = hh.spectatorDeck;
              sd.laughPhase += dt * 19;
              if (sd.fleeDelay > 0) {
                sd.fleeDelay = Math.max(0, sd.fleeDelay - dt);
              } else {
                sd.state = 'flee';
                sd.fleeVx = Math.min(520, sd.fleeVx + 780 * dt);
                sd.fleeOffsetX += sd.fleeVx * dt;
                if (sd.fleeOffsetX > 95) {
                  sd.speaker = 1;
                  sd.currentLine = '教頭別丟下我！向日葵班太強了，我們第十二章再來報仇──！';
                }
                if (Math.random() < 0.5) {
                  spawnParticles(sd.x + sd.fleeOffsetX - 30, sd.y - 8, '#f0abfc', 2, false);
                }
              }
            }
            if (hh.explodeTick >= 0.18) {
              hh.explodeTick = 0;
              const ex = hh.x + (Math.random() - 0.5) * 230;
              const ey = hh.y - 40 - Math.random() * 250;
              spawnParticles(ex, ey, Math.random() < 0.5 ? '#fde047' : '#e879f9', 20, true);
              playSfx('brick');
            }
            if (contraState.clearTimer <= 0) {
              contraState.wallCleared = true;
              const heroNames = players.map((p) => p.hero.name).join(' 與 ');
              showEndModal(true, `${heroNames} 勇闖 11-4 最終巢穴，掃蕩異形孢子囊、生化毒霧與神經眼球砲塔，並徹底轟碎終極大魔王【🫀 異形母巢終極心臟】！第十一章冰原要塞篇完全制霸！`);
            }
          }
        }

      }

      // 第 36 關（9-4）：第九章最終決戰「🌋 熔岩漲潮・主任極凍洩洪閘門冰封大決戰」更新！
      if (currentStage === 36) {
        if (w9_4CryoFxTimer > 0) w9_4CryoFxTimer = Math.max(0, w9_4CryoFxTimer - dt);

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w9_4FreezeTimer > 0) {
            // ❄️ 極凍冰封破盾期（4.6 秒）：全場熔岩凍成平坦冰橋，主任被冰封原地任全隊開大爆打！
            w9_4FreezeTimer = Math.max(0, w9_4FreezeTimer - dt);
            w9_4TideState = 'frozen';
            w9_4GateActive = false;
            w9_4LavaY += ((GROUND_Y + 6) - w9_4LavaY) * Math.min(1, dt * 8);
            bossRef.w94LavaShield = false;
            bossRef.vx = 0;
            bossRef.vy = 0;
            if (bossRef.y < GROUND_Y) bossRef.y = Math.min(GROUND_Y, bossRef.y + 420 * dt);
            if (w9_4FreezeTimer === 0) {
              w9_4TideState = 'calm';
              w9_4TideTimer = 2.6;
              bossRef.w94LavaShield = true;
              playSfx('bossWarn');
              addFloatText(bossRef.x, bossRef.y - 110, '🌋 冰塊碎裂！主任重啟熔岩炎魔護盾，準備迎接下一波熔岩漲潮！', '#fb7185');
            }
          } else {
            bossRef.w94LavaShield = true;
            // 主任在吊橋區巡邏並同步投擲「鐵鎚＋火焰波」雙重彈幕
            bossRef.x += (bossRef.vx || -120) * dt;
            if (bossRef.x < 7820) { bossRef.x = 7820; bossRef.vx = 125; }
            if (bossRef.x > 8220) { bossRef.x = 8220; bossRef.vx = -125; }
            const tP = getAlivePlayers()[0];
            if (tP) bossRef.facing = tP.x < bossRef.x ? -1 : 1;

            w9_4AtkCd -= dt;
            if (w9_4AtkCd <= 0) {
              w9_4AtkCd = (w9_4TideState === 'rising') ? 1.3 : 1.55;
              bossRef.atkAnimTimer = 0.4;
              bossRef.atkAnimDur = 0.4;
              const dir = bossRef.facing || -1;
              bossAttacks.push({
                kind: 'hammer', attackerName: '俊志主任',
                x: bossRef.x + dir * 34, y: bossRef.y - 115,
                vx: dir * (220 + Math.random() * 140), vy: -420,
                r: 17, rot: 0, life: 3.2, customDmg: 28
              });
              if (Math.random() < 0.65) {
                bossAttacks.push({
                  kind: 'lowWave', attackerName: '俊志主任',
                  x: bossRef.x + dir * 40, y: (w9_4TideState === 'rising') ? (GROUND_Y - 210) : (GROUND_Y - 26),
                  vx: dir * 350, vy: 0,
                  r: 18, life: 2.8, customDmg: 26
                });
              }
              playSfx('fireball');
            }

            w9_4TideTimer -= dt;
            if (w9_4TideState === 'calm') {
              w9_4LavaY += ((GROUND_Y + 46) - w9_4LavaY) * Math.min(1, dt * 4);
              w9_4GateActive = false;
              if (w9_4TideTimer <= 0) {
                // 🌋 觸發熔岩漲潮！同時在高空角落亮起「❄️ 極凍洩洪閘門」！
                w9_4TideState = 'rising';
                w9_4TideTimer = 7.8;
                w9_4GateActive = true;
                w9_4GateSide = 1 - w9_4GateSide;
                w9_4GateX = (w9_4GateSide === 0) ? 7650 : 8185;
                w9_4GateY = GROUND_Y - 255;
                shakeTime = Math.max(shakeTime, 0.35);
                playSfx('bossWarn');
                showToast('🌋 熔岩漲潮警報！快跳上高台撞開【❄️ 極凍洩洪閘門】，冰封熔岩與俊志主任！', 3000);
              }
            } else if (w9_4TideState === 'rising') {
              // 熔岩液面迅速上漲至 GROUND_Y - 122（淹沒底層吊橋，逼玩家上高台！）
              const targetLavaY = GROUND_Y - 122;
              w9_4LavaY += (targetLavaY - w9_4LavaY) * Math.min(1, dt * 2.6);

              // 檢查玩家是否浸泡在漲潮熔岩中（給向上彈跳脫困＋短無敵，不致於瞬間被燙死）
              if (w9_4LavaY < GROUND_Y - 35) {
                for (const pl of players) {
                  if (!pl || pl.koPlaying || pl.isRemote || (pl.spTimer || 0) > 0) continue;
                  if (pl.y > w9_4LavaY + 14) {
                    hurtPlayer(pl, '沒躲開【🌋 漲潮熔岩】！快跳上高台避難！', 26);
                    pl.vy = -660;
                    pl.onGround = false;
                  }
                }
              }

              // ❄️ 檢查玩家或遠程武器撞開「極凍洩洪閘門」！
              if (w9_4GateActive) {
                let gateHero = null;
                for (const pl of players) {
                  if (!pl || pl.koPlaying) continue;
                  const pDims = getPlayerDims(pl);
                  if (Math.hypot(pl.x - w9_4GateX, (pl.y - pDims.h * 0.5) - w9_4GateY) < 66) {
                    gateHero = pl;
                    break;
                  }
                }
                if (!gateHero) {
                  for (let pi = projectiles.length - 1; pi >= 0; pi--) {
                    const pr = projectiles[pi];
                    if (pr && Math.hypot(pr.x - w9_4GateX, pr.y - w9_4GateY) < 54 + (pr.r || 14)) {
                      gateHero = pr.owner || players[0];
                      if (!pr.pierce) projectiles.splice(pi, 1);
                      break;
                    }
                  }
                }
                if (gateHero) {
                  w9_4GateActive = false;
                  w9_4TideState = 'frozen';
                  w9_4FreezeTimer = 4.6;
                  w9_4CryoFxTimer = 0.9;
                  bossRef.w94LavaShield = false;
                  bossRef.stunTimer = 4.5;
                  bossAttacks = [];
                  playSfx('ult');
                  shakeTime = Math.max(shakeTime, 0.5);
                  flashAlpha = Math.max(flashAlpha, 0.58);
                  shockwaves.push({ x: bossRef.x, y: bossRef.y - 80, r: 24, maxR: 420, alpha: 0.96, color: '#38bdf8' });
                  spawnParticles(bossRef.x, bossRef.y - 80, '#bae6fd', 34, true);
                  for (const pl of players) {
                    if (pl && !pl.koPlaying) pl.energy = Math.min(100, (pl.energy || 0) + 25);
                  }
                  damageEnemy(bossRef, 9, '❄️💥 極凍洩洪冰封破盾 -9！', gateHero);
                  showToast('❄️💥 極凍洩洪閘門開啟！全場熔岩瞬間凍成冰橋，俊志主任被冰封 4.6 秒，快全力開大爆打！', 3400);
                }
              }

              if (w9_4TideTimer <= 0 && w9_4TideState === 'rising') {
                // 漲潮結束自動退潮
                w9_4TideState = 'calm';
                w9_4TideTimer = 2.6;
                w9_4GateActive = false;
              }
            }
          }
        } else if (bossRef && (bossRef.dead || bossRef.dying)) {
          // 擊敗主任後熔岩永遠退去，安心去砍黃金斧頭！
          w9_4LavaY += ((GROUND_Y + 50) - w9_4LavaY) * Math.min(1, dt * 5);
          w9_4GateActive = false;
        }
      }

      // 第 35 關（9-3）：俊志主任「🏀 高空彈簧・城堡跳板空中灌籃破城戰」更新！
      if (currentStage === 35) {
        if (w9_3DunkFxTimer > 0) w9_3DunkFxTimer = Math.max(0, w9_3DunkFxTimer - dt);

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w9_3BreakTimer > 0) {
            // 💥 空中灌籃破城暈眩期（4.2 秒）：主任被震落地面暈眩，護盾全破任全隊圍攻！
            w9_3BreakTimer = Math.max(0, w9_3BreakTimer - dt);
            bossRef.w93TowerShield = false;
            bossRef.hoverBoss = false;
            bossRef.vx *= 0.90;
            if (bossRef.y < GROUND_Y) {
              bossRef.vy = (bossRef.vy || 0) + GRAVITY * dt;
              bossRef.y = Math.min(GROUND_Y, bossRef.y + bossRef.vy * dt);
            }
            if (w9_3BreakTimer === 0) {
              bossRef.w93TowerShield = true;
              bossRef.hoverBoss = true;
              bossRef.x = 8160;
              bossRef.y = GROUND_Y - 190;
              bossRef.vx = -110;
              bossRef.vy = 0;
              w9_3OrbActive = false;
              w9_3OrbCd = 1.3;
              playSfx('jump');
              addFloatText(bossRef.x, bossRef.y - 100, '🏰 主任跳回藍天城樓重啟護盾！快踩綠彈簧準備灌籃！', '#fde047');
            }
          } else {
            // 🏰 藍天城樓駐守期：主任在高台巡邏投擲火球鐵鎚，頭頂定期出現「⚡ 破城重錘光球」！
            bossRef.w93TowerShield = true;
            bossRef.hoverBoss = true;
            bossRef.y = GROUND_Y - 190;
            bossRef.vy = 0;
            bossRef.x += (bossRef.vx || -110) * dt;
            if (bossRef.x < 8075) { bossRef.x = 8075; bossRef.vx = 115; }
            if (bossRef.x > 8270) { bossRef.x = 8270; bossRef.vx = -115; }
            bossRef.facing = -1;

            // 居高臨下投擲拋物線鐵鎚／火焰波
            w9_3AtkCd -= dt;
            if (w9_3AtkCd <= 0) {
              w9_3AtkCd = 1.55;
              bossRef.atkAnimTimer = 0.4;
              bossRef.atkAnimDur = 0.4;
              bossAttacks.push({
                kind: 'hammer', attackerName: '俊志主任',
                x: bossRef.x - 40, y: bossRef.y - 105,
                vx: -(240 + Math.random() * 140), vy: -360,
                r: 17, rot: 0, life: 3.2, customDmg: 28
              });
              if (Math.random() < 0.5) {
                bossAttacks.push({
                  kind: 'lowWave', attackerName: '俊志主任',
                  x: bossRef.x - 42, y: GROUND_Y - 24,
                  vx: -360, vy: 0,
                  r: 19, life: 2.6, customDmg: 26
                });
              }
              playSfx('fireball');
            }

            // 生成頭頂「⚡ 破城重錘光球」
            if (!w9_3OrbActive) {
              w9_3OrbCd -= dt;
              if (w9_3OrbCd <= 0) {
                w9_3OrbActive = true;
                w9_3OrbX = 8150;
                w9_3OrbY = 148;
                playSfx('powerup');
              }
            } else {
              w9_3OrbX = bossRef.x - 10;
              w9_3OrbY = 145 + Math.sin(performance.now() * 0.006) * 10;
              // 檢查玩家踩綠彈簧飛上高空撞破光球 → 發動「🏀 垂直俯衝空中灌籃」！
              for (const pl of players) {
                if (!pl || pl.koPlaying || pl.isRemote) continue;
                const pDims = getPlayerDims(pl);
                if (Math.hypot(pl.x - w9_3OrbX, (pl.y - pDims.h * 0.5) - w9_3OrbY) < 70) {
                  w9_3OrbActive = false;
                  w9_3BreakTimer = 4.2;
                  w9_3DunkFxTimer = 0.85;
                  w9_3DunkX = bossRef.x;
                  pl.vx = 0;
                  pl.vy = 840; // 金色流星垂直灌籃下砸！
                  pl.invulnTimer = Math.max(pl.invulnTimer || 0, 1.3);
                  pl.energy = Math.min(100, (pl.energy || 0) + 25);

                  bossRef.w93TowerShield = false;
                  bossRef.hoverBoss = false;
                  bossRef.stunTimer = 4.0;
                  bossRef.x = 7940;
                  bossRef.y = GROUND_Y - 120;
                  bossRef.vy = 320;
                  bossAttacks = [];
                  playSfx('ult');
                  shakeTime = Math.max(shakeTime, 0.54);
                  flashAlpha = Math.max(flashAlpha, 0.62);
                  shockwaves.push({ x: bossRef.x, y: GROUND_Y - 40, r: 24, maxR: 400, alpha: 0.96, color: '#fde047' });
                  spawnParticles(bossRef.x, GROUND_Y - 60, '#fde047', 34, true);
                  damageEnemy(bossRef, 8, '🏀⚡ 空中灌籃破城 -8！', pl);
                  showToast('🏀⚡ 空中灌籃砸爆藍天城樓！俊志主任震落地面暈眩 4.2 秒，快全力爆打！', 3200);
                  break;
                }
              }
            }
          }
        }
      }

      // 第 34 關（9-2）：奇幻水下藍天維持 ＋ 俊志主任「🪞 珊瑚長橋・水晶鏡面折射雷射破陣戰」更新！
      if (currentStage === 34) {
        if (!castleEnding.active && !inUnderwaterSection) inUnderwaterSection = true;
        if (w9_2ReflectFxTimer > 0) w9_2ReflectFxTimer = Math.max(0, w9_2ReflectFxTimer - dt);

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          inUnderwaterSection = true;

          if (w9_2BreakTimer > 0) {
            // 💥 雷射折射破防暈眩期（4.2 秒）：主任自吃大雷射暈眩，護盾碎裂任全隊圍攻！
            w9_2BreakTimer = Math.max(0, w9_2BreakTimer - dt);
            bossRef.w92LaserShield = false;
            bossRef.hoverBoss = true;
            bossRef.vx *= 0.92;
            bossRef.vy *= 0.90;
            if (w9_2BreakTimer === 0) {
              bossRef.w92LaserShield = true;
              w9_2Phase = 'idle';
              w9_2PhaseTimer = 1.4;
              playSfx('bossWarn');
              addFloatText(bossRef.x, bossRef.y - 90, '🪞 水晶折射護盾重啟！準備啟動反光板折射雷射！', '#f472b6');
            }
          } else {
            bossRef.w92LaserShield = true;
            bossRef.hoverBoss = true;
            bossRef.vx = 0;
            bossRef.vy = 0;
            bossRef.facing = -1;
            const laneY = (w9_2LaserLane === 0) ? 215 : 385;
            bossRef.x = 8240;
            bossRef.y += ((laneY + 75) - bossRef.y) * Math.min(1, dt * 6);

            w9_2PhaseTimer -= dt;
            if (w9_2Phase === 'idle') {
              // 間歇施放珊瑚能量彈保持走位張力
              w9_2OrbCd -= dt;
              if (w9_2OrbCd <= 0) {
                w9_2OrbCd = 1.65;
                bossAttacks.push({
                  kind: 'hammer', attackerName: '俊志主任',
                  x: bossRef.x - 42, y: bossRef.y - 85,
                  vx: -(240 + Math.random() * 110), vy: -260 + Math.random() * 140,
                  r: 17, rot: 0, life: 3.2, customDmg: 26
                });
                playSfx('fireball');
              }
              if (w9_2PhaseTimer <= 0) {
                w9_2Phase = 'charge';
                w9_2PhaseTimer = 2.35;
                w9_2LaserLane = (w9_2LaserLane === 0) ? 1 : 0;
                w9_2MirrorActive = false;
                w9_2MirrorX = 7690;
                w9_2MirrorY = (w9_2LaserLane === 0) ? 215 : 385;
                playSfx('bossWarn');
                addFloatText(bossRef.x - 30, bossRef.y - 120, '🔴 巡堂高能雷射蓄力中！快去啟動水晶反光板！', '#fb7185');
              }
            } else if (w9_2Phase === 'charge') {
              // 🪞 蓄力期（2.35 秒）：玩家游過去衝撞或用遠程攻擊打中「水晶反光板」即可啟動折射！
              if (!w9_2MirrorActive) {
                let actBy = null;
                for (const pl of players) {
                  if (!pl || pl.koPlaying) continue;
                  const pDims = getPlayerDims(pl);
                  if (Math.hypot(pl.x - w9_2MirrorX, (pl.y - pDims.h * 0.5) - w9_2MirrorY) < 62) {
                    actBy = pl;
                    break;
                  }
                }
                if (!actBy) {
                  for (let pi = projectiles.length - 1; pi >= 0; pi--) {
                    const pr = projectiles[pi];
                    if (pr && Math.hypot(pr.x - w9_2MirrorX, pr.y - w9_2MirrorY) < 50 + (pr.r || 14)) {
                      actBy = pr.owner || players[0];
                      if (!pr.pierce) projectiles.splice(pi, 1);
                      break;
                    }
                  }
                }
                if (actBy) {
                  w9_2MirrorActive = true;
                  playSfx('powerup');
                  spawnParticles(w9_2MirrorX, w9_2MirrorY, '#38bdf8', 22, true);
                  addFloatText(w9_2MirrorX, w9_2MirrorY - 34, '🪞✨ 水晶反光板已啟動！準備 180° 折射大雷射！', '#7dd3fc');
                }
              }

              if (w9_2PhaseTimer <= 0) {
                if (w9_2MirrorActive) {
                  // ✨ 180° 原路折射回俊志主任！護盾崩解＋重創 -8＋暈眩 4.2 秒！
                  w9_2Phase = 'idle';
                  w9_2PhaseTimer = 2.0;
                  w9_2BreakTimer = 4.2;
                  w9_2ReflectFxTimer = 0.85;
                  bossRef.w92LaserShield = false;
                  bossRef.stunTimer = 4.0;
                  bossAttacks = [];
                  playSfx('ult');
                  shakeTime = Math.max(shakeTime, 0.52);
                  flashAlpha = Math.max(flashAlpha, 0.62);
                  shockwaves.push({ x: bossRef.x, y: w9_2MirrorY, r: 24, maxR: 380, alpha: 0.96, color: '#38bdf8' });
                  spawnParticles(bossRef.x, w9_2MirrorY, '#7dd3fc', 32, true);
                  for (const pl of players) {
                    if (pl && !pl.koPlaying) pl.energy = Math.min(100, (pl.energy || 0) + 22);
                  }
                  damageEnemy(bossRef, 8, '🪞💥 雷射 180° 折射破盾 -8！', players[0]);
                  showToast('🪞💥 水晶鏡面折射成功！俊志主任自吃高能雷射暈眩 4.2 秒，快全力爆打！', 3200);
                } else {
                  // 🔴 沒啟動反光板：發射貫穿全場的紅色巡堂高能雷射（1.0 秒）！
                  w9_2Phase = 'fire';
                  w9_2PhaseTimer = 1.0;
                  shakeTime = Math.max(shakeTime, 0.32);
                  playSfx('ult');
                }
              }
            } else if (w9_2Phase === 'fire') {
              // 紅色大雷射持續傷害該航道內所有未閃避的玩家！
              const beamY = (w9_2LaserLane === 0) ? 215 : 385;
              for (const pl of players) {
                if (!pl || pl.koPlaying || pl.isRemote || (pl.spTimer || 0) > 0) continue;
                const pDims = getPlayerDims(pl);
                const py = pl.y - pDims.h * 0.5;
                if (Math.abs(py - beamY) < 42) {
                  hurtPlayer(pl, '沒躲開俊志主任的【🔴 巡堂高能雷射】！', 34);
                }
              }
              if (w9_2PhaseTimer <= 0) {
                w9_2Phase = 'idle';
                w9_2PhaseTimer = 1.8;
              }
            }
          }
        }
      }

      // 第 33 關（9-1）：奇幻水下藍天物理維持 ＋ 俊志主任「💦 夢幻水壓・上下倒掛水管反向沖飛戰」更新！
      if (currentStage === 33) {
        const lead91 = getAlivePlayers()[0];
        if (lead91 && lead91.x >= 840 && !castleEnding.active && !inUnderwaterSection) {
          inUnderwaterSection = true;
        }
        if (w9_1JetFx) {
          w9_1JetFx.timer -= dt;
          if (w9_1JetFx.timer <= 0) w9_1JetFx = null;
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          inUnderwaterSection = true;

          // 🌀 夢幻上升／下沉水流切換（每 1.0 秒高速輪流切換，不跳 Toast 擋血條，改以水流視覺與看板提示！）
          w9_1CurrentTimer -= dt;
          if (w9_1CurrentTimer <= 0) {
            w9_1CurrentTimer = 1.0;
            w9_1CurrentDir = (w9_1CurrentDir === 0) ? -1 : -w9_1CurrentDir;
          }
          if (w9_1CurrentDir !== 0 && w9_1BreakTimer <= 0) {
            for (const pl of players) {
              if (pl && !pl.koPlaying && !pl.isRemote) {
                pl.vy += w9_1CurrentDir * 220 * dt;
              }
            }
          }

          if (w9_1BreakTimer > 0) {
            // 💥 反向水柱沖飛破防暈眩期（4.2 秒）：主任漂浮在中央暈眩，護盾碎裂任全隊爆打！
            w9_1BreakTimer = Math.max(0, w9_1BreakTimer - dt);
            bossRef.w91PipeShield = false;
            bossRef.hoverBoss = true;
            bossRef.vy *= 0.90;
            bossRef.vx *= 0.92;
            bossRef.y = Math.max(190, Math.min(GROUND_Y - 40, bossRef.y));
            if (w9_1BreakTimer === 0) {
              // 護盾重啟：鑽回隨機一根上下倒掛水管！
              bossRef.w91PipeShield = true;
              w9_1BossPipeIdx = Math.floor(Math.random() * 3);
              w9_1BossOnTop = Math.random() < 0.5;
              w9_1WarpTimer = 4.6;
              playSfx('pipe');
              addFloatText(bossRef.x, bossRef.y - 80, '💦 主任鑽回夢幻水管！快衝撞正對面的黃金閥門！', '#7dd3fc');
            }
          } else {
            // 🌊 夢幻水管護盾期：主任在 3 上 3 下水管間神出鬼沒，正對面水管亮起「🌟 黃金水壓閥門」！
            bossRef.w91PipeShield = true;
            bossRef.hoverBoss = true;
            bossRef.vx = 0;
            bossRef.vy = 0;
            const curPipe = (w9_1BossOnTop ? w9_1TopPipes : w9_1BotPipes)[w9_1BossPipeIdx] || w9_1TopPipes[1];
            const oppPipe = (w9_1BossOnTop ? w9_1BotPipes : w9_1TopPipes)[w9_1BossPipeIdx] || w9_1BotPipes[1];
            if (curPipe) {
              bossRef.x = curPipe.x + curPipe.w * 0.5;
              bossRef.y = w9_1BossOnTop ? (curPipe.h + 128) : (GROUND_Y - curPipe.h + 18);
            }
            const tP = getAlivePlayers()[0];
            if (tP) bossRef.facing = tP.x < bossRef.x ? -1 : 1;

            // 定期換水管
            w9_1WarpTimer -= dt;
            if (w9_1WarpTimer <= 0) {
              w9_1WarpTimer = 4.6;
              w9_1BossPipeIdx = (w9_1BossPipeIdx + 1 + Math.floor(Math.random() * 2)) % 3;
              w9_1BossOnTop = !w9_1BossOnTop;
              playSfx('pipe');
              spawnParticles(bossRef.x, bossRef.y - 60, '#38bdf8', 14, true);
            }

            // 從水管探頭發射水中鐵鎚與高壓水波
            w9_1AtkCd -= dt;
            if (w9_1AtkCd <= 0) {
              w9_1AtkCd = 1.55;
              bossRef.atkAnimTimer = 0.4;
              bossRef.atkAnimDur = 0.4;
              const dir = bossRef.facing || -1;
              bossAttacks.push({
                kind: 'hammer', attackerName: '俊志主任',
                x: bossRef.x + dir * 36, y: bossRef.y - 90,
                vx: dir * (220 + Math.random() * 110), vy: w9_1BossOnTop ? 90 : -360,
                r: 17, rot: 0, life: 3.2, customDmg: 28
              });
              playSfx('fireball');
            }

            // 🌟 檢查玩家游過去衝撞或以遠程攻擊擊中「正對面水管的黃金水壓閥門」→ 引爆超高壓水柱沖飛主任！
            if (oppPipe) {
              const vx = oppPipe.x + oppPipe.w * 0.5;
              const vy = w9_1BossOnTop ? (GROUND_Y - oppPipe.h - 22) : (oppPipe.h + 22);
              let valveActor = null;
              for (const pl of players) {
                if (!pl || pl.koPlaying) continue;
                const pDims = getPlayerDims(pl);
                if (Math.hypot(pl.x - vx, (pl.y - pDims.h * 0.5) - vy) < 58) {
                  valveActor = pl;
                  break;
                }
              }
              if (!valveActor) {
                for (let pi = projectiles.length - 1; pi >= 0; pi--) {
                  const pr = projectiles[pi];
                  if (pr && Math.hypot(pr.x - vx, pr.y - vy) < 48 + (pr.r || 14)) {
                    valveActor = pr.owner || players[0];
                    if (!pr.pierce) projectiles.splice(pi, 1);
                    break;
                  }
                }
              }
              if (valveActor) {
                w9_1BreakTimer = 4.2;
                bossRef.w91PipeShield = false;
                bossRef.stunTimer = 3.8;
                bossRef.x = 7958;
                bossRef.y = 330;
                bossRef.vx = (Math.random() < 0.5 ? -1 : 1) * 140;
                bossRef.vy = w9_1BossOnTop ? 240 : -240;
                w9_1JetFx = { x: vx, timer: 0.75 };
                bossAttacks = [];
                playSfx('ult');
                shakeTime = Math.max(shakeTime, 0.48);
                flashAlpha = Math.max(flashAlpha, 0.58);
                shockwaves.push({ x: vx, y: 310, r: 22, maxR: 360, alpha: 0.96, color: '#38bdf8' });
                spawnParticles(vx, 310, '#7dd3fc', 30, true);
                valveActor.energy = Math.min(100, (valveActor.energy || 0) + 22);
                damageEnemy(bossRef, 7, '💦💥 反向水壓沖飛破盾 -7！', valveActor);
                showToast('💦💥 黃金水壓閥門引爆！超高壓水柱把俊志主任沖飛暈眩 4.2 秒，快全力爆打！', 3200);
              }
            }
          }
        }
      }

      // 第 32 關（8-4）：經典無限迴廊水管迷宮 ＋ 紅飛魚突襲 ＋ 水下火棒深海城堡 ＋ 俊志主任「🌟 星光解封＋🌊 水火雙重奏最終戰」更新！
      if (currentStage === 32) {
        const lead84 = getAlivePlayers()[0];
        if (lead84 && !bossArenaLocked && !castleEnding.active) {
          // 1) 第 1 區無限迴廊判定（沒鑽進 x=1520 正確水管、超過 x=1820 就彈回起點！）
          if (lead84.x >= 1820 && lead84.x <= 1940) {
            w8_4MazeLoops++;
            inUnderwaterSection = false;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) { pl.x = 180 - idx * 32; pl.y = GROUND_Y; pl.vx = 0; pl.vy = 0; }
            });
            camX = 0;
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 8-4 第 1 區無限迴廊！訣竅：跳過熔岩浮台後，站上【第 2 根高水管】按 ↓ 才能前進！', 4200);
          }
          // 2) 第 2 區無限迴廊判定（沒頂隱藏磚跳上高空水管 x=3060、超過 x=3360 就彈回第 2 區起點！）
          else if (lead84.x >= 3360 && lead84.x <= 3520) {
            w8_4MazeLoops++;
            inUnderwaterSection = false;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) { pl.x = 2060 - idx * 32; pl.y = GROUND_Y - 100; pl.vx = 0; pl.vy = 0; }
            });
            camX = Math.max(0, 2060 - VIEW_W * 0.25);
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 8-4 第 2 區無限迴廊！訣竅：先頂出高空水管前的【隱藏磚】當踏腳石，再跳上高空水管按 ↓！', 4400);
          }
          // 3) 第 3 區無限迴廊判定（沒鑽進 x=4320 水管、超過 x=4560 就彈回第 3 區起點！）
          else if (lead84.x >= 4560 && lead84.x <= 4680) {
            w8_4MazeLoops++;
            inUnderwaterSection = false;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) { pl.x = 3680 - idx * 32; pl.y = GROUND_Y - 100; pl.vx = 0; pl.vy = 0; }
            });
            camX = Math.max(0, 3680 - VIEW_W * 0.25);
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 8-4 第 3 區無限迴廊！訣竅：閃避紅飛魚躍過熔岩後，站上【較高的正確水管】按 ↓ 潛入水下城堡！', 4200);
          }
          // 4) 第 3 區（x=3640..4520）：還原影片 01:19 陸地「紅飛魚」突襲！
          if (lead84.x >= 3640 && lead84.x <= 4480) {
            w7_3FishTimer -= dt;
            const active84Fish = enemies.filter((m) => !m.dead && !m.dying && m.def && m.def.kind === 'cheepFly').length;
            if (w7_3FishTimer <= 0 && active84Fish < 4 && typeof spawnFlyingCheep === 'function') {
              w7_3FishTimer = 1.05 + Math.random() * 0.65;
              const fx = lead84.x + 140 + Math.random() * 320;
              spawnFlyingCheep(fx, -(130 + Math.random() * 110), -(960 + Math.random() * 150), 'red');
            }
          }
          // 5) 第 4 區水下深海城堡（x=4740..5960）：強制維持水下游泳，碰到右側出口水管 x=5840 自動鑽出至第 5 區！
          if (lead84.x >= 4740 && lead84.x <= 5960) {
            if (!inUnderwaterSection) inUnderwaterSection = true;
            if (lead84.x >= 5830) {
              inUnderwaterSection = false;
              playSfx('pipe');
              flashAlpha = 0.65;
              players.forEach((pl, idx) => {
                if (!pl.koPlaying) { pl.x = 6170 + idx * 28; pl.y = GROUND_Y - 120; pl.vx = 0; pl.vy = -120; }
              });
              camX = Math.max(0, 6170 - VIEW_W * 0.25);
              showToast('🔥 突破 8-4 水下火棒深海城堡！前方就是鐵鎚兄弟守門員與最終熔岩吊橋！', 3200);
            }
          }
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w8_4AssistFxTimer > 0) {
            w8_4AssistFxTimer = Math.max(0, w8_4AssistFxTimer - dt);
            w8_4AssistX += 520 * dt;
          }
          if (w8_4BreakTimer > 0) {
            w8_4BreakTimer = Math.max(0, w8_4BreakTimer - dt);
            bossRef.w84ElemShield = false;
            if (w8_4BreakTimer === 0 && !w8_4FloodMode) {
              bossRef.w84ElemShield = true;
              playSfx('bossWarn');
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🛡️ 烈焰元素結界重啟！頂發光星光水晶或等淹水模式破防！', '#fde047');
            }
          }

          // 🌊🔥 方案 B：每 7.5 秒自動在「🔥 烈焰熔岩模式」與「🌊 深海淹水模式」間切換！
          w8_4FloodTimer -= dt;
          if (w8_4FloodTimer <= 0) {
            w8_4FloodMode = !w8_4FloodMode;
            w8_4FloodTimer = w8_4FloodMode ? 6.5 : 8.0;
            inUnderwaterSection = w8_4FloodMode;
            flashAlpha = Math.max(flashAlpha, 0.45);
            playSfx(w8_4FloodMode ? 'pipe' : 'bossWarn');
            if (w8_4FloodMode) {
              bossRef.w84ElemShield = false;
              showToast('🌊 深海淹水模式啟動（6.5 秒）！主任烈焰護盾進水短路，快在水中 360° 狂轟並頂星光水晶！', 3000);
            } else {
              if (w8_4BreakTimer <= 0) bossRef.w84ElemShield = true;
              showToast('🔥 烈焰熔岩模式回歸！快頂發光星光水晶召喚魔法少女「萁」破盾！', 2600);
            }
          }

          // 壓軸最終戰強化攻勢：雙連鐵鎚暴雨 ＋ 低段烈焰波雙重施壓！
          if (!(bossRef.stunTimer > 0)) {
            w8_4BossAtkCd -= dt;
            if (w8_4BossAtkCd <= 0) {
              w8_4BossAtkCd = w8_4FloodMode ? 1.55 : 1.25;
              const tP = getAlivePlayers()[0];
              const dir = tP && tP.x < bossRef.x ? -1 : 1;
              bossRef.facing = dir;
              bossRef.atkAnimTimer = 0.42;
              bossRef.atkAnimDur = 0.42;
              // 雙發拋物線鐵鎚
              bossAttacks.push({
                kind: 'hammer', attackerName: '俊志主任',
                x: bossRef.x + dir * 42, y: bossRef.y - 125,
                vx: dir * (220 + Math.random() * 110), vy: -450,
                r: 17, rot: 0, life: 3.0, customDmg: 32
              });
              bossAttacks.push({
                kind: 'hammer', attackerName: '俊志主任',
                x: bossRef.x + dir * 28, y: bossRef.y - 115,
                vx: dir * (330 + Math.random() * 110), vy: -390,
                r: 17, rot: 0, life: 3.0, customDmg: 32
              });
              // 每隔一輪再補低段火焰波
              if (Math.random() < 0.65) {
                bossAttacks.push({
                  kind: 'lowWave', attackerName: '俊志主任',
                  x: bossRef.x + dir * 48, y: GROUND_Y - 24,
                  vx: dir * 370, vy: 0,
                  r: 20, life: 2.6, customDmg: 30
                });
              }
              playSfx('fireball');
            }
          }
        } else if (castleEnding.active && inUnderwaterSection) {
          inUnderwaterSection = false;
        }
      }

      // 第 31 關（8-3）：俊志主任「⚾ 黃金鐵鎚全壘打 ＋ 🧱 雙層紅磚頂磚震落」雙破防戰更新！
      if (currentStage === 31 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w8_3HomerunFxTimer > 0) w8_3HomerunFxTimer = Math.max(0, w8_3HomerunFxTimer - dt);

        if (w8_3BreakTimer > 0) {
          // 破防暈眩輸出期（4.0 秒）：主任摔落地面，護盾碎裂任學生爆打！
          w8_3BreakTimer = Math.max(0, w8_3BreakTimer - dt);
          bossRef.w83SteelSuit = false;
          if (w8_3BreakTimer === 0) {
            // 護盾重啟：躍回雙層紅磚平台！
            bossRef.w83SteelSuit = true;
            w8_3BossTier = (w8_3BossTier === 1) ? 2 : 1;
            bossRef.y = (w8_3BossTier === 2) ? (GROUND_Y - 252) : (GROUND_Y - 128);
            bossRef.x = 7920;
            bossRef.vy = 0;
            bossRef.vx = -140;
            w8_3HammerCd = 1.2;
            playSfx('bossWarn');
            spawnParticles(bossRef.x, bossRef.y - 60, '#a855f7', 18, true);
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🛡️ 鋼鐵西裝護盾重啟！揮擊黃金鐵鎚或頂磚震落！', '#e9d5ff');
          }
        } else {
          // 鋼鐵護盾階段：在雙層紅磚平台間巡邏跳躍＋投擲普通鐵鎚／🌟 黃金大鐵鎚
          bossRef.w83SteelSuit = true;
          const tierY = (w8_3BossTier === 2) ? (GROUND_Y - 252) : (GROUND_Y - 128);
          const minX = (w8_3BossTier === 2) ? 7770 : 7700;
          const maxX = (w8_3BossTier === 2) ? 8020 : 8090;
          bossRef.y = tierY;
          bossRef.vy = 0;
          bossRef.x += (bossRef.vx || -140) * dt;
          if (bossRef.x < minX) { bossRef.x = minX; bossRef.vx = 145; }
          if (bossRef.x > maxX) { bossRef.x = maxX; bossRef.vx = -145; }
          const leadP = getAlivePlayers()[0];
          bossRef.facing = (leadP && leadP.x < bossRef.x) ? -1 : 1;

          // 定期在上下兩層紅磚間換層（營造 8-3 雙層紅磚捉迷藏感）
          w8_3TierJumpCd -= dt;
          if (w8_3TierJumpCd <= 0) {
            w8_3TierJumpCd = 3.8 + Math.random() * 1.4;
            w8_3BossTier = (w8_3BossTier === 1) ? 2 : 1;
            bossRef.y = (w8_3BossTier === 2) ? (GROUND_Y - 252) : (GROUND_Y - 128);
            bossRef.x = Math.max(7780, Math.min(8010, bossRef.x));
            playSfx('jump');
            spawnParticles(bossRef.x, bossRef.y, '#fde047', 10, true);
          }

          // 投擲鐵鎚：每 2 發必出 1 發可揮擊全壘打反彈的「🌟 黃金大鐵鎚」
          w8_3HammerCd -= dt;
          if (w8_3HammerCd <= 0) {
            w8_3HammerCd = 1.35;
            w8_3ThrowCount++;
            bossRef.atkAnimTimer = 0.42;
            bossRef.atkAnimDur = 0.42;
            const dir = bossRef.facing || -1;
            const wantGold = (w8_3ThrowCount % 2 === 1) && (w8_3GoldHammers.length < 2);
            if (wantGold) {
              w8_3GoldHammers.push({
                x: bossRef.x + dir * 42,
                y: bossRef.y - 110,
                vx: dir * 235,
                vy: -310,
                r: 22,
                rot: 0,
                reflected: false,
                life: 4.5,
                owner: null
              });
              playSfx('coin');
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 16, '🌟 黃金鐵鎚飛來！按攻揮擊全壘打！', '#fde047');
            } else {
              bossAttacks.push({
                kind: 'hammer', attackerName: '俊志主任',
                x: bossRef.x + dir * 40, y: bossRef.y - 115,
                vx: dir * (220 + Math.random() * 110), vy: -420,
                r: 17, rot: 0, life: 3.0, customDmg: 28
              });
              playSfx('fireball');
            }
          }
        }

        // 更新「🌟 黃金大鐵鎚」（玩家按攻揮擊／火球反彈 → ⚾ 全壘打高速反轟主任破盾！）
        for (let hi = w8_3GoldHammers.length - 1; hi >= 0; hi--) {
          const gh = w8_3GoldHammers[hi];
          gh.life -= dt;
          gh.rot += (gh.reflected ? 22 : 10) * dt;
          if (gh.life <= 0) { w8_3GoldHammers.splice(hi, 1); continue; }

          if (!gh.reflected) {
            gh.vy += 680 * dt;
            gh.x += gh.vx * dt;
            gh.y += gh.vy * dt;
            if (gh.y >= GROUND_Y - gh.r) {
              gh.y = GROUND_Y - gh.r;
              gh.vy = -420;
            }
            if (gh.x < 7440 || gh.x > 8440) { w8_3GoldHammers.splice(hi, 1); continue; }

            // 檢查玩家揮擊／攻擊動作，或火球子彈擊中 → 發動「⚾ 黃金鐵鎚全壘打！」
            let hitBackBy = null;
            for (const pl of players) {
              if (!pl || pl.koPlaying) continue;
              const pDims = getPlayerDims(pl);
              const px = pl.x, py = pl.y - pDims.h * 0.52;
              const dist = Math.hypot(px - gh.x, py - gh.y);
              const isSwinging = (pl.atkAnimTimer || 0) > 0 || (pl.meleeCooldown || 0) > 0.05;
              if (isSwinging && dist <= gh.r + 74) {
                hitBackBy = pl;
                break;
              }
              if (dist <= gh.r + Math.min(pDims.w, pDims.h) * 0.42) {
                w8_3GoldHammers.splice(hi, 1);
                hurtPlayer(pl, '沒揮擊反彈「🌟 黃金大鐵鎚」被打中了！', 28);
                hitBackBy = 'hurt';
                break;
              }
            }
            if (hitBackBy === 'hurt') continue;
            if (!hitBackBy) {
              for (let pi = projectiles.length - 1; pi >= 0; pi--) {
                const pr = projectiles[pi];
                if (pr && Math.hypot(pr.x - gh.x, pr.y - gh.y) <= gh.r + (pr.r || 14) + 12) {
                  hitBackBy = pr.owner || players[0];
                  projectiles.splice(pi, 1);
                  break;
                }
              }
            }
            if (hitBackBy) {
              gh.reflected = true;
              gh.owner = hitBackBy;
              gh.life = 2.4;
              w8_3HomerunFxTimer = 0.65;
              playSfx('kick');
              shakeTime = Math.max(shakeTime, 0.25);
              spawnParticles(gh.x, gh.y, '#fde047', 20, true);
              addFloatText(gh.x, gh.y - 36, '⚾💥 黃金鐵鎚全壘打！！', '#fde047');
            }
          } else {
            // 全壘打高速反轟回俊志主任！
            const tx = bossRef.x;
            const ty = bossRef.y - bossRef.h * 0.5;
            const dx = tx - gh.x;
            const dy = ty - gh.y;
            const dist = Math.hypot(dx, dy) || 1;
            const spd = 920;
            gh.x += (dx / dist) * spd * dt;
            gh.y += (dy / dist) * spd * dt;
            if (dist <= bossRef.w * 0.55 + gh.r) {
              w8_3GoldHammers.splice(hi, 1);
              w8_3BreakTimer = 4.0;
              bossRef.w83SteelSuit = false;
              bossRef.y = GROUND_Y;
              bossRef.vy = 0;
              bossRef.stunTimer = 4.0;
              playSfx('ult');
              shakeTime = Math.max(shakeTime, 0.45);
              flashAlpha = Math.max(flashAlpha, 0.6);
              shockwaves.push({ x: bossRef.x, y: ty, r: 22, maxR: 340, alpha: 0.95, color: '#fde047' });
              spawnParticles(bossRef.x, ty, '#fde047', 28, true);
              if (gh.owner) gh.owner.energy = Math.min(100, (gh.owner.energy || 0) + 22);
              damageEnemy(bossRef, 6, '⚾ 黃金鐵鎚全壘打破盾 -6！', gh.owner || players[0]);
              showToast('⚾💥 全壘打命中！俊志主任鋼鐵護盾碎裂暈眩 4 秒，快全力爆打！', 3000);
            }
          }
        }
      }

      // 第 30 關（8-2）：俊志主任「🏐 雲端空投・大彈簧排球殺球戰」更新！
      if (currentStage === 30 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w8_2SpikeFxTimer > 0) w8_2SpikeFxTimer = Math.max(0, w8_2SpikeFxTimer - dt);

        if (w8_2CloudMode) {
          bossRef.hoverBoss = true;
          bossRef.vy = 0;
          bossRef.x += (bossRef.vx || -150) * dt;
          if (bossRef.x < 7620) { bossRef.x = 7620; bossRef.vx = 155; }
          if (bossRef.x > 8260) { bossRef.x = 8260; bossRef.vx = -155; }
          bossRef.facing = bossRef.vx >= 0 ? 1 : -1;
          bossRef.y = 265 + Math.sin(performance.now() * 0.004) * 18;

          // 雲端交替空投：🔴 刺刺考卷蛋 vs 🟡 黃金排球（可踩大彈簧殺球反砸主任！）
          w8_2DropCd -= dt;
          if (w8_2DropCd <= 0) {
            w8_2DropCd = 2.05;
            w8_2DropCount++;
            const activeSpinies = enemies.filter((en) => en && !en.dead && !en.dying && en.typeKey === 'spiny').length;
            const wantBall = (w8_2DropCount % 2 === 1) || (w8_2Balls.length === 0) || (activeSpinies >= 3);
            if (wantBall && w8_2Balls.length < 3) {
              w8_2Balls.push({
                x: bossRef.x,
                y: bossRef.y + 10,
                vx: (Math.random() - 0.5) * 150,
                vy: -80,
                r: 22,
                spiked: false,
                life: 10.0,
                owner: null
              });
              playSfx('coin');
              addFloatText(bossRef.x, bossRef.y - 40, '🏐 黃金排球落下！踩大彈簧起跳殺球！', '#fde047');
            } else if (activeSpinies < 3) {
              const sDef = ENEMY_DEFS.spiny || ENEMY_DEFS.small1;
              enemies.push({
                id: 'sp82_' + Math.random().toString(36).slice(2),
                typeKey: 'spiny', def: sDef,
                x: bossRef.x, y: bossRef.y + 12,
                vx: (Math.random() < 0.5 ? -1 : 1) * (sDef.speed || 105), vy: -60,
                w: sDef.w, h: sDef.h, hp: 1, maxHp: 1,
                facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
                animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
              });
              playSfx('fireball');
              addFloatText(bossRef.x, bossRef.y - 40, '🌵 主任空投刺刺龜！注意閃避！', '#fb7185');
            }
          }
        } else {
          // 墜地暈眩階段：給學生 4.5 秒地面全力爆打，時間到重新升空回教官雲！
          bossRef.hoverBoss = false;
          w8_2GroundTimer -= dt;
          if (w8_2GroundTimer <= 0) {
            w8_2CloudMode = true;
            bossRef.hoverBoss = true;
            bossRef.y = 265;
            bossRef.vy = 0;
            bossRef.vx = -155;
            w8_2DropCd = 1.4;
            playSfx('bossWarn');
            spawnParticles(bossRef.x, bossRef.y, '#e2e8f0', 18, true);
            addFloatText(bossRef.x, bossRef.y - 80, '☁️ 俊志主任重新升空！快踩大彈簧準備殺球！', '#7dd3fc');
          }
        }

        // 更新場上所有 🏐 黃金排球（落地彈跳、被玩家空中殺球、追蹤轟爆教官雲！）
        for (let bi = w8_2Balls.length - 1; bi >= 0; bi--) {
          const b = w8_2Balls[bi];
          b.life -= dt;
          if (b.life <= 0) { w8_2Balls.splice(bi, 1); continue; }

          if (!b.spiked) {
            b.vy += 980 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            if (b.y >= GROUND_Y - b.r) {
              b.y = GROUND_Y - b.r;
              b.vy = -520;
              b.vx *= 0.92;
            }
            if (b.x < 7460) { b.x = 7460; b.vx = Math.abs(b.vx) + 80; }
            if (b.x > 8400) { b.x = 8400; b.vx = -Math.abs(b.vx) - 80; }

            // 檢查玩家跳起或攻擊觸球 → 發動「🏐 黃金排球殺球！」
            for (const pl of players) {
              if (!pl || pl.koPlaying) continue;
              const pDims = getPlayerDims(pl);
              const px = pl.x, py = pl.y - pDims.h * 0.5;
              const canSpike = !pl.onGround || (pl.atkAnimTimer || 0) > 0;
              if (canSpike && Math.hypot(px - b.x, py - b.y) <= b.r + Math.max(pDims.w, pDims.h) * 0.55) {
                b.spiked = true;
                b.owner = pl;
                b.life = 2.6;
                w8_2SpikeFxTimer = 0.6;
                playSfx('kick');
                shakeTime = Math.max(shakeTime, 0.22);
                spawnParticles(b.x, b.y, '#fde047', 18, true);
                addFloatText(b.x, b.y - 34, '🏐💥 排球殺球！！', '#fde047');
                break;
              }
            }
          } else {
            // 已殺球：高速追蹤空中俊志主任！
            const tx = bossRef.x;
            const ty = bossRef.y - bossRef.h * 0.5;
            const dx = tx - b.x;
            const dy = ty - b.y;
            const dist = Math.hypot(dx, dy) || 1;
            const spd = 820;
            b.x += (dx / dist) * spd * dt;
            b.y += (dy / dist) * spd * dt;
            if (dist <= bossRef.w * 0.55 + b.r) {
              w8_2Balls.splice(bi, 1);
              playSfx('ult');
              shakeTime = Math.max(shakeTime, 0.42);
              flashAlpha = Math.max(flashAlpha, 0.55);
              shockwaves.push({ x: bossRef.x, y: ty, r: 20, maxR: 320, alpha: 0.95, color: '#fde047' });
              spawnParticles(bossRef.x, ty, '#fde047', 26, true);
              if (w8_2CloudMode) {
                w8_2CloudMode = false;
                w8_2GroundTimer = 4.5;
                bossRef.hoverBoss = false;
                bossRef.y = GROUND_Y;
                bossRef.vy = 0;
                bossRef.stunTimer = 4.5;
                // 清空場上刺刺龜讓學生專心輸出
                for (const en of enemies) {
                  if (en && en.typeKey === 'spiny' && !en.dead) en.dead = true;
                }
                damageEnemy(bossRef, 6, '🏐 排球殺球破雲 -6！', b.owner || players[0]);
                showToast('🏐💥 排球殺球命中！教官雲爆裂，俊志主任摔落暈眩 4.5 秒，快全力爆打！', 3200);
              } else {
                damageEnemy(bossRef, 5, '🏐 空中補殺 -5！', b.owner || players[0]);
              }
            }
          }
        }
      }

      // 第 29 關（8-1）：俊志主任「🚦 體能測驗・口哨紅綠燈攻防戰」更新！
      if (currentStage === 29 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w8_1ViolationCd > 0) w8_1ViolationCd = Math.max(0, w8_1ViolationCd - dt);
        if (w8_1RedScanFlash > 0) w8_1RedScanFlash = Math.max(0, w8_1RedScanFlash - dt);

        w8_1LightTimer -= dt;
        if (w8_1LightTimer <= 0) {
          if (w8_1LightState === 'green') {
            w8_1LightState = 'yellow';
            w8_1LightTimer = 1.25;
            playSfx('bossWarn');
            showToast('🟡 嗶——！主任要吹哨了！1 秒後紅燈立正不准動！', 1400);
          } else if (w8_1LightState === 'yellow') {
            w8_1LightState = 'red';
            w8_1LightTimer = 2.5;
            w8_1RedViolated = false;
            w8_1RedScanFlash = 0.5;
            playSfx('bossWarn');
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🔴 紅燈！全體立正不准動！！', '#ef4444');
          } else {
            // 紅燈結束：若全程乖乖立正沒被抓包，主任露出破綻暈眩 2.4 秒＋全員加絕招能量！
            w8_1LightState = 'green';
            w8_1LightTimer = 6.0;
            if (!w8_1RedViolated) {
              bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 2.4);
              for (const pl of players) {
                if (pl && !pl.koPlaying) pl.energy = Math.min(100, (pl.energy || 0) + 25);
              }
              playSfx('powerup');
              spawnParticles(bossRef.x, bossRef.y - bossRef.h * 0.6, '#4ade80', 20, true);
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '✅ 立正滿分！主任破防暈眩 2.4 秒，快爆打！', '#4ade80');
              showToast('🟢 綠燈衝刺！立正過關讓俊志主任露出破綻，快趁機全力輸出！', 2200);
            } else {
              playSfx('coin');
              showToast('🟢 綠燈衝刺！繼續進攻俊志主任！', 1600);
            }
          }
        }

        // 🔴 紅燈立正掃描：有 0.25 秒寬容煞車期，之後移動、跳躍或攻擊會被主任吹哨抓包！
        if (w8_1LightState === 'red' && w8_1LightTimer <= 2.25 && w8_1ViolationCd <= 0) {
          for (const pl of players) {
            if (!pl || pl.isRemote || pl.koPlaying || (pl.spTimer || 0) > 0) continue;
            const moved = Math.abs(pl.vx || 0) > 26 || !pl.onGround || Math.abs(pl.vy || 0) > 30;
            const attacked = (pl.atkAnimTimer || 0) > 0.04 || (pl.meleeCooldown || 0) > 0.14;
            if (moved || attacked) {
              w8_1RedViolated = true;
              w8_1ViolationCd = 0.85;
              w8_1RedScanFlash = 0.45;
              const kbDir = pl.x < bossRef.x ? -1 : 1;
              pl.vx = kbDir * 360;
              pl.vy = -420;
              pl.onGround = false;
              shakeTime = Math.max(shakeTime, 0.28);
              flashAlpha = Math.max(flashAlpha, 0.35);
              playSfx('bossWarn');
              addFloatText(pl.x, pl.y - 96, '🚨 紅燈違規亂動！主任抓包！', '#ef4444');
              hurtPlayer(pl, '體能測驗紅燈違規亂動，被俊志主任吹哨抓包重罰！', 32);
            }
          }
        }

        // 🟢 綠燈階段：主任主動丟鐵鎚＋低段紅光波施壓
        if (w8_1LightState === 'green' && !(bossRef.stunTimer > 0)) {
          w8_1HammerCd -= dt;
          if (w8_1HammerCd <= 0) {
            w8_1HammerCd = 2.0 + Math.random() * 0.7;
            const tP = getAlivePlayers()[0];
            const dir = tP && tP.x < bossRef.x ? -1 : 1;
            bossRef.facing = dir;
            bossRef.atkAnimTimer = 0.4;
            bossRef.atkAnimDur = 0.4;
            bossAttacks.push({
              kind: 'hammer', attackerName: '俊志主任',
              x: bossRef.x + dir * 42, y: bossRef.y - 125,
              vx: dir * (240 + Math.random() * 110), vy: -420,
              r: 17, rot: 0, life: 3.0, customDmg: 28
            });
            playSfx('fireball');
          }
          w8_1WaveCd -= dt;
          if (w8_1WaveCd <= 0) {
            w8_1WaveCd = 3.3 + Math.random() * 0.8;
            const tP = getAlivePlayers()[0];
            const dir = tP && tP.x < bossRef.x ? -1 : 1;
            bossAttacks.push({
              kind: 'lowWave', attackerName: '俊志主任',
              x: bossRef.x + dir * 50, y: GROUND_Y - 22,
              vx: dir * 340, vy: 0,
              r: 18, life: 2.5, customDmg: 26
            });
            playSfx('stomp');
          }
        }
      }

      // 第 28 關（7-4）：雙重三層無限迷宮判定（下→中→上）＋ 俊志主任「🧭 迷宮羅盤熔岩戰」更新！
      if (currentStage === 28) {
        const lead74 = getAlivePlayers()[0];
        if (lead74 && !bossArenaLocked && !castleEnding.active) {
          // 第一迷宮（x=1560..2860）：必須抵達上層出口（y <= 325），否則觸發經典 7-4 無限迴廊！
          if (lead74.x >= 2820 && lead74.x <= 2940 && lead74.y > 325) {
            w7_4Maze1Loops++;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) {
                pl.x = 1480 - idx * 32;
                pl.y = GROUND_Y;
                pl.vx = 0; pl.vy = 0;
              }
            });
            camX = Math.max(0, 1480 - VIEW_W * 0.3);
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 7-4 第一迷宮迴廊！口訣：先走【下層】→ 中段跳上【中層】→ 再跳上【上層】出口！', 4000);
          }
          // 第二迷宮（x=4320..5960）：必須抵達上層出口（y <= 325），否則觸發經典 7-4 無限迴廊！
          if (lead74.x >= 5940 && lead74.x <= 6060 && lead74.y > 325) {
            w7_4Maze2Loops++;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) {
                pl.x = 4180 - idx * 32;
                pl.y = GROUND_Y;
                pl.vx = 0; pl.vy = 0;
              }
            });
            camX = Math.max(0, 4180 - VIEW_W * 0.3);
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 7-4 第二迷宮迴廊！口訣：從【下層】前進 → 跳上【中層】→ 再衝上【上層】離開！', 4000);
          }
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w7_4CompassFxTimer > 0) w7_4CompassFxTimer = Math.max(0, w7_4CompassFxTimer - dt);
          if (w7_4BreakTimer > 0) {
            w7_4BreakTimer = Math.max(0, w7_4BreakTimer - dt);
            if (w7_4BreakTimer === 0) {
              bossRef.labyrinthShield = true;
              const nextNames = ['1️⃣ 下層藍羅盤', '2️⃣ 中層綠羅盤', '3️⃣ 上層金羅盤'];
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, `🧭 迷宮空間結界重啟！快去頂【${nextNames[w7_4CompassStep % 3]}】！`, '#e9d5ff');
              playSfx('bossWarn');
            }
          }

          // 🌋 熔岩預告火柱（先顯示 1.15 秒警示光柱，再噴發 0.75 秒火柱，跳上浮台或側移即可帥氣閃避！）
          if (w7_4BreakTimer <= 0 && !(bossRef.stunTimer > 0)) {
            w7_4GeyserCd -= dt;
            if (w7_4GeyserCd <= 0) {
              w7_4GeyserCd = bossPhase2 ? 2.8 : 3.6;
              const tgtP = getNearestAlivePlayer(bossRef.x);
              const gx1 = Math.max(7560, Math.min(8220, (tgtP ? tgtP.x : 7880)));
              w7_4Geysers.push({ x: gx1, w: 68, warn: 1.15, active: 0.78 });
              if (bossPhase2) {
                const gx2 = gx1 > 7890 ? (gx1 - 240) : (gx1 + 240);
                w7_4Geysers.push({ x: Math.max(7560, Math.min(8220, gx2)), w: 68, warn: 1.25, active: 0.78 });
              }
              playSfx('bossWarn');
            }

            // 7-4 經典雙連鐵鎚＋火球施壓
            w7_4HammerCd -= dt;
            if (w7_4HammerCd <= 0) {
              w7_4HammerCd = bossPhase2 ? 2.1 : 2.85;
              const leadT = getNearestAlivePlayer(bossRef.x);
              const dirH = (leadT && leadT.x > bossRef.x) ? 1 : -1;
              bossRef.facing = dirH;
              triggerBossAnim(bossRef, 'atkr', 0.45);
              const cnt = bossPhase2 ? 3 : 2;
              for (let k = 0; k < cnt; k++) {
                bossAttacks.push({
                  kind: 'hammer',
                  x: bossRef.x + dirH * 30,
                  y: bossRef.y - bossRef.h * 0.74,
                  vx: dirH * (170 + k * 68),
                  vy: -(520 + k * 45),
                  r: 17, life: 3.2, rot: 0
                });
              }
              playSfx('shell');
            }
          }

          // 更新熔岩火柱狀態與傷害判定
          const alive74 = getAlivePlayers();
          for (let gi = w7_4Geysers.length - 1; gi >= 0; gi--) {
            const g = w7_4Geysers[gi];
            if (g.warn > 0) {
              g.warn -= dt;
              if (g.warn <= 0) {
                playSfx('fireball');
                shakeTime = Math.max(shakeTime, 0.22);
                spawnParticles(g.x, GROUND_Y - 24, '#f97316', 18, true);
              }
            } else {
              g.active -= dt;
              if (g.active <= 0) {
                w7_4Geysers.splice(gi, 1);
                continue;
              }
              for (const p of alive74) {
                const pDims = getPlayerDims(p);
                if (p.spTimer <= 0 && p.starTimer <= 0 && Math.abs(p.x - g.x) < g.w * 0.46 + pDims.w * 0.35 && p.y > GROUND_Y - 210) {
                  hurtPlayer(p, '被 7-4 熔岩間歇泉火柱噴中了！', 22);
                }
              }
            }
          }
        }
      }

      // 第 16 關（4-4）：經典無限迴廊迷宮判定 ＋ 迷宮幻術師空間換位術！
      if (currentStage === 16) {
        const lead44 = getAlivePlayers()[0];
        if (lead44 && !bossArenaLocked && !castleEnding.active) {
          // 第一迷宮（00:06~00:32）：若走下層（y > 395）到 x >= 2540，觸發經典「Wrong Way」無限迴廊！
          if (lead44.x >= 2540 && lead44.x <= 2680 && lead44.y > 395) {
            w4_4Maze1Loops++;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) {
                pl.x = 930 - idx * 36;
                pl.y = GROUND_Y - BLOCK_SIZE;
                pl.vx = 0; pl.vy = 0;
              }
            });
            camX = Math.max(0, 930 - VIEW_W * 0.3);
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 4-4 無限迴廊！提示：第一迷宮請跳上【上層石道】才能順利突破！', 3800);
          }
          // 第二迷宮（00:38~01:18）：若走上層或中層（y < 515）到 x >= 6010，觸發經典「Wrong Way」無限迴廊！
          if (lead44.x >= 6010 && lead44.x <= 6160 && lead44.y < 515) {
            w4_4Maze2Loops++;
            players.forEach((pl, idx) => {
              if (!pl.koPlaying) {
                pl.x = 3680 - idx * 36;
                pl.y = GROUND_Y;
                pl.vx = 0; pl.vy = 0;
              }
            });
            camX = Math.max(0, 3680 - VIEW_W * 0.3);
            flashAlpha = 0.55;
            playSfx('pipe');
            showToast('🌀 誤入 4-4 三層火棒迴廊！提示：第二迷宮請走最【下層通道】才能離開迷宮！', 3800);
          }
        }
        // 魔王戰：每 7 秒發動「🌀 空間錯亂・迷宮換位」＋ 逆轉橋中央火棒旋轉方向！
        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying && !(bossRef.stunTimer > 0)) {
          w4_4SwapTimer -= dt;
          if (w4_4SwapTimer <= 0) {
            w4_4SwapTimer = bossPhase2 ? 5.2 : 7.2;
            const targetX = bossRef.x > 7920 ? 7680 : 8120;
            spawnParticles(bossRef.x, bossRef.y - 75, '#a855f7', 24, true);
            bossRef.x = targetX;
            bossRef.y = GROUND_Y;
            bossRef.vy = -320;
            spawnParticles(bossRef.x, bossRef.y - 75, '#e879f9', 26, true);
            for (const fb of fireBars) {
              if (fb.bridgeBar44) fb.speed = -fb.speed;
            }
            playSfx('bossWarn');
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🌀 迷宮換位！橋面火棒逆轉！', '#e879f9');
            shuffleW44Runes(-1);
          }
        }
      }

      // 第 17／18／19／23 關（5-1／5-2／5-3／6-3）：黑鐵砲彈發射台＋高空砲彈雨＋砲彈實體物理與反彈追蹤！
      if (currentStage === 17 || currentStage === 18 || currentStage === 19 || currentStage === 23 || currentStage === 25 || currentStage === 30 || currentStage === 31 || billBlasters.length > 0 || bulletBills.length > 0) {
        if (w5_1ArmorBreakTimer > 0) {
          w5_1ArmorBreakTimer = Math.max(0, w5_1ArmorBreakTimer - dt);
          if (w5_1ArmorBreakTimer === 0 && bossRef && !bossRef.dead && !bossRef.dying) {
            bossRef.cannonArmor = true;
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🛡️ 防彈鐵甲重啟！快頂發光雷達磚！', '#7dd3fc');
          }
        }
        if (w5_1RadarFxTimer > 0) w5_1RadarFxTimer = Math.max(0, w5_1RadarFxTimer - dt);
        if (currentStage === 18) {
          if (w5_2SlamTimer > 0) {
            w5_2SlamTimer = Math.max(0, w5_2SlamTimer - dt);
            if (w5_2SlamTimer === 0 && bossRef && !bossRef.dead && !bossRef.dying) {
              bossRef.hammerShield = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🔨 旋轉鐵鎚護盾重啟！踩大彈簧頂閃電磚！', '#fde047');
            }
          }
          if (w5_2SlamFxTimer > 0) w5_2SlamFxTimer = Math.max(0, w5_2SlamFxTimer - dt);
          if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying && !(bossRef.stunTimer > 0)) {
            w5_2BossHammerCd -= dt;
            if (w5_2BossHammerCd <= 0) {
              w5_2BossHammerCd = bossPhase2 ? 1.55 : 2.15;
              const target = getNearestAlivePlayer(bossRef.x);
              const dir = (target && target.x < bossRef.x) ? -1 : 1;
              bossRef.facing = dir;
              triggerBossAnim(bossRef, 'atkr', 0.56);
              const cnt = bossPhase2 ? 2 : 1;
              for (let k = 0; k < cnt; k++) {
                bossAttacks.push({
                  kind: 'hammer',
                  x: bossRef.x + dir * 24,
                  y: bossRef.y - bossRef.h * 0.78,
                  vx: dir * (210 + k * 75 + Math.random() * 40),
                  vy: -610 - k * 55,
                  r: 17,
                  rot: 0,
                  life: 3.2
                });
              }
              playSfx('fireball');
            }
            w5_2BossDeckTimer -= dt;
            if (w5_2BossDeckTimer <= 0 && bossRef.y >= GROUND_Y - 160) {
              w5_2BossDeckTimer = bossPhase2 ? 3.2 : 4.4;
              bossRef.vy = -780;
              const goLeft = bossRef.x > 7930;
              bossRef.vx = goLeft ? -210 : 210;
              playSfx('jump');
            }
          }
        }

        // 每幀只統計一次飛行中的黑砲彈數量（減少重複 filter）
        let activeBlackBills = 0;
        for (let i = 0; i < bulletBills.length; i++) {
          if (!bulletBills[i].dead && !bulletBills[i].reversed) activeBlackBills++;
        }

        // 第 19 關（5-3）：還原 NES World 5-3 招牌「天空無盡黑鐵砲彈突襲」＋ 競技場空襲總司令砲彈雨！
        if (currentStage === 19) {
          if (w5_3WindBreakTimer > 0) {
            w5_3WindBreakTimer = Math.max(0, w5_3WindBreakTimer - dt);
            if (w5_3WindBreakTimer === 0 && bossRef && !bossRef.dead && !bossRef.dying) {
              bossRef.windBarrier = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🌪️ 暴風氣流護盾重啟！快頂發光空襲信標！', '#7dd3fc');
            }
          }
          if (w5_3BeaconFxTimer > 0) w5_3BeaconFxTimer = Math.max(0, w5_3BeaconFxTimer - dt);

          const leadP = getAlivePlayers()[0] || players[0];
          if (!bossArenaLocked && leadP && leadP.x > 220 && leadP.x < 7120) {
            w5_3SkyBillTimer -= dt;
            if (w5_3SkyBillTimer <= 0 && activeBlackBills < 3) {
              w5_3SkyBillTimer = 2.1 + Math.random() * 1.1;
              const spawnY = Math.max(190, Math.min(GROUND_Y - 70, leadP.y - 60 + (Math.random() - 0.5) * 160));
              bulletBills.push({
                x: camX + VIEW_W + 46,
                y: spawnY,
                vx: -315,
                vy: 0,
                w: 50, h: 34,
                reversed: false, homing: false, speed: 315,
                animTime: Math.random() * 4,
                life: 5.5, dead: false
              });
              activeBlackBills++;
              playSfx('brick');
            }
          } else if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
            w5_3BossBillTimer -= dt;
            const cap = bossPhase2 ? 5 : 4;
            if (w5_3BossBillTimer <= 0 && activeBlackBills < cap) {
              w5_3BossBillTimer = bossPhase2 ? 1.45 : 1.95;
              const fromLeft = bossPhase2 ? (Math.random() < 0.5) : false;
              const spd = bossPhase2 ? 345 : 315;
              const sy = [310, 395, 485][Math.floor(Math.random() * 3)];
              bulletBills.push({
                x: fromLeft ? (BOSS_ARENA_MIN_X - 24) : (BOSS_ARENA_MAX_X + 24),
                y: sy,
                vx: fromLeft ? spd : -spd,
                vy: 0,
                w: 50, h: 34,
                reversed: false, homing: false, speed: spd,
                animTime: Math.random() * 4,
                life: 5.0, dead: false
              });
              activeBlackBills++;
              playSfx('brick');
            }
          }
        }

        for (const bl of billBlasters) {
          if (bl.active === false) continue;
          if (bl.arena && (!bossArenaLocked || !bossRef || bossRef.dead || bossRef.dying)) {
            bl.animState = 'idle';
            bl.animTimer = 0;
            continue;
          }
          // 7-1 紅燈「123 木頭人」期間暫停競技場砲台開火，避免玩家立正不動時無解吃彈
          if (currentStage === 25 && bl.arena && w7_1BreakTimer <= 0 && w7_1LightState === 'red') {
            bl.animState = 'idle';
            bl.animTimer = 0;
            continue;
          }

          if (bl.animState === 'charge') {
            bl.animTimer -= dt;
            if (bl.animTimer <= 0) {
              const dir = bl.fireDir || bl.dir || -1;
              const spd = bl.arena ? (bossPhase2 ? 355 : 315) : 305;
              const muzzleX = bl.x + (dir > 0 ? bl.w + 16 : -16);
              const muzzleY = bl.y + Math.round(bl.h * 0.25); // 對齊 small10.png 真實砲口高度
              bulletBills.push({
                x: muzzleX, y: muzzleY,
                vx: dir * spd, vy: 0,
                w: 50, h: 34,
                reversed: false, homing: false, speed: spd,
                animTime: Math.random() * 4,
                life: 4.8, dead: false
              });
              activeBlackBills++;
              spawnParticles(muzzleX, muzzleY, '#e2e8f0', 8);
              playSfx('brick');
              bl.animState = 'recoil';
              bl.animTimer = 0.16;
            }
            continue;
          }
          if (bl.animState === 'recoil') {
            bl.animTimer -= dt;
            if (bl.animTimer <= 0) { bl.animState = 'smoke'; bl.animTimer = 0.26; }
            continue;
          }
          if (bl.animState === 'smoke') {
            bl.animTimer -= dt;
            if (bl.animTimer <= 0) {
              bl.animState = 'idle';
              bl.cd = bl.arena ? (bossPhase2 ? 2.15 : 2.55) : bl.interval;
            }
            continue;
          }

          const nearP = getNearestAlivePlayer(bl.x + bl.w * 0.5);
          if (!nearP) continue;
          const distX = nearP.x - (bl.x + bl.w * 0.5);
          if (!bl.arena && (Math.abs(distX) > 780 || Math.abs(distX) < 62)) continue;
          bl.fireDir = bl.arena ? bl.dir : (distX < 0 ? -1 : 1);

          const cdMult = (currentStage === 25 && bl.arena && w7_1BreakTimer <= 0 && w7_1LightState === 'yellow') ? 1.45 : 1.0;
          bl.cd -= dt * cdMult;
          const billCap = bl.arena ? (bossPhase2 ? 6 : 4) : 4;
          if (bl.cd <= 0 && activeBlackBills < billCap) {
            bl.animState = 'charge';
            bl.animTimer = 0.24; // 顯示第 2 格金光蓄力預告
          } else if (bl.cd <= 0) {
            bl.cd = 0.35;
          }
        }

        for (let i = bulletBills.length - 1; i >= 0; i--) {
          const bb = bulletBills[i];
          bb.life -= dt;
          bb.animTime = (bb.animTime || 0) + dt;
          const outView = !bb.reversed && (bb.x < camX - 320 || bb.x > camX + VIEW_W + 320);
          if (bb.dead || bb.life <= 0 || outView) {
            bulletBills.splice(i, 1);
            continue;
          }

          if (bb.reversed && bb.homing && bossRef && !bossRef.dead && !bossRef.dying) {
            const dx = bossRef.x - bb.x;
            const dy = (bossRef.y - bossRef.h * 0.52) - bb.y;
            const dist = Math.hypot(dx, dy) || 1;
            bb.vx += ((dx / dist) * bb.speed - bb.vx) * Math.min(1, dt * 8.5);
            bb.vy += ((dy / dist) * bb.speed - bb.vy) * Math.min(1, dt * 8.5);
          }

          const redSlow = (currentStage === 25 && bossArenaLocked && !bb.reversed && w7_1BreakTimer <= 0 && w7_1LightState === 'red' && w7_1LightWarn <= 0) ? 0.28 : 1.0;
          bb.x += bb.vx * dt * redSlow;
          bb.y += bb.vy * dt * redSlow;

          if (particles.length < (IS_MOBILE_BROWSER ? 130 : 220) && Math.random() < (bb.reversed ? 0.45 : 0.22)) {
            particles.push({
              x: bb.x - Math.sign(bb.vx || 1) * 24,
              y: bb.y + (Math.random() - 0.5) * 6,
              vx: -bb.vx * 0.1,
              vy: -16 - Math.random() * 16,
              size: bb.reversed ? 8 : 6,
              color: bb.reversed ? '#fde047' : '#cbd5e1',
              life: 0.28, maxLife: 0.28
            });
          }

          if (bb.reversed) {
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              if (Math.abs(bb.x - bossRef.x) < bossRef.w * 0.55 + 22 && Math.abs(bb.y - (bossRef.y - bossRef.h * 0.5)) < bossRef.h * 0.55 + 18) {
                bb.dead = true;
                spawnParticles(bb.x, bb.y, '#fde047', 24, true);
                shockwaves.push({ x: bb.x, y: bb.y, r: 14, maxR: 130, alpha: 0.95, color: '#facc15' });
                shakeTime = 0.25;
                damageEnemy(bossRef, 3, '🌻 黃金追蹤飛彈 -3！', bb.owner || players[0]);
                continue;
              }
            }
          } else {
            for (const p of aliveList) {
              if (p.koPlaying || p.inBubble || p.quizShield) continue;
              const dims = getPlayerDims(p);
              const overlapX = Math.abs(p.x - bb.x) < dims.w * 0.44 + bb.w * 0.44;
              const overlapY = p.y > bb.y - bb.h * 0.52 && (p.y - dims.h) < bb.y + bb.h * 0.48;
              if (!overlapX || !overlapY) continue;

              const isStomp = (p.vy >= -40 && (p.y - p.vy * dt) <= bb.y + 10) || p.starTimer > 0 || p.spTimer > 0;
              if (isStomp) {
                if (currentStage === 19 && w5_3WindBreakTimer > 0 && bossRef && !bossRef.dead && !bossRef.dying) {
                  bb.reversed = true;
                  bb.homing = true;
                  bb.speed = 660;
                  bb.vy = -220;
                  bb.life = 4.0;
                  bb.owner = p;
                  if (p.starTimer <= 0 && p.spTimer <= 0) {
                    p.vy = -680;
                    p.jumpsLeft = Math.max(1, p.jumpsLeft);
                    p.stompGraceTimer = 0.26;
                  }
                  score += 260;
                  p.energy = Math.min(100, p.energy + 8);
                  playSfx('stomp');
                  spawnParticles(bb.x, bb.y, '#fde047', 18, true);
                  addFloatText(bb.x, bb.y - 24, '✈️ 踩彈反彈轟炸！+260', '#fde047');
                  updateHud();
                  break;
                }
                bb.dead = true;
                if (p.starTimer <= 0 && p.spTimer <= 0) {
                  p.vy = -660;
                  p.jumpsLeft = Math.max(1, p.jumpsLeft);
                  p.stompGraceTimer = 0.25;
                }
                score += 200;
                p.energy = Math.min(100, p.energy + 6);
                playSfx('stomp');
                spawnParticles(bb.x, bb.y, '#facc15', 14, true);
                addFloatText(bb.x, bb.y - 22, '💥 踩爆砲彈！+200', '#fde047');
                updateHud();
                break;
              } else {
                bb.dead = true;
                spawnParticles(bb.x, bb.y, '#ef4444', 14, true);
                hurtPlayer(p, '被黑鐵砲彈刺客擊中了！');
                break;
              }
            }
          }
        }
      }

      // 第 15 關（4-3）：巨菇大法師・迷霧孢子風暴戰（定時飄出催眠紫孢子＋黃金彈跳菇強化！）
      if (currentStage === 15) {
        if (w4_3GoldMushroomTimer > 0) w4_3GoldMushroomTimer = Math.max(0, w4_3GoldMushroomTimer - dt);
        if (w4_3WindFxTimer > 0) w4_3WindFxTimer = Math.max(0, w4_3WindFxTimer - dt);
        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w4_3GoldMushroomTimer <= 0 && !(bossRef.stunTimer > 0)) {
            bossRef.sporeShield = true;
            w4_3SporeTimer -= dt;
            if (w4_3SporeTimer <= 0) {
              w4_3SporeTimer = bossPhase2 ? 2.1 : 2.8;
              const target = getNearestAlivePlayer(bossRef.x);
              const dir = (target && target.x < bossRef.x) ? -1 : 1;
              bossRef.facing = dir;
              triggerBossAnim(bossRef, 'atkr', 0.56);
              for (let k = -1; k <= 1; k++) {
                bossAttacks.push({
                  kind: 'spore',
                  x: bossRef.x,
                  y: bossRef.y - bossRef.h * 0.65,
                  vx: dir * (150 + Math.abs(k) * 45) + k * 65,
                  vy: -80 + k * 55,
                  r: 15,
                  phase: Math.random() * 6,
                  life: 4.2
                });
              }
              playSfx('fireball');
            }
          }
        }
      }

      // 第 14 關（4-2）：時空傳送門黑甲戰神（穿梭 3 座傳送水管＋召喚防炎黑甲蟲！）
      if (currentStage === 14 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w4_2ArmorBreakTimer > 0) w4_2ArmorBreakTimer = Math.max(0, w4_2ArmorBreakTimer - dt);
        if (w4_2WarnTimer > 0) {
          w4_2WarnTimer -= dt;
          if (w4_2WarnTimer <= 0 && w4_2WarpPipes[w4_2TargetPipeIdx]) {
            const wp = w4_2WarpPipes[w4_2TargetPipeIdx];
            bossRef.inWarpPipe = false;
            bossRef.x = wp.x + wp.w * 0.5;
            bossRef.y = GROUND_Y - wp.h - 10;
            bossRef.vy = -340;
            playSfx('pipe');
            spawnParticles(bossRef.x, bossRef.y, '#c084fc', 20, true);
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 16, '🌀 突襲現身！', '#c084fc');
            const arenaBuzzies = enemies.filter((m) => !m.dead && m.def.buzzy && m.x >= BOSS_ARENA_MIN_X - 40).length;
            if (arenaBuzzies < 2) {
              const bDef = ENEMY_DEFS.buzzy;
              const pNear = getNearestAlivePlayer(bossRef.x);
              const dir = (pNear && pNear.x < bossRef.x) ? -1 : 1;
              enemies.push({
                id: 'bz_' + Math.random().toString(36).slice(2),
                typeKey: 'buzzy', def: bDef,
                x: bossRef.x + dir * 48, y: GROUND_Y - 70,
                vx: dir * bDef.speed, vy: -180,
                w: bDef.w, h: bDef.h, hp: 1, maxHp: 1,
                facing: dir, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
                animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
              });
            }
          }
        } else if (!(bossRef.stunTimer > 0)) {
          w4_2WarpTimer -= dt;
          if (w4_2WarpTimer <= 0 && w4_2WarpPipes.length === 3) {
            w4_2WarpTimer = bossPhase2 ? 3.4 : 4.4;
            w4_2WarnTimer = 0.95;
            w4_2TargetPipeIdx = Math.floor(Math.random() * 3);
            bossRef.inWarpPipe = true;
            playSfx('pipe');
            spawnParticles(bossRef.x, bossRef.y - 60, '#a855f7', 18, true);
          }
        }
      }

      // 第 13 關（4-1）：雲上刺龜重生管理 ＋ 雲端司令競技場雷雲空襲
      if (w4_1LightningFx.timer > 0) w4_1LightningFx.timer = Math.max(0, w4_1LightningFx.timer - dt);
      if (currentStage === 13 || currentStage === 21) {
        const lead41 = getAlivePlayers()[0];
        if (lead41 && lead41.x < 7120 && !bossArenaLocked) {
          const hasLak = enemies.some((m) => !m.dead && !m.dying && m.def.kind === 'lakitu');
          if (!hasLak) {
            w4_1LakituRespawn -= dt;
            if (w4_1LakituRespawn <= 0) {
              spawnLakitu41(Math.min(7000, lead41.x + 420));
              w4_1LakituRespawn = 8.0;
            }
          }
        }
        if (currentStage === 21 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w6_1DawnFxTimer > 0) w6_1DawnFxTimer = Math.max(0, w6_1DawnFxTimer - dt);
          if (w6_1ScanPenaltyCd > 0) w6_1ScanPenaltyCd = Math.max(0, w6_1ScanPenaltyCd - dt);
          if (w6_1FreezePraiseCd > 0) w6_1FreezePraiseCd = Math.max(0, w6_1FreezePraiseCd - dt);

          if (w6_1SpotlightTimer > 0) {
            w6_1SpotlightTimer = Math.max(0, w6_1SpotlightTimer - dt);
            if (w6_1SpotlightTimer === 0) {
              bossRef.nightPatrolShield = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🌑 暗夜巡堂護盾重啟！紅光掃到記得蹲下不動！', '#fde047');
              playSfx('bossWarn');
            }
          } else if (bossRef.nightPatrolShield) {
            w6_1ScanAngle += (bossPhase2 ? 1.65 : 1.15) * dt;
            const beamCount = bossPhase2 ? 2 : 1;
            const alive61 = getAlivePlayers();
            for (let b = 0; b < beamCount; b++) {
              const phase = w6_1ScanAngle + b * Math.PI;
              const beamTargetX = 7930 + Math.sin(phase) * 390;
              for (const p of alive61) {
                if (Math.abs(p.x - beamTargetX) < 62) {
                  const isSafeFreeze = p.crouching || Math.abs(p.vx) < 68;
                  if (isSafeFreeze) {
                    if (w6_1FreezePraiseCd <= 0) {
                      w6_1FreezePraiseCd = 1.6;
                      addFloatText(p.x, p.y - 96, '🤫 完美靜止！躲過主任探照燈！', '#4ade80');
                    }
                  } else if (w6_1ScanPenaltyCd <= 0) {
                    w6_1ScanPenaltyCd = 1.5;
                    const dx = p.x - bossRef.x;
                    const dy = (p.y - 45) - (bossRef.y - bossRef.h * 0.65);
                    const dist = Math.max(1, Math.hypot(dx, dy));
                    bossRef.facing = dx >= 0 ? 1 : -1;
                    triggerBossAnim(bossRef, 'atkr', 0.56);
                    bossAttacks.push({
                      kind: 'fire',
                      x: bossRef.x, y: bossRef.y - bossRef.h * 0.65,
                      vx: (dx / dist) * 440, vy: (dy / dist) * 440,
                      r: 18, life: 2.8, rot: 0, label: '📋'
                    });
                    playSfx('bossWarn');
                    addFloatText(p.x, p.y - 102, '🔦 抓到了！紅光內亂跑吃點名紅單！', '#fb7185');
                  }
                }
              }
            }
            w6_1SpinyTimer -= dt;
            let arenaSpinies61 = 0;
            for (let i = 0; i < enemies.length; i++) {
              const m = enemies[i];
              if (!m.dead && (m.def.kind === 'spiny' || m.def.kind === 'spinyEgg') && m.x >= BOSS_ARENA_MIN_X - 40) arenaSpinies61++;
            }
            if (w6_1SpinyTimer <= 0 && arenaSpinies61 < 3) {
              w6_1SpinyTimer = bossPhase2 ? 2.8 : 3.6;
              spawnSpinyEgg41(7640 + Math.random() * 580, 150, (Math.random() - 0.5) * 90, -110);
              playSfx('fireball');
            }
          }
        }

        // 第 25 關（7-1）：俊志主任「司令台紅綠燈口令 ＋ 雙砲台節拍反擊戰」更新！
        if (currentStage === 25 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w7_1BellFxTimer > 0) w7_1BellFxTimer = Math.max(0, w7_1BellFxTimer - dt);
          if (w7_1RedPenaltyCd > 0) w7_1RedPenaltyCd = Math.max(0, w7_1RedPenaltyCd - dt);
          if (w7_1RedPraiseCd > 0) w7_1RedPraiseCd = Math.max(0, w7_1RedPraiseCd - dt);

          if (w7_1BreakTimer > 0) {
            w7_1BreakTimer = Math.max(0, w7_1BreakTimer - dt);
            if (w7_1BreakTimer === 0) {
              bossRef.commandShield = true;
              w7_1LightState = 'yellow';
              w7_1LightTimer = 3.8;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🚦 上課鐘響！司令護盾重啟！注意紅綠燈口令！', '#fde047');
              playSfx('bossWarn');
            }
          } else if (bossRef.commandShield) {
            if (w7_1LightWarn > 0) w7_1LightWarn = Math.max(0, w7_1LightWarn - dt);
            w7_1LightTimer -= dt;
            if (w7_1LightTimer <= 0) {
              const spdMult = bossPhase2 ? 0.8 : 1.0;
              if (w7_1LightState === 'green') {
                w7_1LightState = 'yellow';
                w7_1LightTimer = 4.2 * spdMult;
                addFloatText(7930, 200, '🟡 黃燈！左右黑鐵砲台齊射！', '#fde047');
                playSfx('fireball');
              } else if (w7_1LightState === 'yellow') {
                w7_1LightState = 'red';
                w7_1LightWarn = 1.15;
                w7_1LightTimer = 3.6 * spdMult;
                addFloatText(7930, 200, '🔴 紅燈預備！123 木頭人——快立正別動！', '#fb7185');
                playSfx('bossWarn');
              } else {
                w7_1LightState = 'green';
                w7_1LightTimer = 5.0 * spdMult;
                addFloatText(7930, 200, '🟢 綠燈！全速衝刺頂發光下課鐘磚！', '#4ade80');
                playSfx('coin');
              }
            }

            if (w7_1LightState === 'yellow' && !(bossRef.stunTimer > 0)) {
              w7_1HammerCd -= dt;
              if (w7_1HammerCd <= 0) {
                w7_1HammerCd = bossPhase2 ? 1.25 : 1.75;
                const tgt = getNearestAlivePlayer(bossRef.x);
                const dir = (tgt && tgt.x < bossRef.x) ? -1 : 1;
                bossRef.facing = dir;
                triggerBossAnim(bossRef, 'atkr', 0.5);
                const cnt = bossPhase2 ? 2 : 1;
                for (let k = 0; k < cnt; k++) {
                  bossAttacks.push({
                    kind: 'hammer',
                    x: bossRef.x + dir * 22,
                    y: bossRef.y - bossRef.h * 0.78,
                    vx: dir * (220 + k * 85 + Math.random() * 40),
                    vy: -600 - k * 50,
                    r: 17, life: 3.0, rot: 0
                  });
                }
                playSfx('fireball');
              }
            }

            if (w7_1LightState === 'red' && w7_1LightWarn <= 0) {
              const alive71 = getAlivePlayers();
              for (const p of alive71) {
                const isFrozen = p.crouching || (Math.abs(p.vx) < 72 && p.onGround);
                if (isFrozen) {
                  if (w7_1RedPraiseCd <= 0) {
                    w7_1RedPraiseCd = 1.45;
                    p.energy = Math.min(100, p.energy + 16);
                    healPlayer(p, 8, '⭐ 模範生立正！能量+16%');
                    spawnParticles(p.x, p.y - 60, '#4ade80', 8);
                    playSfx('coin');
                  }
                } else if (w7_1RedPenaltyCd <= 0) {
                  w7_1RedPenaltyCd = 1.35;
                  const dx = p.x - bossRef.x;
                  const dy = (p.y - 45) - (bossRef.y - bossRef.h * 0.65);
                  const dist = Math.max(1, Math.hypot(dx, dy));
                  bossRef.facing = dx >= 0 ? 1 : -1;
                  triggerBossAnim(bossRef, 'atkr', 0.5);
                  bossAttacks.push({
                    kind: 'fire',
                    x: bossRef.x, y: bossRef.y - bossRef.h * 0.65,
                    vx: (dx / dist) * 460, vy: (dy / dist) * 460,
                    r: 18, life: 2.6, rot: 0, label: '📣'
                  });
                  playSfx('bossWarn');
                  addFloatText(p.x, p.y - 102, '🔴 紅燈偷動！主任吹哨點名！', '#fb7185');
                }
              }
            }
          }
        }

      // 第 24 關（6-4）：俊志主任「6-4 經典鐵鎚暴雨 ＋ 磁力鐵砧反彈斬斧戰」更新！
      if (currentStage === 24 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w6_4AnvilFx.timer > 0) w6_4AnvilFx.timer = Math.max(0, w6_4AnvilFx.timer - dt);
        if (w6_4MagnetTimer > 0) {
          w6_4MagnetTimer = Math.max(0, w6_4MagnetTimer - dt);
          if (w6_4MagnetTimer === 0) {
            bossRef.hammerForgeShield = true;
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🔥 熔岩鐵鎚結界重啟！快頂發光磁力鐵砧磚！', '#fdba74');
            playSfx('bossWarn');
          }
        }
        if (bossRef.stunTimer <= 0 && w6_4MagnetTimer <= 0) {
          w6_4HammerCd -= dt;
          if (w6_4HammerCd <= 0) {
            w6_4HammerCd = bossPhase2 ? 1.85 : 2.55;
            const volleyCount = bossPhase2 ? 5 : 3;
            const leadT = getNearestAlivePlayer(bossRef.x);
            const dirH = (leadT && leadT.x > bossRef.x) ? 1 : -1;
            bossRef.facing = dirH;
            triggerBossAnim(bossRef, 'atkr', 0.45);
            for (let k = 0; k < volleyCount; k++) {
              bossAttacks.push({
                kind: 'hammer',
                x: bossRef.x + dirH * 34,
                y: bossRef.y - bossRef.h * 0.72,
                vx: dirH * (175 + k * 62),
                vy: -(520 + k * 46),
                r: 17, life: 3.4, rot: 0
              });
            }
            playSfx('shell');
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 18, bossPhase2 ? '🔨 五連鐵鎚暴雨！' : '🔨 6-4 旋轉鐵鎚齊發！', '#fdba74');
          }
        }
      }

      // 第 23 關（6-3）：黑夜高空砲彈刺客連襲 ＋ 俊志主任「雷霆彈跳・磁暴避雷反擊戰」更新！
      if (currentStage === 23) {
        let activeBills63 = 0;
        for (let bi = 0; bi < bulletBills.length; bi++) {
          if (!bulletBills[bi].dead && !bulletBills[bi].reversed) activeBills63++;
        }
        const leadP63 = getAlivePlayers()[0] || players[0];
        // 00:32~00:46 還原影片 6-3 中後段黑夜高空砲彈連襲！
        if (!bossArenaLocked && leadP63 && leadP63.x > 3920 && leadP63.x < 6260) {
          w6_3SkyBillTimer -= dt;
          if (w6_3SkyBillTimer <= 0 && activeBills63 < 3) {
            w6_3SkyBillTimer = 2.0 + Math.random() * 1.1;
            const spawnY = Math.max(200, Math.min(GROUND_Y - 75, leadP63.y - 50 + (Math.random() - 0.5) * 140));
            bulletBills.push({
              x: camX + VIEW_W + 46, y: spawnY,
              vx: -325, vy: 0, w: 50, h: 34,
              reversed: false, homing: false, speed: 325,
              animTime: Math.random() * 4, life: 5.5, dead: false
            });
            playSfx('brick');
          }
        }
        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w6_3BoltFx.timer > 0) w6_3BoltFx.timer = Math.max(0, w6_3BoltFx.timer - dt);
          if (w6_3OverloadTimer > 0) {
            w6_3OverloadTimer = Math.max(0, w6_3OverloadTimer - dt);
            if (w6_3OverloadTimer === 0) {
              bossRef.shockShield = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '⚡ 磁暴防禦盾重啟！快踩大彈簧頂發光避雷磚！', '#7dd3fc');
              playSfx('bossWarn');
            }
          }
          // 競技場高空砲彈援軍（可當空中踩踏跳板衝向發光避雷磚！）
          w6_3BossBillTimer -= dt;
          if (w6_3BossBillTimer <= 0 && activeBills63 < (bossPhase2 ? 3 : 2)) {
            w6_3BossBillTimer = bossPhase2 ? 2.4 : 3.1;
            const fromLeft = Math.random() < 0.45;
            const spd = bossPhase2 ? 320 : 285;
            const sy = [295, 365, 435][Math.floor(Math.random() * 3)];
            bulletBills.push({
              x: fromLeft ? (BOSS_ARENA_MIN_X - 30) : (BOSS_ARENA_MAX_X + 40), y: sy,
              vx: fromLeft ? spd : -spd, vy: 0, w: 50, h: 34,
              reversed: false, homing: false, speed: spd,
              animTime: Math.random() * 4, life: 5.2, dead: false
            });
            playSfx('brick');
          }
          // 俊志主任招牌「雷霆震地連跳」：高高躍起後重摔地面，向左右發出雙向雷電震地波！
          if (bossRef.stunTimer <= 0 && w6_3OverloadTimer <= 0) {
            if (w6_3BossAirSlam && bossRef.y >= GROUND_Y - 2 && bossRef.vy >= 0) {
              w6_3BossAirSlam = false;
              shakeTime = 0.42;
              playSfx('brick');
              spawnParticles(bossRef.x, GROUND_Y - 6, '#38bdf8', 22, true);
              shockwaves.push({ x: bossRef.x, y: GROUND_Y - 12, r: 16, maxR: 220, alpha: 0.9, color: '#38bdf8' });
              const waveSpd = bossPhase2 ? 390 : 320;
              bossAttacks.push(
                { kind: 'fire', x: bossRef.x - 36, y: GROUND_Y - 22, vx: -waveSpd, vy: 0, r: 19, life: 3.0, rot: 0, label: '⚡' },
                { kind: 'fire', x: bossRef.x + 36, y: GROUND_Y - 22, vx: waveSpd,  vy: 0, r: 19, life: 3.0, rot: 0, label: '⚡' }
              );
              if (bossPhase2) {
                bossAttacks.push(
                  { kind: 'fire', x: bossRef.x - 24, y: GROUND_Y - 82, vx: -waveSpd * 0.85, vy: 0, r: 17, life: 2.8, rot: 0, label: '⚡' },
                  { kind: 'fire', x: bossRef.x + 24, y: GROUND_Y - 82, vx: waveSpd * 0.85,  vy: 0, r: 17, life: 2.8, rot: 0, label: '⚡' }
                );
              }
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 20, bossPhase2 ? '⚡ 雙層雷霆震地波！' : '⚡ 雷霆震地波！快跳上高台！', '#7dd3fc');
            }
            w6_3SlamTimer -= dt;
            if (w6_3SlamTimer <= 0 && bossRef.y >= GROUND_Y - 4) {
              w6_3SlamTimer = bossPhase2 ? 2.5 : 3.4;
              bossRef.vy = -820;
              w6_3BossAirSlam = true;
              triggerBossAnim(bossRef, 'jump', 0.6);
              playSfx('jump');
            }
          }
        }
      }

      // 第 22 關（6-2）：俊志主任「水管奇襲＆高壓水柱反擊戰」更新！
      if (currentStage === 22 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w6_2GeyserFxTimer > 0) w6_2GeyserFxTimer = Math.max(0, w6_2GeyserFxTimer - dt);
        if (w6_2FlushTimer > 0) {
          w6_2FlushTimer = Math.max(0, w6_2FlushTimer - dt);
          if (w6_2FlushTimer === 0) {
            bossRef.pipePressureShield = true;
            w6_2PopTimer = 0.8;
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 22, '🟢 水壓防禦罩重啟！主任縮進水管開始奇襲！', '#4ade80');
            playSfx('pipe');
          }
        } else if (bossRef.pipePressureShield && w6_2BossPipes.length > 0) {
          if (w6_2WarnTimer > 0) {
            w6_2WarnTimer -= dt;
            if (w6_2WarnTimer <= 0) {
              // 從預告水管彈出突襲並發射高壓水球！
              const wp = w6_2BossPipes[w6_2ActivePipeIdx] || w6_2BossPipes[0];
              bossRef.inWarpPipe = false;
              bossRef.x = wp.x + wp.w * 0.5;
              bossRef.y = GROUND_Y - wp.h;
              bossRef.vy = -440;
              bossRef.vx = 0;
              const target = getNearestAlivePlayer(bossRef.x);
              const dx = target ? (target.x - bossRef.x) : -240;
              const dy = target ? ((target.y - 45) - (bossRef.y - bossRef.h * 0.6)) : 0;
              const dist = Math.max(1, Math.hypot(dx, dy));
              bossRef.facing = dx >= 0 ? 1 : -1;
              triggerBossAnim(bossRef, 'atkr', 0.58);
              const shots = bossPhase2 ? 2 : 1;
              for (let s = 0; s < shots; s++) {
                const spd = 390 + s * 65;
                bossAttacks.push({
                  kind: 'fire',
                  x: bossRef.x, y: bossRef.y - bossRef.h * 0.6,
                  vx: (dx / dist) * spd, vy: (dy / dist) * spd - s * 70,
                  r: 17, life: 3.0, rot: 0, label: '💧'
                });
              }
              playSfx('pipe');
              spawnParticles(bossRef.x, GROUND_Y - wp.h, '#4ade80', 18, true);
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 18, bossPhase2 ? '💦 雙管水球奇襲！' : '🟢 水管突襲！', '#4ade80');
              w6_2PopTimer = bossPhase2 ? 2.2 : 2.9;
            }
          } else {
            w6_2PopTimer -= dt;
            if (w6_2PopTimer <= 0) {
              // 縮進水管並隨機挑選下一根預告水管！
              bossRef.inWarpPipe = true;
              const nextChoices = w6_2BossPipes.map((_, i) => i).filter((i) => i !== w6_2ActivePipeIdx);
              w6_2ActivePipeIdx = nextChoices[Math.floor(Math.random() * nextChoices.length)] || 0;
              w6_2WarnTimer = bossPhase2 ? 0.65 : 0.85;
              playSfx('pipe');
            }
          }
        }
      }
        if (currentStage === 13 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w4_1GroundedTimer > 0) {
            w4_1GroundedTimer -= dt;
            if (w4_1GroundedTimer <= 0) {
              bossRef.cloudShield = true;
              bossRef.y = 295;
              bossRef.vy = 0;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 20, '☁️ 重新召喚雷雲！刺刺蛋空襲再起！', '#7dd3fc');
              playSfx('bossWarn');
            }
          } else if (bossRef.cloudShield) {
            w4_1BossDropTimer -= dt;
            const arenaSpinies = enemies.filter((m) => !m.dead && (m.def.kind === 'spiny' || m.def.kind === 'spinyEgg') && m.x >= BOSS_ARENA_MIN_X - 40).length;
            if (w4_1BossDropTimer <= 0 && arenaSpinies < 3) {
              w4_1BossDropTimer = bossPhase2 ? 2.1 : 2.8;
              spawnSpinyEgg41(bossRef.x, bossRef.y - 45, (Math.random() - 0.5) * 110, -170);
              playSfx('fireball');
            }
          }
        }
      }

      // 第 11 關（3-3）：天平裁判競技場（定期空降紅殼烏龜＋天平審判鎖定魔王位置）
      if (currentStage === 11 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w3_3TrialActive && w3_3BossScale) {
          bossRef.x = w3_3BossSide === 0
            ? (w3_3BossScale.x1 + w3_3BossScale.w1 * 0.5)
            : (w3_3BossScale.x2 + w3_3BossScale.w2 * 0.5);
          bossRef.y = w3_3BossSide === 0 ? w3_3BossScale.y1 : w3_3BossScale.y2;
          bossRef.vx = 0;
          bossRef.vy = 0;
        }
        w3_3RedKoopaTimer -= dt;
        const arenaReds = enemies.filter((m) => !m.dead && !m.dying && m.typeKey === 'small5' && m.x >= BOSS_ARENA_MIN_X - 40 && m.x <= BOSS_ARENA_MAX_X + 40).length;
        if (w3_3RedKoopaTimer <= 0 && arenaReds < 2) {
          w3_3RedKoopaTimer = 5.2;
          const dropLeft = Math.random() < 0.5;
          const kx = dropLeft ? (BOSS_ARENA_MIN_X + 140) : (BOSS_ARENA_MAX_X - 140);
          const defR = ENEMY_DEFS.small5;
          enemies.push({
            id: 'r33_' + Math.random().toString(36).slice(2),
            typeKey: 'small5', def: defR,
            x: kx, y: 180, vx: dropLeft ? 102 : -102, vy: 0,
            w: defR.w, h: defR.h, hp: 1, maxHp: 1, facing: dropLeft ? 1 : -1,
            dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
            animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
          });
          addFloatText(kx, 165, '🐢 紅殼烏龜空降！踩殼砸魔王！', '#f87171');
        }
      }

      // 第 10 關（3-2）：星光充能磚倒數 ＋ 兩側定期空降綠殼烏龜 ＋ 鐵甲戰車暴走衝鋒
      if (currentStage === 10 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (w3_2StarCooldown > 0) {
          w3_2StarCooldown = Math.max(0, w3_2StarCooldown - dt);
          if (w3_2StarCooldown === 0 && w3_2StarBlock) {
            w3_2StarBlock.starReady = true;
            w3_2StarBlock.used = false;
            spawnParticles(w3_2StarBlock.x + 24, w3_2StarBlock.y + 24, '#fde047', 14, true);
            addFloatText(w3_2StarBlock.x + 24, w3_2StarBlock.y - 16, '⭐ 星光充能完成！快頂我！', '#fde047');
          }
        }
        w3_2KoopaDropTimer -= dt;
        const arenaKoopas = enemies.filter((m) => !m.dead && !m.dying && m.def.kind === 'koopa' && m.x >= BOSS_ARENA_MIN_X - 40 && m.x <= BOSS_ARENA_MAX_X + 40).length;
        if (w3_2KoopaDropTimer <= 0 && arenaKoopas < 2) {
          w3_2KoopaDropTimer = 4.2;
          const dropLeft = Math.random() < 0.5;
          const kx = dropLeft ? (BOSS_ARENA_MIN_X + 120) : (BOSS_ARENA_MAX_X - 120);
          const defK = ENEMY_DEFS.small2;
          enemies.push({
            id: 'k32_' + Math.random().toString(36).slice(2),
            typeKey: 'small2', def: defK,
            x: kx, y: 170, vx: dropLeft ? 95 : -95, vy: 0,
            w: defK.w, h: defK.h, hp: 1, maxHp: 1, facing: dropLeft ? 1 : -1,
            dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
            animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
          });
          addFloatText(kx, 160, '🐢 空降綠烏龜！踩殼砸魔王！', '#4ade80');
        }
        // 鐵甲戰車暴走衝鋒節奏
        if (!(bossRef.stunTimer > 0)) {
          if (w3_2ChargeWindup > 0) {
            w3_2ChargeWindup = Math.max(0, w3_2ChargeWindup - dt);
            bossRef.vx = 0;
            bossRef.hitFlash = 0.12;
            if (w3_2ChargeWindup === 0) {
              w3_2Charging = 1.15;
              playSfx('bossWarn');
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🚀 鐵甲戰車全速衝鋒！！', '#fb7185');
            }
          } else if (w3_2Charging > 0) {
            w3_2Charging = Math.max(0, w3_2Charging - dt);
            bossRef.vx = w3_2ChargeDir * (bossPhase2 ? 560 : 470);
            bossRef.facing = w3_2ChargeDir;
            if (Math.random() < 0.45) spawnParticles(bossRef.x - w3_2ChargeDir * 40, GROUND_Y - 12, '#f97316', 2);
            if ((w3_2ChargeDir < 0 && bossRef.x <= BOSS_ARENA_MIN_X + 74) || (w3_2ChargeDir > 0 && bossRef.x >= BOSS_ARENA_MAX_X - 64)) {
              w3_2Charging = 0;
              w3_2ChargeTimer = bossPhase2 ? 3.2 : 4.4;
              shakeTime = 0.28;
              playSfx('brick');
              shockwaves.push({ x: bossRef.x, y: GROUND_Y - 24, r: 16, maxR: 200, alpha: 0.9, color: '#f97316' });
            }
          } else {
            w3_2ChargeTimer -= dt;
            if (w3_2ChargeTimer <= 0 && bossRef.y >= GROUND_Y - 4) {
              const tp = getNearestAlivePlayer(bossRef.x);
              w3_2ChargeDir = (tp && tp.x < bossRef.x) ? -1 : 1;
              w3_2ChargeWindup = 0.72;
              w3_2ChargeTimer = bossPhase2 ? 3.4 : 4.6;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 26, '⚠️ 戰車蓄力！快跳上紅磚高台！', '#fde047');
            }
          }
        } else {
          w3_2ChargeWindup = 0;
          w3_2Charging = 0;
        }
      }


      // 第 27 關（7-3）：進階飛魚狂潮生成器 ＋ 俊志主任「🎣 黃金漁網・飛魚扣殺戰」更新！
      if (currentStage === 27) {
        const leadHero73 = getAlivePlayers()[0];
        if (!bossArenaLocked && leadHero73 && leadHero73.x > 480 && leadHero73.x < 7280) {
          w7_3FishTimer -= dt;
          const activeFish73 = enemies.filter((m) => !m.dead && !m.dying && m.def.kind === 'cheepFly').length;
          if (w7_3FishTimer <= 0 && activeFish73 < 6) {
            w7_3FishTimer = 0.65 + Math.random() * 0.48;
            const spawnAhead = Math.random() < 0.72;
            const fx = spawnAhead
              ? (leadHero73.x + 150 + Math.random() * 350)
              : (leadHero73.x - 160 - Math.random() * 140);
            const fvx = spawnAhead ? -(125 + Math.random() * 135) : (170 + Math.random() * 130);
            const fvy = -(980 + Math.random() * 175);
            const rFish = Math.random();
            const fVar = rFish < 0.16 ? 'gold' : (rFish < 0.44 ? 'green' : 'red');
            spawnFlyingCheep(fx, fvx, fvy, fVar);
          }
        }
        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w7_3NetFxTimer > 0) w7_3NetFxTimer = Math.max(0, w7_3NetFxTimer - dt);
          if (w7_3BreakTimer > 0) {
            w7_3BreakTimer = Math.max(0, w7_3BreakTimer - dt);
            if (w7_3BreakTimer === 0) {
              bossRef.galeShield = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🌊 海風護盾重啟！快踩黃金飛魚扣殺或頂漁網磚！', '#fde047');
              playSfx('bossWarn');
            }
          }

          w7_3BossFishTimer -= dt;
          const arenaRedFish = enemies.filter((m) => !m.dead && !m.dying && m.def.kind === 'cheepFly' && !m.goldenFish).length;
          if (w7_3BossFishTimer <= 0 && arenaRedFish < (bossPhase2 ? 3 : 2)) {
            w7_3BossFishTimer = bossPhase2 ? 1.55 : 2.25;
            const fx = BOSS_ARENA_MIN_X + 90 + Math.random() * (BOSS_ARENA_MAX_X - BOSS_ARENA_MIN_X - 180);
            const fvx = (Math.random() < 0.5 ? -1 : 1) * (105 + Math.random() * 115);
            spawnFlyingCheep(fx, fvx, -(960 + Math.random() * 130), false);
          }

          w7_3GoldFishTimer -= dt;
          const arenaGoldFish = enemies.filter((m) => !m.dead && !m.dying && m.goldenFish).length;
          if (w7_3GoldFishTimer <= 0 && arenaGoldFish < (bossPhase2 ? 2 : 1)) {
            w7_3GoldFishTimer = bossPhase2 ? 2.1 : 2.8;
            const fx = BOSS_ARENA_MIN_X + 140 + Math.random() * (BOSS_ARENA_MAX_X - BOSS_ARENA_MIN_X - 280);
            const fvx = (fx > 7930 ? -1 : 1) * (75 + Math.random() * 65);
            spawnFlyingCheep(fx, fvx, -(940 + Math.random() * 100), true);
            spawnParticles(fx, VIEW_H - 32, '#fde047', 12, true);
            addFloatText(fx, GROUND_Y - 36, '🌟 黃金飛魚躍出！快踩他扣殺！', '#fde047');
          }

          w7_3WaveCd -= dt;
          if (w7_3WaveCd <= 0 && !(bossRef.stunTimer > 0)) {
            w7_3WaveCd = bossPhase2 ? 2.3 : 3.2;
            const tgt = getNearestAlivePlayer(bossRef.x);
            const dir = (tgt && tgt.x < bossRef.x) ? -1 : 1;
            bossRef.facing = dir;
            triggerBossAnim(bossRef, 'atkr', 0.48);
            bossAttacks.push({
              kind: 'wave',
              x: bossRef.x + dir * 36,
              y: GROUND_Y - 36,
              vx: dir * (bossPhase2 ? 390 : 320),
              vy: 0,
              r: 28,
              life: 3.4
            });
            playSfx('swim');
          }
        }
      }

      // 第 7 關（2-3）：經典海面躍出紅飛魚生成器 ＋ 金鐘罩魔王破防倒數與飛魚干擾
      if (currentStage === 7) {
        const leadHero23 = getAlivePlayers()[0];
        if (!bossArenaLocked && leadHero23 && leadHero23.x > 520 && leadHero23.x < 7280) {
          w2_3FishTimer -= dt;
          const activeFish = enemies.filter((m) => !m.dead && !m.dying && m.def.kind === 'cheepFly').length;
          if (w2_3FishTimer <= 0 && activeFish < 5) {
            w2_3FishTimer = 0.85 + Math.random() * 0.55;
            const spawnAhead = Math.random() < 0.72;
            const fx = spawnAhead
              ? (leadHero23.x + 140 + Math.random() * 340)
              : (leadHero23.x - 160 - Math.random() * 140);
            const fvx = spawnAhead ? -(110 + Math.random() * 120) : (160 + Math.random() * 130);
            const fvy = -(960 + Math.random() * 170);
            const rFish = Math.random();
            const fVar = rFish < 0.15 ? 'gold' : (rFish < 0.42 ? 'green' : 'red');
            spawnFlyingCheep(fx, fvx, fvy, fVar);
          }
        }
        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w2_3ShieldBreakTimer > 0) {
            w2_3ShieldBreakTimer = Math.max(0, w2_3ShieldBreakTimer - dt);
            if (w2_3ShieldBreakTimer === 0) {
              bossRef.shielded = true;
              bossRef.y = 320;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🛡️ 金鐘罩重新啟動！快頂發光砲台磚！', '#fde047');
            }
          }
          w2_3BossFishTimer -= dt;
          const arenaFish = enemies.filter((m) => !m.dead && !m.dying && m.def.kind === 'cheepFly').length;
          if (w2_3BossFishTimer <= 0 && arenaFish < 2) {
            w2_3BossFishTimer = bossPhase2 ? 1.8 : 2.5;
            const fx = BOSS_ARENA_MIN_X + 90 + Math.random() * (BOSS_ARENA_MAX_X - BOSS_ARENA_MIN_X - 180);
            const fvx = (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 110);
            spawnFlyingCheep(fx, fvx, -(960 + Math.random() * 130));
          }
        }
      }


        // 第 26 關（7-2）：俊志主任「🫧 深海氣泡大師・潮汐水壓聲納戰」更新！
        if (currentStage === 26 && !inUnderwaterSection && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          if (w7_2SonarFxTimer > 0) w7_2SonarFxTimer = Math.max(0, w7_2SonarFxTimer - dt);
          if (w7_2BreakTimer > 0) {
            w7_2BreakTimer = Math.max(0, w7_2BreakTimer - dt);
            if (w7_2BreakTimer === 0) {
              bossRef.bubbleShield = true;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🫧 高壓水泡護盾重啟！踩藍泡泡衝頂聲納磚！', '#38bdf8');
              playSfx('swim');
            }
          }

          // 潮汐洋流切換（溫和水平推力，增加趣味走位感）
          w7_2TideTimer -= dt;
          if (w7_2TideTimer <= 0) {
            w7_2TideDir = -w7_2TideDir;
            w7_2TideTimer = bossPhase2 ? 4.6 : 6.0;
            addFloatText(7930, 198, w7_2TideDir < 0 ? '🌊 退潮洋流 ⬅️ 啟動！' : '🌊 漲潮洋流 ➡️ 啟動！', '#7dd3fc');
            playSfx('swim');
          }
          if (w7_2BreakTimer <= 0) {
            const tidePush = w7_2TideDir * (bossPhase2 ? 68 : 48) * dt;
            for (const p of getAlivePlayers()) {
              if (!p.crouching) {
                p.x = Math.max(BOSS_ARENA_MIN_X + 24, Math.min(BOSS_ARENA_MAX_X - 24, p.x + tidePush));
              }
            }
          }

          // 俊志主任吹出高低錯落的「🫧 大型彈跳水泡陣」（藍泡可踩成空中跳板、紫紅電泡需閃避或從正上方踩爆！）
          w7_2BubbleCd -= dt;
          if (w7_2BubbleCd <= 0 && !(bossRef.stunTimer > 0)) {
            w7_2BubbleCd = bossPhase2 ? 2.25 : 2.95;
            const tgt = getNearestAlivePlayer(bossRef.x);
            const dir = (tgt && tgt.x < bossRef.x) ? -1 : 1;
            bossRef.facing = dir;
            triggerBossAnim(bossRef, 'atkr', 0.48);
            const count = bossPhase2 ? 5 : 3;
            for (let k = 0; k < count; k++) {
              const isElectric = (k === count - 1) || (bossPhase2 && k === 1);
              bossAttacks.push({
                kind: 'bubbleOrb',
                electric: isElectric,
                x: bossRef.x + dir * (28 + k * 14),
                y: Math.max(260, Math.min(GROUND_Y - 58, bossRef.y - 68 - (k % 3) * 62)),
                vx: dir * (135 + k * 28),
                vy: (k % 2 === 0 ? -18 : 18),
                r: isElectric ? 22 : 26,
                phase: k * 1.15,
                life: 6.2
              });
            }
            playSfx('swim');
          }

          // 召喚深海白魷魚支援
          w7_2MinionCd -= dt;
          const active72Minions = enemies.filter((m) => !m.dead && !m.dying && m.summonedBy72).length;
          if (w7_2MinionCd <= 0 && active72Minions < (bossPhase2 ? 2 : 1)) {
            w7_2MinionCd = bossPhase2 ? 6.2 : 8.0;
            const defB = ENEMY_DEFS.blooper;
            enemies.push({
              id: Math.random().toString(36).slice(2),
              typeKey: 'blooper', def: defB,
              x: Math.max(BOSS_ARENA_MIN_X + 90, Math.min(BOSS_ARENA_MAX_X - 80, bossRef.x - 110)),
              y: 340, vx: -115, vy: 0,
              w: defB.w, h: defB.h, hp: 1, maxHp: 1, facing: -1,
              dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
              animTime: 0, baseY: 340, shellState: null, shellSpin: 0,
              blooperTimer: 0.7, blooperDash: 0, summonedBy72: true
            });
            addFloatText(bossRef.x, bossRef.y - bossRef.h - 26, '🦑 深海白魷魚支援！', '#7dd3fc');
          }
        }

      // 第 6 關（2-2）：更新深海氣泡漂浮動畫與地表魔王召喚白魷魚
      if ((currentStage === 6 || currentStage === 26) && inUnderwaterSection) {
        for (let i = waterBubbles.length - 1; i >= 0; i--) {
          const b = waterBubbles[i];
          b.y -= b.vy * dt;
          b.phase += dt * 3;
          if (b.y < 112) {
            if (b.temp) waterBubbles.splice(i, 1);
            else { b.y = GROUND_Y - 12; b.x = Math.random() * VIEW_W; }
          }
        }
      }
      if (currentStage === 6 && !inUnderwaterSection && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        w2_2BossSummonTimer -= dt;
        const active22Minions = enemies.filter((m) => !m.dead && !m.dying && m.summonedBy22).length;
        if (w2_2BossSummonTimer <= 0 && active22Minions < 1) {
          w2_2BossSummonTimer = 7.5;
          const defB = ENEMY_DEFS.blooper;
          enemies.push({
            id: Math.random().toString(36).slice(2),
            typeKey: 'blooper', def: defB,
            x: Math.max(BOSS_ARENA_MIN_X + 90, Math.min(BOSS_ARENA_MAX_X - 80, bossRef.x - 120)),
            y: 350, vx: -110, vy: 0,
            w: defB.w, h: defB.h, hp: 1, maxHp: 1, facing: -1,
            dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
            animTime: 0, baseY: 350, shellState: null, shellSpin: 0,
            blooperTimer: 0.7, blooperDash: 0, summonedBy22: true
          });
          addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '🦑 召喚深海白魷魚！', '#7dd3fc');
        }
      }

      // 第 5 關（2-1）魔鬼教頭最終對決：半血進入「最終審判」並召喚飛天龜助陣
      if (currentStage === 5 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        if (!w2BossFinalPhase && bossRef.hp <= Math.ceil(bossRef.maxHp * 0.5)) {
          w2BossFinalPhase = true;
          shakeTime = 0.45;
          flashAlpha = 0.65;
          playSfx('bossWarn');
          addFloatText(bossRef.x, bossRef.y - bossRef.h - 42, '⚡ 最終對決白熱化！接招吧！', '#fde047');
          showToast('🔥 2-1 魔鬼教頭進入最終對決模式！小心飛天龜與連環攻擊！', 3000);
        }
        w2BossSummonTimer -= dt;
        const active21Minions = enemies.filter((m) => !m.dead && !m.dying && m.summonedBy21).length;
        if (w2BossSummonTimer <= 0 && active21Minions < 1) {
          w2BossSummonTimer = 8.0;
          const defFly = ENEMY_DEFS.small4;
          enemies.push({
            id: Math.random().toString(36).slice(2),
            typeKey: 'small4', def: defFly,
            x: Math.max(BOSS_ARENA_MIN_X + 90, Math.min(BOSS_ARENA_MAX_X - 80, bossRef.x - 140)),
            y: 340, vx: -defFly.speed, vy: 0,
            w: defFly.w, h: defFly.h, hp: 1, maxHp: 1, facing: -1,
            dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
            animTime: 0, baseY: 340, shellState: null, shellSpin: 0, summonedBy21: true
          });
          addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '🪽 召喚巡邏飛天龜！', '#86efac');
        }
      }

      // 第 4 關 & 第 8 關：玩家觸碰熔岩橋右側的「金色斬斷斧頭」斬斷鎖鏈崩橋通關（2-4 需先解鎖 3 道封印！）
      if ((isCastleStage()) && castleAxe && !castleAxe.triggered) {
        const axeHitPlayer = getAlivePlayers().find((p) => {
          const pDims = getPlayerDims(p);
          return Math.abs(p.x - (castleAxe.x + castleAxe.w / 2)) < pDims.w * 0.5 + 24 &&
                 p.y > castleAxe.y && (p.y - pDims.h) < castleAxe.y + castleAxe.h;
        });
        if (axeHitPlayer) {
          if (currentStage === 8 && w2_4AxeLocks > 0) {
            axeHitPlayer.x = castleAxe.x - 34;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('shell');
            addFloatText(castleAxe.x, castleAxe.y - 26, `🔒 還剩 ${w2_4AxeLocks} 道封印！快頂發光金鑰磚！`, '#fb7185');
            showToast(`🔒 斬斧還有 ${w2_4AxeLocks} 道封印鎖鏈！請利用移動浮台頂發光的金鑰磚答題解鎖！`, 2600);
          } else if (currentStage === 12 && w3_4FireWallLocks > 0) {
            axeHitPlayer.x = castleAxe.x - 34;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('fireball');
            addFloatText(castleAxe.x, castleAxe.y - 26, `🔥 烈焰結界剩 ${w3_4FireWallLocks} 層！快頂 ❄️ 冰霜磚滅火！`, '#7dd3fc');
            showToast(`🔥 斬斧被烈焰結界包圍（剩 ${w3_4FireWallLocks} 層）！請踩移動浮台頂發光冰霜磚答題滅火！`, 2600);
          } else if (currentStage === 16 && w4_4IllusionLocks > 0) {
            spawnParticles(castleAxe.x + 20, castleAxe.y + 20, '#a855f7', 24, true);
            axeHitPlayer.x = 7555;
            axeHitPlayer.y = GROUND_Y - 12;
            axeHitPlayer.vx = 0;
            axeHitPlayer.vy = -240;
            flashAlpha = 0.5;
            playSfx('pipe');
            addFloatText(castleAxe.x, castleAxe.y - 26, `🌀 假斧頭幻影！剩 ${w4_4IllusionLocks} 層！快頂翠綠真符文磚！`, '#e879f9');
            showToast(`🌀 這是迷宮假斧頭幻影（剩 ${w4_4IllusionLocks} 層）！你被傳回橋頭了，快跳上石台頂【翠綠真符文磚】答題破幻！`, 3400);
          } else if (currentStage === 20 && w5_4AxeLocks > 0) {
            axeHitPlayer.x = castleAxe.x - 36;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('shell');
            addFloatText(castleAxe.x, castleAxe.y - 26, `⚡ 高壓閘門剩 ${w5_4AxeLocks} 道！快頂發光齒輪磚！`, '#7dd3fc');
            showToast(`⚡ 斬斧被高壓熔岩閘門鎖住（剩 ${w5_4AxeLocks} 道）！請搭移動踏板頂發光齒輪逆轉磚答題解鎖！`, 2800);
          } else if (currentStage === 24 && w6_4AxeLocks > 0) {
            axeHitPlayer.x = castleAxe.x - 36;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('shell');
            addFloatText(castleAxe.x, castleAxe.y - 26, `🔨 熔岩鐵鏈鎖剩 ${w6_4AxeLocks} 道！快頂發光磁力鐵砧磚！`, '#fdba74');
            showToast(`🔨 斬斧被熔岩鐵鏈鎖住（剩 ${w6_4AxeLocks} 道）！請頂吊橋上發光的磁力鐵砧磚答題反彈鐵鎚並熔斷鎖鏈！`, 2800);
          } else if (currentStage === 28 && w7_4AxeLocks > 0) {
            axeHitPlayer.x = castleAxe.x - 36;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('pipe');
            const nextNames = ['1️⃣ 下層藍羅盤', '2️⃣ 中層綠羅盤', '3️⃣ 上層金羅盤'];
            addFloatText(castleAxe.x, castleAxe.y - 26, `🧭 迷宮羅盤鎖剩 ${w7_4AxeLocks} 層！快頂【${nextNames[w7_4CompassStep % 3]}】！`, '#e9d5ff');
            showToast(`🧭 斬斧被迷宮羅盤鎖封印（剩 ${w7_4AxeLocks} 層）！請依【下→中→上】頂發光羅盤磚解鎖！`, 2800);
          } else if (currentStage === 36 && bossRef && !bossRef.dead && !bossRef.dying) {
            axeHitPlayer.x = castleAxe.x - 38;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('bossWarn');
            addFloatText(castleAxe.x, castleAxe.y - 26, '🌋 先擊敗暗黑熔岩教官・俊志主任才能斬斧！', '#fb7185');
            showToast('🌋 黃金斧頭被熔岩封印鎖住！請先用【❄️ 極凍洩洪閘門】冰封擊敗俊志主任！', 2800);
          } else if (currentStage === 32 && w8_4AxeLocks > 0) {
            axeHitPlayer.x = castleAxe.x - 36;
            axeHitPlayer.vx = -220;
            axeHitPlayer.vy = -260;
            playSfx('bossWarn');
            addFloatText(castleAxe.x, castleAxe.y - 26, `🌟 星光結界鎖剩 ${w8_4AxeLocks} 道！快頂發光星光水晶！`, '#fde047');
            showToast(`🌟 金色斧頭被星光結界鎖住（剩 ${w8_4AxeLocks} 道）！請踩移動浮台頂發光的星光水晶召喚「萁」解封！`, 3000);
          } else {
            startCastleAxeEnding(axeHitPlayer);
            return;
          }
        }
      }

      updateEnemies(dt);
      updateBossAttacks(dt);
      updateProjectiles(dt);
      updateParticlesAndTexts(dt);
      updateDynamicHud();

      if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying && bossUltsRemaining > 0) {
        bossFightTimer += dt;
        const isMultiUltStage = (currentStage >= 2);
        const shouldTriggerUlt = isMultiUltStage
          ? (bossRef.hp <= bossUltNextHp)
          : (!bossUltUsed && (bossRef.hp <= 6 || bossFightTimer >= 7.5));
        if (shouldTriggerUlt) {
          if (isMultiUltStage) {
            activeBossUltType = 4 - bossUltsRemaining; // 1, 2, 3
            bossUltsRemaining--;
            const mHp = bossRef ? bossRef.maxHp : 30;
            bossUltNextHp = bossUltsRemaining === 2 ? Math.round(mHp * 0.55) : (bossUltsRemaining === 1 ? Math.round(mHp * 0.25) : -99);
            if (bossUltsRemaining === 0) bossUltUsed = true;
            updateBossHud();
          } else {
            activeBossUltType = 1;
            bossUltsRemaining = 0;
            bossUltUsed = true;
          }
          bossUltQuizState = { active: true, target: 3, streak: 0 };
          bossCutIn.active = true;
          bossCutIn.timer = bossCutIn.duration;
          gameState = 'bossCutin';
          playBossAudio('super', bossRef);
          updateBgmVolume();
          return;
        }
      }

      if (typeof updatePartyPkArena === 'function' && isPkArenaStage()) {
        updatePartyPkArena(dt);
      } else if (typeof updatePartyBossPinata === 'function' && isBossPinataStage()) {
        updatePartyBossPinata(dt);
      } else if (typeof updatePartyRelay === 'function' && isRelayStage()) {
        updatePartyRelay(dt);
      } else if (typeof updatePartyFloorLava === 'function' && isFloorLavaStage()) {
        updatePartyFloorLava(dt);
      } else if (typeof updatePartyCoinRush === 'function' && isCoinRushStage()) {
        updatePartyCoinRush(dt);
      } else if (typeof updatePartyParkour === 'function' && isPartyStage()) {
        updatePartyParkour(dt);
      }
      const flagCheckList = onlineCoop.inMatch ? aliveList.filter((p) => !p.isRemote) : aliveList;
      const flagWinner = (isCastleStage() || (typeof isPartyStage === 'function' && isPartyStage())) ? null : flagCheckList.find((p) => p.x >= FLAG_X - 18);
      if (!bossArenaLocked && flagWinner && !flagAnim.active) {
        startFlagSequence(flagWinner);
      }
    }

    function isBossSheetKey(key) {
      return key === 'bigmonster1' || key === 'bigmonster2';
    }

    function getBossSheet(sheetKey, action) {
      if (!sheetKey || !spriteCache[action]) return null;
      return spriteCache[action][sheetKey] || (sheetKey === 'bigmonster2' ? spriteCache[action].bigmonster1 : null);
    }

    function triggerBossAnim(boss, action, duration) {
      if (!boss || boss.dead || boss.dying) return;
      if (action === 'atkr') {
        boss.atkAnimDur = duration || 0.56;
        boss.atkAnimTimer = boss.atkAnimDur;
      } else if (action === 'super') {
        boss.superAnimDur = duration || 0.85;
        boss.superAnimTimer = boss.superAnimDur;
      }
    }

    function updateEnemies(dt) {
      const aliveList = getAlivePlayers();
      for (const e of enemies) {
        if (e.dead || e.inWarpPipe) continue;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.atkAnimTimer > 0) e.atkAnimTimer = Math.max(0, e.atkAnimTimer - dt);
        if (e.superAnimTimer > 0) e.superAnimTimer = Math.max(0, e.superAnimTimer - dt);
        if (e.landAnimTimer > 0) e.landAnimTimer = Math.max(0, e.landAnimTimer - dt);
        if (e.burstGuardTimer > 0) e.burstGuardTimer = Math.max(0, e.burstGuardTimer - dt);
        if (e.flashStepCd > 0) e.flashStepCd = Math.max(0, e.flashStepCd - dt);
        if (e.flashRecoverTimer > 0) e.flashRecoverTimer = Math.max(0, e.flashRecoverTimer - dt);
        if (e.rangedReflectTimer > 0) e.rangedReflectTimer = Math.max(0, e.rangedReflectTimer - dt);
        if (e.counterStanceTimer > 0) e.counterStanceTimer = Math.max(0, e.counterStanceTimer - dt);

        if (e.dying) {
          if (e.koTimer > 0) {
            e.koTimer -= dt;
            if (e.koTimer <= 0) e.dead = true;
          } else if (e.squashTimer > 0) {
            e.squashTimer -= dt;
            if (e.squashTimer <= 0) e.dead = true;
          } else {
            e.dead = true;
          }
          continue;
        }

        if (e.shellState === 'carried') {
          const carrier = e.shellCarrier;
          if (!carrier || carrier.koPlaying || carrier.inBubble) {
            e.shellState = 'idle';
            e.shellCarrier = null;
          } else {
            const cDims = getPlayerDims(carrier);
            e.x = carrier.x + carrier.facing * (cDims.w * 0.55 + 14);
            e.y = carrier.y - cDims.h * 0.25;
          }
          continue;
        }

        const _preCharmX = e.x;
        if (e.stunTimer > 0) {
          e.stunTimer = Math.max(0, e.stunTimer - dt);
          e.vx = 0;
          if (!isOverPit(e.x) && e.y < GROUND_Y && e.def.kind !== 'paratroopa') {
            e.vy += GRAVITY * dt;
            e.y = Math.min(GROUND_Y, e.y + e.vy * dt);
          }
          // 震暈中仍可被玩家踩踏或攻擊，跳過主動移動與攻擊
        } else {
        e.animTime += dt * 7;

        if (e.def.kind === 'blooper') {
          const targetP = getNearestAlivePlayer(e.x);
          e.blooperTimer = (e.blooperTimer ?? 0.8) - dt;
          if (e.blooperDash > 0) e.blooperDash = Math.max(0, e.blooperDash - dt);
          if (e.blooperTimer <= 0 && targetP && Math.abs(targetP.x - e.x) < 760) {
            const dir = targetP.x < e.x ? -1 : 1;
            e.vx = dir * 155;
            e.vy = (targetP.y - 45 < e.y) ? -175 : -95;
            e.blooperTimer = 1.1 + Math.random() * 0.45;
            e.blooperDash = 0.36;
            e.facing = dir;
            if (inUnderwaterSection && waterBubbles.length < 48) {
              waterBubbles.push({
                x: e.x - camX + (Math.random() - 0.5) * 16,
                y: e.y - 8,
                r: 3 + Math.random() * 3,
                vy: 42 + Math.random() * 24,
                phase: Math.random() * Math.PI * 2,
                temp: true
              });
            }
          } else {
            e.vx *= Math.pow(0.28, dt);
            e.vy = Math.min(82, e.vy + 210 * dt);
          }
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.y < 168) { e.y = 168; e.vy = 20; }
          if (e.y > GROUND_Y - 12) { e.y = GROUND_Y - 12; e.vy = -40; }
        } else if (e.def.kind === 'hammerBro') {
          const prevHY = e.y;
          e.vy += GRAVITY * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          // 強制套用巡邏區間折返（避免多隻鐵鎚兄弟全部往左走擠成一團！）
          if (e.patrolMinX !== undefined && e.x < e.patrolMinX) {
            e.x = e.patrolMinX;
            e.vx = Math.abs(e.vx || 65);
          }
          if (e.patrolMaxX !== undefined && e.x > e.patrolMaxX) {
            e.x = e.patrolMaxX;
            e.vx = -Math.abs(e.vx || 65);
          }
          let onP = false;
          if (e.vy >= 0) {
            for (const plat of platforms) {
              if (e.x + e.w * 0.35 > plat.x && e.x - e.w * 0.35 < plat.x + plat.w && prevHY <= plat.y + 18 && e.y >= plat.y) {
                e.y = plat.y; e.vy = 0; onP = true;
                if (e.x < plat.x + 26) { e.x = plat.x + 26; e.vx = Math.abs(e.vx); }
                if (e.x > plat.x + plat.w - 26) { e.x = plat.x + plat.w - 26; e.vx = -Math.abs(e.vx); }
                break;
              }
            }
            // 支援鐵鎚兄弟穩穩站在雙層紅磚（blocks）上方巡邏，讓玩家能從下方頂磚震飛！
            if (!onP) {
              for (const blk of blocks) {
                if (blk.broken || (blk.hidden && !blk.revealed)) continue;
                if (e.x + e.w * 0.35 > blk.x && e.x - e.w * 0.35 < blk.x + blk.w && prevHY <= blk.y + 18 && e.y >= blk.y) {
                  e.y = blk.y; e.vy = 0; onP = true;
                  break;
                }
              }
            }
          }
          if (!onP && !isOverPit(e.x) && e.y >= GROUND_Y) { e.y = GROUND_Y; e.vy = 0; }
          const targetP = getNearestAlivePlayer(e.x);
          if (targetP) e.facing = targetP.x < e.x ? -1 : 1;
          e.hopCd = (e.hopCd ?? 2.2) - dt;
          if (e.hopCd <= 0 && e.vy === 0) {
            e.vy = -520;
            e.hopCd = 2.4 + Math.random() * 1.4;
          }
          if (e.throwAnimTimer > 0) e.throwAnimTimer = Math.max(0, e.throwAnimTimer - dt);
          e.hammerCd = (e.hammerCd ?? 1.6) - dt;
          e.windUpActive = (e.hammerCd > 0 && e.hammerCd <= 0.36 && !!targetP && Math.abs(targetP.x - e.x) < 620);
          if (e.hammerCd <= 0 && targetP && Math.abs(targetP.x - e.x) < 620) {
            e.hammerCd = 1.85 + Math.random() * 0.7;
            e.throwAnimTimer = 0.30;
            e.windUpActive = false;
            bossAttacks.push({
              kind: 'hammer',
              x: e.x + e.facing * 18,
              y: e.y - e.h * 0.78,
              vx: e.facing * (195 + Math.random() * 75),
              vy: -560,
              r: 15, rot: 0, life: 3.0
            });
            playSfx('fireball');
          }
        } else if (e.def.kind === 'shadowClone') {
          const targetP = getNearestAlivePlayer(e.x);
          if (targetP) e.facing = targetP.x < e.x ? -1 : 1;
          e.hammerCd = (e.hammerCd ?? 2.0) - dt;
          if (e.hammerCd <= 0 && targetP && bossArenaLocked) {
            e.hammerCd = 2.5 + Math.random() * 0.8;
            bossAttacks.push({
              kind: 'hammer',
              x: e.x + e.facing * 24,
              y: e.y - e.h * 0.65,
              vx: e.facing * (210 + Math.random() * 80),
              vy: -520,
              r: 16, rot: 0, life: 2.8
            });
            playSfx('fireball');
          }
        } else if (e.def.kind === 'lakitu') {
          if (e.throwAnim > 0) e.throwAnim = Math.max(0, e.throwAnim - dt);
          const lead = getNearestAlivePlayer(e.x);
          if (lead && lead.x < 7120 && !bossArenaLocked) {
            const targetX = lead.x + 120;
            const diffX = targetX - e.x;
            e.vx += (Math.max(-240, Math.min(240, diffX * 1.4)) - e.vx) * Math.min(1, dt * 3.5);
            e.x += e.vx * dt;
            e.y = 168 + Math.sin(e.animTime * 0.45) * 18;
            e.facing = lead.x >= e.x ? 1 : -1;
            e.dropTimer = (e.dropTimer ?? 2.4) - dt;
            const nearbySpinies = enemies.filter((m) => !m.dead && (m.def.kind === 'spiny' || m.def.kind === 'spinyEgg') && Math.abs(m.x - lead.x) < 620).length;
            if (e.dropTimer <= 0 && nearbySpinies < 4 && Math.abs(e.x - lead.x) < 420) {
              e.dropTimer = 2.75;
              e.throwAnim = 0.48;
              spawnSpinyEgg41(e.x, e.y + 8, (lead.x - e.x) * 0.35, -190);
              playSfx('fireball');
            }
          } else {
            e.x -= 220 * dt;
            if (e.x < camX - 240) e.dead = true;
          }
        } else if (e.def.kind === 'spinyEgg') {
          const prevEY = e.y;
          e.vy += GRAVITY * 0.85 * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          let landed = false;
          if (e.vy >= 0) {
            for (const plat of platforms) {
              if (e.x > plat.x && e.x < plat.x + plat.w && prevEY <= plat.y + 18 && e.y >= plat.y) {
                e.y = plat.y; landed = true; break;
              }
            }
            if (!landed && !isOverPit(e.x) && e.y >= GROUND_Y) {
              e.y = GROUND_Y; landed = true;
            }
          }
          if (landed) {
            const lead = getNearestAlivePlayer(e.x);
            const spDef = ENEMY_DEFS.spiny;
            e.typeKey = 'spiny';
            e.def = spDef;
            e.w = spDef.w;
            e.h = spDef.h;
            e.vy = 0;
            e.vx = (lead && lead.x >= e.x ? 1 : -1) * spDef.speed;
            e.facing = e.vx >= 0 ? 1 : -1;
            spawnParticles(e.x, e.y - 16, '#ef4444', 6);
          }
          if (e.y > VIEW_H + 60) { e.dead = true; continue; }
        } else if (e.def.kind === 'cheepFly') {
          const gMult = e.fishVariant === 'green' ? 0.58 : (e.goldenFish ? 0.62 : 0.68);
          e.vy += GRAVITY * gMult * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          e.facing = e.vx >= 0 ? 1 : -1;
          if (e.vy > 0 && e.y > VIEW_H + 90) {
            e.dead = true;
            continue;
          }
        } else if (e.def.kind === 'cheep') {
          e.x += e.vx * dt;
          const amp = e.typeKey === 'cheepGold' ? 46 : (e.typeKey === 'cheepGray' ? 38 : 32);
          e.y = e.baseY + Math.sin(e.animTime * 0.48) * amp;
          e.facing = e.vx >= 0 ? 1 : -1;
          if (e.x < 120) e.vx = Math.abs(e.vx);
          if (e.x > 6980) e.vx = -Math.abs(e.vx);
        } else if (e.def.kind === 'paratroopa') {
          if (e.verticalFloat) {
            // World 1-3 經典紅飛天龜：在樹幹深淵間原地上下大振幅浮動
            e.y = e.baseY + Math.sin(e.animTime * 0.42) * 96;
            e.facing = -1;
          } else {
            e.x += e.vx * dt;
            e.y = e.baseY + Math.sin(e.animTime * 0.55) * 44;
            if (Math.abs(e.x - (e.patrolOrigin ?? (e.patrolOrigin = e.x))) > 180) {
              e.vx = -e.vx;
            }
            e.facing = e.vx >= 0 ? 1 : -1;
          }
        } else {
          if (e.isPinata) {
            // Stage 105 巨無霸大魔王由 updatePartyBossPinata 專責控制落地與移動，避免重複套重力或踩上空中浮台
            e.y = Math.min(GROUND_Y, e.y);
            continue;
          }
          const prevEY = e.y;
          e.vy += GRAVITY * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;

          let onPlatform = false;
          if (e.vy >= 0) {
            for (const plat of platforms) {
              if (e.x + e.w * 0.35 > plat.x && e.x - e.w * 0.35 < plat.x + plat.w && prevEY <= plat.y + 16 && e.y >= plat.y) {
                e.y = plat.y;
                e.vy = 0;
                onPlatform = true;
                // 僅讓一般巡邏敵人在樹台邊緣自動折返；滑行中的烏龜殼不折返，直接飛出樹台掉落！
                if (!e.shellState) {
                  if (e.x - e.w * 0.35 <= plat.x + 4) { e.x = plat.x + e.w * 0.35 + 4; e.vx = Math.abs(e.vx); }
                  else if (e.x + e.w * 0.35 >= plat.x + plat.w - 4) { e.x = plat.x + plat.w - e.w * 0.35 - 4; e.vx = -Math.abs(e.vx); }
                }
                break;
              }
            }
          }
          let onFloor = false;
          if (!isOverPit(e.x) && prevEY <= GROUND_Y + 14 && e.y >= GROUND_Y) {
            onFloor = true;
            if ((e.def.tier === 'boss' || e.def.tier === 'mid') && prevEY < GROUND_Y - 8) {
              e.landAnimTimer = 0.16;
            }
            e.y = GROUND_Y;
            e.vy = 0;
            // 紅殼烏龜（small5）專屬智慧巡邏：遇到深淵邊緣自動回頭不摔下去！
            if (e.def.smartTurn && !e.shellState && isOverPit(e.x + Math.sign(e.vx || -1) * 28)) {
              e.vx = -e.vx;
              e.facing = e.vx >= 0 ? 1 : -1;
            }
          }
          e.onGround = onPlatform || onFloor;
          if (e.pounceAir && e.onGround) {
            e.pounceAir = false;
            e.landAnimTimer = 0.2;
            e.vx = (e.facing || -1) * e.def.speed;
            spawnParticles(e.x, e.y - 4, '#fb923c', 10, true);
            shockwaves.push({ x: e.x, y: e.y - 4, r: 8, maxR: 86, alpha: 0.72, color: '#fb923c' });
            if (getDifficultyConfig().enableMidCounter && bossAttacks.length < 44) {
              for (const wDir of [-1, 1]) {
                bossAttacks.push({
                  kind: 'lowWave', fromMid: true, attackerName: e.def.name,
                  x: e.x + wDir * 28, y: e.y - 18, vx: wDir * 310, vy: 0, r: 16, life: 1.15
                });
              }
            }
            playSfx('stomp');
          }
          if (e.y > GROUND_Y + 110 || e.y > VIEW_H + 40) {
            if (e.def.tier === 'boss' && !castleEnding.active) {
              e.x = Math.max(BOSS_ARENA_MIN_X + 80, Math.min(BOSS_ARENA_MAX_X - 60, e.x));
              e.y = GROUND_Y;
              e.vy = 0;
              continue;
            }
            players.forEach((p) => { if (p.carryingShell === e) p.carryingShell = null; });
            e.dead = true;
            continue;
          }

          for (const pipe of pipes) {
            const pTopE = (pipe.baseY !== undefined ? pipe.baseY : GROUND_Y) - pipe.h;
            if (e.y > pTopE + 8 && e.y - e.h < (pipe.baseY !== undefined ? pipe.baseY : GROUND_Y) && e.x + e.w / 2 > pipe.x && e.x - e.w / 2 < pipe.x + pipe.w) {
              e.vx = -e.vx;
              e.x += e.vx > 0 ? 6 : -6;
            }
          }

          if (e.def.tier === 'boss' && ((e.hoverBoss && e.shielded) || (e.cloudRider && e.cloudShield) || (e.airAce && e.windBarrier))) {
            const minBX = BOSS_ARENA_MIN_X + 110;
            const maxBX = BOSS_ARENA_MAX_X - 110;
            e.x += e.vx * dt;
            if (e.x < minBX) { e.x = minBX; e.vx = Math.abs(e.vx || 145); }
            if (e.x > maxBX) { e.x = maxBX; e.vx = -Math.abs(e.vx || 145); }
            const hoverTargetY = 315 + Math.sin(e.animTime * 0.42) * 38;
            e.y += (hoverTargetY - e.y) * Math.min(1, dt * 6.5);
            e.vy = 0;
            e.facing = e.vx >= 0 ? 1 : -1;
          } else if (e.isContraWallBoss) {
          // 🏰 10-1 要塞防禦牆核心由 contraState.wallBoss 專屬 AI 控制，略過一般魔王移動與反擊
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        } else if (e.def.tier === 'boss' && !e.isPinata) {
            const targetP = getNearestAlivePlayer(e.x);
            const minBossX = bossArenaLocked ? (currentStage === 17 ? (BOSS_ARENA_MIN_X + 145) : (BOSS_ARENA_MIN_X + 60)) : BOSS_ARENA_X;
            const maxBossX = currentStage === 17 ? (BOSS_ARENA_MAX_X - 145) : (BOSS_ARENA_MAX_X - 40);
            if (e.dodgeCooldown > 0) e.dodgeCooldown = Math.max(0, e.dodgeCooldown - dt);
            e.attackCooldown -= dt;

            if (targetP && e.dodgeCooldown <= 0 && e.y >= GROUND_Y - 4) {
              const incomingProj = projectiles.some((pr) =>
                Math.abs(pr.x - e.x) < 230 &&
                ((pr.vx > 0 && pr.x < e.x) || (pr.vx < 0 && pr.x > e.x)) &&
                Math.abs(pr.y - (e.y - e.h * 0.5)) < 90
              );
              const incomingShell = enemies.some((sh) =>
                sh.shellState === 'sliding' &&
                Math.abs(sh.x - e.x) < 240 &&
                ((sh.vx > 0 && sh.x < e.x) || (sh.vx < 0 && sh.x > e.x))
              );
              const playerStompingAbove = aliveList.some((p) =>
                p.vy > 120 && Math.abs(p.x - e.x) < 115 && p.y < e.y - e.h * 0.65 && p.y > e.y - e.h - 210
              );

              if (incomingProj || incomingShell || playerStompingAbove) {
                e.vy = -640;
                e.dodgeCooldown = 1.25;
                e.vx = (targetP.x < e.x ? 1 : -1) * 240;
                addFloatText(e.x, e.y - e.h - 28, incomingProj || incomingShell ? '💨 閃過！' : '💨 側身閃躲！', '#fde047');
              }
            }

            if (e.x < minBossX) { e.x = minBossX; e.vx = Math.abs(e.vx); }
            if (e.x > maxBossX) { e.x = maxBossX; e.vx = -Math.abs(e.vx); }
            const bRpg = ensureEnemyRpgStats(e);
            const bSpdMult = (bRpg.speedMult || 1) * (bossPhase2 ? 1.28 : 1);
            const bCdMult = (1 / Math.max(1, bRpg.speedMult || 1)) * (bossPhase2 ? 0.72 : 1);
            const maxBossSpd = Math.round(205 * bSpdMult);
            if (targetP && Math.abs(targetP.x - e.x) < 650 && e.dodgeCooldown <= 0.4) {
              const dir = targetP.x < e.x ? -1 : 1;
              e.vx += dir * Math.round(270 * bSpdMult) * dt;
              e.vx = Math.max(-maxBossSpd, Math.min(maxBossSpd, e.vx));
            }

            if (bossPhase2 && !e.dying && Math.random() < (IS_MOBILE_BROWSER ? 0.16 : 0.32) && particles.length < 220) {
              particles.push({
                x: e.x + (Math.random() - 0.5) * e.w * 0.9,
                y: e.y - Math.random() * e.h * 0.85,
                vx: (Math.random() - 0.5) * 60,
                vy: -70 - Math.random() * 80,
                size: 5 + Math.random() * 4,
                color: Math.random() < 0.65 ? '#ef4444' : '#facc15',
                life: 0.38, maxLife: 0.38
              });
            }

            e.bossJumpTimer -= dt;
            if (e.bossJumpTimer <= 0 && e.y >= GROUND_Y - 2) {
              e.vy = bossPhase2 ? -625 : -575;
              e.bossJumpTimer = (1.85 + Math.random() * 0.9) * bCdMult;
            }

            // 二階段定時召喚 1 隻作業小怪（場上最多同時 1 隻召喚怪）
            if (bossArenaLocked && bossPhase2) {
              bossSummonCd -= dt;
              let activeMinions = 0;
              for (let mi = 0; mi < enemies.length; mi++) {
                const mm = enemies[mi];
                if (!mm.dead && !mm.dying && mm.summonedByBoss) activeMinions++;
              }
              if (bossSummonCd <= 0 && activeMinions < 1) {
                bossSummonCd = 7.5;
                const defM = ENEMY_DEFS.monster1;
                enemies.push({
                  id: Math.random().toString(36).slice(2),
                  typeKey: 'monster1', def: defM,
                  x: Math.max(BOSS_ARENA_MIN_X + 60, Math.min(BOSS_ARENA_MAX_X - 60, e.x + e.facing * 68)),
                  y: GROUND_Y - 20, vx: (e.facing || -1) * defM.speed, vy: -240,
                  w: defM.w, h: defM.h, hp: 1, maxHp: 1, facing: e.facing || -1,
                  dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
                  animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0, summonedByBoss: true
                });
                addFloatText(e.x, e.y - e.h - 32, '📚 召喚作業小怪！', '#c084fc');
              }
            }

            // 高低段斬擊預告（🔵 藍光高斬＝蹲下閃避 ／ 🔴 紅光低波＝起跳閃避）
            if (e.highLowWindup > 0) {
              e.highLowWindup -= dt;
              e.vx *= Math.pow(0.05, dt);
              if (e.highLowWindup <= 0 && targetP) {
                const aimDir = targetP.x < e.x ? -1 : 1;
                e.facing = aimDir;
                const spdHL = bossPhase2 ? 500 : 430;
                if (e.highLowType === 'high') {
                  bossAttacks.push({
                    kind: 'highSlash', attackerName: e.def.name,
                    x: e.x + aimDir * 54, y: GROUND_Y - 76,
                    vx: aimDir * spdHL, vy: 0, r: 18, life: 2.2
                  });
                  addFloatText(e.x, e.y - e.h - 26, '🔵 藍光高斬！快蹲下！', '#38bdf8');
                } else {
                  bossAttacks.push({
                    kind: 'lowWave', attackerName: e.def.name,
                    x: e.x + aimDir * 54, y: GROUND_Y - 22,
                    vx: aimDir * spdHL, vy: 0, r: 20, life: 2.2
                  });
                  addFloatText(e.x, e.y - e.h - 26, '🔴 紅光低波！快起跳！', '#fb7185');
                }
                triggerBossAnim(e, 'atkr', 0.52);
                playSfx('fireball');
              }
            }

            if (bossArenaLocked && targetP && e.attackCooldown <= 0 && !(e.highLowWindup > 0) && !(e.flashRecoverTimer > 0)) {
              const dCfgB = getDifficultyConfig();
              const aimDir = targetP.x < e.x ? -1 : 1;
              e.facing = aimDir;
              const isCounter = !!e.counterPending;
              e.counterPending = false;
              e.attackCooldown = (isCounter ? 1.35 : (1.95 + Math.random() * 0.65)) * bCdMult;

              if (dCfgB.enableHighLow && !isCounter && e.y >= GROUND_Y - 12 && Math.random() < (dCfgB.mode === 'demon' ? 0.44 : 0.34)) {
                e.highLowType = Math.random() < 0.52 ? 'high' : 'low';
                e.highLowWindup = dCfgB.mode === 'demon' ? 0.46 : 0.56;
                addFloatText(e.x, e.y - e.h - 32, e.highLowType === 'high' ? '🔵 蓄力高斬（準備蹲下！）' : '🔴 蓄力低波（準備起跳！）', e.highLowType === 'high' ? '#7dd3fc' : '#fda4af');
                playSfx('bossWarn');
              } else {
              triggerBossAnim(e, isCounter ? 'super' : 'atkr', isCounter ? 0.75 : 0.56);

              if (!isCounter && Math.abs(targetP.x - e.x) < 230 && e.y >= GROUND_Y - 6) {
                shockwaves.push({ x: e.x + aimDir * 36, y: GROUND_Y - 26, r: 16, maxR: 220, alpha: 0.95, color: '#f87171' });
                bossAttacks.push({ kind: 'wave', x: e.x + aimDir * 44, y: GROUND_Y - 24, vx: aimDir * (bossPhase2 ? 380 : 330), vy: 0, r: 22, life: 1.35 });
                addFloatText(e.x, e.y - e.h - 24, '📿 錫杖震波！', '#fca5a5');
              } else if (currentStage === 9 && Math.random() < 0.55) {
                // 第 9 關（3-1）鐵鎚魔鬼教頭專屬：高拋旋轉大鐵鎚！
                bossAttacks.push({ kind: 'hammer', x: e.x + aimDir * 36, y: e.y - e.h * 0.7, vx: aimDir * (230 + Math.random() * 90), vy: -580, r: 17, rot: 0, life: 3.0 });
                if (bossPhase2) {
                  bossAttacks.push({ kind: 'hammer', x: e.x + aimDir * 36, y: e.y - e.h * 0.72, vx: aimDir * 340, vy: -640, r: 17, rot: 0, life: 3.0 });
                }
                addFloatText(e.x, e.y - e.h - 28, bossPhase2 ? '🔨 暴走雙連鐵鎚！' : '🔨 星夜旋轉鐵鎚！', '#e879f9');
              } else if ((isCastleStage()) && Math.random() < 0.52) {
                // 第 4 關終極熔岩魔鬼教頭專屬招式：熔岩烈焰吐息！
                bossAttacks.push({ kind: 'castleFire', x: e.x + aimDir * 56, y: e.y - e.h * 0.42, vx: aimDir * (bossPhase2 ? 430 : 360), vy: 0, r: 17, life: 2.8 });
                if (bossPhase2) {
                  bossAttacks.push({ kind: 'castleFire', x: e.x + aimDir * 56, y: e.y - e.h * 0.25, vx: aimDir * 390, vy: 0, r: 17, life: 2.8 });
                }
                addFloatText(e.x, e.y - e.h - 28, bossPhase2 ? '🔥 暴走雙重熔岩火球！' : '🔥 熔岩烈焰火球！', '#fb923c');
              } else if (currentStage >= 2 && Math.random() < 0.35) {
                // 巨大魔鬼教頭專屬招式：金色錫杖迴旋鏢（飛出後會折返）
                bossAttacks.push({ kind: 'boomerang', x: e.x + aimDir * 48, y: e.y - e.h * 0.52, vx: aimDir * 440, ax: -aimDir * 420, vy: 0, r: 18, life: 2.4 });
                addFloatText(e.x, e.y - e.h - 28, '🪃 金色錫杖迴旋鏢！', '#facc15');
              } else {
                bossAttacks.push({ kind: 'chalk', x: e.x + aimDir * 36, y: e.y - e.h * 0.65, vx: aimDir * 365, vy: -210, r: 14, life: 2.6 });
                if (bossPhase2) {
                  bossAttacks.push({ kind: 'chalk', x: e.x + aimDir * 36, y: e.y - e.h * 0.72, vx: aimDir * 435, vy: -310, r: 14, life: 2.6 });
                  if (currentStage >= 2) {
                    bossAttacks.push({ kind: 'chalk', x: e.x + aimDir * 36, y: e.y - e.h * 0.58, vx: aimDir * 305, vy: -140, r: 14, life: 2.6 });
                  }
                  addFloatText(e.x, e.y - e.h - 24, currentStage >= 2 ? '✏️ 暴走三連粉筆！' : '✏️ 暴走二連粉筆！', '#f87171');
                } else {
                  addFloatText(e.x, e.y - e.h - 24, isCounter ? '⚡ 惱羞反擊！' : '✏️ 粉筆攻擊！', '#fde047');
                }
              }
              playSfx('fireball');
              }
            }
          } else if (!e.shellState) {
            // 站在樹台／浮空平台上時，不觸發下方深淵的 isOverPit 折返判定，避免敵人原地來回抽搐不動
            if (!onPlatform && isOverPit(e.x + (e.vx > 0 ? 28 : -28))) e.vx = -e.vx;
          }

          if (e.shellState === 'sliding') {
            e.shellSpin += dt * 16;
            for (const other of enemies) {
              if (other === e || other.dead || other.dying || other.shellState === 'carried') continue;
              if (Math.abs(other.x - e.x) < (other.w + e.w) * 0.5 && Math.abs(other.y - e.y) < 50) {
                if (other.ironArmor && other.def.tier === 'boss') {
                  other.stunTimer = 2.6;
                  w3_2Charging = 0;
                  w3_2ChargeWindup = 0;
                  shakeTime = 0.35;
                  shockwaves.push({ x: other.x, y: other.y - other.h * 0.4, r: 20, maxR: 260, alpha: 0.95, color: '#4ade80' });
                  damageEnemy(other, 5, '🎳 龜殼保齡球破甲 -5 ＋ 暈眩！', e.shellOwner);
                } else {
                  const isRedShell = (e.typeKey === 'small5');
                  const isBuzzyShell = !!e.def.buzzy;
                  if (other.fireproofArmor && other.def.tier === 'boss' && isBuzzyShell) {
                    w4_2ArmorBreakTimer = Math.max(w4_2ArmorBreakTimer, 3.2);
                    other.stunTimer = Math.max(other.stunTimer || 0, 1.8);
                  }
                  const shellDmg = other.def.tier === 'boss' ? ((isRedShell || isBuzzyShell) ? 4 : 2) : 3;
                  damageEnemy(other, shellDmg, isRedShell ? '🔴 紅龜殼暴擊！' : '🐢 龜殼重擊！', e.shellOwner);
                }
                if (other.def.tier === 'boss') { e.dead = true; break; }
              }
            }
            for (const blk of blocks) {
              if (!blk.broken && blk.type === 'brick' && Math.abs(e.x - (blk.x + blk.w / 2)) < 36 && Math.abs((e.y - 18) - (blk.y + blk.h / 2)) < 36) {
                blk.broken = true;
                playSfx('brick');
                spawnParticles(blk.x + blk.w / 2, blk.y + blk.h / 2, '#b45309', 10, true);
              }
            }
            const refX = aliveList.length ? aliveList[0].x : camX;
            if (Math.abs(e.x - refX) > 1300) e.dead = true;
          }
          // 小怪平衡升級：紅光蓄力突進衝撞（第3關起標準／全關魔鬼）＋ 魔鬼模式遠程拋石騷擾
          if (e.def.tier === 'small' && !e.shellState && !e.dying && !e.dead && (e.typeKey === 'small1' || e.typeKey === 'monster1') && e.onGround) {
            const dCfgS = getDifficultyConfig();
            const nearCamS = (e.x > camX - 80 && e.x < camX + VIEW_W + 80);
            if (nearCamS && dCfgS.enableSmallDash && (dCfgS.mode === 'demon' || currentStage >= 3)) {
              if (e.smallDashCd > 0) e.smallDashCd -= dt;
              if (e.smallLobCd > 0) e.smallLobCd -= dt;
              const tpS = getNearestAlivePlayer(e.x);
              if (e.smallDashWindup > 0) {
                e.smallDashWindup -= dt;
                e.vx = 0;
                if (e.smallDashWindup <= 0) {
                  e.smallDashTimer = 0.62;
                  e.vx = (e.facing || -1) * Math.round(e.def.speed * (dCfgS.mode === 'demon' ? 2.45 : 2.15));
                  spawnParticles(e.x, e.y - 10, '#ef4444', 8, true);
                }
              } else if (e.smallDashTimer > 0) {
                e.smallDashTimer -= dt;
                if (e.smallDashTimer <= 0) {
                  e.vx = (e.facing || -1) * e.def.speed;
                  e.smallDashCd = dCfgS.mode === 'demon' ? 2.4 : 3.2;
                }
              } else if (tpS && (e.smallDashCd || 0) <= 0 && Math.abs(tpS.x - e.x) < 250 && Math.abs(tpS.y - e.y) < 75) {
                e.facing = tpS.x >= e.x ? 1 : -1;
                e.smallDashWindup = 0.42;
                e.vx = 0;
              } else if (dCfgS.enableSmallLob && e.typeKey === 'monster1' && tpS && (e.smallLobCd || 0) <= 0 && Math.abs(tpS.x - e.x) > 190 && Math.abs(tpS.x - e.x) < 420) {
                e.smallLobCd = 3.2 + Math.random() * 1.2;
                e.facing = tpS.x >= e.x ? 1 : -1;
                if (bossAttacks.length < 44) {
                  bossAttacks.push({
                    kind: 'smallRock', reflectable: true, fromMid: true, attackerName: e.def.name,
                    x: e.x + e.facing * 16, y: e.y - e.h * 0.72,
                    vx: e.facing * 240, vy: -460, r: 11, life: 2.6, rot: 0
                  });
                }
              }
            }
          }

          // 3 隻中怪（monster2/3/4）專屬跳躍與對空防空 AI（畫面外休眠節省效能）
          if (e.def.tier === 'mid' && e.def.kind === 'normal' && !e.dying && !e.dead && !(e.stunTimer > 0)) {
            const nearCam = (e.x > camX - 140 && e.x < camX + VIEW_W + 140);
            if (nearCam) {
              if (e.midJumpCd === undefined) e.midJumpCd = 1.6 + Math.random() * 1.4;
              if (e.midAirCd === undefined) e.midAirCd = 1.2 + Math.random() * 0.8;
              if (e.midJumpCd > 0) e.midJumpCd -= dt;
              if (e.midAirCd > 0) e.midAirCd -= dt;
              if (e.midOrbCd === undefined) e.midOrbCd = 2.6 + Math.random() * 1.5;
              if (e.midOrbCd > 0) e.midOrbCd -= dt;

              // 中怪可彈反紫色追蹤能量球（近戰揮擊可彈反回去暈眩破防！）
              const dCfgM = getDifficultyConfig();
              if (dCfgM.enableMidOrb && (e.typeKey === 'monster3' || e.typeKey === 'monster4') && e.midOrbCd <= 0 && !(e.midChargeTimer > 0) && !(e.counterStanceTimer > 0)) {
                const tpM = getNearestAlivePlayer(e.x);
                if (tpM && Math.abs(tpM.x - e.x) > 130 && Math.abs(tpM.x - e.x) < 480 && bossAttacks.length < 44) {
                  e.midOrbCd = dCfgM.mode === 'demon' ? 3.2 : 4.4;
                  e.facing = tpM.x >= e.x ? 1 : -1;
                  const sxO = e.x + e.facing * 24;
                  const syO = e.y - e.h * 0.56;
                  const angO = Math.atan2((tpM.y - 46) - syO, tpM.x - sxO);
                  bossAttacks.push({
                    kind: 'reflectOrb', reflectable: true, fromMid: true, attackerName: e.def.name,
                    x: sxO, y: syO, vx: Math.cos(angO) * 240, vy: Math.sin(angO) * 240,
                    r: 15, life: 3.4
                  });
                  playSfx('fireball');
                  addFloatText(e.x, e.y - e.h - 22, '🔮 追蹤作業球（近戰可彈反！）', '#e879f9');
                }
              }

              const targetP = getNearestAlivePlayer(e.x);
              const tDims = targetP ? getPlayerDims(targetP) : { w: 48, h: 80 };
              const dxP = targetP ? (targetP.x - e.x) : 9999;
              const absDx = Math.abs(dxP);
              const pAirHeight = targetP ? (e.y - targetP.y) : 0;

              // (A) 蓄力前搖（0.45s 明顯預告：頭頂 ! ＋ 壓扁蓄力／瞄準線）
              if (e.midChargeTimer > 0) {
                e.midChargeTimer -= dt;
                e.vx = 0;
                if (targetP) {
                  e.facing = targetP.x >= e.x ? 1 : -1;
                  if (e.midChargeTimer > 0.16) {
                    e.midTargetX = targetP.x;
                    e.midTargetY = targetP.y - tDims.h * 0.52;
                  }
                }
                if (e.midChargeTimer <= 0) {
                  const tx = e.midTargetX ?? (e.x + e.facing * 180);
                  const ty = e.midTargetY ?? (e.y - 160);
                  if (e.typeKey === 'monster4') {
                    // 圖1 裝甲戰士：鎖定斜向上發射防空電漿光彈
                    const sx0 = e.x + e.facing * 16;
                    const sy0 = e.y - e.h * 0.62;
                    const ang = Math.atan2(ty - sy0, tx - sx0);
                    if (bossAttacks.length < 40) {
                      bossAttacks.push({
                        kind: 'midPlasma', fromMid: true, attackerName: e.def.name,
                        x: sx0, y: sy0,
                        vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430,
                        r: 11, life: 2.6
                      });
                    }
                    playSfx('fireball');
                    spawnParticles(sx0, sy0, '#38bdf8', 10, true);
                    e.vx = e.facing * e.def.speed;
                    e.midAirCd = 2.75;
                  } else if (e.typeKey === 'monster2') {
                    // 圖2 藍白運動服（搗蛋鬼）：爆發彈跳空中飛撲攔截！
                    e.vy = -740;
                    e.vx = Math.max(-245, Math.min(245, (tx - e.x) * 1.12));
                    e.onGround = false;
                    e.pounceAir = true;
                    playSfx('jump');
                    spawnParticles(e.x, e.y - 6, '#fb923c', 12, true);
                    addFloatText(e.x, e.y - e.h - 24, '💥 飛撲攔截！', '#fb923c');
                    e.midAirCd = 2.9;
                  } else if (e.typeKey === 'monster3') {
                    // 圖3 紅白運動服（懶惰鬼）：高拋能量球封空（竹蜻蜓可彈飛！）
                    const count = currentStage >= 9 ? 2 : 1;
                    const baseVx = Math.max(-250, Math.min(250, (tx - e.x) * 0.92));
                    for (let k = 0; k < count; k++) {
                      if (bossAttacks.length >= 40) break;
                      const spread = count === 2 ? (k === 0 ? -55 : 55) : 0;
                      bossAttacks.push({
                        kind: 'midLob', fromMid: true, attackerName: e.def.name,
                        x: e.x + e.facing * 12, y: e.y - e.h * 0.78,
                        vx: baseVx + spread, vy: -650 - k * 45,
                        r: 13, life: 3.0, rot: 0
                      });
                    }
                    playSfx('fireball');
                    spawnParticles(e.x, e.y - e.h * 0.78, '#c084fc', 10, true);
                    e.vx = e.facing * e.def.speed;
                    e.midAirCd = 2.85;
                  }
                }
              } else {
                // (B) 第 5 關（2-1 魔法翅膀登場）起解鎖對空感應防空！
                const playerAirborne = !!(targetP && !targetP.onGround && (pAirHeight > 85 || targetP.hasWings || targetP.hasBamboo));
                if (currentStage >= 5 && e.onGround && e.midAirCd <= 0 && playerAirborne && absDx < 360) {
                  e.midChargeTimer = 0.45;
                  e.vx = 0;
                  e.facing = dxP >= 0 ? 1 : -1;
                  e.midTargetX = targetP.x;
                  e.midTargetY = targetP.y - tDims.h * 0.52;
                  playSfx('shell');
                } else if (e.onGround && e.midJumpCd <= 0 && absDx < 560) {
                  // (C) 一般巡邏間歇小跳（避免跳進深淵，讓所有關卡的中怪都更有活力）
                  const dirSign = Math.sign(e.vx || e.facing || -1);
                  const safeAhead = !isOverPit(e.x + dirSign * 68) && !isOverPit(e.x + dirSign * 110);
                  if (safeAhead) {
                    e.vy = e.typeKey === 'monster2' ? -510 : -440;
                    e.onGround = false;
                  }
                  e.midJumpCd = 1.9 + Math.random() * 1.4;
                }
              }
            }
          }

          if (!(e.def.tier === 'boss' && (e.atkAnimTimer > 0 || e.superAnimTimer > 0)) && !(e.midChargeTimer > 0) && Math.abs(e.vx) > 2) e.facing = e.vx > 0 ? 1 : -1;
        }

        }
        if (e.charmTimer > 0) {
          e.charmTimer = Math.max(0, e.charmTimer - dt);
          e.x = _preCharmX + (e.x - _preCharmX) * 0.45;
          if (Math.random() < 0.14 && particles.length < 200) {
            particles.push({ x: e.x + (Math.random() - 0.5) * 24, y: e.y - e.h - 6, vx: 0, vy: -35, size: 5, color: '#f43f5e', life: 0.35, maxLife: 0.35 });
          }
        }
        // 與所有存活玩家進行碰撞判定
        for (const p of aliveList) {
          if (e.dead || e.dying || e.shellState === 'carried') break;
          const pDims = getPlayerDims(p);
          const hitX = Math.abs(p.x - e.x) < (pDims.w + e.w) * 0.44;
          const hitY = p.y > (e.y - e.h + 4) && (p.y - pDims.h) < e.y;
          if (!hitX || !hitY) continue;

          if (p.spTimer > 0 || p.starTimer > 0) {
            const burstDmg = e.def.tier === 'boss'
              ? ((e.ironArmor && p.starTimer > 0) ? 6 : (currentStage >= 2 ? 4 : 2))
              : 5;
            if (e.ironArmor && p.starTimer > 0) {
              e.stunTimer = Math.max(e.stunTimer || 0, 1.8);
              w3_2Charging = 0;
            }
            damageEnemy(e, burstDmg, (e.ironArmor && p.starTimer > 0) ? '⭐ 星光破甲重撞 -6！' : (p.starTimer > 0 ? '⭐ 無敵星重擊！' : '⚡ 巨人橫掃！'), p);
            if (e.def.tier === 'boss') {
              e.vx = (e.x >= p.x ? 1 : -1) * 260;
              p.invulnTimer = Math.max(p.invulnTimer, 0.55);
            }
            continue;
          }

          if (e.shellState === 'idle') {
            if (!p.carryingShell) {
              e.shellState = 'carried';
              e.shellCarrier = p;
              p.carryingShell = e;
              playSfx('shell');
              addFloatText(p.x, p.y - 70, '🐢 拿起烏龜殼！按攻擊丟出！', '#4ade80');
              updateHud();
            }
            continue;
          }

          // 竹蜻蜓彩蛋：頭頂高速旋轉葉片直接彈飛落下的刺刺蛋！
          if (e.def.kind === 'spinyEgg' && p.hasBamboo && (e.y - e.h * 0.45) < p.y - pDims.h * 0.32) {
            e.dead = true;
            score += 100;
            playSfx('shell');
            spawnParticles(e.x, e.y - 16, '#fde047', 14, true);
            spawnParticles(e.x, e.y - 16, '#ef4444', 8, true);
            addFloatText(p.x, p.y - pDims.h - 28, '🚁 竹蜻蜓彈飛刺刺蛋！+100', '#fde047');
            updateHud();
            continue;
          }

          const prevBottom = p.y - p.vy * dt;
          const isStomp = p.vy > 0 && (prevBottom <= (e.y - e.h * 0.32) || p.y <= (e.y - e.h * 0.45));
          if (isStomp && e.def.spiky) {
            p.vy = -340;
            hurtPlayer(p, '踩到刺刺龜背上的尖刺了！要用火球或無敵星消滅！');
            addFloatText(e.x, e.y - e.h - 14, '🌵 尖刺不能踩！用火球！', '#fb7185');
            continue;
          }
          if (isStomp) {
            p.y = Math.min(p.y, e.y - e.h - 2);
            p.vy = -575;
            p.jumpsLeft = Math.max(1, p.maxJumps - 1);
            p.stompGraceTimer = 0.36;
            p.stompCombo = (p.stompCombo || 0) + 1;
            hitStopTimer = Math.max(hitStopTimer, e.def.tier === 'boss' ? 0.065 : 0.042);

            const comboMult = Math.min(8, Math.pow(2, p.stompCombo - 1));
            if (p.stompCombo >= 2) {
              const bonusPts = 100 * comboMult;
              score += bonusPts;
              addFloatText(p.x, p.y - pDims.h - 24, `🔥 ${p.stompCombo} 連踩！+${bonusPts}`, '#fde047');
              if (p.stompCombo >= 3) {
                p.energy = Math.min(100, p.energy + 6);
              }
            }

            if (e.goldenFish || (e.def && e.def.goldenFish)) {
              e.dead = true;
              p.vy = -720;
              p.jumpsLeft = Math.max(1, p.jumpsLeft);
              score += 320;
              p.energy = Math.min(100, p.energy + 12);
              playSfx('ult');
              shakeTime = 0.25;
              spawnParticles(e.x, e.y - 20, '#fde047', 22, true);
              shockwaves.push({ x: e.x, y: e.y - 20, r: 12, maxR: 120, alpha: 0.95, color: '#facc15' });
              if (currentStage === 27 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
                w7_3BreakTimer = Math.max(w7_3BreakTimer, 5.5);
                bossRef.galeShield = false;
                launchGoldenFishMissile(e.x, e.y - 20, p, 4, '🏐 黃金飛魚扣殺破盾 -4！');
                addFloatText(e.x, e.y - 40, '🏐 黃金飛魚排球扣殺！直接破盾！', '#fde047');
              } else {
                coinCount += 3;
                addFloatText(e.x, e.y - 40, '🌟 黃金飛魚高彈跳！金幣 +3 +320', '#fde047');
              }
              updateHud();
            } else if (e.def.kind === 'cheepFly' && e.fishVariant === 'green') {
              e.dead = true;
              p.vy = -690;
              p.jumpsLeft = Math.max(1, p.jumpsLeft);
              score += 250;
              p.energy = Math.min(100, p.energy + 8);
              playSfx('spring');
              spawnParticles(e.x, e.y - 20, '#4ade80', 18, true);
              addFloatText(e.x, e.y - 40, '🟢 踩綠飛魚高彈跳！+250', '#86efac');
              updateHud();
            } else if (e.def.kind === 'lakitu') {
              w4_1LakituRespawn = 8.0;
              damageEnemy(e, 1, '☁️ 踩飛雲上刺龜 +500！', p);
            } else if (e.def.kind === 'shadowClone') {
              playSfx('wrong');
              spawnParticles(e.x, e.y - e.h * 0.5, '#a855f7', 16, true);
              addFloatText(e.x, e.y - e.h - 14, '👻 這是假分身！快頂發光星光磚答題！', '#e879f9');
            } else if (e.def.kind === 'paratroopa') {
              e.typeKey = 'small2';
              e.def = ENEMY_DEFS.small2;
              e.w = e.def.w;
              e.h = e.def.h;
              e.vx = -e.def.speed;
              playSfx('stomp');
              addFloatText(e.x, e.y - e.h - 10, '🪽 翅膀掉落！', '#fde047');
            } else if (e.def.kind === 'koopa' && !e.shellState) {
              e.shellState = 'idle';
              e.vx = 0;
              e.w = 40;
              e.h = 34;
              playSfx('stomp');
              addFloatText(e.x, e.y - 44, '🐢 縮進龜殼！走近可拿起來！', '#4ade80');
            } else if (e.shellState === 'sliding') {
              e.shellState = 'idle';
              e.vx = 0;
              playSfx('stomp');
            } else if (e.ironArmor && !(e.stunTimer > 0)) {
              playSfx('shell');
              addFloatText(e.x, e.y - e.h - 14, '🛡️ 鐵甲彈開！快踢綠龜殼或頂星光磚破防！', '#fde047');
            } else {
              if (p.springSlamReady && currentStage === 18 && w5_2SlamTimer > 0 && e.def.tier === 'boss') {
                p.springSlamReady = false;
                shakeTime = 0.42;
                flashAlpha = 0.5;
                spawnParticles(e.x, e.y - e.h * 0.5, '#fde047', 26, true);
                shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 18, maxR: 240, alpha: 0.95, color: '#f59e0b' });
                damageEnemy(e, 5, '💥 天降流星扣殺 -5！', p);
              } else {
                const pStompStats = getPlayerCombatStats(p);
                const eStompStats = ensureEnemyRpgStats(e);
                const comboBonus = 1.15 + Math.min(0.6, ((p.stompCombo || 1) - 1) * 0.15);
                const { dmg: stompRpgDmg, isCrit: stompCrit } = calcRpgDamage(pStompStats.atk * comboBonus, eStompStats.def, pStompStats.crit + ((p.stompCombo || 1) >= 2 ? 12 : 0));
                damageEnemy(e, 1, stompCrit ? `💥 暴擊踩踏 -${stompRpgDmg}!` : `👟 踩踏 -${stompRpgDmg}`, p, false, { rpgDmg: stompRpgDmg, isCrit: stompCrit, source: 'stomp' });
              }
            }
          } else if (p.vy < -40 && (p.headbuttCd || 0) <= 0 && !e.def.spiky && e.def.kind !== 'shadowClone' && (p.y - pDims.h) >= (e.y - e.h * 0.55) && (p.y - pDims.h) <= e.y + 18) {
            // 💥 頭撞攻擊：從下方跳起撞擊空中／跳躍中的敵人，改為造成頭撞傷害並彈飛敵人！
            p.headbuttCd = 0.28;
            p.stompGraceTimer = 0.25;
            p.vy = 110;
            const hbStats = getPlayerCombatStats(p);
            const eHbStats = ensureEnemyRpgStats(e);
            const { dmg: hbDmg, isCrit: hbCrit } = calcRpgDamage(hbStats.atk * 0.92, eHbStats.def, hbStats.crit);
            damageEnemy(e, 1, hbCrit ? `💥 鐵頭暴擊 -${hbDmg}!` : `💥 頭撞 -${hbDmg}`, p, false, { rpgDmg: hbDmg, isCrit: hbCrit, source: 'headbutt' });
            spawnParticles(p.x, p.y - pDims.h, '#fde047', 12, true);
            if (e.def.tier !== 'boss' && !e.dead && !e.dying) {
              e.vy = -260;
              e.vx = (e.x >= p.x ? 1 : -1) * 180;
            }
            p.energy = Math.min(100, p.energy + 5);
            updateHud();
          } else if (p.stompGraceTimer <= 0 && !(e.stunTimer > 0)) {
            const eHitStats = ensureEnemyRpgStats(e);
            hurtPlayer(p, `被 ${e.def.name} 撞到了！`, eHitStats.atk);
          }
        }
      }
      // 定期回收已死亡且非頭目的敵人物件，避免長時遊玩或無限生怪關卡陣列膨脹
      if (enemies.length > 36) {
        let wIdx = 0;
        for (let i = 0; i < enemies.length; i++) {
          const em = enemies[i];
          if (!em.dead || em === bossRef) enemies[wIdx++] = em;
        }
        enemies.length = wIdx;
      }
    }

    function updateBossAttacks(dt) {
      if (bossAttacks.length > 64) bossAttacks.splice(0, bossAttacks.length - 64);
      const aliveList = getAlivePlayers();
      for (let i = bossAttacks.length - 1; i >= 0; i--) {
        const ba = bossAttacks[i];
        ba.life -= dt;
        if (ba.life <= 0) { bossAttacks.splice(i, 1); continue; }
        if (ba.kind === 'boomerang' && ba.ax) {
          ba.vx += ba.ax * dt;
        }
        if (ba.gravityOrb) ba.vy += GRAVITY * 0.55 * dt;
        if (ba.grav) ba.vy += ba.grav * dt;
        ba.x += ba.vx * dt;
        if (ba.kind === 'goldFish') {
          if (bossRef && !bossRef.dead && !bossRef.dying) {
            const dx = bossRef.x - ba.x;
            const dy = (bossRef.y - bossRef.h * 0.52) - ba.y;
            const dist = Math.hypot(dx, dy) || 1;
            const spd = ba.speed || 640;
            ba.vx += ((dx / dist) * spd - ba.vx) * Math.min(1, dt * 9.0);
            ba.vy += ((dy / dist) * spd - ba.vy) * Math.min(1, dt * 9.0);
            ba.y += ba.vy * dt;
            if (Math.abs(ba.x - bossRef.x) < bossRef.w * 0.55 + ba.r && Math.abs(ba.y - (bossRef.y - bossRef.h * 0.5)) < bossRef.h * 0.55 + ba.r) {
              bossAttacks.splice(i, 1);
              spawnParticles(ba.x, ba.y, '#fde047', 22, true);
              shockwaves.push({ x: ba.x, y: ba.y, r: 14, maxR: 130, alpha: 0.95, color: '#facc15' });
              shakeTime = 0.28;
              bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 1.8);
              damageEnemy(bossRef, ba.dmg || 3, ba.label || '🏐 黃金飛魚扣殺！', ba.owner || players[0]);
              continue;
            }
          } else {
            ba.y += (ba.vy || 0) * dt;
          }
          continue;
        } else if (ba.kind === 'goldBubble') {
          if (bossRef && !bossRef.dead && !bossRef.dying) {
            const dx = bossRef.x - ba.x;
            const dy = (bossRef.y - bossRef.h * 0.52) - ba.y;
            const dist = Math.hypot(dx, dy) || 1;
            const spd = ba.speed || 540;
            ba.vx += ((dx / dist) * spd - ba.vx) * Math.min(1, dt * 8.0);
            ba.vy += ((dy / dist) * spd - ba.vy) * Math.min(1, dt * 8.0);
            ba.y += ba.vy * dt;
            if (Math.abs(ba.x - bossRef.x) < bossRef.w * 0.55 + ba.r && Math.abs(ba.y - (bossRef.y - bossRef.h * 0.5)) < bossRef.h * 0.55 + ba.r) {
              bossAttacks.splice(i, 1);
              spawnParticles(ba.x, ba.y, '#fde047', 18, true);
              shockwaves.push({ x: ba.x, y: ba.y, r: 10, maxR: 96, alpha: 0.9, color: '#38bdf8' });
              damageEnemy(bossRef, 2, '🌟 黃金水壓泡泡彈 -2！', ba.owner || players[0]);
              continue;
            }
          } else {
            ba.y += (ba.vy || 0) * dt;
          }
          continue;
        } else if (ba.kind === 'bubbleOrb') {
          ba.phase = (ba.phase || 0) + dt * 4.2;
          ba.y += (ba.vy + Math.sin(ba.phase) * 58) * dt;
          if (ba.y < 190) ba.vy = Math.abs(ba.vy || 20);
          if (ba.y > GROUND_Y - 38) ba.vy = -Math.abs(ba.vy || 20);
        } else if (ba.kind === 'spore') {
          ba.phase = (ba.phase || 0) + dt * 5;
          ba.y += (ba.vy + Math.sin(ba.phase) * 75) * dt;
          if (ba.y < 110) ba.vy = Math.abs(ba.vy);
          if (ba.y > GROUND_Y - 18) ba.vy = -Math.abs(ba.vy);
        } else if (ba.kind === 'hammer') {
          ba.vy += GRAVITY * 0.72 * dt;
          ba.y += ba.vy * dt;
          ba.rot = (ba.rot || 0) + (ba.vx >= 0 ? 12 : -12) * dt;
          if (ba.y > VIEW_H + 60) { bossAttacks.splice(i, 1); continue; }
        } else if (ba.kind === 'midPlasma') {
          ba.y += (ba.vy || 0) * dt;
          if (ba.y < -80 || ba.y > VIEW_H + 80) { bossAttacks.splice(i, 1); continue; }
        } else if (ba.kind === 'midLob') {
          ba.vy += GRAVITY * 0.68 * dt;
          ba.y += ba.vy * dt;
          ba.rot = (ba.rot || 0) + (ba.vx >= 0 ? 10 : -10) * dt;
          if (ba.y > VIEW_H + 80) { bossAttacks.splice(i, 1); continue; }
        } else if (ba.kind === 'shadowMine') {
          ba.x -= ba.vx * dt;
          if (ba.life <= 0.08) {
            bossAttacks.splice(i, 1);
            shockwaves.push({ x: ba.x, y: ba.y, r: 16, maxR: 150, alpha: 0.95, color: '#ef4444' });
            spawnParticles(ba.x, ba.y, '#ef4444', 20, true);
            spawnParticles(ba.x, ba.y, '#fde047', 12, true);
            playSfx('brick');
            for (const pl of aliveList) {
              if (Math.hypot(pl.x - ba.x, (pl.y - 38) - ba.y) < 118) {
                hurtPlayer(pl, '踩到魔王閃身步留下的殘影地雷了！', bossRef ? ensureEnemyRpgStats(bossRef).atk : 26);
              }
            }
          }
          continue;
        } else if (ba.kind === 'reflectOrb') {
          if (ba.reflected) {
            ba.y += (ba.vy || 0) * dt;
            let hitEnemy = false;
            for (const en of enemies) {
              if (!en || en.dead || en.dying || en.shellState === 'carried' || en.inWarpPipe) continue;
              if (Math.abs(ba.x - en.x) < en.w * 0.55 + ba.r && ba.y > en.y - en.h - 10 && ba.y < en.y + 10) {
                en.stunTimer = Math.max(en.stunTimer || 0, 2.2);
                en.counterStanceTimer = 0;
                const ow = ba.owner || players[0];
                const pSt = getPlayerCombatStats(ow);
                const eSt = ensureEnemyRpgStats(en);
                const { dmg: refDmg, isCrit } = calcRpgDamage(pSt.atk * 1.9, eSt.def * 0.5, pSt.crit + 20);
                damageEnemy(en, 3, `⚔️💥 彈反破防 -${refDmg}!`, ow, false, { rpgDmg: refDmg, isCrit, source: 'melee' });
                shockwaves.push({ x: ba.x, y: ba.y, r: 14, maxR: 130, alpha: 0.95, color: '#fde047' });
                spawnParticles(ba.x, ba.y, '#fde047', 18, true);
                hitEnemy = true;
                break;
              }
            }
            if (hitEnemy) { bossAttacks.splice(i, 1); continue; }
            if (ba.x < camX - 240 || ba.x > camX + VIEW_W + 240 || ba.y < -120 || ba.y > VIEW_H + 120) {
              bossAttacks.splice(i, 1);
            }
            continue;
          } else {
            const tpOrb = getNearestAlivePlayer(ba.x);
            if (tpOrb) {
              const dxO = tpOrb.x - ba.x;
              const dyO = (tpOrb.y - 45) - ba.y;
              const distO = Math.hypot(dxO, dyO) || 1;
              ba.vx += ((dxO / distO) * 265 - ba.vx) * Math.min(1, dt * 2.2);
              ba.vy += ((dyO / distO) * 265 - ba.vy) * Math.min(1, dt * 2.2);
            }
            ba.y += (ba.vy || 0) * dt;
          }
        } else if (ba.kind === 'smallRock') {
          if (ba.reflected) {
            ba.y += (ba.vy || 0) * dt;
            let hitE = false;
            for (const en of enemies) {
              if (!en || en.dead || en.dying || en.shellState === 'carried' || en.inWarpPipe) continue;
              if (Math.abs(ba.x - en.x) < en.w * 0.55 + ba.r && ba.y > en.y - en.h && ba.y < en.y) {
                damageEnemy(en, 2, '⚔️ 彈反石塊！', ba.owner || players[0], false, { source: 'melee' });
                hitE = true; break;
              }
            }
            if (hitE) { bossAttacks.splice(i, 1); continue; }
            continue;
          }
          ba.vy += GRAVITY * 0.62 * dt;
          ba.y += ba.vy * dt;
          ba.rot = (ba.rot || 0) + 10 * dt;
          if (ba.y > VIEW_H + 60) { bossAttacks.splice(i, 1); continue; }
        } else if (ba.kind === 'highSlash' || ba.kind === 'lowWave') {
          ba.y += (ba.vy || 0) * dt;
        } else if (ba.kind === 'chalk') {
          ba.vy += GRAVITY * 0.55 * dt;
          ba.y += ba.vy * dt;
          if (ba.y + ba.r >= GROUND_Y && !isOverPit(ba.x)) {
            ba.y = GROUND_Y - ba.r;
            ba.vy = -260;
          }
        }
        if (ba.kind === 'contraOrb') {
          ba.y += (ba.vy || 0) * dt;
        }
        if (ba.fromMid || ba.kind === 'contraOrb') {
          if (ba.x < camX - 200 || ba.x > camX + VIEW_W + 240 || ba.y < -80 || ba.y > VIEW_H + 80) {
            bossAttacks.splice(i, 1);
            continue;
          }
        } else if (ba.kind !== 'castleFire' && ba.kind !== 'hammer' && (ba.x < BOSS_ARENA_MIN_X - 180 || ba.x > BOSS_ARENA_MAX_X + 240)) {
          bossAttacks.splice(i, 1);
          continue;
        }
        for (const p of aliveList) {
          const pDims = getPlayerDims(p);
          const hitX = Math.abs(ba.x - p.x) < pDims.w * 0.45 + ba.r;
          const hitY = ba.y + ba.r > p.y - pDims.h && ba.y - ba.r < p.y;
          if (hitX && hitY) {
            if (ba.kind === 'bubbleOrb') {
              const isBounceStomp = (p.vy >= -60 && (p.y - p.vy * dt) <= ba.y + ba.r * 0.65) || p.spTimer > 0 || p.starTimer > 0;
              if (!ba.electric || isBounceStomp) {
                bossAttacks.splice(i, 1);
                p.vy = -760;
                p.jumpsLeft = Math.max(1, p.jumpsLeft);
                p.stompGraceTimer = 0.28;
                score += 120;
                p.energy = Math.min(100, p.energy + 7);
                playSfx('spring');
                spawnParticles(ba.x, ba.y, ba.electric ? '#e879f9' : '#7dd3fc', 16, true);
                if (w7_2BreakTimer > 0) {
                  healPlayer(p, 8, '🫧 破盾泡泡回血 +8！');
                } else {
                  addFloatText(ba.x, ba.y - 22, '🫧 踩泡高彈跳！+120', '#7dd3fc');
                }
                updateHud();
                break;
              }
            }
            bossAttacks.splice(i, 1);
            if (p.spTimer > 0) {
              spawnParticles(ba.x, ba.y, '#fde047', 10);
              addFloatText(ba.x, ba.y - 20, '⚡ 巨人彈開！', '#fde047');
            } else if ((ba.kind === 'hammer' || ba.kind === 'midLob') && p.hasBamboo && ba.y < p.y - pDims.h * 0.38) {
              score += 100;
              playSfx('shell');
              spawnParticles(ba.x, ba.y, '#fde047', 14, true);
              spawnParticles(ba.x, ba.y, '#ffffff', 8, true);
              addFloatText(p.x, p.y - pDims.h - 28, ba.kind === 'midLob' ? '🚁 竹蜻蜓彈飛高拋球！+100' : '🚁 竹蜻蜓彈飛鐵鎚！+100', '#fde047');
              updateHud();
            } else {
              const attackerName = ba.attackerName || ((bossRef && bossRef.def && bossRef.def.sheetKey === 'bigmonster2') ? '俊志主任' : '魔鬼教頭');
              const atkType = ba.kind === 'highSlash' ? '高段藍光斬（可蹲下閃避）' : (ba.kind === 'lowWave' ? '低段紅光波（可起跳閃避）' : (ba.kind === 'reflectOrb' ? '追蹤作業球（近戰可彈反）' : (ba.kind === 'midPlasma' ? '防空電漿' : (ba.kind === 'midLob' ? '高拋能量球' : '攻擊'))));
              const hitDmg = (typeof ba.customDmg === 'number' && ba.customDmg > 0)
                ? ba.customDmg
                : (bossRef ? ensureEnemyRpgStats(bossRef).atk : (22 + Math.ceil((currentStage || 1) / 4) * 4));
              if (ba.isBossCrit) {
                shakeTime = Math.max(shakeTime, 0.32);
                flashAlpha = Math.max(flashAlpha, 0.32);
                addFloatText(p.x, p.y - 96, '💥 魔王爆擊重創！！', '#ef4444');
              }
              // 🪅 Stage 105 狂扁大魔王：被魔王打中強力擊飛彈開，讓學生體驗真實壓迫感與閃躲必要性！
              if (typeof isBossPinataStage === 'function' && isBossPinataStage() && !p.isRemote) {
                const kbDir = (bossRef && p.x < bossRef.x) ? -1 : 1;
                p.vx = kbDir * (ba.isBossCrit ? 480 : 340);
                p.vy = ba.isBossCrit ? -520 : -400;
                p.onGround = false;
                shakeTime = Math.max(shakeTime, 0.22);
              }
              hurtPlayer(p, ba.isBossCrit ? `慘遭${attackerName}的【爆擊${atkType}】重創！` : `被${attackerName}的${atkType}擊中了！`, hitDmg);
            }
            break;
          }
        }
      }
    }

    function triggerHero1SolarBlast(pr, excludeEnemy = null) {
      if (pr._blasted) return;
      pr._blasted = true;
      const rad = (pr.weaponCfg && pr.weaponCfg.aoeRadius) || 128;
      shockwaves.push({ x: pr.x, y: pr.y, r: 16, maxR: rad, alpha: 0.9, color: '#facc15' });
      spawnParticles(pr.x, pr.y, '#fde047', 16, true);
      playSfx('brick');
      const pSt = getPlayerCombatStats(pr.owner || players[0]);
      for (const en of enemies) {
        if (!en || en === excludeEnemy || en.dead || en.dying || en.shellState === 'carried' || en.inWarpPipe) continue;
        if (Math.hypot(en.x - pr.x, (en.y - en.h * 0.5) - pr.y) <= rad + en.w * 0.4) {
          const eSt = ensureEnemyRpgStats(en);
          const { dmg, isCrit } = calcRpgDamage(pSt.atk * 1.15, eSt.def, pSt.crit);
          damageEnemy(en, 1, `🌻💥 -${dmg}`, pr.owner, false, { rpgDmg: dmg, isCrit, source: 'ranged' });
        }
      }
    }

    function updateProjectiles(dt) {
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.life -= dt;
        let caughtByOwner = false;
        if (pr.contraBullet) {
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          if (pr.x < camX - 100 || pr.x > camX + VIEW_W + 140 || pr.y < -80 || pr.y > VIEW_H + 80 || pr.life <= 0) {
            projectiles.splice(i, 1);
            continue;
          }
          let consumed = false;
          // 1) 擊破飛天武器膠囊 → 掉落帶翅膀的 M/S/L/R 武器徽章！
          if (typeof contraState !== 'undefined' && contraState.active) {
            for (const cap of contraState.capsules) {
              if (!cap.active || cap.dead) continue;
              if (Math.hypot(pr.x - cap.x, pr.y - cap.y) < 34 + pr.r) {
                cap.dead = true;
                playSfx('brick');
                spawnParticles(cap.x, cap.y, '#fde047', 16, true);
                contraState.pickups.push({ x: cap.x, y: cap.y, vx: 65, vy: -260, kind: cap.kind });
                if (!pr.pierce) { consumed = true; break; }
              }
            }
            // 2) 擊中牆面旋轉砲台／岩壁重型砲塔
            if (!consumed) {
              for (const tu of contraState.turrets) {
                if (tu.dead) continue;
                const tid = 'tu_' + tu.x;
                if (pr.hitIds && pr.hitIds.has(tid)) continue;
                if (Math.hypot(pr.x - tu.x, pr.y - tu.y) < tu.r + pr.r) {
                  if (pr.hitIds) pr.hitIds.add(tid);
                  const _hTu = calcContraPropRpgHit(pr, 12); tu.hp -= _hTu.hpLoss; if (tu.hp > 0) addFloatText(tu.x, tu.y - 26, _hTu.isCrit ? `💥 -${_hTu.rpgDmg}!` : `-${_hTu.rpgDmg}`, _hTu.isCrit ? '#fde047' : '#ffffff');
                  tu.hitFlash = 0.12;
                  spawnParticles(pr.x, pr.y, '#f97316', 6, true);
                  if (tu.hp <= 0) {
                    tu.dead = true;
                    score += 800;
                    playSfx('brick');
                    shockwaves.push({ x: tu.x, y: tu.y, r: 10, maxR: 75, alpha: 0.85, color: '#f97316' });
                    spawnParticles(tu.x, tu.y, '#ef4444', 18, true);
                    if (typeof grantStudentExp === 'function') grantStudentExp(25, { player: pr.owner });
                    addFloatText(tu.x, tu.y - 32, '💥 摧毀砲台 +800', '#fde047');
                  } else {
                    playSfx('stomp');
                  }
                  if (!pr.pierce) { consumed = true; break; }
                }
              }
            }
          }
          // 2.5) 擊中 10-2 基地雷射閘門「紅色感應核心節點」
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.securityGates)) {
            for (const gate of contraState.securityGates) {
              if (gate.open) continue;
              for (const c of gate.cores) {
                if (c.dead) continue;
                if (pr.hitIds && pr.hitIds.has(c.id)) continue;
                if (Math.hypot(pr.x - c.x, pr.y - c.y) < c.r + pr.r + 6) {
                  if (pr.hitIds) pr.hitIds.add(c.id);
                  const _hG = calcContraPropRpgHit(pr, 14); c.hp -= _hG.hpLoss; if (c.hp > 0) addFloatText(c.x, c.y - 22, _hG.isCrit ? `💥 -${_hG.rpgDmg}!` : `-${_hG.rpgDmg}`, _hG.isCrit ? '#fde047' : '#ffffff');
                  c.hitFlash = 0.12;
                  spawnParticles(pr.x, pr.y, '#ef4444', 7, true);
                  if (c.hp <= 0) {
                    c.dead = true;
                    score += 600;
                    playSfx('brick');
                    shockwaves.push({ x: c.x, y: c.y, r: 10, maxR: 72, alpha: 0.9, color: '#ef4444' });
                    spawnParticles(c.x, c.y, '#fde047', 16, true);
                    if (typeof grantStudentExp === 'function') grantStudentExp(22, { player: pr.owner });
                    addFloatText(c.x, c.y - 26, '💥 核心摧毀！', '#fde047');
                  } else {
                    playSfx('stomp');
                  }
                  if (!pr.pierce) { consumed = true; break; }
                }
              }
              if (consumed) break;
            }
          }
          // 2.8) 擊碎 10-3 懸崖高空滾落巨石（+250 分！）
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.boulders)) {
            for (let bi = contraState.boulders.length - 1; bi >= 0; bi--) {
              const b = contraState.boulders[bi];
              if (pr.hitIds && pr.hitIds.has(b.id)) continue;
              if (Math.hypot(pr.x - b.x, pr.y - b.y) < b.r + pr.r + 6) {
                if (pr.hitIds) pr.hitIds.add(b.id);
                const _hB = calcContraPropRpgHit(pr, 8); b.hp -= _hB.hpLoss; if (b.hp > 0) addFloatText(b.x, b.y - 20, _hB.isCrit ? `💥 -${_hB.rpgDmg}!` : `-${_hB.rpgDmg}`, _hB.isCrit ? '#fde047' : '#ffffff');
                b.hitFlash = 0.1;
                spawnParticles(pr.x, pr.y, '#d6d3d1', 6, true);
                if (b.hp <= 0) {
                  contraState.boulders.splice(bi, 1);
                  score += 250;
                  playSfx('brick');
                  spawnParticles(b.x, b.y, '#a8a29e', 16, true);
                  addFloatText(b.x, b.y - 24, '🪨 擊碎落石 +250', '#fde047');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          // 2.9) 轟爆 10-4 異星孵化囊（+400 分！）
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.alienPods)) {
            for (const pod of contraState.alienPods) {
              if (pod.dead) continue;
              if (pr.hitIds && pr.hitIds.has(pod.id)) continue;
              if (Math.hypot(pr.x - pod.x, pr.y - pod.y) < pod.r + pr.r + 6) {
                if (pr.hitIds) pr.hitIds.add(pod.id);
                const _hP = calcContraPropRpgHit(pr, 14); pod.hp -= _hP.hpLoss; if (pod.hp > 0) addFloatText(pod.x, pod.y - 24, _hP.isCrit ? `💥 -${_hP.rpgDmg}!` : `-${_hP.rpgDmg}`, _hP.isCrit ? '#fde047' : '#ffffff');
                pod.hitFlash = 0.12;
                spawnParticles(pr.x, pr.y, '#ec4899', 7, true);
                if (pod.hp <= 0) {
                  pod.dead = true;
                  score += 400;
                  playSfx('brick');
                  shockwaves.push({ x: pod.x, y: pod.y, r: 12, maxR: 82, alpha: 0.92, color: '#ec4899' });
                  spawnParticles(pod.x, pod.y, '#ec4899', 20, true);
                  if (typeof grantStudentExp === 'function') grantStudentExp(24, { player: pr.owner });
                  addFloatText(pod.x, pod.y - 28, '🟣 摧毀異星孵化囊 +400', '#f9a8d4');
                } else {
                  playSfx('stomp');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          // 2.95) 轟擊 11-1 管橋中魔王「🛡️ 雪地裝甲坦克」與「🛸 空投小飛碟」
          if (!consumed && typeof contraState !== 'undefined' && contraState.snowTank && !contraState.snowTank.dead && contraState.snowTank.engaged) {
            const tk = contraState.snowTank;
            if (!(pr.hitIds && pr.hitIds.has(tk.id))) {
              if (Math.abs(pr.x - tk.x) < tk.w * 0.48 + pr.r && Math.abs(pr.y - (tk.y - tk.h * 0.5)) < tk.h * 0.52 + pr.r) {
                if (pr.hitIds) pr.hitIds.add(tk.id);
                const _hTk = calcContraPropRpgHit(pr, 24);
                tk.hp -= _hTk.hpLoss;
                if (tk.hp > 0) addFloatText(tk.x, tk.y - 96, _hTk.isCrit ? `💥 暴擊 -${_hTk.rpgDmg}!` : `-${_hTk.rpgDmg}`, _hTk.isCrit ? '#fde047' : '#ffffff');
                tk.hitFlash = 0.11;
                spawnParticles(pr.x, pr.y, '#38bdf8', 7, true);
                if (tk.hp <= 0) {
                  tk.dead = true;
                  score += 5000;
                  shakeTime = Math.max(shakeTime, 0.55);
                  playSfx('ult');
                  shockwaves.push({ x: tk.x, y: tk.y - 52, r: 16, maxR: 150, alpha: 0.95, color: '#fb923c' });
                  spawnParticles(tk.x, tk.y - 52, '#fb923c', 32, true);
                  spawnParticles(tk.x, tk.y - 52, '#38bdf8', 22, true);
                  if (typeof grantStudentExp === 'function') grantStudentExp(90, { player: pr.owner });
                  addFloatText(tk.x, tk.y - 115, '💥 擊毀雪地裝甲坦克 +5000', '#fde047');
                  contraState.pickups.push({ x: tk.x, y: tk.y - 72, vy: -180, kind: 'S', life: 18 });
                } else {
                  playSfx('stomp');
                }
                if (!pr.pierce) consumed = true;
              }
            }
          }
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.miniUfos) && contraState.miniUfos.length > 0) {
            for (const mu of contraState.miniUfos) {
              if (mu.dead) continue;
              if (pr.hitIds && pr.hitIds.has(mu.id)) continue;
              if (Math.hypot(pr.x - mu.x, pr.y - mu.y) < mu.r + pr.r + 6) {
                if (pr.hitIds) pr.hitIds.add(mu.id);
                const _hMu = calcContraPropRpgHit(pr, 10); mu.hp -= _hMu.hpLoss; if (mu.hp > 0) addFloatText(mu.x, mu.y - 18, _hMu.isCrit ? `💥 -${_hMu.rpgDmg}!` : `-${_hMu.rpgDmg}`, _hMu.isCrit ? '#fde047' : '#ffffff');
                mu.hitFlash = 0.1;
                spawnParticles(pr.x, pr.y, '#38bdf8', 6, true);
                if (mu.hp <= 0) {
                  mu.dead = true;
                  score += 300;
                  playSfx('brick');
                  spawnParticles(mu.x, mu.y, '#38bdf8', 16, true);
                  if (typeof grantStudentExp === 'function') grantStudentExp(18, { player: pr.owner });
                  addFloatText(mu.x, mu.y - 20, '🛸 擊墜小飛碟 +300', '#7dd3fc');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          // 2.96) 轟擊 11-2 高壓雷射防線上下發射器（摧毀後永久關閉該道雷射！）
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.laserGates) && contraState.laserGates.length > 0) {
            for (const lg of contraState.laserGates) {
              if (lg.dead) continue;
              if (pr.hitIds && pr.hitIds.has(lg.id)) continue;
              const hitTop = Math.hypot(pr.x - lg.x, pr.y - lg.topY) < 28 + pr.r;
              const hitBot = Math.hypot(pr.x - lg.x, pr.y - (lg.botY - 14)) < 28 + pr.r;
              if (hitTop || hitBot) {
                if (pr.hitIds) pr.hitIds.add(lg.id);
                const _hLg = calcContraPropRpgHit(pr, 18); lg.hp -= _hLg.hpLoss; if (lg.hp > 0) addFloatText(lg.x, pr.y - 18, _hLg.isCrit ? `💥 -${_hLg.rpgDmg}!` : `-${_hLg.rpgDmg}`, _hLg.isCrit ? '#fde047' : '#ffffff');
                lg.hitFlash = 0.11;
                spawnParticles(pr.x, pr.y, '#38bdf8', 7, true);
                if (lg.hp <= 0) {
                  lg.dead = true;
                  score += 700;
                  playSfx('brick');
                  shockwaves.push({ x: lg.x, y: (lg.topY + lg.botY) * 0.5, r: 12, maxR: 96, alpha: 0.92, color: '#38bdf8' });
                  spawnParticles(lg.x, lg.topY, '#fde047', 16, true);
                  spawnParticles(lg.x, lg.botY - 14, '#38bdf8', 16, true);
                  if (typeof grantStudentExp === 'function') grantStudentExp(26, { player: pr.owner });
                  addFloatText(lg.x, lg.topY - 18, '⚡ 摧毀高壓雷射發射器 +700', '#7dd3fc');
                } else {
                  playSfx('stomp');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          // 2.97) 11-3 開槍命中伸縮機械爪爪頭：暫時擊退收回並加 +150 分！
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.mechClaws) && contraState.mechClaws.length > 0) {
            for (const cl of contraState.mechClaws) {
              if (cl.ext <= 50 || cl.stunCd > 0) continue;
              const clawHeadY = cl.topY + cl.ext;
              if (Math.hypot(pr.x - cl.x, pr.y - clawHeadY) < 34 + pr.r) {
                cl.hitFlash = 0.16;
                cl.stunCd = 0.45;
                cl.state = 'retract';
                score += 150;
                playSfx('stomp');
                spawnParticles(cl.x, clawHeadY, '#fde047', 12, true);
                addFloatText(cl.x, clawHeadY - 22, '🦾 擊退機械爪 +150', '#7dd3fc');
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          // 2.98) 11-3 轟爆尖刺裝甲防爆門「紅色門鎖核心」
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.spikeGates) && contraState.spikeGates.length > 0) {
            for (const sg of contraState.spikeGates) {
              if (sg.open) continue;
              for (const c of sg.cores) {
                if (c.dead) continue;
                if (pr.hitIds && pr.hitIds.has(c.id)) continue;
                if (Math.hypot(pr.x - c.x, pr.y - c.y) < c.r + pr.r + 6) {
                  if (pr.hitIds) pr.hitIds.add(c.id);
                  const _hSg = calcContraPropRpgHit(pr, 18); c.hp -= _hSg.hpLoss; if (c.hp > 0) addFloatText(c.x, c.y - 22, _hSg.isCrit ? `💥 -${_hSg.rpgDmg}!` : `-${_hSg.rpgDmg}`, _hSg.isCrit ? '#fde047' : '#ffffff');
                  c.hitFlash = 0.12;
                  spawnParticles(pr.x, pr.y, '#ef4444', 7, true);
                  if (c.hp <= 0) {
                    c.dead = true;
                    score += 650;
                    playSfx('brick');
                    shockwaves.push({ x: c.x, y: c.y, r: 10, maxR: 76, alpha: 0.92, color: '#ef4444' });
                    spawnParticles(c.x, c.y, '#fde047', 16, true);
                    if (typeof grantStudentExp === 'function') grantStudentExp(24, { player: pr.owner });
                    addFloatText(c.x, c.y - 26, '💥 門鎖核心摧毀 +650', '#fde047');
                  } else {
                    playSfx('stomp');
                  }
                  if (!pr.pierce) { consumed = true; break; }
                }
              }
              if (consumed) break;
            }
          }
          // 2.99) 11-4 轟爆異形孢子囊、異形幼蟲與異形神經眼球砲塔
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.hivePods) && contraState.hivePods.length > 0) {
            for (const hp of contraState.hivePods) {
              if (hp.dead) continue;
              if (pr.hitIds && pr.hitIds.has(hp.id)) continue;
              if (Math.hypot(pr.x - hp.x, pr.y - hp.y) < hp.r + pr.r + 6) {
                if (pr.hitIds) pr.hitIds.add(hp.id);
                const _hHp = calcContraPropRpgHit(pr, 16); hp.hp -= _hHp.hpLoss; if (hp.hp > 0) addFloatText(hp.x, hp.y - 22, _hHp.isCrit ? `💥 -${_hHp.rpgDmg}!` : `-${_hHp.rpgDmg}`, _hHp.isCrit ? '#fde047' : '#ffffff');
                hp.hitFlash = 0.12;
                spawnParticles(pr.x, pr.y, '#e879f9', 6, true);
                if (hp.hp <= 0) {
                  hp.dead = true;
                  score += 450;
                  playSfx('brick');
                  shockwaves.push({ x: hp.x, y: hp.y, r: 10, maxR: 70, alpha: 0.92, color: '#e879f9' });
                  spawnParticles(hp.x, hp.y, '#f0abfc', 16, true);
                  if (typeof grantStudentExp === 'function') grantStudentExp(20, { player: pr.owner });
                  addFloatText(hp.x, hp.y - 26, '💥 孢子囊摧毀 +450', '#f0abfc');
                } else {
                  playSfx('stomp');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.hiveSpawns) && contraState.hiveSpawns.length > 0) {
            for (const sp of contraState.hiveSpawns) {
              if (sp.hp <= 0) continue;
              if (pr.hitIds && pr.hitIds.has(sp.id)) continue;
              if (Math.hypot(pr.x - sp.x, pr.y - sp.y) < sp.r + pr.r + 6) {
                if (pr.hitIds) pr.hitIds.add(sp.id);
                const _hSp = calcContraPropRpgHit(pr, 8); sp.hp -= _hSp.hpLoss; if (sp.hp > 0) addFloatText(sp.x, sp.y - 18, _hSp.isCrit ? `💥 -${_hSp.rpgDmg}!` : `-${_hSp.rpgDmg}`, _hSp.isCrit ? '#fde047' : '#ffffff');
                sp.hitFlash = 0.1;
                spawnParticles(pr.x, pr.y, '#e879f9', 5, true);
                if (sp.hp <= 0) {
                  score += 120;
                  playSfx('stomp');
                  addFloatText(sp.x, sp.y - 20, '+120', '#f0abfc');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          if (!consumed && typeof contraState !== 'undefined' && Array.isArray(contraState.hiveEyes) && contraState.hiveEyes.length > 0) {
            for (const he of contraState.hiveEyes) {
              if (he.dead) continue;
              if (pr.hitIds && pr.hitIds.has(he.id)) continue;
              if (Math.hypot(pr.x - he.x, pr.y - he.y) < he.r + pr.r + 6) {
                if (pr.hitIds) pr.hitIds.add(he.id);
                const _hHe = calcContraPropRpgHit(pr, 20); he.hp -= _hHe.hpLoss; if (he.hp > 0) addFloatText(he.x, he.y - 24, _hHe.isCrit ? `💥 -${_hHe.rpgDmg}!` : `-${_hHe.rpgDmg}`, _hHe.isCrit ? '#fde047' : '#ffffff');
                he.hitFlash = 0.12;
                spawnParticles(pr.x, pr.y, '#f43f5e', 7, true);
                if (he.hp <= 0) {
                  he.dead = true;
                  score += 600;
                  playSfx('brick');
                  shockwaves.push({ x: he.x, y: he.y, r: 10, maxR: 80, alpha: 0.94, color: '#e879f9' });
                  spawnParticles(he.x, he.y, '#fde047', 18, true);
                  if (typeof grantStudentExp === 'function') grantStudentExp(26, { player: pr.owner });
                  addFloatText(he.x, he.y - 28, '👁️ 神經眼球擊爆 +600', '#fde047');
                } else {
                  playSfx('stomp');
                }
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          // 3) 擊中叢林／基地／懸崖／異星巢穴／冰原／核心廠／兵工機庫／最終巢穴敵人與 10-1～11-4 大魔王核心！
          if (!consumed) {
            for (const e of enemies) {
              if (e.dead || e.dying) continue;
              if (pr.hitIds && pr.hitIds.has(e.id)) continue;
              const hitCx = e.isContraDrillPursuer && contraState.stage12 && contraState.stage12.drillBoss ? contraState.stage12.drillBoss.x : (e.isContraMandarinBook && contraState.stage12 && contraState.stage12.bookBoss ? contraState.stage12.bookBoss.x : (e.isContraRiverHeli && contraState.stage12 && contraState.stage12.heliBoss ? contraState.stage12.heliBoss.x : (e.isContraJungleTank && contraState.stage12 && contraState.stage12.tankBoss ? contraState.stage12.tankBoss.x : (e.isContraHiveHeart && contraState.hiveHeartBoss ? contraState.hiveHeartBoss.x : (e.isContraHangarGate && contraState.hangarGateBoss ? contraState.hangarGateBoss.x : (e.isContraFlameMecha && contraState.flameMechaBoss ? contraState.flameMechaBoss.x : (e.isContraUfoBoss && contraState.ufoBoss ? contraState.ufoBoss.x : (e.isContraAlienHeart && contraState.alienHeartBoss ? contraState.alienHeartBoss.x : (e.isContraWaterfallBoss && contraState.waterfallBoss ? contraState.waterfallBoss.mouthX : (e.isContraBaseCore && contraState.baseCoreBoss ? contraState.baseCoreBoss.eyeX : e.x))))))))));
              const hitCy = e.isContraDrillPursuer && contraState.stage12 && contraState.stage12.drillBoss ? (contraState.stage12.drillBoss.y - 92) : (e.isContraMandarinBook && contraState.stage12 && contraState.stage12.bookBoss ? contraState.stage12.bookBoss.y : (e.isContraRiverHeli && contraState.stage12 && contraState.stage12.heliBoss ? contraState.stage12.heliBoss.y : (e.isContraJungleTank && contraState.stage12 && contraState.stage12.tankBoss ? (contraState.stage12.tankBoss.y - 108) : (e.isContraHiveHeart && contraState.hiveHeartBoss ? (contraState.hiveHeartBoss.y - 168) : (e.isContraHangarGate && contraState.hangarGateBoss ? (contraState.hangarGateBoss.y - 156) : (e.isContraFlameMecha && contraState.flameMechaBoss ? (contraState.flameMechaBoss.y - 146) : (e.isContraUfoBoss && contraState.ufoBoss ? contraState.ufoBoss.y : (e.isContraAlienHeart && contraState.alienHeartBoss ? contraState.alienHeartBoss.y : (e.isContraWaterfallBoss && contraState.waterfallBoss ? contraState.waterfallBoss.mouthY : (e.isContraBaseCore && contraState.baseCoreBoss ? contraState.baseCoreBoss.eyeY : (e.isContraWallBoss ? (GROUND_Y - 76) : (e.y - e.h * 0.5))))))))))));
              const hitRx = e.isContraMandarinBook ? 148 : (e.isContraRiverHeli ? 148 : (e.isContraJungleTank ? 142 : (e.isContraHiveHeart ? 156 : (e.isContraHangarGate ? 148 : (e.isContraFlameMecha ? 140 : (e.isContraUfoBoss ? 116 : (e.isContraAlienHeart ? 96 : (e.isContraWaterfallBoss ? 92 : (e.isContraBaseCore ? 66 : (e.isContraWallBoss ? 56 : (e.w * 0.55)))))))))));
              const hitRy = e.isContraMandarinBook ? 128 : (e.isContraRiverHeli ? 86 : (e.isContraJungleTank ? 108 : (e.isContraHiveHeart ? 168 : (e.isContraHangarGate ? 158 : (e.isContraFlameMecha ? 148 : (e.isContraUfoBoss ? 68 : (e.isContraAlienHeart ? 104 : (e.isContraWaterfallBoss ? 108 : (e.isContraBaseCore ? 66 : (e.isContraWallBoss ? 56 : (e.h * 0.55)))))))))));
              if (Math.abs(pr.x - hitCx) < hitRx + pr.r && Math.abs(pr.y - hitCy) < hitRy + pr.r) {
                if (pr.hitIds) pr.hitIds.add(e.id);
                const owner = pr.owner || players[0];
                const st = (typeof getPlayerCombatStats === 'function' && owner) ? getPlayerCombatStats(owner) : { atk: 24, crit: 10, critMult: 1.55 };
                const eSt = (typeof getEnemyRpgStats === 'function') ? getEnemyRpgStats(e) : { def: 8 };
                const isVentBreak = !!(e.isContraFlameMecha && contraState.flameMechaBoss && contraState.flameMechaBoss.state === 'vent');
                const hgState = (e.isContraHangarGate && contraState.hangarGateBoss) ? contraState.hangarGateBoss.state : '';
                const hhState = (e.isContraHiveHeart && contraState.hiveHeartBoss) ? contraState.hiveHeartBoss.state : '';
                const isHgOpen = hgState === 'open';
                const isHgClosed = hgState === 'closed';
                const isHhOpen = hhState === 'exposed';
                const isHhShell = hhState === 'shell';
                const isBookBoss = !!(e.isContraMandarinBook && contraState.stage12 && contraState.stage12.bookBoss);
                const isBookOpen = isBookBoss && !!contraState.stage12.bookBoss.shieldOpen;
                const isBookSealed = isBookBoss && !isBookOpen;
                const stageMult = isBookOpen ? 2.50 : (isBookSealed ? 0.35 : (isVentBreak ? 1.35 : (isHhOpen ? 1.45 : (isHhShell ? 0.50 : (hhState === 'charge' ? 0.90 : (isHgOpen ? 1.40 : (isHgClosed ? 0.45 : (hgState === 'charge' ? 0.85 : 1.0))))))));
                const weaponMult = pr.dmgMult || (pr.contraKind === 'L' ? 1.65 : (pr.contraKind === 'M' ? 1.20 : (pr.contraKind === 'F' ? 1.35 : 1.0)));
                const { dmg, isCrit } = calcRpgDamage(Math.round(st.atk * weaponMult * stageMult), eSt.def, st.crit, st.critMult || 1.55);
                const baseHit = (pr.contraKind === 'L' ? 2.5 : 1) * stageMult;
                const hitLabel = isBookOpen ? `📖合書芯破防 2.5× -${dmg}!` : (isBookSealed ? `🛡️封印減傷 -${dmg}` : (isVentBreak ? `🔥破防 -${dmg}!` : ((isHgOpen || isHhOpen) ? `⚡核心破防 -${dmg}!` : ((isHgClosed || isHhShell) ? `🛡️護甲減傷 -${dmg}` : (isCrit ? `💥 暴擊 -${dmg}!` : `-${dmg}`)))));
                damageEnemy(e, baseHit, hitLabel, owner, false, { rpgDmg: dmg, isCrit: isCrit || isBookOpen || isVentBreak || isHgOpen || isHhOpen, source: 'contra' });
                spawnParticles(pr.x, pr.y, (isHgClosed || isHhShell || isBookSealed) ? '#94a3b8' : (isBookOpen ? '#fde047' : (pr.color || '#fde047')), isBookOpen ? 9 : 6, true);
                if (!pr.pierce) { consumed = true; break; }
              }
            }
          }
          if (consumed) projectiles.splice(i, 1);
          continue;
        }
        if (pr.weaponMode) {
          const cfg = pr.weaponCfg || (pr.weaponKey && HERO_WEAPONS[pr.weaponKey]) || {};
          pr.age = (pr.age || 0) + dt;
          pr.animTime = (pr.animTime || 0) + dt;

          if (pr.weaponMode === 'arcBomb') {
            pr.vy += GRAVITY * 0.7 * dt;
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            const hitFloor = (!isOverPit(pr.x) && pr.y + pr.r >= GROUND_Y) ||
              platforms.some((pl) => pr.x > pl.x && pr.x < pl.x + pl.w && pr.vy > 0 && pr.y + pr.r >= pl.y && pr.y < pl.y + 18);
            if (hitFloor) {
              triggerHero1SolarBlast(pr);
              pr.life = 0;
            }
          } else if (pr.weaponMode === 'sineWave' || pr.weaponMode === 'dualHelix') {
            pr.x += pr.vx * dt;
            pr.y = pr.originY + Math.sin(pr.age * cfg.waveFreq + (pr.phaseOffset || 0)) * cfg.waveAmp;
          } else if (pr.weaponMode === 'homing') {
            let target = null, bestD = 540;
            for (const en of enemies) {
              if (!en || en.dead || en.dying || en.shellState === 'carried' || en.inWarpPipe) continue;
              const d = Math.hypot(en.x - pr.x, (en.y - en.h * 0.5) - pr.y);
              if (d < bestD) { bestD = d; target = en; }
            }
            if (target) {
              const want = Math.atan2((target.y - target.h * 0.5) - pr.y, target.x - pr.x);
              const cur = Math.atan2(pr.vy, pr.vx);
              let diff = want - cur;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const nextA = cur + Math.max(-cfg.turnRate * dt, Math.min(cfg.turnRate * dt, diff));
              pr.vx = Math.cos(nextA) * cfg.speed;
              pr.vy = Math.sin(nextA) * cfg.speed;
            }
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
          } else if (pr.weaponMode === 'expandWave') {
            pr.x += pr.vx * dt;
            pr.scale = Math.min(cfg.maxScale || 1.9, 1 + pr.age * 1.15);
            pr.r = (pr.baseR || 22) * pr.scale;
          } else if (pr.weaponMode === 'boomerang' || pr.weaponMode === 'hoverBoom') {
            const dist = Math.abs(pr.x - pr.originX);
            if (!pr.returnPhase) {
              if (dist >= (cfg.maxDist || 420)) {
                if (pr.weaponMode === 'hoverBoom' && pr.hoverTimer < (cfg.hoverSec || 0.5)) {
                  pr.hoverTimer += dt;
                  pr.tickTimer += dt;
                  if (pr.tickTimer >= (cfg.tickSec || 0.22)) { pr.tickTimer = 0; pr.hitIds.clear(); }
                } else {
                  pr.returnPhase = true;
                  pr.hitIds.clear();
                }
              } else {
                pr.x += pr.vx * dt;
              }
            } else if (pr.owner && !pr.owner.koPlaying) {
              const ow = pr.owner;
              const dx = ow.x - pr.x, dy = (ow.y - 44) - pr.y;
              const d = Math.hypot(dx, dy) || 1;
              pr.vx = (dx / d) * cfg.speed * 1.18;
              pr.vy = (dy / d) * cfg.speed * 1.18;
              pr.x += pr.vx * dt;
              pr.y += pr.vy * dt;
              if (d < 36) {
                caughtByOwner = true;
                if (cfg.catchSp) {
                  ow.energy = Math.min(100, (ow.energy || 0) + cfg.catchSp);
                  addFloatText(ow.x, ow.y - 84, `⌚ 接盾充能 +${cfg.catchSp}%`, '#4ade80');
                  updateHud();
                }
              }
            }
            if (cfg.petalTrail && particles.length < (IS_MOBILE_BROWSER ? 130 : 200) && Math.random() < 0.35) {
              particles.push({ x: pr.x, y: pr.y + (Math.random() - 0.5) * 18, vx: -pr.vx * 0.08, vy: 28, size: 5, color: '#c084fc', life: 0.32, maxLife: 0.32 });
            }
          } else {
            // heavyBreak (喬喬) / shieldWall (榕妹妹)
            pr.x += pr.vx * dt;
            pr.y += (pr.vy || 0) * dt;
            if (cfg.tickSec) {
              pr.tickTimer += dt;
              if (pr.tickTimer >= cfg.tickSec) { pr.tickTimer = 0; pr.hitIds.clear(); }
            }
          }

          // 佑佑光盾 & 榕妹妹愛心環：抵消敵方彈幕
          if (pr.blockBullets && bossAttacks.length > 0) {
            for (let bi = bossAttacks.length - 1; bi >= 0; bi--) {
              const ba = bossAttacks[bi];
              if (ba.kind === 'goldFish' || ba.kind === 'goldBubble') continue;
              if (Math.hypot(pr.x - ba.x, pr.y - ba.y) < pr.r + (ba.r || 14) + 12) {
                bossAttacks.splice(bi, 1);
                score += 40;
                spawnParticles(ba.x, ba.y, cfg.color || '#38bdf8', 8, true);
                addFloatText(ba.x, ba.y - 16, '🛡️ 擋彈！', '#7dd3fc');
              }
            }
          }
        } else if (pr.kind === 'laser' || pr.kind === 'beam' || pr.kind === 'magicCoin') {
          if (pr.isRelayBaton) {
            pr.animTime = (pr.animTime || 0) + dt;
            pr.orbitTime = (pr.orbitTime || 0) + dt;
            const dDir = pr.dir || (pr.vx >= 0 ? 1 : -1);
            const dur = Math.max(0.4, pr.orbitDur || 1.28);
            const rx = pr.rx || 240;
            const ry = pr.ry || 80;
            const arcSign = pr.arcSign || 1;
            const theta = Math.min(Math.PI * 2, (pr.orbitTime / dur) * Math.PI * 2);

            // 動態錨點追蹤：去程微幅跟隨維持流暢橢圓，回程緊密鎖定主角雙手確保精準接棒！
            const ow = pr.owner;
            if (ow && !ow.koPlaying && !ow.inBubble) {
              const owDims = getPlayerDims(ow);
              const tx = ow.x + dDir * 12;
              const ty = ow.y - owDims.h * 0.55;
              const followRate = theta >= Math.PI ? 11.5 : 3.2;
              const alpha = Math.min(1, dt * followRate);
              pr.anchorX = (pr.anchorX ?? pr.x) + (tx - (pr.anchorX ?? pr.x)) * alpha;
              pr.anchorY = (pr.anchorY ?? pr.y) + (ty - (pr.anchorY ?? pr.y)) * alpha;
            }

            const prevX = pr.x;
            const prevY = pr.y;
            pr.x = (pr.anchorX ?? pr.x) + dDir * rx * (1 - Math.cos(theta));
            pr.y = (pr.anchorY ?? pr.y) - arcSign * ry * Math.sin(theta);
            pr.vx = (pr.x - prevX) / Math.max(0.001, dt);
            pr.vy = (pr.y - prevY) / Math.max(0.001, dt);

            // 抵達最遠端頂點（theta >= π）：重置命中清單並爆出藍金雷光，展開迴旋第二段貫穿！
            if (theta >= Math.PI && !pr.returnPhase) {
              pr.returnPhase = true;
              pr.hitIds = new Set();
              const isBig = !!(pr.isUltMegaBaton || pr.isUltBaton || pr.isGiantBaton);
              spawnParticles(pr.x, pr.y, '#38bdf8', isBig ? 14 : 7, true);
              spawnParticles(pr.x, pr.y, '#fde047', isBig ? 10 : 5);
              if (pr.isUltMegaBaton) {
                shockwaves.push({ x: pr.x, y: pr.y, r: 22, maxR: 165, alpha: 0.9, color: '#fde047' });
              }
            }

            // 巨大化接力棒可斬碎沿途魔王彈幕並加分！
            if (pr.clearsBossAttacks && bossAttacks.length > 0) {
              for (let bi = bossAttacks.length - 1; bi >= 0; bi--) {
                const ba = bossAttacks[bi];
                if (ba.kind === 'goldFish' || ba.kind === 'goldBubble') continue;
                if (Math.hypot(pr.x - ba.x, pr.y - ba.y) < pr.r + (ba.r || 14) + 10) {
                  bossAttacks.splice(bi, 1);
                  score += 50;
                  spawnParticles(ba.x, ba.y, '#7dd3fc', 8, true);
                }
              }
            }

            // 完成整圈橢圓（theta ≈ 2π）回到手中接棒！
            if (theta >= Math.PI * 2 - 0.04) {
              caughtByOwner = true;
              spawnParticles(pr.x, pr.y, pr.isUltMegaBaton ? '#fde047' : '#7dd3fc', pr.isUltMegaBaton ? 16 : 8, true);
            } else if (particles.length < (IS_MOBILE_BROWSER ? 130 : 220) && Math.random() < (pr.isUltMegaBaton ? 0.72 : 0.46)) {
              const pSpread = pr.isUltMegaBaton ? 34 : (pr.isUltBaton ? 22 : 12);
              particles.push({
                x: pr.x + (Math.random() - 0.5) * pSpread,
                y: pr.y + (Math.random() - 0.5) * pSpread,
                vx: -pr.vx * 0.06,
                vy: (Math.random() - 0.5) * 45,
                size: pr.isUltMegaBaton ? 8 : (pr.returnPhase ? 6 : 5),
                color: Math.random() < 0.5 ? '#38bdf8' : '#fde047',
                life: 0.22, maxLife: 0.22
              });
            }
          } else {
            pr.x += pr.vx * dt;
            pr.y += (pr.vy || 0) * dt;
          }
          if (pr.isSonicBolt && particles.length < (IS_MOBILE_BROWSER ? 130 : 220) && Math.random() < 0.42) {
            particles.push({
              x: pr.x - Math.sign(pr.vx || 1) * 16,
              y: pr.y + (Math.random() - 0.5) * 10,
              vx: -pr.vx * 0.08,
              vy: (Math.random() - 0.5) * 40,
              size: 5,
              color: Math.random() < 0.5 ? '#38bdf8' : '#fde047',
              life: 0.18, maxLife: 0.18
            });
          }
          if (pr.kind === 'magicCoin') {
            pr.animTime = (pr.animTime || 0) + dt;
            if (particles.length < (IS_MOBILE_BROWSER ? 130 : 220) && Math.random() < (pr.isUltMegaCoin ? 0.5 : 0.28)) {
              particles.push({
                x: pr.x - Math.sign(pr.vx || 1) * 10,
                y: pr.y + (Math.random() - 0.5) * 12,
                vx: -pr.vx * 0.1,
                vy: -18 - Math.random() * 20,
                size: pr.isUltMegaCoin ? 7 : 5,
                color: (pr.isGiantCoin || pr.isUltMegaCoin) ? (Math.random() < 0.5 ? '#e879f9' : '#fde047') : '#fde047',
                life: 0.22, maxLife: 0.22
              });
            }
            // 大招巨型硬幣可清除沿途魔王彈幕！
            if (pr.clearsBossAttacks && bossAttacks.length > 0) {
              for (let bi = bossAttacks.length - 1; bi >= 0; bi--) {
                const ba = bossAttacks[bi];
                if (Math.hypot(pr.x - ba.x, pr.y - ba.y) < pr.r + (ba.r || 14) + 8) {
                  bossAttacks.splice(bi, 1);
                  score += 50;
                  spawnParticles(ba.x, ba.y, '#fde047', 8, true);
                }
              }
            }
            // 水管反彈跳彈（非貫穿型硬幣）
            if (!pr.pierce) {
              for (const p of pipes) {
                if (pr.y > GROUND_Y - p.h && pr.x + pr.r > p.x && pr.x - pr.r < p.x + p.w) {
                  pr.vx = -pr.vx;
                  pr.x = pr.vx > 0 ? (p.x + p.w + pr.r + 2) : (p.x - pr.r - 2);
                  pr.bounces--;
                  pr.pingStep = (pr.pingStep || 0) + 1;
                  playCoinPingSfx(pr.pingStep);
                  spawnParticles(pr.x, pr.y, '#fde047', 6);
                }
              }
            }
          }
        } else {
          pr.vy += GRAVITY * 0.72 * dt;
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;

          if (pr.isVolleyBall) {
            pr.animTime = (pr.animTime || 0) + dt;
            if (particles.length < (IS_MOBILE_BROWSER ? 130 : 220) && Math.random() < 0.35) {
              particles.push({
                x: pr.x - Math.sign(pr.vx || 1) * 14,
                y: pr.y + (Math.random() - 0.5) * 10,
                vx: -pr.vx * 0.12,
                vy: -25 - Math.random() * 25,
                size: 6,
                color: Math.random() < 0.5 ? '#fde047' : '#f97316',
                life: 0.24, maxLife: 0.24
              });
            }
          }
          if (!isOverPit(pr.x) && pr.y + pr.r >= GROUND_Y) {
            pr.y = GROUND_Y - pr.r;
            pr.vy = pr.isVolleyBall ? -440 : -380;
            pr.bounces--;
            if (pr.isVolleyBall) spawnParticles(pr.x, GROUND_Y - 4, '#fb923c', 5);
          }
          for (const p of platforms) {
            if (pr.x > p.x && pr.x < p.x + p.w && pr.vy > 0 && pr.y + pr.r >= p.y && pr.y < p.y + 18) {
              pr.y = p.y - pr.r;
              pr.vy = pr.isVolleyBall ? -415 : -360;
              pr.bounces--;
              if (pr.isVolleyBall) spawnParticles(pr.x, p.y - 2, '#fb923c', 5);
            }
          }
          for (const p of pipes) {
            if (pr.y > GROUND_Y - p.h && pr.x + pr.r > p.x && pr.x - pr.r < p.x + p.w) {
              pr.vx = -pr.vx;
              pr.x = pr.vx > 0 ? (p.x + p.w + pr.r + 1) : (p.x - pr.r - 1);
              pr.bounces--;
            }
          }
        }

        let hit = false;
        for (const pp of piranhaPlants) {
          if (pp.dead || pp.rise <= 0.15) continue;
          const topY = pp.baseY - pp.h * pp.rise;
          if (Math.abs(pr.x - pp.x) < pp.w * 0.5 + pr.r && pr.y > topY && pr.y < pp.baseY) {
            pp.dead = true;
            score += 200;
            playSfx('stomp');
            spawnParticles(pp.x, topY + 20, '#ef4444', 12, true);
            addFloatText(pp.x, topY, '🔥 消滅食人花！+200', '#fde047');
            updateHud();
            if (!pr.pierce) { hit = true; break; }
          }
        }

        if (!hit && (currentStage === 17 || currentStage === 18 || currentStage === 19 || currentStage === 23 || currentStage === 25)) {
          for (const bb of bulletBills) {
            if (bb.dead || bb.reversed) continue;
            if (Math.abs(pr.x - bb.x) < bb.w * 0.5 + pr.r && Math.abs(pr.y - bb.y) < bb.h * 0.5 + pr.r) {
              playSfx('shell');
              spawnParticles(pr.x, pr.y, '#cbd5e1', 6);
              hit = true;
              break;
            }
          }
        }

        if (!hit) for (const e of enemies) {
          if (e.dead || e.dying || e.shellState === 'carried' || e.inWarpPipe) continue;
          if (pr.hitIds && pr.hitIds.has(e.id)) continue;
          if (Math.abs(pr.x - e.x) < e.w * 0.55 + pr.r && pr.y > e.y - e.h && pr.y < e.y) {
            const isFireproof = (e.def.fireproof || (e.fireproofArmor && w4_2ArmorBreakTimer <= 0));
            if (isFireproof && pr.kind === 'fireball' && !pr.pierce) {
              playSfx('shell');
              spawnParticles(pr.x, pr.y, '#94a3b8', 8);
              addFloatText(e.x, e.y - e.h - 14, e.def.tier === 'boss' ? '🛡️ 防炎黑甲！頂干擾磚或踢黑甲殼！' : '🛡️ 防炎黑甲！用踩的！', '#cbd5e1');
              hit = true;
              break;
            }
            const pProjStats = getPlayerCombatStats(pr.owner || players[0]);
            const eProjStats = ensureEnemyRpgStats(e);
            const skillMult = pr.weaponCfg ? (pr.weaponCfg.mult || 1.1) : (pr.isUltMegaCoin ? 1.8 : (pr.isUltMegaBaton ? (pr.returnPhase ? 1.85 : 1.65) : (pr.isUltBaton ? (pr.returnPhase ? 1.52 : 1.38) : (pr.isGiantCoin ? 1.45 : (pr.isRelayBaton ? (pr.returnPhase ? (pr.isGiantBaton ? 1.42 : 1.28) : (pr.isGiantBaton ? 1.28 : 1.16)) : (pr.isSonicBolt ? 1.22 : (pr.kind === 'laser' ? 1.15 : (pr.isVolleyBall ? 1.2 : 1.05))))))));
            const { dmg: projRpgDmg, isCrit: projCrit } = calcRpgDamage(pProjStats.atk * skillMult + (pr.bonusDmg || 0) * 6, eProjStats.def, pProjStats.crit);
            const hitLabel = pr.weaponCfg
              ? `${pr.weaponCfg.icon || '✨'}${projCrit ? '💥' : ''} -${projRpgDmg}`
              : (pr.kind === 'magicCoin'
                ? (pr.isUltMegaCoin ? `🪙⚡ 巨幣貫穿 -${projRpgDmg}!` : (pr.isGiantCoin ? `🪙✨ 暴擊巨幣 -${projRpgDmg}!` : `🪙 -${projRpgDmg}`))
                : (pr.isRelayBaton ? (pr.isUltMegaBaton ? `⚡💥 巨棒貫穿 -${projRpgDmg}!` : (pr.returnPhase ? `⚡🔁 迴旋 -${projRpgDmg}` : `⚡ 接力 -${projRpgDmg}`)) : (pr.isSonicBolt ? `⚡ -${projRpgDmg}` : (pr.kind === 'laser' ? `🖌️ -${projRpgDmg}`
                  : (pr.kind === 'beam' ? `🧲 -${projRpgDmg}` : (pr.isVolleyBall ? `🏐🔥 -${projRpgDmg}` : (projCrit ? `🔥 暴擊 -${projRpgDmg}!` : `🔥 -${projRpgDmg}`)))))));
            const wasAlive = !e.dead && !e.dying;
            const hitFromBehind = ((pr.isRelayBaton || pr.weaponMode === 'boomerang' || pr.weaponMode === 'hoverBoom') && pr.returnPhase) || (Math.sign(pr.vx || 1) === Math.sign(e.facing || 1));
            damageEnemy(e, 1, hitLabel, pr.owner, false, { rpgDmg: projRpgDmg, isCrit: projCrit, source: 'ranged', fromBehind: hitFromBehind, breakShield: !!pr.breakShield });
            spawnParticles(pr.x, pr.y, pr.color || '#f97316', pr.isUltMegaCoin ? 16 : 10, true);

            if (pr.weaponCfg) {
              const wCfg = pr.weaponCfg;
              if (wCfg.aoeRadius) triggerHero1SolarBlast(pr, e);
              if (wCfg.charmSec && !e.dead && !e.dying) {
                e.charmTimer = Math.max(e.charmTimer || 0, wCfg.charmSec);
                if (pr.owner && wCfg.bonusSp) {
                  pr.owner.energy = Math.min(100, (pr.owner.energy || 0) + wCfg.bonusSp);
                  updateHud();
                }
              }
              if (wCfg.stunSec && !e.dead && !e.dying) {
                e.stunTimer = Math.max(e.stunTimer || 0, wCfg.stunSec);
              }
              if (wCfg.knockback && e.def.tier !== 'boss' && !e.dead && !e.dying) {
                e.x += Math.sign(pr.vx || pr.dir || 1) * wCfg.knockback;
              }
            }

            // 宸巨大化蒼雷接力棒命中敵人時炸出藍金雷電衝擊波！
            if (pr.isRelayBaton && (pr.isUltMegaBaton || pr.isUltBaton || pr.isGiantBaton)) {
              shockwaves.push({
                x: pr.x, y: pr.y,
                r: 12,
                maxR: pr.isUltMegaBaton ? 140 : 92,
                alpha: 0.85,
                color: pr.returnPhase ? '#fde047' : '#38bdf8'
              });
            }

            // 小晴六芒星魔法硬幣專屬效果：巨幣衝擊波＋點石成金掉幣＋自動鎖敵跳彈！
            if (pr.kind === 'magicCoin') {
              if (pr.isGiantCoin || pr.isUltMegaCoin) {
                shockwaves.push({ x: pr.x, y: pr.y, r: 10, maxR: pr.isUltMegaCoin ? 120 : 88, alpha: 0.85, color: pr.isUltMegaCoin ? '#fde047' : '#c084fc' });
              }
              const coinOwner = pr.owner;
              if (coinOwner && (coinOwner.coinBonusEarned || 0) < 25) {
                if (wasAlive && (e.dead || e.dying)) {
                  coinOwner.coinBonusEarned = (coinOwner.coinBonusEarned || 0) + 1;
                  coinCount++;
                  addFloatText(e.x, e.y - e.h - 24, '🪙 點石成金 +1 幣！', '#fde047');
                  updateHud();
                } else if (e.def.tier === 'boss') {
                  coinOwner.coinBossHits = (coinOwner.coinBossHits || 0) + 1;
                  if (coinOwner.coinBossHits % 5 === 0) {
                    coinOwner.coinBonusEarned = (coinOwner.coinBonusEarned || 0) + 1;
                    coinCount++;
                    addFloatText(e.x, e.y - e.h - 28, '🪙 震落魔王金幣 +1！', '#fde047');
                    updateHud();
                  }
                }
              }
            }

            if (pr.pierce && pr.hitIds) {
              pr.hitIds.add(e.id);
            } else if (pr.kind === 'magicCoin' && (pr.ricochetsLeft || 0) > 0) {
              if (!pr.hitIds) pr.hitIds = new Set();
              pr.hitIds.add(e.id);
              pr.ricochetsLeft--;
              pr.pingStep = (pr.pingStep || 0) + 1;
              playCoinPingSfx(pr.pingStep);
              // 鎖定最近下一隻未命中的敵人進行彈射
              let nextTarget = null;
              let bestDist = 440;
              for (const other of enemies) {
                if (!other || other === e || other.dead || other.dying || other.shellState === 'carried' || other.inWarpPipe) continue;
                if (pr.hitIds.has(other.id)) continue;
                const d = Math.hypot(other.x - pr.x, (other.y - other.h * 0.5) - pr.y);
                if (d < bestDist) {
                  bestDist = d;
                  nextTarget = other;
                }
              }
              if (nextTarget) {
                const ang = Math.atan2((nextTarget.y - nextTarget.h * 0.5) - pr.y, nextTarget.x - pr.x);
                const spd = Math.max(580, Math.hypot(pr.vx, pr.vy || 0));
                pr.vx = Math.cos(ang) * spd;
                pr.vy = Math.sin(ang) * spd;
                addFloatText(pr.x, pr.y - 18, '✨ 跳彈！', '#fde047');
              } else {
                // 附近無其他敵人則斜向反彈繼續巡航
                pr.vx = -pr.vx * 0.92;
                pr.vy = -120;
              }
              break;
            } else {
              hit = true;
              break;
            }
          }
        }

        const isBoomProj = !!(pr.isRelayBaton || pr.weaponMode === 'boomerang' || pr.weaponMode === 'hoverBoom');
        const offMarginL = isBoomProj ? 320 : 180;
        const offMarginR = isBoomProj ? 420 : 220;
        const offScreen = (pr.x < camX - offMarginL || pr.x > camX + VIEW_W + offMarginR);
        if (caughtByOwner || hit || pr.life <= 0 || pr.bounces < 0 || pr.y > VIEW_H + 80 || offScreen) {
          const needAmmoSync = !!pr.fromFireFlower;
          const ammoOwner = pr.owner;
          projectiles.splice(i, 1);
          if (needAmmoSync && ammoOwner) syncFireAmmoBadge(ammoOwner);
        }
      }
    }

    function updateParticlesAndTexts(dt) {
      for (let i = meleeSlashes.length - 1; i >= 0; i--) {
        meleeSlashes[i].life -= dt;
        if (meleeSlashes[i].life <= 0) meleeSlashes.splice(i, 1);
      }
      const isMassPerf = (typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode());
      const maxSw = isMassPerf ? 4 : 24;
      if (shockwaves.length > maxSw) shockwaves.splice(0, shockwaves.length - maxSw);
      if (isMassPerf) {
        if (particles.length > 45) particles.splice(0, particles.length - 45);
        if (floatTexts.length > 6) floatTexts.splice(0, floatTexts.length - 6);
        if (meleeSlashes.length > 6) meleeSlashes.splice(0, meleeSlashes.length - 6);
      }
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 420 * dt;
        sw.alpha -= dt * 1.9;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) shockwaves.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.vy += 620 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.life -= dt;
        ft.y += ft.vy * dt;
        if (ft.life <= 0) floatTexts.splice(i, 1);
      }
    }

    function startFlagSequence(winner = players[0], fromRemote = false) {
      if (gameState === 'flag' || gameState === 'win') return;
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

      if (onlineCoop.inMatch && !fromRemote) {
        broadcastCoopAction('flagWin', {
          stage: currentStage,
          y: Math.round(winner ? winner.y : GROUND_Y),
          score,
          coinCount,
          timeLeft: Math.max(0, Math.round(timeLeft)),
          winnerName: winner ? (winner.displayName || winner.hero.name) : ''
        });
      }

      gameState = 'flag';
      flagAnim.active = true;
      flagAnim.phase = 'slide';
      flagAnim.flagY = 165;
      flagAnim.timer = 0;
      flagAnim.fwTimer = 0;

      players.forEach((p, idx) => {
        p.inBubble = false;
        p.koPlaying = false;
        p.quizShield = false;
        p.crouching = false;
        p.crouchLerp = 0;
        p.x = FLAG_X - 10 - idx * 36;
        p.vx = 0;
        p.vy = 0;
        p.facing = 1;
      });

      const grabRatio = Math.max(0.2, Math.min(1, (GROUND_Y - winner.y) / 360));
      const flagBonus = Math.round(grabRatio * 1000);
      const timeBonus = Math.max(0, Math.ceil(timeLeft)) * 10;
      score += flagBonus + timeBonus;
      updateHud();

      playSuccessMusic();
      playSfx('flag');
      addFloatText(FLAG_X, winner.y - 60, `🇹🇼 拉下國旗！+${flagBonus}`, '#fde047');
      addFloatText(FLAG_X, winner.y - 96, `⏱️ 時間獎勵 +${timeBonus}`, '#4ade80');
    }

    function updateFlagAnim(dt) {
      camX += (Math.min(LEVEL_WIDTH - VIEW_W, FLAG_X - 420) - camX) * Math.min(1, dt * 4);
      if (flagAnim.phase === 'slide') {
        flagAnim.flagY = Math.min(GROUND_Y - 76, flagAnim.flagY + 260 * dt);
        let allDown = true;
        for (const p of players) {
          p.y = Math.min(GROUND_Y, p.y + 260 * dt);
          if (p.y < GROUND_Y) allDown = false;
        }
        if (allDown && flagAnim.flagY >= GROUND_Y - 76) {
          flagAnim.phase = 'walk';
        }
      } else if (flagAnim.phase === 'walk') {
        for (const p of players) {
          p.vx = 170;
          p.x += p.vx * dt;
          p.runTime += dt * 9.5;
          p.facing = 1;
        }
        const endLmCfg = CAMPUS_LANDMARKS[currentLandmarks.end] || CAMPUS_LANDMARKS.stage;
        const hasEndLm = !!(spriteCache.landmarks && spriteCache.landmarks[endLmCfg.key]);
        const walkTargetX = hasEndLm ? (CASTLE_X + endLmCfg.walkOffset) : (CASTLE_X + 70);
        if (players[0].x >= walkTargetX) {
          for (const p of players) p.vx = 0;
          flagAnim.phase = 'fireworks';
          flagAnim.timer = 2.4;
        }
      } else if (flagAnim.phase === 'fireworks') {
        flagAnim.timer -= dt;
        flagAnim.fwTimer -= dt;
        if (flagAnim.fwTimer <= 0) {
          flagAnim.fwTimer = 0.42;
          const fx = CASTLE_X - 80 + Math.random() * 280;
          const fy = 150 + Math.random() * 180;
          const cols = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc'];
          spawnParticles(fx, fy, cols[Math.floor(Math.random() * cols.length)], 22, true);
          playSfx('firework');
        }
        if (flagAnim.timer <= 0) {
          const heroNames = players.map((p) => p.hero.name).join(' 與 ');
          const endLmName = (CAMPUS_LANDMARKS[currentLandmarks.end] || CAMPUS_LANDMARKS.stage).name;
          showEndModal(true, `${heroNames} 成功擊敗大魔王並拉下國旗，平安抵達東勢國小「${endLmName}」！`);
        }
      }
    }

    /* ================================================================
       SECTION 9B: 隱藏金幣水管密室（向日葵秘密金庫）
       ================================================================ */
    function enterBonusRoom(pipe) {
      pipe.entered = true;
      bonusRoom.active = true;
      bonusRoom.timer = 12.0;
      bonusRoom.returnX = pipe.x + pipe.w / 2;
      bonusRoom.returnY = (pipe.baseY !== undefined ? pipe.baseY : GROUND_Y) - pipe.h;
      bonusRoom.pipeRef = pipe;
      bonusRoom.underwater = !!pipe.underwaterBonus;
      bonusRoom.coins = [];

      // 排列 24 枚向日葵拱形金幣
      for (let i = 0; i < 8; i++) {
        bonusRoom.coins.push({ x: 260 + i * 86, y: GROUND_Y - 52, r: 17, collected: false, bob: i * 0.5 });
        bonusRoom.coins.push({ x: 260 + i * 86, y: GROUND_Y - 148 - Math.sin((i / 7) * Math.PI) * 70, r: 17, collected: false, bob: i * 0.7 });
      }
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        bonusRoom.coins.push({ x: 640 + Math.cos(ang) * 95, y: 270 + Math.sin(ang) * 70, r: 17, collected: false, bob: i * 0.4 });
      }
      bonusRoom.qblock = { x: 616, y: 416, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0 };

      players.forEach((p, idx) => {
        if (!p.koPlaying) {
          p.inBubble = false;
          p.x = 130 + idx * 56;
          p.y = GROUND_Y;
          p.vx = 0;
          p.vy = 0;
          p.onGround = true;
          p.jumpsLeft = p.maxJumps;
        }
      });
      playSfx('pipe');
      flashAlpha = 0.6;
      showToast(bonusRoom.underwater ? '🌊 潛入 5-2 秘密海底珊瑚金庫！限時 12 秒狂吃金幣！' : '🌟 發現向日葵秘密金庫！限時 12 秒狂吃金幣！');
    }

    function exitBonusRoom() {
      bonusRoom.active = false;
      players.forEach((p, idx) => {
        if (!p.koPlaying) {
          p.x = bonusRoom.returnX - idx * 36;
          p.y = bonusRoom.returnY - 24;
          p.vx = 0;
          p.vy = -340;
          p.invulnTimer = 2.2;
          p.jumpsLeft = p.maxJumps;
        }
      });
      playSfx('pipe');
      flashAlpha = 0.55;
      showToast('🚀 滿載而歸！回到東勢國小操場！');
    }

    function updateBonusRoom(dt) {
      bonusRoom.timer -= dt;
      if (bonusRoom.timer <= 0) {
        exitBonusRoom();
        return;
      }
      if (bonusRoom.qblock && bonusRoom.qblock.bumpY < 0) {
        bonusRoom.qblock.bumpY = Math.min(0, bonusRoom.qblock.bumpY + 95 * dt);
      }

      for (const p of getAlivePlayers()) {
        if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
        const pk = playerKeys[p.slot];
        const pj = joyInputs[p.slot];
        const moveAxis = (pk.right ? 1 : 0) - (pk.left ? 1 : 0) + (Math.abs(pj.x) > 0.15 ? pj.x : 0);
        const clampedMove = Math.max(-1, Math.min(1, moveAxis));
        p.vx = clampedMove * 365;
        if (Math.abs(clampedMove) > 0.1) {
          p.facing = clampedMove > 0 ? 1 : -1;
          p.runTime += dt * 11;
        }

        const dims = getPlayerDims(p);
        const prevY = p.y;
        p.x = Math.max(46, Math.min(VIEW_W - 46, p.x + p.vx * dt));
        p.vy += GRAVITY * dt;
        if (p.hero.key === 'hero1' && !p.onGround && p.vy > 150 && p.isHoldingJump) p.vy = Math.min(p.vy, 175);
        p.y += p.vy * dt;
        p.onGround = false;

        if (p.y >= GROUND_Y) {
          p.y = GROUND_Y;
          p.vy = 0;
          p.onGround = true;
        }

        // 秘密金庫中的問號磚
        const blk = bonusRoom.qblock;
        if (blk && p.x + dims.w * 0.46 > blk.x && p.x - dims.w * 0.46 < blk.x + blk.w) {
          const bBumpH = Math.min(dims.h, 96);
          if (p.vy >= 0 && prevY <= blk.y + 14 && p.y >= blk.y) {
            p.y = blk.y; p.vy = 0; p.onGround = true;
          } else if (p.vy < 0 && (((prevY - bBumpH) >= blk.y + blk.h - 26 && (p.y - bBumpH) <= blk.y + blk.h + 4) || (!blk.used && prevY >= blk.y + blk.h + 18 && (p.y - dims.h) <= blk.y + blk.h + 6))) {
            p.y = Math.min(GROUND_Y, blk.y + blk.h + bBumpH); p.vy = 60;
            hitBlockFromBelow(blk, p);
          }
        }

        if (p.onGround) {
          p.jumpsLeft = p.maxJumps;
          p.coyoteTimer = 0.11;
          if (p.jumpBufferTimer > 0) doJump(p);
        }

        // 呈呈磁鐵在金庫中也有效
        if (p.hero.key === 'hero3') {
          for (const c of bonusRoom.coins) {
            if (c.collected) continue;
            const dx = p.x - c.x, dy = (p.y - dims.h * 0.5) - c.y;
            const d = Math.hypot(dx, dy);
            if (d > 4 && d < 220) { c.x += (dx / d) * 340 * dt; c.y += (dy / d) * 340 * dt; }
          }
        }

        for (const c of bonusRoom.coins) {
          if (c.collected) continue;
          if (Math.hypot(p.x - c.x, (p.y - dims.h * 0.5) - c.y) < dims.w * 0.55 + c.r) {
            c.collected = true;
            coinCount++;
            score += 60;
            p.energy = Math.min(100, p.energy + (p.hero.key === 'hero3' ? 2.2 : 1.5));
            playSfx('coin');
            spawnParticles(c.x, c.y, '#facc15', 7);
            updateHud();
          }
        }

        // 走到右側出口水管提早返回
        if (p.x >= 1110) {
          exitBonusRoom();
          return;
        }
      }
    }

    function drawBonusRoom(nowSec) {
      const isWater = !!bonusRoom.underwater;
      // 背景（5-2 銀水管為深海珊瑚金庫，其餘為深藍星空金庫）
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      if (isWater) {
        grad.addColorStop(0, '#0369a1');
        grad.addColorStop(1, '#082f49');
      } else {
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e1b4b');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      if (isWater) {
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 2;
        for (let b = 0; b < 18; b++) {
          const bx = ((b * 79 + Math.sin(nowSec * 2 + b) * 22) % VIEW_W + VIEW_W) % VIEW_W;
          const by = ((VIEW_H - ((nowSec * (36 + (b % 4) * 12) + b * 67) % VIEW_H)));
          ctx.beginPath();
          ctx.arc(bx, by, 4 + (b % 4) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 背景大徽章
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.font = '900 220px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isWater ? '🐠' : '🌻', VIEW_W / 2, 390);
      ctx.restore();

      // 金庫地面
      ctx.fillStyle = isWater ? '#15803d' : '#b45309';
      ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
      ctx.fillStyle = isWater ? '#4ade80' : '#facc15';
      ctx.fillRect(0, GROUND_Y, VIEW_W, 10);

      // 頂部倒數提示
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = isWater ? '#38bdf8' : '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(VIEW_W / 2 - 235, 86, 470, 46, 999);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isWater ? '#7dd3fc' : '#fde047';
      ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${isWater ? '🌊 5-2 秘密海底珊瑚金庫' : '🌟 向日葵秘密金庫'}｜剩餘 ${Math.max(0, Math.ceil(bonusRoom.timer))} 秒`, VIEW_W / 2, 117);
      ctx.restore();

      // 金庫問號磚
      const blk = bonusRoom.qblock;
      if (blk) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(blk.used ? blockTextures.used : blockTextures.qblock, blk.x, blk.y + blk.bumpY, blk.w, blk.h);
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(blk.x, blk.y + blk.bumpY, blk.w, blk.h);
        ctx.imageSmoothingEnabled = true;
      }

      // 金庫金幣
      for (const c of bonusRoom.coins) {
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

      // 右側出口水管
      const ex = 1130;
      const topY = GROUND_Y - 108;
      if (spriteCache.pipe && spriteCache.pipe.frames && spriteCache.pipe.frames.length > 0) {
        const sp = spriteCache.pipe;
        const fr = sp.frames[pickPipeFrameIndex(108, sp.frames.length)] || sp.frames[0];
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sp.img, fr.sx, fr.sy, fr.sw, fr.sh, ex, topY, 80, 110);
        ctx.restore();
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 3.5;
        ctx.fillRect(ex + 6, topY + 26, 68, 82);
        ctx.strokeRect(ex + 6, topY + 26, 68, 82);
        ctx.fillRect(ex, topY, 80, 28);
        ctx.strokeRect(ex, topY, 80, 28);
      }
      ctx.fillStyle = '#fde047';
      ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚪 出口 ➡', ex + 40, topY - 14);

      // 繪製金庫內的玩家（使用 camX = 0 暫存）
      const savedCam = camX;
      camX = 0;
      drawPlayer(nowSec);
      drawProjectilesAndFx(nowSec);
      camX = savedCam;
    }

    // =========================================================================
    // 📺 VIP 實況觀戰框（思進老師 & 俊志主任 — 響應式滑入/氣泡/3.5秒自動收起）
    // =========================================================================
    window.VipLiveCam = class VipLiveCam {
      constructor(imgObj) {
        this.img = imgObj || null;
        this.visible = false;
        this.slide = 0;
        this.speaker = 'sijin';
        this.msg = '';
        this.msgTimer = 0;
        this.autoHideTimer = 0;
        this.pulseT = 0;
        this.cooldown = 0;
      }
      syncImage() {
        if ((!this.img || !this.img.complete) && window._w12Assets && window._w12Assets.vipStand) {
          this.img = window._w12Assets.vipStand;
        }
      }
      say(speaker, text, duration = 3.2, keepVisible = true) {
        this.syncImage();
        this.visible = true;
        this.speaker = speaker;
        this.msg = text;
        this.msgTimer = duration;
        this.autoHideTimer = keepVisible ? 0 : (duration + 0.3);
      }
      onBossEnter() {
        if (typeof currentStage !== 'undefined' && currentStage === 47) {
          this.say('sijin', '思進老師：「國語課本大魔王現身！快射破錯別字石牌或打斷毛筆印章掀開護盾！」', 4.0, true);
        } else if (typeof currentStage !== 'undefined' && currentStage === 46) {
          this.say('sijin', '思進老師：「警報！遺跡重裝武裝直升機降臨鐵橋！小心火神砲與地毯轟炸！」', 3.8, true);
        } else {
          this.say('sijin', '思進老師：「這台重裝叢林坦克超硬，看準油桶炸下去！」', 3.6, true);
        }
      }
      onBookSealBreak(layer) {
        this.say('junzhi', `俊志主任：「太神啦！第 ${layer || 1} 層封印破開了！趁合書芯露出狂打 2.5 倍傷害！」`, 3.6, true);
      }
      onBossHalfHp() {
        if (typeof currentStage !== 'undefined' && currentStage === 47) {
          this.say('junzhi', '俊志主任：「課本魔王進入下一層封印狂暴！快跳上書籤跳台閃避硃砂震波！」', 3.9, true);
        } else if (typeof currentStage !== 'undefined' && currentStage === 46) {
          this.say('junzhi', '俊志主任：「直升機狂暴冒煙啦！雙側飛彈齊射，快引爆橋面紅油桶破防！」', 3.8, true);
        } else {
          this.say('junzhi', '俊志主任：「坦克冒黑煙進入狂暴啦！小心迫擊砲與機槍！」', 3.6, true);
        }
      }
      onPlayerHurt() {
        if (!this.visible || this.cooldown > 0) return;
        this.cooldown = 3.5;
        const lines = (typeof currentStage !== 'undefined' && currentStage === 47)
          ? [
              ['sijin', '思進老師：「小心墨漬會減速！跳上金色書籤跳台最安全！」'],
              ['junzhi', '俊志主任：「打爆錯別字石牌就能破防打出 2.5 倍傷害，加油！」']
            ]
          : ((typeof currentStage !== 'undefined' && currentStage === 46)
          ? [
              ['sijin', '思進老師：「小心火箭彈與轟炸！按 E/C 丟手榴彈可以直接破盾喔！」'],
              ['junzhi', '俊志主任：「快跳上高台躲掃射，人質和木箱都會掉補給！」']
            ]
          : [
              ['sijin', '思進老師：「哎呀中彈了！跳上兩側遺跡石台躲主砲！」'],
              ['junzhi', '俊志主任：「別慌張！穩住走位，打破 UP 箱補火力！」']
            ]);
        const pick = lines[Math.floor(Math.random() * lines.length)];
        this.say(pick[0], pick[1], 2.8, true);
      }
      onQuizTrigger() {
        if (!this.visible) return;
        this.say('junzhi', '俊志主任：「關鍵答題時刻！答對就能逆轉局勢！」', 3.0, true);
      }
      onHostageRescue(teacherType) {
        if (teacherType === 'xiaowu_fake' || teacherType === true) {
          this.say('junzhi', '思進老師＆俊志主任大笑：「這是仿冒的東勢金城武，你竟然看不出來！」😂😂😂', 4.4, false);
        } else if (teacherType === 'yichen') {
          this.say('sijin', '思進老師：「太棒了！成功解救一真老師，快把補給撿起來！」', 3.2, false);
        } else if (teacherType === 'zongsheng') {
          this.say('junzhi', '俊志主任：「讚啦！宗聖老師安全脫困，補給送給你！」', 3.2, false);
        } else {
          this.say('sijin', '思進老師：「漂亮！成功解救人質，快把補給撿起來！」', 2.8, false);
        }
      }
      onVehicleMount() {
        this.say('sijin', '思進老師：「開上迷你裝甲車啦！機槍連射＋主砲轟炸，衝啊！」', 3.4, false);
      }
      onJeepEnter() {
        this.say('junzhi', '俊志主任：「小心！裝甲機槍吉普車殺過來了，用主砲或手榴彈轟爆它！」', 3.4, false);
      }
      onWin() {
        if (typeof currentStage !== 'undefined' && currentStage === 47) {
          this.say('sijin', '思進老師＆俊志主任：「完美蓋下「優」字通關封印大印！國語課本大魔王徹底封印啦！」🏆', 4.5, false);
        } else if (typeof currentStage !== 'undefined' && currentStage === 46) {
          this.say('sijin', '思進老師：「太神啦！重裝武裝直升機墜毀！鐵橋突圍大成功！」', 3.8, false);
        } else {
          this.say('sijin', '思進老師：「太神啦！遺跡重裝坦克徹底報銷！向日葵班讚！」', 3.5, false);
        }
        this.autoHideTimer = 3.5;
      }
      update(dt) {
        this.syncImage();
        this.pulseT += dt;
        if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
        if (this.msgTimer > 0) this.msgTimer = Math.max(0, this.msgTimer - dt);
        if (this.autoHideTimer > 0) {
          this.autoHideTimer -= dt;
          if (this.autoHideTimer <= 0) {
            this.autoHideTimer = 0;
            this.visible = false;
          }
        }
        const target = this.visible ? 1 : 0;
        this.slide += (target - this.slide) * Math.min(1, dt * 6.5);
        if (Math.abs(target - this.slide) < 0.005) this.slide = target;
      }
      draw(ctx, cw, ch) {
        if (this.slide <= 0.01) return;
        ctx.save();
        const scale = Math.max(0.68, Math.min(1.05, cw / 1280));
        const boxW = Math.round(230 * scale);
        const boxH = Math.round(136 * scale);
        const margin = Math.round(16 * scale);
        const targetX = cw - boxW - margin;
        const x = targetX + (1 - this.slide) * (boxW + margin + 40);
        const y = Math.round(74 * scale);

        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x - 4, y - 4, boxW + 8, boxH + 8, 12);
        else ctx.rect(x - 4, y - 4, boxW + 8, boxH + 8);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = this.speaker === 'sijin' ? '#f59e0b' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, boxW, boxH, 9);
        else ctx.rect(x, y, boxW, boxH);
        ctx.clip();
        if (this.img && this.img.complete && this.img.naturalWidth > 0) {
          ctx.drawImage(this.img, x, y, boxW, boxH);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x, y, boxW, boxH);
          ctx.fillStyle = '#f8fafc';
          ctx.font = `bold ${Math.round(14 * scale)}px sans-serif`;
          ctx.fillText('📺 思進老師 & 俊志主任 LIVE', x + 12, y + boxH * 0.55);
        }
        ctx.restore();

        const blink = Math.sin(this.pulseT * 6) > 0;
        ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
        ctx.fillRect(x + 8, y + 8, Math.round(58 * scale), Math.round(20 * scale));
        ctx.fillStyle = blink ? '#ffffff' : '#fecaca';
        ctx.font = `900 ${Math.round(11 * scale)}px sans-serif`;
        ctx.fillText('● LIVE', x + 14, y + Math.round(22 * scale));

        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(x, y + boxH - Math.round(22 * scale), boxW, Math.round(22 * scale));
        ctx.fillStyle = '#fde047';
        ctx.font = `bold ${Math.round(11 * scale)}px sans-serif`;
        ctx.fillText('🎙️ 思進老師 ＆ 俊志主任 實況轉播', x + 8, y + boxH - Math.round(7 * scale));

        if (this.msg && this.msgTimer > 0) {
          const pad = Math.round(10 * scale);
          const fontSize = Math.round(14 * scale);
          ctx.font = `bold ${fontSize}px sans-serif`;
          const maxLineW = Math.round(290 * scale);
          const chars = this.msg.split('');
          const lines = [];
          let cur = '';
          for (const ch of chars) {
            if (ctx.measureText(cur + ch).width > maxLineW) {
              lines.push(cur);
              cur = ch;
            } else {
              cur += ch;
            }
          }
          if (cur) lines.push(cur);
          const lineH = Math.round(fontSize * 1.38);
          const bw = Math.min(maxLineW + pad * 2, Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2);
          const bh = lines.length * lineH + pad * 1.6;
          const bx = Math.max(12, x - bw - Math.round(14 * scale));
          const by = y + Math.round(12 * scale);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
          ctx.strokeStyle = this.speaker === 'sijin' ? '#ea580c' : '#0284c7';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 12);
          else ctx.rect(bx, by, bw, bh);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          lines.forEach((ln, i) => {
            ctx.fillText(ln, bx + pad, by + pad + fontSize + i * lineH - 2);
          });
        }
        ctx.restore();
      }
    };

    // =========================================================================
    // 🌿 第 45 關（12-1 叢林遺跡）專屬更新邏輯（對齊引擎 projectiles 與 bossRef）
    // =========================================================================

    function dismountStage12Vehicle(p, exploded = false) {
      if (!p || !contraState || !contraState.stage12 || !contraState.stage12.vehicle) return;
      const s12 = contraState.stage12;
      const v = s12.vehicle;
      p.inSlugVehicle = false;
      v.mounted = false;
      v.driver = null;
      v.dismountCd = 0.95;
      p.vy = exploded ? -640 : -540;
      p.onGround = false;
      p.jumpsLeft = Math.max(1, p.maxJumps || 2);
      if (exploded) {
        v.destroyed = true;
        v.alive = false;
        p.invulnTimer = Math.max(p.invulnTimer || 0, 2.2);
        s12.explosions.push({ x: v.x, y: v.y - 44, r: 24, maxR: 210, life: 0.55, maxLife: 0.55 });
        if (typeof spawnParticles === 'function') {
          spawnParticles(v.x, v.y - 44, '#f97316', 28, true);
          spawnParticles(v.x, v.y - 44, '#fde047', 18, true);
        }
        if (typeof playSfx === 'function') playSfx('ult');
        if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 96, '💥 裝甲車緊急彈跳！安全脫身！', '#fde047');
      } else {
        if (typeof playSfx === 'function') playSfx('jump');
        if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 92, '🪂 帥氣跳車！', '#7dd3fc');
      }
      if (typeof updateHud === 'function') updateHud();
    }

    function explodeStage12PlayerGrenade(s12, gr) {
      const isCannon = (gr.kind === 'slugCannon');
      const cx = gr.x;
      const cy = gr.y;
      const blastR = isCannon ? 210 : 165;
      s12.explosions.push({ x: cx, y: cy, r: 18, maxR: blastR, life: 0.42, maxLife: 0.42 });
      if (typeof spawnParticles === 'function') {
        spawnParticles(cx, cy, '#f97316', isCannon ? 26 : 18, true);
        spawnParticles(cx, cy, '#fde047', isCannon ? 18 : 12, true);
      }
      if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, isCannon ? 0.28 : 0.18);
      if (typeof playSfx === 'function') playSfx('brick');

      (s12.barrels || []).forEach((bar) => {
        if (bar.exploded) return;
        if (Math.hypot((bar.x + bar.w * 0.5) - cx, (bar.y - bar.h * 0.5) - cy) < blastR + 40) {
          bar.hp = 0;
          explodeStage12Barrel(s12, bar, gr.owner);
        }
      });

      (s12.crates || []).forEach((cr) => {
        if (cr.broken) return;
        if (Math.hypot((cr.x + cr.w * 0.5) - cx, (cr.y - cr.h * 0.5) - cy) < blastR + 20) {
          cr.hp = 0;
          cr.broken = true;
          s12.pickups.push({ x: cr.x + cr.w * 0.5, y: cr.y - cr.h * 0.5, vy: -220, reward: cr.reward, life: 16 });
          if (typeof addFloatText === 'function') addFloatText(cr.x + cr.w * 0.5, cr.y - cr.h - 14, '📦 補給箱炸開！', '#fde047');
        }
      });

      (s12.soldiers || []).forEach((sol) => {
        if (sol.dead) return;
        if (Math.hypot(sol.x - cx, (sol.y - sol.h * 0.5) - cy) < blastR + 25) {
          sol.hp -= (isCannon ? 26 : 18);
          sol.flash = 0.25;
          sol.blocking = false;
          if (typeof addFloatText === 'function') addFloatText(sol.x, sol.y - sol.h - 12, sol.type === 'shield' ? '💣 炸破盾牌！' : '💣 命中！', '#fde047');
          if (sol.hp <= 0) {
            sol.dead = true;
            if (typeof score !== 'undefined') score += (sol.type === 'shield' ? 400 : 260);
            if (typeof spawnParticles === 'function') spawnParticles(sol.x, sol.y - sol.h * 0.5, '#ef4444', 14, true);
          }
        }
      });

      (s12.bunkers || []).forEach((bk) => {
        if (bk.dead) return;
        if (Math.hypot((bk.x + bk.w * 0.5) - cx, (bk.y - bk.h * 0.5) - cy) < blastR + 40) {
          bk.hp -= (isCannon ? 18 : 12);
          bk.flash = 0.22;
          if (bk.hp <= 0) {
            bk.dead = true;
            if (typeof score !== 'undefined') score += 600;
            s12.explosions.push({ x: bk.x + bk.w * 0.5, y: bk.y - bk.h * 0.5, r: 22, maxR: 165, life: 0.45, maxLife: 0.45 });
            if (typeof addFloatText === 'function') addFloatText(bk.x + bk.w * 0.5, bk.y - bk.h - 16, '💥 機槍碉堡轟拆 +600！', '#fde047');
          }
        }
      });

      const jp = s12.jeepBoss;
      if (jp && !jp.dead && jp.engaged) {
        if (Math.hypot(jp.x - cx, (jp.y - jp.h * 0.5) - cy) < blastR + 75) {
          jp.hp -= (isCannon ? 24 : 15);
          jp.flash = 0.22;
          if (typeof addFloatText === 'function') addFloatText(jp.x, jp.y - jp.h - 18, isCannon ? '🚀 主砲重創吉普車！' : '💣 手榴彈命中！', '#fde047');
        }
      }

      const tb = s12.tankBoss;
      if (tb && !tb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
        if (Math.hypot(tb.x - cx, (tb.y - tb.h * 0.5) - cy) < blastR + 120) {
          tb.flash = 0.22;
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, isCannon ? 26 : 18, isCannon ? '🚀 主砲破甲!' : '💣 手榴彈重擊!', gr.owner || players[0], false, { rpgDmg: isCannon ? 260 : 180, isCrit: true, source: 'contra' });
          }
        }
      }
      const hb = s12.heliBoss;
      if (hb && !hb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
        if (Math.hypot(hb.x - cx, hb.y - cy) < blastR + 135) {
          hb.flash = 0.22;
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, isCannon ? 28 : 20, isCannon ? '🚀 主砲防空重擊!' : '💣 手榴彈轟炸!', gr.owner || players[0], false, { rpgDmg: isCannon ? 280 : 200, isCrit: true, source: 'contra' });
          }
        }
      }
      (s12.typoTablets || []).forEach((tb) => {
        if (!tb.dead && Math.hypot(tb.x - cx, tb.y - cy) < blastR + 55) {
          tb.hp -= 12; tb.flash = 0.25;
          if (tb.hp <= 0) {
            tb.dead = true;
            if (typeof addFloatText === 'function') addFloatText(tb.x, tb.y - 32, `✅ 炸碎訂正「${tb.good}」！`, '#4ade80');
          }
        }
      });
      const db124 = s12.drillBoss;
      if (db124 && db124.engaged && !db124.dead && bossRef && !bossRef.dead && !bossRef.dying) {
        if (Math.hypot(db124.x - cx, (db124.y - 90) - cy) < blastR + 170) {
          db124.flash = 0.28;
          db124.knockback = Math.min(165, (db124.knockback || 0) + (isCannon ? 75 : 40));
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, isCannon ? 34 : 20, isCannon ? '🚀 主砲轟擊鑽頭車!' : '💣 炸傷鑽頭車!', gr.owner || players[0], false, { rpgDmg: isCannon ? 340 : 200, isCrit: true, source: 'contra' });
          }
        }
      }
      const bb = s12.bookBoss;
      if (bb && !bb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
        if (bb.activePart && Math.hypot(bb.activePart.x - cx, bb.activePart.y - cy) < blastR + 55) {
          bb.activePart.hp -= 12; bb.activePart.flash = 0.25;
        }
        if (Math.hypot(bb.x - cx, bb.y - cy) < blastR + 145) {
          bb.flash = 0.25;
          const bDmg = bb.shieldOpen ? 48 : 16;
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, bDmg, bb.shieldOpen ? '💣 書芯破防 2.5× 爆擊!' : '💣 手榴彈撼動封印!', gr.owner || players[0], false, { rpgDmg: bDmg * 10, isCrit: bb.shieldOpen, source: 'contra' });
          }
        }
      }
    }

    function rescueStage12Hostage(s12, h) {
      if (!h || h.state !== 'tied') return;
      const tType = h.teacherType || (h.isAyu ? 'xiaowu_fake' : 'yichen');
      if (tType === 'xiaowu_fake') {
        h.state = 'gone';
        h.timer = 0;
        if (typeof playSfx === 'function') playSfx('pipe');
        if (typeof score !== 'undefined') score += 500;
        if (s12 && Array.isArray(s12.explosions)) {
          s12.explosions.push({ x: h.x, y: h.y - 48, r: 18, maxR: 105, life: 0.55, maxLife: 0.55, isSmoke: true });
        }
        if (typeof spawnParticles === 'function') {
          spawnParticles(h.x, h.y - 48, '#f8fafc', 32, true);
          spawnParticles(h.x, h.y - 48, '#cbd5e1', 22, true);
          spawnParticles(h.x, h.y - 48, '#94a3b8', 14, false);
        }
        if (typeof addFloatText === 'function') {
          addFloatText(h.x, h.y - 120, '💨 碰！仿冒的東勢金城武化為煙霧消失了！', '#f43f5e');
        }
        if (window.vipCam && typeof window.vipCam.onHostageRescue === 'function') {
          window.vipCam.onHostageRescue('xiaowu_fake');
        }
      } else {
        h.state = 'freed';
        h.timer = 0.72;
        if (typeof playSfx === 'function') playSfx('powerup');
        if (typeof score !== 'undefined') score += 2000;
        if (typeof spawnParticles === 'function') {
          spawnParticles(h.x, h.y - 48, '#fde047', 18, true);
        }
        if (s12 && Array.isArray(s12.pickups)) {
          s12.pickups.push({ x: h.x, y: h.y - 48, vy: -240, reward: h.reward || 'BOMB', life: 18 });
        }
        const tName = tType === 'yichen' ? '一真老師' : (tType === 'zongsheng' ? '宗聖老師' : '老師');
        if (typeof addFloatText === 'function') {
          addFloatText(h.x, h.y - 110, `🎉 成功解救${tName}！獲得補給 +2000！`, '#4ade80');
        }
        if (window.vipCam && typeof window.vipCam.onHostageRescue === 'function') {
          window.vipCam.onHostageRescue(tType);
        }
      }
    }

    function explodeStage12Barrel(s12, barrel, owner) {
      if (barrel.exploded) return;
      barrel.exploded = true;
      const cx = barrel.x + barrel.w * 0.5;
      const cy = barrel.y - barrel.h * 0.5;
      s12.explosions.push({ x: cx, y: cy, r: 22, maxR: 195, life: 0.45, maxLife: 0.45 });
      if (typeof spawnParticles === 'function') {
        spawnParticles(cx, cy, '#f97316', 24, true);
        spawnParticles(cx, cy, '#facc15', 16, true);
      }
      if (typeof addFloatText === 'function') addFloatText(cx, cy - 40, '💥 連鎖大爆炸！', '#fb923c');
      if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.28);
      if (typeof playSfx === 'function') playSfx('brick');

      s12.barrels.forEach((other) => {
        if (!other.exploded) {
          const ox = other.x + other.w * 0.5;
          const oy = other.y - other.h * 0.5;
          if (Math.hypot(ox - cx, oy - cy) < 230) {
            other.hp = 0;
            explodeStage12Barrel(s12, other, owner);
          }
        }
      });

      (s12.bunkers || []).forEach((bk) => {
        if (!bk.dead && Math.hypot((bk.x + bk.w * 0.5) - cx, (bk.y - bk.h * 0.5) - cy) < 260) {
          bk.hp = 0;
          bk.dead = true;
          if (typeof score !== 'undefined') score += 600;
          s12.explosions.push({ x: bk.x + bk.w * 0.5, y: bk.y - bk.h * 0.5, r: 22, maxR: 170, life: 0.45, maxLife: 0.45 });
          if (typeof addFloatText === 'function') addFloatText(bk.x + bk.w * 0.5, bk.y - bk.h - 20, '💥 油桶秒拆碉堡 +600！', '#fde047');
        }
      });

      s12.soldiers.forEach((sol) => {
        if (sol.dead) return;
        const sx = sol.x;
        const sy = sol.y - sol.h * 0.5;
        if (Math.hypot(sx - cx, sy - cy) < 225) {
          sol.hp -= 20;
          sol.flash = 0.25;
          sol.blocking = false;
          if (typeof addFloatText === 'function') addFloatText(sx, sy - 30, '💥 破防大爆炸！', '#fde047');
          if (sol.hp <= 0) {
            sol.dead = true;
            if (typeof score !== 'undefined') score += 350;
            if (typeof spawnParticles === 'function') spawnParticles(sx, sy, '#ef4444', 14, true);
          }
        }
      });

      const jp = s12.jeepBoss;
      if (jp && !jp.dead && jp.engaged && Math.hypot(jp.x - cx, (jp.y - jp.h * 0.5) - cy) < 290) {
        jp.hp -= 28;
        jp.flash = 0.25;
        if (typeof addFloatText === 'function') addFloatText(jp.x, jp.y - jp.h - 24, '💥 油桶重創吉普車！', '#fde047');
      }

      const tb = s12.tankBoss;
      if (tb && bossRef && !bossRef.dead && !bossRef.dying) {
        if (Math.hypot(tb.x - cx, (tb.y - tb.h * 0.5) - cy) < 320) {
          tb.flash = 0.25;
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, 36, '💥 油桶破甲重擊!', owner || players[0], false, { rpgDmg: 360, isCrit: true, source: 'contra' });
          }
        }
      }
      const hb = s12.heliBoss;
      if (hb && bossRef && !bossRef.dead && !bossRef.dying) {
        if (Math.hypot(hb.x - cx, hb.y - cy) < 420) {
          hb.flash = 0.28;
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, 42, '💥 油桶防空爆破重擊!', owner || players[0], false, { rpgDmg: 420, isCrit: true, source: 'contra' });
          }
        }
      }
      (s12.typoTablets || []).forEach((tb) => {
        if (!tb.dead && Math.hypot(tb.x - cx, tb.y - cy) < 340) {
          tb.hp = 0; tb.dead = true;
          if (typeof addFloatText === 'function') addFloatText(tb.x, tb.y - 34, `✅ 訂正「${tb.good}」！`, '#4ade80');
        }
      });
      const bb = s12.bookBoss;
      if (bb && !bb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
        if (Math.hypot(bb.x - cx, bb.y - cy) < 430) {
          bb.flash = 0.30;
          const bDmg = bb.shieldOpen ? 68 : 28;
          if (typeof damageEnemy === 'function') {
            damageEnemy(bossRef, bDmg, bb.shieldOpen ? '💥 油桶×書芯破防重爆!' : '💥 油桶震裂封印!', owner || players[0], false, { rpgDmg: bDmg * 10, isCrit: true, source: 'contra' });
          }
        }
      }
    }

    function updateStage12_1(dt) {
      if (!contraState || !contraState.stage12 || !contraState.stage12.active) return;
      const s12 = contraState.stage12;
      const pList = (typeof players !== 'undefined' && players.length) ? players.filter(p => p && !p.dead && !p.koPlaying) : [];
      const leadP = pList[0] || null;

      if (window.vipCam && typeof window.vipCam.update === 'function') {
        window.vipCam.update(dt);
      }

      // 1. 讀取引擎標準 projectiles 陣列，偵測玩家子彈擊中油桶、UP箱、雜兵與實體磚塊（命中即消失不穿透！）
      if (typeof projectiles !== 'undefined' && Array.isArray(projectiles)) {
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const b = projectiles[i];
          if (!b || b.fromEnemy) continue;
          const _s12H = (typeof calcContraPropRpgHit === 'function') ? calcContraPropRpgHit(b, 16) : { hpLoss: 1.2, rpgDmg: 20, isCrit: false }; const dmg = _s12H.hpLoss;
          const br = b.r || 6;
          let hit = false;
          let forceConsume = false;

          // 1a. 紅色爆炸油桶（子彈命中即消失並爆火花）
          for (const bar of s12.barrels) {
            if (bar.exploded) continue;
            if (b.hitIds && b.hitIds.has(bar.id)) continue;
            if (b.x + br >= bar.x && b.x - br <= bar.x + bar.w && b.y + br >= bar.y - bar.h && b.y - br <= bar.y) {
              if (b.hitIds) b.hitIds.add(bar.id);
              bar.hp -= dmg;
              bar.flash = 0.12;
              hit = true;
              forceConsume = true;
              if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fb923c', 6, true);
              if (bar.hp <= 0) explodeStage12Barrel(s12, bar, b.owner);
              else if (typeof playSfx === 'function') playSfx('stomp');
              break;
            }
          }
          if (hit) {
            if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
            continue;
          }

          // 1b. UP 武器強化箱（子彈命中即消失）
          for (const cr of s12.crates) {
            if (cr.broken) continue;
            if (b.hitIds && b.hitIds.has(cr.id)) continue;
            if (b.x + br >= cr.x && b.x - br <= cr.x + cr.w && b.y + br >= cr.y - cr.h && b.y - br <= cr.y) {
              if (b.hitIds) b.hitIds.add(cr.id);
              cr.hp -= dmg;
              cr.flash = 0.12;
              hit = true;
              forceConsume = true;
              if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fde047', 6, true);
              if (cr.hp <= 0) {
                cr.broken = true;
                s12.pickups.push({
                  x: cr.x + cr.w * 0.5,
                  y: cr.y - cr.h * 0.5,
                  vy: -220,
                  reward: cr.reward,
                  life: 16
                });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof spawnParticles === 'function') spawnParticles(cr.x + cr.w * 0.5, cr.y - cr.h * 0.5, '#facc15', 14, true);
                if (typeof addFloatText === 'function') addFloatText(cr.x + cr.w * 0.5, cr.y - cr.h - 14, '📦 UP 補給箱擊破！', '#fde047');
              } else if (typeof playSfx === 'function') {
                playSfx('stomp');
              }
              break;
            }
          }
          if (hit) {
            if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
            continue;
          }

          // 1b2. 12-2 機槍碉堡
          if (Array.isArray(s12.bunkers)) {
            for (const bk of s12.bunkers) {
              if (bk.dead) continue;
              if (b.hitIds && b.hitIds.has(bk.id)) continue;
              if (b.x + br >= bk.x && b.x - br <= bk.x + bk.w && b.y + br >= bk.y - bk.h && b.y - br <= bk.y) {
                if (b.hitIds) b.hitIds.add(bk.id);
                bk.hp -= dmg;
                bk.flash = 0.12;
                hit = true;
                forceConsume = true;
                if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fb923c', 6, true);
                if (bk.hp <= 0) {
                  bk.dead = true;
                  if (typeof score !== 'undefined') score += 600;
                  s12.explosions.push({ x: bk.x + bk.w * 0.5, y: bk.y - bk.h * 0.5, r: 20, maxR: 150, life: 0.42, maxLife: 0.42 });
                  if (typeof playSfx === 'function') playSfx('brick');
                  if (typeof addFloatText === 'function') addFloatText(bk.x + bk.w * 0.5, bk.y - bk.h - 14, '💥 機槍碉堡摧毀 +600！', '#fde047');
                } else if (typeof playSfx === 'function') {
                  playSfx('stomp');
                }
                break;
              }
            }
            if (hit) {
              if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
              continue;
            }
          }

          // 1b3. 12-2 中段小 Boss 裝甲機槍吉普車
          if (s12.jeepBoss && !s12.jeepBoss.dead && s12.jeepBoss.engaged) {
            const jp = s12.jeepBoss;
            if (!(b.hitIds && b.hitIds.has(jp.id))) {
              if (b.x + br >= jp.x - jp.w * 0.48 && b.x - br <= jp.x + jp.w * 0.48 && b.y + br >= jp.y - jp.h && b.y - br <= jp.y) {
                if (b.hitIds) b.hitIds.add(jp.id);
                jp.hp -= dmg;
                jp.flash = 0.12;
                hit = true;
                forceConsume = true;
                if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fde047', 6, true);
                if (typeof playSfx === 'function') playSfx('stomp');
              }
            }
            if (hit) {
              if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
              continue;
            }
          }

          // 1b4. 12-2 子彈打斷人質繩索立即解救！
          if (Array.isArray(s12.hostages)) {
            for (const h of s12.hostages) {
              if (h.state !== 'tied') continue;
              if (Math.abs(b.x - h.x) < 34 + br && b.y >= h.y - 94 && b.y <= h.y) {
                rescueStage12Hostage(s12, h);
                hit = true;
                forceConsume = true;
                break;
              }
            }
            if (hit) {
              if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
              continue;
            }
          }

          // 1b4b. 12-3 射擊錯別字石牌與國語課本大魔王毛筆／印章打斷部位！
          if (Array.isArray(s12.typoTablets) && s12.typoTablets.length > 0) {
            for (const tb of s12.typoTablets) {
              if (tb.dead) continue;
              if (b.hitIds && b.hitIds.has(tb.id)) continue;
              if (Math.abs(b.x - tb.x) <= tb.w * 0.5 + br && Math.abs(b.y - tb.y) <= tb.h * 0.5 + br) {
                if (b.hitIds) b.hitIds.add(tb.id);
                tb.hp -= dmg;
                tb.flash = 0.14;
                hit = true;
                forceConsume = true;
                if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fde047', 6, true);
                if (tb.hp <= 0) {
                  tb.dead = true;
                  if (typeof score !== 'undefined') score += 400;
                  if (typeof playSfx === 'function') playSfx('powerup');
                  if (typeof spawnParticles === 'function') spawnParticles(tb.x, tb.y, '#4ade80', 16, true);
                  if (typeof addFloatText === 'function') addFloatText(tb.x, tb.y - 36, `✅ 訂正「${tb.bad} → ${tb.good}」+400！`, '#4ade80');
                } else if (typeof playSfx === 'function') {
                  playSfx('stomp');
                }
                break;
              }
            }
            if (hit) {
              if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
              continue;
            }
          }
          if (s12.bookBoss && !s12.bookBoss.dead && s12.bookBoss.activePart) {
            const ap = s12.bookBoss.activePart;
            if (Math.hypot(b.x - ap.x, b.y - ap.y) <= ap.r + br + 8) {
              ap.hp -= dmg;
              ap.flash = 0.14;
              hit = true;
              forceConsume = true;
              if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fb7185', 7, true);
              if (typeof playSfx === 'function') playSfx('stomp');
              if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
              continue;
            }
          }

          // 1b5. 12-2 空中打爆火箭筒兵發射的尾煙火箭彈！
          for (let ri = s12.enemyProjectiles.length - 1; ri >= 0; ri--) {
            const ep = s12.enemyProjectiles[ri];
            if (ep.kind !== 'rocket') continue;
            if (Math.hypot(b.x - ep.x, b.y - ep.y) < (ep.r || 12) + br + (ep.homing124 ? 16 : 8)) {
              s12.enemyProjectiles.splice(ri, 1);
              s12.explosions.push({ x: ep.x, y: ep.y, r: 10, maxR: 58, life: 0.24, maxLife: 0.24 });
              if (typeof spawnParticles === 'function') spawnParticles(ep.x, ep.y, '#fb923c', 12, true);
              if (typeof playSfx === 'function') playSfx('stomp');
              if (typeof score !== 'undefined') score += 100;
              if (ep.homing124 && typeof addFloatText === 'function') addFloatText(ep.x, ep.y - 16, '💥 擊落追蹤彈 +100', '#fde047');
              hit = true;
              forceConsume = true;
              break;
            }
          }
          if (hit) {
            if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
            continue;
          }

          // 1c. 三種叢林遺跡雜兵（命中即產生火花並消失；盾牌正面格擋必彈消）
          for (const sol of s12.soldiers) {
            if (sol.dead) continue;
            if (b.hitIds && b.hitIds.has(sol.id)) continue;
            const halfW = sol.w * 0.42;
            if (b.x + br >= sol.x - halfW && b.x - br <= sol.x + halfW && b.y + br >= sol.y - sol.h && b.y - br <= sol.y) {
              if (b.hitIds) b.hitIds.add(sol.id);
              const bulletFromFront = (sol.dir < 0 && (b.vx || 0) > 0) || (sol.dir > 0 && (b.vx || 0) < 0);
              if (sol.type === 'shield' && sol.blocking && bulletFromFront) {
                if (typeof addFloatText === 'function') addFloatText(sol.x, sol.y - sol.h - 10, '🛡️ 格擋！等探頭或炸油桶', '#93c5fd');
                if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#e2e8f0', 7, true);
                if (typeof playSfx === 'function') playSfx('stomp');
                hit = true;
                forceConsume = true;
                break;
              }
              sol.hp -= dmg;
              sol.flash = 0.14;
              hit = true;
              if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#fde047', 6, true);
              if (sol.hp <= 0) {
                sol.dead = true;
                if (typeof score !== 'undefined') score += (sol.type === 'shield' ? 350 : 220);
                if (typeof playSfx === 'function') playSfx('stomp');
                if (typeof spawnParticles === 'function') spawnParticles(sol.x, sol.y - sol.h * 0.5, '#f97316', 14, true);
                if (typeof addFloatText === 'function') addFloatText(sol.x, sol.y - sol.h - 14, sol.type === 'shield' ? '+350' : '+220', '#fde047');
              }
              break;
            }
          }
          if (hit) {
            if (forceConsume || !b.pierce) { b.life = 0; projectiles.splice(i, 1); }
            continue;
          }

          // 1d. 古石雕問號磚塊阻擋（一般子彈打到磚塊會爆火花並消失，不再穿透）
          if (typeof blocks !== 'undefined' && Array.isArray(blocks) && !b.pierce) {
            for (const blk of blocks) {
              if (blk.broken || (blk.hidden && !blk.revealed)) continue;
              if (b.x + br >= blk.x && b.x - br <= blk.x + blk.w && b.y + br >= blk.y && b.y - br <= blk.y + blk.h) {
                if (typeof spawnParticles === 'function') spawnParticles(b.x, b.y, '#cbd5e1', 4, false);
                b.life = 0;
                projectiles.splice(i, 1);
                hit = true;
                break;
              }
            }
            if (hit) continue;
          }
        }
      }

      // 2. UP 掉落物拾取（同步寫入 contraState.weapon）
      for (let i = s12.pickups.length - 1; i >= 0; i--) {
        const pk = s12.pickups[i];
        pk.life -= dt;
        pk.vy += 680 * dt;
        pk.y += pk.vy * dt;
        if (pk.y > GROUND_Y - 24) { pk.y = GROUND_Y - 24; pk.vy = 0; }
        let picked = false;
        for (const p of pList) {
          if (Math.hypot(p.x - pk.x, (p.y - 48) - pk.y) < 58) {
            if (pk.reward === 'HEAL') {
              p.hp = Math.min(p.maxHp || 100, p.hp + 45);
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 110, '💚 戰場補給 +45 HP！', '#4ade80');
            } else if (pk.reward === 'BOMB') {
              s12.grenades = Math.min(30, (s12.grenades || 0) + 5);
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 110, '💣 獲得手榴彈 +5！', '#fb923c');
              if (typeof updateHud === 'function') updateHud();
            } else {
              contraState.weapon = pk.reward;
              contraState.rapid = true;
              const wNames = { S: '五向散彈槍 [S]', M: '重機槍 [M]', L: '穿透雷射砲 [L]', F: '火焰砲 [F]' };
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 110, '⬆️ 武器升級：' + (wNames[pk.reward] || pk.reward), '#fde047');
            }
            if (typeof playSfx === 'function') playSfx('powerup');
            picked = true;
            break;
          }
        }
        if (picked || pk.life <= 0) s12.pickups.splice(i, 1);
      }

      // 3. 空降傘兵觸發點
      if (leadP) {
        s12.paraTriggers.forEach((tr) => {
          if (!tr.triggered && leadP.x >= tr.triggerX) {
            tr.triggered = true;
            if (typeof addFloatText === 'function') addFloatText(leadP.x + 120, GROUND_Y - 260, '🪂 空降傘兵伏擊！', '#f87171');
            for (let k = 0; k < tr.count; k++) {
              s12.soldiers.push({
                id: 'para12_' + tr.triggerX + '_' + k,
                type: 'para',
                x: tr.spawnX + k * 155,
                y: 60 - k * 75,
                dir: -1,
                hp: 8,
                maxHp: 8,
                w: 126,
                h: 160,
                state: 'drop',
                timer: 0.9 + k * 0.35,
                frame: 0,
                animT: 0,
                flash: 0,
                dead: false
              });
            }
          }
        });
      }

      // 4. 三種雜兵 AI（含完整平台邊界防掉落、深溝防踩空、真實重力落地，徹底杜絕空中走路！）
      const findSupportPlatform = (x, y) => {
        if (typeof platforms === 'undefined' || !Array.isArray(platforms)) return null;
        for (const pl of platforms) {
          if (x >= pl.x + 8 && x <= pl.x + pl.w - 8 && Math.abs(y - pl.y) <= 12) return pl;
        }
        return null;
      };
      const isPitAt = (x) => (typeof isOverPit === 'function') ? isOverPit(x) : false;
      const moveSoldierSafely = (sol, dxStep) => {
        if (Math.abs(dxStep) < 0.001) return false;
        const nextX = sol.x + dxStep;
        const curPlat = findSupportPlatform(sol.x, sol.y);
        if (curPlat) {
          // 站在高台上時，限制在該高台安全範圍內移動，絕不走出去懸空！
          const minX = curPlat.x + 24;
          const maxX = curPlat.x + curPlat.w - 24;
          if (nextX >= minX && nextX <= maxX) {
            sol.x = nextX;
            sol.y = curPlat.y;
            return true;
          }
          return false;
        }
        // 站在地面時，遇到深溝邊緣自動停步不踩空
        if (Math.abs(sol.y - GROUND_Y) <= 4 && !isPitAt(sol.x)) {
          if (!isPitAt(nextX) && !isPitAt(nextX + Math.sign(dxStep) * 18)) {
            sol.x = nextX;
            sol.y = GROUND_Y;
            return true;
          }
          return false;
        }
        // 若正在空中下墜，允許少量水平慣性
        sol.x = nextX;
        return true;
      };
      const applySoldierGravity = (sol, dtStep) => {
        const plat = findSupportPlatform(sol.x, sol.y);
        if (plat && (sol.vy || 0) >= 0) {
          sol.y = plat.y;
          sol.vy = 0;
          return;
        }
        if (!isPitAt(sol.x) && sol.y >= GROUND_Y - 2 && (sol.vy || 0) >= 0) {
          sol.y = GROUND_Y;
          sol.vy = 0;
          return;
        }
        const prevY = sol.y;
        sol.vy = Math.min(900, (sol.vy || 0) + 1500 * dtStep);
        sol.y += sol.vy * dtStep;
        // 檢查是否剛好落到某個高台上
        if (typeof platforms !== 'undefined' && Array.isArray(platforms)) {
          for (const pl of platforms) {
            if (sol.x >= pl.x + 8 && sol.x <= pl.x + pl.w - 8 && prevY <= pl.y + 8 && sol.y >= pl.y) {
              sol.y = pl.y;
              sol.vy = 0;
              return;
            }
          }
        }
        if (!isPitAt(sol.x) && sol.y >= GROUND_Y) {
          sol.y = GROUND_Y;
          sol.vy = 0;
        } else if (sol.y > VIEW_H + 120) {
          sol.dead = true;
        }
      };

      s12.soldiers.forEach((sol) => {
        if (sol.dead) return;
        if (sol.flash > 0) sol.flash = Math.max(0, sol.flash - dt);
        sol.animT += dt;
        const target = leadP;
        if (!target) return;
        const dx = target.x - sol.x;
        const dist = Math.abs(dx);
        if (dist > 1150) return;

        sol.dir = dx >= 0 ? 1 : -1;

        if (sol.type === 'rpg') {
          sol.timer -= dt;
          if (sol.fireFlash > 0) sol.fireFlash = Math.max(0, sol.fireFlash - dt);
          if (sol.timer <= 0 && dist < 860) {
            sol.timer = 2.35;
            sol.fireFlash = 0.30;
            s12.enemyProjectiles.push({
              kind: 'rocket',
              x: sol.x + sol.dir * 38,
              y: sol.y - sol.h * 0.62,
              vx: sol.dir * 320,
              vy: 0,
              r: 12,
              dmg: 22,
              life: 3.6
            });
            if (typeof playSfx === 'function') playSfx('fireball');
            if (typeof spawnParticles === 'function') spawnParticles(sol.x - sol.dir * 22, sol.y - sol.h * 0.62, '#cbd5e1', 8, false);
          }
          // 1x4 專屬火箭筒兵影格：0 站姿瞄準 -> 1 蹲姿蓄力 -> 2 開火噴焰 -> 3 後座力恢復
          if (sol.fireFlash > 0) {
            sol.frame = 2;
          } else if (sol.timer > 1.85) {
            sol.frame = 3;
          } else if (sol.timer < 0.65) {
            sol.frame = 1;
          } else {
            sol.frame = 0;
          }
          applySoldierGravity(sol, dt);
        } else if (sol.type === 'scout') {
          sol.timer -= dt;
          if (sol.state === 'patrol') {
            if (dist > 260) {
              const moved = moveSoldierSafely(sol, sol.dir * 86 * dt);
              sol.frame = moved ? (Math.floor(sol.animT * 7) % 2) : 2;
            } else {
              sol.frame = 2;
            }
            if (sol.timer <= 0) {
              sol.state = 'shoot';
              sol.timer = 1.35;
              sol.frame = (dist < 320) ? 2 : 3;
              s12.enemyProjectiles.push({
                kind: 'bullet',
                x: sol.x + sol.dir * 30,
                y: sol.y - sol.h * 0.56,
                vx: sol.dir * 380,
                vy: 0,
                r: 7,
                dmg: 14,
                life: 3.2
              });
            }
          } else {
            sol.frame = (sol.timer > 0.85) ? 3 : 2;
            if (sol.timer <= 0) {
              sol.state = 'patrol';
              sol.timer = 1.0 + Math.random() * 0.6;
            }
          }
          applySoldierGravity(sol, dt);
        } else if (sol.type === 'runaway_page') {
          sol.timer -= dt;
          if (sol.state === 'hover') {
            const ty = (sol.baseY || (GROUND_Y - 195)) + Math.sin(sol.animT * 4.5) * 22;
            sol.y += (ty - sol.y) * Math.min(1, dt * 4.5);
            sol.x += sol.dir * 62 * dt;
            sol.frame = Math.floor(sol.animT * 8) % 2;
            if (sol.timer <= 0 && dist < 680) {
              sol.state = 'swoop';
              sol.timer = 1.15;
              const ang = Math.atan2((target.y - 44) - sol.y, target.x - sol.x);
              sol.vx = Math.cos(ang) * 430;
              sol.vy = Math.sin(ang) * 430;
              if (typeof playSfx === 'function') playSfx('jump');
            }
          } else if (sol.state === 'swoop') {
            sol.x += (sol.vx || 0) * dt;
            sol.y += (sol.vy || 0) * dt;
            sol.frame = 2 + (Math.floor(sol.animT * 14) % 2);
            for (const p of pList) {
              if ((p.invulnTimer || 0) <= 0 && Math.hypot(p.x - sol.x, (p.y - 44) - (sol.y - sol.h * 0.45)) < 48) {
                if (typeof hurtPlayer === 'function') hurtPlayer(p, '被暴走習作頁紙刃割傷！', 16);
              }
            }
            if (sol.y >= GROUND_Y - 18 || sol.timer <= 0) {
              sol.state = 'recover';
              sol.timer = 0.95;
              sol.y = Math.min(sol.y, GROUND_Y - 22);
            }
          } else {
            const ty = sol.baseY || (GROUND_Y - 200);
            sol.y += (ty - sol.y) * Math.min(1, dt * 3.8);
            sol.frame = Math.floor(sol.animT * 6) % 2;
            if (sol.timer <= 0) {
              sol.state = 'hover';
              sol.timer = 1.2 + Math.random() * 0.5;
            }
          }
        } else if (sol.type === 'ink_cannon') {
          sol.timer -= dt;
          if (sol.fireFlash > 0) sol.fireFlash = Math.max(0, sol.fireFlash - dt);
          if (sol.timer <= 0 && dist < 820) {
            sol.timer = 2.45;
            sol.fireFlash = 0.32;
            const flightT = Math.max(0.65, Math.min(1.25, dist / 430));
            const sx = sol.x + sol.dir * 36;
            const sy = sol.y - sol.h * 0.62;
            const vx = (target.x - sx) / flightT;
            const vy = ((target.y - 30) - sy - 0.5 * 760 * flightT * flightT) / flightT;
            s12.enemyProjectiles.push({
              kind: 'ink_bomb',
              x: sx,
              y: sy,
              vx: Math.max(-460, Math.min(460, vx)),
              vy: Math.max(-620, Math.min(-180, vy)),
              r: 13,
              dmg: 16,
              life: 3.4
            });
            if (typeof playSfx === 'function') playSfx('fireball');
            if (typeof spawnParticles === 'function') spawnParticles(sx, sy, '#1e293b', 8, false);
          }
          sol.frame = sol.fireFlash > 0 ? 2 : (sol.timer < 0.65 ? 1 : (sol.timer > 2.0 ? 3 : 0));
          applySoldierGravity(sol, dt);
        } else if (sol.type === 'stamp_heavy') {
          sol.timer -= dt;
          if (sol.state === 'march') {
            if (dist > 230) {
              const moved = moveSoldierSafely(sol, sol.dir * 64 * dt);
              sol.frame = moved ? (Math.floor(sol.animT * 5) % 2) : 0;
            } else {
              sol.frame = 0;
            }
            applySoldierGravity(sol, dt);
            if (sol.timer <= 0 && dist < 560) {
              sol.state = 'leap';
              sol.vy = -560;
              sol.timer = 1.4;
              sol.frame = 2;
              if (typeof playSfx === 'function') playSfx('jump');
            }
          } else if (sol.state === 'leap') {
            moveSoldierSafely(sol, sol.dir * 135 * dt);
            const prevY = sol.y;
            sol.vy = Math.min(980, (sol.vy || 0) + 1520 * dt);
            sol.y += sol.vy * dt;
            sol.frame = sol.vy < 0 ? 2 : 3;
            if (!isPitAt(sol.x) && sol.y >= GROUND_Y && prevY <= GROUND_Y + 8) {
              sol.y = GROUND_Y;
              sol.vy = 0;
              sol.state = 'slam';
              sol.timer = 0.85;
              sol.frame = 3;
              [-1, 1].forEach((sd) => {
                s12.enemyProjectiles.push({
                  kind: 'stamp_wave',
                  x: sol.x + sd * 44,
                  y: GROUND_Y - 20,
                  vx: sd * 310,
                  vy: 0,
                  r: 20,
                  dmg: 22,
                  life: 2.2
                });
              });
              s12.explosions.push({ x: sol.x, y: GROUND_Y - 14, r: 16, maxR: 118, life: 0.36, maxLife: 0.36 });
              if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.24);
              if (typeof playSfx === 'function') playSfx('brick');
              if (typeof addFloatText === 'function') addFloatText(sol.x, sol.y - sol.h - 14, '💮 硃砂印章震波！', '#f43f5e');
            }
          } else {
            sol.frame = 3;
            applySoldierGravity(sol, dt);
            if (sol.timer <= 0) {
              sol.state = 'march';
              sol.timer = 1.85;
            }
          }
        } else if (sol.type === 'shield') {
          sol.timer -= dt;
          if (sol.state === 'guard') {
            sol.blocking = true;
            if (dist > 210) {
              const moved = moveSoldierSafely(sol, sol.dir * 48 * dt);
              sol.frame = moved ? (Math.floor(sol.animT * 4) % 2) : 0;
            } else {
              sol.frame = 0;
            }
            if (sol.timer <= 0 && dist < 640) {
              sol.state = 'peek';
              sol.blocking = false;
              sol.timer = 1.15;
              sol.frame = 2;
              s12.enemyProjectiles.push({
                kind: 'bullet',
                x: sol.x + sol.dir * 34,
                y: sol.y - sol.h * 0.58,
                vx: sol.dir * 360,
                vy: -12,
                r: 8,
                dmg: 16,
                life: 3.2
              });
            }
          } else {
            sol.blocking = false;
            sol.frame = (sol.timer > 0.55) ? 3 : 2;
            if (sol.timer <= 0) {
              sol.state = 'guard';
              sol.blocking = true;
              sol.timer = 1.85;
            }
          }
          applySoldierGravity(sol, dt);
        } else if (sol.type === 'para') {
          sol.timer -= dt;
          if (sol.state === 'drop') {
            const prevY = sol.y;
            sol.y += 92 * dt;
            sol.x += Math.sin(sol.animT * 3) * 42 * dt;
            sol.frame = (sol.timer < 0.35) ? 1 : 0;
            if (sol.timer <= 0) {
              sol.timer = 1.45;
              s12.enemyProjectiles.push({
                kind: 'grenade',
                x: sol.x,
                y: sol.y - sol.h * 0.32,
                vx: sol.dir * 210,
                vy: -240,
                r: 10,
                dmg: 20,
                life: 3.5
              });
            }
            // 可降落在高台或實心地面上（不會停在深溝上空）
            let landedY = null;
            if (typeof platforms !== 'undefined' && Array.isArray(platforms)) {
              for (const pl of platforms) {
                if (sol.x >= pl.x + 16 && sol.x <= pl.x + pl.w - 16 && prevY <= pl.y + 8 && sol.y >= pl.y) {
                  landedY = pl.y;
                  break;
                }
              }
            }
            if (landedY === null && !isPitAt(sol.x) && sol.y >= GROUND_Y) {
              landedY = GROUND_Y;
            }
            if (landedY !== null) {
              sol.y = landedY;
              sol.type = 'scout';
              sol.state = 'patrol';
              sol.w = 78;
              sol.h = 98;
              sol.timer = 0.75;
              if (typeof spawnParticles === 'function') spawnParticles(sol.x, landedY - 10, '#e2e8f0', 10, false);
              if (typeof playSfx === 'function') playSfx('stomp');
            } else if (sol.y > VIEW_H + 120) {
              sol.dead = true;
            }
          } else {
            if (dist > 240) {
              const moved = moveSoldierSafely(sol, sol.dir * 72 * dt);
              sol.frame = moved ? ((sol.timer < 0.35) ? 3 : 2) : 2;
            } else {
              sol.frame = (sol.timer < 0.35) ? 3 : 2;
            }
            if (sol.timer <= 0) {
              sol.timer = 1.5;
              s12.enemyProjectiles.push({
                kind: 'bullet',
                x: sol.x + sol.dir * 32,
                y: sol.y - sol.h * 0.55,
                vx: sol.dir * 390,
                vy: 0,
                r: 7,
                dmg: 15,
                life: 3.0
              });
            }
            applySoldierGravity(sol, dt);
          }
        }
      });

      // 5. 關底 Boss：遺跡重裝叢林坦克 4 階段 AI（完全同步 bossRef）
      const tb = s12.tankBoss;
      if (tb && bossRef && bossRef.isContraJungleTank) {
        if (tb.flash > 0) tb.flash = Math.max(0, tb.flash - dt);
        if (bossRef.hitFlash > 0) tb.flash = Math.max(tb.flash, bossRef.hitFlash);
        tb.recoilX *= Math.max(0, 1 - dt * 10);

        if (bossRef.dead || bossRef.dying) {
          if (!tb.dead) {
            tb.dead = true;
            s12.explosions.push({ x: tb.x, y: tb.y - tb.h * 0.5, r: 30, maxR: 260, life: 0.85, maxLife: 0.85 });
            if (window.vipCam) window.vipCam.onWin();
          }
        } else {
          if (leadP && !s12.bossTriggered && (leadP.x >= BOSS_TRIGGER_X || leadP.x >= 10380)) {
            s12.bossTriggered = true;
            if (typeof addFloatText === 'function') addFloatText(tb.x - 120, tb.y - tb.h - 40, '🚜 警告！遺跡重裝叢林坦克啟動！', '#facc15');
            if (window.vipCam) window.vipCam.onBossEnter();
          }

          if (s12.bossTriggered && leadP) {
            tb.facingRight = (leadP.x > tb.x + 20);
            const aimDir = tb.facingRight ? 1 : -1;
            const hpRatio = bossRef.hp / Math.max(1, bossRef.maxHp);

            if (hpRatio <= 0.5 && !tb.halfHpAnnounced) {
              tb.halfHpAnnounced = true;
              if (typeof addFloatText === 'function') addFloatText(tb.x, tb.y - tb.h - 45, '🔥 重裝坦克進入狂暴戰損模式！', '#f97316');
              if (window.vipCam) window.vipCam.onBossHalfHp();
            }

            if (hpRatio <= 0.5) {
              tb.smokeCd -= dt;
              if (tb.smokeCd <= 0) {
                tb.smokeCd = 0.18;
                if (typeof spawnParticles === 'function') {
                  spawnParticles(tb.x + (Math.random() - 0.5) * 90, tb.y - tb.h * 0.72, '#475569', 2, false);
                  spawnParticles(tb.x + (Math.random() - 0.5) * 70, tb.y - tb.h * 0.55, '#f97316', 1, true);
                }
              }
            }

            const minTankX = Math.max(BOSS_ARENA_MIN_X + 260, 10820);
            const maxTankX = Math.min(BOSS_ARENA_MAX_X - 40, 11380);
            const targetX = Math.max(minTankX, Math.min(maxTankX, leadP.x + (tb.facingRight ? -420 : 420)));
            if (Math.abs(targetX - tb.x) > 35) {
              tb.x += Math.sign(targetX - tb.x) * (hpRatio <= 0.5 ? 62 : 38) * dt;
            }
            bossRef.x = tb.x;
            bossRef.y = tb.y;

            tb.timer -= dt;
            if (tb.state === 'idle') {
              tb.frame = (hpRatio <= 0.5) ? 3 : 0;
              if (tb.timer <= 0) {
                tb.state = (Math.random() < 0.52) ? 'cannon' : 'mortar_mg';
                tb.timer = (tb.state === 'cannon') ? 1.45 : 2.1;
                tb.burstLeft = (tb.state === 'cannon') ? 1 : (hpRatio <= 0.5 ? 6 : 4);
                tb.burstCd = 0.25;
              }
            } else if (tb.state === 'cannon') {
              tb.frame = 1;
              tb.burstCd -= dt;
              if (tb.burstLeft > 0 && tb.burstCd <= 0) {
                tb.burstLeft--;
                tb.recoilX = -aimDir * 24;
                if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.22);
                s12.enemyProjectiles.push({
                  kind: 'cannon',
                  x: tb.x + aimDir * (tb.w * 0.45),
                  y: tb.y - tb.h * 0.56,
                  vx: aimDir * (hpRatio <= 0.5 ? 620 : 500),
                  vy: 0,
                  r: 16,
                  dmg: 26,
                  life: 3.5
                });
                if (typeof spawnParticles === 'function') spawnParticles(tb.x + aimDir * tb.w * 0.48, tb.y - tb.h * 0.56, '#fde047', 12, true);
                if (typeof playSfx === 'function') playSfx('brick');
              }
              if (tb.timer <= 0) {
                tb.state = 'idle';
                tb.timer = (hpRatio <= 0.5) ? 0.75 : 1.2;
              }
            } else if (tb.state === 'mortar_mg') {
              tb.frame = (hpRatio <= 0.5 && Math.floor(tb.timer * 8) % 2 === 0) ? 3 : 2;
              tb.burstCd -= dt;
              if (tb.burstLeft > 0 && tb.burstCd <= 0) {
                tb.burstLeft--;
                tb.burstCd = (hpRatio <= 0.5) ? 0.24 : 0.34;
                s12.enemyProjectiles.push({
                  kind: 'bullet',
                  x: tb.x + aimDir * (tb.w * 0.4),
                  y: tb.y - tb.h * 0.34,
                  vx: aimDir * 440,
                  vy: (Math.random() - 0.5) * 45,
                  r: 8,
                  dmg: 14,
                  life: 3.0
                });
                if (tb.burstLeft % 2 === 0) {
                  s12.enemyProjectiles.push({
                    kind: 'mortar',
                    x: tb.x,
                    y: tb.y - tb.h * 0.92,
                    vx: aimDir * (240 + Math.random() * 190),
                    vy: -460,
                    r: 13,
                    dmg: 22,
                    life: 4.0
                  });
                }
              }
              if (tb.timer <= 0) {
                tb.state = 'idle';
                tb.timer = (hpRatio <= 0.5) ? 0.7 : 1.15;
              }
            }
          }
        }
      }

      // 5b. 玩家手榴彈與裝甲車主砲更新（12-1 與 12-2 共通）
      if (Array.isArray(s12.playerGrenades)) {
        for (let gi = s12.playerGrenades.length - 1; gi >= 0; gi--) {
          const gr = s12.playerGrenades[gi];
          gr.life -= dt;
          gr.vy += (gr.kind === 'slugCannon' ? 680 : 1080) * dt;
          gr.x += gr.vx * dt;
          gr.y += gr.vy * dt;
          gr.rot += (gr.vx >= 0 ? 11 : -11) * dt;

          let detonate = (gr.life <= 0);
          if (!detonate) {
            for (const bar of (s12.barrels || [])) {
              if (!bar.exploded && gr.x + gr.r >= bar.x && gr.x - gr.r <= bar.x + bar.w && gr.y + gr.r >= bar.y - bar.h && gr.y - gr.r <= bar.y) {
                detonate = true; break;
              }
            }
          }
          if (!detonate) {
            for (const sol of (s12.soldiers || [])) {
              if (!sol.dead && Math.abs(gr.x - sol.x) < sol.w * 0.45 + gr.r && gr.y + gr.r >= sol.y - sol.h && gr.y - gr.r <= sol.y) {
                detonate = true; break;
              }
            }
          }
          if (!detonate && Array.isArray(s12.bunkers)) {
            for (const bk of s12.bunkers) {
              if (!bk.dead && gr.x + gr.r >= bk.x && gr.x - gr.r <= bk.x + bk.w && gr.y + gr.r >= bk.y - bk.h && gr.y - gr.r <= bk.y) {
                detonate = true; break;
              }
            }
          }
          if (!detonate && s12.jeepBoss && !s12.jeepBoss.dead && s12.jeepBoss.engaged) {
            const jp = s12.jeepBoss;
            if (Math.abs(gr.x - jp.x) < jp.w * 0.48 + gr.r && gr.y + gr.r >= jp.y - jp.h && gr.y - gr.r <= jp.y) detonate = true;
          }
          if (!detonate && s12.tankBoss && !s12.tankBoss.dead && Math.abs(gr.x - s12.tankBoss.x) < 135 && gr.y + gr.r >= s12.tankBoss.y - s12.tankBoss.h) {
            detonate = true;
          }
          if (!detonate && s12.heliBoss && !s12.heliBoss.dead && Math.hypot(gr.x - s12.heliBoss.x, gr.y - s12.heliBoss.y) < 130) {
            detonate = true;
          }
          if (!detonate && s12.bookBoss && !s12.bookBoss.dead && Math.hypot(gr.x - s12.bookBoss.x, gr.y - s12.bookBoss.y) < 145) {
            detonate = true;
          }

          if (!detonate && !isPitAt(gr.x) && gr.y + gr.r >= GROUND_Y) {
            gr.y = GROUND_Y - gr.r;
            if ((gr.bounces || 0) > 0) {
              gr.bounces--;
              gr.vy = -260;
              gr.vx *= 0.65;
              if (typeof playSfx === 'function') playSfx('stomp');
            } else {
              detonate = true;
            }
          }
          if (detonate || gr.y > VIEW_H + 80) {
            if (detonate) explodeStage12PlayerGrenade(s12, gr);
            s12.playerGrenades.splice(gi, 1);
          }
        }
      }

      // 5c. 12-2 人質解救狀態機
      if (Array.isArray(s12.hostages)) {
        for (const h of s12.hostages) {
          h.animT += dt;
          if (h.state === 'tied') {
            for (const p of pList) {
              if (Math.hypot(p.x - h.x, (p.y - 44) - (h.y - 44)) < 64) {
                rescueStage12Hostage(s12, h);
                break;
              }
            }
          } else if (h.state === 'freed') {
            h.timer -= dt;
            if (h.timer <= 0) h.state = 'flee';
          } else if (h.state === 'flee') {
            const runDir = h.runDir || -1;
            const onPlat = findSupportPlatform(h.x, h.y);
            const onGround = !isPitAt(h.x) && h.y >= GROUND_Y - 2 && (h.vy || 0) >= 0;
            // 若在橋面遇到河道斷口，自動起跳越過深溝
            if (onGround && isPitAt(h.x + runDir * 36)) {
              h.vy = -560;
            }
            h.x += runDir * 260 * dt;
            // 重力與高台／地面落地判定（跑離高台邊緣會自然往下掉到橋面再跑走）
            const stillOnPlat = findSupportPlatform(h.x, h.y);
            if (stillOnPlat && (h.vy || 0) >= 0) {
              h.y = stillOnPlat.y;
              h.vy = 0;
            } else if (!isPitAt(h.x) && h.y >= GROUND_Y - 2 && (h.vy || 0) >= 0) {
              h.y = GROUND_Y;
              h.vy = 0;
            } else {
              const prevY = h.y;
              h.vy = Math.min(920, (h.vy || 0) + 1600 * dt);
              h.y += h.vy * dt;
              if (h.vy >= 0 && typeof platforms !== 'undefined' && Array.isArray(platforms)) {
                for (const pl of platforms) {
                  if (h.x >= pl.x + 6 && h.x <= pl.x + pl.w - 6 && prevY <= pl.y + 10 && h.y >= pl.y) {
                    h.y = pl.y;
                    h.vy = 0;
                    break;
                  }
                }
              }
              if (!isPitAt(h.x) && h.vy >= 0 && h.y >= GROUND_Y) {
                h.y = GROUND_Y;
                h.vy = 0;
              }
            }
            if (h.x < camX - 180 || h.y > VIEW_H + 120) h.state = 'gone';
          }
        }
      }

      // 5d. 12-2 迷你裝甲車（IN ▼ 上車／行駛／下車同步）
      if (s12.vehicle && s12.vehicle.alive && !s12.vehicle.destroyed) {
        const v = s12.vehicle;
        if (v.flash > 0) v.flash = Math.max(0, v.flash - dt);
        if (v.dismountCd > 0) v.dismountCd = Math.max(0, v.dismountCd - dt);
        if (!v.mounted) {
          if (v.dismountCd <= 0) {
            for (const p of pList) {
              if (p.inSlugVehicle || p.isRemote) continue;
              if (Math.abs(p.x - v.x) < 58 && Math.abs(p.y - v.y) < 54) {
                v.mounted = true;
                v.driver = p;
                p.inSlugVehicle = true;
                p.x = v.x;
                p.y = v.y;
                if (typeof playSfx === 'function') playSfx('powerup');
                if (typeof spawnParticles === 'function') spawnParticles(v.x, v.y - 40, '#fde047', 16, true);
                if (typeof addFloatText === 'function') addFloatText(v.x, v.y - 110, '🚜 駕駛裝甲車！按 ↓+跳 可隨時下車！', '#fde047');
                if (window.vipCam && typeof window.vipCam.onVehicleMount === 'function') window.vipCam.onVehicleMount();
                if (typeof updateHud === 'function') updateHud();
                break;
              }
            }
          }
        } else {
          const drv = v.driver;
          if (!drv || drv.dead || drv.koPlaying || !drv.inSlugVehicle) {
            v.mounted = false;
            v.driver = null;
          } else {
            v.x = drv.x;
            v.y = drv.y;
            v.facing = drv.facing >= 0 ? 1 : -1;
            v.wheelPhase += (drv.vx || 0) * dt * 0.08;
          }
        }
      }

      // 5e. 12-2 機槍碉堡 AI
      if (Array.isArray(s12.bunkers) && leadP) {
        for (const bk of s12.bunkers) {
          if (bk.dead) continue;
          if (bk.flash > 0) bk.flash = Math.max(0, bk.flash - dt);
          if (bk.fireFlash > 0) bk.fireFlash = Math.max(0, bk.fireFlash - dt);
          bk.facing = (leadP.x < bk.x + bk.w * 0.5) ? -1 : 1;
          const dist = Math.abs(leadP.x - (bk.x + bk.w * 0.5));
          if (dist < 760) {
            bk.cd -= dt;
            if (bk.cd <= 0) {
              bk.cd = 1.65;
              const aimDir = bk.facing;
              bk.fireFlash = 0.14;
              s12.enemyProjectiles.push({
                kind: 'bullet',
                x: bk.x + bk.w * 0.5 + aimDir * 72,
                y: bk.y - bk.h * 0.56,
                vx: aimDir * 420,
                vy: (Math.random() - 0.5) * 30,
                r: 8,
                dmg: 15,
                life: 3.0
              });
              if (typeof playSfx === 'function') playSfx('fireball');
            }
          }
        }
      }

      // 5f. 12-2 中段小 Boss：裝甲機槍吉普車 AI
      if (s12.jeepBoss && !s12.jeepBoss.dead && leadP) {
        const jp = s12.jeepBoss;
        if (jp.flash > 0) jp.flash = Math.max(0, jp.flash - dt);
        if (jp.muzzleFlash > 0) jp.muzzleFlash = Math.max(0, jp.muzzleFlash - dt);
        if (!jp.engaged && leadP.x >= 5960) {
          jp.engaged = true;
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof addFloatText === 'function') addFloatText(jp.x, jp.y - jp.h - 32, '🚙 小 Boss：裝甲機槍吉普車來襲！', '#fb923c');
          if (window.vipCam && typeof window.vipCam.onJeepEnter === 'function') window.vipCam.onJeepEnter();
        }
        if (jp.engaged) {
          if (jp.hp <= 0) {
            jp.dead = true;
            if (typeof score !== 'undefined') score += 3500;
            s12.explosions.push({ x: jp.x, y: jp.y - jp.h * 0.5, r: 28, maxR: 220, life: 0.65, maxLife: 0.65 });
            if (typeof spawnParticles === 'function') {
              spawnParticles(jp.x, jp.y - 50, '#f97316', 30, true);
              spawnParticles(jp.x, jp.y - 50, '#fde047', 22, true);
            }
            if (typeof playSfx === 'function') playSfx('ult');
            if (typeof addFloatText === 'function') addFloatText(jp.x, jp.y - jp.h - 24, '💥 裝甲吉普車擊爆！掉落 UP＋手榴彈！', '#fde047');
            s12.pickups.push({ x: jp.x - 32, y: jp.y - 60, vy: -260, reward: 'S', life: 20 });
            s12.pickups.push({ x: jp.x + 32, y: jp.y - 60, vy: -260, reward: 'BOMB', life: 20 });
          } else {
            jp.timer -= dt;
            if (jp.state === 'patrol') {
              jp.x += jp.dir * 115 * dt;
              if (jp.x <= jp.minX) { jp.x = jp.minX; jp.dir = 1; }
              if (jp.x >= jp.maxX) { jp.x = jp.maxX; jp.dir = -1; }
              if (jp.timer <= 0) {
                jp.state = (Math.random() < 0.55) ? 'shoot' : 'ram';
                jp.timer = (jp.state === 'shoot') ? 1.5 : 1.1;
                jp.burstLeft = 4;
                jp.burstCd = 0.2;
                jp.dir = leadP.x < jp.x ? -1 : 1;
              }
            } else if (jp.state === 'shoot') {
              jp.burstCd -= dt;
              if (jp.burstLeft > 0 && jp.burstCd <= 0) {
                jp.burstLeft--;
                jp.burstCd = 0.24;
                const aimDir = leadP.x < jp.x ? -1 : 1;
                jp.dir = aimDir;
                jp.muzzleFlash = 0.14;
                s12.enemyProjectiles.push({
                  kind: 'bullet',
                  x: jp.x + aimDir * 78,
                  y: jp.y - 120,
                  vx: aimDir * 440,
                  vy: (Math.random() - 0.5) * 40,
                  r: 8,
                  dmg: 16,
                  life: 3.0
                });
                if (typeof playSfx === 'function') playSfx('fireball');
              }
              if (jp.timer <= 0) { jp.state = 'patrol'; jp.timer = 1.5; }
            } else if (jp.state === 'ram') {
              jp.x += jp.dir * 270 * dt;
              if (jp.x < jp.minX) { jp.x = jp.minX; jp.state = 'patrol'; jp.timer = 1.3; }
              if (jp.x > jp.maxX) { jp.x = jp.maxX; jp.state = 'patrol'; jp.timer = 1.3; }
              if (jp.timer <= 0) { jp.state = 'patrol'; jp.timer = 1.4; }
            }
            for (const p of pList) {
              if ((p.invulnTimer || 0) <= 0 && Math.abs(p.x - jp.x) < jp.w * 0.44 + 22 && p.y > jp.y - jp.h + 12) {
                if (typeof hurtPlayer === 'function') hurtPlayer(p, '被裝甲機槍吉普車撞擊！', 22);
              }
            }
          }
        }
      }

      // 5g. 12-2 關底 4 階段大魔王：遺跡重裝武裝直升機 AI
      const hb = s12.heliBoss;
      if (hb && bossRef && bossRef.isContraRiverHeli) {
        if (hb.flash > 0) hb.flash = Math.max(0, hb.flash - dt);
        if (hb.muzzleFlash > 0) hb.muzzleFlash = Math.max(0, hb.muzzleFlash - dt);
        if (bossRef.hitFlash > 0) hb.flash = Math.max(hb.flash, bossRef.hitFlash);
        hb.rotorPhase += dt * 28;
        hb.hoverT += dt;

        if (bossRef.dead || bossRef.dying) {
          if (!hb.dead) {
            hb.dead = true;
            s12.explosions.push({ x: hb.x, y: hb.y, r: 34, maxR: 280, life: 0.9, maxLife: 0.9 });
            if (typeof spawnParticles === 'function') {
              spawnParticles(hb.x, hb.y, '#f97316', 36, true);
              spawnParticles(hb.x, hb.y, '#fde047', 26, true);
            }
            if (window.vipCam) window.vipCam.onWin();
          }
        } else {
          if (leadP && !s12.bossTriggered && (leadP.x >= BOSS_TRIGGER_X || leadP.x >= 10380)) {
            s12.bossTriggered = true;
            if (typeof addFloatText === 'function') addFloatText(hb.x - 100, hb.y + 90, '🚁 警告！遺跡重裝武裝直升機降臨！', '#fde047');
            if (window.vipCam) window.vipCam.onBossEnter();
          }
          if (s12.bossTriggered && leadP) {
            const hpRatio = bossRef.hp / Math.max(1, bossRef.maxHp);
            const enraged = hpRatio <= 0.5;
            if (enraged && !hb.halfHpAnnounced) {
              hb.halfHpAnnounced = true;
              if (typeof addFloatText === 'function') addFloatText(hb.x, hb.y - 95, '🔥 武裝直升機狂暴！雙側飛彈齊射！', '#f97316');
              if (window.vipCam) window.vipCam.onBossHalfHp();
            }
            if (enraged) {
              hb.smokeCd -= dt;
              if (hb.smokeCd <= 0) {
                hb.smokeCd = 0.16;
                if (typeof spawnParticles === 'function') {
                  spawnParticles(hb.x + (Math.random() - 0.5) * 90, hb.y - 20, '#475569', 2, false);
                  spawnParticles(hb.x + (Math.random() - 0.5) * 70, hb.y, '#f97316', 1, true);
                }
              }
            }

            s12.bossBarrelCd = (s12.bossBarrelCd ?? 8.5) - dt;
            if (s12.bossBarrelCd <= 0) {
              s12.bossBarrelCd = 9.5;
              const aliveArenaBarrels = s12.barrels.filter(b => !b.exploded && b.x >= 10450).length;
              if (aliveArenaBarrels < 2) {
                const bx = 10680 + Math.random() * 480;
                s12.barrels.push({ id: 'b122_drop_' + Math.floor(performance.now()), x: bx, y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0.25 });
                if (typeof addFloatText === 'function') addFloatText(bx + 44, GROUND_Y - 125, '🛢️ 橋面補刷紅油桶！引爆破防！', '#fb923c');
              }
            }

            const minHX = Math.max(BOSS_ARENA_MIN_X + 120, 10580);
            const maxHX = Math.min(BOSS_ARENA_MAX_X - 80, 11300);
            hb.facingRight = (leadP.x > hb.x + 25);

            hb.timer -= dt;
            if (hb.state === 'cruise') {
              hb.x += hb.vx * dt;
              if (hb.x <= minHX) { hb.x = minHX; hb.vx = Math.abs(hb.vx); }
              if (hb.x >= maxHX) { hb.x = maxHX; hb.vx = -Math.abs(hb.vx); }
              hb.y += ((205 + Math.sin(hb.hoverT * 3) * 20) - hb.y) * Math.min(1, dt * 5);
              if (hb.timer <= 0) {
                hb.phaseIdx = (hb.phaseIdx + 1) % (enraged ? 4 : 3);
                if (hb.phaseIdx === 0) {
                  hb.state = 'strafe'; hb.timer = 2.0; hb.burstLeft = enraged ? 7 : 5; hb.burstCd = 0.2;
                } else if (hb.phaseIdx === 1) {
                  hb.state = 'carpet'; hb.timer = 2.4; hb.burstLeft = enraged ? 6 : 4; hb.burstCd = 0.35;
                  hb.vx = (hb.x > (minHX + maxHX) * 0.5) ? -250 : 250;
                } else if (hb.phaseIdx === 2) {
                  hb.state = 'reinforce'; hb.timer = 1.6; hb.burstLeft = 1; hb.burstCd = 0.4;
                } else {
                  hb.state = 'missile'; hb.timer = 2.2; hb.burstLeft = 3; hb.burstCd = 0.35;
                }
              }
            } else if (hb.state === 'strafe') {
              hb.y += (195 - hb.y) * Math.min(1, dt * 4);
              hb.burstCd -= dt;
              if (hb.burstLeft > 0 && hb.burstCd <= 0) {
                hb.burstLeft--;
                hb.burstCd = enraged ? 0.22 : 0.30;
                const ang = Math.atan2((leadP.y - 44) - (hb.y + 38), leadP.x - hb.x);
                s12.enemyProjectiles.push({
                  kind: 'bullet',
                  x: hb.x + (hb.facingRight ? 65 : -65),
                  y: hb.y + 38,
                  vx: Math.cos(ang) * 440,
                  vy: Math.sin(ang) * 440,
                  r: 9,
                  dmg: 15,
                  life: 3.2
                });
                if (typeof playSfx === 'function') playSfx('fireball');
              }
              if (hb.timer <= 0) { hb.state = 'cruise'; hb.timer = enraged ? 1.1 : 1.6; }
            } else if (hb.state === 'carpet') {
              hb.y += (290 - hb.y) * Math.min(1, dt * 4.5);
              hb.x += hb.vx * dt;
              if (hb.x <= minHX) { hb.x = minHX; hb.vx = Math.abs(hb.vx); }
              if (hb.x >= maxHX) { hb.x = maxHX; hb.vx = -Math.abs(hb.vx); }
              hb.burstCd -= dt;
              if (hb.burstLeft > 0 && hb.burstCd <= 0) {
                hb.burstLeft--;
                hb.burstCd = enraged ? 0.32 : 0.42;
                s12.enemyProjectiles.push({
                  kind: 'mortar',
                  x: hb.x,
                  y: hb.y + 52,
                  vx: hb.vx * 0.22,
                  vy: 90,
                  r: 13,
                  dmg: 22,
                  life: 3.5
                });
                if (typeof playSfx === 'function') playSfx('brick');
              }
              if (hb.timer <= 0) { hb.state = 'cruise'; hb.timer = enraged ? 1.0 : 1.5; hb.vx = hb.facingRight ? 130 : -130; }
            } else if (hb.state === 'reinforce') {
              hb.y += (180 - hb.y) * Math.min(1, dt * 4);
              hb.burstCd -= dt;
              if (hb.burstLeft > 0 && hb.burstCd <= 0) {
                hb.burstLeft = 0;
                const aliveParas = s12.soldiers.filter(s => !s.dead && s.type === 'para').length;
                if (aliveParas < 3) {
                  if (typeof addFloatText === 'function') addFloatText(hb.x, hb.y - 70, '🪂 直升機空投傘兵增援！', '#f87171');
                  for (let k = 0; k < 2; k++) {
                    s12.soldiers.push({
                      id: 'para_heli_' + Math.floor(performance.now()) + '_' + k,
                      type: 'para',
                      x: Math.max(minHX, Math.min(maxHX, hb.x + (k === 0 ? -120 : 120))),
                      y: hb.y + 40,
                      dir: -1, hp: 7, maxHp: 7, w: 126, h: 160,
                      state: 'drop', timer: 1.0 + k * 0.3, frame: 0, animT: 0, flash: 0, dead: false
                    });
                  }
                }
              }
              if (hb.timer <= 0) { hb.state = 'cruise'; hb.timer = enraged ? 1.1 : 1.6; }
            } else if (hb.state === 'missile') {
              hb.y += (230 - hb.y) * Math.min(1, dt * 4);
              hb.burstCd -= dt;
              if (hb.burstLeft > 0 && hb.burstCd <= 0) {
                hb.burstLeft--;
                hb.burstCd = 0.52;
                const ang = Math.atan2((leadP.y - 44) - (hb.y + 30), leadP.x - hb.x);
                [-0.16, 0.16].forEach((off) => {
                  s12.enemyProjectiles.push({
                    kind: 'rocket',
                    x: hb.x + (hb.facingRight ? 55 : -55),
                    y: hb.y + 36,
                    vx: Math.cos(ang + off) * 350,
                    vy: Math.sin(ang + off) * 350,
                    r: 13,
                    dmg: 24,
                    life: 3.6
                  });
                });
                if (typeof playSfx === 'function') playSfx('ult');
              }
              if (hb.timer <= 0) { hb.state = 'cruise'; hb.timer = 1.1; }
            }
            bossRef.x = hb.x;
            bossRef.y = hb.y + 45;
          }
        }
      }


      // 5h. 12-3 墨漬減速池更新（硯台墨砲兵與大魔王潑墨干擾）
      if (Array.isArray(s12.inkPuddles)) {
        for (let pi = s12.inkPuddles.length - 1; pi >= 0; pi--) {
          const pd = s12.inkPuddles[pi];
          pd.life -= dt;
          if (pd.life <= 0) {
            s12.inkPuddles.splice(pi, 1);
            continue;
          }
          for (const p of pList) {
            if (Math.abs(p.x - pd.x) < pd.r && Math.abs(p.y - pd.y) < 28) {
              const wasSlow = (p.inkSlowTimer || 0) > 0.2;
              p.inkSlowTimer = Math.max(p.inkSlowTimer || 0, 1.35);
              if (!wasSlow && typeof addFloatText === 'function') {
                addFloatText(p.x, p.y - 102, '🖤 踩到墨漬！移動減速！', '#94a3b8');
              }
              if (Math.random() < 0.2 && typeof spawnParticles === 'function') {
                spawnParticles(p.x, p.y - 6, '#1e293b', 2, false);
              }
            }
          }
        }
      }

      // 5i. 12-3 關底最終大魔王：國語課本大魔王【三層破封印・合書芯】AI
      const bb = s12.bookBoss;
      if (bb && bossRef && bossRef.isContraMandarinBook) {
        if (bb.flash > 0) bb.flash = Math.max(0, bb.flash - dt);
        if (bossRef.hitFlash > 0) bb.flash = Math.max(bb.flash, bossRef.hitFlash);
        bb.hoverT += dt;

        const TYPO_POOL = [
          { bad: '因該', good: '應該' },
          { bad: '慌然大悟', good: '恍然大悟' },
          { bad: '向日癸', good: '向日葵' },
          { bad: '迫不急待', good: '迫不及待' },
          { bad: '一凡風順', good: '一帆風順' },
          { bad: '克苦耐勞', good: '刻苦耐勞' },
          { bad: '在見', good: '再見' },
          { bad: '專心至志', good: '專心致志' }
        ];
        const spawnTypoWave = (count) => {
          s12.typoTablets = [];
          const usedIdx = new Set();
          for (let k = 0; k < count; k++) {
            let idx = Math.floor(Math.random() * TYPO_POOL.length);
            let guard = 0;
            while (usedIdx.has(idx) && guard < 12) { idx = (idx + 1) % TYPO_POOL.length; guard++; }
            usedIdx.add(idx);
            const item = TYPO_POOL[idx];
            const tx = 10580 + k * 215 + (Math.random() * 50 - 25);
            const ty = GROUND_Y - (k % 2 === 0 ? 195 : 275);
            s12.typoTablets.push({
              id: 'typo_' + Math.floor(performance.now()) + '_' + k,
              bad: item.bad,
              good: item.good,
              x: tx,
              y: ty,
              baseY: ty,
              w: 112,
              h: 58,
              hp: 6 + bb.sealLayer * 2,
              maxHp: 6 + bb.sealLayer * 2,
              phase: k * 1.6,
              flash: 0,
              dead: false
            });
          }
        };
        const triggerBookSealOpen = (reasonText) => {
          bb.shieldOpen = true;
          bb.state = 'exposed';
          bb.breakTimer = 6.2;
          bb.activePart = null;
          bb.frame = 3;
          s12.typoTablets = [];
          s12.explosions.push({ x: bb.x, y: bb.y, r: 24, maxR: 220, life: 0.55, maxLife: 0.55 });
          if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.36);
          if (typeof playSfx === 'function') playSfx('ult');
          if (typeof spawnParticles === 'function') {
            spawnParticles(bb.x, bb.y, '#fde047', 30, true);
            spawnParticles(bb.x, bb.y, '#fb7185', 22, true);
          }
          if (typeof addFloatText === 'function') {
            addFloatText(bb.x, bb.y - 135, reasonText || '📖 破封印成功！合書芯露出【2.5× 破防傷害】！', '#fde047');
          }
          if (window.vipCam && typeof window.vipCam.onBookSealBreak === 'function') {
            window.vipCam.onBookSealBreak(bb.sealLayer);
          }
        };

        if (Array.isArray(s12.typoTablets) && s12.typoTablets.length > 0 && !bb.shieldOpen && !bb.dead) {
          let aliveCount = 0;
          for (const tb of s12.typoTablets) {
            if (tb.dead) continue;
            aliveCount++;
            if (tb.flash > 0) tb.flash = Math.max(0, tb.flash - dt);
            tb.y = tb.baseY + Math.sin(bb.hoverT * 3.1 + tb.phase) * 14;
          }
          if (aliveCount === 0) {
            triggerBookSealOpen('✨ 錯別字全部訂正！封印崩解【2.5× 破防】！');
          }
        }

        if (s12.sealVictory) {
          s12.sealVictory.t += dt;
          if (!s12.sealVictory.impacted && s12.sealVictory.t >= 0.45) {
            s12.sealVictory.impacted = true;
            if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.52);
            if (typeof playSfx === 'function') playSfx('ult');
            if (typeof spawnParticles === 'function') {
              spawnParticles(s12.sealVictory.x, s12.sealVictory.y, '#ef4444', 38, true);
              spawnParticles(s12.sealVictory.x, s12.sealVictory.y, '#fde047', 34, true);
            }
            if (typeof addFloatText === 'function') {
              addFloatText(s12.sealVictory.x, s12.sealVictory.y - 135, '💮 蓋下「優」字通關封印大印！', '#fde047');
            }
          }
        }

        if (bossRef.dead || bossRef.dying) {
          if (!bb.dead) {
            bb.dead = true;
            bb.shieldOpen = false;
            bb.activePart = null;
            s12.typoTablets = [];
            s12.explosions.push({ x: bb.x, y: bb.y, r: 34, maxR: 290, life: 0.95, maxLife: 0.95 });
            s12.sealVictory = { x: bb.x, y: Math.min(GROUND_Y - 125, bb.y), t: 0, impacted: false };
            if (typeof spawnParticles === 'function') {
              spawnParticles(bb.x, bb.y, '#fde047', 38, true);
              spawnParticles(bb.x, bb.y, '#e11d48', 28, true);
            }
            if (window.vipCam) window.vipCam.onWin();
          }
        } else {
          if (leadP && !s12.bossTriggered && (leadP.x >= BOSS_TRIGGER_X || leadP.x >= 10380)) {
            s12.bossTriggered = true;
            spawnTypoWave(2);
            if (typeof addFloatText === 'function') addFloatText(bb.x - 110, bb.y - 130, '📖 國語課本大魔王現身！射破錯字石牌破防！', '#fde047');
            if (window.vipCam) window.vipCam.onBossEnter();
          }

          if (s12.bossTriggered && leadP) {
            const hpRatio = bossRef.hp / Math.max(1, bossRef.maxHp);
            if (hpRatio <= 0.66 && !bb.phase2Done) {
              bb.phase2Done = true;
              bb.sealLayer = 2;
              bb.shieldOpen = false;
              bb.state = 'sealed';
              bb.activePart = null;
              bb.timer = 1.6;
              spawnTypoWave(2);
              s12.explosions.push({ x: bb.x, y: bb.y, r: 22, maxR: 210, life: 0.5, maxLife: 0.5 });
              if (typeof addFloatText === 'function') addFloatText(bb.x, bb.y - 140, '🔥 第二層封印啟動！快跳上書籤跳台閃避！', '#fb923c');
              if (window.vipCam) window.vipCam.onBossHalfHp();
            } else if (hpRatio <= 0.33 && !bb.phase3Done) {
              bb.phase3Done = true;
              bb.sealLayer = 3;
              bb.shieldOpen = false;
              bb.state = 'sealed';
              bb.activePart = null;
              bb.timer = 1.3;
              spawnTypoWave(3);
              s12.explosions.push({ x: bb.x, y: bb.y, r: 26, maxR: 240, life: 0.6, maxLife: 0.6 });
              if (typeof addFloatText === 'function') addFloatText(bb.x, bb.y - 140, '⚡ 最終第三層【合書芯】狂暴封印！', '#f43f5e');
              if (window.vipCam) window.vipCam.onBossHalfHp();
            }

            s12.bossBarrelCd = (s12.bossBarrelCd ?? 9.0) - dt;
            if (s12.bossBarrelCd <= 0) {
              s12.bossBarrelCd = 10.5;
              const aliveArenaBarrels = s12.barrels.filter(b => !b.exploded && b.x >= 10450).length;
              if (aliveArenaBarrels < 2) {
                const bx = 10660 + Math.random() * 440;
                s12.barrels.push({ id: 'b123_drop_' + Math.floor(performance.now()), x: bx, y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0.25 });
                if (typeof addFloatText === 'function') addFloatText(bx + 44, GROUND_Y - 125, '🛢️ 祭壇補刷紅油桶！引爆可炸碎錯字牌！', '#fb923c');
              }
            }

            const minBX = Math.max(BOSS_ARENA_MIN_X + 260, 10820);
            const maxBX = Math.min(BOSS_ARENA_MAX_X - 70, 11310);
            bb.facingRight = (leadP.x > bb.x + 60);

            if (bb.state === 'exposed') {
              bb.breakTimer -= dt;
              bb.frame = 3;
              bb.y += ((GROUND_Y - 155 + Math.sin(bb.hoverT * 7) * 10) - bb.y) * Math.min(1, dt * 6);
              if (bb.breakTimer <= 0) {
                bb.shieldOpen = false;
                bb.state = 'sealed';
                bb.timer = 1.6;
                bb.frame = 0;
                spawnTypoWave(bb.sealLayer >= 3 ? 3 : 2);
                if (typeof addFloatText === 'function') addFloatText(bb.x, bb.y - 135, '🛡️ 書頁合攏重新封印！打碎錯字牌再次破防！', '#93c5fd');
              }
            } else if (bb.state === 'telegraph' && bb.activePart) {
              const ap = bb.activePart;
              ap.timer -= dt;
              if (ap.flash > 0) ap.flash = Math.max(0, ap.flash - dt);
              bb.frame = ap.kind === 'brush' ? 1 : 2;
              ap.x = bb.x + (bb.facingRight ? 105 : -105);
              ap.y = bb.y + (ap.kind === 'brush' ? -25 : 22);
              if (ap.hp <= 0) {
                triggerBookSealOpen(ap.kind === 'brush' ? '🖌️ 成功打斷巨型毛筆！書芯破防【2.5× 傷害】！' : '💮 成功打斷硃砂大印！書芯破防【2.5× 傷害】！');
              } else if (ap.timer <= 0) {
                if (ap.kind === 'brush') {
                  const dirB = leadP.x < bb.x ? -1 : 1;
                  for (let k = -1; k <= 1; k++) {
                    s12.enemyProjectiles.push({
                      kind: 'ink_wave',
                      x: ap.x,
                      y: ap.y + k * 42,
                      vx: dirB * (360 + bb.sealLayer * 35),
                      vy: k * 45,
                      r: 18,
                      dmg: 20,
                      life: 3.4
                    });
                  }
                  if (typeof playSfx === 'function') playSfx('fireball');
                  if (typeof addFloatText === 'function') addFloatText(ap.x, ap.y - 38, '🖌️ 巨筆揮毫・墨浪斬！', '#60a5fa');
                } else {
                  [-1, 1].forEach((sd) => {
                    s12.enemyProjectiles.push({
                      kind: 'stamp_wave',
                      x: bb.x + sd * 60,
                      y: GROUND_Y - 22,
                      vx: sd * (340 + bb.sealLayer * 40),
                      vy: 0,
                      r: 22,
                      dmg: 24,
                      life: 3.6
                    });
                  });
                  s12.explosions.push({ x: bb.x, y: GROUND_Y - 20, r: 18, maxR: 150, life: 0.4, maxLife: 0.4 });
                  if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.32);
                  if (typeof playSfx === 'function') playSfx('brick');
                  if (typeof addFloatText === 'function') addFloatText(bb.x, bb.y - 120, '💮 硃砂大印震波！快跳上書籤跳台！', '#f43f5e');
                }
                bb.activePart = null;
                bb.state = 'sealed';
                bb.timer = Math.max(1.2, 2.2 - bb.sealLayer * 0.25);
              }
            } else {
              bb.frame = Math.floor(bb.hoverT * 4) % 2;
              const targetX = Math.max(minBX, Math.min(maxBX, 11120 + Math.sin(bb.hoverT * 0.85) * 180));
              const targetY = (GROUND_Y - 175) + Math.sin(bb.hoverT * 2.4) * 28;
              bb.x += (targetX - bb.x) * Math.min(1, dt * 2.8);
              bb.y += (targetY - bb.y) * Math.min(1, dt * 3.5);
              bb.timer -= dt;
              if (bb.timer <= 0) {
                bb.atkIdx = (bb.atkIdx + 1) % 4;
                if (bb.atkIdx === 0) {
                  bb.state = 'telegraph';
                  bb.activePart = {
                    kind: 'brush',
                    x: bb.x - 105,
                    y: bb.y - 25,
                    r: 42,
                    hp: 10 + bb.sealLayer * 3,
                    maxHp: 10 + bb.sealLayer * 3,
                    timer: Math.max(2.1, 2.9 - bb.sealLayer * 0.2),
                    maxTimer: Math.max(2.1, 2.9 - bb.sealLayer * 0.2),
                    flash: 0
                  };
                  if (typeof addFloatText === 'function') addFloatText(bb.x - 90, bb.y - 125, '🎯 集火打斷【巨型毛筆】即可直接破防！', '#fde047');
                } else if (bb.atkIdx === 1) {
                  const cnt = bb.sealLayer >= 3 ? 3 : 2;
                  for (let k = 0; k < cnt; k++) {
                    const aimX = Math.max(10460, Math.min(11240, leadP.x + (k - 0.5) * 180));
                    const flightT = 1.05 + k * 0.15;
                    s12.enemyProjectiles.push({
                      kind: 'ink_bomb',
                      x: bb.x - 45,
                      y: bb.y - 30,
                      vx: (aimX - (bb.x - 45)) / flightT,
                      vy: -360 - k * 40,
                      r: 14,
                      dmg: 16,
                      life: 3.6
                    });
                  }
                  if (typeof playSfx === 'function') playSfx('fireball');
                  bb.timer = Math.max(1.4, 2.3 - bb.sealLayer * 0.25);
                } else if (bb.atkIdx === 2) {
                  bb.state = 'telegraph';
                  bb.activePart = {
                    kind: 'stamp',
                    x: bb.x - 105,
                    y: bb.y + 22,
                    r: 44,
                    hp: 11 + bb.sealLayer * 3,
                    maxHp: 11 + bb.sealLayer * 3,
                    timer: Math.max(2.2, 3.0 - bb.sealLayer * 0.2),
                    maxTimer: Math.max(2.2, 3.0 - bb.sealLayer * 0.2),
                    flash: 0
                  };
                  if (typeof addFloatText === 'function') addFloatText(bb.x - 90, bb.y - 125, '🎯 集火打斷【硃砂大印】即可掀開書芯！', '#fb7185');
                } else {
                  const alivePages = s12.soldiers.filter(s => !s.dead && s.type === 'runaway_page').length;
                  if (alivePages < 2) {
                    if (typeof addFloatText === 'function') addFloatText(bb.x, bb.y - 115, '📄 課本撒出暴走習作頁！', '#facc15');
                    for (let k = 0; k < (bb.sealLayer >= 3 ? 2 : 1); k++) {
                      s12.soldiers.push({
                        id: 'page_boss_' + Math.floor(performance.now()) + '_' + k,
                        type: 'runaway_page',
                        x: bb.x - 120 - k * 140,
                        y: bb.y - 50 - k * 30,
                        baseY: GROUND_Y - 210,
                        dir: -1, hp: 7, maxHp: 7, w: 88, h: 92,
                        state: 'hover', timer: 0.9 + k * 0.35, frame: 0, animT: 0, flash: 0, dead: false, vx: 0, vy: 0
                      });
                    }
                  }
                  if (!Array.isArray(s12.typoTablets) || s12.typoTablets.filter(t => !t.dead).length === 0) {
                    spawnTypoWave(bb.sealLayer >= 3 ? 3 : 2);
                  }
                  bb.timer = Math.max(1.5, 2.3 - bb.sealLayer * 0.22);
                }
              }
            }

            bossRef.x = bb.x;
            bossRef.y = bb.y;
          }
        }
      }

      // 6. 敵方投射物更新與玩家受擊
      for (let i = s12.enemyProjectiles.length - 1; i >= 0; i--) {
        const pr = s12.enemyProjectiles[i];
        pr.life -= dt;
        if (pr.homing124) {
          if ((pr.launchDelay || 0) > 0) {
            pr.launchDelay -= dt;
            pr.vy += 120 * dt;
          } else if (pList.length > 0) {
            let tgt = pList[0], bestD = Infinity;
            for (const cand of pList) {
              const d = Math.hypot(cand.x - pr.x, (cand.y - 46) - pr.y);
              if (d < bestD) { bestD = d; tgt = cand; }
            }
            const desired = Math.atan2((tgt.y - 46) - pr.y, tgt.x - pr.x);
            const curA = Math.atan2(pr.vy || 0, pr.vx || 1);
            let diff = desired - curA;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const maxStep = (pr.turnRate || 3.4) * dt;
            const nextA = curA + Math.max(-maxStep, Math.min(maxStep, diff));
            const spd = pr.homingSpeed || 265;
            pr.vx = Math.cos(nextA) * spd;
            pr.vy = Math.sin(nextA) * spd;
          }
        } else if (pr.kind === 'grenade' || pr.kind === 'mortar' || pr.kind === 'ink_bomb') {
          pr.vy += 760 * dt;
        }
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        let remove = (pr.life <= 0);
        if (pr.kind === 'rocket' && Math.random() < 0.55 && typeof spawnParticles === 'function') {
          spawnParticles(pr.x - Math.sign(pr.vx || 1) * 14, pr.y, '#e2e8f0', 1, false);
        }
        if (pr.kind === 'ink_bomb' && pr.y >= GROUND_Y) {
          if (!Array.isArray(s12.inkPuddles)) s12.inkPuddles = [];
          if (s12.inkPuddles.length >= 6) s12.inkPuddles.shift();
          s12.inkPuddles.push({ x: pr.x, y: GROUND_Y, r: 78, life: 6.5, maxLife: 6.5 });
          if (typeof spawnParticles === 'function') spawnParticles(pr.x, GROUND_Y - 8, '#1e293b', 14, true);
          if (typeof playSfx === 'function') playSfx('stomp');
          remove = true;
        }
        if ((pr.kind === 'grenade' || pr.kind === 'mortar' || pr.kind === 'rocket') && pr.y >= GROUND_Y) {
          s12.explosions.push({ x: pr.x, y: GROUND_Y - 12, r: 14, maxR: 75, life: 0.3, maxLife: 0.3 });
          remove = true;
        }

        for (const p of pList) {
          if (p.invulnTimer > 0) continue;
          if (Math.hypot(p.x - pr.x, (p.y - 46) - pr.y) < (pr.r + 28)) {
            if (pr.kind === 'ink_bomb' || pr.kind === 'ink_wave') p.inkSlowTimer = Math.max(p.inkSlowTimer || 0, 2.0);
            if (typeof hurtPlayer === 'function') hurtPlayer(p, pr.kind === 'stamp_wave' ? '被硃砂印章震波擊中！' : (pr.kind === 'ink_bomb' || pr.kind === 'ink_wave' ? '被濃墨彈擊中並減速！' : '被叢林遺跡火力擊中！'), pr.dmg);
            remove = true;
            break;
          }
        }
        if (remove) s12.enemyProjectiles.splice(i, 1);
      }

      // 7. 爆炸光環特效衰減
      for (let i = s12.explosions.length - 1; i >= 0; i--) {
        const ex = s12.explosions[i];
        ex.life -= dt;
        const t = 1 - Math.max(0, ex.life / ex.maxLife);
        ex.r = ex.maxR * t;
        if (ex.life <= 0) s12.explosions.splice(i, 1);
      }
      s12.barrels.forEach(b => { if (b.flash > 0) b.flash = Math.max(0, b.flash - dt); });
      s12.crates.forEach(c => { if (c.flash > 0) c.flash = Math.max(0, c.flash - dt); });
    }



    // ========================================================================
    // 🌋 第 48 關（12-4）：遺跡崩塌逃亡戰更新引擎＋巨型鑽頭裝甲車 AI＋4 幕過場動畫
    // ========================================================================
    function updateStage12_4(dt) {
      if (currentStage !== 48 || !contraState || !contraState.stage12 || !contraState.stage12.isEscape124) return;
      const s12 = contraState.stage12;
      const db = s12.drillBoss;
      const cs = s12.cutscene124;
      const pList = (typeof players !== 'undefined' && players.length) ? players.filter(p => p && !p.dead && !p.koPlaying) : [];
      const leadP = pList[0] || null;

      // 🎬 12-4 → 13-1 電影級 7 幕過場動畫（含小晴六芒星魔法硬幣召喚向日葵星際戰機，追擊雙魔王衝進第 13 章！）
      if (cs && cs.active && !cs.finished) {
        const ACT_DURS = [4.2, 4.6, 4.8, 5.2, 5.6, 9.6, 6.0]; // 總長 40 秒，第 6 幕保留小晴大喊＋戰機緩緩升空！
        if (!cs.directorInit) {
          cs.directorInit = true;
          cs.act = 0;
          cs.actT = 0;
          cs.elapsed = 0;
          cs.actDurs = ACT_DURS;
          cs.explodeTick = 0;
          cs.untied = false;
          cs.smokePuffs = [];
          cs.ayuX = camX + VIEW_W - 230;
          cs.ayuY = GROUND_Y;
          cs.m1X = cs.ayuX - 135;
          cs.m2X = cs.ayuX + 135;
          cs.vortexX = camX + VIEW_W - 150;
          cs.vortexY = 168;
          // 小晴召喚動畫座標參數
          cs.qingX = camX + 250;
          cs.qingY = GROUND_Y;
          cs.circleX = camX + VIEW_W * 0.54;
          cs.circleY = GROUND_Y - 12;
          cs.coinX = cs.qingX + 52;
          cs.coinY = GROUND_Y - 105;
          cs.fighterX = cs.circleX;
          cs.fighterY = GROUND_Y - 135;
          cs.fighterAngle = 0;
          cs.fighterScale = 0;
          cs.boarded = false;
          cs.qingBoarded = false;
          cs._actEntered = -1;
          cs._coinFired = false;
          cs._circleFlash = false;
          cs._qingShouted = false;
          cs._fighterSummoned = false;
          cs.fighterEmerge = 0;
          cs._blastOff = false;
          pList.forEach((p, idx) => {
            p.y = GROUND_Y;
            p.vx = 0; p.vy = 0;
            p.onGround = true;
            p.facing = 1;
            p._hiddenInCutscene124 = false;
            p.x = Math.min(camX + 440, Math.max(camX + 260, p.x)) - idx * 55;
            p.invulnTimer = 99;
          });
        }

        // 更新煙霧粒子
        for (let si = cs.smokePuffs.length - 1; si >= 0; si--) {
          const sp = cs.smokePuffs[si];
          sp.life -= dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.r += sp.grow * dt;
          if (sp.life <= 0) cs.smokePuffs.splice(si, 1);
        }

        // 系統鎖定玩家無敵與基本狀態
        for (const p of pList) {
          p.invulnTimer = 99;
          p.vx = 0;
          p.vy = 0;
          if (!p._hiddenInCutscene124) {
            p.y = GROUND_Y;
            p.onGround = true;
            p.facing = 1;
          }
        }

        cs.elapsed += dt;
        cs.actT += dt;
        const act = cs.act;
        const at = cs.actT;

        // 剛進入每一幕時觸發一次專屬音效與特效
        if (cs._actEntered !== act) {
          cs._actEntered = act;
          if (act === 0) {
            if (typeof playSuccessMusic === 'function') playSuccessMusic();
            shakeTime = 0.85; flashAlpha = 0.75;
          } else if (act === 1) {
            flashAlpha = 0.45;
            for (const p of pList) p.inSlugVehicle = false;
            if (typeof playSfx === 'function') playSfx('jump');
          } else if (act === 2) {
            // 第 3 幕：紫黑煙霧彈突襲！思進教頭＆俊志主任衝出截胡！
            shakeTime = 0.78; flashAlpha = 0.55;
            if (typeof playSfx === 'function') playSfx('bossWarn');
            if (typeof stopSuccessMusic === 'function') stopSuccessMusic();
            if (typeof window.playW94HelpBgm === 'function') window.playW94HelpBgm();
            cs.m1X = cs.ayuX - 135;
            cs.m2X = cs.ayuX + 135;
            pList.forEach((p, idx) => { p.x = Math.min(p.x, cs.ayuX - 300 - idx * 58); });
            for (let k = 0; k < 36; k++) {
              const ang = (k / 36) * Math.PI * 2 + Math.random() * 0.3;
              const spd = 20 + Math.random() * 75;
              cs.smokePuffs.push({
                x: cs.ayuX + (Math.random() - 0.5) * 165,
                y: GROUND_Y - 75 + (Math.random() - 0.5) * 95,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 18,
                r: 40 + Math.random() * 48,
                grow: 18 + Math.random() * 14,
                life: 2.8 + Math.random() * 1.4,
                maxLife: 4.2,
                col: k % 3 === 0 ? 'rgba(88, 28, 135, 0.90)' : (k % 3 === 1 ? 'rgba(30, 27, 75, 0.92)' : 'rgba(100, 116, 139, 0.84)')
              });
            }
          } else if (act === 3) {
            // 第 4 幕：撕開天空紫金宇宙裂縫，雙魔王架著哭哭小武老師飛進太空！
            shakeTime = 0.5;
            if (typeof playSfx === 'function') playSfx('fireball');
            shockwaves.push({ x: cs.vortexX, y: cs.vortexY, r: 24, maxR: 250, alpha: 0.96, color: '#a855f7' });
          } else if (act === 4) {
            // 第 5 幕：主角 2 小晴登場！亮出六芒星魔法硬幣並裝填能量槍！
            if (typeof window.stopW94HelpBgm === 'function') window.stopW94HelpBgm();
            if (typeof playSfx === 'function') playSfx('powerup');
            cs.qingX = camX + 225;
            cs.qingY = GROUND_Y;
            cs.circleX = camX + VIEW_W * 0.58;
            cs.circleY = GROUND_Y - 12;
            pList.forEach((p, idx) => {
              p.x = Math.min(camX + 390, Math.max(camX + 320, p.x)) - idx * 52;
              p.facing = 1;
            });
            shockwaves.push({ x: cs.qingX, y: GROUND_Y - 90, r: 16, maxR: 150, alpha: 0.92, color: '#fde047' });
          } else if (act === 5) {
            // 第 6 幕：六芒星魔法硬幣落地閃耀白金光，地面展開巨型六芒星法陣召喚向日葵星際戰機！
            flashAlpha = 0.72;
            shakeTime = 0.35;
            if (typeof playSfx === 'function') playSfx('coin');
            shockwaves.push({ x: cs.circleX, y: cs.circleY, r: 18, maxR: 240, alpha: 0.95, color: '#ffffff' });
            if (typeof spawnParticles === 'function') {
              spawnParticles(cs.circleX, cs.circleY, '#fde047', 26, true);
              spawnParticles(cs.circleX, cs.circleY, '#ffffff', 20, true);
            }
          } else if (act === 6) {
            // 第 7 幕：主角與小晴登機，向日葵星際戰機全速衝入宇宙裂縫直奔第 13 章！
            cs.fighterX = cs.circleX;
            cs.fighterY = GROUND_Y - 135;
            cs.fighterAngle = 0;
            cs.fighterScale = 1;
            if (typeof playSfx === 'function') playSfx('powerup');
          }
        }

        // 各幕專屬連續演出動作
        if (act === 0) {
          if (at < 3.6) {
            cs.explodeTick -= dt;
            if (cs.explodeTick <= 0) {
              cs.explodeTick = 0.34;
              const ex = db.x + (Math.random() - 0.5) * 210;
              const ey = GROUND_Y - 50 - Math.random() * 130;
              if (typeof playSfx === 'function') playSfx('brick');
              shakeTime = Math.max(shakeTime, 0.22);
              shockwaves.push({ x: ex, y: ey, r: 16, maxR: 130, alpha: 0.92, color: '#f97316' });
              if (typeof spawnParticles === 'function') {
                spawnParticles(ex, ey, '#f97316', 12, true);
                spawnParticles(ex, ey, '#fde047', 10, true);
              }
            }
          }
          pList.forEach((p, idx) => {
            const stopX = camX + 490 - idx * 55;
            if (p.x < stopX) {
              p.vx = 95;
              p.x = Math.min(stopX, p.x + 95 * dt);
            }
          });
        } else if (act === 1) {
          let leadArrived = false;
          pList.forEach((p, idx) => {
            const targetHeroX = cs.ayuX - 190 - idx * 58;
            if (p.x < targetHeroX - 2) {
              p.vx = 145;
              p.facing = 1;
              p.x = Math.min(targetHeroX, p.x + 145 * dt);
              p.runTime = (p.runTime || 0) + dt * 9.5;
            } else {
              p.vx = 0;
              if (idx === 0) leadArrived = true;
            }
          });
          if (!cs.untied && (leadArrived || at >= 2.2)) {
            cs.untied = true;
            if (typeof playSfx === 'function') playSfx('powerup');
            shockwaves.push({ x: cs.ayuX, y: cs.ayuY - 72, r: 14, maxR: 145, alpha: 0.92, color: '#4ade80' });
            if (typeof spawnParticles === 'function') {
              spawnParticles(cs.ayuX, cs.ayuY - 72, '#fde047', 24, true);
              spawnParticles(cs.ayuX, cs.ayuY - 72, '#4ade80', 16, true);
            }
          }
        } else if (act === 2) {
          if (at >= 0.8) {
            cs.ayuY = GROUND_Y - 32 - Math.abs(Math.sin(at * 12)) * 12;
          }
        } else if (act === 3) {
          const prog = Math.min(1, at / 4.2);
          const k = Math.min(1, dt * (0.75 + prog * 1.4));
          cs.m1X += ((cs.vortexX - 82) - cs.m1X) * k;
          cs.ayuX += (cs.vortexX - cs.ayuX) * k;
          cs.m2X += ((cs.vortexX + 82) - cs.m2X) * k;
          cs.ayuY += (cs.vortexY - cs.ayuY) * k;
          pList.forEach((p, idx) => {
            const chaseX = camX + VIEW_W - 340 - idx * 52;
            if (p.x < chaseX - 2) {
              p.vx = 95;
              p.facing = 1;
              p.x = Math.min(chaseX, p.x + 95 * dt);
              p.runTime = (p.runTime || 0) + dt * 8.5;
            } else {
              p.vx = 0;
            }
          });
        } else if (act === 4) {
          // 小晴發射金幣觸發一次砲聲與光波
          if (at >= 3.2 && !cs._coinFired) {
            cs._coinFired = true;
            shakeTime = 0.28;
            flashAlpha = 0.42;
            if (typeof playSfx === 'function') playSfx('fireball');
            if (typeof spawnParticles === 'function') {
              spawnParticles(cs.qingX + 76, GROUND_Y - 122, '#fde047', 22, true);
              spawnParticles(cs.qingX + 76, GROUND_Y - 122, '#f97316', 16, true);
            }
          }
          // 計算金幣弧線座標
          if (at >= 3.2) {
            const fp = Math.min(1, (at - 3.2) / 2.2);
            const sx0 = cs.qingX + 76, sy0 = GROUND_Y - 122;
            cs.coinX = sx0 + (cs.circleX - sx0) * fp;
            cs.coinY = sy0 + (cs.circleY - sy0) * fp - Math.sin(fp * Math.PI) * 145;
          }
        } else if (act === 5) {
          // 1) at >= 3.2s：六芒星法陣繪製完成，主角 2 小晴大喊「出來吧！向日葵戰機！」
          if (at >= 3.2 && !cs._qingShouted) {
            cs._qingShouted = true;
            shakeTime = 0.30;
            flashAlpha = 0.38;
            if (typeof playSfx === 'function') playSfx('powerup');
            shockwaves.push({ x: cs.qingX, y: GROUND_Y - 115, r: 16, maxR: 175, alpha: 0.95, color: '#fde047' });
            if (typeof spawnParticles === 'function') {
              spawnParticles(cs.qingX, GROUND_Y - 115, '#fde047', 22, true);
              spawnParticles(cs.circleX, cs.circleY, '#ffffff', 18, true);
            }
          }
          // 2) at >= 5.0s：白金光柱升起，向日葵星際戰機從魔法陣中「慢慢浮現升空」（耗時 3.6 秒）！
          if (at >= 5.0 && !cs._fighterSummoned) {
            cs._fighterSummoned = true;
            shakeTime = 0.55;
            flashAlpha = 0.65;
            if (typeof playSfx === 'function') playSfx('ult');
            shockwaves.push({ x: cs.circleX, y: cs.circleY - 24, r: 22, maxR: 320, alpha: 1.0, color: '#fde047' });
            if (typeof spawnParticles === 'function') {
              spawnParticles(cs.circleX, cs.circleY - 24, '#fde047', 36, true);
              spawnParticles(cs.circleX, cs.circleY - 24, '#38bdf8', 26, true);
            }
          }
          if (at >= 5.0) {
            const emergeP = Math.min(1, (at - 5.0) / 3.6);
            const ease = 1 - Math.pow(1 - emergeP, 2.2);
            cs.fighterEmerge = emergeP;
            cs.fighterScale = 0.68 + 0.32 * ease;
            cs.fighterX = cs.circleX;
            cs.fighterY = (GROUND_Y + 38) - ease * 173 + (emergeP >= 0.85 ? Math.sin(at * 5) * 4.5 : 0);
            if (emergeP < 0.96 && typeof spawnParticles === 'function' && Math.random() < 0.48) {
              const px = cs.circleX + (Math.random() - 0.5) * 185;
              spawnParticles(px, cs.circleY - 6, Math.random() < 0.6 ? '#fde047' : '#38bdf8', 2, false);
            }
          }
        } else if (act === 6) {
          // 0 ~ 1.6s：主角群與小晴跑向並躍入向日葵星際戰機！
          if (at < 1.6) {
            let allIn = true;
            pList.forEach((p) => {
              if (!p._hiddenInCutscene124) {
                const dx = cs.fighterX - p.x;
                if (Math.abs(dx) > 26) {
                  allIn = false;
                  const dir = dx >= 0 ? 1 : -1;
                  p.facing = dir;
                  p.vx = dir * 240;
                  p.x += dir * 240 * dt;
                  p.runTime = (p.runTime || 0) + dt * 11;
                } else {
                  p._hiddenInCutscene124 = true;
                  if (typeof spawnParticles === 'function') spawnParticles(cs.fighterX, cs.fighterY, '#fde047', 16, true);
                }
              }
            });
            if (!cs.qingBoarded) {
              const qdx = cs.fighterX - cs.qingX;
              if (Math.abs(qdx) > 26) {
                cs.qingX += Math.sign(qdx) * 260 * dt;
              } else {
                cs.qingBoarded = true;
                if (typeof spawnParticles === 'function') spawnParticles(cs.fighterX, cs.fighterY, '#38bdf8', 16, true);
              }
            }
            if (allIn && cs.qingBoarded) cs.boarded = true;
            cs.fighterY = GROUND_Y - 135 + Math.sin(at * 8) * 5;
          } else {
            // 強制確保全體已登機，戰機點燃超載尾焰高速衝入紫金宇宙裂縫！
            if (!cs._blastOff) {
              cs._blastOff = true;
              cs.boarded = true;
              cs.qingBoarded = true;
              pList.forEach((p) => { p._hiddenInCutscene124 = true; });
              shakeTime = 0.55;
              flashAlpha = 0.55;
              if (typeof playSfx === 'function') playSfx('ult');
              shockwaves.push({ x: cs.fighterX, y: cs.fighterY, r: 20, maxR: 220, alpha: 0.95, color: '#38bdf8' });
            }
            const flyP = Math.min(1, (at - 1.6) / 2.5);
            const ease = flyP * flyP;
            const startX = cs.circleX, startY = GROUND_Y - 135;
            cs.fighterX = startX + (cs.vortexX - startX) * ease;
            cs.fighterY = startY + (cs.vortexY - startY) * ease;
            cs.fighterAngle = Math.atan2(cs.vortexY - startY, cs.vortexX - startX);
            cs.fighterScale = flyP > 0.72 ? Math.max(0.05, 1 - (flyP - 0.72) / 0.28) : 1.05;
            if (flyP < 0.92 && typeof spawnParticles === 'function' && Math.random() < 0.55) {
              spawnParticles(cs.fighterX - 30, cs.fighterY + 12, '#38bdf8', 3, false);
              spawnParticles(cs.fighterX - 36, cs.fighterY + 14, '#fde047', 2, false);
            }
            if (flyP >= 0.98 && !cs._warpFlash) {
              cs._warpFlash = true;
              flashAlpha = 0.92;
              shakeTime = 0.45;
              if (typeof playSfx === 'function') playSfx('powerup');
              if (typeof spawnParticles === 'function') {
                spawnParticles(cs.vortexX, cs.vortexY, '#fde047', 42, true);
                spawnParticles(cs.vortexX, cs.vortexY, '#a855f7', 36, true);
              }
            }
          }
        }

        // 一幕播完平順進入下一幕
        if (cs.actT >= ACT_DURS[act]) {
          cs.act++;
          cs.actT = 0;
          if (cs.act >= ACT_DURS.length) {
            cs.finished = true;
            cs.active = false;
            contraState.wallCleared = true;
            pList.forEach((p) => { p._hiddenInCutscene124 = false; });
            if (typeof window.stopW94HelpBgm === 'function') window.stopW94HelpBgm();
            const heroNames = players.map((p) => p.hero.name).join(' 與 ');
            showEndModal(true, heroNames + ' 擊毀巨型鑽頭車後，由小晴發射【六芒星魔法硬幣】展開召喚法陣，成功召喚【🌻 向日葵星際戰機】衝進宇宙裂縫追擊雙魔王，正式邁向【🌌 第 13 章・星際大戰】！');
          }
        }
        return;
      }

      // 1. 慢速逃亡推進：前段 95 px/s（從容打怪拆碉堡），中段鑽頭車破牆後 115 px/s
      const maxScrollX = 11050;
      const curScroll = (db && db.engaged) ? 115 : (s12.scrollSpeed || 95);
      if (camX < maxScrollX) {
        camX = Math.min(maxScrollX, camX + curScroll * dt);
      }

      for (const p of pList) {
        p.inSlugVehicle = true;
        if (camX < maxScrollX) p.x += curScroll * dt * 0.85;
        const minPx = camX + ((db && db.engaged) ? 210 : 85);
        const maxPx = camX + VIEW_W - 80;
        if (p.x < minPx) p.x = minPx;
        if (p.x > maxPx) p.x = maxPx;
      }

      // 2. 中段（camX >= 3800）觸發巨型鑽頭裝甲車破牆追擊！
      if (db && !db.engaged && !db.dead && camX >= 3800) {
        db.engaged = true;
        db.x = camX - 120;
        db.y = GROUND_Y;
        if (bossRef) { bossRef.x = db.x; bossRef.y = GROUND_Y; }
        shakeTime = Math.max(shakeTime, 0.75);
        flashAlpha = Math.max(flashAlpha, 0.45);
        if (typeof playSfx === 'function') playSfx('bossWarn');
        const hpWrap = document.getElementById('bossHpWrap');
        if (hpWrap) hpWrap.style.display = 'block';
        if (typeof updateBossHud === 'function') updateBossHud();
        if (typeof showToast === 'function') {
          showToast('🚨 轟隆！！巨型鑽頭裝甲車衝破石牆追上來了！小心追蹤飛彈，快開槍射爆它！', 4200);
        }
      }

      // 3. 鑽頭車追擊時，玩家朝前射擊會同步觸發戰車後方自動副砲反擊！
      s12.rearTurretCd = Math.max(0, (s12.rearTurretCd || 0) - dt);
      if (db && db.engaged && !db.dead && bossRef && !bossRef.dead && s12.rearTurretCd <= 0 && Array.isArray(projectiles)) {
        const recentShot = projectiles.find(pr => pr && !pr.fromEnemy && !pr.isRearAuto124 && pr.owner && pr.vx > 0 && pr.x > db.x + 80);
        if (recentShot) {
          s12.rearTurretCd = 0.26;
          const own = recentShot.owner;
          projectiles.push({
            x: own.x - 28,
            y: own.y - 54,
            vx: -760,
            vy: (Math.random() - 0.5) * 40,
            r: 10,
            life: 1.2,
            fromEnemy: false,
            owner: own,
            contraBullet: true,
            contraKind: recentShot.contraKind || contraState.weapon || 'S',
            dmgMult: 0.95,
            color: '#facc15',
            isRearAuto124: true,
            hitIds: new Set()
          });
        }
      }

      // 4. 崩塌天花板落石
      s12.rockWarnTimer = (s12.rockWarnTimer ?? 2.6) - dt;
      if (s12.rockWarnTimer <= 0) {
        s12.rockWarnTimer = (db && db.enraged) ? 1.45 : ((db && db.engaged) ? 1.95 : 2.6);
        const rx = camX + 360 + Math.random() * (VIEW_W - 460);
        s12.boulders124.push({
          id: 'rk124_' + Math.random().toString(36).slice(2),
          x: rx, y: 65, vy: 0, r: 28, warn: 0.75, rot: 0, hp: 2.2, flash: 0
        });
      }
      for (let i = s12.boulders124.length - 1; i >= 0; i--) {
        const rk = s12.boulders124[i];
        if (rk.flash > 0) rk.flash = Math.max(0, rk.flash - dt);
        if (rk.warn > 0) { rk.warn -= dt; continue; }
        rk.vy += 940 * dt;
        rk.y += rk.vy * dt;
        rk.rot += 5.0 * dt;

        if (Array.isArray(projectiles)) {
          for (let j = projectiles.length - 1; j >= 0; j--) {
            const pr = projectiles[j];
            if (!pr || pr.fromEnemy) continue;
            if (Math.hypot(pr.x - rk.x, pr.y - rk.y) < rk.r + (pr.r || 8) + 6) {
              const hRk = (typeof calcContraPropRpgHit === 'function') ? calcContraPropRpgHit(pr, 8) : { hpLoss: 1.2, rpgDmg: 20, isCrit: false };
              rk.hp -= hRk.hpLoss;
              rk.flash = 0.12;
              if (!pr.pierce) { pr.life = 0; projectiles.splice(j, 1); }
              if (rk.hp <= 0) {
                score += 250;
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof spawnParticles === 'function') spawnParticles(rk.x, rk.y, '#a8a29e', 16, true);
                if (typeof addFloatText === 'function') addFloatText(rk.x, rk.y - 20, '🪨 擊碎落石 +250', '#fde047');
                s12.boulders124.splice(i, 1);
              }
              break;
            }
          }
        }
        if (!s12.boulders124[i]) continue;

        for (const p of pList) {
          if ((p.invulnTimer || 0) > 0) continue;
          if (Math.hypot(p.x - rk.x, (p.y - 44) - rk.y) < rk.r + 30) {
            if (typeof hurtPlayer === 'function') hurtPlayer(p, '遭崩塌遺跡落石砸中！', 120);
            if (typeof spawnParticles === 'function') spawnParticles(rk.x, rk.y, '#d6d3d1', 14, true);
            s12.boulders124.splice(i, 1);
            break;
          }
        }
        if (s12.boulders124[i] && rk.y >= GROUND_Y - 10) {
          if (typeof spawnParticles === 'function') spawnParticles(rk.x, GROUND_Y - 8, '#a8a29e', 10, true);
          shakeTime = Math.max(shakeTime, 0.1);
          s12.boulders124.splice(i, 1);
        }
      }

      if (camX >= maxScrollX - 10) {
        s12.barrelRespawnCd = (s12.barrelRespawnCd ?? 6.5) - dt;
        if (s12.barrelRespawnCd <= 0) {
          s12.barrelRespawnCd = 7.5;
          const bx = camX + 360 + Math.random() * 240;
          s12.barrels.push({ id: 'b124_r_' + Math.floor(performance.now()), x: bx, y: GROUND_Y, w: 88, h: 114, hp: 3, maxHp: 3, exploded: false, flash: 0.25 });
          if (typeof addFloatText === 'function') addFloatText(bx + 44, GROUND_Y - 125, '🛢️ 補刷油桶！讓鑽頭車輾過去或打爆！', '#fb923c');
        }
      }

      // 5. 巨型鑽頭追擊裝甲車 AI
      if (db && db.engaged && bossRef && bossRef.isContraDrillPursuer) {
        if (db.flash > 0) db.flash = Math.max(0, db.flash - dt);
        db.wheelPhase += dt * (db.enraged ? 18 : 12);

        if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
          if (!db.dead) {
            db.dead = true;
            bossRef.dead = true;
            bossAttacks = [];
            projectiles = [];
            s12.boulders124 = [];
            s12.enemyProjectiles = [];
            s12.soldiers = [];
            const hpWrap = document.getElementById('bossHpWrap');
            if (hpWrap) hpWrap.style.display = 'none';
            cs.active = true;
            cs.finished = false;
            cs.directorInit = false;
          }
          return;
        }

        const hpRatio = bossRef.hp / Math.max(1, bossRef.maxHp);
        if (hpRatio <= 0.35 && !db.enraged) {
          db.enraged = true;
          shakeTime = Math.max(shakeTime, 0.45);
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof addFloatText === 'function') addFloatText(db.x + 120, GROUND_Y - 195, '🔥 鑽頭裝甲車冒煙狂暴！追蹤飛彈加倍！', '#fb923c');
        }

        if (db.knockback > 0) db.knockback = Math.max(0, db.knockback - 120 * dt);
        const lungeOff = db.lungeTimer > 0 ? Math.sin((db.lungeTimer / 1.1) * Math.PI) * 155 : 0;
        const targetX = camX + 165 + lungeOff - db.knockback;
        db.x += (targetX - db.x) * Math.min(1, dt * 4.2);
        db.y = GROUND_Y;
        bossRef.x = db.x;
        bossRef.y = db.y;
        bossRef.facing = 1;
        if (typeof updateBossHud === 'function') updateBossHud();

        for (const bar of s12.barrels) {
          if (bar.exploded) continue;
          if (Math.abs((db.x + 110) - (bar.x + bar.w * 0.5)) < 88) {
            bar.exploded = true;
            db.flash = 0.35;
            db.knockback = Math.min(165, db.knockback + 130);
            shakeTime = Math.max(shakeTime, 0.55);
            if (typeof playSfx === 'function') playSfx('ult');
            s12.explosions.push({ x: bar.x + bar.w * 0.5, y: bar.y - 50, r: 22, maxR: 185, life: 0.48, maxLife: 0.48 });
            if (typeof spawnParticles === 'function') spawnParticles(bar.x + bar.w * 0.5, bar.y - 50, '#f97316', 28, true);
            if (typeof damageEnemy === 'function') {
              damageEnemy(bossRef, 65, '💥 輾爆紅油桶 -650＋震退!', leadP || players[0], false, { rpgDmg: 650, isCrit: true, source: 'contra' });
            }
          }
        }

        if (db.lungeTimer > 0) db.lungeTimer = Math.max(0, db.lungeTimer - dt);
        db.timer -= dt;
        if (db.state === 'chase' && db.timer <= 0) {
          db.state = 'charge';
          db.timer = db.enraged ? 0.9 : 1.2;
          if (typeof playSfx === 'function') playSfx('bossWarn');
        } else if (db.state === 'charge' && db.timer <= 0) {
          db.state = 'attack';
          db.timer = 1.1;
          db.lungeTimer = 1.1;
          const cnt = db.enraged ? 4 : 3;
          for (let k = 0; k < cnt; k++) {
            s12.enemyProjectiles.push({
              kind: 'rocket',
              homing124: true,
              launchDelay: 0.32 + k * 0.16,
              homingSpeed: db.enraged ? 285 : 250,
              turnRate: 3.4,
              x: db.x + 55 + k * 14,
              y: GROUND_Y - 155,
              vx: 150 + k * 38,
              vy: -225 - k * 24,
              r: 14,
              dmg: 115,
              life: 6.5
            });
          }
          if (typeof playSfx === 'function') playSfx('fireball');
          if (typeof addFloatText === 'function') addFloatText(db.x + 110, GROUND_Y - 210, '🎯 追蹤飛彈發射！快開槍射爆！', '#fde047');
          shakeTime = Math.max(shakeTime, 0.25);
        } else if (db.state === 'attack' && db.timer <= 0) {
          db.state = 'chase';
          db.timer = db.enraged ? 1.85 : 2.55;
        }

        for (const p of pList) {
          if ((p.invulnTimer || 0) > 0) continue;
          if (p.x < db.x + 145 && p.y > GROUND_Y - 140) {
            if (typeof hurtPlayer === 'function') hurtPlayer(p, '遭巨型鑽頭裝甲車正面輾壓！', 140);
            p.x = Math.min(camX + VIEW_W - 100, p.x + 120);
          }
        }
      }
    }



    // ========================================================================
    // 🌟 13-1 專屬技能：向日葵星際震盪彈（清彈＋全畫面無人機／隕石重創＋Boss 破甲！）
    // ========================================================================
    function triggerStage13Shockwave(p) {
      if (currentStage === 53 && typeof triggerStage141SwordSlash === 'function') { triggerStage141SwordSlash(p); return; }
      if ((currentStage !== 49 && currentStage !== 50 && currentStage !== 51 && currentStage !== 52) || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      const s13 = contraState.stage13;
      if ((p && (p.grenadeCd || 0) > 0) || (s13.victoryCs && s13.victoryCs.active)) return;
      if ((s13.bombs || 0) <= 0) {
        if (typeof addFloatText === 'function' && p) addFloatText(p.x, p.y - 54, '🌟 星際震盪彈已用完！收集能量球補充', '#fca5a5');
        if (typeof playSfx === 'function') playSfx('wrong');
        return;
      }
      s13.bombs = Math.max(0, s13.bombs - 1);
      if (p) p.grenadeCd = 0.9;
      s13.bombFlash = 0.65;
      shakeTime = Math.max(shakeTime, 0.55);
      flashAlpha = Math.max(flashAlpha, 0.55);
      if (typeof playSfx === 'function') playSfx('ult');
      const cx = p ? p.x : (camX + 260);
      const cy = p ? p.y : (VIEW_H * 0.5);
      shockwaves.push({ x: cx, y: cy, r: 28, maxR: 980, alpha: 0.96, color: '#38bdf8' });
      shockwaves.push({ x: cx, y: cy, r: 16, maxR: 760, alpha: 0.92, color: '#fde047' });
      if (typeof addFloatText === 'function') addFloatText(cx, cy - 65, '🌟 向日葵星際震盪彈！全畫面清彈！', '#fde047');

      // 清除敵彈與追蹤飛彈（🟣 13-2 不可消除紫彈會被保留！）
      let clearedCnt = 0;
      const keptBullets = [];
      (s13.enemyBullets || []).forEach((eb) => {
        if (eb && eb.unclearable) {
          keptBullets.push(eb);
        } else {
          clearedCnt++;
          s13.explosions.push({ x: eb.x, y: eb.y, r: 8, maxR: 42, life: 0.22, maxLife: 0.22, col: '#38bdf8' });
        }
      });
      s13.enemyBullets = keptBullets;
      if (clearedCnt > 0 && typeof score !== 'undefined') score += clearedCnt * 50;

      // 轟碎全部水雷與重創隕石、無人機
      (s13.mines || []).forEach((m) => {
        m.dead = true;
        s13.explosions.push({ x: m.x, y: m.y, r: 14, maxR: 86, life: 0.34, maxLife: 0.34, col: '#fb923c' });
        if (typeof score !== 'undefined') score += 200;
      });
      s13.mines = [];

      (s13.asteroids || []).forEach((a) => {
        a.hp -= 8;
        a.flash = 0.25;
        if (a.hp <= 0) {
          a.dead = true;
          s13.explosions.push({ x: a.x, y: a.y, r: 12, maxR: 72, life: 0.3, maxLife: 0.3, col: '#fde047' });
          if (typeof score !== 'undefined') score += 220;
        }
      });

      (s13.drones || []).forEach((d) => {
        d.hp -= 12;
        d.flash = 0.25;
        if (d.hp <= 0) {
          d.dead = true;
          s13.explosions.push({ x: d.x, y: d.y, r: 14, maxR: 82, life: 0.35, maxLife: 0.35, col: '#f97316' });
          if (typeof score !== 'undefined') score += 350;
        }
      });

      // 對 13-1 軌道衛星 Boss 造成重創！
      const sb = s13.satBoss;
      if (s13.bossEngaged && sb && !sb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
        sb.flash = 0.35;
        const st = (typeof getPlayerCombatStats === 'function' && p) ? getPlayerCombatStats(p) : { atk: 60 };
        const bombDmg = Math.max(850, Math.round(st.atk * 18));
        if (typeof damageEnemy === 'function') {
          damageEnemy(bossRef, 85, `🌟 星際震盪重創 -${bombDmg}!`, p || players[0], false, { rpgDmg: bombDmg, isCrit: true, source: 'contra' });
        }
      }
      if (typeof updateHud === 'function') updateHud();
    }

    // ========================================================================
    // 🌌 第 49 關（13-1）：獨立星際戰機射擊主迴圈（無重力 360° 飛行＋雙子砲台衛星 Boss）
    // ========================================================================




    // ========================================================================
    // ⚡ 13-1 戰機專屬大招：《🌻 向日葵超載・星際毀滅巨砲》（4.5 秒無敵自由飛行＋全螢幕光束砲！）
    // ========================================================================






    // ========================================================================
    // ⚡ 13-1 戰機專屬大招：《🌻 向日葵超載・星際毀滅巨砲》（4.5 秒無敵＋全螢幕光束）
    // ========================================================================






    // 🔥《雷電》風格武器系統：紅(火神廣角散彈 Lv1~8) / 藍(高威貫穿雷射 Lv1~8) ＋ H(自動追蹤飛彈 Lv1~4) / M(強力直飛飛彈 Lv1~4) ＋ 雙人合體電光彈！


    // ========================================================================
    // ⚡ 13-1 戰機專屬大招：《🌻 向日葵超載・星際毀滅巨砲》（4.5 秒無敵＋全螢幕光束）
    // ========================================================================
    function triggerStage13Ultimate(p) {
      if ((currentStage !== 49 && currentStage !== 50 && currentStage !== 51 && currentStage !== 52 && currentStage !== 53) || !p || p.dead || p.koPlaying || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      const s13 = contraState.stage13;
      if ((s13.victoryCs && s13.victoryCs.active) || s13.gameOverTriggered) return;
      if ((p.spaceBeamTimer || 0) > 0 || (p.spaceUltCd || 0) > 0) return;
      if ((p.energy || 0) < 100) {
        if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 58, `⚡ 絕招充能中（${Math.floor(p.energy || 0)}%）`, '#94a3b8');
        if (typeof playSfx === 'function') playSfx('wrong');
        return;
      }

      if (typeof gameState !== 'undefined' && gameState === 'cutin') gameState = 'playing';
      if (typeof cutIn !== 'undefined' && cutIn) cutIn.active = false;

      p.energy = 0;
      p.spaceBeamTimer = 4.5;
      p.spaceUltCd = 6.0;
      p.spaceBeamTick = 0;
      p.spaceShieldTimer = Math.max(p.spaceShieldTimer || 0, 4.8);
      p.invulnTimer = Math.max(p.invulnTimer || 0, 4.8);
      shakeTime = Math.max(shakeTime, 0.55);
      flashAlpha = Math.max(flashAlpha, 0.55);
      if (typeof playSfx === 'function') playSfx('ult');
      shockwaves.push({ x: p.x + 40, y: p.y, r: 24, maxR: 520, alpha: 0.95, color: '#fde047' });

      const keptUlt = [];
      (s13.enemyBullets || []).forEach((eb) => {
        if (eb && eb.unclearable) keptUlt.push(eb);
        else s13.explosions.push({ x: eb.x, y: eb.y, r: 8, maxR: 40, life: 0.2, maxLife: 0.2, col: '#fde047' });
      });
      s13.enemyBullets = keptUlt;

      const heroName = p.displayName || (p.hero && p.hero.name) || '向日葵戰機';
      if (typeof addFloatText === 'function') {
        addFloatText(p.x + 40, p.y - 72, `⚡ ${heroName}：向日葵超載・毀滅星際巨砲！`, '#fde047');
      }
      if (typeof updateHud === 'function') updateHud();
    }

    function addStage13Energy(owner, amt) {
      const target = owner || (Array.isArray(players) ? players[0] : null);
      if (!target || target.dead || target.koPlaying || (target.spaceBeamTimer || 0) > 0) return;
      const mult = (currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) ? 0.75 : 1.0;
      target.energy = Math.min(100, (target.energy || 0) + amt * mult);
    }

    function spawnStage13HitSpark(s13, x, y, col) {
      if (!s13) return;
      if (!Array.isArray(s13.sparks)) s13.sparks = [];
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 190;
        s13.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.16 + Math.random() * 0.1, col: col || '#fde047' });
      }
      if (s13.sparks.length > 90) s13.sparks.splice(0, s13.sparks.length - 90);
    }

    // 🔥《雷電》風格武器系統：紅(火神廣角散彈 Lv1~8) / 藍(高威貫穿雷射 Lv1~8) ＋ H(自動追蹤飛彈 Lv1~4) / M(強力直飛飛彈 Lv1~4) ＋ 雙人合體電光彈！
    function fireStage13Fighter(p) {
      if ((currentStage !== 49 && currentStage !== 50 && currentStage !== 51 && currentStage !== 52 && currentStage !== 53) || !p || p.dead || p.koPlaying || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      const s13 = contraState.stage13;
      if (!Array.isArray(s13.playerBullets)) s13.playerBullets = [];
      if ((p._spaceFireCd || 0) > 0) return;

      // 初始化每位玩家的雷電武器等級
      if (!p.raidenMain) p.raidenMain = 'RED'; // 'RED' 火神散彈 | 'BLUE' 集中雷射
      if (!p.raidenMainLv) p.raidenMainLv = 1;
      if (!p.raidenSub) p.raidenSub = null;    // 'H' 追蹤飛彈 | 'M' 直飛重彈
      if (!p.raidenSubLv) p.raidenSubLv = 0;

      const lv = Math.max(1, Math.min(8, p.raidenMainLv));
      const isBlue = (p.raidenMain === 'BLUE');
      p._spaceFireCd = isBlue ? Math.max(0.11, 0.16 - lv * 0.006) : Math.max(0.10, 0.145 - lv * 0.005);
      p.atkAnimTimer = 0.18;
      p._recoilX = 4.5; // 開火微震後座力體感

      const btBoost = (currentStage === 53 && s13 && (s13.bulletTimeTimer || 0) > 0) ? 1.4 : 1.0;
      const pushBolt = (oy, vx, vy, r, dmgMult, pierce, col, kind) => {
        s13.playerBullets.push({
          x: p.x + 74, y: p.y + oy,
          vx, vy, r, life: 1.8, owner: p,
          contraKind: isBlue ? 'L' : 'S',
          dmgMult: dmgMult * btBoost, pierce: !!pierce,
          color: col, bKind: kind || 'main'
        });
      };

      if (isBlue) {
        // 🔵 藍色高威集中雷射（Lv1 單管 → Lv3 雙管 → Lv6 三管超粗穿透！）
        const colB = lv >= 6 ? '#a855f7' : '#38bdf8';
        const bRad = 6 + Math.floor(lv * 0.75);
        const dmgB = 1.15 + lv * 0.14;
        if (lv <= 2) {
          pushBolt(0, 1140, 0, bRad, dmgB, true, colB, 'laser');
        } else if (lv <= 5) {
          pushBolt(-14, 1180, 0, bRad, dmgB * 0.85, true, colB, 'laser');
          pushBolt(14, 1180, 0, bRad, dmgB * 0.85, true, colB, 'laser');
        } else {
          pushBolt(0, 1240, 0, bRad + 2, dmgB * 0.9, true, '#e879f9', 'laser');
          pushBolt(-20, 1200, 0, bRad, dmgB * 0.75, true, colB, 'laser');
          pushBolt(20, 1200, 0, bRad, dmgB * 0.75, true, colB, 'laser');
        }
      } else {
        // 🔴 紅色火神廣角散彈（Lv1 雙管 → Lv2 三向 → Lv4 五向 → Lv7 七向滿屏彈幕！）
        const colR = lv >= 6 ? '#fb923c' : '#fde047';
        const dmgR = 0.85 + lv * 0.08;
        const spreadList = lv === 1 ? [-12, 12]
          : (lv <= 3 ? [0, -110, 110]
          : (lv <= 6 ? [0, -85, 85, -185, 185]
          : [0, -68, 68, -145, 145, -230, 230]));
        spreadList.forEach((vy, idx) => {
          const oy = spreadList.length === 2 ? (idx === 0 ? -12 : 12) : Math.max(-20, Math.min(20, vy * 0.09));
          pushBolt(oy, 940 - Math.abs(vy) * 0.25, vy, 9 + (lv >= 5 ? 2 : 0), dmgR, false, colR, 'vulcan');
        });
      }

      // 🚀 副武器發射（H 自動追蹤飛彈 / M 強力直飛重彈，每 0.44 秒齊射！）
      if (p.raidenSub && p.raidenSubLv > 0 && (p._subFireCd || 0) <= 0) {
        const sLv = Math.max(1, Math.min(4, p.raidenSubLv));
        p._subFireCd = p.raidenSub === 'M' ? Math.max(0.32, 0.48 - sLv * 0.03) : Math.max(0.38, 0.56 - sLv * 0.04);
        const offsets = sLv === 1 ? [-26, 26] : (sLv === 2 ? [-32, 32] : [-38, -20, 20, 38]);
        offsets.forEach((oy) => {
          if (p.raidenSub === 'H') {
            s13.playerBullets.push({
              x: p.x + 28, y: p.y + oy,
              vx: 380, vy: oy * 4.2,
              r: 9, life: 2.6, owner: p,
              dmgMult: 0.72 + sLv * 0.12, pierce: false,
              color: '#4ade80', bKind: 'homingSub', spd: 560 + sLv * 35
            });
          } else {
            s13.playerBullets.push({
              x: p.x + 34, y: p.y + oy,
              vx: 420, vy: 0, ax: 1150,
              r: 11, life: 2.0, owner: p,
              dmgMult: 1.25 + sLv * 0.22, pierce: false,
              color: '#f97316', bKind: 'heavySub'
            });
          }
        });
      }

      // ⚡ 雙人合體彩蛋（參考《雷電》友軍碰撞高威彈！兩人距離 < 135px 同時開火自動激發！）
      if (Array.isArray(players) && players.length >= 2 && (p._coopSparkCd || 0) <= 0) {
        const mate = players.find(o => o && o !== p && !o.dead && !o.koPlaying && Math.hypot(o.x - p.x, o.y - p.y) < 135);
        if (mate) {
          p._coopSparkCd = 0.55;
          pushBolt(0, 1020, 0, 16, 2.2, true, '#e879f9', 'coopBolt');
          if (typeof addFloatText === 'function') addFloatText((p.x + mate.x) * 0.5, Math.min(p.y, mate.y) - 46, '⚡ 雙機合體電光彈！', '#e879f9');
        }
      }

      if (typeof playSfx === 'function') playSfx('fireball');
    }

    // 📱 第 13 章（13-1 / 13-2 / 13-3）平板／手機「觸控直接拖曳戰機（相對位移不擋飛機）」控制器
    function ensureStage13TouchDrag() {
      if (window._ch13TouchDragReady) return window._ch13TouchDrag;
      window._ch13TouchDragReady = true;
      const st = { active: false, pointerId: null, lastX: 0, lastY: 0, dx: 0, dy: 0 };
      window._ch13TouchDrag = st;

      const isCh13Playing = () => (
        typeof currentStage !== 'undefined' &&
        (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) &&
        typeof gameState !== 'undefined' && gameState === 'playing'
      );

      const getCanvasEl = () => (typeof canvas !== 'undefined' && canvas) ? canvas : document.getElementById('gameCanvas');

      const onDown = (e) => {
        if (!isCh13Playing()) return;
        const cv = getCanvasEl();
        if (!cv || e.target !== cv) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        st.active = true;
        st.pointerId = e.pointerId;
        st.lastX = e.clientX;
        st.lastY = e.clientY;
        st.dx = 0;
        st.dy = 0;
        if (e.pointerType !== 'mouse' && e.cancelable) e.preventDefault();
      };

      const onMove = (e) => {
        if (!st.active || e.pointerId !== st.pointerId) return;
        if (!isCh13Playing()) {
          st.active = false; st.pointerId = null; st.dx = 0; st.dy = 0;
          return;
        }
        const cv = getCanvasEl();
        if (!cv) return;
        const rect = cv.getBoundingClientRect();
        const scaleX = VIEW_W / Math.max(1, rect.width);
        const scaleY = VIEW_H / Math.max(1, rect.height);
        st.dx += (e.clientX - st.lastX) * scaleX;
        st.dy += (e.clientY - st.lastY) * scaleY;
        st.lastX = e.clientX;
        st.lastY = e.clientY;
        if (e.pointerType !== 'mouse' && e.cancelable) e.preventDefault();
      };

      const onUp = (e) => {
        if (st.active && (e.pointerId === undefined || e.pointerId === st.pointerId)) {
          st.active = false;
          st.pointerId = null;
        }
      };

      window.addEventListener('pointerdown', onDown, { passive: false });
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      window.addEventListener('blur', onUp);
      return st;
    }

    function updateStage13_1(dt) {
      if (currentStage !== 49 || !contraState || !contraState.stage13 || !contraState.stage13.active) return false;
      const s13 = contraState.stage13;
      if (!Array.isArray(s13.playerBullets)) s13.playerBullets = [];
      if (!Array.isArray(s13.sparks)) s13.sparks = [];
      if (!Array.isArray(s13.strikers)) s13.strikers = [];       // 🔴 新敵人1：紅翼打帶跑突擊機
      if (!Array.isArray(s13.carriers)) s13.carriers = [];       // 📦 新敵人2：武器補給運輸艦
      if (!Array.isArray(s13.frigates)) s13.frigates = [];       // 🛸 新敵人3：雙翼可拆砲台護衛艦
      if (!Array.isArray(s13.ringOrbs)) s13.ringOrbs = [];       // 🕷️ 新敵人4：360°環形彈幕砲球
      if (typeof syncCh13JumpBtnVisibility === 'function') syncCh13JumpBtnVisibility();

      if (typeof gameState !== 'undefined' && gameState === 'cutin') {
        gameState = 'playing';
        if (typeof cutIn !== 'undefined' && cutIn) cutIn.active = false;
      }

      if (s13.gameOverTriggered) return true;

      // 更新星空、爆炸與打擊火花
      if (s13.bombFlash > 0) s13.bombFlash = Math.max(0, s13.bombFlash - dt);
      if (s13.comboTimer > 0) {
        s13.comboTimer = Math.max(0, s13.comboTimer - dt);
        if (s13.comboTimer === 0) s13.combo = 0;
      }
      for (const st of (s13.stars || [])) {
        st.x -= st.spd * dt * (s13.bossEngaged ? 0.55 : 1.0);
        if (st.x < -6) { st.x = VIEW_W + 6; st.y = Math.random() * VIEW_H; }
      }
      for (let i = s13.explosions.length - 1; i >= 0; i--) {
        const ex = s13.explosions[i];
        ex.life -= dt;
        const prog = 1 - Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ex.r = ex.maxR * prog;
        if (ex.life <= 0) s13.explosions.splice(i, 1);
      }
      for (let i = s13.sparks.length - 1; i >= 0; i--) {
        const sp = s13.sparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.life <= 0) s13.sparks.splice(i, 1);
      }

      const addKillCombo = () => {
        s13.combo = (s13.combo || 0) + 1;
        s13.comboTimer = 3.2;
      };

      // 🚨 偵測戰機陣亡與全員墜毀結算
      const allPlayers = Array.isArray(players) ? players.filter(Boolean) : [];
      for (const p of allPlayers) {
        if ((p.hp <= 0 || p.dead || p.koPlaying) && !p._space13Exploded) {
          p._space13Exploded = true;
          p.hp = 0; p.dead = true; p.koPlaying = true; p.spaceBeamTimer = 0;
          shakeTime = Math.max(shakeTime, 0.65); flashAlpha = Math.max(flashAlpha, 0.45);
          s13.explosions.push({ x: p.x, y: p.y, r: 18, maxR: 155, life: 0.65, maxLife: 0.65, col: '#f97316' });
          if (typeof spawnParticles === 'function') {
            spawnParticles(p.x, p.y, '#ef4444', 28, true);
            spawnParticles(p.x, p.y, '#fde047', 22, true);
          }
          if (typeof playSfx === 'function') playSfx('brick');
          if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, '💥 戰機墜毀！', '#ef4444');
          if (typeof updateHud === 'function') updateHud();
        }
      }

      const pList = allPlayers.filter(p => !p.dead && !p.koPlaying && p.hp > 0);
      if (allPlayers.length > 0 && pList.length === 0) {
        s13.gameOverTimer = (s13.gameOverTimer || 0) + dt;
        if (s13.gameOverTimer >= 1.15 && !s13.gameOverTriggered) {
          s13.gameOverTriggered = true;
          s13.enemyBullets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof showEndModal === 'function') {
            showEndModal(false, '向日葵星際戰機在隕石帶遭擊墜！試著先擊爆📦補給運輸艦升級紅藍主砲與 H 追蹤飛彈，再善用🌟震盪彈與⚡毀滅巨砲突破吧！');
          }
        }
        return true;
      }

      const sb = s13.satBoss;
      const vcs = s13.victoryCs;
      const leadP = pList[0] || null;
      camX = 0;

      // 勝利過場
      if (vcs && vcs.active && !vcs.finished) {
        vcs.t += dt;
        if (vcs.t < 2.8) {
          vcs.explodeTick -= dt;
          if (vcs.explodeTick <= 0) {
            vcs.explodeTick = 0.24;
            const ex = sb.x + (Math.random() - 0.5) * 200;
            const ey = sb.y + (Math.random() - 0.5) * 190;
            if (typeof playSfx === 'function') playSfx('brick');
            shakeTime = Math.max(shakeTime, 0.24);
            s13.explosions.push({ x: ex, y: ey, r: 16, maxR: 135, life: 0.42, maxLife: 0.42, col: '#f97316' });
            if (typeof spawnParticles === 'function') spawnParticles(ex, ey, '#fde047', 14, true);
          }
        } else {
          for (const p of pList) {
            p.x += 340 * dt;
            p.y += (VIEW_H * 0.44 - p.y) * Math.min(1, dt * 3);
          }
        }
        if (vcs.t >= vcs.duration) {
          vcs.finished = true;
          vcs.active = false;
          contraState.wallCleared = true;
          const medalBonus = (s13.medals || 0) * (s13.bombs || 1) * 300;
          if (medalBonus > 0 && typeof score !== 'undefined') score += medalBonus;
          const heroNames = players.map((p) => p.hero.name).join(' 與 ');
          showEndModal(true, heroNames + ' 駕駛滿裝向日葵星際戰機突圍隕石帶，並擊爆【🛰️ 軌道攔截衛星・雙子砲台】！（🏅 星際勳章結算獎勵 +' + medalBonus + ' 分）戰機已切入『🚫 禁止發作業』太空要塞，準備展開【⚡ 13-2 無重力太空廊道】！');
        }
        return true;
      }

      if (s13.introTimer > 0) s13.introTimer = Math.max(0, s13.introTimer - dt);

      // 1. 360° 飛行控制（鍵盤＋虛擬搖桿＋觸控直接拖曳＋自動連射）＋大招光束掃射判定
      const drag131 = ensureStage13TouchDrag();
      const k13 = window._ch13Keys || {};
      const isLocalCoop = (typeof gameMode !== 'undefined' && gameMode === 2 && pList.length >= 2 && !pList[1].isRemote);

      pList.forEach((p, idx) => {
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.grenadeCd > 0) p.grenadeCd = Math.max(0, p.grenadeCd - dt);
        if (p.atkAnimTimer > 0) p.atkAnimTimer = Math.max(0, p.atkAnimTimer - dt);
        if (p.spaceShieldTimer > 0) p.spaceShieldTimer = Math.max(0, p.spaceShieldTimer - dt);
        if (p._recoilX > 0) p._recoilX = Math.max(0, p._recoilX - dt * 28);
        p._spaceFireCd = Math.max(0, (p._spaceFireCd || 0) - dt);
        p._subFireCd = Math.max(0, (p._subFireCd || 0) - dt);
        p._coopSparkCd = Math.max(0, (p._coopSparkCd || 0) - dt);
        p.facing = 1; p.onGround = false;

        let ix = 0, iy = 0, wantFire = false;
        if (!p.isRemote) {
          const pk = (typeof playerKeys !== 'undefined' && playerKeys[p.slot]) ? playerKeys[p.slot] : {};
          const pj = (typeof joyInputs !== 'undefined' && joyInputs[p.slot]) ? joyInputs[p.slot] : {};
          if (idx === 0) {
            if (k13.left || pk.left) ix -= 1; if (k13.right || pk.right) ix += 1;
            if (k13.up || pk.up) iy -= 1;     if (k13.down || pk.down) iy += 1;
            if (!isLocalCoop) {
              if (k13.p2Left) ix -= 1; if (k13.p2Right) ix += 1;
              if (k13.p2Up) iy -= 1;   if (k13.p2Down) iy += 1;
            }
            if (k13.fire || k13.touchFire1 || pk.attack || (!isLocalCoop && k13.p2Fire)) wantFire = true;
          } else if (idx === 1) {
            if (k13.p2Left || pk.left) ix -= 1; if (k13.p2Right || pk.right) ix += 1;
            if (k13.p2Up || pk.up) iy -= 1;     if (k13.p2Down || pk.down) iy += 1;
            if (k13.p2Fire || k13.touchFire2 || pk.attack) wantFire = true;
          } else {
            if (pk.left) ix -= 1; if (pk.right) ix += 1;
            if (pk.up) iy -= 1;   if (pk.down) iy += 1;
            if (pk.attack) wantFire = true;
          }
          // 支援手機與平板虛擬搖桿（joyInputs）360° 自由移動
          if (pj && pj.active) {
            ix += (pj.x || 0);
            iy += (pj.y || 0);
          }
          // 若是單人／線上自己的本機槽位，也相容 slot 0 虛擬搖桿與開火鈕
          if (idx === 0 && p.slot !== 0 && typeof joyInputs !== 'undefined' && joyInputs[0] && joyInputs[0].active) {
            ix += (joyInputs[0].x || 0);
            iy += (joyInputs[0].y || 0);
          }
        }
        const mag131 = Math.hypot(ix, iy);
        if (mag131 > 1) { ix /= mag131; iy /= mag131; }

        const flySpd = (p.spaceBeamTimer || 0) > 0 ? 415 : 370;
        let dragDx = 0, dragDy = 0;
        if (!p.isRemote && idx === 0 && drag131 && (drag131.dx !== 0 || drag131.dy !== 0)) {
          dragDx = drag131.dx;
          dragDy = drag131.dy;
          drag131.dx = 0;
          drag131.dy = 0;
        }
        p.vx = ix * flySpd + (dt > 0 ? dragDx / dt : 0);
        p.vy = iy * flySpd + (dt > 0 ? dragDy / dt : 0);
        p.x = Math.max(76, Math.min(VIEW_W - 140, p.x + ix * flySpd * dt + dragDx));
        p.y = Math.max(84, Math.min(VIEW_H - 64, p.y + iy * flySpd * dt + dragDy));
        // 13-1 預設開啟星際戰機自動連射（與 13-3 一致，平板／手機不用邊滑邊按攻擊也能爽快射擊）
        if (!p.isRemote) wantFire = true;

        // ⚡ 大招光束掃射（4.5 秒強制鎖定能量為 0%）
        if ((p.spaceUltCd || 0) > 0) p.spaceUltCd = Math.max(0, p.spaceUltCd - dt);
        if ((p.spaceBeamTimer || 0) > 0) {
          p.energy = 0;
          p.spaceBeamTimer = Math.max(0, p.spaceBeamTimer - dt);
          p.spaceBeamTick = (p.spaceBeamTick || 0) - dt;
          const beamHalfH = 56, beamStartX = p.x + 48;

          for (let ei = s13.enemyBullets.length - 1; ei >= 0; ei--) {
            const eb = s13.enemyBullets[ei];
            if (eb.x >= beamStartX && Math.abs(eb.y - p.y) < beamHalfH + (eb.r || 12)) {
              s13.explosions.push({ x: eb.x, y: eb.y, r: 8, maxR: 44, life: 0.18, maxLife: 0.18, col: '#fde047' });
              s13.enemyBullets.splice(ei, 1);
            }
          }

          if (p.spaceBeamTick <= 0) {
            p.spaceBeamTick = 0.14;
            shakeTime = Math.max(shakeTime, 0.12);
            const zapList = (arr, rad, pts) => {
              for (const item of arr) {
                if (!item.dead && item.x >= beamStartX && Math.abs(item.y - p.y) < beamHalfH + rad) {
                  item.hp -= 5;
                  item.flash = 0.14;
                  if (item.hp <= 0) {
                    item.dead = true;
                    addKillCombo();
                    s13.explosions.push({ x: item.x, y: item.y, r: 14, maxR: 88, life: 0.3, maxLife: 0.3, col: '#fde047' });
                    if (typeof score !== 'undefined') score += pts;
                  }
                }
              }
            };
            zapList(s13.asteroids, 32, 220);
            zapList(s13.mines, 26, 260);
            zapList(s13.drones, 40, 350);
            zapList(s13.strikers, 36, 420);
            zapList(s13.carriers, 48, 600);
            zapList(s13.frigates, 56, 800);
            zapList(s13.ringOrbs, 36, 450);

            if (s13.bossEngaged && sb && !sb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
              if (sb.x >= beamStartX - 60 && Math.abs(sb.y - p.y) < beamHalfH + 115) {
                const st = (typeof getPlayerCombatStats === 'function') ? getPlayerCombatStats(p) : { atk: 45, crit: 20, critMult: 1.65 };
                const eSt = (typeof getEnemyRpgStats === 'function') ? getEnemyRpgStats(bossRef) : { def: 66 };
                const { dmg } = (typeof calcRpgDamage === 'function')
                  ? calcRpgDamage(Math.round(st.atk * 3.2), eSt.def, 100, st.critMult || 1.65)
                  : { dmg: 220 };
                sb.flash = 0.12;
                if (typeof damageEnemy === 'function') {
                  damageEnemy(bossRef, Math.max(2, dmg / 26), `⚡ 毀滅巨砲 -${dmg}!`, p, false, { rpgDmg: dmg, isCrit: true, source: 'contra' });
                }
                if (typeof updateBossHud === 'function') updateBossHud();
              }
            }
          }
        }

        if (wantFire && p._spaceFireCd <= 0) fireStage13Fighter(p);
      });

      // 輔助：尋找離追蹤副彈最近的敵人目標
      const findNearestTarget = (bx, by) => {
        let best = null, bestD = Infinity;
        const consider = (x, y) => {
          if (x < bx - 40 || x > VIEW_W + 40) return;
          const d = Math.hypot(x - bx, y - by);
          if (d < bestD) { bestD = d; best = { x, y }; }
        };
        if (s13.bossEngaged && sb && !sb.dead) consider(sb.x, sb.y);
        for (const a of s13.drones)   if (!a.dead) consider(a.x, a.y);
        for (const a of s13.strikers) if (!a.dead) consider(a.x, a.y);
        for (const a of s13.carriers) if (!a.dead) consider(a.x, a.y);
        for (const a of s13.frigates) if (!a.dead) consider(a.x, a.y);
        for (const a of s13.ringOrbs) if (!a.dead) consider(a.x, a.y);
        for (const a of s13.mines)    if (!a.dead) consider(a.x, a.y);
        if (!best) for (const a of s13.asteroids) if (!a.dead) consider(a.x, a.y);
        return best;
      };

      // 2. 更新 13-1 獨立玩家子彈（含 H 自動追蹤導引與 M 加速飛彈！）
      for (let i = s13.playerBullets.length - 1; i >= 0; i--) {
        const pr = s13.playerBullets[i];
        pr.life -= dt;
        if (pr.bKind === 'homingSub') {
          const tgt = findNearestTarget(pr.x, pr.y);
          if (tgt) {
            const des = Math.atan2(tgt.y - pr.y, tgt.x - pr.x);
            const cur = Math.atan2(pr.vy, pr.vx);
            let diff = des - cur;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const nxt = cur + Math.max(-6.2 * dt, Math.min(6.2 * dt, diff));
            const spd = pr.spd || 600;
            pr.vx = Math.cos(nxt) * spd;
            pr.vy = Math.sin(nxt) * spd;
          }
        } else if (pr.ax) {
          pr.vx += pr.ax * dt;
        }
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        let remove = (pr.life <= 0 || pr.x > VIEW_W + 90 || pr.x < -80 || pr.y < -80 || pr.y > VIEW_H + 80);

        // 2a. 攔截敵方追蹤飛彈
        if (!remove) {
          for (let ei = s13.enemyBullets.length - 1; ei >= 0; ei--) {
            const eb = s13.enemyBullets[ei];
            if (!eb.homing131) continue;
            if (Math.hypot(pr.x - eb.x, pr.y - eb.y) < (eb.r || 14) + (pr.r || 10) + 18) {
              s13.enemyBullets.splice(ei, 1);
              s13.explosions.push({ x: eb.x, y: eb.y, r: 10, maxR: 58, life: 0.25, maxLife: 0.25, col: '#fb923c' });
              if (typeof playSfx === 'function') playSfx('stomp');
              if (typeof score !== 'undefined') score += 150;
              addStage13Energy(pr.owner, 3);
              if (typeof addFloatText === 'function') addFloatText(eb.x, eb.y - 16, '💥 擊落追蹤彈 +150', '#fde047');
              if (!pr.pierce) remove = true;
              break;
            }
          }
        }

        const hitDmgVal = (pr.dmgMult || 1) * 1.65;

        // 2b. 擊碎隕石
        if (!remove) {
          for (let ai = s13.asteroids.length - 1; ai >= 0; ai--) {
            const ast = s13.asteroids[ai];
            if (ast.dead) continue;
            if (Math.hypot(pr.x - ast.x, pr.y - ast.y) < ast.r + (pr.r || 10) + 8) {
              ast.hp -= hitDmgVal; ast.flash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#e2e8f0');
              if (!pr.pierce) remove = true;
              if (ast.hp <= 0) {
                ast.dead = true; addKillCombo();
                s13.explosions.push({ x: ast.x, y: ast.y, r: 12, maxR: ast.r * 1.9, life: 0.32, maxLife: 0.32, col: '#a8a29e' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof score !== 'undefined') score += 220;
                addStage13Energy(pr.owner, 2);
                if (Math.random() < 0.16) {
                  s13.pickups.push({ x: ast.x, y: ast.y, vx: -95, reward: Math.random() < 0.3 ? 'FAIRY' : 'MEDAL', life: 14 });
                }
              }
              break;
            }
          }
        }

        // 2c. 擊爆太空水雷
        if (!remove) {
          for (const mn of s13.mines) {
            if (mn.dead) continue;
            if (Math.hypot(pr.x - mn.x, pr.y - mn.y) < mn.r + (pr.r || 10) + 8) {
              mn.hp -= hitDmgVal; mn.flash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#f43f5e');
              if (!pr.pierce) remove = true;
              if (mn.hp <= 0) {
                mn.dead = true; addKillCombo();
                s13.explosions.push({ x: mn.x, y: mn.y, r: 14, maxR: 86, life: 0.34, maxLife: 0.34, col: '#f43f5e' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof score !== 'undefined') score += 260;
                addStage13Energy(pr.owner, 3);
              }
              break;
            }
          }
        }

        // 2d. 擊落無人機
        if (!remove) {
          for (const dr of s13.drones) {
            if (dr.dead) continue;
            if (Math.hypot(pr.x - dr.x, pr.y - dr.y) < 42 + (pr.r || 10)) {
              dr.hp -= hitDmgVal; dr.flash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, pr.color);
              if (!pr.pierce) remove = true;
              if (dr.hp <= 0) {
                dr.dead = true; addKillCombo();
                s13.explosions.push({ x: dr.x, y: dr.y, r: 14, maxR: 78, life: 0.34, maxLife: 0.34, col: '#f97316' });
                if (typeof playSfx === 'function') playSfx('stomp');
                if (typeof score !== 'undefined') score += 350;
                addStage13Energy(pr.owner, 4);
                if (Math.random() < 0.25) {
                  s13.pickups.push({ x: dr.x, y: dr.y, vx: -95, reward: Math.random() < 0.5 ? 'MEDAL' : 'HEAL', life: 14 });
                }
              }
              break;
            }
          }
        }

        // 2e. 擊落 🔴 新敵人1：紅翼打帶跑突擊機
        if (!remove) {
          for (const st of s13.strikers) {
            if (st.dead) continue;
            if (Math.hypot(pr.x - st.x, pr.y - st.y) < 34 + (pr.r || 10)) {
              st.hp -= hitDmgVal; st.flash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#fb7185');
              if (!pr.pierce) remove = true;
              if (st.hp <= 0) {
                st.dead = true; addKillCombo();
                s13.explosions.push({ x: st.x, y: st.y, r: 12, maxR: 72, life: 0.3, maxLife: 0.3, col: '#f43f5e' });
                if (typeof playSfx === 'function') playSfx('stomp');
                if (typeof score !== 'undefined') score += 420;
                addStage13Energy(pr.owner, 4);
                if (typeof addFloatText === 'function') addFloatText(st.x, st.y - 24, '⚡ 攔截突擊機 +420', '#fb7185');
              }
              break;
            }
          }
        }

        // 2f. 擊爆 📦 新敵人2：武器補給運輸艦（必掉紅藍變色主武 / H-M 變色副武 / 稀有滿級 P！）
        if (!remove) {
          for (const ca of s13.carriers) {
            if (ca.dead) continue;
            if (Math.hypot(pr.x - ca.x, pr.y - ca.y) < 48 + (pr.r || 10)) {
              ca.hp -= hitDmgVal; ca.flash = 0.14;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#38bdf8');
              if (!pr.pierce) remove = true;
              if (ca.hp <= 0) {
                ca.dead = true; addKillCombo();
                s13.explosions.push({ x: ca.x, y: ca.y, r: 16, maxR: 110, life: 0.4, maxLife: 0.4, col: '#fde047' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof score !== 'undefined') score += 600;
                addStage13Energy(pr.owner, 5);
                // 必掉《雷電》變色強化道具！
                const dropKind = ca.dropType || 'WEAPON_RB';
                s13.pickups.push({
                  x: ca.x, y: ca.y, vx: -82, vy: (Math.random() - 0.5) * 40,
                  reward: dropKind, toggleT: 0, stateIdx: 0, life: 18
                });
                if (typeof addFloatText === 'function') addFloatText(ca.x, ca.y - 34, '🎁 補給艦爆破！快搶武器強化！', '#fde047');
              }
              break;
            }
          }
        }

        // 2g. 擊破 🛸 新敵人3：雙翼可拆砲台護衛艦（先拆上下翼砲減少彈幕！）
        if (!remove) {
          for (const fr of s13.frigates) {
            if (fr.dead) continue;
            // 先判定上下翼部副砲
            if (fr.topTurretHp > 0 && Math.hypot(pr.x - (fr.x - 16), pr.y - (fr.y - 54)) < 26 + (pr.r || 10)) {
              fr.topTurretHp -= hitDmgVal; fr.topFlash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#fde047');
              if (!pr.pierce) remove = true;
              if (fr.topTurretHp <= 0) {
                s13.explosions.push({ x: fr.x - 16, y: fr.y - 54, r: 12, maxR: 66, life: 0.32, maxLife: 0.32, col: '#f97316' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof score !== 'undefined') score += 400;
                if (typeof addFloatText === 'function') addFloatText(fr.x - 16, fr.y - 76, '💥 拆毀上翼砲台 +400', '#fde047');
              }
              break;
            }
            if (fr.botTurretHp > 0 && Math.hypot(pr.x - (fr.x - 16), pr.y - (fr.y + 54)) < 26 + (pr.r || 10)) {
              fr.botTurretHp -= hitDmgVal; fr.botFlash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#fde047');
              if (!pr.pierce) remove = true;
              if (fr.botTurretHp <= 0) {
                s13.explosions.push({ x: fr.x - 16, y: fr.y + 54, r: 12, maxR: 66, life: 0.32, maxLife: 0.32, col: '#f97316' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof score !== 'undefined') score += 400;
                if (typeof addFloatText === 'function') addFloatText(fr.x - 16, fr.y + 76, '💥 拆毀下翼砲台 +400', '#fde047');
              }
              break;
            }
            // 主艦體核心
            if (Math.hypot(pr.x - fr.x, pr.y - fr.y) < 46 + (pr.r || 10)) {
              fr.hp -= hitDmgVal; fr.flash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#38bdf8');
              if (!pr.pierce) remove = true;
              if (fr.hp <= 0) {
                fr.dead = true; addKillCombo();
                s13.explosions.push({ x: fr.x, y: fr.y, r: 20, maxR: 135, life: 0.45, maxLife: 0.45, col: '#f97316' });
                if (typeof playSfx === 'function') playSfx('ult');
                if (typeof score !== 'undefined') score += 900;
                addStage13Energy(pr.owner, 6);
                s13.pickups.push({ x: fr.x, y: fr.y, vx: -85, reward: Math.random() < 0.5 ? 'BOMB' : 'SUB_HM', toggleT: 0, stateIdx: 0, life: 16 });
                if (typeof addFloatText === 'function') addFloatText(fr.x, fr.y - 40, '🛸 擊沉重裝護衛艦 +900', '#38bdf8');
              }
              break;
            }
          }
        }

        // 2h. 擊破 🕷️ 新敵人4：360° 環形彈幕砲球
        if (!remove) {
          for (const ro of s13.ringOrbs) {
            if (ro.dead) continue;
            if (Math.hypot(pr.x - ro.x, pr.y - ro.y) < 34 + (pr.r || 10)) {
              ro.hp -= hitDmgVal; ro.flash = 0.12;
              spawnStage13HitSpark(s13, pr.x, pr.y, '#c084fc');
              if (!pr.pierce) remove = true;
              if (ro.hp <= 0) {
                ro.dead = true; addKillCombo();
                s13.explosions.push({ x: ro.x, y: ro.y, r: 14, maxR: 88, life: 0.35, maxLife: 0.35, col: '#a855f7' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (typeof score !== 'undefined') score += 480;
                addStage13Energy(pr.owner, 5);
                if (Math.random() < 0.4) s13.pickups.push({ x: ro.x, y: ro.y, vx: -90, reward: 'MEDAL', life: 14 });
              }
              break;
            }
          }
        }

        // 2i. 命中 13-1 軌道攔截衛星 Boss
        if (!remove && s13.bossEngaged && sb && !sb.dead && bossRef && !bossRef.dead && !bossRef.dying) {
          if (Math.abs(pr.x - sb.x) < 120 + (pr.r || 10) && Math.abs(pr.y - sb.y) < 118 + (pr.r || 10)) {
            const owner = pr.owner || leadP || players[0];
            const st = (typeof getPlayerCombatStats === 'function' && owner) ? getPlayerCombatStats(owner) : { atk: 32, crit: 12, critMult: 1.55 };
            const eSt = (typeof getEnemyRpgStats === 'function') ? getEnemyRpgStats(bossRef) : { def: 66 };
            const wMult = pr.dmgMult || 1.0;
            const { dmg, isCrit } = (typeof calcRpgDamage === 'function')
              ? calcRpgDamage(Math.round(st.atk * wMult), eSt.def, st.crit, st.critMult || 1.55)
              : { dmg: 45, isCrit: false };
            sb.flash = 0.10;
            spawnStage13HitSpark(s13, pr.x, pr.y, pr.color);
            addStage13Energy(owner, 0.35);
            if (typeof damageEnemy === 'function') {
              damageEnemy(bossRef, Math.max(1, dmg / 30), isCrit ? `💥 暴擊 -${dmg}!` : `-${dmg}`, owner, false, { rpgDmg: dmg, isCrit, source: 'contra' });
            }
            if (typeof updateBossHud === 'function') updateBossHud();
            if (!pr.pierce) remove = true;
          }
        }

        if (remove) s13.playerBullets.splice(i, 1);
      }

      s13._hudSyncT = (s13._hudSyncT || 0) + dt;
      if (s13._hudSyncT >= 0.25) {
        s13._hudSyncT = 0;
        if (typeof updateHud === 'function') updateHud();
      }

      // 3. 航程推進與多樣化敵軍波次生成
      if (!s13.bossEngaged && s13.introTimer <= 1.2) {
        s13.scrollDist += (s13.scrollSpeed || 150) * dt;
        const pct = s13.scrollDist / Math.max(1, s13.bossTriggerDist);

        // 隕石
        s13.spawnAstCd -= dt;
        if (s13.spawnAstCd <= 0) {
          s13.spawnAstCd = pct > 0.4 ? 1.25 : 1.5;
          const r = 24 + Math.random() * 18;
          s13.asteroids.push({
            x: VIEW_W + 60, y: 95 + Math.random() * (VIEW_H - 190),
            vx: -(160 + Math.random() * 110), vy: (Math.random() - 0.5) * 42,
            r, rot: Math.random() * 6, rotSpd: (Math.random() - 0.5) * 4,
            hp: r > 34 ? 4.5 : 2.6, flash: 0, dead: false
          });
        }

        // 無人機編隊
        s13.spawnDroneCd -= dt;
        if (s13.spawnDroneCd <= 0) {
          s13.spawnDroneCd = pct > 0.35 ? 3.2 : 3.8;
          const baseY = 140 + Math.random() * (VIEW_H - 280);
          const cnt = pct > 0.35 ? 3 : 2;
          for (let k = 0; k < cnt; k++) {
            s13.drones.push({
              x: VIEW_W + 70 + k * 88,
              y: Math.max(95, Math.min(VIEW_H - 95, baseY + (k - (cnt - 1) * 0.5) * 78)),
              baseY: Math.max(95, Math.min(VIEW_H - 95, baseY + (k - (cnt - 1) * 0.5) * 78)),
              vx: -(145 + k * 12), phase: k * 1.1,
              hp: 4.5, maxHp: 4.5, shotCd: 1.2 + k * 0.45, flash: 0, dead: false
            });
          }
        }

        // 📦 補給運輸艦（每 7.5 秒登場，掉落紅藍主武 / H-M 副武 / 稀有滿級 P！）
        s13.spawnCarrierCd = (s13.spawnCarrierCd ?? 3.8) - dt;
        if (s13.spawnCarrierCd <= 0) {
          s13.spawnCarrierCd = 7.8;
          s13._carrierCount = (s13._carrierCount || 0) + 1;
          const dropType = (s13._carrierCount === 4) ? 'FULL_P' : (s13._carrierCount % 2 === 1 ? 'WEAPON_RB' : 'SUB_HM');
          s13.carriers.push({
            x: VIEW_W + 80, y: 150 + Math.random() * (VIEW_H - 300),
            vx: -108, hp: 9, maxHp: 9, dropType, flash: 0, dead: false
          });
        }

        // 🔴 紅翼打帶跑突擊機（每 5.5 秒高速衝入開火再加速掉頭！）
        s13.spawnStrikerCd = (s13.spawnStrikerCd ?? 5.5) - dt;
        if (s13.spawnStrikerCd <= 0) {
          s13.spawnStrikerCd = pct > 0.5 ? 4.6 : 5.8;
          const sy = 120 + Math.random() * (VIEW_H - 240);
          s13.strikers.push({
            x: VIEW_W + 60, y: sy, vx: -420, vy: 0,
            state: 'dashIn', timer: 0.75, hp: 4.0, maxHp: 4.0, flash: 0, dead: false
          });
        }

        // 🕷️ 360° 環形彈幕砲球（進度 22% 後登場）
        if (pct > 0.22) {
          s13.spawnRingCd = (s13.spawnRingCd ?? 6.0) - dt;
          if (s13.spawnRingCd <= 0) {
            s13.spawnRingCd = 7.2;
            s13.ringOrbs.push({
              x: VIEW_W + 60, y: 140 + Math.random() * (VIEW_H - 280),
              targetX: VIEW_W - 220 - Math.random() * 140,
              hp: 10, maxHp: 10, shotCd: 1.4, life: 11, rot: 0, flash: 0, dead: false
            });
          }
        }

        // 🛸 雙翼可拆砲台護衛艦（進度 38% 後登場）
        if (pct > 0.38) {
          s13.spawnFrigateCd = (s13.spawnFrigateCd ?? 5.5) - dt;
          if (s13.spawnFrigateCd <= 0) {
            s13.spawnFrigateCd = 11.5;
            s13.frigates.push({
              x: VIEW_W + 100, y: VIEW_H * (0.3 + Math.random() * 0.4),
              vx: -78, hp: 18, maxHp: 18,
              topTurretHp: 7, botTurretHp: 7, topFlash: 0, botFlash: 0,
              shotCd: 1.3, flash: 0, dead: false
            });
          }
        }

        // 太空水雷（進度 30% 後）
        if (pct > 0.30) {
          s13.spawnMineCd -= dt;
          if (s13.spawnMineCd <= 0) {
            s13.spawnMineCd = 4.6;
            s13.mines.push({
              x: VIEW_W + 50, y: 120 + Math.random() * (VIEW_H - 240),
              vx: -120, r: 22, hp: 3.0, flash: 0, dead: false, pulse: 0
            });
          }
        }

        if (s13.scrollDist >= s13.bossTriggerDist) {
          s13.bossEngaged = true;
          shakeTime = Math.max(shakeTime, 0.7);
          flashAlpha = Math.max(flashAlpha, 0.45);
          if (typeof playSfx === 'function') playSfx('bossWarn');
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'block';
          if (typeof updateBossHud === 'function') updateBossHud();
          if (typeof showToast === 'function') {
            showToast('🚨 警報！雙魔王【🛰️ 軌道攔截衛星・雙子砲台】登場！閃避雙砲雷射與環形彈幕，擊破核心！', 4200);
          }
        }
      }

      // 4. 更新全部敵機與道具（含紅藍／H-M 變色與升級機制！）
      for (let i = s13.asteroids.length - 1; i >= 0; i--) {
        const a = s13.asteroids[i];
        if (a.flash > 0) a.flash = Math.max(0, a.flash - dt);
        a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.rotSpd * dt;
        for (const p of pList) {
          if ((p.invulnTimer || 0) > 0 || (p.spaceShieldTimer || 0) > 0) continue;
          if (Math.hypot(p.x - a.x, p.y - a.y) < a.r + 26) {
            if (typeof hurtPlayer === 'function') hurtPlayer(p, '向日葵星際戰機撞上太空隕石！', 105);
            a.dead = true;
            s13.explosions.push({ x: a.x, y: a.y, r: 12, maxR: 68, life: 0.3, maxLife: 0.3, col: '#a8a29e' });
            break;
          }
        }
        if (a.dead || a.x < -90) s13.asteroids.splice(i, 1);
      }

      for (let i = s13.mines.length - 1; i >= 0; i--) {
        const m = s13.mines[i];
        if (m.flash > 0) m.flash = Math.max(0, m.flash - dt);
        m.x += m.vx * dt; m.pulse += dt * 7;
        for (const p of pList) {
          if ((p.invulnTimer || 0) > 0 || (p.spaceShieldTimer || 0) > 0) continue;
          if (Math.hypot(p.x - m.x, p.y - m.y) < m.r + 30) {
            if (typeof hurtPlayer === 'function') hurtPlayer(p, '觸發太空高爆水雷！', 130);
            m.dead = true;
            s13.explosions.push({ x: m.x, y: m.y, r: 14, maxR: 92, life: 0.35, maxLife: 0.35, col: '#f43f5e' });
            break;
          }
        }
        if (m.dead || m.x < -70) s13.mines.splice(i, 1);
      }

      for (let i = s13.drones.length - 1; i >= 0; i--) {
        const d = s13.drones[i];
        if (d.flash > 0) d.flash = Math.max(0, d.flash - dt);
        d.phase += dt * 3.2; d.x += d.vx * dt; d.y = d.baseY + Math.sin(d.phase) * 48;
        d.shotCd -= dt;
        if (d.shotCd <= 0 && d.x < VIEW_W - 40 && d.x > 180 && leadP) {
          d.shotCd = 2.0;
          const ang = Math.atan2(leadP.y - d.y, leadP.x - d.x);
          s13.enemyBullets.push({ kind: 'plasma', x: d.x - 28, y: d.y + 8, vx: Math.cos(ang) * 310, vy: Math.sin(ang) * 310, r: 9, dmg: 90, life: 4.2 });
        }
        for (const p of pList) {
          if ((p.invulnTimer || 0) > 0 || (p.spaceShieldTimer || 0) > 0) continue;
          if (Math.hypot(p.x - d.x, p.y - d.y) < 40) {
            if (typeof hurtPlayer === 'function') hurtPlayer(p, '遭雙魔王太空無人機撞擊！', 110);
            d.dead = true; s13.explosions.push({ x: d.x, y: d.y, r: 14, maxR: 74, life: 0.32, maxLife: 0.32, col: '#f97316' });
            break;
          }
        }
        if (d.dead || d.x < -90) s13.drones.splice(i, 1);
      }

      // 🔴 更新紅翼打帶跑突擊機
      for (let i = s13.strikers.length - 1; i >= 0; i--) {
        const st = s13.strikers[i];
        if (st.flash > 0) st.flash = Math.max(0, st.flash - dt);
        st.timer -= dt;
        if (st.state === 'dashIn') {
          st.x += st.vx * dt;
          if (st.timer <= 0 || st.x < VIEW_W * 0.65) {
            st.state = 'fire'; st.timer = 0.45; st.vx = -60;
            if (leadP) {
              const baseA = Math.atan2(leadP.y - st.y, leadP.x - st.x);
              [-0.22, 0, 0.22].forEach((off) => {
                s13.enemyBullets.push({ kind: 'plasma', x: st.x - 22, y: st.y, vx: Math.cos(baseA + off) * 340, vy: Math.sin(baseA + off) * 340, r: 8, dmg: 85, life: 4.0 });
              });
            }
          }
        } else if (st.state === 'fire') {
          st.x += st.vx * dt;
          if (st.timer <= 0) {
            st.state = 'retreat';
            st.vx = 480;
            st.vy = (st.y < VIEW_H * 0.5 ? -160 : 160);
          }
        } else {
          st.x += st.vx * dt; st.y += st.vy * dt;
        }
        if (st.dead || st.x < -90 || st.x > VIEW_W + 120 || st.y < -80 || st.y > VIEW_H + 80) s13.strikers.splice(i, 1);
      }

      // 📦 更新補給運輸艦
      for (let i = s13.carriers.length - 1; i >= 0; i--) {
        const ca = s13.carriers[i];
        if (ca.flash > 0) ca.flash = Math.max(0, ca.flash - dt);
        ca.x += ca.vx * dt;
        if (ca.dead || ca.x < -110) s13.carriers.splice(i, 1);
      }

      // 🛸 更新雙翼可拆砲台護衛艦
      for (let i = s13.frigates.length - 1; i >= 0; i--) {
        const fr = s13.frigates[i];
        if (fr.flash > 0) fr.flash = Math.max(0, fr.flash - dt);
        if (fr.topFlash > 0) fr.topFlash = Math.max(0, fr.topFlash - dt);
        if (fr.botFlash > 0) fr.botFlash = Math.max(0, fr.botFlash - dt);
        fr.x += fr.vx * dt;
        fr.shotCd -= dt;
        if (fr.shotCd <= 0 && fr.x < VIEW_W - 40 && fr.x > 160 && leadP) {
          fr.shotCd = 1.65;
          if (fr.topTurretHp > 0) {
            const a1 = Math.atan2(leadP.y - (fr.y - 54), leadP.x - (fr.x - 16));
            s13.enemyBullets.push({ kind: 'plasma', x: fr.x - 16, y: fr.y - 54, vx: Math.cos(a1) * 320, vy: Math.sin(a1) * 320, r: 9, dmg: 95, life: 4.5 });
          }
          if (fr.botTurretHp > 0) {
            const a2 = Math.atan2(leadP.y - (fr.y + 54), leadP.x - (fr.x - 16));
            s13.enemyBullets.push({ kind: 'plasma', x: fr.x - 16, y: fr.y + 54, vx: Math.cos(a2) * 320, vy: Math.sin(a2) * 320, r: 9, dmg: 95, life: 4.5 });
          }
        }
        if (fr.dead || fr.x < -140) s13.frigates.splice(i, 1);
      }

      // 🕷️ 更新 360° 環形彈幕砲球
      for (let i = s13.ringOrbs.length - 1; i >= 0; i--) {
        const ro = s13.ringOrbs[i];
        if (ro.flash > 0) ro.flash = Math.max(0, ro.flash - dt);
        ro.rot += dt * 2.5; ro.life -= dt;
        if (ro.life > 2.2) {
          ro.x += (ro.targetX - ro.x) * Math.min(1, dt * 2.6);
        } else {
          ro.x -= 220 * dt;
        }
        ro.shotCd -= dt;
        if (ro.shotCd <= 0 && ro.x < VIEW_W - 30) {
          ro.shotCd = 2.4;
          const cnt = 10;
          for (let k = 0; k < cnt; k++) {
            const a = ro.rot + (k / cnt) * Math.PI * 2;
            s13.enemyBullets.push({ kind: 'plasma', x: ro.x, y: ro.y, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, r: 8, dmg: 90, life: 5.0, col: '#c084fc' });
          }
          if (typeof playSfx === 'function') playSfx('fireball');
        }
        if (ro.dead || ro.x < -90) s13.ringOrbs.splice(i, 1);
      }

      // 🎁 更新道具（紅藍主武變色、H/M 副武變色、滿級 P、勳章、神秘小精靈！）
      for (let i = s13.pickups.length - 1; i >= 0; i--) {
        const pk = s13.pickups[i];
        pk.life -= dt;
        pk.x += (pk.vx || -95) * dt;
        if (pk.vy) {
          pk.y += pk.vy * dt;
          if (pk.y < 90 || pk.y > VIEW_H - 90) pk.vy = -pk.vy;
        }
        if (pk.reward === 'WEAPON_RB' || pk.reward === 'SUB_HM') {
          pk.toggleT = (pk.toggleT || 0) + dt;
          if (pk.toggleT >= 2.2) { pk.toggleT = 0; pk.stateIdx = pk.stateIdx ? 0 : 1; }
        }
        let got = false;
        for (const p of pList) {
          if (Math.hypot(p.x - pk.x, p.y - pk.y) < 52) {
            got = true;
            if (typeof playSfx === 'function') playSfx('powerup');
            if (pk.reward === 'WEAPON_RB') {
              const picked = pk.stateIdx === 0 ? 'RED' : 'BLUE';
              const cur = p.raidenMain || 'RED';
              if (cur === picked) {
                if ((p.raidenMainLv || 1) >= 8) {
                  if (typeof score !== 'undefined') score += 5000;
                  if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 50, '🔥 主武滿級獎勵 +5000！', '#fde047');
                } else {
                  p.raidenMainLv = (p.raidenMainLv || 1) + 1;
                  if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 50, (picked === 'RED' ? '🔴 火神散彈' : '🔵 集中雷射') + ' Lv.' + p.raidenMainLv + '！', picked === 'RED' ? '#fb923c' : '#38bdf8');
                }
              } else {
                p.raidenMain = picked;
                p.raidenMainLv = Math.max(1, p.raidenMainLv || 1);
                if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 50, '🔄 切換為 ' + (picked === 'RED' ? '🔴 火神散彈' : '🔵 集中雷射') + ' Lv.' + p.raidenMainLv, '#fde047');
              }
            } else if (pk.reward === 'SUB_HM') {
              const pickedSub = pk.stateIdx === 0 ? 'H' : 'M';
              if (p.raidenSub === pickedSub) {
                if ((p.raidenSubLv || 0) >= 4) {
                  if (typeof score !== 'undefined') score += 5000;
                  if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 50, '🚀 副武滿級獎勵 +5000！', '#4ade80');
                } else {
                  p.raidenSubLv = (p.raidenSubLv || 0) + 1;
                  if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 50, (pickedSub === 'H' ? '🟢 H追蹤飛彈' : '🟠 M重型飛彈') + ' Lv.' + p.raidenSubLv + '！', pickedSub === 'H' ? '#4ade80' : '#fb923c');
                }
              } else {
                p.raidenSub = pickedSub;
                p.raidenSubLv = Math.max(1, p.raidenSubLv || 1);
                if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 50, '🚀 裝備 ' + (pickedSub === 'H' ? '🟢 H追蹤飛彈' : '🟠 M重型飛彈') + ' Lv.' + p.raidenSubLv, '#4ade80');
              }
            } else if (pk.reward === 'FULL_P') {
              if ((p.raidenMainLv || 1) >= 8) {
                if (typeof score !== 'undefined') score += 10000;
                if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 52, '🌟 滿級 P 獎勵 +10,000！', '#fde047');
              } else {
                p.raidenMainLv = 8;
                p.raidenSub = p.raidenSub || 'H';
                p.raidenSubLv = 4;
                p.spaceShieldTimer = Math.max(p.spaceShieldTimer || 0, 3.0);
                if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 52, '🌟 P 道具！火力直接直升 Lv.8 滿級！', '#fde047');
              }
            } else if (pk.reward === 'FAIRY') {
              if (typeof score !== 'undefined') score += 10000;
              p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.25));
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 52, '🧚 隱藏向日葵精靈 +10,000 & 回血！', '#f472b6');
            } else if (pk.reward === 'MEDAL') {
              s13.medals = (s13.medals || 0) + 1;
              if (typeof score !== 'undefined') score += 500;
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 46, `🏅 星際獎章 ×${s13.medals} (+500)`, '#fde047');
            } else if (pk.reward === 'HEAL') {
              p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.35));
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 45, '💚 機體修復 +35% HP', '#4ade80');
            } else if (pk.reward === 'BOMB') {
              if ((s13.bombs || 0) >= 7) {
                if (typeof score !== 'undefined') score += 5000;
                if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 45, '🌟 震盪彈已滿 +5000！', '#38bdf8');
              } else {
                s13.bombs = (s13.bombs || 0) + 1;
                if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 45, '🌟 星際震盪彈 +1', '#38bdf8');
              }
            }
            if (typeof updateHud === 'function') updateHud();
            break;
          }
        }
        if (got || pk.life <= 0 || pk.x < -60) s13.pickups.splice(i, 1);
      }

      // 5. 更新敵方太空彈幕與追蹤飛彈
      for (let i = s13.enemyBullets.length - 1; i >= 0; i--) {
        const eb = s13.enemyBullets[i];
        eb.life -= dt;
        if (eb.homing131 && leadP) {
          if ((eb.launchDelay || 0) > 0) eb.launchDelay -= dt;
          else {
            const desired = Math.atan2(leadP.y - eb.y, leadP.x - eb.x);
            const curA = Math.atan2(eb.vy || 0, eb.vx || -1);
            let diff = desired - curA;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const nextA = curA + Math.max(-2.8 * dt, Math.min(2.8 * dt, diff));
            const spd = eb.spd || 265;
            eb.vx = Math.cos(nextA) * spd; eb.vy = Math.sin(nextA) * spd;
          }
        }
        eb.x += eb.vx * dt; eb.y += eb.vy * dt;
        let remove = (eb.life <= 0 || eb.x < -80 || eb.x > VIEW_W + 80 || eb.y < -80 || eb.y > VIEW_H + 80);
        if (!remove) {
          for (const p of pList) {
            if ((p.invulnTimer || 0) > 0 || (p.spaceShieldTimer || 0) > 0) continue;
            if (Math.hypot(p.x - eb.x, p.y - eb.y) < (eb.r || 10) + 22) {
              if (typeof hurtPlayer === 'function') hurtPlayer(p, eb.homing131 ? '遭衛星追蹤飛彈命中！' : '遭太空雷射電漿命中！', eb.dmg || 100);
              s13.explosions.push({ x: eb.x, y: eb.y, r: 8, maxR: 48, life: 0.25, maxLife: 0.25, col: '#f43f5e' });
              remove = true; break;
            }
          }
        }
        if (remove) s13.enemyBullets.splice(i, 1);
      }

      // 6. 13-1 關底 Boss：🛰️ 軌道攔截衛星・雙子砲台 AI（加入《雷電》環形彈幕招式！）
      if (s13.bossEngaged && sb && bossRef && bossRef.isSpaceBoss131) {
        if (sb.flash > 0) sb.flash = Math.max(0, sb.flash - dt);
        sb.hoverT += dt;

        if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
          if (!sb.dead) {
            sb.dead = true; bossRef.dead = true;
            s13.enemyBullets = []; s13.drones = []; s13.mines = [];
            s13.strikers = []; s13.frigates = []; s13.ringOrbs = [];
            const hpWrap = document.getElementById('bossHpWrap');
            if (hpWrap) hpWrap.style.display = 'none';
            vcs.active = true; vcs.t = 0; vcs.explodeTick = 0;
            if (typeof playSuccessMusic === 'function') playSuccessMusic();
            shakeTime = 0.9; flashAlpha = 0.8;
            if (typeof showToast === 'function') showToast('💥🛰️ 軌道攔截衛星轟爆！向日葵星際戰機全速衝入太空要塞！', 3800);
          }
          return true;
        }

        const hpRatio = bossRef.hp / Math.max(1, bossRef.maxHp);
        if (hpRatio <= 0.45 && !sb.enraged) {
          sb.enraged = true;
          shakeTime = Math.max(shakeTime, 0.5);
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof addFloatText === 'function') addFloatText(sb.x - 40, sb.y - 135, '🔥 軌道衛星過載狂暴！雙子光束＋環形彈幕！', '#fb923c');
        }

        const targetX = VIEW_W - 195;
        sb.x += (targetX - sb.x) * Math.min(1, dt * 2.5);
        sb.y = VIEW_H * 0.48 + Math.sin(sb.hoverT * (sb.enraged ? 1.65 : 1.15)) * 165;
        bossRef.x = sb.x; bossRef.y = sb.y;
        if (typeof updateBossHud === 'function') updateBossHud();

        sb.timer -= dt;
        if (sb.state === 'cruise') {
          sb.shotCd -= dt;
          if (sb.shotCd <= 0 && leadP) {
            sb.shotCd = sb.enraged ? 0.9 : 1.2;
            [-82, 82].forEach((yOff) => {
              const ang = Math.atan2(leadP.y - (sb.y + yOff), leadP.x - (sb.x - 95));
              s13.enemyBullets.push({ kind: 'plasma', x: sb.x - 95, y: sb.y + yOff, vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340, r: 10, dmg: 100, life: 4.0 });
            });
            if (sb.enraged) {
              // 狂暴額外放射 8 向環形彈幕（留有清楚空隙可鑽！）
              for (let k = 0; k < 8; k++) {
                const a = sb.hoverT * 2 + (k / 8) * Math.PI * 2;
                s13.enemyBullets.push({ kind: 'plasma', x: sb.x - 40, y: sb.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 8, dmg: 90, life: 5.0, col: '#c084fc' });
              }
            }
            if (typeof playSfx === 'function') playSfx('fireball');
          }
          if (sb.timer <= 0) {
            sb.state = 'charge'; sb.timer = sb.enraged ? 1.05 : 1.35;
            if (typeof playSfx === 'function') playSfx('bossWarn');
          }
        } else if (sb.state === 'charge') {
          if (sb.timer <= 0) {
            sb.state = 'fire'; sb.timer = 1.25; sb.beamTimer = 1.25;
            shakeTime = Math.max(shakeTime, 0.38);
            if (typeof playSfx === 'function') playSfx('ult');
            const mCnt = sb.enraged ? 3 : 2;
            for (let k = 0; k < mCnt; k++) {
              s13.enemyBullets.push({
                kind: 'rocket', homing131: true, launchDelay: 0.28 + k * 0.14, spd: sb.enraged ? 275 : 240,
                x: sb.x - 60, y: sb.y + (k - (mCnt - 1) * 0.5) * 65,
                vx: -210, vy: (k - (mCnt - 1) * 0.5) * 140, r: 14, dmg: 115, life: 6.2
              });
            }
          }
        } else if (sb.state === 'fire') {
          sb.beamTimer = Math.max(0, sb.beamTimer - dt);
          for (const p of pList) {
            if ((p.invulnTimer || 0) > 0 || (p.spaceShieldTimer || 0) > 0) continue;
            if (p.x < sb.x - 70 && (Math.abs(p.y - (sb.y - 82)) < 26 || Math.abs(p.y - (sb.y + 82)) < 26)) {
              if (typeof hurtPlayer === 'function') hurtPlayer(p, '遭軌道衛星【雙子赤紅雷射】正面貫穿！', 140);
            }
          }
          if (sb.timer <= 0) { sb.state = 'cruise'; sb.timer = sb.enraged ? 2.1 : 2.8; }
        }
      }

      return true;
    }



    // ========================================================================
    // ⚡ 第 50 關（13-2）：無重力太空廊道（硬核高難度核心迴圈）
    // ========================================================================
    window.getStage132CorridorBounds = function getStage132CorridorBounds(scrollDist, screenX, s13) {
      if (s13 && s13.bossEngaged && s13.mechaBoss) {
        const mb = s13.mechaBoss;
        if (mb.phase === 1) return { topY: 162, botY: 558 }; // Phase 1 空間壓縮剩中間 55%
        if (mb.phase === 2) return { topY: 92,  botY: 628 }; // Phase 2 展開黑洞與上下發電機空間
        return { topY: 118, botY: 602 };                     // Phase 3 失壓狂暴
      }
      const wx = scrollDist + screenX;
      // 動態 S 型狹窄裝甲廊道（安全通道寬度隨進度從 360px 縮窄至 245px！）
      const progress = Math.min(1, Math.max(0, scrollDist / 7200));
      const halfGap = Math.max(122, 188 - progress * 58 + Math.sin(wx * 0.0022) * 26);
      const center = VIEW_H * 0.5 + Math.sin(wx * 0.00145) * 112 + Math.cos(wx * 0.0031) * 34;
      const topY = Math.max(58, Math.min(VIEW_H * 0.5 - 95, center - halfGap));
      const botY = Math.min(VIEW_H - 58, Math.max(VIEW_H * 0.5 + 95, center + halfGap));
      return { topY, botY };
    };

    function damageStage132Player(p, dmg, reason, s13) {
      if (!p || p.dead || p.koPlaying || (p.invulnTimer || 0) > 0 || (p.spaceShieldTimer || 0) > 0 || (p.spaceBeamTimer || 0) > 0) return;
      p.invulnTimer = 1.15;
      p.hp = Math.max(0, (p.hp || 100) - dmg);
      // 🔥 13-2 硬核懲罰：中彈主砲直接降 1 級（最低 Lv.1）！
      if ((p.raidenMainLv || 1) > 1) {
        p.raidenMainLv = Math.max(1, (p.raidenMainLv || 1) - 1);
        if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 68, `⬇️ 主砲降級 Lv.${p.raidenMainLv}！`, '#fb7185');
      }
      shakeTime = Math.max(shakeTime, 0.35);
      flashAlpha = Math.max(flashAlpha, 0.32);
      if (typeof playSfx === 'function') playSfx('hurt');
      if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 42, `💥 -${dmg} (${reason})`, '#ef4444');
      if (s13 && typeof pushStage132Comms === 'function' && Math.random() < 0.7) {
        const is133 = (s13.stageCode === '13-3');
        const hitTaunts = is133 ? [
          '魔鬼教頭：「哈哈哈哈！連 90° 扇形缺口都飛不過去？明天數學考卷加兩張！」',
          '俊志主任：「（喝珍奶）哎呀～又中彈降級啦？小武老師在牢房哭得更大聲了喔！」',
          '魔鬼教頭：「裝備這麼弱還想拆幾何核心？快去撞【❓答題神裝箱】惡補一下吧！」'
        ] : [
          '魔鬼教頭：「哈哈哈哈！這樣也撞到？我看今天寒假作業要再加兩本囉！」',
          '俊志主任：「（喝珍奶）哎呀～主砲又降級啦？小武老師哭得更大聲了喔！」',
          '魔鬼教頭：「就這點實力還想來救人？乖乖去吃【❓答題神裝箱】惡補一下吧！」'
        ];
        pushStage132Comms(s13, 'vip', hitTaunts[Math.floor(Math.random() * hitTaunts.length)], 4.8, true);
      }
      if (typeof updateHud === 'function') updateHud();
    }

    function updateStage13_2(dt) {
      if (currentStage !== 50 || !contraState || !contraState.stage13 || !contraState.stage13.active) return false;
      const s13 = contraState.stage13;
      if (typeof syncCh13JumpBtnVisibility === 'function') syncCh13JumpBtnVisibility();
      if (typeof gameState !== 'undefined' && gameState === 'cutin') {
        gameState = 'playing';
        if (typeof cutIn !== 'undefined' && cutIn) cutIn.active = false;
      }
      if (s13.gameOverTriggered) return true;
      if (s13.quizPaused) return true;

      if (typeof updateStage132LiveComms === 'function') updateStage132LiveComms(s13, dt);

      if (s13.bombFlash > 0) s13.bombFlash = Math.max(0, s13.bombFlash - dt);
      if (s13.introTimer > 0) s13.introTimer = Math.max(0, s13.introTimer - dt);

      // 星空與爆炸火花更新
      for (const st of (s13.stars || [])) {
        st.x -= st.spd * dt * (s13.windActive ? 2.1 : 1.0);
        if (st.x < -6) { st.x = VIEW_W + 6; st.y = Math.random() * VIEW_H; }
      }
      for (let i = s13.explosions.length - 1; i >= 0; i--) {
        const ex = s13.explosions[i];
        ex.life -= dt;
        ex.r = ex.maxR * (1 - Math.max(0, ex.life / Math.max(0.05, ex.maxLife)));
        if (ex.life <= 0) s13.explosions.splice(i, 1);
      }
      for (let i = (s13.sparks || []).length - 1; i >= 0; i--) {
        const sp = s13.sparks[i];
        sp.life -= dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.life <= 0) s13.sparks.splice(i, 1);
      }

      // 陣亡檢查
      const allPlayers = Array.isArray(players) ? players.filter(Boolean) : [];
      for (const p of allPlayers) {
        if ((p.hp <= 0 || p.dead || p.koPlaying) && !p._space13Exploded) {
          p._space13Exploded = true;
          p.hp = 0; p.dead = true; p.koPlaying = true; p.spaceBeamTimer = 0;
          shakeTime = Math.max(shakeTime, 0.65); flashAlpha = Math.max(flashAlpha, 0.45);
          s13.explosions.push({ x: p.x, y: p.y, r: 18, maxR: 155, life: 0.65, maxLife: 0.65, col: '#c084fc' });
          if (typeof playSfx === 'function') playSfx('brick');
          if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, '💥 戰機於無重力廊道墜毀！', '#ef4444');
          if (typeof updateHud === 'function') updateHud();
        }
      }
      const pList = allPlayers.filter(p => !p.dead && !p.koPlaying && p.hp > 0);
      if (allPlayers.length > 0 && pList.length === 0) {
        s13.gameOverTimer = (s13.gameOverTimer || 0) + dt;
        if (s13.gameOverTimer >= 1.15 && !s13.gameOverTriggered) {
          s13.gameOverTriggered = true;
          s13.enemyBullets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof showEndModal === 'function') {
            showEndModal(false, '向日葵星際戰機在 13-2 硬核無重力廊道全滅！記住：避開裝甲牆與不可消紫彈、善用紅藍異色主砲破盾，並保留震盪彈應對 Phase 3 的 35 秒狂暴倒數！');
          }
        }
        return true;
      }

      const mb = s13.mechaBoss;
      const vcs = s13.victoryCs;
      const leadP = pList[0] || null;
      camX = 0;

      // 勝利過場
      if (vcs && vcs.active && !vcs.finished) {
        vcs.t += dt;
        vcs.explodeTick -= dt;
        if (vcs.explodeTick <= 0 && mb) {
          vcs.explodeTick = 0.22;
          s13.explosions.push({ x: mb.x + (Math.random() - 0.5) * 200, y: mb.y + (Math.random() - 0.5) * 200, r: 22, maxR: 150, life: 0.55, maxLife: 0.55, col: Math.random() < 0.5 ? '#c084fc' : '#fde047' });
          if (typeof playSfx === 'function') playSfx('brick');
        }
        if (vcs.t >= vcs.duration) {
          vcs.finished = true;
          if (typeof showEndModal === 'function') {
            const heroNames = allPlayers.map(p => p.displayName || (p.hero && p.hero.name) || '英雄').join('、');
            showEndModal(true, `🏆 硬核制霸！${heroNames} 突破狹窄裝甲廊道、紅藍極性護盾與黑洞引力，並在 35 秒自爆倒數內擊破【⚡ 零重力防衛核心・磁暴雙臂機甲】！準備挺進 13-3 幾何能源核心室！`);
          }
        }
        return true;
      }

      // 廊道推進與失壓逆風控制
      if (!s13.bossEngaged) {
        s13.scrollDist += (s13.scrollSpeed || 182) * dt;
        s13.windTimer -= dt;
        if (!s13.windActive && s13.windTimer <= 0) {
          s13.windActive = true;
          s13.windDur = 4.5;
          if (typeof showToast === 'function') showToast('💨 警告！氣密艙失壓逆風啟動（4.5 秒），加速往前推進抗風！', 2400);
        } else if (s13.windActive) {
          s13.windDur -= dt;
          if (s13.windDur <= 0) {
            s13.windActive = false;
            s13.windTimer = 10.5;
          }
        }
        if (s13.scrollDist >= s13.bossTriggerDist) {
          s13.bossEngaged = true;
          s13.windActive = false;
          s13.gates = [];
          s13.gravWells = [];
          s13.wallLasers = [];
          s13.polarityUnits = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'block';
          if (typeof updateBossHud === 'function') updateBossHud();
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('🤖 警告！【⚡ 零重力防衛核心・磁暴雙臂機甲】現身！Phase 1 空間壓縮啟動！', 3800);
          if (typeof pushStage132Comms === 'function') pushStage132Comms(s13, 'vip', '魔鬼教頭：「哈哈哈哈！磁暴雙臂機甲出動啦！看你們怎麼救小武老師！」', 5.5, true);
        }
      }

      // 1. 玩家 360° 飛行控制 ＋ 失壓逆風 ＋ 黑洞引力 ＋ 狹窄廊道撞牆懲罰
      const k13 = window._ch13Keys || {};
      pList.forEach((p, idx) => {
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.spaceShieldTimer > 0) p.spaceShieldTimer = Math.max(0, p.spaceShieldTimer - dt);
        if (p._spaceFireCd > 0) p._spaceFireCd = Math.max(0, p._spaceFireCd - dt);
        if (p._subFireCd > 0) p._subFireCd = Math.max(0, p._subFireCd - dt);
        if (p.grenadeCd > 0) p.grenadeCd = Math.max(0, p.grenadeCd - dt);
        if (p.spaceUltCd > 0) p.spaceUltCd = Math.max(0, p.spaceUltCd - dt);
        if (p._recoilX > 0) p._recoilX = Math.max(0, p._recoilX - dt * 26);

        const isP2 = (idx === 1);
        const pk = (typeof playerKeys !== 'undefined' && playerKeys[p.slot]) ? playerKeys[p.slot] : {};
        const pj = (typeof joyInputs !== 'undefined' && joyInputs[p.slot]) ? joyInputs[p.slot] : {};
        let ix = ((isP2 ? k13.p2Right : (k13.right || pk.right)) ? 1 : 0) - ((isP2 ? k13.p2Left : (k13.left || pk.left)) ? 1 : 0);
        let iy = ((isP2 ? k13.p2Down : (k13.down || pk.down)) ? 1 : 0) - ((isP2 ? k13.p2Up : (k13.up || pk.up)) ? 1 : 0);
        if (pj && pj.active) { ix += (pj.x || 0); iy += (pj.y || 0); }
        const mag = Math.hypot(ix, iy);
        if (mag > 1) { ix /= mag; iy /= mag; }

        const spd = 435;
        let vx = ix * spd;
        let vy = iy * spd;

        // 💨 失壓逆風推力
        if (s13.windActive) vx -= 155;

        // 🌀 無重力黑洞引力井吸力（含 Boss Phase 2 中央黑洞）
        const wells = (s13.gravWells || []).slice();
        if (s13.bossEngaged && mb && mb.blackHole && mb.blackHole.active) wells.push(mb.blackHole);
        for (const gw of wells) {
          const dx = gw.x - p.x, dy = gw.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8 && dist < 320) {
            const pull = (gw.pull || 240) * (1 - dist / 340);
            vx += (dx / dist) * pull;
            vy += (dy / dist) * pull;
          }
          if (dist < (gw.r || 36) + 18) {
            damageStage132Player(p, 155, '被黑洞尖刺核心吞噬', s13);
            p.x -= (dx / Math.max(1, dist)) * 65;
            p.y -= (dy / Math.max(1, dist)) * 65;
          }
        }

        const drag132 = ensureStage13TouchDrag();
        let d132x = 0, d132y = 0;
        if (!p.isRemote && idx === 0 && drag132 && (drag132.dx !== 0 || drag132.dy !== 0)) {
          d132x = drag132.dx; d132y = drag132.dy;
          drag132.dx = 0; drag132.dy = 0;
        }
        p.x = Math.max(58, Math.min(VIEW_W - 110, p.x + vx * dt + d132x));
        p.y = Math.max(56, Math.min(VIEW_H - 56, p.y + vy * dt + d132y));
        p.vx = vx; p.vy = vy;

        // 🧱 狹窄裝甲廊道撞牆判定（擦撞直接扣血＋彈回安全區！）
        const bnd = window.getStage132CorridorBounds(s13.scrollDist, p.x, s13);
        if (p.y - 22 < bnd.topY) {
          p.y = bnd.topY + 28;
          damageStage132Player(p, 135, '擦撞上層裝甲壁', s13);
        } else if (p.y + 22 > bnd.botY) {
          p.y = bnd.botY - 28;
          damageStage132Player(p, 135, '擦撞下層裝甲壁', s13);
        }

        // 開火與大招雷射
        const wantFire = isP2 ? (k13.p2Fire || k13.touchFire2 || pk.attack) : (k13.fire || k13.touchFire1 || pk.attack || !p.isRemote);
        if (wantFire && p._spaceFireCd <= 0) fireStage13Fighter(p);

        if ((p.spaceBeamTimer || 0) > 0) {
          p.spaceBeamTimer = Math.max(0, p.spaceBeamTimer - dt);
          p.spaceBeamTick = (p.spaceBeamTick || 0) - dt;
          if (p.spaceBeamTick <= 0) {
            p.spaceBeamTick = 0.14;
            for (const pu of (s13.polarityUnits || [])) {
              if (!pu.dead && pu.x > p.x && Math.abs(pu.y - p.y) < 76) {
                pu.hp -= 16; pu.flash = 0.14;
                if (pu.hp <= 0) { pu.dead = true; score += 450; s13.explosions.push({ x: pu.x, y: pu.y, r: 16, maxR: 80, life: 0.35, maxLife: 0.35, col: '#fde047' }); }
              }
            }
            if (s13.bossEngaged && mb && !mb.dead && bossRef && !bossRef.dead && Math.abs(mb.y - p.y) < 135) {
              const beamDmg = mb.shieldActive ? 65 : 320;
              damageEnemy(bossRef, mb.shieldActive ? 5 : 22, mb.shieldActive ? '🛡️ 減傷盾 -65' : '⚡ 毀滅巨砲 -320!', p, false, { rpgDmg: beamDmg, isCrit: !mb.shieldActive, source: 'contra' });
            }
          }
        }
      });

      // 2. 生成 13-2 硬核廊道機關與極性護盾敵人（未進 Boss 房前）
      if (!s13.bossEngaged) {
        // (a) 伸縮液壓閘門
        s13.spawnGateCd -= dt;
        if (s13.spawnGateCd <= 0) {
          s13.spawnGateCd = 3.6 + Math.random() * 1.4;
          const bndR = window.getStage132CorridorBounds(s13.scrollDist, VIEW_W + 40, s13);
          const midY = (bndR.topY + bndR.botY) * 0.5;
          s13.gates.push({ x: VIEW_W + 60, w: 46, gapY: midY + (Math.random() - 0.5) * 70, gapH: 138, phase: Math.random() * 6.28, spd: 185 });
        }
        // (b) 黑洞引力井
        s13.spawnGravCd -= dt;
        if (s13.spawnGravCd <= 0) {
          s13.spawnGravCd = 6.2 + Math.random() * 2.0;
          const bndR = window.getStage132CorridorBounds(s13.scrollDist, VIEW_W + 60, s13);
          const gy = bndR.topY + 60 + Math.random() * Math.max(40, (bndR.botY - bndR.topY - 120));
          s13.gravWells.push({ x: VIEW_W + 70, y: gy, r: 34, pull: 245, spin: 0, vx: -138 });
        }
        // (c) 牆壁預警交叉雷射
        s13.spawnLaserCd -= dt;
        if (s13.spawnLaserCd <= 0) {
          s13.spawnLaserCd = 4.6 + Math.random() * 1.6;
          const ly = leadP ? leadP.y : (VIEW_H * 0.5);
          s13.wallLasers.push({ y: ly, warn: 1.05, fire: 1.15, active: false });
          if (typeof playSfx === 'function') playSfx('bossWarn');
        }
        // (d) 紅／藍極性護盾精英砲塔
        s13.spawnPolCd -= dt;
        if (s13.spawnPolCd <= 0) {
          s13.spawnPolCd = 2.4 + Math.random() * 1.0;
          const bndR = window.getStage132CorridorBounds(s13.scrollDist, VIEW_W + 40, s13);
          const py = bndR.topY + 46 + Math.random() * Math.max(40, (bndR.botY - bndR.topY - 92));
          const pol = Math.random() < 0.5 ? 'RED' : 'BLUE';
          s13.polarityUnits.push({ x: VIEW_W + 50, y: py, vx: -125, r: 30, hp: 16, maxHp: 16, polarity: pol, shotCd: 1.35, flash: 0, dead: false });
        }
        // (e) 武器紅藍切換補給膠囊（確保單人也能隨時切主砲破極性盾！）
        s13.spawnCarrierCd -= dt;
        if (s13.spawnCarrierCd <= 0) {
          s13.spawnCarrierCd = 6.2;
          const bndR = window.getStage132CorridorBounds(s13.scrollDist, VIEW_W + 40, s13);
          const cy = (bndR.topY + bndR.botY) * 0.5;
          const rKind = Math.random() < 0.42 ? 'RED' : (Math.random() < 0.84 ? 'BLUE' : 'BOMB');
          s13.pickups.push({ x: VIEW_W + 30, y: cy, vx: -140, r: 22, kind: rKind, bob: 0 });
        }
      }

      // (f) ❓ 黃金答題神裝空投箱（廊道與魔王戰皆會定期出現，認真答題拿神裝救小武老師！）
      if (typeof s13.spawnQuizPodCd !== 'number') s13.spawnQuizPodCd = 5.5;
      s13.spawnQuizPodCd -= dt;
      if (s13.spawnQuizPodCd <= 0) {
        s13.spawnQuizPodCd = s13.bossEngaged ? 13.5 : 11.5;
        const bndQ = (typeof window.getStage132CorridorBounds === 'function')
          ? window.getStage132CorridorBounds(s13.scrollDist, VIEW_W + 40, s13)
          : { topY: 140, botY: 540 };
        const qy = (bndQ.topY + bndQ.botY) * 0.5 + (Math.random() - 0.5) * Math.max(40, (bndQ.botY - bndQ.topY) * 0.35);
        s13.pickups.push({ x: VIEW_W + 36, y: qy, vx: -118, r: 26, kind: 'QUIZ', bob: 0 });
        if (typeof pushStage132Comms === 'function') {
          pushStage132Comms(s13, 'xiaowu', '小武老師：「嗚嗚…快撞那個發光的【❓ 答題神裝箱】！答對就能升級超強裝備來救我！」', 5.2, false);
        }
      }

      // 3. 更新液壓閘門、引力井、預警雷射與極性護盾敵人
      for (let i = (s13.gates || []).length - 1; i >= 0; i--) {
        const g = s13.gates[i];
        g.x -= g.spd * dt;
        g.phase += dt * 2.4;
        const curGap = g.gapH * (0.68 + 0.32 * Math.sin(g.phase));
        const topBottom = g.gapY - curGap * 0.5;
        const botTop = g.gapY + curGap * 0.5;
        g._topBottom = topBottom; g._botTop = botTop;
        for (const p of pList) {
          if (Math.abs(p.x - g.x) < g.w * 0.5 + 18 && (p.y - 18 < topBottom || p.y + 18 > botTop)) {
            damageStage132Player(p, 150, '撞擊液壓裝甲閘門', s13);
          }
        }
        if (g.x < -80) s13.gates.splice(i, 1);
      }

      for (let i = (s13.gravWells || []).length - 1; i >= 0; i--) {
        const gw = s13.gravWells[i];
        gw.x += gw.vx * dt;
        gw.spin += dt * 5.2;
        if (gw.x < -90) s13.gravWells.splice(i, 1);
      }

      for (let i = (s13.wallLasers || []).length - 1; i >= 0; i--) {
        const wl = s13.wallLasers[i];
        if (wl.warn > 0) {
          wl.warn -= dt;
          if (wl.warn <= 0) { wl.active = true; if (typeof playSfx === 'function') playSfx('ult'); shakeTime = Math.max(shakeTime, 0.22); }
        } else {
          wl.fire -= dt;
          for (const p of pList) {
            if (Math.abs(p.y - wl.y) < 26) damageStage132Player(p, 175, '遭廊道交叉雷射貫穿', s13);
          }
          if (wl.fire <= 0) s13.wallLasers.splice(i, 1);
        }
      }

      for (let i = (s13.polarityUnits || []).length - 1; i >= 0; i--) {
        const pu = s13.polarityUnits[i];
        if (pu.dead) { s13.polarityUnits.splice(i, 1); continue; }
        if (pu.flash > 0) pu.flash = Math.max(0, pu.flash - dt);
        pu.x += pu.vx * dt;
        pu.shotCd -= dt;
        if (pu.shotCd <= 0 && leadP && pu.x < VIEW_W - 40) {
          pu.shotCd = 1.65;
          const ang = Math.atan2(leadP.y - pu.y, leadP.x - pu.x);
          // 每兩發混入 1 顆「🟣 不可消除紫彈」!
          const isPurp = Math.random() < 0.45;
          s13.enemyBullets.push({
            x: pu.x - 16, y: pu.y,
            vx: Math.cos(ang) * (isPurp ? 285 : 340),
            vy: Math.sin(ang) * (isPurp ? 285 : 340),
            r: isPurp ? 13 : 9, life: 4.5, dmg: isPurp ? 165 : 135,
            unclearable: isPurp, color: isPurp ? '#c084fc' : (pu.polarity === 'RED' ? '#ef4444' : '#38bdf8')
          });
        }
        for (const p of pList) {
          if (Math.hypot(p.x - pu.x, p.y - pu.y) < pu.r + 22) damageStage132Player(p, 145, '撞擊極性砲塔', s13);
        }
        if (pu.x < -70) s13.polarityUnits.splice(i, 1);
      }

      // 4. 更新補給品拾取（紅／藍主砲切換升級、震盪彈上限 2 顆）
      for (let i = (s13.pickups || []).length - 1; i >= 0; i--) {
        const pk = s13.pickups[i];
        pk.x += (pk.vx || -135) * dt;
        pk.bob = (pk.bob || 0) + dt * 5;
        let picked = false;
        for (const p of pList) {
          if (Math.hypot(p.x - pk.x, p.y - pk.y) < pk.r + 28) {
            picked = true;
            if (typeof playSfx === 'function') playSfx('powerup');
            if (pk.kind === 'RED' || pk.kind === 'BLUE') {
              if (p.raidenMain === pk.kind) p.raidenMainLv = Math.min(8, (p.raidenMainLv || 1) + 1);
              else p.raidenMain = pk.kind;
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 44, pk.kind === 'RED' ? `🔴 紅砲 Lv.${p.raidenMainLv}` : `🔵 藍砲 Lv.${p.raidenMainLv}`, pk.kind === 'RED' ? '#fb923c' : '#38bdf8');
            } else if (pk.kind === 'BOMB') {
              s13.bombs = Math.min(s13.maxBombs || 2, (s13.bombs || 0) + 1);
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 44, `🌟 震盪彈 +1（上限 ${s13.maxBombs || 2}）`, '#fde047');
            } else if (pk.kind === 'QUIZ') {
              if (typeof openStage132QuizModal === 'function') {
                openStage132QuizModal(p, s13);
              }
            }
            break;
          }
        }
        if (picked || pk.x < -60) s13.pickups.splice(i, 1);
      }

      // 5. 更新玩家子彈（含紅藍極性護盾 20% 減傷 vs 125% 破盾暴擊！）
      for (let i = (s13.playerBullets || []).length - 1; i >= 0; i--) {
        const b = s13.playerBullets[i];
        b.life -= dt;
        if (b.ax) b.vx += b.ax * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.life <= 0 || b.x > VIEW_W + 60 || b.x < -60 || b.y < -60 || b.y > VIEW_H + 60) {
          s13.playerBullets.splice(i, 1); continue;
        }
        const bColor = (b.owner && b.owner.raidenMain) ? b.owner.raidenMain : 'RED';
        let hit = false;

        // 命中極性砲塔
        for (const pu of (s13.polarityUnits || [])) {
          if (pu.dead) continue;
          if (Math.hypot(b.x - pu.x, b.y - pu.y) < pu.r + b.r) {
            const samePol = (bColor === pu.polarity);
            const dmg = (b.dmgMult || 1) * (samePol ? 0.45 : 3.2);
            pu.hp -= dmg; pu.flash = 0.1;
            spawnStage13HitSpark(s13, b.x, b.y, samePol ? '#94a3b8' : '#fde047');
            if (samePol && Math.random() < 0.22 && typeof addFloatText === 'function') {
              addFloatText(pu.x, pu.y - 34, pu.polarity === 'RED' ? '🛡️ 紅盾抗紅！換藍砲！' : '🛡️ 藍盾抗藍！換紅砲！', '#cbd5e1');
            }
            if (pu.hp <= 0) {
              pu.dead = true; score += 600;
              addStage13Energy(b.owner, 6);
              s13.explosions.push({ x: pu.x, y: pu.y, r: 16, maxR: 84, life: 0.36, maxLife: 0.36, col: '#fde047' });
              if (Math.random() < 0.45) s13.pickups.push({ x: pu.x, y: pu.y, vx: -115, r: 22, kind: pu.polarity === 'RED' ? 'BLUE' : 'RED', bob: 0 });
            }
            if (!b.pierce) { hit = true; break; }
          }
        }
        if (hit) { s13.playerBullets.splice(i, 1); continue; }

        // 命中 Boss Phase 2 上下極性發電機
        if (s13.bossEngaged && mb && !mb.dead && mb.phase === 2 && mb.shieldActive) {
          const gens = [
            { g: mb.genRed, pol: 'RED', lbl: '🔴 紅盾發電機' },
            { g: mb.genBlue, pol: 'BLUE', lbl: '🔵 藍盾發電機' }
          ];
          for (const item of gens) {
            if (!item.g.alive) continue;
            if (Math.hypot(b.x - item.g.x, b.y - item.g.y) < 36 + b.r) {
              const samePol = (bColor === item.pol);
              item.g.hp -= (b.dmgMult || 1) * (samePol ? 8 : 52);
              item.g.flash = 0.12;
              spawnStage13HitSpark(s13, b.x, b.y, samePol ? '#94a3b8' : '#fde047');
              if (item.g.hp <= 0) {
                item.g.alive = false;
                s13.explosions.push({ x: item.g.x, y: item.g.y, r: 20, maxR: 110, life: 0.45, maxLife: 0.45, col: '#fde047' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (!mb.genRed.alive && !mb.genBlue.alive) {
                  mb.shieldActive = false;
                  mb.shieldBreakTimer = 7.5;
                  mb.blackHole.active = false;
                  if (typeof showToast === 'function') showToast('💥 雙極性發電機全毀！磁暴護盾碎裂 7.5 秒，全火力集火本體！', 3400);
                }
              }
              if (!b.pierce) { hit = true; break; }
            }
          }
          if (hit) { s13.playerBullets.splice(i, 1); continue; }
        }

        // 命中 13-2 磁暴雙臂機甲 Boss
        if (s13.bossEngaged && mb && !mb.dead && bossRef && !bossRef.dead) {
          if (Math.abs(b.x - mb.x) < 118 + b.r && Math.abs(b.y - mb.y) < 120 + b.r) {
            const st = (typeof getPlayerCombatStats === 'function' && b.owner) ? getPlayerCombatStats(b.owner) : { atk: 40, crit: 15 };
            const mult = mb.shieldActive ? 0.20 : 1.0;
            const dmg = Math.max(8, Math.round(st.atk * (b.dmgMult || 1) * 1.15 * mult));
            mb.flash = 0.08;
            addStage13Energy(b.owner, 1.4);
            spawnStage13HitSpark(s13, b.x, b.y, mb.shieldActive ? '#94a3b8' : '#c084fc');
            damageEnemy(bossRef, Math.max(1, Math.round(dmg / 26)), mb.shieldActive ? `🛡️ -${dmg}` : `-${dmg}`, b.owner || pList[0], false, { rpgDmg: dmg, isCrit: false, source: 'contra' });
            if (!b.pierce) { s13.playerBullets.splice(i, 1); continue; }
          }
        }
      }

      // 6. 更新 13-2 關底大魔王 AI（三階段硬核機制！）
      if (s13.bossEngaged && mb && !mb.dead && bossRef) {
        if (mb.flash > 0) mb.flash = Math.max(0, mb.flash - dt);
        mb.hoverT += dt * 1.8;
        if (mb.x > VIEW_W - 220) mb.x -= 210 * dt;
        mb.y = VIEW_H * 0.5 + Math.sin(mb.hoverT) * (mb.phase === 1 ? 65 : 95);
        bossRef.x = mb.x; bossRef.y = mb.y;

        const hpRatio = Math.max(0, (bossRef.rpgHp || bossRef.hp) / Math.max(1, bossRef.rpgMaxHp || bossRef.maxHp));
        // 階段切換
        if (mb.phase === 1 && hpRatio <= 0.65) {
          mb.phase = 2;
          mb.shieldActive = true;
          mb.genRed.alive = true; mb.genRed.hp = mb.genRed.maxHp;
          mb.genBlue.alive = true; mb.genBlue.hp = mb.genBlue.maxHp;
          mb.blackHole.active = true;
          // 免費空投紅／藍武器切換膠囊各 1 顆，確保能破雙極性發電機
          s13.pickups.push({ x: 820, y: 240, vx: -85, r: 22, kind: 'RED', bob: 0 });
          s13.pickups.push({ x: 820, y: 480, vx: -85, r: 22, kind: 'BLUE', bob: 1 });
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('🌀 Phase 2 磁暴黑洞！先用異色主砲擊爆上下兩具【紅／藍極性發電機】才能破 80% 減傷盾！', 4500);
        } else if (mb.phase === 2 && hpRatio <= 0.30) {
          mb.phase = 3;
          mb.shieldActive = false;
          mb.genRed.alive = false; mb.genBlue.alive = false;
          mb.blackHole.active = false;
          mb.selfDestructTimer = 35.0;
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('🚨 Phase 3 失壓狂暴！35 秒核心自爆倒數啟動，快交出所有震盪彈與大招拚死斬殺！', 4500);
        }

        // Phase 2 護盾破盾倒數與黑洞旋轉
        if (mb.phase === 2) {
          if (mb.blackHole.active) mb.blackHole.spin += dt * 6;
          if (!mb.shieldActive) {
            mb.shieldBreakTimer -= dt;
            if (mb.shieldBreakTimer <= 0) {
              mb.shieldActive = true;
              mb.genRed.alive = true; mb.genRed.hp = mb.genRed.maxHp;
              mb.genBlue.alive = true; mb.genBlue.hp = mb.genBlue.maxHp;
              mb.blackHole.active = true;
              if (typeof showToast === 'function') showToast('🛡️ 磁暴極性護盾重啟！再次擊爆上下發電機！', 2800);
            }
          }
          if (mb.genRed.flash > 0) mb.genRed.flash = Math.max(0, mb.genRed.flash - dt);
          if (mb.genBlue.flash > 0) mb.genBlue.flash = Math.max(0, mb.genBlue.flash - dt);
        }

        // Phase 3 35 秒自爆倒數 ＋ 全屏落石碎塊雨
        if (mb.phase === 3) {
          mb.selfDestructTimer = Math.max(0, mb.selfDestructTimer - dt);
          if (mb.selfDestructTimer <= 0) {
            // 超時核心熔毀全滅！
            for (const p of pList) { p.hp = 0; p.dead = true; }
            if (typeof showToast === 'function') showToast('💥 35 秒倒數歸零！防衛核心熔毀引爆全場！', 3500);
            return true;
          }
          mb.debrisCd -= dt;
          if (mb.debrisCd <= 0) {
            mb.debrisCd = 0.55;
            s13.enemyBullets.push({
              x: 160 + Math.random() * 880, y: 80,
              vx: -110 - Math.random() * 90, vy: 280 + Math.random() * 140,
              r: 15, life: 3.5, dmg: 165, unclearable: false, color: '#fb923c'
            });
          }
        }

        // Boss 彈幕攻擊（含不可消紫彈螺旋＆交叉預警雷射）
        mb.shotCd -= dt;
        if (mb.shotCd <= 0 && leadP) {
          mb.shotCd = mb.phase === 3 ? 0.78 : (mb.phase === 2 ? 1.05 : 1.25);
          if (mb.phase === 2) {
            // 360° 螺旋不可消紫彈！
            for (let k = 0; k < 8; k++) {
              const a = mb.hoverT * 1.6 + (k * Math.PI * 2) / 8;
              s13.enemyBullets.push({
                x: mb.x - 40, y: mb.y,
                vx: Math.cos(a) * 265, vy: Math.sin(a) * 265,
                r: 12, life: 4.5, dmg: 155, unclearable: true, color: '#c084fc'
              });
            }
          } else {
            const ang = Math.atan2(leadP.y - mb.y, leadP.x - (mb.x - 60));
            const spread = mb.phase === 3 ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.24, 0, 0.24];
            spread.forEach((off, idx) => {
              const isPurp = (idx === 0 || idx === spread.length - 1);
              s13.enemyBullets.push({
                x: mb.x - 60, y: mb.y,
                vx: Math.cos(ang + off) * 355, vy: Math.sin(ang + off) * 355,
                r: isPurp ? 13 : 10, life: 4.2, dmg: 155, unclearable: isPurp, color: isPurp ? '#c084fc' : '#f43f5e'
              });
            });
          }
        }

        // Boss 雙臂預警雷射
        if (mb.laserFire > 0) {
          mb.laserFire -= dt;
          for (const p of pList) {
            if (Math.abs(p.y - mb.laserY1) < 28 || Math.abs(p.y - mb.laserY2) < 28) {
              damageStage132Player(p, 185, '遭磁暴雙臂雷射轟擊', s13);
            }
          }
        } else if (mb.laserWarn > 0) {
          mb.laserWarn -= dt;
          if (mb.laserWarn <= 0) {
            mb.laserFire = 1.0;
            shakeTime = Math.max(shakeTime, 0.35);
            if (typeof playSfx === 'function') playSfx('ult');
          }
        } else {
          mb.laserCd -= dt;
          if (mb.laserCd <= 0 && leadP) {
            mb.laserCd = mb.phase === 3 ? 2.6 : 3.6;
            mb.laserWarn = 1.0;
            mb.laserY1 = Math.max(175, Math.min(VIEW_H - 175, leadP.y));
            mb.laserY2 = mb.laserY1 > VIEW_H * 0.5 ? mb.laserY1 - 155 : mb.laserY1 + 155;
            if (typeof playSfx === 'function') playSfx('bossWarn');
          }
        }

        // Boss 擊破
        if (bossRef.hp <= 0 || bossRef.dead || bossRef.dying) {
          mb.dead = true;
          bossRef.dead = true;
          s13.enemyBullets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (vcs) { vcs.active = true; vcs.t = 0; vcs.explodeTick = 0; }
          if (typeof playSuccessMusic === 'function') playSuccessMusic();
          shakeTime = 1.0; flashAlpha = 0.8;
        }
      }

      // 7. 更新敵彈碰撞
      for (let i = (s13.enemyBullets || []).length - 1; i >= 0; i--) {
        const eb = s13.enemyBullets[i];
        eb.life -= dt;
        eb.x += eb.vx * dt; eb.y += eb.vy * dt;
        if (eb.life <= 0 || eb.x < -50 || eb.x > VIEW_W + 50 || eb.y < -50 || eb.y > VIEW_H + 50) {
          s13.enemyBullets.splice(i, 1); continue;
        }
        let hitP = false;
        for (const p of pList) {
          if (Math.hypot(p.x - eb.x, p.y - eb.y) < eb.r + 16) {
            hitP = true;
            damageStage132Player(p, eb.dmg || 150, eb.unclearable ? '不可消紫彈命中' : '敵彈命中', s13);
            break;
          }
        }
        if (hitP) s13.enemyBullets.splice(i, 1);
      }

      return true;
    }

    // ========================================================================
    // 📺 13-2 專屬底部實況通訊系統（VIP 觀戰席挑釁 × 小武老師求救）＋ ❓ 太空神裝答題視窗
    // ========================================================================
    const STAGE132_VIP_LINES = [
      '魔鬼教頭：「哈哈哈哈！飛得歪七扭八的，看來今天作業要加倍寫囉！」',
      '俊志主任：「（吸一口珍奶）慢慢飛沒關係～小武老師在牢房裡哭得超起勁呢！」',
      '魔鬼教頭：「紅盾要用藍砲、藍盾要用紅砲！這都搞混還想救人？笑死我了！」',
      '俊志主任：「裝備這麼陽春也敢闖 13-2？有本事就去答題拿神裝給我看啊！」',
      '魔鬼教頭：「別被黑洞吸進去囉～不然小武老師就永遠留在太空改考卷啦！」'
    ];
    const STAGE132_XIAOWU_LINES = [
      '小武老師：「嗚嗚嗚…同學們快救我！看到【❓ 答題神裝箱】一定要去撞喔！」',
      '小武老師：「不要被他們的風涼話激怒！冷靜看清楚題目答對，裝備會變超強！」',
      '小武老師：「答對一題就能連升 2 級主砲＋8 秒無敵護盾＋補血，拜託你們了！」',
      '小武老師：「魔鬼教頭一直拿大聲公吵我…快拿神裝打爆磁暴機甲救老師出去！」',
      '小武老師：「老師相信向日葵班一定做得到！認真思考、一舉救出小武老師！」'
    ];

    function pushStage132Comms(s13, channel, text, dur = 5.5, anger = false) {
      if (!s13) return;
      if (!s13.liveComms) {
        s13.liveComms = { channel: 'vip', text: STAGE132_VIP_LINES[0], timer: 5.5, cycleIdx: 0, angerTimer: 0, flash: 0 };
      }
      s13.liveComms.channel = channel;
      s13.liveComms.text = text;
      s13.liveComms.timer = (s13.stageCode === '13-4') ? Math.max(8.5, dur) : dur;
      s13.liveComms.showTimer = Math.min(4.2, dur);
      s13.liveComms.flash = 0.45;
      if (anger) s13.liveComms.angerTimer = Math.max(s13.liveComms.angerTimer || 0, 3.2);
    }

    function updateStage132LiveComms(s13, dt) {
      if (!s13) return;
      if (!s13.liveComms) {
        s13.liveComms = {
          channel: 'xiaowu',
          text: STAGE132_XIAOWU_LINES[0],
          timer: 5.2,
          cycleIdx: 0,
          angerTimer: 0,
          flash: 0.4
        };
      }
      const lc = s13.liveComms;
      if (lc.flash > 0) lc.flash = Math.max(0, lc.flash - dt);
      if (lc.angerTimer > 0) lc.angerTimer = Math.max(0, lc.angerTimer - dt);
      if (lc.showTimer > 0) lc.showTimer = Math.max(0, lc.showTimer - dt);
      lc.timer -= dt;
      if (lc.timer <= 0) {
        lc.cycleIdx = (lc.cycleIdx || 0) + 1;
        const nextCh = (lc.channel === 'vip') ? 'xiaowu' : 'vip';
        const is134 = (s13.stageCode === '13-4' || s13.stageCode === '14-1');
        const is133 = (s13.stageCode === '13-3');
        const vipPool = is134 ? (s13.vipTaunts || STAGE133_VIP_LINES) : (is133 ? STAGE133_VIP_LINES : STAGE132_VIP_LINES);
        const xwPool = is134 ? (s13.xiaowuSOS || STAGE133_XIAOWU_LINES) : (is133 ? STAGE133_XIAOWU_LINES : STAGE132_XIAOWU_LINES);
        const pool = (nextCh === 'vip') ? vipPool : xwPool;
        const line = pool[lc.cycleIdx % pool.length];
        pushStage132Comms(s13, nextCh, line, is134 ? 4.2 : 6.2, nextCh === 'vip');
      }
    }

    function openStage132QuizModal(p, s13) {
      if (!p || !s13) return;
      // 若老師後台關閉問答挑戰，直接給予神裝獎勵
      if (typeof teacherSettings !== 'undefined' && teacherSettings && teacherSettings.quizEnabled === false) {
        grantStage132QuizReward(p, s13);
        return;
      }
      if (s13.quizPaused) return;
      const qObj = (typeof drawNextQuestion === 'function')
        ? drawNextQuestion()
        : { q: '圓心角 90° 的扇形，是幾分之幾圓？', a: '1/4 圓', b: '1/2 圓', ans: 0, subject: 'math' };

      s13.quizPaused = true;
      let modal = document.getElementById('stage132QuizModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'stage132QuizModal';
        modal.style.cssText = [
          'position:fixed', 'inset:0', 'z-index:9999',
          'display:flex', 'align-items:center', 'justify-content:center',
          'background:rgba(4, 7, 22, 0.82)', 'backdrop-filter:blur(6px)',
          'padding:16px', 'font-family:"Microsoft JhengHei",sans-serif'
        ].join(';');
        document.body.appendChild(modal);
      }

      const subjTag = qObj.subject === 'math' ? '📐 數學救援補給題' : (qObj.subject === 'chinese' ? '📖 國語救援補給題' : '⚡ 太空救援補給題');
      modal.innerHTML = `
        <div style="width:min(680px,95vw);background:linear-gradient(160deg,#0f172a,#1e1b4b);border:3px solid #facc15;border-radius:22px;padding:22px 24px;box-shadow:0 0 42px rgba(250,204,21,0.35);color:#fff;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <span style="background:rgba(250,204,21,0.2);border:1.5px solid #facc15;color:#fde047;font-weight:900;font-size:14px;padding:4px 12px;border-radius:999px;">${subjTag}</span>
            <span style="color:#7dd3fc;font-size:13.5px;font-weight:800;">🆘 答對獲得：主砲+2級 ＋ 8秒護盾 ＋ 回血+120 ＋ 震盪彈+1！</span>
          </div>
          <div style="background:rgba(15,23,42,0.75);border:1.5px solid rgba(56,189,248,0.45);border-radius:14px;padding:10px 14px;margin-bottom:14px;font-size:13.5px;color:#bae6fd;font-weight:800;">
            😭 小武老師：「冷靜看清楚題目再選喔！拿到超強神裝就能打爆磁暴機甲救我出去！」
          </div>
          <div style="font-size:clamp(20px,3vw,26px);font-weight:900;line-height:1.45;color:#ffffff;margin-bottom:18px;text-align:center;">${qObj.q}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
            <button type="button" id="s132QuizBtnA" style="display:flex;align-items:center;gap:12px;padding:16px 18px;border-radius:16px;border:2.5px solid #38bdf8;background:linear-gradient(180deg,#1e3a8a,#172554);color:#fff;font-size:clamp(17px,2.4vw,22px);font-weight:900;cursor:pointer;text-align:left;">
              <span style="min-width:36px;height:36px;border-radius:10px;background:#38bdf8;color:#0f172a;display:inline-flex;align-items:center;justify-content:center;font-size:19px;font-weight:900;">A</span>
              <span>${qObj.a}</span>
            </button>
            <button type="button" id="s132QuizBtnB" style="display:flex;align-items:center;gap:12px;padding:16px 18px;border-radius:16px;border:2.5px solid #f472b6;background:linear-gradient(180deg,#831843,#500724);color:#fff;font-size:clamp(17px,2.4vw,22px);font-weight:900;cursor:pointer;text-align:left;">
              <span style="min-width:36px;height:36px;border-radius:10px;background:#f472b6;color:#0f172a;display:inline-flex;align-items:center;justify-content:center;font-size:19px;font-weight:900;">B</span>
              <span>${qObj.b}</span>
            </button>
          </div>
          <div id="s132QuizFeedback" style="min-height:28px;margin-top:14px;text-align:center;font-size:16px;font-weight:900;"></div>
        </div>
      `;
      modal.style.display = 'flex';

      let resolved = false;
      const cleanup = () => {
        window.removeEventListener('keydown', onKey, true);
        modal.style.display = 'none';
        s13.quizPaused = false;
        p.invulnTimer = Math.max(p.invulnTimer || 0, 1.5);
      };

      const pick = (idx) => {
        if (resolved) return;
        resolved = true;
        const ok = (idx === qObj.ans);
        const fb = document.getElementById('s132QuizFeedback');
        const btnA = document.getElementById('s132QuizBtnA');
        const btnB = document.getElementById('s132QuizBtnB');
        if (btnA) btnA.disabled = true;
        if (btnB) btnB.disabled = true;

        // 同步紀錄至本局答題統計與錯題本
        if (typeof runQuizStats !== 'undefined' && runQuizStats) {
          runQuizStats.total = (runQuizStats.total || 0) + 1;
          const correctTxt = qObj.ans === 0 ? qObj.a : qObj.b;
          if (ok) {
            runQuizStats.correct = (runQuizStats.correct || 0) + 1;
          } else {
            runQuizStats.wrong = (runQuizStats.wrong || 0) + 1;
            if (Array.isArray(runQuizStats.wrongs)) runQuizStats.wrongs.push({ q: qObj.q, a: correctTxt });
          }
          if (Array.isArray(runQuizStats.history)) {
            runQuizStats.history.push({ q: qObj.q, a: correctTxt, ok, subject: qObj.subject || 'general' });
          }
        }

        if (ok) {
          if (typeof playSfx === 'function') playSfx('powerup');
          if (fb) {
            fb.style.color = '#4ade80';
            fb.textContent = '🎉 答對了！小武老師超開心！立即空投【超強神裝＋8 秒護盾＋回血】！';
          }
          grantStage132QuizReward(p, s13);
          setTimeout(cleanup, 780);
        } else {
          if (typeof playSfx === 'function') playSfx('wrong');
          const rightAns = qObj.ans === 0 ? `A. ${qObj.a}` : `B. ${qObj.b}`;
          if (fb) {
            fb.style.color = '#fb7185';
            fb.textContent = `❌ 答錯了！正確答案是【${rightAns}】，下次看仔細再選喔！`;
          }
          pushStage132Comms(s13, 'vip', '魔鬼教頭：「哈哈哈哈哈！竟然答錯了！小武老師今天別想回家啦！作業加倍！」', 5.8, true);
          setTimeout(cleanup, 1250);
        }
      };

      const onKey = (ev) => {
        if (!s13.quizPaused) return;
        const k = (ev.key || '').toLowerCase();
        if (k === '1' || k === 'a' || k === 'arrowleft') {
          ev.preventDefault(); ev.stopPropagation(); pick(0);
        } else if (k === '2' || k === 'b' || k === 'arrowright') {
          ev.preventDefault(); ev.stopPropagation(); pick(1);
        }
      };
      window.addEventListener('keydown', onKey, true);
      const bA = document.getElementById('s132QuizBtnA');
      const bB = document.getElementById('s132QuizBtnB');
      if (bA) bA.addEventListener('click', () => pick(0));
      if (bB) bB.addEventListener('click', () => pick(1));
    }

    function grantStage132QuizReward(p, s13) {
      if (!p || !s13) return;
      p.raidenMainLv = Math.min(8, (p.raidenMainLv || 1) + 2);
      p.raidenSubLv = Math.min(4, (p.raidenSubLv || 1) + 1);
      p.spaceShieldTimer = Math.max(p.spaceShieldTimer || 0, 8.0);
      p.hp = Math.min(p.maxHp || 300, (p.hp || 0) + 120);
      s13.bombs = Math.min(s13.maxBombs || 2, (s13.bombs || 0) + 1);
      if (typeof addStage13Energy === 'function') addStage13Energy(p, 35);
      if (typeof score !== 'undefined') score += 1200;
      if (typeof updateHud === 'function') updateHud();
      if (typeof addFloatText === 'function') {
        addFloatText(p.x, p.y - 54, `🌟 答題神裝！主砲Lv.${p.raidenMainLv}・護盾8s・+120HP`, '#fde047');
      }
      pushStage132Comms(s13, 'xiaowu', '小武老師：「太神啦！！裝備大幅升級！快用這股力量打爆他們來救老師！」', 4.2, false);
      if (typeof currentStage !== 'undefined' && currentStage === 53) {
        p.swordLv = Math.min(3, (p.swordLv || 1) + 1);
        p.swordCd = 0;
        s13.bulletTimeGauge = 100;
        const swNames = ['', '蒼藍光劍', '烈焰大劍', '黃金斬艦刀'];
        if (typeof addFloatText === 'function') {
          addFloatText(p.x, p.y - 82, `⚔️ 光劍進化【${swNames[p.swordLv]}】＋ ⏳ 子彈時間蓄滿！`, '#38bdf8');
        }
        if (typeof updateHud === 'function') updateHud();
      }
      if (typeof currentStage !== 'undefined' && currentStage === 52 && s13.bossEngaged && s13.finalBoss && !s13.finalBoss.dead && s13.finalBoss.phase === 4) {
        if (typeof spawnStage134RescueSquad === 'function') spawnStage134RescueSquad(s13, p);
      }
    }

    // ========================================================================
    // 📐 13-3 專屬實況台詞庫（VIP 觀戰席挑釁 × 小武老師牢房求救）＋ 主更新迴圈 updateStage13_3(dt)
    // ========================================================================
    const STAGE133_VIP_LINES = [
      '魔鬼教頭：「哈哈哈哈！13-3 幾何能源核心室可是數學地獄，扇形角度都算不出來還想救人？」',
      '俊志主任：「（悠閒喝珍奶）慢慢閃沒關係～反正小武老師已經被綁在牢房幫我們出寒假作業啦！」',
      '魔鬼教頭：「1/4 圓是 90°、1/3 圓是 120°！這都答錯的話，全班回家多寫五頁習作喔！」',
      '俊志主任：「火力這麼弱打得破三顆角度水晶嗎？有種去撞【❓答題神裝箱】拿滿級神裝啊！」',
      '魔鬼教頭：「等一下 180° 半圓雷射掃過來，我看你們連躲都來不及躲！哈哈哈哈！」'
    ];
    const STAGE133_XIAOWU_LINES = [
      '小武老師：「嗚嗚嗚…同學們！快撞發光的【❓ 答題神裝箱】，認真答對就能拿到超強裝備救我！」',
      '小武老師：「別被魔鬼教頭跟俊志主任的風涼話激怒！冷靜算好扇形與圓心角，一題就能連升 2 級主砲！」',
      '小武老師：「看到旋轉扇形環不要慌，順著綠色安全缺口飛過去就不會受傷囉！」',
      '小武老師：「答對題目會立刻展開 8 秒無敵護盾＋回血 120＋補震盪彈，老師在牢房替你們加油！」',
      '小武老師：「只要擊破幾何能源總核，下一關 13-4 終極艦橋就能把老師救出來了！拜託大家！」'
    ];

    function updateStage13_3(dt) {
      if (currentStage !== 51 || !contraState || !contraState.stage13 || !contraState.stage13.active) return false;
      const s13 = contraState.stage13;
      if (typeof syncCh13JumpBtnVisibility === 'function') syncCh13JumpBtnVisibility();
      if (typeof gameState !== 'undefined' && gameState === 'cutin') {
        gameState = 'playing';
        if (typeof cutIn !== 'undefined' && cutIn) cutIn.active = false;
      }
      if (s13.gameOverTriggered) return true;
      if (s13.quizPaused) return true;

      if (typeof updateStage132LiveComms === 'function') updateStage132LiveComms(s13, dt);
      if (s13.bombFlash > 0) s13.bombFlash = Math.max(0, s13.bombFlash - dt);
      if (s13.introTimer > 0) s13.introTimer = Math.max(0, s13.introTimer - dt);

      for (const st of (s13.stars || [])) {
        st.x -= st.spd * dt;
        if (st.x < -6) { st.x = VIEW_W + 6; st.y = Math.random() * VIEW_H; }
      }
      for (let i = s13.explosions.length - 1; i >= 0; i--) {
        const ex = s13.explosions[i];
        ex.life -= dt;
        ex.r = ex.maxR * (1 - Math.max(0, ex.life / Math.max(0.05, ex.maxLife)));
        if (ex.life <= 0) s13.explosions.splice(i, 1);
      }
      for (let i = (s13.sparks || []).length - 1; i >= 0; i--) {
        const sp = s13.sparks[i];
        sp.life -= dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.life <= 0) s13.sparks.splice(i, 1);
      }

      const allPlayers = Array.isArray(players) ? players.filter(Boolean) : [];
      for (const p of allPlayers) {
        if ((p.hp <= 0 || p.dead || p.koPlaying) && !p._space13Exploded) {
          p._space13Exploded = true;
          p.hp = 0; p.dead = true; p.koPlaying = true; p.spaceBeamTimer = 0;
          shakeTime = Math.max(shakeTime, 0.65); flashAlpha = Math.max(flashAlpha, 0.45);
          s13.explosions.push({ x: p.x, y: p.y, r: 18, maxR: 155, life: 0.65, maxLife: 0.65, col: '#facc15' });
          if (typeof playSfx === 'function') playSfx('brick');
          if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, '💥 戰機於幾何能源室墜毀！', '#ef4444');
          if (typeof updateHud === 'function') updateHud();
        }
      }
      const pList = allPlayers.filter(p => !p.dead && !p.koPlaying && p.hp > 0);
      if (allPlayers.length > 0 && pList.length === 0) {
        s13.gameOverTimer = (s13.gameOverTimer || 0) + dt;
        if (s13.gameOverTimer >= 1.15 && !s13.gameOverTriggered) {
          s13.gameOverTriggered = true;
          s13.enemyBullets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof showEndModal === 'function') {
            showEndModal(false, '向日葵星際戰機在 13-3 幾何能源核心室全滅！小秘訣：多撞發光的【❓ 答題神裝箱】升級滿級主砲與 8 秒無敵護盾，就能輕鬆擊破三顆角度水晶！');
          }
        }
        return true;
      }

      const gb = s13.geoBoss;
      const vcs = s13.victoryCs;
      const leadP = pList[0] || null;
      camX = 0;

      if (vcs && vcs.active && !vcs.finished) {
        vcs.t += dt;
        vcs.explodeTick -= dt;
        if (vcs.explodeTick <= 0 && gb) {
          vcs.explodeTick = 0.20;
          s13.explosions.push({ x: gb.x + (Math.random() - 0.5) * 220, y: gb.y + (Math.random() - 0.5) * 220, r: 24, maxR: 160, life: 0.55, maxLife: 0.55, col: Math.random() < 0.5 ? '#facc15' : '#38bdf8' });
          if (typeof playSfx === 'function') playSfx('brick');
        }
        if (vcs.t >= vcs.duration) {
          vcs.finished = true;
          if (typeof showEndModal === 'function') {
            const heroNames = allPlayers.map(p => p.displayName || (p.hero && p.hero.name) || '英雄').join('、');
            showEndModal(true, `🏆 幾何核心制霸！${heroNames} 突破旋轉扇形雷射陣、稜鏡砲塔與三角度水晶護盾，成功擊破【📐 幾何能源總核・圓心角魔方矩陣】！下一站 13-4 終極艦橋，即將救出小武老師！`);
          }
        }
        return true;
      }

      if (!s13.bossEngaged) {
        s13.scrollDist += (s13.scrollSpeed || 188) * dt;
        if (s13.scrollDist >= s13.bossTriggerDist) {
          s13.bossEngaged = true;
          s13.sectorGates = [];
          s13.prismTurrets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'block';
          if (typeof updateBossHud === 'function') updateBossHud();
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('💠 警告！【📐 幾何能源總核・圓心角魔方矩陣】現身！閃避旋轉光刃並答題領神裝！', 3800);
          if (typeof pushStage132Comms === 'function') {
            pushStage132Comms(s13, 'vip', '魔鬼教頭：「哈哈哈哈！幾何能源總核啟動啦！敢不敢靠答題神裝打爆它救小武老師？」', 5.8, true);
          }
        }
      }

      const k13 = window._ch13Keys || {};
      pList.forEach((p, idx) => {
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.spaceShieldTimer > 0) p.spaceShieldTimer = Math.max(0, p.spaceShieldTimer - dt);
        if (p._spaceFireCd > 0) p._spaceFireCd = Math.max(0, p._spaceFireCd - dt);
        if (p._subFireCd > 0) p._subFireCd = Math.max(0, p._subFireCd - dt);
        if (p.grenadeCd > 0) p.grenadeCd = Math.max(0, p.grenadeCd - dt);
        if (p.spaceUltCd > 0) p.spaceUltCd = Math.max(0, p.spaceUltCd - dt);
        if (p._recoilX > 0) p._recoilX = Math.max(0, p._recoilX - dt * 26);

        const isP2 = (idx === 1);
        const pk = (typeof playerKeys !== 'undefined' && playerKeys[p.slot]) ? playerKeys[p.slot] : {};
        const pj = (typeof joyInputs !== 'undefined' && joyInputs[p.slot]) ? joyInputs[p.slot] : {};
        let ix = ((isP2 ? k13.p2Right : (k13.right || pk.right)) ? 1 : 0) - ((isP2 ? k13.p2Left : (k13.left || pk.left)) ? 1 : 0);
        let iy = ((isP2 ? k13.p2Down : (k13.down || pk.down)) ? 1 : 0) - ((isP2 ? k13.p2Up : (k13.up || pk.up)) ? 1 : 0);
        if (pj && pj.active) { ix += (pj.x || 0); iy += (pj.y || 0); }
        const mag = Math.hypot(ix, iy);
        if (mag > 1) { ix /= mag; iy /= mag; }

        const drag133 = ensureStage13TouchDrag();
        let d133x = 0, d133y = 0;
        if (!p.isRemote && idx === 0 && drag133 && (drag133.dx !== 0 || drag133.dy !== 0)) {
          d133x = drag133.dx; d133y = drag133.dy;
          drag133.dx = 0; drag133.dy = 0;
        }
        const spd = 445;
        p.x = Math.max(54, Math.min(VIEW_W - 70, p.x + ix * spd * dt + d133x));
        p.y = Math.max(72, Math.min(VIEW_H - 142, p.y + iy * spd * dt + d133y));

        if (p.spaceBeamTimer > 0) {
          p.spaceBeamTimer = Math.max(0, p.spaceBeamTimer - dt);
          for (const pt of (s13.prismTurrets || [])) {
            if (!pt.dead && pt.x > p.x && Math.abs(pt.y - p.y) < 75) { pt.hp -= 120 * dt; pt.flash = 0.08; }
          }
          if (s13.bossEngaged && gb && !gb.dead && bossRef && !bossRef.dead) {
            for (const cr of (gb.crystals || [])) {
              if (cr.alive && cr.x > p.x && Math.abs(cr.y - p.y) < 72) { cr.hp -= 140 * dt; cr.flash = 0.08; }
            }
            if (Math.abs(gb.y - p.y) < 135) {
              const bDmg = Math.round((gb.shieldActive ? 25 : 135) * dt);
              if (bDmg > 0) damageEnemy(bossRef, Math.max(1, Math.round(bDmg / 20)), `⚡-${bDmg}`, p, false, { rpgDmg: bDmg, source: 'ult' });
            }
          }
        }

        const wantFire = isP2 ? (k13.p2Fire || k13.touchFire2) : (k13.fire || pk.attack || k13.touchFire1 || true);
        if (wantFire && typeof fireStage13Fighter === 'function') fireStage13Fighter(p);
      });

      if (!s13.bossEngaged) {
        s13.spawnSectorCd -= dt;
        if (s13.spawnSectorCd <= 0) {
          s13.spawnSectorCd = 4.6;
          const degChoices = [90, 120, 150];
          const gapDeg = degChoices[Math.floor(Math.random() * degChoices.length)];
          s13.sectorGates.push({
            x: VIEW_W + 130,
            y: 190 + Math.random() * 260,
            r: 96 + Math.random() * 22,
            vx: -138,
            angle: Math.random() * Math.PI * 2,
            rotSpd: (Math.random() < 0.5 ? 1 : -1) * (0.95 + Math.random() * 0.55),
            gapDeg: gapDeg,
            gapRad: (gapDeg * Math.PI) / 180
          });
        }

        s13.spawnPrismCd -= dt;
        if (s13.spawnPrismCd <= 0) {
          s13.spawnPrismCd = 2.45;
          const pol = Math.random() < 0.5 ? 'RED' : 'BLUE';
          s13.prismTurrets.push({
            x: VIEW_W + 55,
            y: 110 + Math.random() * (VIEW_H - 280),
            vx: -122,
            vy: (Math.random() - 0.5) * 45,
            r: 30,
            hp: 18, maxHp: 18,
            polarity: pol,
            shotCd: 1.35,
            flash: 0,
            dead: false
          });
        }

        s13.spawnCarrierCd -= dt;
        if (s13.spawnCarrierCd <= 0) {
          s13.spawnCarrierCd = 6.2;
          const rKind = Math.random() < 0.42 ? 'RED' : (Math.random() < 0.84 ? 'BLUE' : 'BOMB');
          s13.pickups.push({ x: VIEW_W + 30, y: 150 + Math.random() * 340, vx: -135, r: 22, kind: rKind, bob: 0 });
        }
      }

      if (typeof s13.spawnQuizPodCd !== 'number') s13.spawnQuizPodCd = 4.5;
      s13.spawnQuizPodCd -= dt;
      if (s13.spawnQuizPodCd <= 0) {
        const isP3 = !!(s13.bossEngaged && gb && gb.phase === 3);
        s13.spawnQuizPodCd = isP3 ? 9.5 : (s13.bossEngaged ? 12.0 : 10.5);
        const qy = 140 + Math.random() * (VIEW_H - 320);
        s13.pickups.push({ x: VIEW_W + 36, y: qy, vx: -115, r: 26, kind: 'QUIZ', bob: 0 });
        if (typeof pushStage132Comms === 'function') {
          pushStage132Comms(s13, 'xiaowu', '小武老師：「快撞那個發光的【❓ 答題神裝箱】！認真答對拿滿級神裝來救我！」', 5.2, false);
        }
      }

      for (let i = (s13.sectorGates || []).length - 1; i >= 0; i--) {
        const sg = s13.sectorGates[i];
        sg.x += sg.vx * dt;
        sg.angle += sg.rotSpd * dt;
        for (const p of pList) {
          const dx = p.x - sg.x, dy = p.y - sg.y;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dist - sg.r) < 18) {
            let ang = Math.atan2(dy, dx) - sg.angle;
            ang = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            if (ang > sg.gapRad) {
              damageStage132Player(p, 135, `撞擊旋轉扇形光環（安全缺口 ${sg.gapDeg}°）`, s13);
            }
          }
        }
        if (sg.x < -160) s13.sectorGates.splice(i, 1);
      }

      for (let i = (s13.prismTurrets || []).length - 1; i >= 0; i--) {
        const pt = s13.prismTurrets[i];
        if (pt.dead) { s13.prismTurrets.splice(i, 1); continue; }
        if (pt.flash > 0) pt.flash = Math.max(0, pt.flash - dt);
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.y < 95 || pt.y > VIEW_H - 175) pt.vy = -pt.vy;
        pt.shotCd -= dt;
        if (pt.shotCd <= 0 && leadP && pt.x < VIEW_W - 40) {
          pt.shotCd = 1.65;
          const ang = Math.atan2(leadP.y - pt.y, leadP.x - pt.x);
          for (const off of [-0.22, 0, 0.22]) {
            s13.enemyBullets.push({
              x: pt.x - 14, y: pt.y,
              vx: Math.cos(ang + off) * 310,
              vy: Math.sin(ang + off) * 310,
              r: 9, life: 4.5, dmg: 120,
              unclearable: false,
              color: pt.polarity === 'RED' ? '#fb7185' : '#38bdf8'
            });
          }
        }
        for (const p of pList) {
          if (Math.hypot(p.x - pt.x, p.y - pt.y) < pt.r + 22) damageStage132Player(p, 130, '撞擊幾何稜鏡砲塔', s13);
        }
        if (pt.x < -70) s13.prismTurrets.splice(i, 1);
      }

      for (let i = (s13.pickups || []).length - 1; i >= 0; i--) {
        const pk = s13.pickups[i];
        pk.x += (pk.vx || -130) * dt;
        pk.bob = (pk.bob || 0) + dt * 5;
        let picked = false;
        for (const p of pList) {
          if (Math.hypot(p.x - pk.x, p.y - pk.y) < pk.r + 30) {
            picked = true;
            if (typeof playSfx === 'function') playSfx('powerup');
            if (pk.kind === 'RED' || pk.kind === 'BLUE') {
              if (p.raidenMain === pk.kind) p.raidenMainLv = Math.min(8, (p.raidenMainLv || 1) + 1);
              else p.raidenMain = pk.kind;
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 44, pk.kind === 'RED' ? `🔴 紅砲 Lv.${p.raidenMainLv}` : `🔵 藍砲 Lv.${p.raidenMainLv}`, pk.kind === 'RED' ? '#fb923c' : '#38bdf8');
            } else if (pk.kind === 'BOMB') {
              s13.bombs = Math.min(s13.maxBombs || 3, (s13.bombs || 0) + 1);
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 44, `🌟 震盪彈 +1（上限 ${s13.maxBombs || 3}）`, '#fde047');
            } else if (pk.kind === 'QUIZ') {
              if (typeof openStage132QuizModal === 'function') openStage132QuizModal(p, s13);
            }
            break;
          }
        }
        if (picked || pk.x < -60) s13.pickups.splice(i, 1);
      }

      for (let i = (s13.playerBullets || []).length - 1; i >= 0; i--) {
        const b = s13.playerBullets[i];
        b.life -= dt;
        if (b.ax) b.vx += b.ax * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.life <= 0 || b.x > VIEW_W + 60 || b.x < -60 || b.y < -60 || b.y > VIEW_H + 60) {
          s13.playerBullets.splice(i, 1); continue;
        }
        const bColor = (b.owner && b.owner.raidenMain) ? b.owner.raidenMain : 'RED';
        let hit = false;

        for (const pt of (s13.prismTurrets || [])) {
          if (pt.dead) continue;
          if (Math.hypot(b.x - pt.x, b.y - pt.y) < pt.r + b.r) {
            const samePol = (bColor === pt.polarity);
            pt.hp -= (b.dmgMult || 1) * (samePol ? 0.5 : 3.2);
            pt.flash = 0.1;
            spawnStage13HitSpark(s13, b.x, b.y, samePol ? '#94a3b8' : '#fde047');
            if (pt.hp <= 0) {
              pt.dead = true; score += 650;
              addStage13Energy(b.owner, 6);
              s13.explosions.push({ x: pt.x, y: pt.y, r: 16, maxR: 88, life: 0.36, maxLife: 0.36, col: '#facc15' });
              if (Math.random() < 0.45) s13.pickups.push({ x: pt.x, y: pt.y, vx: -115, r: 22, kind: pt.polarity === 'RED' ? 'BLUE' : 'RED', bob: 0 });
            }
            if (!b.pierce) { hit = true; break; }
          }
        }
        if (hit) { s13.playerBullets.splice(i, 1); continue; }

        if (s13.bossEngaged && gb && !gb.dead && gb.phase === 2 && gb.shieldActive) {
          for (const cr of (gb.crystals || [])) {
            if (!cr.alive) continue;
            if (Math.hypot(b.x - cr.x, b.y - cr.y) < 34 + b.r) {
              const samePol = (bColor === cr.pol);
              cr.hp -= (b.dmgMult || 1) * (samePol ? 10 : 54);
              cr.flash = 0.12;
              spawnStage13HitSpark(s13, b.x, b.y, samePol ? '#94a3b8' : '#fde047');
              if (cr.hp <= 0) {
                cr.alive = false;
                s13.explosions.push({ x: cr.x, y: cr.y, r: 20, maxR: 115, life: 0.45, maxLife: 0.45, col: '#fde047' });
                if (typeof playSfx === 'function') playSfx('brick');
                if (gb.crystals.every(c => !c.alive)) {
                  gb.shieldActive = false;
                  gb.shieldBreakTimer = 8.0;
                  if (typeof showToast === 'function') showToast('💥 三角度水晶全毀！幾何護盾碎裂 8 秒，全火力集火總核！', 3400);
                  if (typeof pushStage132Comms === 'function') {
                    pushStage132Comms(s13, 'xiaowu', '小武老師：「太帥啦！！三顆角度水晶全爆了！趁現在 8 秒破防全力開火！」', 5.0, false);
                  }
                }
              }
              if (!b.pierce) { hit = true; break; }
            }
          }
          if (hit) { s13.playerBullets.splice(i, 1); continue; }
        }

        if (s13.bossEngaged && gb && !gb.dead && bossRef && !bossRef.dead) {
          if (Math.abs(b.x - gb.x) < 118 + b.r && Math.abs(b.y - gb.y) < 118 + b.r) {
            const st = (typeof getPlayerCombatStats === 'function' && b.owner) ? getPlayerCombatStats(b.owner) : { atk: 42, crit: 16 };
            const mult = gb.shieldActive ? 0.20 : 1.0;
            const dmg = Math.max(8, Math.round(st.atk * (b.dmgMult || 1) * 1.18 * mult));
            gb.flash = 0.08;
            addStage13Energy(b.owner, 1.4);
            spawnStage13HitSpark(s13, b.x, b.y, gb.shieldActive ? '#94a3b8' : '#facc15');
            damageEnemy(bossRef, Math.max(1, Math.round(dmg / 26)), gb.shieldActive ? `🛡️ -${dmg}` : `-${dmg}`, b.owner || pList[0], false, { rpgDmg: dmg, isCrit: false, source: 'contra' });
            if (!b.pierce) { s13.playerBullets.splice(i, 1); continue; }
          }
        }
      }

      if (s13.bossEngaged && gb && !gb.dead && bossRef) {
        if (gb.flash > 0) gb.flash = Math.max(0, gb.flash - dt);
        gb.hoverT += dt * 1.65;
        gb.bladeAngle += dt * (gb.phase === 3 ? 2.1 : 1.35);
        if (gb.x > VIEW_W - 225) gb.x -= 210 * dt;
        gb.y = VIEW_H * 0.46 + Math.sin(gb.hoverT) * (gb.phase === 1 ? 65 : 85);
        bossRef.x = gb.x; bossRef.y = gb.y;

        const hpRatio = Math.max(0, (bossRef.rpgHp || bossRef.hp) / Math.max(1, bossRef.rpgMaxHp || bossRef.maxHp));
        if (gb.phase === 1 && hpRatio <= 0.66) {
          gb.phase = 2;
          gb.shieldActive = true;
          gb.crystals.forEach(c => { c.alive = true; c.hp = c.maxHp; c.flash = 0; });
          if (typeof showToast === 'function') showToast('💠 Phase 2【三角度水晶護盾】啟動！擊破 90°/120°/150° 水晶破防！', 3800);
          if (typeof pushStage132Comms === 'function') {
            pushStage132Comms(s13, 'vip', '俊志主任：「（喝珍奶）喔～90°、120°、150° 三角度水晶護盾展開囉！打不破就準備留下來寫作業吧！」', 5.6, true);
          }
        } else if (gb.phase === 2 && hpRatio <= 0.33) {
          gb.phase = 3;
          gb.shieldActive = false;
          gb.crystals.forEach(c => { c.alive = false; });
          gb.sweepCd = 1.6;
          if (typeof showToast === 'function') showToast('🔥 Phase 3【180° 半圓超載掃蕩】啟動！看到紅區預警立刻飛往安全半圓！', 4000);
          if (typeof pushStage132Comms === 'function') {
            pushStage132Comms(s13, 'vip', '魔鬼教頭：「竟然打進最終階段！開啟 180° 半圓掃蕩光束，把向日葵戰機全部烤焦！」', 5.6, true);
          }
        }

        if (gb.phase <= 2) {
          for (const p of pList) {
            const dx = p.x - gb.x, dy = p.y - gb.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 165 && dist > 30) {
              for (let k = 0; k < 4; k++) {
                const a = gb.bladeAngle + k * (Math.PI * 0.5);
                const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a)));
                if (diff < 0.14) damageStage132Player(p, 130, '遭幾何旋轉光刃斬傷', s13);
              }
            }
          }
        }

        if (gb.phase === 2) {
          if (gb.shieldActive) {
            for (const cr of gb.crystals) {
              if (cr.flash > 0) cr.flash = Math.max(0, cr.flash - dt);
              cr.angle += dt * 1.1;
              cr.x = gb.x + Math.cos(cr.angle) * 165;
              cr.y = gb.y + Math.sin(cr.angle) * 150;
            }
          } else {
            gb.shieldBreakTimer -= dt;
            if (gb.shieldBreakTimer <= 0) {
              gb.shieldActive = true;
              gb.crystals.forEach(c => { c.alive = true; c.hp = c.maxHp; });
              if (typeof showToast === 'function') showToast('💠 三角度水晶再生！再次擊破破盾！', 2600);
            }
          }
        }

        if (gb.phase === 3) {
          if (gb.sweepWarn > 0) {
            gb.sweepWarn -= dt;
            if (gb.sweepWarn <= 0) {
              gb.sweepFire = 1.1;
              shakeTime = Math.max(shakeTime, 0.4);
              if (typeof playSfx === 'function') playSfx('ult');
            }
          } else if (gb.sweepFire > 0) {
            gb.sweepFire -= dt;
            for (const p of pList) {
              const inDanger = (gb.sweepHalf === 'TOP') ? (p.y < VIEW_H * 0.46) : (p.y >= VIEW_H * 0.46);
              if (inDanger) damageStage132Player(p, 155, '遭 180° 半圓超載光束掃中', s13);
            }
          } else {
            gb.sweepCd -= dt;
            if (gb.sweepCd <= 0) {
              gb.sweepCd = 3.8;
              gb.sweepWarn = 1.6;
              gb.sweepHalf = (gb.sweepHalf === 'TOP') ? 'BOTTOM' : 'TOP';
              if (typeof playSfx === 'function') playSfx('bossWarn');
            }
          }
        }

        gb.shotCd -= dt;
        if (gb.shotCd <= 0 && leadP) {
          gb.shotCd = gb.phase === 3 ? 0.85 : (gb.phase === 2 ? 1.15 : 1.35);
          const baseA = Math.atan2(leadP.y - gb.y, leadP.x - gb.x);
          const count = gb.phase === 3 ? 7 : 5;
          for (let k = 0; k < count; k++) {
            const ang = baseA + (k - (count - 1) * 0.5) * 0.22;
            const isPurp = (gb.phase === 3 && k % 3 === 0);
            s13.enemyBullets.push({
              x: gb.x - 40, y: gb.y,
              vx: Math.cos(ang) * (isPurp ? 280 : 335),
              vy: Math.sin(ang) * (isPurp ? 280 : 335),
              r: isPurp ? 13 : 9, life: 4.8, dmg: isPurp ? 150 : 125,
              unclearable: isPurp,
              color: isPurp ? '#c084fc' : (k % 2 === 0 ? '#facc15' : '#38bdf8')
            });
          }
        }

        if (bossRef.dead || (bossRef.rpgHp !== undefined ? bossRef.rpgHp <= 0 : bossRef.hp <= 0)) {
          gb.dead = true;
          bossRef.dead = true;
          s13.enemyBullets = [];
          s13.victoryCs.active = true;
          s13.victoryCs.t = 0;
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof playSuccessMusic === 'function') playSuccessMusic();
          if (typeof pushStage132Comms === 'function') {
            pushStage132Comms(s13, 'xiaowu', '小武老師：「耶！！幾何能源總核被轟爆啦！魔鬼教頭他們往 13-4 終極艦橋逃跑了，快追上去救我！」', 6.0, false);
          }
        }
      }

      for (let i = (s13.enemyBullets || []).length - 1; i >= 0; i--) {
        const eb = s13.enemyBullets[i];
        eb.life -= dt;
        eb.x += eb.vx * dt; eb.y += eb.vy * dt;
        if (eb.life <= 0 || eb.x < -50 || eb.x > VIEW_W + 50 || eb.y < -50 || eb.y > VIEW_H + 50) {
          s13.enemyBullets.splice(i, 1); continue;
        }
        let consumed = false;
        for (const p of pList) {
          if (Math.hypot(p.x - eb.x, p.y - eb.y) < eb.r + 16) {
            consumed = true;
            damageStage132Player(p, eb.dmg || 125, eb.unclearable ? '命中不可消紫彈' : '命中幾何能量彈', s13);
            break;
          }
        }
        if (consumed) s13.enemyBullets.splice(i, 1);
      }

      if (typeof updateBossHud === 'function' && s13.bossEngaged) updateBossHud();
      if (typeof updateHud === 'function') updateHud();
      return true;
    }

    // 🌻 13-4 P4 狂暴期「向日葵救援編隊」呼叫器（3 位向日葵英雄戰機 V 字編隊衝場齊射！）
    function spawnStage134RescueSquad(s13, actor) {
      if (!s13) return;
      if (!Array.isArray(s13.rescueSquad)) s13.rescueSquad = [];
      const allH = (typeof HEROES !== 'undefined' && Array.isArray(HEROES)) ? HEROES : [];
      const usedKey = actor && actor.hero ? actor.hero.key : '';
      const pool = allH.filter(h => h && h.key !== usedKey);
      const picks = [];
      for (let i = 0; i < 3; i++) {
        picks.push(pool.length ? pool[(Math.floor(Math.random() * pool.length) + i * 3) % pool.length] : { key: 'hero1', name: '向日葵隊友', icon: '🌻', color: '#fde047' });
      }
      const ys = [VIEW_H * 0.24, VIEW_H * 0.48, VIEW_H * 0.72];
      const tx = [210, 265, 210];
      picks.forEach((h, i) => {
        s13.rescueSquad.push({
          hero: h,
          x: -90 - i * 40,
          y: ys[i],
          targetX: tx[i],
          baseY: ys[i],
          life: 5.5,
          maxLife: 5.5,
          fireCd: 0.2 + i * 0.1,
          bob: i * 1.4
        });
      });
      if (typeof playSfx === 'function') playSfx('ult');
      if (typeof showToast === 'function') {
        showToast('🌻✈️ 向日葵救援編隊出擊！3 位英雄戰機衝場齊射支援轟爆大魔王！', 3800);
      }
      if (typeof pushStage132Comms === 'function') {
        pushStage132Comms(s13, 'xiaowu', '🌻 救援編隊：「大家撐住！我們來幫你一起轟爆雙魔母艦救小武老師啦！」', 4.0, false);
      }
    }

    // 🚀 第 52 關（13-4）：零作業要塞・終極艦橋（最高難度地獄級突圍＋四階段最終大魔王＋部位破壞＋P4向日葵救援編隊＋過關4幕動畫！）
    function updateStage13_4(dt) {
      if (currentStage !== 52 || !contraState || !contraState.stage13 || !contraState.stage13.active) return false;
      const s13 = contraState.stage13;
      const fb = s13.finalBoss;
      if (s13.quizPaused) return true;
      if (typeof updateStage132LiveComms === 'function' && !(s13.victoryCs && s13.victoryCs.active)) {
        updateStage132LiveComms(s13, dt);
      }

      if (s13.bombFlash > 0) s13.bombFlash = Math.max(0, s13.bombFlash - dt);
      if (s13.comboTimer > 0) {
        s13.comboTimer = Math.max(0, s13.comboTimer - dt);
        if (s13.comboTimer === 0) s13.combo = 0;
      }

      for (const st of (s13.stars || [])) {
        st.x -= st.spd * dt * (s13.bossEngaged && fb && fb.phase === 4 ? 2.4 : 1.35);
        if (st.x < -8) { st.x = VIEW_W + 8; st.y = Math.random() * VIEW_H; }
      }
      for (let i = (s13.explosions || []).length - 1; i >= 0; i--) {
        const ex = s13.explosions[i];
        ex.life -= dt;
        const prog = 1 - Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ex.r = ex.maxR * prog;
        if (ex.life <= 0) s13.explosions.splice(i, 1);
      }
      for (let i = (s13.sparks || []).length - 1; i >= 0; i--) {
        const sp = s13.sparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.life <= 0) s13.sparks.splice(i, 1);
      }

      const allPlayers = Array.isArray(players) ? players.filter(Boolean) : [];
      for (const p of allPlayers) {
        if ((p.hp <= 0 || p.dead || p.koPlaying) && !p._space13Exploded) {
          p._space13Exploded = true;
          p.hp = 0; p.dead = true; p.koPlaying = true; p.spaceBeamTimer = 0;
          shakeTime = Math.max(shakeTime, 0.7); flashAlpha = Math.max(flashAlpha, 0.48);
          s13.explosions.push({ x: p.x, y: p.y, r: 18, maxR: 165, life: 0.65, maxLife: 0.65, col: '#ef4444' });
          if (typeof playSfx === 'function') playSfx('brick');
          if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, '💥 戰機墜毀！', '#ef4444');
          if (typeof updateHud === 'function') updateHud();
        }
      }

      const pList = allPlayers.filter(p => !p.dead && !p.koPlaying && p.hp > 0);
      if (allPlayers.length > 0 && pList.length === 0) {
        s13.gameOverTimer = (s13.gameOverTimer || 0) + dt;
        if (s13.gameOverTimer >= 1.15 && !s13.gameOverTriggered) {
          s13.gameOverTriggered = true;
          s13.enemyBullets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof showEndModal === 'function') {
            showEndModal(false, '向日葵戰機在【🚀 13-4 零作業要塞・終極艦橋】遭到擊墜！先打爆上下雙巨砲觸發 1.5 倍弱點傷害，搭配【❓答題神裝箱】與🌟震盪彈再戰！');
          }
        }
        return true;
      }

      // 🎬 過關後 4 幕震撼續集動畫（16 秒）：獲救發寒假作業 → 雙魔王奇襲開時空裂縫 → 哭哭被架走 → 第 14 章未完待續！
      const vcs = s13.victoryCs;
      if (vcs && vcs.active && !vcs.finished) {
        vcs.t += dt;
        const t = vcs.t;
        for (const p of pList) {
          p.invulnTimer = Math.max(p.invulnTimer || 0, 1.0);
          p.spaceBeamTimer = 0;
        }
        if (t < 4.0) {
          vcs.explodeTick -= dt;
          if (vcs.explodeTick <= 0 && t < 3.0) {
            vcs.explodeTick = 0.22;
            const ex = fb.x + (Math.random() - 0.5) * 230;
            const ey = fb.y + (Math.random() - 0.5) * 230;
            if (typeof playSfx === 'function') playSfx('brick');
            shakeTime = Math.max(shakeTime, 0.22);
            s13.explosions.push({ x: ex, y: ey, r: 16, maxR: 135, life: 0.42, maxLife: 0.42, col: Math.random() < 0.5 ? '#ef4444' : '#fde047' });
          }
          vcs.ayuX += (VIEW_W * 0.56 - vcs.ayuX) * Math.min(1, dt * 2.2);
          vcs.ayuY = VIEW_H * 0.46 + Math.sin(t * 6) * 10;
          for (let i = 0; i < pList.length; i++) {
            const p = pList[i];
            p.x += (220 - i * 45 - p.x) * Math.min(1, dt * 3.0);
            p.y += (VIEW_H * 0.48 + i * 56 - p.y) * Math.min(1, dt * 3.0);
          }
        } else if (t < 8.0) {
          if (!vcs.act2Triggered) {
            vcs.act2Triggered = true;
            shakeTime = Math.max(shakeTime, 0.65);
            flashAlpha = Math.max(flashAlpha, 0.52);
            if (typeof playSfx === 'function') playSfx('bossWarn');
            if (typeof stopSuccessMusic === 'function') stopSuccessMusic();
            if (typeof window.playW94HelpBgm === 'function') window.playW94HelpBgm();
          }
          vcs.m1X += ((vcs.ayuX - 96) - vcs.m1X) * Math.min(1, dt * 3.2);
          vcs.m2X += ((vcs.ayuX + 96) - vcs.m2X) * Math.min(1, dt * 3.2);
          vcs.ayuY = VIEW_H * 0.46 - Math.abs(Math.sin(t * 14)) * 12;
        } else if (t < 12.5) {
          if (!vcs.act3Triggered) {
            vcs.act3Triggered = true;
            shakeTime = Math.max(shakeTime, 0.48);
            flashAlpha = Math.max(flashAlpha, 0.45);
            if (typeof playSfx === 'function') playSfx('fireball');
          }
          const k = Math.min(1, dt * 1.45);
          vcs.m1X += (vcs.vortexX - vcs.m1X) * k;
          vcs.ayuX += (vcs.vortexX - vcs.ayuX) * k;
          vcs.m2X += (vcs.vortexX - vcs.m2X) * k;
          vcs.ayuY += (vcs.vortexY - vcs.ayuY) * k;
          for (const p of pList) {
            p.x += 230 * dt;
            p.y += (vcs.vortexY - p.y) * Math.min(1, dt * 2.5);
          }
        } else {
          if (!vcs.act4Triggered) {
            vcs.act4Triggered = true;
            if (typeof playSfx === 'function') playSfx('ult');
            flashAlpha = Math.max(flashAlpha, 0.62);
            shakeTime = Math.max(shakeTime, 0.35);
          }
        }

        if (t >= vcs.duration) {
          vcs.finished = true;
          vcs.active = false;
          contraState.wallCleared = true;
          if (typeof window.stopW94HelpBgm === 'function') window.stopW94HelpBgm();
          const heroNames = players.map(p => p.hero.name).join(' 與 ');
          if (typeof showEndModal === 'function') {
            showEndModal(true, heroNames + ' 突破最高難度【🚀 13-4 零作業要塞・終極艦橋】，破壞雙巨砲並轟爆四階段終極大魔王【☠️ 零作業終極星際毀滅母艦】！沒想到剛獲救、正要發放「📚 寒假作業大禮包」的小武老師，又被思進教頭與俊志主任開啟時空裂縫抓進未知世界！為了拿到寒假作業，向日葵英雄全速追擊——【🔥 第十四章・全新異世界大冒險】未完待續！');
          }
        }
        return true;
      }

      if (s13.introTimer > 0) s13.introTimer = Math.max(0, s13.introTimer - dt);
      const leadP = pList[0] || null;
      camX = 0;

      // 1. 玩家戰機操控（鍵盤＋虛擬搖桿＋觸控直接拖曳＋自動連射＋黑洞引力拉扯！）
      const k13 = window._ch13Keys || {};
      const drag134 = ensureStage13TouchDrag();

      const activeWells = (s13.gravWells || []).slice();
      if (s13.bossEngaged && fb) {
        if (fb.blackHole1 && fb.blackHole1.active) activeWells.push(fb.blackHole1);
        if (fb.blackHole2 && fb.blackHole2.active) activeWells.push(fb.blackHole2);
      }

      pList.forEach((p, idx) => {
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.spaceShieldTimer > 0) p.spaceShieldTimer = Math.max(0, p.spaceShieldTimer - dt);
        if (p._spaceFireCd > 0) p._spaceFireCd = Math.max(0, p._spaceFireCd - dt);
        if (p._subFireCd > 0) p._subFireCd = Math.max(0, p._subFireCd - dt);
        if (p.grenadeCd > 0) p.grenadeCd = Math.max(0, p.grenadeCd - dt);
        if (p.spaceUltCd > 0) p.spaceUltCd = Math.max(0, p.spaceUltCd - dt);
        if (p._recoilX > 0) p._recoilX = Math.max(0, p._recoilX - dt * 26);

        const isP2 = (idx === 1);
        const pk = (typeof playerKeys !== 'undefined' && playerKeys[p.slot]) ? playerKeys[p.slot] : {};
        const pj = (typeof joyInputs !== 'undefined' && joyInputs[p.slot]) ? joyInputs[p.slot] : {};
        let ix = ((isP2 ? k13.p2Right : (k13.right || pk.right)) ? 1 : 0) - ((isP2 ? k13.p2Left : (k13.left || pk.left)) ? 1 : 0);
        let iy = ((isP2 ? k13.p2Down : (k13.down || pk.down)) ? 1 : 0) - ((isP2 ? k13.p2Up : (k13.up || pk.up)) ? 1 : 0);
        if (pj && pj.active) { ix += (pj.x || 0); iy += (pj.y || 0); }
        const mag = Math.hypot(ix, iy);
        if (mag > 1) { ix /= mag; iy /= mag; }

        let d134x = 0, d134y = 0;
        if (!p.isRemote && idx === 0 && drag134 && (drag134.dx !== 0 || drag134.dy !== 0)) {
          d134x = drag134.dx; d134y = drag134.dy;
          drag134.dx = 0; drag134.dy = 0;
        }

        const spd = 465;
        let vx = ix * spd;
        let vy = iy * spd;

        for (const gw of activeWells) {
          const dx = gw.x - p.x, dy = gw.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 10 && dist < 330) {
            const pull = (gw.pull || 220) * (1 - dist / 350);
            vx += (dx / dist) * pull;
            vy += (dy / dist) * pull;
          }
          if (dist < (gw.r || 38) + 16) {
            damageStage132Player(p, 155, '被終極艦橋黑洞核心吞噬', s13);
            p.x -= (dx / Math.max(1, dist)) * 62;
            p.y -= (dy / Math.max(1, dist)) * 62;
          }
        }

        p.x = Math.max(54, Math.min(VIEW_W - 76, p.x + vx * dt + d134x));
        p.y = Math.max(66, Math.min(VIEW_H - 88, p.y + vy * dt + d134y));
        p.vx = vx; p.vy = vy;

        // 大招毀滅光束（可同時轟擊發電機、雙巨砲部位與母艦核心！）
        if ((p.spaceBeamTimer || 0) > 0) {
          p.spaceBeamTimer = Math.max(0, p.spaceBeamTimer - dt);
          for (const pu of (s13.polarityUnits || [])) {
            if (!pu.dead && pu.x > p.x && Math.abs(pu.y - p.y) < 74) { pu.hp -= 140 * dt; pu.flash = 0.08; }
          }
          for (const pt of (s13.prismTurrets || [])) {
            if (!pt.dead && pt.x > p.x && Math.abs(pt.y - p.y) < 74) { pt.hp -= 140 * dt; pt.flash = 0.08; }
          }
          if (s13.bossEngaged && fb && !fb.dead && bossRef && !bossRef.dead) {
            if (fb.shieldActive) {
              for (const g of [fb.genRed, fb.genBlue]) {
                if (g.alive && g.x > p.x && Math.abs(g.y - p.y) < 72) { g.hp -= 165 * dt; g.flash = 0.08; }
              }
            }
            for (const cn of [fb.cannonTop, fb.cannonBot]) {
              if (cn && cn.alive && cn.x > p.x && Math.abs(cn.y - p.y) < 62) { cn.hp -= 175 * dt; cn.flash = 0.08; }
            }
            if (Math.abs(fb.y - p.y) < 145) {
              const ovMult = fb.coreOverload ? 1.5 : 1.0;
              const bDmg = Math.round((fb.shieldActive ? 22 : 155 * ovMult) * dt);
              if (bDmg > 0 && typeof damageEnemy === 'function') {
                damageEnemy(bossRef, Math.max(1, Math.round(bDmg / 20)), `⚡-${bDmg}`, p, false, { rpgDmg: bDmg, source: 'ult' });
              }
            }
          }
        }

        const wantFire = isP2 ? (k13.p2Fire || k13.touchFire2 || pk.attack) : (k13.fire || pk.attack || k13.touchFire1 || !p.isRemote);
        if (wantFire && typeof fireStage13Fighter === 'function') fireStage13Fighter(p);
      });

      // 1.5 🌻 更新 P4 向日葵救援編隊（V 字編隊進場 → 連發黃金雷射助陣 → 全速退場！）
      for (let i = (s13.rescueSquad || []).length - 1; i >= 0; i--) {
        const ally = s13.rescueSquad[i];
        ally.life -= dt;
        ally.bob = (ally.bob || 0) + dt * 6;
        if (ally.life > 1.0) {
          ally.x += (ally.targetX - ally.x) * Math.min(1, dt * 4.5);
          ally.y = ally.baseY + Math.sin(ally.bob) * 14;
          ally.fireCd -= dt;
          if (ally.fireCd <= 0 && s13.bossEngaged && fb && !fb.dead) {
            ally.fireCd = 0.16;
            const ang = Math.atan2(fb.y - ally.y, fb.x - ally.x);
            s13.playerBullets.push({
              x: ally.x + 36, y: ally.y,
              vx: Math.cos(ang) * 920, vy: Math.sin(ang) * 920,
              r: 11, life: 1.5, dmgMult: 1.45, pierce: false,
              color: '#fde047', owner: leadP, isRescueShot: true
            });
          }
        } else {
          ally.x += 780 * dt;
        }
        if (ally.life <= 0 || ally.x > VIEW_W + 140) s13.rescueSquad.splice(i, 1);
      }

      // 2. 前半段最高難度複合突圍機關生成
      if (!s13.bossEngaged) {
        s13.scrollDist += s13.scrollSpeed * dt;

        s13.spawnWellCd -= dt;
        if (s13.spawnWellCd <= 0) {
          s13.spawnWellCd = 4.5 + Math.random() * 1.4;
          s13.gravWells.push({
            x: VIEW_W + 80,
            y: 145 + Math.random() * (VIEW_H - 290),
            r: 36 + Math.random() * 10,
            pull: 235,
            spin: 0
          });
        }

        s13.spawnPolarityCd -= dt;
        if (s13.spawnPolarityCd <= 0) {
          s13.spawnPolarityCd = 2.35;
          const isRed = Math.random() < 0.5;
          s13.polarityUnits.push({
            x: VIEW_W + 70,
            y: 115 + Math.random() * (VIEW_H - 250),
            vx: -(135 + Math.random() * 45),
            r: 32, hp: 58, maxHp: 58,
            polarity: isRed ? 'RED' : 'BLUE',
            fireCd: 1.05, flash: 0, dead: false
          });
        }

        s13.spawnPrismCd -= dt;
        if (s13.spawnPrismCd <= 0) {
          s13.spawnPrismCd = 2.85;
          s13.prismTurrets.push({
            x: VIEW_W + 70,
            y: 120 + Math.random() * (VIEW_H - 260),
            vx: -(125 + Math.random() * 45),
            r: 30, hp: 62, maxHp: 62,
            fireCd: 1.15, flash: 0, dead: false
          });
        }

        s13.spawnLaserCd -= dt;
        if (s13.spawnLaserCd <= 0) {
          s13.spawnLaserCd = 3.5;
          const y1 = 120 + Math.random() * 180;
          const y2 = 360 + Math.random() * 180;
          s13.wallLasers.push({ y: y1, warn: 1.35, fire: 0.72, active: false });
          s13.wallLasers.push({ y: y2, warn: 1.55, fire: 0.72, active: false });
          if (typeof playSfx === 'function') playSfx('bossWarn');
        }

        if (s13.scrollDist >= s13.bossTriggerDist) {
          s13.bossEngaged = true;
          bossArenaLocked = true;
          s13.wallLasers = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'flex';
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') {
            showToast('☠️ 最終大魔王【零作業終極星際毀滅母艦】降臨！先打爆上下雙巨砲可觸發 1.5 倍弱點傷害！', 4800);
          }
          if (typeof pushStage132Comms === 'function') {
            pushStage132Comms(s13, 'vip', '思進教頭＆俊志主任：「零作業終極母艦全出力啟動！休想打爆我們的雙巨砲！」', 4.2, true);
          }
        }
      }

      // 黃金答題神裝空投箱（P4 時更快空投，讓學生答題召喚向日葵救援編隊！）
      s13.spawnQuizPodCd -= dt;
      if (s13.spawnQuizPodCd <= 0) {
        const isP4 = !!(s13.bossEngaged && fb && fb.phase === 4);
        s13.spawnQuizPodCd = isP4 ? 6.2 : (s13.bossEngaged ? 8.2 : 6.0);
        const alreadyQuiz = (s13.pickups || []).some(pk => pk.kind === 'QUIZ');
        if (!alreadyQuiz) {
          s13.pickups.push({
            x: VIEW_W + 46,
            y: 145 + Math.random() * (VIEW_H - 290),
            vx: -96, r: 28, kind: 'QUIZ', bob: 0
          });
        }
      }

      // 更新黑洞引力井
      for (let i = (s13.gravWells || []).length - 1; i >= 0; i--) {
        const gw = s13.gravWells[i];
        gw.x -= s13.scrollSpeed * 0.85 * dt;
        gw.spin = (gw.spin || 0) + dt * 4.5;
        if (gw.x < -120) s13.gravWells.splice(i, 1);
      }

      // 更新牆壁交叉雷射
      for (let i = (s13.wallLasers || []).length - 1; i >= 0; i--) {
        const wl = s13.wallLasers[i];
        if (!wl.active) {
          wl.warn -= dt;
          if (wl.warn <= 0) {
            wl.active = true;
            shakeTime = Math.max(shakeTime, 0.2);
            if (typeof playSfx === 'function') playSfx('ult');
          }
        } else {
          wl.fire -= dt;
          for (const p of pList) {
            if (Math.abs(p.y - wl.y) < 26) damageStage132Player(p, 155, '遭終極艦橋交叉雷射命中', s13);
          }
          if (wl.fire <= 0) s13.wallLasers.splice(i, 1);
        }
      }

      // 更新紅藍極性砲塔
      for (let i = (s13.polarityUnits || []).length - 1; i >= 0; i--) {
        const pu = s13.polarityUnits[i];
        if (pu.flash > 0) pu.flash = Math.max(0, pu.flash - dt);
        pu.x += pu.vx * dt;
        pu.fireCd -= dt;
        if (pu.fireCd <= 0 && leadP && pu.x < VIEW_W - 20) {
          pu.fireCd = 1.45;
          const ang = Math.atan2(leadP.y - pu.y, leadP.x - pu.x);
          for (const off of [-0.16, 0, 0.16]) {
            s13.enemyBullets.push({
              x: pu.x - 16, y: pu.y,
              vx: Math.cos(ang + off) * 330, vy: Math.sin(ang + off) * 330,
              r: 10, life: 4.5, dmg: 130,
              color: pu.polarity === 'RED' ? '#ef4444' : '#38bdf8'
            });
          }
        }
        if (pu.hp <= 0 && !pu.dead) {
          pu.dead = true;
          if (typeof score !== 'undefined') score += 650;
          s13.explosions.push({ x: pu.x, y: pu.y, r: 14, maxR: 72, life: 0.34, maxLife: 0.34, col: pu.polarity === 'RED' ? '#ef4444' : '#38bdf8' });
          if (typeof playSfx === 'function') playSfx('brick');
          if (Math.random() < 0.45) {
            s13.pickups.push({ x: pu.x, y: pu.y, vx: -78, r: 22, kind: pu.polarity === 'RED' ? 'BLUE' : 'RED', bob: 0 });
          }
        }
        if (pu.dead || pu.x < -90) s13.polarityUnits.splice(i, 1);
      }

      // 更新幾何稜鏡砲塔
      for (let i = (s13.prismTurrets || []).length - 1; i >= 0; i--) {
        const pt = s13.prismTurrets[i];
        if (pt.flash > 0) pt.flash = Math.max(0, pt.flash - dt);
        pt.x += pt.vx * dt;
        pt.fireCd -= dt;
        if (pt.fireCd <= 0 && leadP && pt.x < VIEW_W - 20) {
          pt.fireCd = 1.55;
          const ang = Math.atan2(leadP.y - pt.y, leadP.x - pt.x);
          const isPurp = Math.random() < 0.42;
          s13.enemyBullets.push({
            x: pt.x - 16, y: pt.y,
            vx: Math.cos(ang) * (isPurp ? 285 : 350),
            vy: Math.sin(ang) * (isPurp ? 285 : 350),
            r: isPurp ? 13 : 10, life: 4.6, dmg: isPurp ? 150 : 130,
            unclearable: isPurp,
            color: isPurp ? '#c084fc' : '#facc15'
          });
        }
        if (pt.hp <= 0 && !pt.dead) {
          pt.dead = true;
          if (typeof score !== 'undefined') score += 700;
          s13.explosions.push({ x: pt.x, y: pt.y, r: 14, maxR: 76, life: 0.34, maxLife: 0.34, col: '#facc15' });
          if (typeof playSfx === 'function') playSfx('brick');
        }
        if (pt.dead || pt.x < -90) s13.prismTurrets.splice(i, 1);
      }

      // 更新補給品與 ❓ 答題神裝空投箱（正確呼叫 openStage132QuizModal！）
      for (let i = (s13.pickups || []).length - 1; i >= 0; i--) {
        const pk = s13.pickups[i];
        pk.x += pk.vx * dt;
        pk.bob = (pk.bob || 0) + dt * 5;
        let picked = false;
        for (const p of pList) {
          if (Math.hypot(p.x - pk.x, p.y - pk.y) < pk.r + 34) {
            picked = true;
            if (pk.kind === 'QUIZ') {
              if (typeof openStage132QuizModal === 'function') openStage132QuizModal(p, s13);
            } else if (pk.kind === 'RED' || pk.kind === 'BLUE') {
              if (p.raidenMain === pk.kind) p.raidenMainLv = Math.min(8, (p.raidenMainLv || 1) + 1);
              else p.raidenMain = pk.kind;
              if (typeof playSfx === 'function') playSfx('powerup');
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, pk.kind === 'RED' ? '🔴 切換／升級火神散彈！' : '🔵 切換／升級集中雷射！', '#fde047');
            }
            break;
          }
        }
        if (picked || pk.x < -60) s13.pickups.splice(i, 1);
      }

      // 3. 玩家子彈更新與命中判定（砲塔＋雙巨砲可破壞部位＋紅藍發電機＋雙魔母艦核心！）
      for (let i = (s13.playerBullets || []).length - 1; i >= 0; i--) {
        const b = s13.playerBullets[i];
        b.life -= dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.life <= 0 || b.x > VIEW_W + 60 || b.y < -50 || b.y > VIEW_H + 50) {
          s13.playerBullets.splice(i, 1); continue;
        }
        let consumed = false;
        const bIsBlue = (b.contraKind === 'L' || b.bKind === 'laser');

        for (const pu of (s13.polarityUnits || [])) {
          if (pu.dead) continue;
          if (Math.hypot(b.x - pu.x, b.y - pu.y) < pu.r + (b.r || 8)) {
            const matchWeak = (pu.polarity === 'RED' && bIsBlue) || (pu.polarity === 'BLUE' && !bIsBlue);
            pu.hp -= (b.dmgMult || 1) * (matchWeak ? 24 : 9);
            pu.flash = 0.08;
            if (!b.pierce) { consumed = true; break; }
          }
        }
        if (!consumed) {
          for (const pt of (s13.prismTurrets || [])) {
            if (pt.dead) continue;
            if (Math.hypot(b.x - pt.x, b.y - pt.y) < pt.r + (b.r || 8)) {
              pt.hp -= (b.dmgMult || 1) * 18;
              pt.flash = 0.08;
              if (!b.pierce) { consumed = true; break; }
            }
          }
        }
        if (!consumed && s13.bossEngaged && fb && !fb.dead && bossRef && !bossRef.dead) {
          // (A) 優先判定 Phase 2 紅藍極性發電機
          if (fb.shieldActive) {
            for (const item of [{ g: fb.genRed, needBlue: true }, { g: fb.genBlue, needBlue: false }]) {
              if (!item.g.alive) continue;
              if (Math.hypot(b.x - item.g.x, b.y - item.g.y) < 42 + (b.r || 8)) {
                const eff = (item.needBlue === bIsBlue) ? 26 : 11;
                item.g.hp -= (b.dmgMult || 1) * eff;
                item.g.flash = 0.08;
                if (!b.pierce) { consumed = true; break; }
              }
            }
          }
          // (B) 🔧 部位破壞系統：命中上下兩門巨型磁軌砲！
          if (!consumed) {
            for (const cn of [fb.cannonTop, fb.cannonBot]) {
              if (!cn || !cn.alive) continue;
              if (Math.abs(b.x - cn.x) < 58 && Math.abs(b.y - cn.y) < 36) {
                cn.hp -= (b.dmgMult || 1) * 20;
                cn.flash = 0.08;
                s13.sparks.push({ x: b.x, y: b.y, vx: -120 + Math.random() * 80, vy: (Math.random() - 0.5) * 120, life: 0.22, col: '#fde047' });
                if (!b.pierce) { consumed = true; break; }
              }
            }
          }
          // (C) 命中母艦中央主核心（雙砲全毀進入 1.5 倍過載弱點傷害！）
          if (!consumed && Math.abs(b.x - fb.x) < 138 && Math.abs(b.y - fb.y) < 146) {
            const owner = b.owner || leadP;
            const st = (typeof getPlayerCombatStats === 'function' && owner) ? getPlayerCombatStats(owner) : { atk: 42, crit: 18, critMult: 1.65 };
            const eSt = (typeof getEnemyRpgStats === 'function') ? getEnemyRpgStats(bossRef) : { def: 82 };
            const ovMult = fb.coreOverload ? 1.5 : 1.0;
            const mult = fb.shieldActive ? 0.12 : ((fb.phase === 4 ? 1.18 : 1.0) * ovMult);
            const { dmg, isCrit } = (typeof calcRpgDamage === 'function')
              ? calcRpgDamage(Math.round(st.atk * (b.dmgMult || 1) * mult), eSt.def, st.crit, st.critMult || 1.65)
              : { dmg: 26, isCrit: false };
            fb.flash = 0.06;
            const dmgTag = fb.shieldActive ? `🛡️-${dmg}` : (fb.coreOverload ? `🔥弱點-${dmg}!` : (isCrit ? `💥-${dmg}!` : `-${dmg}`));
            if (typeof damageEnemy === 'function') {
              damageEnemy(bossRef, Math.max(0.4, dmg / 30), dmgTag, owner, false, { rpgDmg: dmg, isCrit: isCrit || fb.coreOverload, source: 'contra' });
            }
            if (!b.pierce) consumed = true;
          }
        }
        if (consumed) s13.playerBullets.splice(i, 1);
      }

      // 4. ☠️ 13-4 最終大魔王：零作業終極星際毀滅母艦四階段 AI ＋ 部位破壞狀態更新！
      if (s13.bossEngaged && fb && !fb.dead && bossRef) {
        if (fb.flash > 0) fb.flash = Math.max(0, fb.flash - dt);
        fb.hoverT += dt;
        fb.spiralAngle += dt * (fb.phase === 4 ? 3.8 : 2.3);
        const targetX = VIEW_W - 210;
        if (fb.x > targetX) fb.x = Math.max(targetX, fb.x - 165 * dt);
        fb.y = VIEW_H * 0.48 + Math.sin(fb.hoverT * (fb.phase >= 3 ? 1.6 : 1.05)) * 88;
        bossRef.x = fb.x; bossRef.y = fb.y;

        // 🔧 更新上下雙巨砲座標與破壞判定
        if (fb.cannonTop) {
          fb.cannonTop.x = fb.x - 122; fb.cannonTop.y = fb.y - 100;
          if (fb.cannonTop.flash > 0) fb.cannonTop.flash = Math.max(0, fb.cannonTop.flash - dt);
          if (fb.cannonTop.alive && fb.cannonTop.hp <= 0) {
            fb.cannonTop.alive = false;
            shakeTime = Math.max(shakeTime, 0.55); flashAlpha = Math.max(flashAlpha, 0.35);
            s13.explosions.push({ x: fb.cannonTop.x, y: fb.cannonTop.y, r: 22, maxR: 135, life: 0.55, maxLife: 0.55, col: '#f97316' });
            if (typeof playSfx === 'function') playSfx('brick');
            if (typeof showToast === 'function') showToast('💥 部位破壞！上方巨型磁軌砲已炸毀，上路橫向雷射失效！', 3400);
          } else if (!fb.cannonTop.alive && Math.random() < 0.25) {
            s13.sparks.push({ x: fb.cannonTop.x + (Math.random() - 0.5) * 28, y: fb.cannonTop.y, vx: -60 + Math.random() * 40, vy: -90 - Math.random() * 60, life: 0.45, col: Math.random() < 0.5 ? '#f97316' : '#94a3b8' });
          }
        }
        if (fb.cannonBot) {
          fb.cannonBot.x = fb.x - 122; fb.cannonBot.y = fb.y + 100;
          if (fb.cannonBot.flash > 0) fb.cannonBot.flash = Math.max(0, fb.cannonBot.flash - dt);
          if (fb.cannonBot.alive && fb.cannonBot.hp <= 0) {
            fb.cannonBot.alive = false;
            shakeTime = Math.max(shakeTime, 0.55); flashAlpha = Math.max(flashAlpha, 0.35);
            s13.explosions.push({ x: fb.cannonBot.x, y: fb.cannonBot.y, r: 22, maxR: 135, life: 0.55, maxLife: 0.55, col: '#f97316' });
            if (typeof playSfx === 'function') playSfx('brick');
            if (typeof showToast === 'function') showToast('💥 部位破壞！下方巨型磁軌砲已炸毀，下路橫向雷射失效！', 3400);
          } else if (!fb.cannonBot.alive && Math.random() < 0.25) {
            s13.sparks.push({ x: fb.cannonBot.x + (Math.random() - 0.5) * 28, y: fb.cannonBot.y, vx: -60 + Math.random() * 40, vy: -90 - Math.random() * 60, life: 0.45, col: Math.random() < 0.5 ? '#f97316' : '#94a3b8' });
          }
        }
        if (!fb.coreOverload && fb.cannonTop && fb.cannonBot && !fb.cannonTop.alive && !fb.cannonBot.alive) {
          fb.coreOverload = true;
          fb.laserWarn = 0; fb.laserFire = 0;
          shakeTime = Math.max(shakeTime, 0.7); flashAlpha = Math.max(flashAlpha, 0.52);
          if (typeof playSfx === 'function') playSfx('ult');
          if (typeof showToast === 'function') showToast('🔥 雙巨砲全毀！中央反應爐進入【過載弱點狀態・傷害 1.5 倍】，全力狂轟核心！', 4400);
          if (typeof pushStage132Comms === 'function') {
            pushStage132Comms(s13, 'vip', '思進教頭：「可惡！！我們的兩門主砲都被打爆了，核心護甲過載啦！！」', 4.2, true);
          }
        }

        const hpRatio = bossRef.rpgMaxHp ? (bossRef.rpgHp / Math.max(1, bossRef.rpgMaxHp)) : (bossRef.hp / Math.max(1, bossRef.maxHp));

        // 階段切換判定（4 階段）
        if (fb.phase === 1 && hpRatio <= 0.75) {
          fb.phase = 2;
          fb.shieldActive = true;
          fb.genRed.alive = true; fb.genRed.hp = fb.genRed.maxHp;
          fb.genBlue.alive = true; fb.genBlue.hp = fb.genBlue.maxHp;
          fb.blackHole1.active = true;
          shakeTime = Math.max(shakeTime, 0.55); flashAlpha = Math.max(flashAlpha, 0.4);
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('🌀 Phase 2：黑洞引力＋紅藍極性雙發電機啟動！先轟爆雙發電機破除無敵金盾！', 4200);
          if (typeof pushStage132Comms === 'function') pushStage132Comms(s13, 'vip', '俊志主任：「Phase 2 黑洞漩渦與紅藍極性金盾展開！你們的子彈全部無效！」', 4.2, true);
        } else if (fb.phase === 2 && hpRatio <= 0.50) {
          fb.phase = 3;
          fb.shieldActive = false;
          fb.genRed.alive = false; fb.genBlue.alive = false;
          fb.blackHole1.active = false;
          fb.sweepCd = 1.6;
          shakeTime = Math.max(shakeTime, 0.6); flashAlpha = Math.max(flashAlpha, 0.42);
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('⚡ Phase 3：180° 滅世半圓光刃＋三連雷射啟動！大幅度上下閃避！', 4200);
          if (typeof pushStage132Comms === 'function') pushStage132Comms(s13, 'vip', '思進教頭：「Phase 3 滅世半圓光刃掃蕩！我看你們往哪裡躲！」', 4.2, true);
        } else if (fb.phase === 3 && hpRatio <= 0.25) {
          fb.phase = 4;
          fb.blackHole1.active = true;
          fb.blackHole2.active = true;
          fb.selfDestructTimer = fb.selfDestructMax;
          shakeTime = Math.max(shakeTime, 0.8); flashAlpha = Math.max(flashAlpha, 0.55);
          if (typeof playSfx === 'function') playSfx('bossWarn');
          if (typeof showToast === 'function') showToast('🚨 最終階段 Phase 4：母艦 45 秒自爆狂暴！答題可呼叫【🌻 向日葵救援編隊】齊射支援！', 4800);
          spawnStage134RescueSquad(s13, leadP);
        }

        // Phase 2 發電機與黑洞更新
        if (fb.phase === 2 && fb.shieldActive) {
          fb.genRed.x = fb.x - 185; fb.genRed.y = Math.max(115, fb.y - 125);
          fb.genBlue.x = fb.x - 185; fb.genBlue.y = Math.min(VIEW_H - 135, fb.y + 125);
          for (const g of [fb.genRed, fb.genBlue]) {
            if (g.flash > 0) g.flash = Math.max(0, g.flash - dt);
            if (g.alive && g.hp <= 0) {
              g.alive = false;
              s13.explosions.push({ x: g.x, y: g.y, r: 16, maxR: 110, life: 0.45, maxLife: 0.45, col: '#facc15' });
              if (typeof playSfx === 'function') playSfx('brick');
            }
          }
          if (!fb.genRed.alive && !fb.genBlue.alive) {
            fb.shieldActive = false;
            fb.blackHole1.active = false;
            shakeTime = Math.max(shakeTime, 0.45);
            if (typeof playSfx === 'function') playSfx('ult');
            if (typeof showToast === 'function') showToast('💥 雙極性發電機全毀！母艦金盾碎裂，全力狂轟主核心！', 3000);
          }
        }
        if (fb.blackHole1.active) fb.blackHole1.spin += dt * 5;
        if (fb.blackHole2.active) fb.blackHole2.spin -= dt * 6;

        // 雙臂橫向雷射（P1 / P2 / P4，僅存活中的巨砲能發射對應雷射！）
        const topAlive = !fb.cannonTop || fb.cannonTop.alive;
        const botAlive = !fb.cannonBot || fb.cannonBot.alive;
        if (fb.phase !== 3 && (topAlive || botAlive)) {
          if (fb.laserWarn > 0) {
            fb.laserWarn -= dt;
            if (fb.laserWarn <= 0) {
              fb.laserFire = 0.78;
              shakeTime = Math.max(shakeTime, 0.25);
              if (typeof playSfx === 'function') playSfx('ult');
            }
          } else if (fb.laserFire > 0) {
            fb.laserFire -= dt;
            for (const p of pList) {
              const hit1 = topAlive && Math.abs(p.y - fb.laserY1) < 28;
              const hit2 = botAlive && Math.abs(p.y - fb.laserY2) < 28;
              if (hit1 || hit2) damageStage132Player(p, 165, '遭母艦磁軌毀滅雷射貫穿', s13);
            }
          } else {
            fb.laserCd -= dt;
            if (fb.laserCd <= 0) {
              fb.laserCd = fb.phase === 4 ? 2.8 : 3.6;
              fb.laserWarn = 1.25;
              fb.laserY1 = Math.max(95, fb.y - 100);
              fb.laserY2 = Math.min(VIEW_H - 120, fb.y + 100);
              if (typeof playSfx === 'function') playSfx('bossWarn');
            }
          }
        }

        // Phase 3 180° 滅世半圓掃蕩
        if (fb.phase === 3) {
          if (fb.sweepWarn > 0) {
            fb.sweepWarn -= dt;
            if (fb.sweepWarn <= 0) {
              fb.sweepFire = 0.9;
              shakeTime = Math.max(shakeTime, 0.32);
              if (typeof playSfx === 'function') playSfx('ult');
            }
          } else if (fb.sweepFire > 0) {
            fb.sweepFire -= dt;
            for (const p of pList) {
              const inDanger = (fb.sweepHalf === 'TOP') ? (p.y < VIEW_H * 0.48) : (p.y >= VIEW_H * 0.48);
              if (inDanger) damageStage132Player(p, 175, '遭 180° 滅世半圓光刃掃中', s13);
            }
          } else {
            fb.sweepCd -= dt;
            if (fb.sweepCd <= 0) {
              fb.sweepCd = 3.2;
              fb.sweepWarn = 1.45;
              fb.sweepHalf = (fb.sweepHalf === 'TOP') ? 'BOTTOM' : 'TOP';
              if (typeof playSfx === 'function') playSfx('bossWarn');
            }
          }
        }

        // Phase 4 45 秒終極自爆倒數
        if (fb.phase === 4) {
          fb.selfDestructTimer -= dt;
          if (fb.selfDestructTimer <= 0 && !s13.gameOverTriggered) {
            s13.gameOverTriggered = true;
            s13.enemyBullets = [];
            for (const p of pList) { p.hp = 0; p.dead = true; p.koPlaying = true; }
            if (typeof showEndModal === 'function') {
              showEndModal(false, '💥 零作業終極星際毀滅母艦自爆倒數歸零！快重新挑戰並在 45 秒內轟爆母艦吧！');
            }
            return true;
          }
        }

        // 母艦地獄級彈幕發射
        fb.shotCd -= dt;
        if (fb.shotCd <= 0 && leadP) {
          if (fb.phase === 4) {
            fb.shotCd = 0.65;
            const petals = 10;
            for (let k = 0; k < petals; k++) {
              const ang = fb.spiralAngle + (k * Math.PI * 2) / petals;
              const isPurp = (k % 3 === 0);
              s13.enemyBullets.push({
                x: fb.x - 45, y: fb.y,
                vx: Math.cos(ang) * (isPurp ? 275 : 345),
                vy: Math.sin(ang) * (isPurp ? 275 : 345),
                r: isPurp ? 13 : 9, life: 4.8, dmg: isPurp ? 160 : 135,
                unclearable: isPurp,
                color: isPurp ? '#c084fc' : (k % 2 === 0 ? '#ef4444' : '#fde047')
              });
            }
          } else {
            fb.shotCd = fb.phase === 3 ? 0.80 : (fb.phase === 2 ? 1.02 : 0.95);
            const baseA = Math.atan2(leadP.y - fb.y, leadP.x - fb.x);
            const count = fb.phase === 3 ? 7 : 6;
            for (let k = 0; k < count; k++) {
              const ang = baseA + (k - (count - 1) * 0.5) * 0.21;
              const isPurp = (k === 0 || k === count - 1) && fb.phase >= 2;
              s13.enemyBullets.push({
                x: fb.x - 52, y: fb.y,
                vx: Math.cos(ang) * (isPurp ? 285 : 355),
                vy: Math.sin(ang) * (isPurp ? 285 : 355),
                r: isPurp ? 13 : 10, life: 4.6, dmg: isPurp ? 155 : 135,
                unclearable: isPurp,
                color: isPurp ? '#c084fc' : (k % 2 === 0 ? '#f43f5e' : '#38bdf8')
              });
            }
          }
        }

        // 擊破最終大魔王 → 啟動 16 秒 4 幕震撼續集動畫！
        if (bossRef.dead || (bossRef.rpgHp !== undefined ? bossRef.rpgHp <= 0 : bossRef.hp <= 0)) {
          fb.dead = true;
          bossRef.dead = true;
          s13.enemyBullets = [];
          s13.wallLasers = [];
          s13.gravWells = [];
          s13.rescueSquad = [];
          fb.blackHole1.active = false;
          fb.blackHole2.active = false;
          s13.victoryCs.active = true;
          s13.victoryCs.t = 0;
          s13.victoryCs.ayuX = fb.x - 20;
          s13.victoryCs.ayuY = fb.y;
          s13.victoryCs.m1X = VIEW_W + 130;
          s13.victoryCs.m2X = VIEW_W + 220;
          if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof playSuccessMusic === 'function') playSuccessMusic();
          shakeTime = Math.max(shakeTime, 0.9);
          flashAlpha = Math.max(flashAlpha, 0.78);
        }
      }

      // 敵方彈幕更新
      for (let i = (s13.enemyBullets || []).length - 1; i >= 0; i--) {
        const eb = s13.enemyBullets[i];
        eb.life -= dt;
        eb.x += eb.vx * dt; eb.y += eb.vy * dt;
        if (eb.life <= 0 || eb.x < -50 || eb.x > VIEW_W + 50 || eb.y < -50 || eb.y > VIEW_H + 50) {
          s13.enemyBullets.splice(i, 1); continue;
        }
        let consumed = false;
        for (const p of pList) {
          if (Math.hypot(p.x - eb.x, p.y - eb.y) < eb.r + 16) {
            consumed = true;
            damageStage132Player(p, eb.dmg || 135, eb.unclearable ? '命中不可消紫彈' : '命中母艦電漿彈', s13);
            break;
          }
        }
        if (consumed) s13.enemyBullets.splice(i, 1);
      }

      if (typeof updateBossHud === 'function' && s13.bossEngaged) updateBossHud();
      if (typeof updateHud === 'function') updateHud();
      return true;
    }


    // =========================================================================
    // 🐉 第 53 關（14-1）：時空裂縫・雲海魔導島
    // ⚔️ 光劍斬擊（完美彈反巨型火球＋重置CD＋頓幀） × ⏳ 擦彈集氣子彈時間 × 魔導機械巨龍三階段
    // =========================================================================
    function triggerStage141SwordSlash(p) {
      if (currentStage !== 53 || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      const s13 = contraState.stage13;
      const pl = p || (Array.isArray(players) ? players[0] : null);
      if (!pl || pl.dead || pl.koPlaying || (s13.victoryCs && s13.victoryCs.active)) return;
      if ((pl.swordCd || 0) > 0.02) {
        if (typeof addFloatText === 'function') addFloatText(pl.x, pl.y - 46, `⚔️ 冷卻中 ${pl.swordCd.toFixed(1)}s`, '#94a3b8');
        return;
      }

      const lv = Math.max(1, Math.min(3, pl.swordLv || 1));
      const slashR = lv === 1 ? 115 : (lv === 2 ? 145 : 180);
      const dmgMult = lv === 1 ? 1.0 : (lv === 2 ? 1.5 : 2.2);
      const slashCol = lv === 1 ? '#38bdf8' : (lv === 2 ? '#fb923c' : '#fde047');

      pl.swordCd = 2.2;
      pl.swordAnim = 0.28;
      pl.atkAnimTimer = 0.26;
      if (!Array.isArray(s13.swordSlashes)) s13.swordSlashes = [];
      s13.swordSlashes.push({
        owner: pl,
        x: pl.x + 34,
        y: pl.y,
        r: slashR,
        lv: lv,
        col: slashCol,
        life: 0.28,
        maxLife: 0.28
      });
      if (typeof playSfx === 'function') playSfx('fireball');

      let parriedAny = false;
      let clearedCnt = 0;
      const cx = pl.x + 28;
      const cy = pl.y;

      // 1. 判定切碎一般敵彈 ＆ 完美彈反「🔥 巨型可彈反火球」
      for (let i = (s13.enemyBullets || []).length - 1; i >= 0; i--) {
        const eb = s13.enemyBullets[i];
        const dx = eb.x - pl.x;
        const dist = Math.hypot(eb.x - cx, eb.y - cy);
        if (dx > -48 && dist <= slashR + (eb.r || 10)) {
          if (eb.parryable) {
            parriedAny = true;
            s13.parryCount = (s13.parryCount || 0) + 1;
            // 自動鎖定回轟目標（優先大魔王 → 符文石像鬼 → 魔導飛龍 → 正前方）
            let tx = VIEW_W - 140, ty = eb.y;
            if (s13.bossEngaged && s13.dragonBoss && !s13.dragonBoss.dead) {
              tx = s13.dragonBoss.x - 30; ty = s13.dragonBoss.y;
            } else if ((s13.gargoyles || []).length > 0) {
              const g0 = s13.gargoyles[0];
              tx = g0.x; ty = g0.y;
            } else if ((s13.wyverns || []).length > 0) {
              const w0 = s13.wyverns[0];
              tx = w0.x; ty = w0.y;
            }
            const ang = Math.atan2(ty - eb.y, Math.max(80, tx - eb.x));
            const spd = Math.max(920, Math.hypot(eb.vx || 380, eb.vy || 0) * 1.85);
            s13.playerBullets.push({
              x: eb.x, y: eb.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: Math.max(24, eb.r || 26),
              life: 2.2,
              owner: pl,
              dmgMult: 4.5 * dmgMult,
              pierce: lv >= 2,
              color: '#fde047',
              bKind: 'parriedFireball',
              parryLv: lv
            });
            s13.enemyBullets.splice(i, 1);
            s13.explosions.push({ x: eb.x, y: eb.y, r: 16, maxR: 88, life: 0.28, maxLife: 0.28, col: '#fde047' });
          } else {
            clearedCnt++;
            s13.enemyBullets.splice(i, 1);
            s13.explosions.push({ x: eb.x, y: eb.y, r: 6, maxR: 30, life: 0.16, maxLife: 0.16, col: slashCol });
          }
        }
      }

      if (clearedCnt > 0) {
        s13.bulletTimeGauge = Math.min(100, (s13.bulletTimeGauge || 0) + clearedCnt * 2);
        if (typeof score !== 'undefined') score += clearedCnt * 40;
      }

      // 完美彈反成功：重置光劍 CD ＋ 0.08s 頓幀 ＋ 金色衝擊波！
      if (parriedAny) {
        pl.swordCd = 0;
        s13.hitStopTimer = 0.08;
        s13.bulletTimeGauge = Math.min(100, (s13.bulletTimeGauge || 0) + 18);
        shakeTime = Math.max(shakeTime, 0.28);
        flashAlpha = Math.max(flashAlpha, 0.28);
        shockwaves.push({ x: pl.x + 54, y: pl.y, r: 18, maxR: 260, alpha: 0.92, color: '#fde047' });
        if (typeof playSfx === 'function') playSfx('ult');
        if (typeof score !== 'undefined') score += 500;
        if (typeof addStage13Energy === 'function') addStage13Energy(pl, 12);
        if (typeof addFloatText === 'function') {
          addFloatText(pl.x + 36, pl.y - 62, '⚔️ 完美彈反！CD重置！', '#fde047');
        }
      }

      // 2. 近距離光劍直接斬傷敵人
      const meleeDmg = 85 * dmgMult;
      for (const w of (s13.wyverns || [])) {
        if (!w.dead && Math.hypot(w.x - cx, w.y - cy) < slashR + (w.r || 36)) {
          w.hp -= meleeDmg; w.flash = 0.12;
        }
      }
      for (const pt of (s13.prismTurrets || [])) {
        if (!pt.dead && Math.hypot(pt.x - cx, pt.y - cy) < slashR + (pt.r || 32)) {
          pt.hp -= meleeDmg; pt.flash = 0.12;
        }
      }
      if (s13.bossEngaged && s13.dragonBoss && !s13.dragonBoss.dead && bossRef && !bossRef.dead) {
        const db = s13.dragonBoss;
        if (Math.hypot(db.x - cx, db.y - cy) < slashR + 130) {
          const mult = (db.stunTimer > 0) ? 1.8 : (db.shieldLayers > 0 ? 0.35 : 1.0);
          bossRef.hp = Math.max(0, bossRef.hp - Math.round(meleeDmg * 4.5 * mult));
          db.flash = 0.1;
        }
      }
      if (typeof updateHud === 'function') updateHud();
    }

    function updateStage14_1(dt) {
      if (currentStage !== 53 || !contraState || !contraState.stage13 || !contraState.stage13.active) return false;
      const s13 = contraState.stage13;
      const db = s13.dragonBoss;
      if (s13.quizPaused) return true;

      // 完美彈反瞬間頓幀（0.08s 爽快打擊感）
      if ((s13.hitStopTimer || 0) > 0) {
        s13.hitStopTimer = Math.max(0, s13.hitStopTimer - dt);
        return true;
      }

      if (typeof updateStage132LiveComms === 'function' && !(s13.victoryCs && s13.victoryCs.active)) {
        updateStage132LiveComms(s13, dt);
      }

      // ⏳ 子彈時間狀態更新（滿 100% 自動啟動 4.5 秒，敵方與敵彈減速 75%！）
      if ((s13.bulletTimeTimer || 0) > 0) {
        s13.bulletTimeTimer = Math.max(0, s13.bulletTimeTimer - dt);
      } else if ((s13.bulletTimeGauge || 0) >= 100 && !(s13.victoryCs && s13.victoryCs.active)) {
        s13.bulletTimeGauge = 0;
        s13.bulletTimeTimer = s13.bulletTimeMax || 4.5;
        flashAlpha = Math.max(flashAlpha, 0.32);
        if (typeof playSfx === 'function') playSfx('ult');
        const p0 = Array.isArray(players) ? players[0] : null;
        if (typeof addFloatText === 'function') {
          addFloatText(p0 ? p0.x : VIEW_W * 0.3, (p0 ? p0.y : VIEW_H * 0.5) - 68, '⏳ 子彈時間啟動！敵彈減速75%・火力1.4×！', '#38bdf8');
        }
      }
      const inBulletTime = (s13.bulletTimeTimer || 0) > 0;
      const edt = inBulletTime ? (dt * 0.25) : dt; // 敵方時間倍率

      if (s13.bombFlash > 0) s13.bombFlash = Math.max(0, s13.bombFlash - dt);
      if (s13.comboTimer > 0) {
        s13.comboTimer = Math.max(0, s13.comboTimer - dt);
        if (s13.comboTimer === 0) s13.combo = 0;
      }

      for (const st of (s13.stars || [])) {
        st.x -= st.spd * edt;
        if (st.x < -8) { st.x = VIEW_W + 8; st.y = Math.random() * VIEW_H; }
      }
      for (let i = (s13.swordSlashes || []).length - 1; i >= 0; i--) {
        const sl = s13.swordSlashes[i];
        sl.life -= dt;
        if (sl.owner) { sl.x = sl.owner.x + 34; sl.y = sl.owner.y; }
        if (sl.life <= 0) s13.swordSlashes.splice(i, 1);
      }
      for (let i = (s13.explosions || []).length - 1; i >= 0; i--) {
        const ex = s13.explosions[i];
        ex.life -= dt;
        const prog = 1 - Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ex.r = ex.maxR * prog;
        if (ex.life <= 0) s13.explosions.splice(i, 1);
      }
      for (let i = (s13.sparks || []).length - 1; i >= 0; i--) {
        const sp = s13.sparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.life <= 0) s13.sparks.splice(i, 1);
      }

      const allPlayers = Array.isArray(players) ? players.filter(Boolean) : [];
      for (const p of allPlayers) {
        if ((p.hp <= 0 || p.dead || p.koPlaying) && !p._space13Exploded) {
          p._space13Exploded = true;
          p.hp = 0; p.dead = true; p.koPlaying = true; p.spaceBeamTimer = 0;
          shakeTime = Math.max(shakeTime, 0.7); flashAlpha = Math.max(flashAlpha, 0.48);
          s13.explosions.push({ x: p.x, y: p.y, r: 18, maxR: 165, life: 0.65, maxLife: 0.65, col: '#ef4444' });
          if (typeof playSfx === 'function') playSfx('brick');
          if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, '💥 戰機墜毀！', '#ef4444');
          if (typeof updateHud === 'function') updateHud();
        }
      }

      const pList = allPlayers.filter(p => !p.dead && !p.koPlaying && p.hp > 0);
      if (allPlayers.length > 0 && pList.length === 0) {
        s13.gameOverTimer = (s13.gameOverTimer || 0) + dt;
        if (s13.gameOverTimer >= 1.15 && !s13.gameOverTriggered) {
          s13.gameOverTriggered = true;
          s13.enemyBullets = [];
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (typeof showEndModal === 'function') {
            showEndModal(false, '向日葵戰機在【🐉 14-1 時空裂縫・雲海魔導島】遭到擊墜！善用【⚔️ 光劍斬擊】彈反巨型火球破盾、貼彈擦彈開啟【⏳ 子彈時間】再挑戰！');
          }
        }
        return true;
      }

      // 🎬 14-1 過關彩蛋短動畫（5.5 秒演出 → 自動暫停定格讓全班欣賞彩蛋 → 點擊畫面或按空白鍵／Enter 才進入結算！）
      const vcs = s13.victoryCs;
      if (vcs && vcs.active && !vcs.finished) {
        // 註冊一次性「點擊／按鍵繼續結算」監聽器（僅在彩蛋暫停定格後觸發）
        if (!vcs._confirmBound) {
          vcs._confirmBound = true;
          const finishEasterEgg = () => {
            if (!vcs || !vcs.active || !vcs.waitingConfirm || vcs.finished) return;
            vcs.finished = true;
            vcs.active = false;
            vcs.waitingConfirm = false;
            window.removeEventListener('pointerdown', onPtr, true);
            window.removeEventListener('keydown', onKey, true);
            contraState.wallCleared = true;
            const heroNames = players.map(p => p.hero.name).join(' 與 ');
            if (typeof showEndModal === 'function') {
              showEndModal(true, `${heroNames} 靠著【⚔️ 光劍完美彈反（累計 ${s13.parryCount || 0} 次）】與【⏳ 擦彈子彈時間（擦彈 ${s13.grazeCount || 0} 次）】，成功擊墜【🐲 時空裂縫守門龍・魔導機械巨龍】！思進教頭與俊志主任緊急跳傘逃往遠方的【⚙️ 14-2 蒸汽時計塔】，小武老師大喊寒假作業掉了一本在時計塔——快追上去！`);
            }
          };
          const onPtr = (ev) => {
            if (!vcs.waitingConfirm) return;
            if (ev && ev.cancelable) ev.preventDefault();
            finishEasterEgg();
          };
          const onKey = (ev) => {
            if (!vcs.waitingConfirm) return;
            if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'KeyZ' || ev.code === 'KeyJ') {
              ev.preventDefault();
              finishEasterEgg();
            }
          };
          window.addEventListener('pointerdown', onPtr, true);
          window.addEventListener('keydown', onKey, true);
        }

        if (!vcs.waitingConfirm) {
          vcs.t += dt;
          vcs.explodeTick -= dt;
          if (vcs.explodeTick <= 0 && vcs.t < 3.0) {
            vcs.explodeTick = 0.22;
            const ex = (db ? db.x : VIEW_W * 0.72) + (Math.random() - 0.5) * 200;
            const ey = vcs.dragonY + (Math.random() - 0.5) * 160;
            if (typeof playSfx === 'function') playSfx('brick');
            shakeTime = Math.max(shakeTime, 0.2);
            s13.explosions.push({ x: ex, y: ey, r: 16, maxR: 120, life: 0.42, maxLife: 0.42, col: Math.random() < 0.5 ? '#38bdf8' : '#fde047' });
          }
          if (vcs.t < 3.6) vcs.dragonY += 95 * dt;
          vcs.chuteX = Math.min(VIEW_W - 185, vcs.chuteX + 34 * dt);
          vcs.chuteY = Math.max(125, Math.min(VIEW_H * 0.46, vcs.chuteY + Math.sin(vcs.t * 4) * 14 * dt));
          for (let i = 0; i < pList.length; i++) {
            const p = pList[i];
            p.invulnTimer = Math.max(p.invulnTimer || 0, 1.0);
            p.spaceBeamTimer = 0;
            p.x += (210 - i * 48 - p.x) * Math.min(1, dt * 3.0);
            p.y += (VIEW_H * 0.46 + i * 56 - p.y) * Math.min(1, dt * 3.0);
          }
          if (vcs.t >= vcs.duration) {
            vcs.waitingConfirm = true;
            if (typeof playSfx === 'function') playSfx('coin');
          }
        }
        return true;
      }

      if (s13.introTimer > 0) s13.introTimer = Math.max(0, s13.introTimer - dt);
      const leadP = pList[0] || null;
      camX = 0;

      // 1. 玩家戰機操控（永遠維持 100% 流暢操作，不受子彈時間減速影響！）
      const k13 = window._ch13Keys || {};
      const drag141 = ensureStage13TouchDrag();
      let hudDirty = false;
      for (let i = 0; i < pList.length; i++) {
        const p = pList[i];
        const prevCd = Math.ceil((p.swordCd || 0) * 10);
        if ((p.swordCd || 0) > 0) p.swordCd = Math.max(0, p.swordCd - dt);
        if (Math.ceil((p.swordCd || 0) * 10) !== prevCd) hudDirty = true;
        if ((p.swordAnim || 0) > 0) p.swordAnim = Math.max(0, p.swordAnim - dt);
        if ((p.grazeFxTimer || 0) > 0) p.grazeFxTimer = Math.max(0, p.grazeFxTimer - dt);
        if ((p._grazeTextCd || 0) > 0) p._grazeTextCd = Math.max(0, p._grazeTextCd - dt);
        if ((p._spaceFireCd || 0) > 0) p._spaceFireCd = Math.max(0, p._spaceFireCd - dt);
        if ((p._subFireCd || 0) > 0) p._subFireCd = Math.max(0, p._subFireCd - dt);
        if ((p.spaceShieldTimer || 0) > 0) p.spaceShieldTimer = Math.max(0, p.spaceShieldTimer - dt);
        if ((p.invulnTimer || 0) > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if ((p.atkAnimTimer || 0) > 0) p.atkAnimTimer = Math.max(0, p.atkAnimTimer - dt);
        if ((p.spaceUltCd || 0) > 0) p.spaceUltCd = Math.max(0, p.spaceUltCd - dt);

        const pk = (typeof playerKeys !== 'undefined' && playerKeys[i]) ? playerKeys[i] : {};
        let mx = 0, my = 0;
        if (i === 0) {
          if (k13.left || pk.left) mx -= 1;
          if (k13.right || pk.right) mx += 1;
          if (k13.up || pk.up) my -= 1;
          if (k13.down || pk.down) my += 1;
          if (typeof touchJoyState !== 'undefined' && touchJoyState && touchJoyState.active) {
            mx += touchJoyState.dx || 0;
            my += touchJoyState.dy || 0;
          }
        } else {
          if (k13.p2Left || pk.left) mx -= 1;
          if (k13.p2Right || pk.right) mx += 1;
          if (k13.p2Up || pk.up) my -= 1;
          if (k13.p2Down || pk.down) my += 1;
        }
        const spd = 445;
        const mag = Math.hypot(mx, my);
        if (mag > 1) { mx /= mag; my /= mag; }
        p.vx = mx * spd;
        p.vy = my * spd;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (i === 0 && drag141 && (drag141.dx !== 0 || drag141.dy !== 0)) {
          p.x += drag141.dx;
          p.y += drag141.dy;
          drag141.dx = 0;
          drag141.dy = 0;
        }
        p.x = Math.max(54, Math.min(VIEW_W - 140, p.x));
        p.y = Math.max(66, Math.min(VIEW_H - 64, p.y));

        // 自動連射（鍵盤／平板觸控拖曳／常駐自動開火）
        const wantFire = (i === 0)
          ? (k13.fire || pk.attack || (drag141 && drag141.active) || true)
          : (k13.p2Fire || pk.attack || true);
        if (wantFire && (p.spaceBeamTimer || 0) <= 0 && typeof fireStage13Fighter === 'function') {
          fireStage13Fighter(p);
        }

        // 大招光束持續傷害
        if ((p.spaceBeamTimer || 0) > 0) {
          p.spaceBeamTimer = Math.max(0, p.spaceBeamTimer - dt);
          p.spaceBeamTick = (p.spaceBeamTick || 0) - dt;
          if (p.spaceBeamTick <= 0) {
            p.spaceBeamTick = 0.1;
            for (const w of (s13.wyverns || [])) {
              if (!w.dead && w.x > p.x && Math.abs(w.y - p.y) < 76) { w.hp -= 55; w.flash = 0.08; }
            }
            for (const pt of (s13.prismTurrets || [])) {
              if (!pt.dead && pt.x > p.x && Math.abs(pt.y - p.y) < 72) { pt.hp -= 55; pt.flash = 0.08; }
            }
            if (s13.bossEngaged && db && !db.dead && bossRef && !bossRef.dead && Math.abs(db.y - p.y) < 140) {
              const mult = (db.stunTimer > 0) ? 1.8 : (db.shieldLayers > 0 ? 0.35 : 1.0);
              bossRef.hp = Math.max(0, bossRef.hp - Math.round(280 * mult));
              db.flash = 0.06;
            }
          }
        }
      }
      if (hudDirty && typeof updateHud === 'function') updateHud();

      // 2. 前半段捲動與三波節奏生怪（0~30% 魔導飛龍練彈反 → 30~65% 砲塔散彈練擦彈 → 65~99% 符文石像鬼驗收破盾）
      if (!s13.bossEngaged) {
        s13.scrollDist += s13.scrollSpeed * edt;
        const prog = s13.scrollDist / Math.max(1, s13.bossTriggerDist);

        // 魔導飛龍（全段登場，會吐出可彈反橘紅魔導火球！）
        s13.spawnWyvernCd -= edt;
        if (s13.spawnWyvernCd <= 0) {
          s13.spawnWyvernCd = prog < 0.3 ? 2.1 : 2.5;
          s13.wyverns.push({
            x: VIEW_W + 60,
            y: 110 + Math.random() * (VIEW_H - 220),
            baseY: 0,
            vx: -(120 + Math.random() * 50),
            r: 36,
            hp: 95,
            maxHp: 95,
            shotCd: 1.0 + Math.random() * 0.7,
            animT: Math.random() * 4,
            flash: 0,
            dead: false
          });
          s13.wyverns[s13.wyverns.length - 1].baseY = s13.wyverns[s13.wyverns.length - 1].y;
        }

        // 浮空符文石柱（0%~50%）
        if (prog < 0.55) {
          s13.spawnPillarCd -= edt;
          if (s13.spawnPillarCd <= 0) {
            s13.spawnPillarCd = 4.6;
            const fromTop = Math.random() < 0.5;
            const h = 135 + Math.random() * 85;
            s13.runePillars.push({
              x: VIEW_W + 70,
              y: fromTop ? 0 : (VIEW_H - h),
              w: 62,
              h: h,
              vx: -145
            });
          }
        }

        // 魔導符文砲塔（30%~95%，扇形散彈專門給學生擦彈集氣！）
        if (prog >= 0.28) {
          s13.spawnTurretCd -= edt;
          if (s13.spawnTurretCd <= 0) {
            s13.spawnTurretCd = 3.2;
            s13.prismTurrets.push({
              x: VIEW_W + 55,
              y: 105 + Math.random() * (VIEW_H - 210),
              vx: -105,
              r: 30,
              hp: 115,
              maxHp: 115,
              shotCd: 1.1,
              rot: 0,
              flash: 0,
              dead: false
            });
          }
        }

        // 符文石像鬼（62%~98%，舉盾抗主砲，吃彈反火球直接一刀破防秒殺！）
        if (prog >= 0.62) {
          s13.spawnGargoyleCd -= edt;
          if (s13.spawnGargoyleCd <= 0) {
            s13.spawnGargoyleCd = 5.4;
            s13.gargoyles.push({
              x: VIEW_W + 65,
              y: 140 + Math.random() * (VIEW_H - 280),
              vx: -78,
              r: 40,
              hp: 420,
              maxHp: 420,
              shielded: true,
              shotCd: 1.35,
              flash: 0,
              dead: false
            });
          }
        }

        // ❓ 異界魔導答題箱（約 35% 與 75% 必出，答對進化光劍＋補滿子彈時間！）
        s13.spawnQuizPodCd -= edt;
        if (s13.spawnQuizPodCd <= 0) {
          s13.spawnQuizPodCd = 13.5;
          s13.pickups.push({
            kind: 'QUIZ',
            x: VIEW_W + 40,
            y: 150 + Math.random() * (VIEW_H - 300),
            vx: -115,
            r: 28,
            bob: 0
          });
        }

        if (s13.scrollDist >= s13.bossTriggerDist) {
          s13.bossEngaged = true;
          bossArenaLocked = true;
          if (typeof playSfx === 'function') playSfx('bossWarn');
          const hpWrap = document.getElementById('bossHpWrap');
          const hpName = document.getElementById('bossHpName');
          if (hpWrap) hpWrap.style.display = 'flex';
          if (hpName) hpName.textContent = '🐲 時空裂縫守門龍・魔導機械巨龍';
          pushStage132Comms(s13, 'vip', '思進教頭：「吼吼吼！時空裂縫守門龍登場！彈反不了巨型火球，就別想打破龍鱗護盾！」', 5.2, true);
        }
      } else {
        // 王房中也定時空投答題箱（讓學生把光劍升到 Lv.3 黃金斬艦刀）
        s13.spawnQuizPodCd -= edt;
        if (s13.spawnQuizPodCd <= 0 && db && !db.dead) {
          s13.spawnQuizPodCd = 18.0;
          s13.pickups.push({
            kind: 'QUIZ',
            x: VIEW_W + 40,
            y: 140 + Math.random() * (VIEW_H - 280),
            vx: -105,
            r: 28,
            bob: 0
          });
        }
      }

      // 更新魔導飛龍
      for (let i = (s13.wyverns || []).length - 1; i >= 0; i--) {
        const w = s13.wyverns[i];
        w.animT += edt * 7.5;
        w.x += w.vx * edt;
        w.y = w.baseY + Math.sin(w.animT * 0.55) * 34;
        if (w.flash > 0) w.flash = Math.max(0, w.flash - dt);
        w.shotCd -= edt;
        if (w.shotCd <= 0 && leadP && w.x < VIEW_W - 40 && w.x > 160) {
          w.shotCd = 2.4;
          const ang = Math.atan2(leadP.y - w.y, leadP.x - w.x);
          // 吐出可彈反橘紅魔導火球
          s13.enemyBullets.push({
            x: w.x - 32, y: w.y + 4,
            vx: Math.cos(ang) * 330,
            vy: Math.sin(ang) * 330,
            r: 20,
            color: '#f97316',
            parryable: true,
            life: 5.5
          });
        }
        for (const p of pList) {
          if (Math.hypot(p.x - w.x, p.y - w.y) < w.r + 18) damageStage132Player(p, 110, '撞擊魔導飛龍', s13);
        }
        if (w.hp <= 0) {
          w.dead = true;
          if (typeof score !== 'undefined') score += 350;
          if (typeof addStage13Energy === 'function') addStage13Energy(leadP, 8);
          s13.explosions.push({ x: w.x, y: w.y, r: 12, maxR: 68, life: 0.3, maxLife: 0.3, col: '#38bdf8' });
          if (typeof playSfx === 'function') playSfx('brick');
          if (Math.random() < 0.25) {
            s13.pickups.push({ kind: Math.random() < 0.5 ? 'RED' : 'BLUE', x: w.x, y: w.y, vx: -110, r: 22, bob: 0 });
          }
        }
        if (w.dead || w.x < -90) s13.wyverns.splice(i, 1);
      }

      // 更新浮空符文石柱
      for (let i = (s13.runePillars || []).length - 1; i >= 0; i--) {
        const rp = s13.runePillars[i];
        rp.x += rp.vx * edt;
        for (const p of pList) {
          if (p.x + 16 > rp.x && p.x - 16 < rp.x + rp.w && p.y + 16 > rp.y && p.y - 16 < rp.y + rp.h) {
            damageStage132Player(p, 120, '撞擊浮空符文石柱', s13);
          }
        }
        if (rp.x + rp.w < -60) s13.runePillars.splice(i, 1);
      }

      // 更新魔導符文砲塔（散彈練擦彈）
      for (let i = (s13.prismTurrets || []).length - 1; i >= 0; i--) {
        const pt = s13.prismTurrets[i];
        pt.x += pt.vx * edt;
        pt.rot += edt * 2.2;
        if (pt.flash > 0) pt.flash = Math.max(0, pt.flash - dt);
        pt.shotCd -= edt;
        if (pt.shotCd <= 0 && leadP && pt.x < VIEW_W - 30 && pt.x > 140) {
          pt.shotCd = 2.0;
          const baseAng = Math.atan2(leadP.y - pt.y, leadP.x - pt.x);
          [-0.36, -0.18, 0, 0.18, 0.36].forEach((da) => {
            s13.enemyBullets.push({
              x: pt.x - 16, y: pt.y,
              vx: Math.cos(baseAng + da) * 290,
              vy: Math.sin(baseAng + da) * 290,
              r: 9,
              color: '#a855f7',
              life: 5.0
            });
          });
        }
        if (pt.hp <= 0) {
          pt.dead = true;
          if (typeof score !== 'undefined') score += 400;
          if (typeof addStage13Energy === 'function') addStage13Energy(leadP, 10);
          s13.explosions.push({ x: pt.x, y: pt.y, r: 12, maxR: 65, life: 0.28, maxLife: 0.28, col: '#c084fc' });
          if (typeof playSfx === 'function') playSfx('brick');
        }
        if (pt.dead || pt.x < -90) s13.prismTurrets.splice(i, 1);
      }

      // 更新符文石像鬼（舉盾抗普攻，吃彈反火球直接破盾秒殺！）
      for (let i = (s13.gargoyles || []).length - 1; i >= 0; i--) {
        const g = s13.gargoyles[i];
        g.x += g.vx * edt;
        if (g.flash > 0) g.flash = Math.max(0, g.flash - dt);
        g.shotCd -= edt;
        if (g.shotCd <= 0 && leadP && g.x < VIEW_W - 40 && g.x > 180) {
          g.shotCd = 2.5;
          const ang = Math.atan2(leadP.y - g.y, leadP.x - g.x);
          s13.enemyBullets.push({
            x: g.x - 30, y: g.y,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            r: 22,
            color: '#f97316',
            parryable: true,
            life: 5.5
          });
        }
        for (const p of pList) {
          if (Math.hypot(p.x - g.x, p.y - g.y) < g.r + 18) damageStage132Player(p, 130, '撞擊符文石像鬼', s13);
        }
        if (g.hp <= 0) {
          g.dead = true;
          if (typeof score !== 'undefined') score += 750;
          if (typeof addStage13Energy === 'function') addStage13Energy(leadP, 14);
          s13.explosions.push({ x: g.x, y: g.y, r: 16, maxR: 88, life: 0.36, maxLife: 0.36, col: '#fde047' });
          if (typeof playSfx === 'function') playSfx('brick');
        }
        if (g.dead || g.x < -90) s13.gargoyles.splice(i, 1);
      }

      // 更新補給品與 ❓ 魔導答題箱
      for (let i = (s13.pickups || []).length - 1; i >= 0; i--) {
        const pk = s13.pickups[i];
        pk.x += pk.vx * dt;
        pk.bob = (pk.bob || 0) + dt * 5;
        let picked = false;
        for (const p of pList) {
          if (Math.hypot(p.x - pk.x, p.y - pk.y) < pk.r + 36) {
            picked = true;
            if (pk.kind === 'QUIZ') {
              if (typeof openStage132QuizModal === 'function') openStage132QuizModal(p, s13);
            } else if (pk.kind === 'RED' || pk.kind === 'BLUE') {
              if (p.raidenMain === pk.kind) p.raidenMainLv = Math.min(8, (p.raidenMainLv || 1) + 1);
              else p.raidenMain = pk.kind;
              if (typeof playSfx === 'function') playSfx('powerup');
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 36, pk.kind === 'RED' ? '🔴 升級火神散彈！' : '🔵 升級集中雷射！', '#fde047');
            }
            break;
          }
        }
        if (picked || pk.x < -60) s13.pickups.splice(i, 1);
      }

      // 3. 玩家子彈 & 彈反巨型火球命中判定
      for (let i = (s13.playerBullets || []).length - 1; i >= 0; i--) {
        const b = s13.playerBullets[i];
        b.life -= dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.life <= 0 || b.x > VIEW_W + 80 || b.y < -80 || b.y > VIEW_H + 80) {
          s13.playerBullets.splice(i, 1); continue;
        }
        const isParryBall = (b.bKind === 'parriedFireball');
        let consumed = false;

        for (const w of (s13.wyverns || [])) {
          if (w.dead) continue;
          if (Math.hypot(b.x - w.x, b.y - w.y) < w.r + (b.r || 8)) {
            w.hp -= isParryBall ? 280 : (b.dmgMult || 1) * 19;
            w.flash = 0.08;
            if (!b.pierce) { consumed = true; break; }
          }
        }
        if (!consumed) {
          for (const pt of (s13.prismTurrets || [])) {
            if (pt.dead) continue;
            if (Math.hypot(b.x - pt.x, b.y - pt.y) < pt.r + (b.r || 8)) {
              pt.hp -= isParryBall ? 280 : (b.dmgMult || 1) * 18;
              pt.flash = 0.08;
              if (!b.pierce) { consumed = true; break; }
            }
          }
        }
        if (!consumed) {
          for (const g of (s13.gargoyles || [])) {
            if (g.dead) continue;
            if (Math.hypot(b.x - g.x, b.y - g.y) < g.r + (b.r || 8)) {
              if (isParryBall) {
                g.shielded = false;
                g.hp = 0;
                if (typeof addFloatText === 'function') addFloatText(g.x, g.y - 44, '💥 彈反破盾秒殺！', '#fde047');
              } else {
                g.hp -= (b.dmgMult || 1) * (g.shielded ? 3.5 : 22);
              }
              g.flash = 0.08;
              if (!b.pierce) { consumed = true; break; }
            }
          }
        }

        // 命中 14-1 關底大魔王：魔導機械巨龍
        if (!consumed && s13.bossEngaged && db && !db.dead && bossRef && !bossRef.dead) {
          if (Math.hypot(b.x - db.x, b.y - db.y) < 128 + (b.r || 8)) {
            if (isParryBall) {
              // 🔥 彈反巨型火球命中巨龍 → 震碎 1 層龍鱗護盾（Phase 3 一次全碎！）＋巨額破防傷害！
              const parryDmg = Math.round(1850 * Math.max(1, (b.parryLv || 1) * 0.65));
              bossRef.hp = Math.max(0, bossRef.hp - parryDmg);
              db.flash = 0.16;
              shakeTime = Math.max(shakeTime, 0.35);
              s13.explosions.push({ x: b.x, y: b.y, r: 18, maxR: 120, life: 0.38, maxLife: 0.38, col: '#fde047' });
              if (typeof playSfx === 'function') playSfx('ult');
              if (db.shieldLayers > 0 && db.stunTimer <= 0) {
                db.shieldLayers = db.phase >= 3 ? 0 : Math.max(0, db.shieldLayers - 1);
                if (db.shieldLayers <= 0) {
                  db.stunTimer = 8.0;
                  db.breathWarn = 0; db.breathFire = 0;
                  // 震碎護盾時清掉全場非火球敵彈，送出獎勵分數！
                  const bonusCleared = (s13.enemyBullets || []).length;
                  s13.enemyBullets = [];
                  if (typeof score !== 'undefined') score += 2000 + bonusCleared * 60;
                  flashAlpha = Math.max(flashAlpha, 0.45);
                  shockwaves.push({ x: db.x, y: db.y, r: 30, maxR: 460, alpha: 0.95, color: '#38bdf8' });
                  if (typeof addFloatText === 'function') addFloatText(db.x - 40, db.y - 120, '💥 龍鱗護盾震碎！8秒暈眩（1.8×傷害）！', '#fde047');
                  pushStage132Comms(s13, 'xiaowu', '小武老師：「太帥啦！！龍鱗護盾碎掉了！趁現在 8 秒暈眩全力輸出！」', 4.5, false);
                } else {
                  if (typeof addFloatText === 'function') addFloatText(db.x - 30, db.y - 110, `⚔️ 彈反命中！龍鱗護盾剩 ${db.shieldLayers} 層！`, '#38bdf8');
                }
              } else {
                if (typeof addFloatText === 'function') addFloatText(b.x, b.y - 30, `💥 -${parryDmg}`, '#fde047');
              }
              consumed = true;
            } else {
              const shieldMult = (db.stunTimer > 0) ? 1.8 : (db.shieldLayers > 0 ? 0.25 : 1.0);
              const dmg = Math.max(12, Math.round((b.dmgMult || 1) * 58 * shieldMult));
              bossRef.hp = Math.max(0, bossRef.hp - dmg);
              db.flash = 0.05;
              s13.sparks.push({ x: b.x, y: b.y, vx: -120 + Math.random() * 80, vy: (Math.random() - 0.5) * 110, life: 0.18, col: db.stunTimer > 0 ? '#fde047' : '#38bdf8' });
              if (!b.pierce) consumed = true;
            }
          }
        }
        if (consumed) s13.playerBullets.splice(i, 1);
      }

      // 4. 🐲 14-1 關底大魔王 AI：魔導機械巨龍（3 階段＋3 層龍鱗護盾＋巨型火球連發＋龍息掃射）
      if (s13.bossEngaged && db && !db.dead && bossRef && !bossRef.dead) {
        const hpPct = bossRef.hp / Math.max(1, bossRef.maxHp);
        const targetPhase = hpPct > 0.65 ? 1 : (hpPct > 0.30 ? 2 : 3);
        if (targetPhase > db.phase) {
          db.phase = targetPhase;
          flashAlpha = Math.max(flashAlpha, 0.35);
          shakeTime = Math.max(shakeTime, 0.4);
          if (db.phase === 2) {
            pushStage132Comms(s13, 'vip', '思進教頭：「可惡！啟動魔導二連火球＋龍息掃射！看你能不能連砍兩刀！」', 5.0, true);
          } else if (db.phase === 3) {
            pushStage132Comms(s13, 'vip', '俊志主任：「最終時空暴走！三連魔導火球＋龍翼旋風全開！別想拿到寒假作業！」', 5.2, true);
          }
        }

        // 更新頂端 Boss 血條 UI
        const hpBar = document.getElementById('bossHpFill');
        const hpTxt = document.getElementById('bossHpText');
        if (hpBar) hpBar.style.width = `${Math.max(0, Math.min(100, hpPct * 100))}%`;
        if (hpTxt) hpTxt.textContent = `${Math.max(0, Math.round(bossRef.hp))} / ${Math.round(bossRef.maxHp)}`;

        if (db.flash > 0) db.flash = Math.max(0, db.flash - dt);
        const targetX = VIEW_W - 210;
        if (db.x > targetX) db.x -= 210 * dt;
        db.animT += edt * (db.stunTimer > 0 ? 2.0 : 5.5);

        if (db.stunTimer > 0) {
          // 破防暈眩期（微幅下墜抖動，不會發射攻擊）
          db.stunTimer = Math.max(0, db.stunTimer - dt);
          db.y += (VIEW_H * 0.56 - db.y) * Math.min(1, dt * 2.5);
          if (db.stunTimer <= 0) {
            db.shieldLayers = db.phase >= 3 ? 2 : 3;
            if (typeof addFloatText === 'function') addFloatText(db.x - 40, db.y - 120, `🛡️ 龍鱗護盾重組（${db.shieldLayers}層）！`, '#38bdf8');
          }
        } else {
          db.hoverT += edt * (db.phase === 3 ? 1.85 : 1.25);
          db.y = VIEW_H * 0.48 + Math.sin(db.hoverT) * 115;

          // (A) 🔥 巨型可彈反魔導火球（Phase 1 單發 / Phase 2 二連發 / Phase 3 三連發！）
          if (db.fireballCharge > 0) {
            db.fireballCharge = Math.max(0, db.fireballCharge - edt);
            if (db.fireballCharge <= 0) {
              db.fireballBurstLeft = db.phase === 1 ? 1 : (db.phase === 2 ? 2 : 3);
              db.fireballBurstGap = 0;
            }
          } else if (db.fireballBurstLeft > 0) {
            db.fireballBurstGap -= edt;
            if (db.fireballBurstGap <= 0) {
              const idx = db.fireballBurstLeft;
              db.fireballBurstLeft--;
              db.fireballBurstGap = db.phase === 2 ? 0.58 : 0.42;
              const ty = leadP ? leadP.y : VIEW_H * 0.5;
              const spreadOy = db.phase === 3 ? ((idx - 2) * 115) : 0;
              const ang = Math.atan2((ty + spreadOy) - (db.y - 18), (leadP ? leadP.x : 220) - (db.x - 115));
              s13.enemyBullets.push({
                x: db.x - 118, y: db.y - 18,
                vx: Math.cos(ang) * 370,
                vy: Math.sin(ang) * 370,
                r: 28,
                color: '#f97316',
                parryable: true,
                isBossBall: true,
                life: 6.0
              });
              if (typeof playSfx === 'function') playSfx('fireball');
            }
          } else {
            db.fireballCd -= edt;
            if (db.fireballCd <= 0) {
              db.fireballCharge = 0.85;
              db.fireballCd = db.phase === 1 ? 3.2 : (db.phase === 2 ? 3.0 : 2.7);
            }
          }

          // (B) 羽翼扇形／旋風彈幕（留出擦彈縫隙，方便集氣開子彈時間）
          db.wingShotCd -= edt;
          if (db.wingShotCd <= 0) {
            db.wingShotCd = db.phase === 3 ? 1.05 : 1.55;
            if (db.phase < 3) {
              const baseAng = Math.atan2((leadP ? leadP.y : VIEW_H * 0.5) - db.y, (leadP ? leadP.x : 200) - db.x);
              for (let k = -3; k <= 3; k++) {
                const a = baseAng + k * 0.16;
                s13.enemyBullets.push({
                  x: db.x - 75, y: db.y - 24,
                  vx: Math.cos(a) * 305,
                  vy: Math.sin(a) * 305,
                  r: 9,
                  color: '#38bdf8',
                  life: 5.5
                });
              }
            } else {
              db.spiralAngle += 0.45;
              for (let k = 0; k < 10; k++) {
                const a = db.spiralAngle + (k / 10) * Math.PI * 2;
                s13.enemyBullets.push({
                  x: db.x - 60, y: db.y,
                  vx: Math.cos(a) * 285,
                  vy: Math.sin(a) * 285,
                  r: 9,
                  color: k % 2 === 0 ? '#38bdf8' : '#c084fc',
                  life: 5.5
                });
              }
            }
          }

          // (C) Phase 2 & 3：⚡ 龍息橫掃雷射
          if (db.phase >= 2) {
            if (db.breathWarn > 0) {
              db.breathWarn = Math.max(0, db.breathWarn - edt);
              if (db.breathWarn <= 0) {
                db.breathFire = 1.65;
                if (typeof playSfx === 'function') playSfx('bossWarn');
              }
            } else if (db.breathFire > 0) {
              db.breathFire = Math.max(0, db.breathFire - edt);
              db.breathY += db.breathDir * 145 * edt;
              for (const p of pList) {
                if (p.x < db.x - 60 && Math.abs(p.y - db.breathY) < 34) {
                  damageStage132Player(p, 135, '命中魔導龍息雷射', s13);
                }
              }
            } else {
              db.breathCd -= edt;
              if (db.breathCd <= 0) {
                db.breathCd = db.phase === 3 ? 4.8 : 6.0;
                db.breathWarn = 1.1;
                db.breathY = Math.random() < 0.5 ? 140 : (VIEW_H - 140);
                db.breathDir = db.breathY < VIEW_H * 0.5 ? 1 : -1;
              }
            }
          }
        }

        // 魔王擊破 → 啟動 14-1 過關彩蛋動畫！
        if (bossRef.hp <= 0) {
          db.dead = true;
          bossRef.dead = true;
          s13.enemyBullets = [];
          s13.wyverns = [];
          s13.prismTurrets = [];
          s13.gargoyles = [];
          if (typeof score !== 'undefined') score += 50000;
          const hpWrap = document.getElementById('bossHpWrap');
          if (hpWrap) hpWrap.style.display = 'none';
          if (vcs) {
            vcs.active = true;
            vcs.t = 0;
            vcs.dragonY = db.y;
            vcs.chuteX = db.x - 20;
            vcs.chuteY = Math.max(95, db.y - 90);
          }
          if (typeof playSfx === 'function') playSfx('ult');
          flashAlpha = Math.max(flashAlpha, 0.72);
          shakeTime = Math.max(shakeTime, 0.9);
          pushStage132Comms(s13, 'xiaowu', '小武老師：「我的寒假作業掉了一本在遠方的 14-2 蒸汽時計塔啦！快追！」', 5.2, false);
        }
      }

      // 5. 敵彈移動 ＋ 緊湊受擊判定(16px) ＋ ⚡ 擦彈集氣(58px)
      for (let i = (s13.enemyBullets || []).length - 1; i >= 0; i--) {
        const eb = s13.enemyBullets[i];
        eb.life = (eb.life || 5) - edt;
        eb.x += eb.vx * edt;
        eb.y += eb.vy * edt;
        if (eb.life <= 0 || eb.x < -80 || eb.x > VIEW_W + 80 || eb.y < -80 || eb.y > VIEW_H + 80) {
          s13.enemyBullets.splice(i, 1); continue;
        }
        let hit = false;
        for (const p of pList) {
          const dist = Math.hypot(p.x - eb.x, p.y - eb.y);
          if (dist < (eb.r || 10) + 16) {
            damageStage132Player(p, eb.isBossBall ? 155 : 115, eb.parryable ? '命中巨型魔導火球' : '命中魔導彈幕', s13);
            hit = true;
            break;
          } else if (!eb._grazed && dist < (eb.r || 10) + 58) {
            // ⚡ 擦彈判定成功！
            eb._grazed = true;
            s13.grazeCount = (s13.grazeCount || 0) + 1;
            if (!inBulletTime) {
              s13.bulletTimeGauge = Math.min(100, (s13.bulletTimeGauge || 0) + 8);
            }
            p.grazeFxTimer = 0.24;
            if (typeof score !== 'undefined') score += 120;
            for (let k = 0; k < 4; k++) {
              s13.sparks.push({
                x: (p.x + eb.x) * 0.5,
                y: (p.y + eb.y) * 0.5,
                vx: (Math.random() - 0.5) * 180,
                vy: (Math.random() - 0.5) * 180,
                life: 0.22,
                col: '#38bdf8'
              });
            }
            if ((p._grazeTextCd || 0) <= 0) {
              p._grazeTextCd = 0.45;
              if (typeof addFloatText === 'function') addFloatText(p.x, p.y - 44, '⚡擦彈 +8%', '#7dd3fc');
            }
          }
        }
        if (hit) s13.enemyBullets.splice(i, 1);
      }

      return true;
    }
