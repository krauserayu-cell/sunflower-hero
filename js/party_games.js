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



/* ================================================================
   🏆 全派對小遊戲通用：雲端成績同步 ＋ 結算「前三名＋全班排位」渲染引擎
   ================================================================ */
const RELAY_TEAMS_META = [
  { id: 0, name: '紅隊', icon: '🔴', color: '#ef4444', bg: 'rgba(239,68,68,0.22)', text: '#fecaca' },
  { id: 1, name: '白隊', icon: '⚪', color: '#f8fafc', bg: 'rgba(248,250,252,0.2)', text: '#ffffff' },
  { id: 2, name: '綠隊', icon: '🟢', color: '#22c55e', bg: 'rgba(34,197,94,0.22)', text: '#bbf7d0' },
  { id: 3, name: '藍隊', icon: '🔵', color: '#38bdf8', bg: 'rgba(56,189,248,0.22)', text: '#bae6fd' },
  { id: 4, name: '黃隊', icon: '🟡', color: '#facc15', bg: 'rgba(250,204,21,0.22)', text: '#fef08a' }
];

function getRelayCustomTeamName(teamIdx, roomDataOverride = null) {
  const meta = RELAY_TEAMS_META[teamIdx % RELAY_TEAMS_META.length] || RELAY_TEAMS_META[0];
  const rd = roomDataOverride || (typeof onlineCoop !== 'undefined' ? onlineCoop.roomData : null);
  const customMap = (rd && rd.relayTeamNames && typeof rd.relayTeamNames === 'object') ? rd.relayTeamNames : null;
  const raw = customMap ? String(customMap[`team_${teamIdx}`] || '').trim() : '';
  return raw ? raw.slice(0, 8) : meta.name;
}

function getRelayTeamMetaBySlot(slotIdx, roomDataOverride = null) {
  const s = Math.max(0, Number(slotIdx || 0));
  const teamIdx = Math.floor(s / 4) % RELAY_TEAMS_META.length;
  const legNum = (s % 4) + 1;
  const base = RELAY_TEAMS_META[teamIdx];
  return {
    teamIdx,
    legNum,
    meta: { ...base, name: getRelayCustomTeamName(teamIdx, roomDataOverride) }
  };
}

let partyScoreSync = {
  stage: 0,
  ref: null,
  map: {},
  acc: 0
};

function initPartyScoreRoom(stageNum) {
  if (partyScoreSync.ref) {
    try { partyScoreSync.ref.off('value'); } catch (e) {}
  }
  partyScoreSync = { stage: Number(stageNum || 0), ref: null, map: {}, acc: 0 };
  if (typeof onlineCoop === 'undefined' || !onlineCoop.inMatch || !onlineCoop.db || !onlineCoop.roomCode) return;
  try {
    const ref = onlineCoop.db.ref(`rooms/${onlineCoop.roomCode}/partyScores/s${stageNum}`);
    partyScoreSync.ref = ref;
    if (onlineCoop.isHost) ref.remove().catch(() => {});
    ref.on('value', (snap) => {
      const val = snap.val();
      if (!val || typeof val !== 'object') return;
      const mId = Number(onlineCoop.lastMatchId || 0);
      Object.entries(val).forEach(([uid, entry]) => {
        if (!entry || !entry.name) return;
        if (mId && entry.m && Number(entry.m) !== mId) return;
        partyScoreSync.map[uid] = entry;
      });
    });
  } catch (e) {}
}

function pushMyPartyScore(stageNum, scoreVal, metricText, extra = {}) {
  if (!partyScoreSync.ref || partyScoreSync.stage !== Number(stageNum)) return;
  if (typeof onlineCoop === 'undefined' || !onlineCoop.inMatch) return;
  const lp = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
  const myNm = (lp && (lp.displayName || (lp.hero && lp.hero.name))) || (currentStudent && currentStudent.name) || '向日葵英雄';
  const myHero = (lp && lp.hero) ? `${lp.hero.icon || '🌻'} ${lp.hero.name}` : '🌻 英雄';
  const payload = {
    m: Number(onlineCoop.lastMatchId || 0),
    uid: onlineCoop.myUid,
    name: myNm,
    hero: myHero,
    score: Number(scoreVal || 0),
    metric: String(metricText || ''),
    ts: Date.now(),
    ...extra
  };
  partyScoreSync.map[onlineCoop.myUid] = payload;
  partyScoreSync.ref.child(onlineCoop.myUid).set(payload).catch(() => {});
}

function assignCompetitionRanks(sortedRows) {
  let prevScore = null;
  let currentRank = 1;
  return sortedRows.map((r, idx) => {
    if (r.rank !== undefined && r.rank !== null) return r;
    const sc = Number(r.score ?? 0);
    if (prevScore !== null && sc < prevScore) {
      currentRank = idx + 1;
    }
    prevScore = sc;
    return { ...r, rank: currentRank };
  });
}

function renderPartyEndLeaderboard(titleText, rawRows, myKey = '', useTiedRanks = false) {
  const box = document.getElementById('endPartyRankBox');
  if (!box || !Array.isArray(rawRows) || !rawRows.length) return;
  const rows = useTiedRanks ? assignCompetitionRanks(rawRows) : rawRows.map((r, idx) => ({ ...r, rank: r.rank || (idx + 1) }));
  const esc = (s) => (typeof escapeHtml === 'function') ? escapeHtml(String(s || '')) : String(s || '');
  const top3 = rows.slice(0, 3);
  const rankMedal = (rk) => rk === 1 ? '🥇 第 1 名・冠軍' : (rk === 2 ? '🥈 第 2 名・亞軍' : (rk === 3 ? '🥉 第 3 名・季軍' : `🏅 第 ${rk} 名`));
  const rankShort = (rk) => rk === 1 ? '🥇 #1' : (rk === 2 ? '🥈 #2' : (rk === 3 ? '🥉 #3' : `#${rk}`));

  const top3Html = top3.map((r, idx) => {
    const isMe = myKey && (r.key === myKey || r.isMe);
    const cardCls = r.rank <= 3 ? `r${r.rank}` : `r${idx + 1}`;
    const borderStyle = r.accentColor ? `border-color:${r.accentColor};` : '';
    return `<div class="pinata-top-card ${cardCls}" style="${borderStyle}">
      <div class="pinata-top-medal">${rankMedal(r.rank)}</div>
      <div class="pinata-top-name">${esc(r.name)}${isMe ? ' (我)' : ''}</div>
      <div class="pinata-top-hero">${esc(r.sub || '')}</div>
      <div class="pinata-top-dmg">${esc(r.metric || '')}</div>
    </div>`;
  }).join('');

  const listHtml = rows.map((r) => {
    const isMe = myKey && (r.key === myKey || r.isMe);
    return `<div class="pinata-rank-row ${isMe ? 'is-me' : ''}">
      <span>${rankShort(r.rank)} <b>${esc(r.name)}</b>${isMe ? ' <span style="color:#7dd3fc;">(我)</span>' : ''} <span style="font-size:11px;color:#94a3b8;">${esc(r.sub || '')}</span></span>
      <span style="color:#4ade80;white-space:nowrap;">${esc(r.metric || '')}</span>
    </div>`;
  }).join('');

  box.innerHTML = `<div class="pinata-rank-title">${esc(titleText)}</div>
    <div class="pinata-top3-grid" style="grid-template-columns:repeat(${Math.min(3, Math.max(1, top3.length))},minmax(0,1fr));">${top3Html}</div>
    <div class="pinata-rank-list">${listHtml}</div>`;
  box.style.display = 'block';
}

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
    name: '向日葵格鬥擂台 (錦標賽)',
    desc: '快打旋風 2 風格隨機分組淘汰賽！全員就緒開戰、贏家晉級、同勝場並列名次，搓出波動拳與昇龍拳奪冠！',
    rewards: '🥇+30幣 ｜ 🥈+24幣 ｜ 🥉+18幣 ｜ 參賽+12幣',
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
  initPartyScoreRoom(PARTY_PARKOUR_STAGE);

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
  const reachedFinish = !!(localP && localP.x >= PARTY_PARKOUR_FINISH_X);
  if (reachedFinish || timeLeft <= 0) {
    partyRaceState.finished = true;
    const myName = (localP && (localP.displayName || (localP.hero && localP.hero.name))) || (currentStudent && currentStudent.name) || '向日葵英雄';
    const distPct = Math.min(100, Math.max(0, Math.round(((localP ? localP.x : 0) / PARTY_PARKOUR_FINISH_X) * 100)));
    const finishSec = Number(partyRaceState.elapsed.toFixed(1));
    const myScore = reachedFinish ? (100000 - Math.round(finishSec * 10)) : distPct;
    const myMetric = reachedFinish ? `🏁 ${finishSec} 秒完賽` : `🏃 進度 ${distPct}%`;
    pushMyPartyScore(PARTY_PARKOUR_STAGE, myScore, myMetric, { finished: reachedFinish, sec: finishSec, pct: distPct });

    const byName = {};
    sorted.forEach((p) => {
      const nm = p.displayName || (p.hero && p.hero.name) || '英雄';
      const pct = Math.min(100, Math.max(0, Math.round((p.x / PARTY_PARKOUR_FINISH_X) * 100)));
      byName[nm] = {
        key: nm, name: nm,
        sub: p.hero ? `${p.hero.icon || '🌻'} ${p.hero.name}` : '🌻 英雄',
        score: pct,
        metric: pct >= 100 ? '🏁 已完賽' : `🏃 進度 ${pct}%`,
        isMe: p === localP
      };
    });
    Object.values(partyScoreSync.map || {}).forEach((e) => {
      if (!e || !e.name) return;
      const prev = byName[e.name];
      if (!prev || Number(e.score || 0) > Number(prev.score || 0)) {
        byName[e.name] = {
          key: e.name, name: e.name, sub: e.hero || '🌻 英雄',
          score: Number(e.score || 0), metric: e.metric || '',
          isMe: e.name === myName
        };
      }
    });
    byName[myName] = {
      key: myName, name: myName,
      sub: (localP && localP.hero) ? `${localP.hero.icon || '🌻'} ${localP.hero.name}` : '🌻 英雄',
      score: myScore, metric: myMetric, isMe: true
    };
    const rows = Object.values(byName).sort((a, b) => b.score - a.score);
    const myRank = Math.max(1, rows.findIndex((r) => r.name === myName) + 1);
    const rankCoins = [30, 20, 15, 10][Math.min(3, myRank - 1)] || 10;
    const rankEmoji = ['🥇', '🥈', '🥉', '🏅'][Math.min(3, myRank - 1)] || '🏅';

    playSuccessMusic();
    coinCount += rankCoins;
    score += Math.max(1, 5 - myRank) * 500 + Math.round(timeLeft * 20);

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

    showEndModal(
      true,
      `${rankEmoji} 極速跑酷大賽・第 ${myRank} 名${reachedFinish ? `完賽（耗時 ${finishSec} 秒）` : `（進度 ${distPct}%）`}！獲得派對獎勵 🪙 +${rankCoins} 金幣！`
    );
    renderPartyEndLeaderboard('🏁 極速跑酷大賽・全班排位榜', rows, myName, true);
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
  initPartyScoreRoom(PARTY_COIN_RUSH_STAGE);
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

  partyScoreSync.acc = (partyScoreSync.acc || 0) + dt;
  if (partyScoreSync.acc >= 1.2) {
    partyScoreSync.acc = 0;
    pushMyPartyScore(PARTY_COIN_RUSH_STAGE, coinRushState.myCoins, `🪙 ${coinRushState.myCoins} 枚`);
  }

  if (timeLeft <= 0) {
    coinRushState.finished = true;
    const myName = (localP && (localP.displayName || (localP.hero && localP.hero.name))) || (currentStudent && currentStudent.name) || '向日葵英雄';
    pushMyPartyScore(PARTY_COIN_RUSH_STAGE, coinRushState.myCoins, `🪙 ${coinRushState.myCoins} 枚`);
    const byName = {};
    for (const pl of players) {
      if (!pl) continue;
      const nm = pl.displayName || (pl.hero && pl.hero.name) || '英雄';
      byName[nm] = { key: nm, name: nm, sub: pl.hero ? `${pl.hero.icon || '🌻'} ${pl.hero.name}` : '🌻 英雄', score: 0, metric: '🪙 0 枚', isMe: pl === localP };
    }
    Object.values(partyScoreSync.map || {}).forEach((e) => {
      if (!e || !e.name) return;
      byName[e.name] = { key: e.name, name: e.name, sub: e.hero || '🌻 英雄', score: Number(e.score || 0), metric: e.metric || `🪙 ${e.score || 0} 枚`, isMe: e.name === myName };
    });
    byName[myName] = { key: myName, name: myName, sub: (localP && localP.hero) ? `${localP.hero.icon || '🌻'} ${localP.hero.name}` : '🌻 英雄', score: coinRushState.myCoins, metric: `🪙 ${coinRushState.myCoins} 枚`, isMe: true };
    const rows = assignCompetitionRanks(Object.values(byName).sort((a, b) => b.score - a.score));
    const myRow = rows.find((r) => r.name === myName);
    const myRank = myRow ? myRow.rank : 1;
    const championBonus = myRank === 1 ? 15 : (myRank <= 3 ? 10 : 5);
    const totalReward = coinRushState.myCoins + championBonus;
    coinCount += championBonus; score += coinRushState.myCoins * 100 + 600;
    if (currentStudent) {
      currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + totalReward;
      saveStudentSession(currentStudent);
      if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
        cloudStudentApi({ action: 'shopSync', account: currentStudent.account, bankCoins: Number(currentStudent.bankCoins || 0), equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : [] }, 6000).catch(() => {});
      }
    }
    playSuccessMusic();
    showEndModal(true, `🪙 60 秒搶金幣大亂鬥結束（第 ${myRank} 名）！本局搶得 ${coinRushState.myCoins} 枚（上限40）＋ 排名加碼 +${championBonus} 幣，共入帳 🪙 +${totalReward} 金幣！`);
    renderPartyEndLeaderboard('🪙 60 秒搶金幣大亂鬥・全班排位榜', rows, myName, true);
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
  initPartyScoreRoom(PARTY_FLOOR_LAVA_STAGE);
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
    floorLavaState.spectator = true;
    floorLavaState.survivedSec = Number(floorLavaState.elapsed.toFixed(1));
    pushMyPartyScore(PARTY_FLOOR_LAVA_STAGE, floorLavaState.survivedSec, `⏱️ 撐過 ${floorLavaState.survivedSec}s`); localP.inBubble = true; localP.bubbleTimer = 999; localP.vx = 0; localP.vy = -120;
    if (blocks.length > 0) blocks[0].used = false;
    playSfx('shrink');
    showToast('👻 你掉進熔岩了！進入觀眾應援模式：跳起頂上方磚塊答題可幫全場降速！', 4000);
  }
  if (localP && floorLavaState.spectator) localP.y = Math.max(195, Math.min(430, localP.y));

  partyScoreSync.acc = (partyScoreSync.acc || 0) + dt;
  if (partyScoreSync.acc >= 1.5 && !floorLavaState.spectator) {
    partyScoreSync.acc = 0;
    const sNow = Number(floorLavaState.elapsed.toFixed(1));
    pushMyPartyScore(PARTY_FLOOR_LAVA_STAGE, sNow, `🟢 存活 ${sNow}s`);
  }

  if (timeLeft <= 0) {
    floorLavaState.finished = true;
    const survived = !floorLavaState.spectator;
    const survSec = survived ? 75 : Math.round(floorLavaState.survivedSec || floorLavaState.elapsed);
    const myScore = survived ? 1000 : Number((floorLavaState.survivedSec || floorLavaState.elapsed).toFixed(1));
    const myMetric = survived ? '👑 全場存活 (75s)' : `⏱️ 撐過 ${survSec} 秒`;
    const myName = (localP && (localP.displayName || (localP.hero && localP.hero.name))) || (currentStudent && currentStudent.name) || '向日葵英雄';
    pushMyPartyScore(PARTY_FLOOR_LAVA_STAGE, myScore, myMetric);

    const byName = {};
    for (const pl of players) {
      if (!pl) continue;
      const nm = pl.displayName || (pl.hero && pl.hero.name) || '英雄';
      const aliveEnd = !pl.inBubble && !pl.koPlaying;
      byName[nm] = { key: nm, name: nm, sub: pl.hero ? `${pl.hero.icon || '🌻'} ${pl.hero.name}` : '🌻 英雄', score: aliveEnd ? 1000 : 10, metric: aliveEnd ? '👑 全場存活 (75s)' : '👻 觀眾應援', isMe: pl === localP };
    }
    Object.values(partyScoreSync.map || {}).forEach((e) => {
      if (!e || !e.name) return;
      byName[e.name] = { key: e.name, name: e.name, sub: e.hero || '🌻 英雄', score: Number(e.score || 0), metric: e.metric || '', isMe: e.name === myName };
    });
    byName[myName] = { key: myName, name: myName, sub: (localP && localP.hero) ? `${localP.hero.icon || '🌻'} ${localP.hero.name}` : '🌻 英雄', score: myScore, metric: myMetric, isMe: true };
    const rows = assignCompetitionRanks(Object.values(byName).sort((a, b) => b.score - a.score));
    const myRow = rows.find((r) => r.name === myName);
    const myRank = myRow ? myRow.rank : 1;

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
    showEndModal(true, `🌋 地板不見了！生存賽第 ${myRank} 名（撐了 ${survSec} 秒）！獲得 ${rankCoins} 幣${bonus45 ? ` ＋ 45秒加碼 +${bonus45} 幣` : ''}，共入帳 🪙 +${totalReward} 金幣！`);
    renderPartyEndLeaderboard('🌋 地板不見了！生存大逃殺・全班排位榜', rows, myName, true);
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


/* 🏃‍♂️ 4 人大隊接力賽 (Stage 104) — 學生自訂隊名・紅白綠藍黃分隊・1→2→3→4棒交棒・隊伍總排名 */
const PARTY_RELAY_RECORD_KEY = 'tsps_sunflower_relay_best_sec_v1';
const RELAY_LEG_STARTS = [180, 1620, 3220, 4820];
const RELAY_LEG_GATES  = [1520, 3120, 4720];

let relayState = {
  active: false,
  finished: false,
  elapsed: 0,
  bestSec: loadRelayBestSec(),
  teams: [],
  myTeamId: 0,
  myLegIdx: 0,
  teamRef: null,
  syncAcc: 0,
  turboTimer: 0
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

  if (relayState && relayState.teamRef) {
    try { relayState.teamRef.off('value'); } catch (e) {}
  }

  timeLeft = 120;
  relayState = {
    active: true,
    finished: false,
    elapsed: 0,
    bestSec: loadRelayBestSec(),
    teams: [],
    myTeamId: 0,
    myLegIdx: 0,
    teamRef: null,
    syncAcc: 0,
    turboTimer: 0
  };

  pits = [
    { x1: 720,  x2: 870 },
    { x1: 2240, x2: 2400 },
    { x1: 3820, x2: 3980 },
    { x1: 5400, x2: 5560 }
  ];
  platforms = [
    { x: 1080, y: 420, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 2660, y: 400, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 4240, y: 410, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE },
    { x: 5820, y: 400, cols: 4, w: 4 * BLOCK_SIZE, h: BLOCK_SIZE }
  ];
  movingPlatforms = [
    { x: 2270, y: 440, w: 120, h: 24, axis: 'x', baseX: 2270, baseY: 440, originX: 2270, originY: 440, range: 60, speed: 2.0, phase: 0 },
    { x: 3860, y: 430, w: 120, h: 24, axis: 'y', baseX: 3860, baseY: 430, originX: 3860, originY: 430, range: 65, speed: 2.1, phase: 1.0 }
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
  for (let cx = 340; cx < PARTY_RELAY_FINISH_X - 180; cx += 260) {
    coins.push({ x: cx, y: 350 + Math.sin(cx * 0.008) * 65, r: 15, collected: false, bob: cx * 0.01 });
  }

  // 3 座「⚡ 答題加速磚」（衝過交接線直接交棒不卡牆，頂磚答對送 5 秒加速衝刺！）
  blocks = [
    { x: 1410, y: 330, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, relayLegIdx: 0 },
    { x: 3010, y: 330, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, relayLegIdx: 1 },
    { x: 4610, y: 330, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: 0, relayLegIdx: 2 }
  ];
}

function setupPartyRelayTeams() {
  if (!isRelayStage() || !Array.isArray(players) || !players.length) return;
  const sortedP = players.slice().sort((a, b) => Number(a.slot || 0) - Number(b.slot || 0));
  const teamsMap = {};

  sortedP.forEach((p, idx) => {
    const teamIdx = Math.floor(idx / 4) % RELAY_TEAMS_META.length;
    const legIdx = idx % 4;
    const baseMeta = RELAY_TEAMS_META[teamIdx];
    const customNm = getRelayCustomTeamName(teamIdx);
    const meta = { ...baseMeta, name: customNm };
    if (!teamsMap[teamIdx]) {
      teamsMap[teamIdx] = {
        id: teamIdx,
        meta,
        members: [],
        memberNames: [],
        leg: 0,
        finished: false,
        finishSec: 0,
        progressX: RELAY_LEG_STARTS[0]
      };
    }
    p.relayTeamId = teamIdx;
    p.relayLegIdx = legIdx;
    p.relayTeamMeta = meta;
    teamsMap[teamIdx].members.push(p);
    teamsMap[teamIdx].memberNames.push(p.displayName || (p.hero && p.hero.name) || `${idx + 1}P`);

    // 依棒次站上各自起跑／待命區！
    p.x = RELAY_LEG_STARTS[legIdx] + (teamIdx * 18);
    p.y = GROUND_Y;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    p.onGround = true;
  });

  relayState.teams = Object.values(teamsMap).sort((a, b) => a.id - b.id);
  const localP = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
  if (localP) {
    relayState.myTeamId = Number(localP.relayTeamId || 0);
    relayState.myLegIdx = Number(localP.relayLegIdx || 0);
    camX = Math.max(0, Math.min(PARTY_RELAY_FINISH_X - VIEW_W + 200, localP.x - VIEW_W * 0.35));
    const myTm = relayState.teams.find((t) => t.id === relayState.myTeamId);
    if (myTm) {
      showToast(
        relayState.myLegIdx === 0
          ? `${myTm.meta.icon} 你是【${myTm.meta.name}・第 1 棒】！全速衝向交接區把接力棒交給隊友！`
          : `${myTm.meta.icon} 你是【${myTm.meta.name}・第 ${relayState.myLegIdx + 1} 棒】！請在接力區待命，等隊友交棒立刻衝刺！`,
        4200
      );
    }
  }

  if (typeof onlineCoop !== 'undefined' && onlineCoop.inMatch && onlineCoop.db && onlineCoop.roomCode) {
    try {
      const tRef = onlineCoop.db.ref(`rooms/${onlineCoop.roomCode}/relayTeams`);
      relayState.teamRef = tRef;
      if (onlineCoop.isHost) tRef.remove().catch(() => {});
      tRef.off('value');
      tRef.on('value', (snap) => {
        const val = snap.val();
        if (!val || typeof val !== 'object') return;
        const mId = Number(onlineCoop.lastMatchId || 0);
        Object.values(val).forEach((remoteT) => {
          if (!remoteT || remoteT.id === undefined) return;
          if (mId && remoteT.m && Number(remoteT.m) !== mId) return;
          const localT = relayState.teams.find((t) => t.id === Number(remoteT.id));
          if (!localT) return;
          const prevLeg = localT.leg;
          if (Number(remoteT.leg || 0) > localT.leg) {
            localT.leg = Number(remoteT.leg);
            if (localT.id === relayState.myTeamId && isLocalPlayerActiveRelayRunner(localT) && prevLeg !== localT.leg) {
              playSfx('powerup');
              const lp = getLocalPlayer() || players[0];
              if (lp) {
                spawnParticles(lp.x, lp.y - 45, '#fde047', 22, true);
                addFloatText(lp.x, lp.y - 95, `🏃‍♂️ 接到接力棒！第 ${localT.leg + 1} 棒出發！`, '#4ade80');
              }
              showToast(`🏃‍♂️ ${localT.meta.icon} ${localT.meta.name} 交棒成功！輪到你（第 ${localT.leg + 1} 棒）衝刺啦！`, 3200);
            }
          }
          if (Number(remoteT.progressX || 0) > localT.progressX) {
            localT.progressX = Number(remoteT.progressX);
          }
          if (remoteT.finished && !localT.finished) {
            localT.finished = true;
            localT.finishSec = Number(remoteT.finishSec || relayState.elapsed.toFixed(1));
            localT.progressX = PARTY_RELAY_FINISH_X;
          }
        });
      });
    } catch (e) {}
  }
}

function isLocalPlayerActiveRelayRunner(team) {
  if (!team || team.finished) return false;
  const localP = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
  if (!localP) return false;
  const memCount = Math.max(1, team.members.length);
  const activeIdx = team.leg % memCount;
  return team.members[activeIdx] === localP;
}

function pushRelayTeamState(team) {
  if (!relayState.teamRef || !team || typeof onlineCoop === 'undefined' || !onlineCoop.inMatch) return;
  relayState.teamRef.child(`team_${team.id}`).set({
    m: Number(onlineCoop.lastMatchId || 0),
    id: team.id,
    leg: team.leg,
    finished: !!team.finished,
    finishSec: Number(team.finishSec || 0),
    progressX: Math.round(team.progressX || 0),
    ts: Date.now()
  }).catch(() => {});
}

function finishPartyRelayMatch(myTeam) {
  if (relayState.finished) return;
  relayState.finished = true;
  const rows = relayState.teams.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishSec - b.finishSec;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return (b.progressX || 0) - (a.progressX || 0);
  }).map((t) => {
    const pct = Math.min(100, Math.round(((t.progressX || 0) / PARTY_RELAY_FINISH_X) * 100));
    const sortScore = t.finished ? (100000 - Math.round(t.finishSec * 10)) : pct;
    return {
      key: `team_${t.id}`,
      name: `${t.meta.icon} ${t.meta.name}`,
      sub: t.memberNames.join('、'),
      score: sortScore,
      metric: t.finished ? `🏁 ${t.finishSec.toFixed(1)} 秒完賽` : `🏃 第 ${Math.min(4, t.leg + 1)} 棒 (${pct}%)`,
      accentColor: t.meta.color,
      isMe: myTeam && t.id === myTeam.id
    };
  });

  const rankedRows = assignCompetitionRanks(rows);
  const myRow = rankedRows.find((r) => r.isMe);
  const myRank = myRow ? myRow.rank : 1;
  const myFinishSec = myTeam && myTeam.finished ? Number(myTeam.finishSec.toFixed(1)) : Number(relayState.elapsed.toFixed(1));
  const isNewRecord = !!(myTeam && myTeam.finished && (relayState.bestSec <= 0 || myFinishSec < relayState.bestSec));
  if (isNewRecord) {
    relayState.bestSec = myFinishSec;
    saveRelayBestSec(myFinishSec);
  }

  const baseReward = myRank === 1 ? 30 : (myRank === 2 ? 22 : (myRank === 3 ? 16 : 12));
  const recordBonus = isNewRecord ? 15 : 0;
  const totalReward = baseReward + recordBonus;
  coinCount += totalReward;
  score += Math.max(1, 5 - myRank) * 600 + Math.round(timeLeft * 20);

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
  const teamLabel = myTeam ? `${myTeam.meta.icon} ${myTeam.meta.name}` : '向日葵隊';
  showEndModal(
    true,
    `🏃‍♂️ 4 人大隊接力賽結束！【${teamLabel}】奪得第 ${myRank} 名${myTeam && myTeam.finished ? `（耗時 ${myFinishSec} 秒）` : ''}！${isNewRecord ? '🏆 刷新班級最快紀錄！' : ''}獲得 🪙 +${totalReward} 金幣！`
  );
  renderPartyEndLeaderboard('🏃‍♂️ 4 人大隊接力賽・各隊名次總排行', rankedRows, myTeam ? `team_${myTeam.id}` : '', true);
  if (relayState.teamRef) {
    setTimeout(() => {
      try { if (relayState.teamRef) relayState.teamRef.off('value'); } catch (e) {}
    }, 2500);
  }
}

