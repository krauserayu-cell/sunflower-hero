/* js/party_games.js — 5 大派對小遊戲開放排程系統 ＋ 🏁 極速跑酷大賽 (Stage 101) */
'use strict';

const PARTY_SCHEDULE_STORAGE_KEY = 'tsps_sunflower_party_schedule_v1';
const PARTY_PARKOUR_STAGE = 101;
const PARTY_COIN_RUSH_STAGE = 102;
const PARTY_FLOOR_LAVA_STAGE = 103;
const PARTY_RELAY_STAGE = 104;
const PARTY_RELAY_FINISH_X = 6400;
const PARTY_BOSS_PINATA_STAGE = 105;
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
  return isPartyStage(stageNum) ? PARTY_MAX_PLAYERS : 4;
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
    ready: true
  },
  {
    id: 'relay',
    stageNum: 104,
    icon: '🏃‍♂️',
    name: '4 人大隊接力賽',
    desc: '語音連線團隊合作！每一棒答題交接解鎖下一棒，全隊拚 90 秒破紀錄！',
    rewards: '全隊達標每人 +25幣 ＋ 破紀錄 +15幣',
    ready: true
  },
  {
    id: 'bossPinata',
    stageNum: 105,
    icon: '🪅',
    name: '限時狂扁大魔王',
    desc: '60 秒無壓力爽打巨型考卷魔王，13 位英雄專屬武器火力全開拚傷害 MVP！',
    rewards: '傷害 MVP +30幣 ＋ 參加獎 +15幣',
    ready: true
  }
];

