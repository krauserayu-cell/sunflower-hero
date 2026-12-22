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
        ctx.strokeStyle = '#2a0a06';
        ctx.lineWidth = 4;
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
        if (mp.classic13) {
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
        if (e.dead || e.inWarpPipe) continue;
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

    function drawPlayer(nowSec) {
      for (const p of players) {
        if (!p) continue;
        const sx = p.x - camX;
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

        ctx.restore();
      }
    }

    // 繪製投射物、大魔王攻擊、結界光牆、衝擊波、粒子與飄浮文字
    function drawProjectilesAndFx(nowSec) {
      // 1. 大魔王競技場右側能量結界（打敗魔鬼教頭前禁止通行）
      if (bossArenaLocked && !isCastleStage()) {
        const bx = BOSS_ARENA_MAX_X + 26 - camX;
        if (bx > -60 && bx < VIEW_W + 60) {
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
        if (ba.kind === 'goldFish') {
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
      } else if (w2CloudRoom.active) {
        drawW2CloudRoom(nowSec);
        drawOverlays(nowSec);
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
