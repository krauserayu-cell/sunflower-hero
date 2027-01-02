/* js/render.js — Canvas 完整渲染引擎（背景、地標、關卡、角色、1x4武器、特效） */
'use strict';

    /* ================================================================
       SECTION 10: 渲染系統 (drawBackground, drawLevel, drawEntities, render)
       ================================================================ */

    /* ================================================================
       🎬 第 36 關（9-4）專屬過場資源管理器：mp3/9-4help.mp3 ＋ 1×4 揮手／哭哭精靈圖智慧去背載入
       ================================================================ */
    if (!window._w94AssetsReady) {
      window._w94AssetsReady = true;
      window._w94HelpAudio = null;
      window._w94Sheets = { hi: null, cry: null, full: null };

      window.preloadW94HelpBgm = function () {
        if (window._w94HelpAudio) return window._w94HelpAudio;
        try {
          const au = new Audio('mp3/9-4help.mp3');
          au.preload = 'auto';
          au.loop = false;
          au.volume = 0.86;
          au.setAttribute('playsinline', '');
          au.addEventListener('error', () => {
            if (!au._triedRoot) {
              au._triedRoot = true;
              au.src = '/mp3/9-4help.mp3';
              au.load();
            }
          });
          window._w94HelpAudio = au;
        } catch (e) {
          window._w94HelpAudio = null;
        }
        return window._w94HelpAudio;
      };

      window.playW94HelpBgm = function () {
        if (typeof isMuted !== 'undefined' && isMuted) return;
        const au = window.preloadW94HelpBgm();
        if (!au) return;
        try {
          au.currentTime = 0;
          au.volume = 0.86;
          const pr = au.play();
          if (pr && typeof pr.catch === 'function') {
            pr.catch(() => {
              // 若瀏覽器暫時阻擋自動播放，監聽下一次點擊補播
              if (!window._w94UnlockBound) {
                window._w94UnlockBound = true;
                const retry = () => {
                  window._w94UnlockBound = false;
                  document.removeEventListener('pointerdown', retry);
                  if (gameState === 'castleEnd' && currentStage === 36 && castleEnding.phase === 'tribute' && !(typeof isMuted !== 'undefined' && isMuted)) {
                    const tNow = castleEnding.ayuElapsed || 0;
                    if (tNow < 16.0 && au.paused) {
                      try {
                        if (au.readyState >= 1 && isFinite(au.duration) && tNow < au.duration) au.currentTime = tNow;
                        au.play().catch(() => {});
                      } catch (e) {}
                    }
                  }
                };
                document.addEventListener('pointerdown', retry, { once: true });
              }
            });
          }
        } catch (e) {}
      };

      window.stopW94HelpBgm = function () {
        if (window._w94HelpAudio) {
          try {
            window._w94HelpAudio.pause();
            window._w94HelpAudio.currentTime = 0;
          } catch (e) {}
        }
      };

      // 智慧去背：若四角均為不透明純黑，執行外圍連通 BFS/DFS 去背（並柔化邊緣暗暈），透明 PNG 則完全原樣保留！
      window.prepareW94Sheet = function (img, cols) {
        let source = img;
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (w > 0 && h > 0) {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(img, 0, 0);
            const id = g.getImageData(0, 0, w, h);
            const d = id.data;
            const isOpaqueDark = (x, y) => {
              const i = (y * w + x) * 4;
              return d[i + 3] > 235 && d[i] < 20 && d[i + 1] < 20 && d[i + 2] < 20;
            };
            if (isOpaqueDark(0, 0) && isOpaqueDark(w - 1, 0) && isOpaqueDark(0, h - 1) && isOpaqueDark(w - 1, h - 1)) {
              const total = w * h;
              const vis = new Uint8Array(total);
              const stack = new Int32Array(total);
              let sp = 0;
              const push = (p) => {
                if (!vis[p]) { vis[p] = 1; stack[sp++] = p; }
              };
              for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
              for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }
              while (sp > 0) {
                const p = stack[--sp];
                const i = p * 4;
                const r = d[i], gr = d[i + 1], b = d[i + 2];
                const mx = Math.max(r, gr, b);
                if (mx < 26) {
                  d[i + 3] = 0;
                  const px = p % w;
                  const py = (p - px) / w;
                  if (px > 0) push(p - 1);
                  if (px < w - 1) push(p + 1);
                  if (py > 0) push(p - w);
                  if (py < h - 1) push(p + w);
                } else if (mx < 48) {
                  // 輕微柔化外圍極暗邊緣避免黑框鋸齒
                  d[i + 3] = Math.round(d[i + 3] * ((mx - 26) / 22));
                }
              }
              g.putImageData(id, 0, 0);
              source = c;
            }
          }
        } catch (e) {}

        if (typeof analyzeSpriteSheet === 'function') {
          return analyzeSpriteSheet(source, cols);
        }
        const cw = Math.floor((source.width || img.naturalWidth) / cols);
        const ch = source.height || img.naturalHeight;
        const frames = [];
        for (let k = 0; k < cols; k++) frames.push({ sx: k * cw, sy: 0, sw: cw, sh: ch });
        return { img: source, frames };
      };

      window.ensureW94SpritesLoaded = function () {
        const loadOne = (key, relPath, rootPath, isSheet) => {
          if (window._w94Sheets[key]) return;
          window._w94Sheets[key] = 'loading';
          const im = new Image();
          im.onload = () => {
            window._w94Sheets[key] = isSheet ? window.prepareW94Sheet(im, 4) : im;
          };
          im.onerror = () => {
            if (!im._triedRoot) {
              im._triedRoot = true;
              im.src = rootPath;
            } else {
              window._w94Sheets[key] = 'error';
            }
          };
          im.src = relPath;
        };
        loadOne('hi',   'img/sheets/tea_ayu_hi.png',  '/img/sheets/tea_ayu_hi.png',  true);
        loadOne('cry',  'img/sheets/tea_ayu_cry.png', '/img/sheets/tea_ayu_cry.png', true);
        loadOne('full', 'img/tea_ayu_full.png',       '/img/tea_ayu_full.png',       false);
      };
    }


    /* ================================================================
       🌴 第 37 關（10-1）魂斗羅豪華美術資源管理器：
       - img/bg/stage10_1.jpg（叢林瀑布視差捲動背景）
       - img/wall_boss.png（重裝藍鋼要塞防禦牆去背圖）
       - img/sheets/capsule_sheet.png（飛天武器膠囊 1×4 3D 精靈圖）
       - img/sheets/guns_sheet.png（N/M/S/L 四大神槍 1×4 動態持槍精靈圖）
       ================================================================ */
    if (!window._w10AssetsReady) {
      window._w10AssetsReady = true;
      window._w10Assets = { bg: null, bg2: null, bg3: null, bg4: null, wallBoss: null, baseCore: null, waterfallBoss: null, alienHeart: null, capsule: null, guns: null, turret: null };

      // 智慧邊緣去背：透明 PNG 原樣保留；若誤存成純白或純黑不透明背景，自動從外圍連通去背！
      window.cleanW10Cutout = function (img) {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (!w || !h) return img;
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0);
          const id = g.getImageData(0, 0, w, h);
          const d = id.data;
          const pxAt = (x, y) => {
            const i = (y * w + x) * 4;
            return [d[i], d[i + 1], d[i + 2], d[i + 3]];
          };
          const corners = [pxAt(0, 0), pxAt(w - 1, 0), pxAt(0, h - 1), pxAt(w - 1, h - 1)];
          const allWhite = corners.every(([r, gr, b, a]) => a > 235 && r > 238 && gr > 238 && b > 238);
          const allBlack = corners.every(([r, gr, b, a]) => a > 235 && r < 20 && gr < 20 && b < 20);
          if (!allWhite && !allBlack) return img;

          const total = w * h;
          const vis = new Uint8Array(total);
          const stack = new Int32Array(total);
          let sp = 0;
          const push = (p) => { if (!vis[p]) { vis[p] = 1; stack[sp++] = p; } };
          for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
          for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }
          while (sp > 0) {
            const p = stack[--sp];
            const i = p * 4;
            const r = d[i], gr = d[i + 1], b = d[i + 2];
            const match = allWhite ? (r > 232 && gr > 232 && b > 232) : (r < 26 && gr < 26 && b < 26);
            const soft  = allWhite ? (r > 212 && gr > 212 && b > 212) : (r < 46 && gr < 46 && b < 46);
            if (match) {
              d[i + 3] = 0;
              const px = p % w, py = (p - px) / w;
              if (px > 0) push(p - 1);
              if (px < w - 1) push(p + 1);
              if (py > 0) push(p - w);
              if (py < h - 1) push(p + w);
            } else if (soft) {
              const frac = allWhite ? (232 - Math.min(r, gr, b)) / 20 : (Math.max(r, gr, b) - 26) / 20;
              d[i + 3] = Math.round(d[i + 3] * Math.max(0, Math.min(1, frac)));
            }
          }
          g.putImageData(id, 0, 0);
          return c;
        } catch (e) {
          return img;
        }
      };

      window.ensureW10AssetsLoaded = function () {
      if (!window._w12Assets) {
        const mkImg = (src) => { const im = new Image(); im.src = src; return im; };
        window._w12Assets = {
          bg: mkImg('img/bg/bg_jungle_ruins.jpg'),
          scout: mkImg('img/enemies/jungle_scout_1x4.png'),
          shield: mkImg('img/enemies/shield_soldier_1x4.png'),
          para: mkImg('img/enemies/paratrooper_1x4.png'),
          tankBoss: mkImg('img/enemies/boss_jungle_tank_1x4.png'),
          crateUp: mkImg('img/props/crate_up.png'),
          oilBarrel: mkImg('img/props/oil_barrel.png'),
          vipStand: mkImg('img/props/vip_stand.jpg'),
          rifle: mkImg('img/weapons/rifle_lv1.png'),
          grenade: mkImg('img/weapons/grenade.png'),
          bgRiver: mkImg('img/bg/bg_river_bridge.jpg'),
          slugTank: mkImg('img/props/slug_tank_1x4.png'),
          slugCannon: mkImg('img/weapons/slug_cannon_1x4.png'),
          bunkerMg: mkImg('img/props/bunker_mg.png'),
          armoredJeep: mkImg('img/enemies/armored_jeep_1x4.png'),
          bossChopper: mkImg('img/enemies/boss_chopper_1x4.png'),
          yichenTied: mkImg('img/hostages/yichen_tied_1x4.png'),
          yichenRun: mkImg('img/hostages/yichen_run_1x4.png'),
          zongshengTied: mkImg('img/hostages/zongsheng_tied_1x4.png'),
          zongshengRun: mkImg('img/hostages/zongsheng_run_1x4.png'),
          xiaowuTied: mkImg('img/hostages/xiaowu_tied_1x4.png'),
          rpgSoldier: mkImg('img/enemies/rpg_soldier_1x4.png')
        };
        const mkFallbackImg = (paths) => {
          const im = new Image();
          let pi = 0;
          im.onerror = () => {
            pi++;
            if (pi < paths.length) im.src = paths[pi];
          };
          im.src = paths[0];
          return im;
        };
        window._w12Assets.mandarinBook = mkFallbackImg(['img/enemies/mandarin_book.png', 'img/sheets/mandarin_book.png', 'img/mandarin_book.png']);
        window._w12Assets.runawayPage  = mkFallbackImg(['img/enemies/runaway_page.png', 'img/sheets/runaway_page.png', 'img/runaway_page.png']);
        window._w12Assets.inkCannon    = mkFallbackImg(['img/enemies/ink_cannon_soldier.png', 'img/sheets/ink_cannon_soldier.png', 'img/ink_cannon_soldier.png']);
        window._w12Assets.stampSoldier = mkFallbackImg(['img/enemies/stamp_soldier.png', 'img/sheets/stamp_soldier.png', 'img/stamp_soldier.png']);
        window._w12Assets.bgRuinCore   = mkFallbackImg(['img/bg/ruin_core.jpg', 'img/sheets/ruin_core.jpg', 'img/ruin_core.jpg', 'img/bg/ruin_core.png']);
        window._w12Assets.bgRuinEscape = mkFallbackImg(['img/bg/bg_ruin_escape.jpg', 'img/bg_ruin_escape.jpg', 'img/sheets/bg_ruin_escape.jpg', 'img/bg/bg_ruin_escape.png']);
        window._w12Assets.bossDrillPursuer = mkFallbackImg(['img/enemies/boss_drill_pursuer_1x4.png', 'img/sheets/boss_drill_pursuer_1x4.png', 'img/boss_drill_pursuer_1x4.png']);
        window._w12Assets.sealStamp    = mkFallbackImg(['img/props/seal_stamp.png', 'img/sheets/seal_stamp.png', 'img/seal_stamp.png']);
        window._w12Assets.boulder1x8 = mkFallbackImg(['img/props/boulder_1x8.png', 'img/sheets/boulder_1x8.png', 'img/boulder_1x8.png', '/img/props/boulder_1x8.png']);
        window._w12Assets.missileHoming1x8 = mkFallbackImg(['img/weapons/missile_homing_1x8.png', 'img/sheets/missile_homing_1x8.png', 'img/props/missile_homing_1x8.png', 'img/missile_homing_1x8.png', '/img/weapons/missile_homing_1x8.png']);
        window._drawW12Sprite1x8 = function(img, frameIdx, drawW, fallbackAspect, isFlash) {
          if (!img || !img.complete || !img.naturalWidth) return false;
          if (!img._w12Frames8) {
            let frames = null;
            if (typeof analyzeSpriteSheet === 'function') {
              try {
                const info = analyzeSpriteSheet(img, 8);
                if (info && Array.isArray(info.frames) && info.frames.length === 8 && info.frames[0] && info.frames[0].cropped) {
                  frames = info.frames;
                }
              } catch (e) {}
            }
            if (!frames) {
              const cw = img.naturalWidth / 8;
              const ch = img.naturalHeight;
              const sh = Math.min(ch, cw * (fallbackAspect || 1.0));
              const sy = Math.max(0, (ch - sh) * 0.5);
              frames = [];
              for (let i = 0; i < 8; i++) frames.push({ sx: i * cw, sy, sw: cw, sh });
            }
            img._w12Frames8 = frames;
          }
          const fr = img._w12Frames8[((frameIdx % 8) + 8) % 8];
          if (!fr) return false;
          const dH = drawW * (fr.sh / Math.max(1, fr.sw));
          if (isFlash) {
            if (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
            else ctx.filter = 'brightness(2.2)';
          }
          ctx.drawImage(img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -dH * 0.5, drawW, dH);
          return true;
        };
      }

        const loadSeq = (key, paths, mode) => {
          if (window._w10Assets[key]) return;
          window._w10Assets[key] = 'loading';
          let idx = 0;
          const tryNext = () => {
            if (idx >= paths.length) { window._w10Assets[key] = 'error'; return; }
            const im = new Image();
            im.onload = () => {
              if (mode === 'bg') {
                window._w10Assets[key] = im;
              } else if (mode === 'cutout') {
                window._w10Assets[key] = window.cleanW10Cutout(im);
              } else if (mode === 'sheet4') {
                const cleaned = window.cleanW10Cutout(im);
                if (typeof analyzeSpriteSheet === 'function') {
                  window._w10Assets[key] = analyzeSpriteSheet(cleaned, 4);
                } else {
                  const cw = Math.floor((cleaned.width || im.naturalWidth) / 4);
                  const ch = cleaned.height || im.naturalHeight;
                  window._w10Assets[key] = {
                    img: cleaned,
                    frames: [0, 1, 2, 3].map((k) => ({ sx: k * cw, sy: 0, sw: cw, sh: ch }))
                  };
                }
              }
            };
            im.onerror = () => { idx++; tryNext(); };
            im.src = paths[idx];
          };
          tryNext();
        };

        loadSeq('bg',       ['img/bg/stage10_1.jpg', 'img/stage10_1.jpg', '/img/bg/stage10_1.jpg', 'img/bg/stage10_1.png'], 'bg');
        loadSeq('wallBoss', ['img/wall_boss.png', 'img/bg/wall_boss.png', '/img/wall_boss.png'], 'cutout');
        loadSeq('capsule',  ['img/sheets/capsule_sheet.png', '/img/sheets/capsule_sheet.png', 'img/capsule_sheet.png'], 'sheet4');
        loadSeq('guns',     ['img/sheets/guns_sheet.png', '/img/sheets/guns_sheet.png', 'img/guns_sheet.png'], 'sheet4');
        loadSeq('turret',   ['img/sheets/turret_sheet.png', '/img/sheets/turret_sheet.png', 'img/turret_sheet.png'], 'sheet4');
        loadSeq('bg2',      ['img/bg/stage10_2.jpg', 'img/stage10_2.jpg', '/img/bg/stage10_2.jpg', 'img/bg/stage10_2.png'], 'bg');
        loadSeq('baseCore', ['img/sheets/base_core_boss.png', '/img/sheets/base_core_boss.png', 'img/base_core_boss.png'], 'sheet4');
        loadSeq('bg3',      ['img/bg/stage10_3.jpg', 'img/stage10_3.jpg', '/img/bg/stage10_3.jpg', 'img/bg/stage10_3.png'], 'bg');
        loadSeq('waterfallBoss', ['img/sheets/waterfall_boss.png', '/img/sheets/waterfall_boss.png', 'img/waterfall_boss.png'], 'sheet4');
        loadSeq('bg4',           ['img/bg/stage10_4.jpg', 'img/stage10_4.jpg', '/img/bg/stage10_4.jpg', 'img/bg/stage10_4.png'], 'bg');
        loadSeq('alienHeart',    ['img/sheets/alien_heart_boss.png', '/img/sheets/alien_heart_boss.png', 'img/alien_heart_boss.png'], 'sheet4');
        loadSeq('bg11_1',        ['img/bg/stage11_1.jpg', 'img/stage11_1.jpg', '/img/bg/stage11_1.jpg', 'img/bg/stage11_1.png'], 'bg');
        loadSeq('snowTank',      ['img/sheets/snow_tank.png', '/img/sheets/snow_tank.png', 'img/snow_tank.png'], 'sheet4');
        loadSeq('ufoBoss',       ['img/sheets/ufo_boss.png', '/img/sheets/ufo_boss.png', 'img/ufo_boss.png'], 'sheet4');
        loadSeq('bg11_2',        ['img/bg/stage11_2.jpg', 'img/stage11_2.jpg', '/img/bg/stage11_2.jpg', 'img/bg/stage11_2.png'], 'bg');
        loadSeq('flameMecha',    ['img/sheets/flame_mecha_boss.png', '/img/sheets/flame_mecha_boss.png', 'img/flame_mecha_boss.png'], 'sheet4');
        loadSeq('bg11_3',        ['img/bg/stage11_3.jpg', 'img/stage11_3.jpg', '/img/bg/stage11_3.jpg', 'img/bg/stage11_3.png'], 'bg');
        loadSeq('hangarBoss',    ['img/sheets/hangar_boss.png', '/img/sheets/hangar_boss.png', 'img/hangar_boss.png'], 'sheet4');
        loadSeq('bg11_4',        ['img/bg/stage11_4.jpg', 'img/stage11_4.jpg', '/img/bg/stage11_4.jpg', 'img/bg/stage11_4.png'], 'bg');
        loadSeq('hiveHeart',     ['img/sheets/hive_heart_boss.png', '/img/sheets/hive_heart_boss.png', 'img/hive_heart_boss.png'], 'sheet4');
      };
    }

    // 天空雲朵隨機外觀配置（從 cloud_1.png / cloud_2.png 1×4 表情精靈圖隨機挑選）
    let skyCloudSeeds = [];
    function initSkyCloudSeeds() {
      skyCloudSeeds = [];
      for (let i = 0; i < 12; i++) {
        skyCloudSeeds.push({
          sheetPick: Math.floor(Math.random() * 100),
          framePick: Math.floor(Math.random() * 4),
          scale: 0.88 + Math.random() * 0.34,
          bobPhase: Math.random() * Math.PI * 2,
          exprOffset: Math.random() * 6
        });
      }
    }
    initSkyCloudSeeds();

    function drawSkyCloudSprite(cx, cy, idx, nowSec, targetH = 86, alpha = 1) {
      if (!spriteCache.clouds || spriteCache.clouds.length === 0) return false;
      if (!skyCloudSeeds.length) initSkyCloudSeeds();
      const seed = skyCloudSeeds[idx % skyCloudSeeds.length];
      const sheet = spriteCache.clouds[seed.sheetPick % spriteCache.clouds.length];
      if (!sheet || !sheet.frames || sheet.frames.length === 0) return false;

      // 每隔數秒輕微切換表情，讓天空雲朵更生動活潑
      const exprShift = Math.floor((nowSec + seed.exprOffset) / 4.2);
      const fIdx = (seed.framePick + exprShift) % sheet.frames.length;
      const fr = sheet.frames[fIdx];
      const drawH = targetH * seed.scale;
      const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
      const bobY = Math.sin(nowSec * 1.5 + seed.bobPhase) * 5;

      ctx.save();
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, cx - drawW * 0.5, cy - drawH * 0.5 + bobY, drawW, drawH);
      ctx.restore();
      return true;
    }

    function getLandmarkAsset(roleOrKey) {
      const desiredKey = (roleOrKey === 'start' || roleOrKey === 'end')
        ? currentLandmarks[roleOrKey]
        : (roleOrKey || 'stage');
      if (spriteCache.landmarks && spriteCache.landmarks[desiredKey]) {
        return { cfg: CAMPUS_LANDMARKS[desiredKey], sheet: spriteCache.landmarks[desiredKey] };
      }
      if (spriteCache.stage) {
        return { cfg: CAMPUS_LANDMARKS.stage, sheet: spriteCache.stage };
      }
      for (const k of LANDMARK_KEYS) {
        if (spriteCache.landmarks && spriteCache.landmarks[k]) {
          return { cfg: CAMPUS_LANDMARKS[k], sheet: spriteCache.landmarks[k] };
        }
      }
      return null;
    }

    function drawCampusLandmark(roleOrKey, drawX, targetH = null) {
      const asset = getLandmarkAsset(roleOrKey);
      if (!asset || !asset.sheet || !asset.sheet.frames || !asset.sheet.frames[0]) return false;
      const { cfg, sheet } = asset;
      const fr = sheet.frames[0];
      const baseH = targetH || (roleOrKey === 'end' ? cfg.endH : cfg.startH);
      const drawH = fr.cropped ? baseH : Math.round(baseH / (cfg.uncropH || 0.72));
      const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
      const drawY = fr.cropped
        ? (GROUND_Y - drawH + (cfg.sink || 4))
        : (GROUND_Y - Math.round(drawH * (cfg.uncropB || 0.86)) + (cfg.sink || 4));
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, drawX, drawY, drawW, drawH);
      ctx.restore();
      return true;
    }

    function drawSchoolStage(drawX, targetH = 240) {
      return drawCampusLandmark('stage', drawX, targetH);
    }

    function drawFallbackBrickCastle(x, y, w, h, label = '') {
      ctx.save();
      ctx.fillStyle = label ? '#b91c1c' : '#c84c0c';
      ctx.strokeStyle = '#2a0a06';
      ctx.lineWidth = 3.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (!label) {
        const cols = Math.max(3, Math.floor(w / 36));
        for (let b = 0; b < cols; b++) {
          ctx.fillRect(x + b * (w / cols) + 4, y - 20, 24, 20);
          ctx.strokeRect(x + b * (w / cols) + 4, y - 20, 24, 20);
        }
      }
      ctx.fillStyle = '#0f172a';
      const doorR = Math.min(42, w * 0.22);
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h - doorR * 1.45, doorR, Math.PI, 0);
      ctx.lineTo(x + w * 0.5 + doorR, y + h);
      ctx.lineTo(x + w * 0.5 - doorR, y + h);
      ctx.closePath();
      ctx.fill();
      if (label) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 18, y + 20, w - 36, 36);
        ctx.strokeRect(x + 18, y + 20, w - 36, 36);
        ctx.fillStyle = '#2a0a06';
        ctx.font = '900 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x + w * 0.5, y + 45);
      }
      ctx.restore();
    }

    // 隨機樹木外觀種子（使用 img/sheets/prop_trees.png 1×4 精靈圖）
    let propTreeSeeds = [];
    function initPropTreeSeeds() {
      propTreeSeeds = [];
      for (let i = 0; i < 32; i++) {
        propTreeSeeds.push({
          frameIdx: Math.floor(Math.random() * 4),
          scale: 0.88 + Math.random() * 0.28,
          flip: Math.random() < 0.5 ? -1 : 1
        });
      }
    }
    initPropTreeSeeds();

    function drawPropTree(cx, baseY, seedIdx, targetH = 128, alpha = 1) {
      const ts = spriteCache.trees;
      if (!ts || !ts.frames || ts.frames.length === 0) return false;
      if (!propTreeSeeds.length) initPropTreeSeeds();
      const idx = ((seedIdx % propTreeSeeds.length) + propTreeSeeds.length) % propTreeSeeds.length;
      const seed = propTreeSeeds[idx];
      const fr = ts.frames[seed.frameIdx % ts.frames.length];
      const drawH = Math.round(targetH * seed.scale);
      const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
      ctx.save();
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(cx, baseY + 4);
      ctx.scale(seed.flip, 1);
      ctx.drawImage(ts.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      return true;
    }

    // 隨機背景山坡外觀種子（使用 img/sheets/mom.png 1×4 精靈去背圖）
    let propHillSeeds = [];
    function initPropHillSeeds() {
      propHillSeeds = [];
      for (let i = 0; i < 32; i++) {
        propHillSeeds.push({
          frameIdx: Math.floor(Math.random() * 4),
          scale: 0.88 + Math.random() * 0.26,
          flip: Math.random() < 0.5 ? -1 : 1
        });
      }
    }
    initPropHillSeeds();

    function drawPropHill(cx, baseY, seedIdx, maxH = 225, alpha = 1) {
      const hs = spriteCache.hills;
      if (!hs || !hs.frames || hs.frames.length === 0) return false;
      if (!propHillSeeds.length) initPropHillSeeds();
      const idx = ((seedIdx % propHillSeeds.length) + propHillSeeds.length) % propHillSeeds.length;
      const seed = propHillSeeds[idx];
      const fr = hs.frames[seed.frameIdx % hs.frames.length];
      const relH = fr.sh / Math.max(1, hs.maxFrameH || fr.sh);
      const drawH = Math.round(maxH * relH * seed.scale);
      const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
      ctx.save();
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(cx, baseY + 3);
      ctx.scale(seed.flip, 1);
      ctx.drawImage(hs.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      return true;
    }

    function drawBackground(nowSec = 0) {
      if (typeof isPkArenaStage === 'function' && isPkArenaStage() && typeof drawPartyPkArenaBg === 'function') {
        drawPartyPkArenaBg(nowSec);
        return;
      }

      if (currentStage === 53 && typeof drawStage14_1Bg === 'function') { drawStage14_1Bg(nowSec); return; }
      if (currentStage === 52 && typeof drawStage13_4Bg === 'function') { drawStage13_4Bg(nowSec); return; }
      if (currentStage === 51 && typeof drawStage13_3Bg === 'function') { drawStage13_3Bg(nowSec); return; }
      if (currentStage === 50 && typeof drawStage13_2Bg === 'function') { drawStage13_2Bg(nowSec); return; }
      if (currentStage === 49 && typeof drawStage13_1Bg === 'function') { drawStage13_1Bg(nowSec); return; }
      if (currentStage === 48) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        const bg124 = (window._w12Assets && window._w12Assets.bgRuinEscape instanceof Image && window._w12Assets.bgRuinEscape.naturalWidth) ? window._w12Assets.bgRuinEscape : null;
        if (bg124) {
          const sc = Math.max(VIEW_H / bg124.naturalHeight, VIEW_W / bg124.naturalWidth);
          const dW = Math.ceil(bg124.naturalWidth * sc), dH = Math.ceil(bg124.naturalHeight * sc);
          const scr = camX * 0.35, tIdx = Math.floor(scr / dW), stX = -(scr - tIdx * dW);
          for (let k = -1; k <= 2; k++) {
            const tx = stX + k * dW; if (tx > VIEW_W || tx + dW < 0) continue;
            ctx.save();
            ctx.drawImage(bg124, tx, 0, dW + 1, dH);
            ctx.restore();
          }
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          g.addColorStop(0, '#1c1018'); g.addColorStop(0.6, '#431407'); g.addColorStop(1, '#0f172a');
          ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }
        return;
      }
      if (currentStage === 47) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        const bg123 = (window._w12Assets && window._w12Assets.bgRuinCore instanceof Image && window._w12Assets.bgRuinCore.naturalWidth) ? window._w12Assets.bgRuinCore : null;
        if (bg123) {
          const scale = Math.max(VIEW_H / bg123.naturalHeight, VIEW_W / bg123.naturalWidth);
          const drawW = Math.ceil(bg123.naturalWidth * scale);
          const drawH = Math.ceil(bg123.naturalHeight * scale);
          const scroll = camX * 0.22;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg123, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg123, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(18, 12, 28, 0.22)');
          ov.addColorStop(1, 'rgba(12, 8, 22, 0.34)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        } else {
          const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          sky.addColorStop(0, '#140c24');
          sky.addColorStop(0.45, '#2b193d');
          sky.addColorStop(0.8, '#3f2222');
          sky.addColorStop(1, '#1c1218');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          const orbX = 960 - (camX * 0.04) % 300;
          const og = ctx.createRadialGradient(orbX, 200, 16, orbX, 200, 180);
          og.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
          og.addColorStop(0.5, 'rgba(225, 29, 72, 0.28)');
          og.addColorStop(1, 'rgba(225, 29, 72, 0)');
          ctx.fillStyle = og;
          ctx.beginPath(); ctx.arc(orbX, 200, 180, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save();
        const glyphs = ['文', '墨', '書', '印', '優', '道'];
        ctx.font = '900 22px "DFKai-SB", "BiauKai", serif';
        ctx.textAlign = 'center';
        for (let gi = 0; gi < 8; gi++) {
          const gx = ((gi * 210 + 90 - camX * 0.16) % (VIEW_W + 160) + (VIEW_W + 160)) % (VIEW_W + 160) - 80;
          const gy = 110 + (gi % 3) * 115 + Math.sin(nowSec * 1.4 + gi) * 16;
          ctx.fillStyle = `rgba(253, 224, 71, ${0.14 + 0.08 * Math.sin(nowSec * 2.2 + gi)})`;
          ctx.fillText(glyphs[gi % glyphs.length], gx, gy);
        }
        ctx.restore();
        return;
      }

      if (currentStage === 46) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        const bg122 = (window._w12Assets && window._w12Assets.bgRiver instanceof Image && window._w12Assets.bgRiver.naturalWidth) ? window._w12Assets.bgRiver : null;
        if (bg122) {
          const scale = Math.max(VIEW_H / bg122.naturalHeight, VIEW_W / bg122.naturalWidth);
          const drawW = Math.ceil(bg122.naturalWidth * scale);
          const drawH = Math.ceil(bg122.naturalHeight * scale);
          const scroll = camX * 0.24;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg122, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg122, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
        } else {
          const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          sky.addColorStop(0, '#3b1c32');
          sky.addColorStop(0.38, '#9a3412');
          sky.addColorStop(0.68, '#f59e0b');
          sky.addColorStop(1, '#1e3a5f');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          const sunX = 940 - (camX * 0.03) % 240;
          const sunG = ctx.createRadialGradient(sunX, 175, 18, sunX, 175, 145);
          sunG.addColorStop(0, '#fef9c3');
          sunG.addColorStop(0.45, 'rgba(251, 146, 60, 0.72)');
          sunG.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = sunG;
          ctx.beginPath(); ctx.arc(sunX, 175, 145, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = '#431407';
          ctx.beginPath();
          ctx.moveTo(0, GROUND_Y);
          const mStep = 240;
          const mOff = -(camX * 0.14) % mStep;
          for (let mx = mOff - mStep; mx <= VIEW_W + mStep; mx += mStep) {
            ctx.lineTo(mx + 60, 240);
            ctx.lineTo(mx + 140, 295);
            ctx.lineTo(mx + 200, 210);
            ctx.lineTo(mx + mStep, 340);
          }
          ctx.lineTo(VIEW_W, GROUND_Y);
          ctx.closePath();
          ctx.fill();

          for (let wf = 0; wf < 3; wf++) {
            const wx = ((wf * 480 + 180 - camX * 0.22) % (VIEW_W + 260) + (VIEW_W + 260)) % (VIEW_W + 260) - 90;
            const wg = ctx.createLinearGradient(wx, 235, wx, GROUND_Y);
            wg.addColorStop(0, 'rgba(254, 243, 199, 0.62)');
            wg.addColorStop(0.5, 'rgba(125, 211, 252, 0.45)');
            wg.addColorStop(1, 'rgba(56, 189, 248, 0.18)');
            ctx.fillStyle = wg;
            ctx.fillRect(wx, 235, 62, GROUND_Y - 235);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            const fl = (nowSec * 150) % 34;
            for (let fy = 235; fy < GROUND_Y; fy += 34) {
              ctx.fillRect(wx + 10, fy + fl, 9, 14);
              ctx.fillRect(wx + 38, fy + ((fl + 17) % 34), 8, 12);
            }
          }

          const trussW = 220;
          const tOff = -(camX * 0.45) % trussW;
          ctx.save();
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
          ctx.lineWidth = 7;
          for (let tx = tOff - trussW; tx < VIEW_W + trussW; tx += trussW) {
            ctx.strokeRect(tx, GROUND_Y - 190, trussW, 190);
            ctx.beginPath();
            ctx.moveTo(tx, GROUND_Y);
            ctx.lineTo(tx + trussW * 0.5, GROUND_Y - 190);
            ctx.lineTo(tx + trussW, GROUND_Y);
            ctx.stroke();
          }
          ctx.restore();
        }
        return;
      }

      if (currentStage === 45) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        const bg121 = (window._w12Assets && window._w12Assets.bg instanceof Image && window._w12Assets.bg.naturalWidth) ? window._w12Assets.bg : null;
        if (bg121) {
          const scale = Math.max(VIEW_H / bg121.naturalHeight, VIEW_W / bg121.naturalWidth);
          const drawW = Math.ceil(bg121.naturalWidth * scale);
          const drawH = Math.ceil(bg121.naturalHeight * scale);
          const scroll = camX * 0.25;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg121, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg121, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(10, 28, 16, 0.16)');
          ov.addColorStop(1, 'rgba(6, 18, 10, 0.26)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          g.addColorStop(0, '#0f291e');
          g.addColorStop(1, '#1e4620');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }
        return;
      }

      if (currentStage === 44) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        // 🧬 第 44 關（11-4）專屬異形巢穴・最終母巢背景 img/bg/stage11_4.jpg（無縫鏡像視差捲動！）
        const bg114 = (window._w10Assets && window._w10Assets.bg11_4 instanceof Image && window._w10Assets.bg11_4.naturalWidth) ? window._w10Assets.bg11_4 : null;
        if (bg114) {
          const scale = Math.max(VIEW_H / bg114.naturalHeight, VIEW_W / bg114.naturalWidth);
          const drawW = Math.ceil(bg114.naturalWidth * scale);
          const drawH = Math.ceil(bg114.naturalHeight * scale);
          const scroll = camX * 0.25;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg114, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg114, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(24, 6, 36, 0.22)');
          ov.addColorStop(0.75, 'rgba(28, 8, 42, 0.14)');
          ov.addColorStop(1, 'rgba(18, 4, 28, 0.44)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式異形巢穴深淵背景
        const aGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        aGrad.addColorStop(0, '#160626');
        aGrad.addColorStop(0.55, '#2e1042');
        aGrad.addColorStop(1, '#12051d');
        ctx.fillStyle = aGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        const segW = 260;
        const off = -(camX * 0.28) % segW;
        for (let x = off - segW; x < VIEW_W + segW; x += segW) {
          ctx.strokeStyle = 'rgba(232, 121, 249, 0.24)';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(x + segW * 0.5, GROUND_Y, segW * 0.48, Math.PI, 0);
          ctx.stroke();
          ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
          ctx.beginPath();
          ctx.arc(x + segW * 0.5, 190, 26 + Math.sin(nowSec * 3 + x) * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      if (currentStage === 43) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        // 🚃 第 43 關（11-3）專屬冰原要塞・兵工機庫背景 img/bg/stage11_3.jpg（無縫鏡像視差捲動！）
        const bg113 = (window._w10Assets && window._w10Assets.bg11_3 instanceof Image && window._w10Assets.bg11_3.naturalWidth) ? window._w10Assets.bg11_3 : null;
        if (bg113) {
          const scale = Math.max(VIEW_H / bg113.naturalHeight, VIEW_W / bg113.naturalWidth);
          const drawW = Math.ceil(bg113.naturalWidth * scale);
          const drawH = Math.ceil(bg113.naturalHeight * scale);
          const scroll = camX * 0.25;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg113, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg113, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(8, 16, 30, 0.22)');
          ov.addColorStop(0.75, 'rgba(12, 22, 36, 0.14)');
          ov.addColorStop(1, 'rgba(8, 14, 26, 0.42)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式冰原兵工機庫背景
        const hGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        hGrad.addColorStop(0, '#0a1628');
        hGrad.addColorStop(0.55, '#1e293b');
        hGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = hGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        const segW = 280;
        const off = -(camX * 0.30) % segW;
        for (let x = off - segW; x < VIEW_W + segW; x += segW) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(x, 0, 38, GROUND_Y);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 56, 76, 168, 240);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
          ctx.fillRect(x + 56, 316, 168, 10);
        }
        return;
      }
      if (currentStage === 42) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        // 🔥 第 42 關（11-2）專屬極地能源核心廠背景 img/bg/stage11_2.jpg（無縫鏡像視差捲動！）
        const bg112 = (window._w10Assets && window._w10Assets.bg11_2 instanceof Image && window._w10Assets.bg11_2.naturalWidth) ? window._w10Assets.bg11_2 : null;
        if (bg112) {
          const scale = Math.max(VIEW_H / bg112.naturalHeight, VIEW_W / bg112.naturalWidth);
          const drawW = Math.ceil(bg112.naturalWidth * scale);
          const drawH = Math.ceil(bg112.naturalHeight * scale);
          const scroll = camX * 0.25;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg112, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg112, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(12, 16, 28, 0.18)');
          ov.addColorStop(0.75, 'rgba(24, 18, 22, 0.14)');
          ov.addColorStop(1, 'rgba(20, 10, 10, 0.40)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式極地工業熔爐核心廠背景
        const fGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        fGrad.addColorStop(0, '#0b1220');
        fGrad.addColorStop(0.5, '#1e293b');
        fGrad.addColorStop(0.85, '#3b1d14');
        fGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = fGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        const segW = 260;
        const off = -(camX * 0.32) % segW;
        for (let x = off - segW; x < VIEW_W + segW; x += segW) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fillRect(x, 0, 34, GROUND_Y);
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 60, 80, 140, 260);
          const glow = 0.35 + Math.abs(Math.sin(nowSec * 3.5 + x * 0.01)) * 0.35;
          ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
          ctx.fillRect(x + 116, 95, 28, 230);
        }
        return;
      }
      if (currentStage === 41) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        // ❄️ 第 41 關（11-1）專屬雪夜冰原背景 img/bg/stage11_1.jpg（無縫鏡像視差捲動！）
        const bg111 = (window._w10Assets && window._w10Assets.bg11_1 instanceof Image && window._w10Assets.bg11_1.naturalWidth) ? window._w10Assets.bg11_1 : null;
        if (bg111) {
          const scale = Math.max(VIEW_H / bg111.naturalHeight, VIEW_W / bg111.naturalWidth);
          const drawW = Math.ceil(bg111.naturalWidth * scale);
          const drawH = Math.ceil(bg111.naturalHeight * scale);
          const scroll = camX * 0.24;
          const tileIdx = Math.floor(scroll / drawW);
          const startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg111, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg111, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(8, 20, 42, 0.14)');
          ov.addColorStop(0.75, 'rgba(12, 28, 56, 0.10)');
          ov.addColorStop(1, 'rgba(10, 22, 44, 0.36)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式極光雪夜背景
        const sGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        sGrad.addColorStop(0, '#07142b');
        sGrad.addColorStop(0.45, '#12315c');
        sGrad.addColorStop(0.85, '#1e4b7a');
        sGrad.addColorStop(1, '#dbeafe');
        ctx.fillStyle = sGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        return;
      }
      if (currentStage === 40) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
        // 👾 第 40 關（10-4）優先使用專屬異星機械巢穴背景圖 img/bg/stage10_4.jpg（無縫鏡像視差捲動！）
        const bg104 = (window._w10Assets && window._w10Assets.bg4 instanceof Image && window._w10Assets.bg4.naturalWidth) ? window._w10Assets.bg4 : null;
        if (bg104) {
          const scale = Math.max(VIEW_H / bg104.naturalHeight, VIEW_W / bg104.naturalWidth);
          const drawW = Math.ceil(bg104.naturalWidth * scale);
          const drawH = Math.ceil(bg104.naturalHeight * scale);
          const scroll = camX * 0.25;
          const tileIdx = Math.floor(scroll / drawW);
          let startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg104, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg104, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(24, 6, 28, 0.18)');
          ov.addColorStop(0.75, 'rgba(24, 6, 28, 0.14)');
          ov.addColorStop(1, 'rgba(10, 4, 18, 0.45)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式異星巢穴深紫血紅背景
        const aGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        aGrad.addColorStop(0, '#18051c');
        aGrad.addColorStop(0.55, '#3b0764');
        aGrad.addColorStop(1, '#450a0a');
        ctx.fillStyle = aGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        return;
      }
      if (currentStage === 39) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        // 🌊 第 39 關（10-3）優先使用專屬飛瀑懸崖背景圖 img/bg/stage10_3.jpg（無縫鏡像視差捲動！）
        const bg103 = (window._w10Assets && window._w10Assets.bg3 instanceof Image && window._w10Assets.bg3.naturalWidth) ? window._w10Assets.bg3 : null;
        if (bg103) {
          const scale = Math.max(VIEW_H / bg103.naturalHeight, VIEW_W / bg103.naturalWidth);
          const drawW = Math.ceil(bg103.naturalWidth * scale);
          const drawH = Math.ceil(bg103.naturalHeight * scale);
          const scroll = camX * 0.26;
          const tileIdx = Math.floor(scroll / drawW);
          let startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg103, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg103, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          // 柔和微暗覆蓋層，突顯落石、爆破石橋與異星魔像吐息
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(10, 14, 38, 0.16)');
          ov.addColorStop(0.75, 'rgba(10, 14, 38, 0.12)');
          ov.addColorStop(1, 'rgba(2, 6, 23, 0.44)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式瀑布夜空背景
        const wGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        wGrad.addColorStop(0, '#0f172a');
        wGrad.addColorStop(0.55, '#1e1b4b');
        wGrad.addColorStop(1, '#082f49');
        ctx.fillStyle = wGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        for (let i = 0; i < 4; i++) {
          const wx = ((i * 390 - camX * 0.25) % (VIEW_W + 390) + VIEW_W + 390) % (VIEW_W + 390) - 120;
          ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
          ctx.fillRect(wx, 80, 68, VIEW_H - 80);
        }
        return;
      }
      if (currentStage === 38) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        // 🤖 第 38 關（10-2）優先使用專屬科幻基地背景圖 img/bg/stage10_2.jpg（無縫鏡像視差捲動！）
        const bg102 = (window._w10Assets && window._w10Assets.bg2 instanceof Image && window._w10Assets.bg2.naturalWidth) ? window._w10Assets.bg2 : null;
        if (bg102) {
          const scale = Math.max(VIEW_H / bg102.naturalHeight, VIEW_W / bg102.naturalWidth);
          const drawW = Math.ceil(bg102.naturalWidth * scale);
          const drawH = Math.ceil(bg102.naturalHeight * scale);
          const scroll = camX * 0.28;
          const tileIdx = Math.floor(scroll / drawW);
          let startX = -(scroll - tileIdx * drawW);
          for (let k = -1; k <= 2; k++) {
            const tx = startX + k * drawW;
            if (tx > VIEW_W || tx + drawW < 0) continue;
            const flip = ((tileIdx + k) & 1) !== 0;
            ctx.save();
            if (flip) {
              ctx.translate(tx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bg102, 0, 0, drawW + 1, drawH);
            } else {
              ctx.drawImage(bg102, tx, 0, drawW + 1, drawH);
            }
            ctx.restore();
          }
          // 柔和微暗覆蓋層，突顯前景雷射光牆、高壓電與紅金彈幕
          const ov = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          ov.addColorStop(0, 'rgba(4, 11, 24, 0.20)');
          ov.addColorStop(0.75, 'rgba(4, 11, 24, 0.14)');
          ov.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
          ctx.fillStyle = ov;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          return;
        }
        // 備援程式科幻背景：深藍裝甲長廊＋立體透視鋼樑＋警示紅藍光帶＋科技格柵！
        const bGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        bGrad.addColorStop(0, '#040b18');
        bGrad.addColorStop(0.5, '#0c1b36');
        bGrad.addColorStop(1, '#071124');
        ctx.fillStyle = bGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 科技透視裝甲牆壁分格與鋼鐵立柱（視差 0.35）
        const segW = 240;
        const off = -(camX * 0.35) % segW;
        for (let x = off - segW; x < VIEW_W + segW; x += segW) {
          ctx.fillStyle = 'rgba(30, 58, 138, 0.22)';
          ctx.fillRect(x + 18, 70, segW - 36, GROUND_Y - 70);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 18, 70, segW - 36, GROUND_Y - 70);
          // 鋼鐵粗柱
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x - 14, 0, 28, GROUND_Y);
          ctx.strokeStyle = '#475569';
          ctx.strokeRect(x - 14, 0, 28, GROUND_Y);
          // 柱頂閃爍基地紅藍警示燈
          const blink = Math.sin(nowSec * 5 + x * 0.02) > 0;
          ctx.fillStyle = blink ? '#38bdf8' : '#ef4444';
          ctx.beginPath(); ctx.arc(x, 86, 6, 0, Math.PI * 2); ctx.fill();
        }
        // 中層水平能源輸送管道
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(0, 240, VIEW_W, 28);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(0, 251, VIEW_W, 6);
        return;
      }
      if (typeof isContraStage === 'function' && isContraStage()) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        const bgImg10 = window._w10Assets && window._w10Assets.bg;
        if (bgImg10 && typeof bgImg10 === 'object' && bgImg10.complete && bgImg10.naturalWidth > 0) {
          // 🌴 高畫質 10-1 叢林瀑布圖無縫鏡像視差捲動！
          const drawH = VIEW_H;
          const drawW = Math.max(VIEW_W, Math.round(drawH * (bgImg10.naturalWidth / Math.max(1, bgImg10.naturalHeight))));
          const scrollX = camX * 0.24;
          const baseTile = Math.floor(scrollX / drawW);
          const offsetX = -(scrollX - baseTile * drawW);
          for (let t = 0; t <= 2; t++) {
            const tileIdx = baseTile + t;
            const dx = offsetX + t * drawW;
            if (dx > VIEW_W) break;
            ctx.save();
            if (Math.abs(tileIdx) % 2 === 1) {
              ctx.translate(dx + drawW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(bgImg10, 0, 0, drawW, drawH);
            } else {
              ctx.drawImage(bgImg10, dx, 0, drawW, drawH);
            }
            ctx.restore();
          }
          const fgShade = ctx.createLinearGradient(0, GROUND_Y - 120, 0, VIEW_H);
          fgShade.addColorStop(0, 'rgba(2, 6, 23, 0)');
          fgShade.addColorStop(1, 'rgba(2, 6, 23, 0.36)');
          ctx.fillStyle = fgShade;
          ctx.fillRect(0, GROUND_Y - 120, VIEW_W, VIEW_H - (GROUND_Y - 120));
          return;
        }
        // 🌴 尚未放入背景圖時的程式繪製備援背景：深藍暮色星空＋遠景雪山剪影＋層疊熱帶叢林＋動態瀑布！
        const jGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        jGrad.addColorStop(0, '#071326');
        jGrad.addColorStop(0.45, '#13314c');
        jGrad.addColorStop(0.78, '#14452f');
        jGrad.addColorStop(1, '#092216');
        ctx.fillStyle = jGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 遠景藍紫群山
        ctx.fillStyle = '#1e3a5f';
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        for (let mx = -160; mx <= VIEW_W + 240; mx += 180) {
          const px = mx - ((camX * 0.14) % 180);
          ctx.lineTo(px + 90, 210 + ((Math.abs(mx) % 3) * 32));
          ctx.lineTo(px + 180, GROUND_Y);
        }
        ctx.closePath();
        ctx.fill();

        // 動態叢林白練瀑布（致敬魂斗羅第一關招牌瀑布背景！）
        for (let wf = 0; wf < 3; wf++) {
          const wx = ((wf * 460 + 220 - camX * 0.25) % (VIEW_W + 260) + (VIEW_W + 260)) % (VIEW_W + 260) - 100;
          const wg = ctx.createLinearGradient(wx, 230, wx, GROUND_Y);
          wg.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
          wg.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
          ctx.fillStyle = wg;
          ctx.fillRect(wx, 230, 56, GROUND_Y - 230);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
          const flowOff = (nowSec * 140) % 36;
          for (let fy = 230; fy < GROUND_Y; fy += 36) {
            ctx.fillRect(wx + 8, fy + flowOff, 10, 14);
            ctx.fillRect(wx + 34, fy + ((flowOff + 18) % 36), 8, 12);
          }
        }

        // 中景深綠叢林樹冠
        ctx.fillStyle = '#0f3d26';
        for (let tx = -120; tx <= VIEW_W + 180; tx += 110) {
          const cx = tx - ((camX * 0.36) % 110);
          ctx.beginPath();
          ctx.arc(cx, GROUND_Y - 40, 74, Math.PI, 0);
          ctx.fill();
        }
        return;
      }
      if (currentStage === 9 || currentStage === 10 || currentStage === 21 || currentStage === 22 || currentStage === 23) {
        // 還原 NES World 3-1 經典純黑星夜天空＋閃爍星星＋雪白雲朵！
        const nGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        nGrad.addColorStop(0, '#02040b');
        nGrad.addColorStop(0.75, '#070b1a');
        nGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = nGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 閃爍星夜點點
        ctx.save();
        for (let s = 0; s < 48; s++) {
          const sx = ((s * 173 - camX * 0.08) % VIEW_W + VIEW_W) % VIEW_W;
          const sy = 26 + ((s * 89) % (GROUND_Y - 120));
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(nowSec * 2.2 + s * 1.3));
          ctx.globalAlpha = tw;
          ctx.fillStyle = (s % 5 === 0) ? '#fde047' : '#e0f2fe';
          const sz = (s % 4 === 0) ? 3 : 2;
          ctx.fillRect(sx, sy, sz, sz);
        }
        ctx.restore();

        // 第 21 關（6-1）：發動黃金聚光燈反照時，夜空瞬間破曉閃耀金光！
        if (currentStage === 21 && w6_1SpotlightTimer > 0) {
          const dawnGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          dawnGrad.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
          dawnGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.22)');
          dawnGrad.addColorStop(1, 'rgba(253, 224, 71, 0.14)');
          ctx.fillStyle = dawnGrad;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }

        // 夜空中的雪白雲朵
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 290 - camX * 0.2) % (VIEW_W + 320) + (VIEW_W + 320)) % (VIEW_W + 320) - 120;
          const cy = 96 + (i % 3) * 62;
          if (!drawSkyCloudSprite(cx + 26, cy, i, nowSec, 80)) {
            ctx.save();
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 22, 0, Math.PI * 2);
            ctx.arc(cx + 24, cy - 10, 27, 0, Math.PI * 2);
            ctx.arc(cx + 50, cy, 22, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        }
        return;
      }
      if (currentStage === 7 || currentStage === 27) {
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        for (let i = 0; i < 9; i++) {
          const cx = ((i * 270 - camX * 0.22) % (VIEW_W + 340) + (VIEW_W + 340)) % (VIEW_W + 340) - 140;
          const cy = 92 + (i % 3) * 66;
          if (!drawSkyCloudSprite(cx + 26, cy, i, nowSec, 84)) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#1e3a8a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.arc(cx + 24, cy - 11, 29, 0, Math.PI * 2);
            ctx.arc(cx + 52, cy, 24, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        }

        // 畫面最底部深藍海面波浪（紅飛魚從這裡躍出！）
        const seaTop = VIEW_H - 36;
        ctx.save();
        const seaGrad = ctx.createLinearGradient(0, seaTop, 0, VIEW_H);
        seaGrad.addColorStop(0, '#0284c7');
        seaGrad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = seaGrad;
        ctx.fillRect(0, seaTop, VIEW_W, 36);
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(0, seaTop + 8);
        for (let wx = 0; wx <= VIEW_W + 24; wx += 24) {
          ctx.lineTo(wx, seaTop + Math.sin(wx * 0.08 + nowSec * 5) * 4);
        }
        ctx.lineTo(VIEW_W, seaTop + 10);
        ctx.lineTo(0, seaTop + 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        return;
      }
      if (currentStage === 6 || currentStage === 26) {
        if (inUnderwaterSection) {
          ctx.fillStyle = '#5c94fc';
          ctx.fillRect(0, 0, VIEW_W, 110);

          const oceanGrad = ctx.createLinearGradient(0, 108, 0, VIEW_H);
          oceanGrad.addColorStop(0, '#2563eb');
          oceanGrad.addColorStop(0.55, '#1d4ed8');
          oceanGrad.addColorStop(1, '#1e3a8a');
          ctx.fillStyle = oceanGrad;
          ctx.fillRect(0, 108, VIEW_W, VIEW_H - 108);

          ctx.save();
          ctx.fillStyle = 'rgba(147, 197, 253, 0.08)';
          for (let r = 0; r < 5; r++) {
            const rx = ((r * 320 - camX * 0.15) % (VIEW_W + 260) + (VIEW_W + 260)) % (VIEW_W + 260) - 80;
            ctx.beginPath();
            ctx.moveTo(rx, 108);
            ctx.lineTo(rx + 64, 108);
            ctx.lineTo(rx + 150, VIEW_H);
            ctx.lineTo(rx + 36, VIEW_H);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          ctx.save();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(0, 114);
          for (let wx = 0; wx <= VIEW_W + 24; wx += 24) {
            const wy = 104 + Math.sin(wx * 0.09 + nowSec * 5) * 4;
            ctx.lineTo(wx, wy);
          }
          ctx.lineTo(VIEW_W, 118);
          ctx.lineTo(0, 118);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
          ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
          ctx.lineWidth = 2;
          for (const b of waterBubbles) {
            const bx = b.x + Math.sin(b.phase) * 5;
            ctx.beginPath();
            ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
          ctx.restore();
          return;
        }
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 300 - camX * 0.2) % (VIEW_W + 340) + (VIEW_W + 340)) % (VIEW_W + 340) - 140;
          const cy = 94 + (i % 3) * 52;
          if (!drawSkyCloudSprite(cx + 26, cy, i, nowSec, 84)) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#1e3a8a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.arc(cx + 24, cy - 11, 29, 0, Math.PI * 2);
            ctx.arc(cx + 52, cy, 24, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        }
        const hillSpan = 480;
        const firstHill = Math.floor((camX * 0.35) / hillSpan);
        for (let i = firstHill - 1; i <= firstHill + 4; i++) {
          const hx = i * hillSpan - camX * 0.35;
          if (!drawPropHill(hx + 120, GROUND_Y, i + 100, 220)) {
            const bigH = (i % 2 === 0) ? 168 : 112;
            const bigW = (i % 2 === 0) ? 240 : 170;
            ctx.save();
            ctx.fillStyle = '#00a800';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(hx, GROUND_Y);
            ctx.quadraticCurveTo(hx + bigW * 0.5, GROUND_Y - bigH * 1.65, hx + bigW, GROUND_Y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        }
        return;
      }
      if (currentStage === 5) {
        // 還原 NES《超級瑪利歐兄弟》World 2-1 經典藍天、翠綠圓山丘與三圓白雲
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        for (let i = 0; i < 8; i++) {
          const cx = ((i * 300 - camX * 0.2) % (VIEW_W + 340) + (VIEW_W + 340)) % (VIEW_W + 340) - 140;
          const cy = 94 + (i % 3) * 52;
          if (!drawSkyCloudSprite(cx + 26, cy, i, nowSec, 84)) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#1e3a8a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.arc(cx + 24, cy - 11, 29, 0, Math.PI * 2);
            ctx.arc(cx + 52, cy, 24, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#bfdbfe';
            ctx.fillRect(cx - 14, cy + 12, 80, 6);
            ctx.restore();
          }
        }

        const hillSpan = 480;
        const firstHill = Math.floor((camX * 0.35) / hillSpan);
        for (let i = firstHill - 1; i <= firstHill + 4; i++) {
          const hx = i * hillSpan - camX * 0.35;
          if (!drawPropHill(hx + 120, GROUND_Y, i + 100, 225)) {
            const bigH = (i % 2 === 0) ? 168 : 112;
            const bigW = (i % 2 === 0) ? 240 : 170;
            ctx.save();
            ctx.fillStyle = '#00a800';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(hx, GROUND_Y);
            ctx.quadraticCurveTo(hx + bigW * 0.5, GROUND_Y - bigH * 1.65, hx + bigW, GROUND_Y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#005800';
            ctx.beginPath();
            ctx.ellipse(hx + bigW * 0.42, GROUND_Y - bigH * 0.55, 8, 12, 0.2, 0, Math.PI * 2);
            ctx.ellipse(hx + bigW * 0.58, GROUND_Y - bigH * 0.35, 8, 12, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        return;
      }
      if (isCastleStage()) {
        // 還原 NES World 1-4 / 2-4 / 3-4 經典漆黑魔王城堡內部與底部熔岩紅光
        const cGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        cGrad.addColorStop(0, '#040409');
        cGrad.addColorStop(0.75, '#0b0812');
        cGrad.addColorStop(1, '#3b0a0a');
        ctx.fillStyle = cGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 遠景城堡拱門石柱（微弱灰暗剪影）
        const spanW = 360;
        const firstIdx = Math.floor((camX * 0.25) / spanW);
        for (let i = firstIdx - 1; i <= firstIdx + 4; i++) {
          const rx = i * spanW - camX * 0.25;
          ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.fillRect(rx + 20, 96, 46, GROUND_Y - 96);
          ctx.beginPath();
          ctx.arc(rx + 180, 260, 42, Math.PI, 0);
          ctx.lineTo(rx + 222, 350);
          ctx.lineTo(rx + 138, 350);
          ctx.closePath();
          ctx.fill();
        }
        return;
      }
      if (currentStage === 3 || currentStage === 11 || currentStage === 19) {
        // 還原 NES《超級瑪利歐兄弟》World 1-3 / 3-3 / 5-3 經典高飽和藍天 (#5c94fc)
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 天空雲朵（優先使用 cloud_1.png / cloud_2.png 1×4 表情精靈圖隨機繪製）
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 290 - camX * 0.22) % (VIEW_W + 340) + (VIEW_W + 340)) % (VIEW_W + 340) - 140;
          const cy = 90 + (i % 3) * 54;
          if (!drawSkyCloudSprite(cx + 26, cy, i, nowSec, 84)) {
            const wCount = (i % 2 === 0) ? 2 : 1;
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#1e3a8a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.arc(cx + 24, cy - 10, 28, 0, Math.PI * 2);
            if (wCount === 2) {
              ctx.arc(cx + 52, cy - 10, 28, 0, Math.PI * 2);
              ctx.arc(cx + 76, cy, 24, 0, Math.PI * 2);
            } else {
              ctx.arc(cx + 48, cy, 24, 0, Math.PI * 2);
            }
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#bfdbfe';
            ctx.fillRect(cx - 16, cy + 12, wCount === 2 ? 108 : 80, 7);
            ctx.restore();
          }
        }

        // 起點左側隨機東勢國小校園地標（大象溜滑梯／校園涼亭／升旗台／活動中心）
        const startCastleX = 12 - camX;
        if (startCastleX > -460 && startCastleX < VIEW_W + 100) {
          if (!drawCampusLandmark('start', startCastleX)) {
            drawFallbackBrickCastle(startCastleX, GROUND_Y - 132, 126, 132);
          }
        }
        return;
      }
      if (currentStage === 2 && inUndergroundSection) {
        const ugGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        ugGrad.addColorStop(0, '#050914');
        ugGrad.addColorStop(0.55, '#0b1528');
        ugGrad.addColorStop(1, '#10223d');
        ctx.fillStyle = ugGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 地下洞穴岩層剪影與發光晶石點綴
        const spanW = 520;
        const firstIdx = Math.floor((camX * 0.25) / spanW);
        for (let i = firstIdx - 1; i <= firstIdx + 3; i++) {
          const rx = i * spanW - camX * 0.25;
          ctx.fillStyle = 'rgba(14, 116, 144, 0.16)';
          ctx.beginPath();
          ctx.moveTo(rx, GROUND_Y);
          ctx.lineTo(rx + 120, 250);
          ctx.lineTo(rx + 260, 340);
          ctx.lineTo(rx + 410, 210);
          ctx.lineTo(rx + 520, GROUND_Y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.fillRect(rx + 116, 268, 8, 8);
          ctx.fillRect(rx + 406, 228, 10, 10);
        }
        return;
      }
      if (currentStage === 17 || currentStage === 18) {
        const wGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        wGrad.addColorStop(0, '#38bdf8');
        wGrad.addColorStop(0.68, '#bae6fd');
        wGrad.addColorStop(1, '#f0f9ff');
        ctx.fillStyle = wGrad;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 290 - camX * 0.18) % (VIEW_W + 320) + (VIEW_W + 320)) % (VIEW_W + 320) - 120;
          const cy = 92 + (i % 3) * 52;
          if (!drawSkyCloudSprite(cx + 26, cy, i, nowSec, 84)) {
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.beginPath();
            ctx.arc(cx, cy, 26, 0, Math.PI * 2);
            ctx.arc(cx + 26, cy - 11, 30, 0, Math.PI * 2);
            ctx.arc(cx + 54, cy, 25, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        for (let s = 0; s < 32; s++) {
          const fx = ((s * 97 - camX * 0.25 + nowSec * (18 + (s % 5) * 6)) % VIEW_W + VIEW_W) % VIEW_W;
          const fy = (s * 61 + nowSec * (34 + (s % 4) * 10)) % (GROUND_Y + 40);
          ctx.beginPath();
          ctx.arc(fx, fy, 1.8 + (s % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      if (spriteCache.bg) {
        const bg = spriteCache.bg;
        const scale = VIEW_H / bg.height;
        const drawW = bg.width * scale;
        const offset = -((camX * 0.35) % drawW);
        for (let x = offset - drawW; x < VIEW_W + drawW; x += drawW) {
          ctx.drawImage(bg, x, 0, drawW + 1, VIEW_H);
        }
        return;
      }

      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.7, '#bae6fd');
      grad.addColorStop(1, '#fef9c3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(1080, 105, 52, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const cx = ((i * 290 - camX * 0.18) % (VIEW_W + 300) + (VIEW_W + 300)) % (VIEW_W + 300) - 120;
        const cy = 94 + (i % 3) * 48;
        if (!drawSkyCloudSprite(cx + 28, cy, i, nowSec, 86)) {
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath();
          ctx.arc(cx, cy, 32, 0, Math.PI * 2);
          ctx.arc(cx + 28, cy - 12, 36, 0, Math.PI * 2);
          ctx.arc(cx + 58, cy, 30, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const segW = 640;
      const startSeg = Math.floor((camX * 0.3) / segW);
      for (let i = startSeg - 1; i <= startSeg + 3; i++) {
        const bx = i * segW - camX * 0.3;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.fillRect(bx + 40, 340, 360, 244);
        ctx.strokeRect(bx + 40, 340, 360, 244);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx + 32, 326, 376, 18);
        ctx.fillStyle = '#93c5fd';
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 5; c++) {
            ctx.fillRect(bx + 68 + c * 64, 376 + r * 86, 40, 52);
          }
        }
        if (!drawPropTree(bx + 495, GROUND_Y, i + 10, 152)) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx + 482, 470, 26, 114);
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(bx + 495, 444, 54, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawGroundAndPits() {
      if (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) return;
      const segments = [];
      let cur = 0;
      for (const pit of pits) {
        segments.push({ x1: cur, x2: pit.x1 });
        cur = pit.x2;
      }
      segments.push({ x1: cur, x2: LEVEL_WIDTH + 400 });

      for (const seg of segments) {
        const sx = seg.x1 - camX;
        const sw = seg.x2 - seg.x1;
        if (sx + sw < -40 || sx > VIEW_W + 40) continue;

        if ((currentStage === 6 || currentStage === 26) && inUnderwaterSection) {
          ctx.imageSmoothingEnabled = false;
          const startCol = Math.floor(seg.x1 / BLOCK_SIZE) * BLOCK_SIZE;
          for (let gx = startCol; gx < seg.x2; gx += BLOCK_SIZE) {
            const drawX = gx - camX;
            if (drawX + BLOCK_SIZE < -40 || drawX > VIEW_W + 40) continue;
            for (let gy = GROUND_Y; gy < VIEW_H; gy += BLOCK_SIZE) {
              ctx.drawImage(blockTextures.coralStone, drawX, gy, BLOCK_SIZE, BLOCK_SIZE);
            }
          }
          ctx.imageSmoothingEnabled = true;
        } else if (currentStage === 7 || currentStage === 27) {
          // 2-3 / 7-3 起點城堡地與決戰地為橘棕石磚，綠島段落（x=336..640 與 3560..3860）為翠綠蘑菇島！
          const isGreenIsland = (seg.x1 >= 300 && seg.x2 <= 700) || (seg.x1 >= 3500 && seg.x2 <= 3900);
          if (isGreenIsland) {
            ctx.fillStyle = '#c84c0c';
            ctx.fillRect(sx + 18, GROUND_Y + 24, Math.max(20, sw - 36), VIEW_H - GROUND_Y - 24);
            ctx.fillStyle = '#00a800';
            ctx.beginPath();
            ctx.roundRect(sx, GROUND_Y, sw, 30, 14);
            ctx.fill();
            ctx.fillStyle = '#80d010';
            ctx.fillRect(sx + 8, GROUND_Y + 4, Math.max(10, sw - 16), 8);
          } else {
            ctx.fillStyle = '#c84c0c';
            ctx.fillRect(sx, GROUND_Y, sw, VIEW_H - GROUND_Y);
            ctx.fillStyle = '#fc9838';
            ctx.fillRect(sx, GROUND_Y, sw, 8);
          }
        } else if (currentStage === 5 || currentStage === 10 || currentStage === 18 || ((currentStage === 6 || currentStage === 26) && !inUnderwaterSection)) {
          // World 2-1 / 2-2 地表經典橘棕石磚地
          ctx.fillStyle = '#c84c0c';
          ctx.fillRect(sx, GROUND_Y, sw, VIEW_H - GROUND_Y);
          ctx.fillStyle = '#fc9838';
          ctx.fillRect(sx, GROUND_Y, sw, 8);
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          for (let gy = GROUND_Y; gy < VIEW_H; gy += 32) {
            ctx.beginPath();
            ctx.moveTo(sx, gy);
            ctx.lineTo(sx + sw, gy);
            ctx.stroke();
          }
        } else if (isCastleStage() || currentStage === 23) {
          // 還原 NES World 1-4 / 2-4 / 3-4 / 6-3 經典灰白石磚地
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(sx, GROUND_Y, sw, VIEW_H - GROUND_Y);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx, GROUND_Y, sw, 6);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.5;
          for (let gy = GROUND_Y; gy < VIEW_H; gy += 28) {
            ctx.beginPath();
            ctx.moveTo(sx, gy);
            ctx.lineTo(sx + sw, gy);
            ctx.stroke();
            const rowOff = ((gy - GROUND_Y) / 28) % 2 === 0 ? 0 : 24;
            for (let gx = Math.floor(seg.x1 / 48) * 48 - camX + rowOff; gx < sx + sw; gx += 48) {
              if (gx >= sx && gx <= sx + sw) {
                ctx.beginPath();
                ctx.moveTo(gx, gy);
                ctx.lineTo(gx, Math.min(VIEW_H, gy + 28));
                ctx.stroke();
              }
            }
          }
        } else if (currentStage === 3 || currentStage === 11 || currentStage === 19) {
          // 還原 NES World 1-3 / 3-3 經典橘紅石磚地（起點平地與終點競技場平地）
          ctx.fillStyle = '#c84c0c';
          ctx.fillRect(sx, GROUND_Y, sw, VIEW_H - GROUND_Y);
          ctx.fillStyle = '#fc9838';
          ctx.fillRect(sx, GROUND_Y, sw, 8);
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          for (let gy = GROUND_Y; gy < VIEW_H; gy += 36) {
            ctx.beginPath();
            ctx.moveTo(sx, gy);
            ctx.lineTo(sx + sw, gy);
            ctx.stroke();
            const rowOff = ((gy - GROUND_Y) / 36) % 2 === 0 ? 0 : 24;
            for (let gx = Math.floor(seg.x1 / 48) * 48 - camX + rowOff; gx < sx + sw; gx += 48) {
              if (gx >= sx && gx <= sx + sw) {
                ctx.beginPath();
                ctx.moveTo(gx, gy);
                ctx.lineTo(gx, Math.min(VIEW_H, gy + 36));
                ctx.stroke();
              }
            }
          }
        } else if (currentStage === 2 && inUndergroundSection) {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(sx, GROUND_Y, sw, 22);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(sx, GROUND_Y, sw, 7);
          ctx.fillStyle = '#082f49';
          ctx.fillRect(sx, GROUND_Y + 22, sw, VIEW_H - GROUND_Y - 22);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillRect(sx, GROUND_Y + 62, sw, 3);
        } else if (currentStage === 47 || currentStage === 48) {
          const gh = VIEW_H - GROUND_Y;
          const gGrad = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
          gGrad.addColorStop(0, '#3a2f2a');
          gGrad.addColorStop(0.35, '#261e1d');
          gGrad.addColorStop(1, '#120d10');
          ctx.fillStyle = gGrad;
          ctx.fillRect(sx, GROUND_Y, sw, gh);
          const tileW = 76;
          const t0 = Math.floor(Math.max(seg.x1, camX - tileW) / tileW);
          const t1 = Math.ceil(Math.min(seg.x2, camX + VIEW_W + tileW) / tileW);
          for (let ti = t0; ti <= t1; ti++) {
            const px = ti * tileW - camX;
            if (px < sx - tileW || px > sx + sw) continue;
            ctx.fillStyle = (ti % 2 === 0) ? '#4b3b32' : '#3d3029';
            ctx.fillRect(px + 2, GROUND_Y + 12, tileW - 4, 34);
            ctx.strokeStyle = '#1c1412';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 1, GROUND_Y + 11, tileW - 2, 36);
            ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
            ctx.fillRect(px + 14, GROUND_Y + 25, tileW - 28, 3);
          }
          ctx.fillStyle = '#92400e';
          ctx.fillRect(sx, GROUND_Y, sw, 11);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
          ctx.fillRect(sx, GROUND_Y, sw, 2.5);
        } else if (currentStage === 46) {
          const gh = VIEW_H - GROUND_Y;
          const stGrad = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
          stGrad.addColorStop(0, '#475569');
          stGrad.addColorStop(0.22, '#334155');
          stGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = stGrad;
          ctx.fillRect(sx, GROUND_Y, sw, gh);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(sx, GROUND_Y, sw, 14);
          const plateW = 72;
          const p0 = Math.floor(Math.max(seg.x1, camX - plateW) / plateW);
          const p1 = Math.ceil(Math.min(seg.x2, camX + VIEW_W + plateW) / plateW);
          for (let pi = p0; pi <= p1; pi++) {
            const px = pi * plateW - camX;
            if (px < sx - plateW || px > sx + sw) continue;
            ctx.fillStyle = 'rgba(245, 158, 11, 0.72)';
            ctx.fillRect(px + 8, GROUND_Y + 4, 24, 5);
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 2;
            ctx.strokeRect(px, GROUND_Y + 14, plateW, 42);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(px + 6, GROUND_Y + 20, 4, 4);
            ctx.fillRect(px + plateW - 10, GROUND_Y + 20, 4, 4);
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(px, GROUND_Y + 56);
            ctx.lineTo(px + plateW * 0.5, VIEW_H);
            ctx.lineTo(px + plateW, GROUND_Y + 56);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(253, 224, 71, 0.65)';
          ctx.fillRect(sx, GROUND_Y, sw, 2.5);
        } else if (currentStage === 45) {
          // 🌿 12-1 叢林遺跡專屬：古遺跡苔蘚石板地（低飽和古石磚＋垂落暗青苔＋微亮暖石邊線）
          const gh = VIEW_H - GROUND_Y;
          const baseGrad = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
          baseGrad.addColorStop(0, '#3e3b30');
          baseGrad.addColorStop(0.55, '#2b2921');
          baseGrad.addColorStop(1, '#171913');
          ctx.fillStyle = baseGrad;
          ctx.fillRect(sx, GROUND_Y, sw, gh);

          // 交錯風化古石板塊（鎖定世界座標避免捲動閃爍）
          const rowH = 30;
          const stoneW = 64;
          const stonePalette = ['#5c584a', '#4e4a3e', '#686251', '#454237', '#565244'];
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, GROUND_Y + 10, sw, Math.max(0, gh - 10));
          ctx.clip();
          let rowIdx = 0;
          for (let gy = GROUND_Y + 10; gy < VIEW_H; gy += rowH, rowIdx++) {
            const rowOff = (rowIdx % 2 === 0) ? 0 : (stoneW * 0.5);
            const firstCol = Math.floor((Math.max(seg.x1, camX - stoneW) - rowOff) / stoneW);
            const lastCol = Math.ceil((Math.min(seg.x2, camX + VIEW_W + stoneW) - rowOff) / stoneW);
            for (let col = firstCol; col <= lastCol; col++) {
              const bx = col * stoneW + rowOff - camX;
              const hash = Math.abs((col * 73 + rowIdx * 137) % 100);
              ctx.fillStyle = stonePalette[hash % stonePalette.length];
              ctx.fillRect(bx + 1.5, gy + 1.5, stoneW - 3, rowH - 3);
              // 石塊上緣淡淡風化受光面
              ctx.fillStyle = 'rgba(214, 206, 174, 0.12)';
              ctx.fillRect(bx + 2, gy + 2, stoneW - 4, 4);
              // 石縫陰影框
              ctx.strokeStyle = '#1c1b15';
              ctx.lineWidth = 2;
              ctx.strokeRect(bx + 1, gy + 1, stoneW - 2, rowH - 2);
              // 偶發細微古石裂痕與青苔斑
              if (hash % 5 === 0) {
                ctx.strokeStyle = 'rgba(20, 19, 14, 0.55)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(bx + 14, gy + 6);
                ctx.lineTo(bx + 24, gy + 16);
                ctx.lineTo(bx + 20, gy + 25);
                ctx.stroke();
              } else if (hash % 7 === 0) {
                ctx.fillStyle = 'rgba(58, 92, 46, 0.42)';
                ctx.fillRect(bx + 4, gy + 2, 18, 6);
              }
            }
          }
          // 底部自然暗角融入深林土層
          const bottomFade = ctx.createLinearGradient(0, GROUND_Y + 45, 0, VIEW_H);
          bottomFade.addColorStop(0, 'rgba(18, 22, 15, 0)');
          bottomFade.addColorStop(1, 'rgba(12, 16, 11, 0.72)');
          ctx.fillStyle = bottomFade;
          ctx.fillRect(sx, GROUND_Y + 45, sw, Math.max(0, gh - 45));
          ctx.restore();

          // 表層暗青苔與不規則垂落草簇（打破操場直線感）
          const mossGrad = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 18);
          mossGrad.addColorStop(0, '#4a6b3e');
          mossGrad.addColorStop(0.55, '#314b29');
          mossGrad.addColorStop(1, '#1e301a');
          ctx.fillStyle = mossGrad;
          ctx.fillRect(sx, GROUND_Y, sw, 13);

          const tuftStep = 26;
          const firstTuft = Math.floor(Math.max(seg.x1, camX - tuftStep) / tuftStep);
          const lastTuft = Math.ceil(Math.min(seg.x2, camX + VIEW_W + tuftStep) / tuftStep);
          ctx.fillStyle = '#2d4726';
          for (let ti = firstTuft; ti <= lastTuft; ti++) {
            const tx = ti * tuftStep - camX;
            if (tx < sx - 10 || tx > sx + sw + 10) continue;
            const drop = 5 + ((ti * 37) % 11);
            ctx.beginPath();
            ctx.arc(tx + 12, GROUND_Y + 12, drop * 0.72, 0, Math.PI);
            ctx.fill();
            // 偶爾冒出幾根低飽和苔草小尖
            if ((ti * 19) % 3 === 0) {
              ctx.fillStyle = '#5c7f48';
              ctx.fillRect(tx + 8, GROUND_Y - 3, 3, 4);
              ctx.fillRect(tx + 14, GROUND_Y - 2, 2, 3);
              ctx.fillStyle = '#2d4726';
            }
          }

          // 視認性保護：最上緣加一條微亮暖石高光線，讓踩踏邊界清晰不迷失
          ctx.fillStyle = 'rgba(218, 212, 174, 0.55)';
          ctx.fillRect(sx, GROUND_Y, sw, 2.5);
        } else {
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(sx, GROUND_Y, sw, 22);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(sx, GROUND_Y, sw, 8);
          ctx.fillStyle = '#c2410c';
          ctx.fillRect(sx, GROUND_Y + 22, sw, VIEW_H - GROUND_Y - 22);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(sx, GROUND_Y + 62, sw, 4);
        }
        ctx.strokeStyle = (currentStage >= 45 && currentStage <= 48) ? '#1a2416' : '#2a0a06';
        ctx.lineWidth = (currentStage >= 45 && currentStage <= 48) ? 2.5 : 4;
        ctx.beginPath();
        ctx.moveTo(sx, GROUND_Y);
        ctx.lineTo(sx + sw, GROUND_Y);
        ctx.stroke();
      }

      for (const pit of pits) {
        const px = pit.x1 - camX;
        const pw = pit.x2 - pit.x1;
        if (px + pw < -40 || px > VIEW_W + 40) continue;
        if (currentStage === 3 || currentStage === 7 || currentStage === 11 || currentStage === 19 || currentStage === 27) {
          // 1-3 / 3-3 高空深谷與 2-3 飛魚海域不畫底部黑洞條
          continue;
        }
        if (currentStage === 47 || currentStage === 48) {
          const pTop = GROUND_Y + 8;
          const rGrad = ctx.createLinearGradient(0, pTop, 0, VIEW_H);
          rGrad.addColorStop(0, 'rgba(30, 14, 36, 0.32)');
          rGrad.addColorStop(0.45, 'rgba(69, 10, 26, 0.78)');
          rGrad.addColorStop(1, 'rgba(15, 6, 18, 0.98)');
          ctx.fillStyle = rGrad;
          ctx.fillRect(px, pTop, pw, VIEW_H - pTop);
          const tAura = performance.now() * 0.004;
          for (let wx = px + 14; wx < px + pw - 16; wx += 36) {
            const wy = pTop + 16 + Math.sin(tAura + wx * 0.05) * 6;
            ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
            ctx.fillRect(wx, wy, 18, 3);
          }
          continue;
        }
        if (currentStage === 46) {
          const wTop = GROUND_Y + 18;
          const rGrad = ctx.createLinearGradient(0, wTop, 0, VIEW_H);
          rGrad.addColorStop(0, '#0ea5e9');
          rGrad.addColorStop(0.45, '#0369a1');
          rGrad.addColorStop(1, '#0c4a6e');
          ctx.fillStyle = rGrad;
          ctx.fillRect(px, wTop, pw, VIEW_H - wTop);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
          const tRiv = performance.now() * 0.006;
          for (let wx = px + 8; wx < px + pw - 14; wx += 28) {
            const wy = wTop + 6 + Math.sin(tRiv + wx * 0.07) * 4;
            ctx.fillRect(wx, wy, 16, 4);
          }
          continue;
        }
        if (currentStage === 45) {
          // 🌿 12-1 叢林遺跡深溝：幽暗峽谷＋瀑布薄霧
          const mistTop = GROUND_Y + 6;
          const pGrad = ctx.createLinearGradient(0, mistTop, 0, VIEW_H);
          pGrad.addColorStop(0, 'rgba(15, 29, 20, 0.25)');
          pGrad.addColorStop(0.45, 'rgba(14, 34, 24, 0.72)');
          pGrad.addColorStop(1, 'rgba(8, 18, 13, 0.96)');
          ctx.fillStyle = pGrad;
          ctx.fillRect(px, mistTop, pw, VIEW_H - mistTop);
          // 漂浮水氣薄霧波紋
          ctx.fillStyle = 'rgba(186, 224, 204, 0.16)';
          const tMist = performance.now() * 0.0018;
          for (let mx = px + 14; mx < px + pw - 14; mx += 36) {
            const my = GROUND_Y + 28 + Math.sin(tMist + mx * 0.04) * 6;
            ctx.beginPath();
            ctx.ellipse(mx, my, 22, 8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          continue;
        }
        if (pit.waterBridgePit) {
          // 還原 World 3-1 夜空跨水橋下方的經典藍色水波池！
          const waterTop = GROUND_Y + 26;
          const wGrad = ctx.createLinearGradient(0, waterTop, 0, VIEW_H);
          wGrad.addColorStop(0, '#0284c7');
          wGrad.addColorStop(1, '#1e3a8a');
          ctx.fillStyle = wGrad;
          ctx.fillRect(px, waterTop, pw, VIEW_H - waterTop);
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          ctx.moveTo(px, waterTop + 8);
          for (let wx = 0; wx <= pw + 18; wx += 18) {
            ctx.lineTo(px + wx, waterTop + Math.sin((px + wx) * 0.08 + performance.now() * 0.005) * 4);
          }
          ctx.lineTo(px + pw, waterTop + 10);
          ctx.lineTo(px, waterTop + 10);
          ctx.closePath();
          ctx.fill();
          continue;
        }
        if (isCastleStage()) {
          // 還原 NES World 1-4 / 2-4 / 3-4 滾燙冒泡紅橘熔岩池！
          const lavaTop = GROUND_Y + 34;
          const lGrad = ctx.createLinearGradient(0, lavaTop, 0, VIEW_H);
          lGrad.addColorStop(0, '#f97316');
          lGrad.addColorStop(0.28, '#ef4444');
          lGrad.addColorStop(1, '#7f1d1d');
          ctx.fillStyle = lGrad;
          ctx.fillRect(px, lavaTop, pw, VIEW_H - lavaTop);
          // 熔岩頂部波浪火尖
          ctx.fillStyle = '#fde047';
          const waveT = performance.now() / 220;
          ctx.beginPath();
          ctx.moveTo(px, lavaTop + 10);
          for (let lx = px; lx <= px + pw; lx += 18) {
            const peak = Math.sin(lx * 0.08 + waveT) * 5;
            ctx.lineTo(lx, lavaTop - 4 + peak);
            ctx.lineTo(lx + 9, lavaTop + 6);
          }
          ctx.lineTo(px + pw, lavaTop + 12);
          ctx.closePath();
          ctx.fill();
          continue;
        }
        if (pit.whirlpool && (currentStage === 6 || currentStage === 26) && inUnderwaterSection) {
          const wGrad = ctx.createLinearGradient(0, GROUND_Y - 120, 0, VIEW_H);
          wGrad.addColorStop(0, 'rgba(14, 165, 233, 0)');
          wGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.55)');
          wGrad.addColorStop(1, '#020617');
          ctx.fillStyle = wGrad;
          ctx.fillRect(px, GROUND_Y - 120, pw, VIEW_H - (GROUND_Y - 120));
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
          ctx.lineWidth = 2.5;
          const flowShift = (performance.now() / 16) % 36;
          for (let lx = px + 26; lx < px + pw - 20; lx += 36) {
            ctx.beginPath();
            ctx.moveTo(lx, GROUND_Y - 80 + flowShift);
            ctx.lineTo(lx, GROUND_Y - 56 + flowShift);
            ctx.moveTo(lx, GROUND_Y - 20 + flowShift);
            ctx.lineTo(lx, GROUND_Y + 6 + flowShift);
            ctx.stroke();
          }
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🌀 漩渦吸力！向上游！', px + pw / 2, GROUND_Y + 34);
          ctx.restore();
          continue;
        }
        ctx.fillStyle = '#090d16';
        ctx.fillRect(px, GROUND_Y, pw, VIEW_H - GROUND_Y);
        ctx.fillStyle = '#fde047';
        ctx.font = '900 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ 跳躍！', px + pw / 2, GROUND_Y + 34);
      }
    }

    function drawLevelObjects(nowSec) {
      if ((currentStage >= 45 && currentStage <= 48) && typeof drawStage12_1World === 'function') { drawStage12_1World(nowSec); }
      if (currentStage === 48 && typeof drawStage12_4World === 'function') { drawStage12_4World(nowSec); }
      if (currentStage === 53 && typeof drawStage14_1World === 'function') { drawStage14_1World(nowSec); return; }
      if (currentStage === 52 && typeof drawStage13_4World === 'function') { drawStage13_4World(nowSec); return; }
      if (currentStage === 51 && typeof drawStage13_3World === 'function') { drawStage13_3World(nowSec); return; }
      if (currentStage === 50 && typeof drawStage13_2World === 'function') { drawStage13_2World(nowSec); return; }
      if (currentStage === 49 && typeof drawStage13_1World === 'function') { drawStage13_1World(nowSec); return; }
      ctx.imageSmoothingEnabled = false;

      // 樹頂高空關（1-3 / 3-3 / 5-3）僅在平台陣列變動時排序一次，避免每幀 60fps 重複 slice().sort()
      if ((currentStage === 3 || currentStage === 11 || currentStage === 19 || currentStage === 23) && !platforms._ySorted) {
        platforms.sort((a, b) => a.y - b.y);
        platforms._ySorted = true;
      }
      const sortedPlatforms = platforms;

      for (const p of sortedPlatforms) {
        const sx = p.x - camX;
        if (sx + p.w < -60 || sx > VIEW_W + 60) continue;

        if (p.mushroomCap) {
          // 還原 World 4-3 招牌「粉白長莖＋橘紅圓點巨大香菇傘台」（黃金強化時發光！）
          const isGoldCap = !!(p.bouncyMushroom && w4_3GoldMushroomTimer > 0);
          const stemW = Math.min(54, Math.max(28, p.w * 0.36));
          const stemX = sx + (p.w - stemW) / 2;
          ctx.save();
          ctx.fillStyle = '#fde2d3';
          ctx.fillRect(stemX, p.y + 22, stemW, VIEW_H - (p.y + 22));
          ctx.fillStyle = '#f5b89e';
          ctx.fillRect(stemX + stemW - 8, p.y + 22, 8, VIEW_H - (p.y + 22));
          ctx.strokeStyle = '#3b1408';
          ctx.lineWidth = 3;
          ctx.strokeRect(stemX, p.y + 22, stemW, VIEW_H - (p.y + 22));

          ctx.fillStyle = isGoldCap ? '#facc15' : '#f97316';
          ctx.strokeStyle = isGoldCap ? '#fef08a' : '#431407';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(sx, p.y, p.w, 30, [18, 18, 8, 8]);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isGoldCap ? '#ffffff' : '#b91c1c';
          for (let dx = 18; dx < p.w - 14; dx += 32) {
            ctx.beginPath();
            ctx.arc(sx + dx, p.y + 14 + ((dx / 32) % 2 === 0 ? -2 : 2), 7.5, 0, Math.PI * 2);
            ctx.fill();
          }

          if (p.bouncyMushroom) {
            ctx.fillStyle = isGoldCap ? '#fef08a' : '#ffedd5';
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 3;
            ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            const lbl = isGoldCap ? '🌟 超級彈跳菇！' : '🍄 彈跳巨菇';
            ctx.strokeText(lbl, sx + p.w / 2, p.y - 8);
            ctx.fillText(lbl, sx + p.w / 2, p.y - 8);
          }
          ctx.restore();
          continue;
        }
        if (p.treeTrunk) {
          // 1) 經典直紋樹幹（6-3 snowTree 採用經典灰白雪樹配色，其餘為橘棕）
          const isSnow = !!p.snowTree;
          const trunkX = sx + 22;
          const trunkW = Math.max(28, p.w - 44);
          ctx.save();
          ctx.fillStyle = isSnow ? '#94a3b8' : '#c84c0c';
          ctx.fillRect(trunkX, p.y + 24, trunkW, VIEW_H - (p.y + 24));
          ctx.fillStyle = isSnow ? '#e2e8f0' : '#fc9838';
          ctx.fillRect(trunkX + 4, p.y + 26, 6, VIEW_H - (p.y + 26));
          ctx.fillStyle = isSnow ? '#475569' : '#3b1408';
          for (let tx = trunkX + 14; tx < trunkX + trunkW - 8; tx += 18) {
            for (let ty = p.y + 34; ty < VIEW_H; ty += 28) {
              ctx.fillRect(tx, ty, 4, 15);
            }
          }
          ctx.strokeStyle = isSnow ? '#1e293b' : '#2a0a06';
          ctx.lineWidth = 3;
          ctx.strokeRect(trunkX, p.y + 24, trunkW, VIEW_H - (p.y + 24));

          // 2) 波浪圓弧樹冠（6-3 為純白覆雪樹冠，其餘為鮮綠）
          ctx.fillStyle = isSnow ? '#f8fafc' : '#00a800';
          ctx.beginPath();
          ctx.roundRect(sx, p.y, p.w, 32, 16);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isSnow ? '#ffffff' : '#80d010';
          ctx.beginPath();
          ctx.roundRect(sx + 8, p.y + 4, p.w - 16, 9, 5);
          ctx.fill();
          ctx.fillStyle = isSnow ? '#cbd5e1' : '#005800';
          for (let gx = sx + 18; gx < sx + p.w - 18; gx += 32) {
            ctx.fillRect(gx, p.y + 20, 10, 5);
          }
          ctx.restore();
          continue;
        }

        if (p.skyBridge) {
          ctx.save();
          // 1) 下方直通海面的咖啡石柱支撐
          if (Array.isArray(p.pillars)) {
            for (const pilX of p.pillars) {
              const psx = pilX - camX;
              for (let py = p.y + p.h; py < VIEW_H; py += BLOCK_SIZE) {
                ctx.fillStyle = '#c84c0c';
                ctx.fillRect(psx, py, BLOCK_SIZE, BLOCK_SIZE);
                ctx.fillStyle = '#fc9838';
                ctx.fillRect(psx + 2, py + 2, BLOCK_SIZE - 4, 5);
                ctx.strokeStyle = '#2a0a06';
                ctx.lineWidth = 2.5;
                ctx.strokeRect(psx, py, BLOCK_SIZE, BLOCK_SIZE);
              }
            }
          }
          // 2) 頂部經典綠色鋸齒波浪草紋護欄
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let gx = sx; gx <= sx + p.w; gx += 12) {
            const gy = p.y - 4 - ((Math.floor((gx - sx) / 12) % 2 === 0) ? 7 : 0);
            if (gx === sx) ctx.moveTo(gx, gy);
            else ctx.lineTo(gx, gy);
          }
          ctx.stroke();
          // 3) 紅白相間格子橋面
          const tileW = 16;
          for (let bx = 0; bx < p.w; bx += tileW) {
            const colIdx = Math.floor(bx / tileW);
            ctx.fillStyle = (colIdx % 2 === 0) ? '#ef4444' : '#ffffff';
            ctx.fillRect(sx + bx, p.y, Math.min(tileW, p.w - bx), p.h);
            ctx.fillStyle = (colIdx % 2 === 0) ? '#ffffff' : '#ef4444';
            ctx.fillRect(sx + bx, p.y + p.h * 0.5, Math.min(tileW, p.w - bx), p.h * 0.5);
          }
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.strokeRect(sx, p.y, p.w, p.h);
          ctx.restore();
          continue;
        }

        if (p.coralDeck) {
          for (let i = 0; i < p.cols; i++) {
            ctx.drawImage(blockTextures.coralStone, sx + i * BLOCK_SIZE, p.y, BLOCK_SIZE, p.h);
          }
          continue;
        }

        if (p.brickDeck) {
          ctx.save();
          ctx.fillStyle = '#c84c0c';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.fillRect(sx, p.y, p.w, p.h);
          ctx.fillStyle = '#fc9838';
          ctx.fillRect(sx, p.y, p.w, 6);
          ctx.strokeRect(sx, p.y, p.w, p.h);
          for (let i = 1; i < p.cols; i++) {
            ctx.beginPath();
            ctx.moveTo(sx + i * BLOCK_SIZE, p.y);
            ctx.lineTo(sx + i * BLOCK_SIZE, p.y + p.h);
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }

        if (p.castlePlatform) {
          // 第 4 關熔岩橋上方專屬灰石鐵框浮空跳台
          ctx.save();
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.5;
          ctx.fillRect(sx, p.y, p.w, p.h);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(sx, p.y, p.w, 6);
          ctx.strokeRect(sx, p.y, p.w, p.h);
          for (let i = 1; i < p.cols; i++) {
            ctx.beginPath();
            ctx.moveTo(sx + i * BLOCK_SIZE, p.y);
            ctx.lineTo(sx + i * BLOCK_SIZE, p.y + p.h);
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }

        if (currentStage >= 45 && currentStage <= 48) {
          if (p.bookmarkPlat) {
            ctx.save();
            ctx.fillStyle = 'rgba(15, 6, 16, 0.42)';
            ctx.fillRect(sx + 6, p.y + p.h, Math.max(12, p.w - 12), 8);
            const bmGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
            bmGrad.addColorStop(0, '#e11d48');
            bmGrad.addColorStop(0.55, '#9f1239');
            bmGrad.addColorStop(1, '#4c0519');
            ctx.fillStyle = bmGrad;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(sx, p.y, p.w, p.h, 6);
            else ctx.rect(sx, p.y, p.w, p.h);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
            ctx.fillRect(sx + 8, p.y + 3, p.w - 16, 3);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx + 10, p.y + p.h, 4, 16);
            ctx.fillRect(sx + p.w - 14, p.y + p.h, 4, 16);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🔖 書籤跳台', sx + p.w * 0.5, p.y + 17);
            ctx.restore();
            continue;
          }
          // 🌿🌉📖 12-1 / 12-2 / 12-3 雙材質混搭平台：低層/跨溝＝叢林原木吊橋棧板；高層/Boss區＝風化苔蘚古石台
          const isWoodBridge = (p.y > GROUND_Y - 170) && (p.x < 10400);
          ctx.save();
          // 柔和底部浮空陰影
          ctx.fillStyle = 'rgba(8, 16, 10, 0.36)';
          ctx.fillRect(sx + 6, p.y + p.h, Math.max(12, p.w - 12), 7);

          if (isWoodBridge) {
            // === 原木吊橋／木棧台 ===
            // 底部短短的斜撐木條（純視覺裝飾，呼應背景木架）
            ctx.strokeStyle = '#3d2817';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(sx + 18, p.y + p.h);
            ctx.lineTo(sx + 4, p.y + p.h + 16);
            ctx.moveTo(sx + p.w - 18, p.y + p.h);
            ctx.lineTo(sx + p.w - 4, p.y + p.h + 16);
            ctx.stroke();

            // 橫向原木主樑
            const logGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
            logGrad.addColorStop(0, '#7c5534');
            logGrad.addColorStop(0.45, '#5e3d23');
            logGrad.addColorStop(1, '#3b2413');
            ctx.fillStyle = logGrad;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(sx, p.y, p.w, p.h, 5);
            else ctx.rect(sx, p.y, p.w, p.h);
            ctx.fill();

            // 原木板塊分縫、細木紋與麻繩綑綁
            const plankW = 36;
            for (let px0 = 0; px0 < p.w; px0 += plankW) {
              const curW = Math.min(plankW, p.w - px0);
              const bx = sx + px0;
              // 木紋高光線
              ctx.fillStyle = 'rgba(212, 169, 120, 0.22)';
              ctx.fillRect(bx + 3, p.y + 4, Math.max(4, curW - 6), 2);
              ctx.fillStyle = 'rgba(30, 16, 8, 0.35)';
              ctx.fillRect(bx + 5, p.y + 13, Math.max(4, curW - 10), 2);
              if (px0 > 0) {
                ctx.strokeStyle = '#29170b';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(bx, p.y + 1);
                ctx.lineTo(bx, p.y + p.h - 1);
                ctx.stroke();
              }
            }

            // 兩端與中段麻繩綑綁細節
            const ropeXs = [sx + 10, sx + p.w - 16];
            if (p.w > 180) ropeXs.push(sx + p.w * 0.5 - 3);
            ropeXs.forEach((rx) => {
              ctx.fillStyle = '#a88c5c';
              ctx.fillRect(rx, p.y - 1, 6, p.h + 2);
              ctx.strokeStyle = '#5c4828';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(rx, p.y + 6); ctx.lineTo(rx + 6, p.y + 9);
              ctx.moveTo(rx, p.y + 14); ctx.lineTo(rx + 6, p.y + 17);
              ctx.stroke();
            });

            // 些許青苔與頂緣暖光
            ctx.fillStyle = 'rgba(72, 108, 56, 0.72)';
            ctx.fillRect(sx + 18, p.y, Math.min(34, p.w * 0.25), 4);
            ctx.fillRect(sx + p.w - 48, p.y, Math.min(28, p.w * 0.2), 4);
            ctx.fillStyle = 'rgba(232, 204, 162, 0.45)';
            ctx.fillRect(sx + 3, p.y, p.w - 6, 2);

            ctx.strokeStyle = '#24140a';
            ctx.lineWidth = 2.2;
            ctx.strokeRect(sx, p.y, p.w, p.h);
          } else {
            // === 古遺跡風化懸空苔蘚石台 ===
            const stoneH = Math.max(26, p.h);
            // 帶斜切缺角的古石外輪廓
            ctx.beginPath();
            ctx.moveTo(sx + 6, p.y);
            ctx.lineTo(sx + p.w - 6, p.y);
            ctx.lineTo(sx + p.w, p.y + 6);
            ctx.lineTo(sx + p.w - 4, p.y + stoneH);
            ctx.lineTo(sx + 4, p.y + stoneH);
            ctx.lineTo(sx, p.y + 6);
            ctx.closePath();

            const stGrad = ctx.createLinearGradient(0, p.y, 0, p.y + stoneH);
            stGrad.addColorStop(0, '#6c6654');
            stGrad.addColorStop(0.5, '#524e40');
            stGrad.addColorStop(1, '#343228');
            ctx.fillStyle = stGrad;
            ctx.fill();

            // 內部分割成 3~5 塊不規則古石磚
            const segCount = Math.max(3, Math.round(p.w / 52));
            const segW = p.w / segCount;
            ctx.strokeStyle = '#22211a';
            ctx.lineWidth = 2;
            for (let si = 1; si < segCount; si++) {
              const jx = sx + si * segW + ((si % 2 === 0) ? 3 : -3);
              ctx.beginPath();
              ctx.moveTo(jx, p.y + 2);
              ctx.lineTo(jx + ((si % 2 === 0) ? -2 : 2), p.y + stoneH - 2);
              ctx.stroke();
            }
            ctx.stroke();

            // 頂面覆蓋薄層暗青苔＋暖石邊緣高光
            ctx.fillStyle = '#3d5a34';
            ctx.fillRect(sx + 5, p.y, p.w - 10, 6);
            ctx.fillStyle = 'rgba(218, 212, 174, 0.55)';
            ctx.fillRect(sx + 6, p.y, p.w - 12, 2);

            // 底部垂墜 2~3 條微風搖曳藤蔓
            const vineCount = Math.max(2, Math.min(3, Math.floor(p.w / 75)));
            ctx.strokeStyle = '#35542d';
            ctx.lineWidth = 2.2;
            for (let vi = 0; vi < vineCount; vi++) {
              const vx = sx + 22 + vi * ((p.w - 44) / Math.max(1, vineCount - 1));
              const vLen = 16 + ((Math.floor(p.x) + vi * 13) % 14);
              const sway = Math.sin(nowSec * 2.2 + p.x * 0.01 + vi * 1.7) * 4;
              ctx.beginPath();
              ctx.moveTo(vx, p.y + stoneH - 1);
              ctx.quadraticCurveTo(vx + sway * 0.5, p.y + stoneH + vLen * 0.5, vx + sway, p.y + stoneH + vLen);
              ctx.stroke();
              // 藤蔓小葉
              ctx.fillStyle = '#4e7340';
              ctx.beginPath();
              ctx.arc(vx + sway * 0.7, p.y + stoneH + vLen * 0.65, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
          continue;
        }

        const platTex = p.underground ? blockTextures.ugGround : blockTextures.grass;
        for (let i = 0; i < p.cols; i++) {
          ctx.drawImage(platTex, sx + i * BLOCK_SIZE, p.y, BLOCK_SIZE, BLOCK_SIZE);
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + i * BLOCK_SIZE, p.y, BLOCK_SIZE, BLOCK_SIZE);
        }
      }

      for (const blk of blocks) {
        if (blk.broken) continue;
        const sx = blk.x - camX;
        if (sx + blk.w < -60 || sx > VIEW_W + 60) continue;
        const sy = blk.y + blk.bumpY;
        if (blk.hidden && !blk.revealed) {
          // 隱藏金幣磚微弱閃光提示
          ctx.save();
          ctx.globalAlpha = 0.25 + Math.sin(nowSec * 5 + blk.x) * 0.2;
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✦', sx + blk.w / 2, sy + blk.h / 2 + 6);
          ctx.restore();
          continue;
        }
        if (currentStage >= 45 && currentStage <= 48) {
          // 🌿🌉📖 12-1 / 12-2 / 12-3 專屬：古石雕風問號磚（未頂過＝古銅金雕紋砂岩磚；已頂過＝風化暗石塊）
          ctx.save();
          if (blk.used) {
            const uGrad = ctx.createLinearGradient(sx, sy, sx, sy + blk.h);
            uGrad.addColorStop(0, '#444137');
            uGrad.addColorStop(1, '#2a2821');
            ctx.fillStyle = uGrad;
            ctx.fillRect(sx, sy, blk.w, blk.h);
            // 內凹古石框與風化裂紋
            ctx.strokeStyle = '#1b1a15';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(sx, sy, blk.w, blk.h);
            ctx.strokeStyle = 'rgba(20, 19, 14, 0.65)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(sx + 5, sy + 5, blk.w - 10, blk.h - 10);
            ctx.beginPath();
            ctx.moveTo(sx + 10, sy + 10);
            ctx.lineTo(sx + 18, sy + 20);
            ctx.lineTo(sx + 14, sy + 32);
            ctx.stroke();
            // 些許青苔
            ctx.fillStyle = 'rgba(62, 94, 48, 0.65)';
            ctx.fillRect(sx + 4, sy + 1, 14, 4);
          } else {
            const qGrad = ctx.createLinearGradient(sx, sy, sx, sy + blk.h);
            qGrad.addColorStop(0, '#786d54');
            qGrad.addColorStop(0.55, '#5b523e');
            qGrad.addColorStop(1, '#3e382a');
            ctx.fillStyle = qGrad;
            ctx.fillRect(sx, sy, blk.w, blk.h);
            // 古石受光浮雕框
            ctx.strokeStyle = '#241f16';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(sx, sy, blk.w, blk.h);
            ctx.strokeStyle = 'rgba(218, 196, 138, 0.55)';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(sx + 4, sy + 4, blk.w - 8, blk.h - 8);
            // 四角石雕鉚點
            ctx.fillStyle = '#332d21';
            ctx.fillRect(sx + 6, sy + 6, 4, 4);
            ctx.fillRect(sx + blk.w - 10, sy + 6, 4, 4);
            ctx.fillRect(sx + 6, sy + blk.h - 10, 4, 4);
            ctx.fillRect(sx + blk.w - 10, sy + blk.h - 10, 4, 4);
            // 上緣微青苔
            ctx.fillStyle = 'rgba(72, 108, 56, 0.72)';
            ctx.fillRect(sx + 3, sy + 1, 16, 4);
            // 中央古銅金浮雕問號（微閃爍）
            const glow = 0.85 + Math.sin(nowSec * 5 + blk.x * 0.05) * 0.15;
            ctx.font = `900 ${Math.round(blk.h * 0.62)}px "Georgia", serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#261e0f';
            ctx.fillText('?', sx + blk.w * 0.5 + 1.5, sy + blk.h * 0.54 + 1.5);
            ctx.fillStyle = `rgba(250, 204, 21, ${glow})`;
            ctx.fillText('?', sx + blk.w * 0.5, sy + blk.h * 0.52);
          }
          ctx.restore();
          continue;
        }
        const tex = (blk.type === 'qblock' || blk.type === 'hiddenCoin')
          ? (blk.used ? blockTextures.used : blockTextures.qblock)
          : (blk.underground ? blockTextures.ugBrick : blockTextures.brick);
        ctx.drawImage(tex, sx, sy, blk.w, blk.h);
        ctx.strokeStyle = blk.comeback && !blk.used ? '#fde047' : '#2a0a06';
        ctx.lineWidth = blk.comeback && !blk.used ? 4 : 2.5;
        ctx.strokeRect(sx, sy, blk.w, blk.h);
        if (blk.bossCannon && blk.cannonActive && bossArenaLocked && bossRef && !bossRef.dead) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 10) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🎯 頂我開砲！', sx + blk.w / 2, tagY);
          ctx.fillText('🎯 頂我開砲！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossSealKey && blk.sealActive && bossArenaLocked && w2_4AxeLocks > 0) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 10) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText(`🔑 頂我解鎖 (${w2_4AxeLocks})`, sx + blk.w / 2, tagY);
          ctx.fillText(`🔑 頂我解鎖 (${w2_4AxeLocks})`, sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossRevealStar && blk.revealActive && bossArenaLocked && w3_1ClonePhase) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 10) * 0.35;
          ctx.strokeStyle = `rgba(232, 121, 249, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#3b0764';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🌟 頂我破分身！', sx + blk.w / 2, tagY);
          ctx.fillText('🌟 頂我破分身！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossStarCharge && blk.starReady && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 10) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('⭐ 頂我變無敵星！', sx + blk.w / 2, tagY);
          ctx.fillText('⭐ 頂我變無敵星！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossWeightQuiz && blk.weightActive && w3_3TrialActive) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 11) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('⚖️ 頂我放黃金砝碼！', sx + blk.w / 2, tagY);
          ctx.fillText('⚖️ 頂我放黃金砝碼！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossFrostSwitch && blk.frostActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 11) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('❄️ 頂我冰霜滅火！', sx + blk.w / 2, tagY);
          ctx.fillText('❄️ 頂我冰霜滅火！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossLightning && blk.lightActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('⚡ 頂我召雷擊落！', sx + blk.w / 2, tagY);
          ctx.fillText('⚡ 頂我召雷擊落！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossWarpJam && blk.jamActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(192, 132, 252, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#e9d5ff';
          ctx.strokeStyle = '#3b0764';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🌀 頂我干擾傳送門！', sx + blk.w / 2, tagY);
          ctx.fillText('🌀 頂我干擾傳送門！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossRadar && blk.radarActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('📡 頂我反彈追蹤飛彈！', sx + blk.w / 2, tagY);
          ctx.fillText('📡 頂我反彈追蹤飛彈！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossSpringSlam && blk.slamActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('⚡ 踩彈簧頂我破盾！', sx + blk.w / 2, tagY);
          ctx.fillText('⚡ 踩彈簧頂我破盾！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossSkyBeacon && blk.beaconActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('✈️ 頂我鎖定空襲破盾！', sx + blk.w / 2, tagY);
          ctx.fillText('✈️ 頂我鎖定空襲破盾！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossClockReverse && blk.clockActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('⏱️ 頂我逆轉火棒！', sx + blk.w / 2, tagY);
          ctx.fillText('⏱️ 頂我逆轉火棒！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossBell71 && blk.bellActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🎺 頂我敲下課鐘反擊！', sx + blk.w / 2, tagY);
          ctx.fillText('🎺 頂我敲下課鐘反擊！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossSonar72 && blk.sonarActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🫧 踩藍泡頂我發射聲納！', sx + blk.w / 2, tagY);
          ctx.fillText('🫧 踩藍泡頂我發射聲納！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossNet73 && blk.netActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🎣 頂我撒黃金漁網反擊！', sx + blk.w / 2, tagY);
          ctx.fillText('🎣 頂我撒黃金漁網反擊！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossCompass74 && blk.compassActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = blk.compassCol || '#c084fc';
          ctx.globalAlpha = pulse;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.globalAlpha = 1;
          ctx.fillStyle = blk.compassCol || '#e9d5ff';
          ctx.strokeStyle = '#1e1b4b';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText(`🧭 頂我：${blk.compassTier}`, sx + blk.w / 2, tagY);
          ctx.fillText(`🧭 頂我：${blk.compassTier}`, sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossMirrorLight && blk.mirrorActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('💡 頂我聚光燈破盾！', sx + blk.w / 2, tagY);
          ctx.fillText('💡 頂我聚光燈破盾！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossValve && blk.valveActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🔧 頂我加壓沖飛主任！', sx + blk.w / 2, tagY);
          ctx.fillText('🔧 頂我加壓沖飛主任！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossCoil && blk.coilActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 14) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 9) * 5;
          ctx.strokeText('⚡ 頂我召雷破盾！', sx + blk.w / 2, tagY);
          ctx.fillText('⚡ 頂我召雷破盾！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossAnvil && blk.anvilActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 14) * 0.35;
          ctx.strokeStyle = `rgba(249, 115, 22, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 9) * 5;
          ctx.strokeText('🧲 頂我反彈鐵鎚！', sx + blk.w / 2, tagY);
          ctx.fillText('🧲 頂我反彈鐵鎚！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossWindFan && blk.fanActive && bossArenaLocked) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 5;
          ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 4;
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
          ctx.strokeText('🌪️ 踩菇彈跳頂我吹飛孢子！', sx + blk.w / 2, tagY);
          ctx.fillText('🌪️ 踩菇彈跳頂我吹飛孢子！', sx + blk.w / 2, tagY);
          ctx.restore();
        }
        if (blk.bossMazeRune && bossArenaLocked && w4_4IllusionLocks > 0) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 12) * 0.35;
          if (blk.runeTrue) {
            ctx.strokeStyle = `rgba(52, 211, 153, ${pulse})`;
            ctx.lineWidth = 5;
            ctx.strokeRect(sx - 4, sy - 4, blk.w + 8, blk.h + 8);
            ctx.fillStyle = '#6ee7b7';
            ctx.strokeStyle = '#064e3b';
            ctx.lineWidth = 4;
            ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            const tagY = sy - 14 + Math.sin(nowSec * 8) * 5;
            ctx.strokeText('🔮 翠綠真符文！頂我破幻！', sx + blk.w / 2, tagY);
            ctx.fillText('🔮 翠綠真符文！頂我破幻！', sx + blk.w / 2, tagY);
          } else {
            ctx.strokeStyle = `rgba(168, 85, 247, ${0.45 + Math.sin(nowSec * 8) * 0.25})`;
            ctx.lineWidth = 3.5;
            ctx.strokeRect(sx - 3, sy - 3, blk.w + 6, blk.h + 6);
            ctx.fillStyle = '#d8b4fe';
            ctx.font = '800 12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('😈 紫色假幻影', sx + blk.w / 2, sy - 10);
          }
          ctx.restore();
        }
      }

      // 動態移動平台
      for (const mp of movingPlatforms) {
        const sx = mp.x - camX;
        if (sx + mp.w < -60 || sx > VIEW_W + 60) continue;
        ctx.save();
        if (mp.ruinBronzeLift) {
          const lg = ctx.createLinearGradient(0, mp.y, 0, mp.y + mp.h);
          lg.addColorStop(0, '#b45309');
          lg.addColorStop(0.45, '#78350f');
          lg.addColorStop(1, '#451a03');
          ctx.fillStyle = lg;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(sx, mp.y, mp.w, mp.h, 7);
          else ctx.rect(sx, mp.y, mp.w, mp.h);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.82)';
          ctx.fillRect(sx + 10, mp.y + 4, mp.w - 20, 4);
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(mp.axis === 'x' ? '◀ 青銅石台 ▶' : '▲ 青銅升降台 ▼', sx + mp.w / 2, mp.y + 20);
        } else if (mp.classic13) {
          // 還原 World 1-3 經典窄條橘紅格子移動踏板
          ctx.fillStyle = '#c84c0c';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.fillRect(sx, mp.y, mp.w, mp.h);
          ctx.strokeRect(sx, mp.y, mp.w, mp.h);
          ctx.fillStyle = '#fcbcb0';
          ctx.fillRect(sx + 2, mp.y + 2, mp.w - 4, 4);
          ctx.fillStyle = '#2a0a06';
          for (let tx = sx + 14; tx < sx + mp.w - 8; tx += 16) {
            ctx.fillRect(tx, mp.y + 6, 4, mp.h - 8);
          }
        } else {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(sx, mp.y, mp.w, mp.h, 8);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(sx + 8, mp.y + 4, mp.w - 16, 5);
          ctx.fillStyle = '#2a0a06';
          ctx.font = '900 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(mp.axis === 'x' ? '◀ 移動 ▶' : '▲ 升降 ▼', sx + mp.w / 2, mp.y + 17);
        }
        ctx.restore();
      }

      // 操場彈簧跳箱
      for (const sp of springs) {
        const sx = sp.x - camX;
        if (sx + sp.w < -60 || sx > VIEW_W + 60) continue;
        const curH = Math.round(sp.h * (1 - sp.compress * 0.45));
        const topY = sp.y - curH;
        ctx.save();
        // 彈簧線圈
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx + 10, sp.y - 4);
        ctx.lineTo(sx + sp.w - 10, topY + curH * 0.65);
        ctx.lineTo(sx + 10, topY + curH * 0.35);
        ctx.lineTo(sx + sp.w - 10, topY + 10);
        ctx.stroke();
        // 彈簧頂板
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(sx, topY, sp.w, 12, 5);
        ctx.fill(); ctx.stroke();
        // 底座
        ctx.fillStyle = sp.isW2Spring ? '#ffffff' : '#facc15';
        ctx.fillRect(sx + 4, sp.y - 8, sp.w - 8, 8);
        ctx.strokeRect(sx + 4, sp.y - 8, sp.w - 8, 8);
        if (sp.isW2Spring) {
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeText('🦘 2-1 超級大彈簧', sx + sp.w / 2, topY - 12);
          ctx.fillText('🦘 2-1 超級大彈簧', sx + sp.w / 2, topY - 12);
        }
        ctx.restore();
      }

      // 向日葵存檔旗
      for (const cp of checkpoints) {
        const sx = cp.x - camX;
        if (sx < -80 || sx > VIEW_W + 80) continue;
        ctx.save();
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 3;
        ctx.fillRect(sx - 4, cp.y - 108, 8, 108);
        ctx.strokeRect(sx - 4, cp.y - 108, 8, 108);
        // 旗面
        ctx.fillStyle = cp.activated ? '#22c55e' : '#64748b';
        ctx.beginPath();
        ctx.moveTo(sx + 4, cp.y - 104);
        ctx.lineTo(sx + 68, cp.y - 84);
        ctx.lineTo(sx + 4, cp.y - 64);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 頂端向日葵球
        ctx.fillStyle = cp.activated ? '#facc15' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(sx, cp.y - 112, 11, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = cp.activated ? '#86efac' : '#e2e8f0';
        ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cp.activated ? '🚩 已存檔' : '🚩 存檔旗', sx + 12, cp.y - 128);
        ctx.restore();
      }

      // 第2關天花板藍磚牆與屋頂傳說寶庫入口
      for (const cb of ceilingBlocks) {
        const sx = cb.x - camX;
        if (sx + cb.w < -40 || sx > VIEW_W + 40) continue;
        if (cb.coralStone) {
          ctx.drawImage(blockTextures.coralStone, sx, cb.y, cb.w, cb.h);
        } else if (cb.castleStone) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(sx, cb.y, cb.w, cb.h);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx, cb.y, cb.w, 4);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, cb.y, cb.w, cb.h);
        } else {
          ctx.drawImage(blockTextures.ugBrick, sx, cb.y, cb.w, cb.h);
          ctx.strokeStyle = '#082f49';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, cb.y, cb.w, cb.h);
        }
      }

      // 第 1 關（1-1）與各戶外關卡起點：繪製本局隨機配對的東勢國小出發校園地標
      if (currentStage === 1) {
        const s1StartX = 8 - camX;
        if (s1StartX > -460 && s1StartX < VIEW_W + 100) {
          drawCampusLandmark('start', s1StartX);
        }
      } else if (w2CastleDecor && !isCastleStage() && currentStage !== 2 && currentStage !== 3 && currentStage !== 6 && currentStage !== 14) {
        const csx = w2CastleDecor.x - camX;
        if (csx + 480 > -60 && csx < VIEW_W + 60) {
          if (!drawCampusLandmark('start', csx - 8)) {
            drawFallbackBrickCastle(csx, w2CastleDecor.y + 44, w2CastleDecor.w, w2CastleDecor.h - 44);
          }
        }
      }
      if (currentStage === 9 || currentStage === 10 || currentStage === 17 || currentStage === 18) {
        // 還原 World 3-1 / 3-2 / 5-1 經典雪白覆雪樹林與木柵欄！
        [280, 440, 760, 1020, 1360, 2140, 2480, 3560, 4120, 4840, 5140, 5880, 6520, 7220].forEach((tx0, idx) => {
          const tsx = tx0 - camX;
          if (tsx < -100 || tsx > VIEW_W + 100) return;
          ctx.save();
          const tall = idx % 2 === 1;
          const h = tall ? 104 : 68;
          // 樹幹
          ctx.fillStyle = '#fca5a5';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.fillRect(tsx - 6, GROUND_Y - h + 26, 12, h - 26);
          ctx.strokeRect(tsx - 6, GROUND_Y - h + 26, 12, h - 26);
          // 雪白樹冠
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(tsx - 18, GROUND_Y - h, 36, tall ? 56 : 36, 18);
          ctx.fill(); ctx.stroke();
          // 柵欄點綴
          if (idx % 3 === 0) {
            ctx.fillStyle = '#ea580c';
            ctx.strokeStyle = '#2a0a06';
            ctx.lineWidth = 2;
            for (let f = 0; f < 3; f++) {
              ctx.fillRect(tsx + 34 + f * 18, GROUND_Y - 32, 8, 32);
              ctx.strokeRect(tsx + 34 + f * 18, GROUND_Y - 32, 8, 32);
            }
            ctx.fillRect(tsx + 28, GROUND_Y - 22, 56, 7);
          }
          ctx.restore();
        });
      }
      if (currentStage === 5) {
        [320, 1340, 2120, 3420, 4420, 5780, 7060].forEach((fx0, tIdx) => {
          const fsx = fx0 - camX;
          if (fsx < -160 || fsx > VIEW_W + 160) return;
          ctx.save();
          if (!drawPropTree(fsx + 42, GROUND_Y, tIdx, 126)) {
            ctx.fillStyle = '#16a34a';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(fsx + 18, GROUND_Y - 12, 18, Math.PI, 0);
            ctx.arc(fsx + 42, GROUND_Y - 18, 22, Math.PI, 0);
            ctx.arc(fsx + 66, GROUND_Y - 12, 18, Math.PI, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 2.5;
          ctx.fillStyle = '#facc15';
          ctx.fillRect(fsx + 96, GROUND_Y - 34, 8, 34);
          ctx.fillRect(fsx + 118, GROUND_Y - 34, 8, 34);
          ctx.fillRect(fsx + 140, GROUND_Y - 34, 8, 34);
          ctx.fillRect(fsx + 90, GROUND_Y - 24, 64, 7);
          ctx.strokeRect(fsx + 96, GROUND_Y - 34, 8, 34);
          ctx.strokeRect(fsx + 118, GROUND_Y - 34, 8, 34);
          ctx.strokeRect(fsx + 140, GROUND_Y - 34, 8, 34);
          ctx.restore();
        });

      }
      // 統一繪製 2-1／3-1／6-2 魔豆藤蔓方塊與生長藤蔓
      if (w2VineBlock) {
        const vx = w2VineBlock.x + w2VineBlock.w / 2 - camX;
        if (vx > -80 && vx < VIEW_W + 80) {
          if (!w2VineActive) {
            ctx.save();
            ctx.fillStyle = '#86efac';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3;
            ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            const bob = Math.sin(nowSec * 6) * 4;
            ctx.strokeText('🌱 魔豆磚', vx, w2VineBlock.y - 12 + bob);
            ctx.fillText('🌱 魔豆磚', vx, w2VineBlock.y - 12 + bob);
            ctx.restore();
          } else {
            ctx.save();
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 12;
            ctx.beginPath();
            ctx.moveTo(vx, w2VineBlock.y);
            ctx.lineTo(vx, w2VineTopY);
            ctx.stroke();
            ctx.fillStyle = '#4ade80';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 2;
            for (let vy = w2VineBlock.y - 20; vy >= w2VineTopY + 12; vy -= 32) {
              ctx.beginPath();
              ctx.ellipse(vx - 13, vy, 12, 6, -0.4, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.beginPath();
              ctx.ellipse(vx + 13, vy - 12, 12, 6, 0.4, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#2a0a06';
            ctx.lineWidth = 3;
            ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText('🌿 按 ↑ 爬上雲端天堂！', vx, w2VineBlock.y - 18);
            ctx.fillText('🌿 按 ↑ 爬上雲端天堂！', vx, w2VineBlock.y - 18);
            ctx.restore();
          }
        }
      }

      // 第 4 關 & 第 8 關（2-4）：熔岩吊橋、鎖鏈、金色斬斷斧頭、旋轉火棒、Podoboo 跳躍火球與終點石室
      if (isCastleStage()) {
        // 1) 熔岩吊橋（逐節崩塌特效）
        if (castleBridge && castleBridge.collapsedCount < castleBridge.segments) {
          const segW = castleBridge.w / castleBridge.segments;
          const remain = castleBridge.segments - castleBridge.collapsedCount;
          for (let i = 0; i < remain; i++) {
            const bx = castleBridge.x + i * segW - camX;
            if (bx + segW < -40 || bx > VIEW_W + 40) continue;
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(bx, castleBridge.y, segW, 10);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(bx, castleBridge.y + 10, segW, 14);
            ctx.strokeStyle = '#2a0a06';
            ctx.lineWidth = 2;
            ctx.strokeRect(bx, castleBridge.y, segW, 24);
          }
          // 吊橋右側連接斧頭的鐵鎖鏈
          if (castleAxe && !castleAxe.triggered) {
            ctx.save();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 5;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(castleBridge.x + castleBridge.w - camX, castleBridge.y + 4);
            ctx.lineTo(castleAxe.x + 14 - camX, castleAxe.y + 24);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }

        // 2) 金色斬斷斧頭（AXE）
        if (castleAxe && !castleAxe.triggered) {
          const ax = castleAxe.x - camX;
          if (ax > -80 && ax < VIEW_W + 80) {
            const bob = Math.sin(nowSec * 7) * 5;
            ctx.save();
            ctx.translate(ax + 22, castleAxe.y + 26 + bob);
            // 金光外環
            ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
            ctx.beginPath();
            ctx.arc(0, 0, 32 + Math.sin(nowSec * 10) * 4, 0, Math.PI * 2);
            ctx.fill();
            // 斧柄
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#2a0a06';
            ctx.lineWidth = 3;
            ctx.fillRect(-4, -18, 8, 40);
            ctx.strokeRect(-4, -18, 8, 40);
            // 雙面金斧刃
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(-4, -14);
            ctx.lineTo(-22, -22);
            ctx.lineTo(-20, 4);
            ctx.lineTo(-4, -2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(4, -14);
            ctx.lineTo(22, -22);
            ctx.lineTo(20, 4);
            ctx.lineTo(4, -2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 第 16 關（4-4）迷宮假斧頭幻影結界視覺
            if (currentStage === 16 && w4_4IllusionLocks > 0) {
              ctx.strokeStyle = '#c084fc';
              ctx.lineWidth = 4.5;
              ctx.setLineDash([8, 6]);
              ctx.beginPath();
              ctx.arc(0, 0, 34 + Math.sin(nowSec * 10) * 3, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = '#e879f9';
              ctx.strokeStyle = '#3b0764';
              ctx.lineWidth = 3.5;
              ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`🌀 幻影結界×${w4_4IllusionLocks}`, 0, -40);
              ctx.fillText(`🌀 幻影結界×${w4_4IllusionLocks}`, 0, -40);
            }
            // 第 12 關（3-4）烈焰結界視覺：尚未滅火時繪製旋轉烈焰護環與剩餘層數
            if (currentStage === 12 && w3_4FireWallLocks > 0) {
              ctx.strokeStyle = '#f97316';
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.arc(0, 0, 32 + Math.sin(nowSec * 12) * 3, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = '#fde047';
              ctx.strokeStyle = '#7f1d1d';
              ctx.lineWidth = 3.5;
              ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`🔥 火牆×${w3_4FireWallLocks}`, 0, -40);
              ctx.fillText(`🔥 火牆×${w3_4FireWallLocks}`, 0, -40);
            }
            // 第 32 關（8-4）三道星光結界鎖視覺
            if (currentStage === 36 && bossRef && !bossRef.dead && !bossRef.dying) {
              ctx.strokeStyle = '#fb7185';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(-22, -22); ctx.lineTo(22, 22);
              ctx.moveTo(22, -22);  ctx.lineTo(-22, 22);
              ctx.stroke();
              ctx.fillStyle = '#fecdd3';
              ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText('🌋 擊敗主任解鎖', 0, -36);
              ctx.fillText('🌋 擊敗主任解鎖', 0, -36);
            }
            if (currentStage === 32 && w8_4AxeLocks > 0) {
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(-22, -22); ctx.lineTo(22, 22);
              ctx.moveTo(22, -22);  ctx.lineTo(-22, 22);
              ctx.stroke();
              ctx.fillStyle = '#fef08a';
              ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`🌟 星光鎖 (${w8_4AxeLocks}/3)`, 0, -36);
              ctx.fillText(`🌟 星光鎖 (${w8_4AxeLocks}/3)`, 0, -36);
            }
            // 第 28 關（7-4）三層迷宮羅盤鎖視覺
            if (currentStage === 28 && w7_4AxeLocks > 0) {
              ctx.strokeStyle = '#c084fc';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(-22, -22); ctx.lineTo(22, 22);
              ctx.moveTo(22, -22);  ctx.lineTo(-22, 22);
              ctx.stroke();
              ctx.fillStyle = '#e9d5ff';
              ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`🧭 羅盤鎖 (${w7_4AxeLocks}/3)`, 0, -36);
              ctx.fillText(`🧭 羅盤鎖 (${w7_4AxeLocks}/3)`, 0, -36);
            } else if (currentStage === 24 && w6_4AxeLocks > 0) {
              ctx.strokeStyle = '#f97316';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(-22, -22); ctx.lineTo(22, 22);
              ctx.moveTo(22, -22);  ctx.lineTo(-22, 22);
              ctx.stroke();
              ctx.fillStyle = '#fdba74';
              ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`🔨 鐵鏈鎖 (${w6_4AxeLocks}/2)`, 0, -36);
              ctx.fillText(`🔨 鐵鏈鎖 (${w6_4AxeLocks}/2)`, 0, -36);
            } else if (currentStage === 20 && w5_4AxeLocks > 0) {
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(-22, -22); ctx.lineTo(22, 22);
              ctx.moveTo(22, -22);  ctx.lineTo(-22, 22);
              ctx.stroke();
              ctx.fillStyle = '#7dd3fc';
              ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`⚡ 閘門鎖定 (${w5_4AxeLocks}/2)`, 0, -36);
              ctx.fillText(`⚡ 閘門鎖定 (${w5_4AxeLocks}/2)`, 0, -36);
            } else if (currentStage === 8 && w2_4AxeLocks > 0) {
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(-22, -20); ctx.lineTo(22, 20);
              ctx.moveTo(22, -20);  ctx.lineTo(-22, 20);
              ctx.stroke();
              ctx.fillStyle = '#fb7185';
              ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(`🔒 封印中 (${w2_4AxeLocks}/3)`, 0, -34);
              ctx.fillText(`🔒 封印中 (${w2_4AxeLocks}/3)`, 0, -34);
            } else {
              ctx.fillStyle = '#fde047';
              ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText('🪓 斬斷鎖鏈！', 0, -34);
              ctx.fillText('🪓 斬斷鎖鏈！', 0, -34);
            }
            ctx.restore();
          }
        }

        // 3) 旋轉火棒（Fire Bars）
        for (const fb of fireBars) {
          const pcx = fb.cx - camX;
          if (pcx < -220 || pcx > VIEW_W + 220) continue;
          // 褐色石座
          ctx.fillStyle = '#78350f';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.fillRect(pcx - 22, fb.cy - 22, 44, 44);
          ctx.strokeRect(pcx - 22, fb.cy - 22, 44, 44);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(pcx - 16, fb.cy - 16, 32, 32);

          // 旋轉火球鏈（3-4 冰霜滅火變淡藍冰晶；5-4 時鐘逆轉變發光冰藍光劍！）
          const isExtinguished = !!(fb.arenaGuard && w3_4FrostTimer > 0);
          const isClockRev = !!(fb.clockBar && w5_4ReverseTimer > 0);
          for (let k = 0; k <= fb.count; k++) {
            const fx = pcx + Math.cos(fb.angle) * (k * fb.spacing);
            const fy = fb.cy + Math.sin(fb.angle) * (k * fb.spacing);
            ctx.save();
            if (isExtinguished) ctx.globalAlpha = 0.35;
            ctx.fillStyle = isClockRev
              ? ((Math.floor(nowSec * 18 + k) % 2 === 0) ? '#38bdf8' : '#fde047')
              : (isExtinguished ? '#7dd3fc' : ((Math.floor(nowSec * 14 + k) % 2 === 0) ? '#f97316' : '#ef4444'));
            ctx.strokeStyle = isClockRev ? '#0284c7' : '#7f1d1d';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(fx, fy, 11, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // 4) 終點石室裡迎接英雄的夥伴（資料驅動統一繪製：3-4 煊 / 4-4 芳 / 5-4 卉 / 6-4 翊 / 其他城堡關歡呼）
        const RESCUE_PARTNER_CFG = {
          32: { key: 'hero14Full', h: 152, emoji: '🧹', haloR: 108, c0: 'rgba(253, 224, 71, 0.55)', c1: 'rgba(245, 158, 11, 0.36)', c2: 'rgba(245, 158, 11, 0)', fill: '#fef08a', stroke: '#92400e', msg: '🧹 救命呀！快來救魔法少女－萁！', msgY: 166 },
          28: { key: 'hero13Full', h: 152, emoji: '⚡', haloR: 104, c0: 'rgba(253, 224, 71, 0.48)', c1: 'rgba(37, 99, 235, 0.34)',  c2: 'rgba(37, 99, 235, 0)',  fill: '#bae6fd', stroke: '#1e3a8a', msg: '⚡ 救命呀！快來救田徑男孩－宸！', msgY: 166 },
          24: { key: 'hero12Full', h: 152, emoji: '🏐', haloR: 102, c0: 'rgba(253, 224, 71, 0.48)', c1: 'rgba(56, 189, 248, 0.3)',  c2: 'rgba(56, 189, 248, 0)',  fill: '#bae6fd', stroke: '#0c4a6e', msg: '🏐 救命呀！快來救排球王牌－翊！', msgY: 166 },
          20: { key: 'hero11Full', h: 152, emoji: '👑', haloR: 102, c0: 'rgba(253, 224, 71, 0.45)', c1: 'rgba(244, 114, 182, 0.28)', c2: 'rgba(244, 114, 182, 0)', fill: '#fbcfe8', stroke: '#831843', msg: '👑 救命呀！快來救城堡公主－卉！', msgY: 166 },
          16: { key: 'hero10Full', h: 148, emoji: '🔮', haloR: 98,  c0: 'rgba(216, 180, 254, 0.46)', c1: 'rgba(192, 132, 252, 0.28)', c2: 'rgba(192, 132, 252, 0)', fill: '#e9d5ff', stroke: '#581c87', msg: '🍄 救命呀！快來救蘑菇女孩－芳！', msgY: 162 },
          12: { key: 'hero9Full',  h: 148, emoji: '🍄', haloR: 96,  c0: 'rgba(251, 207, 232, 0.46)', c1: 'rgba(244, 114, 182, 0.28)', c2: 'rgba(244, 114, 182, 0)', fill: '#fbcfe8', stroke: '#831843', msg: '🍄 救命呀！快來救蘑菇女孩！',     msgY: 162 }
        };
        const rp = RESCUE_PARTNER_CFG[currentStage];
        if (rp) {
          const rx = 8940 - camX;
          if (rx > -160 && rx < VIEW_W + 160) {
            ctx.save();
            const happyHop = (gameState === 'castleEnd' && castleEnding.phase === 'tribute')
              ? Math.abs(Math.sin(nowSec * 6.5)) * 15
              : Math.sin(nowSec * 2.8) * 3;
            const sh = spriteCache[rp.key];
            if (sh && sh.frames && sh.frames[0]) {
              const fr = sh.frames[0];
              const drawW = rp.h * (fr.sw / Math.max(1, fr.sh));
              const cy = GROUND_Y - rp.h * 0.5 - happyHop;
              const haloGrad = ctx.createRadialGradient(rx, cy, 12, rx, cy, rp.haloR);
              haloGrad.addColorStop(0, rp.c0);
              haloGrad.addColorStop(0.55, rp.c1);
              haloGrad.addColorStop(1, rp.c2);
              ctx.fillStyle = haloGrad;
              ctx.beginPath();
              ctx.arc(rx, cy, rp.haloR, 0, Math.PI * 2);
              ctx.fill();
              ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, rx - drawW / 2, GROUND_Y - rp.h - happyHop + 4, drawW, rp.h);
            } else {
              ctx.font = '76px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(rp.emoji, rx, GROUND_Y - 12 - happyHop);
            }
            if (gameState !== 'castleEnd' || castleEnding.phase !== 'tribute') {
              ctx.fillStyle = rp.fill;
              ctx.strokeStyle = rp.stroke;
              ctx.lineWidth = 4;
              ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeText(rp.msg, rx, GROUND_Y - rp.msgY - happyHop);
              ctx.fillText(rp.msg, rx, GROUND_Y - rp.msgY - happyHop);
            }
            ctx.restore();
          }
        } else if (currentStage === 36) {
          // 🎬 第 36 關（9-4）：城堡深處華麗過場 — 1×4 小武老師揮手(hi) / 哭哭(cry) ＋ 雙大魔王殘影包夾 ＋ 束縛能量索 ＋ 紫黑傳送渦流
          if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
          const w94S = window._w94Sheets || {};
          const hiSheet = (w94S.hi && typeof w94S.hi === 'object' && w94S.hi.frames) ? w94S.hi : null;
          const crySheet = (w94S.cry && typeof w94S.cry === 'object' && w94S.cry.frames) ? w94S.cry : null;
          const fullImg = (w94S.full && typeof w94S.full === 'object' && w94S.full.complete && w94S.full.naturalWidth > 0) ? w94S.full : null;

          const isTribute36 = (gameState === 'castleEnd' && castleEnding.phase === 'tribute');
          const t36 = isTribute36 ? (castleEnding.ayuElapsed || 0) : 0;
          const ayuWorldX = isTribute36 ? (castleEnding.ayuX || 8940) : 8940;
          const ayuWorldY = isTribute36 ? (castleEnding.ayuY || GROUND_Y) : GROUND_Y;
          const ayuSx = ayuWorldX - camX;
          const vortexWorldX = isTribute36 ? (castleEnding.vortexX || 9460) : 9460;
          const vortexSx = Math.min(VIEW_W - 110, vortexWorldX - camX);

          // 吸入傳送渦流係數 (11.2s ~ 12.5s)
          const suckProg = (isTribute36 && t36 >= 11.2) ? Math.min(1, (t36 - 11.2) / 1.25) : 0;
          const suckScale = Math.max(0.08, 1 - suckProg * 0.88);
          const suckAlpha = Math.max(0, 1 - Math.pow(suckProg, 1.5));

          // 0) 第 1 幕：背後修仙白金聖光柱＋腳下雙層旋轉蓮花/八卦法陣
          if (ayuSx > -220 && ayuSx < VIEW_W + 220 && t36 < 5.2) {
            ctx.save();
            const beamA = (t36 < 3.4 ? 0.34 : Math.max(0.08, 0.34 - (t36 - 3.4) * 0.2));
            const bGrad = ctx.createLinearGradient(ayuSx, 0, ayuSx, GROUND_Y);
            bGrad.addColorStop(0, `rgba(254, 249, 195, 0)`);
            bGrad.addColorStop(0.35, `rgba(253, 224, 71, ${beamA * 0.65})`);
            bGrad.addColorStop(1, `rgba(255, 255, 255, ${beamA})`);
            ctx.fillStyle = bGrad;
            ctx.beginPath();
            ctx.moveTo(ayuSx - 52, 0);
            ctx.lineTo(ayuSx + 52, 0);
            ctx.lineTo(ayuSx + 122, GROUND_Y);
            ctx.lineTo(ayuSx - 122, GROUND_Y);
            ctx.closePath();
            ctx.fill();

            // 雙層旋轉金色修仙陣法光環
            ctx.translate(ayuSx, GROUND_Y - 5);
            ctx.scale(1, 0.32);
            ctx.rotate(nowSec * 1.4);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
            ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([18, 12]);
            ctx.rotate(-nowSec * 2.8);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // 0.5) 第 3～4 幕：右緣紫黑裂縫前兆 / 第 4 幕巨型旋轉傳送渦流
          if (isTribute36 && t36 >= 6.8 && t36 < 12.6) {
            const pOpen = (t36 < 8.8) ? Math.min(1, (t36 - 6.8) / 2.0) * 0.52 : (t36 > 12.1 ? Math.max(0, (12.6 - t36) / 0.5) : 1.0);
            const pRad = 132 * pOpen;
            ctx.save();
            ctx.translate(vortexSx, GROUND_Y - 106);
            // 外圈紫電光環
            const outerG = ctx.createRadialGradient(0, 0, pRad * 0.1, 0, 0, pRad * 1.25);
            outerG.addColorStop(0, '#ffffff');
            outerG.addColorStop(0.22, '#f0abfc');
            outerG.addColorStop(0.52, 'rgba(147, 51, 234, 0.82)');
            outerG.addColorStop(0.82, 'rgba(59, 7, 100, 0.55)');
            outerG.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = outerG;
            ctx.beginPath();
            ctx.arc(0, 0, pRad * 1.25, 0, Math.PI * 2);
            ctx.fill();

            // 雙層反向螺旋渦臂
            for (let arm = 0; arm < 5; arm++) {
              ctx.save();
              ctx.rotate(nowSec * 5.2 + (arm * Math.PI * 2) / 5);
              ctx.strokeStyle = arm % 2 === 0 ? 'rgba(245, 208, 254, 0.82)' : 'rgba(56, 189, 248, 0.65)';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(pRad * 0.24, 0, pRad * 0.42, 0, Math.PI * 1.1);
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          }

          // 1) 繪製小武老師（第 1～2 幕：1×4 tea_ayu_hi 揮手乒乓；第 3～4 幕：1×4 tea_ayu_cry 驚恐＆懸空哭哭）
          if (ayuSx > -200 && ayuSx < VIEW_W + 220 && t36 < 12.6) {
            ctx.save();
            ctx.globalAlpha = suckAlpha;
            const happyHop = (isTribute36 && t36 < 3.4) ? Math.abs(Math.sin(nowSec * 6.5)) * 12 : 0;
            const fearShakeX = (isTribute36 && t36 >= 5.2 && t36 < 8.8) ? Math.sin(nowSec * 42) * 3.5 : 0;
            const drawX = ayuSx + fearShakeX;
            const ayuFootY = ayuWorldY - happyHop;

            // 腳底光暈
            ctx.fillStyle = (t36 >= 5.2) ? 'rgba(192, 132, 252, 0.36)' : 'rgba(254, 240, 138, 0.5)';
            ctx.beginPath();
            ctx.ellipse(drawX, ayuWorldY - 4, 52 * suckScale, 13 * suckScale, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(drawX, ayuFootY - (suckProg > 0 ? 78 * suckProg : 0));
            if (suckProg > 0) ctx.rotate(suckProg * 2.6);
            ctx.scale(suckScale, suckScale);

            let drewAyu = false;
            const useCry = isTribute36 && t36 >= 5.2;
            if (useCry && crySheet && crySheet.frames.length > 0) {
              // 第 3 幕剛被包夾先驚恐閃切 (0 ↔ 1)，第 4 幕被架起完整播放哭哭踢腳 (0→1→2→3)
              const fIdx = (t36 < 8.8)
                ? [0, 1][Math.floor(nowSec * 8) % 2]
                : Math.floor(nowSec * 8.5) % crySheet.frames.length;
              const fr = crySheet.frames[fIdx] || crySheet.frames[0];
              const dH = 186;
              const dW = Math.max(70, dH * (fr.sw / Math.max(1, fr.sh)));
              ctx.drawImage(crySheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
              drewAyu = true;
            } else if (!useCry && hiSheet && hiSheet.frames.length > 0) {
              // 乒乓播放 0→1→2→3→2→1，揮手微笑超流暢！
              const pingPong = [0, 1, 2, 3, 2, 1];
              const fIdx = pingPong[Math.floor(nowSec * 6.5) % pingPong.length] % hiSheet.frames.length;
              const fr = hiSheet.frames[fIdx] || hiSheet.frames[0];
              const dH = 186;
              const dW = Math.max(70, dH * (fr.sw / Math.max(1, fr.sh)));
              ctx.drawImage(hiSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
              drewAyu = true;
            } else if (fullImg) {
              const dH = 182;
              const dW = Math.max(66, dH * (fullImg.naturalWidth / Math.max(1, fullImg.naturalHeight)));
              ctx.drawImage(fullImg, -dW * 0.5, -dH, dW, dH);
              drewAyu = true;
            }
            if (!drewAyu) {
              ctx.font = '80px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(useCry ? '😭' : '🧙‍♂️', 0, -22);
            }
            ctx.restore();

            // 第 4 幕飛濺晶瑩淚珠粒子特效
            if (isTribute36 && t36 >= 8.8 && suckProg < 0.7) {
              ctx.fillStyle = '#bae6fd';
              for (let td = 0; td < 4; td++) {
                const phase = (nowSec * 5.2 + td * 0.45) % 1;
                const side = td % 2 === 0 ? -1 : 1;
                const tx = drawX + side * (16 + phase * 38);
                const ty = ayuFootY - 150 - Math.sin(phase * Math.PI) * 26 + phase * 22;
                ctx.beginPath();
                ctx.arc(tx, ty, 3.6 * (1 - phase * 0.4), 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // 小武老師頭頂標籤／驚呼氣泡（避開上方對話框）
            if (suckProg < 0.65) {
              ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 4;
              const ayuBubble = (t36 >= 8.8)
                ? '😱 救命啊！我的寒假作業──！'
                : (t36 >= 5.2 ? '😨 糟糕！兩大魔王追來了！' : (t36 >= 3.4 ? '❗ 咦？地板怎麼在震動？' : '👋 嗨～終於救到我啦！'));
              const bubCol = (t36 >= 8.8) ? '#fecdd3' : (t36 >= 3.4 ? '#fde68a' : '#fef08a');
              const by = Math.max(258, ayuFootY - 196);
              ctx.strokeText(ayuBubble, drawX, by);
              ctx.fillStyle = bubCol;
              ctx.fillText(ayuBubble, drawX, by);
            }
            ctx.restore();
          }

          // 2) 第 3～4 幕（t >= 5.2s）：雙大魔王（思進魔鬼教頭＋俊志主任 1×4 奔跑精靈圖）＋ 殘影 ＋ 紫色束縛能量索！
          if (isTribute36 && t36 >= 5.2 && t36 < 12.6) {
            const drawBossActor = (sheetKey, worldX, facingDir, labelTxt, badgeCol, nativeFacesLeft) => {
              const sx = worldX - camX;
              if (sx < -220 || sx > VIEW_W + 220) return;
              const sh = (typeof getBossSheet === 'function')
                ? getBossSheet(sheetKey, 'run')
                : ((spriteCache && spriteCache.run && spriteCache.run[sheetKey]) ? spriteCache.run[sheetKey] : null);
              const fIdx = Math.floor(nowSec * 10) % 4;
              const flipScale = nativeFacesLeft ? (facingDir > 0 ? -1 : 1) : (facingDir < 0 ? -1 : 1);

              ctx.save();
              ctx.globalAlpha = suckAlpha;
              // 奔跑殘影（第 3 幕高速殺入 / 第 4 幕扛人逃亡）
              if (sh && sh.img && sh.frames && sh.frames.length && suckProg < 0.45) {
                const frG = sh.frames[(fIdx + 3) % sh.frames.length] || sh.frames[0];
                const dH = 196;
                const dW = Math.max(70, dH * (frG.sw / Math.max(1, frG.sh)));
                const ghostOffset = facingDir > 0 ? -36 : 36;
                ctx.save();
                ctx.globalAlpha = 0.24 * suckAlpha;
                ctx.translate(sx + ghostOffset, GROUND_Y);
                ctx.scale(flipScale, 1);
                ctx.drawImage(sh.img, frG.sx, frG.sy, frG.sw, frG.sh, -dW * 0.5, -dH, dW, dH);
                ctx.restore();
              }

              // 主體陰影光環
              ctx.fillStyle = badgeCol + '55';
              ctx.beginPath();
              ctx.ellipse(sx, GROUND_Y - 4, 58 * suckScale, 14 * suckScale, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.save();
              ctx.translate(sx, GROUND_Y - (suckProg > 0 ? 84 * suckProg : 0));
              if (suckProg > 0) ctx.rotate((sheetKey === 'bigmonster1' ? -1 : 1) * suckProg * 2.1);
              ctx.scale(suckScale, suckScale);
              if (sh && sh.img && sh.frames && sh.frames.length) {
                const fr = sh.frames[fIdx % sh.frames.length] || sh.frames[0];
                const dH = 196;
                const dW = Math.max(70, dH * (fr.sw / Math.max(1, fr.sh)));
                ctx.save();
                ctx.scale(flipScale, 1);
                ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
                ctx.restore();
              } else {
                ctx.font = '82px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('👹', 0, -22);
              }
              ctx.restore();

              if (suckProg < 0.65) {
                ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 4;
                const ly = Math.max(256, GROUND_Y - 208);
                ctx.strokeText(labelTxt, sx, ly);
                ctx.fillStyle = badgeCol;
                ctx.fillText(labelTxt, sx, ly);
              }
              ctx.restore();
            };

            const m1W = castleEnding.m1X || 8720;
            const m2W = castleEnding.m2X || 9030;
            const m1F = castleEnding.m1Facing || -1;
            const m2F = castleEnding.m2Facing || -1;

            // 第 4 幕：先畫連接雙魔王與小武老師的「動態紫色束縛能量索」
            if (t36 >= 8.8 && suckProg < 0.85) {
              const s1 = m1W - camX;
              const s2 = m2W - camX;
              const ayuHandY = ayuWorldY - 96;
              ctx.save();
              ctx.globalAlpha = 0.88 * suckAlpha;
              ctx.strokeStyle = '#e879f9';
              ctx.lineWidth = 4.5;
              ctx.shadowColor = '#a855f7';
              ctx.shadowBlur = 12;
              const drawRope = (x1, y1, x2, y2) => {
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                const mx = (x1 + x2) * 0.5;
                const my = (y1 + y2) * 0.5 + Math.sin(nowSec * 18) * 9;
                ctx.quadraticCurveTo(mx, my, x2, y2);
                ctx.stroke();
              };
              drawRope(s1 + 22, GROUND_Y - 106, ayuSx - 26, ayuHandY);
              drawRope(s2 - 22, GROUND_Y - 106, ayuSx + 26, ayuHandY);
              ctx.restore();
            }

            // bigmonster1_run 原始朝左 (nativeFacesLeft=true)；bigmonster2_run 原始朝右 (nativeFacesLeft=false)
            drawBossActor('bigmonster1', m1W, m1F, '👹 魔鬼教頭・思進老師', '#fb7185', true);
            drawBossActor('bigmonster2', m2W, m2F, '😈 大魔王・俊志主任', '#c084fc', false);
          }
        } else {
          const toadX = 8820 - camX;
          if (toadX > -120 && toadX < VIEW_W + 120) {
            ctx.save();
            ctx.font = '72px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🌻', toadX, GROUND_Y - 12);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
            ctx.fillText('向日葵班全體歡呼！', toadX, GROUND_Y - 94);
            ctx.restore();
          }
        }
      }
      if (secretRoofWarp && !secretRoofWarp.triggered) {
        const wx = secretRoofWarp.x - camX;
        if (wx > -120 && wx < VIEW_W + 120) {
          ctx.save();
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(wx, secretRoofWarp.y - 46, 86, 46, 10);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#2a0a06';
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🌟 傳說寶庫', wx + 43, secretRoofWarp.y - 18);
          ctx.restore();
        }
      }

      // 第 14 關（4-2）競技場「3 座時空傳送水管」與即將現身警示箭頭
      if (currentStage === 14 && w4_2WarpPipes.length > 0) {
        w4_2WarpPipes.forEach((wp, idx) => {
          const wx = wp.x - camX;
          if (wx + wp.w < -80 || wx > VIEW_W + 80) return;
          const isTarget = (w4_2WarnTimer > 0 && w4_2TargetPipeIdx === idx);
          ctx.save();
          ctx.fillStyle = isTarget ? '#a855f7' : '#6b21a8';
          ctx.strokeStyle = isTarget ? '#fde047' : '#2e1065';
          ctx.lineWidth = 3.5;
          ctx.fillRect(wx + 6, GROUND_Y - wp.h + 22, wp.w - 12, wp.h - 22);
          ctx.strokeRect(wx + 6, GROUND_Y - wp.h + 22, wp.w - 12, wp.h - 22);
          ctx.fillStyle = isTarget ? '#c084fc' : '#7e22ce';
          ctx.fillRect(wx, GROUND_Y - wp.h, wp.w, 24);
          ctx.strokeRect(wx, GROUND_Y - wp.h, wp.w, 24);
          ctx.fillStyle = isTarget ? '#fde047' : '#e9d5ff';
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(isTarget ? '⚠️ 即將現身！' : '🌀 傳送門', wx + wp.w / 2, GROUND_Y - wp.h - 10 + (isTarget ? Math.sin(nowSec * 16) * 5 : 0));
          ctx.restore();
        });
      }

      // 第 11 關（3-3）經典天平滑輪升降梯（雙滑輪＋吊繩＋雙升降盤）
      for (const bl of balanceLifts) {
        const sx1 = bl.x1 - camX;
        const sx2 = bl.x2 - camX;
        if (sx2 + bl.w2 < -80 || sx1 > VIEW_W + 80) continue;
        const cx1 = sx1 + bl.w1 * 0.5;
        const cx2 = sx2 + bl.w2 * 0.5;
        ctx.save();
        ctx.strokeStyle = bl.isBossScale ? '#facc15' : '#e2e8f0';
        ctx.lineWidth = bl.isBossScale ? 4.5 : 3;
        ctx.beginPath();
        ctx.moveTo(cx1, bl.pulleyY);
        ctx.lineTo(cx2, bl.pulleyY);
        if (!bl.detached) {
          ctx.moveTo(cx1, bl.pulleyY);
          ctx.lineTo(cx1, bl.y1);
          ctx.moveTo(cx2, bl.pulleyY);
          ctx.lineTo(cx2, bl.y2);
        }
        ctx.stroke();

        [cx1, cx2].forEach((px) => {
          ctx.fillStyle = bl.isBossScale ? '#f59e0b' : '#94a3b8';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, bl.pulleyY, bl.isBossScale ? 11 : 8, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        });

        [[sx1, bl.y1, bl.w1], [sx2, bl.y2, bl.w2]].forEach(([px, py, pw]) => {
          ctx.fillStyle = bl.isBossScale ? '#eab308' : '#f97316';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(px, py, pw, bl.h, 6);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = bl.isBossScale ? '#fef08a' : '#fed7aa';
          ctx.fillRect(px + 6, py + 3, pw - 12, 5);
          if (bl.isBossScale) {
            ctx.fillStyle = '#451a03';
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚖️ 天平盤', px + pw * 0.5, py + 16);
          }
        });
        ctx.restore();
      }

      // 第2關連續循環升降電梯
      for (const el of elevators) {
        const sx = el.x - camX;
        if (sx + el.w < -60 || sx > VIEW_W + 60) continue;
        ctx.save();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(sx + el.w / 2, el.minY);
        ctx.lineTo(sx + el.w / 2, el.maxY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = el.dir < 0 ? '#38bdf8' : '#f59e0b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(sx, el.y, el.w, el.h, 8);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(el.dir < 0 ? '▲ 循環上升 ▲' : '▼ 循環下降 ▼', sx + el.w / 2, el.y + 15);
        ctx.restore();
      }

      // 第2關／第5關水管食人花（若未載入 eatflower.png 則使用程式備援繪製）
      if (!spriteCache.eatflower) {
        for (const pp of piranhaPlants) {
          if (pp.dead || pp.rise <= 0.02) continue;
          const sx = pp.x - camX;
          if (sx < -60 || sx > VIEW_W + 60) continue;
          const topY = pp.baseY - pp.h * pp.rise;
          ctx.save();
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(sx - 6, topY + 24, 12, pp.baseY - topY);
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sx, topY + 18, 19, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx - 7, topY + 13, 3.5, 0, Math.PI * 2);
          ctx.arc(sx + 8, topY + 15, 3.5, 0, Math.PI * 2);
          ctx.fill();
          const bite = Math.abs(Math.sin(nowSec * 14)) * 0.35;
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(sx, topY + 18);
          ctx.arc(sx, topY + 18, 18, -Math.PI * (0.5 + bite), -Math.PI * (0.5 - bite));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // 第2關地下出口橫向水管
      if (exitPipe) {
        const ex = exitPipe.x - camX;
        if (ex + exitPipe.w > -80 && ex < VIEW_W + 80) {
          ctx.save();
          ctx.fillStyle = '#16a34a';
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 3.5;
          ctx.fillRect(ex, exitPipe.y + 18, 28, exitPipe.h - 18);
          ctx.strokeRect(ex, exitPipe.y + 18, 28, exitPipe.h - 18);
          ctx.fillRect(ex + 28, exitPipe.y + 24, exitPipe.w - 28, exitPipe.h - 24);
          ctx.strokeRect(ex + 28, exitPipe.y + 24, exitPipe.w - 28, exitPipe.h - 24);
          ctx.fillStyle = '#fde047';
          ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(exitPipe.underwaterExit ? '🌊 浮出水面 ➡' : '☀ 地面出口 ➡', ex + 44, exitPipe.y + 6);
          ctx.restore();
        }
      }

      for (const p of pipes) {
        const sx = p.x - camX;
        if (sx + p.w < -100 || sx > VIEW_W + 100) continue;
        const pipeBaseY = p.baseY !== undefined ? p.baseY : GROUND_Y;
        const topY = pipeBaseY - p.h;
        const pp = p.hasPlant ? piranhaPlants.find((item) => item.pipe === p) : null;
        const showEatFlower = !!(pp && !pp.dead && pp.rise > 0.05 && spriteCache.eatflower);

        if (showEatFlower) {
          // 使用 img/sheets/eatflower.png 1×4 精靈圖（依探頭高度切換第 1~4 格，頂點依玩家方位向左／向右鏡像咬合）
          const ef = spriteCache.eatflower;
          let fIdx = 0;
          if (pp.rise < 0.30) fIdx = 0;
          else if (pp.rise < 0.60) fIdx = 1;
          else if (pp.rise < 0.85) fIdx = 2;
          else fIdx = (Math.floor(nowSec * 6) % 2 === 0) ? 3 : 2;

          const cellDrawH = Math.round((p.w * 1.06) / 0.453);
          const cellDrawW = Math.round(cellDrawH * (ef.cellW / Math.max(1, ef.cellH)));
          const pipeCenterX = sx + p.w * 0.5;
          const drawY = topY - Math.round(cellDrawH * 0.625);
          const efBottomY = drawY + cellDrawH;
          const flipDir = pp.facing < 0 ? -1 : 1;

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.translate(pipeCenterX, 0);
          ctx.scale(flipDir, 1);
          // 若水管高於精靈圖內建管身，先無縫向下延伸同色管身至地面
          if (efBottomY < pipeBaseY + 2) {
            const stemSy = Math.floor(ef.cellH * 0.82);
            const stemSh = Math.max(4, ef.cellH - stemSy);
            ctx.drawImage(
              ef.img,
              fIdx * ef.cellW, stemSy, ef.cellW, stemSh,
              -cellDrawW * 0.5, efBottomY - 6, cellDrawW, (pipeBaseY - (efBottomY - 6)) + 2
            );
          }
          ctx.drawImage(
            ef.img,
            fIdx * ef.cellW, 0, ef.cellW, ef.cellH,
            -cellDrawW * 0.5, drawY, cellDrawW, cellDrawH
          );
          ctx.restore();
        } else if (spriteCache.pipe && spriteCache.pipe.frames && spriteCache.pipe.frames.length > 0) {
          // 純水管（無食人花／食人花已消滅或縮回管內）：依水管高度自動選取 img/sheets/rob.png 1×4 對應格
          const sp = spriteCache.pipe;
          const pIdx = pickPipeFrameIndex(p.h, sp.frames.length);
          const fr = sp.frames[pIdx] || sp.frames[0];
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          if (p.inverted) {
            ctx.translate(sx + p.w * 0.5, topY + p.h * 0.5);
            ctx.scale(1, -1);
            ctx.drawImage(sp.img, fr.sx, fr.sy, fr.sw, fr.sh, -p.w * 0.5, -p.h * 0.5, p.w, p.h + 2);
          } else {
            ctx.drawImage(sp.img, fr.sx, fr.sy, fr.sw, fr.sh, sx, topY, p.w, p.h + 2);
          }
          ctx.restore();
        } else {
          const gBody = ctx.createLinearGradient(sx, 0, sx + p.w, 0);
          gBody.addColorStop(0, '#15803d');
          gBody.addColorStop(0.3, '#4ade80');
          gBody.addColorStop(0.65, '#16a34a');
          gBody.addColorStop(1, '#14532d');

          ctx.fillStyle = gBody;
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 3.5;
          ctx.fillRect(sx + 6, topY + 26, p.w - 12, p.h - 26);
          ctx.strokeRect(sx + 6, topY + 26, p.w - 12, p.h - 26);

          ctx.fillRect(sx, topY, p.w, 28);
          ctx.strokeRect(sx, topY, p.w, 28);
        }

        if (p.secret && !p.entered) {
          const bob = Math.sin(nowSec * 6) * 5;
          ctx.save();
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeText('⬇ 秘密金庫', sx + p.w / 2, topY - 14 + bob);
          ctx.fillText('⬇ 秘密金庫', sx + p.w / 2, topY - 14 + bob);
          ctx.restore();
        }
      }

      if ((currentStage === 6 || currentStage === 26) && inUnderwaterSection && w2_2Corals.length) {
        ctx.save();
        for (const cr of w2_2Corals) {
          const sx = cr.x - camX;
          if (sx < -60 || sx > VIEW_W + 60) continue;
          const sway = Math.sin(nowSec * 2.2 + cr.x * 0.02) * 5;
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, cr.y);
          ctx.quadraticCurveTo(sx + sway * 0.5, cr.y - cr.h * 0.5, sx + sway, cr.y - cr.h);
          ctx.stroke();
          ctx.lineWidth = 5;
          for (let b = 0.28; b <= 0.78; b += 0.24) {
            const by = cr.y - cr.h * b;
            const bx = sx + sway * b;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx - 16, by - 14);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + 16, by - 16);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 🏰 第 31 關（8-3）專屬背景裝飾：還原 NES 8-3 經典紅磚城牆要塞（純視覺背景，不會擋住玩家）
      if (currentStage === 31) {
        const walls83 = [
          { x: 340,  w: 440, h: 118 },
          { x: 1380, w: 660, h: 146 },
          { x: 2560, w: 410, h: 124 },
          { x: 3440, w: 580, h: 146 },
          { x: 4520, w: 700, h: 132 },
          { x: 5400, w: 720, h: 132 },
          { x: 7420, w: 960, h: 154 }
        ];
        ctx.save();
        for (const cw of walls83) {
          const sx = cw.x - camX;
          if (sx + cw.w < -60 || sx > VIEW_W + 60) continue;
          const sy = GROUND_Y - cw.h;
          ctx.fillStyle = 'rgba(127, 29, 29, 0.52)';
          ctx.fillRect(sx, sy, cw.w, cw.h);
          // 城垛鋸齒頂緣
          ctx.fillStyle = 'rgba(153, 27, 27, 0.72)';
          for (let bx = 0; bx < cw.w; bx += 44) {
            ctx.fillRect(sx + bx, sy - 16, 26, 16);
          }
          // 磚縫線條
          ctx.strokeStyle = 'rgba(254, 202, 202, 0.22)';
          ctx.lineWidth = 1.5;
          for (let ry = sy + 24; ry < GROUND_Y; ry += 24) {
            ctx.beginPath();
            ctx.moveTo(sx, ry);
            ctx.lineTo(sx + cw.w, ry);
            ctx.stroke();
          }
          // 拱形瞭望窗
          ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
          for (let wx = 48; wx < cw.w - 48; wx += 116) {
            ctx.beginPath();
            ctx.arc(sx + wx, sy + 42, 12, Math.PI, 0);
            ctx.lineTo(sx + wx + 12, sy + 72);
            ctx.lineTo(sx + wx - 12, sy + 72);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }

      for (const st of stairs) {
        const sx = st.x - camX;
        if (sx + st.w < -60 || sx > VIEW_W + 60) continue;
        if (st.coralStone) {
          ctx.drawImage(blockTextures.coralStone, sx, st.y, st.w, st.h);
        } else {
          ctx.drawImage(blockTextures.stone, sx, st.y, st.w, st.h);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, st.y, st.w, st.h);
        }
      }

      // 第 17／18／19／23 關（5-1／5-2／5-3／6-3）：繪製黑鐵砲彈發射台（small10.png 1×4）與砲彈刺客／黃金追蹤飛彈（small9.png 1×4）
      if (currentStage === 17 || currentStage === 18 || currentStage === 19 || currentStage === 23 || currentStage === 25 || currentStage === 30 || currentStage === 31 || billBlasters.length > 0 || bulletBills.length > 0) {
        const blSheet = spriteCache.blaster;
        const bbSheet = spriteCache.bullet;

        for (const bl of billBlasters) {
          if (bl.active === false) continue;
          const sx = bl.x - camX;
          if (sx + bl.w < -100 || sx > VIEW_W + 100) continue;

          if (blSheet && blSheet.img) {
            const fIdx = bl.animState === 'charge' ? 1
              : (bl.animState === 'recoil' ? 2 : (bl.animState === 'smoke' ? 3 : 0));
            const drawH = Math.round(bl.h / Math.max(0.5, blSheet.bodyHeightRatio));
            const drawW = Math.round(drawH * (blSheet.cellW / Math.max(1, blSheet.cellH)));
            const bottomPad = Math.round(drawH * (1 - blSheet.baseBottomRatio));
            const faceDir = (bl.fireDir || bl.dir || -1) < 0 ? -1 : 1; // small10.png 原圖朝右，朝左開火翻轉

            ctx.save();
            ctx.translate(sx + bl.w * 0.5, bl.y + bl.h + bottomPad + 2);
            ctx.scale(faceDir, 1);
            ctx.drawImage(
              blSheet.img,
              fIdx * blSheet.cellW, 0, blSheet.cellW, blSheet.cellH,
              -drawW * 0.5, -drawH, drawW, drawH
            );
            ctx.restore();
          } else {
            ctx.save();
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 3;
            ctx.fillRect(sx + 4, bl.y + 44, bl.w - 8, bl.h - 44);
            ctx.strokeRect(sx + 4, bl.y + 44, bl.w - 8, bl.h - 44);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.roundRect(sx, bl.y, bl.w, 46, 6);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }

          if (!bl.arena && bl.x === 3740) {
            ctx.save();
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 4;
            ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            const ty = bl.y - 16 + Math.sin(nowSec * 5) * 4;
            ctx.strokeText('💣 可踩彈借力高跳！', sx + bl.w * 0.5, ty);
            ctx.fillText('💣 可踩彈借力高跳！', sx + bl.w * 0.5, ty);
            ctx.restore();
          }
        }

        for (const bb of bulletBills) {
          if (bb.dead) continue;
          const sx = bb.x - camX;
          if (sx < -100 || sx > VIEW_W + 100) continue;
          const fIdx = Math.floor((bb.animTime || 0) * 12) % 4;

          ctx.save();
          ctx.translate(sx, bb.y);

          if (bb.reversed) {
            const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
            glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
            glow.addColorStop(0.55, 'rgba(250, 204, 21, 0.45)');
            glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, 38, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, 30, 21, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.save();
          if (bb.reversed) {
            // small9.png 彈頭朝左；依速度方向自動翻轉並保持拳頭與眼睛始終朝上
            if (bb.vx >= 0) {
              ctx.scale(-1, 1);
              ctx.rotate(-Math.atan2(bb.vy, bb.vx));
            } else {
              ctx.rotate(Math.atan2(bb.vy, bb.vx) + Math.PI);
            }
          } else if (bb.vx > 0) {
            ctx.scale(-1, 1);
          }

          if (bbSheet && bbSheet.img) {
            const drawH = Math.round(38 / Math.max(0.3, bbSheet.bodyHeightRatio));
            const drawW = Math.round(drawH * (bbSheet.cellW / Math.max(1, bbSheet.cellH)));
            const anchorX = Math.round(drawW * bbSheet.bodyCenterXRatio);
            ctx.drawImage(
              bbSheet.img,
              fIdx * bbSheet.cellW, 0, bbSheet.cellW, bbSheet.cellH,
              -anchorX, -drawH * 0.5, drawW, drawH
            );
          } else {
            ctx.fillStyle = bb.reversed ? '#facc15' : '#0f172a';
            ctx.beginPath();
            ctx.roundRect(-22, -16, 44, 32, [16, 6, 6, 16]);
            ctx.fill();
          }
          ctx.restore();

          if (bb.reversed) {
            ctx.font = '900 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🌻', 0, 6);
          }
          ctx.restore();
        }

        if (w5_1RadarFxTimer > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.75, w5_1RadarFxTimer)})`;
          ctx.lineWidth = 4;
          const rProg = (1.6 - w5_1RadarFxTimer) / 1.6;
          ctx.beginPath();
          ctx.arc(VIEW_W * 0.5, VIEW_H * 0.45, 60 + rProg * 620, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (w5_2SlamFxTimer > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(250, 204, 21, ${Math.min(0.8, w5_2SlamFxTimer)})`;
          ctx.lineWidth = 5;
          const sProg = (1.4 - w5_2SlamFxTimer) / 1.4;
          ctx.beginPath();
          ctx.arc(VIEW_W * 0.5, VIEW_H * 0.48, 50 + sProg * 600, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (w5_3BeaconFxTimer > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.85, w5_3BeaconFxTimer)})`;
          ctx.lineWidth = 4.5;
          const bProg = (1.5 - w5_3BeaconFxTimer) / 1.5;
          ctx.beginPath();
          ctx.arc(VIEW_W * 0.5, VIEW_H * 0.42, 70 + bProg * 640, 0, Math.PI * 2);
          ctx.stroke();
          if (bossRef && !bossRef.dead) {
            const btx = bossRef.x - camX;
            const bty = bossRef.y - bossRef.h * 0.5;
            ctx.strokeStyle = `rgba(253, 224, 71, ${Math.min(0.9, w5_3BeaconFxTimer)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(btx, bty, 58, 0, Math.PI * 2);
            ctx.moveTo(btx - 78, bty); ctx.lineTo(btx + 78, bty);
            ctx.moveTo(btx, bty - 78); ctx.lineTo(btx, bty + 78);
            ctx.stroke();
          }
          ctx.restore();
        }
      }











      // 🌴 第 37 關（10-1）：繪製魂斗羅「叢林單向平台 ＋ 爆破鐵橋 ＋ 飛天膠囊 ＋ M/S/L/R 武器徽章 ＋ 360° 旋轉砲台 ＋ 巨型藍色要塞防禦牆 ＋ 8 向準星與頂部武器看板」
      if (typeof isContraStage === 'function' && isContraStage() && typeof contraState !== 'undefined' && contraState.active) {
        if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
        ctx.save();
        // 1. 叢林草地單向平台美化（綠草頂邊＋褐岩底層）
        for (const pl of platforms) {
          if (!pl.contraJungle) continue;
          const sx = pl.x - camX;
          if (sx + pl.w < -80 || sx > VIEW_W + 80) continue;
          if (pl.contraAlienLair) {
            ctx.fillStyle = '#3b0764';
            ctx.fillRect(sx, pl.y + 6, pl.w, pl.h - 6);
            ctx.fillStyle = '#e879f9';
            ctx.fillRect(sx - 2, pl.y, pl.w + 4, 6);
            ctx.fillStyle = '#f43f5e';
            for (let hx = sx + 6; hx < sx + pl.w - 10; hx += 22) {
              ctx.fillRect(hx, pl.y + 10, 10, 6);
            }
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.contraHangar) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(sx, pl.y + 6, pl.w, pl.h - 6);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(sx - 2, pl.y, pl.w + 4, 6);
            ctx.fillStyle = '#facc15';
            for (let hx = sx + 4; hx < sx + pl.w - 10; hx += 24) {
              ctx.fillRect(hx, pl.y + 10, 12, 5);
            }
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.contraCoreFactory) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(sx, pl.y + 6, pl.w, pl.h - 6);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(sx - 2, pl.y, pl.w + 4, 7);
            ctx.fillStyle = '#0f172a';
            for (let hx = sx; hx < sx + pl.w - 8; hx += 20) {
              ctx.fillRect(hx, pl.y, 10, 7);
            }
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.contraSnowField) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(sx, pl.y + 6, pl.w, pl.h - 6);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(sx - 2, pl.y, pl.w + 4, 7);
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.contraAlienLair) {
            ctx.fillStyle = '#3b0764';
            ctx.fillRect(sx, pl.y + 5, pl.w, pl.h - 5);
            ctx.fillStyle = '#ec4899';
            ctx.fillRect(sx, pl.y, pl.w, 5);
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.contraCliffStone) {
            ctx.fillStyle = '#44403c';
            ctx.fillRect(sx, pl.y + 6, pl.w, pl.h - 6);
            ctx.fillStyle = '#14b8a6';
            ctx.fillRect(sx - 2, pl.y, pl.w + 4, 7);
            ctx.strokeStyle = '#78716c';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.contraBaseMetal) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(sx, pl.y, pl.w, pl.h);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(sx, pl.y, pl.w, 5);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (currentStage >= 45 && currentStage <= 48) {
            // 12-1 / 12-2 / 12-3 已於 drawLevelObjects 使用專屬雙材質平台繪製，略過舊亮綠覆蓋層
            continue;
          } else {
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(sx, pl.y + 8, pl.w, pl.h - 8);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(sx - 2, pl.y, pl.w + 4, 10);
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          }
        }

        // 2. 兩座經典「爆破鐵橋」
        for (const br of contraState.bridges) {
          for (let s = br.explodedCount; s < br.segCount; s++) {
            const sx = br.x + s * br.segW - camX;
            if (sx + br.segW < -80 || sx > VIEW_W + 80) continue;
            const blink = br.triggered && s === br.explodedCount && Math.sin(nowSec * 30) > 0;
            ctx.fillStyle = blink ? '#ef4444' : '#334155';
            ctx.strokeStyle = blink ? '#fef08a' : '#94a3b8';
            ctx.lineWidth = 3;
            ctx.fillRect(sx + 2, br.y, br.segW - 4, 24);
            ctx.strokeRect(sx + 2, br.y, br.segW - 4, 24);
            // 鐵橋斜向鋼架紋
            ctx.beginPath();
            ctx.moveTo(sx + 6, br.y + 22); ctx.lineTo(sx + br.segW * 0.5, br.y + 4); ctx.lineTo(sx + br.segW - 6, br.y + 22);
            ctx.stroke();
            // 橋面警示燈
            ctx.fillStyle = blink ? '#fef08a' : '#ef4444';
            ctx.beginPath(); ctx.arc(sx + br.segW * 0.5, br.y + 12, 5, 0, Math.PI * 2); ctx.fill();
          }
        }

        // 3. 飛天武器膠囊（優先使用 1×4 3D 質感精靈圖 img/sheets/capsule_sheet.png！）
        const capSheet10 = (window._w10Assets && window._w10Assets.capsule && window._w10Assets.capsule.frames) ? window._w10Assets.capsule : null;
        for (const cap of contraState.capsules) {
          if (!cap.active || cap.dead) continue;
          const sx = cap.x - camX;
          if (sx < -80 || sx > VIEW_W + 80) continue;
          ctx.save();
          ctx.translate(sx, cap.y);
          const cgGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 66);
          cgGlow.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
          cgGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = cgGlow;
          ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.fill();

          if (capSheet10 && capSheet10.frames.length) {
            const fIdx = Math.floor(nowSec * 10) % capSheet10.frames.length;
            const fr = capSheet10.frames[fIdx] || capSheet10.frames[0];
            const dH = 88;
            const dW = Math.max(88, dH * (fr.sw / Math.max(1, fr.sh)));
            ctx.save();
            // 原圖膠囊朝左噴火朝右；往右飛時水平翻轉讓噴射尾焰在後方！
            ctx.scale(-1, 1);
            ctx.drawImage(capSheet10.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH * 0.5, dW, dH);
            ctx.restore();
          } else {
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
          }
          ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          ctx.strokeText(`🔫 打爆掉 ${cap.kind}`, 0, -50);
          ctx.fillStyle = '#fde047';
          ctx.fillText(`🔫 打爆掉 ${cap.kind}`, 0, -50);
          ctx.restore();
        }

        // 4. 掉落的帶翅膀字母武器徽章（M / S / L / R）
        for (const pk of contraState.pickups) {
          const sx = pk.x - camX;
          if (sx < -60 || sx > VIEW_W + 60) continue;
          const colMap = { S: '#ef4444', M: '#f59e0b', L: '#0ea5e9', R: '#22c55e' };
          ctx.save();
          ctx.translate(sx, pk.y);
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = colMap[pk.kind] || '#facc15';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(-22, -16, 44, 32, 8);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = colMap[pk.kind] || '#ef4444';
          ctx.font = '900 22px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(pk.kind, 0, 8);
          ctx.restore();
        }

        // 5. 牆面 360° 旋轉砲台＆岩壁重型砲塔（優先使用 1×4 3D 質感精靈圖 img/sheets/turret_sheet.png！）
        const turretSheet10 = (window._w10Assets && window._w10Assets.turret && window._w10Assets.turret.frames) ? window._w10Assets.turret : null;
        for (const tu of contraState.turrets) {
          if (tu.dead) continue;
          const sx = tu.x - camX;
          if (sx < -100 || sx > VIEW_W + 100) continue;
          ctx.save();
          ctx.translate(sx, tu.y);

          if (turretSheet10 && turretSheet10.frames.length) {
            // 依瞄準角度自動對應 4 個仰角影格（0:高仰角 1:微仰角 2:水平 3:俯角），朝右時自動鏡像翻轉！
            const aimRight = Math.cos(tu.angle) > 0;
            const sinA = Math.sin(tu.angle);
            let fIdx = 2;
            if (sinA < -0.42) fIdx = 0;
            else if (sinA < -0.14) fIdx = 1;
            else if (sinA > 0.20) fIdx = 3;
            const fr = turretSheet10.frames[fIdx % turretSheet10.frames.length] || turretSheet10.frames[0];
            const dH = tu.type === 'cannon' ? 118 : 102;
            const dW = Math.max(102, dH * (fr.sw / Math.max(1, fr.sh)));

            // 砲座底盤微弱紅光提示敵方警戒
            ctx.fillStyle = tu.hitFlash > 0 ? 'rgba(255,255,255,0.65)' : 'rgba(239, 68, 68, 0.24)';
            ctx.beginPath(); ctx.ellipse(0, dH * 0.34, dW * 0.42, 11, 0, 0, Math.PI * 2); ctx.fill();

            ctx.save();
            if (aimRight) ctx.scale(-1, 1);
            if (tu.hitFlash > 0) {
              if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
              else ctx.filter = 'brightness(1.9)';
            }
            ctx.drawImage(turretSheet10.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH * 0.56, dW, dH);
            ctx.restore();
          } else {
            ctx.fillStyle = tu.hitFlash > 0 ? '#ffffff' : (tu.type === 'cannon' ? '#1e3a8a' : '#475569');
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(-tu.r, -tu.r, tu.r * 2, tu.r * 2, 8);
            ctx.fill(); ctx.stroke();
            ctx.rotate(tu.angle);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(0, -6, tu.r + 14, 12);
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // 6. 終點大魔王：巨型重裝機械「要塞防禦牆」（優先使用去背貼圖 img/wall_boss.png！）
        const wb = contraState.wallBoss;
        if (wb) {
          const wx = wb.x - camX;
          if (wx < VIEW_W + 260 && wx > -340) {
            ctx.save();
            const wallTex = (window._w10Assets && window._w10Assets.wallBoss && typeof window._w10Assets.wallBoss === 'object') ? window._w10Assets.wallBoss : null;
            const isHit = bossRef && bossRef.hitFlash > 0;
            const hasTex = !!(wallTex && ((wallTex.complete && wallTex.naturalWidth > 0) || wallTex.width > 0));
            const topY = hasTex ? (GROUND_Y - 368) : (GROUND_Y - 330);

            if (hasTex) {
              ctx.save();
              if (isHit) {
                if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.78;
                else ctx.filter = 'brightness(1.55)';
              }
              ctx.drawImage(wallTex, wx - 42, GROUND_Y - 376, 306, 382);
              ctx.restore();
            } else {
              const wallGrad = ctx.createLinearGradient(wx, GROUND_Y - 360, wx + 220, GROUND_Y);
              wallGrad.addColorStop(0, '#1e3a8a');
              wallGrad.addColorStop(0.5, '#1e40af');
              wallGrad.addColorStop(1, '#0f172a');
              ctx.fillStyle = wallGrad;
              ctx.strokeStyle = '#60a5fa';
              ctx.lineWidth = 4;
              ctx.fillRect(wx, GROUND_Y - 330, 260, 330);
              ctx.strokeRect(wx, GROUND_Y - 330, 260, 330);
            }

            if (!wb.breached) {
              // 頂層城垛：思進教頭 (bigmonster1) ＆ 俊志主任 (bigmonster2) 狙擊亮相！
              const drawSniper = (bKey, offX, lbl, col) => {
                const sh = typeof getBossSheet === 'function' ? getBossSheet(bKey, 'run') : null;
                const sx = wx + offX;
                const sy = topY + 12;
                if (sh && sh.frames && sh.frames[0]) {
                  const fr = sh.frames[Math.floor(nowSec * 4) % sh.frames.length] || sh.frames[0];
                  const dH = 108;
                  const dW = Math.max(42, dH * (fr.sw / Math.max(1, fr.sh)));
                  ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, sx - dW * 0.5, sy - dH, dW, dH);
                }
                ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
                ctx.strokeText(lbl, sx, sy - 114);
                ctx.fillStyle = col;
                ctx.fillText(lbl, sx, sy - 114);
              };
              drawSniper('bigmonster1', 75, '👹 思進教頭', '#fb7185');
              drawSniper('bigmonster2', 165, '😈 俊志主任', '#c084fc');

              // 紅色反應爐脈衝光暈（與去背貼圖底層紅核完美疊合發光！）
              const cx = wb.coreX - camX;
              const cy = wb.coreY - 22;
              const pulse = (hasTex ? 44 : wb.coreR) + Math.sin(nowSec * 12) * 5;
              const cg = ctx.createRadialGradient(cx, cy, 6, cx, cy, pulse);
              cg.addColorStop(0, isHit ? 'rgba(255,255,255,0.92)' : 'rgba(254,240,138,0.62)');
              cg.addColorStop(0.5, isHit ? 'rgba(254,240,138,0.6)' : 'rgba(239,68,68,0.42)');
              cg.addColorStop(1, 'rgba(153,27,27,0)');
              ctx.fillStyle = cg;
              ctx.beginPath(); ctx.arc(cx, cy, pulse, 0, Math.PI * 2); ctx.fill();

              ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
              ctx.strokeText('🎯 轟爆紅色核心！', cx, cy - pulse - 10);
              ctx.fillStyle = '#fef08a';
              ctx.fillText('🎯 轟爆紅色核心！', cx, cy - pulse - 10);
            } else {
              // 💥 擊破後：炸開的漆黑要塞大門洞口！
              ctx.fillStyle = '#020617';
              ctx.strokeStyle = '#f97316';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.roundRect(wx + 8, GROUND_Y - 148, 114, 148, [52, 52, 0, 0]);
              ctx.fill(); ctx.stroke();
            }
            ctx.restore();
          }
        }


        // 6.5 第 38 關（10-2）高壓電地板 ＋ 3 道雷射閘門 ＋ 紅色核心節點 ＋ 基地主控核心大魔王！
        if (Array.isArray(contraState.shockFloors)) {
          for (const sf of contraState.shockFloors) {
            const x1 = sf.x1 - camX;
            const w = sf.x2 - sf.x1;
            if (x1 + w < -60 || x1 > VIEW_W + 60) continue;
            ctx.save();
            ctx.fillStyle = sf._state === 'active' ? '#ef4444' : (sf._state === 'warn' ? '#eab308' : '#334155');
            ctx.fillRect(x1, GROUND_Y - 8, w, 12);
            if (sf._state === 'active') {
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(x1, GROUND_Y - 12);
              for (let lx = x1 + 16; lx < x1 + w; lx += 16) {
                ctx.lineTo(lx, GROUND_Y - 14 - Math.random() * 24);
              }
              ctx.lineTo(x1 + w, GROUND_Y - 12);
              ctx.stroke();
            } else if (sf._state === 'warn') {
              ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#fde047';
              ctx.fillText('⚡ 即將放電！快跳！', x1 + w * 0.5, GROUND_Y - 22);
            }
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.securityGates)) {
          for (const gate of contraState.securityGates) {
            const gx = gate.x - camX;
            if (gx < -140 || gx > VIEW_W + 140) continue;
            if (!gate.open) {
              ctx.save();
              // 垂直通電雷射光牆
              const lg = ctx.createLinearGradient(gx - 18, 0, gx + 18, 0);
              lg.addColorStop(0, 'rgba(239, 68, 68, 0)');
              lg.addColorStop(0.5, `rgba(239, 68, 68, ${0.72 + Math.sin(nowSec * 16) * 0.2})`);
              lg.addColorStop(1, 'rgba(239, 68, 68, 0)');
              ctx.fillStyle = lg;
              ctx.fillRect(gx - 18, 90, 36, GROUND_Y - 90);
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 3;
              ctx.beginPath(); ctx.moveTo(gx, 90); ctx.lineTo(gx, GROUND_Y); ctx.stroke();

              // 閘門頂部標籤
              ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
              ctx.strokeText(`🔒 ${gate.label}（打爆紅核解鎖）`, gx - 10, 140);
              ctx.fillStyle = '#fde047';
              ctx.fillText(`🔒 ${gate.label}（打爆紅核解鎖）`, gx - 10, 140);

              // 繪製紅色核心節點
              for (const c of gate.cores) {
                if (c.dead) continue;
                const cx = c.x - camX;
                const pulse = c.r + Math.sin(nowSec * 14) * 3.5;
                ctx.fillStyle = '#1e293b';
                ctx.strokeStyle = '#94a3b8';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(cx - 28, c.y - 28, 56, 56, 10); ctx.fill(); ctx.stroke();
                ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#ef4444';
                ctx.beginPath(); ctx.arc(cx, c.y, pulse * 0.72, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(cx, c.y, pulse * 0.34, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }
          }
        }

        const bc = contraState.baseCoreBoss;
        if (bc) {
          const cx = bc.centerX - camX;
          if (cx < VIEW_W + 320 && cx > -320) {
            ctx.save();
            // 巨型主控室裝甲支架
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 4;
            ctx.fillRect(cx - 210, 110, 420, 74);
            ctx.strokeRect(cx - 210, 110, 420, 74);

            if (!bc.breached) {
              // 雙魔王指揮官站在主控台上方
              const drawCmd = (bKey, offX, lbl, col) => {
                const sh = typeof getBossSheet === 'function' ? getBossSheet(bKey, 'run') : null;
                const sx = cx + offX;
                if (sh && sh.frames && sh.frames[0]) {
                  const fr = sh.frames[Math.floor(nowSec * 4) % sh.frames.length] || sh.frames[0];
                  const dH = 92;
                  const dW = Math.max(38, dH * (fr.sw / Math.max(1, fr.sh)));
                  ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, sx - dW * 0.5, 110 - dH, dW, dH);
                }
                ctx.font = '900 12.5px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = col;
                ctx.fillText(lbl, sx, 16);
              };
              drawCmd('bigmonster1', -120, '👹 思進指揮官', '#fb7185');
              drawCmd('bigmonster2',  120, '😈 俊志總控官', '#c084fc');

              // 左右移動的霸氣巨型「1×4 3D 機械主控核心大魔王」（優先使用 img/sheets/base_core_boss.png！）
              const ex = bc.eyeX - camX;
              const ey = bc.eyeY;
              const isHit = bossRef && bossRef.hitFlash > 0;
              const coreSheet10 = (window._w10Assets && window._w10Assets.baseCore && window._w10Assets.baseCore.frames) ? window._w10Assets.baseCore : null;
              const enraged102 = bossRef && bossRef.hp < bossRef.maxHp * 0.5;

              if (coreSheet10 && coreSheet10.frames.length) {
                // 依蓄力／發射／狂暴狀態自動對應 4 個霸氣影格（0:警戒 1:充能 2:狂暴雷電 3:極限雷射爆發！）
                let fIdx = 0;
                if (bc.laserFire > 0) fIdx = 3;
                else if (bc.laserCharge > 0) fIdx = (Math.floor(nowSec * 12) % 2 === 0) ? 2 : 3;
                else if (enraged102) fIdx = (Math.floor(nowSec * 7) % 2 === 0) ? 1 : 2;
                else fIdx = (Math.floor(nowSec * 4) % 2);
                const fr = coreSheet10.frames[fIdx % coreSheet10.frames.length] || coreSheet10.frames[0];
                const dH = 196;
                const dW = Math.max(196, dH * (fr.sw / Math.max(1, fr.sh)));

                // 背後暗紅威壓能量氣場
                const auraR = 96 + Math.sin(nowSec * 10) * 10;
                const ag = ctx.createRadialGradient(ex, ey, 16, ex, ey, auraR);
                ag.addColorStop(0, bc.laserCharge > 0 || bc.laserFire > 0 ? 'rgba(239, 68, 68, 0.65)' : 'rgba(239, 68, 68, 0.32)');
                ag.addColorStop(1, 'rgba(239, 68, 68, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(ex, ey, auraR, 0, Math.PI * 2); ctx.fill();

                ctx.save();
                if (isHit) {
                  if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                  else ctx.filter = 'brightness(1.95)';
                }
                ctx.drawImage(coreSheet10.img, fr.sx, fr.sy, fr.sw, fr.sh, ex - dW * 0.5, ey - dH * 0.5, dW, dH);
                ctx.restore();
              } else {
                ctx.fillStyle = '#1e293b';
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(ex, ey, 64, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                const eg = ctx.createRadialGradient(ex, ey, 8, ex, ey, 48);
                eg.addColorStop(0, isHit ? '#ffffff' : '#fef08a');
                eg.addColorStop(0.5, isHit ? '#bae6fd' : '#ef4444');
                eg.addColorStop(1, '#7f1d1d');
                ctx.fillStyle = eg;
                ctx.beginPath(); ctx.arc(ex, ey, 46 + Math.sin(nowSec * 12) * 4, 0, Math.PI * 2); ctx.fill();
              }

              ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
              ctx.strokeText('🎯 集中火力轟爆主控核心！', ex, ey - 104);
              ctx.fillStyle = '#fde047';
              ctx.fillText('🎯 集中火力轟爆主控核心！', ex, ey - 104);

              // 垂直毀滅雷射預警紅線／轟射青藍光柱（半血狂暴支援雙道同步轟射！）
              const laserXs = [bc.laserTargetX];
              if (typeof bc.laserTargetX2 === 'number') laserXs.push(bc.laserTargetX2);
              for (let li = 0; li < laserXs.length; li++) {
                const lx = laserXs[li] - camX;
                if (bc.laserCharge > 0) {
                  ctx.strokeStyle = Math.sin(nowSec * 30) > 0 ? '#ef4444' : '#fde047';
                  ctx.lineWidth = 4;
                  ctx.setLineDash([12, 8]);
                  ctx.beginPath(); ctx.moveTo(lx, 180); ctx.lineTo(lx, GROUND_Y); ctx.stroke();
                  ctx.setLineDash([]);
                  ctx.fillStyle = '#fde047';
                  ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
                  ctx.fillText(li === 0 ? '⚠️ 毀滅雷射鎖定！快閃！' : '⚠️ 雙重雷射！', lx, GROUND_Y - 120 - li * 30);
                } else if (bc.laserFire > 0) {
                  const beamG = ctx.createLinearGradient(lx - 34, 0, lx + 34, 0);
                  beamG.addColorStop(0, 'rgba(56, 189, 248, 0)');
                  beamG.addColorStop(0.35, '#38bdf8');
                  beamG.addColorStop(0.5, '#ffffff');
                  beamG.addColorStop(0.65, '#38bdf8');
                  beamG.addColorStop(1, 'rgba(56, 189, 248, 0)');
                  ctx.fillStyle = beamG;
                  ctx.fillRect(lx - 34, 180, 68, GROUND_Y - 180);
                }
              }
            }
            ctx.restore();
          }
        }


        // 6.8 第 39 關（10-3）懸崖落石預警＆滾落巨石 ＋ 關底大魔王「🗿 異星機械魔像・烈焰雙爪核心」！
        if (Array.isArray(contraState.boulderSpawners)) {
          for (const sp of contraState.boulderSpawners) {
            if (sp.warn > 0) {
              const sx = sp.x - camX;
              if (sx > -60 && sx < VIEW_W + 60) {
                ctx.save();
                ctx.fillStyle = Math.sin(nowSec * 28) > 0 ? '#ef4444' : '#fde047';
                ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.strokeText('⚠️ 落石！', sx, 112);
                ctx.fillText('⚠️ 落石！', sx, 112);
                ctx.restore();
              }
            }
          }
        }
        if (Array.isArray(contraState.boulders)) {
          for (const b of contraState.boulders) {
            const sx = b.x - camX;
            if (sx < -60 || sx > VIEW_W + 60) continue;
            ctx.save();
            ctx.translate(sx, b.y);
            ctx.rotate(b.rot);
            ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#57534e';
            ctx.strokeStyle = '#a8a29e';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const rr = b.r * (k % 2 === 0 ? 1.0 : 0.84);
              if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#292524';
            ctx.beginPath(); ctx.arc(-6, -5, 5, 0, Math.PI * 2); ctx.arc(8, 6, 4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        const wfb = contraState.waterfallBoss;
        if (wfb) {
          const bx = wfb.x - camX;
          if (bx < VIEW_W + 340 && bx > -340) {
            ctx.save();
            if (!wfb.breached) {
              const isHit = bossRef && bossRef.hitFlash > 0;
              const enraged103 = bossRef && bossRef.hp < bossRef.maxHp * 0.5;
              const wfSheet = (window._w10Assets && window._w10Assets.waterfallBoss && window._w10Assets.waterfallBoss.frames) ? window._w10Assets.waterfallBoss : null;

              // 1) 兩條動態擺盪的「⚡ 機械能量觸手巨爪」（致敬魂斗羅 3 關雙臂）
              const drawTentacle = (sx0, sy0, tx, ty) => {
                if (typeof tx !== 'number') return;
                const steps = 6;
                for (let s = 1; s <= steps; s++) {
                  const t = s / steps;
                  const nx = sx0 + (tx - sx0) * t;
                  const ny = sy0 + (ty - sy0) * t + Math.sin(t * Math.PI) * 18;
                  const rad = s === steps ? 20 : 12;
                  ctx.fillStyle = s === steps ? '#e879f9' : '#334155';
                  ctx.strokeStyle = s === steps ? '#fef08a' : '#c084fc';
                  ctx.lineWidth = 3;
                  ctx.beginPath(); ctx.arc(nx, ny, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
              };
              if (typeof wfb._c1x === 'number') {
                drawTentacle(bx - 42, wfb.y - 40, wfb._c1x - camX, wfb._c1y);
                drawTentacle(bx - 38, wfb.y + 42, wfb._c2x - camX, wfb._c2y);
              }

              // 2) 巨型異星機械魔像本體（1×4 3D 精靈圖，水平翻轉面向左側英雄！）
              if (wfSheet && wfSheet.frames.length) {
                let fIdx = 0;
                if (wfb.breathFire > 0) fIdx = 3;
                else if (wfb.breathCharge > 0) fIdx = 2;
                else if (enraged103) fIdx = (Math.floor(nowSec * 6) % 2 === 0) ? 1 : 2;
                else fIdx = (Math.floor(nowSec * 3.5) % 2);
                const fr = wfSheet.frames[fIdx % wfSheet.frames.length] || wfSheet.frames[0];
                const dH = 310;
                const dW = Math.max(240, dH * (fr.sw / Math.max(1, fr.sh)));

                // 背後暗紫威壓能量氣場
                const auraR = 148 + Math.sin(nowSec * 9) * 12;
                const ag = ctx.createRadialGradient(bx, wfb.y, 24, bx, wfb.y, auraR);
                ag.addColorStop(0, wfb.breathCharge > 0 || wfb.breathFire > 0 ? 'rgba(232, 121, 249, 0.65)' : 'rgba(168, 85, 247, 0.34)');
                ag.addColorStop(1, 'rgba(168, 85, 247, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(bx, wfb.y, auraR, 0, Math.PI * 2); ctx.fill();

                ctx.save();
                ctx.translate(bx, wfb.y + Math.sin(nowSec * 3.5) * 8);
                ctx.scale(-1, 1); // 原圖微朝右，翻轉朝左正面俯視英雄！
                if (isHit) {
                  if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                  else ctx.filter = 'brightness(1.95)';
                }
                ctx.drawImage(wfSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH * 0.5, dW, dH);
                ctx.restore();
              } else {
                ctx.fillStyle = isHit ? '#ffffff' : '#312e81';
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = 5;
                ctx.beginPath(); ctx.roundRect(bx - 80, wfb.y - 110, 160, 220, 24); ctx.fill(); ctx.stroke();
              }

              // 頂部標籤
              ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
              ctx.strokeText('🎯 集火轟爆異星魔像核心！', bx - 24, wfb.y - 164);
              ctx.fillStyle = '#fde047';
              ctx.fillText('🎯 集火轟爆異星魔像核心！', bx - 24, wfb.y - 164);

              // 3) 橫向「🔥 紫紅烈焰電漿吐息」預警光帶／毀滅光柱（半血狂暴支援高低雙層同步轟射！）
              const mx = wfb.mouthX - camX;
              const breathYs = [wfb.breathY];
              if (typeof wfb.breathY2 === 'number') breathYs.push(wfb.breathY2);
              for (let bi = 0; bi < breathYs.length; bi++) {
                const by = breathYs[bi];
                if (wfb.breathCharge > 0) {
                  ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + Math.abs(Math.sin(nowSec * 24)) * 0.25})`;
                  ctx.fillRect(mx - 760, by - 34, 760, 68);
                  ctx.strokeStyle = '#fde047';
                  ctx.lineWidth = 3;
                  ctx.setLineDash([14, 10]);
                  ctx.beginPath(); ctx.moveTo(mx, by); ctx.lineTo(mx - 760, by); ctx.stroke();
                  ctx.setLineDash([]);
                  ctx.fillStyle = '#fde047';
                  ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
                  ctx.fillText(bi === 0 ? '⚠️ 烈焰電漿吐息鎖定！快跳開這條高度！' : '⚠️ 雙層電漿吐息！', mx - 350, by - 42);
                } else if (wfb.breathFire > 0) {
                  const bg = ctx.createLinearGradient(0, by - 42, 0, by + 42);
                  bg.addColorStop(0, 'rgba(232, 121, 249, 0)');
                  bg.addColorStop(0.28, '#e879f9');
                  bg.addColorStop(0.5, '#ffffff');
                  bg.addColorStop(0.72, '#fb7185');
                  bg.addColorStop(1, 'rgba(251, 113, 133, 0)');
                  ctx.fillStyle = bg;
                  ctx.fillRect(mx - 760, by - 42, 760, 84);
                }
              }
            }
            ctx.restore();
          }
        }


        // 6.9 第 40 關（10-4）異星孵化囊 ＋ 巨型異星機械心臟（1×4）＋ 雙魔王挾持哭哭小武老師名場面！
        if (Array.isArray(contraState.alienPods)) {
          for (const pod of contraState.alienPods) {
            if (pod.dead) continue;
            const sx = pod.x - camX;
            if (sx < -60 || sx > VIEW_W + 60) continue;
            ctx.save();
            const pulse = pod.r + Math.sin(nowSec * 9 + pod.x * 0.01) * 4;
            const pg = ctx.createRadialGradient(sx, pod.y, 4, sx, pod.y, pulse * 1.25);
            pg.addColorStop(0, pod.hitFlash > 0 ? '#ffffff' : '#f9a8d4');
            pg.addColorStop(0.55, pod.hitFlash > 0 ? '#fbcfe8' : '#db2777');
            pg.addColorStop(1, 'rgba(88, 28, 135, 0)');
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(sx, pod.y, pulse * 1.25, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f472b6';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(sx, pod.y, pulse * 0.78, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
        }

        const ahbR = contraState.alienHeartBoss;
        const cs104R = contraState.cutscene104;
        if (ahbR) {
          const hx = ahbR.x - camX;
          if (hx < VIEW_W + 380 && hx > -380) {
            ctx.save();
            // 1) 巨型異星機械心臟大魔王（1×4 alien_heart_boss.png，未擊破時繪製）
            if (!ahbR.breached) {
              const isHit = bossRef && bossRef.hitFlash > 0;
              const enraged104 = bossRef && bossRef.hp < bossRef.maxHp * 0.5;
              const heartSheet = (window._w10Assets && window._w10Assets.alienHeart && window._w10Assets.alienHeart.frames) ? window._w10Assets.alienHeart : null;

              if (heartSheet && heartSheet.frames.length) {
                let fIdx = 0;
                if (ahbR.beamFire > 0) fIdx = 3;
                else if (ahbR.beamCharge > 0) fIdx = 2;
                else if (enraged104) fIdx = (Math.floor(nowSec * 6.5) % 2 === 0) ? 1 : 2;
                else fIdx = (Math.floor(nowSec * 3.8) % 2);
                const fr = heartSheet.frames[fIdx % heartSheet.frames.length] || heartSheet.frames[0];
                const beat = 1 + Math.sin(nowSec * 6.5) * 0.045;
                const dH = 270 * beat;
                const dW = Math.max(250, dH * (fr.sw / Math.max(1, fr.sh)));

                const auraR = 140 + Math.sin(nowSec * 10) * 12;
                const ag = ctx.createRadialGradient(hx, ahbR.y, 20, hx, ahbR.y, auraR);
                ag.addColorStop(0, ahbR.beamCharge > 0 || ahbR.beamFire > 0 ? 'rgba(236, 72, 153, 0.68)' : 'rgba(219, 39, 119, 0.36)');
                ag.addColorStop(1, 'rgba(219, 39, 119, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(hx, ahbR.y, auraR, 0, Math.PI * 2); ctx.fill();

                ctx.save();
                ctx.translate(hx, ahbR.y);
                ctx.scale(-1, 1); // 原圖向右射出紫電，翻轉朝左正面轟向英雄！
                if (isHit) {
                  if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                  else ctx.filter = 'brightness(1.95)';
                }
                ctx.drawImage(heartSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH * 0.5, dW, dH);
                ctx.restore();
              } else {
                ctx.fillStyle = isHit ? '#ffffff' : '#9d174d';
                ctx.strokeStyle = '#f472b6';
                ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(hx, ahbR.y, 92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              }

              // 橫向「⚡ 紫紅毀滅光束」預警／轟射（半血狂暴支援高低雙層同步轟射！）
              const beamYsR = [ahbR.beamY];
              if (typeof ahbR.beamY2 === 'number') beamYsR.push(ahbR.beamY2);
              for (let bi = 0; bi < beamYsR.length; bi++) {
                const by = beamYsR[bi];
                if (ahbR.beamCharge > 0) {
                  ctx.fillStyle = `rgba(236, 72, 153, ${0.18 + Math.abs(Math.sin(nowSec * 24)) * 0.25})`;
                  ctx.fillRect(hx - 820, by - 36, 820, 72);
                  ctx.strokeStyle = '#fde047';
                  ctx.lineWidth = 3;
                  ctx.setLineDash([14, 10]);
                  ctx.beginPath(); ctx.moveTo(hx - 40, by); ctx.lineTo(hx - 820, by); ctx.stroke();
                  ctx.setLineDash([]);
                  ctx.fillStyle = '#fde047';
                  ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillText(bi === 0 ? '⚠️ 異星心臟毀滅光束鎖定！快跳開！' : '⚠️ 雙層毀滅光束！', hx - 390, by - 44);
                } else if (ahbR.beamFire > 0) {
                  const bg = ctx.createLinearGradient(0, by - 44, 0, by + 44);
                  bg.addColorStop(0, 'rgba(236, 72, 153, 0)');
                  bg.addColorStop(0.28, '#ec4899');
                  bg.addColorStop(0.5, '#ffffff');
                  bg.addColorStop(0.72, '#a855f7');
                  bg.addColorStop(1, 'rgba(168, 85, 247, 0)');
                  ctx.fillStyle = bg;
                  ctx.fillRect(hx - 820, by - 44, 820, 88);
                }
              }
            }

            // 2) 名場面人質高台：魔鬼教頭思進老師 ＆ 俊志主任 一左一右抓著哭哭的小武老師！
            const isCs = !!(cs104R && cs104R.active);
            const t4 = isCs ? (cs104R.elapsed || 0) : 0;
            const hideHostage = isCs && t4 >= 10.6;
            if (!hideHostage) {
              const platX = (ahbR.hostageX - 165) - camX;
              const platY = ahbR.hostageY;
              // 懸浮裝甲囚籠平台
              ctx.fillStyle = 'rgba(30, 27, 75, 0.92)';
              ctx.strokeStyle = '#ec4899';
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.roundRect(platX, platY, 330, 18, 6);
              ctx.fill(); ctx.stroke();

              // 過場第 2～3 幕右側開啟「第 11 章未知時空逃脫門」巨型紫金渦流！
              if (isCs && t4 >= 3.2) {
                const vx = cs104R.vortexX - camX;
                const vy = cs104R.vortexY;
                const vOpen = t4 < 4.4 ? Math.min(1, (t4 - 3.2) / 1.2) : (t4 > 9.9 ? Math.max(0, (10.6 - t4) / 0.7) : 1.0);
                const vR = 115 * vOpen;
                ctx.save();
                ctx.translate(vx, vy);
                const vg = ctx.createRadialGradient(0, 0, vR * 0.1, 0, 0, vR * 1.25);
                vg.addColorStop(0, '#ffffff');
                vg.addColorStop(0.25, '#fde047');
                vg.addColorStop(0.55, 'rgba(168, 85, 247, 0.85)');
                vg.addColorStop(1, 'rgba(15, 23, 42, 0)');
                ctx.fillStyle = vg;
                ctx.beginPath(); ctx.arc(0, 0, vR * 1.25, 0, Math.PI * 2); ctx.fill();
                for (let arm = 0; arm < 5; arm++) {
                  ctx.save();
                  ctx.rotate(nowSec * 5.5 + (arm * Math.PI * 2) / 5);
                  ctx.strokeStyle = arm % 2 === 0 ? '#fef08a' : '#e879f9';
                  ctx.lineWidth = 3.5;
                  ctx.beginPath(); ctx.arc(vR * 0.22, 0, vR * 0.42, 0, Math.PI * 1.1); ctx.stroke();
                  ctx.restore();
                }
                ctx.restore();
              }

              const m1Sx = (isCs ? cs104R.m1X : (ahbR.hostageX - 110)) - camX;
              const m2Sx = (isCs ? cs104R.m2X : (ahbR.hostageX + 110)) - camX;
              const ayuSx = (isCs ? cs104R.ayuX : ahbR.hostageX) - camX;
              const ayuSy = isCs ? cs104R.ayuY : (platY - 12 - Math.abs(Math.sin(nowSec * 9)) * 8);

              const suck4 = (isCs && t4 >= 8.2) ? Math.min(1, (t4 - 8.2) / 2.0) : 0;
              const sc4 = Math.max(0.08, 1 - suck4 * 0.88);
              const al4 = Math.max(0, 1 - Math.pow(suck4, 1.4));

              ctx.save();
              ctx.globalAlpha = al4;

              // 紫光束縛能量索（連接思進老師、小武老師、俊志主任！）
              if (suck4 < 0.85) {
                ctx.save();
                ctx.strokeStyle = '#e879f9';
                ctx.lineWidth = 4;
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.moveTo(m1Sx + 18, platY - 62);
                ctx.quadraticCurveTo((m1Sx + ayuSx) * 0.5, ayuSy - 50 + Math.sin(nowSec * 18) * 7, ayuSx - 22, ayuSy - 60);
                ctx.moveTo(m2Sx - 18, platY - 62);
                ctx.quadraticCurveTo((m2Sx + ayuSx) * 0.5, ayuSy - 50 + Math.cos(nowSec * 18) * 7, ayuSx + 22, ayuSy - 60);
                ctx.stroke();
                ctx.restore();
              }

              // 繪製小武老師哭哭 1×4 精靈圖 (img/sheets/tea_ayu_cry.png)
              const cryS4 = (window._w94Sheets && window._w94Sheets.cry && window._w94Sheets.cry.frames) ? window._w94Sheets.cry : null;
              ctx.save();
              ctx.translate(ayuSx, ayuSy);
              if (suck4 > 0) ctx.rotate(suck4 * 2.5);
              ctx.scale(sc4, sc4);
              if (cryS4 && cryS4.frames.length) {
                const fr = cryS4.frames[Math.floor(nowSec * 8) % cryS4.frames.length] || cryS4.frames[0];
                const dH = 128;
                const dW = Math.max(54, dH * (fr.sw / Math.max(1, fr.sh)));
                ctx.drawImage(cryS4.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
              } else {
                ctx.font = '64px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('😭', 0, -18);
              }
              ctx.restore();

              // 繪製左右兩大魔王（思進老師＆俊志主任）
              const drawCaptor = (bKey, sx, faceLeft, lbl, col) => {
                const sh = typeof getBossSheet === 'function' ? getBossSheet(bKey, 'run') : null;
                ctx.save();
                ctx.translate(sx, platY);
                if (suck4 > 0) ctx.rotate((bKey === 'bigmonster1' ? -1 : 1) * suck4 * 2.0);
                ctx.scale(sc4, sc4);
                if (sh && sh.frames && sh.frames.length) {
                  const fr = sh.frames[Math.floor(nowSec * (isCs && t4 >= 6.8 ? 10 : 4)) % sh.frames.length] || sh.frames[0];
                  const dH = 132;
                  const dW = Math.max(52, dH * (fr.sw / Math.max(1, fr.sh)));
                  ctx.save();
                  if (faceLeft) ctx.scale(-1, 1);
                  ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
                  ctx.restore();
                }
                ctx.restore();
                if (suck4 < 0.55) {
                  ctx.font = '900 12.5px "Microsoft JhengHei", sans-serif';
                  ctx.textAlign = 'center';
                  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
                  ctx.strokeText(lbl, sx, platY - 136);
                  ctx.fillStyle = col;
                  ctx.fillText(lbl, sx, platY - 136);
                }
              };
              drawCaptor('bigmonster1', m1Sx, isCs && t4 >= 6.8, '👹 魔鬼教頭', '#fb7185');
              drawCaptor('bigmonster2', m2Sx, !(isCs && t4 >= 6.8), '😈 俊志主任', '#c084fc');

              // 小武老師超大醒目求救對話氣泡（戰鬥中持續喊話！）
              if (!isCs) {
                const msg = '😭「為了寒假作業，你們要快點救我出去啊！」';
                ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
                const bw = Math.max(335, ctx.measureText(msg).width + 26);
                const bx = Math.min(VIEW_W - bw - 14, Math.max(14, ayuSx - bw * 0.5));
                const by = platY - 188 + Math.sin(nowSec * 6) * 4;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(bx, by, bw, 36, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.textAlign = 'center';
                ctx.fillText(msg, bx + bw * 0.5, by + 23);
              }
              ctx.restore();
            }
            ctx.restore();
          }
        }

        // 6.95 第 41 關（11-1）雪地裝甲坦克中魔王（1×4）＋ 小飛碟群 ＋ 浮空幽浮母艦（1×4）＋ 前景動態飄雪！
        const tkR = contraState.snowTank;
        if (tkR && !tkR.dead) {
          const tx = tkR.x - camX;
          if (tx > -260 && tx < VIEW_W + 260) {
            ctx.save();
            const tkSheet = (window._w10Assets && window._w10Assets.snowTank && window._w10Assets.snowTank.frames) ? window._w10Assets.snowTank : null;
            const fIdx = tkR.state === 'charge' ? 1 : (tkR.state === 'fire' ? 2 : (tkR.state === 'recoil' ? 3 : 0));
            if (tkSheet && tkSheet.frames.length) {
              const fr = tkSheet.frames[fIdx % tkSheet.frames.length] || tkSheet.frames[0];
              const dH = 148;
              const dW = Math.max(210, dH * (fr.sw / Math.max(1, fr.sh)));
              const bob = tkR.state === 'advance' ? Math.sin(nowSec * 16) * 2.2 : 0;
              ctx.save();
              ctx.translate(tx, tkR.y + bob);
              if (tkR.hitFlash > 0) {
                if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                else ctx.filter = 'brightness(1.95)';
              }
              ctx.drawImage(tkSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH + 8, dW, dH);
              ctx.restore();
            } else {
              ctx.fillStyle = tkR.hitFlash > 0 ? '#ffffff' : '#475569';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 3;
              ctx.fillRect(tx - 95, tkR.y - 96, 190, 96);
              ctx.strokeRect(tx - 95, tkR.y - 96, 190, 96);
            }
            if (tkR.state === 'charge') {
              ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + Math.abs(Math.sin(nowSec * 22)) * 0.45})`;
              ctx.lineWidth = 3;
              ctx.setLineDash([12, 8]);
              ctx.beginPath(); ctx.moveTo(tx - 92, tkR.y - 72); ctx.lineTo(tx - 580, tkR.y - 72); ctx.stroke();
              ctx.setLineDash([]);
            }
            const hpPct = Math.max(0, Math.min(1, tkR.hp / Math.max(1, tkR.maxHp)));
            const bw = 156, bh = 11;
            const bx = tx - bw * 0.5, by = tkR.y - 148;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
            ctx.fillStyle = hpPct > 0.4 ? '#38bdf8' : '#ef4444';
            ctx.fillRect(bx, by, bw * hpPct, bh);
            ctx.fillStyle = '#e0f2fe';
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🛡️ 雪地裝甲坦克', tx, by - 6);
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.miniUfos) && contraState.miniUfos.length > 0) {
          for (const mu of contraState.miniUfos) {
            if (mu.dead) continue;
            const mx = mu.x - camX;
            if (mx < -60 || mx > VIEW_W + 60) continue;
            ctx.save();
            ctx.translate(mx, mu.y);
            ctx.fillStyle = mu.hitFlash > 0 ? '#ffffff' : '#64748b';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.ellipse(0, 2, 22, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath(); ctx.arc(0, -4, 10, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(-10, 3, 2.5, 0, Math.PI * 2); ctx.arc(0, 5, 2.5, 0, Math.PI * 2); ctx.arc(10, 3, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        const ufoR = contraState.ufoBoss;
        if (ufoR && !ufoR.breached) {
          const ux = ufoR.x - camX;
          if (ux > -320 && ux < VIEW_W + 320) {
            ctx.save();
            const enragedUfoR = bossRef && bossRef.hp < bossRef.maxHp * 0.5;
            const wingOffR = ufoR.wingBeamOffset || 220;
            if (ufoR.state === 'charge') {
              const pulseA = 0.2 + Math.abs(Math.sin(nowSec * 24)) * 0.25;
              ctx.fillStyle = `rgba(239, 68, 68, ${pulseA})`;
              ctx.fillRect(ux - 54, ufoR.y + 42, 108, GROUND_Y - (ufoR.y + 42));
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 3;
              ctx.setLineDash([12, 8]);
              ctx.beginPath(); ctx.moveTo(ux, ufoR.y + 42); ctx.lineTo(ux, GROUND_Y); ctx.stroke();
              if (enragedUfoR) {
                for (const wx of [ux - wingOffR, ux + wingOffR]) {
                  ctx.fillStyle = `rgba(244, 63, 94, ${pulseA * 0.78})`;
                  ctx.fillRect(wx - 22, ufoR.y + 42, 44, GROUND_Y - (ufoR.y + 42));
                  ctx.beginPath(); ctx.moveTo(wx, ufoR.y + 42); ctx.lineTo(wx, GROUND_Y); ctx.stroke();
                }
              }
              ctx.setLineDash([]);
              ctx.fillStyle = '#fde047';
              ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(enragedUfoR ? '⚠️ 三重猩紅電漿光柱鎖定！快側閃！' : '⚠️ 猩紅電漿光柱鎖定！快側閃！', ux, GROUND_Y - 18);
            } else if (ufoR.state === 'beam') {
              const beamH = GROUND_Y - (ufoR.y + 38);
              const bg = ctx.createLinearGradient(ux - 56, 0, ux + 56, 0);
              bg.addColorStop(0, 'rgba(239, 68, 68, 0)');
              bg.addColorStop(0.24, '#ef4444');
              bg.addColorStop(0.5, '#ffffff');
              bg.addColorStop(0.76, '#f43f5e');
              bg.addColorStop(1, 'rgba(244, 63, 94, 0)');
              ctx.fillStyle = bg;
              ctx.fillRect(ux - 56, ufoR.y + 38, 112, beamH);
              ctx.strokeStyle = '#fca5a5';
              ctx.lineWidth = 3;
              const ringY = ufoR.y + 60 + ((nowSec * 420) % Math.max(40, beamH - 30));
              ctx.beginPath(); ctx.ellipse(ux, ringY, 64, 14, 0, 0, Math.PI * 2); ctx.stroke();
              if (enragedUfoR) {
                for (const wx of [ux - wingOffR, ux + wingOffR]) {
                  const wg = ctx.createLinearGradient(wx - 26, 0, wx + 26, 0);
                  wg.addColorStop(0, 'rgba(244, 63, 94, 0)');
                  wg.addColorStop(0.3, '#f43f5e');
                  wg.addColorStop(0.5, '#ffffff');
                  wg.addColorStop(0.7, '#ef4444');
                  wg.addColorStop(1, 'rgba(239, 68, 68, 0)');
                  ctx.fillStyle = wg;
                  ctx.fillRect(wx - 26, ufoR.y + 38, 52, beamH);
                }
              }
            }

            const isHitUfo = bossRef && bossRef.hitFlash > 0;
            const ufoSheet = (window._w10Assets && window._w10Assets.ufoBoss && window._w10Assets.ufoBoss.frames) ? window._w10Assets.ufoBoss : null;
            const uIdx = ufoR.state === 'deploy' ? 1 : (ufoR.state === 'charge' ? 2 : (ufoR.state === 'beam' ? 3 : 0));
            if (ufoSheet && ufoSheet.frames.length) {
              const fr = ufoSheet.frames[uIdx % ufoSheet.frames.length] || ufoSheet.frames[0];
              const dW = 285;
              const dH = Math.max(150, dW * (fr.sh / Math.max(1, fr.sw)));
              ctx.save();
              ctx.translate(ux, ufoR.y);
              if (isHitUfo) {
                if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                else ctx.filter = 'brightness(1.95)';
              }
              ctx.drawImage(ufoSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH * 0.42, dW, dH);
              ctx.restore();
            } else {
              ctx.fillStyle = isHitUfo ? '#ffffff' : '#334155';
              ctx.strokeStyle = ufoR.state === 'charge' || ufoR.state === 'beam' ? '#ef4444' : '#38bdf8';
              ctx.lineWidth = 4;
              ctx.beginPath(); ctx.ellipse(ux, ufoR.y, 115, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
          }
        }

        // 11-1 前景動態飄雪特效（輕量無配置 GC，手機版自動減量維持 60 FPS）
        if (currentStage === 41) {
          ctx.save();
          const snowCount = IS_MOBILE_BROWSER ? 28 : 48;
          for (let si = 0; si < snowCount; si++) {
            const seed = si * 73.13;
            const sx = ((seed * 37 - nowSec * (42 + (si % 5) * 11) - camX * 0.45) % (VIEW_W + 40) + (VIEW_W + 40)) % (VIEW_W + 40) - 20;
            const sy = ((seed * 19 + nowSec * (58 + (si % 4) * 16)) % (VIEW_H + 30)) - 15;
            const sr = 1.6 + (si % 3) * 1.1;
            ctx.fillStyle = si % 4 === 0 ? 'rgba(186, 230, 253, 0.85)' : 'rgba(255, 255, 255, 0.82)';
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }


        // 6.96 第 42 關（11-2）火焰噴嘴陷阱 ＋ 可摧毀高壓雷射防線 ＋ 巨型重裝火焰機甲 (1×4) ＋ 前景火星特效！
        if (Array.isArray(contraState.flameNozzles) && contraState.flameNozzles.length > 0) {
          for (const fn of contraState.flameNozzles) {
            const fx = fn.x - camX;
            if (fx < -260 || fx > VIEW_W + 260) continue;
            ctx.save();
            // 噴嘴金屬底座
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 2.5;
            if (fn.dir === 'up') {
              ctx.fillRect(fx - 20, fn.y - 16, 40, 18);
              ctx.strokeRect(fx - 20, fn.y - 16, 40, 18);
            } else {
              ctx.fillRect(fx - 12, fn.y - 20, 22, 40);
              ctx.strokeRect(fx - 12, fn.y - 20, 22, 40);
            }

            if (fn.state === 'warn') {
              const wa = 0.25 + Math.abs(Math.sin(nowSec * 24)) * 0.45;
              ctx.fillStyle = `rgba(250, 204, 21, ${wa})`;
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 2;
              ctx.setLineDash([8, 6]);
              if (fn.dir === 'up') {
                ctx.fillRect(fx - 20, fn.y - fn.len, 40, fn.len - 16);
                ctx.strokeRect(fx - 20, fn.y - fn.len, 40, fn.len - 16);
              } else {
                ctx.fillRect(fx - fn.len, fn.y - 20, fn.len - 12, 40);
                ctx.strokeRect(fx - fn.len, fn.y - 20, fn.len - 12, 40);
              }
              ctx.setLineDash([]);
            } else if (fn.state === 'fire') {
              const jitter = Math.sin(nowSec * 38 + fn.x) * 6;
              if (fn.dir === 'up') {
                const fg = ctx.createLinearGradient(fx, fn.y - 16, fx, fn.y - fn.len);
                fg.addColorStop(0, '#ffffff');
                fg.addColorStop(0.28, '#fde047');
                fg.addColorStop(0.68, '#f97316');
                fg.addColorStop(1, 'rgba(239, 68, 68, 0.15)');
                ctx.fillStyle = fg;
                ctx.beginPath();
                ctx.moveTo(fx - 18, fn.y - 16);
                ctx.quadraticCurveTo(fx - 28 + jitter, fn.y - fn.len * 0.55, fx + jitter * 0.5, fn.y - fn.len);
                ctx.quadraticCurveTo(fx + 28 + jitter, fn.y - fn.len * 0.55, fx + 18, fn.y - 16);
                ctx.closePath();
                ctx.fill();
              } else {
                const fg = ctx.createLinearGradient(fx - 12, fn.y, fx - fn.len, fn.y);
                fg.addColorStop(0, '#ffffff');
                fg.addColorStop(0.28, '#fde047');
                fg.addColorStop(0.68, '#f97316');
                fg.addColorStop(1, 'rgba(239, 68, 68, 0.15)');
                ctx.fillStyle = fg;
                ctx.beginPath();
                ctx.moveTo(fx - 12, fn.y - 18);
                ctx.quadraticCurveTo(fx - fn.len * 0.55, fn.y - 28 + jitter, fx - fn.len, fn.y + jitter * 0.5);
                ctx.quadraticCurveTo(fx - fn.len * 0.55, fn.y + 28 + jitter, fx - 12, fn.y + 18);
                ctx.closePath();
                ctx.fill();
              }
            }
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.laserGates) && contraState.laserGates.length > 0) {
          for (const lg of contraState.laserGates) {
            if (lg.dead) continue;
            const lx = lg.x - camX;
            if (lx < -120 || lx > VIEW_W + 120) continue;
            ctx.save();
            // 雷射光束本體
            if (lg.state === 'warn') {
              ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + Math.abs(Math.sin(nowSec * 28)) * 0.5})`;
              ctx.lineWidth = 3;
              ctx.setLineDash([10, 8]);
              ctx.beginPath(); ctx.moveTo(lx, lg.topY + 12); ctx.lineTo(lx, lg.botY - 12); ctx.stroke();
              ctx.setLineDash([]);
            } else if (lg.state === 'active') {
              const bg = ctx.createLinearGradient(lx - 20, 0, lx + 20, 0);
              bg.addColorStop(0, 'rgba(56, 189, 248, 0)');
              bg.addColorStop(0.25, '#ef4444');
              bg.addColorStop(0.5, '#ffffff');
              bg.addColorStop(0.75, '#38bdf8');
              bg.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.fillStyle = bg;
              ctx.fillRect(lx - 20, lg.topY + 10, 40, (lg.botY - lg.topY) - 20);
            }
            // 上下發射器節點（可開槍擊爆！）
            const nodeCol = lg.hitFlash > 0 ? '#ffffff' : '#1e293b';
            ctx.fillStyle = nodeCol;
            ctx.strokeStyle = lg.state === 'active' ? '#ef4444' : '#38bdf8';
            ctx.lineWidth = 3;
            ctx.fillRect(lx - 20, lg.topY - 14, 40, 28);
            ctx.strokeRect(lx - 20, lg.topY - 14, 40, 28);
            ctx.fillRect(lx - 20, lg.botY - 26, 40, 26);
            ctx.strokeRect(lx - 20, lg.botY - 26, 40, 26);
            // 迷你血條
            const pct = Math.max(0, Math.min(1, lg.hp / Math.max(1, lg.maxHp)));
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(lx - 22, lg.topY - 24, 44, 6);
            ctx.fillStyle = pct > 0.4 ? '#38bdf8' : '#ef4444';
            ctx.fillRect(lx - 21, lg.topY - 23, 42 * pct, 4);
            ctx.restore();
          }
        }

        const fmR = contraState.flameMechaBoss;
        if (fmR && !fmR.breached) {
          const mx = fmR.x - camX;
          if (mx > -340 && mx < VIEW_W + 340) {
            ctx.save();
            // 1) 預警提示 / 烈焰噴射光柱
            if (fmR.state === 'charge') {
              const pa = 0.22 + Math.abs(Math.sin(nowSec * 24)) * 0.28;
              ctx.fillStyle = `rgba(249, 115, 22, ${pa})`;
              ctx.fillRect(mx - 535, fmR.y - 118, 450, 104);
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 3;
              ctx.setLineDash([12, 8]);
              ctx.beginPath(); ctx.moveTo(mx - 85, fmR.y - 66); ctx.lineTo(mx - 535, fmR.y - 66); ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = '#fde047';
              ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('⚠️ 巨型火焰機甲：超溫噴射鎖定！快跳上高台或閃開！', mx - 310, fmR.y - 130);
            } else if (fmR.state === 'flamethrower') {
              const jg = ctx.createLinearGradient(mx - 85, fmR.y - 66, mx - 540, fmR.y - 66);
              jg.addColorStop(0, '#ffffff');
              jg.addColorStop(0.22, '#fde047');
              jg.addColorStop(0.65, '#f97316');
              jg.addColorStop(1, 'rgba(239, 68, 68, 0.12)');
              ctx.fillStyle = jg;
              ctx.beginPath();
              ctx.moveTo(mx - 85, fmR.y - 96);
              ctx.lineTo(mx - 535, fmR.y - 122 + Math.sin(nowSec * 36) * 8);
              ctx.lineTo(mx - 535, fmR.y - 10 + Math.cos(nowSec * 36) * 8);
              ctx.lineTo(mx - 85, fmR.y - 36);
              ctx.closePath();
              ctx.fill();
            }

            // 2) 巨型重裝火焰機甲 1×4 精靈圖（含備援繪製）
            const isHitFm = bossRef && bossRef.hitFlash > 0;
            const fmSheet = (window._w10Assets && window._w10Assets.flameMecha && window._w10Assets.flameMecha.frames) ? window._w10Assets.flameMecha : null;
            const fIdx = fmR.state === 'charge' ? 1 : ((fmR.state === 'flamethrower' || fmR.state === 'barrage') ? 2 : (fmR.state === 'vent' ? 3 : 0));
            const stepBob = fmR.state === 'march' ? Math.abs(Math.sin(nowSec * 9)) * 4 : 0;
            if (fmSheet && fmSheet.frames.length) {
              const fr = fmSheet.frames[fIdx % fmSheet.frames.length] || fmSheet.frames[0];
              const dH = 324;
              const dW = Math.max(290, dH * (fr.sw / Math.max(1, fr.sh)));
              ctx.save();
              ctx.translate(mx, fmR.y - stepBob);
              if (isHitFm) {
                if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                else ctx.filter = 'brightness(1.95)';
              }
              ctx.drawImage(fmSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH + 14, dW, dH);
              ctx.restore();
            } else {
              // 程式備援重裝火焰機甲（霸氣放大版）
              ctx.fillStyle = isHitFm ? '#ffffff' : '#334155';
              ctx.strokeStyle = fmR.state === 'vent' ? '#38bdf8' : '#fb923c';
              ctx.lineWidth = 5;
              ctx.fillRect(mx - 132, fmR.y - 295 - stepBob, 264, 285);
              ctx.strokeRect(mx - 132, fmR.y - 295 - stepBob, 264, 285);
              ctx.fillStyle = fmR.state === 'vent' ? '#38bdf8' : '#ef4444';
              ctx.beginPath();
              ctx.arc(mx - 16, fmR.y - 172 - stepBob, 46, 0, Math.PI * 2);
              ctx.fill();
            }

            if (fmR.state === 'vent') {
              const vMsg = '💨 核心過熱散熱中！1.35 倍破防傷害！';
              ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
              const vw = ctx.measureText(vMsg).width + 26;
              ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.roundRect(mx - vw * 0.5, fmR.y - 38, vw, 30, 10);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fde047';
              ctx.textAlign = 'center';
              ctx.fillText(vMsg, mx, fmR.y - 18);
            }
            ctx.restore();
          }
        }

        // 🏟️ 11-2 高處雙魔王鋼鐵觀戰台（思進教頭＆俊志主任觀戰、嘲笑跳動、風涼話氣泡、爆機落荒而逃＋主角頭頂 💢 怒氣特效！）
        if (fmR && fmR.spectatorDeck) {
          const sd = fmR.spectatorDeck;
          const deckSx = sd.x - camX;
          const deckY = sd.y;
          if (deckSx > -320 && deckSx < VIEW_W + 320) {
            ctx.save();
            // 1) 高處工業鋼鐵觀戰台支架與警戒欄杆（加寬以襯托放大雙魔王）
            const platW = 296;
            const platL = deckSx - platW * 0.5;
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(platL + 22, deckY + 18); ctx.lineTo(platL + 22, deckY + 56);
            ctx.moveTo(platL + platW - 22, deckY + 18); ctx.lineTo(platL + platW - 22, deckY + 56);
            ctx.stroke();

            // 鋼鐵底板
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(platL, deckY, platW, 22, 6);
            ctx.fill();
            ctx.stroke();

            // 黃黑工業警戒斜紋
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(platL + 2, deckY + 2, platW - 4, 18, 4);
            ctx.clip();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
            for (let sx = -20; sx < platW + 20; sx += 24) {
              ctx.beginPath();
              ctx.moveTo(platL + sx, deckY + 20);
              ctx.lineTo(platL + sx + 10, deckY + 20);
              ctx.lineTo(platL + sx + 20, deckY + 2);
              ctx.lineTo(platL + sx + 10, deckY + 2);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();

            // 2) 思進教頭（左）＆ 俊志主任（右）動態演出（放大至 dH=122，名牌嵌於平台正面不撞上方血條！）
            const isPanic = sd.state === 'panic';
            const isFlee = sd.state === 'flee';
            const isTaunt = sd.state === 'taunt';
            const fleeOff = isFlee ? (sd.fleeOffsetX || 0) : 0;
            const shakeX = isPanic ? Math.sin(nowSec * 52) * 5 : 0;

            const m1Sx = deckSx - 68 + fleeOff + shakeX;
            const m2Sx = deckSx + 68 + fleeOff + shakeX;

            const drawSpectatorBoss = (bKey, sx, idx, lbl, col) => {
              if (sx > VIEW_W + 140) return;
              const isSpeaking = (isTaunt || isPanic || isFlee) && sd.speaker === idx;
              const hop = isFlee
                ? Math.abs(Math.sin(sd.laughPhase * 1.15 + idx * 1.4)) * 14
                : (isPanic
                  ? Math.abs(Math.sin(nowSec * 24 + idx)) * 9
                  : (isTaunt
                    ? Math.abs(Math.sin(sd.laughPhase + idx * 0.9)) * (isSpeaking ? 13 : 5)
                    : Math.abs(Math.sin(nowSec * 3.5 + idx)) * 2));
              const sh = typeof getBossSheet === 'function' ? getBossSheet(bKey, 'run') : null;
              ctx.save();
              ctx.translate(sx, deckY - hop);
              if (sh && sh.frames && sh.frames.length) {
                const animRate = isFlee ? 14 : (isTaunt ? 8 : 3.5);
                const fr = sh.frames[Math.floor(nowSec * animRate + idx) % sh.frames.length] || sh.frames[0];
                const dH = 122;
                const dW = Math.max(52, dH * (fr.sw / Math.max(1, fr.sh)));
                ctx.save();
                if (!isFlee) ctx.scale(-1, 1);
                ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
                ctx.restore();
              } else {
                ctx.font = '52px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(idx === 0 ? '👹' : '😈', 0, -14);
              }
              if (isPanic || isFlee) {
                ctx.font = '20px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('💦', -28, -96);
              }
              ctx.restore();

              // 名字標籤顯示在觀戰台正面，徹底避開上方血條！
              ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 3.5;
              ctx.strokeText(lbl, sx, deckY + 15);
              ctx.fillStyle = col;
              ctx.fillText(lbl, sx, deckY + 15);
            };

            drawSpectatorBoss('bigmonster1', m1Sx, 0, '👹 魔鬼教頭', '#fb7185');
            drawSpectatorBoss('bigmonster2', m2Sx, 1, '😈 俊志主任', '#c084fc');

            // 3) 動態風涼話／恐慌對話氣泡框（改畫於觀戰台正下方＋朝上小尾巴，100% 避開上方魔王血條！）
            if ((isTaunt || isPanic || isFlee) && sd.currentLine && sd.bubbleTimer > 0) {
              const spkX = sd.speaker === 0 ? m1Sx : m2Sx;
              if (spkX < VIEW_W + 60) {
                const spkPrefix = sd.speaker === 0 ? '👹 教頭：' : '😈 主任：';
                const fullMsg = spkPrefix + sd.currentLine;
                ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
                const bw = Math.min(480, Math.max(240, ctx.measureText(fullMsg).width + 32));
                const bh = 42;
                const bx = Math.min(VIEW_W - bw - 16, Math.max(16, deckSx - bw * 0.5));
                const by = deckY + 32 + Math.sin(nowSec * 8) * 2;

                ctx.fillStyle = (isPanic || isFlee) ? 'rgba(127, 29, 29, 0.96)' : 'rgba(15, 23, 42, 0.96)';
                ctx.strokeStyle = (isPanic || isFlee) ? '#fde047' : (sd.speaker === 0 ? '#fb7185' : '#c084fc');
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.roundRect(bx, by, bw, bh, 12);
                ctx.fill();
                ctx.stroke();

                // 朝上小尾巴指向正在說話的魔王
                const tailX = Math.min(bx + bw - 22, Math.max(bx + 22, spkX));
                ctx.beginPath();
                ctx.moveTo(tailX - 8, by);
                ctx.lineTo(tailX, by - 10);
                ctx.lineTo(tailX + 8, by);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = (isPanic || isFlee) ? '#fef08a' : '#f8fafc';
                ctx.textAlign = 'center';
                ctx.fillText(fullMsg, bx + bw * 0.5, by + 26);
              }
            }
            ctx.restore();
          }

          // 4) 主角頭頂 💢 激怒青筋特效（被雙魔王風涼話激怒時脈動顯示！）
          if (sd.angerTimer > 0 && !fmR.breached) {
            for (const p of players) {
              if (!p || p.dead || p.koPlaying) continue;
              const pDims = getPlayerDims(p);
              const px = p.x - camX;
              const py = p.y - pDims.h - 32;
              const pulse = 1 + Math.sin(nowSec * 22) * 0.18;
              const jitX = Math.sin(nowSec * 36) * 2.2;
              ctx.save();
              ctx.translate(px + 22 + jitX, py);
              ctx.scale(pulse, pulse);
              ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
              ctx.beginPath();
              ctx.arc(0, -6, 16, 0, Math.PI * 2);
              ctx.fill();
              ctx.font = '900 24px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('💢', 0, 2);
              ctx.restore();
            }
          }
        }

        // 6.97 第 43 關（11-3）高速自動礦車軌道 ＋ 伸縮機械爪 ＋ 尖刺裝甲防爆門 ＋ 機庫裝甲核心閘門 (1×4) ＋ 高處雙魔王觀戰台！
        if (Array.isArray(contraState.minecarts) && contraState.minecarts.length > 0) {
          for (const mc of contraState.minecarts) {
            const rStart = mc.minX - camX;
            const rEnd = mc.maxX + mc.w - camX;
            if (rEnd < -120 || rStart > VIEW_W + 120) continue;
            ctx.save();
            // 冰原鋼軌與枕木
            const railY = mc.y + mc.h;
            ctx.fillStyle = '#334155';
            ctx.fillRect(rStart, railY, rEnd - rStart, 8);
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(rStart, railY, rEnd - rStart, 3);
            ctx.fillStyle = '#475569';
            for (let rx = Math.max(-40, rStart); rx < Math.min(VIEW_W + 40, rEnd); rx += 28) {
              ctx.fillRect(rx, railY + 6, 8, 10);
            }
            // 礦車本體
            const mx = mc.x - camX;
            if (mx > -140 && mx < VIEW_W + 140) {
              ctx.fillStyle = '#1e293b';
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.roundRect(mx, mc.y, mc.w, mc.h - 4, 6);
              ctx.fill();
              ctx.stroke();
              // 黃黑警戒條
              ctx.fillStyle = '#facc15';
              for (let bx = 8; bx < mc.w - 14; bx += 22) {
                ctx.fillRect(mx + bx, mc.y + 6, 11, 8);
              }
              // 雙輪旋轉
              for (const wx of [mx + 22, mx + mc.w - 22]) {
                ctx.save();
                ctx.translate(wx, mc.y + mc.h - 2);
                ctx.rotate(mc.wheelAngle || 0);
                ctx.fillStyle = '#94a3b8';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8); ctx.stroke();
                ctx.restore();
              }
              if (mc.state === 'idle') {
                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3.5;
                ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeText('🚃 跳上礦車衝刺！', mx + mc.w * 0.5, mc.y - 12);
                ctx.fillText('🚃 跳上礦車衝刺！', mx + mc.w * 0.5, mc.y - 12);
              }
            }
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.mechClaws) && contraState.mechClaws.length > 0) {
          for (const cl of contraState.mechClaws) {
            const cx = cl.x - camX;
            if (cx < -100 || cx > VIEW_W + 100) continue;
            ctx.save();
            // 天花板液壓底座
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 3;
            ctx.fillRect(cx - 26, cl.topY - 24, 52, 26);
            ctx.strokeRect(cx - 26, cl.topY - 24, 52, 26);

            // 黃紅預警線
            if (cl.state === 'warn') {
              ctx.strokeStyle = Math.sin(nowSec * 30) > 0 ? '#ef4444' : '#fde047';
              ctx.lineWidth = 3;
              ctx.setLineDash([10, 8]);
              ctx.beginPath();
              ctx.moveTo(cx, cl.topY);
              ctx.lineTo(cx, cl.topY + cl.maxExt);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            // 伸縮液壓鋼臂
            const headY = cl.topY + cl.ext;
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.fillRect(cx - 10, cl.topY, 20, cl.ext);
            ctx.strokeRect(cx - 10, cl.topY, 20, cl.ext);

            // 機械爪頭（受擊閃白）
            ctx.fillStyle = cl.hitFlash > 0 ? '#ffffff' : (cl.state === 'strike' ? '#ef4444' : '#f59e0b');
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, headY, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // 雙鋼鉗
            ctx.strokeStyle = cl.hitFlash > 0 ? '#ffffff' : '#e2e8f0';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(cx - 12, headY + 12); ctx.lineTo(cx - 22, headY + 28); ctx.lineTo(cx - 8, headY + 34);
            ctx.moveTo(cx + 12, headY + 12); ctx.lineTo(cx + 22, headY + 28); ctx.lineTo(cx + 8, headY + 34);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.spikeGates) && contraState.spikeGates.length > 0) {
          for (const sg of contraState.spikeGates) {
            if (sg.open) continue;
            const gx = sg.x - camX;
            if (gx < -140 || gx > VIEW_W + 140) continue;
            ctx.save();
            // 重裝防爆門門體
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 4;
            ctx.fillRect(gx - 12, 92, 44, GROUND_Y - 92);
            ctx.strokeRect(gx - 12, 92, 44, GROUND_Y - 92);
            // 門前防爆鋼刺（不可硬撞！）
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            for (let sy = 112; sy < GROUND_Y - 12; sy += 26) {
              ctx.beginPath();
              ctx.moveTo(gx - 12, sy - 9);
              ctx.lineTo(gx - 28, sy);
              ctx.lineTo(gx - 12, sy + 9);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            // 頂部標籤
            ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 4;
            ctx.strokeText(`🚧 ${sg.label}（轟爆紅核破門）`, gx, 134);
            ctx.fillStyle = '#fde047';
            ctx.fillText(`🚧 ${sg.label}（轟爆紅核破門）`, gx, 134);

            // 紅色門鎖核心節點
            for (const c of sg.cores) {
              if (c.dead) continue;
              const cx = c.x - camX;
              const pulse = c.r + Math.sin(nowSec * 14) * 3;
              ctx.fillStyle = '#0f172a';
              ctx.strokeStyle = '#94a3b8';
              ctx.lineWidth = 3;
              ctx.beginPath(); ctx.roundRect(cx - 24, c.y - 24, 48, 48, 8); ctx.fill(); ctx.stroke();
              ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#ef4444';
              ctx.beginPath(); ctx.arc(cx, c.y, pulse * 0.72, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fef08a';
              ctx.beginPath(); ctx.arc(cx, c.y, pulse * 0.34, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        }

        const hgR = contraState.hangarGateBoss;
        if (hgR) {
          const hx = hgR.x - camX;
          if (hx > -360 && hx < VIEW_W + 360) {
            ctx.save();
            const isHitHg = bossRef && bossRef.hitFlash > 0;
            const hgSheet = (window._w10Assets && window._w10Assets.hangarBoss && window._w10Assets.hangarBoss.frames) ? window._w10Assets.hangarBoss : null;
            const fIdx = hgR.breached ? 3 : (hgR.state === 'open' ? 2 : (hgR.state === 'charge' ? 1 : 0));

            if (hgSheet && hgSheet.frames.length) {
              const fr = hgSheet.frames[fIdx % hgSheet.frames.length] || hgSheet.frames[0];
              const dH = 340;
              const dW = Math.max(320, dH * (fr.sw / Math.max(1, fr.sh)));
              ctx.save();
              ctx.translate(hx, hgR.y);
              if (isHitHg && !hgR.breached) {
                if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                else ctx.filter = 'brightness(1.95)';
              }
              ctx.drawImage(hgSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH + 14, dW, dH);
              ctx.restore();
            } else {
              // 備援程式繪製機庫裝甲核心閘門（霸氣放大版）
              ctx.fillStyle = isHitHg ? '#ffffff' : '#334155';
              ctx.strokeStyle = hgR.state === 'open' ? '#38bdf8' : (hgR.state === 'charge' ? '#f59e0b' : '#94a3b8');
              ctx.lineWidth = 6;
              ctx.fillRect(hx - 148, hgR.y - 320, 296, 320);
              ctx.strokeRect(hx - 148, hgR.y - 320, 296, 320);
              if (hgR.state === 'open' && !hgR.breached) {
                const cg = ctx.createRadialGradient(hx, hgR.y - 165, 14, hx, hgR.y - 165, 88);
                cg.addColorStop(0, '#ffffff');
                cg.addColorStop(0.45, '#ef4444');
                cg.addColorStop(0.8, '#38bdf8');
                cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = cg;
                ctx.beginPath(); ctx.arc(hx, hgR.y - 165, 88, 0, Math.PI * 2); ctx.fill();
              } else if (hgR.state === 'charge' && !hgR.breached) {
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 7;
                ctx.beginPath(); ctx.moveTo(hx, hgR.y - 308); ctx.lineTo(hx, hgR.y - 18); ctx.stroke();
              } else if (hgR.breached) {
                ctx.fillStyle = '#090d16';
                ctx.fillRect(hx - 96, hgR.y - 255, 192, 250);
              }
              // 地面雙管重砲
              ctx.fillStyle = '#475569';
              ctx.fillRect(hx - 160, hgR.y - 68, 56, 68);
              ctx.fillStyle = '#f97316';
              ctx.fillRect(hx - 186, hgR.y - 56, 30, 15);
            }

            // 閘門狀態提示改放在閘門底部膠囊框，完全不與上方觀戰台對話氣泡或浮動傷害重疊！
            if (!hgR.breached) {
              const statusMsg = hgR.state === 'open'
                ? '🔥 核心全開！1.4 倍破防集中輸出！'
                : (hgR.state === 'charge' ? '⚡ 裂縫充能預警！準備開火！' : '🛡️ 裝甲閉鎖防禦（0.45 倍減傷）！小心雙管重砲！');
              ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
              const sw = ctx.measureText(statusMsg).width + 26;
              ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
              ctx.strokeStyle = hgR.state === 'open' ? '#38bdf8' : (hgR.state === 'charge' ? '#fde047' : '#94a3b8');
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.roundRect(hx - sw * 0.5, hgR.y - 38, sw, 30, 10);
              ctx.fill();
              ctx.stroke();
              ctx.textAlign = 'center';
              ctx.fillStyle = hgR.state === 'open' ? '#7dd3fc' : (hgR.state === 'charge' ? '#fde047' : '#e2e8f0');
              ctx.fillText(statusMsg, hx, hgR.y - 18);
            }
            ctx.restore();
          }

          // 🏟️ 11-3 高處雙魔王觀戰台（放大雙魔王至 dH=122、名牌嵌於平台、對話氣泡改於平台正下方永不撞血條！）
          if (hgR.spectatorDeck) {
            const sd = hgR.spectatorDeck;
            const deckSx = sd.x - camX;
            const deckY = sd.y;
            if (deckSx > -320 && deckSx < VIEW_W + 320) {
              ctx.save();
              const platW = 296;
              const platL = deckSx - platW * 0.5;
              ctx.fillStyle = '#1e293b';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.roundRect(platL, deckY, platW, 22, 6);
              ctx.fill();
              ctx.stroke();

              const isPanic = sd.state === 'panic';
              const isFlee = sd.state === 'flee';
              const isTaunt = sd.state === 'taunt';
              const fleeOff = isFlee ? (sd.fleeOffsetX || 0) : 0;
              const shakeX = isPanic ? Math.sin(nowSec * 52) * 5 : 0;
              const m1Sx = deckSx - 68 + fleeOff + shakeX;
              const m2Sx = deckSx + 68 + fleeOff + shakeX;

              const drawSpec113 = (bKey, sx, idx, lbl, col) => {
                if (sx > VIEW_W + 140) return;
                const isSpeaking = (isTaunt || isPanic || isFlee) && sd.speaker === idx;
                const hop = isFlee
                  ? Math.abs(Math.sin(sd.laughPhase * 1.15 + idx * 1.4)) * 14
                  : (isPanic
                    ? Math.abs(Math.sin(nowSec * 24 + idx)) * 9
                    : (isTaunt
                      ? Math.abs(Math.sin(sd.laughPhase + idx * 0.9)) * (isSpeaking ? 13 : 5)
                      : Math.abs(Math.sin(nowSec * 3.5 + idx)) * 2));
                const sh = typeof getBossSheet === 'function' ? getBossSheet(bKey, 'run') : null;
                ctx.save();
                ctx.translate(sx, deckY - hop);
                if (sh && sh.frames && sh.frames.length) {
                  const animRate = isFlee ? 14 : (isTaunt ? 8 : 3.5);
                  const fr = sh.frames[Math.floor(nowSec * animRate + idx) % sh.frames.length] || sh.frames[0];
                  const dH = 122;
                  const dW = Math.max(52, dH * (fr.sw / Math.max(1, fr.sh)));
                  ctx.save();
                  if (!isFlee) ctx.scale(-1, 1);
                  ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
                  ctx.restore();
                } else {
                  ctx.font = '52px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillText(idx === 0 ? '👹' : '😈', 0, -14);
                }
                if (isPanic || isFlee) {
                  ctx.font = '20px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillText('💦', -28, -96);
                }
                ctx.restore();

                // 名字標籤嵌於觀戰台正面，徹底避開上方血條！
                ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3.5;
                ctx.strokeText(lbl, sx, deckY + 15);
                ctx.fillStyle = col;
                ctx.fillText(lbl, sx, deckY + 15);
              };

              drawSpec113('bigmonster1', m1Sx, 0, '👹 魔鬼教頭', '#fb7185');
              drawSpec113('bigmonster2', m2Sx, 1, '😈 俊志主任', '#c084fc');

              // 對話氣泡改畫於觀戰台正下方（朝上小尾巴指向說話魔王），完全不被上方血條遮住！
              if ((isTaunt || isPanic || isFlee) && sd.currentLine && sd.bubbleTimer > 0) {
                const spkX = sd.speaker === 0 ? m1Sx : m2Sx;
                if (spkX < VIEW_W + 60) {
                  const fullMsg = (sd.speaker === 0 ? '👹 教頭：' : '😈 主任：') + sd.currentLine;
                  ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
                  const bw = Math.min(480, Math.max(240, ctx.measureText(fullMsg).width + 32));
                  const bh = 42;
                  const bx = Math.min(VIEW_W - bw - 16, Math.max(16, deckSx - bw * 0.5));
                  const by = deckY + 32 + Math.sin(nowSec * 8) * 2;
                  ctx.fillStyle = (isPanic || isFlee) ? 'rgba(127, 29, 29, 0.96)' : 'rgba(15, 23, 42, 0.96)';
                  ctx.strokeStyle = (isPanic || isFlee) ? '#fde047' : (sd.speaker === 0 ? '#fb7185' : '#c084fc');
                  ctx.lineWidth = 3;
                  ctx.beginPath();
                  ctx.roundRect(bx, by, bw, bh, 12);
                  ctx.fill();
                  ctx.stroke();

                  // 朝上小尾巴
                  const tailX = Math.min(bx + bw - 22, Math.max(bx + 22, spkX));
                  ctx.beginPath();
                  ctx.moveTo(tailX - 8, by);
                  ctx.lineTo(tailX, by - 10);
                  ctx.lineTo(tailX + 8, by);
                  ctx.closePath();
                  ctx.fill();
                  ctx.stroke();

                  ctx.fillStyle = (isPanic || isFlee) ? '#fef08a' : '#f8fafc';
                  ctx.textAlign = 'center';
                  ctx.fillText(fullMsg, bx + bw * 0.5, by + 26);
                }
              }
              ctx.restore();
            }

            if (sd.angerTimer > 0 && !hgR.breached) {
              for (const p of players) {
                if (!p || p.dead || p.koPlaying) continue;
                const pDims = getPlayerDims(p);
                const px = p.x - camX;
                const py = p.y - pDims.h - 32;
                const pulse = 1 + Math.sin(nowSec * 22) * 0.18;
                ctx.save();
                ctx.translate(px + 22 + Math.sin(nowSec * 36) * 2.2, py);
                ctx.scale(pulse, pulse);
                ctx.font = '900 24px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('💢', 0, 2);
                ctx.restore();
              }
            }
          }
        }


        // 6.98 第 44 關（11-4）異形孢子囊 ＋ 異形幼蟲 ＋ 生化毒霧噴口 ＋ 異形神經眼球砲塔 ＋ 異形母巢終極心臟 (1×4) ＋ 高處雙魔王觀戰台！
        if (Array.isArray(contraState.hivePods) && contraState.hivePods.length > 0) {
          for (const hp of contraState.hivePods) {
            if (hp.dead) continue;
            const hx = hp.x - camX;
            if (hx < -80 || hx > VIEW_W + 80) continue;
            ctx.save();
            const pulse = 1 + Math.sin(nowSec * 6 + hp.x * 0.01) * 0.08;
            ctx.translate(hx, hp.y);
            ctx.scale(pulse, pulse);
            const g = ctx.createRadialGradient(0, 0, 5, 0, 0, hp.r);
            g.addColorStop(0, hp.hitFlash > 0 ? '#ffffff' : '#f0abfc');
            g.addColorStop(0.55, '#9333ea');
            g.addColorStop(1, '#3b0764');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, hp.r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();
            if (hp.hp < hp.maxHp) {
              const bw = 48;
              ctx.fillStyle = 'rgba(15,23,42,0.85)';
              ctx.fillRect(hx - bw * 0.5, hp.y - hp.r - 14, bw, 6);
              ctx.fillStyle = '#e879f9';
              ctx.fillRect(hx - bw * 0.5, hp.y - hp.r - 14, bw * Math.max(0, hp.hp / hp.maxHp), 6);
            }
          }
        }

        if (Array.isArray(contraState.hiveSpawns) && contraState.hiveSpawns.length > 0) {
          for (const sp of contraState.hiveSpawns) {
            const sx = sp.x - camX;
            if (sx < -60 || sx > VIEW_W + 60) continue;
            ctx.save();
            ctx.translate(sx, sp.y);
            ctx.fillStyle = sp.hitFlash > 0 ? '#ffffff' : '#c026d3';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, sp.r, sp.r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            const eyeX = sp.vx < 0 ? -7 : 7;
            ctx.beginPath(); ctx.arc(eyeX, -3, 3.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.acidVents) && contraState.acidVents.length > 0) {
          for (const av of contraState.acidVents) {
            const ax = av.x - camX;
            if (ax < -90 || ax > VIEW_W + 90) continue;
            ctx.save();
            ctx.fillStyle = '#3b0764';
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(ax - av.w * 0.5, av.y - 16, av.w, 18, 6);
            ctx.fill(); ctx.stroke();

            if (av.state === 'warn') {
              ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
              ctx.setLineDash([7, 6]);
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(ax, av.y - 16);
              ctx.lineTo(ax, av.y - av.height);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = '#a3e635';
              ctx.beginPath();
              ctx.arc(ax, av.y - 22 - Math.abs(Math.sin(nowSec * 18)) * 12, 8, 0, Math.PI * 2);
              ctx.fill();
            } else if (av.state === 'spray') {
              const ag = ctx.createLinearGradient(ax - av.w * 0.5, av.y, ax + av.w * 0.5, av.y);
              ag.addColorStop(0, 'rgba(132, 204, 22, 0.25)');
              ag.addColorStop(0.5, 'rgba(190, 242, 100, 0.92)');
              ag.addColorStop(1, 'rgba(132, 204, 22, 0.25)');
              ctx.fillStyle = ag;
              ctx.fillRect(ax - av.w * 0.45, av.y - av.height, av.w * 0.9, av.height - 12);
            }
            ctx.restore();
          }
        }

        if (Array.isArray(contraState.hiveEyes) && contraState.hiveEyes.length > 0) {
          for (const he of contraState.hiveEyes) {
            if (he.dead) continue;
            const ex = he.x - camX;
            if (ex < -90 || ex > VIEW_W + 90) continue;
            ctx.save();
            ctx.translate(ex, he.y);
            ctx.fillStyle = he.hitFlash > 0 ? '#ffffff' : '#4c1d95';
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, he.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(0, 0, he.r * 0.62, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e11d48';
            ctx.beginPath(); ctx.arc(-5, 2, he.r * 0.30, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(-6, 2, he.r * 0.14, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            if (he.hp < he.maxHp) {
              const bw = 54;
              ctx.fillStyle = 'rgba(15,23,42,0.85)';
              ctx.fillRect(ex - bw * 0.5, he.y - he.r - 14, bw, 6);
              ctx.fillStyle = '#f43f5e';
              ctx.fillRect(ex - bw * 0.5, he.y - he.r - 14, bw * Math.max(0, he.hp / he.maxHp), 6);
            }
          }
        }

        const hhR = contraState.hiveHeartBoss;
        if (hhR) {
          const hx = hhR.x - camX;
          if (hx > -380 && hx < VIEW_W + 380) {
            ctx.save();
            const isHitHh = bossRef && bossRef.hitFlash > 0;
            const hhSheet = (window._w10Assets && window._w10Assets.hiveHeart && window._w10Assets.hiveHeart.frames) ? window._w10Assets.hiveHeart : null;
            const fIdx = hhR.breached ? 3 : (hhR.state === 'exposed' ? 2 : (hhR.state === 'charge' ? 1 : 0));
            const pulse = hhR.breached ? 1 : (1 + Math.sin(nowSec * (hhR.state === 'exposed' ? 10 : 5)) * 0.025);

            if (hhSheet && hhSheet.frames.length) {
              const fr = hhSheet.frames[fIdx % hhSheet.frames.length] || hhSheet.frames[0];
              const dH = 360;
              const dW = Math.max(336, dH * (fr.sw / Math.max(1, fr.sh)));
              ctx.save();
              ctx.translate(hx, hhR.y);
              ctx.scale(pulse, pulse);
              if (isHitHh && !hhR.breached) {
                if (IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
                else ctx.filter = 'brightness(1.95)';
              }
              ctx.drawImage(hhSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH + 14, dW, dH);
              ctx.restore();
            } else {
              // 備援程式繪製異形母巢終極心臟（霸氣放大版）
              ctx.fillStyle = isHitHh ? '#ffffff' : '#581c87';
              ctx.strokeStyle = hhR.state === 'exposed' ? '#38bdf8' : (hhR.state === 'charge' ? '#fb923c' : '#e879f9');
              ctx.lineWidth = 7;
              ctx.beginPath();
              ctx.ellipse(hx, hhR.y - 175, 146, 165, 0, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              if (hhR.state === 'exposed' && !hhR.breached) {
                const cg = ctx.createRadialGradient(hx, hhR.y - 175, 16, hx, hhR.y - 175, 96);
                cg.addColorStop(0, '#ffffff');
                cg.addColorStop(0.45, '#f43f5e');
                cg.addColorStop(0.8, '#38bdf8');
                cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = cg;
                ctx.beginPath(); ctx.arc(hx, hhR.y - 175, 96, 0, Math.PI * 2); ctx.fill();
              }
            }

            // 心臟狀態提示置於底部深色膠囊框，永不遮擋上方觀戰台對話氣泡！
            if (!hhR.breached) {
              const statusMsg = hhR.state === 'exposed'
                ? '🫀 肋骨全開！1.45 倍核心破防集火！'
                : (hhR.state === 'charge' ? '⚡ 母巢高溫充能預警！準備開火！' : '🛡️ 肋骨護甲防禦（0.5 倍減傷）！小心幼蟲與孢子彈！');
              ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
              const sw = ctx.measureText(statusMsg).width + 26;
              ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
              ctx.strokeStyle = hhR.state === 'exposed' ? '#38bdf8' : (hhR.state === 'charge' ? '#fb923c' : '#e879f9');
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.roundRect(hx - sw * 0.5, hhR.y - 38, sw, 30, 10);
              ctx.fill(); ctx.stroke();
              ctx.textAlign = 'center';
              ctx.fillStyle = hhR.state === 'exposed' ? '#7dd3fc' : (hhR.state === 'charge' ? '#fde047' : '#f0abfc');
              ctx.fillText(statusMsg, hx, hhR.y - 18);
            }
            ctx.restore();
          }

          // 🏟️ 11-4 高處雙魔王觀戰台（放大 dH=122、名牌嵌於平台、對話氣泡畫於平台正下方永不撞血條！）
          if (hhR.spectatorDeck) {
            const sd = hhR.spectatorDeck;
            const deckSx = sd.x - camX;
            const deckY = sd.y;
            if (deckSx > -320 && deckSx < VIEW_W + 320) {
              ctx.save();
              const platW = 296;
              const platL = deckSx - platW * 0.5;
              ctx.fillStyle = '#2e1065';
              ctx.strokeStyle = '#e879f9';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.roundRect(platL, deckY, platW, 22, 6);
              ctx.fill(); ctx.stroke();

              const isPanic = sd.state === 'panic';
              const isFlee = sd.state === 'flee';
              const isTaunt = sd.state === 'taunt';
              const fleeOff = isFlee ? (sd.fleeOffsetX || 0) : 0;
              const shakeX = isPanic ? Math.sin(nowSec * 52) * 5 : 0;
              const m1Sx = deckSx - 68 + fleeOff + shakeX;
              const m2Sx = deckSx + 68 + fleeOff + shakeX;

              const drawSpec114 = (bKey, sx, idx, lbl, col) => {
                if (sx > VIEW_W + 140) return;
                const isSpeaking = (isTaunt || isPanic || isFlee) && sd.speaker === idx;
                const hop = isFlee
                  ? Math.abs(Math.sin(sd.laughPhase * 1.15 + idx * 1.4)) * 14
                  : (isPanic
                    ? Math.abs(Math.sin(nowSec * 24 + idx)) * 9
                    : (isTaunt
                      ? Math.abs(Math.sin(sd.laughPhase + idx * 0.9)) * (isSpeaking ? 13 : 5)
                      : Math.abs(Math.sin(nowSec * 3.5 + idx)) * 2));
                const sh = typeof getBossSheet === 'function' ? getBossSheet(bKey, 'run') : null;
                ctx.save();
                ctx.translate(sx, deckY - hop);
                if (sh && sh.frames && sh.frames.length) {
                  const animRate = isFlee ? 14 : (isTaunt ? 8 : 3.5);
                  const fr = sh.frames[Math.floor(nowSec * animRate + idx) % sh.frames.length] || sh.frames[0];
                  const dH = 122;
                  const dW = Math.max(52, dH * (fr.sw / Math.max(1, fr.sh)));
                  ctx.save();
                  if (!isFlee) ctx.scale(-1, 1);
                  ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
                  ctx.restore();
                } else {
                  ctx.font = '52px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillText(idx === 0 ? '👹' : '😈', 0, -14);
                }
                if (isPanic || isFlee) {
                  ctx.font = '20px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillText('💦', -28, -96);
                }
                ctx.restore();

                ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3.5;
                ctx.strokeText(lbl, sx, deckY + 15);
                ctx.fillStyle = col;
                ctx.fillText(lbl, sx, deckY + 15);
              };

              drawSpec114('bigmonster1', m1Sx, 0, '👹 魔鬼教頭', '#fb7185');
              drawSpec114('bigmonster2', m2Sx, 1, '😈 俊志主任', '#c084fc');

              if ((isTaunt || isPanic || isFlee) && sd.currentLine && sd.bubbleTimer > 0) {
                const spkX = sd.speaker === 0 ? m1Sx : m2Sx;
                if (spkX < VIEW_W + 60) {
                  const fullMsg = (sd.speaker === 0 ? '👹 教頭：' : '😈 主任：') + sd.currentLine;
                  ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
                  const bw = Math.min(480, Math.max(240, ctx.measureText(fullMsg).width + 32));
                  const bh = 42;
                  const bx = Math.min(VIEW_W - bw - 16, Math.max(16, deckSx - bw * 0.5));
                  const by = deckY + 32 + Math.sin(nowSec * 8) * 2;
                  ctx.fillStyle = (isPanic || isFlee) ? 'rgba(127, 29, 29, 0.96)' : 'rgba(15, 23, 42, 0.96)';
                  ctx.strokeStyle = (isPanic || isFlee) ? '#fde047' : (sd.speaker === 0 ? '#fb7185' : '#e879f9');
                  ctx.lineWidth = 3;
                  ctx.beginPath();
                  ctx.roundRect(bx, by, bw, bh, 12);
                  ctx.fill(); ctx.stroke();

                  const tailX = Math.min(bx + bw - 22, Math.max(bx + 22, spkX));
                  ctx.beginPath();
                  ctx.moveTo(tailX - 8, by);
                  ctx.lineTo(tailX, by - 10);
                  ctx.lineTo(tailX + 8, by);
                  ctx.closePath();
                  ctx.fill(); ctx.stroke();

                  ctx.fillStyle = (isPanic || isFlee) ? '#fef08a' : '#f8fafc';
                  ctx.textAlign = 'center';
                  ctx.fillText(fullMsg, bx + bw * 0.5, by + 26);
                }
              }
              ctx.restore();
            }

            if (sd.angerTimer > 0 && !hhR.breached) {
              for (const p of players) {
                if (!p || p.dead || p.koPlaying) continue;
                const pDims = getPlayerDims(p);
                const px = p.x - camX;
                const py = p.y - pDims.h - 32;
                const pulse = 1 + Math.sin(nowSec * 22) * 0.18;
                ctx.save();
                ctx.translate(px + 22 + Math.sin(nowSec * 36) * 2.2, py);
                ctx.scale(pulse, pulse);
                ctx.font = '900 24px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('💢', 0, 2);
                ctx.restore();
              }
            }
          }
        }

        // 11-4 前景異形巢穴飄浮發光孢子（手機自動減量保 60 FPS）
        if (currentStage === 44) {
          ctx.save();
          const spCount = IS_MOBILE_BROWSER ? 16 : 30;
          for (let si = 0; si < spCount; si++) {
            const seed = si * 47.1;
            const fx = ((seed * 31 + Math.sin(nowSec * 1.4 + si) * 26 - camX * 0.30) % (VIEW_W + 40) + (VIEW_W + 40)) % (VIEW_W + 40) - 20;
            const fy = VIEW_H - (((seed * 23 + nowSec * (24 + (si % 4) * 8)) % (VIEW_H + 30)));
            const fr = 1.8 + (si % 3) * 1.0;
            ctx.fillStyle = si % 3 === 0 ? 'rgba(232, 121, 249, 0.72)' : (si % 3 === 1 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(244, 63, 94, 0.65)');
            ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // 11-3 前景冰原機庫微雪／電弧微粒（手機自動減量保 60 FPS）
        if (currentStage === 43) {
          ctx.save();
          const flakeCount = IS_MOBILE_BROWSER ? 18 : 34;
          for (let fi = 0; fi < flakeCount; fi++) {
            const seed = fi * 53.3;
            const fx = ((seed * 37 - nowSec * (32 + (fi % 4) * 10) - camX * 0.35) % (VIEW_W + 40) + (VIEW_W + 40)) % (VIEW_W + 40) - 20;
            const fy = ((seed * 19 + nowSec * (40 + (fi % 4) * 12)) % (VIEW_H + 30)) - 15;
            const fr = 1.4 + (fi % 3) * 0.8;
            ctx.fillStyle = fi % 4 === 0 ? 'rgba(125, 211, 252, 0.78)' : 'rgba(226, 232, 240, 0.72)';
            ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // 11-2 前景上升火星特效（輕量零配置 GC，手機版自動減量保 60 FPS）
        if (currentStage === 42) {
          ctx.save();
          const emberCount = IS_MOBILE_BROWSER ? 22 : 40;
          for (let ei = 0; ei < emberCount; ei++) {
            const seed = ei * 61.7;
            const ex = ((seed * 41 + Math.sin(nowSec * 2 + ei) * 24 - camX * 0.4) % (VIEW_W + 40) + (VIEW_W + 40)) % (VIEW_W + 40) - 20;
            const ey = VIEW_H - (((seed * 23 + nowSec * (44 + (ei % 4) * 14)) % (VIEW_H + 30)) - 15);
            const er = 1.5 + (ei % 3) * 0.9;
            ctx.fillStyle = ei % 3 === 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(251, 146, 60, 0.78)';
            ctx.beginPath();
            ctx.arc(ex, ey, er, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 7. 英雄身旁 8 方向瞄準發光準星 ＋ 獨立武器過熱條＆槍口白煙
        for (const p of players) {
          if (!p || p.koPlaying || p.isRemote || typeof getContraAimVector !== 'function') continue;
          if (typeof drawWeaponHeatUI === 'function') {
            const hDims = getPlayerDims(p);
            const heatBarTopY = p.y - hDims.h - ((gameMode === 2 || onlineCoop.inMatch || players.length > 1) ? 40 : 12);
            drawWeaponHeatUI(ctx, p.x - camX, heatBarTopY, camX, 0);
          }
          const dims = getPlayerDims(p);
          const { ax, ay } = getContraAimVector(p);
          const rx = (p.x - camX) + ax * 66;
          const ry = (p.y - (p.crouching ? dims.h * 0.34 : dims.h * 0.56)) + ay * 66;
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(rx, ry, 10, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(rx - 14, ry); ctx.lineTo(rx - 6, ry);
          ctx.moveTo(rx + 6, ry); ctx.lineTo(rx + 14, ry);
          ctx.moveTo(rx, ry - 14); ctx.lineTo(rx, ry - 6);
          ctx.moveTo(rx, ry + 6); ctx.lineTo(rx, ry + 14);
          ctx.stroke();
          ctx.restore();
        }

        // 8. （已隱藏頂部中央武器提示看板，避免遮擋飛天膠囊與雷射閘門提示）
        ctx.restore();
      }

      // 第 36 關（9-4）：繪製「🌋 漲潮熔岩／❄️ 極凍冰橋 ＋ ❄️ 極凍洩洪閘門 ＋ 🧊 主任冰封方塊 ＋ 急凍水柱特效 ＋ 狀態看板」
      if (currentStage === 36 && !castleEnding.active) {
        ctx.save();
        // 1. 魔王房暗黑要塞高台裝飾
        for (const pl of platforms) {
          if (!pl.fortress94) continue;
          const sx = pl.x - camX;
          if (sx + pl.w < -80 || sx > VIEW_W + 80) continue;
          ctx.fillStyle = (w9_4FreezeTimer > 0) ? '#38bdf8' : '#334155';
          ctx.strokeStyle = (w9_4FreezeTimer > 0) ? '#e0f2fe' : '#94a3b8';
          ctx.lineWidth = 2.5;
          ctx.fillRect(sx, pl.y, pl.w, pl.h);
          ctx.strokeRect(sx, pl.y, pl.w, pl.h);
        }

        if (bossArenaLocked) {
          const ax1 = 7500 - camX;
          const aw = 820;

          // 2. 漲潮熔岩海 或 極凍平坦冰橋！
          if (w9_4FreezeTimer > 0) {
            // ❄️ 結冰平坦冰橋（覆蓋在熔岩池上發著晶瑩淡藍冰光）
            const iceGrad = ctx.createLinearGradient(0, GROUND_Y - 6, 0, VIEW_H);
            iceGrad.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
            iceGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.78)');
            iceGrad.addColorStop(1, 'rgba(14, 116, 144, 0.85)');
            ctx.fillStyle = iceGrad;
            ctx.fillRect(ax1, GROUND_Y - 4, aw, VIEW_H - (GROUND_Y - 4));
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(ax1, GROUND_Y - 4); ctx.lineTo(ax1 + aw, GROUND_Y - 4); ctx.stroke();
          } else if (w9_4LavaY < GROUND_Y + 38) {
            // 🌋 漲潮翻湧熔岩海！
            const lavGrad = ctx.createLinearGradient(0, w9_4LavaY, 0, VIEW_H);
            lavGrad.addColorStop(0, 'rgba(251, 146, 60, 0.90)');
            lavGrad.addColorStop(0.28, 'rgba(239, 68, 68, 0.88)');
            lavGrad.addColorStop(1, 'rgba(153, 27, 27, 0.94)');
            ctx.fillStyle = lavGrad;
            ctx.fillRect(ax1, w9_4LavaY, aw, VIEW_H - w9_4LavaY);
            // 熔岩波浪頂邊
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 4;
            ctx.beginPath();
            for (let lx = 0; lx <= aw; lx += 28) {
              const wy = w9_4LavaY + Math.sin(nowSec * 9 + lx * 0.05) * 5;
              if (lx === 0) ctx.moveTo(ax1 + lx, wy);
              else ctx.lineTo(ax1 + lx, wy);
            }
            ctx.stroke();
          }

          // 3. 🧊 主任被冰封在半透明大冰塊中！
          if (w9_4FreezeTimer > 0 && bossRef && !bossRef.dead && !bossRef.dying) {
            const bx = bossRef.x - camX;
            const bw = bossRef.w + 26;
            const bh = bossRef.h + 24;
            ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.roundRect(bx - bw * 0.5, bossRef.y - bh + 8, bw, bh, 14);
            ctx.fill(); ctx.stroke();
            // 冰塊斜向高光紋
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.32, bossRef.y - bh + 28);
            ctx.lineTo(bx + bw * 0.12, bossRef.y - bh + 88);
            ctx.stroke();
          }

          // 4. ❄️ 高空「極凍洩洪閘門」
          if (w9_4GateActive && w9_4FreezeTimer <= 0 && bossRef && !bossRef.dead && !bossRef.dying) {
            const gx = w9_4GateX - camX;
            const gy = w9_4GateY;
            const pulse = 26 + Math.sin(nowSec * 12) * 5;
            ctx.save();
            ctx.fillStyle = '#0ea5e9';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.roundRect(gx - 28, gy - 32, 56, 64, 12);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 26px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('❄️', gx, gy + 10);
            ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.strokeText('❄️ 撞開極凍洩洪閘門！', gx, gy - pulse - 14);
            ctx.fillStyle = '#bae6fd';
            ctx.fillText('❄️ 撞開極凍洩洪閘門！', gx, gy - pulse - 14);
            ctx.restore();
          }

          // 5. 急凍洩洪全場冷氣閃光特效
          if (w9_4CryoFxTimer > 0) {
            const alpha = Math.min(1, w9_4CryoFxTimer / 0.9);
            ctx.fillStyle = `rgba(186, 230, 253, ${alpha * 0.38})`;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }

          // 6. 頂部中央狀態看板
          if (bossRef && !bossRef.dead && !bossRef.dying) {
            const stTxt = (w9_4FreezeTimer > 0)
              ? `❄️💥 極凍洩洪成功！熔岩已結冰、主任冰封原地 (${w9_4FreezeTimer.toFixed(1)}s)，快全力開大爆打！`
              : (w9_4TideState === 'rising'
                ? '🌋 熔岩漲潮中！跳上高台躲避並撞開【❄️ 極凍洩洪閘門】冰封全場！'
                : '🌋 主任開啟熔岩炎魔護盾！躲避雙重彈幕，準備迎接熔岩漲潮！');
            ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
            const bw = Math.max(400, ctx.measureText(stTxt).width + 36);
            const rx = VIEW_W * 0.5 - bw * 0.5;
            const ry = 114;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
            ctx.strokeStyle = (w9_4FreezeTimer > 0) ? '#38bdf8' : (w9_4TideState === 'rising' ? '#fb7185' : '#f97316');
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.roundRect(rx, ry, bw, 38, 999);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = (w9_4FreezeTimer > 0) ? '#bae6fd' : (w9_4TideState === 'rising' ? '#fecdd3' : '#fed7aa');
            ctx.textAlign = 'center';
            ctx.fillText(stTxt, VIEW_W * 0.5, ry + 24);
          }
        }
        ctx.restore();
      }

      // 第 35 關（9-3）：繪製「🏰 藍天灰磚城樓與柱體 ＋ 🟢 飛天彈簧提示 ＋ ⚡ 破城重錘光球 ＋ 🏀 流星灌籃光柱 ＋ 狀態看板」
      if (currentStage === 35 && !castleEnding.active) {
        ctx.save();
        // 1. 藍天灰磚城樓支撐石柱與吊橋視覺美化
        for (const pl of platforms) {
          const sx = pl.x - camX;
          if (sx + pl.w < -80 || sx > VIEW_W + 80) continue;
          if (pl.tower93) {
            // 灰磚城樓支撐塔身一路延伸至地面
            ctx.fillStyle = '#475569';
            ctx.fillRect(sx + 10, pl.y + pl.h, pl.w - 20, GROUND_Y - (pl.y + pl.h));
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            for (let ry = pl.y + pl.h + 24; ry < GROUND_Y; ry += 24) {
              ctx.beginPath(); ctx.moveTo(sx + 10, ry); ctx.lineTo(sx + pl.w - 10, ry); ctx.stroke();
            }
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 3;
            ctx.fillRect(sx, pl.y, pl.w, pl.h);
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          } else if (pl.castleBridge93) {
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.5;
            ctx.fillRect(sx, pl.y, pl.w, pl.h);
            ctx.strokeRect(sx, pl.y, pl.w, pl.h);
          }
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          // 2. 地面 2 顆超級綠彈簧發光提示
          if (bossRef.w93TowerShield && w9_3BreakTimer <= 0) {
            for (const sp of springs) {
              if (!sp.superSpring93) continue;
              const spx = sp.x + sp.w * 0.5 - camX;
              const spy = sp.y - sp.h;
              ctx.save();
              ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 3;
              ctx.strokeText('🟢 踩我飛天！', spx, spy - 14 + Math.sin(nowSec * 8) * 4);
              ctx.fillStyle = '#86efac';
              ctx.fillText('🟢 踩我飛天！', spx, spy - 14 + Math.sin(nowSec * 8) * 4);
              ctx.restore();
            }
          }

          // 3. 高空「⚡ 破城重錘光球」
          if (w9_3OrbActive && w9_3BreakTimer <= 0) {
            const ox = w9_3OrbX - camX;
            const oy = w9_3OrbY;
            const pr = 26 + Math.sin(nowSec * 12) * 5;
            ctx.save();
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(ox, oy, pr, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#0f172a';
            ctx.fillText('⚡', ox, oy + 6);
            ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.strokeText('🏀 撞破我空中灌籃破城！', ox, oy - pr - 10);
            ctx.fillStyle = '#fef08a';
            ctx.fillText('🏀 撞破我空中灌籃破城！', ox, oy - pr - 10);
            ctx.restore();
          }

          // 4. 🏀 金色流星垂直灌籃光柱特效
          if (w9_3DunkFxTimer > 0) {
            const dx = w9_3DunkX - camX;
            const alpha = Math.min(1, w9_3DunkFxTimer / 0.85);
            ctx.fillStyle = `rgba(250, 204, 21, ${alpha * 0.72})`;
            ctx.fillRect(dx - 34, 0, 68, GROUND_Y);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.88})`;
            ctx.fillRect(dx - 14, 0, 28, GROUND_Y);
          }

          // 5. 頂部中央狀態看板
          const stTxt = (w9_3BreakTimer > 0)
            ? `🏀💥 空中灌籃破城成功！主任震落地面暈眩 (${w9_3BreakTimer.toFixed(1)}s)，快全力爆打！`
            : '🏰 主任駐守藍天城樓！踩地面【🟢 超級綠彈簧】飛上高空撞破【⚡ 破城光球】灌籃破盾！';
          ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
          const bw = Math.max(400, ctx.measureText(stTxt).width + 36);
          const rx = VIEW_W * 0.5 - bw * 0.5;
          const ry = 114;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
          ctx.strokeStyle = (w9_3BreakTimer > 0) ? '#4ade80' : '#facc15';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.roundRect(rx, ry, bw, 38, 999);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = (w9_3BreakTimer > 0) ? '#86efac' : '#fef08a';
          ctx.textAlign = 'center';
          ctx.fillText(stTxt, VIEW_W * 0.5, ry + 24);
        }
        ctx.restore();
      }

      // 第 34 關（9-2）：繪製「🪸 粉紅珊瑚長橋＆巨型粉紅樹幹 ＋ 🪞 水晶反光板 ＋ 🔴/💎 巡堂折射雷射 ＋ 狀態看板」
      if (currentStage === 34 && !castleEnding.active) {
        ctx.save();
        // 1. 巨型粉紅樹台（綠樹幹＋粉紅樹冠）與粉紅珊瑚長橋視覺美化
        for (const pl of platforms) {
          const sx = pl.x - camX;
          if (sx + pl.w < -80 || sx > VIEW_W + 80) continue;
          if (pl.pinkTree92) {
            // 綠色粗樹幹一路延伸至深淵底部
            ctx.fillStyle = '#15803d';
            ctx.fillRect(sx + pl.w * 0.34, pl.y + pl.h, pl.w * 0.32, VIEW_H - (pl.y + pl.h));
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(sx + pl.w * 0.39, pl.y + pl.h, pl.w * 0.08, VIEW_H - (pl.y + pl.h));
            // 粉紅蘑菇樹冠蓋層
            ctx.fillStyle = '#f472b6';
            ctx.strokeStyle = '#9d174d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(sx - 4, pl.y - 2, pl.w + 8, pl.h + 4, 14);
            ctx.fill(); ctx.stroke();
          } else if (pl.coral92) {
            ctx.fillStyle = 'rgba(244, 114, 182, 0.82)';
            ctx.strokeStyle = '#fbcfe8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(sx, pl.y, pl.w, pl.h, 8);
            ctx.fill(); ctx.stroke();
          }
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          const beamY = (w9_2LaserLane === 0) ? 215 : 385;
          const bossLx = bossRef.x - 42 - camX;
          const mirX = w9_2MirrorX - camX;

          // 2. 蓄力警告紅線 ＋ 🪞 水晶反光板
          if (w9_2Phase === 'charge' && w9_2BreakTimer <= 0) {
            ctx.strokeStyle = w9_2MirrorActive ? 'rgba(56, 189, 248, 0.72)' : `rgba(239, 68, 68, ${0.45 + Math.sin(nowSec * 22) * 0.35})`;
            ctx.lineWidth = w9_2MirrorActive ? 5 : 4;
            ctx.setLineDash([14, 10]);
            ctx.beginPath();
            ctx.moveTo(bossLx, beamY);
            ctx.lineTo(w9_2MirrorActive ? mirX : 0, beamY);
            ctx.stroke();
            ctx.setLineDash([]);

            // 繪製 🪞 水晶反光板（未啟動為金粉待命，啟動後為亮青藍鑽石鏡面！）
            ctx.save();
            ctx.shadowColor = w9_2MirrorActive ? '#38bdf8' : '#fde047';
            ctx.shadowBlur = w9_2MirrorActive ? 26 : 16;
            ctx.fillStyle = w9_2MirrorActive ? '#38bdf8' : '#f472b6';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.roundRect(mirX - 14, beamY - 42, 28, 84, 10);
            ctx.fill(); ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            const mTxt = w9_2MirrorActive ? '🪞✨ 反光板已就緒！' : '🪞 撞擊啟動水晶反光板！';
            ctx.strokeText(mTxt, mirX, beamY - 52);
            ctx.fillStyle = w9_2MirrorActive ? '#7dd3fc' : '#fef08a';
            ctx.fillText(mTxt, mirX, beamY - 52);
            ctx.restore();
          }

          // 3. 🔴 巡堂高能大雷射（貫穿全場）
          if (w9_2Phase === 'fire') {
            ctx.save();
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 24;
            ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.fillRect(0, beamY - 26, bossLx, 52);
            ctx.fillStyle = '#fef2f2';
            ctx.fillRect(0, beamY - 10, bossLx, 20);
            ctx.restore();
          }

          // 4. 💎 180° 折射青藍極光反擊雷射特效
          if (w9_2ReflectFxTimer > 0) {
            const alpha = Math.min(1, w9_2ReflectFxTimer / 0.85);
            ctx.save();
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 28;
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.88})`;
            ctx.fillRect(mirX, beamY - 28, Math.max(40, bossLx - mirX + 40), 56);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
            ctx.fillRect(mirX, beamY - 11, Math.max(40, bossLx - mirX + 40), 22);
            ctx.restore();
          }

          // 5. 頂部中央狀態看板
          const stTxt = (w9_2BreakTimer > 0)
            ? `💥 雷射 180° 折射破盾！主任暈眩 (${w9_2BreakTimer.toFixed(1)}s)，快全力爆打！`
            : (w9_2Phase === 'charge'
              ? (w9_2MirrorActive ? '🪞✨ 水晶反光板已啟動！即將把主任的大雷射 180° 反射回去！' : '🔴 巡堂雷射蓄力中！快去撞擊【🪞 水晶反光板】或躲開紅線航道！')
              : '🪞 水晶折射護盾啟動！利用珊瑚長橋閃避，等主任蓄力雷射時啟動反光板！');
          ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
          const bw = Math.max(400, ctx.measureText(stTxt).width + 36);
          const rx = VIEW_W * 0.5 - bw * 0.5;
          const ry = 114;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
          ctx.strokeStyle = (w9_2BreakTimer > 0) ? '#4ade80' : (w9_2MirrorActive ? '#38bdf8' : '#f472b6');
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.roundRect(rx, ry, bw, 38, 999);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = (w9_2BreakTimer > 0) ? '#86efac' : (w9_2MirrorActive ? '#7dd3fc' : '#fbcfe8');
          ctx.textAlign = 'center';
          ctx.fillText(stTxt, VIEW_W * 0.5, ry + 24);
        }
        ctx.restore();
      }

      // 第 33 關（9-1）：繪製「💦 黃金水壓閥門 ＋ 超高壓反向水柱 ＋ 水流方向箭頭 ＋ 狀態看板」
      if (currentStage === 33 && !castleEnding.active) {
        ctx.save();
        // 起點入水水管提示
        if (!inUnderwaterSection) {
          const dp = pipes.find((p) => p.w91DivePipe);
          if (dp) {
            const dx = dp.x + dp.w * 0.5 - camX;
            if (dx > -60 && dx < VIEW_W + 60) {
              ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 3;
              ctx.strokeText('⬇️ 按 ↓ 潛入 9-1 奇幻深海！', dx, GROUND_Y - dp.h - 18 + Math.sin(nowSec * 6) * 5);
              ctx.fillStyle = '#7dd3fc';
              ctx.fillText('⬇️ 按 ↓ 潛入 9-1 奇幻深海！', dx, GROUND_Y - dp.h - 18 + Math.sin(nowSec * 6) * 5);
            }
          }
        }

        // 🌀 繪製 9-1 魔王房每秒切換的上升／下沉水流視覺箭頭線
        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying && w9_1CurrentDir !== 0 && w9_1BreakTimer <= 0) {
          const isUp = w9_1CurrentDir < 0;
          ctx.strokeStyle = isUp ? 'rgba(125, 211, 252, 0.42)' : 'rgba(56, 189, 248, 0.42)';
          ctx.lineWidth = 3;
          for (let i = 0; i < 6; i++) {
            const lx = 110 + i * 195;
            const offset = ((nowSec * 220 * (isUp ? -1 : 1) + i * 90) % GROUND_Y + GROUND_Y) % GROUND_Y;
            ctx.beginPath();
            ctx.moveTo(lx, offset);
            ctx.lineTo(lx, offset + (isUp ? 34 : -34));
            ctx.stroke();
          }
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          // 1. 高壓反向水柱特效
          if (w9_1JetFx && w9_1JetFx.timer > 0) {
            const jx = w9_1JetFx.x - camX;
            const alpha = Math.min(1, w9_1JetFx.timer / 0.75);
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.72})`;
            ctx.fillRect(jx - 32, 0, 64, GROUND_Y);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.85})`;
            ctx.fillRect(jx - 14, 0, 28, GROUND_Y);
          }

          // 2. 主任正對面水管的「🌟 黃金水壓閥門」
          if (bossRef.w91PipeShield && w9_1BreakTimer <= 0) {
            const oppPipe = (w9_1BossOnTop ? w9_1BotPipes : w9_1TopPipes)[w9_1BossPipeIdx];
            if (oppPipe) {
              const vx = oppPipe.x + oppPipe.w * 0.5 - camX;
              const vy = w9_1BossOnTop ? (GROUND_Y - oppPipe.h - 22) : (oppPipe.h + 22);
              const pulseR = 26 + Math.sin(nowSec * 12) * 5;
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = 22;
              ctx.fillStyle = '#facc15';
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(vx, vy, pulseR * 0.65, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 3;
              const lblY = w9_1BossOnTop ? (vy - 26) : (vy + 34);
              ctx.strokeText('🌟 撞擊黃金水壓閥門！', vx, lblY);
              ctx.fillStyle = '#fef08a';
              ctx.fillText('🌟 撞擊黃金水壓閥門！', vx, lblY);
            }
          }

          // 3. 頂部中央狀態看板
          const flowTag = w9_1CurrentDir < 0 ? '🌀 上升水流' : (w9_1CurrentDir > 0 ? '🌀 下沉暗流' : '🌊 平靜水域');
          const stTxt = (bossRef.w91PipeShield && w9_1BreakTimer <= 0)
            ? `${flowTag}｜主任躲在水管中！游去撞擊正對面【🌟 黃金水壓閥門】沖飛破盾！`
            : `💥 水柱沖飛成功！主任暈眩漂浮 (${Math.max(0, w9_1BreakTimer).toFixed(1)}s)，快全力爆打！`;
          ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
          const bw = Math.max(400, ctx.measureText(stTxt).width + 36);
          const rx = VIEW_W * 0.5 - bw * 0.5;
          const ry = 114;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
          ctx.strokeStyle = (w9_1BreakTimer > 0) ? '#4ade80' : '#38bdf8';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.roundRect(rx, ry, bw, 38, 999);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = (w9_1BreakTimer > 0) ? '#86efac' : '#7dd3fc';
          ctx.textAlign = 'center';
          ctx.fillText(stTxt, VIEW_W * 0.5, ry + 24);
        }
        ctx.restore();
      }

      // 第 32 關（8-4）：迷宮正確水管微光提示（若觸發過無限迴廊則顯示清晰箭頭與隱藏磚位置！）
      if (currentStage === 32 && !bossArenaLocked && !castleEnding.active) {
        ctx.save();
        for (const p of pipes) {
          if (!p.w84WarpToX) continue;
          const sx = p.x + p.w * 0.5 - camX;
          if (sx < -80 || sx > VIEW_W + 80) continue;
          const pipeTop = (p.baseY !== undefined ? p.baseY : GROUND_Y) - p.h;
          const bob = Math.sin(nowSec * 6) * 5;
          if (w8_4MazeLoops > 0 || p.w84Section === 4) {
            ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            const hintTxt = p.w84Section === 4 ? '➡️ 游進出口水管！' : '⬇️ 按 ↓ 進正確水管！';
            ctx.strokeText(hintTxt, sx, pipeTop - 16 + bob);
            ctx.fillStyle = '#fde047';
            ctx.fillText(hintTxt, sx, pipeTop - 16 + bob);
          } else {
            ctx.fillStyle = `rgba(253, 224, 71, ${0.35 + Math.sin(nowSec * 5) * 0.25})`;
            ctx.beginPath();
            ctx.arc(sx, pipeTop - 12 + bob, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (w8_4MazeLoops > 0) {
          for (const b of blocks) {
            if (b.w84StepHint && !b.revealed) {
              const bx = b.x + b.w * 0.5 - camX;
              if (bx > -60 && bx < VIEW_W + 60) {
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.strokeRect(b.x - camX, b.y, b.w, b.h);
                ctx.setLineDash([]);
                ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#fef08a';
                ctx.fillText('⬆️ 頂隱藏磚！', bx, b.y + b.h + 16);
              }
            }
          }
        }
        ctx.restore();
      }

      // 第 32 關（8-4）：繪製「🌊 深海淹水濾鏡 ＋ 🌟 星光封印水晶發光提示 ＋ 🧹 萁聯手救援彗星雨 ＋ 狀態看板」
      if (currentStage === 32 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        if (w8_4FloodMode) {
          ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
          ctx.lineWidth = 6;
          ctx.strokeRect(3, 3, VIEW_W - 6, VIEW_H - 6);
        }

        for (const c of w8_4Crystals) {
          const isAct = (c.crystalIdx === w8_4ActiveCrystalIdx);
          if (!isAct) continue;
          const cx = c.x + c.w * 0.5 - camX;
          const cy = c.y + c.h * 0.5;
          ctx.save();
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 22;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 32 + Math.sin(nowSec * 12) * 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.strokeText(`🌟 頂我解封！(${c.elemName})`, cx, c.y - 12);
          ctx.fillStyle = '#fef08a';
          ctx.fillText(`🌟 頂我解封！(${c.elemName})`, cx, c.y - 12);
          ctx.restore();
        }

        if (w8_4AssistFxTimer > 0) {
          const ax = w8_4AssistX - camX;
          const ay = 175 + Math.sin(nowSec * 10) * 14;
          ctx.save();
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 24;
          ctx.font = '900 32px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🧹🌟✨', ax, ay);
          ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('萁：彗星旋風大掃除・星光支援！', ax, ay - 26);
          ctx.restore();
        }

        const modeTxt = w8_4FloodMode
          ? `🌊 深海淹水模式 (${w8_4FloodTimer.toFixed(1)}s)！主任護盾短路，快猛攻＋頂星光水晶！`
          : `🔥 烈焰元素模式 (${w8_4FloodTimer.toFixed(1)}s)！剩 ${w8_4AxeLocks} 道鎖鏈，頂發光水晶召喚「萁」破盾！`;
        ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
        const bw = Math.max(400, ctx.measureText(modeTxt).width + 36);
        const rx = VIEW_W * 0.5 - bw * 0.5;
        const ry = 114;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.strokeStyle = w8_4FloodMode ? '#38bdf8' : '#facc15';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(rx, ry, bw, 38, 999);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = w8_4FloodMode ? '#7dd3fc' : '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(modeTxt, VIEW_W * 0.5, ry + 24);
        ctx.restore();
      }

      // 第 31 關（8-3）：繪製「🛡️ 鋼鐵西裝護盾 ＋ 🌟 黃金大鐵鎚 ＋ 雙破防狀態看板」
      if (currentStage === 31 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        // 1. 鋼鐵西裝護盾光環＋腳下可頂磚提示箭頭
        if (bossRef.w83SteelSuit && w8_3BreakTimer <= 0) {
          const bx = bossRef.x - camX;
          const by = bossRef.y - bossRef.h * 0.5;
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.85)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(bx, by, bossRef.w * 0.58 + Math.sin(nowSec * 12) * 4, 0, Math.PI * 2);
          ctx.stroke();
          // 紅磚下方閃爍「⬆️ 頂這裡震落！」提示
          const blink = 0.55 + Math.sin(nowSec * 14) * 0.45;
          ctx.globalAlpha = blink;
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3.5;
          ctx.strokeText('⬆️ 鑽到腳下頂紅磚震落！', bx, bossRef.y + 62);
          ctx.fillStyle = '#fde047';
          ctx.fillText('⬆️ 鑽到腳下頂紅磚震落！', bx, bossRef.y + 62);
          ctx.globalAlpha = 1;
        }

        // 2. 繪製飛行與全壘打中的「🌟 黃金大鐵鎚」
        for (const gh of w8_3GoldHammers) {
          const gx = gh.x - camX;
          const gy = gh.y;
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(gh.rot);
          ctx.shadowColor = gh.reflected ? '#fb923c' : '#fde047';
          ctx.shadowBlur = gh.reflected ? 24 : 14;
          // 金色鎚柄
          ctx.fillStyle = '#92400e';
          ctx.fillRect(-4, -4, 8, 24);
          // 黃金鎚頭
          ctx.fillStyle = gh.reflected ? '#fb923c' : '#facc15';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-18, -16, 36, 18, 5);
          ctx.fill(); ctx.stroke();
          ctx.restore();
          if (!gh.reflected) {
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.strokeText('⚾ 按攻全壘打！', gx, gy - 26);
            ctx.fillStyle = '#fef08a';
            ctx.fillText('⚾ 按攻全壘打！', gx, gy - 26);
          }
        }

        // 3. 頂部中央雙破防戰術提示看板
        const stTxt = (bossRef.w83SteelSuit && w8_3BreakTimer <= 0)
          ? '🛡️ 鋼鐵護盾啟動！⚾ 揮擊【黃金鐵鎚】全壘打 或 🧱 鑽腳下【頂紅磚震落】破防！'
          : `💥 護盾碎裂！俊志主任暈眩倒地 (${Math.max(0, w8_3BreakTimer).toFixed(1)}s)，快全力爆打！`;
        ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
        const bw = Math.max(380, ctx.measureText(stTxt).width + 36);
        const rx = VIEW_W * 0.5 - bw * 0.5;
        const ry = 114;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.strokeStyle = (w8_3BreakTimer > 0) ? '#4ade80' : '#facc15';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(rx, ry, bw, 38, 999);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = (w8_3BreakTimer > 0) ? '#86efac' : '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(stTxt, VIEW_W * 0.5, ry + 24);
        ctx.restore();
      }

      // 第 30 關（8-2）：繪製「☁️ 高空教官雲 ＋ 🏐 黃金排球 ＋ 雲端殺球狀態看板」
      if (currentStage === 30 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        // 1. 高空教官雲（跟隨空中俊志主任腳下）
        if (w8_2CloudMode) {
          const cx = bossRef.x - camX;
          const cy = bossRef.y + 8;
          ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx - 46, cy, 26, 0, Math.PI * 2);
          ctx.arc(cx, cy - 10, 34, 0, Math.PI * 2);
          ctx.arc(cx + 46, cy, 26, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }

        // 2. 場上彈跳與殺球中的 🏐 黃金排球
        for (const b of w8_2Balls) {
          const bx = b.x - camX;
          const by = b.y;
          ctx.save();
          ctx.shadowColor = b.spiked ? '#fb923c' : '#fde047';
          ctx.shadowBlur = b.spiked ? 22 : 12;
          const grad = ctx.createRadialGradient(bx - 6, by - 6, 4, bx, by, b.r);
          grad.addColorStop(0, '#fef9c3');
          grad.addColorStop(0.6, b.spiked ? '#fb923c' : '#facc15');
          grad.addColorStop(1, '#ca8a04');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🏐', bx, by + 6);
          if (!b.spiked) {
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.strokeText('跳起殺球！', bx, by - b.r - 8);
            ctx.fillText('跳起殺球！', bx, by - b.r - 8);
          }
          ctx.restore();
        }

        // 3. 頂部中央狀態看板
        const stTxt = w8_2CloudMode
          ? '☁️ 主任高空空投中！踩左右大彈簧把 🏐 黃金排球殺回天空！'
          : `💥 教官雲已擊破！主任暈眩倒地 (${Math.max(0, w8_2GroundTimer).toFixed(1)}s)，快全力爆打！`;
        ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
        const bw = Math.max(360, ctx.measureText(stTxt).width + 36);
        const rx = VIEW_W * 0.5 - bw * 0.5;
        const ry = 114;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = w8_2CloudMode ? '#facc15' : '#4ade80';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(rx, ry, bw, 38, 999);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = w8_2CloudMode ? '#fef08a' : '#86efac';
        ctx.textAlign = 'center';
        ctx.fillText(stTxt, VIEW_W * 0.5, ry + 24);
        ctx.restore();
      }

      // 第 29 關（8-1）：繪製「🚦 體能測驗・主任口哨紅綠燈號誌面板 ＋ 紅燈全場掃描框」
      if (currentStage === 29 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        // 紅燈全場警戒紅框
        if (w8_1LightState === 'red') {
          const pulse = 0.45 + Math.sin(nowSec * 18) * 0.25;
          ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
          ctx.lineWidth = 14;
          ctx.strokeRect(7, 7, VIEW_W - 14, VIEW_H - 14);
          if (w8_1RedScanFlash > 0) {
            ctx.fillStyle = `rgba(239, 68, 68, ${w8_1RedScanFlash * 0.28})`;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
        }

        // 頂部中央口哨紅綠燈號誌面板
        const boxW = 340, boxH = 54;
        const bx = VIEW_W * 0.5 - boxW * 0.5;
        const by = 114;
        const borderCol = w8_1LightState === 'red' ? '#ef4444' : (w8_1LightState === 'yellow' ? '#facc15' : '#4ade80');
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 14);
        ctx.fill(); ctx.stroke();

        // 三顆號誌燈（紅／黃／綠）
        const lights = [
          { k: 'red',    x: bx + 26, col: '#ef4444' },
          { k: 'yellow', x: bx + 54, col: '#facc15' },
          { k: 'green',  x: bx + 82, col: '#4ade80' }
        ];
        for (const lt of lights) {
          const on = (w8_1LightState === lt.k);
          ctx.beginPath();
          ctx.arc(lt.x, by + boxH * 0.5, 10, 0, Math.PI * 2);
          ctx.fillStyle = on ? lt.col : '#334155';
          if (on) { ctx.shadowColor = lt.col; ctx.shadowBlur = 14; }
          else { ctx.shadowBlur = 0; }
          ctx.fill();
        }
        ctx.shadowBlur = 0;

        // 號誌文字與倒數秒數
        const statusTxt = w8_1LightState === 'red'
          ? `🔴 紅燈立正！別動 (${w8_1LightTimer.toFixed(1)}s)`
          : (w8_1LightState === 'yellow'
            ? `🟡 嗶！準備停住 (${w8_1LightTimer.toFixed(1)}s)`
            : `🟢 綠燈衝刺！快攻擊 (${w8_1LightTimer.toFixed(1)}s)`);
        ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = borderCol;
        ctx.textAlign = 'left';
        ctx.fillText(statusTxt, bx + 104, by + 33);
        ctx.restore();
      }

      // 第 28 關（7-4）：繪製「🧭 迷宮羅盤看板 ＋ 🌋 熔岩預告火柱 ＋ 迷宮箭頭提示」！
      if (currentStage === 28) {
        if (!bossArenaLocked && !castleEnding.active) {
          // 柔和迷宮引導小符文（幫助小朋友理解經典 下→中→上 路線）
          ctx.save();
          ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.lineWidth = 3.5;
          const hints = [
            [1620, 520, '🧭 迷宮1：先走下層 ➡'],
            [2080, 396, '⬆ 跳上中層'],
            [2480, 248, '⬆ 衝上上層出口 ➡'],
            [4420, 520, '🧭 迷宮2：先走下層 ➡'],
            [4900, 396, '⬆ 跳上中層'],
            [5420, 248, '⬆ 衝上上層出口 ➡']
          ];
          for (const [hx, hy, htxt] of hints) {
            const hsx = hx - camX;
            if (hsx > -180 && hsx < VIEW_W + 180) {
              ctx.strokeText(htxt, hsx, hy);
              ctx.fillText(htxt, hsx, hy);
            }
          }
          ctx.restore();
        }

        if (bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
          ctx.save();
          if (w7_4CompassFxTimer > 0) {
            ctx.fillStyle = `rgba(192, 132, 252, ${Math.min(0.28, w7_4CompassFxTimer * 0.16)})`;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          // 繪製熔岩預告警示光柱與噴發火柱
          for (const g of w7_4Geysers) {
            const gsx = g.x - camX;
            if (g.warn > 0) {
              const blink = 0.4 + Math.sin(nowSec * 24) * 0.3;
              ctx.fillStyle = `rgba(249, 115, 22, ${blink * 0.35})`;
              ctx.fillRect(gsx - g.w * 0.5, GROUND_Y - 220, g.w, 220);
              ctx.strokeStyle = `rgba(253, 224, 71, ${blink})`;
              ctx.lineWidth = 3;
              ctx.setLineDash([8, 6]);
              ctx.strokeRect(gsx - g.w * 0.5, GROUND_Y - 220, g.w, 220);
              ctx.setLineDash([]);
              ctx.fillStyle = '#fde047';
              ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('⚠️ 熔岩噴發！', gsx, GROUND_Y - 18);
            } else {
              const gGrad = ctx.createLinearGradient(gsx - g.w * 0.5, 0, gsx + g.w * 0.5, 0);
              gGrad.addColorStop(0, 'rgba(220, 38, 38, 0.85)');
              gGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.96)');
              gGrad.addColorStop(1, 'rgba(220, 38, 38, 0.85)');
              ctx.fillStyle = gGrad;
              ctx.fillRect(gsx - g.w * 0.48, GROUND_Y - 215, g.w * 0.96, 225);
            }
          }

          // 頂部羅盤順序大看板
          const boardX = 7930 - camX;
          const boardY = 124;
          const isBreak = w7_4BreakTimer > 0;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = isBreak ? '#4ade80' : '#c084fc';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(boardX - 220, boardY - 26, 440, 52, 16);
          ctx.fill(); ctx.stroke();
          ctx.textAlign = 'center';
          ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = isBreak ? '#86efac' : '#e9d5ff';
          const stepNames = ['1️⃣ 下層藍', '2️⃣ 中層綠', '3️⃣ 上層金'];
          const txt = w7_4AxeLocks <= 0
            ? `🔓 羅盤鎖全破！快衝右側斬斷金色斧頭！${isBreak ? ` (${w7_4BreakTimer.toFixed(1)}s)` : ''}`
            : (isBreak
              ? `🧭 破盾輸出中 ${w7_4BreakTimer.toFixed(1)}s！剩 ${w7_4AxeLocks} 鎖（下一座：${stepNames[w7_4CompassStep % 3]}）`
              : `🧭 依序頂羅盤磚解鎖斧頭：目前目標【${stepNames[w7_4CompassStep % 3]}】(${w7_4AxeLocks}/3)`);
          ctx.fillText(txt, boardX, boardY + 6);
          ctx.restore();
        }
      }

      // 第 27 關（7-3）：繪製「🎣 黃金漁網・飛魚扣殺」競技場看板與光束漁網特效！
      if (currentStage === 27 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        const boardX = 7930 - camX;
        const boardY = 124;
        const isBreak = w7_3BreakTimer > 0;
        if (w7_3NetFxTimer > 0) {
          const alpha = Math.min(0.45, w7_3NetFxTimer * 0.28);
          ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
          ctx.lineWidth = 2.5;
          for (let gx = 0; gx <= VIEW_W; gx += 48) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx + 160, VIEW_H); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx - 160, VIEW_H); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = isBreak ? '#4ade80' : '#facc15';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(boardX - 210, boardY - 26, 420, 52, 16);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '900 17.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isBreak ? '#86efac' : '#fde047';
        const txt = isBreak
          ? `🎣 海風護盾破防 ${w7_3BreakTimer.toFixed(1)}s！全力輸出俊志主任！`
          : '🏐 踩「🌟 黃金飛魚」直接扣殺，或頂發光漁網磚反擊！';
        ctx.fillText(txt, boardX, boardY + 6);
        ctx.restore();
      }

      // 第 26 關（7-2）：繪製「🌊 潮汐水壓計 ＋ 聲納共振」競技場大看板與水波洋流線！
      if (currentStage === 26 && !inUnderwaterSection && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        const boardX = 7930 - camX;
        const boardY = 126;
        const isBreak = w7_2BreakTimer > 0;
        if (w7_2SonarFxTimer > 0) {
          ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.28, w7_2SonarFxTimer * 0.18)})`;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }
        if (!isBreak) {
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
          ctx.lineWidth = 3;
          const shift = ((nowSec * 140 * w7_2TideDir) % 160 + 160) % 160;
          for (let wy = 240; wy <= 520; wy += 95) {
            for (let wx = -80; wx < VIEW_W + 120; wx += 160) {
              const px = wx + shift;
              ctx.beginPath();
              ctx.moveTo(px, wy);
              ctx.lineTo(px + 44, wy);
              ctx.stroke();
            }
          }
        }
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = isBreak ? '#fde047' : '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(boardX - 195, boardY - 28, 390, 56, 16);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isBreak ? '#fde047' : '#7dd3fc';
        const txt = isBreak
          ? `🫧 聲納破盾 ${w7_2BreakTimer.toFixed(1)}s！狂轟俊志主任＋踩泡回血！`
          : (w7_2TideDir < 0
            ? `🌊 退潮洋流 ⬅️ (${w7_2TideTimer.toFixed(1)}s)｜踩藍泡頂聲納磚！`
            : `🌊 漲潮洋流 ➡️ (${w7_2TideTimer.toFixed(1)}s)｜踩藍泡頂聲納磚！`);
        ctx.fillText(txt, boardX, boardY + 6);
        ctx.restore();
      }

      // 第 25 關（7-1）：繪製司令台「🚦 紅綠燈口令大看板」與下課鐘反擊光效！
      if (currentStage === 25 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        const boardX = 7930 - camX;
        const boardY = 128;
        const isBreak = w7_1BreakTimer > 0;
        const isRedLive = (!isBreak && w7_1LightState === 'red' && w7_1LightWarn <= 0);
        const isRedWarn = (!isBreak && w7_1LightState === 'red' && w7_1LightWarn > 0);

        if (isRedLive) {
          ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + Math.sin(nowSec * 14) * 0.06})`;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        } else if (w7_1BellFxTimer > 0) {
          ctx.fillStyle = `rgba(74, 222, 128, ${Math.min(0.28, w7_1BellFxTimer * 0.16)})`;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = isBreak ? '#4ade80' : (w7_1LightState === 'red' ? '#ef4444' : (w7_1LightState === 'yellow' ? '#facc15' : '#22c55e'));
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(boardX - 180, boardY - 34, 360, 68, 18);
        ctx.fill();
        ctx.stroke();

        const lights = [
          { dx: -138, col: '#22c55e', on: isBreak || w7_1LightState === 'green' },
          { dx: -102, col: '#facc15', on: !isBreak && w7_1LightState === 'yellow' },
          { dx: -66,  col: '#ef4444', on: !isBreak && w7_1LightState === 'red' }
        ];
        lights.forEach((lt) => {
          ctx.beginPath();
          ctx.arc(boardX + lt.dx, boardY, 13, 0, Math.PI * 2);
          ctx.fillStyle = lt.on ? lt.col : '#1e293b';
          ctx.fill();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        ctx.textAlign = 'left';
        ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
        let txt = '🟢 綠燈！快頂發光下課鐘磚！';
        let tCol = '#86efac';
        if (isBreak) {
          txt = `🎺 下課時間 ${w7_1BreakTimer.toFixed(1)}s！狂轟主任！`;
          tCol = '#fde047';
        } else if (isRedWarn) {
          txt = `⚠️ 紅燈預備 ${w7_1LightWarn.toFixed(1)}s！準備停步！`;
          tCol = '#fdba74';
        } else if (isRedLive) {
          txt = '🔴 紅燈木頭人！立正別動拿能量！';
          tCol = '#fecaca';
        } else if (w7_1LightState === 'yellow') {
          txt = '🟡 黃燈！小心雙砲台齊射！';
          tCol = '#fef08a';
        }
        ctx.fillStyle = tCol;
        ctx.fillText(txt, boardX - 42, boardY + 7);
        ctx.restore();
      }

      // 第 21 關（6-1）：繪製俊志主任「巡堂紅色探照燈」與反照「黃金聚光燈」！
      if (currentStage === 21 && bossArenaLocked && bossRef && !bossRef.dead && !bossRef.dying) {
        ctx.save();
        if (bossRef.nightPatrolShield && w6_1SpotlightTimer <= 0) {
          const beamCount = bossPhase2 ? 2 : 1;
          for (let b = 0; b < beamCount; b++) {
            const phase = w6_1ScanAngle + b * Math.PI;
            const targetX = 7930 + Math.sin(phase) * 390 - camX;
            const srcX = (bossPhase2 ? (b === 0 ? 7720 : 8140) : bossRef.x) - camX;
            const srcY = 105;
            const grad = ctx.createLinearGradient(srcX, srcY, targetX, GROUND_Y);
            grad.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
            grad.addColorStop(1, 'rgba(239, 68, 68, 0.14)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(srcX - 10, srcY);
            ctx.lineTo(srcX + 10, srcY);
            ctx.lineTo(targetX + 66, GROUND_Y);
            ctx.lineTo(targetX - 66, GROUND_Y);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(248, 113, 113, 0.45)';
            ctx.beginPath();
            ctx.ellipse(targetX, GROUND_Y - 4, 62, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fecaca';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 3;
            ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText('🔦 紅光掃描！蹲下別動', targetX, GROUND_Y - 18);
            ctx.fillText('🔦 紅光掃描！蹲下別動', targetX, GROUND_Y - 18);
          }
        } else if (w6_1SpotlightTimer > 0) {
          const btx = bossRef.x - camX;
          const sunGrad = ctx.createLinearGradient(btx, 0, btx, GROUND_Y);
          sunGrad.addColorStop(0, 'rgba(253, 224, 71, 0.52)');
          sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0.12)');
          ctx.fillStyle = sunGrad;
          ctx.beginPath();
          ctx.moveTo(btx - 24, 0);
          ctx.lineTo(btx + 24, 0);
          ctx.lineTo(btx + 120, GROUND_Y);
          ctx.lineTo(btx - 120, GROUND_Y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 第 24 關（6-4）：繪製黃金大鐵砧磁力反擊光束與破盾倒數提示！
      if (currentStage === 24 && bossArenaLocked) {
        ctx.save();
        if (w6_4AnvilFx.timer > 0) {
          const ax = w6_4AnvilFx.x - camX;
          const alpha = Math.min(1, w6_4AnvilFx.timer * 1.1);
          const aGrad = ctx.createLinearGradient(ax - 48, 0, ax + 48, 0);
          aGrad.addColorStop(0, `rgba(249, 115, 22, ${0.18 * alpha})`);
          aGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.88 * alpha})`);
          aGrad.addColorStop(1, `rgba(249, 115, 22, ${0.18 * alpha})`);
          ctx.fillStyle = aGrad;
          ctx.fillRect(ax - 48, 0, 96, GROUND_Y);
          ctx.font = '900 54px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🔨', ax, 210 + (1.4 - w6_4AnvilFx.timer) * 180);
        }
        if (w6_4MagnetTimer > 0) {
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 4;
          ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const statusTxt = w6_4AxeLocks <= 0
            ? `🔓 鎖鏈已斷！快衝去斬斧或趁機痛擊俊志主任 (${w6_4MagnetTimer.toFixed(1)}s)`
            : `🧲 磁力鐵砧破盾中！熔岩火球已凍結 (${w6_4MagnetTimer.toFixed(1)}s)`;
          ctx.strokeText(statusTxt, VIEW_W * 0.5, 134);
          ctx.fillText(statusTxt, VIEW_W * 0.5, 134);
        }
        ctx.restore();
      }

      // 第 23 關（6-3）：繪製天雷磁暴過載光柱與破盾超充能倒數提示！
      if (currentStage === 23 && bossArenaLocked) {
        ctx.save();
        if (w6_3BoltFx.timer > 0) {
          const bx = w6_3BoltFx.x - camX;
          const alpha = Math.min(1, w6_3BoltFx.timer * 1.1);
          const lGrad = ctx.createLinearGradient(bx - 42, 0, bx + 42, 0);
          lGrad.addColorStop(0, `rgba(56, 189, 248, ${0.18 * alpha})`);
          lGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.88 * alpha})`);
          lGrad.addColorStop(1, `rgba(56, 189, 248, ${0.18 * alpha})`);
          ctx.fillStyle = lGrad;
          ctx.fillRect(bx - 42, 0, 84, GROUND_Y);
        }
        if (w6_3OverloadTimer > 0) {
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 4;
          ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeText(`⚡ 磁暴盾碎裂！大彈簧超充能扣殺中 (${w6_3OverloadTimer.toFixed(1)}s)`, VIEW_W * 0.5, 134);
          ctx.fillText(`⚡ 磁暴盾碎裂！大彈簧超充能扣殺中 (${w6_3OverloadTimer.toFixed(1)}s)`, VIEW_W * 0.5, 134);
        }
        ctx.restore();
      }

      // 第 22 關（6-2）：繪製俊志主任水管突襲預告紅光＆四管齊噴黃金高壓水柱！
      if (currentStage === 22 && bossArenaLocked && w6_2BossPipes.length > 0) {
        ctx.save();
        if (w6_2WarnTimer > 0 && bossRef && !bossRef.dead && !bossRef.dying) {
          const wp = w6_2BossPipes[w6_2ActivePipeIdx];
          if (wp) {
            const wx = wp.x + wp.w * 0.5 - camX;
            const wy = GROUND_Y - wp.h;
            const pulse = 0.5 + Math.sin(nowSec * 24) * 0.4;
            ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
            ctx.beginPath();
            ctx.ellipse(wx, wy, 44, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 4;
            ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText('⚠️ 主任即將探頭！', wx, wy - 20);
            ctx.fillText('⚠️ 主任即將探頭！', wx, wy - 20);
          }
        }
        if (w6_2GeyserFxTimer > 0) {
          const alpha = Math.min(1, w6_2GeyserFxTimer * 0.85);
          for (const wp of w6_2BossPipes) {
            const gx = wp.x + wp.w * 0.5 - camX;
            const gy = GROUND_Y - wp.h;
            const gGrad = ctx.createLinearGradient(gx - 28, gy, gx + 28, gy);
            gGrad.addColorStop(0, `rgba(56, 189, 248, ${0.25 * alpha})`);
            gGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.78 * alpha})`);
            gGrad.addColorStop(1, `rgba(56, 189, 248, ${0.25 * alpha})`);
            ctx.fillStyle = gGrad;
            ctx.fillRect(gx - 26, 0, 52, gy);
          }
        }
        ctx.restore();
      }

      // 第 8 關（2-4）& 第 12 關（3-4）：繪製 Podoboo 垂直跳躍熔岩火球
      if ((currentStage === 8 || currentStage === 12 || currentStage === 16 || currentStage === 20 || currentStage === 24 || currentStage === 28) && lavaJumpers.length > 0) {
        for (const lj of lavaJumpers) {
          if (!lj.active) continue;
          const lsx = lj.x - camX;
          if (lsx < -60 || lsx > VIEW_W + 60) continue;
          ctx.save();
          ctx.translate(lsx, lj.y);
          if (lj.vy > 0) ctx.scale(1, -1); // 下墜時火尾朝上
          const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
          glow.addColorStop(0, '#fef08a');
          glow.addColorStop(0.5, '#f97316');
          glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, -2, 15, Math.PI, 0);
          ctx.lineTo(10, 20);
          ctx.lineTo(0, 12);
          ctx.lineTo(-10, 20);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // 可愛惡魔雙眼
          ctx.fillStyle = '#2a0a06';
          ctx.fillRect(-6, -6, 4, 5);
          ctx.fillRect(2, -6, 4, 5);
          ctx.restore();
        }
      }

      const fx = FLAG_X - camX;
      if (!isCastleStage() && fx > -120 && fx < VIEW_W + 120) {
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.fillRect(fx - 5, 145, 10, GROUND_Y - 145);
        ctx.strokeRect(fx - 5, 145, 10, GROUND_Y - 145);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(fx, 140, 14, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        const fy = flagAnim.active ? flagAnim.flagY : 165;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(fx + 5, fy, 92, 58);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(fx + 5, fy, 44, 30);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(fx + 27, fy + 15, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 2;
        ctx.strokeRect(fx + 5, fy, 92, 58);
      }

      // 2-2 地表區點綴校園隨機樹木
      if ((currentStage === 6 || currentStage === 26) && !inUnderwaterSection) {
        [7560, 8380, 8860, 9120].forEach((tx0, tIdx) => {
          const tsx = tx0 - camX;
          if (tsx > -160 && tsx < VIEW_W + 160) {
            drawPropTree(tsx, GROUND_Y, tIdx + 20, 128);
          }
        });
      }

      const cx = CASTLE_X - camX;
      if (!isCastleStage() && cx > -520 && cx < VIEW_W + 260) {
        if (!drawCampusLandmark('end', cx - 25)) {
          drawFallbackBrickCastle(cx, GROUND_Y - 210, 190, 210, '🌻 東勢國小');
        }
      }

      ctx.imageSmoothingEnabled = true;

      for (const c of coins) {
        if (c.collected) continue;
        const sx = c.x - camX;
        if (sx < -40 || sx > VIEW_W + 40) continue;
        const sy = c.y + Math.sin(nowSec * 4 + c.bob) * 5;
        ctx.save();
        if (spriteCache.coin && spriteCache.coin.frames.length > 0) {
          const cs = spriteCache.coin;
          const fIdx = cs.frames.length > 1 ? (Math.floor(nowSec * 8 + c.bob) % cs.frames.length) : 0;
          const fr = cs.frames[fIdx];
          const drawH = c.r * 2.2;
          const drawW = drawH * (fr.sw / fr.sh);
          ctx.drawImage(cs.img, fr.sx, fr.sy, fr.sw, fr.sh, sx - drawW / 2, sy - drawH / 2, drawW, drawH);
        } else {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sx, sy, c.r, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.arc(sx, sy, c.r * 0.44, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const pw of powerups) {
        const sx = pw.x - camX;
        if (sx < -50 || sx > VIEW_W + 50) continue;
        ctx.save();
        ctx.translate(sx, pw.y);
        if (pw.type === 'bamboo') {
          const bSheet = spriteCache.bamboo;
          const bobY = Math.sin(nowSec * 7.2) * 4.5;
          const halo = ctx.createRadialGradient(0, bobY, 4, 0, bobY, 34);
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.8)');
          halo.addColorStop(0.6, 'rgba(250, 204, 21, 0.35)');
          halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, bobY, 34, 0, Math.PI * 2);
          ctx.fill();
          if (bSheet && bSheet.frames && bSheet.frames.length) {
            const bf = bSheet.frames[Math.floor(nowSec * 14) % bSheet.frames.length];
            const dh = 46;
            const dw = dh * (bf.sw / Math.max(1, bf.sh));
            ctx.drawImage(bSheet.img, bf.sx, bf.sy, bf.sw, bf.sh, -dw / 2, bobY - dh / 2, dw, dh);
          } else {
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🚁', 0, bobY + 11);
          }
        } else if (pw.type === 'wing') {
          const wSheet = spriteCache.wing;
          const bobY = Math.sin(nowSec * 6.5) * 4;
          const halo = ctx.createRadialGradient(0, bobY, 4, 0, bobY, 34);
          halo.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
          halo.addColorStop(0.6, 'rgba(56, 189, 248, 0.35)');
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, bobY, 34, 0, Math.PI * 2);
          ctx.fill();
          if (wSheet && wSheet.frames && wSheet.frames.length) {
            const wf = wSheet.frames[Math.floor(nowSec * 8.5) % wSheet.frames.length];
            const dh = 46;
            const dw = dh * (wf.sw / Math.max(1, wf.sh));
            ctx.drawImage(wSheet.img, wf.sx, wf.sy, wf.sw, wf.sh, -dw / 2, bobY - dh / 2, dw, dh);
          } else {
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🪽', 0, bobY + 11);
          }
        } else if (pw.type === 'star' && spriteCache.star && spriteCache.star.frames && spriteCache.star.frames.length) {
          const stSheet = spriteCache.star;
          const stIdx = Math.floor(nowSec * 5.2) % stSheet.frames.length;
          const sf = stSheet.frames[stIdx];
          const tilt = Math.max(-0.18, Math.min(0.18, (pw.vy || 0) * 0.00035)) * ((pw.vx || 1) >= 0 ? 1 : -1);
          const halo = ctx.createRadialGradient(0, 0, 5, 0, 0, 38);
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          halo.addColorStop(0.55, 'rgba(250, 204, 21, 0.35)');
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 38, 0, Math.PI * 2);
          ctx.fill();
          ctx.rotate(tilt);
          const dh = stIdx === 1 ? 62 : 54;
          const dw = dh * (sf.sw / Math.max(1, sf.sh));
          ctx.drawImage(stSheet.img, sf.sx, sf.sy, sf.sw, sf.sh, -dw / 2, -dh / 2, dw, dh);
        } else if (pw.type === 'star') {
          const tilt = Math.sin(nowSec * 9) * 0.16;
          ctx.rotate(tilt);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const rad = k % 2 === 0 ? 20 : 9;
            const ang = (k / 10) * Math.PI * 2 - Math.PI / 2;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (pw.type === 'fireflower' && spriteCache.fireflower && spriteCache.fireflower.frames && spriteCache.fireflower.frames.length) {
          const fSheet = spriteCache.fireflower;
          const ff = fSheet.frames[Math.floor(nowSec * 4.5) % fSheet.frames.length];
          const bobY = Math.sin(nowSec * 5.8) * 2.5;
          const halo = ctx.createRadialGradient(0, -12 + bobY, 4, 0, -12 + bobY, 38);
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
          halo.addColorStop(0.55, 'rgba(249, 115, 22, 0.36)');
          halo.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, -12 + bobY, 38, 0, Math.PI * 2);
          ctx.fill();
          const dh = 60;
          const dw = dh * (ff.sw / Math.max(1, ff.sh));
          // 花莖底部貼齊道具底部 (pw.r)，立於地面或磚塊上方
          ctx.drawImage(fSheet.img, ff.sx, ff.sy, ff.sw, ff.sh, -dw / 2, pw.r - dh + bobY + 3, dw, dh);
        } else if (pw.type === 'fireflower') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(-4, 6, 8, 14);
          ctx.beginPath();
          ctx.ellipse(-12, 14, 9, 5, -0.4, 0, Math.PI * 2);
          ctx.ellipse(12, 14, 9, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, -4, 20, 15, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(0, -4, 14, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.ellipse(0, -4, 8, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2a0a06';
          ctx.fillRect(-4, -7, 2.5, 6);
          ctx.fillRect(1.5, -7, 2.5, 6);
        } else if (pw.type === 'sunflower' && spriteCache.sunflower && spriteCache.sunflower.frames && spriteCache.sunflower.frames.length) {
          const sSheet = spriteCache.sunflower;
          const sf = sSheet.frames[Math.floor(nowSec * 3.6) % sSheet.frames.length];
          const bobY = Math.sin(nowSec * 5.2) * 2.5;
          const halo = ctx.createRadialGradient(0, -14 + bobY, 4, 0, -14 + bobY, 36);
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
          halo.addColorStop(0.6, 'rgba(250, 204, 21, 0.28)');
          halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, -14 + bobY, 36, 0, Math.PI * 2);
          ctx.fill();
          const dh = 62;
          const dw = dh * (sf.sw / Math.max(1, sf.sh));
          // 草地底座貼齊道具底部 (pw.r)，站立在地面或磚塊上更自然
          ctx.drawImage(sSheet.img, sf.sx, sf.sy, sf.sw, sf.sh, -dw / 2, pw.r - dh + bobY + 3, dw, dh);
        } else {
          const ringColor = pw.type === 'shield' ? '#38bdf8' : '#facc15';
          ctx.fillStyle = ringColor;
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2 + nowSec * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * 14, Math.sin(ang) * 14, 7, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
          ctx.fillStyle = pw.type === 'shield' ? '#0284c7' : '#78350f';
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillRect(-4, -3, 3, 4);
          ctx.fillRect(2, -3, 3, 4);
        }
        ctx.restore();
      }
    }

    function drawBossAuraRing(strokeCol, textCol, label, visW, visH, nowSec, dashLen = 10, dashSpeed = 75, extraH = 0) {
      ctx.save();
      const rad = Math.max(visW, visH) * 0.54;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 4.5;
      ctx.setLineDash([dashLen, 6]);
      if (dashSpeed) ctx.lineDashOffset = -nowSec * dashSpeed;
      ctx.beginPath();
      ctx.arc(0, -visH * 0.5, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (label) {
        ctx.fillStyle = textCol;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.5;
        ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        const ly = -visH - 18 - extraH;
        ctx.strokeText(label, 0, ly);
        ctx.fillText(label, 0, ly);
      }
      ctx.restore();
    }

    function drawEnemies(nowSec) {
      for (const e of enemies) {
        if (e.dead || e.inWarpPipe || e.isContraWallBoss) continue;
        const isBossSprite = isBossSheetKey(e.def.sheetKey);
        const isBigBoss = isBossSprite && e.def.tier === 'boss';
        const visScale = isBigBoss ? (BOSS_VISUAL_SCALE * (e.isPinata ? (e.pinataScale || 1.95) : 1)) : 1;
        const visW = e.w * visScale;
        const visH = e.h * visScale;
        const sx = e.x - camX;
        const cullMargin = isBigBoss ? 280 : 140;
        if (sx < -cullMargin || sx > VIEW_W + cullMargin) continue;

        ctx.save();
        ctx.translate(sx, e.y);

        // 大魔王腳下霸氣暗影氣場圈（增加重量感與威壓感）
        if (isBigBoss && !e.dying && !e.hoverBoss) {
          ctx.save();
          const shadowW = visW * 0.44;
          ctx.fillStyle = bossPhase2 ? 'rgba(185, 28, 28, 0.36)' : 'rgba(15, 23, 42, 0.42)';
          ctx.beginPath();
          ctx.ellipse(0, 3, shadowW, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          if (bossPhase2) {
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + Math.sin(nowSec * 14) * 0.35})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 3, shadowW * 1.12, 16, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (e.hoverBoss && !e.dying) {
          // 2-3 金鐘魔鬼教頭腳下懸浮黑金戰雲與金鐘無敵護盾
          ctx.save();
          ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, 6, visW * 0.56, 22, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          if (e.shielded) {
            ctx.fillStyle = `rgba(250, 204, 21, ${0.18 + Math.sin(nowSec * 7) * 0.08})`;
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.85 + Math.sin(nowSec * 9) * 0.15})`;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.ellipse(0, -visH * 0.5, visW * 0.66, visH * 0.58, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
          ctx.restore();
        }
        if (e.def.tier === 'boss' && bossPhase2 && !e.dying) {
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.55 + Math.sin(nowSec * 12) * 0.35})`;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.ellipse(0, -visH * 0.52, visW * 0.64, visH * 0.58, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (e.hitFlash > 0) {
          if (IS_MOBILE_BROWSER) ctx.globalAlpha *= 0.65;
          else ctx.filter = 'brightness(1.9)';
        }

        const koSheet = isBossSprite ? getBossSheet(e.def.sheetKey, 'ko') : (e.def.sheetKey ? spriteCache.ko[e.def.sheetKey] : null);
        if (e.dying && koSheet) {
          const progress = Math.min(0.99, Math.max(0, 1 - e.koTimer / 0.85));
          const fIdx = Math.min(koSheet.frames.length - 1, Math.floor(progress * 4));
          const fr = koSheet.frames[fIdx];
          const refH = isBossSprite ? (koSheet.maxFrameH || fr.sh) : fr.sh;
          const sc = (visH * BOSS_ANIM_MULT.ko) / Math.max(1, refH);
          const drawW = fr.sw * sc;
          const drawH = fr.sh * sc;
          if (e.koTimer < 0.22) ctx.globalAlpha = Math.max(0, e.koTimer / 0.22);
          ctx.scale(e.facing, 1);
          ctx.drawImage(koSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH, drawW, drawH);
          ctx.restore();
          continue;
        }

        if (e.shellState) {
          ctx.translate(0, -17);
          if (e.shellState === 'sliding') ctx.rotate(e.shellSpin);
          if (spriteCache.shell && spriteCache.shell.frames[0]) {
            const fr = spriteCache.shell.frames[0];
            const drawH = 38;
            const drawW = drawH * (fr.sw / fr.sh);
            if (e.typeKey === 'small5') ctx.filter = 'hue-rotate(-115deg) saturate(1.75)';
            ctx.drawImage(spriteCache.shell.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH / 2, drawW, drawH);
            if (e.typeKey === 'small5') ctx.filter = 'none';
          } else {
            ctx.fillStyle = '#16a34a';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
          ctx.restore();
          continue;
        }

        if (e.def.kind === 'lakitu') {
          const lakSheet = spriteCache.run.small7;
          if (lakSheet && lakSheet.frames.length > 0) {
            // small7.png 預設朝左：frame 0 待機、frame 1 舉蛋蓄力、frame 2 拋出、frame 3 收手
            let fIdx = 0;
            if (e.throwAnim > 0.24) fIdx = 2;
            else if (e.throwAnim > 0) fIdx = 3;
            else if ((e.dropTimer ?? 2) <= 0.65) fIdx = 1;
            const fr = lakSheet.frames[Math.min(fIdx, lakSheet.frames.length - 1)];
            const drawH = 92;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            ctx.scale(e.facing >= 0 ? -1 : 1, 1);
            ctx.drawImage(lakSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH + 14, drawW, drawH);
            ctx.restore();
            continue;
          }
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(-18, -14, 16, 0, Math.PI * 2);
          ctx.arc(0, -10, 20, 0, Math.PI * 2);
          ctx.arc(18, -14, 16, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-7, -14, 3, 6);
          ctx.fillRect(4, -14, 3, 6);
          ctx.beginPath(); ctx.arc(0, -6, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
          ctx.fillStyle = '#16a34a';
          ctx.beginPath(); ctx.ellipse(0, -34, 17, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(0, -44, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(-5, -45, 5, 0, Math.PI * 2); ctx.arc(5, -45, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(-4, -45, 2, 0, Math.PI * 2); ctx.arc(6, -45, 2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          continue;
        }
        if (e.def.kind === 'spinyEgg') {
          ctx.rotate(nowSec * 12);
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#450a0a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, -16, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          for (let a = 0; a < 6; a++) {
            const ang = (a / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang - 0.25) * 12, -16 + Math.sin(ang - 0.25) * 12);
            ctx.lineTo(Math.cos(ang) * 20, -16 + Math.sin(ang) * 20);
            ctx.lineTo(Math.cos(ang + 0.25) * 12, -16 + Math.sin(ang + 0.25) * 12);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          ctx.restore();
          continue;
        }
        if (e.def.kind === 'spiny') {
          const spSheet = spriteCache.run.small6;
          if (spSheet && spSheet.frames.length > 0) {
            // small6.png 預設朝右：4 格循環爬行動畫
            const fIdx = Math.floor(e.animTime * 1.4) % spSheet.frames.length;
            const fr = spSheet.frames[fIdx];
            const drawH = 54;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            ctx.scale(e.facing, 1);
            ctx.drawImage(spSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH + 4, drawW, drawH);
            ctx.restore();
            continue;
          }
          const walkBob = Math.abs(Math.sin(e.animTime * 2)) * 3;
          ctx.scale(e.facing, 1);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(-10, -5 - walkBob, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(10, -5 - (3 - walkBob), 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(0, -12, 20, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          [[-14, -22, -20, -34], [-5, -29, -7, -41], [5, -29, 7, -41], [14, -22, 20, -34]].forEach(([bx, by, tx, ty]) => {
            ctx.beginPath();
            ctx.moveTo(bx - 4, by + 3); ctx.lineTo(tx, ty); ctx.lineTo(bx + 4, by + 3);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          });
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(16, -12, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(18, -15, 3, 5);
          ctx.restore();
          continue;
        }
        if (e.def.buzzy) {
          const bzSheet = spriteCache.run.small8;
          if (bzSheet && bzSheet.frames.length > 0) {
            // small8.png 預設朝左：4 格循環爬行動畫
            const fIdx = Math.floor(e.animTime * 1.4) % bzSheet.frames.length;
            const fr = bzSheet.frames[fIdx];
            const drawH = 50;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            ctx.scale(e.facing >= 0 ? -1 : 1, 1);
            ctx.drawImage(bzSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH + 4, drawW, drawH);
            ctx.restore();
            continue;
          }
          const walkBob = Math.abs(Math.sin(e.animTime * 2)) * 2.5;
          ctx.scale(e.facing, 1);
          ctx.fillStyle = '#eab308';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(-10, -5 - walkBob, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(10, -5 - (2.5 - walkBob), 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(0, -13, 21, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.globalAlpha = 0.45;
          ctx.beginPath(); ctx.ellipse(-6, -24, 8, 4, -0.35, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(-21, -13); ctx.lineTo(21, -13); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(16, -11, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(18, -14, 3, 5);
          ctx.restore();
          continue;
        }
        if (e.def.kind === 'blooper') {
          if (spriteCache.run.flyfish3 && spriteCache.run.flyfish3.frames && spriteCache.run.flyfish3.frames.length >= 4) {
            const sheet = spriteCache.run.flyfish3;
            let fIdx = 0;
            if (e.blooperDash > 0.14) fIdx = 2;       // 噴氣向上衝刺（第3格＋氣泡）
            else if (e.blooperDash > 0) fIdx = 3;     // 觸手張開滑行（第4格）
            else if ((e.blooperTimer ?? 1) < 0.25) fIdx = 1; // 觸手收縮蓄力（第2格）
            else fIdx = (Math.floor(nowSec * 3.5 + e.animTime) % 2 === 0) ? 0 : 3;
            const fr = sheet.frames[fIdx] || sheet.frames[0];
            const drawH = e.h * 1.42;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            const tilt = Math.max(-0.22, Math.min(0.22, (e.vx || 0) / 700));
            ctx.translate(0, -drawH * 0.48);
            ctx.rotate(tilt);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
            ctx.restore();
            continue;
          }
          const dashSpread = e.blooperDash > 0 ? 1 : 0;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          for (let t = -1.5; t <= 1.5; t += 1) {
            const tx = t * (dashSpread ? 11 : 7);
            const wiggle = Math.sin(nowSec * 10 + t) * 3;
            ctx.beginPath();
            ctx.roundRect(tx - 4, -18, 8, 18 + (dashSpread ? 4 : 0) + wiggle * 0.5, 4);
            ctx.fill(); ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(-22, -16);
          ctx.quadraticCurveTo(-24, -42, 0, -56);
          ctx.quadraticCurveTo(24, -42, 22, -16);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(-14, -36, 28, 12, 6);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-6, -30, 3.5, 0, Math.PI * 2);
          ctx.arc(6, -30, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }
        if (e.def.kind === 'hammerBro') {
          if (spriteCache.run.bro1 && spriteCache.run.bro1.frames && spriteCache.run.bro1.frames.length >= 4) {
            const sheet = spriteCache.run.bro1;
            let fIdx = 0;
            if (e.throwAnimTimer > 0) fIdx = 2; // 丟出鐵鎚瞬間（第3格）
            else if (e.windUpActive) fIdx = 1;  // 舉鎚蓄力動作（第2格）
            else fIdx = (Math.floor(e.animTime * 1.1) % 2 === 0) ? 0 : 3; // 巡邏走路（第1、4格交替）
            const fr = sheet.frames[fIdx] || sheet.frames[0];
            const drawH = e.h * 1.30;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            // 原始 bro1.png 朝左，向右看時水平翻轉
            ctx.scale(e.facing > 0 ? -1 : 1, 1);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH + 6, drawW, drawH);
            ctx.restore();
            continue;
          }
          ctx.scale(e.facing, 1);
          // 綠色龜殼背甲
          ctx.fillStyle = '#15803d';
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(-6, -30, 14, 20, -0.18, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          // 身體與頭盔
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.roundRect(-12, -46, 24, 34, 8);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(2, -48, 15, Math.PI, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // 威嚴雙眼與嘴巴
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(4, -47, 7, 8);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(8, -45, 3, 5);
          // 手舉旋轉鐵鎚
          ctx.fillStyle = '#78350f';
          ctx.fillRect(10, -56, 5, 22);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.fillRect(4, -64, 18, 11);
          ctx.strokeRect(4, -64, 18, 11);
          // 雙腳走路動畫
          const step = Math.sin(e.animTime * 2) * 5;
          ctx.fillStyle = '#f97316';
          ctx.strokeStyle = '#2a0a06';
          ctx.fillRect(-10 + step, -12, 11, 12);
          ctx.fillRect(2 - step, -12, 11, 12);
          ctx.restore();
          continue;
        }
        if (e.sporeShield && currentStage === 15) {
          drawBossAuraRing('#c084fc', '#f5d0fe', '🍄 迷霧孢子護盾', visW, visH, nowSec, 8, 60);
        }
        if (e.pipePressureShield && w6_2FlushTimer <= 0) {
          drawBossAuraRing('#22c55e', '#86efac', '🟢 水壓防禦罩', visW, visH, nowSec, 10, 75);
        }
        if (e.shockShield && w6_3OverloadTimer <= 0) {
          drawBossAuraRing('#38bdf8', '#7dd3fc', '⚡ 磁暴防禦盾', visW, visH, nowSec, 12, 95);
        }
        if (e.hammerForgeShield && w6_4MagnetTimer <= 0) {
          drawBossAuraRing('#f97316', '#fdba74', '🔥 熔岩鐵鎚結界', visW, visH, nowSec, 12, 95);
        }
        if (e.commandShield && w7_1BreakTimer <= 0) {
          const sCol = w7_1LightState === 'red' ? '#ef4444' : (w7_1LightState === 'yellow' ? '#facc15' : '#22c55e');
          drawBossAuraRing(sCol, '#fde047', '🚦 總司令節拍護盾', visW, visH, nowSec, 11, 82);
        }
        if (e.bubbleShield && w7_2BreakTimer <= 0) {
          drawBossAuraRing('#38bdf8', '#bae6fd', '🫧 深海高壓水泡護盾', visW, visH, nowSec, 11, 84);
        }
        if (e.galeShield && w7_3BreakTimer <= 0) {
          drawBossAuraRing('#facc15', '#fef08a', '🌊 海風護盾（踩金飛魚破防）', visW, visH, nowSec, 11, 86);
        }
        if (e.labyrinthShield && w7_4BreakTimer <= 0) {
          drawBossAuraRing('#c084fc', '#e9d5ff', '🧭 迷宮空間結界', visW, visH, nowSec, 12, 92);
        }
        if (e.nightPatrolShield && w6_1SpotlightTimer <= 0) {
          drawBossAuraRing('#f59e0b', '#fde047', '🌑 暗夜巡堂護盾', visW, visH, nowSec, 10, 70);
        }
        if (e.clockArmor && w5_4ReverseTimer <= 0) {
          drawBossAuraRing('#f97316', '#fde047', '🔥 過載熔岩護甲', visW, visH, nowSec, 10, 80);
        }
        if (e.cannonArmor && w5_1ArmorBreakTimer <= 0) {
          drawBossAuraRing('#38bdf8', '#bae6fd', '🛡️ 砲彈司令鐵甲', visW, visH, nowSec, 8, 65);
        }
        if (e.hammerShield && w5_2SlamTimer <= 0) {
          drawBossAuraRing('rgba(250, 204, 21, 0.82)', '#fde047', '🔨 旋轉鐵鎚護盾', visW, visH, nowSec, 10, 70);
          ctx.save();
          const rad = Math.max(visW, visH) * 0.54;
          const spinSpd = bossPhase2 ? 5.2 : 3.4;
          ctx.font = '900 26px sans-serif';
          ctx.textAlign = 'center';
          for (let h = 0; h < 3; h++) {
            const ang = nowSec * spinSpd + (h * Math.PI * 2) / 3;
            ctx.fillText('🔨', Math.cos(ang) * rad, -visH * 0.5 + Math.sin(ang) * rad + 9);
          }
          ctx.restore();
        }
        if (e.airAce && !e.dying) {
          ctx.save();
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-72, -18, 144, 26, 12);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-52, -10, 18, 8);
          ctx.fillRect(34, -10, 18, 8);
          const flame = 10 + Math.sin(nowSec * 28) * 5;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(-40, 8); ctx.lineTo(-26, 8); ctx.lineTo(-33, 8 + flame); ctx.closePath(); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(26, 8); ctx.lineTo(40, 8); ctx.lineTo(33, 8 + flame); ctx.closePath(); ctx.fill();
          if (e.windBarrier && w5_3WindBreakTimer <= 0) {
            drawBossAuraRing('rgba(56, 189, 248, 0.88)', '#bae6fd', '🌪️ 暴風氣流護盾', visW, visH, nowSec, 12, 90);
          }
          ctx.restore();
        }
        if (e.fireproofArmor && w4_2ArmorBreakTimer <= 0) {
          drawBossAuraRing('#a855f7', '#e9d5ff', '🛡️ 防炎黑甲', visW, visH, nowSec, 8, 65);
        }
        if (e.cloudShield) {
          ctx.save();
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(-52, 6, 30, 0, Math.PI * 2);
          ctx.arc(0, 12, 38, 0, Math.PI * 2);
          ctx.arc(52, 6, 30, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.font = '900 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚡ 雷雲護體 ⚡', 0, 22);
          ctx.restore();
        }
        if (e.scaleShield) {
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 5;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.ellipse(0, -visH * 0.5, visW * 0.62, visH * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        if (e.ironArmor && !(e.stunTimer > 0)) {
          ctx.save();
          ctx.strokeStyle = (w3_2Charging > 0 || w3_2ChargeWindup > 0) ? '#ef4444' : '#f59e0b';
          ctx.lineWidth = (w3_2Charging > 0 || w3_2ChargeWindup > 0) ? 6 : 4;
          ctx.beginPath();
          ctx.ellipse(0, -visH * 0.5, visW * 0.60, visH * 0.54, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (e.def.kind === 'shadowClone') {
          // 半透明紫色幻影分身特效！
          ctx.globalAlpha = 0.62 + Math.sin(nowSec * 12) * 0.15;
          ctx.save();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.ellipse(0, -e.h * 0.5, e.w * 0.62, e.h * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        if (e.def.kind === 'cheep' || e.def.kind === 'cheepFly') {
          const isGoldFish = !!(e.goldenFish || (e.def && e.def.goldenFish) || e.fishVariant === 'gold' || e.typeKey === 'cheepGold');
          const isGreenFish = (e.fishVariant === 'green' || e.typeKey === 'cheepGray' || (e.def && e.def.fishVariant === 'green'));
          const fishSheet = isGoldFish
            ? (spriteCache.run.flyfish2 || spriteCache.run.flyfish)
            : (isGreenFish
              ? (spriteCache.run.flyfish1 || spriteCache.run.flyfish)
              : spriteCache.run.flyfish);
          if (fishSheet && fishSheet.frames && fishSheet.frames.length) {
            const animSpd = e.def.kind === 'cheepFly' ? 1.8 : 1.35;
            const fIdx = Math.floor(e.animTime * animSpd) % fishSheet.frames.length;
            const fr = fishSheet.frames[fIdx];
            const drawH = e.h * (e.def.kind === 'cheepFly' ? 1.38 : 1.32);
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            const tilt = e.def.kind === 'cheepFly'
              ? Math.max(-0.35, Math.min(0.35, (e.vy || 0) / 1400))
              : Math.sin(e.animTime * 0.48) * 0.1;
            // 原始精靈圖面朝左，向右游／飛時水平翻轉
            ctx.scale(e.facing > 0 ? -1 : 1, 1);
            ctx.translate(0, -drawH * 0.5);
            ctx.rotate(tilt);
            if (isGoldFish) {
              ctx.save();
              ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
              ctx.beginPath();
              ctx.arc(0, 0, drawW * 0.60, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 3;
              ctx.stroke();
              ctx.restore();
            }
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(fishSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
            if (isGoldFish && e.def.kind === 'cheepFly') {
              ctx.rotate(-tilt);
              ctx.scale(e.facing > 0 ? -1 : 1, 1);
              ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#fde047';
              ctx.strokeStyle = '#451a03';
              ctx.lineWidth = 4;
              const fishTag = (currentStage === 27 && bossArenaLocked) ? '🏐 踩我扣殺！' : '🌟 金幣魚！';
              ctx.strokeText(fishTag, 0, -drawH * 0.6);
              ctx.fillText(fishTag, 0, -drawH * 0.6);
            }
            ctx.restore();
            continue;
          }
          const isRed = e.typeKey === 'cheepRed' || e.typeKey === 'cheepFly';
          ctx.scale(e.facing, 1);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-16, -20);
          ctx.lineTo(-28, -32);
          ctx.lineTo(-26, -8);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = isRed ? '#ef4444' : '#cbd5e1';
          ctx.beginPath();
          ctx.ellipse(0, -20, 20, 16, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(2, -13, 12, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          const flap = Math.sin(nowSec * 14 + e.animTime) * 5;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(-4, -18 + flap * 0.4, 9, 5, -0.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(10, -25, 6, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(12, -25, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(20, -18, 4.5, 4, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.restore();
          continue;
        }

        if (isBossSprite) {
          let sheet = null;
          let fIdx = 0;
          let heightMult = BOSS_ANIM_MULT.run;
          const bKey = e.def.sheetKey;
          const airborne = !e.hoverBoss && (e.y < GROUND_Y - 8 || e.vy < -40);
          const supSh = e.superAnimTimer > 0 ? getBossSheet(bKey, 'super') : null;
          const atkSh = (!supSh && e.atkAnimTimer > 0) ? getBossSheet(bKey, 'atkr') : null;
          const jmpSh = (!supSh && !atkSh && (airborne || e.landAnimTimer > 0)) ? getBossSheet(bKey, 'jump') : null;
          if (supSh) {
            sheet = supSh;
            const dur = Math.max(e.superAnimDur || 0.85, e.superAnimTimer || 0.85, 0.1);
            const prog = Math.max(0, Math.min(0.99, 1 - e.superAnimTimer / dur));
            fIdx = Math.max(0, Math.min(sheet.frames.length - 1, Math.floor(prog * sheet.frames.length)));
            heightMult = BOSS_ANIM_MULT.super;
          } else if (atkSh) {
            sheet = atkSh;
            const dur = Math.max(e.atkAnimDur || 0.56, e.atkAnimTimer || 0.56, 0.1);
            const prog = Math.max(0, Math.min(0.99, 1 - e.atkAnimTimer / dur));
            fIdx = Math.max(0, Math.min(sheet.frames.length - 1, Math.floor(prog * sheet.frames.length)));
            heightMult = BOSS_ANIM_MULT.atkr;
          } else if (jmpSh) {
            sheet = jmpSh;
            if (e.landAnimTimer > 0 && !airborne) fIdx = 3;
            else if (e.vy < -320) fIdx = 0;
            else if (e.vy < -60) fIdx = 1;
            else if (e.vy < 180) fIdx = 2;
            else fIdx = 3;
            heightMult = BOSS_ANIM_MULT.jump;
          } else {
            sheet = getBossSheet(bKey, 'run');
            fIdx = Math.abs(e.vx) < 8 ? 0 : (Math.floor(e.animTime) % Math.max(1, sheet ? sheet.frames.length : 1));
          }
          if (sheet && sheet.frames.length > 0) {
            const safeIdx = Math.max(0, Math.min(fIdx, sheet.frames.length - 1));
            const fr = sheet.frames[safeIdx] || sheet.frames[0];
            if (!fr) { ctx.restore(); continue; }
            const sc = (visH * heightMult) / Math.max(1, sheet.maxFrameH || fr.sh);
            const drawW = fr.sw * sc;
            const drawH = fr.sh * sc;
            // 巨無霸大魔王 2 倍放大時，精靈圖底部留白／法杖延伸會被放大成懸空感，微幅下沉貼齊草地 GROUND_Y
            const bossFootSink = e.isPinata ? Math.round(drawH * 0.095) : (isBigBoss ? 10 : 0);
            const drawFacing = e.isPinata ? -e.facing : e.facing;
            ctx.scale(drawFacing, 1);
            ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH + bossFootSink, drawW, drawH);
          }
          ctx.restore();
          continue;
        }

        const runSheet = e.def.sheetKey ? spriteCache.run[e.def.sheetKey] : null;
        if (runSheet && runSheet.frames.length > 0) {
          const fIdx = Math.floor(e.animTime) % runSheet.frames.length;
          const fr = runSheet.frames[fIdx];
          const isSquash = e.dying && e.squashTimer > 0;
          const drawH = e.h * (e.def.kind === 'paratroopa' && !fr.cropped ? 2.0 : 1.15);
          const drawW = drawH * (fr.sw / fr.sh);
          let sxMul = 1, syMul = isSquash ? 0.35 : 1, tiltAng = 0;
          if (!isSquash && e.def.tier === 'mid' && e.def.kind === 'normal' && !e.dying) {
            if (e.midChargeTimer > 0) {
              sxMul = 1.14; syMul = 0.80;
            } else if (e.landAnimTimer > 0) {
              sxMul = 1.15; syMul = 0.85;
            } else if (!e.onGround) {
              sxMul = 0.92; syMul = 1.10;
              tiltAng = e.facing * (e.vy < 0 ? -0.10 : 0.08);
            }
          }
          if (tiltAng) ctx.rotate(tiltAng);
          ctx.scale(e.facing * sxMul, syMul);
          ctx.drawImage(runSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH, drawW, drawH);
        } else {
          const isSquash = e.dying && e.squashTimer > 0;
          ctx.scale(e.facing, isSquash ? 0.35 : 1);
          ctx.fillStyle = e.def.color;
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-e.w / 2, -e.h, e.w, e.h, 14);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(-8, -e.h * 0.65, 6, 0, Math.PI * 2);
          ctx.arc(8, -e.h * 0.65, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000';
          ctx.beginPath();
          ctx.arc(-7, -e.h * 0.65, 3, 0, Math.PI * 2);
          ctx.arc(9, -e.h * 0.65, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 平衡升級視覺提示：正面舉盾、中怪紫光反擊架式、魔王破綻／反彈力場／高低斬預告、小怪紅光蓄力
        if (!e.dying && !e.shellState) {
          if (e.hasFrontShield) {
            ctx.save();
            const shX = sx + (e.facing >= 0 ? (e.w * 0.48) : -(e.w * 0.48));
            ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(shX - 7, e.y - e.h * 0.72, 14, e.h * 0.52, 5);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          if (e.counterStanceTimer > 0) {
            ctx.save();
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 4.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.ellipse(sx, e.y - e.h * 0.5, e.w * 0.72, e.h * 0.62, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f5d0fe';
            ctx.fillText('💜 反擊架式', sx, e.y - e.h - 14);
            ctx.restore();
          }
          if (e.rangedReflectTimer > 0) {
            ctx.save();
            ctx.strokeStyle = '#f0abfc';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.ellipse(sx, e.y - visH * 0.5, visW * 0.66, visH * 0.58, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f0abfc';
            ctx.fillText('🔮 遠程反彈力場', sx, e.y - visH - 36);
            ctx.restore();
          }
          if (e.flashRecoverTimer > 0) {
            ctx.save();
            const gp = 0.65 + Math.sin(nowSec * 30) * 0.35;
            ctx.strokeStyle = `rgba(253, 224, 71, ${gp})`;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.ellipse(sx, e.y - visH * 0.5, visW * 0.62, visH * 0.56, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 4;
            ctx.strokeText('💥 破綻！快反擊！', sx, e.y - visH - 42);
            ctx.fillText('💥 破綻！快反擊！', sx, e.y - visH - 42);
            ctx.restore();
          }
          if (e.highLowWindup > 0) {
            ctx.save();
            const isHi = e.highLowType === 'high';
            ctx.strokeStyle = isHi ? '#38bdf8' : '#ef4444';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(sx, e.y - visH * 0.52, visW * 0.58, 0, Math.PI * 2);
            ctx.stroke();
            ctx.font = '900 19px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = isHi ? '#7dd3fc' : '#fda4af';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 4;
            const hlMsg = isHi ? '🔵 高斬！快蹲下！' : '🔴 低波！快起跳！';
            ctx.strokeText(hlMsg, sx, e.y - visH - 44);
            ctx.fillText(hlMsg, sx, e.y - visH - 44);
            ctx.restore();
          }
          if (e.smallDashWindup > 0) {
            ctx.save();
            ctx.font = '900 22px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3;
            ctx.strokeText('!', sx, e.y - e.h - 10);
            ctx.fillText('!', sx, e.y - e.h - 10);
            ctx.restore();
          }
        }

        if (e.stunTimer > 0 && !e.dying) {
          ctx.save();
          ctx.font = '900 18px sans-serif';
          ctx.textAlign = 'center';
          const ox = Math.sin(nowSec * 12) * 14;
          ctx.fillText('⭐💫⭐', sx + ox, e.y - visH - 22);
          ctx.restore();
        }
        if (e.def.tier === 'mid' && !e.dying) {
          // 中怪對空蓄力前搖特效（瞄準線＋頭頂 ! 警告，讓空中玩家容易預判閃躲）
          if (e.midChargeTimer > 0) {
            ctx.save();
            const pulse = 0.65 + Math.sin(nowSec * 28) * 0.35;
            if (e.typeKey === 'monster4' && e.midTargetX !== undefined) {
              const coreX = sx + e.facing * 14;
              const coreY = e.y - e.h * 0.62;
              const tgtSx = e.midTargetX - camX;
              const tgtSy = e.midTargetY;
              ctx.strokeStyle = `rgba(56, 189, 248, ${0.45 + pulse * 0.4})`;
              ctx.lineWidth = 2.5;
              ctx.setLineDash([8, 7]);
              ctx.beginPath();
              ctx.moveTo(coreX, coreY);
              ctx.lineTo(tgtSx, tgtSy);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = `rgba(125, 211, 252, ${0.7 + pulse * 0.3})`;
              ctx.beginPath();
              ctx.arc(coreX, coreY, 9 + pulse * 4, 0, Math.PI * 2);
              ctx.fill();
            } else if (e.typeKey === 'monster2') {
              ctx.strokeStyle = `rgba(251, 146, 60, ${0.65 + pulse * 0.35})`;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(sx, e.y - 3, 28 + pulse * 8, 8, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (e.typeKey === 'monster3') {
              ctx.fillStyle = `rgba(192, 132, 252, ${0.7 + pulse * 0.3})`;
              ctx.beginPath();
              ctx.arc(sx + e.facing * 10, e.y - e.h * 0.82, 8 + pulse * 4, 0, Math.PI * 2);
              ctx.fill();
            }
            // 頭頂紅色驚嘆號警訊
            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3;
            ctx.font = '900 26px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText('!', sx, e.y - e.h - 24);
            ctx.fillText('!', sx, e.y - e.h - 24);
            ctx.restore();
          }

          const eBarStats = ensureEnemyRpgStats(e);
          const eCurHp = Math.max(0, Math.round(e.rpgHp ?? eBarStats.rpgMaxHp));
          const eMaxHp = Math.max(1, Math.round(eBarStats.rpgMaxHp));
          const bw = 46;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(sx - bw / 2, e.y - e.h - 16, bw, 7);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(sx - bw / 2 + 1, e.y - e.h - 15, Math.max(0, (bw - 2) * (eCurHp / eMaxHp)), 5);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx - bw / 2, e.y - e.h - 16, bw, 7);
        } else if (e.def.tier === 'small' && e._rpgInit && e.rpgHp < e.rpgMaxHp && e.rpgHp > 0 && !e.shellState) {
          const bw = 36;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(sx - bw / 2, e.y - e.h - 12, bw, 5);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(sx - bw / 2 + 1, e.y - e.h - 11, Math.max(0, (bw - 2) * (e.rpgHp / Math.max(1, e.rpgMaxHp))), 3);
        }
      }
    }

    /* ================================================================
       🛡️ 第 10 章三階「蜂巢球體魔法護盾」離屏快取（Offscreen Canvas Cache）
       每種稀有度（N 翡翠綠／SR 賽博冰藍／SSR 聖光璀璨金＋符文環）僅預先烘焙一次，
       戰鬥中每人每幀僅需 1 次 drawImage()，多人連線 10 人同盾耗時 < 0.1ms！
       ================================================================ */
    const _ch10MagicShieldCache = {};
    function getCh10MagicShieldSprite(key) {
      if (_ch10MagicShieldCache[key]) return _ch10MagicShieldCache[key];
      const size = (key === 'SSR_RING') ? 196 : 180;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      if (key === 'SSR_RING') {
        // 傳說級專屬：外圈逆向旋轉聖光符文環
        const rOut = 90;
        g.save();
        g.translate(cx, cy);
        g.strokeStyle = 'rgba(254, 240, 138, 0.78)';
        g.lineWidth = 2.4;
        for (let a = 0; a < 6; a++) {
          const ang0 = (a * Math.PI) / 3 + 0.08;
          const ang1 = ang0 + Math.PI / 3 - 0.22;
          g.beginPath();
          g.arc(0, 0, rOut, ang0, ang1);
          g.stroke();
          // 節點菱形聖光晶體
          const mx = Math.cos(ang0 - 0.04) * rOut;
          const my = Math.sin(ang0 - 0.04) * rOut;
          g.save();
          g.translate(mx, my);
          g.rotate(ang0 - 0.04);
          g.fillStyle = '#fef08a';
          g.beginPath();
          g.moveTo(4.5, 0); g.lineTo(0, 3); g.lineTo(-4.5, 0); g.lineTo(0, -3);
          g.closePath();
          g.fill();
          g.restore();
        }
        g.restore();
        _ch10MagicShieldCache[key] = c;
        return c;
      }

      const themes = {
        N:   { hexR: 11.2, rgb: '74, 222, 128',  coreRgb: '187, 247, 208', rimRgb: '34, 197, 94',   edgeAlpha: 0.74 },
        SR:  { hexR: 9.4,  rgb: '34, 211, 238',  coreRgb: '207, 250, 254', rimRgb: '6, 182, 212',   edgeAlpha: 0.90 },
        SSR: { hexR: 8.8,  rgb: '250, 204, 21',  coreRgb: '254, 249, 195', rimRgb: '245, 158, 11',  edgeAlpha: 0.95 }
      };
      const th = themes[key] || themes.N;
      const R = 82;

      // 1) 球體外圍柔和光暈＋中心通透漸層（完全不遮擋主角！）
      const bg = g.createRadialGradient(cx, cy, R * 0.45, cx, cy, R + 5);
      bg.addColorStop(0, `rgba(${th.rgb}, 0.00)`);
      bg.addColorStop(0.62, `rgba(${th.rgb}, 0.05)`);
      bg.addColorStop(0.86, `rgba(${th.rgb}, 0.24)`);
      bg.addColorStop(0.96, `rgba(${th.coreRgb}, 0.48)`);
      bg.addColorStop(1, `rgba(${th.rimRgb}, 0.00)`);
      g.fillStyle = bg;
      g.beginPath();
      g.arc(cx, cy, R + 5, 0, Math.PI * 2);
      g.fill();

      // 2) 3D 球面透視蜂巢六角網格（邊緣壓縮＋菲涅爾漸強發光，致敬 Magic Shield 立體感！）
      g.save();
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.clip();

      const hr = th.hexR;
      const dxStep = hr * 1.62;
      const dyStep = hr * 1.42;
      for (let row = -12; row <= 12; row++) {
        for (let col = -12; col <= 12; col++) {
          const px = col * dxStep + (Math.abs(row) % 2 === 1 ? dxStep * 0.5 : 0);
          const py = row * dyStep;
          const dist = Math.hypot(px, py);
          if (dist > R * 0.98) continue;

          const nr = dist / R; // 0(中心) ~ 1(球緣)
          // 菲涅爾透明曲線：中心極淡、邊緣清晰密集發光
          const fresnel = 0.05 + Math.pow(nr, 1.55) * th.edgeAlpha;
          // 球面透視壓縮：越靠邊緣沿徑向越扁
          const radScale = Math.max(0.30, Math.sqrt(Math.max(0, 1 - nr * nr * 0.94)));
          const ang = Math.atan2(py, px);
          const cellR = hr * (0.48 + nr * 0.26);

          g.save();
          g.translate(cx + px, cy + py);
          g.rotate(ang);
          g.scale(radScale, 1);

          // 六角外框
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const ka = (k * Math.PI) / 3;
            const vx = Math.cos(ka) * cellR;
            const vy = Math.sin(ka) * cellR;
            if (k === 0) g.moveTo(vx, vy);
            else g.lineTo(vx, vy);
          }
          g.closePath();
          g.fillStyle = `rgba(${th.rgb}, ${(fresnel * 0.34).toFixed(3)})`;
          g.fill();
          g.strokeStyle = `rgba(${th.coreRgb}, ${(fresnel * 0.88).toFixed(3)})`;
          g.lineWidth = key === 'N' ? 1.15 : 1.35;
          g.stroke();

          // 六角中心發光核心點（營造科技蜂巢光點質感）
          g.fillStyle = `rgba(${th.coreRgb}, ${(fresnel * 0.92).toFixed(3)})`;
          g.beginPath();
          g.arc(0, 0, Math.max(1.1, cellR * 0.24), 0, Math.PI * 2);
          g.fill();

          g.restore();
        }
      }
      g.restore();

      // 3) 球體外緣高光輪廓線
      g.strokeStyle = `rgba(${th.coreRgb}, ${key === 'N' ? 0.55 : 0.78})`;
      g.lineWidth = key === 'SSR' ? 2.4 : 1.8;
      g.beginPath();
      g.arc(cx, cy, R - 1, 0, Math.PI * 2);
      g.stroke();

      _ch10MagicShieldCache[key] = c;
      return c;
    }

    function drawCh10MagicShieldForPlayer(p, dims, nowSec, isGhostRemote, skipHeavyRemote) {
      if (!p || p.koPlaying || p.inBubble) return;
      if (typeof isContraStage !== 'function' || !isContraStage()) return;
      let arVis = null;
      if (!p.isRemote) {
        if (typeof getEquippedCh10Armor === 'function') arVis = getEquippedCh10Armor(currentStudent);
      } else if (p.ch10ArmorId && typeof CH10_ARMOR_BY_ID !== 'undefined') {
        arVis = CH10_ARMOR_BY_ID[p.ch10ArmorId] || null;
      }
      if (!arVis) return;

      const rarity = arVis.rarity || 'N';
      const spr = getCh10MagicShieldSprite(rarity);
      if (!spr) return;

      const hitFlash = Math.max(0, Number(p.armorHitFlash || 0));
      if (hitFlash > 0) p.armorHitFlash = Math.max(0, hitFlash - 0.016);

      const baseDia = Math.max(dims.w, dims.h) * (rarity === 'SSR' ? 1.36 : (rarity === 'SR' ? 1.30 : 1.24));
      const pulse = 1 + Math.sin(nowSec * (rarity === 'SSR' ? 5.2 : 4.0) + (p.slot || 0)) * 0.025 + hitFlash * 0.14;
      const drawSize = baseDia * pulse;
      const centerY = -dims.h * 0.52;
      const rotSpeed = rarity === 'SSR' ? 0.42 : (rarity === 'SR' ? 0.28 : 0.16);
      const baseAlpha = p.isRemote ? (isGhostRemote ? 0.34 : 0.62) : (rarity === 'N' ? 0.78 : 0.90);

      ctx.save();
      ctx.translate(0, centerY);
      ctx.globalAlpha = Math.min(1, baseAlpha + hitFlash * 0.4);
      ctx.rotate(nowSec * rotSpeed);
      ctx.drawImage(spr, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.restore();

      // SSR 傳說防具專屬：外圈逆向旋轉聖光符文環（超多人派對遠端自動略過保 60 FPS）
      if (rarity === 'SSR' && !(p.isRemote && skipHeavyRemote)) {
        const ringSpr = getCh10MagicShieldSprite('SSR_RING');
        if (ringSpr) {
          const ringSize = drawSize * 1.08;
          ctx.save();
          ctx.translate(0, centerY);
          ctx.globalAlpha = p.isRemote ? (isGhostRemote ? 0.28 : 0.52) : 0.85;
          ctx.rotate(-nowSec * 0.65);
          ctx.drawImage(ringSpr, -ringSize * 0.5, -ringSize * 0.5, ringSize, ringSize);
          ctx.restore();
        }
      }

      // 受擊減傷瞬間：護盾閃白能量波紋
      if (hitFlash > 0.02) {
        ctx.save();
        ctx.translate(0, centerY);
        ctx.strokeStyle = arVis.color || '#ffffff';
        ctx.globalAlpha = Math.min(0.95, hitFlash * 2.2);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, drawSize * (0.48 + (0.40 - hitFlash) * 0.32), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }


    function drawStage12SlugBody(v, sx, sy, nowSec, atkAnimTimer = 0) {
      const A = window._w12Assets || {};
      const vibY = (v.mounted && Math.abs(v.wheelPhase) > 0) ? Math.sin(nowSec * 34) * 1.6 : 0;
      const drawW = v.w || 248;
      const drawH = v.h || 156;
      // 接地厚重陰影（讓巨型裝甲車壓迫感滿分！）
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4, drawW * 0.42, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(sx, sy + vibY);
      if (v.flash > 0) ctx.filter = 'brightness(2.0)';
      // slug_tank_1x4.png 原圖砲口朝左，因此向右 (v.facing > 0) 時需水平翻轉！
      const hasSheet = !!(A.slugTank && A.slugTank.complete && A.slugTank.naturalWidth > 0);
      if (hasSheet) {
        if (v.facing > 0) ctx.scale(-1, 1);
        // 向下微調 16% 抵消去背圖底部留白，讓履帶穩穩踩在鐵橋橋面上
        const padSink = Math.round(drawH * 0.16);
        drawStage12_1Sprite1x4(A.slugTank, Math.floor(Math.abs(v.wheelPhase)) % 4, 0, padSink, drawW, drawH, false, 0);
      } else {
        if (v.facing < 0) ctx.scale(-1, 1);
        const sc = drawW / 132;
        ctx.scale(sc, sc);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-62, -32, 124, 32, 14);
        else ctx.rect(-62, -32, 124, 32);
        ctx.fill(); ctx.stroke();
        for (let wi = -2; wi <= 2; wi++) {
          ctx.fillStyle = '#64748b';
          ctx.beginPath(); ctx.arc(wi * 22, -16, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath(); ctx.arc(wi * 22 + Math.cos(v.wheelPhase) * 4, -16 + Math.sin(v.wheelPhase) * 4, 3, 0, Math.PI * 2); ctx.fill();
        }
        const bodyG = ctx.createLinearGradient(0, -82, 0, -28);
        bodyG.addColorStop(0, '#e2e8f0');
        bodyG.addColorStop(0.55, '#94a3b8');
        bodyG.addColorStop(1, '#475569');
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-50, -78, 96, 50, [24, 28, 8, 8]);
        else ctx.rect(-50, -78, 96, 50);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(4, -70, 32, 20, 8);
        else ctx.rect(4, -70, 32, 20);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(34, -64, 42, 14);
        ctx.strokeRect(34, -64, 42, 14);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(72, -66, 10, 18);
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌻', -14, -46);
      }
      ctx.restore();

      // 射擊時雙管砲口電光藍高能火光（呼應裝甲車藍色長條子彈）
      if (atkAnimTimer > 0.04) {
        ctx.save();
        const fDir = v.facing >= 0 ? 1 : -1;
        const muzX = sx + fDir * (drawW * 0.43);
        const muzY = sy - drawH * 0.44 + vibY;
        const flashLen = 24 + Math.random() * 10;
        const mGrad = ctx.createRadialGradient(muzX, muzY, 2, muzX, muzY, 24);
        mGrad.addColorStop(0, 'rgba(230, 255, 255, 0.96)');
        mGrad.addColorStop(0.45, 'rgba(0, 200, 255, 0.78)');
        mGrad.addColorStop(1, 'rgba(0, 102, 255, 0)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.ellipse(muzX + fDir * 6, muzY, flashLen, 13 + Math.random() * 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath(); ctx.arc(muzX, muzY, 8 + Math.random() * 3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    function drawPlayerInSlugVehicle(p, v, sx, nowSec) {
      const drawW = v.w || 248;
      const drawH = v.h || 156;
      const sy = v.y;
      const facing = v.facing >= 0 ? 1 : -1;
      const vibY = (Math.abs(p.vx || 0) > 10) ? Math.sin(nowSec * 34) * 1.5 : Math.sin(nowSec * 10) * 0.6;
      const hk = p.hero ? p.hero.key : 'hero1';

      // 砲塔頂部敞開艙口座標（緊貼裝甲車砲塔頂面，絕不懸空！）
      const hatchX = sx - facing * (drawW * 0.045);
      const hatchY = sy - drawH * 0.49 + vibY;

      ctx.save();
      if (p.invulnTimer > 0 && !p.quizShield && Math.floor(nowSec * 16) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      // 1. 【後層】將英雄縮小至約 64% 並深埋進砲塔艙口，只露出頭部與領口
      ctx.save();
      ctx.translate(hatchX, hatchY);
      // 裁切底線落在砲塔實體內部 (y = +10)，由前方裝甲車身自然遮擋下半身，無生硬切線
      ctx.beginPath();
      ctx.rect(-34, -56, 68, 66);
      ctx.clip();

      const standSh = (typeof spriteCache !== 'undefined' && spriteCache.stand && spriteCache.stand[hk]) ? spriteCache.stand[hk] : null;
      const avImg = (typeof spriteCache !== 'undefined' && spriteCache.avatars && spriteCache.avatars[hk]) ? spriteCache.avatars[hk] : null;
      if (standSh && standSh.frames && standSh.frames.length) {
        const fr = standSh.frames[Math.floor(nowSec * 5) % standSh.frames.length] || standSh.frames[0];
        const heroH = 74;
        const heroW = Math.max(38, heroH * (fr.sw / Math.max(1, fr.sh)));
        ctx.save();
        ctx.scale(facing, 1);
        ctx.drawImage(standSh.img, fr.sx, fr.sy, fr.sw, fr.sh, -heroW * 0.5, -34, heroW, heroH);
        ctx.restore();
      } else if (avImg && avImg.complete && avImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, -18, 17, 0, Math.PI * 2);
        ctx.clip();
        ctx.scale(facing, 1);
        ctx.drawImage(avImg, -17, -35, 34, 34);
        ctx.restore();
      }
      ctx.restore();

      // 2. 【中層】繪製重裝裝甲車車身（自然包覆英雄下半身）
      drawStage12SlugBody(v, sx, sy, nowSec, p.atkAnimTimer || 0);

      // 3. 【前景艙口框】在英雄胸口前方補畫軍綠金屬艙口護框＋鉚釘，營造穩穩坐進車內的立體感
      ctx.save();
      ctx.translate(hatchX, hatchY + 1);
      // 艙口內側暗影
      ctx.fillStyle = 'rgba(15, 23, 12, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 21, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // 軍綠弧形金屬艙口邊框（對齊像素坦克色系）
      const rimGrad = ctx.createLinearGradient(0, -4, 0, 7);
      rimGrad.addColorStop(0, '#8ea365');
      rimGrad.addColorStop(0.45, '#5b6c3e');
      rimGrad.addColorStop(1, '#364223');
      ctx.fillStyle = rimGrad;
      ctx.strokeStyle = '#1b2211';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-23, -3, 46, 9, [4, 4, 5, 5]);
      else ctx.rect(-23, -3, 46, 9);
      ctx.fill();
      ctx.stroke();
      // 艙口上緣反光與 3 顆小鉚釘
      ctx.fillStyle = 'rgba(217, 236, 178, 0.55)';
      ctx.fillRect(-19, -2, 38, 2);
      ctx.fillStyle = '#242d17';
      [-15, 0, 15].forEach((rx) => {
        ctx.beginPath();
        ctx.arc(rx, 2.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // 4. 【頂層】裝甲耐久血條＋駕駛中標籤
      ctx.save();
      const barY = sy - drawH * 0.88;
      for (let hpI = 0; hpI < v.maxHp; hpI++) {
        ctx.fillStyle = hpI < v.hp ? '#4ade80' : 'rgba(15,23,42,0.78)';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(sx - 50 + hpI * 26, barY, 22, 9);
        ctx.strokeRect(sx - 50 + hpI * 26, barY, 22, 9);
      }
      ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      const drvTag = `🚜 ${p.hero ? p.hero.name : '英雄'} 駕駛中`;
      ctx.strokeText(drvTag, sx, barY - 8);
      ctx.fillStyle = '#fde047';
      ctx.fillText(drvTag, sx, barY - 8);
      ctx.restore();

      ctx.restore();
    }

    function drawPlayer(nowSec) {
      for (const p of players) {
        if (!p || p._hiddenInCutscene124) continue;
        const sx = p.x - camX;
        if ((currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) && typeof drawStage13Fighter === 'function') {
          if (!p.dead && !p.koPlaying && !p.inBubble && p.hp > 0) drawStage13Fighter(p, sx, nowSec);
          continue;
        }
        if (p.inSlugVehicle && !p.inBubble && !p.koPlaying && typeof contraState !== 'undefined' && contraState && contraState.stage12) {
          const v12 = contraState.stage12.isEscape124
            ? { w: 236, h: 148, y: p.y, facing: p.facing, wheelPhase: nowSec * 14, mounted: true, flash: 0 }
            : (contraState.stage12.vehicle && contraState.stage12.vehicle.alive ? contraState.stage12.vehicle : null);
          if (v12) {
            drawPlayerInSlugVehicle(p, v12, sx, nowSec);
            continue;
          }
        }
        const dims = getPlayerDims(p);

        const sinkPx = (!p.inBubble && !p.koPlaying) ? (FOOT_GROUND_SINK * (p.spTimer > 0 ? 1.4 : 1)) : 0;
        // 腳底接地陰影（讓人物有穩穩踩在草地與跑道上的立體感）
        if (!p.inBubble && !p.koPlaying && p.y <= GROUND_Y + 8) {
          const heightAboveGround = Math.max(0, GROUND_Y - p.y);
          const shadowScale = Math.max(0.25, 1 - heightAboveGround / 260);
          ctx.save();
          ctx.fillStyle = `rgba(15, 23, 42, ${0.34 * shadowScale})`;
          ctx.beginPath();
          ctx.ellipse(sx, GROUND_Y + 3, dims.w * 0.46 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const isMassGhost = !!(p.isRemote && typeof isPartyStage === 'function' && isPartyStage() && players.length > 4);
        const isGhostRemote = !!(p.isRemote && (typeof ghostRemoteTeammates === 'undefined' ? isMassGhost : ghostRemoteTeammates));
        // 繪製黃金覺醒高速殘影（位於本體後方；20人派對大亂鬥時隱藏遠端殘影以保流暢）
        if (!isMassGhost && p.afterimages && p.afterimages.length > 0 && !p.inBubble && !p.koPlaying) {
          for (const ai of p.afterimages) {
            const asx = ai.x - camX;
            if (asx < -180 || asx > VIEW_W + 180) continue;
            ctx.save();
            ctx.globalAlpha = Math.max(0, ai.alpha * (ai.tint ? 0.68 : 0.55));
            ctx.translate(asx, ai.y + ai.sinkPx);
            ctx.scale(ai.facing, 1);
            if (ai.tint || !IS_MOBILE_BROWSER) {
              ctx.shadowColor = ai.color || '#fde047';
              ctx.shadowBlur = ai.tint ? (IS_MOBILE_BROWSER ? 10 : 20) : 16;
            }
            const frAi = ai.sheet && ai.sheet.frames[ai.fIdx];
            if (frAi) {
              ctx.drawImage(ai.sheet.img, frAi.sx, frAi.sy, frAi.sw, frAi.sh, -ai.drawW / 2, -ai.drawH, ai.drawW, ai.drawH);
            }
            ctx.restore();
          }
        }

        ctx.save();
        if (isGhostRemote) ctx.globalAlpha = 0.55;
        ctx.translate(sx, p.y + sinkPx);

        if (p.invulnTimer > 0 && !p.quizShield && Math.floor(nowSec * 16) % 2 === 0) {
          ctx.globalAlpha = 0.45;
        }

        if (p.quizShield && !p.inBubble && !p.koPlaying) {
          const qPulse = 1 + Math.sin(nowSec * 8) * 0.05;
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, -dims.h * 0.5, dims.w * 0.85 * qPulse, dims.h * 0.68 * qPulse, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeText('📝 答題無敵中', 0, -dims.h - 46);
          ctx.fillText('📝 答題無敵中', 0, -dims.h - 46);
          ctx.restore();
        }

        if (p.spTimer > 0) {
          // 動態雙層黃金覺醒氣場環＋腳下能量光暈
          const pulse = 1 + Math.sin(nowSec * 14) * 0.07;
          const auraGrad = ctx.createRadialGradient(0, -dims.h * 0.5, dims.w * 0.15, 0, -dims.h * 0.5, Math.max(dims.w, dims.h) * 0.92);
          auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
          auraGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.16)');
          auraGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.ellipse(0, -dims.h * 0.5, dims.w * 1.05 * pulse, dims.h * 0.78 * pulse, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.ellipse(0, -dims.h * 0.5, dims.w * 0.84 * pulse, dims.h * 0.64 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = p.hero.color || '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([10, 8]);
          ctx.lineDashOffset = -nowSec * 90;
          ctx.beginPath();
          ctx.ellipse(0, -dims.h * 0.5, dims.w * 0.95, dims.h * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (p.powerState === 2) {
          ctx.strokeStyle = 'rgba(249,115,22,0.85)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(0, -dims.h * 0.5, dims.w * 0.65, dims.h * 0.58, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (p.hasShield) {
          ctx.strokeStyle = 'rgba(56,189,248,0.9)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, -dims.h * 0.5, Math.max(dims.w, dims.h) * 0.62, 0, Math.PI * 2);
          ctx.stroke();
        }

        const hk = p.hero.key;
        let sheet = null;
        let fIdx = 0;
        let usingSwimSprite = false;
        let usingCrouchSprite = false;
        let usingJumpSprite = false;

        if (p.koPlaying && spriteCache.ko[hk]) {
          sheet = spriteCache.ko[hk];
          fIdx = Math.min(3, Math.floor((1 - Math.max(0, p.koTimer / 0.9)) * 4));
        } else if ((p.ultBurstTimer > 0 || (p.spTimer > 0 && (hk === 'hero5' || (hk === 'hero13' && Math.abs(p.vx) > 120)))) && spriteCache.super[hk]) {
          // 方案一：一般英雄僅在必殺爆發 0.72 秒內單次播放 _super.png（起手→衝擊→爆氣→定格），播完切回正常動作＋覺醒殘影！
          // 佑佑（hero5）維持高速旋轉；宸（hero13）高速奔跑時維持雷電音爆衝刺英姿（第2～4格循環）
          sheet = spriteCache.super[hk];
          if (hk === 'hero5' && p.ultBurstTimer <= 0) {
            fIdx = Math.floor(nowSec * 16) % 4;
          } else if (hk === 'hero13' && p.ultBurstTimer <= 0) {
            fIdx = 1 + (Math.floor(nowSec * 14) % 3);
          } else {
            const prog = 1 - Math.max(0, p.ultBurstTimer) / Math.max(0.1, p.ultBurstDuration || 0.72);
            if (prog < 0.22) fIdx = 0;
            else if (prog < 0.46) fIdx = 1;
            else if (prog < 0.72) fIdx = 2;
            else fIdx = 3; // 最後 0.2 秒霸氣定格收招
          }
        } else if ((p.pkHadouAnimTimer || 0) > 0 && typeof getPkHeroPoseSheet === 'function' && getPkHeroPoseSheet(hk, 'hadou')) {
          sheet = getPkHeroPoseSheet(hk, 'hadou');
          const hDur = Math.max(0.2, p.pkHadouAnimDur || 0.68);
          const prog = Math.max(0, Math.min(0.99, 1 - Math.max(0, p.pkHadouAnimTimer) / hDur));
          // 非線性節奏：0~14%蓄力1 -> 14~26%蓄力2 -> 26~54%爆掌發波 -> 54~100%定格收招
          const rawIdx = prog < 0.14 ? 0 : (prog < 0.26 ? 1 : (prog < 0.54 ? 2 : 3));
          fIdx = Math.min(sheet.frames.length - 1, rawIdx);
        } else if ((p.pkShoryuTimer || 0) > 0 && typeof getPkHeroPoseSheet === 'function' && getPkHeroPoseSheet(hk, 'shoryu')) {
          sheet = getPkHeroPoseSheet(hk, 'shoryu');
          const sDur = Math.max(0.2, p.pkShoryuDur || 0.72);
          const prog = Math.max(0, Math.min(0.99, 1 - Math.max(0, p.pkShoryuTimer) / sDur));
          // 非線性節奏：0~12%低蹲蓄力 -> 12~34%升拳起飛 -> 34~68%烈焰衝天 -> 68~100%高空定格
          const rawIdx = prog < 0.12 ? 0 : (prog < 0.34 ? 1 : (prog < 0.68 ? 2 : 3));
          fIdx = Math.min(sheet.frames.length - 1, rawIdx);
        } else if (p.atkAnimTimer > 0 && spriteCache.atkr[hk]) {
          sheet = spriteCache.atkr[hk];
          fIdx = Math.min(3, Math.floor((1 - p.atkAnimTimer / 0.28) * 4));
        } else if (inUnderwaterSection && spriteCache.swim[hk]) {
          sheet = spriteCache.swim[hk];
          fIdx = Math.floor(p.swimAnimTime || 0) % 4;
          usingSwimSprite = true;
        } else if (!p.onGround && !p.inBubble && gameState !== 'flag' && spriteCache.jump[hk]) {
          sheet = spriteCache.jump[hk];
          // 依垂直速度對應 1x4 跳躍連續動作：起跳蓄力(0) → 上升(1) → 滯空頂點(2) → 下墜準備落地(3)
          if (p.vy < -560) fIdx = 0;
          else if (p.vy < -180) fIdx = 1;
          else if (p.vy <= 180) fIdx = 2;
          else fIdx = 3;
          usingJumpSprite = true;
        } else if (p.crouching && spriteCache.crouch[hk]) {
          sheet = spriteCache.crouch[hk];
          // 1×2 蹲下精靈圖：前 0.11 秒播放第 0 格（彎膝下蹲過渡），接著定格在最後一格（完全蹲穩），長按不再上下抖動
          const lastCrouchIdx = Math.max(0, sheet.frames.length - 1);
          fIdx = (p.crouchAnimTime || 0) < 0.65 ? 0 : lastCrouchIdx;
          usingCrouchSprite = true;
        } else {
          const isAutoWalking = (gameState === 'flag' && flagAnim.phase === 'walk') || (gameState === 'castleEnd' && castleEnding.phase === 'walk');
          const isMoving = Math.abs(p.vx) > 15 || isAutoWalking;
          if (!isMoving && p.onGround && !p.crouching && spriteCache.stand[hk]) {
            sheet = spriteCache.stand[hk];
            fIdx = Math.floor(nowSec * 5.2) % Math.max(1, sheet.frames.length);
          } else if (spriteCache.run[hk]) {
            sheet = spriteCache.run[hk];
            fIdx = isMoving ? (Math.floor(p.runTime) % 4) : 0;
          } else if (spriteCache.stand[hk]) {
            sheet = spriteCache.stand[hk];
            fIdx = Math.floor(nowSec * 5.2) % Math.max(1, sheet.frames.length);
          }
        }

        const standDims = getPlayerDims(p, true);
        const cLerp = (usingCrouchSprite || usingSwimSprite || usingJumpSprite) ? 0 : (p.crouchLerp || 0);
        const scaleX = p.facing * (1 + cLerp * 0.22);
        const scaleY = 1 - cLerp * 0.46;
        let crouchDrawH = standDims.h * 0.92;
        if (usingCrouchSprite && sheet && sheet.frames && sheet.frames[fIdx]) {
          const cFr = sheet.frames[fIdx];
          const cRefH = Math.max(1, sheet.maxFrameH || cFr.sh);
          const cRatio = Math.max(0.62, Math.min(1.0, cFr.sh / cRefH));
          crouchDrawH = standDims.h * 1.06 * cRatio;
        }
        if (p.crouching && (sheet === spriteCache.run[hk] || sheet === spriteCache.stand[hk])) {
          fIdx = 0;
        }

        // 戰衣光效：腳底立體旋轉魔法陣＋上升極光光點（絕不遮擋主角與翅膀！）
        const _skipHeavyRemoteCos = !!(p.isRemote && typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode());
        if (!_skipHeavyRemoteCos && p.cosmetics && p.cosmetics.style && !p.koPlaying && !p.inBubble && p.spTimer <= 0) {
          const stId = p.cosmetics.style;
          ctx.save();
          const stPulse = 1 + Math.sin(nowSec * 5.2) * 0.04;
          const rx = dims.w * 0.92 * stPulse;
          const ry = Math.max(12, dims.w * 0.26 * stPulse);
          const footY = -4;
          const hue = (nowSec * 120) % 360;

          let cMain = '#38bdf8', cSub = '#bae6fd', cGlow = 'rgba(56, 189, 248, 0.34)';
          if (stId === 'style_prism') {
            cMain = `hsl(${hue}, 95%, 70%)`;
            cSub = `hsl(${(hue + 90) % 360}, 95%, 75%)`;
            cGlow = `hsla(${hue}, 95%, 68%, 0.34)`;
          } else if (stId === 'style_gold') {
            cMain = '#fde047';
            cSub = '#f59e0b';
            cGlow = 'rgba(250, 204, 21, 0.38)';
          } else if (stId === 'style_xmas') {
            cMain = '#ef4444';
            cSub = '#4ade80';
            cGlow = 'rgba(250, 204, 21, 0.34)';
          } else if (stId === 'style_phoenix') {
            cMain = `hsl(${(nowSec * 160) % 360}, 98%, 62%)`;
            cSub = '#fde047';
            cGlow = 'rgba(249, 115, 22, 0.48)';
          }

          // 1. 腳底柔和發光底座（lighter 混色更有神裝高級感）
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const footGrad = ctx.createRadialGradient(0, footY, rx * 0.1, 0, footY, rx * 1.15);
          footGrad.addColorStop(0, cGlow);
          footGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = footGrad;
          ctx.beginPath();
          ctx.ellipse(0, footY, rx * 1.15, ry * 1.35, 0, 0, Math.PI * 2);
          ctx.fill();

          // 2. 腳底立體透視旋轉魔法陣（外環＋內符文環）
          ctx.strokeStyle = cMain;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([12, 8]);
          ctx.lineDashOffset = -nowSec * 52;
          ctx.beginPath();
          ctx.ellipse(0, footY, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = cSub;
          ctx.lineWidth = 2.0;
          ctx.lineDashOffset = nowSec * 40 + 6;
          ctx.beginPath();
          ctx.ellipse(0, footY, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // 3. 身旁緩緩上升的極光星點（從腳底魔法陣升起）
          const moteCount = (stId === 'style_gold' || stId === 'style_xmas') ? 6 : 4;
          for (let k = 0; k < moteCount; k++) {
            const prog = ((nowSec * 0.65 + k / moteCount) % 1);
            const ang = nowSec * 2.1 + k * ((Math.PI * 2) / moteCount);
            const mx = Math.cos(ang) * rx * (0.78 + 0.18 * Math.sin(prog * Math.PI));
            const my = footY - prog * dims.h * 1.08;
            const alpha = Math.sin(prog * Math.PI) * 0.92;
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.fillStyle = (k % 3 === 0) ? '#fde047' : ((k % 3 === 1) ? cMain : cSub);
            ctx.beginPath();
            ctx.arc(mx, my, 2.4 + (1 - prog) * 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.restore();
        }

        // 背飾／華麗羽翼與披風（高錨點肩胛骨展開＋跳躍張翼＋背後柔光聖光暈）
        if (p.cosmetics && p.cosmetics.back && !p.hasWings && !p.koPlaying) {
          const bkId = p.cosmetics.back;
          const bkImg = getCosmeticOptionalSprite(bkId);
          const isWingArt = (bkId === 'back_starwing' || bkId === 'back_rainbow' || bkId === 'back_phoenix');
          const isCapeArt = (bkId === 'back_xmas' || bkId === 'back_cape');
          const targetSpread = (!p.onGround && !p.inBubble) ? 1.18 : 1.0;
          p._wingSpread = (p._wingSpread ?? 1.0) + (targetSpread - (p._wingSpread ?? 1.0)) * 0.18;
          const breathX = 1 + Math.sin(nowSec * (p.onGround ? 4.2 : 12.5)) * (p.onGround ? 0.045 : 0.09);
          const wingBob = Math.sin(nowSec * (p.onGround ? 4.2 : 12.5)) * (isWingArt ? 4.5 : 2.5);

          ctx.save();
          // 肩胛骨高錨點：對齊角色視覺上背與雙肩（避免因物理碰撞箱高度較矮而偏低）
          const bkY = usingCrouchSprite
            ? (-crouchDrawH * (isWingArt ? 0.72 : 0.60))
            : (-standDims.h * (isWingArt ? 0.94 : (isCapeArt ? 0.78 : 0.76)) * (1 - cLerp * 0.34));
          const bkX = isWingArt ? 0 : (-p.facing * (standDims.w * (isCapeArt ? 0.14 : 0.24)));
          ctx.translate(bkX, bkY + wingBob);

          // 背後柔光聖光暈（手機也能流暢呈現，讓背飾從深色樹林背景中瞬間跳出來）
          if (!_skipHeavyRemoteCos && (isWingArt || bkId === 'back_xmas')) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const haloR = standDims.h * (isWingArt ? 0.95 : 0.72);
            const hGrad = ctx.createRadialGradient(0, 0, haloR * 0.08, 0, 0, haloR);
            if (bkId === 'back_starwing') {
              hGrad.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
              hGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
              hGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            } else if (bkId === 'back_rainbow') {
              const rHue = (nowSec * 90) % 360;
              hGrad.addColorStop(0, `hsla(${rHue}, 95%, 72%, 0.46)`);
              hGrad.addColorStop(0.55, `hsla(${(rHue + 110) % 360}, 95%, 65%, 0.18)`);
              hGrad.addColorStop(1, 'rgba(0,0,0,0)');
            } else {
              hGrad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
              hGrad.addColorStop(0.55, 'rgba(239, 68, 68, 0.18)');
              hGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            }
            ctx.fillStyle = hGrad;
            ctx.beginPath();
            ctx.arc(0, 0, haloR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.scale(p.facing * (isWingArt ? (p._wingSpread * breathX) : 1), isWingArt ? (1 + (p._wingSpread - 1) * 0.35) : 1);
          if (bkImg) {
            const bh = standDims.h * (isWingArt ? 1.62 : (isCapeArt ? 1.22 : 0.88));
            const bw = bh * (bkImg.width / Math.max(1, bkImg.height));
            if ((isWingArt || bkId === 'back_xmas') && !IS_MOBILE_BROWSER) {
              ctx.shadowColor = bkId === 'back_starwing'
                ? 'rgba(250, 204, 21, 0.85)'
                : (bkId === 'back_xmas' ? 'rgba(254, 240, 138, 0.75)' : 'rgba(56, 189, 248, 0.8)');
              ctx.shadowBlur = 18;
            }
            ctx.drawImage(bkImg, -bw / 2, -bh / 2, bw, bh);
          } else if (bkId === 'back_leaf') {
            const wave = Math.sin(nowSec * (Math.abs(p.vx) > 25 ? 12 : 4)) * 5;
            ctx.fillStyle = '#22c55e';
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.quadraticCurveTo(-p.facing * 26, 2 + wave * 0.4, -p.facing * 32, 26 + wave);
            ctx.lineTo(-p.facing * 6, 28 + wave * 0.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#bbf7d0';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-p.facing * 4, -2);
            ctx.lineTo(-p.facing * 20, 18 + wave * 0.6);
            ctx.stroke();
          } else if (bkId === 'back_shell') {
            ctx.fillStyle = '#16a34a';
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(-p.facing * 4, 6, 17, 22, p.facing * 0.12, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#86efac';
            ctx.beginPath();
            ctx.ellipse(-p.facing * 6, 4, 9, 13, p.facing * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(-p.facing * 4, 6, 17, 22, p.facing * 0.12, -0.8, 0.8);
            ctx.stroke();
          } else if (bkId === 'back_pencil') {
            ctx.save();
            ctx.rotate(-p.facing * 0.55);
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-7, -30, 14, 48, 3);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(-7, -36, 14, 8);
            ctx.strokeRect(-7, -36, 14, 8);
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.moveTo(-7, 18); ctx.lineTo(7, 18); ctx.lineTo(0, 32); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(-2.5, 27); ctx.lineTo(2.5, 27); ctx.lineTo(0, 32); ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else if (bkId === 'back_cloud') {
            const cbob = Math.sin(nowSec * 5) * 3;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(-p.facing * 12, 6 + cbob, 12, 0, Math.PI * 2);
            ctx.arc(-p.facing * 2, -2 + cbob, 14, 0, Math.PI * 2);
            ctx.arc(p.facing * 9, 6 + cbob, 11, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (bkId === 'back_bag') {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(-18, -16, 22, 28, 7);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-14, -4, 14, 10);
          } else if (bkId === 'back_cape') {
            const wave = Math.sin(nowSec * (Math.abs(p.vx) > 30 ? 15 : 5)) * 6;
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(4, -18);
            ctx.quadraticCurveTo(-24, -6 + wave * 0.5, -34, 24 + wave);
            ctx.lineTo(-8, 28 + wave * 0.6);
            ctx.lineTo(6, -6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          } else if (bkId === 'back_xmas') {
            const wave = Math.sin(nowSec * (Math.abs(p.vx) > 30 ? 15 : 5.5)) * 6.5;
            // 聖誕白毛領紅披風
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(4, -19);
            ctx.quadraticCurveTo(-26, -6 + wave * 0.5, -37, 25 + wave);
            ctx.lineTo(-9, 30 + wave * 0.6);
            ctx.lineTo(6, -5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 雪白毛絨滾邊
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-36, 25 + wave);
            ctx.lineTo(-9, 30 + wave * 0.6);
            ctx.stroke();
            // 背後閃耀聖誕小禮物盒
            ctx.fillStyle = '#16a34a';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-21, -12, 18, 18, 4);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-14, -12, 4, 18);
            ctx.fillRect(-21, -5, 18, 4);
          } else if (bkId === 'back_phoenix') {
            const flap = Math.sin(nowSec * (p.onGround ? 5.5 : 15)) * 0.32;
            const hueShift = (nowSec * 120) % 360;
            [-1, 1].forEach((side) => {
              ctx.save();
              ctx.scale(side, 1);
              ctx.rotate(-0.36 + flap);
              const gPhx = ctx.createLinearGradient(4, -34, 62, 24);
              gPhx.addColorStop(0, '#fef08a');
              gPhx.addColorStop(0.28, '#f97316');
              gPhx.addColorStop(0.55, '#ec4899');
              gPhx.addColorStop(0.8, `hsl(${(hueShift + 190) % 360}, 95%, 62%)`);
              gPhx.addColorStop(1, '#a855f7');
              ctx.fillStyle = gPhx;
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.ellipse(34, -14, 44, 17, -0.38, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.beginPath();
              ctx.ellipse(29, 4, 35, 13, -0.08, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.beginPath();
              ctx.ellipse(20, 20, 24, 9, 0.32, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.restore();
            });
          } else if (bkId === 'back_rainbow' || bkId === 'back_starwing') {
            const flap = Math.sin(nowSec * (p.onGround ? 5 : 14)) * 0.28;
            const isStar = (bkId === 'back_starwing');
            [-1, 1].forEach((side) => {
              ctx.save();
              ctx.scale(side, 1);
              ctx.rotate(-0.32 + flap);
              const gWing = ctx.createLinearGradient(6, -26, 52, 20);
              if (isStar) {
                gWing.addColorStop(0, '#fef08a');
                gWing.addColorStop(0.5, '#38bdf8');
                gWing.addColorStop(1, '#6366f1');
              } else {
                gWing.addColorStop(0, '#f43f5e');
                gWing.addColorStop(0.35, '#facc15');
                gWing.addColorStop(0.7, '#4ade80');
                gWing.addColorStop(1, '#38bdf8');
              }
              ctx.fillStyle = gWing;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.ellipse(28, -10, 36, 15, -0.35, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.beginPath();
              ctx.ellipse(22, 10, 26, 11, 0.2, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.restore();
            });
          }
          ctx.restore();
        }

        // 魔法翅膀（img/sheets/wing.png 1×4 動態拍翅圖層，疊加在主角背後）
        if (p.hasWings && !p.koPlaying) {
          ctx.save();
          const wSheet = spriteCache.wing;
          // 魔法翅膀高肩錨點＋霸氣展翼尺寸（對齊角色上背肩胛骨位置）
          const wBaseY = usingCrouchSprite ? (-crouchDrawH * 0.66) : (-standDims.h * 0.86 * (1 - cLerp * 0.38));
          const flapBob = (p.wingFlapTimer > 0 || !p.onGround)
            ? Math.sin((p.wingAnimTime || nowSec * 10) * 1.4) * 5
            : Math.sin(nowSec * 3.8) * 2.5;
          const backOffX = -p.facing * (standDims.w * 0.08);
          ctx.translate(backOffX, wBaseY + flapBob);
          if (wSheet && wSheet.frames && wSheet.frames.length) {
            const wIdx = Math.floor(p.wingAnimTime || (nowSec * 6)) % wSheet.frames.length;
            const wf = wSheet.frames[wIdx];
            const wingH = standDims.h * (usingCrouchSprite ? 0.98 : 1.32);
            const wingW = wingH * (wf.sw / Math.max(1, wf.sh));
            if (!IS_MOBILE_BROWSER) {
              ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
              ctx.shadowBlur = (p.wingFlapTimer > 0 || !p.onGround) ? 18 : 10;
            }
            ctx.drawImage(wSheet.img, wf.sx, wf.sy, wf.sw, wf.sh, -wingW / 2, -wingH / 2, wingW, wingH);
          } else {
            const flapAng = Math.sin(nowSec * (p.onGround ? 5 : 14)) * 0.45;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.88)';
            ctx.strokeStyle = '#0c4a6e';
            ctx.lineWidth = 2.5;
            [-1, 1].forEach((side) => {
              ctx.save();
              ctx.scale(side, 1);
              ctx.rotate(-0.35 + flapAng);
              ctx.beginPath();
              ctx.ellipse(26, -6, 30, 14, -0.25, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.restore();
            });
          }
          ctx.restore();
        }

        ctx.save();
        if (usingSwimSprite && sheet && sheet.frames[fIdx]) {
          const fr = sheet.frames[fIdx];
          const aspect = fr.sw / Math.max(1, fr.sh);
          const drawH = aspect > 1.15 ? (standDims.h * 0.84) : (standDims.h * 1.18);
          const drawW = drawH * aspect;
          const swimTilt = Math.max(-0.28, Math.min(0.28, p.vy * 0.00075));
          ctx.translate(0, -standDims.h * 0.48);
          ctx.scale(p.facing, 1);
          ctx.rotate(swimTilt);
          ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH / 2, drawW, drawH);
        } else if (sheet && sheet.frames[fIdx]) {
          ctx.scale(scaleX, scaleY);
          const fr = sheet.frames[fIdx];
          const drawH = usingCrouchSprite ? crouchDrawH : (standDims.h * 1.28);
          const drawW = drawH * (fr.sw / fr.sh);
          if (p.spTimer > 0 && !IS_MOBILE_BROWSER) {
            ctx.shadowColor = p.ultBurstTimer > 0 ? '#ffffff' : '#facc15';
            ctx.shadowBlur = p.ultBurstTimer > 0 ? 28 : 18;
          }
          ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH, drawW, drawH);
          if (p._captureAfterimage) {
            p._captureAfterimage = false;
            if (!Array.isArray(p.afterimages)) p.afterimages = [];
            p.afterimages.push({
              x: p.x, y: p.y, sinkPx,
              sheet, fIdx, facing: p.facing,
              drawW, drawH, alpha: p._pkAfterimageAlpha || 0.9,
              color: p._pkAfterimageColor || p.hero.color || '#fde047',
              decay: p._pkAfterimageDecay || 3.4,
              tint: !!p._pkAfterimageColor
            });
            const maxAi = p._pkAfterimageColor ? 7 : 5;
            if (p.afterimages.length > maxAi) p.afterimages.shift();
          }
        } else {
          ctx.scale(scaleX, scaleY);
          ctx.fillStyle = p.hero.color;
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-standDims.w / 2, -standDims.h, standDims.w, standDims.h, 12);
          ctx.fill(); ctx.stroke();
          ctx.font = `${Math.round(standDims.w * 0.65)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(p.hero.icon, 0, -standDims.h * 0.35);
        }
        ctx.restore();

        // 紙娃娃：頭飾／帽子（精準錨定在主角頭頂髮際線，絕不遮住臉部；戴竹蜻蜓時自動讓位）
        if (p.cosmetics && p.cosmetics.hat && !p.hasBamboo && !p.koPlaying) {
          const htId = p.cosmetics.hat;
          const htImg = getCosmeticOptionalSprite(htId);
          ctx.save();
          const hatY = usingCrouchSprite
            ? (-crouchDrawH * 0.96)
            : (usingSwimSprite
              ? (-standDims.h * 1.06)
              : (-standDims.h * 1.24 * (1 - cLerp * 0.44)));
          const hatBob = usingCrouchSprite ? 0 : (Math.sin(nowSec * 6) * 1.2);
          ctx.translate(0, hatY + hatBob);
          ctx.scale(p.facing, 1);
          if (htImg) {
            const isCrown = (htId === 'hat_crown');
            const tb = htImg._trimBox || { sx: 0, sy: 0, sw: htImg.width, sh: htImg.height };
            const hh = Math.max(isCrown ? 26 : 24, standDims.h * (isCrown ? 0.36 : 0.34));
            const hw = hh * (tb.sw / Math.max(1, tb.sh));
            if (isCrown && !IS_MOBILE_BROWSER) {
              ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
              ctx.shadowBlur = 14;
            }
            ctx.drawImage(htImg, tb.sx, tb.sy, tb.sw, tb.sh, -hw / 2, -hh + (isCrown ? 4 : 6), hw, hh);
          } else if (htId === 'hat_sprout') {
            const sway = Math.sin(nowSec * 7.5) * 3.5;
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 2);
            ctx.quadraticCurveTo(sway * 0.5, -10, sway, -18);
            ctx.stroke();
            ctx.fillStyle = '#4ade80';
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(sway - 8, -19, 9, 5, -0.45, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(sway + 8, -19, 9, 5, 0.45, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (htId === 'hat_cat') {
            [-12, 12].forEach((ox, idx) => {
              const s = idx === 0 ? -1 : 1;
              ctx.fillStyle = '#f8fafc';
              ctx.strokeStyle = '#334155';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(ox - 7 * s, 2);
              ctx.lineTo(ox + 2 * s, -16);
              ctx.lineTo(ox + 9 * s, 2);
              ctx.closePath();
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#f9a8d4';
              ctx.beginPath();
              ctx.moveTo(ox - 3 * s, 0);
              ctx.lineTo(ox + 2 * s, -10);
              ctx.lineTo(ox + 5 * s, 0);
              ctx.closePath();
              ctx.fill();
            });
          } else if (htId === 'hat_frog') {
            ctx.fillStyle = '#22c55e';
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, 0, 21, 9, 0, Math.PI, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            [-10, 10].forEach((ox) => {
              ctx.fillStyle = '#22c55e';
              ctx.beginPath(); ctx.arc(ox, -9, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.arc(ox, -9, 5.5, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.beginPath(); ctx.arc(ox, -9, 2.7, 0, Math.PI * 2); ctx.fill();
            });
          } else if (htId === 'hat_starclip') {
            ctx.save();
            ctx.translate(10, -6);
            ctx.rotate(Math.sin(nowSec * 5) * 0.15);
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const r = k % 2 === 0 ? 11 : 5;
              const a = (k * Math.PI) / 5 - Math.PI / 2;
              if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
          } else if (htId === 'hat_sunflower') {
            [-14, 0, 14].forEach((ox, idx) => {
              const oy = idx === 1 ? -6 : -2;
              const r = idx === 1 ? 9 : 7;
              ctx.fillStyle = '#facc15';
              ctx.strokeStyle = '#b45309';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(ox, oy, r, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#78350f';
              ctx.beginPath();
              ctx.arc(ox, oy, r * 0.48, 0, Math.PI * 2);
              ctx.fill();
            });
          } else if (htId === 'hat_headband') {
            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-20, -4, 40, 10, 4);
            ctx.fill(); ctx.stroke();
            const tailW = Math.sin(nowSec * 14) * 5;
            ctx.beginPath();
            ctx.moveTo(-18, 0);
            ctx.lineTo(-34, -4 + tailW);
            ctx.lineTo(-32, 6 + tailW);
            ctx.closePath();
            ctx.fill();
          } else if (htId === 'hat_bunny') {
            const earTilt = Math.sin(nowSec * 8) * 0.12;
            [-10, 10].forEach((ox, idx) => {
              ctx.save();
              ctx.translate(ox, -2);
              ctx.rotate((idx === 0 ? -0.18 : 0.18) + earTilt);
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = '#f472b6';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(0, -14, 6.5, 16, 0, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#f9a8d4';
              ctx.beginPath();
              ctx.ellipse(0, -13, 3.2, 10, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            });
          } else if (htId === 'hat_grad') {
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2;
            ctx.fillRect(-14, -10, 28, 12);
            ctx.beginPath();
            ctx.moveTo(-24, -10);
            ctx.lineTo(0, -20);
            ctx.lineTo(24, -10);
            ctx.lineTo(0, -2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(18, -9);
            ctx.lineTo(22, 4);
            ctx.stroke();
          } else if (htId === 'hat_crown') {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-19, 2);
            ctx.lineTo(-22, -16);
            ctx.lineTo(-9, -7);
            ctx.lineTo(0, -21);
            ctx.lineTo(9, -7);
            ctx.lineTo(22, -16);
            ctx.lineTo(19, 2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(0, -5, 3.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(-11, -3, 2.8, 0, Math.PI * 2); ctx.arc(11, -3, 2.8, 0, Math.PI * 2); ctx.fill();
          } else if (htId === 'hat_santa') {
            const tipSway = Math.sin(nowSec * 9.5) * 4;
            // 紅色聖誕帽尖端（向右後方自然垂墜）
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-19, 1);
            ctx.quadraticCurveTo(-8, -26, 12, -21 + tipSway * 0.3);
            ctx.quadraticCurveTo(24, -16, 25, -5 + tipSway);
            ctx.quadraticCurveTo(16, -9, 12, -4);
            ctx.lineTo(19, 1);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 雪白毛絨帽沿
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-22, -4, 44, 10, 5);
            ctx.fill(); ctx.stroke();
            // 垂墜雪白絨球＋小金鈴鐺
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(25, -4 + tipSway, 5.8, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(0, -10, 3.6, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (htId === 'hat_phoenix') {
            const flameBob = Math.sin(nowSec * 12) * 2.5;
            const cGrad = ctx.createLinearGradient(-22, -22, 22, 2);
            cGrad.addColorStop(0, '#ef4444');
            cGrad.addColorStop(0.35, '#facc15');
            cGrad.addColorStop(0.7, '#38bdf8');
            cGrad.addColorStop(1, '#c084fc');
            ctx.fillStyle = cGrad;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-20, 2);
            ctx.lineTo(-24, -16 - flameBob * 0.4);
            ctx.lineTo(-10, -8);
            ctx.lineTo(0, -25 - flameBob);
            ctx.lineTo(10, -8);
            ctx.lineTo(24, -16 - flameBob * 0.4);
            ctx.lineTo(20, 2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(0, -7, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `hsl(${(nowSec * 180) % 360}, 95%, 60%)`;
            ctx.beginPath(); ctx.arc(0, -7, 2.8, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // 竹蜻蜓（img/sheets/bamboo.png 1×4 頭頂旋轉疊加＋電力條）
        if (p.hasBamboo && !p.koPlaying) {
          ctx.save();
          const bSheet = spriteCache.bamboo;
          const headY = usingCrouchSprite
            ? (-crouchDrawH * 0.98)
            : (-standDims.h * 1.26 * (1 - cLerp * 0.44));
          const flyTilt = (p.bambooFlying && Math.abs(p.vx) > 25) ? (p.facing * 0.12) : 0;
          ctx.translate(0, headY);
          ctx.rotate(flyTilt);
          if (bSheet && bSheet.frames && bSheet.frames.length) {
            const bIdx = Math.floor(p.bambooAnimTime || (nowSec * 12)) % bSheet.frames.length;
            const bf = bSheet.frames[bIdx];
            const bmH = Math.max(30, standDims.h * 0.44);
            const bmW = bmH * (bf.sw / Math.max(1, bf.sh));
            if (p.bambooFlying) {
              ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
              ctx.shadowBlur = 14;
            }
            ctx.drawImage(bSheet.img, bf.sx, bf.sy, bf.sw, bf.sh, -bmW / 2, -bmH + 8, bmW, bmH);
          } else {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, 6);
            ctx.lineTo(0, -18);
            ctx.moveTo(-22 * Math.cos(nowSec * 24), -18);
            ctx.lineTo(22 * Math.cos(nowSec * 24), -18);
            ctx.stroke();
          }
          ctx.restore();

          // 電力條（飛行中或落地充電未滿 100% 時顯示在頭頂）
          const fuelPct = Math.max(0, Math.min(100, p.bambooFuel ?? 100)) / 100;
          if (!p.onGround || fuelPct < 0.995) {
            ctx.save();
            const barW = 54;
            const barH = 7;
            const barY = headY - Math.max(30, standDims.h * 0.44) - 6;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-barW / 2, barY, barW, barH, 4);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = fuelPct > 0.45 ? '#4ade80' : (fuelPct > 0.2 ? '#facc15' : '#ef4444');
            if (fuelPct > 0.02) {
              ctx.beginPath();
              ctx.roundRect(-barW / 2 + 1, barY + 1, (barW - 2) * fuelPct, barH - 2, 3);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // 雙人泡泡救援外罩
        if (p.inBubble) {
          const bob = Math.sin(nowSec * 6) * 4;
          ctx.fillStyle = 'rgba(125, 211, 252, 0.32)';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, -dims.h * 0.5 + bob, Math.max(dims.w, dims.h) * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // 泡泡上方救援提示
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 3;
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const rescueTip = `🫧 碰我救援 (${Math.max(1, Math.ceil(p.bubbleTimer))}s)`;
          ctx.strokeText(rescueTip, 0, -dims.h - 46 + bob);
          ctx.fillText(rescueTip, 0, -dims.h - 46 + bob);
        }

        // 🛡️ 第 10 章三階蜂巢魔法護盾（離屏快取 1 次 drawImage，支援多人連線隊友同步顯示！）
        drawCh10MagicShieldForPlayer(p, dims, nowSec, isGhostRemote, _skipHeavyRemoteCos);

        // 雙人同機／2~4人連線組隊 頭頂辨識徽章與學生姓名牌（含語音說話綠光提示）
        if (gameMode === 2 || onlineCoop.inMatch || players.length > 1) {
          const tagY = -dims.h - 24;
          const pUid = p.peerUid || (p === getLocalPlayer() ? onlineCoop.myUid : '');
          const isSpeaking = !!(onlineCoop.inMatch && typeof coopVoice !== 'undefined' && coopVoice.joined && pUid && coopVoice.speakingMap[pUid]);
          let rpgTag = '';
          if (onlineCoop.inMatch) {
            if (p === getLocalPlayer() && typeof getStudentRpgProgress === 'function') {
              const lrp = getStudentRpgProgress();
              rpgTag = ` Lv.${lrp.level}${(lrp.jobDef && lrp.jobDef.icon) || '🌱'}`;
            } else if (pUid && Array.isArray(onlineCoop.roster)) {
              const rm = onlineCoop.roster.find((m) => m && m.uid === pUid);
              if (rm) rpgTag = ` Lv.${Number(rm.rpgLevel || 1)}${rm.rpgJobIcon || '🌱'}`;
            }
          }
          const baseTxt = (p.displayName ? `${p.label} ${p.displayName}` : p.label) + rpgTag;
          const tagTxt = isSpeaking ? `🔊 ${baseTxt}` : baseTxt;
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          const tw = Math.max(44, Math.ceil(ctx.measureText(tagTxt).width) + 18);
          ctx.fillStyle = isSpeaking ? '#16a34a' : p.badgeColor;
          ctx.strokeStyle = isSpeaking ? '#bbf7d0' : '#2a0a06';
          ctx.lineWidth = isSpeaking ? 3 : 2.5;
          ctx.beginPath();
          ctx.roundRect(-tw / 2, tagY - 14, tw, 22, 9);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(tagTxt, 0, tagY + 2);
        }

        // 🔫 第十章魂斗羅模式：肩側「磁浮戰術火砲（Tactical Hover Pod）」升級版！放大 1.45 倍＋能量連接束＋磁浮光環＋紅外線瞄準線＋槍口火光
        if (typeof isContraStage === 'function' && isContraStage() && !p.koPlaying && !p.inBubble) {
          const wTypeG = (typeof contraState !== 'undefined' && contraState.weapon) ? contraState.weapon : 'N';
          const gunIdx = ({ N: 0, M: 1, S: 2, L: 3 })[wTypeG] ?? 0;
          const themeCol = ({ N: '#facc15', M: '#fb923c', S: '#f43f5e', L: '#38bdf8' })[wTypeG] || '#facc15';
          const aimVec = (!p.isRemote && typeof getContraAimVector === 'function')
            ? getContraAimVector(p)
            : { ax: p.facing || 1, ay: 0 };
          const aimAng = Math.atan2(aimVec.ay, aimVec.ax);
          const recoil = (p.atkAnimTimer || 0) > 0 ? Math.min(1, p.atkAnimTimer / 0.14) * 9 : 0;
          const hoverBob = Math.sin(nowSec * 6.5) * 2.5;

          // 錨點設在英雄「前側肩膀外緣」，不擋臉、不擋胸口校徽，並以能量光束連接本體消除突兀漂浮感！
          const sideDir = (Math.abs(aimVec.ax) > 0.15) ? Math.sign(aimVec.ax) : (p.facing || 1);
          const shoulderX = sideDir * 18;
          const shoulderY = -(p.crouching ? dims.h * 0.42 : dims.h * 0.64);
          const podX = sideDir * 36 + aimVec.ax * (8 - recoil);
          const podY = shoulderY - 6 + aimVec.ay * (10 - recoil * 0.5) + hoverBob;
          const gunSheet10 = (window._w10Assets && window._w10Assets.guns && window._w10Assets.guns.frames) ? window._w10Assets.guns : null;

          // 1) 英雄肩膀 → 磁浮槍座的能量連接光束（Energy Tether）
          ctx.save();
          ctx.strokeStyle = themeCol;
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(shoulderX, shoulderY);
          ctx.lineTo(podX, podY);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(shoulderX, shoulderY, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // 2) 磁浮戰術砲本體（放大至 gH=46 / gW=72~108px）＋ 細緻雷射瞄準線 ＋ 槍口火光
          ctx.save();
          ctx.translate(podX, podY);

          // 槍身下方科技磁浮底座光環
          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = themeCol;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 14, 16, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.rotate(aimAng);
          // 極細雷射輔助瞄準線（延伸至前方準星，射擊手感超精準）
          ctx.save();
          ctx.strokeStyle = themeCol;
          ctx.globalAlpha = 0.32;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(46, 0);
          ctx.lineTo(108, 0);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // 朝左瞄準時垂直翻轉，確保槍身永遠正向不倒立
          if (Math.abs(aimAng) > Math.PI * 0.5) ctx.scale(1, -1);

          let muzzleX = 86;
          const w12Rifle = ((currentStage >= 45 && currentStage <= 48) && window._w12Assets && window._w12Assets.rifle && window._w12Assets.rifle.complete && window._w12Assets.rifle.naturalWidth > 0) ? window._w12Assets.rifle : null;
          if (w12Rifle) {
            const gH = 54;
            const gW = Math.max(92, Math.min(138, gH * (w12Rifle.naturalWidth / Math.max(1, w12Rifle.naturalHeight))));
            muzzleX = gW * 0.68;
            ctx.drawImage(w12Rifle, -gW * 0.30, -gH * 0.54, gW, gH);
          } else if (gunSheet10 && gunSheet10.frames.length) {
            const fr = gunSheet10.frames[gunIdx % gunSheet10.frames.length] || gunSheet10.frames[0];
            const gH = 62;
            const gW = Math.max(96, Math.min(144, gH * (fr.sw / Math.max(1, fr.sh))));
            muzzleX = gW * 0.68;
            ctx.drawImage(gunSheet10.img, fr.sx, fr.sy, fr.sw, fr.sh, -gW * 0.32, -gH * 0.54, gW, gH);
          } else {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-20, -10, 84, 20);
            ctx.fillStyle = themeCol;
            ctx.fillRect(6, -6, 44, 10);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(64, -5, 22, 10);
          }

          // 射擊瞬間槍口熾亮火光（Muzzle Flash）
          if ((p.atkAnimTimer || 0) > 0.05) {
            ctx.fillStyle = themeCol;
            ctx.beginPath();
            ctx.arc(muzzleX + 6, -2, 18 + Math.random() * 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(muzzleX + 4, -2, 9.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        ctx.restore();
      }
    }

    // 繪製投射物、大魔王攻擊、結界光牆、衝擊波、粒子與飄浮文字
    const CONTRA_BULLET_STYLES = {
      // 1) 原始脈衝槍：一顆一顆的豆粒
      pellet: {
        shape: 'pellet',
        radius: 6,
        outerColor: '#f59e0b',
        coreColor: '#fffbe6',
        glowColor: '#fbbf24'
      },
      // 2) 五向散彈槍：鮮明發光圓彈
      spread: {
        shape: 'pellet',
        radius: 8.5,
        outerColor: '#fb7185',
        coreColor: '#fff1f2',
        glowColor: '#f43f5e'
      },
      // 3) 強化機關槍 [M]：金色長條曳光彈
      heavyMG: {
        shape: 'streak',
        length: 36,
        thickness: 7,
        tailColor: 'rgba(255, 102, 0, 0)',
        outerColor: '#ffaa00',
        coreColor: '#fffbe6',
        glowColor: '#facc15'
      },
      // 4) 裝甲車雙管機槍：藍色長條高能子彈
      tankBlue: {
        shape: 'streak',
        length: 44,
        thickness: 9,
        tailColor: 'rgba(0, 102, 255, 0)',
        outerColor: '#00c8ff',
        coreColor: '#e6ffff',
        glowColor: '#0088ff'
      },
      // 5) 貫穿雷射 [L]：青藍寬直光束
      laser: {
        shape: 'laser',
        length: 52,
        thickness: 10,
        outerColor: '#38bdf8',
        coreColor: '#ffffff',
        glowColor: '#7dd3fc'
      }
    };

    function drawProjectilesAndFx(nowSec) {
      // 1. 大魔王競技場右側能量結界（打敗魔鬼教頭前禁止通行）
      if (bossArenaLocked && !isCastleStage()) {
        const bx = BOSS_ARENA_MAX_X + 26 - camX;
        if (bx > -60 && bx < VIEW_W + 60 && !(typeof isContraStage === 'function' && isContraStage())) {
          ctx.save();
          const pulse = 0.65 + Math.sin(nowSec * 8) * 0.25;
          const grad = ctx.createLinearGradient(bx - 16, 0, bx + 16, 0);
          grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
          grad.addColorStop(0.5, `rgba(239, 68, 68, ${pulse})`);
          grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(bx - 16, 120, 32, GROUND_Y - 120);

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.setLineDash([14, 10]);
          ctx.beginPath();
          ctx.moveTo(bx, 120);
          ctx.lineTo(bx, GROUND_Y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(69, 10, 10, 0.9)';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(bx - 118, 190, 110, 56, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⛔ 結界封鎖', bx - 63, 213);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 11px "Microsoft JhengHei", sans-serif';
          ctx.fillText((bossRef && bossRef.def && bossRef.def.sheetKey === 'bigmonster2') ? '打敗主任解鎖' : '打敗教頭解鎖', bx - 63, 234);
          ctx.restore();
        }
      }

      // 1B. 神筆小馨馨的限時彩虹墨水橋
      for (const rb of rainbowBridges) {
        const sx = rb.x - camX;
        if (sx + rb.w < -40 || sx > VIEW_W + 40) continue;
        ctx.save();
        ctx.globalAlpha = rb.life < 1.2 ? Math.max(0.25, rb.life / 1.2) : 0.95;
        const rGrad = ctx.createLinearGradient(sx, rb.y, sx + rb.w, rb.y);
        rGrad.addColorStop(0, '#f43f5e');
        rGrad.addColorStop(0.25, '#facc15');
        rGrad.addColorStop(0.5, '#4ade80');
        rGrad.addColorStop(0.75, '#38bdf8');
        rGrad.addColorStop(1, '#c084fc');
        ctx.fillStyle = rGrad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(sx, rb.y, rb.w, rb.h, 9);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 1C. 小晴召喚的「小睿睿浮游機甲」（img/sheets/hero2_robot.png 1×4 精靈圖）
      for (const bot of miniBots) {
        const sx = bot.x - camX;
        if (sx < -100 || sx > VIEW_W + 100) continue;
        const bob = Math.sin(nowSec * 8 + (bot.isLeadBot ? 0 : 1.8)) * 5.5;
        const dir = (bot.owner && bot.owner.facing < 0) ? -1 : 1;
        const rSheet = spriteCache.hero2Robot;
        ctx.save();
        ctx.translate(sx, bot.y + bob);
        // 腳底噴射推進器光暈
        const jetGrad = ctx.createRadialGradient(0, 26, 2, 0, 26, 20);
        jetGrad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
        jetGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
        jetGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.arc(0, 26, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(dir, 1);
        if (rSheet && rSheet.frames && rSheet.frames.length > 0) {
          let fIdx = 0;
          if (bot.fireAnimTimer > 0) {
            fIdx = (Math.floor(nowSec * 18) % 2 === 0) ? 1 : Math.min(3, rSheet.frames.length - 1);
          } else if (bot.owner && Math.abs(bot.owner.vx) > 60) {
            fIdx = Math.min(2, rSheet.frames.length - 1);
          } else {
            fIdx = 0;
          }
          const fr = rSheet.frames[fIdx];
          const drawH = 74;
          const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
          if (!IS_MOBILE_BROWSER) {
            ctx.shadowColor = bot.life <= 1.2 ? 'rgba(250, 204, 21, 0.9)' : 'rgba(56, 189, 248, 0.7)';
            ctx.shadowBlur = bot.life <= 1.2 ? 16 : 10;
          }
          ctx.drawImage(rSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH / 2, drawW, drawH);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-20, -20, 40, 40, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-10, -6, 20, 10);
        }
        ctx.restore();
      }

      // 2. 主角火焰花專屬武器與投射物
      for (const pr of projectiles) {
        const sx = pr.x - camX;
        if (sx < -160 || sx > VIEW_W + 160) continue;
        ctx.save();
        if (pr.contraBullet) {
          const styleKey = pr.bulletStyle || (
            pr.contraKind === 'L' ? 'laser' :
            pr.contraKind === 'M' ? 'heavyMG' :
            pr.contraKind === 'S' ? 'spread' : 'pellet'
          );
          const bs = CONTRA_BULLET_STYLES[styleKey] || CONTRA_BULLET_STYLES.pellet;
          ctx.translate(sx, pr.y);

          if (!IS_MOBILE_BROWSER) {
            ctx.shadowColor = bs.glowColor;
            ctx.shadowBlur = bs.shape === 'laser' ? 12 : (bs.shape === 'streak' ? 10 : 6);
          }

          if (bs.shape === 'laser') {
            const ang = Math.atan2(pr.vy || 0, pr.vx || 1);
            ctx.rotate(ang);
            ctx.fillStyle = bs.outerColor;
            ctx.fillRect(-bs.length * 0.5, -bs.thickness * 0.5, bs.length, bs.thickness);
            ctx.shadowBlur = 0;
            ctx.fillStyle = bs.coreColor;
            ctx.fillRect(-bs.length * 0.42, -bs.thickness * 0.2, bs.length * 0.84, bs.thickness * 0.4);
          } else if (bs.shape === 'streak') {
            // 金色機關槍長條彈 / 裝甲車藍色長條高能彈（自動對齊 8 方向飛行角度）
            const ang = Math.atan2(pr.vy || 0, pr.vx || 1);
            ctx.rotate(ang);
            const len = bs.length;
            const thick = bs.thickness;
            const grad = ctx.createLinearGradient(-len, 0, thick * 0.5, 0);
            grad.addColorStop(0, bs.tailColor);
            grad.addColorStop(0.5, bs.outerColor);
            grad.addColorStop(1, bs.coreColor);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.lineTo(-thick * 0.4, -thick * 0.5);
            ctx.arc(0, 0, thick * 0.5, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.lineTo(-thick * 0.4, thick * 0.5);
            ctx.closePath();
            ctx.fill();

            // 內層銳利亮白細芯
            ctx.shadowBlur = 0;
            ctx.fillStyle = bs.coreColor;
            ctx.beginPath();
            if (ctx.roundRect) {
              ctx.roundRect(-len * 0.62, -thick * 0.22, len * 0.62 + thick * 0.16, thick * 0.44, thick * 0.22);
            } else {
              ctx.rect(-len * 0.62, -thick * 0.22, len * 0.62 + thick * 0.16, thick * 0.44);
            }
            ctx.fill();
          } else {
            // 原始豆粒 ('pellet') 與五向散彈 ('spread')
            const rad = (styleKey === 'spread' && pr.r) ? pr.r : bs.radius;
            ctx.fillStyle = (styleKey === 'spread' && pr.color) ? pr.color : bs.outerColor;
            ctx.beginPath();
            ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = bs.coreColor;
            ctx.beginPath();
            ctx.arc(rad * 0.18, -rad * 0.18, rad * 0.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          continue;
        }
        if (pr.weaponKey) {
          const wSheet = spriteCache.weapons && spriteCache.weapons[pr.weaponKey];
          const wCfg = pr.weaponCfg || {};
          const dirX = (pr.vx || pr.dir || 1) < 0 ? -1 : 1;
          ctx.translate(sx, pr.y);
          const glowR = pr.r * 1.55;
          const gGrad = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, glowR);
          gGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
          gGrad.addColorStop(0.55, (wCfg.color || '#facc15') + '55');
          gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();

          if (wSheet && wSheet.frames && wSheet.frames.length > 0) {
            const fIdx = Math.floor((pr.animTime || nowSec) * 14) % wSheet.frames.length;
            const fr = wSheet.frames[fIdx];
            if (dirX < 0) ctx.scale(-1, 1);
            const drawH = pr.r * 2.65;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            ctx.drawImage(wSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
          } else {
            ctx.fillStyle = wCfg.color || '#facc15';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, pr.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (pr.kind === 'magicCoin') {
          const cSheet = spriteCache.hero2Coin;
          ctx.translate(sx, pr.y);
          const glowR = pr.r * (pr.isUltMegaCoin ? 1.85 : (pr.isGiantCoin ? 1.7 : 1.45));
          const cGrad = ctx.createRadialGradient(0, 0, pr.r * 0.25, 0, 0, glowR);
          if (pr.isUltMegaCoin || pr.isGiantCoin) {
            cGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
            cGrad.addColorStop(0.55, 'rgba(192, 132, 252, 0.45)');
            cGrad.addColorStop(1, 'rgba(192, 132, 252, 0)');
          } else {
            cGrad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
            cGrad.addColorStop(0.6, 'rgba(250, 204, 21, 0.28)');
            cGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          }
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();

          if (cSheet && cSheet.frames && cSheet.frames.length > 0) {
            const fIdx = Math.floor((pr.animTime || nowSec) * (pr.isUltMegaCoin ? 22 : 17)) % cSheet.frames.length;
            const fr = cSheet.frames[fIdx];
            const drawH = pr.r * 2.35;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            if (!IS_MOBILE_BROWSER && (pr.isGiantCoin || pr.isUltMegaCoin)) {
              ctx.shadowColor = pr.isUltMegaCoin ? '#fde047' : '#c084fc';
              ctx.shadowBlur = 16;
            }
            ctx.drawImage(cSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW / 2, -drawH / 2, drawW, drawH);
          } else {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, pr.r, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
        } else if (pr.isMagicBroom) {
          const mbSheet = spriteCache.hero14Weapon;
          const bDir = pr.dir || (pr.vx < 0 ? -1 : 1);
          const isBig = !!(pr.isUltBroom || pr.isGiantBroom);
          ctx.translate(sx, pr.y);

          // 金紫彗星魔法光暈
          const glowR = pr.r * (isBig ? 1.95 : 1.55);
          const gGrad = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, glowR);
          gGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          gGrad.addColorStop(0.55, isBig ? 'rgba(232, 121, 249, 0.45)' : 'rgba(250, 204, 21, 0.35)');
          gGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();

          if (mbSheet && mbSheet.frames && mbSheet.frames.length > 0) {
            const fIdx = Math.floor((pr.animTime || nowSec * 10) * 1.4) % mbSheet.frames.length;
            const fr = mbSheet.frames[fIdx] || mbSheet.frames[0];
            const drawH = pr.r * (isBig ? 2.5 : 2.3);
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            ctx.scale(bDir, 1);
            ctx.rotate(Math.sin(nowSec * 18) * 0.14);
            ctx.drawImage(mbSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
          } else {
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, pr.r * 0.85, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.font = `900 ${Math.round(pr.r * 1.1)}px "Microsoft JhengHei", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🧹', 0, pr.r * 0.38);
          }
        } else if (pr.isRelayBaton) {
          const rbSheet = spriteCache.hero13Weapon;
          const spinDir = pr.dir || (pr.vx < 0 ? -1 : 1);
          const isMega = !!pr.isUltMegaBaton;
          const isBig = !!(isMega || pr.isUltBaton || pr.isGiantBaton);
          ctx.translate(sx, pr.y);

          // 藍金音爆迴旋光暈（大招巨棒自帶誇張雙層雷電氣場！）
          const glowR = pr.r * (isMega ? 2.05 : (isBig ? 1.85 : (pr.returnPhase ? 1.72 : 1.52)));
          const gGrad = ctx.createRadialGradient(0, 0, pr.r * 0.2, 0, 0, glowR);
          gGrad.addColorStop(0, (pr.returnPhase || isMega) ? 'rgba(254, 240, 138, 0.78)' : 'rgba(125, 211, 252, 0.62)');
          gGrad.addColorStop(0.5, isBig ? 'rgba(56, 189, 248, 0.44)' : 'rgba(56, 189, 248, 0.3)');
          gGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();

          // 動態音爆旋風外環（巨大化版本升級雙層反向音爆環＋閃電火花弧！）
          const ringAng = (pr.animTime || nowSec) * (isMega ? 14 : 18) * spinDir;
          ctx.strokeStyle = (pr.returnPhase || isMega) ? 'rgba(253, 224, 71, 0.85)' : 'rgba(125, 211, 252, 0.72)';
          ctx.lineWidth = isMega ? 5 : (isBig ? 3.5 : 2.5);
          ctx.beginPath();
          ctx.arc(0, 0, pr.r * 1.18, ringAng, ringAng + Math.PI * 1.3);
          ctx.stroke();

          if (isBig) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.82)';
            ctx.lineWidth = isMega ? 4 : 2.8;
            ctx.beginPath();
            ctx.arc(0, 0, pr.r * 1.42, -ringAng * 1.15, -ringAng * 1.15 + Math.PI * 1.15);
            ctx.stroke();
          }

          if (rbSheet && rbSheet.frames && rbSheet.frames.length > 0) {
            const fIdx = Math.floor((pr.animTime || nowSec) * 18) % rbSheet.frames.length;
            const fr = rbSheet.frames[fIdx];
            if (rbSheet.frames.length === 1) ctx.rotate(ringAng);
            else if (spinDir < 0) ctx.scale(-1, 1);
            // 使用對角線長度正規化，確保 0°/45°/90°/135° 四格旋轉長度一致不忽大忽小
            const targetDiag = pr.r * (isMega ? 3.2 : (isBig ? 2.95 : 2.75));
            const scaleFit = targetDiag / Math.max(1, Math.hypot(fr.sw, fr.sh));
            const drawW = fr.sw * scaleFit;
            const drawH = fr.sh * scaleFit;
            if (isMega && !IS_MOBILE_BROWSER) {
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = 22;
            }
            ctx.drawImage(rbSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
          } else {
            ctx.rotate(ringAng);
            const halfLen = pr.r * (isMega ? 1.45 : 1.15);
            const halfThk = pr.r * (isMega ? 0.36 : 0.32);
            ctx.fillStyle = '#1d4ed8';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = isMega ? 4.5 : 3;
            ctx.beginPath();
            ctx.roundRect(-halfLen, -halfThk, halfLen * 2, halfThk * 2, halfThk);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#7dd3fc';
            ctx.fillRect(-halfLen * 0.62, -halfThk * 0.42, halfLen * 1.24, halfThk * 0.84);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-halfThk * 0.6, -halfThk, halfThk * 1.2, halfThk * 2);
          }
        } else if (pr.isSonicBolt) {
          const dirX = pr.vx < 0 ? -1 : 1;
          ctx.translate(sx, pr.y);
          ctx.scale(dirX, 1);
          const boltGrad = ctx.createLinearGradient(-34, 0, 26, 0);
          boltGrad.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
          boltGrad.addColorStop(0.55, '#38bdf8');
          boltGrad.addColorStop(1, '#fef08a');
          ctx.strokeStyle = boltGrad;
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(-34, 0);
          ctx.lineTo(-14, -9);
          ctx.lineTo(-2, 7);
          ctx.lineTo(14, -7);
          ctx.lineTo(28, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(24, 0, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'laser') {
          ctx.fillStyle = pr.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(sx - 26, pr.y - 6, 52, 12, 6);
          ctx.fill();
          ctx.stroke();
        } else if (pr.isVolleyBall) {
          const vbSheet = spriteCache.hero12Ball;
          const dirX = pr.vx < 0 ? -1 : 1;
          ctx.translate(sx, pr.y);
          ctx.scale(dirX, 1);
          // 柔和烈焰光暈
          const glowR = pr.r * 1.55;
          const gGrad = ctx.createRadialGradient(0, 0, pr.r * 0.3, 0, 0, glowR);
          gGrad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
          gGrad.addColorStop(0.6, 'rgba(249, 115, 22, 0.32)');
          gGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.arc(0, 0, glowR, 0, Math.PI * 2);
          ctx.fill();
          if (vbSheet && vbSheet.frames && vbSheet.frames.length > 0) {
            const fIdx = Math.floor((pr.animTime || nowSec) * 14) % vbSheet.frames.length;
            const fr = vbSheet.frames[fIdx];
            const drawH = pr.r * 2.55;
            const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
            ctx.drawImage(vbSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.56, -drawH * 0.5, drawW, drawH);
          } else {
            ctx.fillStyle = '#f97316';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, pr.r, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.font = 'bold 20px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🏐', 0, 1);
          }
        } else {
          ctx.fillStyle = pr.color;
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. 魔鬼教頭攻擊（粉筆彈 & 錫杖震波）
      for (const ba of bossAttacks) {
        const sx = ba.x - camX;
        if (sx < -80 || sx > VIEW_W + 80) continue;
        ctx.save();
        ctx.translate(sx, ba.y);
        if (ba.kind === 'contraOrb') {
          const pulseR = ba.r + Math.sin(nowSec * 24) * 2;
          const og = ctx.createRadialGradient(0, 0, 2, 0, 0, pulseR * 1.45);
          og.addColorStop(0, '#ffffff');
          og.addColorStop(0.45, '#fde047');
          og.addColorStop(0.8, '#ef4444');
          og.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(0, 0, pulseR * 1.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fecaca';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, pulseR * 0.78, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ba.kind === 'goldFish') {
          const ang = Math.atan2(ba.vy || 0, ba.vx || 1);
          ctx.rotate(ang);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
          ctx.beginPath();
          ctx.arc(0, 0, ba.r * 1.45, 0, Math.PI * 2);
          ctx.fill();
          if (spriteCache.run.flyfish2 && spriteCache.run.flyfish2.frames && spriteCache.run.flyfish2.frames.length) {
            const gSheet = spriteCache.run.flyfish2;
            const gf = gSheet.frames[Math.floor(nowSec * 14) % gSheet.frames.length];
            const gh = ba.r * 2.4;
            const gw = gh * (gf.sw / Math.max(1, gf.sh));
            ctx.scale(-1, 1); // flyfish2 朝左，翻轉使其朝向飛行方向
            ctx.drawImage(gSheet.img, gf.sx, gf.sy, gf.sw, gf.sh, -gw * 0.5, -gh * 0.5, gw, gh);
            ctx.restore();
            continue;
          }
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(2, 0, 22, 14, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.lineTo(-28, -11);
          ctx.lineTo(-28, 11);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(10, -4, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(11, -4, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (ba.kind === 'goldBubble') {
          const gGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, ba.r);
          gGrad.addColorStop(0, '#ffffff');
          gGrad.addColorStop(0.45, '#fde047');
          gGrad.addColorStop(1, 'rgba(56, 189, 248, 0.85)');
          ctx.fillStyle = gGrad;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, ba.r, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath();
          ctx.arc(-ba.r * 0.34, -ba.r * 0.34, ba.r * 0.24, 0, Math.PI * 2);
          ctx.fill();
        } else if (ba.kind === 'bubbleOrb') {
          const isEl = !!ba.electric;
          const bGrad = ctx.createRadialGradient(-ba.r * 0.3, -ba.r * 0.3, 3, 0, 0, ba.r);
          if (isEl) {
            bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            bGrad.addColorStop(0.5, 'rgba(217, 70, 239, 0.55)');
            bGrad.addColorStop(1, 'rgba(225, 29, 72, 0.82)');
          } else {
            bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            bGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.42)');
            bGrad.addColorStop(1, 'rgba(2, 132, 199, 0.78)');
          }
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = isEl ? '#fda4af' : '#bae6fd';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, ba.r, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.ellipse(-ba.r * 0.34, -ba.r * 0.34, ba.r * 0.26, ba.r * 0.16, -0.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '900 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(isEl ? '⚡' : '⬆️', 0, 5);
        } else if (ba.kind === 'midPlasma') {
          const ang = Math.atan2(ba.vy || 0, ba.vx || 1);
          ctx.rotate(ang);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0ea5e9';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(3, 0, 6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (ba.kind === 'midLob') {
          ctx.rotate(ba.rot || nowSec * 10);
          ctx.fillStyle = 'rgba(192, 132, 252, 0.38)';
          ctx.beginPath();
          ctx.arc(0, 0, ba.r * 1.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#9333ea';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, ba.r, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-5, -5, 10, 10);
        } else if (ba.kind === 'spore') {
          const glow = 0.75 + Math.sin(nowSec * 12 + (ba.phase || 0)) * 0.25;
          ctx.fillStyle = `rgba(168, 85, 247, ${glow * 0.4})`;
          ctx.beginPath();
          ctx.arc(0, 0, ba.r * 1.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#a855f7';
          ctx.strokeStyle = '#f5d0fe';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, ba.r, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-4, -4, 3.5, 0, Math.PI * 2);
          ctx.arc(5, 3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (ba.kind === 'hammer') {
          ctx.rotate(ba.rot || 0);
          ctx.fillStyle = '#b45309';
          ctx.strokeStyle = '#2a0a06';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-4, -14, 8, 28);
          ctx.strokeRect(-4, -14, 8, 28);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-15, -18, 30, 13);
          ctx.strokeRect(-15, -18, 30, 13);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-13, -16, 6, 9);
        } else if (ba.kind === 'castleFire') {
          // 還原 World 1-4 經典水平飛來的魔王火球
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.ellipse(-6, 0, 12, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (ba.kind === 'highSlash') {
          const dir = ba.vx >= 0 ? 1 : -1;
          ctx.scale(dir, 1);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.beginPath(); ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(28, 0);
          ctx.quadraticCurveTo(0, -14, -28, -5);
          ctx.quadraticCurveTo(-8, 0, -28, 5);
          ctx.quadraticCurveTo(0, 14, 28, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (ba.kind === 'lowWave') {
          const dir = ba.vx >= 0 ? 1 : -1;
          ctx.scale(dir, 1);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.88)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-24, 12);
          ctx.quadraticCurveTo(4, -26, 26, 12);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (ba.kind === 'reflectOrb') {
          const isRef = !!ba.reflected;
          const pulse = 1 + Math.sin(nowSec * 18) * 0.12;
          ctx.fillStyle = isRef ? 'rgba(250, 204, 21, 0.42)' : 'rgba(192, 132, 252, 0.36)';
          ctx.beginPath(); ctx.arc(0, 0, ba.r * 1.55 * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = isRef ? '#fde047' : '#a855f7';
          ctx.strokeStyle = isRef ? '#ffffff' : '#f5d0fe';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, ba.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(-4, -4, ba.r * 0.32, 0, Math.PI * 2); ctx.fill();
        } else if (ba.kind === 'shadowMine') {
          const ratio = Math.max(0, Math.min(1, ba.life / Math.max(0.1, ba.maxLife || 1.45)));
          const pulse = 1 + Math.sin(nowSec * 24) * 0.14;
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.beginPath(); ctx.arc(0, 0, 38 * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio)); ctx.stroke();
          ctx.font = '900 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('💣', 0, 1);
        } else if (ba.kind === 'smallRock') {
          ctx.rotate(ba.rot || 0);
          ctx.fillStyle = ba.reflected ? '#fde047' : '#94a3b8';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, ba.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (ba.kind === 'wave') {
          const dir = ba.vx >= 0 ? 1 : -1;
          ctx.scale(dir, 1);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, ba.r, -Math.PI * 0.65, Math.PI * 0.65);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (ba.kind === 'boomerang') {
          ctx.rotate(nowSec * 18);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, 16, -Math.PI * 0.4, Math.PI * 0.65);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(14, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(nowSec * 14);
          ctx.fillStyle = '#fef9c3';
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-14, -6, 28, 12, 4);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3.8 近戰普通攻擊光弧斬擊特效
      for (let mi = 0; mi < meleeSlashes.length; mi++) {
        const ms = meleeSlashes[mi];
        if (ms.life <= 0) continue;
        const prog = 1 - (ms.life / ms.maxLife);
        const mx = ms.x - camX;
        ctx.save();
        ctx.translate(mx, ms.y);
        ctx.scale(ms.dir, 1);
        ctx.globalAlpha = Math.max(0, ms.life / ms.maxLife);
        ctx.strokeStyle = ms.color || '#38bdf8';
        ctx.lineWidth = 9 * (1 - prog * 0.4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-10, 0, ms.r + prog * 14, -Math.PI * 0.45, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4 * (1 - prog * 0.4);
        ctx.beginPath();
        ctx.arc(-6, 0, ms.r + prog * 14 - 4, -Math.PI * 0.36, Math.PI * 0.34);
        ctx.stroke();
        ctx.restore();
      }

      // 4. 擴散衝擊波
      if (typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode() && shockwaves.length > 5) {
        shockwaves.splice(0, shockwaves.length - 5);
      }
      for (const sw of shockwaves) {
        const sx = sw.x - camX;
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(sx, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. 粒子特效
      if (particles.length > 0) {
        ctx.save();
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          const sx = pt.x - camX;
          if (sx < -40 || sx > VIEW_W + 40) continue;
          const sz = pt.size || 6;
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(sx - sz * 0.5, pt.y - sz * 0.5, sz, sz);
        }
        ctx.restore();
      }

      // 6. 飄浮提示文字
      for (const ft of floatTexts) {
        const sx = ft.x - camX;
        if (sx < -220 || sx > VIEW_W + 220) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.6)));
        ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#2a0a06';
        ctx.strokeText(ft.text, sx, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, ft.y);
        ctx.restore();
      }
    }

    function drawOverlays(nowSec) {
      if (gameState === 'cutin' && (cutIn.actor || players[0])) {
        const actor = cutIn.actor || players[0];
        const hCol = actor.hero.color || '#f59e0b';
        const progress = Math.max(0, Math.min(1, 1 - cutIn.timer / Math.max(0.1, cutIn.duration)));
        const easeOut = 1 - Math.pow(1 - Math.min(1, progress * 3.2), 3);

        ctx.save();
        // 1. 背景壓暗（58% 暗幕，保留場上緊張感）
        ctx.fillStyle = 'rgba(9, 13, 24, 0.78)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 2. 斜切英雄專屬色聚光帶
        ctx.save();
        ctx.translate(VIEW_W / 2, VIEW_H / 2 - 20);
        ctx.rotate(-0.08);
        const bandGrad = ctx.createLinearGradient(-VIEW_W * 0.6, 0, VIEW_W * 0.6, 0);
        bandGrad.addColorStop(0, 'rgba(15, 23, 42, 0.1)');
        bandGrad.addColorStop(0.5, hCol);
        bandGrad.addColorStop(1, 'rgba(15, 23, 42, 0.1)');
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = bandGrad;
        ctx.fillRect(-VIEW_W, -165 * easeOut, VIEW_W * 2, 330 * easeOut);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-VIEW_W, -168 * easeOut, VIEW_W * 2, 6);
        ctx.fillRect(-VIEW_W, 162 * easeOut, VIEW_W * 2, 6);
        ctx.restore();

        // 3. 動漫放射速度線
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)';
        for (let i = 0; i < 28; i++) {
          const ang = (i / 28) * Math.PI * 2 + nowSec * 2.2;
          ctx.lineWidth = (i % 3 === 0) ? 5 : 2;
          ctx.beginPath();
          ctx.moveTo(VIEW_W / 2 + Math.cos(ang) * 140, VIEW_H / 2 - 40 + Math.sin(ang) * 140);
          ctx.lineTo(VIEW_W / 2 + Math.cos(ang) * 960, VIEW_H / 2 - 40 + Math.sin(ang) * 960);
          ctx.stroke();
        }

        // 4. 飛舞向日葵花瓣
        ctx.fillStyle = '#facc15';
        for (const p of cutIn.petals) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 5. 英雄必殺特寫（滑入＋衝擊縮放＋金色外發光）
        const sup = spriteCache.super[actor.hero.key] || spriteCache.run[actor.hero.key];
        if (sup && sup.frames.length > 0) {
          const fIdx = Math.min(3, Math.floor(Math.min(0.99, progress * 1.18) * 4));
          const fr = sup.frames[fIdx];
          const zoom = 0.88 + easeOut * 0.22;
          const drawH = 355 * zoom;
          const drawW = drawH * (fr.sw / fr.sh);
          const slideX = (1 - easeOut) * -220;
          ctx.save();
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 32;
          ctx.drawImage(sup.img, fr.sx, fr.sy, fr.sw, fr.sh, VIEW_W / 2 - drawW / 2 + slideX, 110 - (drawH - 355) * 0.4, drawW, drawH);
          ctx.restore();
        }

        // 6. 街機斜切招式名橫幅（由左向右高速滑入）
        const bannerSlide = (1 - easeOut) * 340;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(80 + bannerSlide, 488);
        ctx.lineTo(VIEW_W - 60 + bannerSlide, 488);
        ctx.lineTo(VIEW_W - 95 + bannerSlide, 616);
        ctx.lineTo(45 + bannerSlide, 616);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 8;
        ctx.font = '900 50px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        const ultTitle = `⚡ ${actor.hero.name}・${actor.hero.ultName}！`;
        ctx.strokeText(ultTitle, VIEW_W / 2 + bannerSlide, 546);
        ctx.fillText(ultTitle, VIEW_W / 2 + bannerSlide, 546);

        ctx.font = '800 24px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(actor.hero.quote, VIEW_W / 2 + bannerSlide, 595);
        ctx.restore();

        // 7. 進場瞬間閃白衝擊
        if (progress < 0.16) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(1 - progress / 0.16) * 0.65})`;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }
        ctx.restore();
      }

      if (gameState === 'bossIntro') {
        ctx.save();
        ctx.fillStyle = 'rgba(69, 10, 10, 0.72)';
        ctx.fillRect(0, VIEW_H / 2 - 96, VIEW_W, 192);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 5;
        ctx.strokeRect(0, VIEW_H / 2 - 96, VIEW_W, 192);
        ctx.textAlign = 'center';
        const isDirectorBoss = !!(bossRef && bossRef.def && bossRef.def.sheetKey === 'bigmonster2');
        ctx.fillStyle = '#fde047';
        ctx.font = '900 44px "Microsoft JhengHei", sans-serif';
        const dirIntroMap = {
          21: ['🔦 警告！新大魔王・俊志主任巡堂登場！', '「都這麼晚了還在操場奔跑？探照燈照到不准動喔！」'],
          22: ['💦 警告！俊志主任・水管奇襲登場！', '「想躲進水管裡偷懶？看我的高壓水球突襲！」'],
          23: ['⚡ 警告！俊志主任・雷霆彈跳登場！', '「星夜高空禁止喧嘩！接招吧——雷霆震地連跳！」'],
          24: ['🔨 警告！第六章大魔王・烈焰鐵鎚俊志主任！', '「闖進第六章城堡了嗎？讓你們見識鐵鎚暴雨的威力！」'],
          25: ['🚦 警告！7-1 司令總指揮・俊志主任登場！', '「全校注意！紅燈 123 木頭人別動，綠燈才准衝刺！」'],
          26: ['🫧 警告！7-2 深海氣泡大師・俊志主任登場！', '「剛浮出水面就想過關？先接我一招深海潮汐氣泡陣！」'],
          27: ['🎣 警告！7-3 飛魚總教練・俊志主任登場！', '「飛魚大橋特訓開始！敢不敢把黃金飛魚扣殺回來？」'],
          28: ['🧭 警告！第七章最終大魔王・迷宮大魔導俊志主任！', '「能走出雙重無限迷宮算你厲害！來破解三層羅盤鎖吧！」']
        };
        const [introTitle, introLine] = isDirectorBoss
          ? (dirIntroMap[currentStage] || dirIntroMap[21])
          : ['⚠️ 警告！大魔王・魔鬼教頭登場！', '「阿彌陀佛～剛才奔跑的時候，考卷都訂正完了嗎？」'];
        ctx.fillText(introTitle, VIEW_W / 2, VIEW_H / 2 - 14);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 26px "Microsoft JhengHei", sans-serif';
        ctx.fillText(introLine, VIEW_W / 2, VIEW_H / 2 + 44);
        ctx.restore();
      }

      if (gameState === 'bossCutin') {
        ctx.save();
        ctx.fillStyle = 'rgba(69, 10, 10, 0.88)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        const isDirBoss = !!(bossRef && bossRef.def && bossRef.def.sheetKey === 'bigmonster2');
        const bKeyCut = isDirBoss ? 'bigmonster2' : 'bigmonster1';
        const bSup = getBossSheet(bKeyCut, 'super') || getBossSheet(bKeyCut, 'run');
        if (bSup && bSup.frames.length > 0) {
          const progress = Math.min(0.99, 1 - bossCutIn.timer / bossCutIn.duration);
          const fIdx = Math.min(bSup.frames.length - 1, Math.floor(progress * 4));
          const fr = bSup.frames[fIdx];
          const sc = 330 / Math.max(1, bSup.maxFrameH || fr.sh);
          const drawW = fr.sw * sc;
          const drawH = fr.sh * sc;
          ctx.drawImage(bSup.img, fr.sx, fr.sy, fr.sw, fr.sh, VIEW_W / 2 - drawW / 2, 435 - drawH, drawW, drawH);
        } else if (spriteCache.avatars.bigmonster1) {
          const av = spriteCache.avatars.bigmonster1;
          ctx.drawImage(av, VIEW_W / 2 - 140, 130, 280, 280);
        }

        const ultTitles = isDirBoss ? {
          1: ['🔦 俊志主任・全校朝會緊急點名！', '「探照燈全開！這題答錯的話，明天升旗要上台示範健康操喔！」'],
          2: ['📢 學務處大聲公・全場廣播震波！', '「走廊禁止奔跑！答對就能把點名紅單全部變成金幣！」'],
          3: ['⚡ 主任終極巡堂・星夜大查房！', '「最後一關考驗！答對就能用聚光燈震暈俊志主任逆轉勝！」']
        } : {
          1: ['👹 慈悲為懷・作業加倍術！', '「小施主，回頭是岸！這題答錯的話，聯絡簿就要多寫兩行囉！」'],
          2: ['📜 期末總複習・全場考卷雨！', '「阿彌陀佛！訂正考卷的時間到了，答對就能把考卷變金幣！」'],
          3: ['🔥 緊箍咒・暴走震盪波！', '「這是貧僧最後的考驗！答對就能震暈貧僧逆轉戰局！」']
        };
        const [uMain, uSub] = ultTitles[activeBossUltType] || ultTitles[1];
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 8;
        ctx.font = '900 48px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.strokeText(uMain, VIEW_W / 2, 505);
        ctx.fillText(uMain, VIEW_W / 2, 505);

        ctx.font = '800 24px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(uSub, VIEW_W / 2, 560);
        ctx.fillStyle = '#fca5a5';
        ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
        ctx.fillText('⚡ 準備答題防禦！', VIEW_W / 2, 610);
        ctx.restore();
      }

      // 🎬 第 40 關（10-4）過關後專屬 4 幕未完待續過場動畫（頂層電影字幕＋第 11 章震撼預告！）
      if (currentStage === 40 && typeof contraState !== 'undefined' && contraState.cutscene104 && contraState.cutscene104.active) {
        const t4 = contraState.cutscene104.elapsed || 0;
        const heroLabel4 = players.map((p) => p.hero.name).join(' & ');
        ctx.save();
        if (t4 < 10.6) {
          // 電影寬銀幕上下黑邊
          ctx.fillStyle = 'rgba(2, 6, 23, 0.90)';
          ctx.fillRect(0, 0, VIEW_W, 24);
          ctx.fillRect(0, VIEW_H - 24, VIEW_W, 24);

          const boxW = 980;
          const boxH = 152;
          const boxX = (VIEW_W - boxW) * 0.5;
          const boxY = VIEW_H - boxH - 36;
          let spk = '', l1 = '', l2 = '', bCol = '#ec4899', spkCol = '#f9a8d4';
          if (t4 < 3.2) {
            spk = '😭 向日葵班・小武老師（懸浮高台上）';
            l1 = '「太好了！異星心臟被轟爆了！為了寒假作業，快點拉我出去啊──！」';
            l2 = `✨ ${heroLabel4} 衝向崩塌中的異星巢穴高台，伸手準備救下小武老師……`;
            bCol = '#facc15'; spkCol = '#fef08a';
          } else if (t4 < 6.8) {
            spk = '👹 魔鬼教頭・思進老師 ＆ 😈 大魔王・俊志主任';
            l1 = '「哇哈哈哈！別高興得太早！啟動【第 11 章・未知時空逃脫門】！」';
            l2 = '⚡ 兩大魔王眼看巢穴即將瓦解，聯手撕開巨型紫金時空裂縫再度架起小武老師！';
            bCol = '#ef4444'; spkCol = '#fca5a5';
          } else {
            spk = '😭 小武老師（被拖入時空裂縫中）';
            l1 = '「為了寒假作業，你們要快點追過來救我出去啊──！！」';
            l2 = `🔥 ${heroLabel4}：「絕不放棄！不管逃到第 11 章哪裡，我們一定會把老師救回來！」`;
            bCol = '#c084fc'; spkCol = '#e9d5ff';
          }

          const bgG = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
          bgG.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
          bgG.addColorStop(1, 'rgba(59, 7, 100, 0.90)');
          ctx.fillStyle = bgG;
          ctx.strokeStyle = bCol;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(boxX, boxY, boxW, boxH, 20); ctx.fill(); ctx.stroke();

          ctx.textAlign = 'center';
          ctx.strokeStyle = '#020617'; ctx.lineWidth = 5;
          ctx.font = '900 21px "Microsoft JhengHei", sans-serif';
          ctx.strokeText(spk, VIEW_W * 0.5, boxY + 36, boxW - 56);
          ctx.fillStyle = spkCol;
          ctx.fillText(spk, VIEW_W * 0.5, boxY + 36, boxW - 56);

          ctx.font = '900 26px "Microsoft JhengHei", sans-serif';
          ctx.strokeText(l1, VIEW_W * 0.5, boxY + 82, boxW - 56);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(l1, VIEW_W * 0.5, boxY + 82, boxW - 56);

          ctx.font = '800 19px "Microsoft JhengHei", sans-serif';
          ctx.strokeText(l2, VIEW_W * 0.5, boxY + 124, boxW - 56);
          ctx.fillStyle = '#bae6fd';
          ctx.fillText(l2, VIEW_W * 0.5, boxY + 124, boxW - 56);
        } else {
          // 第 4 幕（10.6s~14.8s）：全螢幕「第十章完・第十一章震撼預告」
          const act4T = t4 - 10.6;
          const fade = Math.min(1, act4T / 0.55);
          const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          sky.addColorStop(0, `rgba(10, 4, 24, ${0.96 * fade})`);
          sky.addColorStop(0.5, `rgba(46, 16, 101, ${0.94 * fade})`);
          sky.addColorStop(1, `rgba(15, 23, 42, ${0.97 * fade})`);
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          // 閃耀星塵與時空流光
          ctx.save();
          ctx.globalAlpha = 0.88 * fade;
          for (let i = 0; i < 44; i++) {
            const sx = (i * 103 + nowSec * (32 + (i % 4) * 14)) % VIEW_W;
            const sy = (i * 67 + nowSec * (36 + (i % 3) * 16)) % VIEW_H;
            ctx.fillStyle = i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#f472b6' : '#7dd3fc');
            ctx.beginPath(); ctx.arc(sx, sy, 2 + (i % 3) * 1.4, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();

          const pop = act4T < 0.28 ? (1.45 - (act4T / 0.28) * 0.45) : 1.0;
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
          ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
          ctx.strokeText('🏆 第十章・魂斗羅突擊篇（10-1 ～ 10-4）完 🏆', VIEW_W * 0.5, 195);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('🏆 第十章・魂斗羅突擊篇（10-1 ～ 10-4）完 🏆', VIEW_W * 0.5, 195);

          ctx.save();
          ctx.translate(VIEW_W * 0.5, 340);
          ctx.scale(pop, pop);
          const tg = ctx.createLinearGradient(0, -34, 0, 34);
          tg.addColorStop(0, '#fef9c3');
          tg.addColorStop(0.5, '#facc15');
          tg.addColorStop(1, '#f43f5e');
          ctx.lineWidth = 10; ctx.strokeStyle = '#450a0a';
          ctx.font = '900 50px "Microsoft JhengHei", sans-serif';
          const nxtTitle = '⚡ 第 11 章・未知時空救師大冒險 ⚡';
          ctx.strokeText(nxtTitle, 0, 0, VIEW_W - 80);
          ctx.fillStyle = tg;
          ctx.fillText(nxtTitle, 0, 0, VIEW_W - 80);
          ctx.restore();

          ctx.lineWidth = 5; ctx.strokeStyle = '#0f172a';
          ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
          ctx.strokeText('😭 小武老師：「為了寒假作業，下一章一定要把我救出去啊！」', VIEW_W * 0.5, 455);
          ctx.fillStyle = '#ffffff';
          ctx.fillText('😭 小武老師：「為了寒假作業，下一章一定要把我救出去啊！」', VIEW_W * 0.5, 455);

          ctx.font = '900 20px "Courier New", monospace';
          ctx.fillStyle = '#f9a8d4';
          ctx.fillText('TO BE CONTINUED IN CHAPTER 11...', VIEW_W * 0.5, 550);
          ctx.restore();
        }
        ctx.restore();
      }

      if (gameState === 'castleEnd' && castleEnding.phase === 'tribute' && currentStage === 36) {
        // 🎬 第 36 關（9-4）華麗 5 幕過場 UI：警報紅閃 ＋ 速度線 ＋ 精緻對話框 ＋ 極光冬夜新篇章預告！
        const t36 = castleEnding.ayuElapsed || 0;
        const heroLabel = players.map((p) => p.hero.name).join(' & ');
        ctx.save();
        if (t36 < 12.6) {
          // 1) 第 2 幕：深紅警報閃光＋上下斜向警示條＋反派陰森大笑！
          if (t36 >= 3.4 && t36 < 5.2) {
            const alarmPulse = 0.16 + Math.abs(Math.sin(nowSec * 14)) * 0.24;
            ctx.fillStyle = `rgba(220, 38, 38, ${alarmPulse})`;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);

            ctx.save();
            ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.fillRect(0, 22, VIEW_W, 10);
            ctx.fillRect(0, VIEW_H - 32, VIEW_W, 10);
            ctx.fillStyle = '#fef08a';
            const stripeOff = (nowSec * 180) % 48;
            for (let sx = -48; sx < VIEW_W + 48; sx += 48) {
              ctx.fillRect(sx + stripeOff, 22, 24, 10);
              ctx.fillRect(sx + stripeOff, VIEW_H - 32, 24, 10);
            }
            ctx.restore();

            if (t36 >= 4.0) {
              ctx.save();
              ctx.font = '900 34px "Microsoft JhengHei", sans-serif';
              ctx.textAlign = 'right';
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 6;
              const laughTxt = '哇哈哈哈哈──！';
              const lY = 305 + Math.sin(nowSec * 22) * 8;
              ctx.strokeText(laughTxt, VIEW_W - 60, lY);
              ctx.fillStyle = '#fda4af';
              ctx.fillText(laughTxt, VIEW_W - 60, lY);
              ctx.restore();
            }
          }

          // 2) 第 3～4 幕：動漫高速斜向速度線＋暗紫邊緣壓迫感
          if (t36 >= 5.2) {
            const vGrad = ctx.createRadialGradient(VIEW_W * 0.5, VIEW_H * 0.5, 220, VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.72);
            vGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
            vGrad.addColorStop(1, t36 >= 8.8 ? 'rgba(88, 28, 135, 0.45)' : 'rgba(153, 27, 27, 0.36)');
            ctx.fillStyle = vGrad;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);

            ctx.save();
            ctx.strokeStyle = t36 >= 8.8 ? 'rgba(233, 213, 255, 0.25)' : 'rgba(254, 202, 202, 0.28)';
            ctx.lineWidth = 2.5;
            for (let i = 0; i < 14; i++) {
              const ly = (i * 53 + nowSec * 90) % VIEW_H;
              const lx = (t36 >= 8.8)
                ? ((nowSec * 1350 + i * 180) % (VIEW_W + 260)) - 160
                : VIEW_W - ((nowSec * 1450 + i * 190) % (VIEW_W + 260));
              ctx.beginPath();
              ctx.moveTo(lx, ly);
              ctx.lineTo(lx + 150 + (i % 3) * 40, ly);
              ctx.stroke();
            }
            ctx.restore();
          }

          // 3) 電影寬銀幕黑邊
          ctx.fillStyle = 'rgba(2, 6, 23, 0.90)';
          ctx.fillRect(0, 0, VIEW_W, 22);
          ctx.fillRect(0, VIEW_H - 22, VIEW_W, 22);

          // 4) 高質感漸層劇情對話框
          const boxW = 980;
          const boxH = 166;
          const boxX = (VIEW_W - boxW) / 2;
          const boxY = 56;
          let speaker = '';
          let lineA = '';
          let lineB = '';
          let bCol = '#fde047';
          let spkCol = '#fde047';

          if (t36 < 3.4) {
            speaker = '👋 向日葵班・小武老師（修仙模式）';
            lineA = `「太感謝你了，${heroLabel}！一路過關斬將，終於順利救到老師了！」`;
            lineB = '✨ 歷經 36 道難關，主角正準備帶著小武老師平安回到東勢國小……';
            bCol = '#facc15';
            spkCol = '#fef08a';
          } else if (t36 < 5.2) {
            speaker = '🚨 突發警報！！';
            lineA = '正當主角要帶著小武老師踏上歸途時，城堡深處突然天搖地動──！';
            lineB = '「哇哈哈哈哈！！你們以為這樣就能回家寫寒假作業了嗎！？」';
            bCol = '#ef4444';
            spkCol = '#fca5a5';
          } else if (t36 < 8.8) {
            speaker = '👹 魔鬼教頭・思進老師 ＆ 😈 大魔王・俊志主任';
            lineA = '「太天真了！兩大魔王聯手登場——小武老師我們就先帶走啦！」';
            lineB = '💥 思進老師與俊志主任突然殺進城堡深處，一左一右包夾住小武老師！';
            bCol = '#f97316';
            spkCol = '#fdba74';
          } else {
            speaker = '😈 思進教頭 ＆ 俊志主任（大笑拖進傳送門中）';
            lineA = '「想寫寒假作業嗎？等你們救出小武老師再說吧！哇哈哈哈──！」';
            lineB = `💢 ${heroLabel}：「可惡！小武老師等我們，我們一定會把你救回來的！」`;
            bCol = '#c084fc';
            spkCol = '#e9d5ff';
          }

          const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
          boxGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
          boxGrad.addColorStop(1, 'rgba(30, 27, 75, 0.88)');
          ctx.fillStyle = boxGrad;
          ctx.strokeStyle = bCol;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 22);
          ctx.fill();
          ctx.stroke();

          // 內發光細框
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(boxX + 6, boxY + 6, boxW - 12, boxH - 12, 17);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 5;
          ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
          ctx.strokeText(speaker, VIEW_W * 0.5, boxY + 38, boxW - 56);
          ctx.fillStyle = spkCol;
          ctx.fillText(speaker, VIEW_W * 0.5, boxY + 38, boxW - 56);

          ctx.font = '900 27px "Microsoft JhengHei", sans-serif';
          ctx.strokeText(lineA, VIEW_W * 0.5, boxY + 86, boxW - 56);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lineA, VIEW_W * 0.5, boxY + 86, boxW - 56);

          ctx.font = '800 19.5px "Microsoft JhengHei", sans-serif';
          ctx.strokeText(lineB, VIEW_W * 0.5, boxY + 132, boxW - 56);
          ctx.fillStyle = '#bae6fd';
          ctx.fillText(lineB, VIEW_W * 0.5, boxY + 132, boxW - 56);
        } else {
          // 5) 第 5 幕（12.6s ~ 16.5s）：極光深藍冬夜 ＋ 雙層飄雪金星 ＋ 預告圓徽 ＋ 流光燙金大字！
          const act5T = t36 - 12.6;
          const fadeIn = Math.min(1, act5T / 0.55);

          const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          skyGrad.addColorStop(0, `rgba(2, 6, 23, ${0.96 * fadeIn})`);
          skyGrad.addColorStop(0.55, `rgba(12, 34, 78, ${0.94 * fadeIn})`);
          skyGrad.addColorStop(1, `rgba(30, 27, 75, ${0.96 * fadeIn})`);
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          // 波動極光彩帶（Aurora）
          ctx.save();
          ctx.globalAlpha = 0.24 * fadeIn;
          for (let ab = 0; ab < 2; ab++) {
            const ag = ctx.createLinearGradient(0, 110 + ab * 90, 0, 340 + ab * 90);
            ag.addColorStop(0, 'rgba(56, 189, 248, 0)');
            ag.addColorStop(0.5, ab === 0 ? '#38bdf8' : '#a855f7');
            ag.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.moveTo(0, 220 + ab * 80);
            for (let x = 0; x <= VIEW_W; x += 64) {
              const y = 200 + ab * 70 + Math.sin(x * 0.005 + nowSec * (1.2 + ab * 0.5)) * 42;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(VIEW_W, 380 + ab * 80);
            ctx.lineTo(0, 380 + ab * 80);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // 雙層雪花與四角閃爍金星
          ctx.save();
          ctx.globalAlpha = 0.9 * fadeIn;
          for (let i = 0; i < 48; i++) {
            const spd = 28 + (i % 5) * 14;
            const sx = (i * 97 + nowSec * spd) % VIEW_W;
            const sy = (i * 71 + nowSec * (spd * 1.15)) % VIEW_H;
            if (i % 4 === 0) {
              // 四角閃爍金星
              const sr = 5 + Math.sin(nowSec * 6 + i) * 2.5;
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.moveTo(sx, sy - sr);
              ctx.lineTo(sx + sr * 0.35, sy - sr * 0.35);
              ctx.lineTo(sx + sr, sy);
              ctx.lineTo(sx + sr * 0.35, sy + sr * 0.35);
              ctx.lineTo(sx, sy + sr);
              ctx.lineTo(sx - sr * 0.35, sy + sr * 0.35);
              ctx.lineTo(sx - sr, sy);
              ctx.lineTo(sx - sr * 0.35, sy - sr * 0.35);
              ctx.closePath();
              ctx.fill();
            } else {
              ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#bae6fd';
              ctx.beginPath();
              ctx.arc(sx, sy, 2 + (i % 3) * 1.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();

          // 中央預告圓徽：小武老師 cry＋思進教頭＋俊志主任預告剪影
          ctx.save();
          ctx.globalAlpha = fadeIn;
          const medX = VIEW_W * 0.5;
          const medY = 236;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(medX, medY, 92, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          ctx.save();
          ctx.beginPath();
          ctx.arc(medX, medY, 88, 0, Math.PI * 2);
          ctx.clip();
          const b1S = typeof getBossSheet === 'function' ? getBossSheet('bigmonster1', 'run') : null;
          const b2S = typeof getBossSheet === 'function' ? getBossSheet('bigmonster2', 'run') : null;
          const cS = (window._w94Sheets && window._w94Sheets.cry && window._w94Sheets.cry.frames) ? window._w94Sheets.cry : null;
          if (b1S && b1S.frames && b1S.frames[0]) {
            const f = b1S.frames[0];
            ctx.drawImage(b1S.img, f.sx, f.sy, f.sw, f.sh, medX - 108, medY - 58, 92, 130);
          }
          if (b2S && b2S.frames && b2S.frames[0]) {
            const f = b2S.frames[0];
            ctx.drawImage(b2S.img, f.sx, f.sy, f.sw, f.sh, medX + 16, medY - 58, 92, 130);
          }
          if (cS && cS.frames && cS.frames.length) {
            const f = cS.frames[Math.floor(nowSec * 6) % cS.frames.length] || cS.frames[0];
            ctx.drawImage(cS.img, f.sx, f.sy, f.sw, f.sh, medX - 58, medY - 68, 116, 152);
          }
          ctx.restore();
          ctx.restore();

          // 流光燙金主標題
          const scalePop = act5T < 0.28 ? (1.5 - (act5T / 0.28) * 0.5) : 1.0;
          ctx.save();
          ctx.globalAlpha = fadeIn;
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 5;
          ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
          ctx.strokeText('🔥 NEXT CHAPTER・全新篇章震撼預告 🔥', VIEW_W * 0.5, 108);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('🔥 NEXT CHAPTER・全新篇章震撼預告 🔥', VIEW_W * 0.5, 108);

          ctx.save();
          ctx.translate(VIEW_W * 0.5, 412);
          ctx.scale(scalePop, scalePop);
          const tGrad = ctx.createLinearGradient(0, -34, 0, 34);
          tGrad.addColorStop(0, '#fef9c3');
          tGrad.addColorStop(0.5, '#facc15');
          tGrad.addColorStop(1, '#f97316');
          ctx.lineWidth = 11;
          ctx.strokeStyle = '#451a03';
          ctx.font = '900 50px "Microsoft JhengHei", sans-serif';
          const chTitle = '❄️ 為了寒假作業，拯救小武老師大作戰！ ❄️';
          ctx.strokeText(chTitle, 0, 0, VIEW_W - 76);
          ctx.fillStyle = tGrad;
          ctx.fillText(chTitle, 0, 0, VIEW_W - 76);
          ctx.restore();

          ctx.lineWidth = 5;
          ctx.strokeStyle = '#0f172a';
          ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
          ctx.strokeText('🌻 雙魔王聯手襲來——第十章・寒假作業救師大冒險，敬請期待！', VIEW_W * 0.5, 492);
          ctx.fillStyle = '#ffffff';
          ctx.fillText('🌻 雙魔王聯手襲來——第十章・寒假作業救師大冒險，敬請期待！', VIEW_W * 0.5, 492);

          ctx.font = '900 18px "Courier New", monospace';
          ctx.fillStyle = '#bae6fd';
          ctx.fillText('TO BE CONTINUED...', VIEW_W * 0.5, 578);
          ctx.restore();
        }
        ctx.restore();
      } else if (gameState === 'castleEnd' && castleEnding.phase === 'tribute') {
        ctx.save();
        // 精緻半透明星光慶祝橫幅（確保文字置中、高對比且絕不被邊緣裁切）
        const boxW = 920;
        const boxH = castleEnding.textStep >= 2 ? 210 : 112;
        const boxX = (VIEW_W - boxW) / 2;
        const boxY = 166;
        const borderCol = currentStage === 28 ? '#c084fc' : (currentStage === 24 ? '#f97316' : (currentStage === 20 ? '#f472b6' : (currentStage === 16 ? '#c084fc' : (currentStage === 12 ? '#f472b6' : '#facc15'))));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 24);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 6;
        const maxTxtW = boxW - 72;
        if (currentStage === 32) {
          const heroLabel = players.map((p) => p.hero.name).join(' & ');
          ctx.font = '900 42px "Courier New", "Microsoft JhengHei", monospace';
          const line1 = `THANK YOU ${heroLabel}!`;
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
            const line2 = '🧹🌟 你成功解救了魔法少女－萁！';
            ctx.strokeText(line2, VIEW_W / 2, 298, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 298, maxTxtW);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
            const line3 = '✨ 第 14 位隱藏英雄【魔法少女－萁】已正式解鎖加入戰隊！';
            ctx.strokeText(line3, VIEW_W / 2, 344, maxTxtW);
            ctx.fillText(line3, VIEW_W / 2, 344, maxTxtW);
          }
        } else if (currentStage === 28) {
          const heroLabel = players.map((p) => p.hero.name).join(' & ');
          ctx.font = '900 42px "Courier New", "Microsoft JhengHei", monospace';
          const line1 = `THANK YOU ${heroLabel}!`;
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#7dd3fc';
            ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
            const line2 = '⚡ 你成功解救了田徑飛毛腿－宸！';
            ctx.strokeText(line2, VIEW_W / 2, 298, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 298, maxTxtW);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
            const line3 = '✨ 第 13 位隱藏英雄【田徑飛毛腿－宸】已正式解鎖加入戰隊！';
            ctx.strokeText(line3, VIEW_W / 2, 344, maxTxtW);
            ctx.fillText(line3, VIEW_W / 2, 344, maxTxtW);
          }
        } else if (currentStage === 24) {
          const heroLabel = players.map((p) => p.hero.name).join(' & ');
          ctx.font = '900 42px "Courier New", "Microsoft JhengHei", monospace';
          const line1 = `THANK YOU ${heroLabel}!`;
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#7dd3fc';
            ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
            const line2 = '🏐 你成功解救了排球王牌－翊！';
            ctx.strokeText(line2, VIEW_W / 2, 298, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 298, maxTxtW);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
            const line3 = '✨ 第 12 位隱藏英雄【排球王牌－翊】已正式解鎖加入戰隊！';
            ctx.strokeText(line3, VIEW_W / 2, 344, maxTxtW);
            ctx.fillText(line3, VIEW_W / 2, 344, maxTxtW);
          }
        } else if (currentStage === 20) {
          const heroLabel = players.map((p) => p.hero.name).join(' & ');
          ctx.font = '900 42px "Courier New", "Microsoft JhengHei", monospace';
          const line1 = `THANK YOU ${heroLabel}!`;
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#fbcfe8';
            ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
            const line2 = '👑 你成功解救了城堡公主－卉！';
            ctx.strokeText(line2, VIEW_W / 2, 298, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 298, maxTxtW);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
            const line3 = '✨ 第 11 位隱藏英雄【城堡公主－卉】已正式解鎖加入戰隊！';
            ctx.strokeText(line3, VIEW_W / 2, 344, maxTxtW);
            ctx.fillText(line3, VIEW_W / 2, 344, maxTxtW);
          }
        } else if (currentStage === 16) {
          const heroLabel = players.map((p) => p.hero.name).join(' & ');
          ctx.font = '900 42px "Courier New", "Microsoft JhengHei", monospace';
          const line1 = `THANK YOU ${heroLabel}!`;
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#e9d5ff';
            ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
            const line2 = '🍄 你成功解救了蘑菇女孩－芳！';
            ctx.strokeText(line2, VIEW_W / 2, 298, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 298, maxTxtW);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
            const line3 = '不過……新的大冒險還在下一個城堡裡等著你們！';
            ctx.strokeText(line3, VIEW_W / 2, 344, maxTxtW);
            ctx.fillText(line3, VIEW_W / 2, 344, maxTxtW);
          }
        } else if (currentStage === 12) {
          const heroLabel = players.map((p) => p.hero.name).join(' & ');
          ctx.font = '900 42px "Courier New", "Microsoft JhengHei", monospace';
          const line1 = `THANK YOU ${heroLabel}!`;
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#f9a8d4';
            ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
            const line2 = '🍄 你成功解救了蘑菇女孩－煊！';
            ctx.strokeText(line2, VIEW_W / 2, 298, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 298, maxTxtW);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
            const line3 = '不過……新的大冒險還在下一個城堡裡等著你們！';
            ctx.strokeText(line3, VIEW_W / 2, 344, maxTxtW);
            ctx.fillText(line3, VIEW_W / 2, 344, maxTxtW);
          }
        } else {
          ctx.font = '900 40px "Microsoft JhengHei", sans-serif';
          const line1 = 'THANK YOU 向日葵英雄！';
          ctx.strokeText(line1, VIEW_W / 2, 234, maxTxtW);
          ctx.fillText(line1, VIEW_W / 2, 234, maxTxtW);

          if (castleEnding.textStep >= 2) {
            ctx.fillStyle = '#fde047';
            ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
            const line2 = '東勢國小全校平安！不過……寒假作業還在下一個城堡裡！😂';
            ctx.strokeText(line2, VIEW_W / 2, 304, maxTxtW);
            ctx.fillText(line2, VIEW_W / 2, 304, maxTxtW);
          }
        }
        ctx.restore();
      }

      if (w4_1LightningFx.timer > 0) {
        const lx = w4_1LightningFx.x - camX;
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 14;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx - 26, 140);
        ctx.lineTo(lx + 24, 270);
        ctx.lineTo(lx - 18, 420);
        ctx.lineTo(lx, GROUND_Y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      }
      if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
    }

    function render(nowSec) {
      const dpr = canvas.width / VIEW_W;
      ctx.save();
      ctx.scale(dpr, dpr);

      if (shakeTime > 0) {
        ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      }

      if (bonusRoom.active) {
        drawBonusRoom(nowSec);
        drawOverlays(nowSec);
        if ((currentStage >= 45 && currentStage <= 48) && window.vipCam && typeof window.vipCam.draw === 'function') { window.vipCam.draw(ctx, VIEW_W, VIEW_H); }
      } else if (w2CloudRoom.active) {
        drawW2CloudRoom(nowSec);
        drawOverlays(nowSec);
        if ((currentStage >= 45 && currentStage <= 48) && window.vipCam && typeof window.vipCam.draw === 'function') { window.vipCam.draw(ctx, VIEW_W, VIEW_H); }
      } else {
        drawBackground(nowSec);
        drawGroundAndPits();
        drawLevelObjects(nowSec);
        drawEnemies(nowSec);
        drawPlayer(nowSec);
        drawProjectilesAndFx(nowSec);
        if (onlineCoop.inMatch) drawCoopIndicators(nowSec);
        if (typeof drawPartyPkArenaOverlay === 'function' && isPkArenaStage()) drawPartyPkArenaOverlay(nowSec);
        else if (typeof drawPartyBossPinataOverlay === 'function' && isBossPinataStage()) drawPartyBossPinataOverlay(nowSec);
        else if (typeof drawPartyRelayOverlay === 'function' && isRelayStage()) drawPartyRelayOverlay(nowSec);
        else if (typeof drawPartyFloorLavaOverlay === 'function' && isFloorLavaStage()) drawPartyFloorLavaOverlay(nowSec);
        else if (typeof drawPartyCoinRushOverlay === 'function' && isCoinRushStage()) drawPartyCoinRushOverlay(nowSec);
        else if (typeof drawPartyParkourOverlay === 'function' && isPartyStage()) drawPartyParkourOverlay(nowSec);
        drawOverlays(nowSec);
        if ((currentStage >= 45 && currentStage <= 48) && window.vipCam && typeof window.vipCam.draw === 'function') { window.vipCam.draw(ctx, VIEW_W, VIEW_H); }
      }

      ctx.restore();
    }



    /* ================================================================
       🏆 排位前三名英雄展示窗 — 獨立 Canvas 繪製（含頭飾、背飾、戰衣光環、氣場）
       ================================================================ */
    function drawRankPodiumHero(tCtx, w, h, hero, cosmetics, nowSec, rankNum) {
      if (!tCtx || !hero) return;
      tCtx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const footY = h * 0.84;
      const bob = Math.sin(nowSec * 3.4 + rankNum) * 3.2;
      const cos = (cosmetics && typeof cosmetics === 'object') ? cosmetics : {};

      // 1. 排位名次聚光燈底座光暈
      tCtx.save();
      const spotCol = rankNum === 1 ? 'rgba(250, 204, 21, 0.34)' : (rankNum === 2 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(251, 146, 60, 0.28)');
      const spotGrad = tCtx.createRadialGradient(cx, h * 0.56, 8, cx, h * 0.56, w * 0.46);
      spotGrad.addColorStop(0, spotCol);
      spotGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      tCtx.fillStyle = spotGrad;
      tCtx.beginPath();
      tCtx.arc(cx, h * 0.56, w * 0.46, 0, Math.PI * 2);
      tCtx.fill();

      // 腳底頒獎台光圈
      tCtx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      tCtx.beginPath();
      tCtx.ellipse(cx, footY + 4, w * 0.28, 9, 0, 0, Math.PI * 2);
      tCtx.fill();
      tCtx.restore();

      // 2. 特殊服裝／戰衣光環法陣 (style)
      if (cos.style) {
        const stId = cos.style;
        let cMain = '#38bdf8', cSub = '#a855f7';
        if (stId === 'style_gold') { cMain = '#fde047'; cSub = '#f59e0b'; }
        else if (stId === 'style_xmas') { cMain = '#ef4444'; cSub = '#22c55e'; }
        else if (stId === 'style_phoenix') { cMain = `hsl(${(nowSec * 120) % 360}, 95%, 64%)`; cSub = '#f97316'; }
        else if (stId === 'style_prism') { cMain = `hsl(${(nowSec * 90) % 360}, 90%, 68%)`; cSub = '#38bdf8'; }

        tCtx.save();
        tCtx.translate(cx, footY + 2);
        const rx = w * 0.34, ry = 12;
        const gRing = tCtx.createRadialGradient(0, 0, 4, 0, 0, rx);
        gRing.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
        gRing.addColorStop(0.6, 'rgba(56, 189, 248, 0.14)');
        gRing.addColorStop(1, 'rgba(0,0,0,0)');
        tCtx.fillStyle = gRing;
        tCtx.beginPath(); tCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); tCtx.fill();

        tCtx.strokeStyle = cMain;
        tCtx.lineWidth = 2.4;
        tCtx.setLineDash([8, 6]);
        tCtx.lineDashOffset = -nowSec * 36;
        tCtx.beginPath(); tCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); tCtx.stroke();
        tCtx.strokeStyle = cSub;
        tCtx.lineWidth = 1.6;
        tCtx.lineDashOffset = nowSec * 28;
        tCtx.beginPath(); tCtx.ellipse(0, 0, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2); tCtx.stroke();
        tCtx.setLineDash([]);

        for (let k = 0; k < 5; k++) {
          const prog = (nowSec * 0.65 + k / 5) % 1;
          const ang = nowSec * 2.2 + k * (Math.PI * 2 / 5);
          const mx = Math.cos(ang) * rx * 0.82;
          const my = -prog * (h * 0.62);
          tCtx.globalAlpha = Math.sin(prog * Math.PI) * 0.9;
          tCtx.fillStyle = k % 2 === 0 ? cMain : '#fde047';
          tCtx.beginPath(); tCtx.arc(mx, my, 2.2 + (1 - prog) * 1.6, 0, Math.PI * 2); tCtx.fill();
        }
        tCtx.restore();
      }

      // 決定主角繪製尺寸
      const heroDrawH = h * 0.56;
      const heroY = footY + bob;

      // 3. 背飾 (back：翅膀／披風／書包)
      if (cos.back) {
        const bkId = cos.back;
        const bkImg = (typeof getCosmeticOptionalSprite === 'function') ? getCosmeticOptionalSprite(bkId) : null;
        const isWing = (bkId === 'back_starwing' || bkId === 'back_rainbow' || bkId === 'back_phoenix');
        const flap = 1 + Math.sin(nowSec * 5.2 + rankNum) * 0.06;
        tCtx.save();
        tCtx.translate(cx, heroY - heroDrawH * (isWing ? 0.66 : 0.52));
        tCtx.scale(flap, 1);

        if (bkImg && bkImg.complete && bkImg.naturalWidth > 0) {
          const bw = isWing ? w * 0.88 : w * 0.56;
          const bh = bw * (bkImg.naturalHeight / Math.max(1, bkImg.naturalWidth));
          tCtx.drawImage(bkImg, -bw / 2, -bh / 2, bw, bh);
        } else if (isWing) {
          const wingCol1 = bkId === 'back_phoenix' ? '#f97316' : (bkId === 'back_rainbow' ? `hsl(${(nowSec * 100) % 360}, 92%, 62%)` : '#fde047');
          const wingCol2 = bkId === 'back_phoenix' ? '#ef4444' : '#38bdf8';
          [-1, 1].forEach((dir) => {
            tCtx.save();
            tCtx.scale(dir, 1);
            const g = tCtx.createLinearGradient(0, -18, 56, 16);
            g.addColorStop(0, wingCol1); g.addColorStop(1, wingCol2);
            tCtx.fillStyle = g;
            tCtx.strokeStyle = '#fef08a';
            tCtx.lineWidth = 2;
            tCtx.beginPath();
            tCtx.moveTo(6, 0);
            tCtx.quadraticCurveTo(38, -32, 60, -18);
            tCtx.quadraticCurveTo(50, 2, 34, 14);
            tCtx.quadraticCurveTo(22, 16, 6, 8);
            tCtx.closePath();
            tCtx.fill(); tCtx.stroke();
            tCtx.restore();
          });
        } else if (bkId === 'back_xmas' || bkId === 'back_cape') {
          tCtx.fillStyle = bkId === 'back_xmas' ? '#dc2626' : '#ef4444';
          tCtx.strokeStyle = bkId === 'back_xmas' ? '#ffffff' : '#991b1b';
          tCtx.lineWidth = 2.5;
          tCtx.beginPath();
          tCtx.moveTo(-18, -14); tCtx.lineTo(18, -14);
          tCtx.lineTo(30, 34); tCtx.lineTo(-30, 34);
          tCtx.closePath();
          tCtx.fill(); tCtx.stroke();
        } else if (bkId === 'back_bag') {
          tCtx.fillStyle = '#facc15'; tCtx.strokeStyle = '#92400e'; tCtx.lineWidth = 2;
          tCtx.beginPath(); tCtx.roundRect(-24, -12, 48, 36, 8); tCtx.fill(); tCtx.stroke();
        } else if (bkId === 'back_leaf') {
          tCtx.fillStyle = '#22c55e'; tCtx.strokeStyle = '#14532d'; tCtx.lineWidth = 2.2;
          tCtx.beginPath(); tCtx.moveTo(-16, -12); tCtx.lineTo(16, -12); tCtx.lineTo(26, 30); tCtx.lineTo(-26, 30); tCtx.closePath(); tCtx.fill(); tCtx.stroke();
        } else if (bkId === 'back_shell') {
          tCtx.fillStyle = '#16a34a'; tCtx.strokeStyle = '#14532d'; tCtx.lineWidth = 2.4;
          tCtx.beginPath(); tCtx.ellipse(0, 6, 26, 30, 0, 0, Math.PI * 2); tCtx.fill(); tCtx.stroke();
          tCtx.fillStyle = '#86efac'; tCtx.beginPath(); tCtx.ellipse(0, 4, 15, 19, 0, 0, Math.PI * 2); tCtx.fill();
        } else if (bkId === 'back_pencil') {
          tCtx.save(); tCtx.rotate(-0.55);
          tCtx.fillStyle = '#facc15'; tCtx.strokeStyle = '#92400e'; tCtx.lineWidth = 2;
          tCtx.beginPath(); tCtx.roundRect(-8, -36, 16, 56, 3); tCtx.fill(); tCtx.stroke();
          tCtx.fillStyle = '#f472b6'; tCtx.fillRect(-8, -43, 16, 9); tCtx.strokeRect(-8, -43, 16, 9);
          tCtx.fillStyle = '#fde68a'; tCtx.beginPath(); tCtx.moveTo(-8, 20); tCtx.lineTo(8, 20); tCtx.lineTo(0, 36); tCtx.closePath(); tCtx.fill(); tCtx.stroke();
          tCtx.restore();
        } else if (bkId === 'back_cloud') {
          tCtx.fillStyle = 'rgba(255,255,255,0.95)'; tCtx.strokeStyle = '#7dd3fc'; tCtx.lineWidth = 2;
          tCtx.beginPath(); tCtx.arc(-18, 6, 15, 0, Math.PI * 2); tCtx.arc(0, -4, 19, 0, Math.PI * 2); tCtx.arc(18, 6, 15, 0, Math.PI * 2); tCtx.fill(); tCtx.stroke();
        }
        tCtx.restore();
      }

      // 4. 繪製主角本體（優先 stand/run 精靈圖，無則使用 avatar）
      const sheet = (spriteCache.stand && spriteCache.stand[hero.key]) || (spriteCache.run && spriteCache.run[hero.key]);
      const avImg = spriteCache.avatars && spriteCache.avatars[hero.key];
      let actualDrawH = heroDrawH;
      tCtx.save();
      if (cos.style) {
        tCtx.shadowColor = cos.style === 'style_phoenix' ? '#f97316' : (cos.style === 'style_gold' ? '#fde047' : '#38bdf8');
        tCtx.shadowBlur = 12;
      }
      if (sheet && sheet.img && sheet.frames && sheet.frames.length) {
        const fIdx = Math.floor(nowSec * 3.5) % sheet.frames.length;
        const f = sheet.frames[fIdx] || sheet.frames[0];
        const dw = heroDrawH * (f.sw / Math.max(1, f.sh));
        tCtx.drawImage(sheet.img, f.sx, f.sy, f.sw, f.sh, cx - dw / 2, heroY - heroDrawH, dw, heroDrawH);
      } else if (avImg && avImg.complete && avImg.naturalWidth > 0) {
        const sz = heroDrawH * 0.88;
        actualDrawH = sz;
        tCtx.save();
        tCtx.beginPath();
        tCtx.arc(cx, heroY - sz / 2 - 4, sz / 2, 0, Math.PI * 2);
        tCtx.clip();
        tCtx.drawImage(avImg, cx - sz / 2, heroY - sz - 4, sz, sz);
        tCtx.restore();
      } else {
        tCtx.font = '56px sans-serif';
        tCtx.textAlign = 'center';
        tCtx.fillText(hero.icon || '🌻', cx, heroY - 22);
      }
      tCtx.restore();

      // 5. 頭飾 (hat：皇冠／鳳凰羽冠／聖誕帽／博士帽／兔耳／花環)
      if (cos.hat) {
        const htId = cos.hat;
        const htImg = (typeof getCosmeticOptionalSprite === 'function') ? getCosmeticOptionalSprite(htId) : null;
        tCtx.save();
        tCtx.translate(cx, heroY - actualDrawH - 2);
        if (htImg && htImg.complete && htImg.naturalWidth > 0) {
          const hw = w * 0.36;
          const hh = hw * (htImg.naturalHeight / Math.max(1, htImg.naturalWidth));
          tCtx.drawImage(htImg, -hw / 2, -hh * 0.78, hw, hh);
        } else if (htId === 'hat_crown' || htId === 'hat_phoenix') {
          tCtx.fillStyle = htId === 'hat_phoenix' ? '#fb923c' : '#facc15';
          tCtx.strokeStyle = htId === 'hat_phoenix' ? '#fde047' : '#92400e';
          tCtx.lineWidth = 2;
          tCtx.beginPath();
          tCtx.moveTo(-18, 2); tCtx.lineTo(-21, -15); tCtx.lineTo(-8, -6);
          tCtx.lineTo(0, -21); tCtx.lineTo(8, -6); tCtx.lineTo(21, -15); tCtx.lineTo(18, 2);
          tCtx.closePath();
          tCtx.fill(); tCtx.stroke();
          tCtx.fillStyle = htId === 'hat_phoenix' ? '#ec4899' : '#ef4444';
          tCtx.beginPath(); tCtx.arc(0, -6, 3.6, 0, Math.PI * 2); tCtx.fill();
        } else if (htId === 'hat_santa') {
          tCtx.fillStyle = '#dc2626'; tCtx.strokeStyle = '#7f1d1d'; tCtx.lineWidth = 2;
          tCtx.beginPath(); tCtx.moveTo(-18, 1); tCtx.quadraticCurveTo(-4, -24, 18, -12); tCtx.lineTo(16, 1); tCtx.closePath(); tCtx.fill(); tCtx.stroke();
          tCtx.fillStyle = '#ffffff';
          tCtx.beginPath(); tCtx.roundRect(-20, -2, 40, 8, 4); tCtx.fill();
          tCtx.beginPath(); tCtx.arc(19, -11, 5, 0, Math.PI * 2); tCtx.fill();
        } else if (htId === 'hat_grad') {
          tCtx.fillStyle = '#1e293b'; tCtx.strokeStyle = '#facc15'; tCtx.lineWidth = 1.8;
          tCtx.beginPath(); tCtx.moveTo(-22, -8); tCtx.lineTo(0, -18); tCtx.lineTo(22, -8); tCtx.lineTo(0, 1); tCtx.closePath(); tCtx.fill(); tCtx.stroke();
        } else {
          const def = COSMETIC_BY_ID[htId];
          tCtx.font = '24px sans-serif';
          tCtx.textAlign = 'center';
          tCtx.fillText((def && def.icon) ? def.icon : '👑', 0, -2);
        }
        tCtx.restore();
      }

      // 6. 氣場特效 (aura：鳳凰火羽／雷霆／雪花／櫻花／彩虹星塵／泡泡)
      if (cos.aura) {
        const auId = cos.aura;
        tCtx.save();
        for (let k = 0; k < 6; k++) {
          const ang = nowSec * 2.4 + k * (Math.PI * 2 / 6);
          const rx = w * 0.34, ry = h * 0.28;
          const px = cx + Math.cos(ang) * rx;
          const py = (heroY - heroDrawH * 0.5) + Math.sin(ang) * ry;
          tCtx.globalAlpha = 0.78;
          if (auId === 'aura_phoenix') tCtx.fillStyle = k % 2 === 0 ? '#fb923c' : `hsl(${(nowSec * 140 + k * 55) % 360}, 95%, 65%)`;
          else if (auId === 'aura_thunder') tCtx.fillStyle = k % 2 === 0 ? '#38bdf8' : '#fde047';
          else if (auId === 'aura_xmas') tCtx.fillStyle = k % 2 === 0 ? '#ffffff' : '#ef4444';
          else if (auId === 'aura_sakura') tCtx.fillStyle = '#f9a8d4';
          else if (auId === 'aura_rainbow') tCtx.fillStyle = `hsl(${(nowSec * 110 + k * 60) % 360}, 92%, 66%)`;
          else tCtx.fillStyle = 'rgba(125, 211, 252, 0.85)';
          tCtx.beginPath();
          tCtx.arc(px, py, auId === 'aura_bubble' ? 4.2 : 3.2, 0, Math.PI * 2);
          tCtx.fill();
        }
        tCtx.restore();
      }
    }

    // =========================================================================
    // 🎨 第 45 關（12-1 叢林遺跡）專屬繪製（全部正確扣除 camX！）
    // =========================================================================
    function drawStage12_1Sprite1x4(img, frameIdx, screenX, bottomY, drawW, drawH, flipX, flash) {
      if (!img || !img.complete || !img.naturalWidth) return false;
      const fw = img.naturalWidth / 4;
      const fh = img.naturalHeight;
      const sx = Math.max(0, Math.min(3, frameIdx | 0)) * fw;
      ctx.save();
      ctx.translate(screenX, bottomY);
      if (flipX) ctx.scale(-1, 1);
      if (flash > 0) ctx.filter = 'brightness(2.1)';
      ctx.drawImage(img, sx, 0, fw, fh, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      return true;
    }

    function drawStage12_1World(nowSec) {
      if (!contraState || !contraState.stage12 || !contraState.stage12.active) return;
      const s12 = contraState.stage12;
      const A = window._w12Assets || {};

      // 1. 放大版紅色爆炸油桶 (66x86)
      s12.barrels.forEach((bar) => {
        if (bar.exploded) return;
        const sx = bar.x - camX;
        if (sx + bar.w < -120 || sx > VIEW_W + 120) return;
        ctx.save();
        if (bar.flash > 0) ctx.filter = 'brightness(2.0)';
        if (A.oilBarrel && A.oilBarrel.complete && A.oilBarrel.naturalWidth > 0) {
          ctx.drawImage(A.oilBarrel, sx, bar.y - bar.h, bar.w, bar.h);
        } else {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(sx, bar.y - bar.h, bar.w, bar.h);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 14px sans-serif';
          ctx.fillText('TNT', sx + 16, bar.y - bar.h * 0.45);
        }
        ctx.restore();
      });

      // 2. UP 武器強化箱
      s12.crates.forEach((cr) => {
        if (cr.broken) return;
        const sx = cr.x - camX;
        if (sx + cr.w < -120 || sx > VIEW_W + 120) return;
        ctx.save();
        if (cr.flash > 0) ctx.filter = 'brightness(2.0)';
        if (A.crateUp && A.crateUp.complete && A.crateUp.naturalWidth > 0) {
          ctx.drawImage(A.crateUp, sx, cr.y - cr.h, cr.w, cr.h);
        } else {
          ctx.fillStyle = '#d97706';
          ctx.fillRect(sx, cr.y - cr.h, cr.w, cr.h);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText('UP', sx + 16, cr.y - cr.h * 0.42);
        }
        ctx.restore();
      });

      // 2b. 12-2 沙包掩體與機槍碉堡
      if (Array.isArray(s12.sandbags)) {
        s12.sandbags.forEach((sb) => {
          const sx = sb.x - camX;
          if (sx + sb.w < -60 || sx > VIEW_W + 60) return;
          ctx.save();
          ctx.fillStyle = '#a1885f';
          ctx.strokeStyle = '#45351e';
          ctx.lineWidth = 2;
          for (let row = 0; row < 2; row++) {
            const cnt = row === 0 ? 3 : 2;
            const offX = row === 0 ? 0 : 14;
            for (let k = 0; k < cnt; k++) {
              ctx.beginPath();
              if (ctx.roundRect) ctx.roundRect(sx + offX + k * 28, sb.y - 18 - row * 16, 28, 18, 7);
              else ctx.rect(sx + offX + k * 28, sb.y - 18 - row * 16, 28, 18);
              ctx.fill();
              ctx.stroke();
            }
          }
          ctx.restore();
        });
      }

      if (Array.isArray(s12.bunkers)) {
        s12.bunkers.forEach((bk) => {
          if (bk.dead) return;
          const sx = bk.x - camX;
          if (sx + bk.w < -140 || sx > VIEW_W + 140) return;
          const cx = sx + bk.w * 0.5;
          const facing = (bk.facing === 1) ? 1 : -1;
          ctx.save();
          if (bk.flash > 0) ctx.filter = 'brightness(2.0)';
          if (A.bunkerMg && A.bunkerMg.complete && A.bunkerMg.naturalWidth > 0) {
            // 接地陰影
            ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
            ctx.beginPath();
            ctx.ellipse(cx, bk.y + 3, 82, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            // bunker_mg.png 原圖槍管朝右；面對左側玩家時水平翻轉
            const drawW = 196;
            const drawH = drawW * (A.bunkerMg.naturalHeight / Math.max(1, A.bunkerMg.naturalWidth));
            const padSink = Math.round(drawH * 0.21);
            ctx.save();
            ctx.translate(cx, bk.y + padSink);
            if (facing < 0) ctx.scale(-1, 1);
            ctx.drawImage(A.bunkerMg, -drawW * 0.5, -drawH, drawW, drawH);
            ctx.restore();
            // 開火槍口火光
            if ((bk.fireFlash || 0) > 0) {
              const muzX = cx + facing * 74;
              const muzY = bk.y - bk.h * 0.56;
              ctx.fillStyle = '#f97316';
              ctx.beginPath(); ctx.arc(muzX, muzY, 13 + Math.random() * 4, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fef9c3';
              ctx.beginPath(); ctx.arc(muzX, muzY, 6 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            ctx.fillStyle = '#475569';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(sx, bk.y - bk.h, bk.w, bk.h, [18, 18, 0, 0]);
            else ctx.rect(sx, bk.y - bk.h, bk.w, bk.h);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(sx + 8, bk.y - bk.h * 0.68, bk.w - 16, 18);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(facing < 0 ? sx - 12 : sx + bk.w - 14, bk.y - bk.h * 0.62, 26, 8);
          }
          ctx.restore();
          // 碉堡血條（獨立繪製不受閃白濾鏡影響）
          const rBk = Math.max(0, bk.hp / bk.maxHp);
          const barW = 104;
          const barY = bk.y - bk.h - 28;
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.72)';
          ctx.fillRect(cx - barW * 0.5, barY, barW, 8);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(cx - barW * 0.5 + 1, barY + 1, (barW - 2) * rBk, 6);
          ctx.restore();
        });
      }

      // 2c. 12-2 人質（隨機出現：一真老師、宗聖老師，以及會變煙霧消失的仿冒東勢金城武！）
      if (Array.isArray(s12.hostages)) {
        s12.hostages.forEach((h) => {
          if (h.state === 'gone') return;
          const sx = h.x - camX;
          if (sx < -120 || sx > VIEW_W + 120) return;
          const tType = h.teacherType || (h.isAyu ? 'xiaowu_fake' : 'yichen');
          const isFakeXiaowu = (tType === 'xiaowu_fake');

          // 決定要用的 1×4 專屬人質精靈圖
          let customImg = null;
          if (h.state === 'tied') {
            if (tType === 'yichen') customImg = A.yichenTied;
            else if (tType === 'zongsheng') customImg = A.zongshengTied;
            else customImg = A.xiaowuTied;
          } else {
            if (tType === 'yichen') customImg = A.yichenRun;
            else if (tType === 'zongsheng') customImg = A.zongshengRun;
          }
          const hasCustom = !!(customImg && customImg.complete && customImg.naturalWidth > 0);
          const ayuSheet = (!hasCustom && isFakeXiaowu && window._w94Sheets)
            ? (h.state === 'tied' ? window._w94Sheets.cry : window._w94Sheets.hi)
            : null;
          const hasAyuSheet = !!(ayuSheet && typeof ayuSheet === 'object' && ayuSheet.frames && ayuSheet.frames.length);

          ctx.save();
          // 接地陰影
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.beginPath();
          ctx.ellipse(sx, h.y + 2, 30, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          // 只有尚未提供自繪綁繩精靈圖時，才補畫後方木柱
          if (h.state === 'tied' && !hasCustom) {
            ctx.fillStyle = '#78350f';
            ctx.strokeStyle = '#291507';
            ctx.lineWidth = 2;
            ctx.fillRect(sx - 8, h.y - 96, 16, 96);
            ctx.strokeRect(sx - 8, h.y - 96, 16, 96);
          }

          if (hasCustom) {
            const fw = customImg.naturalWidth / 4;
            const fh = customImg.naturalHeight;
            const fps = (h.state === 'tied') ? 5.5 : 11;
            const fIdx = Math.floor(h.animT * fps) % 4;
            const dH = (h.state === 'tied') ? 96 : 100;
            const dW = Math.max(76, dH * (fw / Math.max(1, fh)));
            const padSink = Math.round(dH * 0.08);
            const hopY = (h.state === 'freed') ? -Math.abs(Math.sin(h.animT * 12)) * 10 : 0;
            ctx.save();
            ctx.translate(sx, h.y + padSink + hopY);
            // 跑走圖原圖朝右；向左撤退時水平翻轉
            if (h.state !== 'tied' && (h.runDir || -1) < 0) ctx.scale(-1, 1);
            ctx.drawImage(customImg, fIdx * fw, 0, fw, fh, -dW * 0.5, -dH, dW, dH);
            ctx.restore();
          } else if (hasAyuSheet) {
            const wiggle = (h.state === 'tied') ? Math.sin(h.animT * 10) * 2.5 : 0;
            const fIdx = Math.floor(h.animT * 6) % ayuSheet.frames.length;
            const fr = ayuSheet.frames[fIdx] || ayuSheet.frames[0];
            const dH = 94;
            const dW = Math.max(48, dH * (fr.sw / Math.max(1, fr.sh)));
            ctx.save();
            ctx.translate(sx + wiggle, h.y);
            if (h.state === 'flee') ctx.scale(-1, 1);
            ctx.drawImage(ayuSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
            ctx.restore();
          } else {
            const wiggle = (h.state === 'tied') ? Math.sin(h.animT * 10) * 2.5 : 0;
            ctx.translate(sx + wiggle, h.y);
            ctx.fillStyle = isFakeXiaowu ? '#2563eb' : (tType === 'yichen' ? '#1e293b' : '#1e3a8a');
            ctx.fillRect(-13, -34, 26, 34);
            ctx.fillStyle = isFakeXiaowu ? '#f8fafc' : (tType === 'yichen' ? '#e2e8f0' : '#1e293b');
            ctx.fillRect(-16, -64, 32, 32);
            ctx.fillStyle = '#fed7aa';
            ctx.beginPath(); ctx.arc(0, -76, 15, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.arc(0, -82, 15, Math.PI, 0); ctx.fill();
          }
          ctx.restore();

          // 提示氣泡（自繪綁繩圖不再重複疊粗線條）
          if (h.state === 'tied') {
            ctx.save();
            if (!hasCustom) {
              ctx.strokeStyle = '#d97706';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(sx - 18, h.y - 46); ctx.lineTo(sx + 18, h.y - 42);
              ctx.moveTo(sx - 18, h.y - 34); ctx.lineTo(sx + 18, h.y - 30);
              ctx.stroke();
            }
            ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            const msgH = isFakeXiaowu
              ? '😭 救我！我是東勢金城武！'
              : (tType === 'yichen' ? '😭 救命！一真老師！' : '😭 救命！宗聖老師！');
            ctx.strokeText(msgH, sx, h.y - 104 + Math.sin(nowSec * 8) * 3);
            ctx.fillText(msgH, sx, h.y - 104 + Math.sin(nowSec * 8) * 3);
            ctx.restore();
          } else if (h.state === 'freed' || h.state === 'flee') {
            ctx.save();
            ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#4ade80';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            const freeMsg = tType === 'yichen' ? '😄 謝謝！一真老師先撤啦！' : '😄 感謝相救！宗聖老師安全囉！';
            ctx.strokeText(freeMsg, sx, h.y - 106);
            ctx.fillText(freeMsg, sx, h.y - 106);
            ctx.restore();
          }
        });
      }

      // 2d. 12-2 霸氣重裝裝甲車（未上車時停在橋上顯示 IN ▼；上車後改由 drawPlayerInSlugVehicle 繪製露頭駕駛！）
      if (s12.vehicle && s12.vehicle.alive && !s12.vehicle.destroyed && !s12.vehicle.mounted) {
        const v = s12.vehicle;
        const sx = v.x - camX;
        if (sx > -280 && sx < VIEW_W + 280) {
          drawStage12SlugBody(v, sx, v.y, nowSec, 0);
          ctx.save();
          const barY = v.y - v.h - 14;
          for (let hpI = 0; hpI < v.maxHp; hpI++) {
            ctx.fillStyle = hpI < v.hp ? '#4ade80' : 'rgba(15,23,42,0.75)';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.fillRect(sx - 50 + hpI * 26, barY, 22, 9);
            ctx.strokeRect(sx - 50 + hpI * 26, barY, 22, 9);
          }
          const bobIn = Math.sin(nowSec * 9) * 7;
          ctx.font = '900 24px "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 5;
          ctx.strokeText('IN ▼', sx, barY - 12 + bobIn);
          ctx.fillStyle = Math.sin(nowSec * 12) > 0 ? '#fde047' : '#fb923c';
          ctx.fillText('IN ▼', sx, barY - 12 + bobIn);
          ctx.restore();
        }
      }

      // 2e. 12-3 減速墨漬池（硯台墨砲兵與課本魔王潑墨干擾）
      if (Array.isArray(s12.inkPuddles) && s12.inkPuddles.length > 0) {
        s12.inkPuddles.forEach((pd) => {
          const sx = pd.x - camX;
          if (sx < -120 || sx > VIEW_W + 120) return;
          const alpha = Math.min(1, pd.life / 1.0);
          ctx.save();
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = '#090d16';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(sx, pd.y - 3, pd.r, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
          const bOff = Math.sin(nowSec * 6 + pd.x) * 14;
          ctx.beginPath();
          ctx.ellipse(sx + bOff, pd.y - 5, pd.r * 0.32, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '900 11px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🖤 減速墨漬', sx, pd.y - 18);
          ctx.restore();
        });
      }

      // 3. 武器升級 / 補血 / 手榴彈掉落物
      s12.pickups.forEach((pk) => {
        const sx = pk.x - camX;
        if (sx < -60 || sx > VIEW_W + 60) return;
        const bob = Math.sin(nowSec * 6) * 5;
        ctx.save();
        ctx.translate(sx, pk.y + bob);
        ctx.fillStyle = pk.reward === 'HEAL' ? '#16a34a' : (pk.reward === 'BOMB' ? '#dc2626' : '#f59e0b');
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pk.reward === 'HEAL' ? '💚' : (pk.reward === 'BOMB' ? '💣+5' : pk.reward), 0, 1);
        ctx.restore();
      });

      // 4. 四種叢林／鐵橋雜兵（支援高台火箭筒兵專屬 1x4 去背精靈圖）
      s12.soldiers.forEach((sol) => {
        if (sol.dead) return;
        const sx = sol.x - camX;
        if (sx < -180 || sx > VIEW_W + 180) return;
        const is123New = (sol.type === 'runaway_page' || sol.type === 'ink_cannon' || sol.type === 'stamp_heavy');
        const hasRpgImg = (sol.type === 'rpg' && A.rpgSoldier && A.rpgSoldier.complete && A.rpgSoldier.naturalWidth > 0);
        const img123 = sol.type === 'runaway_page' ? A.runawayPage : (sol.type === 'ink_cannon' ? A.inkCannon : (sol.type === 'stamp_heavy' ? A.stampSoldier : null));
        const has123Img = !!(is123New && img123 && img123.complete && img123.naturalWidth > 0);
        const img = has123Img ? img123 : (hasRpgImg ? A.rpgSoldier : ((sol.type === 'scout' || sol.type === 'rpg') ? A.scout : (sol.type === 'shield' ? A.shield : A.para)));
        const flipX = (has123Img || hasRpgImg) ? (sol.dir > 0) : (sol.dir < 0);
        const drawW = has123Img ? Math.round(sol.w * 1.42) : (hasRpgImg ? Math.round(sol.w * 1.48) : sol.w);
        const drawH = has123Img ? Math.round(sol.h * 1.18) : (hasRpgImg ? Math.round(sol.h * 1.12) : sol.h);
        const ok = drawStage12_1Sprite1x4(img, sol.frame, sx, sol.y, drawW, drawH, flipX, sol.flash);
        if (!ok) {
          ctx.fillStyle = sol.type === 'runaway_page' ? '#fef3c7' : (sol.type === 'ink_cannon' ? '#1e293b' : (sol.type === 'stamp_heavy' ? '#be123c' : (sol.type === 'shield' ? '#3b82f6' : (sol.type === 'rpg' ? '#f97316' : '#ef4444'))));
          ctx.fillRect(sx - sol.w * 0.4, sol.y - sol.h, sol.w * 0.8, sol.h);
          if (is123New) {
            ctx.fillStyle = sol.type === 'runaway_page' ? '#991b1b' : '#fde047';
            ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(sol.type === 'runaway_page' ? '頁' : (sol.type === 'ink_cannon' ? '墨' : '印'), sx, sol.y - sol.h * 0.45);
          }
        }
        if (sol.type === 'rpg' && !hasRpgImg) {
          ctx.save();
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          const rx = sol.dir < 0 ? (sx - 44) : (sx - 8);
          ctx.fillRect(rx, sol.y - sol.h * 0.68, 52, 12);
          ctx.strokeRect(rx, sol.y - sol.h * 0.68, 52, 12);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(sol.dir < 0 ? rx - 6 : rx + 50, sol.y - sol.h * 0.70, 8, 16);
          ctx.restore();
        }
        const ratio = Math.max(0, sol.hp / sol.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(sx - 28, sol.y - sol.h - 12, 56, 7);
        ctx.fillStyle = sol.type === 'shield' && sol.blocking ? '#38bdf8' : '#22c55e';
        ctx.fillRect(sx - 27, sol.y - sol.h - 11, 54 * ratio, 5);
      });

      // 5. 關底 Boss：遺跡重裝叢林坦克（原圖朝左 -> facingRight 時才水平翻轉）
      const tb = s12.tankBoss;
      if (tb && !tb.dead) {
        const sx = (tb.x + (tb.recoilX || 0)) - camX;
        if (sx > -340 && sx < VIEW_W + 340) {
          const ok = drawStage12_1Sprite1x4(A.tankBoss, tb.frame, sx, tb.y, tb.w, tb.h, tb.facingRight, tb.flash);
          if (!ok) {
            ctx.fillStyle = '#365314';
            ctx.fillRect(sx - tb.w * 0.45, tb.y - tb.h, tb.w * 0.9, tb.h);
          }
        }
      }

      // 5b. 12-2 中段小 Boss：裝甲機槍吉普車（支援 armored_jeep_1x4.png）
      if (s12.jeepBoss && !s12.jeepBoss.dead) {
        const jp = s12.jeepBoss;
        const sx = jp.x - camX;
        if (sx > -260 && sx < VIEW_W + 260) {
          ctx.save();
          ctx.translate(sx, jp.y);
          // 接地陰影
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath();
          ctx.ellipse(0, -2, 92, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          if (jp.flash > 0) ctx.filter = 'brightness(2.0)';
          // armored_jeep_1x4.png 原圖朝左；向右時水平翻轉
          if (jp.dir > 0) ctx.scale(-1, 1);
          if (A.armoredJeep && A.armoredJeep.complete && A.armoredJeep.naturalWidth > 0) {
            const fw = A.armoredJeep.naturalWidth / 4;
            const fh = A.armoredJeep.naturalHeight;
            const fps = jp.state === 'ram' ? 16 : (jp.state === 'patrol' ? 9 : 4);
            const fIdx = Math.floor(nowSec * fps) % 4;
            const drawW = 240;
            const drawH = Math.max(150, drawW * (fh / Math.max(1, fw)));
            const bounceY = (jp.state === 'ram' || jp.state === 'patrol') ? Math.sin(nowSec * 22) * 2.2 : 0;
            ctx.drawImage(A.armoredJeep, fIdx * fw, 0, fw, fh, -drawW * 0.5, -drawH * 0.84 + bounceY, drawW, drawH);
            // 車頂雙管機槍開火火光
            if (jp.muzzleFlash > 0) {
              ctx.save();
              ctx.fillStyle = '#fef08a';
              ctx.shadowColor = '#f97316';
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.ellipse(-66, -124 + bounceY, 16, 8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          } else {
            ctx.fillStyle = '#3f6212';
            ctx.strokeStyle = '#1a2e05';
            ctx.lineWidth = 3;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-84, -76, 168, 52, 10);
            else ctx.rect(-84, -76, 168, 52);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#334155';
            ctx.fillRect(-16, -104, 52, 28);
            ctx.strokeRect(-16, -104, 52, 28);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-66, -96, 52, 10);
            for (const wx of [-52, 52]) {
              ctx.fillStyle = '#0f172a';
              ctx.beginPath(); ctx.arc(wx, -22, 24, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#94a3b8';
              ctx.beginPath(); ctx.arc(wx, -22, 10, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
          const jr = Math.max(0, jp.hp / jp.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.72)';
          ctx.fillRect(sx - 68, jp.y - 156, 136, 11);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(sx - 67, jp.y - 155, 134 * jr, 9);
        }
      }

      // 5c. 12-2 關底 Boss：遺跡重裝武裝直升機（支援 boss_chopper_1x4.png）
      const hb = s12.heliBoss;
      if (hb && !hb.dead) {
        const sx = hb.x - camX;
        if (sx > -380 && sx < VIEW_W + 380) {
          ctx.save();
          ctx.translate(sx, hb.y);
          if (hb.flash > 0) ctx.filter = 'brightness(2.0)';
          // boss_chopper_1x4.png 原圖朝左；朝右飛行時水平翻轉
          if (hb.facingRight) ctx.scale(-1, 1);
          const hoverTilt = Math.sin((hb.hoverT || 0) * 2.5) * 0.04;
          ctx.rotate(hoverTilt);
          if (A.bossChopper && A.bossChopper.complete && A.bossChopper.naturalWidth > 0) {
            const fw = A.bossChopper.naturalWidth / 4;
            const fh = A.bossChopper.naturalHeight;
            const fIdx = Math.floor((hb.rotorPhase || 0) * 0.65) % 4;
            const drawW = 370;
            const drawH = Math.max(220, drawW * (fh / Math.max(1, fw)));
            ctx.drawImage(A.bossChopper, fIdx * fw, 0, fw, fh, -drawW * 0.5, -drawH * 0.52, drawW, drawH);
            // 機首格林機砲開火火光
            if (hb.muzzleFlash > 0) {
              ctx.save();
              ctx.fillStyle = '#fef08a';
              ctx.shadowColor = '#f97316';
              ctx.shadowBlur = 18;
              ctx.beginPath();
              ctx.ellipse(-152, 66, 22, 11, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          } else {
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(45, -18);
            ctx.lineTo(145, -28);
            ctx.lineTo(155, -56);
            ctx.lineTo(132, -56);
            ctx.lineTo(122, -8);
            ctx.lineTo(45, 16);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.save();
            ctx.translate(142, -40);
            ctx.rotate(hb.rotorPhase * 1.4);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-3, -24, 6, 48);
            ctx.restore();
            const hg = ctx.createLinearGradient(0, -56, 0, 48);
            hg.addColorStop(0, '#475569');
            hg.addColorStop(0.5, '#1e293b');
            hg.addColorStop(1, '#0f172a');
            ctx.fillStyle = hg;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-108, -42, 178, 84, [42, 24, 20, 36]);
            else ctx.rect(-108, -42, 178, 84);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(-62, -12, 34, 22, -0.15, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(-18, 6, 62, 26);
            ctx.strokeRect(-18, 6, 62, 26);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-98, 28, 42, 12);
            const bladeW = 148 + Math.sin(hb.rotorPhase) * 28;
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-10, -64, 20, 24);
            ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
            ctx.fillRect(-bladeW, -68, bladeW * 2, 7);
          }
          ctx.restore();
        }
      }

      // 5c2. 12-3 錯別字封印石牌（射破即可掀開國語課本大魔王護盾！）
      if (Array.isArray(s12.typoTablets) && s12.typoTablets.length > 0) {
        s12.typoTablets.forEach((tb) => {
          if (tb.dead) return;
          const sx = tb.x - camX;
          if (sx < -120 || sx > VIEW_W + 120) return;
          ctx.save();
          ctx.translate(sx, tb.y);
          if (tb.flash > 0) ctx.filter = 'brightness(1.9)';
          const tg = ctx.createLinearGradient(0, -tb.h * 0.5, 0, tb.h * 0.5);
          tg.addColorStop(0, '#fef3c7');
          tg.addColorStop(1, '#f59e0b');
          ctx.fillStyle = tg;
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(-tb.w * 0.5, -tb.h * 0.5, tb.w, tb.h, 10);
          else ctx.rect(-tb.w * 0.5, -tb.h * 0.5, tb.w, tb.h);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#991b1b';
          ctx.font = '900 22px "DFKai-SB", "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tb.bad, 0, -2);
          ctx.fillStyle = '#7f1d1d';
          ctx.font = '900 11px "Microsoft JhengHei", sans-serif';
          ctx.fillText('🎯 射破錯字破防', 0, tb.h * 0.5 - 8);
          const tr = Math.max(0, tb.hp / Math.max(1, tb.maxHp));
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(-44, -tb.h * 0.5 - 12, 88, 7);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-43, -tb.h * 0.5 - 11, 86 * tr, 5);
          ctx.restore();
        });
      }

      // 5c3. 12-3 關底最終大魔王：國語課本大魔王【三層破封印・合書芯】（支援 mandarin_book.png）
      const bb = s12.bookBoss;
      if (bb && !bb.dead) {
        const sx = bb.x - camX;
        if (sx > -420 && sx < VIEW_W + 420) {
          ctx.save();
          ctx.translate(sx, bb.y);
          if (bb.shieldOpen) {
            const pGlow = 0.55 + 0.35 * Math.sin(nowSec * 14);
            const gR = ctx.createRadialGradient(0, 0, 35, 0, 0, 178);
            gR.addColorStop(0, `rgba(253, 224, 71, ${pGlow})`);
            gR.addColorStop(0.65, 'rgba(249, 115, 22, 0.32)');
            gR.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = gR;
            ctx.beginPath(); ctx.arc(0, 0, 178, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.save();
            ctx.rotate(nowSec * 0.8);
            ctx.strokeStyle = bb.sealLayer >= 3 ? 'rgba(244, 63, 94, 0.82)' : 'rgba(56, 189, 248, 0.72)';
            ctx.lineWidth = 4;
            ctx.setLineDash([16, 10]);
            ctx.beginPath(); ctx.arc(0, 0, 146, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          if (bb.flash > 0) ctx.filter = 'brightness(2.0)';
          if (bb.facingRight) ctx.scale(-1, 1);
          if (A.mandarinBook && A.mandarinBook.complete && A.mandarinBook.naturalWidth > 0) {
            const fw = A.mandarinBook.naturalWidth / 4;
            const fh = A.mandarinBook.naturalHeight;
            const fIdx = Math.max(0, Math.min(3, Math.floor(bb.frame || 0)));
            const drawW = 340;
            const drawH = Math.max(255, drawW * (fh / Math.max(1, fw)));
            ctx.drawImage(A.mandarinBook, fIdx * fw, 0, fw, fh, -drawW * 0.5, -drawH * 0.52, drawW, drawH);
          } else {
            ctx.fillStyle = bb.shieldOpen ? '#fef08a' : '#be123c';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.fillRect(-115, -110, 230, 220);
            ctx.strokeRect(-115, -110, 230, 220);
            ctx.fillStyle = bb.shieldOpen ? '#991b1b' : '#ffffff';
            ctx.font = '900 44px "DFKai-SB", serif';
            ctx.textAlign = 'center';
            ctx.fillText('國語', 0, -10);
            ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
            ctx.fillText('課本大魔王', 0, 42);
          }
          ctx.restore();

          ctx.save();
          const tagY = bb.y - 152;
          const tagTxt = bb.shieldOpen
            ? `⚡ 合書芯露出！2.5× 破防 (${Math.max(0, bb.breakTimer).toFixed(1)}s)`
            : `🛡️ 第 ${bb.sealLayer}/3 層封印護盾（射錯字牌／打斷毛筆印章破防）`;
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          const tw = Math.ceil(ctx.measureText(tagTxt).width) + 22;
          ctx.fillStyle = bb.shieldOpen ? 'rgba(180, 83, 9, 0.92)' : 'rgba(15, 23, 42, 0.88)';
          ctx.strokeStyle = bb.shieldOpen ? '#fde047' : '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(sx - tw * 0.5, tagY - 14, tw, 26, 999);
          else ctx.rect(sx - tw * 0.5, tagY - 14, tw, 26);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = bb.shieldOpen ? '#fef9c3' : '#bae6fd';
          ctx.textAlign = 'center';
          ctx.fillText(tagTxt, sx, tagY + 4);
          ctx.restore();

          if (bb.activePart) {
            const ap = bb.activePart;
            const apx = ap.x - camX;
            const apy = ap.y;
            const pctT = Math.max(0, ap.timer / Math.max(0.1, ap.maxTimer));
            const pctHp = Math.max(0, ap.hp / Math.max(1, ap.maxHp));
            ctx.save();
            ctx.translate(apx, apy);
            ctx.fillStyle = ap.flash > 0 ? 'rgba(255,255,255,0.85)' : (ap.kind === 'brush' ? 'rgba(30, 64, 175, 0.82)' : 'rgba(190, 18, 60, 0.86)');
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(0, 0, ap.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(0, 0, ap.r + 7, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (1 - pctT));
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 24px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(ap.kind === 'brush' ? '🖌️' : '💮', 0, -4);
            ctx.font = '900 11px "Microsoft JhengHei", sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.fillText('打斷破防!', 0, 22);
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.fillRect(-34, -ap.r - 16, 68, 7);
            ctx.fillStyle = '#4ade80';
            ctx.fillRect(-33, -ap.r - 15, 66 * pctHp, 5);
            ctx.restore();
          }
        }
      }

      // 5c4. 12-3 通關「優」字封印大印壓印動畫（支援 seal_stamp.png）
      if (s12.sealVictory) {
        const sv = s12.sealVictory;
        const sx = sv.x - camX;
        const prog = Math.min(1, sv.t / 0.45);
        const stampScale = prog < 1 ? (2.8 - 1.8 * prog) : (1.0 + Math.sin(Math.min(1, (sv.t - 0.45) * 8) * Math.PI) * 0.08);
        ctx.save();
        ctx.translate(sx, sv.y);
        ctx.scale(stampScale, stampScale);
        if (sv.impacted) {
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 24;
        }
        if (A.sealStamp && A.sealStamp.complete && A.sealStamp.naturalWidth > 0) {
          ctx.drawImage(A.sealStamp, -128, -128, 256, 256);
        } else {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 92px "DFKai-SB", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('優', 0, 6);
        }
        ctx.restore();
      }

      // 5d. 玩家手榴彈與裝甲主砲繪製
      if (Array.isArray(s12.playerGrenades)) {
        s12.playerGrenades.forEach((gr) => {
          const sx = gr.x - camX;
          if (sx < -90 || sx > VIEW_W + 90) return;
          ctx.save();
          ctx.translate(sx, gr.y);
          if (gr.kind === 'slugCannon') {
            // 裝甲重砲彈依飛行拋物線角度旋轉，套用 1×4 火焰砲彈精靈圖
            const flyAng = Math.atan2(gr.vy || 0, gr.vx || 1);
            ctx.rotate(flyAng);
            if (A.slugCannon && A.slugCannon.complete && A.slugCannon.naturalWidth > 0) {
              const fw = A.slugCannon.naturalWidth / 4;
              const fh = A.slugCannon.naturalHeight;
              const fIdx = Math.floor(nowSec * 18) % 4;
              const drawW = 92;
              const drawH = Math.max(46, drawW * (fh / Math.max(1, fw)));
              ctx.drawImage(A.slugCannon, fIdx * fw, 0, fw, fh, -drawW * 0.56, -drawH * 0.5, drawW, drawH);
            } else {
              ctx.fillStyle = '#f97316';
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = 12;
              ctx.beginPath(); ctx.arc(0, 0, gr.r, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fef9c3';
              ctx.beginPath(); ctx.arc(0, 0, gr.r * 0.55, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            ctx.rotate(gr.rot || 0);
            if (A.grenade && A.grenade.complete && A.grenade.naturalWidth > 0) {
              ctx.drawImage(A.grenade, -19, -19, 38, 38);
            } else {
              ctx.fillStyle = '#365314';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.ellipse(0, 2, 10, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#94a3b8';
              ctx.fillRect(-4, -14, 8, 6);
              ctx.fillStyle = '#f97316';
              ctx.beginPath(); ctx.arc(5, -14, 3.5, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        });
      }

      // 5e. 螢幕左上戰術小條（顯示手榴彈顆數 [E/C] 與裝甲車操作提示）
      ctx.save();
      const hudY = 126;
      const gCnt = Math.max(0, Number(s12.grenades ?? 10));
      const p0 = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : (players && players[0]);
      const inVeh = !!(p0 && p0.inSlugVehicle);
      const isInkSlow = !!(p0 && (p0.inkSlowTimer || 0) > 0);
      const bbHud = s12.bookBoss && !s12.bookBoss.dead && s12.bossTriggered ? s12.bookBoss : null;
      const pillTxt = inVeh
        ? `🚜 裝甲車主砲 [E/C]：${gCnt} ｜ 按 ↓+跳 下車`
        : (bbHud
          ? (bbHud.shieldOpen
            ? `💣 手榴彈 [E/C]：${gCnt} ｜ ⚡ 合書芯 2.5× 破防 (${Math.max(0, bbHud.breakTimer).toFixed(1)}s)`
            : `💣 手榴彈 [E/C]：${gCnt} ｜ 📖 第 ${bbHud.sealLayer}/3 層封印${isInkSlow ? ' ｜ 🖤 墨漬減速' : ''}`)
          : `💣 手榴彈 [E / C]：${gCnt} 顆${isInkSlow ? ' ｜ 🖤 墨漬減速中！' : ''}`);
      ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
      const pw = Math.ceil(ctx.measureText(pillTxt).width) + 26;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = inVeh ? '#4ade80' : '#f97316';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(16, hudY, pw, 30, 999);
      else ctx.rect(16, hudY, pw, 30);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = inVeh ? '#86efac' : '#fde047';
      ctx.textAlign = 'left';
      ctx.fillText(pillTxt, 29, hudY + 20);
      ctx.restore();

      // 6. 敵方投射物
      s12.enemyProjectiles.forEach((pr) => {
        const sx = pr.x - camX;
        if (sx < -60 || sx > VIEW_W + 60) return;
        ctx.save();
        if (pr.kind === 'cannon') {
          ctx.fillStyle = '#fb923c';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'rocket') {
          const angR = Math.atan2(pr.vy || 0, pr.vx || -1);
          ctx.translate(sx, pr.y);
          ctx.rotate(angR);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-16, -5, 24, 10);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(18, 0); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(-18, 0, 5 + Math.random() * 3, 0, Math.PI * 2); ctx.fill();
        } else if (pr.kind === 'grenade') {
          ctx.translate(sx, pr.y);
          // 敵方手榴彈外圍微紅警示光環（一眼區分敵我手榴彈）
          ctx.fillStyle = 'rgba(239, 68, 68, 0.30)';
          ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
          ctx.rotate(nowSec * 9);
          if (A.grenade && A.grenade.complete && A.grenade.naturalWidth > 0) {
            ctx.drawImage(A.grenade, -18, -18, 36, 36);
          } else {
            ctx.fillStyle = '#365314';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.ellipse(0, 2, 10, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
        } else if (pr.kind === 'ink_bomb') {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(sx, pr.y, pr.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(sx - 4, pr.y - 4, 3.5, 0, Math.PI * 2); ctx.fill();
        } else if (pr.kind === 'ink_wave') {
          ctx.translate(sx, pr.y);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(0, 0, pr.r * 1.35, pr.r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '900 13px "DFKai-SB", serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('墨', 0, 1);
        } else if (pr.kind === 'stamp_wave') {
          ctx.translate(sx, pr.y);
          ctx.fillStyle = '#be123c';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(-pr.r, -pr.r, pr.r * 2, pr.r * 2, 6);
          else ctx.rect(-pr.r, -pr.r, pr.r * 2, pr.r * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 18px "DFKai-SB", serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('印', 0, 1);
        } else if (pr.kind === 'mortar') {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, pr.y, pr.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // 7. 油桶與砲彈爆炸衝擊波（含仿冒東勢金城武煙霧彈消失雲團！）
      s12.explosions.forEach((ex) => {
        const sx = ex.x - camX;
        const alpha = Math.max(0, ex.life / ex.maxLife);
        ctx.save();
        if (ex.isSmoke) {
          ctx.globalAlpha = alpha * 0.92;
          const puffs = [
            { dx: 0, dy: 0, s: 0.62 },
            { dx: -ex.r * 0.42, dy: -ex.r * 0.16, s: 0.48 },
            { dx: ex.r * 0.42, dy: -ex.r * 0.14, s: 0.48 },
            { dx: -ex.r * 0.24, dy: ex.r * 0.24, s: 0.44 },
            { dx: ex.r * 0.26, dy: ex.r * 0.22, s: 0.44 }
          ];
          puffs.forEach((pf) => {
            const pr = Math.max(4, ex.r * pf.s);
            const sg = ctx.createRadialGradient(sx + pf.dx, ex.y + pf.dy, pr * 0.12, sx + pf.dx, ex.y + pf.dy, pr);
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.6, '#cbd5e1');
            sg.addColorStop(1, 'rgba(148,163,184,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(sx + pf.dx, ex.y + pf.dy, pr, 0, Math.PI * 2);
            ctx.fill();
          });
        } else {
          ctx.globalAlpha = alpha * 0.78;
          const grad = ctx.createRadialGradient(sx, ex.y, ex.r * 0.1, sx, ex.y, Math.max(1, ex.r));
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.55, '#f97316');
          grad.addColorStop(1, 'rgba(220,38,38,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, ex.y, ex.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }



    // ========================================================================
    // 🌋 第 48 關（12-4）：遺跡崩塌逃亡戰繪製＋巨型鑽頭裝甲車＋4 幕過場動畫
    // ========================================================================
    function drawStage12_4World(nowSec) {
      if (currentStage !== 48 || !contraState || !contraState.stage12 || !contraState.stage12.isEscape124) return;
      const s12 = contraState.stage12;
      const A = window._w12Assets || {};
      const db = s12.drillBoss;
      const cs = s12.cutscene124;

      /* 12-4 戰車統一由 drawPlayerInSlugVehicle 繪製 */

      // 2. 繪製崩塌天花板落石預警與巨石
      if (Array.isArray(s12.boulders124)) {
        for (const rk of s12.boulders124) {
          const sx = rk.x - camX;
          if (sx < -60 || sx > VIEW_W + 60) continue;
          ctx.save();
          if (rk.warn > 0) {
            ctx.strokeStyle = Math.sin(nowSec * 30) > 0 ? '#ef4444' : '#fde047';
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 8]);
            ctx.beginPath(); ctx.moveTo(sx, 70); ctx.lineTo(sx, GROUND_Y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.fillText('⚠️ 落石！', sx, 98);
          } else {
            ctx.translate(sx, rk.y);
            ctx.rotate(rk.rot || 0);
            ctx.fillStyle = rk.flash > 0 ? '#ffffff' : '#57534e';
            ctx.strokeStyle = '#292524';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const rr = rk.r * (k % 2 === 0 ? 1.05 : 0.80);
              if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(2, 2); ctx.lineTo(10, -4); ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 3. 繪製後方追擊的「🌋 巨型鑽頭裝甲車 (1×4)」
      if (db && (!db.dead || (cs && cs.active && (cs.act || 0) === 0))) {
        const dx = db.x - camX;
        const dy = db.y;
        const isHit = (bossRef && bossRef.hitFlash > 0) || db.flash > 0;
        const sheet = A.bossDrillPursuer;
        let fIdx = 0;
        if (db.enraged || db.dead) fIdx = 3;
        else if (db.state === 'attack') fIdx = 2;
        else if (db.state === 'charge') fIdx = 1;

        ctx.save();
        const vib = Math.sin(nowSec * 34) * 2.5;
        ctx.translate(dx, dy + vib);
        if (sheet && sheet.complete && sheet.naturalWidth > 0) {
          const fw = sheet.naturalWidth / 4;
          const fh = sheet.naturalHeight;
          const dW = 350;
          const dH = Math.max(205, dW * (fh / Math.max(1, fw)));
          if (isHit) {
            if (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
            else ctx.filter = 'brightness(1.85)';
          }
          ctx.drawImage(sheet, fIdx * fw, 0, fw, fh, -dW * 0.48, -dH + 16, dW, dH);
        } else {
          ctx.fillStyle = isHit ? '#ffffff' : '#475569';
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 4;
          ctx.fillRect(-130, -165, 220, 155);
          ctx.strokeRect(-130, -165, 220, 155);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.moveTo(90, -130); ctx.lineTo(175, -75); ctx.lineTo(90, -20); ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        if (!db.dead) {
          ctx.save();
          ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          const tag = db.state === 'charge' ? '⚠️ 鑽頭充能！飛彈即將齊射！' : (db.enraged ? '🔥 鑽頭車冒煙狂暴！快集火轟爆！' : '🌋 留油桶炸退巨型鑽頭車！');
          ctx.strokeText(tag, dx + 20, dy - 210);
          ctx.fillStyle = db.state === 'charge' ? '#fde047' : '#fed7aa';
          ctx.fillText(tag, dx + 20, dy - 210);
          ctx.restore();
        }
      }

      // 4. 繪製 12-4 → 13-1 電影級 7 幕過場動畫（含小晴六芒星硬幣召喚向日葵星際戰機！）
      if (cs && cs.active) {
        if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
        if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
        const act = cs.act || 0;
        const at = cs.actT || 0;
        const w94S = window._w94Sheets || {};
        const hiSheet = (w94S.hi && w94S.hi.frames) ? w94S.hi : null;
        const crySheet = (w94S.cry && w94S.cry.frames) ? w94S.cry : null;
        const A13 = window._w13Assets || {};
        const hero2Img = (typeof spriteCache !== 'undefined' && spriteCache.fullBody && spriteCache.fullBody.hero2)
          ? spriteCache.fullBody.hero2
          : (A13.hero2Full && A13.hero2Full.complete && A13.hero2Full.naturalWidth > 0 ? A13.hero2Full : null);

        // 小工具：繪製精緻 3D 金紅六芒星魔法硬幣
        const drawHexagramCoin = (cx, cy, rad, spinPhase, whiteHot = 0) => {
          ctx.save();
          ctx.translate(cx, cy);
          const scaleX = Math.max(0.22, Math.abs(Math.cos(spinPhase)));
          ctx.scale(scaleX, 1);
          // 外發光
          const cg = ctx.createRadialGradient(0, 0, rad * 0.2, 0, 0, rad * 1.9);
          cg.addColorStop(0, whiteHot > 0.3 ? 'rgba(255,255,255,0.95)' : 'rgba(253,224,71,0.75)');
          cg.addColorStop(0.55, 'rgba(249,115,22,0.35)');
          cg.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(0, 0, rad * 1.9, 0, Math.PI * 2); ctx.fill();

          // 金邊＋深紅內盤
          ctx.fillStyle = whiteHot > 0.5 ? '#ffffff' : '#b91c1c';
          ctx.strokeStyle = whiteHot > 0.5 ? '#fef08a' : '#facc15';
          ctx.lineWidth = Math.max(2.5, rad * 0.16);
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

          if (whiteHot < 0.7) {
            // 金色六芒星（正三角＋倒三角）
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = Math.max(1.8, rad * 0.11);
            const rStar = rad * 0.72;
            for (const dir of [-1, 1]) {
              ctx.beginPath();
              for (let k = 0; k < 3; k++) {
                const ang = (dir < 0 ? -Math.PI * 0.5 : Math.PI * 0.5) + (k * Math.PI * 2) / 3;
                const px = Math.cos(ang) * rStar, py = Math.sin(ang) * rStar;
                if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.closePath(); ctx.stroke();
            }
          }
          ctx.restore();
        };

        // 小工具：繪製分段動態路徑（用來畫出三角形筆畫軌跡＋光點頭）
        const drawProgressivePoly = (pts, prog) => {
          if (prog <= 0 || pts.length < 2) return null;
          const totalSegs = pts.length - 1;
          const scaled = Math.min(totalSegs, prog * totalSegs);
          const fullSegs = Math.floor(scaled);
          const rem = scaled - fullSegs;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          let tip = pts[0];
          for (let i = 0; i < fullSegs; i++) {
            ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
            tip = pts[i + 1];
          }
          if (fullSegs < totalSegs && rem > 0) {
            const p0 = pts[fullSegs], p1 = pts[fullSegs + 1];
            const tx = p0[0] + (p1[0] - p0[0]) * rem;
            const ty = p0[1] + (p1[1] - p0[1]) * rem;
            ctx.lineTo(tx, ty);
            tip = [tx, ty];
          }
          ctx.stroke();
          return tip;
        };

        ctx.save();
        // 第 2 幕起淡入遺跡外金色曙光天空濾鏡
        if (act >= 1) {
          const sunA = act === 1 ? Math.min(0.40, at * 0.25) : (act >= 4 ? 0.28 : 0.40);
          const sg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
          sg.addColorStop(0, `rgba(253, 224, 71, ${sunA * 0.55})`);
          sg.addColorStop(1, `rgba(251, 146, 60, ${sunA * 0.22})`);
          ctx.fillStyle = sg;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }

        // 第 4～7 幕：天空紫金宇宙時空裂縫（持續開啟等待向日葵星際戰機追進去！）
        if (act >= 3) {
          const vx = cs.vortexX - camX;
          const vy = cs.vortexY;
          let vOpen = 1;
          if (act === 3 && at < 1.0) vOpen = at;
          if (act === 6 && at > 4.2) vOpen = Math.max(0, 1 - (at - 4.2) / 0.9);
          if (vOpen > 0.02) {
            const vR = 118 * vOpen;
            ctx.save();
            ctx.translate(vx, vy);
            const vg = ctx.createRadialGradient(0, 0, vR * 0.08, 0, 0, vR * 1.35);
            vg.addColorStop(0, '#ffffff');
            vg.addColorStop(0.25, '#fde047');
            vg.addColorStop(0.55, 'rgba(168, 85, 247, 0.88)');
            vg.addColorStop(0.85, 'rgba(59, 7, 100, 0.55)');
            vg.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = vg;
            ctx.beginPath(); ctx.arc(0, 0, vR * 1.35, 0, Math.PI * 2); ctx.fill();
            // 旋轉星際漩渦光環
            ctx.rotate(nowSec * 3.8);
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
            ctx.lineWidth = 3.5;
            ctx.setLineDash([22, 14]);
            ctx.beginPath(); ctx.arc(0, 0, vR * 0.72, 0, Math.PI * 2); ctx.stroke();
            ctx.rotate(-nowSec * 6.5);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, vR * 0.48, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }

        // 第 2～4 幕：繪製小武老師與截胡雙魔王
        if (act >= 1 && act <= 3) {
          const suck = (act === 3 && at >= 3.2) ? Math.min(1, (at - 3.2) / 1.5) : 0;
          const sc = Math.max(0.08, 1 - suck * 0.9);
          const al = Math.max(0, 1 - suck);
          const ayuSx = cs.ayuX - camX;
          const ayuSy = cs.ayuY;
          const m1Sx = cs.m1X - camX;
          const m2Sx = cs.m2X - camX;

          ctx.save();
          ctx.globalAlpha = al;

          // 第 3～4 幕紫電束縛能量索
          if (act >= 2 && suck < 0.85) {
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(m1Sx + 15, ayuSy - 65); ctx.lineTo(ayuSx - 20, ayuSy - 65);
            ctx.moveTo(m2Sx - 15, ayuSy - 65); ctx.lineTo(ayuSx + 20, ayuSy - 65);
            ctx.stroke();
          }

          // 小武老師（第 2 幕揮手，第 3～4 幕哭哭踢腳）
          const useCry = act >= 2;
          const shAyu = useCry ? crySheet : hiSheet;
          ctx.save();
          ctx.translate(ayuSx, ayuSy);
          ctx.scale(sc, sc);
          if (shAyu && shAyu.frames.length) {
            const fr = shAyu.frames[Math.floor(nowSec * 8) % shAyu.frames.length] || shAyu.frames[0];
            const dH = 165, dW = Math.max(66, dH * (fr.sw / Math.max(1, fr.sh)));
            ctx.drawImage(shAyu.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
          } else {
            ctx.font = '74px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(useCry ? '😭' : '🧙‍♂️', 0, -20);
          }
          ctx.restore();

          // 雙魔王（第 3～4 幕衝出截胡並飛往太空）
          if (act >= 2) {
            const drawCap = (bKey, sx, lbl, col) => {
              const sh = (typeof getBossSheet === 'function') ? getBossSheet(bKey, 'run') : null;
              ctx.save();
              ctx.translate(sx, ayuSy + 6);
              ctx.scale(sc, sc);
              if (sh && sh.frames && sh.frames.length) {
                const fr = sh.frames[Math.floor(nowSec * 10) % sh.frames.length] || sh.frames[0];
                const dH = 160, dW = Math.max(60, dH * (fr.sw / Math.max(1, fr.sh)));
                ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
              }
              ctx.restore();
              if (suck < 0.5) {
                ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = col;
                ctx.fillText(lbl, sx, ayuSy - 168);
              }
            };
            drawCap('bigmonster1', m1Sx, '👹 思進教頭', '#fb7185');
            drawCap('bigmonster2', m2Sx, '😈 俊志主任', '#c084fc');
          }
          ctx.restore();
        }

        // 紫黑煙霧彈粒子（第 3 幕）
        if (Array.isArray(cs.smokePuffs) && cs.smokePuffs.length) {
          for (const sp of cs.smokePuffs) {
            const al = Math.max(0, sp.life / Math.max(0.1, sp.maxLife));
            ctx.save();
            ctx.globalAlpha = al * 0.85;
            ctx.fillStyle = sp.col || 'rgba(88, 28, 135, 0.85)';
            ctx.beginPath(); ctx.arc(sp.x - camX, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        // 🕶️ 第 5～7 幕：主角 2 小晴登場（img/hero2_full.png）＋ 裝填六芒星硬幣 ＋ 射出金光召喚巨型六芒星法陣！
        if (act >= 4) {
          const qSx = cs.qingX - camX;
          const qSy = cs.qingY;
          const cSx = cs.circleX - camX;
          const cSy = cs.circleY;

          // A. 繪製小晴（第 5、6 幕站立施法，第 7 幕跑向戰機後登機消失）
          if (!cs.qingBoarded) {
            ctx.save();
            const qGlow = ctx.createRadialGradient(qSx, qSy - 95, 16, qSx, qSy - 95, 125);
            qGlow.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
            qGlow.addColorStop(0.55, 'rgba(239, 68, 68, 0.22)');
            qGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = qGlow;
            ctx.beginPath(); ctx.arc(qSx, qSy - 95, 125, 0, Math.PI * 2); ctx.fill();

            const bob = act === 6 ? Math.abs(Math.sin(nowSec * 14)) * 10 : Math.sin(nowSec * 3.5) * 3;
            ctx.translate(qSx, qSy - bob);
            if (hero2Img && hero2Img.complete && hero2Img.naturalWidth > 0) {
              const dH = 198;
              const dW = dH * (hero2Img.naturalWidth / Math.max(1, hero2Img.naturalHeight));
              ctx.drawImage(hero2Img, -dW * 0.5, -dH + 6, dW, dH);
            } else {
              ctx.font = '82px sans-serif'; ctx.textAlign = 'center';
              ctx.fillText('🕶️', 0, -24);
            }
            // 小晴專屬名牌
            ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
            ctx.strokeText('🕶️ 主角 2・小晴', 0, -204);
            ctx.fillStyle = '#fde047';
            ctx.fillText('🕶️ 主角 2・小晴', 0, -204);
            ctx.restore();
          }

          // B. 第 5 幕（act === 4）：裝填六芒星硬幣 → 槍口充能 → 射出金色火焰光束！
          if (act === 4) {
            const muzX = qSx + 64;
            const muzY = qSy - 122;
            if (at < 2.2) {
              // 0 ~ 1.1s 舉起展示旋轉金幣；1.1 ~ 2.2s 裝填進入紅銀能量槍頂部彈艙！
              const loadP = at < 1.1 ? 0 : Math.min(1, (at - 1.1) / 1.0);
              const coinDrawX = qSx + 22 + loadP * 18;
              const coinDrawY = (qSy - 178) + loadP * 54;
              const coinRad = 22 * (1 - loadP * 0.38);
              drawHexagramCoin(coinDrawX, coinDrawY, coinRad, nowSec * 6.5, 0);
              if (at >= 1.9) {
                ctx.save();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(qSx + 40, qSy - 124, 14 + (at - 1.9) * 55, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
              }
            } else if (at < 3.2) {
              // 槍口金紅聚能蓄力！
              const chP = (at - 2.2) / 1.0;
              ctx.save();
              const cg = ctx.createRadialGradient(muzX, muzY, 3, muzX, muzY, 44 * chP + 14);
              cg.addColorStop(0, '#ffffff');
              cg.addColorStop(0.4, '#fde047');
              cg.addColorStop(0.75, 'rgba(249, 115, 22, 0.72)');
              cg.addColorStop(1, 'rgba(249, 115, 22, 0)');
              ctx.fillStyle = cg;
              ctx.beginPath(); ctx.arc(muzX, muzY, 44 * chP + 14, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            } else {
              // 發射！金紅火焰光束追蹤拖尾＋飛行中的旋轉六芒星硬幣！
              const coinSx = cs.coinX - camX;
              const coinSy = cs.coinY;
              const ctrlX = (muzX + coinSx) * 0.5;
              const ctrlY = Math.min(muzY, coinSy) - 75;
              ctx.save();
              ctx.lineCap = 'round';
              ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
              ctx.lineWidth = 24;
              ctx.beginPath(); ctx.moveTo(muzX, muzY); ctx.quadraticCurveTo(ctrlX, ctrlY, coinSx, coinSy); ctx.stroke();
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 11;
              ctx.beginPath(); ctx.moveTo(muzX, muzY); ctx.quadraticCurveTo(ctrlX, ctrlY, coinSx, coinSy); ctx.stroke();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 4;
              ctx.beginPath(); ctx.moveTo(muzX, muzY); ctx.quadraticCurveTo(ctrlX, ctrlY, coinSx, coinSy); ctx.stroke();
              ctx.restore();
              drawHexagramCoin(coinSx, coinSy, 20, nowSec * 14, 0.25);
            }
          }

          // C. 第 6～7 幕：地面巨型發光六芒星召喚法陣（雙圓環 → 正三角 → 倒三角 → 沖天召喚光柱！）
          if (act === 5 || (act === 6 && at < 3.6)) {
            const fadeOut = act === 6 ? Math.max(0, 1 - at / 3.4) : 1;
            const ringProg = act === 5 ? Math.max(0, Math.min(1, (at - 0.70) / 0.90)) : 1;
            const tri1Prog = act === 5 ? Math.max(0, Math.min(1, (at - 1.55) / 0.80)) : 1;
            const tri2Prog = act === 5 ? Math.max(0, Math.min(1, (at - 2.30) / 0.85)) : 1;
            const pillarProg = act === 5 ? Math.max(0, Math.min(1, (at - 4.70) / 0.95)) : Math.max(0, 1 - at / 2.2);

            // 落地初期（act === 5, at < 1.1）：白金強光硬幣在地面閃耀
            if (act === 5 && at < 1.15) {
              const wh = Math.min(1, at * 1.4);
              drawHexagramCoin(cSx, cSy - 6, 26 + at * 10, nowSec * 8, wh);
            }

            if (ringProg > 0 && fadeOut > 0.02) {
              const R = 175;
              const Rin = 148;
              ctx.save();
              ctx.globalAlpha = fadeOut;
              ctx.translate(cSx, cSy);
              ctx.scale(1, 0.36); // 立體透視法陣平面！
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = 22;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 6.5;

              // 1) 外圓與內圓（雙圓環）
              ctx.beginPath();
              ctx.arc(0, 0, R, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ringProg);
              ctx.stroke();
              ctx.lineWidth = 4.5;
              ctx.strokeStyle = '#fef08a';
              ctx.beginPath();
              ctx.arc(0, 0, Rin, Math.PI * 0.5, Math.PI * 0.5 + Math.PI * 2 * ringProg);
              ctx.stroke();

              // 2) 正三角形
              let sparkTip = null;
              if (tri1Prog > 0) {
                const pts1 = [0, 1, 2, 3].map((k) => {
                  const a = -Math.PI * 0.5 + (k % 3) * (Math.PI * 2 / 3);
                  return [Math.cos(a) * Rin, Math.sin(a) * Rin];
                });
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5;
                sparkTip = drawProgressivePoly(pts1, tri1Prog);
              }
              // 3) 倒三角形（完成巨型六芒星！）
              if (tri2Prog > 0) {
                const pts2 = [0, 1, 2, 3].map((k) => {
                  const a = Math.PI * 0.5 + (k % 3) * (Math.PI * 2 / 3);
                  return [Math.cos(a) * Rin, Math.sin(a) * Rin];
                });
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5;
                sparkTip = drawProgressivePoly(pts2, tri2Prog);
              }
              // 繪製正在描繪法陣的耀眼光筆頭
              if (act === 5 && at < 3.20 && sparkTip) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(sparkTip[0], sparkTip[1], 11, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();

              // 4) 法陣完成後周圍向上升起的白金光芒柱與光粒子（致敬影片 00:34！）
              if (pillarProg > 0) {
                ctx.save();
                ctx.globalAlpha = pillarProg * fadeOut;
                const pg = ctx.createLinearGradient(0, cSy - 340, 0, cSy + 20);
                pg.addColorStop(0, 'rgba(254, 240, 138, 0)');
                pg.addColorStop(0.45, 'rgba(56, 189, 248, 0.28)');
                pg.addColorStop(0.85, 'rgba(255, 255, 255, 0.55)');
                pg.addColorStop(1, 'rgba(254, 240, 138, 0.72)');
                ctx.fillStyle = pg;
                ctx.fillRect(cSx - 155, cSy - 340, 310, 360);
                for (let li = 0; li < 12; li++) {
                  const lx = cSx - 145 + (li / 11) * 290;
                  const lh = 90 + Math.sin(nowSec * 7 + li * 1.3) * 45;
                  ctx.strokeStyle = li % 2 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(253,224,71,0.7)';
                  ctx.lineWidth = 2.5;
                  ctx.beginPath(); ctx.moveTo(lx, cSy); ctx.lineTo(lx, cSy - lh); ctx.stroke();
                }
                ctx.restore();
              }
            }
          }

          // C2. 第 6 幕（at 3.2s ~ 6.4s）：主角 2 小晴熱血大喊氣泡「出來吧！向日葵戰機！」
          if (act === 5 && at >= 3.2 && at < 6.6) {
            const sPop = Math.min(1, (at - 3.2) / 0.25);
            const sFade = at > 5.8 ? Math.max(0, 1 - (at - 5.8) / 0.8) : 1;
            const bx = qSx + 48;
            const by = qSy - 258 + Math.sin(nowSec * 14) * 3;
            ctx.save();
            ctx.globalAlpha = sFade;
            ctx.translate(bx, by);
            const popSc = 0.6 + 0.4 * sPop + (at < 3.6 ? Math.sin((at - 3.2) * 18) * 0.08 : 0);
            ctx.scale(popSc, popSc);
            // 漫畫感熱血尖刺呼喊框背景
            ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-146, -34, 292, 64, 18);
            else ctx.rect(-146, -34, 292, 64);
            ctx.fill(); ctx.stroke();
            // 指向小晴的對話尖角
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
            ctx.beginPath();
            ctx.moveTo(-64, 30); ctx.lineTo(-42, 48); ctx.lineTo(-28, 30);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-64, 30); ctx.lineTo(-42, 48); ctx.lineTo(-28, 30); ctx.stroke();
            // 熱血大字
            ctx.textAlign = 'center';
            ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
            ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 4;
            ctx.strokeText('出來吧！向日葵戰機！', 0, 7);
            ctx.fillStyle = '#fef08a';
            ctx.fillText('出來吧！向日葵戰機！', 0, 7);
            ctx.restore();
          }

          // D. 召喚出來的「🌻 向日葵星際戰機 (sunflower_fighter_1x4.png)」緩緩從魔法陣浮現與登機衝刺！
          if ((act === 5 && at >= 5.0) || (act === 6 && cs.fighterScale > 0.06)) {
            const fx = cs.fighterX - camX;
            const fy = cs.fighterY;
            const fSc = Math.max(0.05, cs.fighterScale || 1);
            const emergeP = act === 5 ? Math.min(1, cs.fighterEmerge || ((at - 5.0) / 3.6)) : 1;
            const fAlpha = act === 5 ? Math.min(1, emergeP * 2.2) : 1;
            ctx.save();
            // 浮現期間以魔法陣平面為下緣裁切，呈現戰機從法陣中慢慢升起的真實感！
            if (act === 5 && emergeP < 0.96) {
              ctx.beginPath();
              ctx.rect(0, 0, VIEW_W, cSy + 8);
              ctx.clip();
            }
            ctx.globalAlpha = fAlpha;
            ctx.translate(fx, fy);
            ctx.rotate(cs.fighterAngle || 0);
            ctx.scale(fSc, fSc);

            // 戰機雙藍金離子尾焰（浮現後半段才點亮，第 7 幕加速時尾焰暴漲！）
            if (act === 6 || emergeP > 0.45) {
              const boost = (act === 6 && at >= 1.6) ? 2.4 : (act === 5 ? (emergeP - 0.45) * 1.4 : 1.0);
              const flLen = (36 + Math.sin(nowSec * 40) * 10) * Math.max(0.2, boost);
              const fg = ctx.createLinearGradient(-56, 0, -56 - flLen, 0);
              fg.addColorStop(0, '#ffffff');
              fg.addColorStop(0.35, '#38bdf8');
              fg.addColorStop(0.75, '#fde047');
              fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.fillStyle = fg;
              ctx.beginPath();
              ctx.moveTo(-54, -18); ctx.lineTo(-54 - flLen, -10); ctx.lineTo(-54, -2); ctx.closePath(); ctx.fill();
              ctx.beginPath();
              ctx.moveTo(-54, 2); ctx.lineTo(-54 - flLen, 10); ctx.lineTo(-54, 18); ctx.closePath(); ctx.fill();
            }

            // 繪製向日葵星際戰機精靈圖（剛浮現前 0.9 秒帶白金召喚亮光）
            const fIdx = (act === 6 && at >= 1.6) ? (Math.floor(nowSec * 16) % 4) : (Math.floor(nowSec * 8) % 4);
            const drewF = (typeof drawW13Sprite1x4 === 'function')
              ? drawW13Sprite1x4(A13.fighter1x4, fIdx, 182, 114, act === 5 && emergeP < 0.25)
              : false;
            if (!drewF) {
              ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
              ctx.beginPath(); ctx.moveTo(72, 0); ctx.lineTo(-42, -38); ctx.lineTo(-22, 0); ctx.lineTo(-42, 38); ctx.closePath();
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#38bdf8';
              ctx.beginPath(); ctx.ellipse(16, 0, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();

            // 戰機緩緩升空期間，在魔法陣中心補一層水平白金水紋光圈
            if (act === 5 && emergeP < 0.95) {
              ctx.save();
              ctx.globalAlpha = Math.sin(emergeP * Math.PI) * 0.85;
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.ellipse(cSx, cSy, 105 + Math.sin(nowSec * 14) * 10, 26, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // 電影上下黑邊＋底部劇情字幕框
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.fillRect(0, 0, VIEW_W, 56);
        ctx.fillRect(0, VIEW_H - 118, VIEW_W, 118);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, VIEW_H - 118); ctx.lineTo(VIEW_W, VIEW_H - 118); ctx.stroke();

        let line1 = '', line2 = '';
        if (act === 0) {
          line1 = '💥 巨型鑽頭裝甲車在身後劇烈爆炸，向日葵戰車全速衝出崩塌遺跡！';
          line2 = '🌅 終於迎來逃出生天的金色曙光……';
        } else if (act === 1) {
          line1 = '🧙‍♂️ 小武老師：「太好了！你們終於救到我了！」';
          line2 = '📚 小武老師：「滿滿的寒假作業我都準備好等你們囉～！」';
        } else if (act === 2) {
          line1 = '👹 思進教頭＆😈 俊志主任：「想得美！小武老師我們先帶去宇宙秘密基地囉～！」';
          line2 = '😭 小武老師：「救命啊──我的寒假作業還沒發完啊──快來救我──！」';
        } else if (act === 3) {
          line1 = '😈 俊志主任：「哈哈哈！陸地戰車可追不到外太空吧！我們在第 13 章等你們！」';
          line2 = '🌻 向日葵英雄：「可惡！他們逃進宇宙裂縫了，這下該怎麼追上去！？」';
        } else if (act === 4) {
          line1 = '🕶️ 小晴：「別擔心！看我的【六芒星魔法硬幣】——裝填完畢！」';
          line2 = '🔫 小晴：「發射！把我們的星際秘密武器召喚出來吧──！」';
        } else if (act === 5) {
          if (at < 3.2) {
            line1 = '✨ 六芒星魔法硬幣落地迸發白金強光，地面展開巨型【六芒星召喚法陣】！';
            line2 = '⚡ 雙圓環與六芒星光軌交織成型，強大能量正在地面匯聚……';
          } else if (at < 5.0) {
            line1 = '🕶️ 小晴大喊：「出來吧！向日葵戰機！」';
            line2 = '✨ 巨型六芒星法陣強烈共鳴，耀眼的白金召喚光柱衝破天際！';
          } else {
            line1 = '🕶️ 小晴：「出來吧！向日葵戰機！」';
            line2 = '🚀 金色光柱中，【🌻 向日葵星際戰機】正從魔法陣裡緩緩升起亮相！';
          }
        } else {
          line1 = '🌻 向日葵英雄齊喊：「老師別怕！為了寒假作業，我們開星際戰機來救你了！」';
          line2 = '🌌 全員登機全速推進！衝入宇宙裂縫，正式進入【第 13 章・星際大戰】！';
        }
        ctx.textAlign = 'center';
        ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText(line1, VIEW_W * 0.5, VIEW_H - 68);
        ctx.font = '700 18px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(line2, VIEW_W * 0.5, VIEW_H - 32);

        // 第 7 幕末段中央大字預告橫幅
        if (act === 6 && at >= 4.0) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - 350, 170, 700, 134, 22); ctx.fill(); ctx.stroke();
          ctx.font = '900 33px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#fde047';
          ctx.fillText('🚀 向日葵星際戰機・追擊出動！', VIEW_W * 0.5, 224);
          ctx.font = '900 23px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('🌌 正式邁向【第 13 章・星際救援大作戰】🌌', VIEW_W * 0.5, 272);
        }
        ctx.restore();
      }
    }


    // ========================================================================
    // 🌌 第 49 關（13-1）：太空隕石帶背景、向日葵星際戰機與軌道衛星 Boss 繪製引擎
    // ========================================================================
    window.ensureW13AssetsLoaded = function() {
      if (window._w13Assets && window._w13Assets._v10Ready) return;
      const mkCutoutFallback = (paths, doCutout) => {
        const im = new Image();
        let pi = 0;
        im.onload = () => {
          if (doCutout && typeof window.cleanW10Cutout === 'function') {
            try {
              const cleaned = window.cleanW10Cutout(im);
              if (cleaned) im._cleanedCanvas = cleaned;
            } catch (e) {}
          }
        };
        im.onerror = () => {
          pi++;
          if (pi < paths.length) im.src = paths[pi];
        };
        im.src = paths[0];
        return im;
      };
      const base = window._w13Assets || {};
      window._w13Assets = Object.assign(base, {
        _v7Ready: true,
        _v8Ready: true,
        _v9Ready: true,
        _v10Ready: true,
        // 🐉 14-1 時空裂縫・雲海魔導島專屬背景與 1×4 魔導飛龍／魔導機械巨龍精靈圖
        bgStage14_1:        base.bgStage14_1     || mkCutoutFallback(['img/bg/bg_stage14_1.jpg', 'img/bg/bg_stage14_1.png', 'img/bg_stage14_1.jpg'], false),
        boss14_1Dragon1x4:  base.boss14_1Dragon1x4 || mkCutoutFallback(['img/enemies/boss_14_1_dragon_1x4.png', 'img/enemies/boss_14_1_dragon.png', 'img/sheets/boss_14_1_dragon_1x4.png', 'img/boss_14_1_dragon_1x4.png'], true),
        mob14_1Wyvern1x4:   base.mob14_1Wyvern1x4  || mkCutoutFallback(['img/enemies/mob_14_1_wyvern_1x4.png', 'img/enemies/mob_14_1_wyvern.png', 'img/sheets/mob_14_1_wyvern_1x4.png', 'img/mob_14_1_wyvern_1x4.png'], true),
        mob14_1Turret:      base.mob14_1Turret     || mkCutoutFallback(['img/enemies/mob_14_1_turret.png', 'img/sheets/mob_14_1_turret.png', 'img/mob_14_1_turret.png'], true),
        mob14_1Gargoyle:    base.mob14_1Gargoyle   || mkCutoutFallback(['img/enemies/mob_14_1_gargoyle.png', 'img/sheets/mob_14_1_gargoyle.png', 'img/mob_14_1_gargoyle.png'], true),
        prop14_1Pillar:     base.prop14_1Pillar    || mkCutoutFallback(['img/props/prop_14_1_pillar.png', 'img/sheets/prop_14_1_pillar.png', 'img/prop_14_1_pillar.png'], true),
        // 🚀 13-4 終極艦橋專屬暗紅背景與霸氣一體成型星際毀滅母艦
        bgStage13_4:        base.bgStage13_4     || mkCutoutFallback(['img/bg/bg_stage13_4.jpg', 'img/bg/bg_stage13_4.png', 'img/bg_stage13_4.jpg'], false),
        boss13_4Flagship:   base.boss13_4Flagship || mkCutoutFallback(['img/enemies/boss_13_4_flagship.png', 'img/sheets/boss_13_4_flagship.png', 'img/boss_13_4_flagship.png'], true),
        // 📐 13-3 幾何能源核心室專屬 1×4 精靈圖（魔王、菱形水晶機甲、黃金問號箱、扇形核心）
        boss13_3Star1x4:    base.boss13_3Star1x4 || mkCutoutFallback(['img/enemies/tools_star.png', 'img/sheets/tools_star.png'], true),
        geoRhombus1x4:      base.geoRhombus1x4   || mkCutoutFallback(['img/enemies/geo_rhombus_1x4.png', 'img/sheets/geo_rhombus_1x4.png'], true),
        quizBox1x4:         base.quizBox1x4      || mkCutoutFallback(['img/props/quiz_box_1x4.png', 'img/sheets/quiz_box_1x4.png'], true),
        sectorCore1x4:      base.sectorCore1x4   || mkCutoutFallback(['img/enemies/sector_core_1x4.png', 'img/sheets/sector_core_1x4.png'], true),
        // 🌌 13-2 太空廊道背景、VIP 觀戰席挑釁圖與小武老師被綁架 1×4 精靈圖
        bgSpaceCorridor:    base.bgSpaceCorridor || mkCutoutFallback(['img/bg/bg_space_corridor.jpg'], false),
        vipStand132:        base.vipStand132     || mkCutoutFallback(['img/props/vip_stand.jpg'], false),
        xiaowuTied132:      base.xiaowuTied132   || mkCutoutFallback(['img/hostages/xiaowu_tied_1x4.png'], true),
        // ⚡ 13-2 無重力太空廊道專屬 1×4 精靈圖（恢復共用既有戰機 sunflower_fighter_1x4.png，不再搜尋不存在的 space_fighter_132_1x4.png）
        fighter132_1x4:     null,
        shieldRed1x4:       base.shieldRed1x4   || mkCutoutFallback(['img/enemies/shield_red_1x4.png', 'img/sheets/shield_red_1x4.png', 'img/shield_red_1x4.png'], true),
        shieldBlue1x4:      base.shieldBlue1x4  || mkCutoutFallback(['img/enemies/shield_blue_1x4.png', 'img/sheets/shield_blue_1x4.png', 'img/shield_blue_1x4.png'], true),
        cannonB1x4:         base.cannonB1x4     || mkCutoutFallback(['img/enemies/cannon_b_1x4.png', 'img/sheets/cannon_b_1x4.png', 'img/cannon_b_1x4.png'], true),
        blackhole1x4:       base.blackhole1x4   || mkCutoutFallback(['img/enemies/blackhole_core_1x4.png', 'img/sheets/blackhole_core_1x4.png', 'img/blackhole_core_1x4.png'], true),
        pillar1x4:          base.pillar1x4      || mkCutoutFallback(['img/props/armored_pillar_1x4.png', 'img/sheets/armored_pillar_1x4.png', 'img/armored_pillar_1x4.png'], true),
        bgSpaceAsteroid:    base.bgSpaceAsteroid || mkCutoutFallback(['img/bg/bg_space_asteroid.jpg', 'img/bg_space_asteroid.jpg', 'img/sheets/bg_space_asteroid.jpg', 'img/bg/bg_space_asteroid.png'], false),
        fighter1x4:         base.fighter1x4      || mkCutoutFallback(['img/props/sunflower_fighter_1x4.png', 'img/sheets/sunflower_fighter_1x4.png', 'img/sunflower_fighter_1x4.png'], true),
        drone1x4:           base.drone1x4        || mkCutoutFallback(['img/enemies/space_drone_1x4.png', 'img/sheets/space_drone_1x4.png', 'img/space_drone_1x4.png'], true),
        satBoss1x4:         base.satBoss1x4      || mkCutoutFallback(['img/enemies/boss_orbital_satellite_1x4.png', 'img/sheets/boss_orbital_satellite_1x4.png', 'img/boss_orbital_satellite_1x4.png'], true),
        // 🛸 4 種新敵機精靈圖（單幀朝左）
        spaceCarrier:       mkCutoutFallback(['img/enemies/space_carrier.png', 'img/sheets/space_carrier.png', 'img/space_carrier.png'], true),
        spaceStriker:       mkCutoutFallback(['img/enemies/space_striker.png', 'img/sheets/space_striker.png', 'img/space_striker.png'], true),
        spaceFrigate:       mkCutoutFallback(['img/enemies/space_frigate.png', 'img/sheets/space_frigate.png', 'img/space_frigate.png'], true),
        spaceRingOrb:       mkCutoutFallback(['img/enemies/space_ring_orb.png', 'img/sheets/space_ring_orb.png', 'img/space_ring_orb.png'], true),
        // 🎁 4 種新強化道具精靈圖（單幀）
        itemRaidenRB:       mkCutoutFallback(['img/props/item_raiden_rb.png', 'img/sheets/item_raiden_rb.png', 'img/item_raiden_rb.png'], true),
        itemRaidenHM:       mkCutoutFallback(['img/props/item_raiden_hm.png', 'img/sheets/item_raiden_hm.png', 'img/item_raiden_hm.png'], true),
        itemRaidenP:        mkCutoutFallback(['img/props/item_raiden_p.png', 'img/sheets/item_raiden_p.png', 'img/item_raiden_p.png'], true),
        itemSunflowerFairy: mkCutoutFallback(['img/props/item_sunflower_fairy.png', 'img/sheets/item_sunflower_fairy.png', 'img/item_sunflower_fairy.png'], true),
        hero2Full:          base.hero2Full       || mkCutoutFallback(['img/hero2_full.png', '/img/hero2_full.png', 'img/hero2.png'], false)
      });
    };

    window._drawW13SingleSprite = function(img, drawW, drawH, isFlash) {
      const src = (img && img._cleanedCanvas) ? img._cleanedCanvas : img;
      if (!src) return false;
      const totalW = src.naturalWidth || src.width || 0;
      const totalH = src.naturalHeight || src.height || 0;
      if (!totalW || !totalH) return false;
      if (isFlash) {
        if (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
        else ctx.filter = 'brightness(2.0)';
      }
      ctx.drawImage(src, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      return true;
    };

    function drawW13Sprite1x4(img, fIdx, drawW, drawH, isFlash) {
      const src = (img && img._cleanedCanvas) ? img._cleanedCanvas : img;
      if (!src) return false;
      const totalW = src.naturalWidth || src.width || 0;
      const totalH = src.naturalHeight || src.height || 0;
      if (!totalW || !totalH) return false;
      const fw = totalW / 4;
      const fh = totalH;
      const idx = ((fIdx % 4) + 4) % 4;
      if (isFlash) {
        if (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ctx.globalAlpha = 0.72;
        else ctx.filter = 'brightness(2.0)';
      }
      ctx.drawImage(src, idx * fw, 0, fw, fh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      return true;
    }

    function drawStage13_1Bg(nowSec) {
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const A13 = window._w13Assets || {};
      const bg = A13.bgSpaceAsteroid;
      const s13 = (contraState && contraState.stage13) ? contraState.stage13 : null;
      const scrollX = s13 ? (s13.scrollDist * 0.16) : (nowSec * 25);

      if (bg && bg.complete && bg.naturalWidth > 0) {
        const sc = Math.max(VIEW_H / bg.naturalHeight, VIEW_W / bg.naturalWidth);
        const dW = Math.ceil(bg.naturalWidth * sc);
        const dH = Math.ceil(bg.naturalHeight * sc);
        const off = scrollX % dW;
        ctx.drawImage(bg, -off, 0, dW + 1, dH);
        ctx.drawImage(bg, dW - off, 0, dW + 1, dH);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#090d1f'); g.addColorStop(0.5, '#1e1b4b'); g.addColorStop(1, '#020617');
        ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // 動態高速星點流光
      if (s13 && Array.isArray(s13.stars)) {
        ctx.save();
        for (const st of s13.stars) {
          const al = 0.45 + 0.5 * Math.sin(nowSec * 5 + st.tw);
          ctx.fillStyle = `rgba(224, 242, 254, ${al.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawStage13Fighter(p, sx, nowSec) {
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const A13 = window._w13Assets || {};
      const pIdx = Array.isArray(players) ? Math.max(0, players.indexOf(p)) : 0;
      const slotCols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80'];
      const slotCol = slotCols[pIdx % slotCols.length];
      const slotTag = (pIdx + 1) + 'P';

      // 1. 專屬玩家槽位識別光環（配合放大戰機微調，但實際受擊判定維持中心 16px 核心）
      ctx.save();
      ctx.translate(sx, p.y);
      ctx.strokeStyle = slotCol;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.48 + 0.22 * Math.sin(nowSec * 7 + pIdx);
      ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.ellipse(0, 4, 88, 56, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. 向日葵星際戰機（放大版）＋ 英雄半身露天座艙（三明治圖層法）
      ctx.save();
      ctx.translate(sx, p.y);
      if (p.invulnTimer > 0 && Math.floor(nowSec * 16) % 2 === 0) ctx.globalAlpha = 0.52;
      const tilt = Math.max(-0.22, Math.min(0.22, (p.vy || 0) * 0.00055));
      ctx.rotate(tilt);

      let fIdx = 0;
      if ((p.spaceShieldTimer || 0) > 0) fIdx = 3;
      else if ((p.atkAnimTimer || 0) > 0.02) fIdx = 2;
      else if ((p.vx || 0) > 40) fIdx = 1;

      const planeW = 184;
      const planeH = 146;
      const activeFighterImg = ((currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) && A13.fighter132_1x4)
        ? A13.fighter132_1x4
        : A13.fighter1x4;

      // 【層 1：底層】放大後的戰機 PNG 本體
      let ok = false;
      if (activeFighterImg) ok = drawW13Sprite1x4(activeFighterImg, fIdx, planeW, planeH, false);
      if (!ok && A13.fighter1x4) ok = drawW13Sprite1x4(A13.fighter1x4, fIdx, planeW, planeH, false);
      if (!ok) {
        ctx.fillStyle = slotCol; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(68, 0); ctx.lineTo(-56, -36); ctx.lineTo(-34, 0); ctx.lineTo(-56, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      // 【層 2：中層】裁切英雄精靈圖上半身（只留 56% 頭胸肩），坐進座艙
      const hk = p.hero ? p.hero.key : '';
      let heroSheet = null;
      let hFrame = 0;
      if (typeof spriteCache !== 'undefined' && hk) {
        if ((p.atkAnimTimer || 0) > 0.02 && spriteCache.atkr && spriteCache.atkr[hk]) {
          heroSheet = spriteCache.atkr[hk];
          hFrame = Math.min(heroSheet.frames.length - 1, Math.floor((1 - p.atkAnimTimer / 0.22) * heroSheet.frames.length));
        } else if (spriteCache.stand && spriteCache.stand[hk]) {
          heroSheet = spriteCache.stand[hk];
          hFrame = Math.floor(nowSec * 5) % Math.max(1, heroSheet.frames.length);
        } else if (spriteCache.run && spriteCache.run[hk]) {
          heroSheet = spriteCache.run[hk];
          hFrame = 0;
        }
      }

      const cockpitX = -6;
      const cockpitY = -12;
      if (heroSheet && heroSheet.img && heroSheet.frames && heroSheet.frames[hFrame]) {
        const fr = heroSheet.frames[hFrame];
        const cropRatio = 0.56;
        const heroDrawW = 68;
        const heroDrawH = 54;
        ctx.save();
        ctx.drawImage(
          heroSheet.img,
          fr.sx, fr.sy, fr.sw, fr.sh * cropRatio,
          cockpitX - heroDrawW * 0.5, cockpitY - heroDrawH + 14,
          heroDrawW, heroDrawH
        );
        ctx.restore();
      }

      // 【層 3：頂層】用 clip 重繪戰機下半前段蓋住腰部切口 ＋ 金屬座艙前緣與透明擋風罩
      if (ok && (activeFighterImg || A13.fighter1x4)) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-planeW * 0.5, cockpitY + 6, planeW, planeH * 0.55);
        ctx.clip();
        drawW13Sprite1x4(activeFighterImg || A13.fighter1x4, fIdx, planeW, planeH, false);
        ctx.restore();
      }

      // 金屬座艙前緣護框
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cockpitX, cockpitY + 11, 34, 8.5, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();

      // 半透明藍白玻璃擋風罩＋高光反光
      ctx.fillStyle = 'rgba(125, 211, 252, 0.22)';
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cockpitX + 4, cockpitY + 8, 35, Math.PI * 1.05, -0.05, false);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cockpitX + 4, cockpitY + 8, 28, Math.PI * 1.22, Math.PI * 1.58, false);
      ctx.stroke();

      // 緊湊受擊核心視覺提示點（對應實際 16px Hitbox，彈幕閃避更好抓距離）
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.strokeStyle = slotCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // 3. 戰機上方「專屬頭像＋[1P/2P] 名字膠囊名牌」（配合放大機身略微上移）
      const pName = p.displayName || (p.hero && p.hero.name) || '向日葵戰機';
      const avImg = (typeof spriteCache !== 'undefined' && spriteCache.avatars && hk) ? spriteCache.avatars[hk] : null;
      ctx.save();
      ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
      const labelTxt = slotTag + ' ' + pName;
      const txtW = ctx.measureText(labelTxt).width;
      const avSize = (avImg && avImg.complete && avImg.naturalWidth > 0) ? 26 : 0;
      const pillW = Math.max(88, txtW + avSize + 24);
      const pillH = 30;
      const px = sx - pillW * 0.5;
      const py = p.y - 98;

      ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
      ctx.strokeStyle = slotCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(px, py, pillW, pillH, 15); ctx.fill(); ctx.stroke();

      if (avSize > 0) {
        ctx.save();
        ctx.beginPath(); ctx.arc(px + 16, py + pillH * 0.5, 11.5, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(avImg, px + 4.5, py + 3.5, 23, 23);
        ctx.restore();
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = slotCol;
      ctx.fillText(slotTag, px + (avSize > 0 ? 32 : 10), py + pillH * 0.5 + 1);
      const tagW = ctx.measureText(slotTag + ' ').width;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(pName, px + (avSize > 0 ? 32 : 10) + tagW, py + pillH * 0.5 + 1);

      // 4. 機身下方精簡血條（配合放大機身略微下移）
      const hpPct = Math.max(0, Math.min(1, (p.hp || 0) / Math.max(1, p.maxHp || 100)));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(sx - 38, p.y + 60, 76, 7);
      ctx.fillStyle = hpPct > 0.35 ? slotCol : '#ef4444';
      ctx.fillRect(sx - 37, p.y + 61, 74 * hpPct, 5);
      ctx.restore();
    }

    function drawStage13_1World(nowSec) {
      if (currentStage !== 49 || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW10AssetsLoaded === 'function') window.ensureW10AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const s13 = contraState.stage13;
      const A13 = window._w13Assets || {};
      const A12 = window._w12Assets || {};
      const sb = s13.satBoss;
      const vcs = s13.victoryCs;
      const drawSingle = window._drawW13SingleSprite || (() => false);

      // 雙重保險：覆蓋底層跑道，保持 100% 全螢幕深空視界
      if (typeof drawStage13_1Bg === 'function') drawStage13_1Bg(nowSec);

      // 1. 開場 5 秒紫金時空裂縫
      if (s13.introTimer > 0) {
        const open = Math.min(1, s13.introTimer / 1.5);
        const vR = 110 * open;
        ctx.save();
        ctx.translate(130, 290);
        const vg = ctx.createRadialGradient(0, 0, vR * 0.1, 0, 0, vR * 1.25);
        vg.addColorStop(0, '#ffffff'); vg.addColorStop(0.3, '#fde047');
        vg.addColorStop(0.65, 'rgba(168, 85, 247, 0.85)'); vg.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, 0, vR * 1.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 2. 旋轉太空隕石（優先使用 1×8 滾石精靈圖，無圖時自動繪製立體多邊形坑洞隕石＋晶石裂紋）
      for (const a of (s13.asteroids || [])) {
        ctx.save();
        ctx.translate(a.x, a.y);
        const ok = (typeof window._drawW12Sprite1x8 === 'function' && A12.boulder1x8 && A12.boulder1x8.complete && A12.boulder1x8.naturalWidth > 0)
          ? window._drawW12Sprite1x8(A12.boulder1x8, Math.floor(nowSec * 10 + a.rot), a.r * 2.55, 1.1, a.flash > 0)
          : false;
        if (!ok) {
          ctx.rotate(a.rot || 0);
          const r = a.r || 28;
          // 依半徑產生固定但自然的 10 邊不規則岩塊輪廓
          const seed = Math.round(r * 13);
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            const jag = 0.80 + 0.24 * Math.sin(k * 2.7 + seed) * Math.cos(k * 1.3);
            const px = Math.cos(ang) * r * jag;
            const py = Math.sin(ang) * r * jag;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          if (a.flash > 0) {
            ctx.fillStyle = '#ffffff';
          } else {
            const rg = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.12, 0, 0, r * 1.05);
            rg.addColorStop(0, '#94a3b8');
            rg.addColorStop(0.5, '#475569');
            rg.addColorStop(1, '#1e293b');
            ctx.fillStyle = rg;
          }
          ctx.fill();
          ctx.strokeStyle = a.flash > 0 ? '#fde047' : '#334155';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          if (!(a.flash > 0)) {
            // 隕石表面立體撞擊坑洞
            ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
            ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.14, r * 0.24, r * 0.18, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(r * 0.26, r * 0.22, r * 0.20, r * 0.15, -0.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.15, -r * 0.32, r * 0.11, 0, Math.PI * 2); ctx.fill();
            // 坑洞邊緣微亮高光
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.14, r * 0.20, Math.PI * 0.9, Math.PI * 1.8); ctx.stroke();
            // 淡淡宇宙紫光礦脈裂紋
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-r * 0.45, r * 0.18);
            ctx.lineTo(-r * 0.05, r * 0.04);
            ctx.lineTo(r * 0.38, -r * 0.12);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 3. 發光太空水雷（立體尖刺水雷＋脈動警示核心）
      for (const m of (s13.mines || [])) {
        ctx.save();
        ctx.translate(m.x, m.y);
        const glow = 0.5 + 0.5 * Math.sin(m.pulse || 0);
        const mr = m.r || 22;
        const halo = ctx.createRadialGradient(0, 0, mr * 0.3, 0, 0, mr * 1.8);
        halo.addColorStop(0, `rgba(244, 63, 94, ${0.32 + glow * 0.35})`);
        halo.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(0, 0, mr * 1.8, 0, Math.PI * 2); ctx.fill();

        ctx.rotate(nowSec * 1.2);
        // 8 根金屬引爆尖刺
        ctx.fillStyle = m.flash > 0 ? '#ffffff' : '#64748b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 8; k++) {
          ctx.save();
          ctx.rotate((k / 8) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(-4, -mr * 0.78);
          ctx.lineTo(0, -mr * 1.32);
          ctx.lineTo(4, -mr * 0.78);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        // 金屬球體主體
        const mg = ctx.createRadialGradient(-mr * 0.25, -mr * 0.25, 2, 0, 0, mr);
        mg.addColorStop(0, m.flash > 0 ? '#ffffff' : '#64748b');
        mg.addColorStop(0.6, m.flash > 0 ? '#ffffff' : '#1e293b');
        mg.addColorStop(1, '#020617');
        ctx.fillStyle = mg;
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, mr * 0.88, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 中心脈動紅黃警示核心
        ctx.fillStyle = glow > 0.5 ? '#fde047' : '#ef4444';
        ctx.beginPath(); ctx.arc(0, 0, 6.5 + glow * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 4. 太空無人機小隊 (1×4)
      for (const d of (s13.drones || [])) {
        ctx.save();
        ctx.translate(d.x, d.y);
        const fIdx = d.hp <= d.maxHp * 0.45 ? 3 : (d.shotCd < 0.35 ? 2 : (d.shotCd < 0.7 ? 1 : 0));
        const ok = drawW13Sprite1x4(A13.drone1x4, fIdx, 108, 96, d.flash > 0);
        if (!ok) {
          ctx.fillStyle = d.flash > 0 ? '#ffffff' : '#475569';
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      // 4b. 🔴 新敵人1：紅翼打帶跑突擊機（space_striker.png）
      for (const st of (s13.strikers || [])) {
        ctx.save();
        ctx.translate(st.x, st.y);
        if (st.state === 'retreat') ctx.scale(-1, 1);
        const ok = drawSingle(A13.spaceStriker, 98, 98, st.flash > 0);
        if (!ok) {
          ctx.fillStyle = st.flash > 0 ? '#ffffff' : '#e11d48';
          ctx.strokeStyle = '#fecdd3'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-34, 0); ctx.lineTo(24, -22); ctx.lineTo(14, 0); ctx.lineTo(24, 22); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.ellipse(-6, 0, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 4c. 📦 新敵人2：武器補給運輸艦（space_carrier.png）
      for (const ca of (s13.carriers || [])) {
        ctx.save();
        ctx.translate(ca.x, ca.y);
        const ok = drawSingle(A13.spaceCarrier, 148, 148, ca.flash > 0);
        if (!ok) {
          ctx.fillStyle = ca.flash > 0 ? '#ffffff' : '#1e3a8a';
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(-48, -28, 96, 56, 14);
          else ctx.rect(-48, -28, 96, 56);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        // 艦頂標示掉落物種類＋血條
        ctx.save();
        ctx.translate(ca.x, ca.y);
        const tagTxt = ca.dropType === 'FULL_P' ? '🌟 滿級P' : (ca.dropType === 'SUB_HM' ? '🚀 副武箱' : '⚡ 武器箱');
        ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
        ctx.strokeStyle = ca.dropType === 'FULL_P' ? '#fde047' : '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-38, -68, 76, 20, 10);
        else ctx.rect(-38, -68, 76, 20);
        ctx.fill(); ctx.stroke();
        ctx.font = '900 12px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047'; ctx.fillText(tagTxt, 0, -54);
        const hpP = Math.max(0, ca.hp / Math.max(1, ca.maxHp));
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-38, -44, 76, 6);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(-38, -44, 76 * hpP, 6);
        ctx.restore();
      }

      // 4d. 🛸 新敵人3：雙翼可拆砲台護衛艦（space_frigate.png）
      for (const fr of (s13.frigates || [])) {
        ctx.save();
        ctx.translate(fr.x, fr.y);
        const ok = drawSingle(A13.spaceFrigate, 178, 178, fr.flash > 0);
        if (!ok) {
          ctx.fillStyle = fr.flash > 0 ? '#ffffff' : '#334155';
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-58, 0); ctx.lineTo(-10, -44); ctx.lineTo(54, -36); ctx.lineTo(66, 0); ctx.lineTo(54, 36); ctx.lineTo(-10, 44); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#a855f7';
          ctx.beginPath(); ctx.arc(4, 0, 16, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // 雙翼可拆砲台狀態標記（存活＝黃橘瞄準圈；炸毀＝焦黑冒煙破口！）
        ctx.save();
        ctx.translate(fr.x, fr.y);
        const drawWingMark = (ty, tHp, tFlash) => {
          if (tHp > 0) {
            ctx.strokeStyle = tFlash > 0 ? '#ffffff' : 'rgba(250, 204, 21, 0.85)';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(-16, ty, 20, 0, Math.PI * 2); ctx.stroke();
            if (!ok) {
              ctx.fillStyle = tFlash > 0 ? '#ffffff' : '#f97316';
              ctx.beginPath(); ctx.arc(-16, ty, 16, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.beginPath(); ctx.arc(-16, ty, 17, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(249, 115, 22, 0.65)';
            ctx.beginPath(); ctx.arc(-16, ty, 7 + Math.sin(nowSec * 18) * 2.5, 0, Math.PI * 2); ctx.fill();
          }
        };
        drawWingMark(-54, fr.topTurretHp, fr.topFlash);
        drawWingMark(54, fr.botTurretHp, fr.botFlash);
        const fHp = Math.max(0, fr.hp / Math.max(1, fr.maxHp));
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-46, -92, 92, 7);
        ctx.fillStyle = '#f97316'; ctx.fillRect(-46, -92, 92 * fHp, 7);
        ctx.restore();
      }

      // 4e. 🕷️ 新敵人4：360° 環形彈幕砲球（space_ring_orb.png）
      for (const ro of (s13.ringOrbs || [])) {
        ctx.save();
        ctx.translate(ro.x, ro.y);
        ctx.rotate(ro.rot || 0);
        const ok = drawSingle(A13.spaceRingOrb, 92, 92, ro.flash > 0);
        if (!ok) {
          ctx.fillStyle = ro.flash > 0 ? '#ffffff' : '#4c1d95';
          ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(Math.cos(a) * 28, Math.sin(a) * 28, 6, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }

      // 5. 《雷電》變色強化道具、滿級 P、向日葵小精靈（套用精美 PNG 精靈圖＋變色光環！）
      for (const pk of (s13.pickups || [])) {
        ctx.save();
        ctx.translate(pk.x, pk.y + Math.sin(nowSec * 7) * 6);
        let spriteImg = null, spSize = 60, ringCol = '#fde047', pillTxt = '', fallbackTxt = '⚡', bgCol = '#0f172a';

        if (pk.reward === 'WEAPON_RB') {
          const isRed = (pk.stateIdx === 0);
          spriteImg = A13.itemRaidenRB; spSize = 58;
          ringCol = isRed ? '#ef4444' : '#38bdf8';
          pillTxt = isRed ? '🔴 散彈' : '🔵 雷射';
          fallbackTxt = isRed ? '紅' : '藍';
          bgCol = isRed ? '#7f1d1d' : '#0c4a6e';
        } else if (pk.reward === 'SUB_HM') {
          const isH = (pk.stateIdx === 0);
          spriteImg = A13.itemRaidenHM; spSize = 58;
          ringCol = isH ? '#4ade80' : '#f97316';
          pillTxt = isH ? '🟢 H追蹤' : '🟠 M重彈';
          fallbackTxt = isH ? 'H' : 'M';
          bgCol = isH ? '#14532d' : '#7c2d12';
        } else if (pk.reward === 'FULL_P') {
          spriteImg = A13.itemRaidenP; spSize = 68;
          ringCol = '#fde047'; pillTxt = '🌟 滿級P'; fallbackTxt = 'P'; bgCol = '#713f12';
        } else if (pk.reward === 'FAIRY') {
          spriteImg = A13.itemSunflowerFairy; spSize = 72;
          ringCol = '#f472b6'; pillTxt = '✨ +1萬分'; fallbackTxt = '🧚'; bgCol = '#831843';
        } else if (pk.reward === 'MEDAL') {
          ringCol = '#facc15'; fallbackTxt = '🏅'; bgCol = '#78350f';
        } else if (pk.reward === 'HEAL') {
          ringCol = '#4ade80'; fallbackTxt = '💚'; bgCol = '#14532d';
        } else if (pk.reward === 'BOMB') {
          ringCol = '#38bdf8'; pillTxt = '震盪彈'; fallbackTxt = '🌟'; bgCol = '#0c4a6e';
        }

        // 外圈發光提示環（紅藍 / H-M 切換時立刻靠外圈光環一眼辨識目前顏色！）
        ctx.save();
        ctx.shadowColor = ringCol; ctx.shadowBlur = 16;
        ctx.strokeStyle = ringCol; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(0, 0, spSize * 0.48 + Math.sin(nowSec * 12) * 2.5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        const drewSprite = spriteImg ? drawSingle(spriteImg, spSize, spSize, false) : false;
        if (!drewSprite) {
          ctx.fillStyle = bgCol; ctx.strokeStyle = ringCol; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.font = '900 18px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff'; ctx.fillText(fallbackTxt, 0, 1);
        }

        // 底部狀態標籤膠囊
        if (pillTxt) {
          ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
          ctx.strokeStyle = ringCol; ctx.lineWidth = 1.6;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(-34, spSize * 0.44, 68, 19, 9);
          else ctx.rect(-34, spSize * 0.44, 68, 19);
          ctx.fill(); ctx.stroke();
          ctx.font = '900 11px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff'; ctx.fillText(pillTxt, 0, spSize * 0.44 + 10);
        }
        ctx.restore();
      }

      // 6. 13-1 關底 Boss：🛰️ 軌道攔截衛星・雙子砲台
      if (s13.bossEngaged && sb && (!sb.dead || (vcs && vcs.active && vcs.t < 2.8))) {
        if (!sb.dead && sb.state === 'charge') {
          ctx.save();
          ctx.strokeStyle = Math.sin(nowSec * 36) > 0 ? '#ef4444' : '#fde047';
          ctx.lineWidth = 3.5; ctx.setLineDash([12, 8]);
          [-82, 82].forEach((yOff) => {
            ctx.beginPath(); ctx.moveTo(sb.x - 95, sb.y + yOff); ctx.lineTo(0, sb.y + yOff); ctx.stroke();
          });
          ctx.restore();
        }
        if (!sb.dead && sb.state === 'fire' && sb.beamTimer > 0) {
          ctx.save();
          [-82, 82].forEach((yOff) => {
            const by = sb.y + yOff;
            ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
            ctx.fillRect(0, by - 26, sb.x - 90, 52);
            ctx.fillStyle = '#fecaca';
            ctx.fillRect(0, by - 10, sb.x - 90, 20);
          });
          ctx.restore();
        }
        ctx.save();
        ctx.translate(sb.x, sb.y);
        let bIdx = 0;
        if (sb.enraged || sb.dead) bIdx = 3;
        else if (sb.state === 'fire') bIdx = 2;
        else if (sb.state === 'charge') bIdx = 1;
        const ok = drawW13Sprite1x4(A13.satBoss1x4, bIdx, 290, 275, sb.flash > 0);
        if (!ok) {
          ctx.fillStyle = sb.flash > 0 ? '#ffffff' : '#334155';
          ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      // 7. 敵方太空電漿與追蹤飛彈
      for (const eb of (s13.enemyBullets || [])) {
        ctx.save();
        ctx.translate(eb.x, eb.y);
        if (eb.homing131) {
          const ang = Math.atan2(eb.vy || 0, eb.vx || -1);
          ctx.rotate(ang);
          const mOk = (typeof window._drawW12Sprite1x8 === 'function' && A12.missileHoming1x8 && A12.missileHoming1x8.complete && A12.missileHoming1x8.naturalWidth > 0)
            ? window._drawW12Sprite1x8(A12.missileHoming1x8, Math.floor(nowSec * 18), 86, 0.68, false)
            : false;
          if (!mOk) { ctx.fillStyle = '#ef4444'; ctx.fillRect(-16, -6, 32, 12); }
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(eb.x, eb.y, 18 + Math.sin(nowSec * 16) * 3, 0, Math.PI * 2); ctx.stroke();
          ctx.font = '900 12px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047'; ctx.fillText('🎯 射爆!', eb.x, eb.y - 22);
          ctx.restore();
        } else {
          ctx.fillStyle = eb.col || '#f43f5e';
          ctx.shadowColor = eb.col || '#fb7185'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(0, 0, eb.r || 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(0, 0, (eb.r || 9) * 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // 7b. 繪製 13-1 獨立玩家子彈
      if (Array.isArray(s13.playerBullets)) {
        for (const pr of s13.playerBullets) {
          ctx.save();
          const angB = Math.atan2(pr.vy || 0, pr.vx || 1);
          ctx.translate(pr.x, pr.y);
          ctx.rotate(angB);
          if (pr.bKind === 'homingSub' || pr.bKind === 'heavySub') {
            const mLen = pr.bKind === 'heavySub' ? 28 : 22;
            const mRad = pr.bKind === 'heavySub' ? 6 : 4.5;
            ctx.fillStyle = pr.color;
            ctx.beginPath(); ctx.moveTo(mLen * 0.6, 0); ctx.lineTo(-mLen * 0.4, -mRad); ctx.lineTo(-mLen * 0.4, mRad); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(-mLen * 0.5, 0, mRad * 0.85, 0, Math.PI * 2); ctx.fill();
          } else {
            const len = pr.bKind === 'coopBolt' ? 56 : (pr.pierce ? 48 : 30);
            const rad = pr.bKind === 'coopBolt' ? 9 : (pr.pierce ? 6.5 : 5);
            ctx.shadowColor = pr.color || '#fde047'; ctx.shadowBlur = 14;
            ctx.fillStyle = pr.color || '#fde047';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-len * 0.5, -rad, len, rad * 2, rad);
            else ctx.rect(-len * 0.5, -rad, len, rad * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-len * 0.35, -rad * 0.45, len * 0.75, rad * 0.9, rad * 0.45);
            else ctx.rect(-len * 0.35, -rad * 0.45, len * 0.75, rad * 0.9);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 7c. ⚡ 繪製戰機大招《向日葵超載・星際毀滅巨砲》貫穿光束！
      if (Array.isArray(players)) {
        for (const p of players) {
          if (!p || p.dead || p.koPlaying || (p.spaceBeamTimer || 0) <= 0) continue;
          const bx = p.x + 54, by = p.y;
          const pulse = 1 + Math.sin(nowSec * 42) * 0.14;
          const outerH = 92 * pulse, midH = 54 * pulse, coreH = 24 * pulse;
          ctx.save();
          const bgG = ctx.createLinearGradient(0, by - outerH * 0.5, 0, by + outerH * 0.5);
          bgG.addColorStop(0, 'rgba(56, 189, 248, 0)');
          bgG.addColorStop(0.22, 'rgba(56, 189, 248, 0.55)');
          bgG.addColorStop(0.5, 'rgba(253, 224, 71, 0.92)');
          bgG.addColorStop(0.78, 'rgba(56, 189, 248, 0.55)');
          bgG.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = bgG; ctx.fillRect(bx, by - outerH * 0.5, VIEW_W - bx + 40, outerH);
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)'; ctx.fillRect(bx, by - midH * 0.5, VIEW_W - bx + 40, midH);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by - coreH * 0.5, VIEW_W - bx + 40, coreH);
          const orbG = ctx.createRadialGradient(bx, by, 4, bx, by, 56 * pulse);
          orbG.addColorStop(0, '#ffffff'); orbG.addColorStop(0.45, '#fde047'); orbG.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = orbG; ctx.beginPath(); ctx.arc(bx, by, 56 * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          const bTxt = `⚡ 毀滅巨砲超載中 ${p.spaceBeamTimer.toFixed(1)}s`;
          ctx.strokeText(bTxt, p.x, p.y - 102); ctx.fillStyle = '#fde047'; ctx.fillText(bTxt, p.x, p.y - 102);
          ctx.restore();
        }
      }

      // 8. 爆炸光環與打擊火花特效
      for (const sp of (s13.sparks || [])) {
        ctx.save();
        ctx.fillStyle = sp.col || '#fde047';
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (const ex of (s13.explosions || [])) {
        const al = Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ctx.save();
        ctx.globalAlpha = al;
        const g = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, Math.max(4, ex.r));
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, ex.col || '#fde047'); g.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex.x, ex.y, Math.max(4, ex.r), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 9. 航程進度條＋《雷電》武裝等級與連擊 HUD
      if (!s13.bossEngaged && (!vcs || !vcs.active)) {
        const prog = Math.max(0, Math.min(1, s13.scrollDist / Math.max(1, s13.bossTriggerDist)));
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - 190, 62, 380, 26, 13); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - 186, 66, Math.max(12, 372 * prog), 18, 9); ctx.fill();
        ctx.font = '900 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f8fafc';
        ctx.fillText(`🚀 距離太空要塞防線：${Math.round(prog * 100)}%`, VIEW_W * 0.5, 80);
        ctx.restore();
      }

      const p0 = (Array.isArray(players) && players[0]) ? players[0] : null;
      if (p0) {
        const mTxt = (p0.raidenMain === 'BLUE' ? '🔵 集中雷射' : '🔴 火神散彈') + ' Lv.' + (p0.raidenMainLv || 1);
        const sTxt = p0.raidenSub ? (' ｜ ' + (p0.raidenSub === 'H' ? '🟢 H追蹤' : '🟠 M重彈') + ' Lv.' + (p0.raidenSubLv || 1)) : ' ｜ 副武：打📦運輸艦取得';
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(14, 108, 336, 28, 14); ctx.fill(); ctx.stroke();
        ctx.font = '900 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fde047';
        ctx.fillText(mTxt + sTxt, 26, 127);
        if ((s13.combo || 0) >= 3) {
          ctx.font = '900 18px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#fb923c';
          ctx.fillText(`🔥 ${s13.combo} COMBO!`, 24, 158);
        }
        ctx.restore();
      }

      // 10. 開場 5 秒「小武老師緊急視訊求救框」
      if (s13.introTimer > 0) {
        const w94S = window._w94Sheets || {};
        const cryS = (w94S.cry && w94S.cry.frames) ? w94S.cry : null;
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.90)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - 350, VIEW_H - 134, 700, 108, 16); ctx.fill(); ctx.stroke();
        if (cryS && cryS.frames.length) {
          const fr = cryS.frames[Math.floor(nowSec * 8) % cryS.frames.length] || cryS.frames[0];
          ctx.drawImage(cryS.img, fr.sx, fr.sy, fr.sw, fr.sh, VIEW_W * 0.5 - 332, VIEW_H - 126, 76, 92);
        }
        ctx.textAlign = 'left';
        ctx.font = '900 16px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#f87171';
        ctx.fillText('📡 緊急星際通訊 ● REC ｜ 小武老師：', VIEW_W * 0.5 - 242, VIEW_H - 96);
        ctx.font = '900 19px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#fde047';
        ctx.fillText('「我在前方『🚫 禁止發作業』太空要塞裡！', VIEW_W * 0.5 - 242, VIEW_H - 66);
        ctx.font = '700 17px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#f8fafc';
        ctx.fillText('快打爆📦補給運輸艦升級紅藍主砲＆追蹤飛彈來救我──！」', VIEW_W * 0.5 - 242, VIEW_H - 38);
        ctx.restore();
      }

      // 11. 勝利過場字幕
      if (vcs && vcs.active) {
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)'; ctx.fillRect(0, VIEW_H - 108, VIEW_W, 108);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, VIEW_H - 108); ctx.lineTo(VIEW_W, VIEW_H - 108); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '900 22px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#fde047';
        ctx.fillText(vcs.t < 2.8 ? '💥 軌道攔截衛星・雙子砲台完全擊破！' : '🚀 向日葵星際戰機全速切入『🚫 禁止發作業』太空要塞機庫！', VIEW_W * 0.5, VIEW_H - 62);
        ctx.font = '700 18px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#e0f2fe';
        ctx.fillText(vcs.t < 2.8 ? '🌌 隕石帶封鎖線瓦解，前方要塞機庫大門就在眼前！' : '⚡ 下一站：【13-2 無重力太空廊道】── 小武老師我們來救你了！', VIEW_W * 0.5, VIEW_H - 28);
        ctx.restore();
      }
    }



    // ========================================================================
    // ⚡ 第 50 關（13-2）：無重力太空廊道硬核渲染引擎（1×4 精靈圖全面強化版）
    // ========================================================================
    function drawStage13_2Bg(nowSec) {
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const A13 = window._w13Assets || {};
      const s13 = (contraState && contraState.stage13) ? contraState.stage13 : null;
      const scroll = s13 ? (s13.scrollDist || 0) : (nowSec * 30);

      // 1. 優先讀取專屬 13-2 太空廊道圖，若無則無縫套用 13-1 星雲背景
      const bgImg = (A13.bgSpaceCorridor && A13.bgSpaceCorridor.complete && A13.bgSpaceCorridor.naturalWidth > 0)
        ? A13.bgSpaceCorridor
        : ((A13.bgSpaceAsteroid && A13.bgSpaceAsteroid.complete && A13.bgSpaceAsteroid.naturalWidth > 0) ? A13.bgSpaceAsteroid : null);

      if (bgImg) {
        const sc = Math.max(VIEW_H / bgImg.naturalHeight, VIEW_W / bgImg.naturalWidth);
        const dW = Math.ceil(bgImg.naturalWidth * sc);
        const dH = Math.ceil(bgImg.naturalHeight * sc);
        const off = ((scroll * 0.22) % dW + dW) % dW;
        ctx.save();
        ctx.drawImage(bgImg, -off, 0, dW + 1, dH);
        ctx.drawImage(bgImg, dW - off, 0, dW + 1, dH);
        // 深空劇院級漸層暗化遮罩：保留黑洞與星雲細節，同時讓前景彈幕與精靈圖極度立體清晰
        const tint = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        tint.addColorStop(0, 'rgba(6, 10, 28, 0.46)');
        tint.addColorStop(0.5, 'rgba(14, 18, 48, 0.26)');
        tint.addColorStop(1, 'rgba(6, 10, 28, 0.48)');
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#090f28');
        g.addColorStop(0.5, '#1b164d');
        g.addColorStop(1, '#090f28');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // 2. 柔和太空星雲光暈＋無重力懸浮粒子（去除原先雜亂的灰色粗柱與橫線，畫面更開闊有質感）
      ctx.save();
      const nebX = ((VIEW_W * 0.72 - scroll * 0.08) % (VIEW_W + 460) + (VIEW_W + 460)) % (VIEW_W + 460) - 230;
      const nb1 = ctx.createRadialGradient(nebX, VIEW_H * 0.48, 16, nebX, VIEW_H * 0.48, 360);
      nb1.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      nb1.addColorStop(0.5, 'rgba(168, 85, 247, 0.10)');
      nb1.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = nb1;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // 遠景極淡全息通道輔助結構（低透明度不搶眼，營造太空站內部深度）
      const strutGap = 320;
      const strutOff = -((scroll * 0.38) % strutGap);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.lineWidth = 1.5;
      for (let x = strutOff; x < VIEW_W + strutGap; x += strutGap) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); ctx.stroke();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.05)';
        ctx.fillRect(x - 10, 0, 20, VIEW_H);
      }

      // 窗外高速流逝星空與無重力發光微塵
      if (s13 && Array.isArray(s13.stars)) {
        for (const st of s13.stars) {
          ctx.globalAlpha = 0.38 + 0.48 * Math.sin(nowSec * 3.2 + st.tw);
          ctx.fillStyle = st.r > 2.0 ? '#7dd3fc' : '#f8fafc';
          ctx.fillRect(st.x, st.y, st.r * (s13.windActive ? 6.0 : 2.0), st.r);
        }
        ctx.globalAlpha = 1;
      }

      // 漂浮的無重力青紫星塵（營造零重力懸浮體感）
      for (let m = 0; m < 14; m++) {
        const mx = ((VIEW_W - ((scroll * 0.42 + m * 113) % (VIEW_W + 60))) + (VIEW_W + 60)) % (VIEW_W + 60) - 30;
        const my = 110 + ((m * 97) % (VIEW_H - 220)) + Math.sin(nowSec * 2.1 + m) * 14;
        ctx.fillStyle = m % 2 === 0 ? 'rgba(125, 211, 252, 0.34)' : 'rgba(216, 180, 254, 0.30)';
        ctx.beginPath();
        ctx.arc(mx, my, 1.8 + (m % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 💨 失壓逆風視覺強化（雙層高速風線＋左側失壓光暈警報）
      if (s13 && s13.windActive) {
        ctx.save();
        const windGlow = ctx.createLinearGradient(0, 0, 140, 0);
        windGlow.addColorStop(0, `rgba(56, 189, 248, ${(0.18 + 0.08 * Math.sin(nowSec * 12)).toFixed(2)})`);
        windGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = windGlow;
        ctx.fillRect(0, 0, 140, VIEW_H);

        for (let i = 0; i < 20; i++) {
          const wy = ((i * 39 + nowSec * 90) % (VIEW_H - 100)) + 50;
          const spdW = i % 2 === 0 ? 1250 : 880;
          const wx = VIEW_W - ((nowSec * spdW + i * 165) % (VIEW_W + 260));
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.62)' : 'rgba(56, 189, 248, 0.38)';
          ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.5;
          ctx.beginPath();
          ctx.moveTo(wx, wy); ctx.lineTo(wx + (i % 2 === 0 ? 135 : 85), wy);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function drawStage13_2World(nowSec) {
      if (currentStage !== 50 || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const A13 = window._w13Assets || {};
      const s13 = contraState.stage13;
      drawStage13_2Bg(nowSec);

      // 1. 升級版立體科幻裝甲廊道上下艙壁（重裝鋼板分縫＋斜紋警示帶＋雙層霓虹能量導軌）
      if (typeof window.getStage132CorridorBounds === 'function') {
        const isCompress = !!(s13.bossEngaged && s13.mechaBoss && s13.mechaBoss.phase === 1);
        const edgeCol = isCompress ? '#ef4444' : '#38bdf8';
        const edgeCore = isCompress ? '#fecaca' : '#e0f2fe';
        const step = 32;
        const drawHullWall = (isTop) => {
          ctx.save();
          const pts = [];
          for (let x = 0; x <= VIEW_W + step; x += step) {
            const b = window.getStage132CorridorBounds(s13.scrollDist, x, s13);
            pts.push({ x, y: isTop ? b.topY : b.botY });
          }

          ctx.beginPath();
          ctx.moveTo(0, isTop ? 0 : VIEW_H);
          for (const pt of pts) ctx.lineTo(pt.x, pt.y);
          ctx.lineTo(VIEW_W + step, isTop ? 0 : VIEW_H);
          ctx.closePath();

          // 金屬裝甲深藍灰漸層
          const wg = ctx.createLinearGradient(0, isTop ? 0 : VIEW_H - 230, 0, isTop ? 230 : VIEW_H);
          if (isTop) {
            wg.addColorStop(0, '#070d1f');
            wg.addColorStop(0.65, '#162238');
            wg.addColorStop(1, '#2a3a54');
          } else {
            wg.addColorStop(0, '#2a3a54');
            wg.addColorStop(0.35, '#162238');
            wg.addColorStop(1, '#070d1f');
          }
          ctx.fillStyle = wg;
          ctx.fill();

          // 艙壁內部細節（裁切於裝甲內）
          ctx.save();
          ctx.clip();
          const panelW = 144;
          const pOff = -((s13.scrollDist % panelW + panelW) % panelW);

          // 橫向次級鋼板凹槽
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
          ctx.lineWidth = 1.5;
          for (let gy = 36; gy < VIEW_H; gy += 48) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(VIEW_W, gy); ctx.stroke();
          }

          // 垂直裝甲板分縫＋鉚釘＋斜角科技能源燈條
          for (let px = pOff; px < VIEW_W + panelW; px += panelW) {
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, VIEW_H); ctx.stroke();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(px + 2.5, 0); ctx.lineTo(px + 2.5, VIEW_H); ctx.stroke();

            const bMid = window.getStage132CorridorBounds(s13.scrollDist, px + panelW * 0.5, s13);
            const ly = isTop ? (bMid.topY - 26) : (bMid.botY + 14);
            // 工業黃黑（壓縮時紅黑）警示斜紋帶
            ctx.fillStyle = isCompress ? 'rgba(239, 68, 68, 0.55)' : 'rgba(250, 204, 21, 0.45)';
            for (let sx = 12; sx < panelW - 18; sx += 22) {
              ctx.beginPath();
              ctx.moveTo(px + sx, ly);
              ctx.lineTo(px + sx + 11, ly);
              ctx.lineTo(px + sx + 5, ly + 10);
              ctx.lineTo(px + sx - 6, ly + 10);
              ctx.closePath();
              ctx.fill();
            }
            // 裝甲板高光小鉚釘
            ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
            const rY = isTop ? (bMid.topY - 42) : (bMid.botY + 38);
            ctx.beginPath();
            ctx.arc(px + 14, rY, 2.5, 0, Math.PI * 2);
            ctx.arc(px + panelW - 14, rY, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // 內緣雙層發光霓虹警示光軌（只描邊界線，避免外框多餘發光）
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
            else ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.strokeStyle = isCompress ? 'rgba(239, 68, 68, 0.40)' : 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 10;
          ctx.stroke();
          ctx.strokeStyle = edgeCol;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = edgeCore;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        };
        drawHullWall(true);
        drawHullWall(false);
      }

      // 2. 伸縮液壓裝甲閘門（優先使用 armored_pillar_1x4.png 第 2 格朝下＋第 3 格朝上！）
      const pillarSrc = (A13.pillar1x4 && A13.pillar1x4._cleanedCanvas) ? A13.pillar1x4._cleanedCanvas : A13.pillar1x4;
      const hasPillar = !!(pillarSrc && (pillarSrc.naturalWidth || pillarSrc.width));
      for (const g of (s13.gates || [])) {
        const topH = Math.max(0, g._topBottom || 180);
        const botY = g._botTop || 540;
        const botH = Math.max(0, VIEW_H - botY);
        ctx.save();
        if (hasPillar) {
          const pw = (pillarSrc.naturalWidth || pillarSrc.width) / 4;
          const ph = pillarSrc.naturalHeight || pillarSrc.height;
          const drawW = Math.max(g.w * 2.45, 118);
          if (topH > 4) {
            ctx.save();
            ctx.beginPath(); ctx.rect(g.x - drawW * 0.5, 0, drawW, topH); ctx.clip();
            const capH = Math.min(220, Math.max(140, drawW * (ph / Math.max(1, pw))));
            if (topH > capH * 0.55) {
              ctx.drawImage(pillarSrc, 0, 0, pw, ph, g.x - drawW * 0.5, 0, drawW, topH - capH * 0.45 + 16);
            }
            ctx.drawImage(pillarSrc, 1 * pw, 0, pw, ph * 0.65, g.x - drawW * 0.5, topH - capH * 0.65, drawW, capH * 0.65);
            ctx.restore();
          }
          if (botH > 4) {
            ctx.save();
            ctx.beginPath(); ctx.rect(g.x - drawW * 0.5, botY, drawW, botH); ctx.clip();
            const capH = Math.min(220, Math.max(140, drawW * (ph / Math.max(1, pw))));
            if (botH > capH * 0.55) {
              ctx.drawImage(pillarSrc, 0, 0, pw, ph, g.x - drawW * 0.5, botY + capH * 0.45 - 16, drawW, botH - capH * 0.45 + 16);
            }
            ctx.drawImage(pillarSrc, 2 * pw, ph * 0.35, pw, ph * 0.65, g.x - drawW * 0.5, botY, drawW, capH * 0.65);
            ctx.restore();
          }
        } else {
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.fillRect(g.x - g.w * 0.5, 0, g.w, topH);
          ctx.strokeRect(g.x - g.w * 0.5, 0, g.w, topH);
          ctx.fillRect(g.x - g.w * 0.5, botY, g.w, botH);
          ctx.strokeRect(g.x - g.w * 0.5, botY, g.w, botH);
        }
        // 閘門安全通道兩側微弱青光導引線（讓玩家更好抓穿門高度）
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.x - 18, topH); ctx.lineTo(g.x + 18, topH);
        ctx.moveTo(g.x - 18, botY); ctx.lineTo(g.x + 18, botY);
        ctx.stroke();
        ctx.restore();
      }

      // 3. 黑洞引力井（優先使用 blackhole_core_1x4.png 動態 1×4 精靈圖＋雙層吸扯引力波！）
      const drawWell = (gw) => {
        ctx.save();
        ctx.translate(gw.x, gw.y);
        const rBase = gw.r || 36;
        for (let w = 0; w < 2; w++) {
          const pullPulse = ((nowSec * 1.4 + w * 0.5) % 1);
          ctx.strokeStyle = `rgba(192, 132, 252, ${((1 - pullPulse) * 0.42).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, rBase * (3.3 - pullPulse * 2.2), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.rotate((gw.spin || nowSec * 4) * 0.35);
        const bhIdx = Math.floor(nowSec * 10) % 4;
        const bhSz = rBase * 3.25;
        const okBh = drawW13Sprite1x4(A13.blackhole1x4, bhIdx, bhSz, bhSz, false);
        if (!okBh) {
          const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, rBase * 2.5);
          rg.addColorStop(0, 'rgba(15, 23, 42, 0.96)');
          rg.addColorStop(0.45, 'rgba(168, 85, 247, 0.72)');
          rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(0, 0, rBase * 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, rBase, 0, Math.PI * 1.4); ctx.stroke();
        }
        ctx.restore();
      };
      for (const gw of (s13.gravWells || [])) drawWell(gw);
      if (s13.bossEngaged && s13.mechaBoss && s13.mechaBoss.blackHole && s13.mechaBoss.blackHole.active) {
        drawWell(s13.mechaBoss.blackHole);
      }

      // 4. 牆壁預警交叉雷射（升級：右側發射器充能核心＋紅光脈動預警帶＋白熱核心電漿柱）
      for (const wl of (s13.wallLasers || [])) {
        ctx.save();
        if (!wl.active) {
          const wPulse = 0.14 + 0.12 * Math.abs(Math.sin(nowSec * 18));
          ctx.fillStyle = `rgba(239, 68, 68, ${wPulse.toFixed(2)})`;
          ctx.fillRect(0, wl.y - 16, VIEW_W, 32);
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
          ctx.setLineDash([14, 10]);
          ctx.lineDashOffset = -nowSec * 120;
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(0, wl.y); ctx.lineTo(VIEW_W, wl.y); ctx.stroke();
          ctx.setLineDash([]);
          // 右側發射口充能點
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(VIEW_W - 14, wl.y, 12 + Math.sin(nowSec * 24) * 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(VIEW_W - 14, wl.y, 5, 0, Math.PI * 2); ctx.fill();

          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'right';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#0f172a';
          ctx.strokeText('⚠️ 雷射鎖定', VIEW_W - 32, wl.y - 10);
          ctx.fillStyle = '#fef08a';
          ctx.fillText('⚠️ 雷射鎖定', VIEW_W - 32, wl.y - 10);
        } else {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.fillRect(0, wl.y - 30, VIEW_W, 60);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.72)';
          ctx.fillRect(0, wl.y - 18, VIEW_W, 36);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(0, wl.y - 8, VIEW_W, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, wl.y - 3.5, VIEW_W, 7);
        }
        ctx.restore();
      }

      // 5. 紅／藍極性護盾精英砲塔（沿用 shield_red_1x4.png / shield_blue_1x4.png＋微弱極性光環）
      for (const pu of (s13.polarityUnits || [])) {
        if (pu.dead) continue;
        ctx.save();
        ctx.translate(pu.x, pu.y);
        const isRedU = (pu.polarity === 'RED');
        const sImg = isRedU ? A13.shieldRed1x4 : A13.shieldBlue1x4;
        const sIdx = Math.floor(nowSec * 9 + pu.x * 0.02) % 4;
        const sz = (pu.r || 30) * 3.15;
        const okPol = drawW13Sprite1x4(sImg, sIdx, sz, sz, pu.flash > 0);
        if (!okPol) {
          ctx.fillStyle = pu.flash > 0 ? '#ffffff' : '#1e293b';
          ctx.beginPath(); ctx.arc(0, 0, pu.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = isRedU ? '#ef4444' : '#38bdf8';
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(0, 0, pu.r + 6, 0, Math.PI * 2); ctx.stroke();
        }
        if (pu.hp < pu.maxHp) {
          const pct = Math.max(0, Math.min(1, pu.hp / Math.max(1, pu.maxHp)));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.fillRect(-28, -pu.r - 20, 56, 7);
          ctx.fillStyle = isRedU ? '#ef4444' : '#38bdf8';
          ctx.fillRect(-27, -pu.r - 19, 54 * pct, 5);
        }
        ctx.restore();
      }

      // 6. 補給品（❓ 答題領神裝箱套用 quiz_box_1x4.png！紅／藍能量核心升級成科幻旋轉膠囊！）
      for (const pk of (s13.pickups || [])) {
        ctx.save();
        const py = pk.y + Math.sin(pk.bob || 0) * 7;
        if (pk.kind === 'QUIZ') {
          const glowR = pk.r + 18 + Math.sin(nowSec * 9) * 5;
          const rg = ctx.createRadialGradient(pk.x, py, 6, pk.x, py, glowR);
          rg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
          rg.addColorStop(0.55, 'rgba(250, 204, 21, 0.42)');
          rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(pk.x, py, glowR, 0, Math.PI * 2); ctx.fill();

          let qDrawn = false;
          if (A13.quizBox1x4 && typeof drawW13Sprite1x4 === 'function') {
            ctx.save();
            ctx.translate(pk.x, py);
            const qFrame = Math.floor(nowSec * 5) % 4;
            qDrawn = drawW13Sprite1x4(A13.quizBox1x4, qFrame, 76, 76, false);
            ctx.restore();
          }
          if (!qDrawn) {
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.roundRect(pk.x - 24, py - 24, 48, 48, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('?', pk.x, py + 10);
          }
          ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          ctx.strokeText('❓ 答題領神裝', pk.x, py - 42);
          ctx.fillStyle = '#fde047';
          ctx.fillText('❓ 答題領神裝', pk.x, py - 42);
        } else {
          const isR = pk.kind === 'RED';
          const isB = pk.kind === 'BLUE';
          const pCol = isR ? '#ef4444' : (isB ? '#38bdf8' : '#facc15');
          const pMid = isR ? '#dc2626' : (isB ? '#0284c7' : '#d97706');
          const rad = pk.r || 22;

          ctx.translate(pk.x, py);
          // 柔和能量光暈
          const orbG = ctx.createRadialGradient(0, 0, 4, 0, 0, rad + 14);
          orbG.addColorStop(0, '#ffffff');
          orbG.addColorStop(0.35, pCol);
          orbG.addColorStop(0.7, isR ? 'rgba(239,68,68,0.35)' : (isB ? 'rgba(56,189,248,0.35)' : 'rgba(250,204,21,0.35)'));
          orbG.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = orbG;
          ctx.beginPath(); ctx.arc(0, 0, rad + 14, 0, Math.PI * 2); ctx.fill();

          // 旋轉科技外環
          ctx.save();
          ctx.rotate(nowSec * (isR ? 3.2 : -3.2));
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.arc(0, 0, rad + 3, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // 球體本體與鏡面高光
          ctx.fillStyle = pMid;
          ctx.beginPath(); ctx.arc(0, 0, rad - 2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath(); ctx.ellipse(-rad * 0.28, -rad * 0.28, rad * 0.34, rad * 0.2, -0.6, 0, Math.PI * 2); ctx.fill();

          ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#0f172a';
          const lbl = isR ? 'R' : (isB ? 'B' : '🌟');
          ctx.strokeText(lbl, 0, 1);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lbl, 0, 1);
          ctx.textBaseline = 'alphabetic';
        }
        ctx.restore();
      }

      // 7. 13-2 關底大魔王：⚡ 零重力防衛核心・磁暴雙臂機甲（雙臂掛載 cannon_b_1x4.png＋雙極性護盾核心！）
      const mb = s13.mechaBoss;
      if (s13.bossEngaged && mb && !mb.dead) {
        if (mb.laserWarn > 0) {
          ctx.save();
          const lp = 0.16 + 0.12 * Math.abs(Math.sin(nowSec * 20));
          ctx.fillStyle = `rgba(244, 63, 94, ${lp.toFixed(2)})`;
          ctx.fillRect(0, mb.laserY1 - 18, mb.x - 50, 36);
          ctx.fillRect(0, mb.laserY2 - 18, mb.x - 50, 36);
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
          ctx.setLineDash([14, 8]); ctx.lineDashOffset = -nowSec * 140; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, mb.laserY1); ctx.lineTo(mb.x - 60, mb.laserY1); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, mb.laserY2); ctx.lineTo(mb.x - 60, mb.laserY2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else if (mb.laserFire > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(192, 132, 252, 0.32)';
          ctx.fillRect(0, mb.laserY1 - 34, mb.x - 50, 68);
          ctx.fillRect(0, mb.laserY2 - 34, mb.x - 50, 68);
          ctx.fillStyle = 'rgba(192, 132, 252, 0.78)';
          ctx.fillRect(0, mb.laserY1 - 20, mb.x - 50, 40);
          ctx.fillRect(0, mb.laserY2 - 20, mb.x - 50, 40);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, mb.laserY1 - 8, mb.x - 50, 16);
          ctx.fillRect(0, mb.laserY2 - 8, mb.x - 50, 16);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(mb.x, mb.y);
        const okCore = drawW13Sprite1x4(A13.satBoss1x4, Math.floor(nowSec * 6) % 4, 270, 260, mb.flash > 0);
        if (!okCore) {
          ctx.fillStyle = mb.flash > 0 ? '#ffffff' : '#1e1b4b';
          ctx.strokeStyle = mb.phase === 3 ? '#ef4444' : '#c084fc';
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.roundRect(-105, -110, 210, 220, 22); ctx.fill(); ctx.stroke();
          ctx.fillStyle = mb.phase === 3 ? '#ef4444' : '#38bdf8';
          ctx.beginPath(); ctx.arc(-20, 0, 44, 0, Math.PI * 2); ctx.fill();
        }

        const cIdx = mb.laserFire > 0 ? 2 : (mb.laserWarn > 0 ? 1 : (Math.floor(nowSec * 5) % 2 === 0 ? 0 : 3));
        for (const armY of [-88, 88]) {
          ctx.save();
          ctx.translate(-92, armY);
          ctx.scale(-1, 1);
          const okArm = drawW13Sprite1x4(A13.cannonB1x4, cIdx, 148, 86, mb.flash > 0);
          if (!okArm) {
            ctx.fillStyle = '#475569'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
            ctx.fillRect(-45, -18, 90, 36); ctx.strokeRect(-45, -18, 90, 36);
          }
          ctx.restore();
        }

        if (mb.shieldActive) {
          ctx.save();
          ctx.rotate(nowSec * 1.1);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
          ctx.lineWidth = 5;
          ctx.setLineDash([16, 10]);
          ctx.beginPath(); ctx.arc(0, 0, 148, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        ctx.restore();

        if (mb.phase === 2 && mb.shieldActive) {
          [
            { g: mb.genRed,  img: A13.shieldRed1x4,  col: '#ef4444', txt: '🔵藍砲破盾' },
            { g: mb.genBlue, img: A13.shieldBlue1x4, col: '#38bdf8', txt: '🔴紅砲破盾' }
          ].forEach(({ g, img, col, txt }) => {
            if (!g.alive) return;
            ctx.save();
            ctx.translate(g.x, g.y);
            const gIdx = Math.floor(nowSec * 10) % 4;
            const okG = drawW13Sprite1x4(img, gIdx, 108, 108, g.flash > 0);
            if (!okG) {
              ctx.fillStyle = g.flash > 0 ? '#fff' : col;
              ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.stroke();
            }
            const gPct = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(-34, -52, 68, 8);
            ctx.fillStyle = col;
            ctx.fillRect(-33, -51, 66 * gPct, 6);
            ctx.font = '900 12.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
            ctx.lineWidth = 3.5; ctx.strokeStyle = '#0f172a';
            ctx.strokeText(txt, 0, -58);
            ctx.fillStyle = '#fef08a';
            ctx.fillText(txt, 0, -58);
            ctx.restore();
          });
        }

        if (mb.phase === 3) {
          ctx.save();
          ctx.fillStyle = mb.selfDestructTimer <= 10 ? '#ef4444' : '#fde047';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          const cntTxt = `🚨 核心自爆倒數：${mb.selfDestructTimer.toFixed(1)} 秒！`;
          ctx.strokeText(cntTxt, VIEW_W * 0.5, 118);
          ctx.fillText(cntTxt, VIEW_W * 0.5, 118);
          ctx.restore();
        }
      }

      // 8. 玩家戰機、大招巨砲、升級版能量光束子彈與敵彈（🟣 不可消紫彈旋轉稜角戒環！）
      for (const p of (players || [])) {
        if (!p || p.dead || p.koPlaying || p.hp <= 0) continue;
        if (typeof drawStage13Fighter === 'function') drawStage13Fighter(p, p.x, nowSec);
        if ((p.spaceBeamTimer || 0) > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
          ctx.fillRect(p.x + 72, p.y - 52, VIEW_W - p.x, 104);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
          ctx.fillRect(p.x + 72, p.y - 34, VIEW_W - p.x, 68);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 72, p.y - 14, VIEW_W - p.x, 28);
          ctx.restore();
        }
      }

      // 玩家子彈：依雷射／火神散彈／追蹤飛彈區分流線能量光束體感
      for (const b of (s13.playerBullets || [])) {
        ctx.save();
        ctx.translate(b.x, b.y);
        const ang = Math.atan2(b.vy || 0, b.vx || 1);
        ctx.rotate(ang);
        const col = b.color || '#fde047';
        const rad = b.r || 8;
        if (b.bKind === 'laser' || b.contraKind === 'L') {
          const len = rad * 4.4;
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.42;
          ctx.beginPath(); ctx.roundRect(-len * 0.6, -rad * 1.15, len, rad * 2.3, rad); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.roundRect(-len * 0.5, -rad * 0.7, len * 0.9, rad * 1.4, rad * 0.7); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.roundRect(-len * 0.42, -rad * 0.32, len * 0.78, rad * 0.64, rad * 0.32); ctx.fill();
        } else {
          const len = rad * 2.7;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(0, 0, len * 0.55, rad * 0.82, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(rad * 0.25, 0, len * 0.32, rad * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 敵方彈幕：白熱核心＋外圈電漿光環（不可消紫彈加旋轉菱形警示環）
      for (const eb of (s13.enemyBullets || [])) {
        ctx.save();
        ctx.translate(eb.x, eb.y);
        const rad = eb.r || 10;
        const col = eb.color || '#f43f5e';
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(0, 0, rad * 1.55, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, rad * 0.46, 0, Math.PI * 2); ctx.fill();
        if (eb.unclearable) {
          ctx.rotate(nowSec * 5);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          const dr = rad + 4;
          ctx.beginPath();
          ctx.moveTo(0, -dr); ctx.lineTo(dr, 0); ctx.lineTo(0, dr); ctx.lineTo(-dr, 0);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 爆炸衝擊波與火花粒子（雙層衝擊環＋核心閃光＋補上火花粒子渲染）
      for (const ex of (s13.explosions || [])) {
        const ratio = Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ctx.save();
        ctx.globalAlpha = ratio * 0.45;
        ctx.fillStyle = ex.col || '#f97316';
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r * 0.72, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = ratio;
        ctx.strokeStyle = ex.col || '#f97316';
        ctx.lineWidth = Math.max(2, 7 * ratio);
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2.5 * ratio);
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r * 0.85, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (const sp of (s13.sparks || [])) {
        ctx.save();
        ctx.fillStyle = sp.col || '#fde047';
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
        ctx.restore();
      }
      if (s13.bombFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.45, s13.bombFlash * 0.6)})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      }

      // 💢 被 VIP 觀戰席風涼話激怒時，戰機上方顯示脈動怒氣符號
      if (s13.liveComms && s13.liveComms.angerTimer > 0) {
        for (const p of (players || [])) {
          if (!p || p.dead || p.koPlaying || p.hp <= 0) continue;
          ctx.save();
          const scA = 1 + Math.sin(nowSec * 20) * 0.18;
          ctx.translate(p.x + 56, p.y - 54);
          ctx.scale(scA, scA);
          ctx.font = '900 26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💢', 0, 6);
          ctx.restore();
        }
      }

      // 📺 底部雙頻道實況通訊面板（輪播 VIP 觀戰席挑釁 vip_stand.jpg × 小武老師被綁架求救 xiaowu_tied_1x4.png）
      if (s13.liveComms) {
        const lc = s13.liveComms;
        const isVip = (lc.channel === 'vip');
        const boxW = 680, boxH = 92;
        const boxX = VIEW_W * 0.5 - boxW * 0.5;
        const boxY = VIEW_H - 132;
        ctx.save();
        // 半透明科幻通訊底框
        ctx.fillStyle = isVip ? 'rgba(30, 14, 28, 0.88)' : 'rgba(12, 22, 46, 0.90)';
        ctx.strokeStyle = isVip ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = lc.flash > 0 ? 4 : 2.5;
        ctx.beginPath(); ctx.roundRect(boxX, boxY, boxW, boxH, 16); ctx.fill(); ctx.stroke();

        // 左側實況視訊縮圖區（142 × 76）
        const thumbX = boxX + 10, thumbY = boxY + 8, thumbW = 142, thumbH = 76;
        ctx.save();
        ctx.beginPath(); ctx.roundRect(thumbX, thumbY, thumbW, thumbH, 10); ctx.clip();
        if (isVip) {
          const vImg = A13.vipStand132;
          if (vImg && vImg.complete && vImg.naturalWidth > 0) {
            ctx.drawImage(vImg, thumbX, thumbY, thumbW, thumbH);
          } else {
            ctx.fillStyle = '#451a03'; ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
            ctx.fillStyle = '#fde047'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👹 😈', thumbX + thumbW * 0.5, thumbY + 46);
          }
        } else {
          // 太空雷射牢房深藍底＋紅色雷射欄杆＋小武老師 1×4 哭哭動畫
          const cellG = ctx.createLinearGradient(thumbX, thumbY, thumbX, thumbY + thumbH);
          cellG.addColorStop(0, '#0f172a'); cellG.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = cellG; ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
          const xwImg = A13.xiaowuTied132;
          const xwSrc = (xwImg && xwImg._cleanedCanvas) ? xwImg._cleanedCanvas : xwImg;
          if (xwSrc && (xwSrc.naturalWidth || xwSrc.width)) {
            const fw = (xwSrc.naturalWidth || xwSrc.width) / 4;
            const fh = xwSrc.naturalHeight || xwSrc.height;
            const fIdx = Math.floor(nowSec * 5.5) % 4;
            const dH = thumbH * 0.96;
            const dW = dH * (fw / Math.max(1, fh));
            ctx.drawImage(xwSrc, fIdx * fw, 0, fw, fh, thumbX + thumbW * 0.5 - dW * 0.5, thumbY + thumbH - dH + 2, dW, dH);
          } else {
            ctx.font = '36px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('😭', thumbX + thumbW * 0.5, thumbY + 52);
          }
          // 牢房脈動紅光雷射欄杆
          ctx.strokeStyle = `rgba(239, 68, 68, ${(0.45 + 0.35 * Math.sin(nowSec * 8)).toFixed(2)})`;
          ctx.lineWidth = 2.2;
          for (let bx = thumbX + 22; bx < thumbX + thumbW - 10; bx += 28) {
            ctx.beginPath(); ctx.moveTo(bx, thumbY); ctx.lineTo(bx, thumbY + thumbH); ctx.stroke();
          }
        }
        // LIVE / SOS 角標
        ctx.fillStyle = isVip ? '#ef4444' : '#0284c7';
        ctx.fillRect(thumbX + 4, thumbY + 4, 48, 16);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(isVip ? '● LIVE' : '🆘 SOS', thumbX + 28, thumbY + 15);
        ctx.restore();

        ctx.strokeStyle = isVip ? '#fda4af' : '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(thumbX, thumbY, thumbW, thumbH, 10); ctx.stroke();

        // 右側標題與自動換行台詞
        const textX = thumbX + thumbW + 14;
        const maxTxtW = boxW - (thumbW + 36);
        ctx.textAlign = 'left';
        ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isVip ? '#fda4af' : '#7dd3fc';
        ctx.fillText(
          isVip ? '📢 敵方 VIP 觀戰席・風涼話挑釁中（別被激怒！）' : '🆘 牢房緊急求救・認真答題拿神裝救出小武老師！',
          textX, boxY + 25
        );

        ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isVip ? '#fef08a' : '#f8fafc';
        const rawLine = lc.text || '';
        // 簡易自動換行（最多 2 行）
        let line1 = '', line2 = '';
        for (let ci = 0; ci < rawLine.length; ci++) {
          const ch = rawLine[ci];
          if (!line2 && ctx.measureText(line1 + ch).width <= maxTxtW) line1 += ch;
          else line2 += ch;
        }
        ctx.fillText(line1, textX, boxY + 51);
        if (line2) ctx.fillText(line2, textX, boxY + 74);
        ctx.restore();
      }

      // 底部精簡硬核狀態膠囊（移至最底端，徹底避開頂部中央 HUD 計分板！）
      ctx.save();
      const barW = 470, barH = 26;
      const barX = VIEW_W * 0.5 - barW * 0.5;
      const barY = VIEW_H - 34;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 13); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 13.5px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      const pct = Math.min(100, Math.round((s13.scrollDist / Math.max(1, s13.bossTriggerDist)) * 100));
      ctx.fillText(
        s13.bossEngaged
          ? `🤖 13-2 硬核魔王戰｜🌟震盪彈:${s13.bombs}/${s13.maxBombs || 2}｜🟣紫彈不可消除`
          : `⚡ 13-2 硬核無重力廊道 ${pct}%｜🌟震盪彈:${s13.bombs}/${s13.maxBombs || 2}｜撞牆扣血・中彈降級`,
        VIEW_W * 0.5, barY + 18
      );
      ctx.restore();
    }

    // ========================================================================
    // 📐 第 51 關（13-3）：幾何能源核心室專屬背景與完整世界渲染（含 VIP 挑釁＋小武老師求救實況窗）
    // ========================================================================
    function drawStage13_3Bg(nowSec) {
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const s13 = (contraState && contraState.stage13) ? contraState.stage13 : null;
      const scroll = s13 ? (s13.scrollDist || 0) : (nowSec * 30);
      const A13 = window._w13Assets || {};
      const bg133 = (A13.bgSpaceCorridor && A13.bgSpaceCorridor.complete && A13.bgSpaceCorridor.naturalWidth > 0)
        ? A13.bgSpaceCorridor
        : null;

      if (bg133) {
        const tileW = Math.max(VIEW_W, Math.round(VIEW_H * (bg133.naturalWidth / Math.max(1, bg133.naturalHeight))));
        const bgOffX = -(((scroll * 0.22) % tileW + tileW) % tileW);
        ctx.save();
        ctx.drawImage(bg133, bgOffX, 0, tileW + 1, VIEW_H);
        ctx.drawImage(bg133, bgOffX + tileW, 0, tileW + 1, VIEW_H);
        // 疊加半透明深藍遮罩，讓子彈、扇形缺口與角度數字更清晰
        ctx.fillStyle = 'rgba(6, 12, 32, 0.38)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#0c1638');
        g.addColorStop(0.45, '#172554');
        g.addColorStop(0.75, '#1e1b4b');
        g.addColorStop(1, '#0f172a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // 柔和全息量角器底紋（保留數學幾何氛圍但降低透明度不搶眼）
      ctx.save();
      const cx = VIEW_W * 0.52;
      const cy = VIEW_H * 0.46;
      ctx.globalAlpha = bg133 ? 0.14 : 0.24;
      ctx.translate(cx, cy);
      ctx.rotate(nowSec * 0.12);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      for (const rad of [140, 240, 340]) {
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([8, 10]);
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 140, Math.sin(a) * 140);
        ctx.lineTo(Math.cos(a) * 340, Math.sin(a) * 340);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      if (s13 && Array.isArray(s13.stars)) {
        ctx.save();
        for (const st of s13.stars) {
          ctx.globalAlpha = (bg133 ? 0.28 : 0.45) + 0.35 * Math.sin(nowSec * 3.5 + st.tw);
          ctx.fillStyle = st.r > 2.1 ? '#fde047' : '#bae6fd';
          ctx.fillRect(st.x, st.y, st.r * 1.8, st.r);
        }
        ctx.restore();
      }
    }

    function drawStage13_3World(nowSec) {
      if (!contraState || !contraState.stage13 || !contraState.stage13.active) return;
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const s13 = contraState.stage13;
      const A13 = window._w13Assets || {};

      drawStage13_3Bg(nowSec);

      // 1) 扇形結界機關（中央核心套用 sector_core_1x4.png）
      for (const sg of (s13.sectorGates || [])) {
        ctx.save();
        ctx.translate(sg.x, sg.y);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, sg.r, sg.angle, sg.angle + sg.gapRad);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#f97316';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(0, 0, sg.r, sg.angle + sg.gapRad, sg.angle + Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.shadowBlur = 0;

        let coreDrawn = false;
        if (A13.sectorCore1x4 && typeof drawW13Sprite1x4 === 'function') {
          const coreFrame = Math.floor(nowSec * 6) % 4;
          coreDrawn = drawW13Sprite1x4(A13.sectorCore1x4, coreFrame, 78, 78, false);
        }
        if (!coreDrawn) {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.strokeText(`${sg.gapDeg}°`, 0, 1);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(`${sg.gapDeg}°`, 0, 1);
        ctx.textBaseline = 'alphabetic';
        ctx.restore();
      }

      // 2) 極性稜鏡砲塔（沿用 13-2 紅盾／藍盾 1×4 精靈圖，無極性時使用新菱形機甲）
      for (const pt of (s13.prismTurrets || [])) {
        if (pt.dead) continue;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        const isRed = (pt.polarity === 'RED');
        const isBlue = (pt.polarity === 'BLUE');
        const turretSheet = isRed ? A13.shieldRed1x4 : (isBlue ? A13.shieldBlue1x4 : A13.geoRhombus1x4);
        const tFrame = pt.flash > 0 ? 3 : (Math.floor(nowSec * 6 + (pt.x || 0) * 0.02) % 3);
        let turretDrawn = false;
        if (turretSheet && typeof drawW13Sprite1x4 === 'function') {
          ctx.save();
          ctx.strokeStyle = isRed ? 'rgba(239, 68, 68, 0.72)' : 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, pt.r + 12, 0, Math.PI * 2); ctx.stroke();
          const sz = Math.max(82, pt.r * 2.4);
          turretDrawn = drawW13Sprite1x4(turretSheet, tFrame, sz, sz, pt.flash > 0);
          ctx.restore();
        }
        if (!turretDrawn) {
          ctx.strokeStyle = isRed ? '#ef4444' : '#38bdf8';
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, pt.r + 8, 0, Math.PI * 2); ctx.stroke();

          ctx.rotate(nowSec * 1.8);
          ctx.fillStyle = pt.flash > 0 ? '#ffffff' : (isRed ? '#991b1b' : '#0369a1');
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -pt.r); ctx.lineTo(pt.r * 0.86, 0); ctx.lineTo(0, pt.r); ctx.lineTo(-pt.r * 0.86, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.rotate(-nowSec * 1.8);
        }

        ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#0f172a';
        const polLabel = isRed ? '🔴紅盾' : '🔵藍盾';
        ctx.strokeText(polLabel, 0, -pt.r - 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(polLabel, 0, -pt.r - 18);
        ctx.restore();
      }

      // 3) 13-3 魔王：幾何能源總核（套用 img/enemies/tools_star.png 1×4 精靈圖）
      const gb = s13.geoBoss;
      if (s13.bossEngaged && gb && !gb.dead) {
        if (gb.phase === 3) {
          const halfY = (gb.sweepHalf === 'TOP') ? 0 : VIEW_H * 0.46;
          const halfH = (gb.sweepHalf === 'TOP') ? VIEW_H * 0.46 : VIEW_H * 0.54;
          if (gb.sweepWarn > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(239, 68, 68, ${(0.18 + Math.abs(Math.sin(nowSec * 16)) * 0.22).toFixed(2)})`;
            ctx.fillRect(0, halfY, VIEW_W, halfH);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`⚠️ 180° 半圓掃蕩光束預警！快飛到${gb.sweepHalf === 'TOP' ? '下半區' : '上半區'}安全躲避！`, VIEW_W * 0.45, halfY + halfH * 0.5);
            ctx.restore();
          } else if (gb.sweepFire > 0) {
            ctx.save();
            const sg2 = ctx.createLinearGradient(0, halfY, 0, halfY + halfH);
            sg2.addColorStop(0, 'rgba(239, 68, 68, 0.72)');
            sg2.addColorStop(0.5, 'rgba(254, 240, 138, 0.88)');
            sg2.addColorStop(1, 'rgba(239, 68, 68, 0.72)');
            ctx.fillStyle = sg2;
            ctx.fillRect(0, halfY, VIEW_W, halfH);
            ctx.restore();
          }
        }

        ctx.save();
        ctx.translate(gb.x, gb.y);
        if (gb.phase <= 2) {
          ctx.save();
          ctx.rotate(gb.bladeAngle);
          for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI * 0.5);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
            ctx.fillRect(42, -7, 124, 14);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(46, -2.5, 114, 5);
          }
          ctx.restore();
        }

        let bossDrawn = false;
        if (A13.boss13_3Star1x4 && typeof drawW13Sprite1x4 === 'function') {
          let bFrame = 0;
          if (gb.flash > 0) bFrame = 3;
          else if (gb.sweepFire > 0) bFrame = 2;
          else if (gb.shieldActive || gb.sweepWarn > 0) bFrame = 1;
          const hoverY = Math.sin(nowSec * 3.2) * 6;
          ctx.save();
          ctx.translate(0, hoverY);
          bossDrawn = drawW13Sprite1x4(A13.boss13_3Star1x4, bFrame, 290, 290, gb.flash > 0);
          ctx.restore();
        }
        if (!bossDrawn) {
          ctx.save();
          ctx.rotate(-nowSec * 0.9);
          ctx.fillStyle = gb.flash > 0 ? '#ffffff' : '#1e1b4b';
          ctx.strokeStyle = gb.phase === 3 ? '#ef4444' : '#facc15';
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.roundRect(-84, -84, 168, 168, 18); ctx.fill(); ctx.stroke();
          ctx.rotate(Math.PI * 0.25);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.strokeRect(-72, -72, 144, 144);
          ctx.restore();

          const cg = ctx.createRadialGradient(0, 0, 10, 0, 0, 56);
          cg.addColorStop(0, '#ffffff');
          cg.addColorStop(0.5, gb.phase === 3 ? '#ef4444' : '#facc15');
          cg.addColorStop(1, 'rgba(56, 189, 248, 0.2)');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(0, 0, 52 + Math.sin(nowSec * 8) * 4, 0, Math.PI * 2); ctx.fill();
        }

        if (gb.shieldActive) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 5;
          ctx.setLineDash([12, 8]);
          ctx.beginPath(); ctx.arc(0, 0, 134, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();

        // Boss 二階紅／藍角度水晶（套用新菱形水晶機甲 geo_rhombus_1x4.png ＋ 紅藍極性光環）
        if (gb.phase === 2 && gb.shieldActive) {
          for (const cr of (gb.crystals || [])) {
            if (!cr.alive) continue;
            ctx.save();
            ctx.translate(cr.x, cr.y);
            const isRed = (cr.pol === 'RED');
            let crDrawn = false;
            const crSheet = A13.geoRhombus1x4 || (isRed ? A13.shieldRed1x4 : A13.shieldBlue1x4);
            if (crSheet && typeof drawW13Sprite1x4 === 'function') {
              const cFrame = cr.flash > 0 ? 3 : (Math.floor(nowSec * 6) % 3);
              ctx.strokeStyle = isRed ? '#ef4444' : '#38bdf8';
              ctx.lineWidth = 4;
              ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
              crDrawn = drawW13Sprite1x4(crSheet, cFrame, 76, 76, cr.flash > 0);
            }
            if (!crDrawn) {
              ctx.fillStyle = cr.flash > 0 ? '#ffffff' : (isRed ? '#dc2626' : '#0284c7');
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 3.5;
              ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#0f172a';
            ctx.strokeText(cr.degLabel, 0, 5);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(cr.degLabel, 0, 5);
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
            const crHint = isRed ? '用藍砲破' : '用紅砲破';
            ctx.strokeText(crHint, 0, -40);
            ctx.fillStyle = '#fef08a';
            ctx.fillText(crHint, 0, -40);
            ctx.restore();
          }
        }
      }

      // 4) 答題領神裝問號箱（套用 quiz_box_1x4.png）與道具球
      for (const pk of (s13.pickups || [])) {
        ctx.save();
        const py = pk.y + Math.sin(pk.bob || 0) * 7;
        if (pk.kind === 'QUIZ') {
          const glowR = pk.r + 16 + Math.sin(nowSec * 9) * 4;
          const rg = ctx.createRadialGradient(pk.x, py, 6, pk.x, py, glowR);
          rg.addColorStop(0, 'rgba(254, 240, 138, 0.90)');
          rg.addColorStop(0.6, 'rgba(250, 204, 21, 0.40)');
          rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(pk.x, py, glowR, 0, Math.PI * 2); ctx.fill();

          let qDrawn = false;
          if (A13.quizBox1x4 && typeof drawW13Sprite1x4 === 'function') {
            ctx.save();
            ctx.translate(pk.x, py);
            const qFrame = Math.floor(nowSec * 5) % 4;
            qDrawn = drawW13Sprite1x4(A13.quizBox1x4, qFrame, 76, 76, false);
            ctx.restore();
          }
          if (!qDrawn) {
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.roundRect(pk.x - 24, py - 24, 48, 48, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('?', pk.x, py + 10);
          }
          ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
          ctx.strokeText('❓ 答題領神裝', pk.x, py - 42);
          ctx.fillStyle = '#fde047';
          ctx.fillText('❓ 答題領神裝', pk.x, py - 42);
        } else {
          const pCol = pk.kind === 'RED' ? '#ef4444' : (pk.kind === 'BLUE' ? '#38bdf8' : '#facc15');
          ctx.shadowColor = pCol; ctx.shadowBlur = 14;
          ctx.fillStyle = pk.kind === 'RED' ? '#991b1b' : (pk.kind === 'BLUE' ? '#075985' : '#854d0e');
          ctx.beginPath(); ctx.arc(pk.x, py, pk.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.8; ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fff'; ctx.font = '900 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(pk.kind === 'RED' ? '🔴R' : (pk.kind === 'BLUE' ? '🔵B' : '🌟'), pk.x, py + 5);
        }
        ctx.restore();
      }

      for (const b of (s13.playerBullets || [])) {
        ctx.save();
        ctx.fillStyle = b.color || '#fde047';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r || 6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (const eb of (s13.enemyBullets || [])) {
        ctx.save();
        ctx.fillStyle = eb.color || '#fb7185';
        ctx.strokeStyle = eb.unclearable ? '#ffffff' : '#0f172a';
        ctx.lineWidth = eb.unclearable ? 2.5 : 1.5;
        ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r || 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      for (const p of (players || [])) {
        if (!p || p.dead || p.koPlaying || p.hp <= 0) continue;
        if (typeof drawStage13Fighter === 'function') drawStage13Fighter(p, p.x, nowSec);
        if ((p.spaceBeamTimer || 0) > 0) {
          ctx.save();
          ctx.shadowColor = '#facc15'; ctx.shadowBlur = 20;
          ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
          ctx.fillRect(p.x + 72, p.y - 42, VIEW_W - p.x, 84);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 72, p.y - 14, VIEW_W - p.x, 28);
          ctx.restore();
        }
      }

      for (const ex of (s13.explosions || [])) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ctx.strokeStyle = ex.col || '#fde047';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (const sp of (s13.sparks || [])) {
        ctx.save();
        ctx.fillStyle = sp.col || '#fde047';
        ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
        ctx.restore();
      }

      if (s13.liveComms && s13.liveComms.angerTimer > 0) {
        for (const p of (players || [])) {
          if (!p || p.dead || p.koPlaying || p.hp <= 0) continue;
          ctx.save();
          const scA = 1 + Math.sin(nowSec * 20) * 0.18;
          ctx.translate(p.x + 56, p.y - 54);
          ctx.scale(scA, scA);
          ctx.font = '900 26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💢', 0, 6);
          ctx.restore();
        }
      }

      if (s13.liveComms) {
        const lc = s13.liveComms;
        const isVip = (lc.channel === 'vip');
        const boxW = 680, boxH = 92;
        const boxX = VIEW_W * 0.5 - boxW * 0.5;
        const boxY = VIEW_H - 132;
        ctx.save();
        ctx.fillStyle = isVip ? 'rgba(30, 14, 28, 0.88)' : 'rgba(12, 22, 46, 0.90)';
        ctx.strokeStyle = isVip ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = lc.flash > 0 ? 4 : 2.5;
        ctx.beginPath(); ctx.roundRect(boxX, boxY, boxW, boxH, 16); ctx.fill(); ctx.stroke();

        const thumbX = boxX + 10, thumbY = boxY + 8, thumbW = 142, thumbH = 76;
        ctx.save();
        ctx.beginPath(); ctx.roundRect(thumbX, thumbY, thumbW, thumbH, 10); ctx.clip();
        if (isVip) {
          const vImg = A13.vipStand132;
          if (vImg && vImg.complete && vImg.naturalWidth > 0) {
            ctx.drawImage(vImg, thumbX, thumbY, thumbW, thumbH);
          } else {
            ctx.fillStyle = '#451a03'; ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
            ctx.fillStyle = '#fde047'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👹 😈', thumbX + thumbW * 0.5, thumbY + 46);
          }
        } else {
          const cellG = ctx.createLinearGradient(thumbX, thumbY, thumbX, thumbY + thumbH);
          cellG.addColorStop(0, '#0f172a'); cellG.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = cellG; ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
          const xwImg = A13.xiaowuTied132;
          const xwSrc = (xwImg && xwImg._cleanedCanvas) ? xwImg._cleanedCanvas : xwImg;
          if (xwSrc && (xwSrc.naturalWidth || xwSrc.width)) {
            const fw = (xwSrc.naturalWidth || xwSrc.width) / 4;
            const fh = xwSrc.naturalHeight || xwSrc.height;
            const fIdx = Math.floor(nowSec * 5.5) % 4;
            const dH = thumbH * 0.96;
            const dW = dH * (fw / Math.max(1, fh));
            ctx.drawImage(xwSrc, fIdx * fw, 0, fw, fh, thumbX + thumbW * 0.5 - dW * 0.5, thumbY + thumbH - dH + 2, dW, dH);
          } else {
            ctx.font = '36px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('😭', thumbX + thumbW * 0.5, thumbY + 52);
          }
          ctx.strokeStyle = `rgba(239, 68, 68, ${(0.45 + 0.35 * Math.sin(nowSec * 8)).toFixed(2)})`;
          ctx.lineWidth = 2.2;
          for (let bx = thumbX + 22; bx < thumbX + thumbW - 10; bx += 28) {
            ctx.beginPath(); ctx.moveTo(bx, thumbY); ctx.lineTo(bx, thumbY + thumbH); ctx.stroke();
          }
        }
        ctx.fillStyle = isVip ? '#ef4444' : '#0284c7';
        ctx.fillRect(thumbX + 4, thumbY + 4, 48, 16);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(isVip ? '● LIVE' : '🆘 SOS', thumbX + 28, thumbY + 15);
        ctx.restore();

        ctx.strokeStyle = isVip ? '#fda4af' : '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(thumbX, thumbY, thumbW, thumbH, 10); ctx.stroke();

        const textX = thumbX + thumbW + 14;
        const maxTxtW = boxW - (thumbW + 36);
        ctx.textAlign = 'left';
        ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isVip ? '#fda4af' : '#7dd3fc';
        ctx.fillText(
          isVip ? '📢 敵方 VIP 觀戰席・風涼話挑釁中（別被激怒！）' : '🆘 牢房緊急求救・認真答題拿神裝救出小武老師！',
          textX, boxY + 25
        );
        ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isVip ? '#fef08a' : '#f8fafc';
        const rawLine = lc.text || '';
        let line1 = '', line2 = '';
        for (let ci = 0; ci < rawLine.length; ci++) {
          const ch = rawLine[ci];
          if (!line2 && ctx.measureText(line1 + ch).width <= maxTxtW) line1 += ch;
          else line2 += ch;
        }
        ctx.fillText(line1, textX, boxY + 51);
        if (line2) ctx.fillText(line2, textX, boxY + 74);
        ctx.restore();
      }

      ctx.save();
      const progPct = s13.bossEngaged ? 100 : Math.min(100, Math.round((s13.scrollDist / Math.max(1, s13.bossTriggerDist)) * 100));
      const barTxt = s13.bossEngaged
        ? `💠 13-3 幾何能源總核 P${gb ? gb.phase : 1}｜🌟 震盪彈:${s13.bombs}/${s13.maxBombs}｜❓ 撞問號箱答題拿神裝`
        : `📐 13-3 幾何能源核心室 ${progPct}%｜🌟 震盪彈:${s13.bombs}/${s13.maxBombs}｜❓ 撞問號箱答題拿神裝`;
      ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
      const bw = Math.max(400, ctx.measureText(barTxt).width + 28);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - bw * 0.5, VIEW_H - 34, bw, 28, 999); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center';
      ctx.fillText(barTxt, VIEW_W * 0.5, VIEW_H - 15);
      ctx.restore();
    }

    // 🚀 第 52 關（13-4）：零作業要塞・終極艦橋背景（專屬暗紅深空機庫）＋霸氣星際母艦＋部位破壞＋救援編隊＋精簡自動收合對話框
    function drawStage13_4Bg(nowSec) {
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const A13 = window._w13Assets || {};
      const s13 = (contraState && contraState.stage13) ? contraState.stage13 : null;
      const scroll = s13 ? (s13.scrollDist || 0) : (nowSec * 36);
      const isP4 = !!(s13 && s13.bossEngaged && s13.finalBoss && s13.finalBoss.phase === 4 && !s13.finalBoss.dead);

      // 優先載入 13-4 專屬乾淨暗紅艦橋背景 img/bg/bg_stage13_4.jpg
      const bgImg = (A13.bgStage13_4 && A13.bgStage13_4.complete && A13.bgStage13_4.naturalWidth > 0)
        ? A13.bgStage13_4
        : ((A13.bgSpaceCorridor && A13.bgSpaceCorridor.complete && A13.bgSpaceCorridor.naturalWidth > 0) ? A13.bgSpaceCorridor : null);

      if (bgImg) {
        const sc = Math.max(VIEW_H / bgImg.naturalHeight, VIEW_W / bgImg.naturalWidth);
        const dW = Math.ceil(bgImg.naturalWidth * sc);
        const dH = Math.ceil(bgImg.naturalHeight * sc);
        const off = ((scroll * 0.22) % dW + dW) % dW;
        ctx.save();
        ctx.drawImage(bgImg, -off, 0, dW + 1, dH);
        ctx.drawImage(bgImg, dW - off, 0, dW + 1, dH);
        // 微微壓暗中央提升彈幕高對比辨識度
        const tint = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        tint.addColorStop(0, isP4 ? 'rgba(69, 10, 10, 0.36)' : 'rgba(10, 6, 22, 0.26)');
        tint.addColorStop(0.5, isP4 ? 'rgba(127, 29, 29, 0.22)' : 'rgba(18, 8, 32, 0.16)');
        tint.addColorStop(1, isP4 ? 'rgba(69, 10, 10, 0.38)' : 'rgba(10, 6, 22, 0.30)');
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#0f0618');
        g.addColorStop(0.5, '#24092e');
        g.addColorStop(1, '#120516');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      ctx.save();
      if (isP4) {
        const al = 0.08 + 0.11 * Math.abs(Math.sin(nowSec * 9));
        ctx.fillStyle = `rgba(239, 68, 68, ${al.toFixed(2)})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      if (s13 && Array.isArray(s13.stars)) {
        for (const st of s13.stars) {
          ctx.globalAlpha = 0.35 + 0.45 * Math.sin(nowSec * 3.5 + st.tw);
          ctx.fillStyle = isP4 ? '#fecaca' : (st.r > 2.0 ? '#f0abfc' : '#f8fafc');
          ctx.fillRect(st.x, st.y, st.r * (isP4 ? 5.2 : 2.2), st.r);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    function drawStage13_4World(nowSec) {
      if (currentStage !== 52 || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      if (typeof window.ensureW94SpritesLoaded === 'function') window.ensureW94SpritesLoaded();
      const A13 = window._w13Assets || {};
      const s13 = contraState.stage13;
      const fb = s13.finalBoss;
      drawStage13_4Bg(nowSec);

      // 1. 黑洞引力井
      const drawWell134 = (gw) => {
        ctx.save();
        ctx.translate(gw.x, gw.y);
        const rBase = gw.r || 38;
        for (let w = 0; w < 2; w++) {
          const pp = ((nowSec * 1.5 + w * 0.5) % 1);
          ctx.strokeStyle = `rgba(232, 121, 249, ${((1 - pp) * 0.45).toFixed(2)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(0, 0, rBase * (3.3 - pp * 2.1), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.rotate((gw.spin || nowSec * 4) * 0.4);
        const bhIdx = Math.floor(nowSec * 10) % 4;
        const okBh = (typeof drawW13Sprite1x4 === 'function') ? drawW13Sprite1x4(A13.blackhole1x4, bhIdx, rBase * 3.3, rBase * 3.3, false) : false;
        if (!okBh) {
          ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, rBase, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      };
      for (const gw of (s13.gravWells || [])) drawWell134(gw);
      if (s13.bossEngaged && fb && !fb.dead) {
        if (fb.blackHole1 && fb.blackHole1.active) drawWell134(fb.blackHole1);
        if (fb.blackHole2 && fb.blackHole2.active) drawWell134(fb.blackHole2);
      }

      // 2. 雙重交叉預警雷射
      for (const wl of (s13.wallLasers || [])) {
        ctx.save();
        if (!wl.active) {
          ctx.fillStyle = `rgba(239, 68, 68, ${(0.14 + 0.12 * Math.abs(Math.sin(nowSec * 18))).toFixed(2)})`;
          ctx.fillRect(0, wl.y - 16, VIEW_W, 32);
          ctx.strokeStyle = '#fef08a';
          ctx.setLineDash([14, 10]); ctx.lineDashOffset = -nowSec * 130; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(0, wl.y); ctx.lineTo(VIEW_W, wl.y); ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.fillRect(0, wl.y - 28, VIEW_W, 56);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(0, wl.y - 15, VIEW_W, 30);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, wl.y - 5, VIEW_W, 10);
        }
        ctx.restore();
      }

      // 3. 紅藍極性砲塔＋幾何稜鏡砲塔
      for (const pu of (s13.polarityUnits || [])) {
        if (pu.dead) continue;
        ctx.save();
        ctx.translate(pu.x, pu.y);
        const sImg = pu.polarity === 'RED' ? A13.shieldRed1x4 : A13.shieldBlue1x4;
        const ok = (typeof drawW13Sprite1x4 === 'function') ? drawW13Sprite1x4(sImg, Math.floor(nowSec * 9) % 4, (pu.r || 32) * 3.1, (pu.r || 32) * 3.1, pu.flash > 0) : false;
        if (!ok) {
          ctx.fillStyle = pu.polarity === 'RED' ? '#ef4444' : '#38bdf8';
          ctx.beginPath(); ctx.arc(0, 0, pu.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      for (const pt of (s13.prismTurrets || [])) {
        if (pt.dead) continue;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        const okP = (typeof drawW13Sprite1x4 === 'function') ? drawW13Sprite1x4(A13.geoRhombus1x4, Math.floor(nowSec * 8) % 4, 88, 88, pt.flash > 0) : false;
        if (!okP) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(0, 0, pt.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 4. 補給品與 ❓ 黃金答題神裝空投箱
      for (const pk of (s13.pickups || [])) {
        ctx.save();
        const py = pk.y + Math.sin(pk.bob || 0) * 7;
        if (pk.kind === 'QUIZ') {
          const glowR = pk.r + 18 + Math.sin(nowSec * 9) * 5;
          const rg = ctx.createRadialGradient(pk.x, py, 6, pk.x, py, glowR);
          rg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
          rg.addColorStop(0.55, 'rgba(250, 204, 21, 0.42)');
          rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(pk.x, py, glowR, 0, Math.PI * 2); ctx.fill();

          let qDrawn = false;
          if (A13.quizBox1x4 && typeof drawW13Sprite1x4 === 'function') {
            ctx.save(); ctx.translate(pk.x, py);
            qDrawn = drawW13Sprite1x4(A13.quizBox1x4, Math.floor(nowSec * 5) % 4, 76, 76, false);
            ctx.restore();
          }
          if (!qDrawn) {
            ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(pk.x - 24, py - 24, 48, 48, 12); ctx.fill(); ctx.stroke();
          }
          const isP4Q = !!(s13.bossEngaged && fb && fb.phase === 4);
          ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          const qLbl = isP4Q ? '🌻 答題叫救援編隊！' : '❓ 答題領神裝';
          ctx.strokeText(qLbl, pk.x, py - 42);
          ctx.fillStyle = '#fde047';
          ctx.fillText(qLbl, pk.x, py - 42);
        } else {
          const isR = pk.kind === 'RED';
          ctx.translate(pk.x, py);
          ctx.fillStyle = isR ? '#dc2626' : '#0284c7';
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, pk.r || 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.font = '900 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(isR ? 'R' : 'B', 0, 5);
        }
        ctx.restore();
      }

      // 5. ☠️ 13-4 最終大魔王：霸氣一體成型【零作業終極星際毀滅母艦】＋ 部位破壞指示 ＋ 艦橋雙魔王！
      if (s13.bossEngaged && fb && !fb.dead) {
        const topAlive = !fb.cannonTop || fb.cannonTop.alive;
        const botAlive = !fb.cannonBot || fb.cannonBot.alive;

        // Phase 3 180° 半圓滅世掃蕩
        if (fb.phase === 3 && (fb.sweepWarn > 0 || fb.sweepFire > 0)) {
          const sy = fb.sweepHalf === 'TOP' ? 0 : VIEW_H * 0.48;
          const sh = fb.sweepHalf === 'TOP' ? VIEW_H * 0.48 : VIEW_H * 0.52;
          ctx.save();
          if (fb.sweepWarn > 0) {
            ctx.fillStyle = `rgba(239, 68, 68, ${(0.18 + 0.14 * Math.abs(Math.sin(nowSec * 18))).toFixed(2)})`;
            ctx.fillRect(0, sy, VIEW_W, sh);
            ctx.font = '900 26px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
            const wt = fb.sweepHalf === 'TOP' ? '⚠️ 上半場 180° 滅世光刃鎖定！快往下飛！' : '⚠️ 下半場 180° 滅世光刃鎖定！快往上飛！';
            ctx.strokeText(wt, VIEW_W * 0.45, sy + sh * 0.5);
            ctx.fillStyle = '#fef08a';
            ctx.fillText(wt, VIEW_W * 0.45, sy + sh * 0.5);
          } else {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.fillRect(0, sy, VIEW_W, sh);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fillRect(0, sy + sh * 0.35, VIEW_W, sh * 0.3);
          }
          ctx.restore();
        }

        // 雙臂橫向雷射（僅繪製仍存活的巨砲雷射！）
        if (fb.laserWarn > 0) {
          ctx.save();
          ctx.fillStyle = `rgba(244, 63, 94, ${(0.16 + 0.12 * Math.abs(Math.sin(nowSec * 20))).toFixed(2)})`;
          ctx.strokeStyle = '#fef08a'; ctx.setLineDash([14, 8]); ctx.lineWidth = 3;
          if (topAlive) {
            ctx.fillRect(0, fb.laserY1 - 18, fb.x - 110, 36);
            ctx.beginPath(); ctx.moveTo(0, fb.laserY1); ctx.lineTo(fb.x - 110, fb.laserY1); ctx.stroke();
          }
          if (botAlive) {
            ctx.fillRect(0, fb.laserY2 - 18, fb.x - 110, 36);
            ctx.beginPath(); ctx.moveTo(0, fb.laserY2); ctx.lineTo(fb.x - 110, fb.laserY2); ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.restore();
        } else if (fb.laserFire > 0) {
          ctx.save();
          const drawBeam = (by) => {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.38)'; ctx.fillRect(0, by - 34, fb.x - 110, 68);
            ctx.fillStyle = '#f43f5e'; ctx.fillRect(0, by - 18, fb.x - 110, 36);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, by - 7, fb.x - 110, 14);
          };
          if (topAlive) drawBeam(fb.laserY1);
          if (botAlive) drawBeam(fb.laserY2);
          ctx.restore();
        }

        // 母艦主體（優先使用霸氣一體成型透明去背圖 boss_13_4_flagship.png！）
        ctx.save();
        ctx.translate(fb.x, fb.y);
        const auraCol = fb.coreOverload ? 'rgba(250, 204, 21, 0.55)' : (fb.phase === 4 ? 'rgba(239, 68, 68, 0.55)' : 'rgba(192, 132, 252, 0.30)');
        const ag = ctx.createRadialGradient(0, 0, 30, 0, 0, 215);
        ag.addColorStop(0, auraCol);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(0, 0, 215, 0, Math.PI * 2); ctx.fill();

        const fsRaw = A13.boss13_4Flagship;
        const fsImg = fsRaw && (fsRaw._cleanedCanvas || (fsRaw.complete && fsRaw.naturalWidth > 0 ? fsRaw : null));
        if (fsImg) {
          ctx.save();
          if (fb.flash > 0) ctx.filter = 'brightness(1.85)';
          const dSz = 395;
          ctx.drawImage(fsImg, -dSz * 0.5, -dSz * 0.5, dSz, dSz);
          ctx.restore();
        } else {
          // 尚未放入新圖時的備援精靈渲染
          const bossImg = (A13.satBoss1x4 && A13.satBoss1x4.complete && A13.satBoss1x4.naturalWidth > 0) ? A13.satBoss1x4 : A13.boss13_3Star1x4;
          const okCore = (typeof drawW13Sprite1x4 === 'function') ? drawW13Sprite1x4(bossImg, Math.floor(nowSec * 7) % 4, 310, 300, fb.flash > 0) : false;
          if (!okCore) {
            ctx.fillStyle = fb.flash > 0 ? '#ffffff' : '#312e81';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.roundRect(-120, -125, 240, 250, 28); ctx.fill(); ctx.stroke();
          }
          const cIdx = fb.laserFire > 0 ? 2 : (fb.laserWarn > 0 ? 1 : (Math.floor(nowSec * 6) % 2 === 0 ? 0 : 3));
          for (const [armY, isAl] of [[-100, topAlive], [100, botAlive]]) {
            if (!isAl) continue;
            ctx.save(); ctx.translate(-104, armY); ctx.scale(-1, 1);
            if (typeof drawW13Sprite1x4 === 'function') drawW13Sprite1x4(A13.cannonB1x4, cIdx, 160, 92, fb.flash > 0);
            ctx.restore();
          }
        }

        // 中央核心過載弱點發光環（雙巨砲全毀後啟動 1.5 倍弱點提示！）
        if (fb.coreOverload) {
          ctx.save();
          ctx.rotate(nowSec * 2.2);
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
          ctx.beginPath(); ctx.arc(-10, 12, 68 + Math.sin(nowSec * 12) * 5, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          ctx.strokeText('🔥 核心過載 1.5×弱點！', -10, 96);
          ctx.fillStyle = '#fde047';
          ctx.fillText('🔥 核心過載 1.5×弱點！', -10, 96);
        }

        // 艦橋指揮塔兩側：思進教頭＆俊志主任對齊紫光艦橋督戰（安全內縮絕不切邊！）
        const pilotBaseY = Math.max(-fb.y + 115, -118);
        const drawPilot = (bKey, px, py, lbl, col) => {
          const sh = (typeof getBossSheet === 'function') ? getBossSheet(bKey, 'run') : null;
          if (sh && sh.frames && sh.frames.length) {
            const fr = sh.frames[Math.floor(nowSec * 5) % sh.frames.length] || sh.frames[0];
            const dH = 70;
            const dW = Math.max(34, dH * (fr.sw / Math.max(1, fr.sh)));
            ctx.save();
            ctx.translate(px, py);
            if (bKey === 'bigmonster2') ctx.scale(-1, 1);
            ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
            ctx.restore();
          }
          ctx.font = '900 11.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
          ctx.strokeText(lbl, px, py - 74);
          ctx.fillStyle = col;
          ctx.fillText(lbl, px, py - 74);
        };
        drawPilot('bigmonster1', 22, pilotBaseY, '👹 思進教頭', '#fb7185');
        drawPilot('bigmonster2', 94, pilotBaseY, '😈 俊志主任', '#c084fc');

        if (fb.shieldActive) {
          ctx.save();
          ctx.rotate(nowSec * 1.4);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
          ctx.lineWidth = 6; ctx.setLineDash([18, 10]);
          ctx.beginPath(); ctx.arc(0, 0, 178, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        ctx.restore();

        // 🔧 部位破壞系統：上下雙巨砲目標鎖定框與獨立血條
        [
          { cn: fb.cannonTop, lbl: '🎯 上巨砲' },
          { cn: fb.cannonBot, lbl: '🎯 下巨砲' }
        ].forEach(({ cn, lbl }) => {
          if (!cn) return;
          ctx.save();
          ctx.translate(cn.x, cn.y);
          if (cn.alive) {
            const pct = Math.max(0, Math.min(1, cn.hp / Math.max(1, cn.maxHp)));
            ctx.strokeStyle = cn.flash > 0 ? '#ffffff' : 'rgba(250, 204, 21, 0.78)';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, 28 + Math.sin(nowSec * 8) * 2.5, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(-32, -38, 64, 7);
            ctx.fillStyle = pct > 0.4 ? '#f97316' : '#ef4444'; ctx.fillRect(-31, -37, 62 * pct, 5);
            ctx.font = '900 11px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
            ctx.strokeText(lbl, 0, -43); ctx.fillStyle = '#fef08a'; ctx.fillText(lbl, 0, -43);
          } else {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
            ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
            ctx.font = '900 12px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#94a3b8'; ctx.fillText('💥已破壞', 0, 4);
          }
          ctx.restore();
        });

        // Phase 2 紅藍極性發電機
        if (fb.phase === 2 && fb.shieldActive) {
          [
            { g: fb.genRed,  img: A13.shieldRed1x4,  col: '#ef4444', txt: '🔵 藍砲破盾' },
            { g: fb.genBlue, img: A13.shieldBlue1x4, col: '#38bdf8', txt: '🔴 紅砲破盾' }
          ].forEach(({ g, img, col, txt }) => {
            if (!g.alive) return;
            ctx.save();
            ctx.translate(g.x, g.y);
            if (typeof drawW13Sprite1x4 === 'function') drawW13Sprite1x4(img, Math.floor(nowSec * 10) % 4, 110, 110, g.flash > 0);
            const gPct = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'; ctx.fillRect(-36, -56, 72, 8);
            ctx.fillStyle = col; ctx.fillRect(-35, -55, 70 * gPct, 6);
            ctx.font = '900 12.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
            ctx.strokeText(txt, 0, -62); ctx.fillStyle = '#fef08a'; ctx.fillText(txt, 0, -62);
            ctx.restore();
          });
        }

        // Phase 4 45 秒自爆狂暴倒數大字
        if (fb.phase === 4) {
          ctx.save();
          ctx.font = '900 28px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
          const cntTxt = `🚨 母艦自爆倒數：${Math.max(0, fb.selfDestructTimer).toFixed(1)} 秒！全力轟爆！`;
          ctx.strokeText(cntTxt, VIEW_W * 0.5, 114);
          ctx.fillStyle = fb.selfDestructTimer <= 12 ? '#ef4444' : '#fde047';
          ctx.fillText(cntTxt, VIEW_W * 0.5, 114);
          ctx.restore();
        }
      }

      // 5.5 🌻 P4 向日葵救援編隊（3 位英雄支援戰機！）
      for (const ally of (s13.rescueSquad || [])) {
        ctx.save();
        ctx.translate(ally.x, ally.y);
        // 推進尾焰
        const fl = 22 + Math.sin(nowSec * 36) * 8;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(-26 - fl, 0); ctx.lineTo(-26, 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(-26 - fl * 0.6, 0); ctx.lineTo(-26, 4); ctx.closePath(); ctx.fill();
        // 金色護翼機身
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(-24, -22); ctx.lineTo(-14, 0); ctx.lineTo(-24, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
        // 英雄頭像徽章
        const av = (typeof spriteCache !== 'undefined' && spriteCache.avatars && ally.hero) ? spriteCache.avatars[ally.hero.key] : null;
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.clip();
        if (av) ctx.drawImage(av, -15, -15, 30, 30);
        else { ctx.fillStyle = '#facc15'; ctx.fillRect(-15, -15, 30, 30); }
        ctx.restore();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
        ctx.font = '900 11px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        const an = ally.hero ? ally.hero.name : '救援機';
        ctx.strokeText(`🌻${an}`, 0, -24); ctx.fillStyle = '#fde047'; ctx.fillText(`🌻${an}`, 0, -24);
        ctx.restore();
      }

      // 6. 玩家戰機、大招光束、子彈、敵彈、火花與爆炸
      for (const p of (players || [])) {
        if (!p || p.dead || p.koPlaying || p.hp <= 0) continue;
        if (typeof drawStage13Fighter === 'function') drawStage13Fighter(p, p.x, nowSec);
        if ((p.spaceBeamTimer || 0) > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
          ctx.fillRect(p.x + 72, p.y - 46, VIEW_W - p.x, 92);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 72, p.y - 14, VIEW_W - p.x, 28);
          ctx.restore();
        }
      }
      for (const b of (s13.playerBullets || [])) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1));
        const rad = b.r || 8;
        ctx.fillStyle = b.color || '#fde047';
        ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.8, rad * 0.78, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(rad * 0.25, 0, rad * 0.9, rad * 0.38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (const eb of (s13.enemyBullets || [])) {
        ctx.save();
        ctx.translate(eb.x, eb.y);
        const rad = eb.r || 10;
        ctx.fillStyle = eb.color || '#f43f5e';
        ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(0, 0, rad * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, rad * 0.45, 0, Math.PI * 2); ctx.fill();
        if (eb.unclearable) {
          ctx.rotate(nowSec * 5);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
          const dr = rad + 4;
          ctx.beginPath(); ctx.moveTo(0, -dr); ctx.lineTo(dr, 0); ctx.lineTo(0, dr); ctx.lineTo(-dr, 0); ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
      }
      for (const sp of (s13.sparks || [])) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, sp.life * 2.5));
        ctx.fillStyle = sp.col || '#f97316';
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (const ex of (s13.explosions || [])) {
        const ratio = Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ctx.save();
        ctx.globalAlpha = ratio * 0.45; ctx.fillStyle = ex.col || '#f97316';
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r * 0.72, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = ratio; ctx.strokeStyle = ex.col || '#f97316'; ctx.lineWidth = Math.max(2, 7 * ratio);
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (s13.bombFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.45, s13.bombFlash * 0.6)})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      }

      // 7. 🎬 過關後 4 幕震撼續集動畫渲染
      const vcs = s13.victoryCs;
      if (vcs && vcs.active) {
        const t = vcs.t;
        const w94S = window._w94Sheets || {};
        const hiSheet = (w94S.hi && typeof w94S.hi === 'object' && w94S.hi.frames) ? w94S.hi : null;
        const crySheet = (w94S.cry && typeof w94S.cry === 'object' && w94S.cry.frames) ? w94S.cry : null;

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
        ctx.fillRect(0, 0, VIEW_W, 64);
        ctx.fillRect(0, VIEW_H - 118, VIEW_W, 118);

        if (t >= 4.0 && t < 13.0) {
          const vOpen = t < 5.2 ? Math.min(1, (t - 4.0) / 1.2) : (t > 12.0 ? Math.max(0, (13.0 - t)) : 1.0);
          const vR = 138 * vOpen;
          ctx.save();
          ctx.translate(vcs.vortexX, vcs.vortexY);
          const vg = ctx.createRadialGradient(0, 0, vR * 0.1, 0, 0, vR * 1.25);
          vg.addColorStop(0, '#ffffff');
          vg.addColorStop(0.25, '#fde047');
          vg.addColorStop(0.58, 'rgba(168, 85, 247, 0.88)');
          vg.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = vg;
          ctx.beginPath(); ctx.arc(0, 0, vR * 1.25, 0, Math.PI * 2); ctx.fill();
          for (let arm = 0; arm < 5; arm++) {
            ctx.save();
            ctx.rotate(nowSec * 5.8 + (arm * Math.PI * 2) / 5);
            ctx.strokeStyle = arm % 2 === 0 ? '#fef08a' : '#e879f9';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(vR * 0.24, 0, vR * 0.44, 0, Math.PI * 1.1); ctx.stroke();
            ctx.restore();
          }
          ctx.font = '900 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('🌀 第 14 章時空裂縫', 0, -vR - 10);
          ctx.restore();
        }

        if (t < 12.5) {
          const suck = t >= 9.6 ? Math.min(1, (t - 9.6) / 2.6) : 0;
          const scA = Math.max(0.1, 1 - suck * 0.86);
          const alA = Math.max(0, 1 - Math.pow(suck, 1.4));

          ctx.save();
          ctx.globalAlpha = alA;

          if (t >= 4.4 && suck < 0.85) {
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(vcs.m1X + 24, vcs.ayuY - 25);
            ctx.quadraticCurveTo((vcs.m1X + vcs.ayuX) * 0.5, vcs.ayuY - 55 + Math.sin(nowSec * 18) * 10, vcs.ayuX - 24, vcs.ayuY - 25);
            ctx.moveTo(vcs.m2X - 24, vcs.ayuY - 25);
            ctx.quadraticCurveTo((vcs.m2X + vcs.ayuX) * 0.5, vcs.ayuY - 55 + Math.cos(nowSec * 18) * 10, vcs.ayuX + 24, vcs.ayuY - 25);
            ctx.stroke();
          }

          ctx.save();
          ctx.translate(vcs.ayuX, vcs.ayuY + 60);
          if (suck > 0) ctx.rotate(suck * 2.8);
          ctx.scale(scA, scA);
          const useCry = (t >= 4.8);
          const shAyu = useCry ? crySheet : hiSheet;
          if (shAyu && shAyu.frames.length) {
            const fr = shAyu.frames[Math.floor(nowSec * 7.5) % shAyu.frames.length] || shAyu.frames[0];
            const dH = 162;
            const dW = Math.max(66, dH * (fr.sw / Math.max(1, fr.sh)));
            ctx.drawImage(shAyu.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
          } else {
            ctx.font = '74px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(useCry ? '😭' : '🧙‍♂️', 0, -24);
          }
          if (t < 4.4) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(-84, -198 + Math.sin(nowSec * 6) * 5, 168, 32, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#451a03'; ctx.font = '900 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('📚 寒假作業大禮包', 0, -177 + Math.sin(nowSec * 6) * 5);
          }
          ctx.restore();

          if (t >= 4.0) {
            const drawCap134 = (bKey, bx, flipRight, lbl, col) => {
              const sh = (typeof getBossSheet === 'function') ? getBossSheet(bKey, 'run') : null;
              ctx.save();
              ctx.translate(bx, vcs.ayuY + 64);
              if (suck > 0) ctx.rotate((bKey === 'bigmonster1' ? -1 : 1) * suck * 2.2);
              ctx.scale(scA, scA);
              if (sh && sh.frames && sh.frames.length) {
                const fr = sh.frames[Math.floor(nowSec * 9) % sh.frames.length] || sh.frames[0];
                const dH = 168;
                const dW = Math.max(66, dH * (fr.sw / Math.max(1, fr.sh)));
                ctx.save();
                if (flipRight) ctx.scale(-1, 1);
                ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -dH, dW, dH);
                ctx.restore();
              }
              if (suck < 0.5) {
                ctx.font = '900 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
                ctx.strokeText(lbl, 0, -176); ctx.fillStyle = col; ctx.fillText(lbl, 0, -176);
              }
              ctx.restore();
            };
            drawCap134('bigmonster1', vcs.m1X, t >= 8.0, '👹 思進教頭', '#fb7185');
            drawCap134('bigmonster2', vcs.m2X, !(t >= 8.0), '😈 俊志主任', '#c084fc');
          }
          ctx.restore();
        }

        if (t >= 12.5) {
          const fade = Math.min(1, (t - 12.5) / 0.8);
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
          ctx.fillRect(0, 64, VIEW_W, VIEW_H - 182);
          ctx.textAlign = 'center';
          ctx.font = '900 38px "Microsoft JhengHei", sans-serif';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
          ctx.strokeText('🌌 第十三章【星際要塞篇】完全制霸！', VIEW_W * 0.5, VIEW_H * 0.36);
          ctx.fillStyle = '#fde047';
          ctx.fillText('🌌 第十三章【星際要塞篇】完全制霸！', VIEW_W * 0.5, VIEW_H * 0.36);

          ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText('🔥 為了拿到「📚 寒假作業」，向日葵英雄全速追進時空裂縫！', VIEW_W * 0.5, VIEW_H * 0.48);

          ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#f0abfc';
          ctx.fillText('➡️ 【第 14 章・全新異世界大冒險】未完待續…', VIEW_W * 0.5, VIEW_H * 0.60);
          ctx.restore();
        }

        let subSpeaker = '', subLine = '';
        if (t < 4.0) {
          subSpeaker = '🎉 小武老師（獲救歡呼）';
          subLine = '「太棒了！謝謝向日葵英雄救我出來！我馬上把【📚 寒假作業大禮包】發給大家——！」';
        } else if (t < 8.0) {
          subSpeaker = '👹 思進教頭 ＆ 😈 俊志主任（奇襲！）';
          subLine = '「休想發寒假作業！打開時空裂縫，把小武老師帶去第 14 章的新關卡！」';
        } else if (t < 12.5) {
          subSpeaker = '😭 小武老師（哭哭求救中）';
          subLine = '「救命啊！！為了大家的寒假作業，向日葵英雄一定要追來第 14 章救我出去啊——！！」';
        } else {
          subSpeaker = '🌻 向日葵英雄出動！';
          subLine = '「為了拿到寒假作業，絕不放棄！全速追擊雙魔王，繼續執行拯救小武老師的任務！」';
        }
        ctx.textAlign = 'center';
        ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText(subSpeaker, VIEW_W * 0.5, VIEW_H - 76);
        ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(subLine, VIEW_W * 0.5, VIEW_H - 38);
        ctx.restore();
        return;
      }

      // 8. 精簡自動收合底部實況對話條（有新台詞才滑出 4.2 秒，平時自動收合把視野還給戰場！）
      if (s13.liveComms && (s13.liveComms.showTimer || 0) > 0) {
        const lc = s13.liveComms;
        const isVip = (lc.channel === 'vip');
        const fadeA = Math.min(1, lc.showTimer * 1.8);
        const boxW = 620, boxH = 54;
        const boxX = VIEW_W * 0.5 - boxW * 0.5;
        const boxY = VIEW_H - 92;
        ctx.save();
        ctx.globalAlpha = fadeA * 0.92;
        ctx.fillStyle = isVip ? 'rgba(38, 12, 24, 0.88)' : 'rgba(12, 22, 46, 0.88)';
        ctx.strokeStyle = isVip ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(boxX, boxY, boxW, boxH, 12); ctx.fill(); ctx.stroke();

        const avX = boxX + 8, avY = boxY + 6, avW = 76, avH = 42;
        ctx.save();
        ctx.beginPath(); ctx.roundRect(avX, avY, avW, avH, 7); ctx.clip();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(avX, avY, avW, avH);
        if (isVip && A13.vipStand132 && A13.vipStand132.complete && A13.vipStand132.naturalWidth > 0) {
          ctx.drawImage(A13.vipStand132, avX, avY, avW, avH);
        } else if (!isVip && A13.xiaowuTied132 && (A13.xiaowuTied132.naturalWidth || A13.xiaowuTied132.width)) {
          const srcX = A13.xiaowuTied132._cleanedCanvas || A13.xiaowuTied132;
          const fw = (srcX.naturalWidth || srcX.width) / 4;
          const fh = srcX.naturalHeight || srcX.height;
          ctx.drawImage(srcX, (Math.floor(nowSec * 5) % 4) * fw, 0, fw, fh, avX + 10, avY - 2, 56, 46);
        }
        ctx.restore();

        const textX = avX + avW + 12;
        ctx.textAlign = 'left';
        ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isVip ? '#fef08a' : '#f8fafc';
        const rawLine = lc.text || '';
        const maxTxtW = boxW - avW - 28;
        let line1 = '', line2 = '';
        for (let ci = 0; ci < rawLine.length; ci++) {
          const ch = rawLine[ci];
          if (!line2 && ctx.measureText(line1 + ch).width <= maxTxtW) line1 += ch;
          else line2 += ch;
        }
        ctx.fillText(line1, textX, line2 ? boxY + 23 : boxY + 32);
        if (line2) ctx.fillText(line2, textX, boxY + 43);
        ctx.restore();
      }

      // 底部極簡半透明進度膠囊
      ctx.save();
      const progPct = s13.bossEngaged ? 100 : Math.min(100, Math.round((s13.scrollDist / Math.max(1, s13.bossTriggerDist)) * 100));
      const ovTag = (fb && fb.coreOverload) ? '🔥1.5×弱點' : '🎯打爆雙巨砲破甲';
      const barTxt = s13.bossEngaged
        ? `☠️ 13-4 終極星際母艦 P${fb ? fb.phase : 1}/4｜${ovTag}｜🌟 震盪彈:${s13.bombs}/${s13.maxBombs}`
        : `🚀 13-4 零作業終極艦橋 ${progPct}%｜🌟 震盪彈:${s13.bombs}/${s13.maxBombs}`;
      ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
      const bw = Math.max(410, ctx.measureText(barTxt).width + 26);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = (fb && fb.coreOverload) ? '#facc15' : '#ef4444';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - bw * 0.5, VIEW_H - 30, bw, 24, 999); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fecaca'; ctx.textAlign = 'center';
      ctx.fillText(barTxt, VIEW_W * 0.5, VIEW_H - 13);
      ctx.restore();
    }


    // =========================================================================
    // 🐉 第 53 關（14-1）：時空裂縫・雲海魔導島繪製引擎
    // =========================================================================
    function drawStage14_1Bg(nowSec) {
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const A13 = window._w13Assets || {};
      const s13 = (contraState && contraState.stage13) ? contraState.stage13 : null;
      const scrollX = s13 ? (s13.scrollDist * 0.22) : (nowSec * 36);
      const bgImg = (A13.bgStage14_1 && A13.bgStage14_1.complete && A13.bgStage14_1.naturalWidth > 0) ? A13.bgStage14_1 : null;

      if (bgImg) {
        const sc = Math.max(VIEW_H / bgImg.naturalHeight, VIEW_W / bgImg.naturalWidth);
        const dW = Math.ceil(bgImg.naturalWidth * sc);
        const dH = Math.ceil(bgImg.naturalHeight * sc);
        // 鏡像交替拼接，徹底消除雲海捲動時的垂直接縫線！
        const tileIdx = Math.floor(scrollX / dW);
        const off = scrollX % dW;
        for (let k = 0; k <= 1; k++) {
          const dx = k * dW - off;
          const mirror = ((tileIdx + k) % 2) !== 0;
          ctx.save();
          if (mirror) {
            ctx.translate(dx + dW, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(bgImg, 0, 0, dW + 1, dH);
          } else {
            ctx.drawImage(bgImg, dx, 0, dW + 1, dH);
          }
          ctx.restore();
        }
        // 微微壓暗中央 18%，讓金紅火球、青藍彈幕與光劍刀光對比更清晰！
        const shade = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        shade.addColorStop(0, 'rgba(15, 23, 42, 0.26)');
        shade.addColorStop(0.5, 'rgba(15, 23, 42, 0.14)');
        shade.addColorStop(1, 'rgba(15, 23, 42, 0.30)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#1e1b4b'); g.addColorStop(0.45, '#4c1d95'); g.addColorStop(1, '#f59e0b');
        ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // 魔導浮光粒子
      if (s13 && Array.isArray(s13.stars)) {
        ctx.save();
        for (const st of s13.stars) {
          ctx.fillStyle = 'rgba(254, 249, 195, 0.55)';
          ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawStage14_1World(nowSec) {
      if (currentStage !== 53 || !contraState || !contraState.stage13 || !contraState.stage13.active) return;
      if (typeof window.ensureW13AssetsLoaded === 'function') window.ensureW13AssetsLoaded();
      const s13 = contraState.stage13;
      const A13 = window._w13Assets || {};
      const db = s13.dragonBoss;
      const vcs = s13.victoryCs;
      const inBulletTime = (s13.bulletTimeTimer || 0) > 0;

      drawStage14_1Bg(nowSec);

      // 輔助：智慧繪製 1×4 或單幀圖（自動偵測寬高比）
      const drawSmartSprite = (img, fIdx, drawW, drawH, isFlash) => {
        const src = (img && img._cleanedCanvas) ? img._cleanedCanvas : img;
        if (!src) return false;
        const tw = src.naturalWidth || src.width || 0;
        const th = src.naturalHeight || src.height || 0;
        if (!tw || !th) return false;
        if (tw / th >= 2.2) {
          return drawW13Sprite1x4(img, fIdx, drawW, drawH, isFlash);
        }
        return (typeof window._drawW13SingleSprite === 'function')
          ? window._drawW13SingleSprite(img, drawW, drawH, isFlash)
          : false;
      };

      // 1. 浮空魔導符文石柱（優先使用 prop_14_1_pillar.png 去背精靈圖，上下自動翻轉！）
      for (const rp of (s13.runePillars || [])) {
        ctx.save();
        const cx = rp.x + rp.w * 0.5;
        const cy = rp.y + rp.h * 0.5;
        ctx.translate(cx, cy);
        if (rp.y > 0) ctx.scale(1, -1); // 下方石柱翻轉，讓浮空岩基座朝下、頂冠朝上
        const okP = drawSmartSprite(A13.prop14_1Pillar, 0, rp.w * 1.65, rp.h + 18, false);
        if (!okP) {
          ctx.translate(-cx, -cy);
          const pg = ctx.createLinearGradient(rp.x, rp.y, rp.x + rp.w, rp.y);
          pg.addColorStop(0, '#334155'); pg.addColorStop(0.5, '#64748b'); pg.addColorStop(1, '#1e293b');
          ctx.fillStyle = pg;
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(rp.x, rp.y, rp.w, rp.h, 8); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)'; ctx.lineWidth = 2;
          for (let ry = rp.y + 24; ry < rp.y + rp.h - 20; ry += 34) {
            ctx.beginPath();
            ctx.moveTo(rp.x + 18, ry); ctx.lineTo(rp.x + rp.w * 0.5, ry - 9); ctx.lineTo(rp.x + rp.w - 18, ry);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2. 魔導水晶符文砲塔（優先使用 mob_14_1_turret.png 去背精靈圖＋脈動懸浮光環！）
      for (const pt of (s13.prismTurrets || [])) {
        ctx.save();
        const bobY = Math.sin(nowSec * 5 + pt.x * 0.02) * 5;
        ctx.translate(pt.x, pt.y + bobY);
        const pulse = 1 + Math.sin(nowSec * 7 + pt.x * 0.01) * 0.04;
        ctx.scale(pulse, pulse);
        const okT = drawSmartSprite(A13.mob14_1Turret, 0, 96, 96, pt.flash > 0);
        if (!okT) {
          ctx.rotate(pt.rot || 0);
          ctx.fillStyle = pt.flash > 0 ? '#ffffff' : '#581c87';
          ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const rx = Math.cos(a) * pt.r, ry = Math.sin(a) * pt.r;
            if (k === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 3. 舉盾符文石像鬼（優先使用 mob_14_1_gargoyle.png 去背精靈圖＋前方能量盾提示！）
      for (const g of (s13.gargoyles || [])) {
        ctx.save();
        const bobY = Math.sin(nowSec * 4.5 + g.x * 0.02) * 6;
        ctx.translate(g.x, g.y + bobY);
        const okG = drawSmartSprite(A13.mob14_1Gargoyle, 0, 124, 124, g.flash > 0);
        if (!okG) {
          ctx.fillStyle = g.flash > 0 ? '#ffffff' : '#475569';
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, g.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        if (g.shielded) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.82)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(-14, 0, g.r + 12, Math.PI * 0.65, Math.PI * 1.35); ctx.stroke();
          ctx.font = '900 12px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
          ctx.strokeText('🛡️彈反破盾', 0, -g.r - 22); ctx.fillText('🛡️彈反破盾', 0, -g.r - 22);
        }
        ctx.restore();
      }

      // 4. 小型魔導飛龍（1×4 動畫去背精靈圖！）
      for (const w of (s13.wyverns || [])) {
        ctx.save();
        ctx.translate(w.x, w.y);
        const fIdx = Math.floor(w.animT || 0) % 4;
        const ok = drawSmartSprite(A13.mob14_1Wyvern1x4, fIdx, 118, 92, w.flash > 0);
        if (!ok) {
          ctx.fillStyle = w.flash > 0 ? '#ffffff' : '#0f766e';
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      // 5. ❓ 異界魔導答題箱與武器補給
      for (const pk of (s13.pickups || [])) {
        ctx.save();
        ctx.translate(pk.x, pk.y + Math.sin(pk.bob || 0) * 6);
        if (pk.kind === 'QUIZ') {
          const okQ = A13.quizBox1x4 && drawW13Sprite1x4(A13.quizBox1x4, Math.floor(nowSec * 6) % 4, 62, 62, false);
          if (!okQ) {
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(-24, -24, 48, 48, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#0f172a'; ctx.font = '900 24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('?', 0, 2);
          }
          ctx.font = '900 12px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
          ctx.strokeText('⚔️答題進化光劍', 0, -38); ctx.fillStyle = '#fde047'; ctx.fillText('⚔️答題進化光劍', 0, -38);
        } else {
          ctx.fillStyle = pk.kind === 'RED' ? '#ef4444' : '#38bdf8';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(pk.kind === 'RED' ? 'R' : 'B', 0, 1);
        }
        ctx.restore();
      }

      // 6. 🐲 14-1 關底大魔王：時空裂縫守門龍・魔導機械巨龍（1×4 動畫去背精靈圖＋3層龍鱗護盾！）
      if (s13.bossEngaged && db && (!db.dead || (vcs && vcs.active))) {
        const drawY = (vcs && vcs.active) ? vcs.dragonY : db.y;
        ctx.save();
        ctx.translate(db.x, drawY);
        if (db.stunTimer > 0) ctx.rotate(Math.sin(nowSec * 18) * 0.08);
        const fIdx = db.fireballCharge > 0 ? 2 : (db.fireballBurstLeft > 0 ? 3 : (Math.floor(db.animT || 0) % 2));
        const okD = drawSmartSprite(A13.boss14_1Dragon1x4, fIdx, 330, 300, db.flash > 0);
        if (!okD) {
          ctx.fillStyle = db.flash > 0 ? '#ffffff' : '#b45309';
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(0, 0, 130, 95, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // 🛡️ 龍鱗魔導護盾光環（顯示剩餘 1～3 層）
        if (!db.dead && db.shieldLayers > 0 && db.stunTimer <= 0) {
          for (let L = 0; L < db.shieldLayers; L++) {
            ctx.strokeStyle = L === 0 ? 'rgba(56, 189, 248, 0.85)' : (L === 1 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(250, 204, 21, 0.65)');
            ctx.lineWidth = 3.2;
            ctx.setLineDash([16, 10]);
            ctx.lineDashOffset = (L % 2 === 0 ? -1 : 1) * nowSec * 65;
            ctx.beginPath(); ctx.ellipse(-10, 0, 146 + L * 12, 122 + L * 10, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.font = '900 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          const shTxt = `🛡️ 龍鱗護盾 ${db.shieldLayers}/${db.maxShieldLayers}（⚔️彈反火球破盾！）`;
          ctx.strokeText(shTxt, -10, -148); ctx.fillStyle = '#fde047'; ctx.fillText(shTxt, -10, -148);
        }

        // 🔥 張口蓄力可彈反火球預告圈
        if (!db.dead && db.fireballCharge > 0) {
          const pR = 14 + (1 - db.fireballCharge / 0.85) * 26;
          ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(-118, -18, pR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }

        // 💫 8 秒破防暈眩標示
        if (!db.dead && db.stunTimer > 0) {
          ctx.font = '900 16px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
          const stTxt = `💫 破防暈眩 ${db.stunTimer.toFixed(1)}s（1.8×弱點狂轟！）`;
          ctx.strokeText(stTxt, -10, -144); ctx.fillStyle = '#4ade80'; ctx.fillText(stTxt, -10, -144);
        }
        ctx.restore();

        // ⚡ 龍息橫掃雷射預警／發射
        if (!db.dead && (db.breathWarn > 0 || db.breathFire > 0)) {
          ctx.save();
          if (db.breathWarn > 0) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.lineWidth = 3;
            ctx.setLineDash([12, 8]);
            ctx.beginPath(); ctx.moveTo(0, db.breathY); ctx.lineTo(db.x - 100, db.breathY); ctx.stroke();
            ctx.setLineDash([]);
          } else {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
            ctx.fillRect(0, db.breathY - 36, db.x - 100, 72);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(0, db.breathY - 12, db.x - 100, 24);
          }
          ctx.restore();
        }
      }

      // 🎬 過關彩蛋：雙魔撐傘逃往 14-2 蒸汽時計塔 ＋ 小武老師半空喊寒假作業掉了（含暫停定格畫面！）
      if (vcs && vcs.active) {
        const ct = vcs.t || 0;
        const sway = Math.sin(nowSec * 3.2) * 8;
        const cx = vcs.chuteX || (VIEW_W * 0.72);
        const cy = vcs.chuteY || (VIEW_H * 0.34);

        // 遠景右側：⚙️ 14-2 蒸汽時計塔剪影地標
        ctx.save();
        const tx = VIEW_W - 110, ty = VIEW_H * 0.44;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(tx - 36, ty - 95, 72, 195, 8); ctx.fill(); ctx.stroke();
        // 尖塔頂
        ctx.beginPath(); ctx.moveTo(tx - 44, ty - 95); ctx.lineTo(tx, ty - 148); ctx.lineTo(tx + 44, ty - 95); ctx.closePath(); ctx.fill(); ctx.stroke();
        // 發光大時鐘
        ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(tx, ty - 42, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx, ty - 42); ctx.lineTo(tx, ty - 58); ctx.moveTo(tx, ty - 42); ctx.lineTo(tx + 14, ty - 38); ctx.stroke();
        ctx.font = '900 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
        ctx.strokeText('⚙️ 14-2 蒸汽時計塔', tx, ty - 156); ctx.fillStyle = '#fde047'; ctx.fillText('⚙️ 14-2 蒸汽時計塔', tx, ty - 156);
        ctx.restore();

        // 輔助繪製「撐傘的雙魔王」
        const drawChuteBoss = (bKey, ox, oy, chuteCol, lbl, lblCol) => {
          ctx.save();
          ctx.translate(cx + ox + sway * (ox < 0 ? 1 : -0.8), cy + oy);
          // 降落傘
          ctx.fillStyle = chuteCol; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, -64, 38, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-32, -64); ctx.lineTo(-8, -12);
          ctx.moveTo(0, -64); ctx.lineTo(0, -14);
          ctx.moveTo(32, -64); ctx.lineTo(8, -12);
          ctx.stroke();
          // 魔王精靈圖
          const sh = (typeof getBossSheet === 'function') ? getBossSheet(bKey, 'run') : null;
          if (sh && sh.frames && sh.frames.length) {
            const fr = sh.frames[Math.floor(nowSec * 7) % sh.frames.length] || sh.frames[0];
            const dH = 88;
            const dW = Math.max(46, dH * (fr.sw / Math.max(1, fr.sh)));
            ctx.drawImage(sh.img, fr.sx, fr.sy, fr.sw, fr.sh, -dW * 0.5, -18, dW, dH);
          } else {
            ctx.font = '44px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(bKey === 'bigmonster1' ? '👹' : '😈', 0, 28);
          }
          ctx.font = '900 12.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
          ctx.strokeText(lbl, 0, -108); ctx.fillStyle = lblCol; ctx.fillText(lbl, 0, -108);
          ctx.restore();
        };
        drawChuteBoss('bigmonster1', -72, -16, '#ef4444', '👹 思進教頭', '#fb7185');
        drawChuteBoss('bigmonster2', 42, -32, '#9333ea', '😈 俊志主任', '#c084fc');

        // 被吊在雙魔下方喊救命的小武老師 ＋ 掉落的 📚 寒假作業！
        ctx.save();
        const xwX = cx - 14 + sway * 0.6;
        const xwY = cy + 92;
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx - 72 + sway, cy + 44); ctx.lineTo(xwX, xwY - 24); ctx.moveTo(cx + 42 - sway * 0.8, cy + 28); ctx.lineTo(xwX, xwY - 24); ctx.stroke();
        if (A13.xiaowuTied132 && (A13.xiaowuTied132.naturalWidth || A13.xiaowuTied132.width)) {
          const srcX = A13.xiaowuTied132._cleanedCanvas || A13.xiaowuTied132;
          const fw = (srcX.naturalWidth || srcX.width) / 4;
          const fh = srcX.naturalHeight || srcX.height;
          ctx.drawImage(srcX, (Math.floor(nowSec * 6) % 4) * fw, 0, fw, fh, xwX - 44, xwY - 36, 88, 76);
        } else {
          ctx.font = '48px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('😭', xwX, xwY + 12);
        }
        // 掉落中的「📚 寒假作業」發光課本
        const bookY = xwY + 42 + Math.min(95, ct * 22) + Math.sin(nowSec * 5) * 6;
        ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(xwX + 36, bookY - 14, 118, 28, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#451a03'; ctx.font = '900 12.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('📚 寒假作業掉了!', xwX + 95, bookY + 4);
        ctx.restore();
      }

      // 7. 玩家戰機、擦彈電弧、大招光束、⚔️ 半月光劍刀光
      for (const p of (players || [])) {
        if (!p || p.dead || p.koPlaying || p.hp <= 0) continue;
        if (typeof drawStage13Fighter === 'function') drawStage13Fighter(p, p.x, nowSec);
        // 擦彈瞬間青藍電弧光圈
        if ((p.grazeFxTimer || 0) > 0) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3.5;
          ctx.globalAlpha = Math.min(1, p.grazeFxTimer * 4);
          ctx.beginPath(); ctx.arc(p.x, p.y, 58, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        if ((p.spaceBeamTimer || 0) > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
          ctx.fillRect(p.x + 72, p.y - 46, VIEW_W - p.x, 92);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x + 72, p.y - 14, VIEW_W - p.x, 28);
          ctx.restore();
        }
      }

      // ⚔️ 半月光劍斬擊特效
      for (const sl of (s13.swordSlashes || [])) {
        const prog = 1 - Math.max(0, sl.life / Math.max(0.05, sl.maxLife));
        ctx.save();
        ctx.translate(sl.x, sl.y);
        ctx.globalAlpha = Math.max(0, 1 - prog * 0.85);
        ctx.strokeStyle = sl.col || '#38bdf8';
        ctx.lineWidth = 18 - prog * 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, sl.r * (0.75 + prog * 0.28), -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7 - prog * 4;
        ctx.beginPath();
        ctx.arc(0, 0, sl.r * (0.78 + prog * 0.25), -Math.PI * 0.4, Math.PI * 0.4);
        ctx.stroke();
        ctx.restore();
      }

      // 8. 玩家子彈 & 彈反回轟火球
      for (const b of (s13.playerBullets || [])) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.bKind === 'parriedFireball') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
          ctx.beginPath(); ctx.arc(0, 0, (b.r || 26) * 1.45, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, b.r || 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
          ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1));
          const rad = b.r || 8;
          ctx.fillStyle = b.color || '#fde047';
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.8, rad * 0.78, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(rad * 0.25, 0, rad * 0.9, rad * 0.38, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 9. 敵彈（🔥 可彈反巨型火球帶有閃亮目標圈＋「⚔️彈反」提示！）
      for (const eb of (s13.enemyBullets || [])) {
        ctx.save();
        ctx.translate(eb.x, eb.y);
        const rad = eb.r || 10;
        if (eb.parryable) {
          const pulse = 1 + Math.sin(nowSec * 16) * 0.12;
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
          ctx.setLineDash([7, 5]);
          ctx.beginPath(); ctx.arc(0, 0, rad * 1.38 * pulse, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
          ctx.beginPath(); ctx.arc(0, 0, rad * 1.25, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(0, 0, rad * 0.52, 0, Math.PI * 2); ctx.fill();
          ctx.font = '900 11px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
          ctx.strokeText('⚔️彈反', 0, -rad - 8); ctx.fillStyle = '#fde047'; ctx.fillText('⚔️彈反', 0, -rad - 8);
        } else {
          ctx.fillStyle = eb.color || '#38bdf8';
          ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(0, 0, rad * 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, rad * 0.45, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 10. 爆炸與火花
      for (const ex of (s13.explosions || [])) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ex.life / Math.max(0.05, ex.maxLife));
        ctx.fillStyle = ex.col || '#fde047';
        ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (const sp of (s13.sparks || [])) {
        ctx.save();
        ctx.fillStyle = sp.col || '#38bdf8';
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // ⏳ 子彈時間全螢幕星芒冷藍濾鏡框
      if (inBulletTime) {
        ctx.save();
        const vg = ctx.createRadialGradient(VIEW_W * 0.5, VIEW_H * 0.5, VIEW_H * 0.28, VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.62);
        vg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        vg.addColorStop(1, 'rgba(14, 165, 233, 0.32)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, VIEW_W - 6, VIEW_H - 6);
        ctx.font = '900 16px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
        const btLabel = `⏳ 子彈時間發動中 ${s13.bulletTimeTimer.toFixed(1)}s（敵彈減速75%・火力1.4×）`;
        ctx.strokeText(btLabel, VIEW_W * 0.5, 86); ctx.fillStyle = '#7dd3fc'; ctx.fillText(btLabel, VIEW_W * 0.5, 86);
        ctx.restore();
      }

      // 11. 🎬 過關彩蛋電影字幕框 ＋ 暫停等待確認按鈕（不自動跳掉，讓全班慢慢看完彩蛋！）
      if (vcs && vcs.active) {
        ctx.save();
        // 上下電影黑邊（營造過場彩蛋質感）
        ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
        ctx.fillRect(0, 0, VIEW_W, 56);
        ctx.fillRect(0, VIEW_H - 122, VIEW_W, 122);

        ctx.textAlign = 'center';
        ctx.font = '900 19px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText('🎬 14-1 過關彩蛋：魔導機械龍墜落・雙魔緊急跳傘逃往【⚙️ 14-2 蒸汽時計塔】！', VIEW_W * 0.5, 35);

        const ct = vcs.t || 0;
        const speaker = ct < 2.6 ? '👹 思進教頭 ＆ 😈 俊志主任（緊急跳傘逃亡！）' : '😭 小武老師（半空大喊求救！）';
        const line = ct < 2.6
          ? '「糟了！魔導機械龍被砍爆啦！快跳傘逃往遠方的【⚙️ 14-2 蒸汽時計塔】！」'
          : '「我的【📚 寒假作業】掉了一本在 14-2 蒸汽時計塔啦！向日葵英雄快追上去啊——！」';
        ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = ct < 2.6 ? '#fb7185' : '#7dd3fc';
        ctx.fillText(speaker, VIEW_W * 0.5, VIEW_H - 92);
        ctx.font = '900 19.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, VIEW_W * 0.5, VIEW_H - 60);

        if (vcs.waitingConfirm) {
          const blink = 0.72 + 0.28 * Math.sin(nowSec * 6.5);
          ctx.globalAlpha = blink;
          const btnW = 460, btnH = 34;
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(VIEW_W * 0.5 - btnW * 0.5, VIEW_H - 42, btnW, btnH, 999); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 15.5px "Microsoft JhengHei", sans-serif';
          ctx.fillText('⏸️ 畫面已暫停欣賞彩蛋｜點擊畫面任意處（或按空白鍵）進入過關結算 ➡️', VIEW_W * 0.5, VIEW_H - 20);
        } else {
          ctx.font = '700 13px "Microsoft JhengHei", sans-serif';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('⏳ 彩蛋演出中… 播畢後將自動暫停畫面', VIEW_W * 0.5, VIEW_H - 20);
        }
        ctx.restore();
        return;
      }

      // 11b. 精簡即時通訊框（完整比照第 13 章：左側同步顯示 VIP 雙魔圖片 ／ 小武老師 1×4 求救動畫圖！）
      const lc = s13.liveComms;
      if (lc && (lc.showTimer || 0) > 0 && lc.text) {
        ctx.save();
        const isVip = (lc.channel === 'vip');
        const fadeA = Math.min(1, lc.showTimer * 1.8);
        const boxW = Math.min(640, VIEW_W - 180);
        const boxH = 58;
        const boxX = VIEW_W * 0.5 - boxW * 0.5;
        const boxY = VIEW_H - 96;
        ctx.globalAlpha = fadeA * 0.94;
        ctx.fillStyle = isVip ? 'rgba(38, 12, 24, 0.90)' : 'rgba(12, 22, 46, 0.90)';
        ctx.strokeStyle = isVip ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(boxX, boxY, boxW, boxH, 12); ctx.fill(); ctx.stroke();

        // 左側角色實況頭像框（思進教頭＆俊志主任 VIP 觀戰席圖 ／ 小武老師綁繩 1×4 動態圖）
        const avX = boxX + 8, avY = boxY + 6, avW = 80, avH = 46;
        ctx.save();
        ctx.beginPath(); ctx.roundRect(avX, avY, avW, avH, 8); ctx.clip();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(avX, avY, avW, avH);
        if (isVip && A13.vipStand132 && A13.vipStand132.complete && A13.vipStand132.naturalWidth > 0) {
          ctx.drawImage(A13.vipStand132, avX, avY, avW, avH);
        } else if (!isVip && A13.xiaowuTied132 && (A13.xiaowuTied132.naturalWidth || A13.xiaowuTied132.width)) {
          const srcX = A13.xiaowuTied132._cleanedCanvas || A13.xiaowuTied132;
          const fw = (srcX.naturalWidth || srcX.width) / 4;
          const fh = srcX.naturalHeight || srcX.height;
          ctx.drawImage(srcX, (Math.floor(nowSec * 5) % 4) * fw, 0, fw, fh, avX + 10, avY - 2, 60, 50);
        } else {
          ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(isVip ? '😈' : '😭', avX + avW * 0.5, avY + avH * 0.5 + 1);
        }
        ctx.restore();
        ctx.strokeStyle = isVip ? 'rgba(251, 113, 133, 0.7)' : 'rgba(125, 211, 252, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(avX, avY, avW, avH, 8); ctx.stroke();

        const textX = avX + avW + 12;
        ctx.textAlign = 'left';
        ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = isVip ? '#fef08a' : '#f8fafc';
        const rawLine = lc.text || '';
        const maxTxtW = boxW - avW - 28;
        let line1 = '', line2 = '';
        for (let ci = 0; ci < rawLine.length; ci++) {
          const ch = rawLine[ci];
          if (!line2 && ctx.measureText(line1 + ch).width <= maxTxtW) line1 += ch;
          else line2 += ch;
        }
        ctx.fillText(line1, textX, line2 ? boxY + 24 : boxY + 34);
        if (line2) ctx.fillText(line2, textX, boxY + 45);
        ctx.restore();
      }

      // 12. 底部 14-1 專屬極簡狀態膠囊（進度/護盾 ＋ ⏳子彈時間量表條 ＋ ⚔️光劍等級）
      ctx.save();
      const progPct = s13.bossEngaged ? 100 : Math.min(100, Math.round((s13.scrollDist / Math.max(1, s13.bossTriggerDist)) * 100));
      const p0 = Array.isArray(players) ? players[0] : null;
      const swLv = (p0 && p0.swordLv) || 1;
      const btPct = inBulletTime
        ? Math.round((s13.bulletTimeTimer / Math.max(0.1, s13.bulletTimeMax || 4.5)) * 100)
        : Math.round(s13.bulletTimeGauge || 0);
      const barTxt = s13.bossEngaged
        ? `🐲 14-1 魔導機械巨龍 P${db ? db.phase : 1}/3｜🛡️護盾:${db ? db.shieldLayers : 0}｜⚔️光劍Lv.${swLv}｜⏳時空:${btPct}%`
        : `🐉 14-1 雲海魔導島 ${progPct}%｜⚔️光劍Lv.${swLv}｜⏳擦彈時空:${btPct}%`;
      ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
      const bw = Math.max(460, ctx.measureText(barTxt).width + 30);
      const bx = VIEW_W * 0.5 - bw * 0.5;
      const by = VIEW_H - 32;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = inBulletTime ? '#38bdf8' : '#fde047';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 26, 999); ctx.fill(); ctx.stroke();
      // 內嵌時空量表進度底光
      ctx.fillStyle = inBulletTime ? 'rgba(56, 189, 248, 0.35)' : 'rgba(250, 204, 21, 0.20)';
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, Math.max(0, (bw - 4) * (btPct / 100)), 22, 999); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
      ctx.fillText(barTxt, VIEW_W * 0.5, by + 17);
      ctx.restore();
    }