function getDefaultPartySchedule() {
  const def = {};
  PARTY_GAMES.forEach((g) => {
    def[g.id] = {
      mode: 'closed', // 預設關閉，待雲端排程同步後依老師設定開放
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

function applyCloudPartyScheduleVal(val) {
  if (!val || typeof val !== 'object') return;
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
  if (typeof renderCoopRoomUI === 'function' && onlineCoop && onlineCoop.active) {
    renderCoopRoomUI();
  }
}

let partyScheduleWatching = false;
function watchPartyScheduleFromCloud() {
  if (partyScheduleWatching) return;
  try {
    if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
    if (!onlineCoop.db) return;
    partyScheduleWatching = true;
    onlineCoop.db.ref('wardrobes/_party_schedule').on('value', (snap) => {
      applyCloudPartyScheduleVal(snap.val());
    });
  } catch (e) {
    partyScheduleWatching = false;
  }
}

async function pullPartyScheduleFromCloud() {
  try {
    if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
    if (!onlineCoop.db) return;
    watchPartyScheduleFromCloud();
    const snap = await onlineCoop.db.ref('wardrobes/_party_schedule').once('value');
    applyCloudPartyScheduleVal(snap.val());
  } catch (e) {}
}

function getPartyScheduleKey() {
  return PARTY_GAMES.map((g) => (getPartyGameStatus(g.id).open ? '1' : '0')).join('');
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
  return Number(st) === PARTY_PARKOUR_STAGE || Number(st) === PARTY_COIN_RUSH_STAGE || Number(st) === PARTY_FLOOR_LAVA_STAGE || Number(st) === PARTY_RELAY_STAGE || Number(st) === PARTY_BOSS_PINATA_STAGE;
}
function isCoinRushStage(st = currentStage) {
  return Number(st) === PARTY_COIN_RUSH_STAGE;
}
function isFloorLavaStage(st = currentStage) {
  return Number(st) === PARTY_FLOOR_LAVA_STAGE;
}
function isRelayStage(st = currentStage) {
  return Number(st) === PARTY_RELAY_STAGE;
}
function isBossPinataStage(st = currentStage) {
  return Number(st) === PARTY_BOSS_PINATA_STAGE;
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
      if (!getPartyGameStatus(g.id).open && !teacherUnlocked) {
        playSfx('wrong');
        showToast('🔒 此派對小遊戲目前尚未開放喔！', 2400);
        renderPartyHubModal();
        return;
      }
      document.getElementById('partyHubModal').style.display = 'none';
      window._pendingPartyStage = g.stageNum;
      currentStage = g.stageNum;
      unlockAudio();
      resetGame(false);
      enforcePartyPostReset(g.stageNum);
      showToast(`${g.icon} ${g.name} 開跑！衝向大獎！`, 3000);
    });
  });

  grid.querySelectorAll('[data-party-coop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = PARTY_GAMES.find((x) => x.id === btn.dataset.partyCoop);
      if (!g || !g.ready) return;
      if (!getPartyGameStatus(g.id).open && !teacherUnlocked) {
        playSfx('wrong');
        showToast('🔒 此派對小遊戲目前尚未開放喔！', 2400);
        renderPartyHubModal();
        return;
      }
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


/* 🌋 地板不見了！生存大逃殺 (Stage 103) */
let floorLavaState = { active: false, finished: false, elapsed: 0, dropCycle: 3.4, hazardTimer: 1.4, spectator: false, slowTimer: 0, bonus45Awarded: false, tiles: [] };

function buildPartyFloorLavaLevel() {
  inUndergroundSection = false; inUnderwaterSection = false; bossArenaLocked = false; bossIntroDone = true; bossRef = null;
  fireBars = []; castleBridge = null; castleAxe = null; lavaJumpers = []; balanceLifts = []; billBlasters = []; bulletBills = [];
  rainbowBridges = []; miniBots = []; checkpoints = []; activeCheckpoint = null; enemies = []; powerups = []; projectiles = [];
  bossAttacks = []; shockwaves = []; particles = []; floatTexts = [];
  timeLeft = 75;
  floorLavaState = { active: true, finished: false, elapsed: 0, dropCycle: 3.0, hazardTimer: 1.2, spectator: false, slowTimer: 0, bonus45Awarded: false, tiles: [] };
  pits = [{ x1: 0, x2: VIEW_W + 400 }];
  platforms = []; movingPlatforms = []; springs = []; pipes = []; stairs = []; coins = [];

  const rows = [
    { y: 530, xs: [110, 340, 570, 800, 1030] },
    { y: 395, xs: [180, 410, 640, 870, 1060] },
    { y: 265, xs: [260, 490, 720, 950] }
  ];
  rows.forEach((row, rIdx) => {
    row.xs.forEach((x, cIdx) => {
      const tile = { x, y: row.y, w: 156, h: 24, cols: 3, state: 'solid', timer: 0, id: `${rIdx}_${cIdx}` };
      floorLavaState.tiles.push(tile);
      platforms.push(tile);
    });
  });
  blocks = [{ x: 616, y: 120, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, floorLavaCheer: true }];
}

function syncFloorLavaPlatforms() {
  platforms.length = 0;
  for (const t of floorLavaState.tiles) { if (t.state !== 'gone') platforms.push(t); }
}

function updatePartyFloorLava(dt) {
  if (!isFloorLavaStage() || !floorLavaState.active || floorLavaState.finished) return;
  floorLavaState.elapsed += dt;
  if (floorLavaState.slowTimer > 0) floorLavaState.slowTimer = Math.max(0, floorLavaState.slowTimer - dt);

  if (!floorLavaState.bonus45Awarded && floorLavaState.elapsed >= 45) {
    floorLavaState.bonus45Awarded = true;
    coinCount += 10; score += 500; playSfx('powerup');
    addFloatText(VIEW_W * 0.5, 190, '🔥 撐過 45 秒！生存加碼 +10 幣！', '#4ade80');
  }

  let tilesChanged = false;
  for (const t of floorLavaState.tiles) {
    if (t.state === 'warn') {
      t.timer -= dt;
      if (t.timer <= 0) { t.state = 'gone'; t.timer = 4.6; tilesChanged = true; spawnParticles(t.x + t.w * 0.5, t.y + 8, '#ef4444', 10, true); }
    } else if (t.state === 'gone') {
      t.timer -= dt;
      if (t.timer <= 0) { t.state = 'solid'; t.timer = 0; tilesChanged = true; }
    }
  }

  floorLavaState.dropCycle -= dt;
  if (floorLavaState.dropCycle <= 0) {
    floorLavaState.dropCycle = Math.max(1.85, 3.1 - floorLavaState.elapsed * 0.02);
    const solids = floorLavaState.tiles.filter((t) => t.state === 'solid');
    const dropCount = Math.min(solids.length, floorLavaState.elapsed > 35 ? 3 : 2);
    for (let k = 0; k < dropCount; k++) {
      const idx = Math.floor(Math.random() * solids.length);
      const picked = solids.splice(idx, 1)[0];
      if (picked) { picked.state = 'warn'; picked.timer = 1.35; }
    }
  }
  if (tilesChanged) syncFloorLavaPlatforms();

  const spdMult = floorLavaState.slowTimer > 0 ? 0.45 : 1.0;
  floorLavaState.hazardTimer -= dt;
  if (floorLavaState.hazardTimer <= 0 && bossAttacks.length < 24) {
    floorLavaState.hazardTimer = Math.max(0.75, 1.45 - floorLavaState.elapsed * 0.012);
    const fromLeft = Math.random() < 0.5, isHammer = Math.random() < 0.45;
    bossAttacks.push({ kind: isHammer ? 'hammer' : 'castleFire', x: fromLeft ? 40 : VIEW_W - 40, y: 150 + Math.random() * 290, vx: (fromLeft ? 1 : -1) * (230 + Math.random() * 110) * spdMult, vy: isHammer ? -220 * spdMult : 0, r: 15, rot: 0, life: 6.0, attackerName: '生存大逃殺彈幕' });
  }

  const localP = getLocalPlayer() || players[0];
  if (localP && !floorLavaState.spectator && localP.y > VIEW_H - 12) {
    floorLavaState.spectator = true; localP.inBubble = true; localP.bubbleTimer = 999; localP.vx = 0; localP.vy = -120;
    if (blocks.length > 0) blocks[0].used = false;
    playSfx('shrink');
    showToast('👻 你掉進熔岩了！進入觀眾應援模式：跳起頂上方磚塊答題可幫全場降速！', 4000);
  }
  if (localP && floorLavaState.spectator) localP.y = Math.max(195, Math.min(430, localP.y));

  if (timeLeft <= 0) {
    floorLavaState.finished = true;
    const survived = !floorLavaState.spectator, survSec = Math.round(floorLavaState.elapsed);
    const rankCoins = survived ? 30 : (survSec >= 45 ? 20 : 12);
    const bonus45 = floorLavaState.bonus45Awarded ? 10 : 0;
    const totalReward = rankCoins + bonus45;
    coinCount += totalReward; score += survSec * 30 + (survived ? 1200 : 300);
    if (currentStudent) {
      currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + totalReward;
      saveStudentSession(currentStudent);
      if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
        cloudStudentApi({ action: 'shopSync', account: currentStudent.account, bankCoins: Number(currentStudent.bankCoins || 0), equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : [] }, 6000).catch(() => {});
      }
    }
    playSuccessMusic();
    showEndModal(true, `🌋 地板不見了！生存賽結算（撐了 ${survSec} 秒）！獲得 ${rankCoins} 幣${bonus45 ? ` ＋ 45秒加碼 +${bonus45} 幣` : ''}，共入帳 🪙 +${totalReward} 金幣！`);
  }
}

function drawPartyFloorLavaOverlay(nowSec) {
  if (!isFloorLavaStage()) return;
  ctx.save();
  const lavaGrad = ctx.createLinearGradient(0, GROUND_Y + 60, 0, VIEW_H);
  lavaGrad.addColorStop(0, 'rgba(249, 115, 22, 0.85)'); lavaGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = lavaGrad; ctx.fillRect(0, GROUND_Y + 60, VIEW_W, VIEW_H - (GROUND_Y + 60));

  for (const t of floorLavaState.tiles) {
    const sx = t.x - camX;
    if (t.state === 'warn') {
      const blink = 0.45 + Math.sin(nowSec * 28) * 0.4;
      ctx.fillStyle = `rgba(239, 68, 68, ${blink})`; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.fillRect(sx, t.y, t.w, t.h); ctx.strokeRect(sx, t.y, t.w, t.h);
    } else if (t.state === 'gone') {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)'; ctx.setLineDash([8, 6]);
      ctx.strokeRect(sx, t.y, t.w, t.h); ctx.setLineDash([]);
    }
  }

  const bx = VIEW_W - 246, by = 82;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, 228, 78, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fca5a5'; ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🌋 地板不見了！生存賽', bx + 12, by + 22);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 13px "Microsoft JhengHei", sans-serif';
  ctx.fillText(`撐過時間：${floorLavaState.elapsed.toFixed(1)} 秒`, bx + 12, by + 44);
  ctx.fillStyle = floorLavaState.slowTimer > 0 ? '#38bdf8' : (floorLavaState.spectator ? '#fde047' : '#4ade80');
  ctx.fillText(floorLavaState.slowTimer > 0 ? `❄️ 應援降速中 ${floorLavaState.slowTimer.toFixed(1)}s！` : (floorLavaState.spectator ? '👻 觀眾模式：頂磚答題救隊友！' : '🟢 存活中！閃開紅地板！'), bx + 12, by + 65);
  ctx.restore();
}