function updatePartyRelay(dt) {
  if (!isRelayStage() || !relayState.active || relayState.finished) return;
  relayState.elapsed += dt;
  if (relayState.turboTimer > 0) relayState.turboTimer = Math.max(0, relayState.turboTimer - dt);

  const localP = (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]) || players[0];
  const myTeam = relayState.teams.find((t) => t.id === relayState.myTeamId) || relayState.teams[0];
  if (!localP || !myTeam) return;

  const isActiveRunner = isLocalPlayerActiveRelayRunner(myTeam);

  if (localP.y > VIEW_H + 20) {
    const safeX = RELAY_LEG_STARTS[Math.min(3, isActiveRunner ? myTeam.leg : relayState.myLegIdx)] + 20;
    localP.x = safeX;
    localP.y = GROUND_Y - 120;
    localP.vx = 0;
    localP.vy = -220;
    localP.invulnTimer = 1.2;
    playSfx('spring');
    addFloatText(localP.x, localP.y - 30, '🏃‍♂️ 回到本棒起跑點！', '#7dd3fc');
  }

  if (!isActiveRunner) {
    const holdX = myTeam.leg > relayState.myLegIdx
      ? (RELAY_LEG_GATES[Math.min(2, relayState.myLegIdx)] + 10)
      : (RELAY_LEG_STARTS[Math.min(3, relayState.myLegIdx)] + myTeam.id * 18);
    if (localP.x < holdX - 55) { localP.x = holdX - 55; localP.vx = Math.max(0, localP.vx); }
    if (localP.x > holdX + 55) { localP.x = holdX + 55; localP.vx = Math.min(0, localP.vx); }
  } else {
    if (relayState.turboTimer > 0 && Math.abs(localP.vx) > 20) {
      localP.x += Math.sign(localP.vx) * 115 * dt;
    }
    myTeam.progressX = Math.max(myTeam.progressX, localP.x);

    if (myTeam.leg < 3 && localP.x >= RELAY_LEG_GATES[myTeam.leg]) {
      myTeam.leg += 1;
      playSfx('powerup');
      spawnParticles(localP.x, localP.y - 45, myTeam.meta.color, 20, true);
      addFloatText(localP.x, localP.y - 80, `🏃‍♂️ 交棒成功！第 ${myTeam.leg + 1} 棒接手！`, '#4ade80');
      pushRelayTeamState(myTeam);
    }

    if (myTeam.leg >= 3 && localP.x >= PARTY_RELAY_FINISH_X && !myTeam.finished) {
      myTeam.finished = true;
      myTeam.finishSec = Number(relayState.elapsed.toFixed(1));
      myTeam.progressX = PARTY_RELAY_FINISH_X;
      pushRelayTeamState(myTeam);
    }
  }

  relayState.syncAcc = (relayState.syncAcc || 0) + dt;
  if (relayState.syncAcc >= 0.6 && isActiveRunner) {
    relayState.syncAcc = 0;
    pushRelayTeamState(myTeam);
  }

  if (myTeam.finished || timeLeft <= 0) {
    finishPartyRelayMatch(myTeam);
  }
}

