/* js/party_games.js — 5 大派對小遊戲開放排程系統 ＋ 🏁 極速跑酷大賽 (Stage 101) */
'use strict';

const PARTY_SCHEDULE_STORAGE_KEY = 'tsps_sunflower_party_schedule_v1';
const PARTY_PARKOUR_STAGE = 101;
const PARTY_COIN_RUSH_STAGE = 102;
const PARTY_FLOOR_LAVA_STAGE = 103;
const PARTY_RELAY_STAGE = 104;
const PARTY_RELAY_FINISH_X = 6400;
const PARTY_BOSS_PINATA_STAGE = 105;
const PARTY_PK_ARENA_STAGE = 106;
const PARTY_MAX_PLAYERS = 20;
const PARTY_VOICE_LIMIT = 4;


/* 👻 遠端隊友半透明化開關（預設開啟：55% 透明度，多人混戰一眼找到自己） */
const GHOST_REMOTE_STORAGE_KEY = 'tsps_sunflower_ghost_remote_v1';
let ghostRemoteTeammates = (() => {
  try {
    const v = localStorage.getItem(GHOST_REMOTE_STORAGE_KEY);
    return v === null ? true : (v !== '0');
  } catch (e) {
    return true;
  }
})();

function updateGhostRemoteHudBtn() {
  const btn = document.getElementById('btnGhostRemoteHud');
  if (!btn) return;
  const hasRemote = !!(typeof onlineCoop !== 'undefined' && onlineCoop.inMatch) || (Array.isArray(players) && players.some((p) => p && p.isRemote));
  btn.style.display = (hasRemote && gameState !== 'menu') ? 'flex' : 'none';
  btn.textContent = ghostRemoteTeammates ? '👻' : '👥';
  btn.title = ghostRemoteTeammates ? '遠端隊友半透明（55%）已開啟，點此恢復實體' : '遠端隊友實體顯示（100%），點此開啟半透明';
  btn.style.borderColor = ghostRemoteTeammates ? '#38bdf8' : '#64748b';
  btn.style.background = ghostRemoteTeammates ? 'rgba(56, 189, 248, 0.28)' : '';
}

function toggleGhostRemoteTeammates() {
  ghostRemoteTeammates = !ghostRemoteTeammates;
  try { localStorage.setItem(GHOST_REMOTE_STORAGE_KEY, ghostRemoteTeammates ? '1' : '0'); } catch (e) {}
  updateGhostRemoteHudBtn();
  playSelectSfx();
  if (typeof showToast === 'function') {
    showToast(
      ghostRemoteTeammates
        ? '👻 已開啟「遠端隊友半透明（55%）」，多人混戰找自己超清楚！'
        : '👥 已關閉半透明，遠端隊友恢復 100% 實體顯示！',
      2400
    );
  }
}

function isMassPartyPerfMode() {
  return Array.isArray(players) && players.length >= 6;
}

function isPartyMassRoom(roomDataOrCount) {
  if (!isPartyStage()) return false;
  const cnt = typeof roomDataOrCount === 'number'
    ? roomDataOrCount
    : (roomDataOrCount && roomDataOrCount.members ? Object.keys(roomDataOrCount.members).length : (onlineCoop.roster ? onlineCoop.roster.length : 0));
  return cnt > PARTY_VOICE_LIMIT;
}

function getRoomMaxPlayers(stageNum) {
  if (Number(stageNum) === PARTY_PK_ARENA_STAGE) return 2;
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
  },
  {
    id: 'pkArena',
    stageNum: PARTY_PK_ARENA_STAGE,
    icon: '🥊',
    name: '向日葵格鬥擂台 (1v1 PK)',
    desc: '快打旋風 2 風格純格鬥爽打！大型主角三戰兩勝，搓出「↓→+攻」波動拳、「→↓→/↑+攻」昇龍拳決一勝負！',
    rewards: '🏆 勝方 +25幣 ｜ 🥊 參賽鼓勵 +12幣',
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
  return Number(st) === PARTY_PARKOUR_STAGE || Number(st) === PARTY_COIN_RUSH_STAGE || Number(st) === PARTY_FLOOR_LAVA_STAGE || Number(st) === PARTY_RELAY_STAGE || Number(st) === PARTY_BOSS_PINATA_STAGE || Number(st) === PARTY_PK_ARENA_STAGE;
}
function isPkArenaStage(st = currentStage) {
  return Number(st) === PARTY_PK_ARENA_STAGE;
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

  bindPkComboBarEvents();
  const btnGhost = document.getElementById('btnGhostRemoteHud');
  if (btnGhost) btnGhost.addEventListener('click', toggleGhostRemoteTeammates);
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
    bestDmg: 0,
    atkCd: 2.3,
    jumpCd: 6.2,
    ultCd: 12.5,
    ultCharging: 0,
    ultBanner: '',
    lastDropFxMs: 0,
    revivePendingTimer: null,
    localDmg: 0,
    cloudDmgSyncAcc: 0,
    cloudDmgMap: {},
    heroMap: {},
    dmgRef: null
  };
  if (typeof onlineCoop !== 'undefined' && onlineCoop.inMatch && onlineCoop.db && onlineCoop.roomCode) {
    try {
      const dRef = onlineCoop.db.ref('rooms/' + onlineCoop.roomCode + '/pinataDmg');
      bossPinataState.dmgRef = dRef;
      if (onlineCoop.isHost) dRef.remove().catch(() => {});
      dRef.off('value');
      dRef.on('value', (snap) => {
        const val = snap.val();
        if (!val || typeof val !== 'object') return;
        const mId = Number(onlineCoop.lastMatchId || 0);
        Object.values(val).forEach((entry) => {
          if (!entry || !entry.name) return;
          if (mId && entry.m && Number(entry.m) !== mId) return;
          const nm = String(entry.name);
          const dmgVal = Math.max(0, Math.round(Number(entry.dmg || 0)));
          bossPinataState.cloudDmgMap[nm] = Math.max(bossPinataState.cloudDmgMap[nm] || 0, dmgVal);
          if (entry.hero) bossPinataState.heroMap[nm] = String(entry.hero);
        });
      });
    } catch (e) {}
  }

  pits = [];
  platforms = [
    { x: 150, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 890, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE }
  ];
  movingPlatforms = [];
  springs = [
    { x: 85,   y: GROUND_Y, w: 48, h: 42, power: -900, compress: 0, isW2Spring: true },
    { x: 1135, y: GROUND_Y, w: 48, h: 42, power: -900, compress: 0, isW2Spring: true }
  ];
  pipes = [];
  stairs = [];
  coins = [];
  blocks = [
    { x: 222, y: 285, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, pinataSupply: true },
    { x: 962, y: 285, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, pinataSupply: true }
  ];

  // 生成「放大 2 倍・會移動跳躍・會攻擊／爆擊／放大招」的巨無霸考卷大魔王！
  const bDef = {
    ...(ENEMY_DEFS.boss || ENEMY_DEFS.bigmonster1),
    name: '巨無霸考卷大魔王',
    tier: 'boss',
    sheetKey: 'bigmonster1',
    w: 150,
    h: 185,
    speed: 135,
    score: 5000
  };
  bossRef = {
    id: 'pinata_boss',
    typeKey: 'boss',
    def: bDef,
    x: 640,
    y: GROUND_Y,
    vx: -130,
    vy: 0,
    w: bDef.w,
    h: bDef.h,
    hp: 99999,
    maxHp: 99999,
    rpgHp: 99999,
    rpgMaxHp: 99999,
    atk: 26,
    defStat: 4,
    facing: -1,
    dead: false,
    dying: false,
    koTimer: 0,
    hitFlash: 0,
    animTime: 0,
    atkAnimTimer: 0,
    superAnimTimer: 0,
    landAnimTimer: 0,
    baseY: GROUND_Y,
    onGround: true,
    isPinata: true,
    pinataScale: 2.0,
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
  if (attacker && attacker.hero && attacker.hero.name) {
    bossPinataState.heroMap[who] = `${attacker.hero.icon || '🌻'} ${attacker.hero.name}`;
  }
  const localP = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
  if (!attacker || attacker === localP || !attacker.isRemote) {
    bossPinataState.localDmg = (bossPinataState.localDmg || 0) + val;
  }

  const pCnt = Math.max(1, Array.isArray(players) ? players.length : 1);
  const dynStep = Math.max(350, pCnt * 170);
  const maxActiveCoins = pCnt >= 6 ? 26 : 48;
  const nowMs = Date.now();
  let droppedThisCall = false;

  while (bossPinataState.totalDmg >= bossPinataState.nextDropAt) {
    bossPinataState.nextDropAt += dynStep;
    const bx = bossRef ? bossRef.x : 640;
    const by = bossRef ? (bossRef.y - bossRef.h * 0.55) : 440;

    let activeCoins = 0;
    for (let i = coins.length - 1; i >= 0; i--) {
      if (coins[i].collected) coins.splice(i, 1);
      else activeCoins++;
    }
    const canAdd = Math.max(0, Math.min(pCnt >= 6 ? 4 : 6, maxActiveCoins - activeCoins));
    for (let i = 0; i < canAdd; i++) {
      coins.push({
        x: Math.max(80, Math.min(VIEW_W - 80, bx + (Math.random() - 0.5) * 340)),
        y: Math.max(170, by - 45 - Math.random() * 140),
        r: 15,
        collected: false,
        bob: Math.random() * 6
      });
    }
    if (powerups.length < (pCnt >= 6 ? 3 : 4)) {
      powerups.push({
        type: Math.random() < 0.55 ? 'fireflower' : 'star',
        x: Math.max(100, Math.min(VIEW_W - 100, bx + (Math.random() - 0.5) * 240)),
        y: by - 60,
        vx: (Math.random() < 0.5 ? -1 : 1) * 95,
        vy: -260,
        r: 20
      });
    }
    droppedThisCall = true;
  }

  if (droppedThisCall && (!bossPinataState.lastDropFxMs || nowMs - bossPinataState.lastDropFxMs >= 1300)) {
    bossPinataState.lastDropFxMs = nowMs;
    const bx = bossRef ? bossRef.x : 640;
    const by = bossRef ? (bossRef.y - bossRef.h * 0.55) : 440;
    playSfx('coin');
    spawnParticles(bx, by, '#fde047', pCnt >= 6 ? 6 : 14, true);
    addFloatText(bx, by - 55, '🪅 噴寶啦！金幣＋道具雨！', '#fde047');
  }
}

