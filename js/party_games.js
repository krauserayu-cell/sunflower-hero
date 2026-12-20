/* js/party_games.js — 5 大派對小遊戲開放排程系統 ＋ 🏁 極速跑酷大賽 (Stage 101) */
'use strict';

const PARTY_SCHEDULE_STORAGE_KEY = 'tsps_sunflower_party_schedule_v1';
const PARTY_PARKOUR_STAGE = 101;
const PARTY_COIN_RUSH_STAGE = 102;
const PARTY_MAX_PLAYERS = 20;
const PARTY_VOICE_LIMIT = 4;

function isPartyMassRoom(roomDataOrCount) {
  if (!isPartyStage()) return false;
  const cnt = typeof roomDataOrCount === 'number'
    ? roomDataOrCount
    : (roomDataOrCount && roomDataOrCount.members ? Object.keys(roomDataOrCount.members).length : (onlineCoop.roster ? onlineCoop.roster.length : 0));
  return cnt > PARTY_VOICE_LIMIT;
}

function getRoomMaxPlayers(stageNum) {
  return Number(stageNum) === PARTY_PARKOUR_STAGE ? PARTY_MAX_PLAYERS : 4;
}

const PARTY_PARKOUR_FINISH_X = 5600;

const PARTY_GAMES = [
  {
    id: 'parkour',
    stageNum: PARTY_PARKOUR_STAGE,
    icon: '🏁',
    name: '極速跑酷大賽',
    desc: '60～90 秒純跑酷競速！善用彈簧、移動跳板與「❓ 學霸捷徑磚」答題加速衝向終點！',
    rewards: '🥇+30幣 ｜ 🥈+20幣 ｜ 🥉+15幣 ｜ 4名+10幣',
    ready: true
  },
  {
    id: 'coinRush',
    stageNum: 102,
    icon: '🪙',
    name: '60 秒搶金幣大亂鬥',
    desc: '單畫面雙層金庫大亂鬥！搶奪高空紅金幣與黃金答題磁鐵寶箱！',
    rewards: '搶到即入袋（上限40幣）＋ 冠軍加碼 +15幣',
    ready: true
  },
  {
    id: 'floorLava',
    stageNum: 103,
    icon: '🌋',
    name: '地板不見了！生存賽',
    desc: '浮空平台隨機消失＋滿天飛魚龜殼彈幕，撐到最後就是生存王者！',
    rewards: '生存排名 10～30幣 ＋ 存活45秒加碼 +10幣',
    ready: false
  },
  {
    id: 'relay',
    stageNum: 104,
    icon: '🏃‍♂️',
    name: '4 人大隊接力賽',
    desc: '語音連線團隊合作！每一棒答題交接解鎖下一棒，全隊拚 90 秒破紀錄！',
    rewards: '全隊達標每人 +25幣 ＋ 破紀錄 +15幣',
    ready: false
  },
  {
    id: 'bossPinata',
    stageNum: 105,
    icon: '🪅',
    name: '限時狂扁大魔王',
    desc: '60 秒無壓力爽打巨型考卷魔王，13 位英雄專屬武器火力全開拚傷害 MVP！',
    rewards: '傷害 MVP +30幣 ＋ 參加獎 +15幣',
    ready: false
  }
];

function getDefaultPartySchedule() {
  const def = {};
  PARTY_GAMES.forEach((g) => {
    def[g.id] = {
      mode: g.ready ? 'always' : 'closed', // 'always' | 'scheduled' | 'closed'
      start: '',
      end: ''
    };
  });
  return def;
}

let partySchedule = loadPartyScheduleLocal();

