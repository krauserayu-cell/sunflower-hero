/**
 * Step 1: 獨立武器連射與過熱系統模組（與竹蜻蜓能量完全獨立）
 * 適用：HTML5 Canvas 原生 JS 遊戲（10-1 之後的槍戰關卡）
 */

const weaponHeat = {
  // --- 基準參數（可依實測手感微調） ---
  maxHeat: 100,          // 熱能上限
  fireCooldown: 0.13,    // 最短射擊間隔（秒），鎖死單點與長按上限，防狂點繞過
  heatPerShot: 8,        // 每發增加熱能（約連射 12~13 發、1.6 秒過熱）
  coolDelay: 0.25,       // 鬆手後緩衝時間（秒），過了才開始降溫
  normalCoolRate: 55,    // 正常每秒散熱量
  overheatDuration: 1.4, // 過熱鎖死時間（秒），期間熱能條均勻歸零

  // --- 動態狀態 ---
  heat: 0,
  fireTimer: 0,
  coolDelayTimer: 0,
  isOverheated: false,
  smokeTimer: 0,
  smokeParticles: []
};

let _weaponAudioCtx = null;

function resetWeaponHeat() {
  weaponHeat.heat = 0;
  weaponHeat.fireTimer = 0;
  weaponHeat.coolDelayTimer = 0;
  weaponHeat.isOverheated = false;
  weaponHeat.smokeTimer = 0;
  weaponHeat.smokeParticles = [];
}

function playWeaponSFX(type, heatRatio = 0) {
  try {
    if (!_weaponAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      _weaponAudioCtx = new AudioCtx();
    }
    if (_weaponAudioCtx.state === 'suspended') _weaponAudioCtx.resume();

    const now = _weaponAudioCtx.currentTime;

    if (type === 'shot') {
      const osc = _weaponAudioCtx.createOscillator();
      const gain = _weaponAudioCtx.createGain();
      const baseFreq = heatRatio >= 0.8 ? 520 + (heatRatio - 0.8) * 900 : 380;
      osc.type = 'square';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);

      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(_weaponAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (type === 'overheat') {
      const bufferSize = Math.floor(_weaponAudioCtx.sampleRate * 0.45);
      const buffer = _weaponAudioCtx.createBuffer(1, bufferSize, _weaponAudioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = _weaponAudioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = _weaponAudioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.linearRampToValueAtTime(900, now + 0.45);

      const gain = _weaponAudioCtx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(_weaponAudioCtx.destination);
      noise.start(now);
    }
  } catch (e) {
    // 靜默忽略瀏覽器音效權限錯誤
  }
}

function spawnSmokeParticle(x, y) {
  weaponHeat.smokeParticles.push({
    x: x + (Math.random() - 0.5) * 8,
    y: y + (Math.random() - 0.5) * 6,
    vx: (Math.random() - 0.5) * 20,
    vy: -30 - Math.random() * 25,
    radius: 3 + Math.random() * 4,
    alpha: 0.75,
    life: 0.45 + Math.random() * 0.2
  });
}

function updateSmokeParticles(dt) {
  const list = weaponHeat.smokeParticles;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.radius += 6 * dt;
    p.life -= dt;
    p.alpha = Math.max(0, p.life * 1.4);
    if (p.life <= 0) list.splice(i, 1);
  }
}

/**
 * 更新武器連射與過熱狀態
 * @param {number} dt - 經過時間（秒）
 * @param {boolean} isAttackPressed - 攻擊鍵是否正被按住
 * @param {object} muzzlePos - 槍口位置 { x, y }
 * @param {function} onFireBullet - 真正發射子彈的回呼函式
 */
function updateWeaponSystem(dt, isAttackPressed, muzzlePos, onFireBullet) {
  const w = weaponHeat;

  if (w.fireTimer > 0) w.fireTimer = Math.max(0, w.fireTimer - dt);
  updateSmokeParticles(dt);

  // 過熱鎖死狀態：禁止開槍，熱能條在 overheatDuration 秒內均勻歸零
  if (w.isOverheated) {
    const drainRate = w.maxHeat / w.overheatDuration;
    w.heat -= drainRate * dt;

    w.smokeTimer -= dt;
    if (w.smokeTimer <= 0) {
      spawnSmokeParticle(muzzlePos.x, muzzlePos.y);
      w.smokeTimer = 0.08;
    }

    if (w.heat <= 0) {
      w.heat = 0;
      w.isOverheated = false;
    }
    return;
  }

  // 正常狀態：單點與長按皆走同一套 fireTimer（防狂點繞過）
  if (isAttackPressed && w.fireTimer <= 0) {
    onFireBullet();

    w.fireTimer = w.fireCooldown;
    w.coolDelayTimer = w.coolDelay;
    w.heat += w.heatPerShot;

    if (w.heat >= w.maxHeat) {
      w.heat = w.maxHeat;
      w.isOverheated = true;
      w.smokeTimer = 0;
      for (let i = 0; i < 5; i++) spawnSmokeParticle(muzzlePos.x, muzzlePos.y);
      playWeaponSFX('overheat');
    } else {
      playWeaponSFX('shot', w.heat / w.maxHeat);
    }
  } else {
    if (w.coolDelayTimer > 0) {
      w.coolDelayTimer -= dt;
    } else if (w.heat > 0) {
      w.heat = Math.max(0, w.heat - w.normalCoolRate * dt);
    }
  }
}

/**
 * 繪製槍口白煙與角色頭頂動態迷你熱能條
 */
function drawWeaponHeatUI(ctx, screenX, screenY, cameraX = 0, cameraY = 0) {
  const w = weaponHeat;

  ctx.save();
  for (const p of w.smokeParticles) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(p.x - cameraX, p.y - cameraY, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (w.heat <= 0 && !w.isOverheated) return;

  const ratio = Math.min(1, w.heat / w.maxHeat);
  const barW = 48;
  const barH = 6;
  const shakeX = w.isOverheated ? (Math.random() - 0.5) * 4 : 0;
  const x = screenX - barW / 2 + shakeX;
  const y = screenY - 16;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(x - 1, y - 1, barW + 2, barH + 2);

  const isWarning = ratio >= 0.8;
  const blink = Math.floor(performance.now() / 80) % 2 === 0;

  if (w.isOverheated) {
    ctx.fillStyle = blink ? '#ff2a2a' : '#ffffff';
  } else if (isWarning) {
    ctx.fillStyle = blink ? '#ff3b30' : '#ff9500';
  } else if (ratio >= 0.5) {
    ctx.fillStyle = '#ff9500';
  } else {
    ctx.fillStyle = '#ffd60a';
  }

  ctx.fillRect(x, y, barW * ratio, barH);

  if (w.isOverheated) {
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = blink ? '#ff3b30' : '#ffd60a';
    ctx.fillText('過熱!', screenX + shakeX, y - 4);
  }
  ctx.restore();
}