function getStudentCurrentAccuracyPct(p = null) {
  // 優先依學生帳號累積答對率，若尚未有紀錄則取本局答對率（最低保底 20%，最高 100%）
  if (currentStudent && Number(currentStudent.totalQ || 0) > 0) {
    const acc = Math.round((Number(currentStudent.correctQ || 0) / Math.max(1, Number(currentStudent.totalQ || 1))) * 100);
    return Math.max(20, Math.min(100, acc));
  }
  if (typeof quizTotalCount !== 'undefined' && quizTotalCount > 0) {
    const acc = Math.round((Number(quizCorrectCount || 0) / Math.max(1, Number(quizTotalCount || 1))) * 100);
    return Math.max(20, Math.min(100, acc));
  }
  return 60;
}

function updatePartyBossPinata(dt) {
  if (!isBossPinataStage() || !bossPinataState.active || bossPinataState.finished) return;
  bossPinataState.elapsed += dt;
  const maxBossAtks = isMassPartyPerfMode() ? 16 : 26;

  // 巨無霸考卷大魔王完整動態 AI（巡邏追擊＋高躍震地＋一般攻擊／爆擊＋超級大招！）
  if (bossRef && !bossRef.dead) {
    bossRef.pinataPhase += dt * 1.6;
    bossRef.animTime = (bossRef.animTime || 0) + dt * 6.5;
    if ((bossRef.atkAnimTimer || 0) > 0) bossRef.atkAnimTimer = Math.max(0, bossRef.atkAnimTimer - dt);
    if ((bossRef.superAnimTimer || 0) > 0) bossRef.superAnimTimer = Math.max(0, bossRef.superAnimTimer - dt);
    if ((bossRef.landAnimTimer || 0) > 0) bossRef.landAnimTimer = Math.max(0, bossRef.landAnimTimer - dt);

    // 1. 蓄力大招狀態（1.5 秒紅字預警 → 釋放「全班考卷大風暴」！）
    if (bossPinataState.ultCharging > 0) {
      bossPinataState.ultCharging -= dt;
      bossRef.vx *= 0.85;
      bossRef.superAnimTimer = Math.max(bossRef.superAnimTimer || 0, 0.25);
      if (bossPinataState.ultCharging <= 0) {
        bossPinataState.ultBanner = '';
        shakeTime = Math.max(shakeTime, 0.34);
        playSfx('ult');
        shockwaves.push({ x: bossRef.x, y: bossRef.y - 110, r: 26, maxR: 320, alpha: 0.95, color: '#ef4444' });
        spawnParticles(bossRef.x, bossRef.y - 110, '#fb923c', isMassPartyPerfMode() ? 8 : 22, true);
        addFloatText(bossRef.x, bossRef.y - 240, '🔥 大魔王超級大招：考卷大風暴！！', '#fb7185');

        const angles = [-2.55, -2.05, -1.57, -1.08, -0.58];
        for (const ang of angles) {
          if (bossAttacks.length >= maxBossAtks) break;
          bossAttacks.push({
            kind: 'midLob',
            attackerName: '巨無霸考卷大魔王',
            x: bossRef.x,
            y: bossRef.y - 130,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 420 - 80,
            r: 20,
            life: 3.4,
            isBossCrit: true,
            customDmg: 38
          });
        }
        for (const wDir of [-1, 1]) {
          if (bossAttacks.length >= maxBossAtks) break;
          bossAttacks.push({
            kind: 'lowWave',
            attackerName: '巨無霸考卷大魔王',
            x: bossRef.x + wDir * 48,
            y: GROUND_Y - 24,
            vx: wDir * 350,
            vy: 0,
            r: 20,
            life: 2.6,
            isBossCrit: false,
            customDmg: 28
          });
        }
      }
    } else {
      // 2. 正常移動＋重力＋跳躍震地
      const prevY = bossRef.y;
      bossRef.vy = (bossRef.vy || 0) + 1250 * dt;
      bossRef.y += bossRef.vy * dt;
      if (bossRef.y >= GROUND_Y) {
        bossRef.y = GROUND_Y;
        if (prevY < GROUND_Y - 20) {
          bossRef.landAnimTimer = 0.25;
          shakeTime = Math.max(shakeTime, 0.22);
          playSfx('stomp');
          shockwaves.push({ x: bossRef.x, y: GROUND_Y - 6, r: 16, maxR: 180, alpha: 0.85, color: '#f97316' });
          for (const wDir of [-1, 1]) {
            if (bossAttacks.length < maxBossAtks) {
              bossAttacks.push({
                kind: 'lowWave',
                attackerName: '巨無霸考卷大魔王',
                x: bossRef.x + wDir * 46,
                y: GROUND_Y - 22,
                vx: wDir * 300,
                vy: 0,
                r: 18,
                life: 2.0,
                customDmg: 24
              });
            }
          }
        }
        bossRef.vy = 0;
        bossRef.onGround = true;
      } else {
        bossRef.onGround = false;
      }

      bossRef.x += bossRef.vx * dt;
      if (bossRef.x < 190) { bossRef.x = 190; bossRef.vx = Math.abs(bossRef.vx || 145); }
      if (bossRef.x > VIEW_W - 190) { bossRef.x = VIEW_W - 190; bossRef.vx = -Math.abs(bossRef.vx || 145); }
      if (Math.abs(bossRef.vx) < 85) bossRef.vx = (bossRef.facing || -1) * 140;
      bossRef.facing = bossRef.vx >= 0 ? 1 : -1;

      // 3. 跳躍重踏冷卻（每 6.5～8.5 秒）
      bossPinataState.jumpCd -= dt;
      if (bossPinataState.jumpCd <= 0 && bossRef.onGround) {
        bossPinataState.jumpCd = 6.5 + Math.random() * 2.2;
        const targetP = getNearestAlivePlayer(bossRef.x);
        if (targetP) {
          bossRef.facing = targetP.x >= bossRef.x ? 1 : -1;
          bossRef.vx = bossRef.facing * 210;
        }
        bossRef.vy = -660;
        bossRef.onGround = false;
        playSfx('jump');
        addFloatText(bossRef.x, bossRef.y - 220, '💢 巨型震地跳！', '#fb923c');
      }

      // 4. 一般攻擊＋22% 機率爆擊（每 2.4～3.3 秒）
      bossPinataState.atkCd -= dt;
      if (bossPinataState.atkCd <= 0 && bossAttacks.length < maxBossAtks) {
        bossPinataState.atkCd = 2.4 + Math.random() * 0.9;
        const targetP = getNearestAlivePlayer(bossRef.x);
        const dir = targetP ? (targetP.x >= bossRef.x ? 1 : -1) : (bossRef.facing || -1);
        bossRef.facing = dir;
        bossRef.atkAnimDur = 0.42;
        bossRef.atkAnimTimer = 0.42;

        const isCrit = Math.random() < 0.22;
        const roll = Math.random();
        const baseDmg = isCrit ? 42 : 24;
        if (roll < 0.36) {
          bossAttacks.push({
            kind: 'lowWave', attackerName: '巨無霸考卷大魔王',
            x: bossRef.x + dir * 55, y: GROUND_Y - 24,
            vx: dir * (isCrit ? 400 : 320), vy: 0, r: isCrit ? 22 : 17, life: 2.6,
            isBossCrit: isCrit, customDmg: baseDmg
          });
        } else if (roll < 0.68) {
          bossAttacks.push({
            kind: 'highSlash', attackerName: '巨無霸考卷大魔王',
            x: bossRef.x + dir * 55, y: GROUND_Y - 82,
            vx: dir * (isCrit ? 410 : 330), vy: 0, r: isCrit ? 22 : 17, life: 2.5,
            isBossCrit: isCrit, customDmg: baseDmg
          });
        } else {
          bossAttacks.push({
            kind: 'hammer', attackerName: '巨無霸考卷大魔王',
            x: bossRef.x + dir * 40, y: bossRef.y - 140,
            vx: dir * (220 + Math.random() * 140), vy: -360, r: isCrit ? 20 : 16, rot: 0, life: 3.2,
            isBossCrit: isCrit, customDmg: baseDmg
          });
        }
        playSfx(isCrit ? 'bossWarn' : 'fireball');
        if (isCrit) {
          addFloatText(bossRef.x, bossRef.y - 230, '💥 魔王爆擊攻擊！！', '#ef4444');
        }
      }

      // 5. 超級大招冷卻（每 13～15 秒蓄力開大）
      bossPinataState.ultCd -= dt;
      if (bossPinataState.ultCd <= 0 && bossRef.onGround) {
        bossPinataState.ultCd = 13.5 + Math.random() * 2.0;
        bossPinataState.ultCharging = 1.5;
        bossPinataState.ultBanner = '⚠️ 巨無霸魔王正在集氣放大招！快跳上高台閃避！';
        bossRef.superAnimDur = 1.6;
        bossRef.superAnimTimer = 1.6;
        playSfx('bossWarn');
      }
    }

    bossRef.hp = 99999;
    bossRef.rpgHp = 99999;
    bossRef.maxHp = 99999;
    bossRef.rpgMaxHp = 99999;
  }

  // 連線模式每 1.0 秒把自己的累積傷害同步到房間 pinataDmg，確保 14～20 人傷害榜精準無漏！
  if (bossPinataState.dmgRef && typeof onlineCoop !== 'undefined' && onlineCoop.inMatch) {
    bossPinataState.cloudDmgSyncAcc = (bossPinataState.cloudDmgSyncAcc || 0) + dt;
    if (bossPinataState.cloudDmgSyncAcc >= 1.0) {
      bossPinataState.cloudDmgSyncAcc = 0;
      const lpD = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
      const myNm = (lpD && (lpD.displayName || (lpD.hero && lpD.hero.name))) || (currentStudent && currentStudent.name) || '向日葵英雄';
      const myHeroTxt = (lpD && lpD.hero) ? `${lpD.hero.icon || '🌻'} ${lpD.hero.name}` : '🌻 向日葵英雄';
      bossPinataState.dmgRef.child(onlineCoop.myUid).set({
        m: Number(onlineCoop.lastMatchId || 0),
        name: myNm,
        hero: myHeroTxt,
        dmg: Math.max(0, Math.round(bossPinataState.localDmg || 0)),
        ts: Date.now()
      }).catch(() => {});
    }
  }

  // 每 12 秒自動補充左右火力補給磚
  if (Math.floor(bossPinataState.elapsed / 12) > Math.floor((bossPinataState.elapsed - dt) / 12)) {
    for (const b of blocks) {
      if (b.pinataSupply) b.used = false;
    }
  }

  if (timeLeft <= 0) {
    bossPinataState.finished = true;
    if (bossPinataState.revivePendingTimer) {
      clearTimeout(bossPinataState.revivePendingTimer);
      bossPinataState.revivePendingTimer = null;
    }
    const localP = getLocalPlayer() || players[0];
    const myName = (localP && (localP.displayName || (localP.hero && localP.hero.name))) || (currentStudent && currentStudent.name) || '向日葵英雄';
    const myHeroTxt = (localP && localP.hero) ? `${localP.hero.icon || '🌻'} ${localP.hero.name}` : '🌻 向日葵英雄';
    bossPinataState.heroMap[myName] = myHeroTxt;

    // 結束時立刻補推一次最終傷害至雲端
    if (bossPinataState.dmgRef && typeof onlineCoop !== 'undefined' && onlineCoop.inMatch) {
      bossPinataState.dmgRef.child(onlineCoop.myUid).set({
        m: Number(onlineCoop.lastMatchId || 0),
        name: myName,
        hero: myHeroTxt,
        dmg: Math.max(0, Math.round(bossPinataState.localDmg || 0)),
        ts: Date.now()
      }).catch(() => {});
    }

    // 合併本機與雲端全班傷害紀錄（確保所有在場玩家都有入榜）
    const mergedMap = { ...bossPinataState.damageMap };
    Object.entries(bossPinataState.cloudDmgMap || {}).forEach(([nm, d]) => {
      mergedMap[nm] = Math.max(mergedMap[nm] || 0, Number(d || 0));
    });
    for (const pl of players) {
      if (!pl) continue;
      const pNm = pl.displayName || (pl.hero && pl.hero.name) || '向日葵英雄';
      if (mergedMap[pNm] === undefined) mergedMap[pNm] = 0;
      if (pl.hero && !bossPinataState.heroMap[pNm]) {
        bossPinataState.heroMap[pNm] = `${pl.hero.icon || '🌻'} ${pl.hero.name}`;
      }
    }
    mergedMap[myName] = Math.max(mergedMap[myName] || 0, Math.round(bossPinataState.localDmg || 0));

    const entries = Object.entries(mergedMap).sort((a, b) => b[1] - a[1]);
    const mergedTotalDmg = Math.max(bossPinataState.totalDmg, entries.reduce((s, x) => s + x[1], 0));
    const mvpName = entries.length ? entries[0][0] : myName;
    const isMvp = (myName === mvpName) && (mergedMap[myName] || 0) > 0;
    const baseCoins = 15;
    const mvpBonus = isMvp ? 30 : 10;
    const totalReward = baseCoins + mvpBonus;
    coinCount += totalReward;
    score += (mergedMap[myName] || 0) * 5 + (isMvp ? 1000 : 300);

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
      `🪅 限時狂扁大魔王結束！全隊總傷害 ${mergedTotalDmg.toLocaleString()}！🏆 傷害 MVP：${mvpName}！獲得 🪙 +${totalReward} 金幣（參加獎 ${baseCoins} ＋ ${isMvp ? 'MVP +30' : '火力獎 +10'}）！`
    );
    renderPinataEndLeaderboard(entries, mergedTotalDmg, myName);
    if (bossPinataState.dmgRef) {
      setTimeout(() => {
        try { if (bossPinataState.dmgRef) bossPinataState.dmgRef.off('value'); } catch (e) {}
      }, 2500);
    }
  }
}