function drawPartyRelayOverlay(nowSec) {
  if (!isRelayStage()) return;
  ctx.save();

  const myTeam = relayState.teams.find((t) => t.id === relayState.myTeamId) || relayState.teams[0];
  const isActiveRunner = isLocalPlayerActiveRelayRunner(myTeam);

  for (let i = 0; i < RELAY_LEG_GATES.length; i++) {
    const gx = RELAY_LEG_GATES[i] - camX;
    if (gx < -90 || gx > VIEW_W + 90) continue;
    const cleared = !!(myTeam && myTeam.leg > i);
    ctx.strokeStyle = cleared ? 'rgba(74, 222, 128, 0.5)' : 'rgba(250, 204, 21, 0.92)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(gx, 145);
    ctx.lineTo(gx, GROUND_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = cleared ? '#86efac' : '#fde047';
    ctx.font = '900 14px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cleared ? `✅ 第${i + 1}→${i + 2}棒已交接` : `🏃‍♂️ 第${i + 1}→${i + 2}棒交接線`, gx, 132 + Math.sin(nowSec * 6 + i) * 3);
  }

  const fx = PARTY_RELAY_FINISH_X - camX;
  if (fx > -120 && fx < VIEW_W + 120) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#2a0a06';
    ctx.lineWidth = 4;
    ctx.font = '900 24px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('🏁 大隊接力終點！', fx + 16, 122);
    ctx.fillText('🏁 大隊接力終點！', fx + 16, 122);
  }

  for (const t of relayState.teams) {
    const activeMember = t.members[t.leg % Math.max(1, t.members.length)];
    for (const pl of t.members) {
      if (!pl || pl.koPlaying) continue;
      const sx = pl.x - camX;
      if (sx < -60 || sx > VIEW_W + 60) continue;
      const hasBaton = !t.finished && pl === activeMember;
      if (hasBaton) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(sx, pl.y - 44, 34 + Math.sin(nowSec * 12) * 3, 46, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = '900 12px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      const tag = `${t.meta.icon}${t.meta.name}${pl.relayLegIdx + 1}棒${hasBaton ? '⚡持棒' : ''}`;
      const tw = ctx.measureText(tag).width + 12;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = t.meta.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx - tw / 2, pl.y - 118, tw, 20, 999);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = t.meta.text;
      ctx.fillText(tag, sx, pl.y - 104);
    }
  }

  if (myTeam) {
    const bannerTxt = isActiveRunner
      ? `${myTeam.meta.icon} 【${myTeam.meta.name}・第 ${myTeam.leg + 1} 棒】⚡ 輪到你持棒衝刺！衝過交接線交棒！`
      : (myTeam.leg > relayState.myLegIdx
        ? `${myTeam.meta.icon} 【${myTeam.meta.name}】✅ 你已交棒完成！目前第 ${Math.min(4, myTeam.leg + 1)} 棒衝刺中！`
        : `${myTeam.meta.icon} 【${myTeam.meta.name}・第 ${relayState.myLegIdx + 1} 棒】⏳ 待命中！等第 ${myTeam.leg + 1} 棒隊友交棒！`);
    ctx.font = '900 14.5px "Microsoft JhengHei", sans-serif';
    const bw = Math.min(VIEW_W - 40, ctx.measureText(bannerTxt).width + 32);
    ctx.fillStyle = isActiveRunner ? 'rgba(21, 128, 61, 0.9)' : 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = myTeam.meta.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(VIEW_W * 0.5 - bw / 2, 118, bw, 32, 999);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(bannerTxt, VIEW_W * 0.5, 139);
  }

  const teamsSorted = relayState.teams.slice().sort((a, b) => (b.progressX || 0) - (a.progressX || 0));
  const rowH = 20;
  const boxH = 34 + teamsSorted.length * rowH;
  const bx = VIEW_W - 246, by = 82;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, 228, boxH, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7dd3fc'; ctx.font = '900 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`🏃‍♂️ 各隊接力排名 (${relayState.elapsed.toFixed(1)}s)`, bx + 12, by + 20);
  teamsSorted.forEach((t, i) => {
    const pct = Math.min(100, Math.round(((t.progressX || 0) / PARTY_RELAY_FINISH_X) * 100));
    ctx.fillStyle = t.id === relayState.myTeamId ? '#fde047' : '#f8fafc';
    ctx.font = '800 12px "Microsoft JhengHei", sans-serif';
    ctx.fillText(`${i + 1}. ${t.meta.icon}${t.meta.name} ${t.finished ? `🏁${t.finishSec}s` : `第${Math.min(4, t.leg + 1)}棒 ${pct}%`}`, bx + 12, by + 40 + i * rowH);
  });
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
  const nowMsInit = Date.now();
  bossPinataState = {
    active: true,
    finished: false,
    elapsed: 0,
    totalDmg: 0,
    nextDropAt: 350,
    dropStep: 350,
    damageMap: {},
    bestDmg: 0,
    atkCd: 1.4,
    jumpCd: 4.5,
    ultCd: 9.2,
    ultCharging: 0,
    ultBanner: '',
    aoeCd: 4.2,
    aoeCharging: 0,
    aoeRadius: 270,
    ultMiniBanner: null,
    lastDropFxMs: 0,
    revivePendingTimer: null,
    localDmg: 0,
    cloudDmgSyncAcc: 0,
    cloudDmgMap: {},
    heroMap: {},
    dmgRef: null,
    metaRef: null,
    endAtMs: nowMsInit + 60000,
    endMyName: ''
  };
  if (typeof onlineCoop !== 'undefined' && onlineCoop.inMatch && onlineCoop.db && onlineCoop.roomCode) {
    try {
      const mId = Number(onlineCoop.lastMatchId || 0);
      // ⏱️ 全班統一絕對結束時間戳（pinataMeta.endAtMs），徹底消除掉幀造成的結束時間差！
      const mRef = onlineCoop.db.ref('rooms/' + onlineCoop.roomCode + '/pinataMeta');
      bossPinataState.metaRef = mRef;
      if (onlineCoop.isHost) {
        const hostEndAt = Date.now() + 60500;
        bossPinataState.endAtMs = hostEndAt;
        mRef.set({ m: mId, endAtMs: hostEndAt }).catch(() => {});
      }
      mRef.off('value');
      mRef.on('value', (snap) => {
        const mv = snap.val();
        if (!mv || typeof mv !== 'object') return;
        if (mId && mv.m && Number(mv.m) !== mId) return;
        const srvEnd = Number(mv.endAtMs || 0);
        if (srvEnd > 0) {
          bossPinataState.endAtMs = srvEnd;
          if (!bossPinataState.finished) {
            timeLeft = Math.max(0, (srvEnd - Date.now()) / 1000);
          }
        }
      });

      const dRef = onlineCoop.db.ref('rooms/' + onlineCoop.roomCode + '/pinataDmg');
      bossPinataState.dmgRef = dRef;
      if (onlineCoop.isHost) dRef.remove().catch(() => {});
      dRef.off('value');
      dRef.on('value', (snap) => {
        const val = snap.val();
        if (!val || typeof val !== 'object') return;
        Object.values(val).forEach((entry) => {
          if (!entry || !entry.name) return;
          if (mId && entry.m && Number(entry.m) !== mId) return;
          const nm = String(entry.name);
          const dmgVal = Math.max(0, Math.round(Number(entry.dmg || 0)));
          bossPinataState.cloudDmgMap[nm] = Math.max(bossPinataState.cloudDmgMap[nm] || 0, dmgVal);
          if (entry.hero) bossPinataState.heroMap[nm] = String(entry.hero);
        });
        // 🏆 結算後持續即時收斂：只要有同學剛送達最終傷害，立刻重排刷新結算榜，確保 16 人 100% 一致！
        if (bossPinataState.finished && typeof refreshPinataEndLeaderboardLive === 'function') {
          refreshPinataEndLeaderboardLive();
        }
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
  let dmgMult = 1.0;
  if (attacker && !attacker.isRemote && typeof getEquippedPartyWeapon === 'function') {
    const wpn = getEquippedPartyWeapon();
    if (wpn && wpn.pinataDmgMult > 1) dmgMult = wpn.pinataDmgMult;
  }
  const val = Math.max(1, Math.round(Number(dmg || 1) * dmgMult));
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
  if (bossPinataState.ultMiniBanner) {
    bossPinataState.ultMiniBanner.timer -= dt;
    if (bossPinataState.ultMiniBanner.timer <= 0) bossPinataState.ultMiniBanner = null;
  }
  const maxBossAtks = isMassPartyPerfMode() ? 16 : 30;

  // 巨無霸考卷大魔王完整動態 AI（巡邏追擊＋高躍震地＋一般攻擊／爆擊＋超級大招！）
  if (bossRef && !bossRef.dead) {
    bossRef.pinataPhase += dt * 1.6;
    bossRef.animTime = (bossRef.animTime || 0) + dt * 6.5;
    if ((bossRef.atkAnimTimer || 0) > 0) bossRef.atkAnimTimer = Math.max(0, bossRef.atkAnimTimer - dt);
    if ((bossRef.superAnimTimer || 0) > 0) bossRef.superAnimTimer = Math.max(0, bossRef.superAnimTimer - dt);
    if ((bossRef.landAnimTimer || 0) > 0) bossRef.landAnimTimer = Math.max(0, bossRef.landAnimTimer - dt);

    // 0. 💥 全新近身反制高傷範圍技：魔王怒氣爆震（1.15 秒紅圈蓄力 → 270px 內沒逃開直接炸飛扣 125 血！）
    if (bossPinataState.aoeCharging > 0) {
      bossPinataState.aoeCharging -= dt;
      bossRef.vx *= 0.80;
      bossRef.superAnimTimer = Math.max(bossRef.superAnimTimer || 0, 0.25);
      if (bossPinataState.aoeCharging <= 0) {
        bossPinataState.ultBanner = '';
        const aoeR = bossPinataState.aoeRadius || 270;
        const cx = bossRef.x;
        const cy = bossRef.y - 75;
        shakeTime = Math.max(shakeTime, 0.42);
        flashAlpha = Math.max(flashAlpha, 0.40);
        playSfx('ult');
        shockwaves.push({ x: cx, y: cy, r: 24, maxR: aoeR, alpha: 0.96, color: '#ef4444' });
        shockwaves.push({ x: cx, y: cy, r: 12, maxR: aoeR * 0.72, alpha: 0.90, color: '#fde047' });
        spawnParticles(cx, cy, '#ef4444', isMassPartyPerfMode() ? 10 : 24, true);
        addFloatText(cx, bossRef.y - 245, '💥 魔王怒氣爆震！！貼太近全炸飛！', '#ef4444');
        const localP = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
        if (localP && !localP.koPlaying && (localP.spTimer || 0) <= 0) {
          const dist = Math.hypot(localP.x - cx, (localP.y - 40) - cy);
          if (dist <= aoeR) {
            const wpnAoe = (typeof getEquippedPartyWeapon === 'function') ? getEquippedPartyWeapon() : null;
            if (wpnAoe && wpnAoe.pinataAoeShield && !localP._aegisAoEShieldUsed) {
              localP._aegisAoEShieldUsed = true;
              localP.invulnTimer = Math.max(localP.invulnTimer || 0, 1.4);
              playSfx('powerup');
              shockwaves.push({ x: localP.x, y: localP.y - 44, r: 16, maxR: 135, alpha: 0.95, color: '#38bdf8' });
              addFloatText(localP.x, localP.y - 96, '🛡️ 霸王免傷盾完美抵擋大魔王爆震！', '#7dd3fc');
              showToast('🛡️ 神兵【霸王免傷盾】觸發！完美抵擋 1 次大魔王紅圈怒氣爆震！', 2600);
            } else {
              const kbDir = localP.x < cx ? -1 : 1;
              localP.vx = kbDir * 560;
              localP.vy = -560;
              localP.onGround = false;
              if (typeof hurtPlayer === 'function') {
                hurtPlayer(localP, '沒逃出紅圈，慘遭大魔王【💥 怒氣爆震範圍技】轟飛重創！', 125);
              }
            }
          }
        }
      }
    } else if (bossPinataState.ultCharging > 0) {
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
            r: 24,
            life: 3.4,
            isBossCrit: true,
            customDmg: 95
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
            r: 22,
            life: 2.6,
            isBossCrit: true,
            customDmg: 75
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
          shockwaves.push({ x: bossRef.x, y: GROUND_Y - 6, r: 16, maxR: 240, alpha: 0.92, color: '#f97316' });
          // 震地重踏：凡是還踩在地面上的玩家直接震飛受傷（逼學生看到起跳就得跟著跳！）
          const localSlamP = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
          if (localSlamP && !localSlamP.koPlaying && localSlamP.onGround && localSlamP.y >= GROUND_Y - 12 && (localSlamP.spTimer || 0) <= 0) {
            const sDir = localSlamP.x < bossRef.x ? -1 : 1;
            localSlamP.vx = sDir * 360;
            localSlamP.vy = -440;
            localSlamP.onGround = false;
            if (typeof hurtPlayer === 'function') {
              hurtPlayer(localSlamP, '沒跳起來躲開大魔王的【巨型震地重踏】！', 72);
            }
          }
          for (const wDir of [-1, 1]) {
            if (bossAttacks.length < maxBossAtks) {
              bossAttacks.push({
                kind: 'lowWave',
                attackerName: '巨無霸考卷大魔王',
                x: bossRef.x + wDir * 46,
                y: GROUND_Y - 22,
                vx: wDir * 340,
                vy: 0,
                r: 20,
                life: 2.2,
                customDmg: 62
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

      // 2.5 💥 怒氣爆震範圍技冷卻（每 4.5～6.0 秒；若有人貼臉 < 250px 還會加速冷卻！）
      const nearCheckP = getNearestAlivePlayer(bossRef.x);
      const crowdBonus = (nearCheckP && Math.abs(nearCheckP.x - bossRef.x) < 250) ? 1.55 : 1.0;
      bossPinataState.aoeCd = (bossPinataState.aoeCd || 4.5) - dt * crowdBonus;
      if (bossPinataState.aoeCd <= 0 && bossRef.onGround) {
        bossPinataState.aoeCd = 4.6 + Math.random() * 1.4;
        bossPinataState.aoeCharging = 1.15;
        bossPinataState.ultBanner = '⚠️ 危險！大魔王蓄力【💥 怒氣爆震】！1 秒內快逃出紅色範圍圈！';
        playSfx('bossWarn');
      }

      // 3. 跳躍重踏冷卻（每 3.8～5.0 秒）
      bossPinataState.jumpCd -= dt;
      if (bossPinataState.jumpCd <= 0 && bossRef.onGround && bossPinataState.aoeCharging <= 0) {
        bossPinataState.jumpCd = 3.8 + Math.random() * 1.2;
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

      // 4. 一般攻擊＋35% 機率爆擊（每 1.1～1.5 秒高頻施壓，讓學生必須積極閃躲！）
      bossPinataState.atkCd -= dt;
      if (bossPinataState.atkCd <= 0 && bossPinataState.aoeCharging <= 0 && bossAttacks.length < maxBossAtks) {
        bossPinataState.atkCd = 1.1 + Math.random() * 0.4;
        const targetP = getNearestAlivePlayer(bossRef.x);
        const dir = targetP ? (targetP.x >= bossRef.x ? 1 : -1) : (bossRef.facing || -1);
        bossRef.facing = dir;
        bossRef.atkAnimDur = 0.42;
        bossRef.atkAnimTimer = 0.42;

        const isCrit = Math.random() < 0.30;
        const roll = Math.random();
        const baseDmg = isCrit ? 115 : 68;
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

      // 5. 超級大招冷卻（每 8.5～10.0 秒蓄力開大）
      bossPinataState.ultCd -= dt;
      if (bossPinataState.ultCd <= 0 && bossRef.onGround && bossPinataState.aoeCharging <= 0) {
        bossPinataState.ultCd = 8.5 + Math.random() * 1.5;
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

    bossPinataState.endMyName = myName;
    const finalMyDmg = Math.max(0, Math.round(bossPinataState.localDmg || 0));
    bossPinataState.cloudDmgMap[myName] = Math.max(bossPinataState.cloudDmgMap[myName] || 0, finalMyDmg);

    // 結束時立刻補推一次最終傷害（附 done: true）至雲端
    if (bossPinataState.dmgRef && typeof onlineCoop !== 'undefined' && onlineCoop.inMatch) {
      bossPinataState.dmgRef.child(onlineCoop.myUid).set({
        m: Number(onlineCoop.lastMatchId || 0),
        name: myName,
        hero: myHeroTxt,
        dmg: finalMyDmg,
        done: true,
        ts: Date.now()
      }).catch(() => {});
    }

    const { entries, mergedTotalDmg, mergedMap } = buildCanonicalPinataRanking(myName);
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
    // 結算後持續監聽 5 秒，讓全班 16 台平板自動收斂為 100% 相同的最終排行榜
    if (bossPinataState.dmgRef || bossPinataState.metaRef) {
      const refD = bossPinataState.dmgRef;
      const refM = bossPinataState.metaRef;
      setTimeout(() => {
        try { if (refD) refD.off('value'); } catch (e) {}
        try { if (refM) refM.off('value'); } catch (e) {}
      }, 5000);
    }
  }
}


function buildCanonicalPinataRanking(myName) {
  const isOnline = (typeof onlineCoop !== 'undefined' && onlineCoop.inMatch);
  // 連線模式以全班雲端自報傷害（cloudDmgMap）為單一真相來源，確保 16 台平板名次與分數 100% 一致
  const mergedMap = isOnline ? { ...(bossPinataState.cloudDmgMap || {}) } : { ...(bossPinataState.damageMap || {}) };
  if (!isOnline) {
    Object.entries(bossPinataState.cloudDmgMap || {}).forEach(([nm, d]) => {
      mergedMap[nm] = Math.max(mergedMap[nm] || 0, Number(d || 0));
    });
  }
  for (const pl of players) {
    if (!pl) continue;
    const pNm = pl.displayName || (pl.hero && pl.hero.name) || '向日葵英雄';
    if (mergedMap[pNm] === undefined) mergedMap[pNm] = 0;
    if (pl.hero && !bossPinataState.heroMap[pNm]) {
      bossPinataState.heroMap[pNm] = `${pl.hero.icon || '🌻'} ${pl.hero.name}`;
    }
  }
  if (myName) {
    mergedMap[myName] = Math.max(mergedMap[myName] || 0, Math.round(bossPinataState.localDmg || 0));
  }
  // 同分時以名字穩定排序，避免 16 台平板同分順序不同
  const entries = Object.entries(mergedMap).sort((a, b) => (b[1] - a[1]) || String(a[0]).localeCompare(String(b[0])));
  const mergedTotalDmg = entries.reduce((s, x) => s + Number(x[1] || 0), 0);
  return { entries, mergedTotalDmg, mergedMap };
}

function refreshPinataEndLeaderboardLive() {
  if (!bossPinataState || !bossPinataState.finished) return;
  const myName = bossPinataState.endMyName || '';
  const { entries, mergedTotalDmg } = buildCanonicalPinataRanking(myName);
  renderPinataEndLeaderboard(entries, mergedTotalDmg, myName);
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
  // 已移除大魔王頭頂／臉部重疊文字（避免遮住巨無霸大魔王的臉部）

  // 🚀 16人極致順暢模式：大招不暫停・頂部精簡橫幅
  if (bossPinataState.ultMiniBanner && bossPinataState.ultMiniBanner.timer > 0) {
    const mb = bossPinataState.ultMiniBanner;
    const prog = 1 - Math.max(0, mb.timer) / Math.max(0.01, mb.maxTimer || 1.85);
    const alpha = prog < 0.78 ? 0.94 : Math.max(0, (1 - prog) / 0.22);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
    const bw = Math.max(280, ctx.measureText(mb.text).width + 44);
    const bxM = VIEW_W * 0.5 - bw * 0.5;
    const byM = 74;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = mb.color || '#fde047';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bxM, byM, bw, 34, 999);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(mb.text, VIEW_W * 0.5, byM + 23);
    ctx.restore();
  }

  // 💥 繪製大魔王「怒氣爆震」紅色危險範圍預警圈（提醒貼身學生快逃開！）
  if (bossPinataState.aoeCharging > 0 && bossRef && !bossRef.dead) {
    const aoeR = bossPinataState.aoeRadius || 270;
    const prog = 1 - Math.max(0, bossPinataState.aoeCharging) / 1.15;
    const cx = bossRef.x - camX;
    const cy = bossRef.y - 75;
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + prog * 0.24})`;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, aoeR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    // 內圈擴張倒數波紋
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(12, aoeR * prog), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if ((bossPinataState.ultCharging > 0 || bossPinataState.aoeCharging > 0) && bossPinataState.ultBanner) {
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


function enforcePartyPostReset(stageNum) {
  const st = Number(stageNum || currentStage);
  if (!isPartyStage(st)) return;
  currentStage = st;
  const durMap = { 101: 90, 102: 60, 103: 75, 104: 120, 105: 60, 106: 99 };
  if (durMap[st]) timeLeft = durMap[st];

  const g = PARTY_GAMES.find((x) => x.stageNum === st);
  const hudStEl = document.getElementById('hudStage') || document.getElementById('hudWorld');
  if (hudStEl && g) {
    hudStEl.textContent = `${g.icon} ${g.name}`;
  }

  // Stage 104 (4 人大隊接力賽)：自動分隊並讓各棒次站到起跑／待命區
  if (st === PARTY_RELAY_STAGE && typeof setupPartyRelayTeams === 'function') {
    setupPartyRelayTeams();
  }

  // Stage 105 (全班打大魔王)：套用鑽石「⚔️ 派對神兵」開場能量與霸王免傷盾重置
  if (st === PARTY_BOSS_PINATA_STAGE && typeof getEquippedPartyWeapon === 'function') {
    const lp105 = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
    const wpn105 = getEquippedPartyWeapon();
    if (lp105) {
      lp105._aegisAoEShieldUsed = false;
      if (wpn105 && wpn105.pinataInitEnergy > 0) {
        lp105.energy = Math.min(100, Math.max(Number(lp105.energy || 0), wpn105.pinataInitEnergy));
        if (typeof updateHud === 'function') updateHud();
        showToast(`⚔️ 神兵【${wpn105.icon} ${wpn105.name}】發動！開場獲得 +${wpn105.pinataInitEnergy}% 絕招能量！`, 2600);
      } else if (wpn105) {
        showToast(`⚔️ 神兵【${wpn105.icon} ${wpn105.name}】已啟用！`, 2200);
      }
    }
  }

  // Stage 106 (向日葵格鬥擂台)：啟動隨機分組錦標賽或單機 AI 練招
  if (st === PARTY_PK_ARENA_STAGE && typeof setupPkArenaFighters === 'function') {
    setupPkArenaFighters();
  }

  // Stage 103 (地板不見了)：確保所有玩家開場穩穩站在底排浮空平台上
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
  impacts: [],
  pendingShots: [],
  pendingVolleys: [],
  slowMoTimer: 0,
  slowMoScale: 1,
  bgDimAlpha: 0,
  speedLineTimer: 0,
  speedLineX: 640,
  speedLineY: 420,
  speedLineColor: '#38bdf8',
  callout: null,
  comboCount: [0, 0],
  comboTimer: [0, 0],
  inputHist: [[], []],
  prevDir: ['', ''],
  aiEnabled: false,
  trainingMode: false,
  aiDifficulty: 'normal',
  trainingEndless: false,
  trainingCheatUsed: false,
  aiDecisionCd: 0.5,
  aiAction: 'idle',
  aiMoveDir: 0
};

/* 🥋 Stage 106 單人格鬥訓練模式：三段 AI 難度參數與懸浮控制列 */
const PK_AI_DIFFICULTIES = {
  easy: {
    key: 'easy', label: '🟢 新手練招', color: '#4ade80',
    cdMin: 0.72, cdRange: 0.52, speed: 165,
    dodgeChance: 0.22, blockChance: 0.25,
    shoryuChance: 0.10, hadouChance: 0.16, punchChance: 0.36, superChance: 0.12
  },
  normal: {
    key: 'normal', label: '🟡 標準對戰', color: '#facc15',
    cdMin: 0.28, cdRange: 0.32, speed: 255,
    dodgeChance: 0.55, blockChance: 0.45,
    shoryuChance: 0.32, hadouChance: 0.38, punchChance: 0.72, superChance: 0.45
  },
  hard: {
    key: 'hard', label: '🔴 魔王特訓', color: '#fb7185',
    cdMin: 0.14, cdRange: 0.16, speed: 325,
    dodgeChance: 0.82, blockChance: 0.72,
    shoryuChance: 0.55, hadouChance: 0.62, punchChance: 0.88, superChance: 0.82
  }
};
const PK_AI_DIFF_ORDER = ['easy', 'normal', 'hard'];
let pkPreferredAiDiff = 'normal';

function getPkAiDiffConfig() {
  const key = (pkState && pkState.aiDifficulty) || pkPreferredAiDiff || 'normal';
  return PK_AI_DIFFICULTIES[key] || PK_AI_DIFFICULTIES.normal;
}

function syncPkTrainingBarLabels() {
  const bDiff = document.getElementById('btnPkTrainDiff');
  const bEnd = document.getElementById('btnPkTrainEndless');
  const cfg = getPkAiDiffConfig();
  if (bDiff) {
    bDiff.textContent = `難度：${cfg.label}`;
    bDiff.style.borderColor = cfg.color;
  }
  if (bEnd) {
    const on = !!(pkState && pkState.trainingEndless);
    bEnd.textContent = on ? '♾️ 無限練招：開' : '♾️ 無限練招：關';
    bEnd.classList.toggle('active', on);
  }
}

function swapPkTrainingOpponent() {
  if (!isPkArenaStage() || !pkState.trainingMode || !Array.isArray(players) || !players.length) return;
  const p1Key = (players[0] && players[0].hero) ? players[0].hero.key : 'hero1';
  const curAiKey = (players[1] && players[1].hero) ? players[1].hero.key : '';
  const candIdx = [];
  for (let i = 0; i < HEROES.length; i++) {
    if (HEROES[i].key !== p1Key && HEROES[i].key !== curAiKey) candIdx.push(i);
  }
  if (!candIdx.length) {
    for (let i = 0; i < HEROES.length; i++) {
      if (HEROES[i].key !== p1Key) candIdx.push(i);
    }
  }
  const nextIdx = candIdx.length ? candIdx[Math.floor(Math.random() * candIdx.length)] : 1;
  const nextHero = HEROES[nextIdx];
  const aiP = createPlayer(1, nextIdx, `🤖 ${nextHero.name}`);
  aiP.isPkAi = true;
  aiP.cosmetics = { hat: 'hat_headband', back: '', aura: '', style: '' };
  if (players.length >= 2) players[1] = aiP;
  else players.push(aiP);

  if (typeof getPkProjectileSheet === 'function' && typeof getPkHeroPoseSheet === 'function') {
    getPkProjectileSheet();
    getPkHeroPoseSheet(nextHero.key, 'hadou');
    getPkHeroPoseSheet(nextHero.key, 'shoryu');
  }

  pkState.wins = [0, 0];
  pkState.finished = false;
  resetPkRoundPositions(1);
  pkState.phase = 'fight';
  pkState.phaseTimer = 0;
  pkState.bannerText = '';
  pkState.subBannerText = '';
  if (typeof playSfx === 'function') playSfx('powerup');
  if (typeof showToast === 'function') {
    showToast(`🔄 陪練電腦已切換為【${nextHero.icon || '🤖'} ${nextHero.name}】！`, 1800);
  }
}

let pkTrainingDrawerOpen = false;
let pkComboGuideOpen = false;
let pkHudHiddenEls = [];
let pkHudGuardTimer = null;

function isPkCompactViewport() {
  if (typeof window === 'undefined') return false;
  return !!(
    (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ||
    window.innerHeight <= 560 ||
    window.innerWidth <= 980
  );
}

/* 🧹 進入 Stage 106 時自動隱藏主線 RPG 狀態卡與中央關卡條（避免遮擋格鬥血條與 K.O. 倒數），離開時自動還原 */
function syncPkArenaHudCleanup(shouldClean) {
  if (typeof document === 'undefined') return;
  if (!shouldClean) {
    if (pkHudHiddenEls.length) {
      for (const el of pkHudHiddenEls) {
        if (el && el.dataset && el.dataset.pkHidden === '1') {
          el.style.display = el.dataset.pkOrigDisplay || '';
          delete el.dataset.pkHidden;
          delete el.dataset.pkOrigDisplay;
        }
      }
      pkHudHiddenEls = [];
    }
    if (pkHudGuardTimer) {
      clearInterval(pkHudGuardTimer);
      pkHudGuardTimer = null;
    }
    document.body.classList.remove('pk-arena-clean-hud');
    if (typeof stopPkBgm === 'function') stopPkBgm();
    return;
  }

  document.body.classList.add('pk-arena-clean-hud');
  const hideEl = (el) => {
    if (!el || el === document.body || el === document.documentElement) return;
    if (el.id === 'pkTrainingDock' || el.id === 'pkTrainingBar' || el.id === 'pkComboBar') return;
    if (el.dataset && el.dataset.pkHidden === '1') return;
    el.dataset.pkOrigDisplay = el.style.display || '';
    el.dataset.pkHidden = '1';
    el.style.display = 'none';
    pkHudHiddenEls.push(el);
  };

  // 1) 隱藏上方中央「第1關 / 分數 / 金幣 / 時間」長條（改由擂台專屬 K.O. 倒數取代）
  const stEl = document.getElementById('hudStage') || document.getElementById('hudWorld');
  if (stEl) {
    let pill = stEl;
    for (let k = 0; k < 4 && pill && pill.parentElement && pill.parentElement !== document.body; k++) {
      const r = pill.getBoundingClientRect();
      if (r.width >= 140 && r.width <= window.innerWidth * 0.65 && r.height <= 80) {
        const pr = pill.parentElement.getBoundingClientRect();
        if (pr.width > window.innerWidth * 0.78) break;
      }
      pill = pill.parentElement;
    }
    if (pill && pill.getBoundingClientRect().width < window.innerWidth * 0.78) {
      hideEl(pill);
    }
  }

  // 2) 隱藏左上角主線 RPG 英雄血量／絕招狀態卡（改由擂台專屬雙血條取代）
  const directIds = ['hudP1', 'hudP1Card', 'p1Hud', 'hudHeroCard', 'hudLeft', 'rpgHudCard', 'playerHudCard'];
  for (const id of directIds) {
    const el = document.getElementById(id);
    if (el) hideEl(el);
  }
  const allTopEls = document.querySelectorAll('div, section, aside');
  for (const el of allTopEls) {
    if (!el || (el.dataset && el.dataset.pkHidden === '1')) continue;
    if (el.id === 'pkTrainingDock' || el.id === 'pkTrainingBar' || el.id === 'pkComboBar') continue;
    if (el.querySelector && el.querySelector('canvas')) continue;
    const cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.width > 430 || r.height < 48 || r.height > 185) continue;
    if (r.top > 36 || r.left > 48) continue;
    const txt = (el.textContent || '').trim();
    if (txt.includes('絕招') && (txt.includes('%') || txt.includes('/'))) {
      hideEl(el);
    }
  }

  // 守護計時器：一旦離開 Stage 106 或進入暫停／結算畫面，立刻自動還原所有主線 HUD
  if (!pkHudGuardTimer) {
    pkHudGuardTimer = setInterval(() => {
      if (pkBgmAudio) pkBgmAudio.muted = isPkGlobalMuted();
      const stillInPk = (typeof isPkArenaStage === 'function' && isPkArenaStage() && gameState === 'playing' && (!pkTourney.active || pkTourney.mode === 'fight'));
      if (!stillInPk) {
        updatePkComboBarVisibility();
      }
    }, 280);
  }
}

function syncPkTrainingBarLabels() {
  const bToggle = document.getElementById('btnPkTrainToggle');
  const bDiff = document.getElementById('btnPkTrainDiff');
  const bEnd = document.getElementById('btnPkTrainEndless');
  const bGuide = document.getElementById('btnPkGuideToggle');
  const drawer = document.getElementById('pkTrainingDrawer');
  const cfg = getPkAiDiffConfig();
  const shortDiff = cfg.key === 'hard' ? '🔴' : (cfg.key === 'easy' ? '🟢' : '🟡');
  if (bToggle) {
    bToggle.textContent = pkTrainingDrawerOpen ? `🥋 訓練 ▴` : `🥋 ${shortDiff} 訓練 ▾`;
    bToggle.style.borderColor = cfg.color;
  }
  if (bDiff) {
    bDiff.textContent = `難度：${cfg.label}`;
    bDiff.style.borderColor = cfg.color;
  }
  if (bEnd) {
    const on = !!(pkState && pkState.trainingEndless);
    bEnd.textContent = on ? '♾️ 無限練招：開' : '♾️ 無限練招：關';
    bEnd.classList.toggle('active', on);
  }
  if (bGuide) {
    bGuide.classList.toggle('active', pkComboGuideOpen);
  }
  if (drawer) {
    drawer.style.display = pkTrainingDrawerOpen ? 'flex' : 'none';
  }
}

function ensurePkTrainingBarDom() {
  if (typeof document === 'undefined') return null;
  if (!document.getElementById('pkTrainingBarStyle')) {
    const st = document.createElement('style');
    st.id = 'pkTrainingBarStyle';
    st.textContent = `
      #pkTrainingDock {
        position: fixed;
        top: 8px;
        left: 10px;
        z-index: 46;
        display: none;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
      }
      #pkTrainingRow {
        display: flex;
        align-items: center;
        gap: 6px;
        pointer-events: auto;
      }
      #pkTrainingDrawer {
        display: none;
        flex-direction: column;
        align-items: stretch;
        gap: 5px;
        padding: 7px 8px;
        border-radius: 14px;
        background: rgba(15, 23, 42, 0.92);
        border: 1.6px solid #38bdf8;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(6px);
        pointer-events: auto;
      }
      .pk-train-btn {
        border: 1.6px solid #64748b;
        border-radius: 999px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 900;
        color: #f8fafc;
        background: rgba(15, 23, 42, 0.86);
        cursor: pointer;
        white-space: nowrap;
        text-align: left;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
        transition: transform 0.08s ease, background 0.15s ease;
      }
      .pk-train-btn:active { transform: scale(0.93); }
      .pk-train-btn.swap { border-color: #38bdf8; color: #bae6fd; }
      .pk-train-btn.energy { border-color: #facc15; color: #fef08a; background: rgba(113, 63, 18, 0.72); }
      .pk-train-btn.endless.active { border-color: #4ade80; color: #bbf7d0; background: rgba(20, 83, 45, 0.85); }
      .pk-train-btn.guide { border-color: #94a3b8; color: #e2e8f0; }
      .pk-train-btn.guide.active { border-color: #facc15; color: #fef08a; background: rgba(113, 63, 18, 0.75); }
      body.pk-arena-clean-hud #pkComboBar {
        bottom: 6px !important;
        padding: 4px 10px !important;
        font-size: 11px !important;
        gap: 6px !important;
        max-width: 72vw !important;
        background: rgba(15, 23, 42, 0.78) !important;
      }
      @media (max-width: 980px), (max-height: 560px) {
        #pkTrainingDock { top: 6px; left: 8px; }
        .pk-train-btn { padding: 3px 8px; font-size: 11px; }
        body.pk-arena-clean-hud #pkComboBar {
          bottom: 4px !important;
          padding: 3px 8px !important;
          font-size: 10px !important;
          max-width: 56vw !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  let dock = document.getElementById('pkTrainingDock');
  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'pkTrainingDock';
    dock.innerHTML = `
      <div id="pkTrainingRow">
        <button type="button" class="pk-train-btn" id="btnPkTrainToggle">🥋 🟡 訓練 ▾</button>
        <button type="button" class="pk-train-btn guide" id="btnPkGuideToggle">📖 出招</button>
      </div>
      <div id="pkTrainingDrawer">
        <button type="button" class="pk-train-btn" id="btnPkTrainDiff">難度：🟡 標準對戰</button>
        <button type="button" class="pk-train-btn swap" id="btnPkTrainSwap">🔄 換對手</button>
        <button type="button" class="pk-train-btn energy" id="btnPkTrainMaxEnergy">⚡ 氣條補滿</button>
        <button type="button" class="pk-train-btn endless" id="btnPkTrainEndless">♾️ 無限練招：關</button>
      </div>
    `;
    document.body.appendChild(dock);

    const bindTap = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      let lastTap = 0;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = performance.now();
        if (now - lastTap < 180) return;
        lastTap = now;
        el.blur();
        fn();
      });
    };

    bindTap('btnPkTrainToggle', () => {
      if (!pkState.trainingMode) return;
      pkTrainingDrawerOpen = !pkTrainingDrawerOpen;
      syncPkTrainingBarLabels();
    });

    bindTap('btnPkGuideToggle', () => {
      pkComboGuideOpen = !pkComboGuideOpen;
      syncPkTrainingBarLabels();
      updatePkComboBarVisibility();
    });

    bindTap('btnPkTrainDiff', () => {
      if (!pkState.trainingMode) return;
      const curIdx = PK_AI_DIFF_ORDER.indexOf(pkState.aiDifficulty || 'normal');
      const nextKey = PK_AI_DIFF_ORDER[(curIdx + 1) % PK_AI_DIFF_ORDER.length];
      pkState.aiDifficulty = nextKey;
      pkPreferredAiDiff = nextKey;
      syncPkTrainingBarLabels();
      const cfg = getPkAiDiffConfig();
      if (typeof playSfx === 'function') playSfx('coin');
      if (typeof showToast === 'function') showToast(`🥋 電腦陪練難度切換為：${cfg.label}`, 1600);
    });

    bindTap('btnPkTrainSwap', () => {
      pkTrainingDrawerOpen = false;
      syncPkTrainingBarLabels();
      swapPkTrainingOpponent();
    });

    bindTap('btnPkTrainMaxEnergy', () => {
      if (!pkState.trainingMode) return;
      const me = getLocalPlayer() || players[0];
      if (!me) return;
      me.energy = 100;
      me.pkUltUsedThisRound = false;
      me._pkMaxNotified = true;
      pkState.trainingCheatUsed = true;
      pkTrainingDrawerOpen = false;
      syncPkTrainingBarLabels();
      if (typeof playSfx === 'function') playSfx('powerup');
      if (typeof spawnParticles === 'function') spawnParticles(me.x, me.y - 65, '#fde047', 22, true);
      if (typeof showToast === 'function') showToast('⚡ 氣條已補滿 MAX！按絕招鍵施放專屬大招！', 1800);
    });

    bindTap('btnPkTrainEndless', () => {
      if (!pkState.trainingMode) return;
      pkState.trainingEndless = !pkState.trainingEndless;
      if (pkState.trainingEndless) {
        pkState.trainingCheatUsed = true;
        pkState.hp = [PK_MAX_HP, PK_MAX_HP];
        pkState.trailHp = [PK_MAX_HP, PK_MAX_HP];
        if (players[0]) players[0].hp = PK_MAX_HP;
        if (players[1]) players[1].hp = PK_MAX_HP;
        timeLeft = 99;
      }
      pkTrainingDrawerOpen = false;
      syncPkTrainingBarLabels();
      if (typeof playSfx === 'function') playSfx('coin');
      if (typeof showToast === 'function') {
        showToast(pkState.trainingEndless ? '♾️ 已開啟「無限練招」（不限時、自動回血）！' : '🥊 已關閉無限練招，恢復正規三戰兩勝！', 1800);
      }
    });
  }
  syncPkTrainingBarLabels();
  return dock;
}

function updatePkComboBarVisibility() {
  const show = isPkArenaStage() && gameState === 'playing' && (!pkTourney.active || pkTourney.mode === 'fight');
  syncPkArenaHudCleanup(show);

  const dock = isPkArenaStage() ? ensurePkTrainingBarDom() : document.getElementById('pkTrainingDock');
  if (dock) {
    if (!show) {
      pkTrainingDrawerOpen = false;
      dock.style.display = 'none';
    } else {
      dock.style.display = 'flex';
      const bToggle = document.getElementById('btnPkTrainToggle');
      const isTrain = !!(pkState && pkState.trainingMode && !pkTourney.active);
      if (bToggle) bToggle.style.display = isTrain ? 'inline-flex' : 'none';
      if (!isTrain) pkTrainingDrawerOpen = false;
      syncPkTrainingBarLabels();
    }
  }

  // 📱 手機／小螢幕預設隱藏底部出招提示列，徹底解放格鬥視角；點擊左上「📖 出招」可隨時展開查看
  const bar = document.getElementById('pkComboBar');
  if (bar) {
    const showBar = show && (!isPkCompactViewport() || pkComboGuideOpen);
    bar.style.display = showBar ? 'flex' : 'none';
  }
}

/* ================================================================
   🎵 Stage 106 雙人 PK 格鬥擂台專屬音樂＆音效引擎（mp3/pk/ 缺檔自動備援＋3首BGM隨機輪播）
   ================================================================ */
const PK_BGM_TRACKS = [
  'mp3/pk/bgm_1.mp3',
  'mp3/pk/bgm_2.mp3',
  'mp3/pk/bgm_3.mp3'
];
let pkBgmAudio = null;
let pkLastBgmIdx = -1;
let pkPausedMainBgm = null;
const pkMissingAudioUrls = new Set();
const pkAudioProtoCache = {};

function isPkGlobalMuted() {
  if (typeof muted !== 'undefined' && muted) return true;
  if (typeof isMuted !== 'undefined' && isMuted) return true;
  if (typeof soundMuted !== 'undefined' && soundMuted) return true;
  if (typeof sfxMuted !== 'undefined' && sfxMuted) return true;
  return false;
}

function getMainGameBgmRef() {
  if (typeof bgmAudio !== 'undefined' && bgmAudio && typeof bgmAudio.pause === 'function') return bgmAudio;
  if (typeof bgMusic !== 'undefined' && bgMusic && typeof bgMusic.pause === 'function') return bgMusic;
  if (typeof bgm !== 'undefined' && bgm && typeof bgm.pause === 'function') return bgm;
  return null;
}

function stopPkBgm() {
  if (pkBgmAudio) {
    try {
      pkBgmAudio.pause();
      pkBgmAudio.currentTime = 0;
    } catch (e) {}
    pkBgmAudio = null;
  }
  if (pkPausedMainBgm) {
    try {
      if (!isPkGlobalMuted()) pkPausedMainBgm.play().catch(() => {});
    } catch (e) {}
    pkPausedMainBgm = null;
  }
}

function ensurePkBgmPlaying(restart = false) {
  if (typeof stopAllStageBgms === 'function') stopAllStageBgms(false);
  if (typeof stopSynthBgm === 'function') stopSynthBgm();
  if (!restart && pkBgmAudio) {
    pkBgmAudio.muted = isPkGlobalMuted();
    if (pkBgmAudio.paused && !isPkGlobalMuted()) {
      pkBgmAudio.play().catch(() => {});
    }
    return;
  }
  startPkBgm();
}

function startPkBgm() {
  stopPkBgm();
  if (typeof stopAllStageBgms === 'function') stopAllStageBgms(false);
  if (typeof stopSynthBgm === 'function') stopSynthBgm();
  if (typeof Audio === 'undefined') return;
  const avail = [];
  for (let i = 0; i < PK_BGM_TRACKS.length; i++) {
    if (!pkMissingAudioUrls.has(PK_BGM_TRACKS[i])) avail.push(i);
  }
  if (!avail.length) return;

  // 隨機輪播 3 首擂台 BGM（盡量不與上一場重複）
  const nonRepeat = avail.filter((i) => i !== pkLastBgmIdx);
  const pool = nonRepeat.length ? nonRepeat : avail;
  const picked = pool[Math.floor(Math.random() * pool.length)];

  const tryPlayTrack = (idx, triedSet) => {
    const url = PK_BGM_TRACKS[idx];
    if (!url || triedSet.has(idx) || pkMissingAudioUrls.has(url)) return;
    triedSet.add(idx);
    const au = new Audio(url);
    au.loop = true;
    au.volume = 0.36;
    au.muted = isPkGlobalMuted();
    au.addEventListener('error', () => {
      pkMissingAudioUrls.add(url);
      if (pkBgmAudio === au) pkBgmAudio = null;
      const nextIdx = (idx + 1) % PK_BGM_TRACKS.length;
      if (!triedSet.has(nextIdx)) tryPlayTrack(nextIdx, triedSet);
    }, { once: true });
    au.addEventListener('playing', () => {
      pkLastBgmIdx = idx;
      const mainBgm = getMainGameBgmRef();
      if (mainBgm && !mainBgm.paused) {
        pkPausedMainBgm = mainBgm;
        try { mainBgm.pause(); } catch (e) {}
      }
    }, { once: true });
    pkBgmAudio = au;
    au.play().catch(() => {});
  };

  tryPlayTrack(picked, new Set());
}

const pkAudioLastPlayTs = Object.create(null);
function playPkMp3Url(url, volume = 0.78, onFallback = null) {
  if (isPkGlobalMuted()) return;
  if (typeof Audio === 'undefined' || !url || pkMissingAudioUrls.has(url)) {
    if (typeof onFallback === 'function') onFallback();
    return;
  }
  // 55ms 同音效節流，避免連擊／對撞瞬間在手機上重複解碼卡頓
  const nowMs = performance.now();
  if (nowMs - (pkAudioLastPlayTs[url] || 0) < 55) return;
  pkAudioLastPlayTs[url] = nowMs;

  // 改用輕量 2 槽位音效池重用（徹底移除 iOS Safari 極易卡死的 cloneNode(true)！）
  let pool = pkAudioProtoCache[url];
  if (!Array.isArray(pool)) {
    const a0 = new Audio(url);
    a0.preload = 'auto';
    a0.addEventListener('error', () => {
      pkMissingAudioUrls.add(url);
      delete pkAudioProtoCache[url];
    }, { once: true });
    pool = [a0];
    pkAudioProtoCache[url] = pool;
  }
  let inst = pool.find((a) => a.paused || a.ended);
  if (!inst) {
    if (pool.length < 2) {
      inst = new Audio(url);
      inst.preload = 'auto';
      pool.push(inst);
    } else {
      inst = pool[0];
    }
  }
  try {
    inst.currentTime = 0;
  } catch (e) {}
  inst.volume = Math.max(0, Math.min(1, volume));
  const p = inst.play();
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      if (inst.error || inst.networkState === 3) {
        pkMissingAudioUrls.add(url);
        delete pkAudioProtoCache[url];
        if (typeof onFallback === 'function') onFallback();
      }
    });
  }
}

function playPkSfx(name, fallbackSfx = '', heroKey = '') {
  if (isPkGlobalMuted()) return;
  const doFallback = () => {
    if (fallbackSfx && typeof playSfx === 'function') playSfx(fallbackSfx);
  };
  // 波動拳／昇龍拳：若已補上學生專屬人聲（mp3/pk/heroX_hadouken.mp3），會以 1.0 音量疊播人聲＋公版氣功聲！
  if (heroKey && (name === 'hadouken' || name === 'shoryuken')) {
    const voiceUrl = `mp3/pk/${heroKey}_${name}.mp3`;
    if (!pkMissingAudioUrls.has(voiceUrl)) {
      playPkMp3Url(voiceUrl, 1.0, null);
    }
  }
  const baseUrl = `mp3/pk/${name}.mp3`;
  playPkMp3Url(baseUrl, 0.78, doFallback);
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
  const pickedZone = pickPkArenaBgZone('');
  if (typeof ensurePkArenaBgLoaded === 'function') ensurePkArenaBgLoaded();
  if (typeof startPkBgm === 'function') startPkBgm();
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
    subBannerText: `📍 ${pickedZone.label}`, 
    winnerIdx: -1,
    projectiles: [],
    impacts: [],
    pendingShots: [],
    pendingVolleys: [],
    slowMoTimer: 0,
    slowMoScale: 1,
    bgDimAlpha: 0,
    speedLineTimer: 0,
    speedLineX: 640,
    speedLineY: 420,
    speedLineColor: '#38bdf8',
    callout: null,
    comboCount: [0, 0],
    comboTimer: [0, 0],
    inputHist: [[], []],
    prevDir: ['', ''],
    aiEnabled: false,
    trainingMode: false,
    aiDifficulty: pkPreferredAiDiff || 'normal',
    trainingEndless: false,
    trainingCheatUsed: false,
    aiDecisionCd: 0.45,
    aiAction: 'idle',
    aiMoveDir: 0
  };
}


/* ================================================================
   🏆 Stage 106 進階：多人連線隨機分組格鬥錦標賽（贏家晉級・同勝場同排名）
   ================================================================ */
let pkTourney = {
  active: false,
  ref: null,
  data: null,
  roundNum: 0,
  myMatchId: '',
  myOppUid: '',
  mode: 'fight', // 'fight' | 'bye' | 'waiting' | 'eliminated' | 'done'
  allPlayersCache: [],
  nextRoundTimer: null
};

function shuffleArrayFisherYates(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildPkBracketRoundMatches(activeUids, roundNum, statsObj) {
  const shuffled = shuffleArrayFisherYates(activeUids);
  const matches = {};
  let mIdx = 0;
  for (let i = 0; i < shuffled.length; i += 2) {
    const u1 = shuffled[i];
    const u2 = shuffled[i + 1] || '';
    const mid = `r${roundNum}_m${mIdx++}`;
    if (!u2) {
      // 奇數人輪空（BYE）：直接晉級並計 +1 勝場
      matches[mid] = { id: mid, p1Uid: u1, p2Uid: '', winnerUid: u1, done: true, isBye: true };
      if (statsObj[u1]) statsObj[u1].wins = Number(statsObj[u1].wins || 0) + 1;
    } else {
      matches[mid] = { id: mid, p1Uid: u1, p2Uid: u2, winnerUid: '', done: false, isBye: false };
    }
  }
  return matches;
}

function startPkTournamentOnline() {
  if (pkTourney.ref) {
    try { pkTourney.ref.off('value'); } catch (e) {}
  }
  if (pkTourney.nextRoundTimer) {
    clearTimeout(pkTourney.nextRoundTimer);
    pkTourney.nextRoundTimer = null;
  }

  // 保存全房所有玩家物件供各輪隨機配對取用
  pkTourney.allPlayersCache = players.slice();
  pkTourney.active = true;
  pkTourney.roundNum = 0;
  pkTourney.myMatchId = '';
  pkTourney.myOppUid = '';
  pkTourney.mode = 'waiting';

  const tRef = onlineCoop.db.ref(`rooms/${onlineCoop.roomCode}/pkTourney`);
  pkTourney.ref = tRef;

  if (onlineCoop.isHost) {
    const stats = {};
    const uids = [];
    for (const pl of pkTourney.allPlayersCache) {
      if (!pl) continue;
      const uid = pl.isRemote ? pl.peerUid : onlineCoop.myUid;
      if (!uid || stats[uid]) continue;
      uids.push(uid);
      stats[uid] = {
        uid,
        name: pl.displayName || (pl.hero && pl.hero.name) || '英雄',
        hero: pl.hero ? `${pl.hero.icon || '🥊'} ${pl.hero.name}` : '🥊 格鬥家',
        wins: 0,
        eliminated: false
      };
    }
    const matches = buildPkBracketRoundMatches(uids, 1, stats);
    tRef.set({
      m: Number(onlineCoop.lastMatchId || 0),
      roundNum: 1,
      status: 'playing',
      stats,
      matches,
      ts: Date.now()
    }).catch(() => {});
  }

  tRef.on('value', (snap) => {
    const val = snap.val();
    if (!val || !isPkArenaStage()) return;
    if (onlineCoop.lastMatchId && val.m && Number(val.m) !== Number(onlineCoop.lastMatchId)) return;
    pkTourney.data = val;

    if (val.status === 'finished') {
      if (!pkState.finished) finishPkTournamentAndShowLeaderboard(val);
      return;
    }

    const rNum = Number(val.roundNum || 1);
    const matchList = Object.values(val.matches || {});
    const myUid = onlineCoop.myUid;

    // 新一輪開始：重新配對自己本輪的 1v1 對手（或進入輪空／觀戰）
    if (rNum !== pkTourney.roundNum) {
      pkTourney.roundNum = rNum;
      const myMatch = matchList.find((m) => m && (m.p1Uid === myUid || m.p2Uid === myUid));
      if (!myMatch) {
        pkTourney.mode = 'eliminated';
        pkTourney.myMatchId = '';
        pkTourney.myOppUid = '';
        pkState.phase = 'waiting';
        updatePkComboBarVisibility();
      } else if (myMatch.isBye || !myMatch.p2Uid) {
        pkTourney.mode = 'bye';
        pkTourney.myMatchId = myMatch.id;
        pkTourney.myOppUid = '';
        pkState.phase = 'waiting';
        updatePkComboBarVisibility();
        showToast(`🎟️ 第 ${rNum} 輪你抽到幸運輪空（BYE）！直接晉級並獲得 +1 勝場！`, 3600);
      } else {
        pkTourney.mode = 'fight';
        pkTourney.myMatchId = myMatch.id;
        pkTourney.myOppUid = myMatch.p1Uid === myUid ? myMatch.p2Uid : myMatch.p1Uid;
        const p1Obj = pkTourney.allPlayersCache.find((p) => (p.isRemote ? p.peerUid : myUid) === myMatch.p1Uid);
        const p2Obj = pkTourney.allPlayersCache.find((p) => (p.isRemote ? p.peerUid : myUid) === myMatch.p2Uid);
        players.length = 0;
        if (p1Obj) players.push(p1Obj);
        if (p2Obj) players.push(p2Obj);
        pkState.wins = [0, 0];
        pkState.finished = false;
        const tourneyZone = pickPkArenaBgZone(`${onlineCoop.lastMatchId || 0}_${myMatch.id}_${rNum}`);
        resetPkRoundPositions(1);
        pkState.bannerText = `第 ${rNum} 輪・ROUND 1`;
        pkState.subBannerText = `${p1Obj ? (p1Obj.displayName || p1Obj.hero.name) : 'P1'} VS ${p2Obj ? (p2Obj.displayName || p2Obj.hero.name) : 'P2'} ｜ ${tourneyZone.label}`;
        updatePkComboBarVisibility();
      }
    } else if (pkTourney.mode === 'fight' && pkTourney.myMatchId) {
      const curM = (val.matches || {})[pkTourney.myMatchId];
      if (curM && curM.done && pkState.phase !== 'waiting') {
        pkTourney.mode = curM.winnerUid === myUid ? 'waiting' : 'eliminated';
        pkState.phase = 'waiting';
        updatePkComboBarVisibility();
      }
    }

    // 房主檢查：本輪是否「全部組別」都打完了？
    if (onlineCoop.isHost && val.status === 'playing' && matchList.length > 0 && matchList.every((m) => m && m.done)) {
      if (!pkTourney.nextRoundTimer) {
        pkTourney.nextRoundTimer = setTimeout(() => {
          pkTourney.nextRoundTimer = null;
          if (!pkTourney.data || pkTourney.data.status !== 'playing') return;
          const stObj = JSON.parse(JSON.stringify(pkTourney.data.stats || {}));
          const survivors = Object.values(stObj).filter((s) => s && !s.eliminated).map((s) => s.uid);
          if (survivors.length <= 1) {
            tRef.update({ status: 'finished', finishedAt: Date.now() }).catch(() => {});
          } else {
            const nextR = Number(pkTourney.data.roundNum || 1) + 1;
            const nextMatches = buildPkBracketRoundMatches(survivors, nextR, stObj);
            tRef.update({ roundNum: nextR, stats: stObj, matches: nextMatches, ts: Date.now() }).catch(() => {});
          }
        }, 2200);
      }
    }
  });
}

function reportPkTourneyMatchWinner(winnerPlayer) {
  if (!pkTourney.active || !pkTourney.ref || !pkTourney.myMatchId || !pkTourney.data) return;
  const myUid = onlineCoop.myUid;
  const wUid = winnerPlayer ? (winnerPlayer.isRemote ? winnerPlayer.peerUid : myUid) : myUid;
  const curMatch = (pkTourney.data.matches || {})[pkTourney.myMatchId];
  if (!curMatch || curMatch.done) return;
  const lUid = curMatch.p1Uid === wUid ? curMatch.p2Uid : curMatch.p1Uid;

  const updates = {};
  updates[`matches/${pkTourney.myMatchId}/winnerUid`] = wUid;
  updates[`matches/${pkTourney.myMatchId}/done`] = true;
  if (wUid && pkTourney.data.stats && pkTourney.data.stats[wUid]) {
    updates[`stats/${wUid}/wins`] = Number(pkTourney.data.stats[wUid].wins || 0) + 1;
  }
  if (lUid && pkTourney.data.stats && pkTourney.data.stats[lUid]) {
    updates[`stats/${lUid}/eliminated`] = true;
  }
  pkTourney.ref.update(updates).catch(() => {});
  pkTourney.mode = wUid === myUid ? 'waiting' : 'eliminated';
  pkState.phase = 'waiting';
  updatePkComboBarVisibility();
}

function finishPkTournamentAndShowLeaderboard(tData) {
  pkState.phase = 'done';
  pkState.finished = true;
  updatePkComboBarVisibility();

  const statsList = Object.values((tData && tData.stats) || {});
  const sorted = statsList.slice().sort((a, b) => Number(b.wins || 0) - Number(a.wins || 0));
  const rawRows = sorted.map((s) => ({
    key: s.uid,
    name: s.name || '格鬥家',
    sub: s.hero || '🥊 格鬥家',
    score: Number(s.wins || 0),
    metric: `🏆 ${Number(s.wins || 0)} 勝${!s.eliminated ? '・總冠軍' : ''}`,
    isMe: s.uid === onlineCoop.myUid
  }));
  const rankedRows = assignCompetitionRanks(rawRows);
  const myRow = rankedRows.find((r) => r.key === onlineCoop.myUid);
  const myRank = myRow ? myRow.rank : rankedRows.length;
  const myWins = myRow ? myRow.score : 0;
  const champName = rankedRows.length ? rankedRows[0].name : '向日葵英雄';

  const rewardCoins = myRank === 1 ? 30 : (myRank === 2 ? 24 : (myRank === 3 ? 18 : 12));
  coinCount += rewardCoins;
  score += myWins * 600 + (myRank === 1 ? 1500 : 500);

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
    `🥊 向日葵格鬥錦標賽結束！🏆 總冠軍：【${champName}】！你以 ${myWins} 勝奪得第 ${myRank} 名（同勝場並列），獲得 🪙 +${rewardCoins} 金幣！`
  );
  renderPartyEndLeaderboard('🥊 向日葵格鬥擂台・錦標賽最終排位（同勝場並列）', rankedRows, onlineCoop.myUid, true);
  if (pkTourney.ref) {
    setTimeout(() => {
      try { if (pkTourney.ref) pkTourney.ref.off('value'); } catch (e) {}
    }, 2500);
  }
}

function drawPkTourneyWaitingOverlay(nowSec) {
  if (!pkTourney.active || pkTourney.mode === 'fight' || !pkTourney.data) return;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cx = VIEW_W * 0.5;
  const rNum = Number(pkTourney.data.roundNum || 1);
  const titleMap = {
    bye: `🎟️ 第 ${rNum} 輪幸運輪空晉級（+1 勝）！等待其他組打完...`,
    waiting: `🏆 你已晉級下一輪！等待其他組別完成第 ${rNum} 輪比賽...`,
    eliminated: `🥊 辛苦了！目前為第 ${rNum} 輪現場觀戰轉播...`
  };
  ctx.textAlign = 'center';
  ctx.font = '900 26px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText(titleMap[pkTourney.mode] || `🏟️ 第 ${rNum} 輪賽況轉播`, cx, 130);

  const matches = Object.values(pkTourney.data.matches || {});
  const stats = pkTourney.data.stats || {};
  const cardW = 540;
  const startY = 170;
  matches.slice(0, 8).forEach((m, idx) => {
    const y = startY + idx * 54;
    const n1 = (stats[m.p1Uid] && stats[m.p1Uid].name) || '選手1';
    const n2 = m.p2Uid ? ((stats[m.p2Uid] && stats[m.p2Uid].name) || '選手2') : '🎟️ 輪空晉級';
    const wName = m.winnerUid && stats[m.winnerUid] ? stats[m.winnerUid].name : '';
    ctx.fillStyle = m.done ? 'rgba(21, 128, 61, 0.32)' : 'rgba(30, 41, 59, 0.9)';
    ctx.strokeStyle = m.done ? '#4ade80' : '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2, y, cardW, 44, 12);
    ctx.fill(); ctx.stroke();

    ctx.font = '900 16px "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(`第 ${idx + 1} 組：${n1}  VS  ${n2}`, cx - cardW / 2 + 18, y + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = m.done ? '#86efac' : '#fde047';
    ctx.fillText(m.done ? `✅ ${wName} 晉級` : `🔥 激戰中${'.'.repeat(1 + (Math.floor(nowSec * 3) % 3))}`, cx + cardW / 2 - 18, y + 28);
  });
  ctx.restore();
}

function setupPkArenaFighters() {
  if (!isPkArenaStage() || !Array.isArray(players) || !players.length) return;
  // 多人連線且確實有 2 位以上真人玩家時，進入「隨機分組淘汰錦標賽」模式！
  if (typeof onlineCoop !== 'undefined' && onlineCoop.inMatch && players.length >= 2) {
    pkState.aiEnabled = false;
    pkState.trainingMode = false;
    if (typeof getPkProjectileSheet === 'function' && typeof getPkHeroPoseSheet === 'function') {
      for (let i = 0; i < players.length; i++) {
        const hk = players[i] && players[i].hero ? players[i].hero.key : '';
        if (hk) { getPkProjectileSheet(); getPkHeroPoseSheet(hk, 'hadou'); getPkHeroPoseSheet(hk, 'shoryu'); }
      }
    }
    startPkTournamentOnline();
    return;
  }

  // 無人連線（單人進入、或開了連線房但沒人加入）→ 自動進入「🥋 格鬥訓練模式」，由電腦隨機操作其他主角陪打！
  if (players.length < 2) {
    const p1Key = players[0] && players[0].hero ? players[0].hero.key : 'hero1';
    const candIdx = [];
    for (let i = 0; i < HEROES.length; i++) {
      if (HEROES[i].key !== p1Key) candIdx.push(i);
    }
    const aiHeroIdx = candIdx.length ? candIdx[Math.floor(Math.random() * candIdx.length)] : 1;
    const aiHero = HEROES[aiHeroIdx];
    const aiP = createPlayer(1, aiHeroIdx, `🤖 ${aiHero.name}`);
    aiP.isPkAi = true;
    aiP.cosmetics = { hat: 'hat_headband', back: '', aura: '', style: '' };
    players.push(aiP);
    pkState.aiEnabled = true;
    pkState.trainingMode = true;
    pkState.aiDifficulty = pkPreferredAiDiff || 'normal';
    pkState.trainingEndless = false;
    pkState.trainingCheatUsed = false;
    if (typeof showToast === 'function') {
      showToast(`🥋 無人連線自動轉「格鬥訓練模式」！由 🤖 ${aiHero.name} 陪你對打練招！`, 2600);
    }
  } else {
    pkState.aiEnabled = false;
    pkState.trainingMode = false;
  }

  // 預先暖機載入波動拳與角色專屬格鬥動作 1×4 精靈圖
  if (typeof getPkProjectileSheet === 'function' && typeof getPkHeroPoseSheet === 'function') {
    for (let i = 0; i < players.length; i++) {
      const hk = players[i] && players[i].hero ? players[i].hero.key : '';
      if (hk) { getPkProjectileSheet(); getPkHeroPoseSheet(hk, 'hadou'); getPkHeroPoseSheet(hk, 'shoryu'); }
    }
  }
  pkTourney.active = false;
  // 單機模式只取前兩位作為 1v1 格鬥選手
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
  if (typeof clearOnlineCoopActions === 'function') clearOnlineCoopActions();
  pkState.round = roundNum;
  pkState.hp = [PK_MAX_HP, PK_MAX_HP];
  pkState.trailHp = [PK_MAX_HP, PK_MAX_HP];
  pkState.projectiles = [];
  pkState.impacts = [];
  pkState.pendingShots = [];
  pkState.pendingVolleys = [];
  pkState.slowMoTimer = 0;
  pkState.slowMoScale = 1;
  pkState.bgDimAlpha = 0;
  pkState.speedLineTimer = 0;
  pkState.callout = null;
  pkState.comboCount = [0, 0];
  pkState.comboTimer = [0, 0];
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
    p.pkShoryuDur = 0.72;
    p.pkShoryuHits = 0;
    p.pkShoryuNextHitCd = 0;
    p.pkHadouAnimTimer = 0;
    p.pkHadouAnimDur = 0.68;
    p.pkShieldTimer = 0;
    p.pkSpinDashTimer = 0;
    p.pkSpinHitCd = 0;
    p._pkAfterimageTimer = 0;
    p._pkAfterimageCd = 0;
    p._pkAfterimageColor = '';
    p.pkSpecialCd = 0;
    p.pkBlocking = false;
    p.pkUltUsedThisRound = false;
    p._pkMaxNotified = false;
    if (roundNum === 1) p.energy = 0;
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
  const codes = hist.filter((x) => nowSec - x.t <= 0.62).map((x) => x.code);
  const seq = codes.join(',');
  const pk = playerKeys[p.slot] || {};
  const pj = joyInputs[p.slot] || { x: 0, y: 0 };

  // 1. 昇龍拳判定：經典「→ ↓ →」或簡易「按住 ↑ + 攻擊」
  const hasShoryuMotion = /(?:F,D,DF|F,D,F|F,DF,F|F,D,DF,F)/.test(seq);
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

function canPkUseUltimate(p) {
  if (!p) return false;
  if (pkState && pkState.trainingMode && pkState.trainingEndless) return true;
  return !p.pkUltUsedThisRound;
}

function addPkEnergy(fighter, amount) {
  if (!fighter || !amount || amount <= 0) return;
  let multE = 1.0;
  if (!fighter.isRemote && typeof getEquippedPartyWeapon === 'function') {
    const lpE = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
    const wE = getEquippedPartyWeapon();
    if (fighter === lpE && wE && wE.pkEnergyMult > 1) multE = wE.pkEnergyMult;
  }
  const prev = Number(fighter.energy || 0);
  const next = Math.min(100, prev + Math.round(amount * multE));
  fighter.energy = next;
  // ⚡ MAX 滿氣覺醒瞬間提示（音效＋金紅粒子＋頭頂覺醒大字）
  if (prev < 100 && next >= 100 && !fighter._pkMaxNotified && canPkUseUltimate(fighter)) {
    fighter._pkMaxNotified = true;
    const dims = getPlayerDims(fighter, true);
    playPkSfx('max_ready', 'powerup');
    if (typeof spawnParticles === 'function') {
      spawnParticles(fighter.x, fighter.y - dims.h * 0.65, '#fde047', 22, true);
      spawnParticles(fighter.x, fighter.y - dims.h * 0.65, '#fb7185', 14, true);
    }
    if (typeof addFloatText === 'function') {
      addFloatText(fighter.x, fighter.y - dims.h - 34, '⚡ MAX！必殺技就緒！！', '#fde047');
    }
    const localP = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
    if (fighter === localP && typeof showToast === 'function') {
      showToast('🔥 氣條集滿 MAX！快按【絕招】施放專屬大招逆轉戰局！', 2200);
    }
  }
}

function handlePkUltimate(p = players[0]) {
  if (!isPkArenaStage() || !pkState.active || pkState.phase !== 'fight') return;
  if (!p || p.koPlaying || (p.pkHitstun || 0) > 0) return;
  if (!canPkUseUltimate(p)) {
    showToast('⏳ 每回合限放 1 次大招，請留到下一回合決勝負！', 1600);
    return;
  }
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
  playPkSfx('punch', 'kick');

  const dims = getPlayerDims(p, true);
  const hitX = p.x + dir * (dims.w * 0.72 + 44);
  const hitY = p.y - dims.h * 0.68;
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
      applyPkDamage(opp, p, 24, dir * 240, -140, '🥊 連擊命中！', false, false, 'punch');
    }
  }
}

function triggerPkCinematicFx(p, titleEn, titleZh, mainColor, slowDur, slowScale, dimAlpha) {
  const isMob = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER);
  const isCompact = isMob || (typeof isPkCompactViewport === 'function' && isPkCompactViewport());
  // 🚀 極簡流暢優化：移除波動拳／昇龍拳造成的慢動作卡頓、壓暗背景、放射速度線與花俏大字！
  pkState.slowMoTimer = 0;
  pkState.slowMoScale = 1;
  pkState.bgDimAlpha = 0;
  pkState.speedLineTimer = 0;
  if (isCompact) {
    pkState.callout = null;
    return;
  }
  // 僅電腦大螢幕保留精簡短促招式名稱提示（不壓暗、不減速）
  pkState.callout = {
    titleEn,
    titleZh,
    color: mainColor,
    timer: 0.45,
    maxTimer: 0.45,
    dir: p.facing || 1
  };
}

function triggerPkHadouken(p, fromRemote = false) {
  if (!p || pkState.phase !== 'fight') return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.crouching = false;
  let hadouCd = 0.82;
  if (!p.isRemote && typeof getEquippedPartyWeapon === 'function') {
    const lpH = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
    const wH = getEquippedPartyWeapon();
    if (p === lpH && wH && wH.pkHadouCdBonus > 0) hadouCd = Math.max(0.62, 0.82 - wH.pkHadouCdBonus);
  }
  p.pkSpecialCd = hadouCd;
  p.atkAnimTimer = 0.68;
  p.pkHadouAnimDur = 0.68;
  p.pkHadouAnimTimer = 0.68;

  const isMobH = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER);
  p._pkAfterimageTimer = 0;

  const dims = getPlayerDims(p, true);
  triggerPkCinematicFx(p, 'HADOUKEN!', '波動拳!!', '#38bdf8', 0, 1, 0);
  playSfx('powerup');
  spawnParticles(p.x - dir * 18, p.y - dims.h * 0.58, '#38bdf8', isMobH ? 4 : 8, true);

  if (!Array.isArray(pkState.pendingShots)) pkState.pendingShots = [];
  pkState.pendingShots.push({
    owner: p,
    ownerIdx: getPkFighterIndex(p),
    dir,
    delay: 0.14,
    isSuper: false,
    fromRemote
  });

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'hadouken', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }
}

