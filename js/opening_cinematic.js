/* ================================================================
   向日葵英雄・14 位英雄全體集結華麗開場動畫 v2（js/opening_cinematic.js）
   ✨ 陽光青春升級版：
   - 第 1 幕：暖金晨曦光暈＋「當校園需要我們的時候——十四道星光，正式集結！」
   - 第 2 幕：14 位英雄 1×4 跑步精靈圖熱血衝刺＋圓形大頭照動漫 OP 逐一點名
   - 第 3～4 幕：全 14 位英雄高畫質全身立繪（img/hero1_full.png ~ hero14_full.png）霸氣 V 字陣型集結！
   - 專屬 17 秒開場配樂：mp3/opening.mp3（播放時自動暫停大廳音樂，結束／跳過後無縫銜接）
   ================================================================ */
(function () {
  const OPENING_SESSION_KEY = 'tsps_sunflower_opening_seen_v2';
  const OP_W = 1280;
  const OP_H = 720;
  const OP_TOTAL_SEC = 17.2;

  let opRafId = 0;
  let opRunning = false;
  let opStartTs = 0;
  let opLastTs = 0;
  let opParticles = [];
  let opPetals = [];
  let opAct3FlashDone = false;
  let opAct4SlamDone = false;
  let opBgFallbackImg = null;
  let opAvatarFallbackMap = {};
  let opFullBodyFallbackMap = {};
  let opAudio = null;
  let opAudioStarted = false;

  function ensureOpeningAudio() {
    if (opAudio) return opAudio;
    try {
      opAudio = new Audio('mp3/opening.mp3');
      opAudio.preload = 'auto';
      opAudio.loop = false;
      opAudio.volume = 0.85;
      opAudio.addEventListener('error', () => {
        // 若相對路徑找不到，嘗試根路徑備援
        if (opAudio && !opAudio._triedRoot) {
          opAudio._triedRoot = true;
          opAudio.src = '/mp3/opening.mp3';
          opAudio.load();
        }
      });
    } catch (e) {
      opAudio = null;
    }
    return opAudio;
  }

  function startOpeningBgm(syncSec = 0) {
    const au = ensureOpeningAudio();
    if (!au) return;
    // 暫停主選單音樂避免重疊
    try {
      if (typeof menuAudio !== 'undefined' && menuAudio && !menuAudio.paused) {
        menuAudio.pause();
      }
    } catch (e) {}

    try {
      if (typeof isMuted !== 'undefined' && isMuted) return;
      if (syncSec > 0.2 && au.readyState >= 1 && isFinite(au.duration) && syncSec < au.duration) {
        au.currentTime = syncSec;
      } else if (!opAudioStarted) {
        au.currentTime = 0;
      }
      au.volume = 0.85;
      const pr = au.play();
      if (pr && typeof pr.then === 'function') {
        pr.then(() => {
          opAudioStarted = true;
          const tip = document.querySelector('.op-sound-tip');
          if (tip) tip.textContent = '🎵 播放中：向日葵英雄開場主題曲';
        }).catch(() => {
          // 瀏覽器阻擋自動播放時，等待玩家點擊畫面立刻同步續播
        });
      }
    } catch (e) {}
  }

  function stopOpeningBgm() {
    opAudioStarted = false;
    if (opAudio) {
      try {
        opAudio.pause();
        opAudio.currentTime = 0;
      } catch (e) {}
    }
  }

  function getOpeningBgImage() {
    if (typeof spriteCache !== 'undefined' && spriteCache && spriteCache.bg && spriteCache.bg.complete && spriteCache.bg.naturalWidth > 0) {
      return spriteCache.bg;
    }
    if (!opBgFallbackImg) {
      opBgFallbackImg = new Image();
      opBgFallbackImg.src = 'img/bg1.jpg';
    }
    return (opBgFallbackImg.complete && opBgFallbackImg.naturalWidth > 0) ? opBgFallbackImg : null;
  }

  function getHeroAvatarImg(hero) {
    if (!hero) return null;
    if (typeof spriteCache !== 'undefined' && spriteCache && spriteCache.avatars && spriteCache.avatars[hero.key]) {
      const av = spriteCache.avatars[hero.key];
      if (av.complete && av.naturalWidth > 0) return av;
    }
    if (!opAvatarFallbackMap[hero.key]) {
      const im = new Image();
      im.src = hero.avatar || `img/${hero.key}.png`;
      opAvatarFallbackMap[hero.key] = im;
    }
    const fb = opAvatarFallbackMap[hero.key];
    return (fb && fb.complete && fb.naturalWidth > 0) ? fb : null;
  }

  function getHeroFullBodyImg(hero) {
    if (!hero) return null;
    if (typeof spriteCache !== 'undefined' && spriteCache && spriteCache.fullBody && spriteCache.fullBody[hero.key]) {
      const fb = spriteCache.fullBody[hero.key];
      if (fb.complete && fb.naturalWidth > 0) return fb;
    }
    if (!opFullBodyFallbackMap[hero.key]) {
      const im = new Image();
      im.src = hero.fullBody || `img/${hero.key}_full.png`;
      im.addEventListener('error', () => {
        if (!im._triedAvatar) {
          im._triedAvatar = true;
          im.src = hero.avatar || `img/${hero.key}.png`;
        }
      });
      opFullBodyFallbackMap[hero.key] = im;
    }
    const img = opFullBodyFallbackMap[hero.key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return getHeroAvatarImg(hero);
  }

  function getHeroSheet(heroKey, action) {
    if (typeof spriteCache === 'undefined' || !spriteCache) return null;
    const bag = spriteCache[action];
    const sh = bag && bag[heroKey];
    if (sh && sh.img && sh.frames && sh.frames.length > 0 && sh.img.complete && sh.img.naturalWidth > 0) {
      return sh;
    }
    return null;
  }

  function drawSheetFrame(ctx, sheet, frameIdx, cx, footY, targetH, flipX = false) {
    if (!sheet || !sheet.frames || !sheet.frames.length) return false;
    const fr = sheet.frames[frameIdx % sheet.frames.length] || sheet.frames[0];
    const drawH = targetH;
    const drawW = Math.max(12, drawH * (fr.sw / Math.max(1, fr.sh)));
    ctx.save();
    ctx.translate(cx, footY);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(sheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();
    return true;
  }

  function drawFullBodyHero(ctx, hero, cx, footY, targetH, scalePop = 1, flipX = false) {
    const img = getHeroFullBodyImg(hero);
    if (!img) return false;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const drawH = targetH * scalePop;
    const drawW = Math.max(24, drawH * aspect);

    ctx.save();
    ctx.translate(cx, footY);
    // 腳底柔和立體落地陰影＋暖金光環
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, -4, drawW * 0.34, Math.max(7, drawH * 0.042), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = (hero.color || '#facc15') + '52';
    ctx.beginPath();
    ctx.ellipse(0, -4, drawW * 0.42, Math.max(9, drawH * 0.052), 0, 0, Math.PI * 2);
    ctx.fill();

    if (flipX) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();
    return true;
  }

  function spawnOpParticles(x, y, color, count = 16, speed = 260) {
    const isMob = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER);
    const n = isMob ? Math.max(5, Math.round(count * 0.55)) : count;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      opParticles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        r: 2.5 + Math.random() * 4.5,
        color,
        life: 0.6 + Math.random() * 0.7,
        maxLife: 1.3
      });
    }
    if (opParticles.length > 200) opParticles.splice(0, opParticles.length - 200);
  }

  function initSunPetals() {
    opPetals = [];
    for (let i = 0; i < 22; i++) {
      opPetals.push({
        x: Math.random() * OP_W,
        y: Math.random() * OP_H,
        vx: 26 + Math.random() * 48,
        vy: -14 - Math.random() * 24,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.2,
        size: 6 + Math.random() * 7,
        color: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#fb923c' : '#fef08a')
      });
    }
  }

  function drawOutlinedText(ctx, text, x, y, fill, stroke, lineW, font, align = 'center') {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawOpeningFrame(ctx, elapsed, dt) {
    const heroes = (typeof HEROES !== 'undefined' && Array.isArray(HEROES) && HEROES.length) ? HEROES : [];
    const totalHeroes = heroes.length || 14;
    const bgImg = getOpeningBgImage();

    // 更新粒子與向日葵青春花瓣
    for (let i = opParticles.length - 1; i >= 0; i--) {
      const p = opParticles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life <= 0) opParticles.splice(i, 1);
    }
    for (const pt of opPetals) {
      pt.x = (pt.x + pt.vx * dt) % (OP_W + 40);
      pt.y = ((pt.y + pt.vy * dt) % (OP_H + 40) + (OP_H + 40)) % (OP_H + 40);
      pt.rot += pt.vrot * dt;
    }

    // 螢幕震動（第 4 幕主標題震撼降臨瞬間）
    let shakeX = 0, shakeY = 0;
    if (elapsed >= 13.6 && elapsed < 14.05) {
      const pwr = (1 - (elapsed - 13.6) / 0.45) * 13;
      shakeX = (Math.random() - 0.5) * pwr * 2;
      shakeY = (Math.random() - 0.5) * pwr * 2;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // ================= 背景層：img/bg1.jpg 陽光青春電影鏡頭 =================
    if (bgImg) {
      if (elapsed < 2.6) {
        const z = 1.0 + (elapsed / 2.6) * 0.08;
        const dw = OP_W * z;
        const dh = OP_H * z;
        ctx.drawImage(bgImg, (OP_W - dw) * 0.5, (OP_H - dh) * 0.5, dw, dh);
      } else if (elapsed < 10.3) {
        const scrollX = -(((elapsed - 2.6) * 460) % OP_W);
        ctx.drawImage(bgImg, scrollX, 0, OP_W, OP_H);
        ctx.drawImage(bgImg, scrollX + OP_W, 0, OP_W, OP_H);
      } else {
        const z = 1.025 + Math.sin(elapsed * 1.4) * 0.012;
        const dw = OP_W * z;
        const dh = OP_H * z;
        ctx.drawImage(bgImg, (OP_W - dw) * 0.5, (OP_H - dh) * 0.5, dw, dh);
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, OP_H);
      g.addColorStop(0, '#0284c7');
      g.addColorStop(0.55, '#38bdf8');
      g.addColorStop(1, '#16a34a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, OP_W, OP_H);
    }

    // 陽光晨曦濾鏡（明亮暖金逆光＋底部微壓深凸顯英雄與字幕，不再陰暗！）
    const sunFlare = ctx.createRadialGradient(OP_W * 0.5, 86, 20, OP_W * 0.5, 110, OP_W * 0.65);
    sunFlare.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
    sunFlare.addColorStop(0.45, 'rgba(253, 224, 71, 0.14)');
    sunFlare.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
    ctx.fillStyle = sunFlare;
    ctx.fillRect(0, 0, OP_W, OP_H);

    const bottomGrad = ctx.createLinearGradient(0, OP_H * 0.58, 0, OP_H);
    bottomGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    bottomGrad.addColorStop(1, 'rgba(15, 23, 42, 0.58)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, OP_H * 0.58, OP_W, OP_H * 0.42);

    // 飛舞的陽光向日葵金色花瓣
    ctx.save();
    ctx.globalAlpha = 0.72;
    for (const pt of opPetals) {
      ctx.save();
      ctx.translate(pt.x - 20, pt.y - 20);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // ================= 第 1 幕（0.0s ~ 2.6s）：晨曦序幕 =================
    if (elapsed < 2.6) {
      const aIn = Math.min(1, elapsed / 0.6);
      const aOut = elapsed > 2.05 ? Math.max(0, 1 - (elapsed - 2.05) / 0.55) : 1;
      const alpha = aIn * aOut;

      ctx.save();
      ctx.globalAlpha = alpha;
      // 柔和暗底絲帶讓三行字幕在陽光校園背景上超清晰
      ctx.fillStyle = 'rgba(15, 23, 42, 0.46)';
      ctx.fillRect(0, OP_H * 0.26, OP_W, OP_H * 0.44);

      drawOutlinedText(ctx, '☀️ 雲林縣東勢國小・五年乙班 熱血出品', OP_W * 0.5, OP_H * 0.34, '#bae6fd', '#0f172a', 5, '900 24px "Microsoft JhengHei", sans-serif');
      drawOutlinedText(ctx, '🌻 向日葵班的青春傳說，由此展開！', OP_W * 0.5, OP_H * 0.48, '#fde047', '#7c2d12', 9, '900 54px "Microsoft JhengHei", sans-serif');
      drawOutlinedText(ctx, '當校園需要我們的時候——十四道星光，正式集結！', OP_W * 0.5, OP_H * 0.61, '#ffffff', '#0f172a', 5.5, '900 27px "Microsoft JhengHei", sans-serif');
      ctx.restore();
    }

    // ================= 第 2 幕（2.6s ~ 10.3s）：14 英雄熱血奔跑＋聚光燈逐一點名 =================
    else if (elapsed < 10.3) {
      const actT = elapsed - 2.6;
      const slotDur = 7.7 / totalHeroes;
      const curIdx = Math.min(totalHeroes - 1, Math.floor(actT / slotDur));
      const localT = (actT - curIdx * slotDur) / slotDur;
      const curHero = heroes[curIdx];

      // 陽光青春高速放射速度線
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 16; i++) {
        const y = (i * 46 + actT * 110) % OP_H;
        const x = OP_W - ((actT * 1450 + i * 215) % (OP_W + 300));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 170 + (i % 4) * 45, y);
        ctx.stroke();
      }
      ctx.restore();

      // 1) 上半部：當前聚光燈英雄 OP 華麗切入卡（img/hero1~14.png）
      if (curHero) {
        const slideX = localT < 0.2 ? (1 - localT / 0.2) * 140 : 0;
        const cardAlpha = localT > 0.88 ? Math.max(0, 1 - (localT - 0.88) / 0.12) : 1;
        const hCol = curHero.color || '#facc15';

        ctx.save();
        ctx.globalAlpha = cardAlpha;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = hCol;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.roundRect(OP_W * 0.5 - 390 + slideX, 88, 780, 186, 24);
        ctx.fill();
        ctx.stroke();

        const avX = OP_W * 0.5 - 285 + slideX;
        const avY = 181;
        const avR = 70;
        ctx.save();
        ctx.fillStyle = hCol;
        ctx.beginPath();
        ctx.arc(avX, avY, avR + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(avX, avY, avR, 0, Math.PI * 2);
        ctx.clip();
        const avImg = getHeroAvatarImg(curHero);
        if (avImg) {
          ctx.drawImage(avImg, avX - avR, avY - avR, avR * 2, avR * 2);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
          drawOutlinedText(ctx, curHero.icon || '🌻', avX, avY, '#fff', '#000', 3, '60px sans-serif');
        }
        ctx.restore();

        const txtX = OP_W * 0.5 - 185 + slideX;
        drawOutlinedText(ctx, `SUNFLOWER HERO ${String(curIdx + 1).padStart(2, '0')} / ${totalHeroes}`, txtX, 122, '#fde047', '#0f172a', 4, '900 17.5px "Microsoft JhengHei", sans-serif', 'left');
        drawOutlinedText(ctx, `${curHero.icon || '🌻'} ${curHero.name}`, txtX, 164, '#ffffff', '#0f172a', 6, '900 40px "Microsoft JhengHei", sans-serif', 'left');
        drawOutlinedText(ctx, curHero.roleTitle || curHero.skill || '向日葵班守護者', txtX, 208, '#bae6fd', '#0f172a', 4, '800 20px "Microsoft JhengHei", sans-serif', 'left');
        drawOutlinedText(ctx, `🔥 必殺絕招：${curHero.ultName || '向日葵奇蹟'}`, txtX, 244, '#fef08a', '#0f172a', 4, '800 18px "Microsoft JhengHei", sans-serif', 'left');
        ctx.restore();
      }

      // 2) 下半部跑道：14 位英雄 1×4 跑步精靈圖（heroX_run.png）陸續飛奔衝刺進場
      const groundY = 602;
      const frameIdx = Math.floor(elapsed * 12) % 4;
      for (let i = 0; i <= curIdx; i++) {
        const h = heroes[i];
        if (!h) continue;
        const age = actT - i * slotDur;
        const targetX = 120 + (i * 78);
        const rx = Math.min(targetX, -80 + age * 1450);
        const bob = Math.abs(Math.sin(elapsed * 14 + i * 0.9)) * 10;
        const footY = groundY + (i % 2 === 0 ? 12 : -14) - bob;

        ctx.fillStyle = (h.color || '#facc15') + '55';
        ctx.beginPath();
        ctx.ellipse(rx, groundY + (i % 2 === 0 ? 12 : -14), 34, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        const runSh = getHeroSheet(h.key, 'run') || getHeroSheet(h.key, 'stand');
        if (!drawSheetFrame(ctx, runSh, frameIdx, rx, footY, 128, false)) {
          const av = getHeroAvatarImg(h);
          if (av) ctx.drawImage(av, rx - 42, footY - 104, 84, 84);
        }
        drawOutlinedText(ctx, h.name, rx, footY + 18, '#ffffff', '#0f172a', 3.5, '800 14px "Microsoft JhengHei", sans-serif');
      }
    }

    // ================= 第 3~4 幕（10.3s ~ 17.2s）：14 英雄全身立繪霸氣 V 字陣型集結！ =================
    else {
      const act3T = elapsed - 10.3;
      if (!opAct3FlashDone) {
        opAct3FlashDone = true;
        spawnOpParticles(OP_W * 0.5, OP_H * 0.42, '#fde047', 46, 440);
        spawnOpParticles(OP_W * 0.5, OP_H * 0.42, '#38bdf8', 32, 360);
        if (typeof playSfx === 'function') { try { playSfx('powerup'); } catch (e) {} }
      }

      // 背後陽光朝陽金色光芒（Sunburst）
      ctx.save();
      ctx.translate(OP_W * 0.5, 290);
      ctx.rotate(elapsed * 0.22);
      for (let r = 0; r < 18; r++) {
        ctx.rotate((Math.PI * 2) / 18);
        ctx.fillStyle = r % 2 === 0 ? 'rgba(254, 240, 138, 0.22)' : 'rgba(125, 211, 252, 0.12)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-42, -960);
        ctx.lineTo(42, -960);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 🏆 14 位英雄全身像（img/hero1_full.png ~ hero14_full.png）雙層 V 字形透視大陣型！
      // 後排 V 字（7 位：heroes[7..13]），由兩側外翼往中央依序繪製，營造立體縱深感
      const backRow = heroes.slice(7, 14);
      const backDrawOrder = [0, 6, 1, 5, 2, 4, 3]; // 外側先畫、中央後畫
      backDrawOrder.forEach((slotIdx) => {
        const h = backRow[slotIdx];
        if (!h) return;
        const d = Math.abs(slotIdx - 3); // 0=中央, 3=最外側
        const delay = (3 - d) * 0.05;
        const popT = Math.max(0, Math.min(1, (act3T - delay) / 0.36));
        const ease = 1 - Math.pow(1 - popT, 3);
        const cx = 108 + slotIdx * 177;
        const baseFootY = 492 - d * 20; // V 字斜線：中央偏低、兩側上揚
        const footY = baseFootY + (1 - ease) * 65;
        const targetH = 216 - d * 10;
        const breath = Math.sin(elapsed * 3.8 + slotIdx * 0.8) * 3;

        drawFullBodyHero(ctx, h, cx, footY + breath, targetH, 0.86 + 0.14 * ease, false);
        drawOutlinedText(ctx, h.name, cx, footY + 12, '#f1f5f9', '#0f172a', 3.5, '900 13.5px "Microsoft JhengHei", sans-serif');
      });

      // 前排 V 字（7 位：將 hero1 小睿睿 置於正中央 C 位，其餘英雄依序展開左右 V 字翼！）
      // 排列順序：[hero6, hero4, hero2, hero1(C位), hero3, hero5, hero7]
      const frontSlots = [heroes[5], heroes[3], heroes[1], heroes[0], heroes[2], heroes[4], heroes[6]];
      const frontDrawOrder = [0, 6, 1, 5, 2, 4, 3]; // 兩翼先畫、中央 C 位最後壓軸疊在最前方！
      frontDrawOrder.forEach((slotIdx) => {
        const h = frontSlots[slotIdx];
        if (!h) return;
        const d = Math.abs(slotIdx - 3); // 0=C位正中, 3=前排外翼
        const delay = 0.14 + (3 - d) * 0.06;
        const popT = Math.max(0, Math.min(1, (act3T - delay) / 0.38));
        const ease = 1 - Math.pow(1 - popT, 3);
        const cx = 178 + slotIdx * 154;
        const baseFootY = 644 - d * 24; // 前排霸氣 V 字箭頭陣型！
        const footY = baseFootY + (1 - ease) * 85;
        const targetH = 266 - d * 15;   // C 位最高大挺拔（266px），兩翼流暢漸縮
        const breath = Math.sin(elapsed * 4.2 + slotIdx * 0.9 + 1.0) * 3.5;

        drawFullBodyHero(ctx, h, cx, footY + breath, targetH, 0.85 + 0.15 * ease, false);
        drawOutlinedText(ctx, `${h.icon || ''} ${h.name}`, cx, footY + 14, '#fef08a', '#0f172a', 4, '900 15px "Microsoft JhengHei", sans-serif');
      });

      // 第 3 幕熱血陽光集結宣言（10.3s ~ 13.6s）
      if (elapsed < 13.6) {
        const bannerA = Math.min(1, act3T / 0.38);
        ctx.save();
        ctx.globalAlpha = bannerA;
        drawOutlinedText(ctx, '✨ 十四位向日葵英雄・全體集結完畢！ ✨', OP_W * 0.5, 114, '#fde047', '#7c2d12', 8.5, '900 46px "Microsoft JhengHei", sans-serif');
        drawOutlinedText(ctx, '迎向陽光、並肩作戰！帶著勇氣與智慧，守護我們的校園！', OP_W * 0.5, 168, '#ffffff', '#0f172a', 5, '900 23px "Microsoft JhengHei", sans-serif');
        ctx.restore();
      } else {
        // 第 4 幕（13.6s ~ 17.2s）：主標題震撼降臨！
        const act4T = elapsed - 13.6;
        if (!opAct4SlamDone) {
          opAct4SlamDone = true;
          spawnOpParticles(OP_W * 0.5, 130, '#fde047', 48, 480);
          spawnOpParticles(OP_W * 0.5, 130, '#f97316', 30, 380);
          if (typeof playSfx === 'function') { try { playSfx('ult'); } catch (e) {} }
        }
        const slamScale = act4T < 0.22 ? (2.05 - (act4T / 0.22) * 1.05) : 1.0;
        ctx.save();
        ctx.translate(OP_W * 0.5, 118);
        ctx.scale(slamScale, slamScale);
        drawOutlinedText(ctx, '🌻 奔跑吧！向日葵英雄 🌻', 0, 0, '#fde047', '#7c2d12', 11, '900 64px "Microsoft JhengHei", sans-serif');
        ctx.restore();

        drawOutlinedText(ctx, '熱血青春 × 智勇闖關 × 轉職覺醒 × 十四人同行，現在出發！', OP_W * 0.5, 182, '#ffffff', '#0f172a', 5, '900 22px "Microsoft JhengHei", sans-serif');

        // 呼吸閃爍進入冒險按鈕
        const ctaAlpha = 0.72 + Math.sin(elapsed * 6.5) * 0.28;
        ctx.save();
        ctx.globalAlpha = ctaAlpha;
        ctx.fillStyle = 'rgba(234, 179, 8, 0.94)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(OP_W * 0.5 - 220, 654, 440, 42, 999);
        ctx.fill();
        ctx.stroke();
        drawOutlinedText(ctx, '🚀 點擊畫面任意處，開啟熱血校園大冒險！', OP_W * 0.5, 675, '#0f172a', '#fef08a', 2, '900 18.5px "Microsoft JhengHei", sans-serif');
        ctx.restore();
      }

      // 第 3 幕進場暖白金閃光漸消
      if (act3T < 0.55) {
        ctx.fillStyle = `rgba(254, 249, 195, ${(1 - act3T / 0.55) * 0.88})`;
        ctx.fillRect(0, 0, OP_W, OP_H);
      }
    }

    // 繪製全場爆發粒子
    for (const p of opParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.6));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 電影上下寬銀幕黑邊
    const barH = elapsed < 2.6 ? 44 : (elapsed < 10.3 ? 28 : 18);
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, OP_W, barH);
    ctx.fillRect(0, OP_H - barH, OP_W, barH);

    // 底部金色進度條
    const prog = Math.min(1, elapsed / OP_TOTAL_SEC);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.fillRect(0, OP_H - 4, OP_W * prog, 4);

    ctx.restore();
  }

  function closeOpeningCinematic() {
    if (!opRunning) return;
    opRunning = false;
    if (opRafId) {
      cancelAnimationFrame(opRafId);
      opRafId = 0;
    }
    stopOpeningBgm();
    try { sessionStorage.setItem(OPENING_SESSION_KEY, '1'); } catch (e) {}
    const overlay = document.getElementById('openingCinematicOverlay');
    if (overlay) {
      overlay.classList.add('op-fade-out');
      setTimeout(() => {
        overlay.style.display = 'none';
        overlay.classList.remove('op-fade-out');
      }, 420);
    }
    // 動畫結束／跳過後無縫恢復主選單大廳音樂
    if (typeof playMenuMusic === 'function') {
      try { playMenuMusic(); } catch (e) {}
    }
  }

  function playOpeningCinematic(force = false) {
    const overlay = document.getElementById('openingCinematicOverlay');
    const canvas = document.getElementById('openingCinematicCanvas');
    if (!overlay || !canvas) return;

    if (!force) {
      try {
        if (sessionStorage.getItem(OPENING_SESSION_KEY) === '1') return;
      } catch (e) {}
    }

    if (opRafId) cancelAnimationFrame(opRafId);
    canvas.width = OP_W;
    canvas.height = OP_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    opRunning = true;
    opStartTs = performance.now();
    opLastTs = opStartTs;
    opParticles = [];
    opAct3FlashDone = false;
    opAct4SlamDone = false;
    initSunPetals();

    const tip = document.querySelector('.op-sound-tip');
    if (tip) tip.textContent = '🔊 點擊畫面開啟開場主題曲';

    overlay.classList.remove('op-fade-out');
    overlay.style.display = 'flex';
    startOpeningBgm(0);

    const loop = (ts) => {
      if (!opRunning) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - opLastTs) / 1000));
      opLastTs = ts;
      const elapsed = (ts - opStartTs) / 1000;

      drawOpeningFrame(ctx, elapsed, dt);

      if (elapsed >= OP_TOTAL_SEC) {
        closeOpeningCinematic();
        return;
      }
      opRafId = requestAnimationFrame(loop);
    };
    opRafId = requestAnimationFrame(loop);
  }

  function shouldPlayOpeningCinematic() {
    try {
      return sessionStorage.getItem(OPENING_SESSION_KEY) !== '1';
    } catch (e) {
      return true;
    }
  }

  function preloadOpeningAudio() {
    const au = ensureOpeningAudio();
    if (au && au.readyState === 0) {
      try { au.load(); } catch (e) {}
    }
  }

  window.playOpeningCinematic = playOpeningCinematic;
  window.closeOpeningCinematic = closeOpeningCinematic;
  window.shouldPlayOpeningCinematic = shouldPlayOpeningCinematic;
  window.preloadOpeningAudio = preloadOpeningAudio;
  window.maybePlayOpeningCinematic = function () {
    playOpeningCinematic(false);
  };

  window.addEventListener('DOMContentLoaded', () => {
    ensureOpeningAudio();
    const btnSkip = document.getElementById('btnSkipOpening');
    if (btnSkip) {
      btnSkip.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof unlockAudio === 'function') unlockAudio();
        if (typeof playSelectSfx === 'function') playSelectSfx();
        closeOpeningCinematic();
      });
    }
    const overlay = document.getElementById('openingCinematicOverlay');
    if (overlay) {
      overlay.addEventListener('pointerdown', () => {
        if (typeof unlockAudio === 'function') unlockAudio();
        const elapsed = (performance.now() - opStartTs) / 1000;
        if (!opAudioStarted && elapsed < 13.6) {
          startOpeningBgm(elapsed);
        } else if (elapsed >= 13.6) {
          if (typeof playSelectSfx === 'function') playSelectSfx();
          closeOpeningCinematic();
        }
      });
    }
    const btnReplay = document.getElementById('btnReplayOpening');
    if (btnReplay) {
      btnReplay.addEventListener('click', () => {
        if (typeof unlockAudio === 'function') unlockAudio();
        playOpeningCinematic(true);
      });
    }
  });
})();