function renderPinataEndLeaderboard(entries, totalDmg, myName) {
  const box = document.getElementById('endPartyRankBox');
  if (!box || !Array.isArray(entries) || !entries.length) return;
  const esc = (s) => (typeof escapeHtml === 'function') ? escapeHtml(String(s || '')) : String(s || '');
  const top3 = entries.slice(0, 3);
  const medals = ['🥇 第 1 名・MVP', '🥈 第 2 名', '🥉 第 3 名'];
  const top3Html = top3.map(([nm, dmg], idx) => {
    const pct = totalDmg > 0 ? Math.round((dmg / totalDmg) * 100) : 0;
    const hTag = (bossPinataState.heroMap && bossPinataState.heroMap[nm]) || '🌻 英雄';
    return `<div class="pinata-top-card r${idx + 1}">
      <div class="pinata-top-medal">${medals[idx]}</div>
      <div class="pinata-top-name">${esc(nm)}${nm === myName ? ' (我)' : ''}</div>
      <div class="pinata-top-hero">${esc(hTag)}</div>
      <div class="pinata-top-dmg">⚔️ ${dmg.toLocaleString()} <span style="font-size:11px;color:#fde047;">(${pct}%)</span></div>
    </div>`;
  }).join('');

  const listHtml = entries.map(([nm, dmg], idx) => {
    const pct = totalDmg > 0 ? Math.round((dmg / totalDmg) * 100) : 0;
    const hTag = (bossPinataState.heroMap && bossPinataState.heroMap[nm]) || '';
    const rkBadge = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
    return `<div class="pinata-rank-row ${nm === myName ? 'is-me' : ''}">
      <span>${rkBadge} <b>${esc(nm)}</b>${nm === myName ? ' <span style="color:#7dd3fc;">(我)</span>' : ''} <span style="font-size:11px;color:#94a3b8;">${esc(hTag)}</span></span>
      <span style="color:#4ade80;white-space:nowrap;">⚔️ ${dmg.toLocaleString()} (${pct}%)</span>
    </div>`;
  }).join('');

  box.innerHTML = `<div class="pinata-rank-title">🏆 本次狂扁大魔王・傷害排行榜（全隊總傷 ${totalDmg.toLocaleString()}）</div>
    <div class="pinata-top3-grid">${top3Html}</div>
    <div class="pinata-rank-list">${listHtml}</div>`;
  box.style.display = 'block';
}