function loadPartyScheduleLocal() {
  const def = getDefaultPartySchedule();
  try {
    const raw = localStorage.getItem(PARTY_SCHEDULE_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return def;
    PARTY_GAMES.forEach((g) => {
      if (parsed[g.id] && typeof parsed[g.id] === 'object') {
        def[g.id] = { ...def[g.id], ...parsed[g.id] };
      }
    });
  } catch (e) {}
  return def;
}

function savePartyScheduleLocal(sch) {
  partySchedule = sch || partySchedule;
  try {
    localStorage.setItem(PARTY_SCHEDULE_STORAGE_KEY, JSON.stringify(partySchedule));
  } catch (e) {}
}

async function pullPartyScheduleFromCloud() {
  try {
    if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
    if (!onlineCoop.db) return;
    const snap = await onlineCoop.db.ref('wardrobes/_party_schedule').once('value');
    const val = snap.val();
    if (val && typeof val === 'object') {
      const merged = getDefaultPartySchedule();
      PARTY_GAMES.forEach((g) => {
        if (val[g.id] && typeof val[g.id] === 'object') {
          merged[g.id] = { ...merged[g.id], ...val[g.id] };
        }
      });
      savePartyScheduleLocal(merged);
      if (document.getElementById('partyHubModal') && document.getElementById('partyHubModal').style.display === 'flex') {
        renderPartyHubModal();
      }
    }
  } catch (e) {}
}

async function pushPartyScheduleToCloud() {
  savePartyScheduleLocal(partySchedule);
  try {
    if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
    if (!onlineCoop.db) return { ok: false, error: 'Firebase 尚未連線' };
    await onlineCoop.db.ref('wardrobes/_party_schedule').set({
      ...partySchedule,
      updatedAt: Date.now()
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

function formatShortScheduleDt(dtStr) {
  if (!dtStr) return '';
  const d = new Date(dtStr);
  if (isNaN(d.getTime())) return dtStr;
  const mm = d.getMonth() + 1;
  const dd = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${mi}`;
}

function formatCountdownMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}天 ${hrs}時 ${mins}分`;
  if (hrs > 0) return `${hrs}時 ${mins}分`;
  return `${Math.max(1, mins)}分鐘`;
}

function getPartyGameStatus(gameId) {
  const g = PARTY_GAMES.find((x) => x.id === gameId);
  const cfg = (partySchedule && partySchedule[gameId]) || { mode: 'closed', start: '', end: '' };
  if (!g) return { open: false, label: '未知活動', color: '#64748b', scheduleText: '' };

  if (!g.ready) {
    const schTxt = (cfg.mode === 'scheduled' && cfg.start)
      ? `📅 預定開放：${formatShortScheduleDt(cfg.start)}${cfg.end ? ' ～ ' + formatShortScheduleDt(cfg.end) : ''}`
      : '🛠️ 老師籌備中，敬請期待！';
    return { open: false, comingSoon: true, label: '🛠️ 即將推出', color: '#8b5cf6', scheduleText: schTxt };
  }

  if (cfg.mode === 'always') {
    return { open: true, label: '🟢 熱烈開放中', color: '#16a34a', scheduleText: '✨ 目前全時段自由開跑！' };
  }
  if (cfg.mode === 'closed') {
    return { open: false, label: '🔒 暫未開放', color: '#64748b', scheduleText: '⏳ 等待老師宣布下次開放時間！' };
  }

  // scheduled mode
  const now = Date.now();
  const sMs = cfg.start ? new Date(cfg.start).getTime() : NaN;
  const eMs = cfg.end ? new Date(cfg.end).getTime() : NaN;
  const rangeTxt = (cfg.start ? formatShortScheduleDt(cfg.start) : '現在') + ' ～ ' + (cfg.end ? formatShortScheduleDt(cfg.end) : '不限');

  if (!isNaN(sMs) && now < sMs) {
    return {
      open: false,
      label: `⏳ 還有 ${formatCountdownMs(sMs - now)} 開放`,
      color: '#d97706',
      scheduleText: `📅 開放時段：${rangeTxt}`
    };
  }
  if (!isNaN(eMs) && now > eMs) {
    return {
      open: false,
      label: '🔒 本場已結束',
      color: '#64748b',
      scheduleText: `📅 上次時段：${rangeTxt}（期待下次開放！）`
    };
  }
  return {
    open: true,
    label: !isNaN(eMs) ? `🟢 開放中（剩 ${formatCountdownMs(eMs - now)}）` : '🟢 限時開放中',
    color: '#16a34a',
    scheduleText: `📅 開放時段：${rangeTxt}`
  };
}

function isPartyStage(st = currentStage) {
  return Number(st) === PARTY_PARKOUR_STAGE || Number(st) === PARTY_COIN_RUSH_STAGE;
}
function isCoinRushStage(st = currentStage) {
  return Number(st) === PARTY_COIN_RUSH_STAGE;
}

/* ================================================================
   大廳「🎉 派對小遊戲」視窗與老師後台排程設定
   ================================================================ */
function openPartyHubModal() {
  const modal = document.getElementById('partyHubModal');
  if (!modal) return;
  modal.style.display = 'flex';
  renderPartyHubModal();
  pullPartyScheduleFromCloud();
}

function renderPartyHubModal() {
  const grid = document.getElementById('partyHubGrid');
  if (!grid) return;
  grid.innerHTML = PARTY_GAMES.map((g) => {
    const st = getPartyGameStatus(g.id);
    const canPlay = g.ready && (st.open || teacherUnlocked);
    const playSoloBtn = canPlay
      ? `<button type="button" class="shop-buy-btn" style="background:linear-gradient(180deg,#4ade80,#16a34a);color:#fff;" data-party-solo="${g.id}">🚀 ${st.open ? '單人／雙人開跑' : '⚙️ 老師搶先測試'}</button>`
      : `<button type="button" class="shop-buy-btn" disabled>${g.ready ? '⏳ 尚未到開放時間' : '🛠️ 敬請期待'}</button>`;
    const playCoopBtn = canPlay
      ? `<button type="button" class="shop-buy-btn" style="background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;" data-party-coop="${g.id}">🌐 2~4人連線開跑</button>`
      : '';

    return `<div class="cosmetic-card ${st.open ? 'rarity-SSR' : 'rarity-R'}" style="text-align:left;padding:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <span style="font-size:28px;">${g.icon}</span>
        <span style="font-size:11.5px;font-weight:900;padding:3px 10px;border-radius:999px;background:${st.color};color:#fff;">${st.label}</span>
      </div>
      <div class="shop-item-name" style="font-size:16px;margin-bottom:4px;">${g.name}</div>
      <div class="shop-item-desc" style="margin-bottom:6px;text-align:left;">${g.desc}</div>
      <div style="font-size:11.5px;font-weight:900;color:#fde047;margin-bottom:4px;">🎁 ${g.rewards}</div>
      <div style="font-size:11.5px;font-weight:800;color:#7dd3fc;background:rgba(15,23,42,0.75);padding:4px 8px;border-radius:8px;margin-bottom:8px;">${st.scheduleText}</div>
      <div style="display:flex;gap:6px;">${playSoloBtn}${playCoopBtn}</div>
    </div>`;
  }).join('');

  grid.querySelectorAll('[data-party-solo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = PARTY_GAMES.find((x) => x.id === btn.dataset.partySolo);
      if (!g || !g.ready) return;
      document.getElementById('partyHubModal').style.display = 'none';
      currentStage = g.stageNum;
      unlockAudio();
      resetGame(false);
      showToast(`🏁 ${g.name} 開跑！最先抵達終點拿大獎！`, 3000);
    });
  });

  grid.querySelectorAll('[data-party-coop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = PARTY_GAMES.find((x) => x.id === btn.dataset.partyCoop);
      if (!g || !g.ready) return;
      document.getElementById('partyHubModal').style.display = 'none';
      currentStage = g.stageNum;
      if (typeof openCoopLobbyModal === 'function') {
        openCoopLobbyModal();
        showToast(`🌐 建立或加入房間後，房主即可在關卡選單選擇「${g.icon} ${g.name}」！`, 3400);
      }
    });
  });
}