/* 🏃‍♂️ 4 人大隊接力賽 (Stage 104) */
const PARTY_RELAY_RECORD_KEY = 'tsps_sunflower_relay_best_sec_v1';
let relayState = {
  active: false,
  finished: false,
  legIndex: 0, // 0~3 代表第 1~4 棒
  legGates: [1520, 3120, 4720],
  legCleared: [false, false, false],
  elapsed: 0,
  bestSec: loadRelayBestSec()
};

function loadRelayBestSec() {
  try {
    const v = Number(localStorage.getItem(PARTY_RELAY_RECORD_KEY) || 0);
    return v > 0 ? v : 0;
  } catch (e) {
    return 0;
  }
}

function saveRelayBestSec(sec) {
  try {
    localStorage.setItem(PARTY_RELAY_RECORD_KEY, String(sec));
  } catch (e) {}
}

function buildPartyRelayLevel() {
  inUndergroundSection = false; inUnderwaterSection = false; bossArenaLocked = false; bossIntroDone = true; bossRef = null;
  fireBars = []; castleBridge = null; castleAxe = null; lavaJumpers = []; balanceLifts = []; billBlasters = []; bulletBills = [];
  rainbowBridges = []; miniBots = []; checkpoints = []; activeCheckpoint = null; enemies = []; powerups = []; projectiles = [];
  bossAttacks = []; shockwaves = []; particles = []; floatTexts = [];

  timeLeft = 90;
  relayState = {
    active: true,
    finished: false,
    legIndex: 0,
    legGates: [1520, 3120, 4720],
    legCleared: [false, false, false],
    elapsed: 0,
    bestSec: loadRelayBestSec()
  };

  pits = [
    { x1: 720,  x2: 880 },
    { x1: 2240, x2: 2420 },
    { x1: 3820, x2: 4020 },
    { x1: 5400, x2: 5600 }
  ];
  platforms = [
    { x: 1080, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 2660, y: 400, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 4240, y: 410, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 5820, y: 400, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE }
  ];
  movingPlatforms = [
    { x: 2270, y: 440, w: 120, h: 24, axis: 'x', originX: 2270, originY: 440, range: 65, speed: 2.0, phase: 0 },
    { x: 3860, y: 430, w: 120, h: 24, axis: 'y', originX: 3860, originY: 430, range: 70, speed: 2.1, phase: 1.0 }
  ];
  springs = [
    { x: 650,  y: GROUND_Y, w: 48, h: 42, power: -920, compress: 0, isW2Spring: true },
    { x: 5320, y: GROUND_Y, w: 48, h: 42, power: -950, compress: 0, isW2Spring: true }
  ];
  pipes = [
    { x: 1860, w: 68, h: 96 },
    { x: 3440, w: 68, h: 104 },
    { x: 5040, w: 68, h: 96 }
  ];
  stairs = [];
  coins = [];
  for (let cx = 340; cx < PARTY_RELAY_FINISH_X - 180; cx += 240) {
    coins.push({ x: cx, y: 350 + Math.sin(cx * 0.008) * 70, r: 15, collected: false, bob: cx * 0.01 });
  }

  // 3 座「🏃‍♂️ 接力棒交接磚」（每棒跑到交接區頂磚答題，解鎖下一棒封鎖線！）
  blocks = [
    { x: 1470, y: 330, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, relayLegIdx: 0 },
    { x: 3070, y: 330, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, relayLegIdx: 1 },
    { x: 4670, y: 330, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, relayLegIdx: 2 }
  ];
}