function drawPartyBossPinataOverlay(nowSec) {
  if (!isBossPinataStage()) return;
  ctx.save();
  if (bossRef && !bossRef.dead) {
    const sx = bossRef.x - camX;
    const bossTopH = bossRef.h * BOSS_VISUAL_SCALE * (bossRef.pinataScale || 1.95);
    const sy = Math.max(96, bossRef.y - bossTopH - 16 + Math.sin(nowSec * 6) * 4);
    ctx.font = '900 18px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.fillStyle = bossPinataState.ultCharging > 0 ? '#fb7185' : '#fde047';
    const headTxt = bossPinataState.ultCharging > 0 ? '🔥 巨無霸魔王集氣放大招中！！' : '🪅 巨無霸考卷大魔王・狂扁噴金幣！';
    ctx.strokeText(headTxt, sx, sy);
    ctx.fillText(headTxt, sx, sy);
  }

  if (bossPinataState.ultCharging > 0 && bossPinataState.ultBanner) {
    const pulse = 0.72 + Math.sin(nowSec * 20) * 0.25;
    ctx.fillStyle = `rgba(153, 27, 27, ${pulse})`;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(VIEW_W * 0.5 - 270, 122, 540, 42, 12);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bossPinataState.ultBanner, VIEW_W * 0.5, 149);
  }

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
  const liveMerged = { ...bossPinataState.damageMap };
  Object.entries(bossPinataState.cloudDmgMap || {}).forEach(([nm, d]) => {
    liveMerged[nm] = Math.max(liveMerged[nm] || 0, Number(d || 0));
  });
  const topList = Object.entries(liveMerged).sort((a, b) => b[1] - a[1]).slice(0, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 12px "Microsoft JhengHei", sans-serif';
  const topTxt = topList.length ? topList.map(([nm, d], i) => `${i === 0 ? '🏆' : '🥈'}${nm}:${d}`).join(' ｜ ') : '快用武器與大招攻擊！';
  ctx.fillText(topTxt, bx + 12, by + 68);
  ctx.restore();
}

/* ================================================================
   🥊 Stage 106：向日葵格鬥擂台 (1v1 PK — Street Fighter II 風格)
   純格鬥爽打・大型角色・三戰兩勝 (BO3)・波動拳 (↓→+攻)・昇龍拳 (→↓→/↑+攻)
   ================================================================ */
const PK_MAX_HP = 300;
const PK_LEFT_WALL = 96;
const PK_RIGHT_WALL = VIEW_W - 96;

let pkState = {
  active: false,
  finished: false,
  round: 1,
  wins: [0, 0],
  hp: [PK_MAX_HP, PK_MAX_HP],
  trailHp: [PK_MAX_HP, PK_MAX_HP],
  phase: 'intro', // 'intro' | 'fight' | 'ko' | 'done'
  phaseTimer: 1.8,
  bannerText: 'ROUND 1',
  subBannerText: 'READY...',
  winnerIdx: -1,
  projectiles: [],
  inputHist: [[], []],
  prevDir: ['', ''],
  aiEnabled: false,
  aiDecisionCd: 0.5,
  aiAction: 'idle',
  aiMoveDir: 0
};

function updatePkComboBarVisibility() {
  const bar = document.getElementById('pkComboBar');
  if (!bar) return;
  const show = isPkArenaStage() && gameState === 'playing';
  bar.style.display = show ? 'flex' : 'none';
}

function buildPartyPkArenaLevel() {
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
  pits = [];
  platforms = [];
  movingPlatforms = [];
  springs = [];
  pipes = [];
  stairs = [];
  blocks = [];
  coins = [];

  camX = 0;
  timeLeft = 99;
  pkState = {
    active: true,
    finished: false,
    round: 1,
    wins: [0, 0],
    hp: [PK_MAX_HP, PK_MAX_HP],
    trailHp: [PK_MAX_HP, PK_MAX_HP],
    phase: 'intro',
    phaseTimer: 1.9,
    bannerText: 'ROUND 1',
    subBannerText: 'READY...',
    winnerIdx: -1,
    projectiles: [],
    inputHist: [[], []],
    prevDir: ['', ''],
    aiEnabled: false,
    aiDecisionCd: 0.45,
    aiAction: 'idle',
    aiMoveDir: 0
  };
}

function setupPkArenaFighters() {
  if (!isPkArenaStage() || !Array.isArray(players) || !players.length) return;
  // 若為單人模式且未連線，自動生成 1 位 AI 電腦格鬥家（隨機挑選另一位英雄）
  if (!onlineCoop.inMatch && players.length < 2) {
    const p1Key = players[0] && players[0].hero ? players[0].hero.key : 'hero1';
    const candIdx = [];
    for (let i = 0; i < HEROES.length; i++) {
      if (HEROES[i].key !== p1Key) candIdx.push(i);
    }
    const aiHeroIdx = candIdx.length ? candIdx[Math.floor(Math.random() * candIdx.length)] : 1;
    const aiP = createPlayer(1, aiHeroIdx, `🤖 ${HEROES[aiHeroIdx].name}`);
    aiP.isPkAi = true;
    aiP.cosmetics = { hat: 'hat_headband', back: '', aura: '', style: '' };
    players.push(aiP);
    pkState.aiEnabled = true;
  } else {
    pkState.aiEnabled = false;
  }

  // 只取前兩位作為 1v1 格鬥選手
  if (players.length > 2) players.length = 2;
  // 預先暖機載入波動拳與角色專屬格鬥動作 1×4 精靈圖
  if (typeof getPkProjectileSheet === 'function' && typeof getPkHeroPoseSheet === 'function') {
    for (let i = 0; i < players.length; i++) {
      const hk = players[i] && players[i].hero ? players[i].hero.key : '';
      if (hk) {
        getPkProjectileSheet(hk);
        getPkHeroPoseSheet(hk, 'hadou');
        getPkHeroPoseSheet(hk, 'shoryu');
      }
    }
  }
  resetPkRoundPositions(1);
  updatePkComboBarVisibility();
}

function resetPkRoundPositions(roundNum) {
  pkState.round = roundNum;
  pkState.hp = [PK_MAX_HP, PK_MAX_HP];
  pkState.trailHp = [PK_MAX_HP, PK_MAX_HP];
  pkState.projectiles = [];
  pkState.phase = 'intro';
  pkState.phaseTimer = 1.85;
  pkState.bannerText = `ROUND ${roundNum}`;
  pkState.subBannerText = 'READY...';
  timeLeft = 99;
  camX = 0;

  const spawnXs = [330, VIEW_W - 330];
  const facings = [1, -1];
  for (let i = 0; i < Math.min(2, players.length); i++) {
    const p = players[i];
    if (!p) continue;
    p.x = spawnXs[i];
    p.y = GROUND_Y;
    p.vx = 0;
    p.vy = 0;
    p.facing = facings[i];
    p.onGround = true;
    p.koPlaying = false;
    p.inBubble = false;
    p.crouching = false;
    p.powerState = 1;
    p.visualScale = SCALE_BIG;
    p.targetScale = SCALE_BIG;
    p.hp = PK_MAX_HP;
    p.maxHp = PK_MAX_HP;
    p.invulnTimer = 0.2;
    p.pkHitstun = 0;
    p.pkShoryuTimer = 0;
    p.pkHadouAnimTimer = 0;
    p.pkSpecialCd = 0;
    p.pkBlocking = false;
    if (roundNum === 1) p.energy = 25;
  }
}