function renderTeacherPartySchedulePane() {
  const box = document.getElementById('teacherPartyScheduleList');
  if (!box) return;
  box.innerHTML = PARTY_GAMES.map((g) => {
    const cfg = (partySchedule && partySchedule[g.id]) || { mode: 'closed', start: '', end: '' };
    const st = getPartyGameStatus(g.id);
    return `<div class="t-option-row" style="flex-direction:column;align-items:stretch;gap:8px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div>
          <span style="font-size:16px;font-weight:900;color:#fde047;">${g.icon} ${g.name}</span>
          ${!g.ready ? '<span style="margin-left:6px;font-size:11px;padding:2px 7px;border-radius:999px;background:#4c1d95;color:#e9d5ff;font-weight:800;">即將推出</span>' : ''}
        </div>
        <span style="font-size:12px;font-weight:900;color:#86efac;">目前狀態：${st.label}</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <select class="t-select party-sch-mode" data-gid="${g.id}" style="padding:5px 10px;font-weight:900;">
          <option value="always" ${cfg.mode === 'always' ? 'selected' : ''}>🟢 隨時開放</option>
          <option value="scheduled" ${cfg.mode === 'scheduled' ? 'selected' : ''}>📅 指定日期時間開放</option>
          <option value="closed" ${cfg.mode === 'closed' ? 'selected' : ''}>🔒 暫時關閉</option>
        </select>
        <label style="font-size:12px;color:#cbd5e1;font-weight:800;">開始：
          <input type="datetime-local" class="t-input party-sch-start" data-gid="${g.id}" value="${cfg.start || ''}" style="padding:4px 8px;font-size:12.5px;" />
        </label>
        <label style="font-size:12px;color:#cbd5e1;font-weight:800;">結束：
          <input type="datetime-local" class="t-input party-sch-end" data-gid="${g.id}" value="${cfg.end || ''}" style="padding:4px 8px;font-size:12.5px;" />
        </label>
      </div>
    </div>`;
  }).join('');
}