function triggerPkShoryuken(p, fromRemote = false) {
  if (!p || pkState.phase !== 'fight') return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.crouching = false;
  p.pkSpecialCd = 1.15;
  p.atkAnimTimer = 0.88;
  p.pkShoryuDur = 0.88;
  p.pkShoryuTimer = 0.88;
  p.pkShoryuHits = 0;
  p.pkShoryuNextHitCd = 0;
  p.invulnTimer = Math.max(p.invulnTimer || 0, 0.56);

  const isMobS = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER);
  p._pkAfterimageTimer = 0;

  if (!p.isRemote) {
    p.vx = dir * 265;
    p.vy = -1140; // 衝天昇龍！最高點拳頭直接打到上方血條！
    p.onGround = false;
  }

  const dims = getPlayerDims(p, true);
  triggerPkCinematicFx(p, 'SHORYUKEN!', '昇龍拳!!', '#fb923c', 0, 1, 0);
  playPkSfx('shoryuken', 'ult', p.hero && p.hero.key);
  if (!isMobS) shakeTime = Math.max(shakeTime, 0.12);
  spawnParticles(p.x, p.y - dims.h * 0.45, '#fb923c', isMobS ? 6 : 12, true);

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'shoryuken', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }
}

function triggerPkSuper(p, fromRemote = false) {
  if (!p || pkState.phase !== 'fight') return;
  if (!fromRemote && !canPkUseUltimate(p)) return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : p.facing;
  p.facing = dir;
  p.crouching = false;
  p.energy = 0;
  p._pkMaxNotified = false;
  if (!(pkState.trainingMode && pkState.trainingEndless)) {
    p.pkUltUsedThisRound = true;
  }
  p.pkSpecialCd = 1.25;
  p.invulnTimer = Math.max(p.invulnTimer || 0, 0.75);

  if (!fromRemote && onlineCoop.inMatch && !p.isRemote) {
    broadcastCoopAction('pkMove', { kind: 'super', x: Math.round(p.x), y: Math.round(p.y), f: dir });
  }

  // 🎬 觸發原汁原味全螢幕大招 Cut-In 過場動畫（含專屬色聚光帶、立繪特寫、大招名與大招台詞！）
  if (typeof cutIn !== 'undefined') {
    gameState = 'cutin';
    cutIn.active = true;
    cutIn.actor = p;
    cutIn.duration = 1.25;
    cutIn.timer = 1.25;
    cutIn.pkFromRemote = !!fromRemote;
    cutIn.petals = [];
    for (let i = 0; i < 28; i++) {
      cutIn.petals.push({
        x: Math.random() * VIEW_W,
        y: Math.random() * VIEW_H,
        vx: 190 + Math.random() * 290,
        vy: -50 + Math.random() * 100,
        r: 8 + Math.random() * 13,
        rot: Math.random() * Math.PI * 2
      });
    }
    if (typeof playHeroUltAudio === 'function' && p.hero && p.hero.key) {
      playHeroUltAudio(p.hero.key);
    } else {
      playSfx('ult');
    }
  } else {
    executePkHeroUltimate(p, fromRemote);
  }
}