function getPkFighterIndex(p) {
  if (!p || !Array.isArray(players)) return 0;
  const idx = players.indexOf(p);
  return idx >= 0 ? idx : 0;
}

function getPkOpponent(p) {
  const idx = getPkFighterIndex(p);
  return players[idx === 0 ? 1 : 0] || null;
}

function recordPkDirectionalInput(p, idx, nowSec) {
  if (!p || p.isRemote || p.isPkAi) return;
  const opp = getPkOpponent(p);
  const pk = playerKeys[p.slot] || { left: false, right: false, up: false, down: false };
  const pj = joyInputs[p.slot] || { x: 0, y: 0 };
  const goLeft = pk.left || pj.x < -0.35;
  const goRight = pk.right || pj.x > 0.35;
  const goDown = pk.down || pj.y > 0.45;
  const goUp = pk.up || pj.y < -0.45;

  const dirToOpp = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  const holdingForward = (dirToOpp === 1 && goRight) || (dirToOpp === -1 && goLeft);
  const holdingBack = (dirToOpp === 1 && goLeft) || (dirToOpp === -1 && goRight);

  // 後退自動格擋（未出招、在地面時生效）
  p.pkBlocking = !!(holdingBack && p.onGround && (p.pkHitstun || 0) <= 0 && (p.pkShoryuTimer || 0) <= 0 && (p.atkAnimTimer || 0) <= 0);

  let code = '';
  if (goDown && holdingForward) code = 'DF';
  else if (goDown) code = 'D';
  else if (holdingForward) code = 'F';
  else if (goUp) code = 'U';
  else if (holdingBack) code = 'B';

  const hist = pkState.inputHist[idx];
  if (code && code !== pkState.prevDir[idx]) {
    hist.push({ code, t: nowSec });
    if (hist.length > 10) hist.shift();
  }
  pkState.prevDir[idx] = code;
  // 清掉超過 0.65 秒的舊輸入
  while (hist.length && nowSec - hist[0].t > 0.65) hist.shift();
}

function detectPkMotion(p, idx, nowSec) {
  const hist = pkState.inputHist[idx] || [];
  const codes = hist.filter((x) => nowSec - x.t <= 0.52).map((x) => x.code);
  const seq = codes.join(',');
  const pk = playerKeys[p.slot] || {};
  const pj = joyInputs[p.slot] || { x: 0, y: 0 };

  // 1. 昇龍拳判定：經典「→ ↓ →」或簡易「按住 ↑ + 攻擊」
  const hasShoryuMotion = /(?:F,D,DF|F,D,F|F,DF,F)/.test(seq);
  const holdingUp = !!(pk.up || pj.y < -0.5);
  if (hasShoryuMotion || holdingUp) return 'shoryuken';

  // 2. 波動拳判定：經典「↓ →」或簡易「按住 ↓ + 攻擊」
  const hasHadouMotion = /(?:D,DF,F|D,F|DF,F)/.test(seq);
  const holdingDown = !!(pk.down || pj.y > 0.5);
  if (hasHadouMotion || holdingDown) return 'hadouken';

  return 'normal';
}

function handlePkAttack(p = players[0]) {
  if (!isPkArenaStage() || !pkState.active || pkState.phase !== 'fight') return;
  if (!p || p.koPlaying || (p.pkHitstun || 0) > 0) return;

  const idx = getPkFighterIndex(p);
  const nowSec = performance.now() * 0.001;
  const moveType = detectPkMotion(p, idx, nowSec);

  if (moveType === 'shoryuken' && (p.pkSpecialCd || 0) <= 0) {
    pkState.inputHist[idx] = [];
    triggerPkShoryuken(p, false);
    return;
  }
  if (moveType === 'hadouken' && (p.pkSpecialCd || 0) <= 0) {
    pkState.inputHist[idx] = [];
    triggerPkHadouken(p, false);
    return;
  }

  // 普通拳腳連擊
  if ((p.meleeCooldown || 0) > 0) return;
  triggerPkNormalPunch(p, false);
}

function handlePkUltimate(p = players[0]) {
  if (!isPkArenaStage() || !pkState.active || pkState.phase !== 'fight') return;
  if (!p || p.koPlaying || (p.pkHitstun || 0) > 0) return;
  if ((p.energy || 0) < 100) {
    showToast(`⚡ 超必殺氣條尚未集滿（目前 ${Math.floor(p.energy || 0)}%）！`, 1400);
    return;
  }
  triggerPkSuper(p, false);
}

function triggerPkNormalPunch(p, fromRemote = false) {
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.meleeCooldown = 0.28;
  p.atkAnimTimer = 0.24;
  playSfx('kick');

  const dims = getPlayerDims(p);
  const hitX = p.x + dir * (dims.w * 0.72 + 44);
  const hitY = p.y - dims.h * 0.55;
  meleeSlashes.push({
    x: hitX, y: hitY, dir, r: 58, life: 0.16, maxLife: 0.16,
    color: p.hero.color || '#fde047'
  });

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'punch', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }

  if (!fromRemote && opp && !opp.koPlaying) {
    const oDims = getPlayerDims(opp);
    const dx = Math.abs(opp.x - hitX);
    const dy = Math.abs((opp.y - oDims.h * 0.5) - hitY);
    if (dx < oDims.w * 0.68 + 52 && dy < oDims.h * 0.65 + 42) {
      applyPkDamage(opp, p, 24, dir * 240, -140, '🥊 連擊命中！');
    }
  }
}

function triggerPkHadouken(p, fromRemote = false) {
  if (!p || pkState.phase !== 'fight') return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.pkSpecialCd = 0.72;
  p.atkAnimTimer = 0.44;
  p.pkHadouAnimTimer = 0.44;
  p.energy = Math.min(100, (p.energy || 0) + 12);

  const dims = getPlayerDims(p);
  const sx = p.x + dir * (dims.w * 0.65 + 22);
  const sy = p.y - dims.h * 0.56;
  pkState.projectiles.push({
    ownerIdx: getPkFighterIndex(p),
    owner: p,
    x: sx,
    y: sy,
    vx: dir * 640,
    r: 34,
    dmg: 36,
    isSuper: false,
    color: '#38bdf8',
    coreColor: '#ffffff',
    life: 2.2,
    fromRemote
  });

  playSfx('fireball');
  shockwaves.push({ x: sx, y: sy, r: 12, maxR: 85, alpha: 0.9, color: '#38bdf8' });
  spawnParticles(sx, sy, '#38bdf8', 16, true);
  addFloatText(p.x, p.y - dims.h - 22, '🌊 波動拳！！', '#38bdf8');

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'hadouken', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }
}

function triggerPkShoryuken(p, fromRemote = false) {
  if (!p || pkState.phase !== 'fight') return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.pkSpecialCd = 0.95;
  p.atkAnimTimer = 0.48;
  p.pkShoryuTimer = 0.44;
  p.pkShoryuHitDone = false;
  p.invulnTimer = Math.max(p.invulnTimer || 0, 0.36);
  p.energy = Math.min(100, (p.energy || 0) + 16);

  if (!p.isRemote) {
    p.vx = dir * 270;
    p.vy = -790;
    p.onGround = false;
  }

  const dims = getPlayerDims(p);
  playSfx('ult');
  shakeTime = 0.16;
  shockwaves.push({ x: p.x, y: p.y - dims.h * 0.5, r: 16, maxR: 120, alpha: 0.95, color: '#fb923c' });
  spawnParticles(p.x, p.y - dims.h * 0.4, '#fb923c', 24, true);
  spawnParticles(p.x, p.y - dims.h * 0.6, '#fde047', 16, true);
  addFloatText(p.x, p.y - dims.h - 26, '🔥 昇龍拳！！', '#fb923c');

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'shoryuken', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }
}

function triggerPkSuper(p, fromRemote = false) {
  if (!p || pkState.phase !== 'fight') return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.energy = 0;
  p.pkSpecialCd = 1.05;
  p.atkAnimTimer = 0.55;
  p.pkHadouAnimTimer = 0.55;
  p.ultBurstTimer = 0.65;

  const dims = getPlayerDims(p);
  const sx = p.x + dir * (dims.w * 0.65 + 26);
  const sy = p.y - dims.h * 0.56;
  pkState.projectiles.push({
    ownerIdx: getPkFighterIndex(p),
    owner: p,
    x: sx,
    y: sy,
    vx: dir * 780,
    r: 62,
    dmg: 74,
    isSuper: true,
    color: p.hero.color || '#c084fc',
    coreColor: '#fde047',
    life: 2.5,
    fromRemote
  });

  playSfx('ult');
  shakeTime = 0.28;
  shockwaves.push({ x: sx, y: sy, r: 22, maxR: 220, alpha: 0.98, color: '#fde047' });
  spawnParticles(sx, sy, '#fde047', 30, true);
  addFloatText(p.x, p.y - dims.h - 32, `⚡ 真・超級波動砲！！`, '#fde047');

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'super', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }
}