function updatePartyRelay(dt) {
  if (!isRelayStage() || !relayState.active || relayState.finished) return;
  relayState.elapsed += dt;

  // 尚未完成交接的棒次封鎖線，擋住玩家越區偷跑
  for (const p of players) {
    if (!p || p.isRemote || p.koPlaying) continue;
    if (p.y > VIEW_H + 20) {
      const safeX = relayState.legIndex === 0 ? 220 : (relayState.legGates[relayState.legIndex - 1] + 120);
      p.x = safeX;
      p.y = GROUND_Y - 120;
      p.vx = 0;
      p.vy = -220;
      p.invulnTimer = 1.2;
      playSfx('spring');
      addFloatText(p.x, p.y - 30, '🏃‍♂️ 回到本棒起跑線！', '#7dd3fc');
    }
    for (let i = 0; i < relayState.legGates.length; i++) {
      if (!relayState.legCleared[i] && p.x > relayState.legGates[i] + 56) {
        p.x = relayState.legGates[i] + 56;
        p.vx = Math.min(0, p.vx);
      }
    }
  }

  const localP = getLocalPlayer() || players[0];
  if (localP && localP.x >= PARTY_RELAY_FINISH_X) {
    relayState.finished = true;
    const finishSec = Number(relayState.elapsed.toFixed(1));
    const isNewRecord = relayState.bestSec <= 0 || finishSec < relayState.bestSec;
    if (isNewRecord) {
      relayState.bestSec = finishSec;
      saveRelayBestSec(finishSec);
    }
    const baseReward = 25;
    const recordBonus = isNewRecord ? 15 : 0;
    const totalReward = baseReward + recordBonus;
    coinCount += totalReward;
    score += 1800 + Math.round(timeLeft * 25);

    if (currentStudent) {
      currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + totalReward;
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
    playSuccessMusic();
    showEndModal(
      true,
      `🏃‍♂️ 4 人大隊接力賽完賽（耗時 ${finishSec} 秒）！${isNewRecord ? '🏆 刷新班級最快紀錄！' : ''}獲得 🪙 +${totalReward} 金幣（含破紀錄加碼 ${recordBonus} 幣）！`
    );
  }
}

function drawPartyRelayOverlay(nowSec) {
  if (!isRelayStage()) return;
  ctx.save();

  // 繪製 3 道交接封鎖線
  for (let i = 0; i < relayState.legGates.length; i++) {
    const gx = relayState.legGates[i] + 64 - camX;
    if (gx < -80 || gx > VIEW_W + 80) continue;
    const cleared = !!relayState.legCleared[i];
    ctx.strokeStyle = cleared ? 'rgba(74, 222, 128, 0.45)' : 'rgba(250, 204, 21, 0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash(cleared ? [4, 12] : [10, 8]);
    ctx.beginPath();
    ctx.moveTo(gx, 140);
    ctx.lineTo(gx, GROUND_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = cleared ? '#86efac' : '#fde047';
    ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cleared ? `✅ 第${i + 1}棒已交接` : ` Baton 頂磚交接第${i + 2}棒！`, gx, 126 + Math.sin(nowSec * 6 + i) * 3);
  }

  // 終點線
  const fx = PARTY_RELAY_FINISH_X - camX;
  if (fx > -120 && fx < VIEW_W + 120) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#2a0a06';
    ctx.lineWidth = 4;
    ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('🏁 接力終點！', fx + 16, 122);
    ctx.fillText('🏁 接力終點！', fx + 16, 122);
  }

  // 右上角接力棒進度看板
  const bx = VIEW_W - 252, by = 82;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, 234, 80, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7dd3fc'; ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`🏃‍♂️ 4人接力：目前第 ${relayState.legIndex + 1} / 4 棒`, bx + 12, by + 22);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 12.5px "Microsoft JhengHei", sans-serif';
  ctx.fillText(`耗時：${relayState.elapsed.toFixed(1)}s${relayState.bestSec > 0 ? ` ｜ 最佳 ${relayState.bestSec}s` : ''}`, bx + 12, by + 44);
  ctx.fillStyle = '#fde047';
  ctx.fillText('💡 交接區頂問號磚答題解鎖下一棒！', bx + 12, by + 66);
  ctx.restore();
}