/* 🌟 13 位向日葵英雄・原汁原味專屬格鬥大招引擎（Cut-In 過場結束瞬間華麗炸裂！） */
function executePkHeroUltimate(p, fromRemote = false) {
  if (!p || !isPkArenaStage() || pkState.phase !== 'fight') return;
  const opp = getPkOpponent(p);
  const dir = opp ? (opp.x >= p.x ? 1 : -1) : (p.facing || 1);
  p.facing = dir;
  p.crouching = false;
  p.atkAnimTimer = 0.85;
  p.pkHadouAnimDur = 0.85;
  p.pkHadouAnimTimer = 0.85;
  p.ultBurstTimer = 0.9;
  p.invulnTimer = Math.max(p.invulnTimer || 0, 0.65);

  p._pkAfterimageMode = 'super';
  p._pkAfterimageTimer = 0.72;
  p._pkAfterimageCd = 0;
  p._pkAfterimageDecay = 1.7;
  p._pkAfterimageAlpha = 0.94;
  p._pkAfterimageStep = 0;

  const hk = (p.hero && p.hero.key) ? p.hero.key : 'hero1';
  const hCol = (p.hero && p.hero.color) ? p.hero.color : '#fde047';
  const ultTitle = (p.hero && p.hero.ultName) ? p.hero.ultName : '超級必殺技';
  const dims = getPlayerDims(p, true);
  const ownerIdx = getPkFighterIndex(p);
  const px = p.x;
  const py = p.y - dims.h * 0.70;

  triggerPkCinematicFx(p, 'ULTIMATE!!', ultTitle, hCol, 0.24, 0.42, 0.62);
  playSfx('ult');
  shakeTime = Math.max(shakeTime, 0.36);
  flashAlpha = Math.max(flashAlpha, 0.48);
  shockwaves.push({ x: px, y: py, r: 24, maxR: 280, alpha: 0.98, color: hCol });
  spawnParticles(px, py, hCol, 30, true);
  spawnParticles(px, py, '#fde047', 22, true);

  if (!Array.isArray(pkState.pendingVolleys)) pkState.pendingVolleys = [];
  const pushShot = (cfg) => {
    pkState.projectiles.push({
      ownerIdx,
      owner: p,
      x: cfg.x ?? (px + dir * (dims.w * 0.7 + 22)),
      y: cfg.y ?? py,
      vx: cfg.vx ?? (dir * 680),
      vy: cfg.vy ?? 0,
      gravity: cfg.gravity ?? 0,
      bounces: cfg.bounces ?? 0,
      boomerang: !!cfg.boomerang,
      boomerangTurned: false,
      boomerangTime: cfg.boomerangTime ?? 0.55,
      r: cfg.r ?? 36,
      dmg: cfg.dmg ?? 22,
      isSuper: true,
      ultKind: cfg.ultKind || 'energy',
      color: cfg.color || hCol,
      coreColor: cfg.coreColor || '#fde047',
      icon: cfg.icon || '',
      stunDur: cfg.stunDur || 0,
      kbX: cfg.kbX ?? (dir * 260),
      kbY: cfg.kbY ?? -260,
      hitLabel: cfg.hitLabel || `⚡ ${ultTitle}！`,
      life: cfg.life ?? 2.4,
      maxLife: cfg.life ?? 2.4,
      rot: 0,
      fromRemote: !!fromRemote
    });
  };
  const queueShot = (delay, cfg) => {
    pkState.pendingVolleys.push({ delay, fn: () => pushShot(cfg) });
  };

  if (hk === 'hero1') {
    // 1. 小睿睿：飛天俯衝・流星衝擊（6 顆斜降流星火雨轟炸擂台）
    if (!p.isRemote) { p.vy = -560; p.vx = dir * 240; p.onGround = false; }
    const targetBaseX = opp ? opp.x : (px + dir * 320);
    for (let m = 0; m < 6; m++) {
      queueShot(m * 0.11, {
        x: Math.max(90, Math.min(VIEW_W - 90, targetBaseX + (m - 2.5) * 95 - dir * 180)),
        y: 95,
        vx: dir * 310,
        vy: 640,
        r: 34,
        dmg: 22,
        ultKind: 'meteor',
        color: '#38bdf8',
        coreColor: '#fb923c',
        kbX: dir * 240,
        kbY: -320,
        hitLabel: '☄️ 流星衝擊命中！',
        life: 1.8
      });
    }
  } else if (hk === 'hero2') {
    // 2. 小晴：小睿睿浮游機甲・魔法硬幣風暴（巨型六芒星硬幣＋5 發浮游機甲連射）
    pushShot({
      x: px + dir * 65, y: py, vx: dir * 700, r: 52, dmg: 30,
      ultKind: 'hexCoin', color: '#fde047', coreColor: '#ef4444',
      kbX: dir * 320, kbY: -220, hitLabel: '✡️ 六芒星巨幣暴擊！', life: 2.2
    });
    for (let k = 0; k < 5; k++) {
      queueShot(0.16 + k * 0.12, {
        x: px + dir * 40,
        y: py - 70 + (k % 2 === 0 ? -24 : 32),
        vx: dir * 780,
        vy: (k % 2 === 0 ? 45 : -20),
        r: 26,
        dmg: 14,
        ultKind: 'hexCoin',
        color: '#facc15',
        coreColor: '#ffffff',
        kbX: dir * 180,
        kbY: -160,
        hitLabel: '🪙 浮游機甲魔法硬幣！',
        life: 1.9
      });
    }
  } else if (hk === 'hero3') {
    // 3. 呈呈：愛情玫瑰花・魅力風暴（連續 5 道粉紅玫瑰花瓣龍捲波）
    for (let k = 0; k < 5; k++) {
      queueShot(k * 0.11, {
        x: px + dir * 55,
        y: py - 35 + (k % 3) * 32,
        vx: dir * (610 + k * 25),
        vy: Math.sin(k * 1.4) * 65,
        r: 34,
        dmg: 18,
        ultKind: 'rose',
        color: '#ec4899',
        coreColor: '#fbcfe8',
        kbX: dir * 270,
        kbY: -260,
        hitLabel: '🌹 愛情玫瑰風暴！',
        life: 2.1
      });
    }
  } else if (hk === 'hero4') {
    // 4. 喬喬：萬色調色盤・靈感大爆發（超大範圍顏料震爆＋5 道高速七彩繪筆光束）
    if (!fromRemote && opp && !opp.koPlaying && Math.abs(opp.x - px) < 420) {
      applyPkDamage(opp, p, 30, dir * 340, -340, '🎨 靈感大爆發震波！', false, true, 'ult');
    }
    const rainbow = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8'];
    for (let k = 0; k < 5; k++) {
      queueShot(0.08 + k * 0.10, {
        x: px + dir * 60,
        y: py - 45 + k * 22,
        vx: dir * 820,
        r: 28,
        dmg: 16,
        ultKind: 'paintBeam',
        color: rainbow[k % rainbow.length],
        coreColor: '#ffffff',
        kbX: dir * 220,
        kbY: -180,
        hitLabel: '🖌️ 七彩繪筆光束！',
        life: 1.8
      });
    }
  } else if (hk === 'hero5') {
    // 5. 佑佑：超音速戰鬥陀螺（化身青綠高速陀螺全場狂飆多段撞擊）
    p.pkSpinDashTimer = 1.05;
    p.pkSpinHitCd = 0;
    p.pkSpinDir = dir;
    p.invulnTimer = Math.max(p.invulnTimer || 0, 1.1);
    if (!p.isRemote) {
      p.vx = dir * 760;
      p.vy = -120;
    }
    pushShot({
      x: px + dir * 70, y: py + 10, vx: dir * 720, r: 44, dmg: 26,
      ultKind: 'tornado', color: '#84cc16', coreColor: '#fef08a',
      kbX: dir * 360, kbY: -360, hitLabel: '🌀 戰鬥陀螺暴風！', life: 1.5
    });
  } else if (hk === 'hero6') {
    // 6. 神筆小馨馨：畫龍點睛・彩虹天橋（巨幅彩虹光浪＋5 顆七彩星雨）
    pushShot({
      x: px + dir * 70, y: py, vx: dir * 660, r: 54, dmg: 32,
      ultKind: 'rainbowWave', color: '#f97316', coreColor: '#fde047',
      kbX: dir * 350, kbY: -340, hitLabel: '🌈 彩虹天橋衝擊！', life: 2.2
    });
    const cols = ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
    const targetX = opp ? opp.x : (px + dir * 300);
    for (let k = 0; k < 5; k++) {
      queueShot(0.14 + k * 0.11, {
        x: Math.max(90, Math.min(VIEW_W - 90, targetX + (k - 2) * 80)),
        y: 110,
        vx: dir * 110,
        vy: 600,
        r: 26,
        dmg: 14,
        ultKind: 'paintBeam',
        color: cols[k],
        coreColor: '#ffffff',
        kbX: dir * 180,
        kbY: -200,
        hitLabel: '🎨 神筆星光墨雨！',
        life: 1.7
      });
    }
  } else if (hk === 'hero7') {
    // 7. 蔡捷捷：星光迪斯可・全場定身（音浪定身對手 1.4 秒＋連發 5 道迪斯可光環）
    if (!fromRemote && opp && !opp.koPlaying) {
      opp.pkHitstun = Math.max(opp.pkHitstun || 0, 1.35);
      addFloatText(opp.x, opp.y - dims.h - 24, '🎵 迪斯可定身！！', '#c084fc');
    }
    for (let k = 0; k < 5; k++) {
      queueShot(0.10 + k * 0.13, {
        x: px + dir * 60,
        y: py - 24 + (k % 2 === 0 ? -16 : 22),
        vx: dir * 720,
        r: 34,
        dmg: 17,
        ultKind: 'discoRing',
        color: k % 2 === 0 ? '#a855f7' : '#fde047',
        coreColor: '#ffffff',
        stunDur: 0.45,
        kbX: dir * 220,
        kbY: -220,
        hitLabel: '🎶 星光迪斯可音浪！',
        life: 2.0
      });
    }
  } else if (hk === 'hero8') {
    // 8. 榕妹妹：熊抱舞力全開・聖盾守護（回血 +45 HP＋6 秒減傷聖盾＋愛心音符大爆發）
    const healAmt = 45;
    pkState.hp[ownerIdx] = Math.min(PK_MAX_HP, pkState.hp[ownerIdx] + healAmt);
    p.hp = pkState.hp[ownerIdx];
    p.pkShieldTimer = 6.0;
    addFloatText(px, py - 50, `🐻💗 聖盾守護 ＋${healAmt} HP！`, '#4ade80');
    for (let k = 0; k < 4; k++) {
      queueShot(k * 0.12, {
        x: px + dir * 55,
        y: py - 30 + k * 20,
        vx: dir * 650,
        r: 36,
        dmg: 19,
        ultKind: 'heartNote',
        color: '#f43f5e',
        coreColor: '#fbcfe8',
        kbX: dir * 320,
        kbY: -300,
        hitLabel: '🐻 萌熊愛心衝擊！',
        life: 2.0
      });
    }
  } else if (hk === 'hero9') {
    // 9. 煊：煊光蘑菇大爆發（6 枚粉紅星光蘑菇能量波扇形齊射＋5 秒護盾）
    p.pkShieldTimer = Math.max(p.pkShieldTimer || 0, 5.0);
    for (let k = 0; k < 6; k++) {
      const angVy = (k - 2.5) * 65;
      queueShot(Math.floor(k / 2) * 0.14, {
        x: px + dir * 58,
        y: py,
        vx: dir * 690,
        vy: angVy,
        r: 32,
        dmg: 18,
        ultKind: 'pinkShroom',
        color: '#f472b6',
        coreColor: '#fef08a',
        kbX: dir * 260,
        kbY: -240,
        hitLabel: '🍄 煊光蘑菇爆發！',
        life: 2.0
      });
    }
  } else if (hk === 'hero10') {
    // 10. 芳：紫韻星辰・蘑菇幻境爆發（6 枚紫星蘑菇流星斜降＋震暈＋護盾）
    p.pkShieldTimer = Math.max(p.pkShieldTimer || 0, 5.0);
    const targetX = opp ? opp.x : (px + dir * 300);
    for (let k = 0; k < 6; k++) {
      queueShot(k * 0.12, {
        x: Math.max(90, Math.min(VIEW_W - 90, targetX + (k - 2.5) * 88 - dir * 150)),
        y: 100,
        vx: dir * 280,
        vy: 610,
        r: 34,
        dmg: 19,
        ultKind: 'purpleShroom',
        color: '#c084fc',
        coreColor: '#fde047',
        stunDur: 0.65,
        kbX: dir * 240,
        kbY: -280,
        hitLabel: '🔮 紫星蘑菇幻境！',
        life: 1.9
      });
    }
  } else if (hk === 'hero11') {
    // 11. 卉：薔薇星冠・皇家聖光審判（8 道粉金薔薇星光劍雨從天降臨＋護盾）
    p.pkShieldTimer = Math.max(p.pkShieldTimer || 0, 5.0);
    const targetX = opp ? opp.x : (px + dir * 280);
    for (let k = 0; k < 8; k++) {
      queueShot(k * 0.09, {
        x: Math.max(95, Math.min(VIEW_W - 95, targetX + (k - 3.5) * 74)),
        y: 90,
        vx: dir * 90,
        vy: 740,
        r: 30,
        dmg: 16,
        ultKind: 'roseSword',
        color: '#f472b6',
        coreColor: '#fef08a',
        stunDur: 0.45,
        kbX: dir * 210,
        kbY: -260,
        hitLabel: '👑 皇家聖光劍雨！',
        life: 1.6
      });
    }
  } else if (hk === 'hero12') {
    // 12. 翊：蒼穹飛翼・雷霆流星殺球（6 顆高速彈地雷霆烈焰排球連彈追擊＋護盾）
    p.pkShieldTimer = Math.max(p.pkShieldTimer || 0, 5.0);
    if (!p.isRemote) { p.vy = -440; p.onGround = false; }
    for (let k = 0; k < 6; k++) {
      queueShot(k * 0.13, {
        x: px + dir * 60,
        y: py - 50,
        vx: dir * (620 + (k % 3) * 70),
        vy: -140 - (k % 2) * 120,
        gravity: 1350,
        bounces: 4,
        r: 32,
        dmg: 18,
        ultKind: 'volleyball',
        color: '#0ea5e9',
        coreColor: '#fde047',
        stunDur: 0.4,
        kbX: dir * 280,
        kbY: -340,
        hitLabel: '🏐 雷霆流星殺球！',
        life: 2.5
      });
    }
  } else {
    // 13. 宸（與預設）：超音速・蒼雷疾走（3 支超巨大迴旋蒼雷接力棒，去回雙段雷爆貫穿＋護盾）
    p.pkShieldTimer = Math.max(p.pkShieldTimer || 0, 5.5);
    if (!p.isRemote) { p.vx = dir * 480; }
    for (let k = 0; k < 3; k++) {
      queueShot(k * 0.18, {
        x: px + dir * 70,
        y: py - 24 + k * 26,
        vx: dir * 760,
        boomerang: true,
        boomerangTime: 0.52,
        r: 44,
        dmg: 28,
        ultKind: 'thunderBaton',
        color: '#2563eb',
        coreColor: '#7dd3fc',
        stunDur: 0.55,
        kbX: dir * 320,
        kbY: -320,
        hitLabel: '⚡ 蒼雷迴旋巨棒！',
        life: 1.7
      });
    }
  }
}