function applyPkDamage(victim, attacker, rawDmg, kbX, kbY, hitLabel, fromRemote = false) {
  if (!victim || pkState.phase !== 'fight') return;
  if (!fromRemote && (victim.invulnTimer || 0) > 0) return;

  const vIdx = getPkFighterIndex(victim);
  const aIdx = attacker ? getPkFighterIndex(attacker) : (vIdx === 0 ? 1 : 0);
  const blocked = !!victim.pkBlocking;
  const finalDmg = Math.max(4, Math.round(blocked ? rawDmg * 0.3 : rawDmg));

  pkState.hp[vIdx] = Math.max(0, pkState.hp[vIdx] - finalDmg);
  victim.hp = pkState.hp[vIdx];

  if (!victim.isRemote) {
    victim.vx = blocked ? kbX * 0.35 : kbX;
    if (!blocked && kbY < 0) {
      victim.vy = kbY;
      victim.onGround = false;
    }
    victim.pkHitstun = blocked ? 0.14 : 0.28;
    victim.invulnTimer = blocked ? 0.18 : 0.36;
  }

  if (attacker) {
    attacker.energy = Math.min(100, (attacker.energy || 0) + (blocked ? 8 : 18));
  }
  victim.energy = Math.min(100, (victim.energy || 0) + (blocked ? 10 : 14));

  const vDims = getPlayerDims(victim);
  if (blocked) {
    playSfx('stomp');
    spawnParticles(victim.x, victim.y - vDims.h * 0.55, '#38bdf8', 12, true);
    addFloatText(victim.x, victim.y - vDims.h - 14, `🛡️ 格擋！-${finalDmg}`, '#7dd3fc');
  } else {
    playSfx('bossHit');
    shakeTime = Math.max(shakeTime, rawDmg >= 45 ? 0.24 : 0.14);
    spawnParticles(victim.x, victim.y - vDims.h * 0.55, '#fb7185', 18, true);
    addFloatText(victim.x, victim.y - vDims.h - 16, `${hitLabel} -${finalDmg}`, '#fde047');
  }

  if (!fromRemote && onlineCoop.inMatch) {
    broadcastCoopAction('pkHit', {
      vIdx,
      dmg: finalDmg,
      hpAfter: pkState.hp[vIdx],
      blocked,
      kbX: Math.round(kbX),
      kbY: Math.round(kbY),
      label: hitLabel
    });
  }

  if (pkState.hp[vIdx] <= 0) {
    finishPkRound(aIdx, false);
  }
}

function finishPkRound(winnerIdx, byTimeout = false) {
  if (pkState.phase !== 'fight') return;
  pkState.phase = 'ko';
  pkState.phaseTimer = 2.4;
  pkState.winnerIdx = winnerIdx;
  pkState.wins[winnerIdx] = (pkState.wins[winnerIdx] || 0) + 1;

  const loserIdx = winnerIdx === 0 ? 1 : 0;
  const loser = players[loserIdx];
  const winner = players[winnerIdx];
  if (loser) {
    loser.koPlaying = true;
    loser.vy = -340;
    loser.vx = (loser.x >= (winner ? winner.x : VIEW_W / 2) ? 1 : -1) * 260;
  }

  pkState.bannerText = byTimeout ? 'TIME OVER!' : 'K.O.!!';
  pkState.subBannerText = `${winner ? (winner.displayName || winner.hero.name) : `P${winnerIdx + 1}`} 拿下第 ${pkState.round} 回合！`;
  shakeTime = 0.35;
  playSfx('win');
}

function handleRemotePkAction(ev, actor) {
  if (!isPkArenaStage() || !ev || !actor) return;
  if (ev.type === 'pkMove') {
    if (ev.kind === 'punch') triggerPkNormalPunch(actor, true);
    else if (ev.kind === 'hadouken') triggerPkHadouken(actor, true);
    else if (ev.kind === 'shoryuken') triggerPkShoryuken(actor, true);
    else if (ev.kind === 'super') triggerPkSuper(actor, true);
  } else if (ev.type === 'pkHit') {
    const vIdx = Number(ev.vIdx);
    const victim = players[vIdx];
    if (victim && pkState.phase === 'fight') {
      const targetHp = Math.max(0, Number(ev.hpAfter ?? (pkState.hp[vIdx] - Number(ev.dmg || 15))));
      pkState.hp[vIdx] = Math.min(pkState.hp[vIdx], targetHp);
      victim.hp = pkState.hp[vIdx];
      if (!victim.isRemote) {
        victim.vx = Number(ev.kbX || 0) * (ev.blocked ? 0.35 : 1);
        if (!ev.blocked && Number(ev.kbY || 0) < 0) {
          victim.vy = Number(ev.kbY);
          victim.onGround = false;
        }
        victim.pkHitstun = ev.blocked ? 0.14 : 0.28;
        victim.invulnTimer = ev.blocked ? 0.18 : 0.36;
      }
      const vDims = getPlayerDims(victim);
      addFloatText(victim.x, victim.y - vDims.h - 16, ev.blocked ? `🛡️ 格擋！-${ev.dmg}` : `${ev.label || '💥 命中！'} -${ev.dmg}`, ev.blocked ? '#7dd3fc' : '#fde047');
      playSfx(ev.blocked ? 'stomp' : 'bossHit');
      if (pkState.hp[vIdx] <= 0) {
        finishPkRound(vIdx === 0 ? 1 : 0, false);
      }
    }
  }
}

function updatePkAiFighter(ai, opp, dt) {
  if (!ai || !opp || pkState.phase !== 'fight' || ai.koPlaying) return;
  if ((ai.pkHitstun || 0) > 0) {
    ai.vx *= 0.9;
    return;
  }
  const dist = opp.x - ai.x;
  const absDist = Math.abs(dist);
  const dir = dist >= 0 ? 1 : -1;
  ai.facing = dir;

  pkState.aiDecisionCd -= dt;
  if (pkState.aiDecisionCd <= 0) {
    pkState.aiDecisionCd = 0.28 + Math.random() * 0.32;
    ai.pkBlocking = false;
    const roll = Math.random();

    // 偵測對手波動拳靠近時自動格擋或跳過
    const incoming = pkState.projectiles.find((pr) => pr.owner !== ai && Math.abs(pr.x - ai.x) < 230);
    if (incoming) {
      if (roll < 0.55 && ai.onGround) {
        ai.vy = -660;
        ai.onGround = false;
      } else {
        ai.pkBlocking = true;
        pkState.aiMoveDir = 0;
      }
      return;
    }

    if ((ai.energy || 0) >= 100 && roll < 0.45) {
      triggerPkSuper(ai, false);
      return;
    }

    if (absDist < 155) {
      if (roll < 0.32 && (ai.pkSpecialCd || 0) <= 0) {
        triggerPkShoryuken(ai, false);
      } else if (roll < 0.72) {
        triggerPkNormalPunch(ai, false);
      } else {
        ai.pkBlocking = true;
        pkState.aiMoveDir = -dir;
      }
    } else if (absDist < 420) {
      if (roll < 0.36 && (ai.pkSpecialCd || 0) <= 0) {
        triggerPkHadouken(ai, false);
      } else if (roll < 0.78) {
        pkState.aiMoveDir = dir;
      } else {
        pkState.aiMoveDir = 0;
      }
    } else {
      if (roll < 0.45 && (ai.pkSpecialCd || 0) <= 0) {
        triggerPkHadouken(ai, false);
      } else {
        pkState.aiMoveDir = dir;
      }
    }
  }

  if (ai.onGround && (ai.pkShoryuTimer || 0) <= 0) {
    ai.vx = ai.pkBlocking ? 0 : pkState.aiMoveDir * 255;
  }
}