/* 🪅 限時狂扁大魔王 (Stage 105) */
let bossPinataState = {
  active: false,
  finished: false,
  elapsed: 0,
  totalDmg: 0,
  nextDropAt: 400,
  dropStep: 400,
  damageMap: {},
  bestDmg: 0
};

function buildPartyBossPinataLevel() {
  inUndergroundSection = false; inUnderwaterSection = false; bossArenaLocked = false; bossIntroDone = true; bossRef = null;
  fireBars = []; castleBridge = null; castleAxe = null; lavaJumpers = []; balanceLifts = []; billBlasters = []; bulletBills = [];
  rainbowBridges = []; miniBots = []; checkpoints = []; activeCheckpoint = null; enemies = []; powerups = []; projectiles = [];
  bossAttacks = []; shockwaves = []; particles = []; floatTexts = [];

  timeLeft = 60;
  bossPinataState = {
    active: true,
    finished: false,
    elapsed: 0,
    totalDmg: 0,
    nextDropAt: 350,
    dropStep: 350,
    damageMap: {},
    bestDmg: 0
  };

  pits = [];
  platforms = [
    { x: 180, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 860, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE }
  ];
  movingPlatforms = [];
  springs = [
    { x: 110,  y: GROUND_Y, w: 48, h: 42, power: -880, compress: 0, isW2Spring: true },
    { x: 1110, y: GROUND_Y, w: 48, h: 42, power: -880, compress: 0, isW2Spring: true }
  ];
  pipes = [];
  stairs = [];
  coins = [];
  blocks = [
    { x: 252, y: 290, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, pinataSupply: true },
    { x: 932, y: 290, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, pinataSupply: true }
  ];

  // 生成超厚血量、無秒殺威脅的「巨型考卷皮納塔魔王」
  const bDef = {
    ...(ENEMY_DEFS.boss || ENEMY_DEFS.bigmonster1),
    name: '巨型考卷皮納塔魔王',
    tier: 'boss',
    sheetKey: 'bigmonster1',
    w: 110,
    h: 130,
    speed: 75,
    score: 5000
  };
  bossRef = {
    id: 'pinata_boss',
    typeKey: 'boss',
    def: bDef,
    x: 640,
    y: GROUND_Y,
    vx: 65,
    vy: 0,
    w: bDef.w,
    h: bDef.h,
    hp: 99999,
    maxHp: 99999,
    rpgHp: 99999,
    rpgMaxHp: 99999,
    atk: 1,
    defStat: 0,
    facing: -1,
    dead: false,
    dying: false,
    koTimer: 0,
    hitFlash: 0,
    animTime: 0,
    baseY: GROUND_Y,
    onGround: true,
    isPinata: true,
    pinataPhase: 0
  };
  enemies.push(bossRef);
  updateBossHud();
}