/* ================================================================
   🏁 極速跑酷大賽 (Stage 101) — 關卡建置、更新與排名獎勵
   ================================================================ */
let partyRaceState = {
  active: false,
  finished: false,
  finishOrder: [],
  elapsed: 0
};

function buildPartyParkourLevel() {
  inUndergroundSection = false;
  inUnderwaterSection = false;
  bossArenaLocked = false;
  bossIntroDone = true;
  bossRef = null;
  fireBars = [];
  castleBridge = null;
  castleAxe = null;
  lavaJumpers = [];
  balanceLifts = [];
  billBlasters = [];
  bulletBills = [];
  rainbowBridges = [];
  miniBots = [];
  checkpoints = [];
  activeCheckpoint = null;
  enemies = [];
  powerups = [];
  projectiles = [];
  bossAttacks = [];
  shockwaves = [];
  particles = [];
  floatTexts = [];

  timeLeft = 90;
  partyRaceState = { active: true, finished: false, finishOrder: [], elapsed: 0 };

  // 緊湊刺激的 5600px 跑酷賽道（多坑洞、彈簧、移動跳板、水管、學霸加速捷徑）
  pits = [
    { x1: 680,  x2: 830 },
    { x1: 1420, x2: 1620 },
    { x1: 2320, x2: 2580 },
    { x1: 3320, x2: 3640 },
    { x1: 4380, x2: 4740 }
  ];

  platforms = [
    { x: 420,  y: 440, cols: 3, w: 3 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 960,  y: 390, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 1780, y: 420, cols: 3, w: 3 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 2040, y: 330, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 2880, y: 400, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 3820, y: 360, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 4920, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE }
  ];

  movingPlatforms = [
    { x: 1450, y: 450, w: 120, h: 24, axis: 'x', originX: 1450, originY: 450, range: 70, speed: 2.1, phase: 0 },
    { x: 2360, y: 410, w: 120, h: 24, axis: 'y', originX: 2360, originY: 410, range: 75, speed: 2.2, phase: 1.2 },
    { x: 3390, y: 430, w: 130, h: 24, axis: 'x', originX: 3390, originY: 430, range: 90, speed: 2.4, phase: 0.5 },
    { x: 4460, y: 390, w: 130, h: 24, axis: 'y', originX: 4460, originY: 390, range: 85, speed: 2.5, phase: 2.1 }
  ];

  springs = [
    { x: 610,  y: GROUND_Y, w: 48, h: 42, power: -920, compress: 0, isW2Spring: true },
    { x: 1340, y: GROUND_Y, w: 48, h: 42, power: -960, compress: 0, isW2Spring: true },
    { x: 2240, y: GROUND_Y, w: 48, h: 42, power: -980, compress: 0, isW2Spring: true },
    { x: 3240, y: GROUND_Y, w: 48, h: 42, power: -980, compress: 0, isW2Spring: true },
    { x: 4300, y: GROUND_Y, w: 48, h: 42, power: -1020, compress: 0, isW2Spring: true }
  ];

  pipes = [
    { x: 1180, w: 68, h: 92 },
    { x: 2720, w: 68, h: 110 },
    { x: 3720, w: 68, h: 96 },
    { x: 5180, w: 68, h: 108 }
  ];

  stairs = [];
  // 4 座「❓ 學霸捷徑加速磚」（答對 1 題立刻無敵星極速衝刺 3.5 秒！）
  blocks = [
    { x: 1040, y: 260, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, parkourBoost: true },
    { x: 2120, y: 200, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, parkourBoost: true },
    { x: 3000, y: 270, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, parkourBoost: true },
    { x: 3920, y: 230, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, parkourBoost: true }
  ];

  coins = [];
  for (let cx = 360; cx < PARTY_PARKOUR_FINISH_X - 200; cx += 190) {
    const cy = 340 + Math.sin(cx * 0.01) * 90;
    coins.push({ x: cx, y: cy, r: 16, collected: false, bob: cx * 0.01 });
  }
}