function updatePartyPkArena(dt) {
  if (!isPkArenaStage() || !pkState.active) return;
  camX = 0;
  updatePkComboBarVisibility();

  // 平滑追蹤紅血延遲條
  for (let i = 0; i < 2; i++) {
    if (pkState.trailHp[i] > pkState.hp[i]) {
      pkState.trailHp[i] = Math.max(pkState.hp[i], pkState.trailHp[i] - 95 * dt);
    } else {
      pkState.trailHp[i] = pkState.hp[i];
    }
  }

  const nowSec = performance.now() * 0.001;

  // 限制雙人在單畫面擂台內並自動面對彼此
  for (let i = 0; i < Math.min(2, players.length); i++) {
    const p = players[i];
    if (!p) continue;
    if (p.x < PK_LEFT_WALL) p.x = PK_LEFT_WALL;
    if (p.x > PK_RIGHT_WALL) p.x = PK_RIGHT_WALL;
    if ((p.pkHitstun || 0) > 0) p.pkHitstun = Math.max(0, p.pkHitstun - dt);
    if ((p.pkSpecialCd || 0) > 0) p.pkSpecialCd = Math.max(0, p.pkSpecialCd - dt);
    if ((p.pkHadouAnimTimer || 0) > 0) p.pkHadouAnimTimer = Math.max(0, p.pkHadouAnimTimer - dt);
    if ((p.pkShoryuTimer || 0) > 0) {
      p.pkShoryuTimer = Math.max(0, p.pkShoryuTimer - dt);
      if (Math.random() < 0.75) {
        spawnParticles(p.x, p.y - 60, Math.random() < 0.5 ? '#fb923c' : '#fde047', 2, true);
      }
      // 昇龍拳上升期間對近身敵人造成強擊！
      const opp = getPkOpponent(p);
      if (!p.isRemote && !p.pkShoryuHitDone && opp && !opp.koPlaying) {
        const dP = getPlayerDims(p);
        const dO = getPlayerDims(opp);
        if (Math.abs(p.x - opp.x) < (dP.w + dO.w) * 0.55 + 48 && Math.abs(p.y - opp.y) < dP.h + 50) {
          p.pkShoryuHitDone = true;
          const pushDir = opp.x >= p.x ? 1 : -1;
          applyPkDamage(opp, p, 48, pushDir * 340, -520, '🔥 昇龍拳重擊！');
        }
      }
    }

    const opp = getPkOpponent(p);
    if (opp && p.onGround && !p.koPlaying && (p.pkShoryuTimer || 0) <= 0) {
      p.facing = opp.x >= p.x ? 1 : -1;
    }

    if (pkState.phase === 'fight') {
      recordPkDirectionalInput(p, i, nowSec);
    } else if (!p.isRemote) {
      p.vx *= 0.82;
    }
  }

  // AI 對手運作
  if (pkState.aiEnabled && players[1] && players[0] && pkState.phase === 'fight') {
    updatePkAiFighter(players[1], players[0], dt);
  }

  // 階段計時器（ROUND INTRO -> FIGHT -> KO -> NEXT ROUND / END）
  if (pkState.phase === 'intro') {
    timeLeft = 99;
    pkState.phaseTimer -= dt;
    if (pkState.phaseTimer <= 0.65) {
      pkState.subBannerText = 'FIGHT!! 🥊';
    }
    if (pkState.phaseTimer <= 0) {
      pkState.phase = 'fight';
      pkState.bannerText = '';
      pkState.subBannerText = '';
      playSfx('powerup');
    }
    return;
  }

  if (pkState.phase === 'ko') {
    pkState.phaseTimer -= dt;
    if (pkState.phaseTimer <= 0) {
      // 三戰兩勝判定
      if (pkState.wins[0] >= 2 || pkState.wins[1] >= 2) {
        pkState.phase = 'done';
        pkState.finished = true;
        updatePkComboBarVisibility();
        const champIdx = pkState.wins[0] >= 2 ? 0 : 1;
        const champ = players[champIdx];
        const localP = getLocalPlayer() || players[0];
        const iWon = (localP === champ);
        const rewardCoins = iWon ? 25 : 12;

        coinCount += rewardCoins;
        score += iWon ? 1600 : 650;
        if (currentStudent) {
          currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + rewardCoins;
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
          `🥊 向日葵格鬥擂台決戰結束！🏆 冠軍：【${champ ? (champ.displayName || champ.hero.name) : '向日葵英雄'}】（比分 ${pkState.wins[0]} : ${pkState.wins[1]}）！獲得格鬥獎勵 🪙 +${rewardCoins} 金幣！`
        );
      } else {
        resetPkRoundPositions(pkState.round + 1);
      }
    }
    return;
  }

  if (pkState.phase !== 'fight') return;

  // 更新波動拳與超必殺能量球
  for (let i = pkState.projectiles.length - 1; i >= 0; i--) {
    const pr = pkState.projectiles[i];
    pr.x += pr.vx * dt;
    pr.life -= dt;
    if (Math.random() < 0.65) {
      spawnParticles(pr.x - Math.sign(pr.vx) * pr.r * 0.6, pr.y + (Math.random() - 0.5) * pr.r, pr.color, 1, false);
    }

    // 波動拳互相對撞抵消！（經典快打旋風波對波！）
    let clashed = false;
    for (let j = i - 1; j >= 0; j--) {
      const other = pkState.projectiles[j];
      if (other.ownerIdx !== pr.ownerIdx && Math.hypot(pr.x - other.x, pr.y - other.y) < pr.r + other.r) {
        if (pr.isSuper && !other.isSuper) {
          pkState.projectiles.splice(j, 1);
          i--;
          spawnParticles(other.x, other.y, '#fde047', 16, true);
        } else if (!pr.isSuper && other.isSuper) {
          clashed = true;
          spawnParticles(pr.x, pr.y, '#fde047', 16, true);
        } else {
          spawnParticles((pr.x + other.x) * 0.5, (pr.y + other.y) * 0.5, '#fde047', 22, true);
          playSfx('stomp');
          pkState.projectiles.splice(i, 1);
          pkState.projectiles.splice(j, 1);
          i--;
          clashed = true;
        }
        break;
      }
    }
    if (clashed) continue;

    // 命中對手判定
    const targetIdx = pr.ownerIdx === 0 ? 1 : 0;
    const target = players[targetIdx];
    if (target && !target.koPlaying) {
      const tDims = getPlayerDims(target);
      const tx = target.x;
      const ty = target.y - tDims.h * 0.5;
      if (Math.abs(pr.x - tx) < tDims.w * 0.55 + pr.r && Math.abs(pr.y - ty) < tDims.h * 0.55 + pr.r) {
        if (!pr.fromRemote) {
          applyPkDamage(
            target,
            pr.owner,
            pr.dmg,
            Math.sign(pr.vx) * (pr.isSuper ? 440 : 290),
            pr.isSuper ? -360 : -180,
            pr.isSuper ? '⚡ 超級波動砲！' : '🌊 波動拳命中！'
          );
        }
        spawnParticles(pr.x, pr.y, pr.color, 20, true);
        pkState.projectiles.splice(i, 1);
        continue;
      }
    }

    if (pr.life <= 0 || pr.x < -80 || pr.x > VIEW_W + 80) {
      pkState.projectiles.splice(i, 1);
    }
  }

  // 時間到依剩餘血量判勝
  if (timeLeft <= 0) {
    const winIdx = pkState.hp[0] >= pkState.hp[1] ? 0 : 1;
    finishPkRound(winIdx, true);
  }
}