function applyPkDamage(victim, attacker, rawDmg, kbX, kbY, hitLabel, fromRemote = false, ignoreInvuln = false, sourceType = 'punch') {
  if (!victim || pkState.phase !== 'fight') return;
  if (!fromRemote && !ignoreInvuln && (victim.invulnTimer || 0) > 0) return;

  const vIdx = getPkFighterIndex(victim);
  const aIdx = attacker ? getPkFighterIndex(attacker) : (vIdx === 0 ? 1 : 0);
  const blocked = !!victim.pkBlocking;
  const hasShield = (victim.pkShieldTimer || 0) > 0;
  const shieldMult = hasShield ? 0.55 : 1.0;
  let wpnAtkMult = 1.0;
  let wpnDefMult = 1.0;
  if (typeof getEquippedPartyWeapon === 'function') {
    const myWpn = getEquippedPartyWeapon();
    const lpPk = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
    if (myWpn && lpPk) {
      if (attacker === lpPk && myWpn.pkDmgMult > 1) {
        wpnAtkMult = myWpn.pkDmgMult;
        if (myWpn.id === 'wpn_sun_sword' && typeof spawnParticles === 'function') {
          spawnParticles(victim.x, victim.y - 54, '#fde047', 6, true);
        }
      }
      if (victim === lpPk && myWpn.pkDefMult < 1) {
        wpnDefMult = myWpn.pkDefMult;
      }
    }
  }
  const finalDmg = Math.max(4, Math.round((blocked ? rawDmg * 0.3 : rawDmg) * shieldMult * wpnAtkMult * wpnDefMult));

  pkState.hp[vIdx] = Math.max(0, pkState.hp[vIdx] - finalDmg);
  victim.hp = pkState.hp[vIdx];

  if (!victim.isRemote) {
    victim.vx = blocked ? kbX * 0.35 : kbX;
    if (!blocked && kbY < 0) {
      victim.vy = kbY;
      victim.onGround = false;
    }
    victim.pkHitstun = blocked ? 0.14 : 0.32;
    victim.invulnTimer = ignoreInvuln ? 0.06 : (blocked ? 0.18 : 0.34);
  }

  // 🥊 命中頓幀（Hit-Stop）＋ 畫面震動 ＋ 白閃 ＋ 連擊數計數
  if (!blocked) {
    if (Array.isArray(pkState.comboCount)) {
      pkState.comboCount[aIdx] = (pkState.comboCount[aIdx] || 0) + 1;
      pkState.comboTimer[aIdx] = 1.55;
    }
    if (typeof hitStopTimer !== 'undefined') {
      const isMobHit = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER);
    if (!isMobHit) hitStopTimer = Math.max(hitStopTimer, rawDmg >= 45 ? 0.06 : 0.03);
    }
    shakeTime = Math.max(shakeTime, rawDmg >= 45 ? 0.26 : (rawDmg >= 24 ? 0.18 : 0.12));
    flashAlpha = Math.max(flashAlpha, rawDmg >= 45 ? 0.36 : (rawDmg >= 24 ? 0.20 : 0.10));
  } else {
    if (typeof hitStopTimer !== 'undefined') {
      hitStopTimer = Math.max(hitStopTimer, 0.035);
    }
  }

  // ⚡ 稀有大招集氣曲線：大招本身「絕不自回氣」，普通招式放慢集氣，挨打與成功格擋提供逆轉集氣
  let atkGain = 0;
  let vicGain = 0;
  if (sourceType === 'ult') {
    atkGain = 0;
    vicGain = blocked ? 3 : 4;
  } else if (sourceType === 'shoryu') {
    atkGain = blocked ? 2 : 4; // 3 段全中 +12%
    vicGain = blocked ? 3 : 4;
  } else if (sourceType === 'hadouken') {
    atkGain = blocked ? 4 : 8;
    vicGain = blocked ? 5 : 7;
  } else {
    atkGain = blocked ? 3 : 6;
    vicGain = blocked ? 5 : 7;
  }
  if (attacker && atkGain > 0) addPkEnergy(attacker, atkGain);
  if (vicGain > 0) addPkEnergy(victim, vicGain);

  const vDims = getPlayerDims(victim);
  if (blocked) {
    playPkSfx('block', 'stomp');
    spawnParticles(victim.x, victim.y - vDims.h * 0.55, '#38bdf8', 12, true);
    addFloatText(victim.x, victim.y - vDims.h - 14, `🛡️ 格擋！-${finalDmg}`, '#7dd3fc');
  } else {
    playPkSfx((rawDmg >= 28 || sourceType === 'ult') ? 'hit_heavy' : 'hit_light', 'bossHit');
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
    if (pkState.trainingMode && pkState.trainingEndless) {
      pkState.hp[vIdx] = PK_MAX_HP;
      pkState.trailHp[vIdx] = PK_MAX_HP;
      victim.hp = PK_MAX_HP;
      addFloatText(victim.x, victim.y - vDims.h - 36, '♾️ 練招自動回血！', '#4ade80');
    } else {
      finishPkRound(aIdx, false);
    }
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

  // 👑 冠軍星辰戒：贏下 PK 回合額外贈送 +15 金幣！
  let ringBonusTxt = '';
  if (winner && !winner.isRemote && typeof getEquippedPartyWeapon === 'function') {
    const lpW = (typeof getLocalPlayer === 'function') ? getLocalPlayer() : players[0];
    const wR = getEquippedPartyWeapon();
    if (winner === lpW && wR && wR.pkWinCoinBonus > 0 && currentStudent) {
      currentStudent.bankCoins = Math.max(0, Number(currentStudent.bankCoins || 0)) + wR.pkWinCoinBonus;
      if (typeof saveStudentSession === 'function') saveStudentSession(currentStudent);
      if (typeof renderStudentUI === 'function') renderStudentUI();
      ringBonusTxt = `（👑 星辰戒 +${wR.pkWinCoinBonus} 幣）`;
    }
  }
  pkState.bannerText = byTimeout ? 'TIME OVER!' : 'K.O.!!';
  pkState.subBannerText = `${winner ? (winner.displayName || winner.hero.name) : `P${winnerIdx + 1}`} 拿下第 ${pkState.round} 回合！${ringBonusTxt}`;
  shakeTime = 0.35;
  playPkSfx('ko', 'win');
}