function updatePartyParkour(dt) {
  if (!isPartyStage() || !partyRaceState.active || partyRaceState.finished) return;
  partyRaceState.elapsed += dt;

  // 跑酷模式掉坑不直接結束：自動扣 1.5 秒彈回安全地面繼續衝刺，讓大家都能跑完！
  for (const p of players) {
    if (!p || p.isRemote || p.koPlaying) continue;
    if (p.y > VIEW_H + 20) {
      p.x = Math.max(120, p.x - 160);
      while (isOverPit(p.x) && p.x > 120) p.x -= 60;
      p.y = GROUND_Y - 120;
      p.vx = 0;
      p.vy = -220;
      p.invulnTimer = 1.2;
      playSfx('spring');
      addFloatText(p.x, p.y - 30, '💨 緊急拉回賽道！快衝！', '#7dd3fc');
    }
  }

  // 檢查是否有人衝過終點線
  const sorted = players
    .filter((p) => p && !p.koPlaying)
    .slice()
    .sort((a, b) => b.x - a.x);

  const localP = getLocalPlayer() || players[0];
  if (localP && localP.x >= PARTY_PARKOUR_FINISH_X) {
    partyRaceState.finished = true;
    const myRank = Math.max(1, sorted.findIndex((p) => p === localP) + 1);
    const rankCoins = [30, 20, 15, 10][Math.min(3, myRank - 1)] || 10;
    const rankEmoji = ['🥇', '🥈', '🥉', '🏅'][Math.min(3, myRank - 1)] || '🏅';

    playSuccessMusic();
    coinCount += rankCoins;
    score += (5 - myRank) * 500 + Math.round(timeLeft * 20);

    if (currentStudent) {
      currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + rankCoins;
      saveStudentSession(currentStudent);
      if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
        cloudStudentApi({
          action: 'shopSync',
          account: currentStudent.account,
          bankCoins: Number(currentStudent.bankCoins || 0),
          equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : []
        }, 6000).catch(() => {});
      }
    }

    const rankBoardTxt = sorted.map((p, i) => `${i + 1}. ${p.displayName || p.hero.name}`).join('  ›  ');
    showEndModal(
      true,
      `${rankEmoji} 極速跑酷大賽・第 ${myRank} 名完賽（耗時 ${partyRaceState.elapsed.toFixed(1)} 秒）！獲得派對獎勵 🪙 +${rankCoins} 金幣！\n排名：${rankBoardTxt}`
    );
  }
}

function drawPartyParkourOverlay(nowSec) {
  if (!isPartyStage()) return;
  const fx = PARTY_PARKOUR_FINISH_X - camX;
  if (fx > -120 && fx < VIEW_W + 120) {
    ctx.save();
    // 終點黑白格子拱門
    const tile = 16;
    for (let y = 140; y < GROUND_Y; y += tile) {
      for (let col = 0; col < 2; col++) {
        ctx.fillStyle = ((Math.floor(y / tile) + col) % 2 === 0) ? '#ffffff' : '#0f172a';
        ctx.fillRect(fx + col * tile, y, tile, tile);
      }
    }
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#2a0a06';
    ctx.lineWidth = 4;
    ctx.font = '900 26px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    const bob = Math.sin(nowSec * 6) * 5;
    ctx.strokeText('🏁 跑酷終點線！', fx + 16, 120 + bob);
    ctx.fillText('🏁 跑酷終點線！', fx + 16, 120 + bob);
    ctx.restore();
  }

  // 右上角即時競速排名條
  const sorted = players.filter(Boolean).slice().sort((a, b) => b.x - a.x);
  if (sorted.length > 0) {
    ctx.save();
    const boxW = 220;
    const boxH = 26 + sorted.length * 24;
    const bx = VIEW_W - boxW - 18;
    const by = 82;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🏁 極速跑酷即時排名', bx + 12, by + 19);

    sorted.forEach((p, idx) => {
      const pct = Math.min(100, Math.max(0, Math.round((p.x / PARTY_PARKOUR_FINISH_X) * 100)));
      const medal = ['🥇', '🥈', '🥉', '4️⃣'][idx] || '';
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 12.5px "Microsoft JhengHei", sans-serif';
      ctx.fillText(`${medal} ${p.displayName || p.hero.name}`, bx + 12, by + 40 + idx * 24);
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'right';
      ctx.fillText(`${pct}%`, bx + boxW - 12, by + 40 + idx * 24);
      ctx.textAlign = 'left';
    });
    ctx.restore();
  }
}