function drawPartyPkArenaBg(nowSec) {
  // 經典《快打旋風 2》中華武道街頭夕陽擂台背景
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1e1b4b');
  sky.addColorStop(0.45, '#7c2d12');
  sky.addColorStop(0.82, '#ea580c');
  sky.addColorStop(1, '#fde047');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // 巨大夕陽
  ctx.save();
  const sunG = ctx.createRadialGradient(VIEW_W * 0.5, 290, 20, VIEW_W * 0.5, 290, 150);
  sunG.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
  sunG.addColorStop(0.6, 'rgba(251, 146, 60, 0.55)');
  sunG.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.5, 290, 150, 0, Math.PI * 2);
  ctx.fill();

  // 遠景牌樓屋簷剪影
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(70, 290, 240, GROUND_Y - 290);
  ctx.fillRect(VIEW_W - 310, 270, 240, GROUND_Y - 270);
  // 中央向日葵武道招牌
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(VIEW_W * 0.5 - 165, 195, 330, 56, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 東勢向日葵・天下第一武道會 🥊', VIEW_W * 0.5, 231);

  // 兩排隨風搖曳的大紅燈籠
  for (let i = 0; i < 6; i++) {
    const lx = 130 + i * 204;
    const sway = Math.sin(nowSec * 2.6 + i * 1.1) * 5;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 125); ctx.lineTo(lx + sway, 155); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.ellipse(lx + sway, 174, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 擂台石磚地板
  const floorG = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floorG.addColorStop(0, '#b45309');
  floorG.addColorStop(0.22, '#78350f');
  floorG.addColorStop(1, '#292524');
  ctx.fillStyle = floorG;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 2); ctx.lineTo(VIEW_W, GROUND_Y + 2); ctx.stroke();

  // 透視地磚線
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
  ctx.lineWidth = 2;
  for (let k = -6; k <= 6; k++) {
    ctx.beginPath();
    ctx.moveTo(VIEW_W * 0.5 + k * 90, GROUND_Y + 2);
    ctx.lineTo(VIEW_W * 0.5 + k * 175, VIEW_H);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPartyPkArenaOverlay(nowSec) {
  if (!isPkArenaStage()) return;
  ctx.save();

  // 1. 繪製波動拳與超必殺能量球（優先使用 img/sheets/heroX_hadouken.png 或 pk_hadouken.png 1×4 精靈圖）
  for (const pr of pkState.projectiles) {
    const dir = Math.sign(pr.vx) || 1;
    const ownerHk = (pr.owner && pr.owner.hero) ? pr.owner.hero.key : '';
    const pSheet = (typeof getPkProjectileSheet === 'function') ? getPkProjectileSheet(ownerHk) : null;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (pSheet && pSheet.img && pSheet.frames && pSheet.frames.length) {
      // 剛射出 0.08s 播第 0 幀（匯聚），飛行中交替播放第 1、2 幀（衝擊推進與火焰尾流）
      const maxLife = pr.isSuper ? 2.5 : 2.2;
      const age = Math.max(0, maxLife - pr.life);
      let fIdx = 1;
      if (age < 0.08) fIdx = 0;
      else fIdx = 1 + (Math.floor(nowSec * 14) % Math.min(2, pSheet.frames.length - 1));
      const fr = pSheet.frames[Math.min(pSheet.frames.length - 1, fIdx)] || pSheet.frames[0];
      const drawH = pr.r * (pr.isSuper ? 3.2 : 2.9);
      const drawW = drawH * (fr.sw / Math.max(1, fr.sh));
      ctx.scale(dir, 1);
      if (pr.isSuper) {
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 22;
      }
      ctx.drawImage(pSheet.img, fr.sx, fr.sy, fr.sw, fr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    } else {
      const g = ctx.createRadialGradient(0, 0, pr.r * 0.15, 0, 0, pr.r * 1.45);
      g.addColorStop(0, pr.coreColor);
      g.addColorStop(0.55, pr.color);
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // 氣功尾巴
      ctx.fillStyle = pr.color;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -pr.r * 0.85);
      ctx.lineTo(-dir * pr.r * 2.2, 0);
      ctx.lineTo(0, pr.r * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dir * 4, 0, pr.r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. 繪製雙方格擋盾光與昇龍拳火焰氣場
  for (let i = 0; i < Math.min(2, players.length); i++) {
    const p = players[i];
    if (!p) continue;
    const dims = getPlayerDims(p);
    if (p.pkBlocking) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x + p.facing * 26, p.y - dims.h * 0.55, dims.h * 0.45, -Math.PI * 0.42, Math.PI * 0.42, p.facing < 0);
      ctx.stroke();
      ctx.restore();
    }
    if ((p.pkShoryuTimer || 0) > 0) {
      ctx.save();
      const fg = ctx.createRadialGradient(p.x, p.y - dims.h * 0.6, 10, p.x, p.y - dims.h * 0.6, dims.h * 0.78);
      fg.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.45)');
      fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(p.x, p.y - dims.h * 0.6, dims.h * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. 經典《快打旋風 2》上方雙血條＋中央 KO 倒數＋勝場燈＋雙能量條
  const barW = 430;
  const barH = 28;
  const barY = 74;
  const centerX = VIEW_W * 0.5;
  const leftBarX = centerX - 52 - barW;
  const rightBarX = centerX + 52;

  const drawFighterBar = (idx, bx, alignRight) => {
    const p = players[idx];
    const hpRatio = Math.max(0, Math.min(1, pkState.hp[idx] / PK_MAX_HP));
    const trRatio = Math.max(0, Math.min(1, pkState.trailHp[idx] / PK_MAX_HP));
    const engRatio = Math.max(0, Math.min(1, ((p && p.energy) || 0) / 100));

    // 血條外框
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(bx, barY, barW, barH);
    // 紅色延遲扣血條
    ctx.fillStyle = '#ef4444';
    if (alignRight) ctx.fillRect(bx + barW * (1 - trRatio), barY, barW * trRatio, barH);
    else ctx.fillRect(bx, barY, barW * trRatio, barH);
    // 金黃血條
    const hpGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
    hpGrad.addColorStop(0, '#fef08a');
    hpGrad.addColorStop(0.5, '#facc15');
    hpGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = hpGrad;
    if (alignRight) ctx.fillRect(bx + barW * (1 - hpRatio), barY, barW * hpRatio, barH);
    else ctx.fillRect(bx, barY, barW * hpRatio, barH);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, barY, barW, barH);

    // 能量氣條（下方細條）
    const eY = barY + barH + 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(bx, eY, barW * 0.72, 11);
    const eX = alignRight ? (bx + barW * 0.28) : bx;
    ctx.fillStyle = engRatio >= 1 ? (Math.sin(nowSec * 16) > 0 ? '#fde047' : '#c084fc') : '#38bdf8';
    const eW = (barW * 0.72) * engRatio;
    ctx.fillRect(alignRight ? (bx + barW - eW) : bx, eY, eW, 11);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(eX, eY, barW * 0.72, 11);

    // 角色名字＋勝場星星燈
    const nm = p ? (p.displayName || p.hero.name) : `P${idx + 1}`;
    const stars = '🏆'.repeat(pkState.wins[idx] || 0) + '⚪'.repeat(Math.max(0, 2 - (pkState.wins[idx] || 0)));
    ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.textAlign = alignRight ? 'left' : 'right';
    const textX = alignRight ? bx : (bx + barW);
    const labelStr = alignRight ? `${nm}  ${stars}` : `${stars}  ${nm}`;
    ctx.strokeText(labelStr, textX, barY - 8);
    ctx.fillText(labelStr, textX, barY - 8);
  };

  drawFighterBar(0, leftBarX, true);
  drawFighterBar(1, rightBarX, false);

  // 中央 K.O. 牌＋99秒大金字計時器
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(centerX - 44, barY - 6, 88, 42, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 22px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K.O.', centerX, barY + 23);

  ctx.font = '900 30px "Microsoft JhengHei", sans-serif';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.fillStyle = timeLeft <= 15 ? '#fb7185' : '#fef08a';
  const secStr = String(Math.max(0, Math.ceil(timeLeft))).padStart(2, '0');
  ctx.strokeText(secStr, centerX, barY + 68);
  ctx.fillText(secStr, centerX, barY + 68);

  // 4. 中央大字（ROUND 1 / FIGHT! / K.O.!!）
  if (pkState.bannerText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 68px "Microsoft JhengHei", sans-serif';
    ctx.strokeStyle = '#2a0a06';
    ctx.lineWidth = 10;
    ctx.fillStyle = '#fde047';
    ctx.strokeText(pkState.bannerText, centerX, VIEW_H * 0.44);
    ctx.fillText(pkState.bannerText, centerX, VIEW_H * 0.44);
    if (pkState.subBannerText) {
      ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
      ctx.lineWidth = 6;
      ctx.fillStyle = '#ffffff';
      ctx.strokeText(pkState.subBannerText, centerX, VIEW_H * 0.53);
      ctx.fillText(pkState.subBannerText, centerX, VIEW_H * 0.53);
    }
    ctx.restore();
  }

  ctx.restore();
}

function bindPkComboBarEvents() {
  const getMe = () => getLocalPlayer() || players[0];
  const bH = document.getElementById('btnPkHadouken');
  const bS = document.getElementById('btnPkShoryuken');
  const bU = document.getElementById('btnPkSuper');
  if (bH) {
    bH.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const me = getMe();
      if (me && (me.pkSpecialCd || 0) <= 0) triggerPkHadouken(me, false);
    });
  }
  if (bS) {
    bS.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const me = getMe();
      if (me && (me.pkSpecialCd || 0) <= 0) triggerPkShoryuken(me, false);
    });
  }
  if (bU) {
    bU.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handlePkUltimate(getMe());
    });
  }
}
