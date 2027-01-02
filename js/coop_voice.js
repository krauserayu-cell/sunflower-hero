/* js/coop_voice.js — Firebase 2~4人連線組隊大廳 ＋ WebRTC 遠距語音聊天 */
'use strict';

    /* ================================================================
       SECTION 11D: 第一階段 — Firebase Realtime Database 4 人連線組隊大廳
       ================================================================ */
    const FIREBASE_COOP_CONFIG = {
      apiKey: "AIzaSyDHWf2S5VyXpuYmthyGfgj8ufM14fTkYS8",
      authDomain: "sunflower-coop.firebaseapp.com",
      databaseURL: "https://sunflower-coop-default-rtdb.asia-southeast1.firebasedatabase.app",
      projectId: "sunflower-coop",
      storageBucket: "sunflower-coop.firebasestorage.app",
      messagingSenderId: "143740345047",
      appId: "1:143740345047:web:4c1771b7376222b866ee92",
      measurementId: "G-574HKK7B4Q"
    };

    const onlineCoop = {
      db: null,
      ready: false,
      active: false,
      inMatch: false,
      isHost: false,
      roomCode: '',
      myUid: 'u_' + Math.random().toString(36).slice(2, 10),
      mySlot: 0,
      roomRef: null,
      memberRef: null,
      roomData: null,
      roster: [],
      matchLaunched: false,
      lastMatchId: 0
    };

    function initFirebaseCoop() {
      const statusEl = document.getElementById('coopConnStatus');
      try {
        if (typeof firebase === 'undefined' || !firebase.initializeApp || !firebase.database) {
          if (statusEl) { statusEl.textContent = '🔴 未載入 Firebase SDK（離線）'; statusEl.style.color = '#fb7185'; }
          return false;
        }
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_COOP_CONFIG);
        }
        onlineCoop.db = firebase.database();
        onlineCoop.ready = true;

        // 監聽即時連線狀態
        onlineCoop.db.ref('.info/connected').on('value', (snap) => {
          const ok = snap.val() === true;
          if (statusEl) {
            statusEl.textContent = ok ? '🟢 Firebase 連線就緒' : '🟡 正在連線伺服器...';
            statusEl.style.color = ok ? '#4ade80' : '#fde047';
          }
          if (ok && typeof initLobbyPresenceAndChat === 'function') {
            initLobbyPresenceAndChat();
          }
        });
        return true;
      } catch (err) {
        if (statusEl) { statusEl.textContent = '🔴 Firebase 初始化失敗'; statusEl.style.color = '#fb7185'; }
        return false;
      }
    }

    function getLocalCoopProfile() {
      const name = (currentStudent && currentStudent.name) ? currentStudent.name : '訪客冒險家';
      const account = (currentStudent && currentStudent.account) ? currentStudent.account : 'guest';
      return { name, account };
    }

    function openCoopLobbyModal() {
      const prof = getLocalCoopProfile();
      const idEl = document.getElementById('coopMyIdentity');
      if (idEl) idEl.textContent = `${prof.name}${prof.account !== 'guest' ? ` (${prof.account})` : ''}`;
      const errEl = document.getElementById('coopEntryError');
      if (errEl) errEl.textContent = '';

      if (!onlineCoop.ready) initFirebaseCoop();
      renderCoopLobbyViews();
      document.getElementById('coopLobbyModal').style.display = 'flex';
      playSelectSfx();
    }

    function closeCoopLobbyModal() {
      document.getElementById('coopLobbyModal').style.display = 'none';
    }

    function renderCoopLobbyViews() {
      const entryView = document.getElementById('coopEntryView');
      const roomView = document.getElementById('coopRoomView');
      if (!entryView || !roomView) return;
      if (onlineCoop.active && onlineCoop.roomCode) {
        entryView.style.display = 'none';
        roomView.style.display = 'flex';
        renderCoopRoomUI();
      } else {
        entryView.style.display = 'block';
        roomView.style.display = 'none';
      }
    }

    async function createCoopRoom() {
      const errEl = document.getElementById('coopEntryError');
      if (!onlineCoop.ready || !onlineCoop.db) {
        if (errEl) errEl.textContent = '❌ 尚未連線至 Firebase，請檢查網路狀態！';
        return;
      }
      if (errEl) errEl.textContent = '⏳ 正在建立房間...';
      const code = String(Math.floor(1000 + Math.random() * 9000));
      const prof = getLocalCoopProfile();
      const roomRef = onlineCoop.db.ref('rooms/' + code);

      try {
        const rawInit = Number(currentStage || 1);
        const isTeacherOrVipHost = teacherUnlocked || (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
        const hostUnlocked = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
        const initStage = PARTY_STAGE_META_MAP[rawInit]
          ? rawInit
          : Math.max(1, Math.min(isTeacherOrVipHost ? MAX_STAGE : hostUnlocked, rawInit));
        await roomRef.set({
          code,
          hostUid: onlineCoop.myUid,
          stage: initStage,
          status: 'waiting',
          createdAt: Date.now(),
          members: {
            [onlineCoop.myUid]: {
              uid: onlineCoop.myUid,
              slot: 0,
              name: prof.name,
              account: prof.account,
              heroIdx: selectedHeroIdx,
              cosmetics: getStudentWardrobe().equipped,
              armorId: (typeof getEquippedCh10Armor === 'function' && getEquippedCh10Armor()) ? getEquippedCh10Armor().id : '',
              ...(typeof getLocalRpgSyncPayload === 'function' ? getLocalRpgSyncPayload() : { rpgLevel: 1, rpgJobId: 'novice', rpgJobName: '🌱 見習英雄', rpgJobIcon: '🌱' }),
              ready: true,
              isHost: true,
              joinedAt: Date.now()
            }
          }
        });
        roomRef.onDisconnect().remove();

        onlineCoop.active = true;
        onlineCoop.isHost = true;
        onlineCoop.roomCode = code;
        onlineCoop.mySlot = 0;
        onlineCoop.roomRef = roomRef;
        onlineCoop.memberRef = roomRef.child('members/' + onlineCoop.myUid);
        onlineCoop.matchLaunched = false;
        if (errEl) errEl.textContent = '';

        attachCoopRoomListener(roomRef);
        playSfx('powerup');
        showToast(`🏠 房間【${code}】建立成功！請隊友輸入房號加入！`, 2800);
      } catch (e) {
        if (errEl) errEl.textContent = '❌ 建立房間失敗（請確認 Firebase 規則已發布）：' + (e.message || e);
      }
    }

    async function joinCoopRoom() {
      const errEl = document.getElementById('coopEntryError');
      const inp = document.getElementById('inpCoopRoomCode');
      const code = inp ? String(inp.value || '').trim() : '';
      if (!/^\d{4}$/.test(code)) {
        if (errEl) errEl.textContent = '⚠️ 請輸入正確的 4 位數房號（例如 5201）！';
        playSfx('wrong');
        return;
      }
      if (!onlineCoop.ready || !onlineCoop.db) {
        if (errEl) errEl.textContent = '❌ 尚未連線至 Firebase，請檢查網路狀態！';
        return;
      }
      if (errEl) errEl.textContent = `⏳ 正在加入房間 ${code}...`;

      try {
        const roomRef = onlineCoop.db.ref('rooms/' + code);
        const snap = await roomRef.once('value');
        const data = snap.val();
        if (!data) {
          if (errEl) errEl.textContent = `❌ 找不到房號【${code}】，請確認房主是否已建立房間！`;
          playSfx('wrong');
          return;
        }
        if (data.status === 'playing') {
          if (errEl) errEl.textContent = `⚠️ 房間【${code}】已經出發闖關囉，請等下一局或開新房間！`;
          playSfx('wrong');
          return;
        }
        const membersObj = data.members || {};
        const usedSlots = new Set(Object.values(membersObj).map((m) => Number(m.slot)));
        const roomMax = (typeof getRoomMaxPlayers === 'function') ? getRoomMaxPlayers(data.stage) : 4;
        if (Object.keys(membersObj).length >= roomMax) return { ok: false, error: `此房間已滿（上限 ${roomMax} 人）！` };
        let freeSlot = -1;
        for (let s = 0; s < roomMax; s++) {
          if (!usedSlots.has(s)) { freeSlot = s; break; }
        }
        if (freeSlot === -1) {
          if (errEl) errEl.textContent = `⚠️ 房間【${code}】已經滿員（${roomMax}/${roomMax}人）囉！`;
          playSfx('wrong');
          return;
        }

        const prof = getLocalCoopProfile();
        const memberRef = roomRef.child('members/' + onlineCoop.myUid);
        await memberRef.set({
          uid: onlineCoop.myUid,
          slot: freeSlot,
          name: prof.name,
          account: prof.account,
          heroIdx: selectedHeroIdx,
          cosmetics: getStudentWardrobe().equipped,
          armorId: (typeof getEquippedCh10Armor === 'function' && getEquippedCh10Armor()) ? getEquippedCh10Armor().id : '',
          ...(typeof getLocalRpgSyncPayload === 'function' ? getLocalRpgSyncPayload() : { rpgLevel: 1, rpgJobId: 'novice', rpgJobName: '🌱 見習英雄', rpgJobIcon: '🌱' }),
          ready: false,
          isHost: false,
          joinedAt: Date.now()
        });
        memberRef.onDisconnect().remove();

        onlineCoop.active = true;
        onlineCoop.isHost = false;
        onlineCoop.roomCode = code;
        onlineCoop.mySlot = freeSlot;
        onlineCoop.roomRef = roomRef;
        onlineCoop.memberRef = memberRef;
        onlineCoop.matchLaunched = false;
        if (errEl) errEl.textContent = '';

        attachCoopRoomListener(roomRef);
        playSfx('powerup');
        const slotMeta = PLAYER_SLOT_META[freeSlot] || { label: `${freeSlot + 1}P` };
        showToast(`🎉 成功加入房間【${code}】，你是 ${slotMeta.label}！`, 2600);
      } catch (e) {
        if (errEl) errEl.textContent = '❌ 加入房間失敗：' + (e.message || e);
      }
    }

    function attachCoopRoomListener(roomRef) {
      roomRef.off('value');
      roomRef.on('value', (snap) => {
        const data = snap.val();
        if (!data) {
          if (onlineCoop.active) {
            leaveCoopRoom(true);
            showToast('ℹ️ 房主已關閉房間，已返回組隊入口。', 2600);
          }
          return;
        }
        onlineCoop.roomData = data;
        const membersArr = Object.values(data.members || {}).sort((a, b) => Number(a.slot) - Number(b.slot));
        onlineCoop.roster = membersArr;
        if (typeof syncCoopVoicePeers === 'function') {
          if (typeof isPartyMassRoom === 'function' && isPartyMassRoom(data)) {
            if (typeof coopVoice !== 'undefined' && (coopVoice.joined || coopVoice.joining)) {
              if (typeof stopCoopVoice === 'function') stopCoopVoice(true);
              showToast('📢 派對大亂鬥超過 4 人，已自動關閉 P2P 語音以維持平板流暢！', 3400);
            }
          } else {
            syncCoopVoicePeers(membersArr);
          }
        }

        // 若房主發起新關卡或重玩（matchId 變動），全隊同步啟動！
        const roomMatchId = Number(data.matchId || data.startedAt || 0);
        if (data.status === 'playing' && roomMatchId && roomMatchId !== onlineCoop.lastMatchId) {
          onlineCoop.lastMatchId = roomMatchId;
          onlineCoop.matchLaunched = true;
          launchOnlineCoopMatch(data, membersArr);
          return;
        }
        // 若房主將全隊帶回待機室，隊員端也自動回到待機室
        if (data.status === 'waiting' && onlineCoop.inMatch) {
          returnToOnlineCoopWaitingRoom();
          return;
        }
        renderCoopLobbyViews();
      });
    }

    async function leaveCoopRoom(silent = false) {
      if (typeof stopCoopVoice === 'function') stopCoopVoice(true);
      stopOnlineCoopMatchSync();
      onlineCoop.inMatch = false;
      const ref = onlineCoop.roomRef;
      const mRef = onlineCoop.memberRef;
      const wasHost = onlineCoop.isHost;
      if (ref) { try { ref.off('value'); } catch (e) {} }
      onlineCoop.active = false;
      onlineCoop.isHost = false;
      onlineCoop.roomCode = '';
      onlineCoop.roomRef = null;
      onlineCoop.memberRef = null;
      onlineCoop.roomData = null;
      onlineCoop.matchLaunched = false;
      onlineCoop.lastMatchId = 0;
      if (!silent) {
        try {
          if (wasHost && ref) {
        const oldCode = onlineCoop.roomCode;
        await ref.remove();
        if (onlineCoop.db && oldCode) {
          onlineCoop.db.ref('roomLive/' + oldCode).remove().catch(() => {});
          onlineCoop.db.ref('roomActions/' + oldCode).remove().catch(() => {});
          onlineCoop.db.ref('roomBoss/' + oldCode).remove().catch(() => {});
        }
      }
          else if (mRef) await mRef.remove();
        } catch (e) {}
      }
      renderCoopLobbyViews();
    }

    const PARTY_STAGE_META_MAP = {
      101: { num: 101, code: '派對', name: '極速跑酷大賽', preset: 's1_start', icon: '🏁' },
      102: { num: 102, code: '派對', name: '60秒搶金幣大亂鬥', preset: 's1_start', icon: '🪙' },
      103: { num: 103, code: '派對', name: '地板不見了生存賽', preset: 's1_start', icon: '🌋' },
      104: { num: 104, code: '派對', name: '4人大隊接力賽', preset: 's1_start', icon: '🏃‍♂️' },
      105: { num: 105, code: '派對', name: '限時狂扁大魔王', preset: 's1_start', icon: '🪅' },
      106: { num: 106, code: '派對', name: '向日葵格鬥擂台(錦標賽)', preset: 's1_start', icon: '🥊' }
    };

    function getCoopStageMeta(rawSt) {
      const n = Number(rawSt || 1);
      if (PARTY_STAGE_META_MAP[n]) return PARTY_STAGE_META_MAP[n];
      const clamped = Math.max(1, Math.min(MAX_STAGE, n));
      return STAGE_META[clamped - 1] || STAGE_META[0];
    }

    function renderCoopRoomUI() {
      const data = onlineCoop.roomData;
      if (!data) return;

      const codeEl = document.getElementById('coopRoomCodeText');
      if (codeEl) codeEl.textContent = data.code || onlineCoop.roomCode;

      const rawSt = Number(data.stage || 1);
      const isPartySt = !!PARTY_STAGE_META_MAP[rawSt];
      const stageNum = isPartySt ? rawSt : Math.max(1, Math.min(MAX_STAGE, rawSt));
      const stMeta = getCoopStageMeta(rawSt);
      const selStage = document.getElementById('selCoopStage');
      const roStage = document.getElementById('coopStageReadonly');

      if (selStage && roStage) {
        if (onlineCoop.isHost) {
          selStage.style.display = 'inline-block';
          roStage.style.display = 'none';
          const unlocked = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
          const partyKey = (typeof getPartyScheduleKey === 'function') ? getPartyScheduleKey() : '';
          const unlockKey = `${unlocked}_${teacherUnlocked ? 1 : 0}_${partyKey}`;
          if (!selStage.options.length || selStage.dataset.unlockKey !== unlockKey) {
            selStage.dataset.unlockKey = unlockKey;
            const pkSt = (typeof getPartyGameStatus === 'function') ? getPartyGameStatus('parkour') : { open: true };
            const crSt = (typeof getPartyGameStatus === 'function') ? getPartyGameStatus('coinRush') : { open: true };
            const flSt = (typeof getPartyGameStatus === 'function') ? getPartyGameStatus('floorLava') : { open: true };
            const rlSt = (typeof getPartyGameStatus === 'function') ? getPartyGameStatus('relay') : { open: true };
            const bpSt = (typeof getPartyGameStatus === 'function') ? getPartyGameStatus('bossPinata') : { open: true };
            const pkArenaSt = (typeof getPartyGameStatus === 'function') ? getPartyGameStatus('pkArena') : { open: true };
            const pkOpt = `<option value="101" ${(!pkSt.open && !teacherUnlocked) ? 'disabled' : ''}>${(!pkSt.open && !teacherUnlocked) ? '🔒 ' : ''}🏁 [派對] 極速跑酷大賽</option>`
              + `<option value="102" ${(!crSt.open && !teacherUnlocked) ? 'disabled' : ''}>${(!crSt.open && !teacherUnlocked) ? '🔒 ' : ''}🪙 [派對] 60秒搶金幣大亂鬥</option>`
              + `<option value="103" ${(!flSt.open && !teacherUnlocked) ? 'disabled' : ''}>${(!flSt.open && !teacherUnlocked) ? '🔒 ' : ''}🌋 [派對] 地板不見了生存賽</option>`
              + `<option value="104" ${(!rlSt.open && !teacherUnlocked) ? 'disabled' : ''}>${(!rlSt.open && !teacherUnlocked) ? '🔒 ' : ''}🏃‍♂️ [派對] 4人大隊接力賽</option>`
              + `<option value="105" ${(!bpSt.open && !teacherUnlocked) ? 'disabled' : ''}>${(!bpSt.open && !teacherUnlocked) ? '🔒 ' : ''}🪅 [派對] 限時狂扁大魔王</option>`
              + `<option value="106" ${(!pkArenaSt.open && !teacherUnlocked) ? 'disabled' : ''}>${(!pkArenaSt.open && !teacherUnlocked) ? '🔒 ' : ''}🥊 [派對] 向日葵格鬥擂台(隨機分組錦標賽)</option>`;
            selStage.innerHTML = pkOpt + STAGE_META.map((m) => {
              const lk = !teacherUnlocked && m.num > unlocked;
              return `<option value="${m.num}" ${lk ? 'disabled' : ''}>${lk ? '🔒 ' : ''}${m.icon} ${m.code} ${m.name}</option>`;
            }).join('');
          }
          selStage.value = String(stageNum);
        } else {
          selStage.style.display = 'none';
          roStage.style.display = 'inline-block';
          roStage.textContent = `${stMeta.icon} ${stMeta.code} ${stMeta.name}`;
        }
      }

      // Stage 104 大隊接力：顯示「學生自訂隊名」輸入列
      const relayBar = document.getElementById('coopRelayTeamBar');
      if (relayBar) {
        if (stageNum === 104 && typeof getRelayTeamMetaBySlot === 'function') {
          relayBar.style.display = 'flex';
          const myInfo = getRelayTeamMetaBySlot(onlineCoop.mySlot, data);
          const badgeEl = document.getElementById('coopMyRelayTeamBadge');
          if (badgeEl) {
            badgeEl.textContent = `${myInfo.meta.icon} 我方隊伍：${myInfo.meta.name}（第 ${myInfo.legNum} 棒）`;
            badgeEl.style.color = myInfo.meta.text;
          }
          const inpTeam = document.getElementById('inpRelayTeamName');
          if (inpTeam && document.activeElement !== inpTeam) {
            inpTeam.value = myInfo.meta.name;
          }
        } else {
          relayBar.style.display = 'none';
        }
      }

      // 動態渲染隊員位置卡片（主線關卡顯示 4 格，派對小遊戲顯示 20 格可捲動大亂鬥席位）
      const roomMax = (typeof getRoomMaxPlayers === 'function') ? getRoomMaxPlayers(stageNum) : (isPartySt ? 20 : 4);
      const isMassParty = (typeof isPartyMassRoom === 'function') && isPartyMassRoom(data);
      const voiceBarEl = document.getElementById('coopVoiceBar');
      if (voiceBarEl) voiceBarEl.style.opacity = isMassParty ? '0.55' : '1';
      const voiceStEl = document.getElementById('coopVoiceStatus');
      if (voiceStEl && isMassParty) voiceStEl.textContent = '📢 派對大亂鬥（>4人）已自動停用語音，教室直接歡呼最順暢！';
      const membersBySlot = {};
      Object.values(data.members || {}).forEach((m) => { membersBySlot[Number(m.slot)] = m; });
      const slotsGrid = document.getElementById('coopSlotsGrid');
      if (slotsGrid) {
        if (roomMax > 4) {
          slotsGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(128px, 1fr))';
          slotsGrid.style.maxHeight = '255px';
          slotsGrid.style.overflowY = 'auto';
          slotsGrid.style.paddingRight = '4px';
        } else {
          slotsGrid.style.gridTemplateColumns = '';
          slotsGrid.style.maxHeight = '';
          slotsGrid.style.overflowY = '';
          slotsGrid.style.paddingRight = '';
        }
        const visibleSlots = PLAYER_SLOT_META.slice(0, roomMax);
        slotsGrid.innerHTML = visibleSlots.map((meta, idx) => {
          const m = membersBySlot[idx];
          if (!m) {
            return `<div class="coop-slot-card">
              <span class="coop-slot-badge" style="background:${meta.color};">${meta.icon} ${meta.label}</span>
              <div style="font-size:28px;opacity:0.35;">➕</div>
              <div style="font-size:12px;color:#64748b;font-weight:800;">等待隊友加入...</div>
            </div>`;
          }
          const h = HEROES[Number(m.heroIdx || 0)] || HEROES[0];
          const avImg = spriteCache.avatars[h.key];
          const isMe = m.uid === onlineCoop.myUid;
          const statusTxt = m.isHost ? '👑 房主就緒' : (m.ready ? '✅ 已準備' : '⏳ 選角中');
          const vSpeaking = !!(typeof coopVoice !== 'undefined' && coopVoice.speakingMap[m.uid]);
          const vBadge = m.voiceOn
            ? (m.voiceMuted ? '<span class="coop-voice-tag muted">🔇 靜音</span>' : '<span class="coop-voice-tag on">🎙️ 語音中</span>')
            : '<span class="coop-voice-tag">🎧 未開麥</span>';
          const relayInfo = (stageNum === 104 && typeof getRelayTeamMetaBySlot === 'function') ? getRelayTeamMetaBySlot(idx, data) : null;
          const cardBorderCol = relayInfo ? relayInfo.meta.color : meta.color;
          const relayBadgeHtml = relayInfo
            ? `<div style="font-size:11px;font-weight:900;color:${relayInfo.meta.text};background:${relayInfo.meta.bg};border:1px solid ${relayInfo.meta.color};border-radius:999px;padding:1px 8px;margin-top:2px;">${relayInfo.meta.icon} ${escapeHtml(relayInfo.meta.name)}・第${relayInfo.legNum}棒</div>`
            : '';
          return `<div class="coop-slot-card occupied ${isMe ? 'is-me' : ''} ${vSpeaking ? 'is-speaking' : ''}" data-uid="${escapeHtml(m.uid)}" style="border-color:${cardBorderCol};">
            <span class="coop-slot-badge" style="background:${meta.color};">${meta.icon} ${meta.label}${isMe ? ' (我)' : ''}</span>
            ${relayBadgeHtml}
            <div class="coop-slot-avatar">${avImg ? `<img src="${avImg.src}" alt="${h.name}">` : h.icon}</div>
            <div class="coop-slot-stu">${escapeHtml(m.name || '同學')}</div>
            <div class="coop-slot-rpg-pill">⚡ Lv.${Number(m.rpgLevel || 1)} ${escapeHtml(m.rpgJobName || '🌱 見習英雄')}</div>
            <div class="coop-slot-hero">${h.icon} ${h.name}</div>
            ${(() => { const cs = getPlayerCombatStats(h.key, m.cosmetics); return `<div class="coop-slot-power">❤️${cs.maxHp} ⚔️${cs.atk} 🛡️${cs.def}</div>`; })()}
            ${formatCosmeticIconsHtml(m.cosmetics)}
            <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:center;">
              <span class="coop-slot-status ${m.isHost || m.ready ? 'ready' : ''}">${statusTxt}</span>
              ${vBadge}
            </div>
          </div>`;
        }).join('');
      }

      // 渲染待機室英雄快速切換列
      const myMember = (data.members || {})[onlineCoop.myUid];
      const myHeroIdx = myMember ? Number(myMember.heroIdx || 0) : selectedHeroIdx;
      const heroStrip = document.getElementById('coopHeroStrip');
      if (heroStrip) {
        heroStrip.innerHTML = HEROES.map((h, idx) => {
          const unlocked = isHeroUnlocked(h);
          const avImg = spriteCache.avatars[h.key];
          const isAct = unlocked && idx === myHeroIdx;
          return `<button type="button" class="coop-hero-pick ${isAct ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-hidx="${idx}">
            ${unlocked ? (avImg ? `<img src="${avImg.src}" alt="${h.name}">` : `<div style="font-size:22px;">${h.icon}</div>`) : '<div style="font-size:22px;">🔒</div>'}
            <span>${unlocked ? h.name : '未解鎖'}</span>
          </button>`;
        }).join('');

        heroStrip.querySelectorAll('.coop-hero-pick').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.hidx || 0);
            const h = HEROES[idx];
            if (!isHeroUnlocked(h)) {
              playSfx('wrong');
              showToast(`🔒 ${h.unlockHint || '此英雄尚未解鎖！'}`, 2400);
              return;
            }
            selectedHeroIdx = idx;
            playSelectSfx();
            if (onlineCoop.memberRef) {
              onlineCoop.memberRef.update({ heroIdx: idx }).catch(() => {});
            }
          });
        });
      }

      // 房主與隊員底部按鈕切換
      const btnReady = document.getElementById('btnToggleCoopReady');
      const btnStart = document.getElementById('btnStartCoopMatch');
      const tipEl = document.getElementById('coopRoomTip');
      const membersArr = Object.values(data.members || {});
      const allReady = membersArr.every((m) => m.isHost || m.ready);

      const requireAllReady = (stageNum === 104 || stageNum === 106);
      const readyCount = membersArr.filter((m) => m.isHost || m.ready).length;
      const canHostLaunch = !requireAllReady || allReady || teacherUnlocked;

      if (onlineCoop.isHost) {
        if (btnReady) btnReady.style.display = 'none';
        if (btnStart) {
          btnStart.style.display = 'inline-block';
          btnStart.disabled = !canHostLaunch;
          btnStart.style.opacity = canHostLaunch ? '1' : '0.55';
          if (stageNum === 106) {
            btnStart.textContent = canHostLaunch
              ? `🥊 全員就緒！隨機分組開戰！（${membersArr.length} 人）`
              : `⏳ 等待全部選手就緒（${readyCount}/${membersArr.length}）`;
          } else if (stageNum === 104) {
            btnStart.textContent = canHostLaunch
              ? `🏃‍♂️ 全隊就緒！大隊接力開跑！（${membersArr.length} 人）`
              : `⏳ 等待全部隊伍就緒（${readyCount}/${membersArr.length}）`;
          } else {
            btnStart.textContent = `🚀 全隊出發！（目前 ${membersArr.length} / ${roomMax} 人）`;
          }
        }
        if (tipEl) {
          tipEl.style.color = allReady ? '#4ade80' : '#fde047';
          tipEl.textContent = allReady
            ? `✅ 全員 ${membersArr.length} 人都準備好囉，隨時可以開賽！`
            : (requireAllReady
              ? `⏳ 等全部隊伍都按下「我準備好了」（目前 ${readyCount}/${membersArr.length} 人）才能開始比賽！`
              : '⏳ 等待其他隊友按下「我準備好了」（房主也可直接出發）');
        }
      } else {
        if (btnStart) btnStart.style.display = 'none';
        if (btnReady) {
          btnReady.style.display = 'inline-block';
          const isReady = !!(myMember && myMember.ready);
          btnReady.textContent = isReady ? '🔄 取消準備' : '✅ 我準備好了！';
          btnReady.style.background = isReady
            ? 'linear-gradient(180deg,#64748b,#475569)'
            : 'linear-gradient(180deg,#4ade80,#16a34a)';
        }
        if (tipEl) {
          tipEl.style.color = '#7dd3fc';
          tipEl.textContent = '⏳ 等待房主按下「全隊出發！」...';
        }
      }
      if (typeof updateCoopVoiceUI === 'function') updateCoopVoiceUI();
    }

    function launchOnlineCoopMatch(roomData, membersArr) {
      const rawSt = Number(roomData.stage || 1);
      const isPartySt = !!PARTY_STAGE_META_MAP[rawSt];
      const stageNum = isPartySt ? rawSt : Math.max(1, Math.min(MAX_STAGE, rawSt));
      const stMeta = getCoopStageMeta(rawSt);
      window._pendingPartyStage = isPartySt ? stageNum : 0;
      currentStage = stageNum;
      teacherSettings.spawnPreset = stMeta.preset;
      onlineCoop.inMatch = true;
      onlineCoop.roster = membersArr;
      onlineCoop.lastMatchId = Number(roomData.matchId || roomData.startedAt || onlineCoop.lastMatchId || Date.now());
      onlineCoop.matchStartedAt = Date.now() - 800;
      gameMode = 1; // 各自平板獨立控制自己的角色，不啟用同機分屏 2P 觸控

      closeCoopLobbyModal();
      const endM = document.getElementById('endModal');
      if (endM) endM.style.display = 'none';
      unlockAudio();
      resetGame(false);
      if (isPartySt && typeof enforcePartyPostReset === 'function') enforcePartyPostReset(stageNum);
      if (typeof updateCoopVoiceUI === 'function') updateCoopVoiceUI();
      const lp = getLocalPlayer();
      showToast(`🌐 連線同步啟動！【房號 ${roomData.code}】你是 ${lp ? lp.label + ' ' + lp.hero.name : ''}，全隊 ${membersArr.length} 人出發！`, 3600);
    }

    function hostStartOnlineCoopStage(stageNum) {
      if (!onlineCoop.isHost || !onlineCoop.roomRef) return;
      const st = PARTY_STAGE_META_MAP[Number(stageNum)] ? Number(stageNum) : Math.max(1, Math.min(MAX_STAGE, Number(stageNum || 1)));
      const isTeacherOrVipStart = teacherUnlocked || (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
      if (!PARTY_STAGE_META_MAP[st] && !isTeacherOrVipStart) {
        const hostUnl = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
        if (st > hostUnl) {
          playSfx('wrong');
          showToast(`🔒 房主尚未解鎖第 ${st} 關，請先一關一關破關解鎖！`, 2800);
          return;
        }
      }
      if (PARTY_STAGE_META_MAP[st] && !teacherUnlocked && typeof PARTY_GAMES !== 'undefined' && typeof getPartyGameStatus === 'function') {
        const pg = PARTY_GAMES.find((x) => x.stageNum === st);
        if (pg && !getPartyGameStatus(pg.id).open) {
          playSfx('wrong');
          showToast(`🔒 派對小遊戲「${pg.name}」目前尚未開放，請改選其他關卡！`, 3000);
          return;
        }
      }
      const matchId = Date.now();
      onlineCoop.roomRef.update({
        stage: st,
        status: 'playing',
        matchId,
        startedAt: matchId,
        live: null,
        actions: null,
        bossState: null,
        pkTourney: null,
        relayTeams: null,
        partyScores: null
      }).catch(() => {});
    }

    function returnToOnlineCoopWaitingRoom() {
      stopOnlineCoopMatchSync();
      onlineCoop.inMatch = false;
      onlineCoop.matchLaunched = false;
      stopGameOverMusic();
      stopSuccessMusic();
      pauseBgm();
      gameState = 'menu';
      const endM = document.getElementById('endModal');
      if (endM) endM.style.display = 'none';
      document.getElementById('hud').style.display = 'none';
      document.getElementById('bossHpWrap').style.display = 'none';
      document.getElementById('touchControls').style.display = 'none';
      document.getElementById('touchControls2P').style.display = 'none';
      const pkBarEl = document.getElementById('pkComboBar'); if (pkBarEl) pkBarEl.style.display = 'none';
      document.getElementById('btnPause').textContent = '❚❚';
      document.getElementById('startOverlay').style.display = 'flex';
      renderHeroShowcase();
      renderStudentUI();
      fetchClassLeaderboard();
      renderCoopLobbyViews();
      if (typeof updateCoopVoiceUI === 'function') updateCoopVoiceUI();
      const coopM = document.getElementById('coopLobbyModal');
      if (coopM) coopM.style.display = 'flex';
      playMenuMusic();
      updateBgmVolume();
    }

    /* ---------------- 第二階段：即時角色狀態與動作同步引擎 ---------------- */
    onlineCoop.liveRef = null;
    onlineCoop.actionsRef = null;
    onlineCoop.bossRefNode = null;
    onlineCoop.syncAcc = 0;
    onlineCoop.bossSyncAcc = 0;
    onlineCoop.lastSentHash = '';
    onlineCoop.connected = true;
    onlineCoop.matchStartedAt = 0;

    function clearOnlineCoopActions() {
      if (onlineCoop.isHost && onlineCoop.actionsRef) {
        onlineCoop.actionsRef.remove().catch(() => {});
      }
    }

    function stopOnlineCoopMatchSync() {
      if (onlineCoop.liveRef) {
        try { onlineCoop.liveRef.off('child_added'); } catch (e) {}
        try { onlineCoop.liveRef.off('child_changed'); } catch (e) {}
        try { onlineCoop.liveRef.off('value'); } catch (e) {}
        try { onlineCoop.liveRef.child(onlineCoop.myUid).remove(); } catch (e) {}
        onlineCoop.liveRef = null;
      }
      if (onlineCoop.actionsRef) {
        try { onlineCoop.actionsRef.off('child_added'); } catch (e) {}
        onlineCoop.actionsRef = null;
      }
      if (onlineCoop.bossRefNode) {
        try { onlineCoop.bossRefNode.off('value'); } catch (e) {}
        onlineCoop.bossRefNode = null;
      }
      onlineCoop.lastSentHash = '';
    }

    function startOnlineCoopMatchSync() {
      stopOnlineCoopMatchSync();
      if (!onlineCoop.db || !onlineCoop.roomCode) return;

      // 🚀 方案 1 拆表優化：將高頻 live／actions／bossState 獨立搬離 rooms/{房號}，徹底消除對戰中整房重抓卡頓！
      const liveRef = onlineCoop.db.ref('roomLive/' + onlineCoop.roomCode);
      const actionsRef = onlineCoop.db.ref('roomActions/' + onlineCoop.roomCode);
      const bossRefNode = onlineCoop.db.ref('roomBoss/' + onlineCoop.roomCode);
      onlineCoop.liveRef = liveRef;
      onlineCoop.actionsRef = actionsRef;
      onlineCoop.bossRefNode = bossRefNode;
      if (onlineCoop.isHost) {
        actionsRef.remove().catch(() => {});
        liveRef.onDisconnect().remove();
        actionsRef.onDisconnect().remove();
        bossRefNode.onDisconnect().remove();
      }
      onlineCoop.bossSyncAcc = 0;

      // 第三階段：非房主端監聽房主權威魔王狀態（血量／位置／開戰結界，嚴格比對 matchId 防舊關卡殘留）
      bossRefNode.on('value', (snap) => {
        if (!onlineCoop.inMatch || onlineCoop.isHost) return;
        const bs = snap.val();
        if (!bs || !bossRef) return;
        if (onlineCoop.lastMatchId && Number(bs.m || 0) !== Number(onlineCoop.lastMatchId)) return;
        if (bs.locked && !bossIntroDone) {
          bossIntroDone = true;
          bossArenaLocked = true;
          updateBossHud();
          const lpB = getLocalPlayer();
          const minArenaX = currentStage === 17 ? (BOSS_ARENA_MIN_X + 125) : (BOSS_ARENA_MIN_X + 70);
          if (lpB && lpB.x < minArenaX - 20) {
            lpB.x = minArenaX + lpB.slot * 36;
            lpB.y = GROUND_Y;
          }
          showToast('👹 隊友已進入大魔王競技場！全隊集結決戰！', 2800);
        }
        if (!bossRef.dead && !bossRef.dying) {
          if (typeof bs.x === 'number' && typeof bs.y === 'number') {
            bossRef.x += (bs.x - bossRef.x) * 0.45;
            bossRef.y += (bs.y - bossRef.y) * 0.45;
          }
          if (typeof bs.f === 'number') bossRef.facing = bs.f >= 0 ? 1 : -1;
          if (typeof bs.hp === 'number' && bs.hp < bossRef.hp) {
            const diff = bossRef.hp - bs.hp;
            if (bs.hp <= 0) {
              damageEnemy(bossRef, Math.max(1, diff), '🏆 團隊擊倒大魔王！', null, true);
            } else {
              bossRef.hp = bs.hp;
              if (typeof bs.rpgHp === 'number') bossRef.rpgHp = bs.rpgHp;
              if (typeof bs.rpgMaxHp === 'number') bossRef.rpgMaxHp = bs.rpgMaxHp;
              updateBossHud();
            }
          }
          if ((bs.dead || bs.dying) && !bossRef.dead && !bossRef.dying) {
            damageEnemy(bossRef, bossRef.hp + 1, '🏆 團隊擊倒大魔王！', null, true);
          }
        }
      });
      onlineCoop.syncAcc = 0;
      onlineCoop.lastSentHash = '';

      // 斷線自動清理自己的即時位置節點＋重連監聽
      liveRef.child(onlineCoop.myUid).onDisconnect().remove();
      onlineCoop.db.ref('.info/connected').on('value', (snap) => {
        const isConn = snap.val() === true;
        if (!onlineCoop.connected && isConn && onlineCoop.inMatch) {
          showToast('🟢 網路已重新連線，隊友同步恢復！', 2200);
          liveRef.child(onlineCoop.myUid).onDisconnect().remove();
          onlineCoop.lastSentHash = '';
        }
        onlineCoop.connected = isConn;
      });

      // 🚀 方案 2 精準單人監聽：改用 child_added + child_changed，直接略過自己剛送出的座標，大幅減少無效回呼！
      const applyLiveChildSnap = (snap) => {
        if (!onlineCoop.inMatch) return;
        const uid = snap.key;
        if (!uid || uid === onlineCoop.myUid) return;
        const st = snap.val();
        if (!st) return;
        if (onlineCoop.lastMatchId && Number(st.m || 0) !== Number(onlineCoop.lastMatchId)) return;
        const p = players.find((pl) => pl && pl.isRemote && pl.peerUid === uid);
        if (!p) return;
        p.netTarget = st;
        p.lastNetTs = Date.now();
        if (p.disconnected) {
          p.disconnected = false;
          addFloatText(p.x, p.y - 80, `🟢 ${p.label} 已重連`, '#4ade80');
        }
      };
      liveRef.on('child_added', applyLiveChildSnap);
      liveRef.on('child_changed', applyLiveChildSnap);

      // 監聽隊友動作、世界事件與全隊勝利同步事件
      actionsRef.limitToLast(16).on('child_added', (snap) => {
        if (!onlineCoop.inMatch) return;
        const ev = snap.val();
        if (!ev || ev.uid === onlineCoop.myUid) return;
        if (onlineCoop.lastMatchId && Number(ev.m || 0) !== Number(onlineCoop.lastMatchId)) return;
        if (ev.ts && ev.ts < onlineCoop.matchStartedAt) return;
        const actor = players.find((p) => p && p.peerUid === ev.uid);
        if (!actor) return;

        const massPerfEv = (typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode());
        if (ev.type === 'fire') {
          actor.atkAnimTimer = 0.26;
          const dir = ev.f >= 0 ? 1 : -1;
          const sx = ev.x !== undefined ? ev.x : actor.x;
          const sy = ev.y !== undefined ? ev.y : actor.y;
          if (!massPerfEv || projectiles.length < 24) {
            spawnHeroProjectile(actor, ev.hk || actor.hero.key, sx, sy, dir, false);
          }
          if (!massPerfEv && Math.abs(sx - camX - VIEW_W / 2) < VIEW_W * 0.85) {
            playSfx('fireball');
          }
        } else if (ev.type === 'ult') {
          const sx = ev.x !== undefined ? ev.x : actor.x;
          const sy = ev.y !== undefined ? ev.y : actor.y;
          actor.spTimer = Math.max(actor.spTimer, actor.hero.ultDuration || 7.5);
          actor.ultBurstTimer = actor.ultBurstDuration || 0.72;
          if (!massPerfEv || shockwaves.length < 4) {
            shockwaves.push({ x: sx, y: sy - 50, r: 22, maxR: massPerfEv ? 210 : 320, alpha: 0.85, color: actor.hero.color || '#fde047' });
          }
          spawnParticles(sx, sy - 50, actor.hero.color || '#fde047', massPerfEv ? 6 : 26, true);
          if (!massPerfEv) {
            addFloatText(sx, sy - 110, `⚡ ${actor.label} ${ev.uname || actor.hero.ultName}！`, '#fde047');
            showToast(`⚡ 隊友【${actor.displayName || actor.hero.name}】發動絕招：${ev.uname || actor.hero.ultName}！`, 2600);
            playSfx('ult');
          }
        } else if (ev.type === 'eHit') {
          const targetE = ev.isBoss ? bossRef : (ev.idx >= 0 ? enemies[ev.idx] : null);
          if (targetE && !targetE.dead && !targetE.dying) {
            const dmgVal = Math.max(1, Number(ev.dmg || 1));
            const remoteOpts = (typeof ev.rpgDmg === 'number' && ev.rpgDmg > 0) ? { rpgDmg: ev.rpgDmg, source: 'remote' } : null;
            damageEnemy(targetE, dmgVal, ev.label || `🤝 ${actor.label} 命中`, actor, true, remoteOpts);
            if (!targetE.dead && !targetE.dying) {
              if (typeof ev.rpgHpAfter === 'number' && ev.rpgHpAfter < (targetE.rpgHp ?? 99999)) {
                targetE.rpgHp = ev.rpgHpAfter;
              }
              if (typeof ev.hpAfter === 'number' && ev.hpAfter < targetE.hp) {
                targetE.hp = ev.hpAfter;
              }
              if (targetE === bossRef) updateBossHud();
            }
          }
        } else if (ev.type === 'blkHit') {
          const blk = ev.idx >= 0 ? blocks[ev.idx] : null;
          if (blk) {
            blk.bumpY = -12;
            if (ev.used) blk.used = true;
            if (ev.revealed) blk.revealed = true;
            if (ev.broken && !blk.broken) {
              blk.broken = true;
              spawnParticles(blk.x + blk.w / 2, blk.y + blk.h / 2, '#b45309', 10, true);
            }
            if (ev.vine && !w2VineActive) {
              w2VineActive = true;
              addFloatText(blk.x + blk.w / 2, blk.y - 24, '🌿 隊友種出魔豆藤蔓！', '#86efac');
            }
          }
        } else if (ev.type === 'coin') {
          const c = ev.idx >= 0 ? coins[ev.idx] : null;
          if (c && !c.collected) {
            c.collected = true;
            coinCount++;
            score += 50;
            spawnParticles(c.x, c.y, '#facc15', 5);
            updateHud();
          }
        } else if (ev.type === 'rescue') {
          if (ev.targetUid === onlineCoop.myUid) {
            const lpR = getLocalPlayer();
            if (lpR && lpR.inBubble) {
              lpR.inBubble = false;
              lpR.x = typeof ev.x === 'number' ? ev.x : lpR.x;
              lpR.y = Math.min(GROUND_Y, (typeof ev.y === 'number' ? ev.y : lpR.y) - 20);
              lpR.vy = -240;
              lpR.invulnTimer = 2.6;
              lpR.jumpsLeft = lpR.maxJumps;
              playSfx('powerup');
              spawnParticles(lpR.x, lpR.y - 24, '#7dd3fc', 20, true);
              addFloatText(lpR.x, lpR.y - 75, `🫧 ${actor.displayName || actor.label} 救了你！`, '#4ade80');
              showToast(`🫧 隊友【${actor.displayName || actor.hero.name}】戳破泡泡救了你！`, 2600);
              updateHud();
            }
          }
        } else if (ev.type === 'bossStart') {
          if (!bossIntroDone && bossRef && !bossRef.dead && !bossRef.dying) {
            bossIntroDone = true;
            bossArenaLocked = true;
            updateBossHud();
            const lpB = getLocalPlayer();
            const minArenaX = currentStage === 17 ? (BOSS_ARENA_MIN_X + 125) : (BOSS_ARENA_MIN_X + 70);
            if (lpB && lpB.x < minArenaX - 20) {
              lpB.x = minArenaX + lpB.slot * 36;
              lpB.y = GROUND_Y;
            }
            playBossAudio('in', bossRef);
            showToast(`👹 隊友【${actor.displayName || actor.label}】已觸發大魔王決戰！全隊集結進場！`, 3000);
          }
        } else if (ev.type === 'flagWin') {
          if (gameState !== 'flag' && gameState !== 'win') {
            score = Math.max(score, Number(ev.score || 0));
            coinCount = Math.max(coinCount, Number(ev.coinCount || 0));
            if (typeof ev.timeLeft === 'number') timeLeft = Math.max(timeLeft, ev.timeLeft);
            if (typeof ev.y === 'number') actor.y = ev.y;
            showToast(`🚩 隊友【${ev.winnerName || actor.displayName || actor.hero.name}】拉下國旗！全隊過關集體解鎖！`, 3600);
            startFlagSequence(actor, true);
          }
        } else if (ev.type === 'axeWin') {
          if (!castleEnding.active && gameState !== 'win') {
            score = Math.max(score, Number(ev.score || 0));
            coinCount = Math.max(coinCount, Number(ev.coinCount || 0));
            if (typeof ev.timeLeft === 'number') timeLeft = Math.max(timeLeft, ev.timeLeft);
            showToast(`🪓 隊友【${ev.winnerName || actor.displayName || actor.hero.name}】斬斷熔岩橋斧頭！全隊過關集體解鎖！`, 3600);
            startCastleAxeEnding(actor, true);
          }
        } else if (ev.type === 'radarCounter') {
          if (currentStage === 17) {
            triggerW51RadarCounter({ x: Number(ev.x || 7920), y: Number(ev.y || 310), w: 0 }, actor, true);
          }
        } else if (ev.type === 'springSlam') {
          if (currentStage === 18) {
            triggerW52SpringSlam({ x: Number(ev.x || 7930), y: Number(ev.y || 220), w: 0 }, actor, true);
          }
        } else if (ev.type === 'skyBeacon') {
          if (currentStage === 19) {
            triggerW53SkyBeacon({ x: Number(ev.x || 7930), y: Number(ev.y || 250), w: 0 }, actor, true);
          }
        } else if (ev.type === 'clockReverse') {
          if (currentStage === 20) {
            triggerW54ClockReverse({ x: Number(ev.x || 7930), y: Number(ev.y || 290), w: 0 }, actor, true);
          }
        } else if (ev.type === 'mirrorLight') {
          if (currentStage === 21) {
            triggerW61MirrorSpotlight({ x: Number(ev.x || 7930), y: Number(ev.y || 270), w: 0 }, actor, true);
          }
        } else if (ev.type === 'valveFlush') {
          if (currentStage === 22) {
            triggerW62PipeFlush({ x: Number(ev.x || 7908), y: Number(ev.y || 250), w: 0 }, actor, true);
          }
        } else if (ev.type === 'voltOverload') {
          if (currentStage === 23) {
            triggerW63VoltOverload({ x: Number(ev.x || 7930), y: Number(ev.y || 210), w: 0 }, actor, true);
          }
        } else if (ev.type === 'anvilMagnet') {
          if (currentStage === 24) {
            triggerW64MagnetAnvil({ x: Number(ev.x || 7930), y: Number(ev.y || 422), w: 0 }, actor, true);
          }
        } else if (ev.type === 'w71BellReverse') {
          if (currentStage === 25) {
            triggerW71BellReverse({ x: Number(ev.x || 7930), y: Number(ev.y || 260), w: 0 }, actor, true);
          }
        } else if (ev.type === 'w72SonarBurst') {
          if (currentStage === 26) {
            triggerW72SonarBurst({ x: Number(ev.x || 7930), y: Number(ev.y || 240), w: 0 }, actor, true);
          }
        } else if (ev.type === 'w73NetCast') {
          if (currentStage === 27) {
            triggerW73GoldenNet({ x: Number(ev.x || 7930), y: Number(ev.y || 250), w: 0 }, actor, true);
          }
        } else if (ev.type === 'w74CompassBreak') {
          if (currentStage === 28) {
            triggerW74CompassBreak({ x: Number(ev.x || 7930), y: Number(ev.y || 330), w: 0 }, actor, true);
          }
        } else if (ev.type === 'pkMove' || ev.type === 'pkHit') {
          if (typeof handleRemotePkAction === 'function') {
            handleRemotePkAction(ev, actor);
          }
        }
      });

      // 開局立刻推送一次自己的初始位置
      syncLocalCoopState(1);
    }

    function syncLocalCoopState(dt) {
      if (!onlineCoop.inMatch || !onlineCoop.liveRef) return;
      const lp = getLocalPlayer();
      if (!lp) return;
      onlineCoop.syncAcc += dt;
      const massPerf = (typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode());
      const syncInterval = massPerf ? 0.135 : 0.055; // 6人以上降為 ~7.4Hz，大幅減輕 Firebase 與平板負擔
      if (onlineCoop.syncAcc < syncInterval) return;
      onlineCoop.syncAcc = 0;

      const isPkNow = (typeof isPkArenaStage === 'function' && isPkArenaStage());
      const payload = isPkNow ? {
        // 🚀 方案 2 PK 精簡封包：省略主線專用欄位，傳輸量減半更即時！
        m: Number(onlineCoop.lastMatchId || 0),
        x: Math.round(lp.x),
        y: Math.round(lp.y),
        vx: Math.round(lp.vx),
        vy: Math.round(lp.vy),
        f: lp.facing >= 0 ? 1 : -1,
        g: lp.onGround ? 1 : 0,
        c: lp.crouching ? 1 : 0,
        sp: lp.spTimer > 0 ? 1 : 0,
        ko: lp.koPlaying ? 1 : 0,
        atk: lp.atkAnimTimer > 0 ? 1 : 0,
        hp: Math.max(0, Math.round(lp.hp ?? 100)),
        mhp: Math.max(1, Math.round(lp.maxHp ?? 100)),
        ts: Date.now()
      } : {
        m: Number(onlineCoop.lastMatchId || 0),
        x: Math.round(lp.x),
        y: Math.round(lp.y),
        vx: Math.round(lp.vx),
        vy: Math.round(lp.vy),
        f: lp.facing >= 0 ? 1 : -1,
        g: lp.onGround ? 1 : 0,
        c: lp.crouching ? 1 : 0,
        ps: lp.powerState || 0,
        sh: lp.hasShield ? 1 : 0,
        wg: lp.hasWings ? 1 : 0,
        bm: lp.hasBamboo ? 1 : 0,
        sp: lp.spTimer > 0 ? 1 : 0,
        st: lp.starTimer > 0 ? 1 : 0,
        ib: lp.inBubble ? 1 : 0,
        ko: lp.koPlaying ? 1 : 0,
        qs: lp.quizShield ? 1 : 0,
        atk: lp.atkAnimTimer > 0 ? 1 : 0,
        hp: Math.max(0, Math.round(lp.hp ?? 100)),
        mhp: Math.max(1, Math.round(lp.maxHp ?? 100)),
        cos: lp.cosmetics ? `${lp.cosmetics.hat || ''}|${lp.cosmetics.back || ''}|${lp.cosmetics.aura || ''}|${lp.cosmetics.style || ''}` : '',
        ar: lp.ch10ArmorId || '',
        ts: Date.now()
      };
      const hash = isPkNow
        ? `${payload.x},${payload.y},${payload.f},${payload.g},${payload.c},${payload.sp},${payload.ko},${payload.atk},${payload.hp},${payload.mhp}`
        : `${payload.x},${payload.y},${payload.f},${payload.g},${payload.c},${payload.ps},${payload.sh},${payload.wg},${payload.bm},${payload.sp},${payload.st},${payload.ib},${payload.ko},${payload.qs},${payload.atk},${payload.hp},${payload.mhp},${payload.cos},${payload.ar}`;
      if (hash !== onlineCoop.lastSentHash) {
        onlineCoop.lastSentHash = hash;
        onlineCoop.liveRef.child(onlineCoop.myUid).set(payload).catch(() => {});
      }

      // 房主（1P）額外定期廣播魔王權威狀態（約每秒 10 次）
      if (onlineCoop.isHost && onlineCoop.bossRefNode && bossRef && (bossArenaLocked || bossIntroDone || bossRef.hp < bossRef.maxHp)) {
        onlineCoop.bossSyncAcc += 0.055;
        if (onlineCoop.bossSyncAcc >= 0.11) {
          onlineCoop.bossSyncAcc = 0;
          onlineCoop.bossRefNode.set({
            m: Number(onlineCoop.lastMatchId || 0),
            x: Math.round(bossRef.x),
            y: Math.round(bossRef.y),
            hp: Math.max(0, Math.round(bossRef.hp)),
            maxHp: Math.round(bossRef.maxHp),
            rpgHp: Math.max(0, Math.round(bossRef.rpgHp ?? (bossRef.hp * 10))),
            rpgMaxHp: Math.max(1, Math.round(bossRef.rpgMaxHp ?? (bossRef.maxHp * 10))),
            f: bossRef.facing >= 0 ? 1 : -1,
            dead: !!bossRef.dead,
            dying: !!bossRef.dying,
            locked: !!bossArenaLocked,
            introDone: !!bossIntroDone,
            ts: Date.now()
          }).catch(() => {});
        }
      }
    }

    function broadcastCoopAction(type, extra = {}) {
      if (!onlineCoop.inMatch || !onlineCoop.actionsRef) return;
      onlineCoop.actionsRef.push({
        m: Number(onlineCoop.lastMatchId || 0),
        uid: onlineCoop.myUid,
        type,
        ts: Date.now(),
        ...extra
      }).catch(() => {});
    }

    function updateRemoteCoopPlayer(p, dt) {
      if (!p) return;
      if (p.atkAnimTimer > 0) p.atkAnimTimer = Math.max(0, p.atkAnimTimer - dt);
      if (p.ultBurstTimer > 0) p.ultBurstTimer = Math.max(0, p.ultBurstTimer - dt);
      if (p.afterimages && p.afterimages.length > 0) {
        for (let ai = p.afterimages.length - 1; ai >= 0; ai--) {
          p.afterimages[ai].alpha -= dt * 3.4;
          if (p.afterimages[ai].alpha <= 0) p.afterimages.splice(ai, 1);
        }
      }

      const t = p.netTarget;
      if (!t) return;

      // 斷線偵測（超過 7 秒未收到任何心跳視為暫時斷線）
      if (p.lastNetTs && Date.now() - p.lastNetTs > 7000) {
        p.disconnected = true;
      }

      // 距離過大直接瞬移（例如進水管／復活），否則平滑補間消除網路抖動
      const dist = Math.hypot(t.x - p.x, t.y - p.y);
      if (dist > 280) {
        p.x = t.x;
        p.y = t.y;
      } else {
        const lerp = Math.min(1, dt * 16);
        p.x += (t.x - p.x) * lerp;
        p.y += (t.y - p.y) * lerp;
      }

      p.vx = Number(t.vx || 0);
      p.vy = Number(t.vy || 0);
      p.facing = t.f >= 0 ? 1 : -1;
      p.onGround = !!t.g;
      p.crouching = !!t.c;
      p.crouchLerp += ((p.crouching ? 1 : 0) - (p.crouchLerp || 0)) * Math.min(1, dt * 14);
      if (p.crouching) p.crouchAnimTime = (p.crouchAnimTime || 0) + dt * 6;
      else p.crouchAnimTime = 0;
      p.powerState = Number(t.ps || 0);
      p.targetScale = p.powerState >= 1 ? SCALE_BIG : SCALE_SMALL;
      p.visualScale += (p.targetScale - p.visualScale) * Math.min(1, dt * 10);
      p.hasShield = !!t.sh;
      p.hasWings = !!t.wg;
      if (p.hasWings) {
        p.wingAnimTime = (p.wingAnimTime || 0) + dt * (p.onGround ? 4 : (p.vy < -40 ? 13 : 7.5));
      }
      p.hasBamboo = !!t.bm;
      if (p.hasBamboo) {
        p.bambooFlying = !p.onGround && p.vy < -20;
        p.bambooAnimTime = (p.bambooAnimTime || 0) + dt * (p.bambooFlying ? 22 : (!p.onGround ? 12 : 5.5));
      }
      p.inBubble = !!t.ib;
      p.koPlaying = !!t.ko;
      p.quizShield = !!t.qs;
      p.spTimer = t.sp ? Math.max(p.spTimer, 0.4) : 0;
      p.starTimer = t.st ? Math.max(p.starTimer, 0.4) : 0;
      if (t.atk && p.atkAnimTimer <= 0) p.atkAnimTimer = 0.22;
      if (typeof t.hp === 'number') {
        if (typeof p.hp === 'number' && t.hp < p.hp && p.ch10ArmorId) p.armorHitFlash = 0.35;
        p.hp = t.hp;
      }
      if (typeof t.mhp === 'number') p.maxHp = t.mhp;
      if (typeof t.ar === 'string') p.ch10ArmorId = t.ar;
      if (typeof t.cos === 'string' && p._lastCosStr !== t.cos) {
        p._lastCosStr = t.cos;
        const parts = t.cos.split('|');
        p.cosmetics = {
          hat: parts[0] || '',
          back: parts[1] || '',
          aura: parts[2] || '',
          style: parts[3] || ''
        };
        Object.values(p.cosmetics).forEach((cid) => { if (cid) getCosmeticOptionalSprite(cid); });
      }
      emitCosmeticAuraParticles(p, dt);

      if (inUnderwaterSection) {
        p.swimAnimTime = (p.swimAnimTime || 0) + dt * (Math.abs(p.vx) > 20 || Math.abs(p.vy) > 20 ? 8.5 : 4.5);
      } else if (Math.abs(p.vx) > 20 && p.onGround) {
        p.runTime += dt * (Math.abs(p.vx) / 36);
      }
    }

    function drawCoopIndicators(nowSec) {
      if (!onlineCoop.inMatch) return;
      ctx.save();

      // 1. 畫面上方連線房間狀態小徽章
      const aliveRemote = players.filter((p) => p && p.isRemote && !p.disconnected).length;
      const pillTxt = onlineCoop.connected
        ? `🌐 房號 ${onlineCoop.roomCode}｜線上 ${aliveRemote + 1}/${players.length} 人`
        : `⚠️ 房號 ${onlineCoop.roomCode}｜斷線重連中...`;
      ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
      const pw = Math.ceil(ctx.measureText(pillTxt).width) + 24;
      const px = VIEW_W / 2 - pw / 2;
      const py = 86;
      ctx.fillStyle = onlineCoop.connected ? 'rgba(15, 23, 42, 0.78)' : 'rgba(153, 27, 27, 0.88)';
      ctx.strokeStyle = onlineCoop.connected ? '#38bdf8' : '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, 26, 999);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = onlineCoop.connected ? '#7dd3fc' : '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(pillTxt, VIEW_W / 2, py + 17);

      // 2. 畫面左右邊緣「隊友方向＋距離箭頭指標」
      let leftSlot = 0;
      let rightSlot = 0;
      for (const p of players) {
        if (!p || !p.isRemote) continue;
        const sx = p.x - camX;
        if (sx >= 30 && sx <= VIEW_W - 30) continue;

        const isLeft = sx < 30;
        const distM = Math.max(1, Math.round(Math.abs(p.x - (getLocalPlayer() ? getLocalPlayer().x : camX)) / 48));
        const arrow = isLeft ? '◀' : '▶';
        const nm = p.displayName ? p.displayName.slice(0, 5) : p.hero.name;
        const label = p.disconnected
          ? `${arrow} ${p.label} 離線`
          : (isLeft ? `${arrow} ${p.label} ${nm} ${distM}m` : `${p.label} ${nm} ${distM}m ${arrow}`);

        ctx.font = '900 13px "Microsoft JhengHei", sans-serif';
        const bw = Math.ceil(ctx.measureText(label).width) + 20;
        const bh = 28;
        const bx = isLeft ? 14 : (VIEW_W - bw - 14);
        const rawY = Math.max(120, Math.min(VIEW_H - 135, p.y - 54));
        const by = rawY + (isLeft ? leftSlot++ : rightSlot++) * 34;
        const pulse = 0.88 + 0.12 * Math.sin(nowSec * 6);

        ctx.globalAlpha = p.disconnected ? 0.55 : pulse;
        ctx.fillStyle = p.badgeColor || '#0284c7';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 999);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(label, bx + bw / 2, by + 18.5);
      }
      ctx.restore();
    }


    /* ================================================================
       第三階段：2～4 人遠距語音聊天系統（WebRTC P2P Mesh + Firebase Signaling）
       ================================================================ */
    const coopVoice = {
      joined: false,
      joining: false,
      listenOnly: false,
      muted: false,
      pttMode: false,
      pttActive: false,
      localStream: null,
      peers: {},
      peerRetries: {},
      pendingIce: {},
      audios: {},
      analysers: {},
      speakingMap: {},
      signalRef: null,
      meterTimer: null,
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' }
      ]
    };

    function isLocalMicLive() {
      if (!coopVoice.joined || coopVoice.listenOnly || !coopVoice.localStream) return false;
      if (coopVoice.pttMode) return coopVoice.pttActive;
      return !coopVoice.muted;
    }

    function resumeCoopVoiceAudios() {
      if (!coopVoice.joined) return;
      Object.values(coopVoice.audios).forEach((audio) => {
        if (audio && audio.paused) {
          audio.play().catch(() => {});
        }
      });
    }

    function getVoicePeerSummary() {
      const uids = Object.keys(coopVoice.peers);
      let connected = 0;
      uids.forEach((uid) => {
        const pc = coopVoice.peers[uid];
        if (pc && (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed')) {
          connected++;
        }
      });
      return { total: uids.length, connected };
    }

    function applyLocalMicTrackState() {
      const live = isLocalMicLive();
      if (coopVoice.localStream) {
        coopVoice.localStream.getAudioTracks().forEach((t) => { t.enabled = live; });
      }
      if (!live) {
        coopVoice.speakingMap[onlineCoop.myUid] = false;
      }
      if (onlineCoop.memberRef && coopVoice.joined) {
        onlineCoop.memberRef.update({ voiceOn: true, voiceMuted: !live }).catch(() => {});
      }
      updateCoopVoiceUI();
    }

    function updateCoopVoiceUI() {
      const bar = document.getElementById('coopVoiceBar');
      const statusEl = document.getElementById('coopVoiceStatus');
      const btnJoin = document.getElementById('btnToggleVoiceJoin');
      const btnMute = document.getElementById('btnToggleVoiceMute');
      const btnMode = document.getElementById('btnToggleVoiceMode');
      const btnPttLobby = document.getElementById('btnVoicePttLobby');
      const btnHud = document.getElementById('btnVoiceHud');
      const btnPttHud = document.getElementById('btnVoicePttHud');

      const { total: peerTotal, connected: peerConnected } = getVoicePeerSummary();
      const peerLabel = peerTotal === 0
        ? '等待隊友加入語音'
        : (peerConnected === peerTotal ? `已連通 ${peerConnected} 位隊友` : `連線中 ${peerConnected}/${peerTotal} 位`);
      const live = isLocalMicLive();
      const mySpeaking = !!coopVoice.speakingMap[onlineCoop.myUid];

      if (bar) bar.classList.toggle('voice-active', coopVoice.joined);
      if (statusEl) {
        if (coopVoice.joining) {
          statusEl.textContent = '⏳ 正在請求麥克風權限...';
          statusEl.style.color = '#fde047';
        } else if (!coopVoice.joined) {
          statusEl.textContent = '🎧 遠距語音聊天：尚未加入（回家連線推薦開啟！）';
          statusEl.style.color = '#cbd5e1';
        } else if (coopVoice.listenOnly) {
          statusEl.textContent = `🎧 語音純收聽中（${peerLabel}，無麥克風）`;
          statusEl.style.color = '#7dd3fc';
        } else if (coopVoice.pttMode) {
          statusEl.textContent = coopVoice.pttActive
            ? `🟢 按住說話中！（${peerLabel}）`
            : `🟡 按住說話待機（按住按鈕或 V 鍵講話・${peerLabel}）`;
          statusEl.style.color = coopVoice.pttActive ? '#4ade80' : '#fde047';
        } else {
          statusEl.textContent = live
            ? `🟢 語音自由麥通話中（${peerLabel}）`
            : `🔇 語音已靜音（可聽隊友・${peerLabel}）`;
          statusEl.style.color = live ? '#4ade80' : '#fda4af';
        }
      }

      if (btnJoin) {
        btnJoin.disabled = coopVoice.joining;
        btnJoin.textContent = coopVoice.joining ? '⏳ 開啟中...' : (coopVoice.joined ? '📴 退出語音' : '🎙️ 加入語音');
        btnJoin.style.borderColor = coopVoice.joined ? '#fb7185' : '#4ade80';
        btnJoin.style.color = coopVoice.joined ? '#fda4af' : '#86efac';
      }
      if (btnMute) {
        btnMute.style.display = (coopVoice.joined && !coopVoice.listenOnly && !coopVoice.pttMode) ? 'inline-block' : 'none';
        btnMute.textContent = coopVoice.muted ? '🔇 已靜音' : '🔊 麥克風：開';
        btnMute.style.borderColor = coopVoice.muted ? '#fb7185' : '#4ade80';
        btnMute.style.color = coopVoice.muted ? '#fda4af' : '#86efac';
      }
      if (btnMode) {
        btnMode.style.display = (coopVoice.joined && !coopVoice.listenOnly) ? 'inline-block' : 'none';
        btnMode.textContent = coopVoice.pttMode ? '📻 按住說話' : '📻 自由麥';
      }
      if (btnPttLobby) {
        btnPttLobby.style.display = (coopVoice.joined && !coopVoice.listenOnly && coopVoice.pttMode) ? 'inline-block' : 'none';
        btnPttLobby.style.background = coopVoice.pttActive ? '#16a34a' : '';
        btnPttLobby.style.color = coopVoice.pttActive ? '#ffffff' : '#fde047';
      }

      // 遊戲中右上角 HUD 語音按鈕（僅在連線對戰顯示）
      const showHudVoice = !!(onlineCoop.inMatch && gameState !== 'menu');
      if (btnHud) {
        btnHud.style.display = showHudVoice ? 'flex' : 'none';
        btnHud.classList.remove('voice-on', 'voice-muted', 'voice-speaking');
        if (!coopVoice.joined) {
          btnHud.textContent = '🎧';
          btnHud.title = '點一下加入遠距語音聊天';
        } else if (coopVoice.listenOnly) {
          btnHud.textContent = '🎧';
          btnHud.classList.add('voice-on');
          btnHud.title = '純收聽模式中（點一下退出語音）';
        } else if (live) {
          btnHud.textContent = '🎙️';
          btnHud.classList.add('voice-on');
          if (mySpeaking) btnHud.classList.add('voice-speaking');
          btnHud.title = coopVoice.pttMode ? '按住說話模式（點此切回自由麥）' : '語音開啟中（點一下靜音）';
        } else {
          btnHud.textContent = '🔇';
          btnHud.classList.add('voice-muted');
          btnHud.title = coopVoice.pttMode ? '按住說話待機中（按住旁邊按鈕或 V 鍵講話）' : '已靜音（點一下開麥）';
        }
      }
      if (btnPttHud) {
        const showPttHud = showHudVoice && coopVoice.joined && !coopVoice.listenOnly && coopVoice.pttMode;
        btnPttHud.style.display = showPttHud ? 'flex' : 'none';
        btnPttHud.classList.toggle('voice-on', coopVoice.pttActive);
        btnPttHud.classList.toggle('voice-speaking', coopVoice.pttActive && mySpeaking);
        btnPttHud.textContent = coopVoice.pttActive ? '🟢 說話中...' : '🗣️ 按住說話';
      }
    }

    function attachVoiceAnalyser(uid, stream) {
      if (!stream || !stream.getAudioTracks().length) return;
      detachVoiceAnalyser(uid);
      try {
        ensureAudioCtx();
        const ac = audioCtx;
        if (!ac) return;
        const src = ac.createMediaStreamSource(stream);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        coopVoice.analysers[uid] = { src, analyser, data: new Uint8Array(analyser.frequencyBinCount) };
      } catch (e) {}
    }

    function detachVoiceAnalyser(uid) {
      const item = coopVoice.analysers[uid];
      if (item) {
        try { item.src.disconnect(); } catch (e) {}
        delete coopVoice.analysers[uid];
      }
      delete coopVoice.speakingMap[uid];
    }

    function startVoiceMeter() {
      if (coopVoice.meterTimer) return;
      coopVoice.meterTimer = setInterval(() => {
        if (!coopVoice.joined) return;
        let changed = false;
        Object.keys(coopVoice.analysers).forEach((uid) => {
          const item = coopVoice.analysers[uid];
          if (!item) return;
          if (uid === onlineCoop.myUid && !isLocalMicLive()) {
            if (coopVoice.speakingMap[uid]) {
              coopVoice.speakingMap[uid] = false;
              changed = true;
              const card = document.querySelector(`.coop-slot-card[data-uid="${uid}"]`);
              if (card) card.classList.remove('is-speaking');
            }
            return;
          }
          item.analyser.getByteTimeDomainData(item.data);
          let sum = 0;
          for (let i = 0; i < item.data.length; i++) {
            const v = (item.data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / item.data.length);
          const speaking = rms > 0.032;
          if (!!coopVoice.speakingMap[uid] !== speaking) {
            coopVoice.speakingMap[uid] = speaking;
            changed = true;
            const card = document.querySelector(`.coop-slot-card[data-uid="${uid}"]`);
            if (card) card.classList.toggle('is-speaking', speaking);
          }
        });
        if (changed) updateCoopVoiceUI();
      }, 140);
    }

    function sendVoiceSignal(toUid, payload) {
      if (!onlineCoop.roomRef || !toUid) return;
      onlineCoop.roomRef.child('voiceSignals').child(toUid).push({
        from: onlineCoop.myUid,
        ts: Date.now(),
        ...payload
      }).catch(() => {});
    }

    function closeVoicePeer(peerUid, keepRetryCount = false) {
      const pc = coopVoice.peers[peerUid];
      if (pc) {
        try { pc.onicecandidate = null; pc.ontrack = null; pc.oniceconnectionstatechange = null; pc.close(); } catch (e) {}
        delete coopVoice.peers[peerUid];
      }
      if (!keepRetryCount) delete coopVoice.peerRetries[peerUid];
      delete coopVoice.pendingIce[peerUid];
      const audio = coopVoice.audios[peerUid];
      if (audio) {
        try { audio.pause(); audio.srcObject = null; audio.remove(); } catch (e) {}
        delete coopVoice.audios[peerUid];
      }
      detachVoiceAnalyser(peerUid);
      updateCoopVoiceUI();
    }

    function createVoicePeer(peerUid) {
      if (coopVoice.peers[peerUid]) return coopVoice.peers[peerUid];
      const pc = new RTCPeerConnection({ iceServers: coopVoice.iceServers });
      coopVoice.peers[peerUid] = pc;
      if (!Array.isArray(coopVoice.pendingIce[peerUid])) {
        coopVoice.pendingIce[peerUid] = [];
      }

      if (coopVoice.localStream) {
        coopVoice.localStream.getTracks().forEach((track) => {
          pc.addTrack(track, coopVoice.localStream);
        });
      } else if (pc.addTransceiver) {
        try { pc.addTransceiver('audio', { direction: 'recvonly' }); } catch (e) {}
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendVoiceSignal(peerUid, { type: 'ice', candidate: ev.candidate.toJSON() });
        }
      };

      pc.ontrack = (ev) => {
        const stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
        let audio = coopVoice.audios[peerUid];
        if (!audio) {
          audio = document.createElement('audio');
          audio.autoplay = true;
          audio.playsInline = true;
          audio.setAttribute('playsinline', '');
          audio.style.display = 'none';
          document.body.appendChild(audio);
          coopVoice.audios[peerUid] = audio;
        }
        audio.srcObject = stream;
        audio.volume = 1.0;
        audio.play().catch(() => {});
        attachVoiceAnalyser(peerUid, stream);
        updateCoopVoiceUI();
      };

      pc.oniceconnectionstatechange = () => {
        const st = pc.iceConnectionState;
        if (st === 'connected' || st === 'completed') {
          coopVoice.peerRetries[peerUid] = 0;
          updateCoopVoiceUI();
        } else if (st === 'failed') {
          const tries = coopVoice.peerRetries[peerUid] || 0;
          if (onlineCoop.myUid < peerUid && tries < 2 && coopVoice.joined) {
            coopVoice.peerRetries[peerUid] = tries + 1;
            closeVoicePeer(peerUid, true);
            setTimeout(() => {
              if (coopVoice.joined) initiateVoiceOffer(peerUid);
            }, 900);
          } else {
            updateCoopVoiceUI();
          }
        } else if (st === 'closed') {
          closeVoicePeer(peerUid);
        } else {
          updateCoopVoiceUI();
        }
      };

      return pc;
    }

    async function flushPendingVoiceIce(peerUid) {
      const pc = coopVoice.peers[peerUid];
      const q = coopVoice.pendingIce[peerUid];
      if (!pc || !pc.remoteDescription || !Array.isArray(q) || !q.length) return;
      while (q.length) {
        const cand = q.shift();
        try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) {}
      }
    }

    async function initiateVoiceOffer(peerUid) {
      if (!coopVoice.joined || !peerUid || peerUid === onlineCoop.myUid) return;
      if (coopVoice.peers[peerUid]) return;
      const pc = createVoicePeer(peerUid);
      try {
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(offer);
        sendVoiceSignal(peerUid, { type: 'offer', sdp: offer.sdp });
      } catch (e) {
        closeVoicePeer(peerUid);
      }
    }

    async function handleIncomingVoiceSignal(msg) {
      if (!coopVoice.joined || !msg || !msg.from || msg.from === onlineCoop.myUid) return;
      const fromUid = msg.from;
      try {
        if (msg.type === 'offer' && msg.sdp) {
          if (coopVoice.peers[fromUid]) {
            closeVoicePeer(fromUid, true);
          }
          const pc = createVoicePeer(fromUid);
          await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: msg.sdp }));
          await flushPendingVoiceIce(fromUid);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendVoiceSignal(fromUid, { type: 'answer', sdp: answer.sdp });
        } else if (msg.type === 'answer' && msg.sdp) {
          const pc = coopVoice.peers[fromUid];
          if (pc && pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: msg.sdp }));
            await flushPendingVoiceIce(fromUid);
          }
        } else if (msg.type === 'ice' && msg.candidate) {
          const pc = coopVoice.peers[fromUid];
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          } else {
            // 即使 ICE 比 Offer 早到，也先暫存佇列等握手完成後補送
            if (!Array.isArray(coopVoice.pendingIce[fromUid])) coopVoice.pendingIce[fromUid] = [];
            if (coopVoice.pendingIce[fromUid].length < 40) {
              coopVoice.pendingIce[fromUid].push(msg.candidate);
            }
          }
        }
      } catch (e) {}
    }

    function syncCoopVoicePeers(membersArr) {
      if (!coopVoice.joined || !Array.isArray(membersArr)) return;
      const activeVoiceUids = new Set();
      membersArr.forEach((m) => {
        if (m && m.uid && m.uid !== onlineCoop.myUid && m.voiceOn) {
          activeVoiceUids.add(m.uid);
        }
      });
      // 移除已離房或已退出語音的隊友連線
      Object.keys(coopVoice.peers).forEach((uid) => {
        if (!activeVoiceUids.has(uid)) closeVoicePeer(uid);
      });
      // 依照 UID 字典序單向發起通話，避免雙方同時 Offer 衝突
      activeVoiceUids.forEach((peerUid) => {
        if (!coopVoice.peers[peerUid] && onlineCoop.myUid < peerUid) {
          initiateVoiceOffer(peerUid);
        }
      });
      updateCoopVoiceUI();
    }

    async function joinCoopVoice() {
      if (coopVoice.joined || coopVoice.joining) return;
      if (!onlineCoop.active || !onlineCoop.roomRef) {
        showToast('⚠️ 請先建立或加入連線房間，再開啟語音聊天！', 2600);
        return;
      }
      if (typeof RTCPeerConnection === 'undefined') {
        showToast('⚠️ 此瀏覽器不支援 WebRTC 語音通話。', 3000);
        return;
      }
      coopVoice.joining = true;
      updateCoopVoiceUI();
      ensureAudioCtx();
      coopVoice.listenOnly = false;
      coopVoice.muted = false;
      coopVoice.pttActive = false;

      let stream = null;
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true
            },
            video: false
          });
        } catch (err) {
          stream = null;
          coopVoice.listenOnly = true;
          showToast('🎧 無法取得麥克風（未授權或無麥克風），已改為「純收聽模式」聆聽隊友！', 3400);
        }
      } else {
        stream = null;
        coopVoice.listenOnly = true;
        showToast('🎧 需使用 HTTPS 網址（GitHub Pages）才能開麥，目前以純收聽模式加入！', 3400);
      }

      // 防呆：若在等待麥克風權限期間玩家已經離開房間，立即釋放音軌不外洩！
      if (!coopVoice.joining || !onlineCoop.active || !onlineCoop.roomRef) {
        if (stream) stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
        coopVoice.joining = false;
        updateCoopVoiceUI();
        return;
      }

      coopVoice.localStream = stream;
      if (stream) attachVoiceAnalyser(onlineCoop.myUid, stream);
      coopVoice.joining = false;
      coopVoice.joined = true;

      // 監聽自己的 Firebase 信令收件匣
      const sigRef = onlineCoop.roomRef.child('voiceSignals').child(onlineCoop.myUid);
      coopVoice.signalRef = sigRef;
      try { sigRef.onDisconnect().remove(); } catch (e) {}
      try { await sigRef.remove(); } catch (e) {}
      sigRef.on('child_added', (snap) => {
        const msg = snap.val();
        try { snap.ref.remove(); } catch (e) {}
        handleIncomingVoiceSignal(msg);
      });

      startVoiceMeter();
      applyLocalMicTrackState();
      updateBgmVolume();
      syncCoopVoicePeers(onlineCoop.roster || []);
      if (!coopVoice.listenOnly) {
        showToast('🎙️ 已加入遠距語音聊天！背景音樂已自動調柔，快跟隊友打聲招呼吧！', 2800);
      }
    }

    function stopCoopVoice(silent = false) {
      const wasJoined = coopVoice.joined;
      coopVoice.joining = false;
      coopVoice.joined = false;
      coopVoice.pttActive = false;
      coopVoice.listenOnly = false;

      if (coopVoice.meterTimer) {
        clearInterval(coopVoice.meterTimer);
        coopVoice.meterTimer = null;
      }
      if (coopVoice.signalRef) {
        try { coopVoice.signalRef.off('child_added'); } catch (e) {}
        try { coopVoice.signalRef.remove(); } catch (e) {}
        coopVoice.signalRef = null;
      }
      Object.keys(coopVoice.peers).forEach((uid) => closeVoicePeer(uid));
      coopVoice.pendingIce = {};
      coopVoice.peerRetries = {};
      detachVoiceAnalyser(onlineCoop.myUid);

      if (coopVoice.localStream) {
        coopVoice.localStream.getTracks().forEach((t) => {
          try { t.stop(); } catch (e) {}
        });
        coopVoice.localStream = null;
      }
      if (onlineCoop.memberRef) {
        onlineCoop.memberRef.update({ voiceOn: false, voiceMuted: false }).catch(() => {});
      }
      updateBgmVolume();
      updateCoopVoiceUI();
      if (wasJoined && !silent) {
        showToast('📴 已退出語音聊天並關閉麥克風。', 2000);
      }
    }

    function bindCoopVoiceEvents() {
      const btnJoin = document.getElementById('btnToggleVoiceJoin');
      const btnMute = document.getElementById('btnToggleVoiceMute');
      const btnMode = document.getElementById('btnToggleVoiceMode');
      const btnPttLobby = document.getElementById('btnVoicePttLobby');
      const btnHud = document.getElementById('btnVoiceHud');
      const btnPttHud = document.getElementById('btnVoicePttHud');

      if (btnJoin) {
        btnJoin.addEventListener('click', () => {
          if (coopVoice.joined) stopCoopVoice(false);
          else joinCoopVoice();
        });
      }
      if (btnMute) {
        btnMute.addEventListener('click', () => {
          if (!coopVoice.joined || coopVoice.listenOnly) return;
          coopVoice.muted = !coopVoice.muted;
          applyLocalMicTrackState();
          showToast(coopVoice.muted ? '🔇 麥克風已靜音' : '🎙️ 麥克風已開啟', 1400);
        });
      }
      if (btnMode) {
        btnMode.addEventListener('click', () => {
          if (!coopVoice.joined || coopVoice.listenOnly) return;
          coopVoice.pttMode = !coopVoice.pttMode;
          coopVoice.pttActive = false;
          applyLocalMicTrackState();
          showToast(coopVoice.pttMode ? '📻 已切換為「按住說話」模式（按住按鈕或 V 鍵講話）' : '📻 已切換為「自由麥」模式', 2200);
        });
      }
      if (btnHud) {
        btnHud.addEventListener('click', () => {
          if (!coopVoice.joined) {
            joinCoopVoice();
          } else if (coopVoice.listenOnly) {
            stopCoopVoice(false);
          } else if (coopVoice.pttMode) {
            coopVoice.pttMode = false;
            coopVoice.muted = false;
            applyLocalMicTrackState();
            showToast('📻 已切換為自由麥模式', 1600);
          } else {
            coopVoice.muted = !coopVoice.muted;
            applyLocalMicTrackState();
            showToast(coopVoice.muted ? '🔇 麥克風已靜音' : '🎙️ 麥克風已開啟', 1400);
          }
        });
      }

      const setPtt = (active) => {
        if (!coopVoice.joined || coopVoice.listenOnly || !coopVoice.pttMode) return;
        if (coopVoice.pttActive === active) return;
        coopVoice.pttActive = active;
        applyLocalMicTrackState();
      };

      [btnPttLobby, btnPttHud].forEach((el) => {
        if (!el) return;
        el.addEventListener('pointerdown', (e) => { e.preventDefault(); setPtt(true); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((evName) => {
          el.addEventListener(evName, () => setPtt(false));
        });
      });

      // 鍵盤 V 鍵快速按住說話（僅在按住說話模式生效，且不干擾輸入框）
      window.addEventListener('keydown', (e) => {
        if ((e.key === 'v' || e.key === 'V') && !e.repeat) {
          const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
          if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
          setPtt(true);
        }
      });
      window.addEventListener('keyup', (e) => {
        if (e.key === 'v' || e.key === 'V') setPtt(false);
      });
      // 視窗失焦或切換分頁時自動放開按住說話，避免麥克風卡住
      window.addEventListener('blur', () => setPtt(false));
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) setPtt(false);
      });
      window.addEventListener('beforeunload', () => {
        if (coopVoice.joined || coopVoice.joining) stopCoopVoice(true);
      });
    }

    function bindOnlineCoopEvents() {
      const btnOpen1 = document.getElementById('btnOpenCoopLobby');
      const btnOpen2 = document.getElementById('btnOpenCoopMode');
      const btnClose = document.getElementById('btnCloseCoopLobby');
      const btnCreate = document.getElementById('btnCreateCoopRoom');
      const btnJoin = document.getElementById('btnJoinCoopRoom');
      const inpCode = document.getElementById('inpCoopRoomCode');
      const btnCopy = document.getElementById('btnCopyCoopCode');
      const selStage = document.getElementById('selCoopStage');
      const btnLeave = document.getElementById('btnLeaveCoopRoom');
      const btnReady = document.getElementById('btnToggleCoopReady');
      const btnStart = document.getElementById('btnStartCoopMatch');

      if (btnOpen1) btnOpen1.addEventListener('click', openCoopLobbyModal);
      if (btnOpen2) btnOpen2.addEventListener('click', openCoopLobbyModal);
      if (btnClose) btnClose.addEventListener('click', closeCoopLobbyModal);
      if (btnCreate) btnCreate.addEventListener('click', createCoopRoom);
      if (btnJoin) btnJoin.addEventListener('click', joinCoopRoom);
      if (inpCode) {
        inpCode.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') joinCoopRoom();
        });
      }
      if (btnCopy) {
        btnCopy.addEventListener('click', () => {
          const code = onlineCoop.roomCode;
          if (!code) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(() => showToast(`📋 已複製房號：${code}`, 1800)).catch(() => showToast(`房號：${code}`, 1800));
          } else {
            showToast(`房號：${code}`, 1800);
          }
        });
      }
      if (selStage) {
        selStage.addEventListener('change', () => {
          if (!onlineCoop.isHost || !onlineCoop.roomRef) return;
          const stNum = Number(selStage.value || 1);
          const isTeacherOrVipSel = teacherUnlocked || (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
          const hostUnl = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
          if (!PARTY_STAGE_META_MAP[stNum] && !isTeacherOrVipSel && stNum > hostUnl) {
            playSfx('wrong');
            showToast(`🔒 尚未解鎖第 ${stNum} 關，無法跳關！`, 2400);
            selStage.value = String(Math.min(hostUnl, Number((onlineCoop.roomData && onlineCoop.roomData.stage) || 1)));
            return;
          }
          onlineCoop.roomRef.update({ stage: stNum }).catch(() => {});
          playSelectSfx();
        });
      }
      if (btnLeave) btnLeave.addEventListener('click', () => leaveCoopRoom(false));
      if (btnReady) {
        btnReady.addEventListener('click', () => {
          if (!onlineCoop.memberRef || !onlineCoop.roomData) return;
          const me = (onlineCoop.roomData.members || {})[onlineCoop.myUid];
          const nextReady = !(me && me.ready);
          onlineCoop.memberRef.update({ ready: nextReady }).catch(() => {});
          playSelectSfx();
        });
      }
      if (btnStart) {
        btnStart.addEventListener('click', () => {
          if (!onlineCoop.isHost || !onlineCoop.roomRef) return;
          const stNum = Number((onlineCoop.roomData && onlineCoop.roomData.stage) || currentStage || 1);
          const mArr = Object.values((onlineCoop.roomData && onlineCoop.roomData.members) || {});
          const allOk = mArr.every((m) => m.isHost || m.ready);
          if ((stNum === 104 || stNum === 106) && !allOk && !teacherUnlocked) {
            playSfx('wrong');
            showToast('⏳ 還有同學尚未按下「我準備好了」，等全部隊伍就緒再開始比賽！', 2800);
            return;
          }
          hostStartOnlineCoopStage(stNum);
        });
      }
      const btnSaveTeamNm = document.getElementById('btnSaveRelayTeamName');
      const inpTeamNm = document.getElementById('inpRelayTeamName');
      const doSaveTeamName = () => {
        if (!onlineCoop.active || !onlineCoop.roomRef || typeof getRelayTeamMetaBySlot !== 'function') return;
        const val = inpTeamNm ? String(inpTeamNm.value || '').trim().slice(0, 8) : '';
        if (!val) {
          showToast('⚠️ 請輸入隊伍名稱（最多 8 字）！', 1800);
          return;
        }
        const info = getRelayTeamMetaBySlot(onlineCoop.mySlot);
        onlineCoop.roomRef.child(`relayTeamNames/team_${info.teamIdx}`).set(val).then(() => {
          playSfx('coin');
          showToast(`✏️ 已將我方隊伍改名為「${info.meta.icon} ${val}」！`, 2200);
        }).catch(() => {});
      };
      if (btnSaveTeamNm) btnSaveTeamNm.addEventListener('click', doSaveTeamName);
      if (inpTeamNm) {
        inpTeamNm.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') doSaveTeamName();
        });
      }
      bindCoopVoiceEvents();
      if (typeof bindLobbySocialEvents === 'function') bindLobbySocialEvents();
    }

    /* ================================================================
       SECTION 11E: 大廳即時在線人數、在線名稱 ＋ 組隊傳訊聊天室（同步紀錄至後台 Google 試算表）
       ================================================================ */
    const DEFAULT_LOBBY_BAD_WORDS = [
      '白痴', '智障', '笨蛋', '廢物', '垃圾', '神經病', '去死', '滾開', '滾蛋', '白目',
      '靠北', '靠腰', '他媽', '你媽', '幹你', '操你', '三小', '機掰', '雞掰', '北七',
      '低能', '腦殘', '豬頭', '死胖子', '醜八怪', '王八蛋', '混帳', '討厭鬼',
      'fuck', 'shit', 'bitch', 'asshole', 'stupid', 'idiot', 'wtf'
    ];

    const lobbySocial = {
      inited: false,
      presenceRef: null,
      presenceTimer: null,
      serverTimeOffset: 0,
      permissionError: false,
      onlineUsers: [],
      messages: [],
      chatMode: 'open', // 'open' | 'quickOnly' | 'closed'
      filterAction: 'block', // 'block' | 'mask'
      blockedWords: DEFAULT_LOBBY_BAD_WORDS.slice(),
      unreadCount: 0,
      lastSeenMsgKey: '',
      lastSendAt: 0,
      lastBlockedLogAt: 0,
      lastBlockedLogText: '',
      targetName: '',
      announcement: null,
      announcementCollapsed: false,
      lastAnnouncementAt: 0,
      activeRooms: {},
      roomsLoaded: false,
      forceScrollNext: false,
      hasUnreadWhileScrolled: false
    };

    function isLobbyChatTeacher() {
      if (typeof teacherUnlocked !== 'undefined' && teacherUnlocked) return true;
      if (typeof isVipDemoAccount === 'function' && typeof currentStudent !== 'undefined' && isVipDemoAccount(currentStudent)) return true;
      if (typeof currentStudent !== 'undefined' && currentStudent && String(currentStudent.account || '').trim().toLowerCase() === 'teacher') return true;
      return false;
    }

    function getMyHeroKeyForChat() {
      try {
        if (typeof HEROES !== 'undefined' && Array.isArray(HEROES)) {
          let idx = 0;
          if (typeof selectedHeroIdx === 'number' && HEROES[selectedHeroIdx]) idx = selectedHeroIdx;
          else if (typeof selectedHeroIndices !== 'undefined' && Array.isArray(selectedHeroIndices) && HEROES[selectedHeroIndices[0]]) idx = selectedHeroIndices[0];
          if (HEROES[idx] && HEROES[idx].key) return String(HEROES[idx].key);
        }
      } catch (e) {}
      return 'hero1';
    }

    function getChatDateLabel(ts) {
      if (!ts) return '';
      const d = new Date(Number(ts));
      if (isNaN(d.getTime())) return '';
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const msgStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const diffDays = Math.round((todayStart - msgStart) / 86400000);
      if (diffDays === 0) return '今天';
      if (diffDays === 1) return '昨天';
      return `${d.getMonth() + 1}/${d.getDate()}`;
    }

    function parseBlockedWordsText(rawStr) {
      const seen = new Set();
      const out = [];
      String(rawStr || '').split(/[、,，;；\r\n]+/).forEach((part) => {
        const w = part.trim();
        if (!w) return;
        const k = w.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          out.push(w);
        }
      });
      return out;
    }

    function normalizeFilterStr(str) {
      return String(str || '')
        .toLowerCase()
        .replace(/[\s.,!?;:_\-~*・。，！？、／/\\|'"()\[\]{}]/g, '');
    }

    function escapeRegexChars(str) {
      return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function checkLobbyChatFilter(rawText) {
      const words = Array.isArray(lobbySocial.blockedWords) ? lobbySocial.blockedWords : DEFAULT_LOBBY_BAD_WORDS;
      if (!words.length) return { blocked: false, masked: false, text: rawText, matched: '' };
      const normInput = normalizeFilterStr(rawText);
      let matchedWord = '';
      let outText = rawText;
      let anyMasked = false;

      for (const w of words) {
        const normW = normalizeFilterStr(w);
        if (!normW) continue;
        if (normInput.includes(normW)) {
          if (!matchedWord) matchedWord = w;
          if (lobbySocial.filterAction !== 'mask') {
            return { blocked: true, masked: false, text: rawText, matched: w };
          }
          // 遮蔽模式：允許字元間穿插空格或標點，一併替換成 ***
          const chars = Array.from(w.trim());
          if (chars.length > 0) {
            const sep = '[\\s.,!?;:_\\-~*・。，！？、／/\\\\|\'"()\\[\\]{}]*';
            const pattern = chars.map(escapeRegexChars).join(sep);
            try {
              const rx = new RegExp(pattern, 'gi');
              const replaced = outText.replace(rx, '***');
              if (replaced !== outText) {
                outText = replaced;
                anyMasked = true;
              }
            } catch (e) {}
          }
        }
      }
      return { blocked: false, masked: anyMasked, text: outText, matched: matchedWord };
    }

    function getMyPresencePayload() {
      const prof = (typeof getLocalCoopProfile === 'function') ? getLocalCoopProfile() : { name: '訪客冒險家', account: 'guest' };
      const heroObj = (typeof selectedHeroIndices !== 'undefined' && typeof HEROES !== 'undefined')
        ? (HEROES[selectedHeroIndices[0]] || HEROES[0])
        : null;
      const lv = (typeof currentStudent !== 'undefined' && currentStudent && typeof getStudentRpgLevel === 'function')
        ? getStudentRpgLevel(currentStudent)
        : 1;
      let statusTxt = '大廳選角中';
      if (onlineCoop && onlineCoop.inMatch) statusTxt = '組隊冒險中';
      else if (onlineCoop && onlineCoop.active && onlineCoop.roomCode) statusTxt = `房間 ${onlineCoop.roomCode} 等人組隊`;
      else if (typeof gameState !== 'undefined' && gameState === 'playing') statusTxt = '單人冒險中';
      return {
        uid: onlineCoop.myUid,
        account: String(prof.account || 'guest'),
        name: String(prof.name || '訪客冒險家'),
        heroName: heroObj ? (heroObj.icon + heroObj.name) : '🌻英雄',
        heroKey: getMyHeroKeyForChat(),
        level: lv,
        status: statusTxt,
        roomCode: (onlineCoop && onlineCoop.active && onlineCoop.roomCode) ? String(onlineCoop.roomCode) : '',
        lastSeen: (typeof firebase !== 'undefined' && firebase.database && firebase.database.ServerValue)
          ? firebase.database.ServerValue.TIMESTAMP
          : Date.now()
      };
    }

    function syncLobbyPresenceNow() {
      if (!onlineCoop || !onlineCoop.ready || !onlineCoop.db) return;
      try {
        if (!lobbySocial.presenceRef) {
          lobbySocial.presenceRef = onlineCoop.db.ref(`lobbyPresence/${onlineCoop.myUid}`);
          lobbySocial.presenceRef.onDisconnect().remove().catch(() => {});
        }
        lobbySocial.presenceRef.set(getMyPresencePayload()).then(() => {
          if (lobbySocial.permissionError) {
            lobbySocial.permissionError = false;
            renderLobbyOnlineBar();
          }
        }).catch((err) => {
          if (err && /permission_denied|permission/i.test(String(err.code || err.message || err))) {
            lobbySocial.permissionError = true;
            renderLobbyOnlineBar();
            renderLobbySocialModalBody();
          }
        });
      } catch (e) {}
    }

    function initLobbyPresenceAndChat() {
      if (!onlineCoop || !onlineCoop.db) return;
      // 每次重連都重新綁定 onDisconnect 並上報最新身分
      lobbySocial.presenceRef = onlineCoop.db.ref(`lobbyPresence/${onlineCoop.myUid}`);
      lobbySocial.presenceRef.onDisconnect().remove().catch(() => {});
      syncLobbyPresenceNow();

      if (lobbySocial.inited) return;
      lobbySocial.inited = true;

      // 取得 Firebase 伺服器時間差，避免學生平板／電腦本機時鐘誤差造成在線名單被誤濾
      try {
        onlineCoop.db.ref('.info/serverTimeOffset').on('value', (snap) => {
          lobbySocial.serverTimeOffset = Number(snap.val() || 0);
        });
      } catch (e) {}

      // 25 秒心跳更新 lastSeen，防止過期斷線殘留
      if (lobbySocial.presenceTimer) clearInterval(lobbySocial.presenceTimer);
      lobbySocial.presenceTimer = setInterval(() => {
        syncLobbyPresenceNow();
        renderLobbyOnlineBar();
      }, 25000);

      // 監聽全班即時在線名單
      onlineCoop.db.ref('lobbyPresence').on('value', (snap) => {
        lobbySocial.permissionError = false;
        const raw = snap.val() || {};
        const serverNow = Date.now() + Number(lobbySocial.serverTimeOffset || 0);
        const dedup = new Map();
        Object.values(raw).forEach((u) => {
          if (!u || !u.name) return;
          const isMe = u.uid === onlineCoop.myUid;
          const ts = Number(u.lastSeen || 0);
          // 過濾超過 95 秒未更新心跳的過期離線殘留（自己永遠保留，避免時鐘偏差誤濾）
          if (!isMe && ts > 0 && (serverNow - ts) > 95000) return;
          const key = (u.account && u.account !== 'guest') ? ('acc_' + String(u.account).toLowerCase()) : ('uid_' + String(u.uid || u.name));
          const prev = dedup.get(key);
          if (!prev || isMe || ts >= Number(prev.lastSeen || 0)) {
            dedup.set(key, u);
          }
        });
        lobbySocial.onlineUsers = Array.from(dedup.values()).sort((a, b) => {
          if (a.uid === onlineCoop.myUid) return -1;
          if (b.uid === onlineCoop.myUid) return 1;
          return Number(b.lastSeen || 0) - Number(a.lastSeen || 0);
        });
        renderLobbyOnlineBar();
        renderLobbyUsersOnly();
      }, (err) => {
        if (err && /permission_denied|permission/i.test(String(err.code || err.message || err))) {
          lobbySocial.permissionError = true;
          renderLobbyOnlineBar();
          renderLobbyUsersOnly();
        }
      });

      // 監聽目前活躍中的連線組隊房間（讓聊天室裡過期的「加入組隊房」按鈕自動變灰！）
      try {
        onlineCoop.db.ref('rooms').on('value', (snap) => {
          const rawRooms = snap.val() || {};
          const map = {};
          Object.keys(rawRooms).forEach((code) => {
            const rm = rawRooms[code];
            if (rm && rm.members && Object.keys(rm.members).length > 0) {
              map[String(code)] = String(rm.status || 'waiting');
            }
          });
          lobbySocial.activeRooms = map;
          lobbySocial.roomsLoaded = true;
          if (isLobbySocialModalOpen()) renderLobbyMessagesOnly(false, false);
        });
      } catch (e) {}

      // 監聽老師後台即時大廳聊天室開關、關鍵字過濾與「📌 小武老師置頂公告」
      onlineCoop.db.ref('lobbyChat/config').on('value', (snap) => {
        const cfg = snap.val() || {};
        const m = String(cfg.mode || 'open');
        lobbySocial.chatMode = (m === 'quickOnly' || m === 'closed') ? m : 'open';
        lobbySocial.filterAction = cfg.filterAction === 'mask' ? 'mask' : 'block';
        if (Array.isArray(cfg.blockedWords)) {
          lobbySocial.blockedWords = cfg.blockedWords.filter(Boolean).map(String);
        } else if (typeof cfg.blockedWordsText === 'string') {
          lobbySocial.blockedWords = parseBlockedWordsText(cfg.blockedWordsText);
        } else {
          lobbySocial.blockedWords = DEFAULT_LOBBY_BAD_WORDS.slice();
        }
        const ann = (cfg.announcement && typeof cfg.announcement === 'object' && String(cfg.announcement.text || '').trim())
          ? {
              text: String(cfg.announcement.text || '').trim(),
              author: String(cfg.announcement.author || '小武老師'),
              updatedAt: Number(cfg.announcement.updatedAt || 0)
            }
          : null;
        const isNewAnn = !!(ann && ann.updatedAt > lobbySocial.lastAnnouncementAt);
        lobbySocial.announcement = ann;
        if (isNewAnn) {
          lobbySocial.lastAnnouncementAt = ann.updatedAt;
          lobbySocial.announcementCollapsed = false;
        }
        applyLobbyChatModeUI();
        renderLobbyOnlineBar();
        renderLobbyPinnedAnnouncement(isNewAnn);
      });

      // 監聽大廳即時組隊聊天室（最新 60 則）
      onlineCoop.db.ref('lobbyChat/messages').limitToLast(60).on('value', (snap) => {
        const list = [];
        snap.forEach((child) => {
          const v = child.val();
          if (v && v.text) list.push({ key: child.key, ...v });
        });
        const prevLastKey = lobbySocial.lastSeenMsgKey;
        const prevLen = lobbySocial.messages.length;
        lobbySocial.messages = list;
        const modalOpen = isLobbySocialModalOpen();
        let hasNewIncoming = false;
        if (list.length > 0) {
          const newest = list[list.length - 1];
          if (!prevLastKey) {
            lobbySocial.lastSeenMsgKey = newest.key;
          } else if (newest.key !== prevLastKey) {
            if (newest.uid === onlineCoop.myUid) {
              lobbySocial.forceScrollNext = true;
            } else if (list.length >= prevLen) {
              hasNewIncoming = true;
            }
            if (modalOpen) {
              lobbySocial.lastSeenMsgKey = newest.key;
              lobbySocial.unreadCount = 0;
            } else if (newest.uid !== onlineCoop.myUid) {
              lobbySocial.unreadCount = Math.min(99, lobbySocial.unreadCount + 1);
            }
          }
        }
        renderLobbyOnlineBar();
        if (modalOpen) renderLobbyMessagesOnly(false, hasNewIncoming);
      });
    }

    function isLobbySocialModalOpen() {
      const m = document.getElementById('lobbySocialModal');
      return !!(m && m.style.display === 'flex');
    }

    function openLobbySocialModal(presetTarget = '') {
      const m = document.getElementById('lobbySocialModal');
      if (!m) return;
      if (!onlineCoop.ready) initFirebaseCoop();
      else initLobbyPresenceAndChat();
      syncLobbyPresenceNow();
      if (presetTarget) setLobbyChatTarget(presetTarget);
      lobbySocial.unreadCount = 0;
      if (lobbySocial.messages.length > 0) {
        lobbySocial.lastSeenMsgKey = lobbySocial.messages[lobbySocial.messages.length - 1].key;
      }
      m.style.display = 'flex';
      lobbySocial.forceScrollNext = true;
      lobbySocial.hasUnreadWhileScrolled = false;
      renderLobbyOnlineBar();
      renderLobbySocialModalBody(true);
      const inp = document.getElementById('inpLobbyChatMsg');
      if (inp) setTimeout(() => inp.focus(), 60);
      if (typeof playSelectSfx === 'function') playSelectSfx();
    }

    function closeLobbySocialModal() {
      const m = document.getElementById('lobbySocialModal');
      if (m) m.style.display = 'none';
    }

    function setLobbyChatTarget(name) {
      lobbySocial.targetName = String(name || '').trim();
      const tagEl = document.getElementById('lobbyChatTargetChip');
      if (tagEl) {
        if (lobbySocial.targetName) {
          tagEl.style.display = 'inline-flex';
          tagEl.innerHTML = `📣 呼叫 <b>@${escapeHtml(lobbySocial.targetName)}</b> <button type="button" id="btnClearChatTarget" style="border:none;background:transparent;color:#fda4af;font-weight:900;cursor:pointer;margin-left:4px;">✖</button>`;
          const clr = document.getElementById('btnClearChatTarget');
          if (clr) clr.addEventListener('click', () => setLobbyChatTarget(''));
        } else {
          tagEl.style.display = 'none';
          tagEl.innerHTML = '';
        }
      }
    }

    function formatChatClock(ts) {
      try {
        const d = ts ? new Date(ts) : new Date();
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${hh}:${mm}`;
      } catch (e) {
        return '';
      }
    }

    function renderLobbyOnlineBar() {
      const cnt = lobbySocial.onlineUsers.length;
      const cntEl = document.getElementById('lobbyOnlineCount');
      const navCntEl = document.getElementById('navOnlineCountBadge');
      const unreadEl = document.getElementById('lobbyChatUnreadBadge');
      const barUnreadEl = document.getElementById('barChatUnreadBadge');
      const namesEl = document.getElementById('lobbyOnlineNamesList');
      const previewEl = document.getElementById('lobbyLatestChatPreview');

      if (cntEl) cntEl.textContent = String(cnt);
      if (navCntEl) navCntEl.textContent = `${cnt}人在線`;
      const showUnread = lobbySocial.unreadCount > 0;
      if (unreadEl) {
        unreadEl.style.display = showUnread ? 'inline-block' : 'none';
        unreadEl.textContent = showUnread ? `💬${lobbySocial.unreadCount}` : '';
      }
      if (barUnreadEl) {
        barUnreadEl.style.display = showUnread ? 'inline-block' : 'none';
        barUnreadEl.textContent = showUnread ? `${lobbySocial.unreadCount} 則新訊息` : '';
      }
      if (namesEl) {
        if (lobbySocial.permissionError) {
          namesEl.innerHTML = '<span style="color:#fb7185;font-weight:800;">⚠️ 請於 Firebase 規則開放 lobbyPresence 與 lobbyChat 讀寫權限</span>';
        } else if (!lobbySocial.onlineUsers.length) {
          namesEl.innerHTML = '<span style="color:#94a3b8;">正在同步在線名單...</span>';
        } else {
          const maxShow = 10;
          const chips = lobbySocial.onlineUsers.slice(0, maxShow).map((u) => {
            const isMe = u.uid === onlineCoop.myUid;
            const roomTag = u.roomCode ? ` <span style="color:#fde047;">[${escapeHtml(u.roomCode)}]</span>` : '';
            return `<span class="online-name-chip ${isMe ? 'me' : ''}" data-call-name="${escapeHtml(u.name)}" title="${escapeHtml(u.status || '在線中')}（點擊傳訊找他組隊）">${escapeHtml(u.name)}${isMe ? '(我)' : ''}${roomTag}</span>`;
          }).join('');
          const more = lobbySocial.onlineUsers.length > maxShow ? `<span style="color:#94a3b8;font-size:11.5px;font-weight:800;">＋${lobbySocial.onlineUsers.length - maxShow}人</span>` : '';
          namesEl.innerHTML = chips + more;
          namesEl.querySelectorAll('.online-name-chip').forEach((chip) => {
            chip.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const nm = chip.getAttribute('data-call-name') || '';
              const isMeChip = chip.classList.contains('me');
              openLobbySocialModal(isMeChip ? '' : nm);
            });
          });
        }
      }
      if (previewEl) {
        if (lobbySocial.chatMode === 'closed') {
          previewEl.textContent = '🔒 老師目前暫時關閉大廳聊天室（仍可查看在線名單）';
        } else if (lobbySocial.messages.length > 0) {
          const last = lobbySocial.messages[lobbySocial.messages.length - 1];
          const toTag = last.target ? `@${last.target} ` : '';
          previewEl.textContent = `💬 ${last.name}：${toTag}${last.text}`;
        } else {
          previewEl.textContent = lobbySocial.chatMode === 'quickOnly'
            ? '🟡 快捷組隊模式：點此使用快捷按鈕找同學組隊！'
            : '💬 點此開啟聊天室，找在線同學一起組隊破關！';
        }
      }
      applyLobbyChatModeUI();
    }

    function renderLobbyQuickButtons() {
      const btn = document.getElementById('btnQuickChatCurrentStage');
      if (!btn) return;
      let stCode = '14-1';
      try {
        const stNum = Math.max(1, Number((typeof currentStage !== 'undefined' ? currentStage : 1) || 1));
        if (typeof STAGE_META !== 'undefined' && Array.isArray(STAGE_META) && STAGE_META[stNum - 1]) {
          stCode = STAGE_META[stNum - 1].code;
        }
      } catch (e) {}
      btn.setAttribute('data-quick-chat', `🙋 有人要一起組隊打 ${stCode} 嗎？`);
      btn.textContent = `🙋 找人打 ${stCode}`;
    }

    function renderLobbyPinnedAnnouncement(flash = false) {
      const pinBox = document.getElementById('lobbyChatPinnedBox');
      const editHeaderBtn = document.getElementById('btnLobbyChatPinEdit');
      const canEdit = isLobbyChatTeacher();
      if (editHeaderBtn) {
        editHeaderBtn.style.display = canEdit ? 'inline-flex' : 'none';
      }
      if (!pinBox) return;
      const ann = lobbySocial.announcement;
      if (!ann || !ann.text) {
        pinBox.style.display = 'none';
        pinBox.innerHTML = '';
        return;
      }
      pinBox.style.display = 'block';
      const timeTxt = ann.updatedAt ? formatChatClock(ann.updatedAt) : '';
      const collapsed = !!lobbySocial.announcementCollapsed;
      const editBtnsHtml = canEdit
        ? `<button type="button" class="chat-pin-mini-btn" id="btnPinEditInner">✏️ 編輯</button>
           <button type="button" class="chat-pin-mini-btn" id="btnPinClearInner" style="color:#fda4af;border-color:rgba(251,113,133,0.5);">🗑️ 撤下</button>`
        : '';
      pinBox.innerHTML = `
        <div class="chat-pinned-head">
          <span style="font-weight:900;color:#fde047;">📌 小武老師置頂公告 ${timeTxt ? `<span style="font-size:11px;color:#fcd34d;font-weight:700;">(${escapeHtml(timeTxt)})</span>` : ''}</span>
          <span class="chat-pinned-actions">
            ${editBtnsHtml}
            <button type="button" class="chat-pin-mini-btn" id="btnPinToggleCollapse">${collapsed ? '🔽 展開' : '🔼 收合'}</button>
          </span>
        </div>
        ${collapsed ? '' : `<div style="margin-top:4px;color:#fefce8;font-weight:800;word-break:break-word;">${escapeHtml(ann.text)}</div>`}
      `;
      if (flash) {
        pinBox.classList.add('flash-pin');
        setTimeout(() => pinBox.classList.remove('flash-pin'), 1400);
      }
      const btnCol = document.getElementById('btnPinToggleCollapse');
      if (btnCol) {
        btnCol.addEventListener('click', () => {
          lobbySocial.announcementCollapsed = !lobbySocial.announcementCollapsed;
          renderLobbyPinnedAnnouncement(false);
        });
      }
      const btnEd = document.getElementById('btnPinEditInner');
      if (btnEd) btnEd.addEventListener('click', () => openLobbyAnnouncementEditor());
      const btnClr = document.getElementById('btnPinClearInner');
      if (btnClr) btnClr.addEventListener('click', () => clearLobbyAnnouncement());
    }

    async function openLobbyAnnouncementEditor() {
      if (!isLobbyChatTeacher()) {
        if (typeof showToast === 'function') showToast('🔒 只有小武老師可以發布或修改置頂公告喔！', 2200);
        return;
      }
      const curTxt = (lobbySocial.announcement && lobbySocial.announcement.text) ? lobbySocial.announcement.text : '';
      const nextTxt = window.prompt('📌 請輸入「小武老師置頂公告」內容（清空並確定可撤下公告，最多 120 字）：', curTxt);
      if (nextTxt === null) return;
      const trimmed = String(nextTxt).trim().slice(0, 120);
      if (!trimmed) {
        await clearLobbyAnnouncement();
        return;
      }
      if (!onlineCoop || !onlineCoop.db) {
        if (typeof showToast === 'function') showToast('❌ 尚未連線至 Firebase，無法發布公告！', 2200);
        return;
      }
      try {
        await onlineCoop.db.ref('lobbyChat/config/announcement').set({
          text: trimmed,
          author: '小武老師',
          updatedAt: Date.now()
        });
        if (typeof playSfx === 'function') playSfx('powerup');
        if (typeof showToast === 'function') showToast('📌 已成功發布「小武老師置頂公告」並同步至全班！', 2600);
      } catch (e) {
        if (typeof showToast === 'function') showToast('❌ 公告發布失敗，請檢查 Firebase 權限', 2400);
      }
    }

    async function clearLobbyAnnouncement() {
      if (!isLobbyChatTeacher()) return;
      if (!onlineCoop || !onlineCoop.db) return;
      try {
        await onlineCoop.db.ref('lobbyChat/config/announcement').remove();
        if (typeof showToast === 'function') showToast('🗑️ 已撤下置頂公告', 1800);
      } catch (e) {}
    }

    async function deleteLobbyChatMessage(msgKey) {
      if (!isLobbyChatTeacher() || !msgKey || !onlineCoop || !onlineCoop.db) return;
      if (!window.confirm('確定要刪除這則聊天訊息嗎？')) return;
      try {
        await onlineCoop.db.ref('lobbyChat/messages/' + msgKey).remove();
        if (typeof showToast === 'function') showToast('🗑️ 已刪除該則訊息', 1600);
      } catch (e) {
        if (typeof showToast === 'function') showToast('❌ 刪除失敗，請檢查連線', 2000);
      }
    }

    async function toggleLobbyChatReaction(msgKey, emojiKey) {
      if (!msgKey || !emojiKey || !onlineCoop || !onlineCoop.db) return;
      const myKey = sanitizeFirebaseKey(onlineCoop.myUid || 'guest');
      const msg = (lobbySocial.messages || []).find((x) => x.key === msgKey);
      const already = !!(msg && msg.reactions && msg.reactions[emojiKey] && msg.reactions[emojiKey][myKey]);
      const ref = onlineCoop.db.ref(`lobbyChat/messages/${msgKey}/reactions/${emojiKey}/${myKey}`);
      try {
        if (already) await ref.remove();
        else await ref.set(true);
        if (typeof playSfx === 'function') playSfx('coin');
      } catch (e) {}
    }

    function updateScrollBottomBtnVisibility() {
      const btn = document.getElementById('btnChatScrollBottom');
      const msgListEl = document.getElementById('socialChatMessages');
      if (!btn || !msgListEl) return;
      const dist = msgListEl.scrollHeight - msgListEl.scrollTop - msgListEl.clientHeight;
      if (dist <= 65) {
        lobbySocial.hasUnreadWhileScrolled = false;
        btn.style.display = 'none';
      } else if (lobbySocial.hasUnreadWhileScrolled) {
        btn.style.display = 'inline-flex';
      }
    }

    function renderLobbyUsersOnly() {
      if (!isLobbySocialModalOpen()) return;
      const userListEl = document.getElementById('socialOnlineUsersList');
      const countEl = document.getElementById('socialModalOnlineCount');
      if (countEl) countEl.textContent = String(lobbySocial.onlineUsers.length || 1);

      if (userListEl) {
        if (lobbySocial.permissionError) {
          userListEl.innerHTML = '<div style="color:#fb7185;font-size:12.5px;padding:12px 10px;line-height:1.55;">⚠️ <b>Firebase 資料庫權限尚未開放</b><br/>請到 Firebase Console → Realtime Database → 規則，加入 <code>lobbyPresence</code> 與 <code>lobbyChat</code> 的讀寫權限即可啟用！</div>';
        } else if (!lobbySocial.onlineUsers.length) {
          userListEl.innerHTML = '<div style="color:#94a3b8;font-size:13px;padding:12px 6px;">⏳ 正在載入在線名單...</div>';
        } else {
          userListEl.innerHTML = lobbySocial.onlineUsers.map((u) => {
            const isMe = u.uid === onlineCoop.myUid;
            const joinBtn = (!isMe && u.roomCode)
              ? `<button type="button" class="social-mini-btn join" data-join-room="${escapeHtml(u.roomCode)}">🚪 加入 ${escapeHtml(u.roomCode)}</button>`
              : '';
            const actionBtn = isMe
              ? '<span style="font-size:11.5px;color:#86efac;font-weight:900;">● 我</span>'
              : `<button type="button" class="social-mini-btn" data-invite-name="${escapeHtml(u.name)}">📨 邀組隊</button>`;
            return `<div class="social-user-row ${isMe ? 'me' : ''}">
              <div class="social-user-info">
                <div class="social-user-name">🟢 ${escapeHtml(u.name)} <span style="color:#fde047;font-size:11.5px;">Lv.${Number(u.level || 1)}</span></div>
                <div class="social-user-sub">${escapeHtml(u.heroName || '🌻')}・${escapeHtml(u.status || '在線中')}</div>
              </div>
              <div class="social-user-actions">${joinBtn}${actionBtn}</div>
            </div>`;
          }).join('');
          userListEl.querySelectorAll('[data-invite-name]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const nm = btn.getAttribute('data-invite-name') || '';
              setLobbyChatTarget(nm);
              const inp = document.getElementById('inpLobbyChatMsg');
              if (inp && !inp.value.trim()) {
                const rc = (onlineCoop && onlineCoop.active && onlineCoop.roomCode) ? `（房號 ${onlineCoop.roomCode}）` : '';
                inp.value = `要一起組隊打關卡嗎？${rc}`;
              }
              if (inp) inp.focus();
            });
          });
          userListEl.querySelectorAll('[data-join-room]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const code = btn.getAttribute('data-join-room') || '';
              quickJoinRoomFromChat(code);
            });
          });
        }
      }
    }

    function renderLobbyMessagesOnly(forceBottom = false, hasNewIncoming = false) {
      if (!isLobbySocialModalOpen()) return;
      const msgListEl = document.getElementById('socialChatMessages');
      if (!msgListEl) return;

      // 🔒 智慧捲動鎖定：記錄重繪前的捲動位置，避免翻看舊訊息時被強制拉回最新！
      const prevScrollTop = msgListEl.scrollTop;
      const distFromBottom = msgListEl.scrollHeight - msgListEl.scrollTop - msgListEl.clientHeight;
      const wasNearBottom = (msgListEl.scrollHeight <= msgListEl.clientHeight + 20) || (distFromBottom <= 65);
      const canDelete = isLobbyChatTeacher();
      const myReactKey = sanitizeFirebaseKey(onlineCoop.myUid || 'guest');

      // 建立目前在線玩家名字→英雄頭像對照表（供舊訊息沒有 heroKey 時補圖）
      const nameHeroMap = {};
      (lobbySocial.onlineUsers || []).forEach((u) => {
        if (u && u.name && u.heroKey) nameHeroMap[u.name] = u.heroKey;
      });

      if (!lobbySocial.messages.length) {
        msgListEl.innerHTML = '<div style="color:#94a3b8;font-size:13px;text-align:center;padding:30px 10px;">🌟 還沒有訊息，快發一則組隊邀請號召向日葵英雄吧！</div>';
      } else {
        let lastDateLbl = '';
        const parts = [];
        const reactChoices = [
          { k: 'like', ico: '👍' },
          { k: 'fire', ico: '🔥' },
          { k: 'sun',  ico: '🌻' }
        ];

        lobbySocial.messages.forEach((m) => {
          const dLbl = getChatDateLabel(m.ts);
          if (dLbl && dLbl !== lastDateLbl) {
            lastDateLbl = dLbl;
            parts.push(`<div class="chat-date-divider"><span>${escapeHtml(dLbl)}</span></div>`);
          }

          const isMe = m.uid === onlineCoop.myUid;
          const isTeacherMsg = !!(
            m.isTeacher ||
            String(m.account || '').toLowerCase() === 'teacher' ||
            String(m.name || '').includes('東勢小武') ||
            String(m.name || '').includes('顏老師')
          );
          const heroKey = m.heroKey || nameHeroMap[m.name] || '';
          const avatarHtml = heroKey
            ? `<img class="chat-msg-avatar" src="img/${escapeHtml(heroKey)}.png" alt="" onerror="this.style.display='none'" />`
            : '';
          const senderTitle = isTeacherMsg
            ? `<span class="chat-teacher-badge">👑 小武老師</span> <span class="chat-msg-sender">${escapeHtml(m.name)}</span>`
            : `<span class="chat-msg-sender">${isMe ? '我（' + escapeHtml(m.name) + '）' : escapeHtml(m.name)}</span>`;
          const delBtnHtml = canDelete
            ? `<button type="button" class="chat-msg-del-btn" data-chat-del="${escapeHtml(m.key)}" title="刪除這則訊息">🗑️</button>`
            : '';
          const targetHtml = m.target ? `<span class="chat-mention">@${escapeHtml(m.target)}</span> ` : '';

          // 🚪 過期組隊房自動變灰（比對目前 Firebase 活躍房間列表）
          let roomBtn = '';
          if (m.roomCode) {
            const rCode = String(m.roomCode);
            const rStatus = lobbySocial.activeRooms[rCode];
            if (lobbySocial.roomsLoaded && !rStatus) {
              roomBtn = `<button type="button" class="chat-room-join-btn expired" disabled>🚪 房號 ${escapeHtml(rCode)} 已結束</button>`;
            } else if (rStatus === 'playing') {
              roomBtn = `<button type="button" class="chat-room-join-btn expired" disabled>🎮 房號 ${escapeHtml(rCode)} 遊戲中</button>`;
            } else {
              roomBtn = `<button type="button" class="chat-room-join-btn" data-chat-join="${escapeHtml(rCode)}">🚪 加入組隊房 ${escapeHtml(rCode)}</button>`;
            }
          }

          // 👍 🔥 🌻 小表情反應列
          const rMap = (m.reactions && typeof m.reactions === 'object') ? m.reactions : {};
          const reactHtml = `<div class="chat-react-row">` + reactChoices.map((rc) => {
            const bucket = (rMap[rc.k] && typeof rMap[rc.k] === 'object') ? rMap[rc.k] : {};
            const cnt = Object.keys(bucket).length;
            const reacted = !!bucket[myReactKey];
            return `<button type="button" class="chat-react-btn ${reacted ? 'reacted' : ''}" data-react-msg="${escapeHtml(m.key)}" data-react-key="${rc.k}">${rc.ico}${cnt > 0 ? ` <span>${cnt}</span>` : ''}</button>`;
          }).join('') + `</div>`;

          parts.push(`<div class="chat-msg-item ${isMe ? 'me' : ''} ${isTeacherMsg ? 'teacher' : ''}">
            <div class="chat-msg-head">
              <span class="chat-msg-sender-wrap">${avatarHtml}${senderTitle}</span>
              <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                <span class="chat-msg-time">${escapeHtml(formatChatClock(m.ts))}</span>
                ${delBtnHtml}
              </span>
            </div>
            <div class="chat-msg-body">${targetHtml}${escapeHtml(m.text)}</div>
            ${roomBtn}
            ${reactHtml}
          </div>`);
        });

        msgListEl.innerHTML = parts.join('');
        msgListEl.querySelectorAll('[data-chat-join]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const code = btn.getAttribute('data-chat-join') || '';
            quickJoinRoomFromChat(code);
          });
        });
        msgListEl.querySelectorAll('[data-chat-del]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const k = btn.getAttribute('data-chat-del') || '';
            deleteLobbyChatMessage(k);
          });
        });
        msgListEl.querySelectorAll('[data-react-msg]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mk = btn.getAttribute('data-react-msg') || '';
            const rk = btn.getAttribute('data-react-key') || '';
            toggleLobbyChatReaction(mk, rk);
          });
        });

        if (forceBottom || lobbySocial.forceScrollNext || wasNearBottom) {
          msgListEl.scrollTop = msgListEl.scrollHeight;
          lobbySocial.forceScrollNext = false;
          lobbySocial.hasUnreadWhileScrolled = false;
        } else {
          msgListEl.scrollTop = prevScrollTop;
          if (hasNewIncoming) lobbySocial.hasUnreadWhileScrolled = true;
        }
        updateScrollBottomBtnVisibility();
      }
    }

    function renderLobbySocialModalBody(forceBottom = false) {
      if (!isLobbySocialModalOpen()) return;
      renderLobbyUsersOnly();
      renderLobbyPinnedAnnouncement(false);
      renderLobbyQuickButtons();
      renderLobbyMessagesOnly(forceBottom, false);
    }
    function quickJoinRoomFromChat(code) {
      const clean = String(code || '').replace(/\D/g, '').slice(0, 4);
      if (clean.length !== 4) return;
      closeLobbySocialModal();
      if (typeof openCoopLobbyModal === 'function') openCoopLobbyModal();
      const inp = document.getElementById('inpCoopRoomCode');
      if (inp) inp.value = clean;
      if (typeof joinOnlineCoopRoom === 'function') {
        joinOnlineCoopRoom(clean);
      }
    }

    async function sendLobbyChatMessage(customText = null) {
      const isQuickBtn = customText !== null;
      if (lobbySocial.chatMode === 'closed') {
        if (typeof showToast === 'function') showToast('🔒 老師目前已暫時關閉大廳聊天室！', 2000);
        return;
      }
      if (lobbySocial.chatMode === 'quickOnly' && !isQuickBtn) {
        if (typeof showToast === 'function') showToast('🟡 目前為「僅限快捷組隊按鈕」模式，請點擊上方快捷按鈕呼叫隊友！', 2400);
        return;
      }
      const inp = document.getElementById('inpLobbyChatMsg');
      const rawText = (isQuickBtn ? String(customText) : String((inp && inp.value) || '')).trim();
      if (!rawText) return;
      const now = Date.now();
      if (now - lobbySocial.lastSendAt < 1800) {
        if (typeof showToast === 'function') showToast('⏳ 傳訊太快囉，請等 2 秒再發送！', 1400);
        return;
      }
      if (!onlineCoop || !onlineCoop.ready || !onlineCoop.db) {
        if (typeof showToast === 'function') showToast('🔴 尚未連線至伺服器，請稍候再試！', 2000);
        return;
      }
      const origText = rawText.slice(0, 80);
      let cleanText = origText;
      if (!isQuickBtn) {
        const fRes = checkLobbyChatFilter(cleanText);
        if (fRes.blocked) {
          silentlyLogBlockedLobbyChat(origText, fRes.matched || '', '🚫 已攔截禁發');
          if (typeof playSfx === 'function') playSfx('wrong');
          if (typeof showToast === 'function') {
            showToast('⚠️ 請使用友善有禮貌的向日葵語言喔！（偵測到不當字詞，請修改後再傳送）', 2800);
          }
          return;
        }
        if (fRes.masked) {
          silentlyLogBlockedLobbyChat(origText, fRes.matched || '', '✨ 已自動遮蔽為 ***');
          cleanText = fRes.text;
          if (typeof showToast === 'function') {
            showToast('✨ 系統已自動將不當字詞遮蔽為 ***', 2000);
          }
        }
      }
      lobbySocial.lastSendAt = now;
      const prof = (typeof getLocalCoopProfile === 'function') ? getLocalCoopProfile() : { name: '訪客冒險家', account: 'guest' };
      const roomCode = (onlineCoop.active && onlineCoop.roomCode) ? String(onlineCoop.roomCode) : '';
      const target = lobbySocial.targetName || '';
      const sentAtStr = new Date().toLocaleString('zh-TW', { hour12: false });

      lobbySocial.forceScrollNext = true;
      const msgPayload = {
        uid: onlineCoop.myUid,
        account: String(prof.account || 'guest'),
        name: String(prof.name || '訪客冒險家'),
        heroKey: getMyHeroKeyForChat(),
        isTeacher: isLobbyChatTeacher(),
        target: target,
        text: cleanText,
        roomCode: roomCode,
        ts: (typeof firebase !== 'undefined' && firebase.database && firebase.database.ServerValue)
          ? firebase.database.ServerValue.TIMESTAMP
          : now
      };

      try {
        await onlineCoop.db.ref('lobbyChat/messages').push(msgPayload);
        if (inp && customText === null) inp.value = '';
        setLobbyChatTarget('');
        if (typeof playSfx === 'function') playSfx('coin');
      } catch (e) {
        if (typeof showToast === 'function') showToast('❌ 訊息傳送失敗，請檢查網路連線', 2000);
        return;
      }

      // 同步紀錄至老師後台 Google 試算表（非同步背景靜默寫入，不卡聊天體驗）
      if (typeof cloudStudentApi === 'function') {
        cloudStudentApi({
          action: 'logLobbyChat',
          account: msgPayload.account,
          name: msgPayload.name,
          target: target || '全體大廳',
          text: cleanText,
          roomCode: roomCode,
          sentAt: sentAtStr
        }, 7000).catch(() => {});
      }
    }

    function bindLobbySocialEvents() {
      const btnNav = document.getElementById('btnOpenLobbySocial');
      const onlineBar = document.getElementById('lobbyOnlineBar');
      const btnClose = document.getElementById('btnCloseLobbySocial');
      const btnSend = document.getElementById('btnSendLobbyChat');
      const inp = document.getElementById('inpLobbyChatMsg');

      if (btnNav) btnNav.addEventListener('click', () => openLobbySocialModal());
      if (onlineBar) onlineBar.addEventListener('click', () => openLobbySocialModal());
      if (btnClose) btnClose.addEventListener('click', closeLobbySocialModal);
      if (btnSend) btnSend.addEventListener('click', () => sendLobbyChatMessage(null));
      if (inp) {
        inp.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            sendLobbyChatMessage(null);
          }
        });
      }
      document.querySelectorAll('[data-quick-chat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          let txt = btn.getAttribute('data-quick-chat') || '';
          if (txt.includes('開好房') && onlineCoop && onlineCoop.active && onlineCoop.roomCode) {
            txt = `我開好房了（房號 ${onlineCoop.roomCode}），快來一起組隊！`;
          }
          sendLobbyChatMessage(txt);
        });
      });
      const btnPinEdit = document.getElementById('btnLobbyChatPinEdit');
      if (btnPinEdit) btnPinEdit.addEventListener('click', () => openLobbyAnnouncementEditor());
      const btnScrollBot = document.getElementById('btnChatScrollBottom');
      const msgListScrollEl = document.getElementById('socialChatMessages');
      if (btnScrollBot && msgListScrollEl) {
        btnScrollBot.addEventListener('click', () => {
          msgListScrollEl.scrollTo({ top: msgListScrollEl.scrollHeight, behavior: 'smooth' });
          lobbySocial.hasUnreadWhileScrolled = false;
          btnScrollBot.style.display = 'none';
        });
      }
      if (msgListScrollEl) {
        msgListScrollEl.addEventListener('scroll', () => updateScrollBottomBtnVisibility(), { passive: true });
      }
      const modal = document.getElementById('lobbySocialModal');
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeLobbySocialModal();
        });
      }
      // 進大廳即自動初始化 Firebase 並連線在線名單
      setTimeout(() => {
        if (!onlineCoop.ready) initFirebaseCoop();
        else initLobbyPresenceAndChat();
      }, 600);
    }


    function applyLobbyChatModeUI() {
      const mode = lobbySocial.chatMode || 'open';
      const banner = document.getElementById('lobbyChatModeBanner');
      const inp = document.getElementById('inpLobbyChatMsg');
      const btnSend = document.getElementById('btnSendLobbyChat');
      const quickBtns = document.querySelectorAll('[data-quick-chat]');
      const ctaEl = document.querySelector('#lobbyOnlineBar .lobby-chat-open-cta');

      if (ctaEl) {
        ctaEl.textContent = mode === 'closed' ? '👀 查看在線' : (mode === 'quickOnly' ? '🟡 快捷組隊' : '📨 傳訊組隊');
      }
      if (banner) {
        if (mode === 'closed') {
          banner.style.display = 'block';
          banner.style.background = 'rgba(225, 29, 72, 0.22)';
          banner.style.borderColor = 'rgba(251, 113, 133, 0.55)';
          banner.style.color = '#fecdd3';
          banner.textContent = '🔒 老師目前已暫時關閉大廳聊天室（暫停發送訊息，仍可查看在線夥伴）';
        } else if (mode === 'quickOnly') {
          banner.style.display = 'block';
          banner.style.background = 'rgba(245, 158, 11, 0.20)';
          banner.style.borderColor = 'rgba(250, 204, 21, 0.50)';
          banner.style.color = '#fef08a';
          banner.textContent = '🟡 老師已開啟「僅限快捷組隊按鈕」模式，請點下方按鈕呼叫同學組隊！';
        } else {
          banner.style.display = 'none';
        }
      }
      const blockTyping = (mode === 'quickOnly' || mode === 'closed');
      if (inp) {
        inp.disabled = blockTyping;
        inp.placeholder = mode === 'closed'
          ? '🔒 老師目前暫時關閉聊天室...'
          : (mode === 'quickOnly' ? '🟡 目前僅限使用上方快捷組隊按鈕...' : '輸入組隊訊息（例如：誰要打13-1？房號1234）...');
        inp.style.opacity = blockTyping ? '0.55' : '1';
      }
      if (btnSend) {
        btnSend.disabled = blockTyping;
        btnSend.style.opacity = blockTyping ? '0.45' : '1';
      }
      quickBtns.forEach((b) => {
        b.disabled = (mode === 'closed');
        b.style.opacity = (mode === 'closed') ? '0.45' : '1';
      });
      // 同步老師後台分頁按鈕與過濾清單狀態
      document.querySelectorAll('#grpLobbyChatMode .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === mode);
      });
      const fAct = lobbySocial.filterAction === 'mask' ? 'mask' : 'block';
      document.querySelectorAll('#grpLobbyFilterAction .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === fAct);
      });
      const bwInp = document.getElementById('inpLobbyBadWords');
      if (bwInp && document.activeElement !== bwInp) {
        const list = Array.isArray(lobbySocial.blockedWords) ? lobbySocial.blockedWords : DEFAULT_LOBBY_BAD_WORDS;
        bwInp.value = list.join('、');
      }
    }

    async function setLobbyChatModeCloud(mode) {
      const valid = (mode === 'quickOnly' || mode === 'closed') ? mode : 'open';
      lobbySocial.chatMode = valid;
      applyLobbyChatModeUI();
      renderLobbyOnlineBar();
      const stEl = document.getElementById('teacherChatCtrlStatus');
      if (!onlineCoop || !onlineCoop.ready || !onlineCoop.db) {
        if (typeof initFirebaseCoop === 'function') initFirebaseCoop();
      }
      if (!onlineCoop || !onlineCoop.db) {
        if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '⚠️ Firebase 尚未連線，僅套用於本機'; }
        return false;
      }
      try {
        await onlineCoop.db.ref('lobbyChat/config').update({
          mode: valid,
          updatedAt: Date.now()
        });
        const labelMap = {
          open: '🟢 已開放全班自由聊天',
          quickOnly: '🟡 已切換為「僅限快捷組隊按鈕」（禁止自由打字）',
          closed: '🔴 已暫時關閉大廳聊天室'
        };
        if (stEl) { stEl.style.color = '#4ade80'; stEl.textContent = `✅ ${labelMap[valid]}（已即時同步全班平板）`; }
        if (typeof playSfx === 'function') playSfx('powerup');
        if (typeof showToast === 'function') showToast(`💬 ${labelMap[valid]}！`, 2400);
        return true;
      } catch (e) {
        if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ 雲端同步失敗，請確認 Firebase 連線狀態'; }
        return false;
      }
    }

    async function clearLobbyChatMessagesCloud() {
      const stEl = document.getElementById('teacherChatCtrlStatus');
      if (!onlineCoop || !onlineCoop.ready || !onlineCoop.db) {
        if (typeof initFirebaseCoop === 'function') initFirebaseCoop();
      }
      if (!onlineCoop || !onlineCoop.db) {
        if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ Firebase 尚未連線，無法清空雲端訊息'; }
        return false;
      }
      try {
        await onlineCoop.db.ref('lobbyChat/messages').remove();
        lobbySocial.messages = [];
        lobbySocial.unreadCount = 0;
        lobbySocial.lastSeenMsgKey = '';
        renderLobbyOnlineBar();
        renderLobbySocialModalBody();
        if (stEl) { stEl.style.color = '#4ade80'; stEl.textContent = '✅ 已一鍵清空全班大廳聊天訊息！（Google 試算表歷史紀錄已保留）'; }
        if (typeof playSfx === 'function') playSfx('coin');
        if (typeof showToast === 'function') showToast('🗑️ 已清空大廳所有聊天訊息！', 2400);
        return true;
      } catch (e) {
        if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ 清空失敗，請確認 Firebase 權限或網路連線'; }
        return false;
      }
    }


    async function saveLobbyChatFilterCloud(rawWordsText, filterAction = null) {
      const words = parseBlockedWordsText(rawWordsText);
      const act = (filterAction === 'mask' || filterAction === 'block') ? filterAction : (lobbySocial.filterAction || 'block');
      lobbySocial.blockedWords = words;
      lobbySocial.filterAction = act;
      applyLobbyChatModeUI();
      const stEl = document.getElementById('teacherChatCtrlStatus');
      if (!onlineCoop || !onlineCoop.ready || !onlineCoop.db) {
        if (typeof initFirebaseCoop === 'function') initFirebaseCoop();
      }
      if (!onlineCoop || !onlineCoop.db) {
        if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '⚠️ Firebase 尚未連線，過濾清單僅套用於本機'; }
        return false;
      }
      try {
        await onlineCoop.db.ref('lobbyChat/config').update({
          filterAction: act,
          blockedWords: words,
          blockedWordsText: words.join('、'),
          updatedAt: Date.now()
        });
        const actLabel = act === 'mask' ? '自動遮蔽為 ***' : '直接攔截禁發';
        if (stEl) {
          stEl.style.color = '#4ade80';
          stEl.textContent = `✅ 已同步關鍵字過濾清單（共 ${words.length} 詞｜${actLabel}）至全班平板！`;
        }
        if (typeof playSfx === 'function') playSfx('powerup');
        if (typeof showToast === 'function') showToast(`🛡️ 已更新過濾清單（共 ${words.length} 詞・${actLabel}）！`, 2400);
        return true;
      } catch (e) {
        if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ 過濾清單同步失敗，請檢查 Firebase 連線'; }
        return false;
      }
    }


    // 🤫 靜默將被攔截／遮蔽的不當發言原文背景回報至老師 Google 試算表（前端不顯示任何提示，方便事後輔導）
    function silentlyLogBlockedLobbyChat(origText, matchedWord, actionLabel) {
      try {
        if (typeof cloudStudentApi !== 'function') return;
        const now = Date.now();
        // 3 秒內重複按送出相同內容不重複洗版試算表
        if (origText === lobbySocial.lastBlockedLogText && (now - lobbySocial.lastBlockedLogAt) < 3000) {
          return;
        }
        lobbySocial.lastBlockedLogAt = now;
        lobbySocial.lastBlockedLogText = origText;

        const prof = (typeof getLocalCoopProfile === 'function') ? getLocalCoopProfile() : { name: '訪客冒險家', account: 'guest' };
        const roomCode = (onlineCoop && onlineCoop.active && onlineCoop.roomCode) ? String(onlineCoop.roomCode) : '';
        const target = lobbySocial.targetName || '全體大廳';
        const sentAtStr = new Date().toLocaleString('zh-TW', { hour12: false });

        cloudStudentApi({
          action: 'logLobbyChatBlocked',
          account: String(prof.account || 'guest'),
          name: String(prof.name || '訪客冒險家'),
          target: target,
          text: String(origText || '').slice(0, 120),
          matchedWord: String(matchedWord || ''),
          actionLabel: String(actionLabel || '🚫 已攔截禁發'),
          roomCode: roomCode,
          sentAt: sentAtStr
        }, 7000).catch(() => {});
      } catch (e) {}
    }