function bindPartyGameEvents() {
  const btnOpen = document.getElementById('btnOpenPartyHub');
  if (btnOpen) btnOpen.addEventListener('click', openPartyHubModal);
  const btnClose = document.getElementById('btnClosePartyHub');
  if (btnClose) btnClose.addEventListener('click', () => {
    document.getElementById('partyHubModal').style.display = 'none';
  });

  const btnSaveSch = document.getElementById('btnSavePartySchedule');
  if (btnSaveSch) {
    btnSaveSch.addEventListener('click', async () => {
      const stEl = document.getElementById('teacherPartySchStatus');
      PARTY_GAMES.forEach((g) => {
        const mEl = document.querySelector(`.party-sch-mode[data-gid="${g.id}"]`);
        const sEl = document.querySelector(`.party-sch-start[data-gid="${g.id}"]`);
        const eEl = document.querySelector(`.party-sch-end[data-gid="${g.id}"]`);
        partySchedule[g.id] = {
          mode: mEl ? mEl.value : 'closed',
          start: sEl ? sEl.value : '',
          end: eEl ? eEl.value : ''
        };
      });
      if (stEl) { stEl.style.color = '#fde047'; stEl.textContent = '⏳ 正在同步派對開放排程至雲端...'; }
      const res = await pushPartyScheduleToCloud();
      renderTeacherPartySchedulePane();
      if (res.ok) {
        if (stEl) { stEl.style.color = '#4ade80'; stEl.textContent = '✅ 已同步雲端！全班平板現在都能看到最新的開放日期與倒數！'; }
        playSfx('win');
        showToast('🎉 派對小遊戲開放排程已發布給全班！', 3000);
      } else {
        if (stEl) { stEl.style.color = '#fb923c'; stEl.textContent = `⚠️ 本機已儲存（雲端同步失敗：${res.error}）`; }
      }
    });
  }

  // 啟動後自動從雲端拉取最新派對排程
  setTimeout(() => { pullPartyScheduleFromCloud(); }, 1200);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindPartyGameEvents);
} else {
  bindPartyGameEvents();
}


/* 🪙 60 秒搶金幣大亂鬥 (Stage 102) */
let coinRushState = { active: false, finished: false, spawnTimer: 0, chestTimer: 12, magnetTimer: 0, myCoins: 0, elapsed: 0 };

function buildPartyCoinRushLevel() {
  inUndergroundSection = false; inUnderwaterSection = false; bossArenaLocked = false; bossIntroDone = true; bossRef = null;
  fireBars = []; castleBridge = null; castleAxe = null; lavaJumpers = []; balanceLifts = []; billBlasters = []; bulletBills = [];
  rainbowBridges = []; miniBots = []; checkpoints = []; activeCheckpoint = null; enemies = []; powerups = []; projectiles = [];
  bossAttacks = []; shockwaves = []; particles = []; floatTexts = [];
  timeLeft = 60;
  coinRushState = { active: true, finished: false, spawnTimer: 0.4, chestTimer: 11, magnetTimer: 0, myCoins: 0, elapsed: 0 };
  pits = [];
  platforms = [
    { x: 220, y: 420, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 820, y: 420, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 520, y: 270, cols: 5, w: 5 * BLOCK_SIZE, h: BLOCK_SIZE }
  ];
  movingPlatforms = [];
  springs = [
    { x: 120,  y: GROUND_Y, w: 48, h: 42, power: -880, compress: 0, isW2Spring: true },
    { x: 1110, y: GROUND_Y, w: 48, h: 42, power: -880, compress: 0, isW2Spring: true }
  ];
  pipes = []; stairs = [];
  blocks = [{ x: 616, y: 170, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, coinRushChest: true }];
  coins = [];
  for (let i = 0; i < 14; i++) {
    const isRed = (i % 5 === 4);
    coins.push({ x: 160 + i * 76, y: 160 + (i % 3) * 115, r: isRed ? 20 : 15, value: isRed ? 5 : 1, isRed, collected: false, bob: i * 0.6 });
  }
}