function handleRemotePkAction(ev, actor) {
  if (!isPkArenaStage() || !ev || !actor) return;
  if (pkTourney.active && pkTourney.myOppUid && ev.uid !== pkTourney.myOppUid) return;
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
  const cfg = getPkAiDiffConfig();
  const dist = opp.x - ai.x;
  const absDist = Math.abs(dist);
  const dir = dist >= 0 ? 1 : -1;
  ai.facing = dir;

  pkState.aiDecisionCd -= dt;
  if (pkState.aiDecisionCd <= 0) {
    pkState.aiDecisionCd = cfg.cdMin + Math.random() * cfg.cdRange;
    ai.pkBlocking = false;
    const roll = Math.random();

    // 偵測對手波動拳靠近時依難度決定跳過或格擋
    const incoming = pkState.projectiles.find((pr) => pr.owner !== ai && Math.abs(pr.x - ai.x) < 235);
    if (incoming) {
      if (roll < cfg.dodgeChance && ai.onGround) {
        ai.vy = -660;
        ai.onGround = false;
      } else if (roll < cfg.dodgeChance + cfg.blockChance * 0.6) {
        ai.pkBlocking = true;
        pkState.aiMoveDir = 0;
      }
      return;
    }

    if ((ai.energy || 0) >= 100 && canPkUseUltimate(ai) && roll < cfg.superChance) {
      triggerPkSuper(ai, false);
      return;
    }

    if (absDist < 155) {
      if (roll < cfg.shoryuChance && (ai.pkSpecialCd || 0) <= 0) {
        triggerPkShoryuken(ai, false);
      } else if (roll < cfg.punchChance) {
        triggerPkNormalPunch(ai, false);
      } else if (roll < cfg.punchChance + cfg.blockChance * 0.5) {
        ai.pkBlocking = true;
        pkState.aiMoveDir = -dir;
      } else {
        pkState.aiMoveDir = 0;
      }
    } else if (absDist < 420) {
      if (roll < cfg.hadouChance && (ai.pkSpecialCd || 0) <= 0) {
        triggerPkHadouken(ai, false);
      } else if (roll < 0.78) {
        pkState.aiMoveDir = dir;
      } else {
        pkState.aiMoveDir = 0;
      }
    } else {
      if (roll < cfg.hadouChance * 1.15 && (ai.pkSpecialCd || 0) <= 0) {
        triggerPkHadouken(ai, false);
      } else {
        pkState.aiMoveDir = dir;
      }
    }
  }

  if (ai.onGround && (ai.pkShoryuTimer || 0) <= 0 && (ai.pkSpinDashTimer || 0) <= 0) {
    ai.vx = ai.pkBlocking ? 0 : pkState.aiMoveDir * cfg.speed;
  }
}

function spawnPkHadoukenImpact(x, y, isSuper = false, isClash = false) {
  if (isClash) playPkSfx('clash', 'stomp');
  if (!pkState || !Array.isArray(pkState.impacts)) pkState.impacts = [];
  if (pkState.impacts.length >= 12) pkState.impacts.shift();
  const dur = isSuper ? 0.36 : (isClash ? 0.30 : 0.26);
  pkState.impacts.push({
    x,
    y,
    life: dur,
    maxLife: dur,
    size: isSuper ? 200 : (isClash ? 160 : 136),
    isSuper: !!isSuper,
    isClash: !!isClash,
    rot: (Math.random() - 0.5) * 0.45
  });
}

