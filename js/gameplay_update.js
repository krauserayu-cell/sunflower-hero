/* js/gameplay_update.js — 主更新迴圈、物理移動、敵人與魔王 AI、投射物彈道引擎、隱藏密室 */
'use strict';

    /* ================================================================
       SECTION 9: 主遊戲更新迴圈 (update)
       ================================================================ */
    function update(dt) {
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
        const maxSpeed = inUnderwaterSection ? Math.round(rawMaxSpeed * 0.74) : rawMaxSpeed;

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
          for (const plat of platforms) {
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
        if (ba.fromMid) {
          if (ba.x < camX - 200 || ba.x > camX + VIEW_W + 240) {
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