function updatePartyCoinRush(dt) {
  if (!isCoinRushStage() || !coinRushState.active || coinRushState.finished) return;
  coinRushState.elapsed += dt;
  if (coinRushState.magnetTimer > 0) coinRushState.magnetTimer = Math.max(0, coinRushState.magnetTimer - dt);

  coinRushState.spawnTimer -= dt;
  if (coinRushState.spawnTimer <= 0 && coins.filter((c) => !c.collected).length < 36) {
    coinRushState.spawnTimer = 1.15;
    const isRed = Math.random() < 0.22;
    coins.push({ x: 100 + Math.random() * (VIEW_W - 200), y: 55 + Math.random() * 90, r: isRed ? 21 : 15, value: isRed ? 5 : 1, isRed, collected: false, bob: Math.random() * 6 });
  }

  coinRushState.chestTimer -= dt;
  if (coinRushState.chestTimer <= 0 && blocks.length > 0) {
    coinRushState.chestTimer = 15;
    blocks[0].used = false;
    blocks[0].bumpY = -8;
    addFloatText(blocks[0].x + 24, blocks[0].y - 18, '🎁 黃金答題寶箱重置！快搶頂！', '#fde047');
  }

  const localP = getLocalPlayer() || players[0];
  if (localP && !localP.koPlaying) {
    const pickR = coinRushState.magnetTimer > 0 ? 290 : 54;
    for (const c of coins) {
      if (c.collected) continue;
      const dx = localP.x - c.x, dy = (localP.y - 36) - c.y, dist = Math.hypot(dx, dy);
      if (coinRushState.magnetTimer > 0 && dist < pickR && dist > 1) { c.x += (dx / dist) * 460 * dt; c.y += (dy / dist) * 460 * dt; }
      if (dist < 46) {
        c.collected = true;
        const gain = Math.min(Number(c.value || 1), Math.max(0, 40 - coinRushState.myCoins));
        coinRushState.myCoins += gain; coinCount += gain; score += gain * 120;
        playSfx('coin');
        if (gain > 0) addFloatText(c.x, c.y - 14, c.isRed ? `🔴 +${gain} 紅金幣！` : `🪙 +${gain}`, c.isRed ? '#fb7185' : '#fde047');
      }
    }
  }

  if (timeLeft <= 0) {
    coinRushState.finished = true;
    const championBonus = 15, totalReward = coinRushState.myCoins + championBonus;
    coinCount += championBonus; score += coinRushState.myCoins * 100 + 600;
    if (currentStudent) {
      currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + totalReward;
      saveStudentSession(currentStudent);
      if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
        cloudStudentApi({ action: 'shopSync', account: currentStudent.account, bankCoins: Number(currentStudent.bankCoins || 0), equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : [] }, 6000).catch(() => {});
      }
    }
    playSuccessMusic();
    showEndModal(true, `🪙 60 秒搶金幣大亂鬥結束！本局搶得 ${coinRushState.myCoins} 枚（上限40）＋ 派對加碼 +${championBonus} 幣，共入帳 🪙 +${totalReward} 金幣！`);
  }
}

function drawPartyCoinRushOverlay(nowSec) {
  if (!isCoinRushStage()) return;
  ctx.save();
  for (const c of coins) {
    if (c.collected || !c.isRed) continue;
    const sx = c.x - camX;
    if (sx < -40 || sx > VIEW_W + 40) continue;
    const sy = c.y + Math.sin(nowSec * 4 + c.bob) * 5;
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, c.r + 5 + Math.sin(nowSec * 10) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  const bx = VIEW_W - 244, by = 82;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, 226, 78, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047'; ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🪙 60秒搶金幣大亂鬥', bx + 12, by + 22);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 13px "Microsoft JhengHei", sans-serif';
  ctx.fillText(`本局入袋：${coinRushState.myCoins} / 40 幣`, bx + 12, by + 44);
  ctx.fillStyle = coinRushState.magnetTimer > 0 ? '#4ade80' : '#7dd3fc';
  ctx.fillText(coinRushState.magnetTimer > 0 ? `🧲 超級磁鐵啟動中 ${coinRushState.magnetTimer.toFixed(1)}s！` : '🎁 頂中央寶箱答題吸全場！', bx + 12, by + 65);
  ctx.restore();
}