function recordPinataDamage(dmg, attacker) {
  if (!isBossPinataStage() || !bossPinataState.active || bossPinataState.finished) return;
  const val = Math.max(1, Math.round(Number(dmg || 1)));
  bossPinataState.totalDmg += val;
  const who = (attacker && (attacker.displayName || (attacker.hero && attacker.hero.name))) || '向日葵英雄';
  bossPinataState.damageMap[who] = (bossPinataState.damageMap[who] || 0) + val;

  // 皮納塔每掉一定血量噴出滿地金幣與火焰花！
  while (bossPinataState.totalDmg >= bossPinataState.nextDropAt) {
    bossPinataState.nextDropAt += bossPinataState.dropStep;
    const bx = bossRef ? bossRef.x : 640;
    const by = bossRef ? (bossRef.y - bossRef.h * 0.55) : 440;
    for (let i = 0; i < 6; i++) {
      coins.push({
        x: Math.max(80, Math.min(VIEW_W - 80, bx + (Math.random() - 0.5) * 260)),
        y: Math.max(160, by - 40 - Math.random() * 140),
        r: 15,
        collected: false,
        bob: Math.random() * 6
      });
    }
    if (powerups.length < 4) {
      powerups.push({
        type: Math.random() < 0.55 ? 'fireflower' : 'star',
        x: Math.max(100, Math.min(VIEW_W - 100, bx + (Math.random() - 0.5) * 180)),
        y: by - 60,
        vx: (Math.random() < 0.5 ? -1 : 1) * 95,
        vy: -260,
        r: 20
      });
    }
    playSfx('coin');
    spawnParticles(bx, by, '#fde047', 16, true);
    addFloatText(bx, by - 45, '🪅 噴寶啦！金幣＋道具雨！', '#fde047');
  }
}