function updatePartyPkArena(dt) {
  if (!isPkArenaStage() || !pkState.active) return;
  camX = 0;
  updatePkComboBarVisibility();

  // 更新波動拳第 4 格命中／對撞爆裂特效（K.O. 瞬間也能完整播完）
  if (Array.isArray(pkState.impacts) && pkState.impacts.length) {
    for (let i = pkState.impacts.length - 1; i >= 0; i--) {
      pkState.impacts[i].life -= dt;
      if (pkState.impacts[i].life <= 0) pkState.impacts.splice(i, 1);
    }
  }

  // 更新背景壓暗、放射速度線、漫畫招式大字、連擊計時與延遲發射波動拳
  if ((pkState.bgDimAlpha || 0) > 0) pkState.bgDimAlpha = Math.max(0, pkState.bgDimAlpha - dt * 1.15);
  if ((pkState.speedLineTimer || 0) > 0) pkState.speedLineTimer = Math.max(0, pkState.speedLineTimer - dt);
  if (pkState.callout) {
    pkState.callout.timer -= dt;
    if (pkState.callout.timer <= 0) pkState.callout = null;
  }
  if (Array.isArray(pkState.comboTimer)) {
    for (let ci = 0; ci < 2; ci++) {
      if ((pkState.comboTimer[ci] || 0) > 0) {
        pkState.comboTimer[ci] -= dt;
        if (pkState.comboTimer[ci] <= 0) pkState.comboCount[ci] = 0;
      }
    }
  }
  if (Array.isArray(pkState.pendingShots) && pkState.pendingShots.length) {
    for (let si = pkState.pendingShots.length - 1; si >= 0; si--) {
      const sh = pkState.pendingShots[si];
      sh.delay -= dt;
      if (sh.delay <= 0) {
        pkState.pendingShots.splice(si, 1);
        const owner = sh.owner;
        if (owner && !owner.koPlaying && pkState.phase === 'fight') {
          const dims = getPlayerDims(owner, true);
          const dir = sh.dir || owner.facing || 1;
          const sx = owner.x + dir * (dims.w * 0.72 + (sh.isSuper ? 28 : 24));
          const sy = owner.y - dims.h * 0.72;
          pkState.projectiles.push({
            ownerIdx: sh.ownerIdx,
            owner,
            x: sx,
            y: sy,
            vx: dir * (sh.isSuper ? 780 : 650),
            r: sh.isSuper ? 62 : 36,
            dmg: sh.isSuper ? 74 : 36,
            isSuper: !!sh.isSuper,
            color: sh.isSuper ? (owner.hero.color || '#c084fc') : '#38bdf8',
            coreColor: sh.isSuper ? '#fde047' : '#ffffff',
            life: sh.isSuper ? 2.5 : 2.2,
            fromRemote: !!sh.fromRemote
          });
          if (sh.isSuper) playSfx('ult');
          else playPkSfx('hadouken', 'fireball', owner && owner.hero && owner.hero.key);
          shakeTime = Math.max(shakeTime, sh.isSuper ? 0.28 : 0.13);
          shockwaves.push({ x: sx, y: sy, r: sh.isSuper ? 22 : 14, maxR: sh.isSuper ? 230 : 105, alpha: 0.95, color: sh.isSuper ? '#fde047' : '#38bdf8' });
          spawnParticles(sx, sy, sh.isSuper ? '#fde047' : '#38bdf8', sh.isSuper ? 28 : 18, true);
        }
      }
    }
  }

  // 依序觸發 13 位英雄專屬大招的延遲波次（流星雨／浮游機甲／聖光劍雨／排球連發等）
  if (Array.isArray(pkState.pendingVolleys) && pkState.pendingVolleys.length) {
    for (let vi = pkState.pendingVolleys.length - 1; vi >= 0; vi--) {
      const v = pkState.pendingVolleys[vi];
      v.delay -= dt;
      if (v.delay <= 0) {
        pkState.pendingVolleys.splice(vi, 1);
        if (pkState.phase === 'fight' && typeof v.fn === 'function') v.fn();
      }
    }
  }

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
    if (p.y < 185) { p.y = 185; if (p.vy < 0) p.vy = 0; }
    if ((p.pkHitstun || 0) > 0) p.pkHitstun = Math.max(0, p.pkHitstun - dt);
    if ((p.pkSpecialCd || 0) > 0) p.pkSpecialCd = Math.max(0, p.pkSpecialCd - dt);
    if ((p.pkHadouAnimTimer || 0) > 0) p.pkHadouAnimTimer = Math.max(0, p.pkHadouAnimTimer - dt);
    if ((p.pkShieldTimer || 0) > 0) p.pkShieldTimer = Math.max(0, p.pkShieldTimer - dt);
    if ((p.pkSpinDashTimer || 0) > 0) {
      p.pkSpinDashTimer = Math.max(0, p.pkSpinDashTimer - dt);
      if ((p.pkSpinHitCd || 0) > 0) p.pkSpinHitCd = Math.max(0, p.pkSpinHitCd - dt);
      if (!p.isRemote) {
        p.vx = (p.pkSpinDir || p.facing || 1) * 680;
        if (p.x <= PK_LEFT_WALL + 14) p.pkSpinDir = 1;
        if (p.x >= PK_RIGHT_WALL - 14) p.pkSpinDir = -1;
      }
      if (Math.random() < 0.9) spawnParticles(p.x, p.y - 50, '#84cc16', 2, true);
      const sOpp = getPkOpponent(p);
      if (!p.isRemote && sOpp && !sOpp.koPlaying && (p.pkSpinHitCd || 0) <= 0) {
        const dP = getPlayerDims(p, true), dO = getPlayerDims(sOpp, true);
        if (Math.abs(p.x - sOpp.x) < (dP.w + dO.w) * 0.65 + 24 && Math.abs(p.y - sOpp.y) < dP.h + 40) {
          p.pkSpinHitCd = 0.22;
          const pushD = sOpp.x >= p.x ? 1 : -1;
          applyPkDamage(sOpp, p, 22, pushD * 260, -280, '🌀 超音速陀螺連擊！', false, true, 'ult');
        }
      }
    }
    // 彩色殘影取樣器（波動拳冰藍殘影／昇龍拳青藍→金黃→烈焰橘紅漸層殘影）
    if ((p._pkAfterimageTimer || 0) > 0) {
      p._pkAfterimageTimer = Math.max(0, p._pkAfterimageTimer - dt);
      p._pkAfterimageCd = (p._pkAfterimageCd || 0) - dt;
      if (p._pkAfterimageCd <= 0) {
        p._pkAfterimageCd = p._pkAfterimageMode === 'shoryu' ? 0.052 : 0.048;
        const shoryuPalette = ['#38bdf8', '#22d3ee', '#fde047', '#fb923c', '#ef4444'];
        const step = p._pkAfterimageStep || 0;
        p._pkAfterimageStep = step + 1;
        if (p._pkAfterimageMode === 'shoryu') {
          p._pkAfterimageColor = shoryuPalette[Math.min(shoryuPalette.length - 1, step)];
        } else if (p._pkAfterimageMode === 'super') {
          p._pkAfterimageColor = step % 2 === 0 ? '#fde047' : (p.hero.color || '#c084fc');
        } else {
          p._pkAfterimageColor = '#38bdf8';
        }
        p._captureAfterimage = true;
      }
      if (p._pkAfterimageTimer <= 0) p._pkAfterimageColor = '';
    }

    if ((p.pkShoryuTimer || 0) > 0) {
      p.pkShoryuTimer = Math.max(0, p.pkShoryuTimer - dt);
      if ((p.pkShoryuNextHitCd || 0) > 0) p.pkShoryuNextHitCd = Math.max(0, p.pkShoryuNextHitCd - dt);
      // 最高點滯空定格感：在上方血條前帥氣定格停住一下再落下
      if (!p.isRemote && p.pkShoryuTimer < 0.28 && p.vy > -80 && p.vy < 200) {
        p.vy *= 0.82;
      }
      if (Math.random() < 0.9) {
        const ang = nowSec * 20 + (p.pkShoryuTimer * 12);
        spawnParticles(p.x + Math.cos(ang) * 28, p.y - 80 + Math.sin(ang) * 20, Math.random() < 0.5 ? '#fb923c' : '#fde047', 2, true);
      }
      // 昇龍拳「3 段衝天火焰連擊」！一路把對手打飛到血條高度！
      const opp = getPkOpponent(p);
      if (!p.isRemote && (p.pkShoryuHits || 0) < 3 && (p.pkShoryuNextHitCd || 0) <= 0 && opp && !opp.koPlaying && p.pkShoryuTimer > 0.18) {
        const dP = getPlayerDims(p, true);
        const dO = getPlayerDims(opp, true);
        if (Math.abs(p.x - opp.x) < (dP.w + dO.w) * 0.58 + 58 && Math.abs(p.y - opp.y) < dP.h + 88) {
          p.pkShoryuHits = (p.pkShoryuHits || 0) + 1;
          p.pkShoryuNextHitCd = 0.095;
          const isFinalHit = p.pkShoryuHits >= 3;
          const pushDir = opp.x >= p.x ? 1 : -1;
          const hitDmg = isFinalHit ? 22 : 16;
          applyPkDamage(
            opp,
            p,
            hitDmg,
            pushDir * (isFinalHit ? 390 : 130),
            isFinalHit ? -780 : -520,
            isFinalHit ? '🔥 昇龍烈焰終結！！' : `🔥 昇龍連擊 ${p.pkShoryuHits} HIT!`,
            false,
            true,
            'shoryu'
          );
          shockwaves.push({ x: (p.x + opp.x) * 0.5, y: opp.y - dO.h * 0.6, r: 12, maxR: isFinalHit ? 140 : 85, alpha: 0.92, color: isFinalHit ? '#ef4444' : '#fde047' });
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
      const rFightKey = `fight${Math.max(1, Math.min(3, Number(pkState.round || 1)))}`;
      playPkSfx(rFightKey, 'powerup');
    }
    return;
  }

  if (pkState.phase === 'ko') {
    pkState.phaseTimer -= dt;
    if (pkState.phaseTimer <= 0) {
      // 三戰兩勝判定
      if (pkState.wins[0] >= 2 || pkState.wins[1] >= 2) {
        const champIdx = pkState.wins[0] >= 2 ? 0 : 1;
        const champ = players[champIdx];
        if (pkTourney.active) {
          reportPkTourneyMatchWinner(champ);
          return;
        }
        pkState.phase = 'done';
        pkState.finished = true;
        updatePkComboBarVisibility();
        const localP = getLocalPlayer() || players[0];
        const iWon = (localP === champ);
        let rewardCoins = iWon ? 25 : 12;
        if (pkState.trainingMode) {
          if (pkState.trainingCheatUsed) {
            rewardCoins = 0;
          } else {
            const diffBonus = pkState.aiDifficulty === 'hard' ? 12 : (pkState.aiDifficulty === 'normal' ? 8 : 5);
            rewardCoins = iWon ? diffBonus : 3;
          }
        }

        coinCount += rewardCoins;
        score += iWon ? (pkState.trainingMode ? 800 : 1600) : (pkState.trainingMode ? 350 : 650);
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
        const endMsg = pkState.trainingMode
          ? (pkState.trainingCheatUsed
            ? `🥋 格鬥訓練結束！勝者：【${champ ? (champ.displayName || champ.hero.name) : '向日葵英雄'}】（${pkState.wins[0]} : ${pkState.wins[1]}）。本次有使用練招輔助，不計金幣喔！`
            : `🥋 格鬥訓練（${getPkAiDiffConfig().label}）結束！勝者：【${champ ? (champ.displayName || champ.hero.name) : '向日葵英雄'}】（${pkState.wins[0]} : ${pkState.wins[1]}），獲得訓練鼓勵 🪙 +${rewardCoins} 金幣！`)
          : `🥊 向日葵格鬥擂台決戰結束！🏆 冠軍：【${champ ? (champ.displayName || champ.hero.name) : '向日葵英雄'}】（比分 ${pkState.wins[0]} : ${pkState.wins[1]}）！獲得格鬥獎勵 🪙 +${rewardCoins} 金幣！`;
        showEndModal(true, endMsg);
        const pkRows = [0, 1].map((i) => {
          const pl = players[i];
          const nm = pl ? (pl.displayName || pl.hero.name) : `P${i + 1}`;
          return {
            key: nm, name: nm,
            sub: (pl && pl.hero) ? `${pl.hero.icon || '🥊'} ${pl.hero.name}` : '🥊 格鬥家',
            score: (pkState.wins[i] || 0) * 1000 + Math.max(0, Math.round(pkState.hp[i] || 0)),
            metric: `🏆 ${pkState.wins[i] || 0} 勝 ｜ ❤️ ${Math.max(0, Math.round(pkState.hp[i] || 0))} HP`,
            isMe: pl === localP
          };
        }).sort((a, b) => b.score - a.score);
        const myPkName = localP ? (localP.displayName || localP.hero.name) : '';
        renderPartyEndLeaderboard('🥊 向日葵格鬥擂台・對戰結果', pkRows, myPkName, true);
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
    if (pr.gravity) pr.vy = (pr.vy || 0) + pr.gravity * dt;
    pr.x += pr.vx * dt;
    pr.y += (pr.vy || 0) * dt;
    pr.rot = (pr.rot || 0) + dt * 11;
    if (pr.bounces > 0 && pr.y >= GROUND_Y - pr.r * 0.45 && (pr.vy || 0) > 0) {
      pr.y = GROUND_Y - pr.r * 0.45;
      pr.vy = -Math.max(420, Math.abs(pr.vy) * 0.82);
      pr.bounces -= 1;
      playSfx('stomp');
      spawnParticles(pr.x, GROUND_Y - 6, pr.color || '#fde047', 10, true);
    }
    if (pr.boomerang && !pr.boomerangTurned) {
      pr.boomerangTime = (pr.boomerangTime || 0.5) - dt;
      if (pr.boomerangTime <= 0) {
        pr.boomerangTurned = true;
        pr.vx = -pr.vx * 1.05;
        playSfx('fireball');
      }
    }
    pr.life -= dt;
    if (Math.random() < 0.65) {
      spawnParticles(pr.x - Math.sign(pr.vx) * pr.r * 0.6, pr.y + (Math.random() - 0.5) * pr.r, pr.color, 1, false);
    }

    // 波動拳互相對撞抵消！（經典快打旋風波對波！並播 pk_hadouken.png 第 4 格爆裂特效）
    let clashed = false;
    for (let j = i - 1; j >= 0; j--) {
      const other = pkState.projectiles[j];
      if (other.ownerIdx !== pr.ownerIdx && Math.hypot(pr.x - other.x, pr.y - other.y) < pr.r + other.r) {
        if (pr.isSuper && !other.isSuper) {
          spawnPkHadoukenImpact(other.x, other.y, false, true);
          pkState.projectiles.splice(j, 1);
          i--;
          spawnParticles(other.x, other.y, '#fde047', 16, true);
        } else if (!pr.isSuper && other.isSuper) {
          spawnPkHadoukenImpact(pr.x, pr.y, false, true);
          pkState.projectiles.splice(i, 1);
          clashed = true;
          spawnParticles(pr.x, pr.y, '#fde047', 16, true);
        } else {
          const midX = (pr.x + other.x) * 0.5;
          const midY = (pr.y + other.y) * 0.5;
          spawnPkHadoukenImpact(midX, midY, !!(pr.isSuper || other.isSuper), true);
          spawnParticles(midX, midY, '#fde047', 22, true);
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

    // 命中對手判定（觸發 pk_hadouken.png 第 4 格爆裂特效）
    const targetIdx = pr.ownerIdx === 0 ? 1 : 0;
    const target = players[targetIdx];
    if (target && !target.koPlaying) {
      const tDims = getPlayerDims(target);
      const tx = target.x;
      const ty = target.y - tDims.h * 0.64;
      if (Math.abs(pr.x - tx) < tDims.w * 0.58 + pr.r && Math.abs(pr.y - ty) < tDims.h * 0.64 + pr.r) {
        if (!pr.fromRemote) {
          applyPkDamage(
            target,
            pr.owner,
            pr.dmg,
            pr.kbX !== undefined ? pr.kbX : (Math.sign(pr.vx) * (pr.isSuper ? 440 : 290)),
            pr.kbY !== undefined ? pr.kbY : (pr.isSuper ? -360 : -180),
            pr.hitLabel || (pr.isSuper ? '⚡ 超級必殺命中！' : '🌊 波動拳命中！'),
            false,
            !!pr.ultKind,
            (pr.ultKind || pr.isSuper) ? 'ult' : 'hadouken'
          );
          if (pr.stunDur && !target.pkBlocking) {
            target.pkHitstun = Math.max(target.pkHitstun || 0, pr.stunDur);
          }
        }
        spawnPkHadoukenImpact(pr.x, pr.y, !!pr.isSuper, false);
        spawnParticles(pr.x, pr.y, pr.color, 20, true);
        pkState.projectiles.splice(i, 1);
        continue;
      }
    }

    if (pr.life <= 0 || pr.x < -120 || pr.x > VIEW_W + 120 || pr.y > VIEW_H + 80) {
      pkState.projectiles.splice(i, 1);
    }
  }

  // 訓練模式開啟「無限練招」時鎖定倒數，不限時盡情練招
  if (pkState.trainingMode && pkState.trainingEndless) {
    timeLeft = 99;
  } else if (timeLeft <= 0) {
    const winIdx = pkState.hp[0] >= pkState.hp[1] ? 0 : 1;
    finishPkRound(winIdx, true);
  }
}

/* 🏫 Stage 106 格鬥擂台校園背景（4000×700 等比例智慧取景＋三場景隨機輪替＋微幅視差滑動） */
const PK_ARENA_BG_ZONES = [
  { center: 0.562, label: '🚩 升旗台主大樓' },
  { center: 0.255, label: '🏀 籃排球場椰林' },
  { center: 0.800, label: '🏫 紅磚樓大禮堂' }
];
let pkArenaBgImg = null;
let pkArenaBgState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
let pkArenaBgZoneIdx = 0;
let pkArenaLastZoneIdx = -1;

function pickPkArenaBgZone(seedStr = '') {
  const n = PK_ARENA_BG_ZONES.length;
  if (seedStr) {
    // 連線模式：同一組對戰的 1P/2P 用相同種子算出一致的隨機校園場景
    let h = 2166136261;
    const s = String(seedStr);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    pkArenaBgZoneIdx = Math.abs(h) % n;
  } else {
    // 單機／新開對戰：隨機輪替且不與上一場重複
    const candidates = [];
    for (let i = 0; i < n; i++) {
      if (i !== pkArenaLastZoneIdx) candidates.push(i);
    }
    pkArenaBgZoneIdx = candidates[Math.floor(Math.random() * candidates.length)];
  }
  pkArenaLastZoneIdx = pkArenaBgZoneIdx;
  return PK_ARENA_BG_ZONES[pkArenaBgZoneIdx] || PK_ARENA_BG_ZONES[0];
}

function ensurePkArenaBgLoaded() {
  if (pkArenaBgState !== 'idle') return;
  pkArenaBgState = 'loading';
  const candidates = [
    'img/sheet/pk.jpg',
    '/img/sheet/pk.jpg',
    'img/sheets/pk.jpg',
    '/img/sheets/pk.jpg',
    'img/bg_far.jpg'
  ];
  const tryLoad = (idx) => {
    if (idx >= candidates.length) {
      pkArenaBgState = 'failed';
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        pkArenaBgImg = img;
        pkArenaBgState = 'ready';
      } else {
        tryLoad(idx + 1);
      }
    };
    img.onerror = () => tryLoad(idx + 1);
    img.src = candidates[idx];
  };
  tryLoad(0);
}

function drawPartyPkArenaBg(nowSec) {
  ensurePkArenaBgLoaded();
  ctx.save();

  if (pkArenaBgState === 'ready' && pkArenaBgImg) {
    const iw = pkArenaBgImg.naturalWidth;
    const ih = pkArenaBgImg.naturalHeight;
    // 依畫布地面以上比例 (1280 / 584 ≈ 2.19) 等比例計算裁切寬度，確保完全不變形
    const targetAspect = VIEW_W / GROUND_Y;
    const srcH = ih;
    const srcW = Math.min(iw, Math.round(srcH * targetAspect)); // 4000×700 時約 1534px

    // 精選東勢國小校園取景中心點（預設：中段升旗台＋紅磚教學大樓主景）
    // 0: 升旗台主大樓 (center ~ 2250/4000 = 0.562)
    // 1: 籃排球場椰林 (center ~ 1020/4000 = 0.255)
    // 2: 紅磚樓＋大禮堂 (center ~ 3200/4000 = 0.800)
    const curZone = PK_ARENA_BG_ZONES[pkArenaBgZoneIdx % PK_ARENA_BG_ZONES.length] || PK_ARENA_BG_ZONES[0];
    const baseCenter = iw * curZone.center;

    // 跟著 1P／2P 中點做微幅左右視差滑動（±110px），增加街機格鬥臨場感
    let midX = VIEW_W * 0.5;
    if (Array.isArray(players) && players.length >= 2 && players[0] && players[1]) {
      midX = (players[0].x + players[1].x) * 0.5;
    } else if (Array.isArray(players) && players[0]) {
      midX = players[0].x;
    }
    const parallaxOffset = ((midX - VIEW_W * 0.5) / (VIEW_W * 0.5)) * 110;
    const maxSx = Math.max(0, iw - srcW);
    const sx = Math.max(0, Math.min(maxSx, Math.round(baseCenter - srcW * 0.5 + parallaxOffset)));

    ctx.drawImage(pkArenaBgImg, sx, 0, srcW, srcH, 0, 0, VIEW_W, GROUND_Y + 6);

    // 頂部微幅漸層壓暗，讓上方血條、KO 倒數與勝場燈在藍天背景上依然超清晰
    const topFade = ctx.createLinearGradient(0, 0, 0, 128);
    topFade.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
    topFade.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, VIEW_W, 128);

    // 擂台操場地板（與校園背景自然銜接的紅土跑道＋白線）
    const floorG = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    floorG.addColorStop(0, '#c2410c');
    floorG.addColorStop(0.18, '#9a3412');
    floorG.addColorStop(1, '#431407');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

    // 跑道上緣草皮緩衝邊條＋亮白邊線
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, GROUND_Y - 4, VIEW_W, 7);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 5); ctx.lineTo(VIEW_W, GROUND_Y + 5); ctx.stroke();

    // 跑道透視分道線
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    for (let k = -6; k <= 6; k++) {
      ctx.beginPath();
      ctx.moveTo(VIEW_W * 0.5 + k * 95, GROUND_Y + 6);
      ctx.lineTo(VIEW_W * 0.5 + k * 180, VIEW_H);
      ctx.stroke();
    }
  } else {
    // 圖片載入中或未放圖檔時，自動退回原本的夕陽武道會背景
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.45, '#7c2d12');
    sky.addColorStop(0.82, '#ea580c');
    sky.addColorStop(1, '#fde047');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

    const floorG = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    floorG.addColorStop(0, '#b45309');
    floorG.addColorStop(0.22, '#78350f');
    floorG.addColorStop(1, '#292524');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 2); ctx.lineTo(VIEW_W, GROUND_Y + 2); ctx.stroke();
  }

  // 🥊 必殺技背景壓暗聚光 ＋ 漫畫放射速度線（位於主角圖層後方，讓招式與殘影超立體！）
  if ((pkState.bgDimAlpha || 0) > 0.01) {
    ctx.fillStyle = `rgba(6, 10, 24, ${Math.min(0.68, pkState.bgDimAlpha)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if ((pkState.speedLineTimer || 0) > 0) {
    const slAlpha = Math.min(0.65, (pkState.speedLineTimer / 0.36) * 0.65);
    const ox = pkState.speedLineX || VIEW_W * 0.5;
    const oy = pkState.speedLineY || (GROUND_Y - 100);
    ctx.save();
    ctx.globalAlpha = slAlpha;
    ctx.lineCap = 'round';
    const count = 22;
    for (let s = 0; s < count; s++) {
      const ang = (s / count) * Math.PI * 2 + nowSec * 2.4;
      const rIn = 115 + ((s * 37) % 70);
      const rOut = 920;
      ctx.strokeStyle = s % 3 === 0 ? '#ffffff' : (pkState.speedLineColor || '#fde047');
      ctx.lineWidth = s % 3 === 0 ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(ang) * rIn, oy + Math.sin(ang) * rIn);
      ctx.lineTo(ox + Math.cos(ang) * rOut, oy + Math.sin(ang) * rOut);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawPartyPkArenaOverlay(nowSec) {
  if (!isPkArenaStage()) return;
  ctx.save();

  if (pkTourney.active && pkTourney.mode !== 'fight') {
    drawPkTourneyWaitingOverlay(nowSec);
    ctx.restore();
    return;
  }

  // 1. 繪製波動拳（pk_hadouken.png）與 13 位英雄專屬必殺技華麗特效
  for (const pr of pkState.projectiles) {
    const dir = Math.sign(pr.vx) || 1;
    const pSheet = (typeof getPkProjectileSheet === 'function') ? getPkProjectileSheet() : null;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (pr.ultKind) {
      const r = pr.r || 32;
      ctx.shadowColor = pr.color || '#fde047';
      ctx.shadowBlur = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ? 0 : 14;
      if (pr.ultKind === 'meteor') {
        const ang = Math.atan2(pr.vy || 1, pr.vx || 1);
        ctx.rotate(ang);
        const g = ctx.createLinearGradient(-r * 2.2, 0, r, 0);
        g.addColorStop(0, 'rgba(56,189,248,0)');
        g.addColorStop(0.55, '#fb923c');
        g.addColorStop(1, '#fef08a');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(-r * 0.6, 0, r * 1.7, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
      } else if (pr.ultKind === 'hexCoin') {
        ctx.rotate(pr.rot || 0);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3;
        for (let t = 0; t < 2; t++) {
          ctx.beginPath();
          for (let v = 0; v < 3; v++) {
            const a = (v / 3) * Math.PI * 2 + (t * Math.PI);
            const vx = Math.cos(a) * r * 0.72, vy = Math.sin(a) * r * 0.72;
            if (v === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
          }
          ctx.closePath(); ctx.stroke();
        }
      } else if (pr.ultKind === 'rose' || pr.ultKind === 'heartNote' || pr.ultKind === 'pinkShroom' || pr.ultKind === 'purpleShroom' || pr.ultKind === 'volleyball') {
        const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.25);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, pr.color || '#ec4899');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(pr.ultKind === 'volleyball' ? (pr.rot || 0) : Math.sin(nowSec * 10) * 0.2);
        const emojiMap = { rose: '🌹', heartNote: '💗', pinkShroom: '🍄', purpleShroom: '🔮', volleyball: '🏐' };
        ctx.font = `${Math.round(r * 1.35)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emojiMap[pr.ultKind] || '✨', 0, 2);
      } else if (pr.ultKind === 'paintBeam' || pr.ultKind === 'rainbowWave') {
        ctx.scale(dir, 1);
        const cols = pr.ultKind === 'rainbowWave'
          ? ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7']
          : [pr.color || '#38bdf8', '#ffffff'];
        const bandH = (r * 1.8) / cols.length;
        cols.forEach((col, bi) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.roundRect(-r * 1.6, -r * 0.9 + bi * bandH, r * 2.8, bandH + 1, 999);
          ctx.fill();
        });
      } else if (pr.ultKind === 'roseSword') {
        const ang = Math.atan2(pr.vy || 1, pr.vx || 0);
        ctx.rotate(ang);
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(r * 1.6, 0);
        ctx.lineTo(-r * 0.8, -r * 0.34);
        ctx.lineTo(-r * 1.3, 0);
        ctx.lineTo(-r * 0.8, r * 0.34);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (pr.ultKind === 'thunderBaton') {
        ctx.rotate(pr.rot * 1.8);
        const g = ctx.createLinearGradient(-r * 1.4, 0, r * 1.4, 0);
        g.addColorStop(0, '#7dd3fc'); g.addColorStop(0.5, '#2563eb'); g.addColorStop(1, '#fde047');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-r * 1.35, -r * 0.36, r * 2.7, r * 0.72, 999); ctx.fill(); ctx.stroke();
      } else {
        ctx.strokeStyle = pr.color || '#a855f7';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (pSheet && pSheet.img && pSheet.frames && pSheet.frames.length) {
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
        ctx.shadowBlur = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ? 0 : 14;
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

  // 1.5 繪製波動拳命中／對撞的爆裂特效（使用 pk_hadouken.png 第 4 格）
  if (Array.isArray(pkState.impacts) && pkState.impacts.length) {
    const pSheet = (typeof getPkProjectileSheet === 'function') ? getPkProjectileSheet() : null;
    const hasBurstFrame = !!(pSheet && pSheet.img && pSheet.frames && pSheet.frames.length >= 4);
    const burstFr = hasBurstFrame ? pSheet.frames[3] : null;
    for (const imp of pkState.impacts) {
      const prog = 1 - Math.max(0, imp.life) / Math.max(0.01, imp.maxLife);
      const scalePop = 0.68 + Math.sin(Math.min(1, prog * 1.45) * Math.PI * 0.5) * 0.54;
      const alpha = prog < 0.55 ? 1 : Math.max(0, 1 - (prog - 0.55) / 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(imp.x, imp.y);
      ctx.rotate(imp.rot || 0);
      if (burstFr) {
        const drawH = imp.size * scalePop;
        const drawW = drawH * (burstFr.sw / Math.max(1, burstFr.sh));
        if (imp.isSuper || imp.isClash) {
          ctx.shadowColor = imp.isSuper ? '#fde047' : '#38bdf8';
          ctx.shadowBlur = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ? 0 : (imp.isSuper ? 16 : 10);
        }
        ctx.drawImage(pSheet.img, burstFr.sx, burstFr.sy, burstFr.sw, burstFr.sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      } else {
        const rad = imp.size * 0.45 * scalePop;
        const g = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, imp.isSuper ? '#fde047' : '#38bdf8');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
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
    if ((p.pkShieldTimer || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = '#7dd3fc';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - dims.h * 0.62, dims.w * 0.92, dims.h * 0.78, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if ((p.pkSpinDashTimer || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 5;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - dims.h * (0.28 + k * 0.26), dims.w * (1.15 - k * 0.12), 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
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

  // 3. 清晰極簡版上方雙血條＋中央 KO 倒數＋勝場燈＋雙能量條（深色半透明底板＋加粗血條＋清楚 HP 數字）
  const barW = 368;
  const barH = 28;
  const barY = 38;
  const centerX = VIEW_W * 0.5;
  const leftBarX = centerX - 48 - barW;
  const rightBarX = centerX + 48;

  // 簡潔深色頂部底板，讓血條與名字在任何背景都一目了然
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(leftBarX - 14, 10, (rightBarX + barW - leftBarX) + 28, 86, 14);
  ctx.fill();
  ctx.restore();

  const drawFighterBar = (idx, bx, alignRight) => {
    const p = players[idx];
    const hpNow = Math.max(0, Math.round(pkState.hp[idx]));
    const hpRatio = Math.max(0, Math.min(1, pkState.hp[idx] / PK_MAX_HP));
    const trRatio = Math.max(0, Math.min(1, pkState.trailHp[idx] / PK_MAX_HP));
    const engRatio = Math.max(0, Math.min(1, ((p && p.energy) || 0) / 100));

    // 血條底色
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(bx, barY, barW, barH);
    // 紅色延遲扣血條
    ctx.fillStyle = '#ef4444';
    if (alignRight) ctx.fillRect(bx + barW * (1 - trRatio), barY, barW * trRatio, barH);
    else ctx.fillRect(bx, barY, barW * trRatio, barH);
    // 高對比血條（高血量翠綠→中血量金黃→低血量亮橘）
    ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : (hpRatio > 0.25 ? '#facc15' : '#f97316');
    if (alignRight) ctx.fillRect(bx + barW * (1 - hpRatio), barY, barW * hpRatio, barH);
    else ctx.fillRect(bx, barY, barW * hpRatio, barH);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, barY, barW, barH);

    // 血條內直接顯示清晰大字 HP 數值
    ctx.save();
    ctx.font = '900 15px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    const hpTxt = `${hpNow} / ${PK_MAX_HP}`;
    const hpTxtX = alignRight ? (bx + barW - 10) : (bx + 10);
    ctx.strokeText(hpTxt, hpTxtX, barY + 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(hpTxt, hpTxtX, barY + 20);
    ctx.restore();

    // 能量氣條（下方細條＋MAX 滿氣覺醒脈衝提示／本回合已施放狀態）
    const eY = barY + barH + 6;
    const eFullW = barW * 0.72;
    const eX = alignRight ? (bx + barW - eFullW) : bx;
    const ultLocked = !!(p && !canPkUseUltimate(p));
    const isMaxReady = !ultLocked && engRatio >= 1;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(eX, eY, eFullW, 12);

    const eW = eFullW * engRatio;
    if (eW > 0) {
      ctx.save();
      if (isMaxReady) {
        const pulseHue = (nowSec * 240) % 360;
        const gMax = ctx.createLinearGradient(eX, eY, eX + eFullW, eY);
        gMax.addColorStop(0, '#fde047');
        gMax.addColorStop(0.5, Math.sin(nowSec * 18) > 0 ? '#fb7185' : `hsl(${pulseHue}, 95%, 64%)`);
        gMax.addColorStop(1, '#fef08a');
        ctx.fillStyle = gMax;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = (typeof IS_MOBILE_BROWSER !== 'undefined' && IS_MOBILE_BROWSER) ? 0 : 8;
      } else {
        ctx.fillStyle = ultLocked ? '#64748b' : '#38bdf8';
      }
      ctx.fillRect(alignRight ? (eX + eFullW - eW) : eX, eY, eW, 12);
      ctx.restore();
    }
    ctx.strokeStyle = isMaxReady ? (Math.sin(nowSec * 18) > 0 ? '#fde047' : '#fb7185') : (ultLocked ? '#94a3b8' : '#7dd3fc');
    ctx.lineWidth = isMaxReady ? 2.4 : 1.5;
    ctx.strokeRect(eX, eY, eFullW, 12);

    // 氣條外側狀態標籤：⚡ MAX! 覺醒閃爍 或 🔒 已施放
    ctx.save();
    ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0f172a';
    const badgeX = alignRight ? (eX - 8) : (eX + eFullW + 8);
    ctx.textAlign = alignRight ? 'right' : 'left';
    if (isMaxReady) {
      const sPop = 1 + Math.sin(nowSec * 16) * 0.08;
      ctx.translate(badgeX, eY + 10);
      ctx.scale(sPop, sPop);
      ctx.fillStyle = Math.sin(nowSec * 18) > 0 ? '#fde047' : '#fb7185';
      ctx.strokeText('⚡ MAX! 大招就緒', 0, 0);
      ctx.fillText('⚡ MAX! 大招就緒', 0, 0);
    } else if (ultLocked) {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeText('🔒 本回合已用', badgeX, eY + 10);
      ctx.fillText('🔒 本回合已用', badgeX, eY + 10);
    }
    ctx.restore();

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

  // 中央 K.O. 牌＋99秒大金字計時器（已移除重疊的空中訓練標籤，改由左上收合按鈕顯示）
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(centerX - 42, barY - 6, 84, 38, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 20px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K.O.', centerX, barY + 20);

  ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.fillStyle = timeLeft <= 15 ? '#fb7185' : '#fef08a';
  const secStr = (pkState.trainingMode && pkState.trainingEndless)
    ? '∞'
    : String(Math.max(0, Math.ceil(timeLeft))).padStart(2, '0');
  ctx.strokeText(secStr, centerX, barY + 62);
  ctx.fillText(secStr, centerX, barY + 62);

  // 3.5 漫畫傾斜招式大字（SHORYUKEN! 昇龍拳!! / HADOUKEN! 波動拳!!）＋ 街機連擊數（2 HITS! / 3 HITS!）
  if (pkState.callout && pkState.callout.timer > 0) {
    const c = pkState.callout;
    const prog = 1 - Math.max(0, c.timer) / Math.max(0.01, c.maxTimer);
    const popScale = prog < 0.16 ? (1.65 - (prog / 0.16) * 0.65) : 1.0;
    const alpha = prog < 0.72 ? 1 : Math.max(0, 1 - (prog - 0.72) / 0.28);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalAlpha = alpha * 0.9;
    ctx.translate(VIEW_W * 0.5 + (c.dir < 0 ? 120 : -120), 178);
    ctx.rotate(c.dir < 0 ? 0.09 : -0.09);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.font = 'italic 900 38px "Arial Black", "Microsoft JhengHei", sans-serif';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeText(c.titleEn, 0, 0);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(c.titleEn, 0, 0);
    ctx.font = 'italic 900 28px "Microsoft JhengHei", sans-serif';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 7;
    ctx.strokeText(c.titleZh, 0, 34);
    ctx.fillStyle = c.color || '#fb923c';
    ctx.fillText(c.titleZh, 0, 34);
    ctx.restore();
  }

  if (Array.isArray(pkState.comboCount)) {
    for (let ci = 0; ci < 2; ci++) {
      const cnt = pkState.comboCount[ci] || 0;
      const tmr = pkState.comboTimer[ci] || 0;
      if (cnt >= 2 && tmr > 0) {
        const cx = ci === 0 ? 165 : (VIEW_W - 165);
        const cy = 228;
        const pulse = 1 + Math.sin(nowSec * 22) * 0.06;
        ctx.save();
        ctx.globalAlpha = Math.min(1, tmr * 2);
        ctx.translate(cx, cy);
        ctx.rotate(ci === 0 ? -0.08 : 0.08);
        ctx.scale(pulse, pulse);
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.font = 'italic 900 40px "Arial Black", "Microsoft JhengHei", sans-serif';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 8;
        ctx.strokeText(`${cnt} HITS!`, 0, 0);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`${cnt} HITS!`, 0, 0);
        ctx.restore();
      }
    }
  }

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
  // Stage 106 改為純組合技出招（下方僅顯示出招提示列，不提供直接點擊發招按鈕）
}