function updatePartyBossPinata(dt) {
  if (!isBossPinataStage() || !bossPinataState.active || bossPinataState.finished) return;
  bossPinataState.elapsed += dt;

  // 皮納塔魔王溫和左右彈跳巡迴（不會開大招秒殺玩家，讓學生爽打輸出）
  if (bossRef && !bossRef.dead) {
    bossRef.pinataPhase += dt * 1.4;
    bossRef.x += bossRef.vx * dt;
    if (bossRef.x < 340) { bossRef.x = 340; bossRef.vx = Math.abs(bossRef.vx); bossRef.facing = 1; }
    if (bossRef.x > 940) { bossRef.x = 940; bossRef.vx = -Math.abs(bossRef.vx); bossRef.facing = -1; }
    bossRef.y = GROUND_Y;
    bossRef.hp = 99999;
    bossRef.rpgHp = 99999;
    bossRef.maxHp = 99999;
    bossRef.rpgMaxHp = 99999;
    bossAttacks.length = 0; // 無壓力模式：清空所有危險彈幕
  }

  // 每 12 秒自動補充左右火力補給磚
  if (Math.floor(bossPinataState.elapsed / 12) > Math.floor((bossPinataState.elapsed - dt) / 12)) {
    for (const b of blocks) {
      if (b.pinataSupply) b.used = false;
    }
  }

  if (timeLeft <= 0) {
    bossPinataState.finished = true;
    const entries = Object.entries(bossPinataState.damageMap).sort((a, b) => b[1] - a[1]);
    const mvpName = entries.length ? entries[0][0] : '向日葵英雄';
    const localP = getLocalPlayer() || players[0];
    const myName = (localP && (localP.displayName || (localP.hero && localP.hero.name))) || mvpName;
    const isMvp = (myName === mvpName) && bossPinataState.totalDmg > 0;
    const baseCoins = 15;
    const mvpBonus = isMvp ? 30 : 10;
    const totalReward = baseCoins + mvpBonus;
    coinCount += totalReward;
    score += bossPinataState.totalDmg * 5 + (isMvp ? 1000 : 300);

    if (currentStudent) {
      currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + totalReward;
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
    playSuccessMusic();
    showEndModal(
      true,
      `🪅 限時狂扁大魔王結束！全隊累積傷害 ${bossPinataState.totalDmg}！🏆 傷害 MVP：${mvpName}！獲得 🪙 +${totalReward} 金幣（參加獎 ${baseCoins} ＋ ${isMvp ? 'MVP +30' : '火力獎 +10'}）！`
    );
  }
}

function drawPartyBossPinataOverlay(nowSec) {
  if (!isBossPinataStage()) return;
  ctx.save();
  // 在皮納塔魔王頭頂畫彩色慶典皇冠與「打我噴金幣！」提示
  if (bossRef && !bossRef.dead) {
    const sx = bossRef.x - camX;
    const sy = bossRef.y - bossRef.h - 28 + Math.sin(nowSec * 6) * 5;
    ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#fde047';
    ctx.strokeText('🪅 狂扁皮納塔！噴金幣雨！', sx, sy);
    ctx.fillText('🪅 狂扁皮納塔！噴金幣雨！', sx, sy);
  }

  // 右上角即時傷害排行榜看板
  const bx = VIEW_W - 252, by = 82;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, 234, 88, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fbcfe8';
  ctx.font = '900 13.5px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🪅 限時狂扁大魔王・傷害榜', bx + 12, by + 22);
  ctx.fillStyle = '#fde047';
  ctx.font = '800 13px "Microsoft JhengHei", sans-serif';
  ctx.fillText(`全隊總傷害：${bossPinataState.totalDmg}`, bx + 12, by + 44);
  const topList = Object.entries(bossPinataState.damageMap).sort((a, b) => b[1] - a[1]).slice(0, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 12px "Microsoft JhengHei", sans-serif';
  const topTxt = topList.length ? topList.map(([nm, d], i) => `${i === 0 ? '🏆' : '🥈'}${nm}:${d}`).join(' ｜ ') : '快用武器與大招攻擊！';
  ctx.fillText(topTxt, bx + 12, by + 68);
  ctx.restore();
}


function enforcePartyPostReset(stageNum) {
  const st = Number(stageNum || currentStage);
  if (!isPartyStage(st)) return;
  currentStage = st;
  const durMap = { 101: 90, 102: 60, 103: 75, 104: 90, 105: 60 };
  if (durMap[st]) timeLeft = durMap[st];

  const g = PARTY_GAMES.find((x) => x.stageNum === st);
  const hudStEl = document.getElementById('hudStage') || document.getElementById('hudWorld');
  if (hudStEl && g) {
    hudStEl.textContent = `${g.icon} ${g.name}`;
  }

  // Stage 103 (地板不見了)：確保所有玩家開場穩穩站在底排浮空平台上，不會一開場就掉進熔岩
  if (st === PARTY_FLOOR_LAVA_STAGE && Array.isArray(players)) {
    const safeXs = [188, 418, 648, 878, 1108];
    players.forEach((p, idx) => {
      if (!p) return;
      p.x = safeXs[idx % safeXs.length];
      p.y = 528;
      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
    });
  }
}
