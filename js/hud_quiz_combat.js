/* js/hud_quiz_combat.js — HUD、問答系統、玩家動作、13把武器發射、大招與傷害判定 */
'use strict';

    /* ================================================================
       SECTION 7: 特效、飄字、HUD 更新與問答系統
       ================================================================ */
    let hudLastTimeSec = -1;
    let hudLastProg = -1;

    function addFloatText(x, y, text, color = '#fde047') {
      const maxFt = (typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode()) ? 8 : 36;
      while (floatTexts.length >= maxFt) floatTexts.shift();
      floatTexts.push({ x, y, text, color, vy: -52, life: maxFt <= 8 ? 0.9 : 1.25, maxLife: maxFt <= 8 ? 0.9 : 1.25 });
    }

    function spawnParticles(x, y, color, count = 12, burst = false) {
      const massPerf = (typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode());
      const MAX_PARTICLES = massPerf ? (IS_MOBILE_BROWSER ? 40 : 75) : (IS_MOBILE_BROWSER ? 130 : 220);
      const spawnCnt = Math.min(count, massPerf ? 6 : 28);
      if (particles.length >= MAX_PARTICLES) {
        particles.splice(0, Math.min(particles.length, spawnCnt));
      }
      for (let i = 0; i < spawnCnt; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = burst ? (120 + Math.random() * 260) : (60 + Math.random() * 140);
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (burst ? 120 : 60),
          size: 4 + Math.random() * 6,
          color,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9
        });
      }
    }

    // 輕量更新：每幀僅在倒數秒數或進度百分比變動時更新 DOM，避免效能浪費並確保計時器即時跳動
    const _hudDom = {};
    function getCachedEl(id) {
      return _hudDom[id] || (_hudDom[id] = document.getElementById(id));
    }

    function updateDynamicHud() {
      if (!players.length) return;
      const secInt = Math.max(0, Math.ceil(timeLeft));
      if (secInt !== hudLastTimeSec) {
        hudLastTimeSec = secInt;
        const tEl = getCachedEl('hudTime');
        const twEl = getCachedEl('hudTimeWrap');
        if (tEl) tEl.textContent = secInt;
        if (twEl) twEl.classList.toggle('time-low', secInt <= 60);
      }
      let leadX = players[0].x;
      for (let i = 1; i < players.length; i++) {
        if (players[i].x > leadX) leadX = players[i].x;
      }
      const prog = Math.max(0, Math.min(100, Math.round((leadX / FLAG_X) * 100)));
      if (prog !== hudLastProg) {
        hudLastProg = prog;
        const pfEl = getCachedEl('hudProgFill');
        if (pfEl) pfEl.style.width = prog + '%';
      }
    }

    // 大魔王血條 HUD 更新（DOM 快取優化）
    function updateBossHud() {
      const wrap = getCachedEl('bossHpWrap');
      if (!wrap) return;
      if (!bossRef || bossRef.dead || bossRef.dying || (bossRef.isContraDrillPursuer && typeof contraState !== 'undefined' && contraState.stage12 && contraState.stage12.drillBoss && !contraState.stage12.drillBoss.engaged) || (bossRef.isSpaceBoss131 && typeof contraState !== 'undefined' && contraState.stage13 && !contraState.stage13.bossEngaged)) {
        wrap.style.display = 'none';
        wrap.classList.remove('boss-berserk');
        return;
      }
      wrap.style.display = 'block';
      const bStats = ensureEnemyRpgStats(bossRef);
      const rpgHp = Math.max(0, Math.round(bossRef.rpgHp ?? (bossRef.hp * 10)));
      const rpgMax = Math.max(1, Math.round(bStats.rpgMaxHp || (bossRef.maxHp * 10)));
      const pct = Math.max(0, Math.min(100, (rpgHp / rpgMax) * 100));
      const ultTag = currentStage >= 2 ? `｜絕招${bossUltsRemaining}` : '';
      const titleEl = getCachedEl('bossHpTitle');
      const fillEl = getCachedEl('bossHpFill');
      wrap.classList.toggle('boss-berserk', !!bossPhase2);
      if (titleEl) {
        titleEl.textContent = bossPhase2
          ? `🔥 狂暴中・${bossRef.def.name}（HP ${rpgHp}/${rpgMax}｜⚔️${bStats.atk} 🛡️${bStats.def}${ultTag}）`
          : `👹 ${bossRef.def.name}（HP ${rpgHp}/${rpgMax}｜⚔️${bStats.atk} 🛡️${bStats.def}${ultTag}）`;
      }
      if (fillEl) {
        fillEl.style.width = pct + '%';
        fillEl.style.background = bossPhase2
          ? 'linear-gradient(90deg, #dc2626, #facc15)'
          : 'linear-gradient(90deg, #ef4444, #f97316)';
      }
    }

    function syncFireAmmoBadge(p) {
      if (!p || p.powerState !== 2) return;
      const hudMainP = getLocalPlayer() || players[0];
      const suffix = (p === hudMainP) ? '' : ((gameMode === 2 && p === players[1]) ? '2' : null);
      if (suffix === null) return;
      const pBadge = getCachedEl('hudPowerBadge' + suffix);
      if (!pBadge || p.inBubble) return;
      const remain = Math.max(0, MAX_FIRE_SHOTS - countActiveFireShots(p));
      const wantTxt = `🔥 火焰 ${remain}/${MAX_FIRE_SHOTS}`;
      if (pBadge.textContent !== wantTxt) pBadge.textContent = wantTxt;
    }

    let _hudLastScore = -1, _hudLastCoins = -1;
    function updateHud() {
      if (typeof syncCh13JumpBtnVisibility === 'function') syncCh13JumpBtnVisibility();
      if (typeof updateGhostRemoteHudBtn === 'function') updateGhostRemoteHudBtn();
      if (!players.length) return;

      function syncPlayerHud(p, suffix) {
        if (!p) return;
        const h = p.hero;
        const avBox = getCachedEl('hudAvatar' + suffix);
        if (avBox) {
          const wantKey = h.key + (spriteCache.avatars[h.key] ? '_img' : '_ico');
          if (avBox.dataset.heroKey !== wantKey) {
            avBox.dataset.heroKey = wantKey;
            if (spriteCache.avatars[h.key]) {
              avBox.innerHTML = `<img src="${spriteCache.avatars[h.key].src}" alt="${h.name}">`;
            } else {
              avBox.textContent = h.icon;
            }
          }
        }
        const nameEl = getCachedEl('hudHeroName' + suffix);
        if (nameEl && nameEl.textContent !== h.name) nameEl.textContent = h.name;

        const pBadge = getCachedEl('hudPowerBadge' + suffix);
        if (pBadge) {
          const fireRemain = p.powerState === 2 ? Math.max(0, MAX_FIRE_SHOTS - countActiveFireShots(p)) : 0;
          const wantTxt = p.inBubble ? '🫧 泡泡救援' : (p.powerState === 0 ? '🌱 小小' : (p.powerState === 1 ? '🌻 變大' : `🔥 火焰 ${fireRemain}/${MAX_FIRE_SHOTS}`));
          const wantCls = p.inBubble ? 'state-badge shield' : (p.powerState === 0 ? 'state-badge' : (p.powerState === 1 ? 'state-badge big' : 'state-badge fire'));
          if (pBadge.textContent !== wantTxt) pBadge.textContent = wantTxt;
          if (pBadge.className !== wantCls) pBadge.className = wantCls;
        }
        const shEl = getCachedEl('hudShieldBadge' + suffix);
        if (shEl) {
          const wantSh = p.hasShield ? 'inline-block' : 'none';
          if (shEl.style.display !== wantSh) shEl.style.display = wantSh;
        }
        const wgEl = getCachedEl('hudWingBadge' + suffix);
        if (wgEl) {
          const wantWg = p.hasWings ? 'inline-block' : 'none';
          if (wgEl.style.display !== wantWg) wgEl.style.display = wantWg;
        }
        const bmEl = getCachedEl('hudBambooBadge' + suffix);
        if (bmEl) {
          const wantBmDisp = p.hasBamboo ? 'inline-block' : 'none';
          if (bmEl.style.display !== wantBmDisp) bmEl.style.display = wantBmDisp;
          if (p.hasBamboo) {
            const bmPct = Math.round(p.bambooFuel ?? 100);
            const wantBmTxt = `🚁 ${bmPct}%`;
            if (bmEl.textContent !== wantBmTxt) bmEl.textContent = wantBmTxt;
          }
        }

        const cStats = getPlayerCombatStats(p);
        p.maxHp = cStats.maxHp;
        if (p.hp === undefined || p.hp === null) p.hp = cStats.maxHp;
        const curHp = Math.max(0, Math.round(p.hp));
        const pctHp = Math.max(0, Math.min(100, (curHp / Math.max(1, cStats.maxHp)) * 100));
        const hpFill = getCachedEl('hudHpFill' + suffix);
        const hpText = getCachedEl('hudHpText' + suffix);
        if (hpFill) {
          const wantHpW = pctHp + '%';
          if (hpFill.style.width !== wantHpW) hpFill.style.width = wantHpW;
          hpFill.style.background = pctHp <= 30
            ? 'linear-gradient(90deg, #dc2626, #f97316)'
            : (pctHp <= 60 ? 'linear-gradient(90deg, #f59e0b, #eab308)' : 'linear-gradient(90deg, #16a34a, #4ade80)');
        }
        if (hpText) {
          const buffTag = p.sunflowerBuffTimer > 0 ? ' 🌻增益' : '';
          const wantHpTxt = `❤️ ${curHp} / ${cStats.maxHp}${buffTag}`;
          if (hpText.textContent !== wantHpTxt) hpText.textContent = wantHpTxt;
        }
        const atkEl = getCachedEl('hudAtkVal' + suffix);
        if (atkEl && atkEl.textContent !== String(cStats.atk)) atkEl.textContent = String(cStats.atk);
        const defEl = getCachedEl('hudDefVal' + suffix);
        if (defEl && defEl.textContent !== String(cStats.def)) defEl.textContent = String(cStats.def);

        const arEl = getCachedEl('hudArmorBadge' + suffix);
        if (arEl) {
          const showArmor = !p.isRemote && typeof isContraStage === 'function' && isContraStage() && typeof getEquippedCh10Armor === 'function';
          const eqAr = showArmor ? getEquippedCh10Armor(currentStudent) : null;
          if (eqAr) {
            const wantKey = eqAr.id + '_' + eqAr.dmgReducePct;
            if (arEl.style.display !== 'inline-flex') arEl.style.display = 'inline-flex';
            if (arEl.dataset.armorKey !== wantKey) {
              arEl.dataset.armorKey = wantKey;
              arEl.className = 'hud-armor-pill rarity-' + (eqAr.rarity || 'N');
              arEl.title = `${eqAr.icon} ${eqAr.name}（${eqAr.rarityLabel}）・槍戰減傷 -${eqAr.dmgReducePct}%${eqAr.invulnBonus > 0 ? `・無敵+${eqAr.invulnBonus}s` : ''}${eqAr.startShield ? '・開場護盾' : ''}`;
              const icoHtml = eqAr.imgSrc
                ? `<img src="${eqAr.imgSrc}" alt="${eqAr.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';"><span style="display:none;">${eqAr.icon}</span>`
                : `<span>${eqAr.icon}</span>`;
              arEl.innerHTML = `${icoHtml}<span>-${eqAr.dmgReducePct}%</span>`;
            }
          } else if (arEl.style.display !== 'none') {
            arEl.style.display = 'none';
          }
        }

        const pctSp = Math.min(100, Math.floor(p.energy));
        const spFill = getCachedEl('hudSpFill' + suffix);
        const spText = getCachedEl('hudSpText' + suffix);
        const wantSpW = pctSp + '%';
        if (spFill && spFill.style.width !== wantSpW) spFill.style.width = wantSpW;
        const readySpLabel = isBossActionMode() ? '⚡ 絕招就緒！直接釋放' : '⚡ 絕招就緒(答題覺醒)';
        const wantSpTxt = p.spTimer > 0 ? '⚡ 巨人無敵!' : (p.ultCooldown > 0 ? `⏳ 冷卻 ${Math.ceil(p.ultCooldown)}s` : (pctSp >= 100 ? readySpLabel : `絕招 ${pctSp}%`));
        if (spText && spText.textContent !== wantSpTxt) spText.textContent = wantSpTxt;
      }

      const hudMainP = getLocalPlayer() || players[0];
      syncPlayerHud(hudMainP, '');
      if (gameMode === 2 && players[1]) syncPlayerHud(players[1], '2');

      if (_hudLastScore !== score) {
        _hudLastScore = score;
        const scEl = getCachedEl('hudScore');
        if (scEl) scEl.textContent = score;
      }
      if (_hudLastCoins !== coinCount) {
        _hudLastCoins = coinCount;
        const cnEl = getCachedEl('hudCoins');
        if (cnEl) cnEl.textContent = coinCount;
      }
      hudLastTimeSec = -1;
      hudLastProg = -1;
      updateDynamicHud();

      function syncActionBtns(p, atkId, icoId, txtId, spId) {
        const btnAtk = getCachedEl(atkId);
        const btnAtkIco = getCachedEl(icoId);
        const btnAtkTxt = getCachedEl(txtId);
        const btnSp = getCachedEl(spId);
        if (!p || !btnAtk || !btnSp) return;
        if (p.carryingShell) {
          btnAtk.className = 'touch-btn shell-ready';
          btnAtkIco.textContent = '🐢';
          btnAtkTxt.textContent = '丟龜殼';
        } else if (p.powerState === 2) {
          btnAtk.className = 'touch-btn fire-ready';
          btnAtkIco.textContent = '🔥';
          btnAtkTxt.textContent = '遠程';
        } else {
          btnAtk.className = 'touch-btn melee-ready';
          btnAtkIco.textContent = '⚔️';
          btnAtkTxt.textContent = '普攻';
        }
        btnSp.classList.toggle('sp-ready', p.energy >= 100 && p.spTimer <= 0 && !(p.ultCooldown > 0) && !p.inBubble);
      }

      syncActionBtns(hudMainP, 'btnAtk', 'btnAtkIco', 'btnAtkTxt', 'btnSp');
      syncActionBtns(players[0], 'btnAtkP1', 'btnAtkIcoP1', 'btnAtkTxtP1', 'btnSpP1');
      if (players[1]) {
        syncActionBtns(players[1], 'btnAtkP2', 'btnAtkIcoP2', 'btnAtkTxtP2', 'btnSpP2');
      }
      function syncBombBtn(p, btnId, icoId, txtId) {
        const bEl = getCachedEl(btnId);
        const iEl = getCachedEl(icoId);
        const tEl = getCachedEl(txtId);
        if (!bEl) return;
        const is141Sword = (currentStage === 53) && typeof contraState !== 'undefined' && contraState && contraState.stage13 && contraState.stage13.active;
        const is13B = (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) && typeof contraState !== 'undefined' && contraState && contraState.stage13 && contraState.stage13.active;
        const showB = is141Sword || is13B || ((currentStage >= 45 && currentStage <= 48) && typeof contraState !== 'undefined' && contraState && contraState.stage12 && contraState.stage12.active);
        bEl.style.display = showB ? 'flex' : 'none';
        if (is141Sword && iEl && tEl) {
          const cd = Math.max(0, Number((p && p.swordCd) || 0));
          const lv = Math.max(1, Number((p && p.swordLv) || 1));
          iEl.textContent = lv >= 3 ? '🗡️' : '⚔️';
          tEl.textContent = cd > 0.05 ? `${cd.toFixed(1)}s` : `光劍Lv${lv}`;
          bEl.style.opacity = cd > 0.05 ? '0.52' : '1';
        } else if (is13B && iEl && tEl) {
          const bCnt = Math.max(0, Number(contraState.stage13.bombs ?? 0));
          iEl.textContent = '🌟';
          tEl.textContent = `震盪${bCnt}`;
          bEl.style.opacity = bCnt > 0 ? '1' : '0.45';
        } else if (showB && iEl && tEl) {
          const gCnt = Math.max(0, Number(contraState.stage12.grenades ?? 10));
          if (p && p.inSlugVehicle) {
            iEl.textContent = '🚀';
            tEl.textContent = gCnt > 0 ? `主砲${gCnt}` : '主砲';
          } else {
            iEl.textContent = '💣';
            tEl.textContent = String(gCnt);
          }
          bEl.style.opacity = (p && p.inSlugVehicle) || gCnt > 0 ? '1' : '0.45';
        }
      }
      syncBombBtn(hudMainP, 'btnBomb', 'btnBombIco', 'btnBombTxt');
      syncBombBtn(players[0], 'btnBombP1', 'btnBombIcoP1', 'btnBombTxtP1');
      if (players[1]) syncBombBtn(players[1], 'btnBombP2', 'btnBombIcoP2', 'btnBombTxtP2');
    }
    function applyPreBossScholarBuff() {
      const correctCnt = Number((runQuizStats && runQuizStats.correct) || 0);
      if (correctCnt <= 0) return;
      const atkPct = Math.min(35, correctCnt * 5);
      const defPct = Math.min(25, correctCnt * 4);
      const isAwakened = correctCnt >= 3;
      for (const p of players) {
        if (!p || p.koPlaying) continue;
        p.scholarAtkPct = atkPct;
        p.scholarDefPct = defPct;
        const st = getPlayerCombatStats(p);
        p.maxHp = st.maxHp;
        if (isAwakened) {
          p.hp = st.maxHp;
          p.energy = 100;
          shockwaves.push({ x: p.x, y: p.y - 45, r: 18, maxR: 220, alpha: 0.9, color: '#fde047' });
          spawnParticles(p.x, p.y - 45, '#fde047', 18, true);
          addFloatText(p.x, p.y - getPlayerDims(p).h - 28, `🎓 學霸覺醒！滿血＋滿格大招＋ATK+${atkPct}%！`, '#fde047');
        } else {
          const healAmt = Math.round(st.maxHp * 0.25 * correctCnt);
          p.hp = Math.min(st.maxHp, Number(p.hp || st.maxHp) + healAmt);
          p.energy = Math.min(100, Number(p.energy || 0) + correctCnt * 25);
          addFloatText(p.x, p.y - getPlayerDims(p).h - 24, `🎓 學霸增益！ATK+${atkPct}%・能量+${correctCnt * 25}%`, '#86efac');
        }
      }
      if (isAwakened) {
        playSfx('powerup');
        showToast(`🎓 跑圖答對 ${correctCnt} 題！啟動【學霸覺醒光環】：滿血＋絕招 100%＋ATK+${atkPct}%・DEF+${defPct}%，全力打王！`, 4000);
      } else {
        showToast(`🎓 跑圖答對 ${correctCnt} 題！獲得戰前增益：ATK+${atkPct}%・DEF+${defPct}%！全力攻打大魔王！`, 3400);
      }
      updateHud();
    }

    function launchBossActionUltimate() {
      if (!bossRef || bossRef.dead || bossRef.dying) return;
      const bName = (bossRef.def && bossRef.def.sheetKey === 'bigmonster2') ? '俊志主任' : '魔鬼教頭';
      const target = getNearestAlivePlayer(bossRef.x);
      const dir = target && target.x > bossRef.x ? 1 : -1;
      shakeTime = 0.4;
      flashAlpha = 0.45;
      shockwaves.push({ x: bossRef.x, y: bossRef.y - bossRef.h * 0.5, r: 24, maxR: 320, alpha: 0.95, color: '#ef4444' });
      spawnParticles(bossRef.x, bossRef.y - bossRef.h * 0.5, '#f97316', 24, true);

      // 純動作閃避彈幕：依階段噴射可跳躍／蹲下／護盾／大招無敵躲避的必殺彈幕！
      const count = bossPhase2 ? 5 : 4;
      for (let k = 0; k < count; k++) {
        if (activeBossUltType === 2) {
          // 空中落下的考卷／粉筆雨（留出閃避空隙）
          bossAttacks.push({
            kind: 'chalk',
            x: BOSS_ARENA_MIN_X + 110 + k * 175,
            y: 120,
            vx: (k % 2 === 0 ? 1 : -1) * 85,
            vy: 60 + k * 18,
            r: 15,
            life: 3.4,
            attackerName: bName
          });
        } else {
          // 扇形火球／迴旋能量彈
          const angleOffset = (k - (count - 1) / 2) * 0.16;
          const spd = 330 + k * 24;
          bossAttacks.push({
            kind: 'fire',
            x: bossRef.x + dir * 24,
            y: bossRef.y - bossRef.h * 0.52,
            vx: dir * Math.cos(angleOffset) * spd,
            vy: Math.sin(angleOffset) * spd - 40,
            r: 16,
            life: 3.2,
            attackerName: bName
          });
        }
      }
      // 貼心回饋：魔王開大招時同步送玩家 +15% 反擊能量，讓學生更容易開大招硬剛！
      for (const p of getAlivePlayers()) {
        p.energy = Math.min(100, p.energy + 15);
      }
      addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '🔥 魔王大招彈幕來襲！快閃避或開大招反擊！', '#fde047');
      showToast(`🔥 ${bName} 施放必殺彈幕！快跳躍、蹲下或按下【⚡ 絕招】無敵反擊！`, 2800);
      updateHud();
    }

    function findSafeContraRoadSpot(p) {
      let safeX = Math.max(90, Math.min(BOSS_ARENA_MIN_X - 60, (p && Number.isFinite(p.x)) ? p.x : 160));
      let safeY = GROUND_Y - 12;
      if (typeof isOverPit === 'function' && isOverPit(safeX)) {
        let found = false;
        for (let dx = 40; dx <= 720; dx += 40) {
          const candL = Math.max(90, safeX - dx);
          if (!isOverPit(candL)) { safeX = candL; found = true; break; }
        }
        if (!found) {
          for (let dx = 40; dx <= 720; dx += 40) {
            const candR = Math.min(BOSS_ARENA_MIN_X - 60, safeX + dx);
            if (!isOverPit(candR)) { safeX = candR; found = true; break; }
          }
        }
        if (!found && activeCheckpoint && !isOverPit(activeCheckpoint.x)) {
          safeX = activeCheckpoint.x;
        }
      }
      return { x: safeX, y: safeY };
    }

    function getContraRoadRevivePct(actor) {
      const baseAcc = (typeof getStudentCurrentAccuracyPct === 'function') ? getStudentCurrentAccuracyPct(actor) : 60;
      const penalty = (contraRoadReviveFails || 0) * CONTRA_ROAD_REVIVE_PENALTY_PCT;
      return Math.max(10, Math.min(100, Math.round(baseAcc - penalty)));
    }

    function openQuiz(source, blockRef = null, actor = null) {
      const isBossRoomSource = source !== 'bossRevive' && source !== 'pinataRevive' && source !== 'contraRoadRevive' && !!(
        source === 'bossUlt' || source === 'bossCannon' || source === 'bossSealKey' ||
        source === 'bossRevealStar' || source === 'bossStarCharge' || source === 'bossWeightQuiz' ||
        source === 'bossFrostSwitch' || source === 'bossLightning' || source === 'bossWarpJam' ||
        source === 'bossWindFan' || source === 'bossMazeRune' || source === 'bossRadar' ||
        source === 'bossSpringSlam' || source === 'bossSkyBeacon' || source === 'bossClockReverse' ||
        source === 'bossMirrorLight' || source === 'bossValve' || source === 'bossCoil' ||
        source === 'bossAnvil' || source === 'bossBell71' || source === 'bossSonar72' || source === 'bossNet73' || source === 'bossCompass74' || bossArenaLocked || (blockRef && blockRef.comeback)
      );
      if (!teacherSettings.quizEnabled || (isBossActionMode() && isBossRoomSource)) {
        if (source === 'bossUlt') {
          if (!teacherSettings.quizEnabled) {
            for (const p of getAlivePlayers()) {
              p.invulnTimer = Math.max(p.invulnTimer, 2.0);
              shockwaves.push({ x: p.x, y: p.y - 36, r: 20, maxR: 220, alpha: 0.95, color: '#38bdf8' });
            }
            showToast('⚡ 純動作模式：自動展開護盾擋下魔王絕招！');
          } else {
            launchBossActionUltimate();
          }
        } else if (source === 'bossCannon') {
          fireSunflowerMegaCannon(blockRef, actor || players[0]);
        } else if (source === 'bossSealKey') {
          breakOneW24SealLock(blockRef, actor || players[0]);
        } else if (source === 'bossRevealStar') {
          shatterW31ShadowClones(blockRef, actor || players[0]);
        } else if (source === 'bossStarCharge') {
          grantW32BossStar(blockRef, actor || players[0]);
        } else if (source === 'bossWeightQuiz') {
          dropW33GoldenWeight(blockRef, actor || players[0]);
        } else if (source === 'bossFrostSwitch') {
          triggerW34FrostExtinguish(blockRef, actor || players[0]);
        } else if (source === 'bossLightning') {
          strikeW41BossCloud(blockRef, actor || players[0]);
        } else if (source === 'bossWarpJam') {
          triggerW42WarpJam(blockRef, actor || players[0]);
        } else if (source === 'bossWindFan') {
          triggerW43WindFan(blockRef, actor || players[0]);
        } else if (source === 'bossMazeRune') {
          breakW44IllusionRune(blockRef, actor || players[0]);
        } else if (source === 'bossRadar') {
          triggerW51RadarCounter(blockRef, actor || players[0]);
        } else if (source === 'bossSpringSlam') {
          triggerW52SpringSlam(blockRef, actor || players[0]);
        } else if (source === 'bossSkyBeacon') {
          triggerW53SkyBeacon(blockRef, actor || players[0]);
        } else if (source === 'bossClockReverse') {
          triggerW54ClockReverse(blockRef, actor || players[0]);
        } else if (source === 'bossMirrorLight') {
          triggerW61MirrorSpotlight(blockRef, actor || players[0]);
        } else if (source === 'bossValve') {
          triggerW62PipeFlush(blockRef, actor || players[0]);
        } else if (source === 'bossCoil') {
          triggerW63VoltOverload(blockRef, actor || players[0]);
        } else if (source === 'bossAnvil') {
          triggerW64MagnetAnvil(blockRef, actor || players[0]);
        } else if (source === 'bossBell71') {
          triggerW71BellReverse(blockRef, actor || players[0]);
        } else if (source === 'bossSonar72') {
          triggerW72SonarBurst(blockRef, actor || players[0]);
        } else if (source === 'bossNet73') {
          triggerW73GoldenNet(blockRef, actor || players[0]);
        } else if (source === 'bossCompass74') {
          triggerW74CompassBreak(blockRef, actor || players[0]);
        } else if (source === 'midBossReward') {
          const rAct = actor || players[0];
          const randomItems = ['sunflower', 'fireflower', 'shield', 'star'];
          const pickedItem = randomItems[Math.floor(Math.random() * randomItems.length)];
          if (rAct) {
            rAct.energy = Math.min(100, rAct.energy + 20);
            powerups.push({ type: pickedItem, x: rAct.x, y: rAct.y - getPlayerDims(rAct).h - 42, vx: 0, vy: -220, r: 21 });
            addFloatText(rAct.x, rAct.y - 95, '🎁 擊倒中怪！掉落戰利品＋能量+20%！', '#fde047');
          }
          playSfx('powerup');
          score += 200;
        } else {
          const bAct = actor || players[0];
          if (blockRef) blockRef.used = true;
          playSfx('powerup');
          score += 150;
          if (bAct) bAct.energy = Math.min(100, bAct.energy + 18);
          spawnBlockReward(blockRef, bAct);
        }
        updateHud();
        return;
      }
      if (onlineCoop.inMatch && actor && actor.isRemote && source !== 'bossUlt') {
        return;
      }
      if (onlineCoop.inMatch && activeQuiz && source !== 'bossUlt') {
        return;
      }
      const qObj = drawNextQuestion();
      const quizActor = (onlineCoop.inMatch && source === 'bossUlt')
        ? (getLocalPlayer() || players[0])
        : (actor || getLocalPlayer() || players[0]);
      activeQuiz = { ...qObj, source, blockRef, actor: quizActor };
      if (onlineCoop.inMatch) {
        // 連線組隊模式：不暫停全隊畫面，僅鎖定答題者移動並展開「答題無敵保護罩」！
        if (gameState === 'bossCutin') gameState = 'playing';
        const lSlot = getLocalControlSlot();
        if (playerKeys[lSlot]) {
          playerKeys[lSlot].left = playerKeys[lSlot].right = playerKeys[lSlot].up = playerKeys[lSlot].down = false;
        }
        if (quizActor && !quizActor.isRemote) {
          quizActor.quizShield = true;
          quizActor.vx = 0;
        }
      } else {
        playerKeys.forEach((k) => { k.left = k.right = k.up = k.down = false; });
        gameState = 'quiz';
      }
      updateBgmVolume();

      const badge = document.getElementById('quizBadgeTop');
      if (source === 'pinataRevive') {
        const curAcc = (typeof getStudentCurrentAccuracyPct === 'function') ? getStudentCurrentAccuracyPct(actor) : 60;
        badge.style.background = 'linear-gradient(90deg, #ec4899, #8b5cf6)';
        badge.textContent = `💖 倒地答題復活！答對立即依目前答對率（${curAcc}%）恢復血量重返戰場！`;
      } else if (source === 'contraRoadRevive') {
        const baseAcc = (typeof getStudentCurrentAccuracyPct === 'function') ? getStudentCurrentAccuracyPct(actor) : 60;
        const targetPct = getContraRoadRevivePct(actor);
        const remainTries = Math.max(1, CONTRA_ROAD_REVIVE_MAX_FAILS - contraRoadReviveFails);
        badge.style.background = contraRoadReviveFails > 0
          ? 'linear-gradient(90deg, #dc2626, #f59e0b)'
          : 'linear-gradient(90deg, #10b981, #0ea5e9)';
        badge.textContent = contraRoadReviveFails === 0
          ? `💖 第10章戰地復活（路上限1次）！馬上答對依答對率（${baseAcc}%）恢復 ${targetPct}% 血量！`
          : `⚠️ 戰地復活重試（已錯 ${contraRoadReviveFails}/${CONTRA_ROAD_REVIVE_MAX_FAILS} 次）！答對恢復 ${targetPct}% 血量（再錯扣 -${CONTRA_ROAD_REVIVE_PENALTY_PCT}%，剩 ${remainTries} 次機會）`;
      } else if (source === 'bossRevive') {
        badge.style.background = 'linear-gradient(90deg, #ec4899, #f59e0b)';
        badge.textContent = '💖 絕境反擊！答對這 1 題立即 100% 滿血復活（魔王房限 1 次）！';
      } else if (source === 'bossUlt') {
        badge.style.background = '#dc2626';
        const qStep = bossUltQuizState.active ? Math.min(3, bossUltQuizState.streak + 1) : 1;
        badge.textContent = gameMode === 2
          ? `👹 魔鬼教頭絕招（第 ${qStep} / 3 題）！連續答對 3 題全體免傷！`
          : `👹 魔鬼教頭絕招防禦（第 ${qStep} / 3 題）！連答對 3 題就不會受傷！`;
      } else if (source === 'bossCannon') {
        badge.style.background = '#eab308';
        badge.textContent = '🎯 黃金砲台充能中！答對立刻發射【向日葵追蹤巨砲】轟破金鐘罩（-6血）！';
      } else if (source === 'bossSealKey') {
        badge.style.background = '#0284c7';
        badge.textContent = `🔑 封印解鎖機關（剩 ${w2_4AxeLocks} 道鎖）！答對震斷 1 道鎖鏈＋凍結熔岩火球＋重創魔王 -5！`;
      } else if (source === 'bossRevealStar') {
        badge.style.background = '#7e22ce';
        badge.textContent = '🌟 星光顯影機關！答對降下【星光破魔雨】消滅影分身、震暈真身並造成 -6 重擊！';
      } else if (source === 'bossStarCharge') {
        badge.style.background = '#eab308';
        badge.textContent = '⭐ 星光充能磚！答對立刻獲得【5秒無敵星星衝刺】，直接撞碎鐵甲魔鬼教頭（-6血）！';
      } else if (source === 'bossWeightQuiz') {
        badge.style.background = '#d97706';
        badge.textContent = '⚖️ 100分黃金砝碼機關！答對立刻砸下滿分砝碼，將魔鬼教頭彈飛重摔（-6血＋暈眩）！';
      } else if (source === 'bossFrostSwitch') {
        badge.style.background = '#0284c7';
        badge.textContent = `❄️ 冰霜滅火開關（斧頭火牆剩 ${w3_4FireWallLocks} 層）！答對熄滅全場護衛火棒 5 秒＋冰凍魔王 -6！`;
      } else if (source === 'bossLightning') {
        badge.style.background = '#0284c7';
        badge.textContent = '⚡ 避雷答題塔！答對立刻召來天雷轟碎魔鬼教頭的雷雲（-6血＋清空刺刺龜＋墜地暈眩）！';
      } else if (source === 'ultAwaken') {
        const whoUlt = actor ? actor.hero.name : '向日葵英雄';
        badge.style.background = 'linear-gradient(90deg, #9333ea, #ea580c)';
        badge.textContent = `⚡ ${whoUlt}・絕招覺醒檢定！8 秒內答對立即施放必殺技！（答錯或超時能量降回 60%）`;
      } else if (source === 'bossWarpJam') {
        badge.style.background = '#7e22ce';
        badge.textContent = '🌀 傳送門干擾器！答對立刻引發時空反噬（震飛黑甲魔王 -6＋破防 5 秒＋震翻黑甲蟲）！';
      } else if (source === 'bossWindFan') {
        badge.style.background = '#ea580c';
        badge.textContent = '🌪️ 黃金風扇答題塔！答對立刻啟動超級強風（孢子逆風反彈 -6＋啟動 5.5 秒黃金彈跳菇）！';
      } else if (source === 'bossMazeRune') {
        badge.style.background = '#059669';
        badge.textContent = '🔮 迷宮真符文磚！答對立刻釋放破幻聖光（重創魔王 -7＋火球變金幣＋破除 1 層假斧頭幻影）！';
      } else if (source === 'bossRadar') {
        badge.style.background = '#0284c7';
        badge.textContent = '📡 雷達反擊答題塔！答對立刻把全場黑鐵砲彈 180° 反轉為【黃金追蹤飛彈】轟爆鐵甲魔王！';
      } else if (source === 'bossSpringSlam') {
        badge.style.background = '#d97706';
        badge.textContent = '⚡ 高空閃電扣殺磚！答對立刻擊碎【旋轉鐵鎚護盾】(-4血)並啟動 6.5 秒天降彈跳扣殺模式！';
      } else if (source === 'bossSkyBeacon') {
        badge.style.background = '#0284c7';
        badge.textContent = '✈️ 空襲信標答題磚！答對立刻鎖定空襲轟破【暴風護盾】(-5血)，6 秒內踩黑砲彈自動反彈轟炸魔王！';
      } else if (source === 'bossClockReverse') {
        badge.style.background = '#0284c7';
        badge.textContent = `⏱️ 齒輪逆轉磚（斧頭閘門剩 ${w5_4AxeLocks} 道）！答對把 12 連火棒逆轉成【冰藍光劍】反斬魔王 5.5 秒 (-5血)！`;
      } else if (source === 'bossMirrorLight') {
        badge.style.background = '#d97706';
        badge.textContent = '💡 星夜反光鏡磚！答對發射【黃金聚光燈】轟碎俊志主任護盾 (-5血)，並將刺刺龜翻成可踢光球！';
      } else if (source === 'bossValve') {
        badge.style.background = '#0284c7';
        badge.textContent = '🔧 水管加壓閥門磚！答對讓 4 根水管同步噴出【高壓水柱】沖飛俊志主任 (-5血＋破盾)！';
      } else if (source === 'bossCoil') {
        badge.style.background = '#0369a1';
        badge.textContent = '⚡ 避雷充能答題磚！答對召雷劈碎俊志主任磁暴盾 (-6血＋反彈砲彈＋大彈簧流星扣殺)！';
      } else if (source === 'bossAnvil') {
        badge.style.background = '#c2410c';
        badge.textContent = `🧲 磁力鐵砧答題磚（斬斧鎖剩 ${w6_4AxeLocks} 道）！答對反彈滿天鐵鎚砸爆主任結界 (-6血＋熔斷 1 道斬斧鎖)！`;
      } else if (source === 'bossBell71') {
        badge.style.background = '#16a34a';
        badge.textContent = '🎺 司令台下課鐘答題磚！答對敲響下課鐘破除俊志主任護盾 (-6血)，並把全場砲彈 180° 反彈變黃金飛彈！';
      } else if (source === 'bossSonar72') {
        badge.style.background = '#0284c7';
        badge.textContent = '🫧 深海聲納共振磚！答對震碎俊志主任高壓水泡護盾 (-5血)，並將全場泡泡轉成黃金追蹤彈反轟主任！';
      } else if (source === 'bossNet73') {
        badge.style.background = '#ca8a04';
        badge.textContent = '🎣 黃金漁網燈塔磚！答對張開光束漁網破除俊志主任海風護盾 (-5血)，並把全場飛魚轉成黃金追蹤導彈反殺！';
      } else if (source === 'bossCompass74') {
        badge.style.background = '#7e22ce';
        badge.textContent = `🧭 迷宮羅盤答題磚（斧頭鎖剩 ${w7_4AxeLocks} 層）！答對啟動空間震爆破盾 (-6血＋解開 1 層羅盤鎖＋星光刃反擊)！`;
      } else if (source === 'midBossReward') {
        badge.style.background = '#16a34a';
        const mName = (blockRef && blockRef.def && blockRef.def.name) || '10血中怪';
        badge.textContent = `⚔️ 擊倒「${mName}」獎勵問答！答對贈送隨機道具！`;
      } else {
        const who = gameMode === 2 && actor ? `【${actor.label} ${actor.hero.name}】` : '';
        badge.style.background = qObj.subject === 'chinese' ? '#0284c7' : '#f59e0b';
        badge.textContent = qObj.subject === 'chinese'
          ? `📖 ${who}五上國語生字挑戰（答對出現道具！）`
          : `📐 ${who}數學面積挑戰（答對出現道具！）`;
      }

      quizLocked = false;
      const optA = document.getElementById('quizOptA');
      const optB = document.getElementById('quizOptB');
      const fb = document.getElementById('quizFeedback');
      if (optA) optA.classList.remove('opt-correct', 'opt-wrong');
      if (optB) optB.classList.remove('opt-correct', 'opt-wrong');
      if (fb) { fb.style.display = 'none'; fb.className = ''; fb.textContent = ''; }

      document.getElementById('quizQuestion').textContent = qObj.q;
      document.getElementById('quizTextA').textContent = qObj.a;
      document.getElementById('quizTextB').textContent = qObj.b;

      if (ultQuizCountdown) { clearInterval(ultQuizCountdown); ultQuizCountdown = null; }
      const tWrap = document.getElementById('quizTimerWrap');
      const tFill = document.getElementById('quizTimerFill');
      const tTxt = document.getElementById('quizTimerText');
      if (source === 'ultAwaken' && tWrap && tFill && tTxt) {
        tWrap.style.display = 'block';
        const limitMs = 8000;
        const startAt = Date.now();
        tFill.style.width = '100%';
        tTxt.textContent = '⚡ 絕招覺醒倒數：8.0 秒';
        ultQuizCountdown = setInterval(() => {
          if ((!onlineCoop.inMatch && gameState !== 'quiz') || !activeQuiz || activeQuiz.source !== 'ultAwaken' || quizLocked) {
            clearInterval(ultQuizCountdown);
            ultQuizCountdown = null;
            return;
          }
          const rem = Math.max(0, limitMs - (Date.now() - startAt));
          tFill.style.width = ((rem / limitMs) * 100) + '%';
          tTxt.textContent = `⚡ 絕招覺醒倒數：${(rem / 1000).toFixed(1)} 秒`;
          if (rem <= 0) {
            clearInterval(ultQuizCountdown);
            ultQuizCountdown = null;
            answerQuiz(-1); // 超時視同覺醒失敗
          }
        }, 80);
      } else if (tWrap) {
        tWrap.style.display = 'none';
      }

      document.getElementById('quizModal').style.display = 'flex';
    }

    function answerQuiz(choiceIdx) {
      if ((!onlineCoop.inMatch && gameState !== 'quiz') || !activeQuiz || quizLocked) return;
      quizLocked = true;
      if (ultQuizCountdown) { clearInterval(ultQuizCountdown); ultQuizCountdown = null; }
      const quiz = activeQuiz;
      const isCorrect = (choiceIdx === quiz.ans);
      const correctText = quiz.ans === 0 ? quiz.a : quiz.b;
      const pickedText = choiceIdx === -1 ? '（超時未作答）' : (choiceIdx === 0 ? quiz.a : quiz.b);

      // 紀錄本局答題對錯明細與錯題統計
      runQuizStats.total++;
      runQuizStats.history.push({
        time: new Date().toLocaleString('zh-TW', { hour12: false }),
        q: quiz.q,
        correctAns: correctText,
        pickedAns: pickedText,
        isCorrect: isCorrect,
        subject: quiz.subject || selectedQuizMode
      });
      if (isCorrect) {
        runQuizStats.correct++;
        quizStreak++;
      } else {
        runQuizStats.wrong++;
        quizStreak = 0;
        runQuizStats.wrongs.push({
          q: quiz.q,
          a: correctText,
          picked: pickedText,
          subject: quiz.subject || selectedQuizMode
        });
      }

      // 視覺回饋：亮出正確答案綠框，答錯標紅框並停頓 1.25 秒讓學生看正解
      const optA = document.getElementById('quizOptA');
      const optB = document.getElementById('quizOptB');
      const fb = document.getElementById('quizFeedback');
      if (quiz.ans === 0) optA.classList.add('opt-correct');
      else optB.classList.add('opt-correct');
      if (!isCorrect) {
        if (choiceIdx === 0) optA.classList.add('opt-wrong');
        else if (choiceIdx === 1) optB.classList.add('opt-wrong');
      }

      const hitStreakBonus = isCorrect && quizStreak > 0 && (quizStreak % 3 === 0);
      if (fb) {
        fb.style.display = 'block';
        if (isCorrect) {
          const quizExpGain = hitStreakBonus ? 40 : 25;
          if (typeof grantStudentExp === 'function') {
            grantStudentExp(quizExpGain, { player: typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0], forceCloud: hitStreakBonus });
          }
          fb.className = 'ok';
          fb.textContent = hitStreakBonus
            ? `🔥 連對 ${quizStreak} 題！太強了！全隊加贈護盾／滿格絕招！（+${quizExpGain} EXP）`
            : `⭕ 答對了！（目前連勝 ${quizStreak} 題｜+${quizExpGain} EXP）`;
        } else {
          fb.className = 'bad';
          fb.textContent = `❌ 答錯了！正確答案是「${correctText}」`;
        }
      }

      playSfx(isCorrect ? 'powerup' : 'wrong');

      const delayMs = isCorrect ? 520 : 1280;
      if (quizResolveTimer) clearTimeout(quizResolveTimer);
      quizResolveTimer = setTimeout(() => {
        quizResolveTimer = null;
        activeQuiz = null;
        quizLocked = false;
        document.getElementById('quizModal').style.display = 'none';
        if (onlineCoop.inMatch) {
          const lpQ = getLocalPlayer();
          if (lpQ) {
            lpQ.quizShield = false;
            if (quiz.source !== 'bossUlt' || isCorrect) {
              lpQ.invulnTimer = Math.max(lpQ.invulnTimer, 1.6);
            }
          }
        }
        if (gameState === 'quiz') gameState = 'playing';
        updateBgmVolume();

        // 裝備被動：答題正確額外獲得絕招能量（學霸博士帽／幻彩星光戰衣）
        if (isCorrect) {
          const qActor = quiz.actor || getLocalPlayer() || players[0];
          if (qActor && !qActor.koPlaying) {
            const qStats = getPlayerCombatStats(qActor);
            if (qStats.quizEnergy > 0) {
              const extraE = Math.max(2, Math.round(12 * (qStats.quizEnergy / 100)));
              qActor.energy = Math.min(100, qActor.energy + extraE);
              addFloatText(qActor.x, qActor.y - getPlayerDims(qActor).h - 26, `🎓 學霸裝備能量 +${extraE}%`, '#c084fc');
            }
          }
        }

        // 連勝 3 題獎勵：全隊送護盾（若已有護盾則絕招直接補滿 100%）
        if (hitStreakBonus) {
          for (const pl of getAlivePlayers()) {
            if (!pl.hasShield) {
              pl.hasShield = true;
              addFloatText(pl.x, pl.y - 108, '🔥 3連勝！獲得護盾！', '#38bdf8');
            } else {
              pl.energy = Math.min(100, pl.energy + 20);
              addFloatText(pl.x, pl.y - 108, '🔥 3連勝！絕招能量 +20%！', '#fde047');
            }
          }
          showToast(`🔥 連續答對 ${quizStreak} 題！全隊獲得連勝大獎勵！`);
        }

        if (quiz.source === 'pinataRevive') {
          const revActor = quiz.actor || getLocalPlayer() || players[0];
          if (isCorrect && revActor) {
            playSfx('powerup');
            flashAlpha = 0.55;
            const rSt = getPlayerCombatStats(revActor);
            const accPct = (typeof getStudentCurrentAccuracyPct === 'function') ? getStudentCurrentAccuracyPct(revActor) : 60;
            const reviveHp = Math.max(1, Math.round(rSt.maxHp * (accPct / 100)));
            revActor.koPlaying = false;
            revActor.koTimer = 0;
            revActor.inBubble = false;
            revActor.bubbleTimer = 0;
            revActor.quizShield = false;
            revActor.maxHp = rSt.maxHp;
            revActor.hp = reviveHp;
            revActor.invulnTimer = 2.8;
            revActor.vx = 0;
            revActor.vy = -220;
            revActor.x = (bossRef && bossRef.x > VIEW_W * 0.5) ? 240 : 980;
            revActor.y = 408;
            shockwaves.push({ x: revActor.x, y: revActor.y - 40, r: 18, maxR: 200, alpha: 0.95, color: '#4ade80' });
            spawnParticles(revActor.x, revActor.y - 40, '#4ade80', 16, true);
            addFloatText(revActor.x, revActor.y - 90, `💖 答對復活！答對率 ${accPct}% → ${reviveHp}/${rSt.maxHp} HP！`, '#4ade80');
            showToast(`💖 答對復活成功！依你的答對率 ${accPct}% 恢復 ${reviveHp}/${rSt.maxHp} 血量，快回去狂扁大魔王！`, 3400);
            updateHud();
          } else if (revActor) {
            revActor.hp = 0;
            revActor.koPlaying = true;
            revActor.quizShield = true;
            showToast(`💔 答錯了（正解：${correctText}），必須答對才能復活！1.2 秒後再試一題！`, 2400);
            updateHud();
            if (typeof bossPinataState !== 'undefined' && bossPinataState.active && !bossPinataState.finished) {
              if (bossPinataState.revivePendingTimer) clearTimeout(bossPinataState.revivePendingTimer);
              bossPinataState.revivePendingTimer = setTimeout(() => {
                if (typeof isBossPinataStage === 'function' && isBossPinataStage() && bossPinataState.active && !bossPinataState.finished && !activeQuiz && timeLeft > 1) {
                  openQuiz('pinataRevive', null, revActor);
                }
              }, 1200);
            }
          }
          return;
        }

        if (quiz.source === 'contraRoadRevive') {
          const revActor = quiz.actor || getLocalPlayer() || players[0];
          if (isCorrect && revActor) {
            playSfx('powerup');
            flashAlpha = 0.65;
            shakeTime = 0.30;
            bossAttacks = [];
            if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
            const targetPct = getContraRoadRevivePct(revActor);
            const reviveList = (gameMode === 2) ? players : [revActor];
            for (const rp of reviveList) {
              if (!rp || rp.isRemote) continue;
              rp.koPlaying = false;
              rp.koTimer = 0;
              rp.inBubble = false;
              rp.bubbleTimer = 0;
              const rSt = getPlayerCombatStats(rp);
              rp.maxHp = rSt.maxHp;
              rp.hp = Math.max(1, Math.round(rSt.maxHp * (targetPct / 100)));
              rp.invulnTimer = 2.8;
              rp.vx = 0;
              rp.vy = -240;
              if (rp.y > GROUND_Y + 24 || (typeof isOverPit === 'function' && isOverPit(rp.x))) {
                const spot = findSafeContraRoadSpot(rp);
                rp.x = spot.x;
                rp.y = spot.y;
              }
              shockwaves.push({ x: rp.x, y: rp.y - 45, r: 20, maxR: 240, alpha: 0.96, color: '#4ade80' });
              spawnParticles(rp.x, rp.y - 45, '#4ade80', 22, true);
              addFloatText(rp.x, rp.y - getPlayerDims(rp).h - 24, `💖 戰地復活！恢復 ${targetPct}% 血量（${rp.hp}/${rp.maxHp}）！`, '#4ade80');
            }
            const failNote = contraRoadReviveFails > 0 ? `（答錯 ${contraRoadReviveFails} 次扣減後）` : '（一次答對無扣減！）';
            showToast(`💖 戰地答題復活成功！依答對率${failNote}恢復 ${targetPct}% 血量＋2.8秒無敵，繼續衝鋒！`, 3600);
            playBgm(false);
            updateHud();
          } else if (revActor) {
            contraRoadReviveFails += 1;
            if (contraRoadReviveFails < CONTRA_ROAD_REVIVE_MAX_FAILS) {
              const nextPct = getContraRoadRevivePct(revActor);
              const remain = CONTRA_ROAD_REVIVE_MAX_FAILS - contraRoadReviveFails;
              revActor.hp = 1;
              revActor.vx = 0;
              revActor.vy = 0;
              revActor.invulnTimer = Math.max(revActor.invulnTimer || 0, 2.5);
              playSfx('bossWarn');
              showToast(`💔 答錯第 ${contraRoadReviveFails}/${CONTRA_ROAD_REVIVE_MAX_FAILS} 次（正解：${correctText}）！復活血量降至 ${nextPct}%，剩 ${remain} 次機會，立即換題！`, 2800);
              updateHud();
              openQuiz('contraRoadRevive', null, revActor);
            } else {
              const failReason = revActor._pendingKoReason || '戰地復活失敗！';
              revActor.hp = 0;
              revActor.koPlaying = true;
              revActor.koTimer = 0.9;
              revActor.koReason = failReason;
              revActor.vx = 0;
              revActor.vy = -260;
              for (const other of players) {
                if (other !== revActor && other.inBubble) {
                  other.inBubble = false;
                  other.koPlaying = true;
                  other.koTimer = 0.9;
                }
              }
              playGameOverMusic();
              addFloatText(revActor.x, revActor.y - 60, '😵 答錯 3 次・戰地復活失敗！', '#fb7185');
              showToast(`💔 已答錯 ${CONTRA_ROAD_REVIVE_MAX_FAILS} 次（正解：${correctText}），戰地復活失敗……再挑戰一次！`, 3200);
              updateHud();
            }
          }
          return;
        }

        if (quiz.source === 'bossRevive') {
          const revActor = quiz.actor || getLocalPlayer() || players[0];
          if (isCorrect && revActor) {
            playSfx('powerup');
            flashAlpha = 0.72;
            shakeTime = 0.35;
            bossAttacks = [];
            const reviveList = (gameMode === 2) ? players : [revActor];
            for (const rp of reviveList) {
              if (!rp || rp.isRemote) continue;
              rp.koPlaying = false;
              rp.koTimer = 0;
              rp.inBubble = false;
              rp.bubbleTimer = 0;
              const rSt = getPlayerCombatStats(rp);
              rp.maxHp = rSt.maxHp;
              rp.hp = rSt.maxHp;
              rp.hasShield = true;
              rp.invulnTimer = 3.2;
              rp.energy = Math.min(100, (rp.energy || 0) + 50);
              rp.vx = 0;
              rp.vy = -260;
              // 確保復活位置在魔王競技場安全地面（避免掉入岩漿坑）
              let safeX = Math.max(BOSS_ARENA_MIN_X + 75, Math.min(BOSS_ARENA_MAX_X - 75, rp.x || (BOSS_ARENA_MIN_X + 110)));
              if (isOverPit(safeX)) {
                safeX = (castleBridge && castleBridge.intact) ? (castleBridge.x + 80) : (BOSS_ARENA_MIN_X + 95);
              }
              rp.x = safeX;
              rp.y = GROUND_Y - 12;
              shockwaves.push({ x: rp.x, y: rp.y - 45, r: 22, maxR: 280, alpha: 1, color: '#fde047' });
              spawnParticles(rp.x, rp.y - 45, '#fde047', 26, true);
              addFloatText(rp.x, rp.y - getPlayerDims(rp).h - 28, '💖 奇蹟復活！100% 滿血＋護盾＋能量+50%！', '#fde047');
            }
            if (bossRef && !bossRef.dead && !bossRef.dying && Math.abs(bossRef.x - revActor.x) < 220) {
              bossRef.vx = (bossRef.x >= revActor.x ? 1 : -1) * 260;
              bossRef.vy = -240;
            }
            showToast('💖 答題奇蹟復活成功！100% 滿血＋3秒無敵＋護盾＋能量+50%，快反殺大魔王！', 3800);
            playBgm(false);
            updateHud();
          } else if (revActor) {
            const failReason = revActor._pendingKoReason || '被大魔王擊倒了！';
            revActor.hp = 0;
            revActor.koPlaying = true;
            revActor.koTimer = 0.9;
            revActor.koReason = failReason;
            revActor.vx = 0;
            revActor.vy = -260;
            for (const other of players) {
              if (other !== revActor && other.inBubble) {
                other.inBubble = false;
                other.koPlaying = true;
                other.koTimer = 0.9;
              }
            }
            playGameOverMusic();
            addFloatText(revActor.x, revActor.y - 60, '😵 ' + failReason, '#fb7185');
            showToast(`💔 答錯了（正解：${correctText}），復活失敗……再挑戰一次一定行！`, 3000);
            updateHud();
          }
          return;
        }

        if (quiz.source === 'ultAwaken') {
          const actorU = quiz.actor || players[0];
          if (isCorrect && actorU) {
            launchUltimateCutIn(actorU);
          } else if (actorU) {
            actorU.energy = 60;
            actorU.ultCooldown = 6.0;
            addFloatText(actorU.x, actorU.y - 84, '⚡ 覺醒失敗！能量回落 60%', '#fb7185');
            showToast(choiceIdx === -1
              ? `⏱️ 超過 8 秒！絕招覺醒失敗（正解：${correctText}），能量回落至 60%！`
              : `⚡ 答錯了（正解：${correctText}）！絕招覺醒失敗，能量回落至 60%！`, 3000);
            updateHud();
          }
          return;
        }

        if (quiz.source === 'bossUlt') {
          if (isCorrect) {
            bossUltQuizState.streak++;
            score += 200;
            if (bossUltQuizState.streak < bossUltQuizState.target) {
              showToast(`⭕ 第 ${bossUltQuizState.streak} 題答對！還差 ${bossUltQuizState.target - bossUltQuizState.streak} 題即可完全免傷！`, 1600);
              openQuiz('bossUlt', null, quiz.actor || players[0]);
              return;
            }
            // 連續答對 3 題：完全不受傷並反擊！
            bossUltQuizState = { active: false, target: 3, streak: 0 };
            score += 300;
            for (const p of getAlivePlayers()) {
              p.invulnTimer = Math.max(p.invulnTimer, 2.5);
              p.energy = Math.min(100, p.energy + 18);
              shockwaves.push({ x: p.x, y: p.y - 36, r: 20, maxR: 250, alpha: 0.95, color: '#38bdf8' });
              addFloatText(p.x, p.y - 90, '🛡️ 連對3題・完全免傷反擊！+300', '#38bdf8');
            }
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              if (currentStage >= 2) {
                damageEnemy(bossRef, 3, '⚡ 連對3題反彈 -3！', players[0]);
                if (activeBossUltType === 2) {
                  for (let k = 0; k < 8; k++) {
                    coins.push({ x: BOSS_ARENA_MIN_X + 80 + k * 105, y: 260 + (k % 2) * 55, r: 16, collected: false, bob: k * 0.4 });
                  }
                  showToast('✨ 連對 3 題免傷！考卷雨變成金幣雨並反彈 3 點傷害！');
                } else if (activeBossUltType === 3) {
                  bossRef.stunTimer = 3.5;
                  showToast('💫 連對 3 題免傷！巨大魔鬼教頭被震暈 3.5 秒！');
                } else {
                  showToast('🛡️ 連對 3 題免傷！成功擋下絕招並反彈 3 點傷害！');
                }
              } else {
                addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '善哉！竟然擋住了貧僧的絕招！', '#fde047');
                showToast('🛡️ 連對 3 題免傷！成功擋下「慈悲為懷・作業加倍術」！');
              }
            }
          } else {
            bossUltQuizState = { active: false, target: 3, streak: 0 };
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '阿彌陀佛，三題沒全對，回去要多複習啊！', '#fca5a5');
            }
            for (const p of getAlivePlayers()) {
              hurtPlayer(p, '魔王絕招三題挑戰未全對，受到傷害！');
            }
            if (currentStage === 2 && activeBossUltType === 2) {
              for (let k = 0; k < 6; k++) {
                bossAttacks.push({ kind: 'chalk', x: BOSS_ARENA_MIN_X + 90 + k * 140, y: 140, vx: (k % 2 === 0 ? 1 : -1) * 95, vy: 80, r: 15, life: 3.2 });
              }
            }
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossMazeRune') {
          const blkR = quiz.blockRef;
          const actorR = quiz.actor || players[0];
          if (isCorrect) {
            breakW44IllusionRune(blkR, actorR);
          } else {
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🔮 幻術反噬！真符文已重新洗牌！', '#e879f9');
              for (let k = -1; k <= 1; k++) {
                bossAttacks.push({
                  kind: 'castleFire',
                  x: bossRef.x - 40,
                  y: bossRef.y - bossRef.h * 0.55 + k * 42,
                  vx: -275,
                  vy: k * 36,
                  r: 16,
                  life: 3.4
                });
              }
            }
            playSfx('bossWarn');
            shuffleW44Runes(blkR ? blkR.runeIdx : -1);
            showToast(`🔮 答錯了（正解：${correctText}）！魔王重新洗牌了真假符文磚，快找新的翠綠發光磚！`, 3400);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossRadar') {
          const blkR = quiz.blockRef;
          const actorR = quiz.actor || players[0];
          if (isCorrect) {
            triggerW51RadarCounter(blkR, actorR);
          } else {
            for (const bl of billBlasters) {
              if (bl.arena && bl.active !== false) {
                const muzzleX = bl.x + (bl.dir > 0 ? bl.w + 16 : -16);
                const muzzleY = bl.y + Math.round(bl.h * 0.25);
                bl.fireDir = bl.dir;
                bl.animState = 'recoil';
                bl.animTimer = 0.16;
                bulletBills.push({
                  x: muzzleX,
                  y: muzzleY,
                  vx: bl.dir * 340,
                  vy: 0,
                  w: 50,
                  h: 34,
                  reversed: false,
                  homing: false,
                  speed: 340,
                  animTime: Math.random() * 4,
                  life: 4.5,
                  dead: false
                });
                spawnParticles(muzzleX, muzzleY, '#e2e8f0', 8);
              }
            }
            playSfx('bossWarn');
            activateNextW51Radar(blkR ? blkR.radarIdx : -1);
            showToast(`💣 答錯了（正解：${correctText}）！雙側砲台發射齊射砲彈，快踩砲彈跳躍找下一座發光雷達磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossSpringSlam') {
          const blkS = quiz.blockRef;
          const actorS = quiz.actor || players[0];
          if (isCorrect) {
            triggerW52SpringSlam(blkS, actorS);
          } else {
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              const dir = actorS && actorS.x < bossRef.x ? -1 : 1;
              [-1, 0, 1].forEach((k) => {
                bossAttacks.push({
                  kind: 'hammer',
                  x: bossRef.x + dir * 24,
                  y: bossRef.y - bossRef.h * 0.78,
                  vx: dir * (220 + k * 65),
                  vy: -600 - Math.abs(k) * 55,
                  r: 17,
                  rot: 0,
                  life: 3.2
                });
              });
            }
            playSfx('bossWarn');
            activateNextW52SlamBlock(blkS ? blkS.slamIdx : -1);
            showToast(`🔨 答錯了（正解：${correctText}）！魔鬼教頭丟出三連旋轉鐵鎚，快踩大彈簧找下一座發光閃電磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossSkyBeacon') {
          const blkB = quiz.blockRef;
          const actorB = quiz.actor || players[0];
          if (isCorrect) {
            triggerW53SkyBeacon(blkB, actorB);
          } else {
            [330, 480].forEach((by, bi) => {
              bulletBills.push({
                x: BOSS_ARENA_MAX_X + 20,
                y: by,
                vx: -(330 + bi * 25),
                vy: 0,
                w: 50, h: 34,
                reversed: false, homing: false, speed: 340,
                animTime: Math.random() * 4,
                life: 4.5, dead: false
              });
            });
            playSfx('bossWarn');
            activateNextW53Beacon(blkB ? blkB.beaconIdx : -1);
            showToast(`💣 答錯了（正解：${correctText}）！空襲總司令發射高低雙排砲彈，快搭移動踏板找下一座發光信標！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossClockReverse') {
          const blkC = quiz.blockRef;
          const actorC = quiz.actor || players[0];
          if (isCorrect) {
            triggerW54ClockReverse(blkC, actorC);
          } else {
            w5_4OverdriveTimer = 3.2;
            lavaJumpers.forEach((lj) => {
              if (lj.arenaOnly && !lj.active) {
                lj.active = true; lj.y = VIEW_H + 10; lj.vy = lj.launchVy;
              }
            });
            playSfx('bossWarn');
            activateNextW54Clock(blkC ? blkC.clockIdx : -1);
            showToast(`🔥 答錯了（正解：${correctText}）！烈焰時鐘進入 3 秒超速狂轉，快搭移動踏板找下一座齒輪磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossBell71') {
          const blkB = quiz.blockRef;
          const actorB = quiz.actor || players[0];
          if (isCorrect) {
            triggerW71BellReverse(blkB, actorB);
          } else {
            w7_1LightState = 'yellow';
            w7_1LightTimer = 3.2;
            playSfx('bossWarn');
            activateNextW71Bell(blkB ? blkB.bellIdx : -1);
            showToast(`🚦 答錯了（正解：${correctText}）！俊志主任切黃燈加開砲彈齊射，快找下一座發光下課鐘磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossSonar72') {
          const blkS = quiz.blockRef;
          const actorS = quiz.actor || players[0];
          if (isCorrect) {
            triggerW72SonarBurst(blkS, actorS);
          } else {
            w7_2TideDir = -w7_2TideDir;
            w7_2TideTimer = 4.0;
            w7_2BubbleCd = 0.25;
            playSfx('bossWarn');
            activateNextW72Sonar(blkS ? blkS.sonarIdx : -1);
            showToast(`🌊 答錯了（正解：${correctText}）！潮汐突然逆轉並湧出泡泡陣，快踩藍泡泡找下一座發光聲納磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossNet73') {
          const blkN = quiz.blockRef;
          const actorN = quiz.actor || players[0];
          if (isCorrect) {
            triggerW73GoldenNet(blkN, actorN);
          } else {
            w7_3BossFishTimer = 0.2;
            playSfx('bossWarn');
            activateNextW73Net(blkN ? blkN.netIdx : -1);
            showToast(`🐟 答錯了（正解：${correctText}）！海面湧起飛魚群，快找下一座發光漁網燈塔磚或直接踩黃金飛魚扣殺！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossCompass74') {
          const blkC = quiz.blockRef;
          const actorC = quiz.actor || players[0];
          if (isCorrect) {
            triggerW74CompassBreak(blkC, actorC);
          } else {
            w7_4GeyserCd = 0.25;
            playSfx('bossWarn');
            showToast(`🌋 答錯了（正解：${correctText}）！熔岩地底蠢蠢欲動，閃開預告火柱再挑戰這座羅盤磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossMirrorLight') {
          const blkM = quiz.blockRef;
          const actorM = quiz.actor || players[0];
          if (isCorrect) {
            triggerW61MirrorSpotlight(blkM, actorM);
          } else {
            spawnSpinyEgg41(7760, 160, -60, -120);
            spawnSpinyEgg41(8140, 160, 60, -120);
            playSfx('bossWarn');
            activateNextW61Mirror(blkM ? blkM.mirrorIdx : -1);
            showToast(`🔦 答錯了（正解：${correctText}）！俊志主任空投巡夜刺刺蛋，快找下一座發光反光鏡磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossValve') {
          const blkV = quiz.blockRef;
          const actorV = quiz.actor || players[0];
          if (isCorrect) {
            triggerW62PipeFlush(blkV, actorV);
          } else {
            w6_2BossPipes.forEach((wp, wi) => {
              if (wi % 2 === 0) {
                bossAttacks.push({
                  kind: 'fire',
                  x: wp.x + wp.w * 0.5, y: GROUND_Y - wp.h - 14,
                  vx: (actorV && actorV.x < wp.x ? -1 : 1) * 260, vy: -180,
                  r: 17, life: 2.8, rot: 0, label: '💧'
                });
              }
            });
            playSfx('bossWarn');
            activateNextW62Valve(blkV ? blkV.valveIdx : -1);
            showToast(`💧 答錯了（正解：${correctText}）！水管噴出反擊水球，快找下一座發光閥門磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossCoil') {
          const blkC = quiz.blockRef;
          const actorC = quiz.actor || players[0];
          if (isCorrect) {
            triggerW63VoltOverload(blkC, actorC);
          } else {
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              bossAttacks.push(
                { kind: 'fire', x: bossRef.x - 40, y: GROUND_Y - 22, vx: -360, vy: 0, r: 19, life: 3.0, rot: 0, label: '⚡' },
                { kind: 'fire', x: bossRef.x + 40, y: GROUND_Y - 22, vx: 360,  vy: 0, r: 19, life: 3.0, rot: 0, label: '⚡' }
              );
            }
            playSfx('bossWarn');
            activateNextW63Coil(blkC ? blkC.coilIdx : -1);
            showToast(`⚡ 答錯了（正解：${correctText}）！俊志主任釋放雙向雷電震波，快找下一座發光避雷磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossAnvil') {
          const blkA = quiz.blockRef;
          const actorA = quiz.actor || players[0];
          if (isCorrect) {
            triggerW64MagnetAnvil(blkA, actorA);
          } else {
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              for (let k = 0; k < 4; k++) {
                bossAttacks.push({
                  kind: 'hammer',
                  x: bossRef.x - 32,
                  y: bossRef.y - bossRef.h * 0.72,
                  vx: -(180 + k * 70),
                  vy: -(520 + k * 45),
                  r: 17, life: 3.4, rot: 0
                });
              }
            }
            playSfx('bossWarn');
            activateNextW64Anvil(blkA ? blkA.anvilIdx : -1);
            showToast(`🔨 答錯了（正解：${correctText}）！俊志主任拋出 4 連鐵鎚雨，快閃避並頂另一座發光磁力鐵砧磚！`, 3400);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossWindFan') {
          const blkF = quiz.blockRef;
          const actorF = quiz.actor || players[0];
          if (isCorrect) {
            triggerW43WindFan(blkF, actorF);
          } else {
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🍄 催眠孢子大擴散！小心閃避！', '#c084fc');
              for (let k = 0; k < 6; k++) {
                const ang = (k / 6) * Math.PI * 2;
                bossAttacks.push({
                  kind: 'spore',
                  x: bossRef.x,
                  y: bossRef.y - bossRef.h * 0.55,
                  vx: Math.cos(ang) * 195,
                  vy: Math.sin(ang) * 145 - 60,
                  r: 15,
                  phase: k,
                  life: 4.0
                });
              }
            }
            playSfx('bossWarn');
            activateNextW43Fan(blkF ? blkF.fanIdx : -1);
            showToast(`🍄 答錯了（正解：${correctText}）！快踩彈性巨菇跳躍躲開紫色孢子，找下一座發光風扇磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossWarpJam') {
          const blkJ = quiz.blockRef;
          const actorJ = quiz.actor || players[0];
          if (isCorrect) {
            triggerW42WarpJam(blkJ, actorJ);
          } else {
            for (const wp of w4_2WarpPipes) {
              bossAttacks.push({ kind: 'chalk', x: wp.x + wp.w * 0.5, y: GROUND_Y - wp.h - 10, vx: (Math.random() - 0.5) * 260, vy: -420, r: 14, life: 3.0 });
            }
            const bDef = ENEMY_DEFS.buzzy;
            enemies.push({
              id: 'bz_' + Math.random().toString(36).slice(2),
              typeKey: 'buzzy', def: bDef,
              x: 7940, y: GROUND_Y - 84, vx: -bDef.speed, vy: -220,
              w: bDef.w, h: bDef.h, hp: 1, maxHp: 1,
              facing: -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
              animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
            });
            playSfx('bossWarn');
            activateNextW42Jam(blkJ ? blkJ.jamIdx : -1);
            showToast(`🌀 答錯了（正解：${correctText}）！三座傳送門噴出粉筆與黑甲蟲，快搭另一側電梯頂干擾磚！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossLightning') {
          const blkL = quiz.blockRef;
          const actorL = quiz.actor || players[0];
          if (isCorrect) {
            strikeW41BossCloud(blkL, actorL);
          } else {
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '☁️ 召雷失敗！刺刺蛋暴風雨降臨！', '#fb7185');
            }
            for (let k = -1; k <= 1; k++) {
              spawnSpinyEgg41((bossRef ? bossRef.x : 7950) + k * 70, (bossRef ? bossRef.y - 60 : 250), k * 90, -180);
            }
            playSfx('bossWarn');
            activateNextW41Lightning(blkL ? blkL.lightIdx : -1);
            showToast(`🌵 答錯了（正解：${correctText}）！小心刺刺蛋雨，快尋找下一個發光避雷磚！`, 3000);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossFrostSwitch') {
          const blkF = quiz.blockRef;
          const actorF = quiz.actor || players[0];
          if (isCorrect) {
            triggerW34FrostExtinguish(blkF, actorF);
          } else {
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 26, '🔥 滅火失敗！三段烈焰連發——！', '#fb7185');
            }
            [GROUND_Y - 36, GROUND_Y - 96, GROUND_Y - 156].forEach((fy, idx) => {
              bossAttacks.push({ kind: 'castleFire', x: BOSS_ARENA_MAX_X - 40, y: fy, vx: -360 - idx * 25, vy: 0, r: 16, life: 2.8 });
            });
            playSfx('bossWarn');
            activateNextW34Frost(blkF ? blkF.frostIdx : -1);
            showToast(`🔥 答錯了（正解：${correctText}）！小心三段烈焰，快尋找下一個發光冰霜磚！`, 3000);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossWeightQuiz') {
          const blkW = quiz.blockRef;
          const actorW = quiz.actor || players[0];
          if (isCorrect) {
            dropW33GoldenWeight(blkW, actorW);
          } else {
            w3_3TrialActive = false;
            w3_3WeightBlocks.forEach((b) => { b.weightActive = false; b.used = true; });
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              bossRef.scaleShield = false;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '⚖️ 分數不夠重！接招——紅粉筆彈幕！', '#fb7185');
              for (let k = -1; k <= 1; k++) {
                bossAttacks.push({ kind: 'chalk', x: bossRef.x, y: bossRef.y - bossRef.h * 0.65, vx: (actorW && actorW.x < bossRef.x ? -1 : 1) * 250 + k * 75, vy: -240, r: 14, life: 3.0 });
              }
            }
            playSfx('bossWarn');
            showToast(`⚖️ 答錯了（正解：${correctText}）！天平審判解除，小心紅粉筆並趁機踢紅烏龜殼反擊！`, 3200);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossStarCharge') {
          const blkStar = quiz.blockRef;
          const actorStar = quiz.actor || players[0];
          if (isCorrect) {
            grantW32BossStar(blkStar, actorStar);
          } else {
            w3_2StarCooldown = 6.5;
            if (blkStar) { blkStar.starReady = false; blkStar.used = true; }
            if (bossRef && !bossRef.dead && !bossRef.dying) {
              w3_2ChargeWindup = 0.55;
              w3_2ChargeDir = (actorStar && actorStar.x < bossRef.x) ? -1 : 1;
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 24, '🚀 答錯啦！鐵甲戰車加速衝鋒！', '#fb7185');
            }
            playSfx('bossWarn');
            showToast(`🚀 答錯了（正解：${correctText}）！快跳上兩側紅磚高台閃避戰車衝鋒！`, 3000);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossRevealStar') {
          const blkR = quiz.blockRef;
          const actorR = quiz.actor || players[0];
          if (isCorrect) {
            shatterW31ShadowClones(blkR, actorR);
          } else {
            // 答錯：場上所有紫色影分身齊射一輪旋轉鐵鎚！
            for (const m of enemies) {
              if (!m.dead && m.def.kind === 'shadowClone') {
                const dir = (actorR && actorR.x < m.x) ? -1 : 1;
                bossAttacks.push({ kind: 'hammer', x: m.x, y: m.y - m.h * 0.7, vx: dir * 240, vy: -520, r: 16, rot: 0, life: 3.0 });
                addFloatText(m.x, m.y - m.h - 20, '🔨 幻影鐵鎚！', '#e879f9');
              }
            }
            playSfx('bossWarn');
            // 換另一座顯影磚發光
            if (w3_1RevealBlocks.length > 0) {
              const curI = blkR ? blkR.revIdx : -1;
              const opts = w3_1RevealBlocks.map((_, i) => i).filter((i) => i !== curI);
              const nextI = opts.length ? opts[Math.floor(Math.random() * opts.length)] : 0;
              w3_1RevealBlocks.forEach((b, i) => { b.revealActive = (i === nextI); b.used = !b.revealActive; });
            }
            showToast(`🔨 答錯了（正解：${correctText}）！小心影分身丟出的鐵鎚，快找下一個發光星光磚！`, 3000);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossSealKey') {
          const blkS = quiz.blockRef;
          const actorS = quiz.actor || players[0];
          if (isCorrect) {
            breakOneW24SealLock(blkS, actorS);
          } else {
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '🔥 答錯了！烈焰噴發——！', '#fb7185');
            }
            bossAttacks.push({ kind: 'castleFire', x: BOSS_ARENA_MAX_X - 40, y: GROUND_Y - 40, vx: -380, vy: 0, r: 17, life: 2.8 });
            bossAttacks.push({ kind: 'castleFire', x: BOSS_ARENA_MAX_X - 40, y: GROUND_Y - 110, vx: -340, vy: 0, r: 17, life: 2.8 });
            playSfx('bossWarn');
            activateNextW24Seal(blkS ? blkS.sealIdx : -1);
            showToast(`🔥 答錯了（正解：${correctText}）！小心烈焰火球，快尋找下一個發光金鑰磚！`, 3000);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'bossCannon') {
          const blkC = quiz.blockRef;
          const actorC = quiz.actor || players[0];
          if (isCorrect) {
            fireSunflowerMegaCannon(blkC, actorC);
          } else {
            if (bossRef && !bossRef.dead) {
              addFloatText(bossRef.x, bossRef.y - bossRef.h - 28, '😂 答錯啦！接招——飛魚暴風雨！', '#fb7185');
            }
            for (let f = 0; f < 4; f++) {
              const fx = BOSS_ARENA_MIN_X + 120 + f * 220;
              spawnFlyingCheep(fx, (f % 2 === 0 ? 1 : -1) * 140, -980 - f * 35);
            }
            playSfx('bossWarn');
            activateNextW23Cannon(blkC ? blkC.cannonIdx : -1);
            showToast(`🐟 答錯了（正解：${correctText}）！小心海面躍出的飛魚暴風雨，快找下一座發光砲台！`, 3000);
          }
          updateHud();
          return;
        }

        if (quiz.source === 'midBossReward') {
          const actor = quiz.actor || players[0];
          if (isCorrect && actor) {
            score += 250;
            actor.energy = Math.min(100, actor.energy + 14);
            const randomItems = ['sunflower', 'fireflower', 'shield', 'star'];
            const pickedItem = randomItems[Math.floor(Math.random() * randomItems.length)];
            const itemLabels = {
              sunflower: '🌻 隨機獎勵：向日葵長大！',
              fireflower: '🔥 隨機獎勵：火焰花！',
              shield: '🛡️ 隨機獎勵：藍色護盾！',
              star: '⭐ 隨機獎勵：無敵星星！'
            };
            powerups.push({ type: pickedItem, x: actor.x, y: actor.y - actor.h - 48, vx: 0, vy: -220, r: 21 });
            addFloatText(actor.x, actor.y - 95, itemLabels[pickedItem], '#fde047');
            showToast(`🎉 答對了！獲得${itemLabels[pickedItem]}`);
          } else {
            showToast(`💡 沒關係！正確答案是「${correctText}」，繼續加油！`);
          }
          updateHud();
          if (midBossQuizQueue.length > 0) {
            const nextItem = midBossQuizQueue.shift();
            openQuiz('midBossReward', nextItem.enemy, nextItem.actor);
          }
          return;
        }

        const blk = quiz.blockRef;
        const actor = quiz.actor || players[0];
        if (blk) {
          blk.used = true;
          if (onlineCoop.inMatch && blk._syncIdx !== undefined) {
            broadcastCoopAction('blkHit', { idx: blk._syncIdx, used: true, broken: !!blk.broken, revealed: !!blk.revealed });
          }
        }

        if (isCorrect) {
          score += 150;
          const qGain = isBossActionMode() ? 30 : 12;
          if (actor) {
            actor.energy = Math.min(100, actor.energy + qGain);
            if (isBossActionMode()) {
              addFloatText(actor.x, actor.y - getPlayerDims(actor).h - 42, `⚡ 答對充能 +${qGain}%！`, '#fde047');
            }
          }
          spawnBlockReward(blk, actor);
        } else {
          if (blk) addFloatText(blk.x + blk.w / 2, blk.y - 12, `正解：${correctText}`, '#fb7185');
          showToast(`💡 記起來囉！正確答案是「${correctText}」`);
        }
        updateHud();
      }, delayMs);
    }

    function fireSunflowerMegaCannon(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7932);
      const by = blk ? blk.y : 432;
      score += 300;
      if (actor) actor.energy = Math.min(100, actor.energy + 14);
      playSfx('ult');
      shakeTime = 0.45;
      flashAlpha = 0.6;
      spawnParticles(bx, by - 12, '#fde047', 22, true);
      shockwaves.push({ x: bx, y: by, r: 16, maxR: 200, alpha: 0.95, color: '#facc15' });

      if (bossRef && !bossRef.dead && !bossRef.dying) {
        bossRef.shielded = false;
        w2_3ShieldBreakTimer = 4.5;
        bossRef.stunTimer = 3.2;
        bossRef.y = GROUND_Y;
        bossRef.vy = 0;
        shockwaves.push({ x: bossRef.x, y: bossRef.y - bossRef.h * 0.5, r: 24, maxR: 320, alpha: 1, color: '#facc15' });
        spawnParticles(bossRef.x, bossRef.y - bossRef.h * 0.5, '#facc15', 34, true);
        damageEnemy(bossRef, 6, '🌻 向日葵巨砲破防 -6！', actor);
        if (!bossRef.dead && !bossRef.dying) {
          showToast('💥 命中！金鐘罩碎裂並震暈 3.2 秒！快趁機連踩補刀，或等下座砲台發光！', 3200);
        }
      }
      activateNextW23Cannon(blk ? blk.cannonIdx : -1);
    }


    function grantW32BossStar(blk, actor = players[0]) {
      const bx = blk ? (blk.x + blk.w / 2) : (actor ? actor.x : 7932);
      const by = blk ? blk.y : 392;
      w3_2StarCooldown = 8.0;
      if (blk) { blk.starReady = false; blk.used = true; }
      score += 300;
      playSfx('powerup');
      flashAlpha = 0.55;
      spawnParticles(bx, by - 12, '#fde047', 26, true);
      shockwaves.push({ x: bx, y: by, r: 16, maxR: 220, alpha: 0.95, color: '#facc15' });
      for (const pl of getAlivePlayers()) {
        pl.starTimer = Math.max(pl.starTimer, 5.2);
        pl.invulnTimer = Math.max(pl.invulnTimer, 5.2);
        pl.energy = Math.min(100, pl.energy + 14);
        addFloatText(pl.x, pl.y - 88, '⭐ 無敵星衝刺 5 秒！快去撞爆鐵甲魔王！', '#fde047');
      }
      playStarMusic();
      showToast('⭐ 變身無敵星星！快衝去撞碎鐵甲魔鬼教頭（每次衝撞 -6 血）！', 3200);
    }

    function spawnBlockReward(blk, actor = players[0]) {
      if (!blk) return;
      const cx = blk.x + blk.w / 2;
      const cy = blk.y - 18;
      if (blk.pinataSupply && actor) {
        powerups.push({ type: 'fireflower', x: cx, y: cy - 16, vx: 0, vy: -220, r: 20 });
        actor.energy = Math.min(100, (actor.energy || 0) + 45);
        playSfx('powerup');
        addFloatText(cx, cy - 22, '🔥 火力補給！火焰花＋能量+45%！', '#fb923c');
        return;
      }
      if (typeof blk.relayLegIdx === 'number' && typeof relayState !== 'undefined') {
        relayState.turboTimer = 5.0;
        score += 250;
        playSfx('powerup');
        spawnParticles(cx, cy, '#38bdf8', 20, true);
        addFloatText(cx, cy - 24, '⚡ 答題衝刺！接力加速 5 秒！', '#4ade80');
        return;
      }
      if (blk.floorLavaCheer && typeof floorLavaState !== 'undefined') {
        floorLavaState.slowTimer = 3.5;
        for (const pl of getAlivePlayers()) { pl.hasShield = true; }
        score += 250;
        playSfx('powerup');
        addFloatText(cx, cy - 22, '❄️ 觀眾應援！全場降速 3.5s ＋ 補盾！', '#38bdf8');
        return;
      }
      if (blk.coinRushChest && typeof coinRushState !== 'undefined') {
        coinRushState.magnetTimer = 5.0; score += 250; playSfx('powerup');
        spawnParticles(cx, cy, '#fde047', 20, true);
        addFloatText(cx, cy - 22, '🧲 黃金磁鐵啟動 5 秒！全場吸幣！', '#4ade80');
        return;
      }
      if (blk.parkourBoost && actor) {
        actor.starTimer = Math.max(actor.starTimer || 0, 3.5);
        actor.invulnTimer = Math.max(actor.invulnTimer || 0, 3.5);
        coinCount += 3;
        score += 200;
        playSfx('powerup');
        addFloatText(cx, cy - 20, '⚡ 學霸捷徑！3.5 秒無敵極速衝刺！', '#fde047');
        return;
      }
      if (blk.givesStar) {
        playSfx('find');
        powerups.push({ type: 'star', x: cx, y: cy, vx: 115, vy: -260, r: 21 });
        addFloatText(cx, cy - 16, '⭐ 無敵星星出現！快追上去吃！', '#fde047');
        return;
      }
      const pState = actor ? actor.powerState : 0;

      const canDropBamboo = !!(currentStage >= 9 && actor && !actor.bambooDropUsed && !actor.hasBamboo);
      const canDropWing = !!(currentStage >= 5 && actor && !actor.wingDropUsed && !actor.hasWings && !actor.hasBamboo);
      const needSunflowerHeal = !!(actor && typeof actor.hp === 'number' && actor.maxHp > 0 && actor.hp < actor.maxHp * 0.72);
      if ((pState === 0 || needSunflowerHeal) && sunflowerSpawnsLeft > 0) {
        sunflowerSpawnsLeft--;
        playSfx('find');
        powerups.push({ type: 'sunflower', x: cx, y: cy, vx: 85, vy: -220, r: 20 });
        addFloatText(cx, cy - 16, `🌻 向日葵出現！(剩 ${sunflowerSpawnsLeft} 次)`, '#fde047');
      } else if (canDropBamboo && (pState >= 2 || fireFlowerSpawnsLeft <= 0 || actor.hasWings || Math.random() < 0.6)) {
        actor.bambooDropUsed = true;
        playSfx('find');
        powerups.push({ type: 'bamboo', x: cx, y: cy - 6, vx: 62, vy: -220, r: 22, floatTime: 0, bambooOwnerSlot: actor.slot });
        addFloatText(cx, cy - 20, '🚁 竹蜻蜓出現！(本局限定 1 次)', '#facc15');
      } else if (canDropWing && (pState >= 2 || fireFlowerSpawnsLeft <= 0 || Math.random() < 0.55)) {
        actor.wingDropUsed = true;
        playSfx('find');
        powerups.push({ type: 'wing', x: cx, y: cy - 6, vx: 68, vy: -230, r: 22, floatTime: 0, wingOwnerSlot: actor.slot });
        addFloatText(cx, cy - 20, '🪽 魔法翅膀出現！(本局限定 1 次)', '#38bdf8');
      } else if (pState === 1 && fireFlowerSpawnsLeft > 0) {
        fireFlowerSpawnsLeft--;
        playSfx('find');
        powerups.push({ type: 'fireflower', x: cx, y: cy, vx: 0, vy: -200, r: 20 });
        addFloatText(cx, cy - 16, '🔥 火焰花出現！(限量 1 次)', '#fb923c');
      } else if (actor && !actor.hasShield && pState >= 1) {
        playSfx('find');
        powerups.push({ type: 'shield', x: cx, y: cy, vx: 65, vy: -210, r: 20 });
        addFloatText(cx, cy - 16, '🛡️ 護盾向日葵出現！', '#38bdf8');
      } else {
        coinCount += 3;
        score += 200;
        if (actor) actor.energy = Math.min(100, actor.energy + 10);
        spawnParticles(cx, cy, '#facc15', 16, true);
        addFloatText(cx, cy - 16, '答對！🌻 金幣 +3 & 絕招能量！', '#fde047');
      }
    }

    /* ================================================================
       SECTION 8: 玩家動作、受擊降級、泡泡救援、大招與敵人傷害
       ================================================================ */
    function doJump(p = players[0]) {
      if (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) return; /* ch13 no jump */
      if (gameState !== 'playing' || !p || p.koPlaying || p.inBubble) return;
      // 🚜 12-2 駕駛裝甲車時：按 ↓＋跳 帥氣彈跳下車（車子留在原地，人繼續爬高台救人質！）
      if (p.inSlugVehicle && typeof dismountStage12Vehicle === 'function') {
        const pkV = playerKeys[p.slot] || {};
        const pjV = joyInputs[p.slot] || { y: 0 };
        if (pkV.down || pjV.y > 0.45) {
          dismountStage12Vehicle(p, false);
          return;
        }
      }
      // 🌴 魂斗羅模式（10-1 起）：站在高台上按住 ↓＋跳 可向下穿過單向平台！
      if (typeof isContraStage === 'function' && isContraStage() && p.onGround && p.y < GROUND_Y - 12) {
        const pkD = playerKeys[p.slot] || {};
        const pjD = joyInputs[p.slot] || { y: 0 };
        if (pkD.down || pjD.y > 0.45) {
          p.contraDropTimer = 0.24;
          p.y += 10;
          p.vy = 140;
          p.onGround = false;
          p.crouching = false;
          playSfx('jump');
          return;
        }
      }
      p.crouching = false;
      p.isHoldingJump = true;
      if (inUnderwaterSection) {
        p.vy = -315;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.swimStrokeTimer = 0.42;
        playSfx('swim');
        const d = getPlayerDims(p);
        for (let b = 0; b < 3; b++) {
          waterBubbles.push({
            x: p.x - camX + (Math.random() - 0.5) * 18,
            y: p.y - d.h * 0.65,
            r: 3 + Math.random() * 4,
            vy: 60 + Math.random() * 45,
            phase: Math.random() * Math.PI * 2,
            temp: true
          });
        }
        return;
      }
      const canGroundJump = p.onGround || p.coyoteTimer > 0;
      const jumpCosBonus = getPlayerCombatStats(p).jumpBonus || 0;
      if (canGroundJump) {
        p.vy = (p.hero.jumpVy || -675) - jumpCosBonus;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = Math.max(0, p.maxJumps - 1);
        if (p.hasWings) {
          p.wingFlapTimer = 0.28;
          p.wingHoldCd = 0.22;
        }
        playSfx('jump');
        spawnParticles(p.x, p.y, p.hasWings ? '#38bdf8' : '#e2e8f0', 6);
        if (p.cosmetics && p.cosmetics.back && !p.hasWings) {
          const bk = p.cosmetics.back;
          const dJ = getPlayerDims(p);
          const fCol = bk === 'back_starwing' ? '#fde047'
            : (bk === 'back_rainbow' ? '#38bdf8'
              : (bk === 'back_xmas' ? '#f87171' : '#fca5a5'));
          spawnParticles(p.x - dJ.w * 0.72, p.y - dJ.h * 0.76, fCol, 3, true);
          spawnParticles(p.x + dJ.w * 0.72, p.y - dJ.h * 0.76, '#ffffff', 3, true);
        }
      } else if (p.hasBamboo) {
        // 竹蜻蜓飛翔：空中按住跳躍即可平穩升空（受電力條控制）
        if ((p.bambooFuel ?? 0) > 4) {
          p.vy = Math.min(p.vy, -280);
          p.onGround = false;
          p.jumpBufferTimer = 0;
          p.bambooFlying = true;
          playSfx('bamboo');
          const bDims = getPlayerDims(p);
          spawnParticles(p.x, p.y - bDims.h - 10, '#fef08a', 4);
        } else {
          p.jumpBufferTimer = 0.12;
        }
      } else if (p.hasWings) {
        // 魔法翅膀飛翔：空中持續按跳躍即可拍翅升空
        p.vy = -445;
        p.onGround = false;
        p.jumpBufferTimer = 0;
        p.wingFlapTimer = 0.30;
        p.wingHoldCd = 0.22;
        playSfx('jump');
        const wDims = getPlayerDims(p);
        spawnParticles(p.x - p.facing * 10, p.y - wDims.h * 0.55, '#38bdf8', 5);
        spawnParticles(p.x + p.facing * 8, p.y - wDims.h * 0.45, '#bae6fd', 3);
      } else if (p.jumpsLeft > 0) {
        const dJump = p.hero.doubleJumpVy || -610;
        p.vy = p.hero.key === 'hero1' && p.jumpsLeft === 1 ? Math.round(dJump * 0.92) : dJump;
        p.onGround = false;
        p.jumpsLeft--;
        p.jumpBufferTimer = 0;
        playSfx('jump');
        spawnParticles(p.x, p.y, p.hero.key === 'hero1' ? '#38bdf8' : '#e2e8f0', 8);
        if (p.cosmetics && p.cosmetics.back && !p.hasWings) {
          const bk = p.cosmetics.back;
          const dJ = getPlayerDims(p);
          const fCol = bk === 'back_starwing' ? '#fde047'
            : (bk === 'back_rainbow' ? '#f472b6'
              : (bk === 'back_xmas' ? '#4ade80' : '#fca5a5'));
          spawnParticles(p.x - dJ.w * 0.8, p.y - dJ.h * 0.78, fCol, 4, true);
          spawnParticles(p.x + dJ.w * 0.8, p.y - dJ.h * 0.78, '#fde047', 4, true);
        }
      } else {
        // 落地前 0.12 秒內先按跳躍會自動緩衝起跳
        p.jumpBufferTimer = 0.12;
      }
    }

    function releaseJump(p = players[0]) {
      if (!p) return;
      p.isHoldingJump = false;
      if (inUnderwaterSection) return;
      // 瑪利歐長短跳手感：提早放開跳鍵可控制小跳高度
      if (p.vy < -280) {
        p.vy *= 0.58;
      }
    }


    // 🌴 第十章魂斗羅模式：8 方向瞄準射擊＋M/S/L/R 傳奇武器發射器（RPG 血條制・無限連射）
    function getContraAimVector(p) {
      const pk = playerKeys[p.slot] || {};
      const pj = joyInputs[p.slot] || { x: 0, y: 0 };
      const right = pk.right || pj.x > 0.32;
      const left  = pk.left  || pj.x < -0.32;
      const up    = pk.up    || pj.y < -0.35;
      const down  = pk.down  || pj.y > 0.38;
      let ax = right ? 1 : (left ? -1 : 0);
      let ay = up ? -1 : (down ? 1 : 0);
      // 站在地面趴下按 ↓ 時，改為低姿態水平射擊（還原魂斗羅經典趴射！）
      if (down && p.onGround && ax === 0) {
        ax = p.facing || 1;
        ay = 0;
      } else if (down && p.onGround && ax !== 0) {
        ay = 0;
      }
      if (ax === 0 && ay === 0) ax = p.facing || 1;
      const len = Math.hypot(ax, ay) || 1;
      return { ax: ax / len, ay: ay / len };
    }

    function getContraMuzzlePos(p) {
      const dims = getPlayerDims(p);
      const { ax, ay } = getContraAimVector(p);
      if (p && p.inSlugVehicle) {
        return {
          x: p.x + ax * 64,
          y: p.y - 68 + ay * 20
        };
      }
      return {
        x: p.x + ax * 34,
        y: p.y - (p.crouching ? dims.h * 0.34 : dims.h * 0.56) + ay * 22
      };
    }

    function fireContraWeapon(p, fromHeatLoop = false) {
      if (!p) return;
      const isLocalMain = !p.isRemote && (p === (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]));
      const useHeatSys = isLocalMain && (typeof weaponHeat !== 'undefined') && (typeof updateWeaponSystem === 'function');
      if (useHeatSys) {
        if (weaponHeat.isOverheated) return;
        if (!fromHeatLoop && weaponHeat.fireTimer > 0) return;
      } else if (p.fireCooldown > 0) {
        return;
      }
      const wType = (typeof contraState !== 'undefined' && contraState.weapon) ? contraState.weapon : 'N';
      const rapid = !!(typeof contraState !== 'undefined' && contraState.rapid);
      const dims = getPlayerDims(p);
      const { ax, ay } = getContraAimVector(p);
      const baseAng = Math.atan2(ay, ax);
      const speedMult = rapid ? 1.22 : 1.0;
      const cdMult = rapid ? 0.70 : 1.0;

      const isTank = !!p.inSlugVehicle;
      const muzX = isTank ? (p.x + ax * 64) : (p.x + ax * 30);
      const muzY = isTank ? (p.y - 68 + ay * 20) : (p.y - (p.crouching ? dims.h * 0.34 : dims.h * 0.56) + ay * 20);
      // 垂直於瞄準方向的單位向量（用於雙管偏移與機槍微錯落，支援 8 方向瞄準）
      const perpX = -ay;
      const perpY = ax;

      const pushShot = (ang, spd, r, dmgMult, color, kind, pierce = false, bulletStyle = null, perpOffset = 0) => {
        if (projectiles.length >= 64) projectiles.shift();
        const resolvedStyle = bulletStyle || (
          kind === 'L' ? 'laser' :
          kind === 'M' ? 'heavyMG' :
          kind === 'S' ? 'spread' : 'pellet'
        );
        projectiles.push({
          contraBullet: true,
          contraKind: kind,
          bulletStyle: resolvedStyle,
          owner: p,
          x: muzX + perpX * perpOffset,
          y: muzY + perpY * perpOffset,
          vx: Math.cos(ang) * spd * speedMult,
          vy: Math.sin(ang) * spd * speedMult,
          r,
          color,
          dmgMult,
          pierce,
          hitIds: new Set(),
          life: 1.55
        });
      };

      if (isTank) {
        // 🚜 裝甲車高速雙管藍色長條高能機槍連射！（保留 contraKind: 'M' 傷害判定）
        pushShot(baseAng - 0.035, 980, 10, 1.35, '#00c8ff', 'M', false, 'tankBlue', -7);
        pushShot(baseAng + 0.035, 980, 10, 1.35, '#38bdf8', 'M', false, 'tankBlue', 7);
        p.fireCooldown = 0.095;
        p.atkAnimTimer = 0.14;
        spawnParticles(muzX, muzY, '#38bdf8', 6, false);
        playSfx('fireball');
        return;
      }
      if (wType === 'S') {
        // 🔥 傳說五向散彈槍 (Spread Gun)
        const angles = [-0.46, -0.23, 0, 0.23, 0.46];
        angles.forEach((off) => pushShot(baseAng + off, 760, 10, 1.05, '#fb7185', 'S', false, 'spread', 0));
        p.fireCooldown = 0.24 * cdMult;
      } else if (wType === 'M') {
        // 💥 強化機關槍 (Heavy MG)：金色長條曳光彈，加入輕微垂直錯落更有連射感
        const mgJitter = (Math.random() - 0.5) * 7;
        pushShot(baseAng, 920, 9, 1.20, '#facc15', 'M', false, 'heavyMG', mgJitter);
        p.fireCooldown = 0.11 * cdMult;
      } else if (wType === 'L') {
        // ⚡ 貫穿雷射光束 (Piercing Laser)
        pushShot(baseAng, 1060, 13, 1.85, '#38bdf8', 'L', true, 'laser', 0);
        p.fireCooldown = 0.26 * cdMult;
      } else {
        // 🔫 原始脈衝槍 (Normal)：一顆一顆的豆粒
        pushShot(baseAng, 780, 7, 1.0, '#fef08a', 'N', false, 'pellet', 0);
        p.fireCooldown = 0.20 * cdMult;
      }

      p.atkAnimTimer = 0.16;
      spawnParticles(muzX, muzY, wType === 'L' ? '#7dd3fc' : (wType === 'S' ? '#fca5a5' : '#fde047'), 4, false);
      playSfx('fireball');
    }

    function doThrowGrenade(p = players[0]) {
      if (gameState !== 'playing' || !p || p.koPlaying || p.inBubble) return;
      if ((currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) && typeof triggerStage13Shockwave === 'function') { triggerStage13Shockwave(p); return; }
      if (currentStage < 45 || currentStage > 48) return;
      if (typeof contraState === 'undefined' || !contraState || !contraState.stage12 || !contraState.stage12.active) return;
      const s12 = contraState.stage12;
      if (!Array.isArray(s12.playerGrenades)) s12.playerGrenades = [];
      if ((p.grenadeCd || 0) > 0) return;

      const dir = p.facing >= 0 ? 1 : -1;
      const dims = getPlayerDims(p);

      if (p.inSlugVehicle) {
        const hasAmmo = (s12.grenades || 0) > 0;
        if (hasAmmo) s12.grenades = Math.max(0, s12.grenades - 1);
        p.grenadeCd = hasAmmo ? 0.55 : 1.35;
        s12.playerGrenades.push({
          kind: 'slugCannon',
          owner: p,
          x: p.x + dir * 102,
          y: p.y - 92,
          vx: dir * 560,
          vy: -250,
          r: 15,
          rot: 0,
          bounces: 0,
          life: 3.2
        });
        if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, 0.16);
        spawnParticles(p.x + dir * 60, p.y - 68, '#fde047', 12, true);
        playSfx('brick');
        addFloatText(p.x, p.y - 110, '🚀 裝甲主砲發射！', '#fde047');
        updateHud();
        return;
      }

      if ((s12.grenades || 0) <= 0) {
        addFloatText(p.x, p.y - dims.h - 14, '💣 手榴彈已用完！救人質或打木箱補充', '#fca5a5');
        playSfx('wrong');
        return;
      }
      s12.grenades = Math.max(0, s12.grenades - 1);
      p.grenadeCd = 0.42;
      p.atkAnimTimer = 0.22;
      s12.playerGrenades.push({
        kind: 'grenade',
        owner: p,
        x: p.x + dir * 24,
        y: p.y - dims.h * 0.68,
        vx: dir * 410 + (p.vx || 0) * 0.35,
        vy: -430,
        r: 12,
        rot: 0,
        bounces: 1,
        life: 3.0
      });
      playSfx('shell');
      updateHud();
    }

    function doAttack(p = players[0]) {
      if (gameState !== 'playing' || !p || p.koPlaying || p.inBubble) return;
      if ((currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) && typeof fireStage13Fighter === 'function') { fireStage13Fighter(p); return; }
      if (typeof isPkArenaStage === 'function' && isPkArenaStage() && typeof handlePkAttack === 'function') {
        handlePkAttack(p);
        return;
      }
      if (typeof isContraStage === 'function' && isContraStage()) {
        const isLocalMain = !p.isRemote && (p === (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]));
        if (isLocalMain && typeof updateWeaponSystem === 'function' && typeof getContraMuzzlePos === 'function') {
          // 單點走同一套 updateWeaponSystem 防狂點繞過
          updateWeaponSystem(0, true, getContraMuzzlePos(p), () => fireContraWeapon(p, true));
        } else {
          fireContraWeapon(p, false);
        }
        return;
      }

      if (p.carryingShell) {
        const sh = p.carryingShell;
        p.carryingShell = null;
        sh.shellState = 'sliding';
        sh.shellOwner = p;
        sh.vx = p.facing * 520;
        sh.x = p.x + p.facing * 42;
        sh.y = p.y;
        p.atkAnimTimer = 0.28;
        playSfx('shell');
        addFloatText(sh.x, sh.y - 36, '🐢 丟出烏龜殼！', '#4ade80');
        updateHud();
        return;
      }

      // 隨時可用的近距離普通攻擊（播放 atkr 動作＋前方光弧斬擊判定）
      let didMelee = false;
      if ((p.meleeCooldown || 0) <= 0) {
        performMeleeAttack(p);
        didMelee = true;
      }

      // 吃到火焰花後額外解鎖遠距離攻擊！
      if (p.powerState === 2 && p.fireCooldown <= 0) {
        if (countActiveFireShots(p) >= MAX_FIRE_SHOTS) {
          if (!didMelee) {
            p.fireCooldown = 0.20;
            addFloatText(p.x, p.y - getPlayerDims(p).h - 14, `🔥 最多同時 ${MAX_FIRE_SHOTS} 枚火焰！`, '#fb923c');
            syncFireAmmoBadge(p);
          }
          return;
        }
        p.fireCooldown = (HERO_WEAPONS[p.hero.key] && HERO_WEAPONS[p.hero.key].cd) || 0.28;
        p.atkAnimTimer = 0.26;
        spawnHeroProjectile(p, p.hero.key, p.x, p.y, p.facing, true);
        // 🔮 魔導系被動：星河連發（遠程機率雙發！）
        const atkSt = (typeof getPlayerCombatStats === 'function') ? getPlayerCombatStats(p) : null;
        if (atkSt && atkSt.doubleShotPct > 0 && Math.random() * 100 < atkSt.doubleShotPct) {
          const dsHeroKey = p.hero.key;
          const dsFacing = p.facing;
          addFloatText(p.x, p.y - getPlayerDims(p).h - 26, '🔮 星河連發！', '#d8b4fe');
          setTimeout(() => {
            if (gameState === 'playing' && p && !p.koPlaying) {
              spawnHeroProjectile(p, dsHeroKey, p.x + dsFacing * 10, p.y - 10, dsFacing, false);
            }
          }, 95);
        }
        syncFireAmmoBadge(p);
        if (p.hero.key !== 'hero2') playSfx('fireball');
        if (onlineCoop.inMatch && !p.isRemote) {
          broadcastCoopAction('fire', {
            x: Math.round(p.x),
            y: Math.round(p.y),
            f: p.facing,
            hk: p.hero.key
          });
        }
      }
    }

    function performMeleeAttack(p) {
      if (!p || p.koPlaying || p.inBubble) return;
      const dims = getPlayerDims(p);
      const dir = p.facing >= 0 ? 1 : -1;
      const stats = getPlayerCombatStats(p);
      p.meleeCooldown = 0.30;
      p.atkAnimTimer = 0.24;

      const reach = dims.w * 0.55 + 76;
      const slashCx = p.x + dir * (dims.w * 0.35 + 34);
      const slashCy = p.y - dims.h * 0.52;
      meleeSlashes.push({
        x: slashCx,
        y: slashCy,
        dir,
        r: 46 + (p.spTimer > 0 ? 22 : 0),
        color: p.hero.color || '#38bdf8',
        life: 0.18,
        maxLife: 0.18
      });
      playSfx('shell');

      // 1. 揮擊命中食人花
      for (const pp of piranhaPlants) {
        if (pp.dead || pp.rise <= 0.15) continue;
        const topY = pp.baseY - pp.h * pp.rise;
        const dx = (pp.x - p.x) * dir;
        if (dx >= -18 && dx <= reach + pp.w * 0.45 && pp.baseY > p.y - dims.h - 16 && topY < p.y + 12) {
          pp.dead = true;
          score += 200;
          p.energy = Math.min(100, p.energy + 6);
          playSfx('stomp');
          spawnParticles(pp.x, topY + 20, '#ef4444', 12, true);
          addFloatText(pp.x, topY, '⚔️ 斬除食人花 +200', '#fde047');
          updateHud();
        }
      }

      // 1.5 近戰彈反可反彈的能量球／小怪投擲物！
      for (let bi = bossAttacks.length - 1; bi >= 0; bi--) {
        const ba = bossAttacks[bi];
        if (!ba || ba.reflected || (!ba.reflectable && ba.kind !== 'reflectOrb' && ba.kind !== 'smallRock')) continue;
        const bdx = (ba.x - p.x) * dir;
        if (bdx >= -26 && bdx <= reach + (ba.r || 14) + 18 && Math.abs(ba.y - slashCy) < dims.h * 0.65 + (ba.r || 14)) {
          ba.reflected = true;
          ba.owner = p;
          ba.life = 2.4;
          let targetE = null, bestD = 900;
          for (const en of enemies) {
            if (!en || en.dead || en.dying || en.shellState === 'carried' || en.inWarpPipe) continue;
            const d = Math.hypot(en.x - ba.x, (en.y - en.h * 0.5) - ba.y);
            if (d < bestD) { bestD = d; targetE = en; }
          }
          if (targetE) {
            const ang = Math.atan2((targetE.y - targetE.h * 0.5) - ba.y, targetE.x - ba.x);
            ba.vx = Math.cos(ang) * 740;
            ba.vy = Math.sin(ang) * 740;
          } else {
            ba.vx = dir * 740;
            ba.vy = -40;
          }
          playSfx('shell');
          score += 150;
          p.energy = Math.min(100, (p.energy || 0) + 8);
          hitStopTimer = Math.max(hitStopTimer, 0.048);
          spawnParticles(ba.x, ba.y, '#fde047', 16, true);
          shockwaves.push({ x: ba.x, y: ba.y, r: 10, maxR: 84, alpha: 0.9, color: '#38bdf8' });
          addFloatText(ba.x, ba.y - 24, '⚔️✨ 完美彈反！+150', '#fde047');
          updateHud();
        }
      }

      // 2. 揮擊命中敵人與大魔王（依主角 ATK vs 敵人 DEF 與暴擊率結算）
      let hitCount = 0;
      for (const e of enemies) {
        if (e.dead || e.dying || e.shellState === 'carried' || e.inWarpPipe) continue;
        const dx = (e.x - p.x) * dir;
        const hitRangeX = reach + e.w * 0.52;
        const inY = e.y > p.y - dims.h - 22 && (e.y - e.h) < p.y + 14;
        if (dx >= -22 && dx <= hitRangeX && inY) {
          if (e.def.kind === 'shadowClone') {
            playSfx('wrong');
            addFloatText(e.x, e.y - e.h - 14, '👻 這是假分身！快頂發光星光磚！', '#e879f9');
            continue;
          }
          if (e.shellState === 'idle') {
            e.shellState = 'sliding';
            e.shellOwner = p;
            e.vx = dir * 520;
            playSfx('shell');
            addFloatText(e.x, e.y - 36, '⚔️ 擊飛龜殼！', '#4ade80');
            hitCount++;
            continue;
          }
          const eStats = ensureEnemyRpgStats(e);
          const { dmg, isCrit } = calcRpgDamage(stats.atk, eStats.def, stats.crit, stats.critMult || 1.55);
          const hitLbl = isCrit ? `💥 暴擊 -${dmg}!` : `⚔️ -${dmg}`;
          damageEnemy(e, 1, hitLbl, p, false, { rpgDmg: dmg, isCrit, source: 'melee' });
          spawnParticles(e.x - dir * (e.w * 0.3), e.y - e.h * 0.5, isCrit ? '#fde047' : (p.hero.color || '#38bdf8'), isCrit ? 14 : 8, true);
          if (e.def.tier !== 'boss' && !e.dead && !e.dying) {
            e.x += dir * 24;
            e.vy = Math.min(e.vy, -170);
          }
          p.energy = Math.min(100, p.energy + 4);
          hitCount++;
        }
      }
      if (hitCount > 0) {
        hitStopTimer = Math.max(hitStopTimer, 0.032);
        updateHud();
      }
    }

    function spawnHeroProjectile(owner, heroKey, x, y, facing, showText = false) {
      const dims = getPlayerDims(owner);
      const dir = facing >= 0 ? 1 : -1;
      if (heroKey === 'hero2') {
        // 小晴專屬天賦：六芒星魔法硬幣（自動鎖敵跳彈 2 次＋每第 3 發升級紫金暴擊巨幣＋擊殺額外掉金幣）
        if (owner) owner.coinShotCounter = (owner.coinShotCounter || 0) + 1;
        const isGiant = !!(owner && owner.coinShotCounter % 3 === 0);
        if (projectiles.length >= 45) projectiles.shift();
        projectiles.push({
          kind: 'magicCoin',
          fromFireFlower: true,
          isGiantCoin: isGiant,
          ricochetsLeft: 2,
          hitIds: new Set(),
          bonusDmg: isGiant ? 1 : 0,
          owner,
          x: x + dir * (dims.w * 0.58),
          y: y - dims.h * 0.62,
          vx: dir * (isGiant ? 685 : 615),
          vy: 0,
          r: isGiant ? 22 : 15,
          color: isGiant ? '#c084fc' : '#facc15',
          bounces: 4,
          life: FIRE_SHOT_LIFETIME,
          animTime: 0,
          pingStep: isGiant ? 2 : 0
        });
        playCoinPingSfx(isGiant ? 2 : 0);
        if (showText && isGiant) addFloatText(x, y - dims.h - 14, '🪙✨ 六芒星暴擊巨幣！', '#e879f9');
      } else if (heroKey === 'hero12') {
        // 翊（排球王牌）專屬天賦：高速彈地火焰排球（場上最多 3 枚・每枚維持 3 秒）
        projectiles.push({
          kind: 'fireball',
          isVolleyBall: true,
          fromFireFlower: true,
          owner,
          x: x + dir * (dims.w * 0.6),
          y: y - dims.h * 0.58,
          vx: dir * 585,
          vy: -175,
          r: 20,
          color: '#f97316',
          bounces: 6,
          life: FIRE_SHOT_LIFETIME,
          animTime: 0
        });
        if (showText) addFloatText(x, y - dims.h - 14, '🏐🔥 烈焰排球殺球！', '#fde047');
      } else if (heroKey === 'hero13') {
        // 宸（田徑飛毛腿）專屬天賦：遠程橢圓迴旋「蒼雷接力棒」（去回雙段貫穿，大招期間同步巨大化！）
        const isUltBoost = !!(owner && owner.spTimer > 0);
        if (owner) owner.batonShotIdx = (owner.batonShotIdx || 0) + 1;
        const arcSign = (owner && owner.batonShotIdx % 2 === 0) ? -1 : 1;
        const startX = x + dir * (dims.w * 0.45);
        const startY = y - dims.h * 0.56;
        projectiles.push({
          kind: 'laser',
          isRelayBaton: true,
          isGiantBaton: isUltBoost,
          clearsBossAttacks: isUltBoost,
          fromFireFlower: true,
          pierce: true,
          hitIds: new Set(),
          owner,
          dir,
          arcSign,
          anchorX: startX,
          anchorY: startY,
          rx: isUltBoost ? 275 : 240, // 總射程 2*rx = 550px（大招）/ 480px（一般）
          ry: isUltBoost ? 96 : 80,   // 橢圓垂直弧幅，同時掃蕩空中與地面敵人
          orbitTime: 0,
          orbitDur: isUltBoost ? 1.38 : 1.28,
          returnPhase: false,
          x: startX,
          y: startY,
          vx: dir * 820,
          vy: 0,
          r: isUltBoost ? 36 : 23,
          color: isUltBoost ? '#fde047' : '#38bdf8',
          bounces: 99,
          life: FIRE_SHOT_LIFETIME,
          animTime: 0
        });
        if (showText) addFloatText(x, y - dims.h - 14, isUltBoost ? '⚡🔥 巨大化蒼雷接力棒！' : '⚡ 蒼雷接力棒！', isUltBoost ? '#fde047' : '#7dd3fc');
      } else if (heroKey === 'hero14') {
        // 🧹 萁（魔法少女）專屬遠程武器：星光魔法掃帚（直線貫穿＋星塵波紋，大招期間巨大化並可清彈幕！）
        const isUltBoost = !!(owner && owner.spTimer > 0);
        const startX = x + dir * (dims.w * 0.52);
        const startY = y - dims.h * 0.56;
        projectiles.push({
          kind: 'laser',
          weaponKey: 'hero14',
          weaponMode: 'magicBroom',
          weaponCfg: HERO_WEAPONS.hero14,
          isMagicBroom: true,
          isGiantBroom: isUltBoost,
          clearsBossAttacks: isUltBoost,
          fromFireFlower: true,
          pierce: true,
          blockBullets: true,
          hitIds: new Set(),
          owner,
          dir,
          x: startX,
          y: startY,
          vx: dir * (isUltBoost ? 780 : 680),
          vy: 0,
          r: isUltBoost ? 38 : 24,
          color: '#facc15',
          bounces: 0,
          life: isUltBoost ? 2.6 : 2.1,
          age: 0,
          animTime: 0
        });
        if (showText) addFloatText(x, y - dims.h - 14, isUltBoost ? '🧹🌟 巨大彗星魔法掃帚！' : '🧹✨ 星光魔法掃帚！', '#fde047');
      } else {
        const cfg = HERO_WEAPONS[heroKey] || HERO_WEAPONS.hero1;
        const startX = x + dir * (dims.w * 0.56);
        const startY = y - dims.h * 0.58;
        const makeWeaponProj = (extra = {}) => ({
          kind: cfg.mode === 'arcBomb' ? 'fireball' : 'laser',
          weaponKey: heroKey,
          weaponMode: cfg.mode,
          weaponCfg: cfg,
          fromFireFlower: !extra.isTwin,
          pierce: !!cfg.pierce,
          breakShield: !!cfg.breakShield,
          blockBullets: !!cfg.blockBullets,
          hitIds: new Set(),
          owner,
          dir,
          originX: startX,
          originY: startY,
          x: startX,
          y: startY,
          vx: dir * cfg.speed,
          vy: cfg.vy || 0,
          r: cfg.r || 20,
          baseR: cfg.r || 20,
          scale: 1,
          color: cfg.color || '#facc15',
          bounces: 6,
          life: cfg.life || FIRE_SHOT_LIFETIME,
          age: 0,
          animTime: 0,
          returnPhase: false,
          hoverTimer: 0,
          tickTimer: 0,
          ...extra
        });

        if (cfg.mode === 'dualHelix') {
          projectiles.push(makeWeaponProj({ phaseOffset: 0 }));
          projectiles.push(makeWeaponProj({ phaseOffset: Math.PI, isTwin: true }));
        } else {
          projectiles.push(makeWeaponProj());
        }
        if (showText && cfg.label) addFloatText(x, y - dims.h - 14, cfg.label, cfg.color || '#fde047');
      }
    }

    function launchUltimateCutIn(p = players[0]) {
      if (!p || p.koPlaying || p.inBubble) return;
      p.energy = 0;
      p.ultCooldown = 22.0;
      gameState = 'cutin';
      cutIn.active = true;
      cutIn.actor = p;
      cutIn.timer = cutIn.duration;
      cutIn.petals = [];
      for (let i = 0; i < 24; i++) {
        cutIn.petals.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          vx: 160 + Math.random() * 260,
          vy: -40 + Math.random() * 80,
          r: 8 + Math.random() * 12,
          rot: Math.random() * Math.PI * 2
        });
      }
      if (heroUltAudios[p.hero.key]) {
        playHeroUltAudio(p.hero.key);
      } else {
        playSfx('ult');
        playHeroUltAudio(p.hero.key);
      }
      if (onlineCoop.inMatch && !p.isRemote) {
        broadcastCoopAction('ult', {
          x: Math.round(p.x),
          y: Math.round(p.y),
          f: p.facing,
          hk: p.hero.key,
          uname: p.hero.ultName
        });
      }
      updateBgmVolume();
      updateHud();
    }

    function doUltimate(p = players[0]) {
      if ((currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) && typeof triggerStage13Ultimate === 'function') { triggerStage13Ultimate(p); return; }
      if (gameState !== 'playing' || !p || p.koPlaying || p.inBubble) return;
      if (typeof isPkArenaStage === 'function' && isPkArenaStage() && typeof handlePkUltimate === 'function') {
        handlePkUltimate(p);
        return;
      }
      if (p.spTimer > 0) return;
      if (p.ultCooldown > 0) {
        showToast(`⏳ 絕招冷卻中，請再等 ${Math.ceil(p.ultCooldown)} 秒！`, 1500);
        return;
      }
      if (p.energy < 100) {
        showToast(`⚡ 絕招能量尚未集滿（目前 ${Math.floor(p.energy)}%）`, 1400);
        return;
      }
      if (isBossActionMode()) {
        launchUltimateCutIn(p);
        return;
      }
      openQuiz('ultAwaken', null, p);
    }

    function hurtPlayer(p, reason = '被敵人撞到了！', rawAtk = null) {
      if (!p || p.isRemote || p.quizShield || p.koPlaying || p.inBubble || p.invulnTimer > 0 || p.spTimer > 0 || p.starTimer > 0) return;

      // 🚜 12-2 駕駛裝甲車護甲吸收機制：優先扣裝甲耐久，歸零前自動彈跳下車＋2.2 秒無敵！
      if (p.inSlugVehicle && typeof contraState !== 'undefined' && contraState && contraState.stage12 && contraState.stage12.vehicle) {
        const veh = contraState.stage12.vehicle;
        if (veh.alive && !veh.destroyed) {
          veh.hp = Math.max(0, (veh.hp || 1) - 1);
          veh.flash = 0.24;
          p.invulnTimer = 1.15;
          shakeTime = Math.max(shakeTime, 0.26);
          playSfx('brick');
          spawnParticles(p.x, p.y - 46, '#facc15', 16, true);
          if (veh.hp <= 0) {
            if (typeof dismountStage12Vehicle === 'function') {
              dismountStage12Vehicle(p, true);
            } else {
              p.inSlugVehicle = false;
              p.vy = -620;
              p.invulnTimer = 2.2;
              veh.destroyed = true;
              veh.alive = false;
            }
          } else {
            addFloatText(p.x, p.y - 105, `🚜 裝甲擋傷！耐久剩 ${veh.hp}/${veh.maxHp}`, '#fde047');
          }
          updateHud();
          return;
        }
      }

      if (p.hasBamboo) {
        p.hasBamboo = false;
        p.bambooFlying = false;
        p.bambooFuel = 0;
        p.invulnTimer = 1.6;
        shakeTime = 0.22;
        playSfx('shrink');
        spawnParticles(p.x, p.y - 76, '#facc15', 18, true);
        spawnParticles(p.x, p.y - 76, '#fef08a', 12, true);
        addFloatText(p.x, p.y - 82, '🚁 竹蜻蜓受擊消散了！', '#fde047');
        updateHud();
        return;
      }

      if (p.hasWings) {
        p.hasWings = false;
        p.wingFlapTimer = 0;
        p.wingHoldCd = 0;
        p.invulnTimer = 1.6;
        shakeTime = 0.22;
        playSfx('shrink');
        spawnParticles(p.x, p.y - 52, '#38bdf8', 18, true);
        spawnParticles(p.x, p.y - 52, '#bae6fd', 12, true);
        addFloatText(p.x, p.y - 76, '🪽 魔法翅膀受擊消散了！', '#38bdf8');
        updateHud();
        return;
      }

      if (p.hasShield) {
        p.hasShield = false;
        p.invulnTimer = 1.4;
        shakeTime = 0.18;
        playSfx('shrink');
        addFloatText(p.x, p.y - 70, '🛡️ 護盾完美格擋！', '#38bdf8');
        updateHud();
        return;
      }

      // 動作 RPG 血條結算 ＋ 職業專屬防禦被動（遊俠幻影閃避／騎士聖殿減傷）
      const stats = getPlayerCombatStats(p);
      if (stats.dodgePct > 0 && Math.random() * 100 < stats.dodgePct) {
        p.invulnTimer = 0.75;
        playSfx('jump');
        spawnParticles(p.x, p.y - 48, '#4ade80', 14, true);
        addFloatText(p.x, p.y - 82, '🌪️ 幻影閃避！無傷！', '#86efac');
        return;
      }
      p.maxHp = stats.maxHp;
      if (p.hp === undefined || p.hp === null) p.hp = stats.maxHp;
      const chapter = Math.max(1, Math.min(MAX_CHAPTER, Math.ceil((currentStage || 1) / 4)));
      const incomingAtk = (typeof rawAtk === 'number' && rawAtk > 0) ? rawAtk : (16 + chapter * 3);
      let actualDmg = Math.max(3, Math.round(incomingAtk - stats.def * 0.75));
      // 🌴🤖 第 10 章（魂斗羅極限共鬥模式）：敵彈與雷射具備高破甲比例傷害，可透過「第10章戰術防具」大幅減傷！
      let activeCh10Armor = null;
      if (typeof isContraStage === 'function' && isContraStage()) {
        const minContraFloor = Math.max(78, Math.round(stats.maxHp * 0.24));
        const contraRaw = Math.round(incomingAtk * 1.95 - stats.def * 0.12);
        actualDmg = Math.max(minContraFloor, contraRaw);
        if (!p.isRemote && typeof getEquippedCh10Armor === 'function') {
          activeCh10Armor = getEquippedCh10Armor(currentStudent);
          if (activeCh10Armor && activeCh10Armor.dmgReducePct > 0) {
            actualDmg = Math.max(8, Math.round(actualDmg * (1 - activeCh10Armor.dmgReducePct / 100)));
            p.armorHitFlash = 0.40;
            addFloatText(p.x, p.y - 114, `${activeCh10Armor.icon} 裝甲減傷 -${activeCh10Armor.dmgReducePct}%`, activeCh10Armor.color || '#fde047');
          }
        }
      }
      if (stats.dmgReducePct > 0) {
        actualDmg = Math.max(2, Math.round(actualDmg * (1 - stats.dmgReducePct / 100)));
        addFloatText(p.x, p.y - 96, `🛡️ 聖殿減傷 -${stats.dmgReducePct}%`, '#7dd3fc');
      }
      p.hp = Math.max(0, Math.round(p.hp - actualDmg));
      if ((currentStage >= 45 && currentStage <= 48) && window.vipCam && typeof window.vipCam.onPlayerHurt === 'function') window.vipCam.onPlayerHurt();

      let downgradeMsg = '';
      let downgradeColor = '#fb7185';
      if (p.powerState >= 2) {
        // 火焰形態受擊：先消除火焰花遠程效果，退回變大形態
        p.powerState = 1;
        p.targetScale = SCALE_BIG;
        p.fireCooldown = 0;
        downgradeMsg = '｜🔥 火焰效果消失！';
        downgradeColor = '#fb923c';
        spawnParticles(p.x, p.y - getPlayerDims(p).h * 0.55, '#fb923c', 16, true);
      } else if (p.powerState === 1) {
        // 變大形態再受擊：縮小回小小形態
        p.powerState = 0;
        p.targetScale = SCALE_SMALL;
        downgradeMsg = '｜🌱 變小了！';
        downgradeColor = '#fde047';
        spawnParticles(p.x, p.y - getPlayerDims(p).h * 0.5, '#fde047', 14, true);
      } else {
        p.targetScale = SCALE_SMALL;
      }

      p.invulnTimer = 1.35 + ((activeCh10Armor && activeCh10Armor.invulnBonus) ? activeCh10Armor.invulnBonus : 0);
      shakeTime = 0.24;
      playSfx('shrink');
      spawnParticles(p.x, p.y - getPlayerDims(p).h * 0.5, '#ef4444', 12, true);
      addFloatText(p.x, p.y - getPlayerDims(p).h - 16, `💔 -${actualDmg} HP${downgradeMsg}`, downgradeColor);
      updateHud();

      if (p.hp <= 0) {
        triggerPlayerKO(p, reason);
      }
    }

    function triggerPlayerKO(p, reason) {
      if (!p || p.koPlaying || p.inBubble) return;
      p.carryingShell = null;

      // 雙人同機／2~4人連線模式：若還有存活隊友，進入飄浮泡泡救援狀態！
      const aliveAlly = players.find((other) => other !== p && !other.koPlaying && !other.inBubble && !other.disconnected);
      if ((gameMode === 2 || onlineCoop.inMatch) && aliveAlly) {
        p.inBubble = true;
        p.bubbleTimer = 6.0;
        p.powerState = 0;
        p.targetScale = SCALE_SMALL;
        p.visualScale = SCALE_SMALL;
        p.hasShield = false;
        p.hasWings = false;
        p.hasBamboo = false;
        p.bambooFlying = false;
        p.vx = 0;
        p.vy = 0;
        p.x = aliveAlly.x - aliveAlly.facing * 60;
        p.y = Math.max(180, aliveAlly.y - 100);
        playSfx('shrink');
        addFloatText(p.x, p.y - 40, `🫧 ${p.label} 進入泡泡！快碰他救援！`, '#7dd3fc');
        showToast(`🫧 ${p.label} ${p.hero.name} 進入救援泡泡！${aliveAlly.label} 碰一下即可救回！`);
        updateHud();
        return;
      }

      // 🪅 限時狂扁大魔王：倒地後需答題復活，復活血量由目前角色答對率決定！
      if (typeof isBossPinataStage === 'function' && isBossPinataStage() && (!onlineCoop.inMatch || !p.isRemote)) {
        p.hp = 0;
        p.vx = 0;
        p.vy = -180;
        p.koPlaying = true;
        p.quizShield = true;
        p.invulnTimer = 3.0;
        playSfx('bossWarn');
        addFloatText(p.x, p.y - 75, '😵 倒地了！答對題目即可復活！', '#fb7185');
        if (!activeQuiz && timeLeft > 1) {
          openQuiz('pinataRevive', null, p);
        }
        updateHud();
        return;
      }

      // 第 10 章起（10-1 ～ 11-1）專屬「路上答題復活」（路上限 1 次，與魔王房復活分開計算；答對依答對率給血，答錯每次 -15%，最多錯 3 次！）
      if (!bossArenaLocked && typeof isContraStage === 'function' && isContraStage() && !contraRoadReviveUsed && teacherSettings.quizEnabled && !activeQuiz && (!onlineCoop.inMatch || !p.isRemote)) {
        contraRoadReviveUsed = true;
        contraRoadReviveFails = 0;
        p._pendingKoReason = reason;
        p.hp = 1;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = Math.max(p.invulnTimer || 0, 2.5);
        if (p.y > GROUND_Y + 24 || (typeof isOverPit === 'function' && isOverPit(p.x))) {
          const spot = findSafeContraRoadSpot(p);
          p.x = spot.x;
          p.y = spot.y;
        }
        playSfx('bossWarn');
        openQuiz('contraRoadRevive', null, p);
        updateHud();
        return;
      }

      // 魔王房絕境奇蹟復活（每場限 1 次，答對 1 題立即 100% 滿血復活！）
      if (bossArenaLocked && !bossReviveUsed && teacherSettings.quizEnabled && !activeQuiz && (!onlineCoop.inMatch || !p.isRemote)) {
        bossReviveUsed = true;
        p._pendingKoReason = reason;
        p.hp = 1;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = Math.max(p.invulnTimer || 0, 2.0);
        // 若是掉入岩漿／深淵觸發，先安全拉回競技場地面，避免連線模式下下一幀重複觸發墜落 KO
        if (p.y > GROUND_Y + 24 || isOverPit(p.x)) {
          let safeX = Math.max(BOSS_ARENA_MIN_X + 75, Math.min(BOSS_ARENA_MAX_X - 75, p.x || (BOSS_ARENA_MIN_X + 110)));
          if (isOverPit(safeX)) {
            safeX = (castleBridge && castleBridge.intact) ? (castleBridge.x + 80) : (BOSS_ARENA_MIN_X + 95);
          }
          p.x = safeX;
          p.y = GROUND_Y - 12;
        }
        playSfx('bossWarn');
        openQuiz('bossRevive', null, p);
        updateHud();
        return;
      }

      // 單人模式或雙方皆倒下：觸發正式結束
      p.koPlaying = true;
      p.koTimer = 0.9;
      p.koReason = reason;
      p.vx = 0;
      p.vy = -260;
      for (const other of players) {
        if (other !== p && other.inBubble) {
          other.inBubble = false;
          other.koPlaying = true;
          other.koTimer = 0.9;
        }
      }
      playGameOverMusic();
      addFloatText(p.x, p.y - 60, '😵 ' + reason, '#fb7185');
    }

    function showEndModal(isWin, descText) {
      gameState = isWin ? 'win' : 'gameover';
      document.getElementById('endEmoji').textContent = isWin ? '🏆' : '😵';
      document.getElementById('endTitle').textContent = isWin ? '東勢國小保衛成功！' : '挑戰失敗！';
      document.getElementById('endDesc').textContent = descText;
      const partyRankEl = document.getElementById('endPartyRankBox');
      if (partyRankEl) { partyRankEl.style.display = 'none'; partyRankEl.innerHTML = ''; }
      document.getElementById('endScore').textContent = score;
      document.getElementById('endCoins').textContent = coinCount;
      document.getElementById('endTime').textContent = Math.max(0, Math.ceil(timeLeft)) + 's';

      const totalLimit = Number(teacherSettings.timeLimit || LEVEL_TIME_LIMIT);
      const elapsedSec = Number((totalLimit - Math.max(0, timeLeft)).toFixed(1));
      const acc = runQuizStats.total > 0 ? Math.round((runQuizStats.correct / runQuizStats.total) * 100) : 100;
      const coinMult = activeRunBuffs.doubleCoin ? 2 : 1;
      const earnedBankCoins = isWin ? (coinCount * coinMult) : 0;
      const heroNames = players.map((p) => p.hero.name).join('＋');
      lastRunSummary = {
        earnedBankCoins,
        coinMult,
        heroName: heroNames,
        mode: onlineCoop.inMatch ? `🌐 ${players.length}人連線組隊（房號 ${onlineCoop.roomCode}）` : (gameMode === 2 ? '橫向雙人合作' : '橫向單人冒險'),
        quizMode: selectedQuizMode,
        sec: elapsedSec,
        finished: !!isWin,
        pts: score,
        kos: coinCount,
        totalQ: runQuizStats.total,
        correctQ: runQuizStats.correct,
        wrongQ: runQuizStats.wrong,
        acc,
        wrongs: runQuizStats.wrongs.slice()
      };

      let carriedSavedLabels = [];
      if (isWin) {
        carriedSavedLabels = saveCarriedStageItems();
      } else {
        clearCarriedStageItems();
      }

      const sumEl = document.getElementById('endQuizSummary');
      if (sumEl) {
        const accStr = runQuizStats.total > 0
          ? `<b>${acc}%</b>（對 ${runQuizStats.correct} / 共 ${runQuizStats.total} 題）`
          : '<b>本局未作答</b>';
        const wrongHtml = runQuizStats.wrongs.length
          ? `<div style="color:#dc2626;margin-top:4px;">❌ 本局錯題：${runQuizStats.wrongs.map((w) => `${w.q}（正解：${w.a}）`).join('、')}</div>`
          : `<div style="color:#15803d;margin-top:4px;">✨ 太棒了，本局沒有錯題！</div>`;
        const coinBankHtml = isWin
          ? `<div style="color:#b45309;font-weight:900;margin-top:4px;">💰 過關入帳！本局存入錢包 <b>+${earnedBankCoins} 金幣</b>${coinMult > 1 ? '（🪙 雙倍金幣券生效！）' : ''}（可至商城購買開場道具）</div>`
          : `<div style="color:#64748b;margin-top:4px;">💡 尚未完成過關，本局蒐集的 ${coinCount} 枚金幣不計入商城錢包喔！</div>`;
        const coopRosterNames = onlineCoop.inMatch
          ? players.map((p) => `${p.label} ${escapeHtml(p.displayName || p.hero.name)}`).join('、')
          : '';
        const coopHtml = onlineCoop.inMatch
          ? (isWin
            ? `<div style="margin-top:6px;padding:7px 10px;border-radius:10px;background:#ecfeff;border:2px solid #0284c7;color:#0c4a6e;font-weight:900;">🌐 連線組隊全隊勝利（房號 ${onlineCoop.roomCode}）！<br><span style="font-size:12px;font-weight:800;">隊員：${coopRosterNames}<br>✨ 全隊所有人的個人帳號已各自獲得星等、金幣${currentStage < MAX_STAGE ? `並同步解鎖第 ${currentStage + 1} 關` : `並完成全 ${MAX_STAGE} 關大制霸`}！</span></div>`
            : `<div style="margin-top:6px;padding:6px 10px;border-radius:10px;background:#fff1f2;border:1.5px solid #fb7185;color:#9f1239;font-weight:800;">🌐 連線組隊（房號 ${onlineCoop.roomCode}）｜隊員：${coopRosterNames}</div>`)
          : '';
        const carryHtml = isWin
          ? (carriedSavedLabels.length
            ? `<div style="color:#0369a1;font-weight:900;margin-top:4px;">🎒 過關裝備已保存（下一關開局繼續使用）：<b>${carriedSavedLabels.join('、')}</b></div>`
            : '')
          : `<div style="color:#9f1239;font-size:12px;margin-top:4px;">💨 挑戰失敗，本局身上的暫時道具已清空。</div>`;
        sumEl.innerHTML = `<div>📊 耗時 <b>${elapsedSec} 秒</b> ｜ 答題正確率：${accStr}</div>${coinBankHtml}${carryHtml}${coopHtml}${wrongHtml}`;
      }
      const stEl = document.getElementById('saveStatus');
      if (stEl) stEl.textContent = '';

      // 5 顆星過關評比＋自動解鎖下一關＋自動記錄並同步學生遊玩歷程
      const starRes = calculateStageStars(isWin, score, coinCount, Math.max(0, timeLeft), runQuizStats);
      lastRunSummary.stage = currentStage;
      lastRunSummary.stars = starRes.stars;
      lastRunSummary.quizHistory = runQuizStats.history.slice();
      renderEndStarBox(isWin, starRes, currentStage);
      autoRecordStudentRun(lastRunSummary);
      if (onlineCoop.inMatch && isWin && onlineCoop.memberRef && currentStudent) {
        onlineCoop.memberRef.update({
          unlockedStage: Number(currentStudent.unlockedStage || 1),
          lastClearStage: currentStage
        }).catch(() => {});
      }

      const revBtn = document.getElementById('btnReviveCheckpoint');
      if (revBtn) {
        revBtn.style.display = (!isWin && activeCheckpoint && timeLeft > 10) ? 'inline-block' : 'none';
      }

      const nextBtn = document.getElementById('btnNextStage');
      if (nextBtn) {
        if (isWin && currentStage === 1) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '➡️ 進入第 2 關：地下秘道';
        } else if (isWin && currentStage === 2) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌲 進入第 3 關：樹頂高空';
        } else if (isWin && currentStage === 3) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🏰 進入第 4 關：魔王城堡最終決戰';
        } else if (isWin && currentStage === 4) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌱 進入第 5 關（2-1）：經典冒險';
        } else if (isWin && currentStage === 5) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌊 進入第 6 關（2-2）：深海珊瑚冒險';
        } else if (isWin && currentStage === 6) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🐟 進入第 7 關（2-3）：飛魚天空長橋';
        } else if (isWin && currentStage === 7) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🔥 進入第 8 關（2-4）：烈焰熔岩城堡';
        } else if (isWin && currentStage === 8) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌙 進入第 9 關（3-1）：星夜雪林';
        } else if (isWin && currentStage === 9) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '⚡ 進入第 10 關（3-2）：星夜狂奔';
        } else if (isWin && currentStage === 10) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '⚖️ 進入第 11 關（3-3）：高空天平樹梢';
        } else if (isWin && currentStage === 11) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🔥 進入第 12 關（3-4）：雙火棒熔岩堡';
        } else if (isWin && currentStage === 12) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '☁️ 進入第 13 關（4-1）：雲端刺龜草原';
        } else if (isWin && currentStage === 13) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌀 進入第 14 關（4-2）：地下黑甲秘道';
        } else if (isWin && currentStage === 14) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🍄 進入第 15 關（4-3）：巨菇天平高空';
        } else if (isWin && currentStage === 15) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🏰 進入第 16 關（4-4）：迷宮幻術城堡';
        } else if (isWin && currentStage === 16) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '💣 進入第 17 關（5-1）：砲彈雪原';
        } else if (isWin && currentStage === 17) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🦘 進入第 18 關（5-2）：彈簧鐵鎚雪原';
        } else if (isWin && currentStage === 18) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '✈️ 進入第 19 關（5-3）：砲彈樹頂高空';
        } else if (isWin && currentStage === 19) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🔥 進入第 20 關（5-4）：烈焰鐘擺城堡';
        } else if (isWin && currentStage === 20) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🔦 進入第 21 關（6-1）：星夜刺龜高台';
        } else if (isWin && currentStage === 21) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🟢 進入第 22 關（6-2）：星夜水管迷宮';
        } else if (isWin && currentStage === 22) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '❄️ 進入第 23 關（6-3）：星夜灰白高空';
        } else if (isWin && currentStage === 23) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🔨 進入第 24 關（6-4）：烈焰鐵鎚堡';
        } else if (isWin && currentStage === 24) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🚦 進入第 25 關（7-1）：砲彈鐵鎚城';
        } else if (isWin && currentStage === 25) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🫧 進入第 26 關（7-2）：深海珊瑚海';
        } else if (isWin && currentStage === 26) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🎣 進入第 27 關（7-3）：飛魚狂潮大橋';
        } else if (isWin && currentStage === 27) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🧭 進入第 28 關（7-4）：迷宮熔岩堡最終決戰';
        } else if (isWin && currentStage === 41) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🔥 進入第 42 關（11-2）：極地能源核心廠';
        } else if (isWin && currentStage === 42) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🚃 進入第 43 關（11-3）：冰原要塞・兵工機庫';
        } else if (isWin && currentStage === 43) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🧬 進入第 44 關（11-4）：異形巢穴・最終母巢核心';
        } else if (isWin && currentStage === 44) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌿 進入第 45 關（12-1）：叢林遺跡';
        } else if (isWin && currentStage === 45) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌉 進入第 46 關（12-2）：遺跡河道';
        } else if (isWin && currentStage === 46) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '📖 進入第 47 關（12-3）：遺跡核心・國語課本大魔王';
        } else if (isWin && currentStage === 47) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌋 進入第 48 關（12-4）：遺跡崩塌逃亡戰・最終突圍';
        } else if (isWin && currentStage === 48) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🌌 進入第 49 關（13-1）：隕石帶突圍戰・星際啟航';
        } else if (isWin && currentStage === 49) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '⚡ 進入第 50 關（13-2）：無重力太空廊道・硬核突圍';
        } else if (isWin && currentStage === 50) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '📐 進入第 51 關（13-3）：幾何能源核心室';
        } else if (isWin && currentStage === 51) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🚀 進入第 52 關（13-4）：零作業要塞・終極艦橋';
        } else if (isWin && currentStage === 52) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = '🐉 進入第 53 關（14-1）：時空裂縫・雲海魔導島';
        } else if (isWin && currentStage < MAX_STAGE) {
          nextBtn.style.display = 'inline-block';
          nextBtn.textContent = `➡️ 進入第 ${currentStage + 1} 關`;
        } else {
          nextBtn.style.display = 'none';
        }
      }
      if (isWin && currentStage === 1) {
        document.getElementById('endTitle').textContent = '🎉 第 1 關過關！';
        document.getElementById('endDesc').textContent = descText + ' 接下來潛入地下秘道迎戰巨大化魔鬼教頭吧！';
      } else if (isWin && currentStage === 2) {
        document.getElementById('endTitle').textContent = '🎉 第 2 關過關！';
        document.getElementById('endDesc').textContent = descText + ' 準備登上 World 1-3 樹頂高空迎接最終大亂鬥吧！';
      } else if (isWin && currentStage === 3) {
        document.getElementById('endTitle').textContent = '🎉 第 3 關過關！';
        document.getElementById('endDesc').textContent = descText + ' 最後一戰！踏入 World 1-4 魔王城堡與熔岩魔鬼教頭決一勝負！';
      } else if (isWin && currentStage === 4) {
        document.getElementById('endTitle').textContent = '🎉 第 4 關（1-4）大捷！';
        document.getElementById('endDesc').textContent = descText + ' 接下來挑戰 2-1 經典冒險與魔鬼教頭最終對決！';
      } else if (isWin && currentStage === 5) {
        document.getElementById('endTitle').textContent = '🎉 第 5 關（2-1）大捷！';
        document.getElementById('endDesc').textContent = descText + ' 戴上蛙鏡！準備潛入 World 2-2 深海珊瑚海吧！';
      } else if (isWin && currentStage === 6) {
        document.getElementById('endTitle').textContent = '🎉 第 6 關（2-2）深海大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏上 World 2-3 飛魚天空長橋，用黃金答題砲台轟爆魔鬼教頭！';
      } else if (isWin && currentStage === 7) {
        document.getElementById('endTitle').textContent = '🎉 第 7 關（2-3）飛魚大橋大捷！';
        document.getElementById('endDesc').textContent = descText + ' 最終魔王城堡 2-4 就在眼前！準備迎接三鎖封印斬斧戰吧！';
      } else if (isWin && currentStage === 8) {
        document.getElementById('endTitle').textContent = '🎉 第 8 關（2-4）烈焰城堡大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入 World 3-1 星夜雪林，挑戰鐵鎚兄弟與影分身魔鬼教頭！';
      } else if (isWin && currentStage === 9) {
        document.getElementById('endTitle').textContent = '🎉 第 9 關（3-1）星夜雪林大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入 World 3-2 星夜狂奔，挑戰龜殼保齡球與鐵甲戰車魔王！';
      } else if (isWin && currentStage === 10) {
        document.getElementById('endTitle').textContent = '🎉 第 10 關（3-2）星夜狂奔大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏上 World 3-3 高空天平樹梢，迎戰智慧紅烏龜與天平裁判魔鬼教頭！';
      } else if (isWin && currentStage === 11) {
        document.getElementById('endTitle').textContent = '🎉 第 11 關（3-3）天平樹梢大捷！';
        document.getElementById('endDesc').textContent = descText + ' 最終魔王城堡 3-4 就在眼前！準備迎接雙火棒門廊與冰霜滅火斬斧戰！';
      } else if (isWin && currentStage === 12) {
        document.getElementById('endTitle').textContent = '🎉 第 12 關（3-4）雙火棒熔岩堡大捷！';
        document.getElementById('endDesc').textContent = descText + ' 蘑菇女孩「煊」已解鎖！準備踏入 World 4-1 雲端刺龜草原！';
      } else if (isWin && currentStage === 13) {
        document.getElementById('endTitle').textContent = '🎉 第 13 關（4-1）雲端刺龜大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備潛入 World 4-2 地下黑甲秘道，挑戰防炎黑甲蟲與時空傳送門魔鬼教頭！';
      } else if (isWin && currentStage === 14) {
        document.getElementById('endTitle').textContent = '🎉 第 14 關（4-2）地下黑甲秘道大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏上 World 4-3 巨菇天平高空，挑戰橘紅巨菇與魔鬼教頭的迷霧孢子風暴！';
      } else if (isWin && currentStage === 15) {
        document.getElementById('endTitle').textContent = '🎉 第 15 關（4-3）巨菇天平大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入 World 4-4 迷宮幻術城堡，識破無限迴廊與魔鬼教頭的假斧頭幻影！';
      } else if (isWin && currentStage === 16) {
        document.getElementById('endTitle').textContent = '🎉 第 16 關（4-4）迷宮城堡大捷！';
        document.getElementById('endDesc').textContent = descText + ' 蘑菇女孩「芳」已解鎖！準備踏入第五章 World 5-1 砲彈雪原！';
      } else if (isWin && currentStage === 17) {
        document.getElementById('endTitle').textContent = '🎉 第 17 關（5-1）砲彈雪原大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入 World 5-2 彈簧鐵鎚雪原，挑戰超級大彈簧與鐵鎚彈跳王魔鬼教頭！';
      } else if (isWin && currentStage === 18) {
        document.getElementById('endTitle').textContent = '🎉 第 18 關（5-2）彈簧鐵鎚雪原大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏上 World 5-3 砲彈樹頂高空，在飛彈雨與移動踏板間迎戰空襲總司令魔鬼教頭！';
      } else if (isWin && currentStage === 19) {
        document.getElementById('endTitle').textContent = '🎉 第 19 關（5-3）砲彈樹頂大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入第五章最終關卡 World 5-4 烈焰鐘擺城堡，逆轉 12 連超長火棒決戰魔鬼教頭！';
      } else if (isWin && currentStage === 20) {
        document.getElementById('endTitle').textContent = '🎉 第 20 關（5-4）烈焰城堡大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入第六章 World 6-1 星夜刺龜高台，挑戰全新大魔王「俊志主任」！';
      } else if (isWin && currentStage === 21) {
        document.getElementById('endTitle').textContent = '🎉 第 21 關（6-1）星夜巡堂大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入 World 6-2 星夜水管迷宮，迎戰俊志主任的「水管奇襲＆高壓水柱反擊戰」！';
      } else if (isWin && currentStage === 22) {
        document.getElementById('endTitle').textContent = '🎉 第 22 關（6-2）星夜水管大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏上 World 6-3 星夜灰白高空，迎戰俊志主任的「雷霆彈跳＆磁暴避雷戰」！';
      } else if (isWin && currentStage === 23) {
        document.getElementById('endTitle').textContent = '🎉 第 23 關（6-3）星夜高空大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入第六章最終城堡 World 6-4「烈焰鐵鎚堡」，迎戰俊志主任的鐵鎚暴雨與磁力斬斧決戰！';
      } else if (isWin && currentStage === 24) {
        document.getElementById('endTitle').textContent = '🎉 第 24 關（6-4）烈焰鐵鎚堡大捷！';
        document.getElementById('endDesc').textContent = descText + ' 排球王牌「翊」已解鎖！準備踏入第七章 World 7-1「砲彈鐵鎚城」！';
      } else if (isWin && currentStage === 25) {
        document.getElementById('endTitle').textContent = '🎉 第 25 關（7-1）砲彈鐵鎚城大捷！';
        document.getElementById('endDesc').textContent = descText + ' 戴上蛙鏡！準備潛入 World 7-2 深海珊瑚海，迎戰俊志主任的「深海氣泡聲納戰」！';
      } else if (isWin && currentStage === 26) {
        document.getElementById('endTitle').textContent = '🎉 第 26 關（7-2）深海珊瑚海大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏上 World 7-3 飛魚狂潮大橋，用黃金飛魚扣殺與漁網燈塔挑戰俊志主任！';
      } else if (isWin && currentStage === 27) {
        document.getElementById('endTitle').textContent = '🎉 第 27 關（7-3）飛魚狂潮大橋大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備踏入第七章最終城堡 World 7-4「迷宮熔岩堡」，破解雙重無限迷宮迎戰俊志主任！';
      } else if (isWin && currentStage === 28) {
        document.getElementById('endTitle').textContent = '🏆 第七章 7-4 迷宮熔岩堡全制霸！';
        document.getElementById('endDesc').textContent = descText + ' 完美破解雙重無限迷宮與三層羅盤鎖，斬斷熔岩吊橋擊敗迷宮大魔導・俊志主任！';
      } else if (isWin && currentStage === 41) {
        document.getElementById('endTitle').textContent = '❄️ 第 41 關（11-1）冰原突擊大捷！';
        document.getElementById('endDesc').textContent = descText + ' 準備潛入 11-2 極地能源核心廠，突破火焰噴嘴與高壓雷射防線迎戰巨型重裝火焰機甲！';
      } else if (isWin && currentStage === 42) {
        document.getElementById('endTitle').textContent = '🔥 第 42 關（11-2）極地能源核心廠大捷！';
        document.getElementById('endDesc').textContent = descText + ' 成功擊毀巨型重裝火焰機甲！準備搭上高速礦車殺入 11-3 冰原要塞・兵工機庫！';
      } else if (isWin && currentStage === 43) {
        document.getElementById('endTitle').textContent = '🚃 第 43 關（11-3）冰原要塞・兵工機庫大捷！';
        document.getElementById('endDesc').textContent = descText + ' 成功轟爆機庫裝甲核心閘門、逼退雙魔王！第十一章最終決戰 11-4 就在眼前！';
      } else if (isWin && currentStage === 44) {
        document.getElementById('endTitle').textContent = '👑 第 44 關（11-4）第十一章・最終巢穴完全制霸！';
        document.getElementById('endDesc').textContent = descText + ' 徹底粉碎【🫀 異形母巢終極心臟】、把魔鬼教頭與俊志主任打得落荒而逃！向日葵班的英雄們完成了第十一章最熱血的大冒險！';
      } else if (isWin && currentStage === 45) {
        document.getElementById('endTitle').textContent = '🌿 第 45 關（12-1）叢林遺跡・完美制霸！';
        document.getElementById('endDesc').textContent = descText + ' 成功引爆油桶破防並擊毀【🚜 遺跡重裝叢林坦克】，準備挺進 12-2 遺跡河道・鐵橋突圍！';
      } else if (isWin && currentStage === 46) {
        document.getElementById('endTitle').textContent = '🌉 第 46 關（12-2）遺跡河道・鐵橋突圍大捷！';
        document.getElementById('endDesc').textContent = descText + ' 成功解救人質、駕駛裝甲車衝破鐵橋防線並擊墜【🚁 遺跡重裝武裝直升機】，準備直闖 12-3 遺跡核心迎戰國語課本大魔王！';
      } else if (isWin && currentStage === 47) {
        document.getElementById('endTitle').textContent = '📖 第 47 關（12-3）遺跡核心・國語課本大魔王完全封印！';
        document.getElementById('endDesc').textContent = descText + ' 成功蓋下金色「優」字通關封印大印！但遺跡突然開始劇烈崩塌——快跳上裝甲戰車展開 12-4 最終大逃亡！';
      } else if (isWin && currentStage === 48) {
        document.getElementById('endTitle').textContent = '🌋 第 48 關（12-4）遺跡崩塌大逃亡突圍成功！第十二章完！';
        document.getElementById('endDesc').textContent = descText + ' 為了寒假作業，向日葵英雄即將追擊雙魔王，邁向【🔥 第十三章・全新救援大冒險】！';
      } else if (isWin && currentStage === 49) {
        document.getElementById('endTitle').textContent = '🌌 第 49 關（13-1）星際隕石帶突圍大捷！';
        document.getElementById('endDesc').textContent = descText + ' 成功駕駛向日葵星際戰機擊毀【🛰️ 軌道攔截衛星・雙子砲台】，繼續朝星際秘密基地前進！';
      } else if (isWin && currentStage === 50) {
        document.getElementById('endTitle').textContent = '⚡ 第 50 關（13-2）無重力太空廊道突圍大捷！';
        document.getElementById('endDesc').textContent = descText + ' 成功擊破【🤖 零重力防衛核心・磁暴雙臂機甲】，準備挺進 13-3 幾何能源核心室！';
      } else if (isWin && currentStage === 51) {
        document.getElementById('endTitle').textContent = '📐 第 51 關（13-3）幾何能源核心室大捷！';
        document.getElementById('endDesc').textContent = descText + ' 成功擊破【💠 幾何能源總核・圓心角魔方矩陣】，離救出小武老師只差最後一步！';
      } else if (isWin && currentStage === 52) {
        document.getElementById('endTitle').textContent = '🚀 第十三章（13-4）星際要塞完全制霸！';
        document.getElementById('endDesc').textContent = descText;
      } else if (isWin && currentStage === 53) {
        document.getElementById('endTitle').textContent = '🐉 第 53 關（14-1）雲海魔導島・巨龍討伐大捷！';
        document.getElementById('endDesc').textContent = descText;
      }

      const coopTipEl = document.getElementById('coopEndWaitTip');
      const retryBtn = document.getElementById('btnRetry');
      const backBtn = document.getElementById('btnBackSelect');
      if (onlineCoop.inMatch) {
        if (onlineCoop.isHost) {
          if (nextBtn && nextBtn.style.display !== 'none') {
            nextBtn.textContent = '🌐 全隊' + nextBtn.textContent.replace(/^[^進]*進/, '進');
          }
          if (retryBtn) { retryBtn.style.display = 'inline-block'; retryBtn.textContent = '🌐 全隊重新挑戰'; }
          if (backBtn) backBtn.textContent = '🏠 全隊回組隊大廳';
          if (coopTipEl) {
            coopTipEl.style.display = 'block';
            coopTipEl.textContent = '👑 你是房主（1P）！點擊下方按鈕即可帶領全隊同步前往下一關、重玩或回到待機室！';
          }
        } else {
          if (nextBtn) nextBtn.style.display = 'none';
          if (retryBtn) retryBtn.style.display = 'none';
          if (revBtn) revBtn.style.display = 'none';
          if (backBtn) backBtn.textContent = '🚪 離開隊伍回主頁';
          if (coopTipEl) {
            coopTipEl.style.display = 'block';
            coopTipEl.textContent = '⏳ 等待房主（1P）按下「全隊進入下一關」或「重新挑戰」，你的平板會自動同步出發！';
          }
        }
      } else {
        if (retryBtn) { retryBtn.style.display = 'inline-block'; retryBtn.textContent = '🔄 重新挑戰'; }
        if (backBtn) backBtn.textContent = '🌻 更換英雄';
        if (coopTipEl) coopTipEl.style.display = 'none';
      }

      document.getElementById('endModal').style.display = 'flex';
    }

    function startStage2() {
      const nextSt = Math.min(MAX_STAGE, Math.max(1, Number(currentStage || 1) + 1));
      const isTeacherOrVipNext = teacherUnlocked || (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
      const stuUnlNext = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
      if (!onlineCoop.inMatch && !isTeacherOrVipNext && nextSt > stuUnlNext) {
        playSfx('wrong');
        showToast(`🔒 請先依序通關至第 ${stuUnlNext} 關，才能挑戰下一關！`, 2600);
        return;
      }
      if (onlineCoop.inMatch) {
        if (!onlineCoop.isHost) {
          showToast('⏳ 請等待房主（1P）帶領全隊進入下一關！', 2200);
          return;
        }
        hostStartOnlineCoopStage(nextSt);
        return;
      }
      currentStage = nextSt;
      renderStageSelectorUI();
      resetGame(true);
    }

    function reviveFromCheckpoint() {
      if (!activeCheckpoint) return;
      if (typeof resetWeaponHeat === 'function') resetWeaponHeat();
      clearCarriedStageItems();
      stopGameOverMusic();
      score = Math.max(0, score - 300);
      bossReviveUsed = false;
      contraRoadReviveUsed = false;
      contraRoadReviveFails = 0;
      bossAttacks = [];
      bulletBills = [];
      if (activeCheckpoint.x < BOSS_ARENA_MIN_X) {
        bossArenaLocked = false;
        bossIntroDone = false;
        document.getElementById('bossHpWrap').style.display = 'none';
      }
      if (currentStage === 6 || currentStage === 26) {
        inUnderwaterSection = !!activeCheckpoint.underwater;
      }
      if (currentStage === 26) {
        w7_2TideDir = -1;
        w7_2TideTimer = 6.0;
        w7_2BubbleCd = 1.8;
        w7_2BreakTimer = 0;
        w7_2SonarFxTimer = 0;
        if (bossRef && !bossRef.dead && !bossRef.dying) {
          bossRef.bubbleShield = true;
        }
      }
      if (currentStage === 27) {
        w7_3BreakTimer = 0;
        w7_3NetFxTimer = 0;
        w7_3GoldFishTimer = 1.6;
        w7_3BossFishTimer = 1.4;
        if (bossRef && !bossRef.dead && !bossRef.dying) {
          bossRef.galeShield = true;
        }
      }
      if (currentStage === 28) {
        w7_4BreakTimer = 0;
        w7_4CompassFxTimer = 0;
        w7_4Geysers = [];
        w7_4GeyserCd = 2.4;
        if (bossRef && !bossRef.dead && !bossRef.dying) {
          bossRef.labyrinthShield = true;
        }
      }
      if (currentStage === 25) {
        w7_1LightState = 'green';
        w7_1LightTimer = 5.0;
        w7_1LightWarn = 0;
        w7_1BreakTimer = 0;
        w7_1BellFxTimer = 0;
        if (bossRef && !bossRef.dead && !bossRef.dying) {
          bossRef.commandShield = true;
        }
        if (!bossPhase2) {
          billBlasters.forEach((bl) => {
            if (bl.arena && bl.tier === 'upper') bl.active = false;
          });
        }
      }
      players.forEach((p, idx) => {
        p.koPlaying = false;
        p.koTimer = 0;
        p.inBubble = false;
        p.bubbleTimer = 0;
        p.x = activeCheckpoint.x - idx * 46;
        p.y = activeCheckpoint.y || GROUND_Y;
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        p.jumpsLeft = p.maxJumps;
        p.powerState = 0;
        p.targetScale = SCALE_SMALL;
        p.visualScale = SCALE_SMALL;
        p.hasShield = p.hero.key === 'hero8';
        p.hasWings = false;
        p.wingFlapTimer = 0;
        p.wingHoldCd = 0;
        p.hasBamboo = false;
        p.bambooFlying = false;
        p.bambooFuel = 0;
        p.invulnTimer = 2.6;
        p.carryingShell = null;
        p.springSlamReady = false;
        p.sunflowerBuffTimer = 0;
        p.meleeCooldown = 0;
        p.headbuttCd = 0;
        p.regenTimer = 5.0;
        const revStats = getPlayerCombatStats(p);
        p.maxHp = revStats.maxHp;
        p.hp = revStats.maxHp;
      });
      camX = Math.max(0, Math.min(LEVEL_WIDTH - VIEW_W, activeCheckpoint.x - VIEW_W * 0.35));
      document.getElementById('endModal').style.display = 'none';
      gameState = 'playing';
      updateHud();
      playBgm();
      playSfx('checkpoint');
      spawnParticles(activeCheckpoint.x, GROUND_Y - 40, '#facc15', 22, true);
      showToast(`🚩 從「${activeCheckpoint.label}」原地復活！繼續衝刺！`);
    }

    function damageEnemy(e, dmg = 1, label = '', attacker = players[0], fromRemote = false, opts = null) {
      if (!e || e.dead || e.dying) return;
      const eStats = ensureEnemyRpgStats(e);
      if (e.shielded) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🛡️ 金鐘罩無敵！快頂發光砲台磚答題開砲！', '#fde047');
        return;
      }
      if (e.phantomShield) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '✨ 影分身幻影保護中！快頂發光星光磚答題破影！', '#e879f9');
        return;
      }
      if (e.scaleShield) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '⚖️ 天平審判無敵中！快跳上另一側天平盤頂黃金砝碼磚！', '#fde047');
        return;
      }
      if (e.cloudShield) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '☁️ 雷雲護體！快頂發光避雷磚答題召雷擊落！', '#7dd3fc');
        return;
      }
      if (e.cannonArmor && w5_1ArmorBreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🛡️ 防彈鐵甲保護中！快頂發光雷達磚反彈飛彈破甲！', '#7dd3fc');
        return;
      }
      if (e.hammerShield && w5_2SlamTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🔨 旋轉鐵鎚護盾！快踩大彈簧頂高空閃電磚破盾！', '#fde047');
        return;
      }
      if (e.windBarrier && w5_3WindBreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🌪️ 暴風氣流護盾！快搭移動踏板頂發光空襲信標破盾！', '#7dd3fc');
        return;
      }
      if (e.w94LavaShield && w9_4FreezeTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🌋 熔岩炎魔護盾！等熔岩漲潮時躍上高台撞開【❄️ 極凍洩洪閘門】冰封破盾！', '#7dd3fc');
        return;
      }
      if (e.w93TowerShield && w9_3BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🏰 藍天城樓護盾！踩【🟢 超級綠彈簧】飛上高空撞破【⚡ 破城重錘光球】灌籃破盾！', '#fde047');
        return;
      }
      if (e.w92LaserShield && w9_2BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🪞 水晶折射護盾！趁主任蓄力雷射時撞擊【🪞 水晶反光板】把雷射反射破盾！', '#f472b6');
        return;
      }
      if (e.w91PipeShield && w9_1BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '💦 夢幻水管護盾！快游向主任正對面的【🌟 黃金水壓閥門】衝撞或攻擊，把主任沖飛！', '#7dd3fc');
        return;
      }
      if (e.w84ElemShield && w8_4BreakTimer <= 0 && !w8_4FloodMode) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🛡️ 烈焰元素結界！頂發光【🌟 星光水晶】召喚萁救援，或趁【🌊 淹水模式】護盾短路猛攻！', '#fde047');
        return;
      }
      if (e.w83SteelSuit && w8_3BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🛡️ 鋼鐵西裝護盾！揮擊反彈【🌟 黃金鐵鎚】或鑽到腳下【頂紅磚震落】破防！', '#fde047');
        return;
      }
      if (e.clockArmor && w5_4ReverseTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🔥 過載熔岩護甲！快搭移動踏板頂發光齒輪磚逆轉火棒！', '#fde047');
        return;
      }
      if (e.nightPatrolShield && w6_1SpotlightTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🌑 暗夜巡堂護盾！快跳高台頂發光反光鏡磚反照破盾！', '#fde047');
        return;
      }
      if (e.pipePressureShield && w6_2FlushTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🟢 水壓防禦罩！快頂發光閥門磚答題用高壓水柱沖飛主任！', '#4ade80');
        return;
      }
      if (e.shockShield && w6_3OverloadTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '⚡ 磁暴防禦盾！快踩大彈簧頂發光避雷磚召雷破盾！', '#7dd3fc');
        return;
      }
      if (e.hammerForgeShield && w6_4MagnetTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🔥 熔岩鐵鎚結界！快頂發光磁力鐵砧磚反彈鐵鎚破盾！', '#fdba74');
        return;
      }
      if (e.commandShield && w7_1BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🚦 總司令護盾！快頂發光下課鐘磚反彈砲彈破盾！', '#4ade80');
        return;
      }
      if (e.bubbleShield && w7_2BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('swim');
        addFloatText(e.x, e.y - e.h - 14, '🫧 高壓水泡護盾！踩藍泡泡衝上高空頂聲納磚破盾！', '#38bdf8');
        return;
      }
      if (e.galeShield && w7_3BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('shell');
        addFloatText(e.x, e.y - e.h - 14, '🌊 海風護盾！踩「🌟 黃金飛魚」扣殺或頂發光漁網磚破盾！', '#fde047');
        return;
      }
      if (e.labyrinthShield && w7_4BreakTimer <= 0) {
        e.hitFlash = 0.14;
        playSfx('pipe');
        addFloatText(e.x, e.y - e.h - 14, '🧭 迷宮空間結界！依【1下→2中→3上】頂發光羅盤磚破盾！', '#e9d5ff');
        return;
      }
      const dCfg = getDifficultyConfig();
      const srcType = (opts && opts.source) || '';
      const isRangedHit = (srcType === 'ranged');
      const isMeleeHit = (srcType === 'melee');
      const isCounterStrike = !!(e.def.tier === 'boss' && e.flashRecoverTimer > 0 && (isMeleeHit || isRangedHit || !opts));

      // (A) 小怪／裝甲戰士正面舉盾格擋遠程攻擊（喬喬彩虹重砲正面破盾、繞背、踩頭、近戰或宸的接力棒回程背刺可破！）
      if (!fromRemote && e.hasFrontShield && isRangedHit && !(e.stunTimer > 0) && !(opts && (opts.fromBehind || opts.breakShield))) {
        e.hitFlash = 0.14;
        playSfx('shell');
        spawnParticles(e.x + (e.facing || 1) * (e.w * 0.45), e.y - e.h * 0.5, '#cbd5e1', 8, true);
        addFloatText(e.x, e.y - e.h - 14, '🛡️ 正面舉盾格擋！繞背或踩頭！', '#bae6fd');
        return;
      }
      if (!fromRemote && e.hasFrontShield && opts && opts.breakShield) {
        e.hasFrontShield = false;
        shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 12, maxR: 112, alpha: 0.9, color: '#ec4899' });
        spawnParticles(e.x, e.y - e.h * 0.5, '#f472b6', 14, true);
        addFloatText(e.x, e.y - e.h - 22, '🖍️💥 彩虹重砲轟碎護盾！', '#f472b6');
      }

      // (B) 中怪紫光反擊架式：期間硬砍會被震退格擋
      if (!fromRemote && e.def.tier === 'mid' && e.counterStanceTimer > 0 && (isMeleeHit || isRangedHit)) {
        e.hitFlash = 0.16;
        playSfx('shell');
        shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 12, maxR: 110, alpha: 0.9, color: '#c084fc' });
        addFloatText(e.x, e.y - e.h - 18, '💜 反擊架式格擋！等紫光消失！', '#e9d5ff');
        if (isMeleeHit && attacker && !attacker.koPlaying) {
          attacker.vx = (attacker.x < e.x ? -1 : 1) * 320;
          attacker.vy = Math.min(attacker.vy, -240);
        }
        return;
      }

      // (C) 魔鬼特訓大魔王・遠程適應反彈光盾：反彈遠程攻擊，逼玩家近身或踩頭
      if (!fromRemote && e.def.tier === 'boss' && e.rangedReflectTimer > 0 && isRangedHit && !isCounterStrike) {
        e.hitFlash = 0.14;
        playSfx('shell');
        spawnParticles(e.x, e.y - e.h * 0.5, '#e879f9', 12, true);
        addFloatText(e.x, e.y - e.h - 22, '🔮 遠程反彈力場！快近身或踩頭！', '#f0abfc');
        if (attacker && !attacker.koPlaying && bossAttacks.length < 48) {
          const ang = Math.atan2((attacker.y - 45) - (e.y - e.h * 0.55), attacker.x - e.x);
          bossAttacks.push({
            kind: 'reflectOrb', reflectable: true, attackerName: e.def.name,
            x: e.x + Math.cos(ang) * 46, y: e.y - e.h * 0.55,
            vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440,
            r: 15, life: 2.6
          });
        }
        return;
      }

      const isRpgCall = !!(opts && typeof opts.rpgDmg === 'number');
      let rpgDmg = isRpgCall
        ? Math.max(1, Math.round(opts.rpgDmg))
        : (e.def.tier === 'boss' ? Math.max(1, Math.round(dmg * 10)) : Math.max(1, Math.round(dmg * (eStats.rpgMaxHp / Math.max(1, e.maxHp)))));

      // (D) 識破大魔王「閃身步」落地破綻：1.8 倍暴擊反擊＋破防暈眩 2.5 秒！
      if (!fromRemote && isCounterStrike) {
        e.flashRecoverTimer = 0;
        e.stunTimer = Math.max(e.stunTimer || 0, 2.5);
        rpgDmg = Math.max(rpgDmg, Math.round(rpgDmg * 1.8));
        hitStopTimer = Math.max(hitStopTimer, 0.085);
        shakeTime = Math.max(shakeTime, 0.28);
        shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 22, maxR: 220, alpha: 0.95, color: '#fde047' });
        spawnParticles(e.x, e.y - e.h * 0.5, '#fde047', 22, true);
        addFloatText(e.x, e.y - e.h - 32, `💥 識破閃身步！破防暈眩 -${rpgDmg}!`, '#fde047');
        label = '';
      } else if (!fromRemote && e.def.tier === 'boss') {
        const isCh10StatBoss = !!(e.isCh10PlusStatBoss || srcType === 'contra' || Math.ceil(Number(currentStage || 1) / 4) >= 10);
        if (isCh10StatBoss) {
          const maxSingle = Math.max(80, Math.round(eStats.rpgMaxHp * 0.18));
          if (rpgDmg > maxSingle) rpgDmg = maxSingle;
          if (e.burstGuardTimer > 0) {
            rpgDmg = Math.max(4, Math.round(rpgDmg * 0.85));
          }
          e.burstGuardTimer = 0.08;
        } else {
          const maxSingle = Math.max(14, Math.round(eStats.rpgMaxHp * dCfg.bossHitCap));
          if (rpgDmg > maxSingle) rpgDmg = maxSingle;
          if (e.burstGuardTimer > 0 && dCfg.burstMit < 1) {
            rpgDmg = Math.max(4, Math.round(rpgDmg * dCfg.burstMit));
          }
          e.burstGuardTimer = 0.45;
        }
      }

      if (e.isPinata && typeof recordPinataDamage === 'function') {
        recordPinataDamage(rpgDmg, attacker);
      }
      e.rpgHp = Math.max(0, Math.round((e.rpgHp ?? eStats.rpgMaxHp) - rpgDmg));
      e.hp = e.rpgHp <= 0 ? 0 : Math.max(1, Math.ceil((e.rpgHp / Math.max(1, e.rpgMaxHp)) * e.maxHp));
      e.hitFlash = 0.22;
      playSfx('stomp');
      if (e.def && e.def.tier === 'boss' && attacker && !attacker.koPlaying && !(attacker.spTimer > 0)) {
        attacker.energy = Math.min(100, (attacker.energy || 0) + (isBossActionMode() ? 6 : 3));
      }
      if (isRpgCall && !label) {
        addFloatText(e.x, e.y - e.h - 14, opts.isCrit ? `💥 暴擊 -${rpgDmg}!` : `-${rpgDmg}`, opts.isCrit ? '#fde047' : '#ffffff');
      }
      if (onlineCoop.inMatch && !fromRemote && (e._syncIdx !== undefined || e === bossRef)) {
        broadcastCoopAction('eHit', {
          idx: e._syncIdx !== undefined ? e._syncIdx : -1,
          isBoss: e === bossRef,
          dmg: dmg,
          rpgDmg: rpgDmg,
          hpAfter: Math.max(0, e.hp),
          rpgHpAfter: Math.max(0, Math.round(e.rpgHp || 0)),
          label: label || ''
        });
      }

      // (F) 非致死受擊反制 AI：中怪半血紫光反擊架式 ／ 大魔王「閃身步」閃躲＆遠程適應盾
      if (!fromRemote && e.hp > 0 && !(e.stunTimer > 0)) {
        if (e.def.tier === 'mid' && dCfg.enableMidCounter && !e.midCounterUsed && e.rpgHp <= eStats.rpgMaxHp * 0.55) {
          e.midCounterUsed = true;
          e.counterStanceTimer = 1.25;
          shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 12, maxR: 120, alpha: 0.9, color: '#c084fc' });
          addFloatText(e.x, e.y - e.h - 24, '💜 紫光反擊架式！先停手！', '#e9d5ff');
        } else if (e.def.tier === 'boss' && bossArenaLocked) {
          e.hitBurstCount = (e.hitBurstCount || 0) + 1;
          e.rangedHitStreak = isRangedHit ? ((e.rangedHitStreak || 0) + 1) : 0;

          if (dCfg.enableRangedShield && e.rangedHitStreak >= 4 && !(e.rangedReflectTimer > 0)) {
            e.rangedHitStreak = 0;
            e.rangedReflectTimer = 2.2;
            shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 18, maxR: 170, alpha: 0.9, color: '#e879f9' });
            addFloatText(e.x, e.y - e.h - 30, '🔮 遠程適應力場！2秒內反彈遠攻！', '#f0abfc');
          } else if (
            dCfg.enableFlashStep &&
            !isCounterStrike &&
            (e.flashStepCd || 0) <= 0 &&
            e.onGround &&
            !e.hoverBoss && !e.cloudRider && !e.airAce &&
            ((e.hitBurstCount >= 3) || (dCfg.mode === 'demon' && isRangedHit && e.rangedHitStreak >= 2))
          ) {
            const oldX = e.x;
            const oldY = e.y;
            const atkRef = (attacker && !attacker.koPlaying) ? attacker : getNearestAlivePlayer(e.x);
            if (atkRef) {
              const behindDir = atkRef.x >= e.x ? 1 : -1;
              let newX = atkRef.x + behindDir * 175;
              if (newX < BOSS_ARENA_MIN_X + 75 || newX > BOSS_ARENA_MAX_X - 75) {
                newX = atkRef.x - behindDir * 175;
              }
              newX = Math.max(BOSS_ARENA_MIN_X + 75, Math.min(BOSS_ARENA_MAX_X - 75, newX));
              spawnParticles(oldX, oldY - e.h * 0.5, '#38bdf8', 18, true);
              shockwaves.push({ x: oldX, y: oldY - e.h * 0.5, r: 16, maxR: 130, alpha: 0.85, color: '#38bdf8' });
              if ((dCfg.enableShadowMine || bossPhase2) && bossAttacks.length < 48) {
                bossAttacks.push({
                  kind: 'shadowMine', attackerName: e.def.name,
                  x: oldX, y: GROUND_Y - 26, vx: 0, vy: 0,
                  r: 22, life: 1.45, maxLife: 1.45
                });
              }
              e.x = newX;
              e.facing = atkRef.x < e.x ? -1 : 1;
              e.vx = 0;
              e.hitBurstCount = 0;
              e.flashStepCd = bossPhase2 ? Math.max(2.6, dCfg.flashStepCd * 0.72) : dCfg.flashStepCd;
              e.flashRecoverTimer = 0.78;
              e.counterPending = true;
              e.attackCooldown = Math.max(0.82, e.attackCooldown || 0);
              spawnParticles(e.x, e.y - e.h * 0.5, '#fde047', 16, true);
              playSfx('pipe');
              addFloatText(e.x, e.y - e.h - 32, '⚡ 閃身步！抓緊 0.8 秒破綻反擊！', '#7dd3fc');
            }
          }
        }
      }

      if (e.hp <= 0) {
        score += e.def.score;
        const isGoldenKill = !!(e.goldenFish || (e.def && e.def.goldenFish));
        const gain = e.def.tier === 'boss' ? 20 : (isGoldenKill ? 15 : (e.def.tier === 'mid' ? 8 : 5));
        if (attacker) attacker.energy = Math.min(100, attacker.energy + gain);
        if (isGoldenKill) {
          coinCount += 5;
          spawnParticles(e.x, e.y - 20, '#fde047', 22, true);
          addFloatText(e.x, e.y - e.h - 24, '🌟 擊敗黃金泡泡魚！金幣 +5 能量 +15%', '#fde047');
          playSfx('coin');
        }
        else players.forEach((p) => { p.energy = Math.min(100, p.energy + gain); });

        // ⚡ 第一階段 RPG：擊敗怪物即時獲得經驗值（慢節奏耐玩曲線，依章節微幅成長）
        if (!fromRemote && typeof grantStudentExp === 'function' && !(typeof isPkArenaStage === 'function' && isPkArenaStage())) {
          const chMult = 1 + Math.floor(Math.max(0, (currentStage || 1) - 1) / 4) * 0.12;
          const baseExp = e.def.tier === 'boss' ? 180 : ((isGoldenKill || e.def.tier === 'mid' || e.typeKey === 'hammerBro') ? 30 : 12);
          const expGain = Math.round(baseExp * chMult);
          const expRes = grantStudentExp(expGain, { player: (attacker && !attacker.isRemote) ? attacker : (typeof getLocalPlayer === 'function' ? getLocalPlayer() : players[0]), forceCloud: e.def.tier === 'boss' });
          if (expRes && !expRes.leveledUp) {
            addFloatText(e.x, e.y - e.h - 30, `+${expGain} EXP`, '#38bdf8');
          }
        }
        // ⚔️ 狂戰系被動：暴擊吸血
        if (opts && opts.isCrit && attacker && !attacker.isRemote && typeof getPlayerCombatStats === 'function') {
          const aSt = getPlayerCombatStats(attacker);
          if (aSt.critHeal > 0) healPlayer(attacker, aSt.critHeal, `🔥 嗜血 +${aSt.critHeal}`);
        }
        addFloatText(e.x, e.y - e.h - 10, label || `+${e.def.score}`, '#fde047');
        spawnParticles(e.x, e.y - e.h / 2, e.def.color, e.def.tier === 'boss' ? 30 : 14, true);

        if (e.def.sheetKey && spriteCache.ko[e.def.sheetKey]) {
          e.dying = true;
          e.koTimer = 0.85;
          e.vx = 0;
          e.shellState = null;
        } else if (e.def.kind === 'goomba') {
          e.dying = true;
          e.squashTimer = 0.42;
          e.vx = 0;
        } else {
          e.dead = true;
        }

        if (e.def.tier === 'mid' && teacherSettings.quizEnabled) {
          if (bossArenaLocked && isBossActionMode()) {
            const rewardActor = attacker || getNearestAlivePlayer(e.x) || players[0];
            openQuiz('midBossReward', e, rewardActor);
          } else {
          const rewardActor = attacker || getNearestAlivePlayer(e.x) || players[0];
          if (gameState === 'playing' && !activeQuiz) {
            setTimeout(() => {
              if (gameState === 'playing' && !activeQuiz) {
                openQuiz('midBossReward', e, rewardActor);
              }
            }, 240);
          } else {
            midBossQuizQueue.push({ enemy: e, actor: rewardActor });
          }
          }
        }

        if (e.def.tier === 'boss') {
          bossIntroDone = true;
          bossArenaLocked = false;
          bossAttacks = [];
          document.getElementById('bossHpWrap').style.display = 'none';
          addFloatText(e.x, e.y - e.h - 42, '這就是向日葵班的實力嗎……貧僧甘拜下風！', '#fef08a');
          spawnParticles(BOSS_ARENA_MAX_X + 12, GROUND_Y - 120, '#fde047', 26, true);
          playSfx('win');
          if (currentStage === 8) {
            w2_4AxeLocks = 0;
            activateNextW24Seal(-1);
          }
          if (currentStage === 12) {
            w3_4FireWallLocks = 0;
          }
          if (currentStage === 16) {
            w4_4IllusionLocks = 0;
            shuffleW44Runes(-1);
          }
          if (currentStage === 20) {
            w5_4AxeLocks = 0;
          }
          if (currentStage === 24) {
            w6_4AxeLocks = 0;
          }
          if (currentStage === 28) {
            w7_4AxeLocks = 0;
            w7_4Geysers = [];
          }
          const bossLabelWin = (e.def && e.def.sheetKey === 'bigmonster2') ? '俊志主任' : '魔鬼教頭';
          showToast((isCastleStage())
            ? `🎉 ${bossLabelWin}倒下了！封印全數碎裂，快衝向右側斬斷金色斧頭通關吧！`
            : `🎉 成功打敗${bossLabelWin}！結界解除，快衝向階梯拉下國旗吧！`);
        }
      } else {
        addFloatText(e.x, e.y - e.h - 10, `剩 ${e.hp} 下！`, '#fb923c');
        if (e.def.tier === 'boss') {
          // 第 9 關（3-1）鐵鎚魔鬼教頭：血量降至 22 / 14 / 6 時發動【星夜影分身術】
          if (currentStage === 9 && !w3_1ClonePhase && w3_1CloneTriggers.length > 0 && e.hp <= w3_1CloneTriggers[0]) {
            w3_1CloneTriggers.shift();
            startW31ShadowClonePhase();
          }
          // 第 11 關（3-3）天平裁判魔鬼教頭：血量降至 24 / 16 / 8 時發動【成績天平壓頂】
          if (currentStage === 11 && !w3_3TrialActive && w3_3TrialTriggers.length > 0 && e.hp <= w3_3TrialTriggers[0]) {
            w3_3TrialTriggers.shift();
            startW33BalanceTrial();
          }
          // 第2關巨大化魔鬼教頭：每掉 10 格血（<=20 與 <=10）補刷「補給問號磚」
          if (currentStage >= 2 && !bossSupply20Spawned && e.hp <= 20) {
            bossSupply20Spawned = true;
            sunflowerSpawnsLeft = Math.max(1, sunflowerSpawnsLeft);
            blocks.push({ x: 7884, y: 264, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: -10, comeback: true });
            spawnParticles(7908, 336, '#fde047', 18, true);
            showToast('📦 上方出現「補給問號磚」，答題可補充道具！', 2800);
          }
          if (currentStage >= 2 && !bossSupply10Spawned && e.hp <= 10) {
            bossSupply10Spawned = true;
            sunflowerSpawnsLeft = Math.max(1, sunflowerSpawnsLeft);
            fireFlowerSpawnsLeft = Math.max(1, fireFlowerSpawnsLeft);
            blocks.push({ x: 7980, y: 264, w: BLOCK_SIZE, h: BLOCK_SIZE, type: 'qblock', used: false, broken: false, bumpY: -10, comeback: true });
            spawnParticles(8004, 336, '#fde047', 18, true);
            showToast('📦 最終補給問號磚出現！答題拿火焰花決戰吧！', 2800);
          }

          // 血條剩一半（HP <= 50%）觸發【🔥 狂暴模式】：ATK+30%、移速+28%、出招冷卻縮短 30%！
          const curBossRpg = Number(e.rpgHp ?? (e.hp * 10));
          const maxBossRpg = Math.max(1, Number(e.rpgMaxHp ?? (e.maxHp * 10)));
          const isHalfHp = (curBossRpg <= maxBossRpg * 0.5) || (e.hp <= Math.ceil(e.maxHp * 0.5));
          if (!bossPhase2 && isHalfHp) {
            bossPhase2 = true;
            bossSummonCd = 3.2;
            shakeTime = 0.58;
            flashAlpha = 0.78;
            playSfx('bossWarn');
            shockwaves.push({ x: e.x, y: e.y - e.h * 0.5, r: 26, maxR: 380, alpha: 1, color: '#ef4444' });
            spawnParticles(e.x, e.y - e.h * 0.5, '#ef4444', 32, true);
            spawnParticles(e.x, e.y - e.h * 0.5, '#fde047', 18, true);
            const berserkLine = (e.def && e.def.sheetKey === 'bigmonster2')
              ? '🔥 狂暴模式！俊志主任巡堂全速啟動！'
              : '🔥 狂暴模式！貧僧要全力改考卷了！';
            addFloatText(e.x, e.y - e.h - 52, berserkLine, '#fde047');
            showToast(`🔥 ${e.def.name} 血量低於 50%，進入【狂暴模式】！ATK+30%・移速與攻速大幅提升！`, 3400);
            if (currentStage === 1) {
              sunflowerSpawnsLeft = Math.max(1, sunflowerSpawnsLeft);
              blocks.push({
                x: 7932, y: 264, w: BLOCK_SIZE, h: BLOCK_SIZE,
                type: 'qblock', used: false, broken: false, bumpY: -10, comeback: true
              });
              spawnParticles(7956, 336, '#fde047', 20, true);
            }
            if (currentStage === 17) {
              billBlasters.forEach((bl) => {
                if (bl.arena && bl.tier === 'upper') {
                  bl.active = true;
                  bl.animState = 'smoke';
                  bl.animTimer = 0.25;
                  spawnParticles(bl.x + bl.w * 0.5, bl.y + bl.h * 0.5, '#cbd5e1', 18, true);
                  // 避免玩家剛好站在上層砲台生成處被卡住
                  for (const pl of players) {
                    if (pl && pl.x > bl.x - 24 && pl.x < bl.x + bl.w + 24 && pl.y > bl.y && pl.y - 90 < bl.y + bl.h) {
                      pl.x = bl.dir > 0 ? (bl.x + bl.w + 38) : (bl.x - 38);
                    }
                  }
                }
              });
              showToast('💣 魔鬼教頭暴走二階段！雙層黑鐵砲台啟動，上下交錯齊射！', 3600);
            } else if (currentStage === 18) {
              const bzDef = ENEMY_DEFS.buzzy;
              [7680, 8180].forEach((bx, bi) => {
                enemies.push({
                  id: 'w52_bz_' + bi + '_' + Math.random().toString(36).slice(2),
                  typeKey: 'buzzy', def: bzDef, x: bx, y: 260,
                  vx: bi === 0 ? bzDef.speed : -bzDef.speed, vy: 0,
                  w: bzDef.w, h: bzDef.h, hp: 1, maxHp: 1,
                  facing: bi === 0 ? 1 : -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
                  animTime: 0, baseY: GROUND_Y, shellState: null, shellSpin: 0
                });
                spawnParticles(bx, 260, '#fde047', 16, true);
              });
              showToast('🔨 鐵鎚彈跳王暴走二階段！空降防炎黑甲蟲，可踩踢黑甲殼或繼續大彈簧扣殺！', 3600);
            } else if (currentStage === 19) {
              const ptDef = ENEMY_DEFS.small4;
              [7640, 8220].forEach((px, pi) => {
                enemies.push({
                  id: 'w53_pt_' + pi + '_' + Math.random().toString(36).slice(2),
                  typeKey: 'small4', def: ptDef, x: px, y: 310,
                  vx: 0, vy: 0, w: ptDef.w, h: ptDef.h, hp: 1, maxHp: 1,
                  facing: pi === 0 ? 1 : -1, dead: false, dying: false, koTimer: 0, squashTimer: 0, hitFlash: 0,
                  animTime: pi * 1.5, baseY: 310, shellState: null, shellSpin: 0, verticalFloat: true
                });
                spawnParticles(px, 310, '#38bdf8', 16, true);
              });
              showToast('✈️ 空襲總司令暴走二階段！雙向砲彈雨＋飛天龜支援，破盾後快連踩砲彈反彈轟炸！', 3600);
            } else if (currentStage === 20) {
              fireBars.push({ cx: 7932, cy: 380, count: 10, spacing: 22, angle: 3.54, speed: 1.55, mounted: 'ceiling', clockBar: true });
              spawnParticles(7932, 380, '#f97316', 26, true);
              showToast('🔥 烈焰鐘擺大帝暴走二階段！十字雙指針火棒啟動，逆轉齒輪磚可雙重反斬！', 3600);
            } else if (currentStage === 21) {
              spawnParticles(e.x, e.y - 80, '#f59e0b', 28, true);
              showToast('🔦 俊志主任暴走二階段！雙向交叉巡堂探照燈啟動，被紅光掃到記得立刻蹲下不動！', 3800);
            } else if (currentStage === 22) {
              spawnParticles(e.x, e.y - 80, '#22c55e', 28, true);
              showToast('💦 俊志主任暴走二階段！水管連環閃現加速，突襲升級為雙重高壓水球連射！', 3800);
            } else if (currentStage === 23) {
              spawnParticles(e.x, e.y - 80, '#38bdf8', 28, true);
              showToast('⚡ 俊志主任暴走二階段！雷霆震地連跳加速並釋放雙層磁暴衝擊波，善用大彈簧高空閃避！', 3800);
            } else if (currentStage === 24) {
              spawnParticles(e.x, e.y - 80, '#f97316', 28, true);
              showToast('🔨 俊志主任暴走二階段！6-4 經典五連鐵鎚暴雨＋烈焰火球齊發，快頂磁力鐵砧磚反砸回去！', 3800);
            } else if (currentStage === 25) {
              billBlasters.forEach((bl) => {
                if (bl.arena && bl.tier === 'upper') bl.active = true;
              });
              spawnParticles(e.x, e.y - 80, '#4ade80', 30, true);
              showToast('🚦 俊志主任暴走二階段！左右雙層四砲台全開＋紅綠燈節拍加速！紅燈別動，綠燈快頂下課鐘反彈！', 4000);
            } else if (currentStage === 26) {
              spawnParticles(e.x, e.y - 80, '#38bdf8', 30, true);
              showToast('🌊 俊志主任暴走二階段【怒海狂濤】！五連氣泡陣＋潮汐加速切換，踩藍泡空中漫步衝頂聲納磚！', 4000);
            } else if (currentStage === 27) {
              spawnParticles(e.x, e.y - 80, '#facc15', 32, true);
              showToast('🎣 俊志主任暴走二階段【萬魚齊躍・海嘯特訓】！雙向飛魚狂潮＋更多黃金飛魚躍出，快連環空中扣殺！', 4000);
            } else if (currentStage === 28) {
              spawnParticles(e.x, e.y - 80, '#c084fc', 34, true);
              showToast('🧭 俊志主任暴走二階段【終極迷宮・雙火柱爆發】！雙道熔岩預告火柱＋三連鐵鎚齊發，快搶頂發光羅盤磚！', 4200);
            } else {
              showToast('🔥 魔鬼教頭進入暴走二階段！攻擊速度全面提升！', 3400);
            }
          }
          if (bossPhase2 && !e._phase2AnimPlayed) {
            e._phase2AnimPlayed = true;
            triggerBossAnim(e, 'super', 0.9);
          }
          updateBossHud();
          if (!bossUltUsed && !e.isContraWallBoss && e.x > BOSS_ARENA_MIN_X + 30 && e.x < BOSS_ARENA_MAX_X - 20) {
            e.attackCooldown = Math.min(e.attackCooldown || 1.2, 0.28);
            e.counterPending = true;
            const counterTxt = (e.def && e.def.sheetKey === 'bigmonster2') ? '⚡ 主任反擊！' : '⚡ 貧僧反擊！';
            addFloatText(e.x, e.y - e.h - 36, counterTxt, '#f87171');
          }
        }
      }
      updateHud();
    }

    function hitBlockFromBelow(blk, actor = players[0]) {
      if (blk.broken) return;
      blk.bumpY = -12;

      // 🌟 Stage 32 (8-4) 方案 A：頂破發光「星光封印水晶」召喚主角 14「萁」騎掃帚降下彗星旋風星光雨！
      if (currentStage === 32 && blk.w84Crystal && bossRef && !bossRef.dead && !bossRef.dying) {
        if (blk.crystalIdx !== w8_4ActiveCrystalIdx) {
          playSfx('shell');
          addFloatText(blk.x + blk.w * 0.5, blk.y - 16, '✨ 請頂目前發光的那一顆星光水晶！', '#fde047');
          return;
        }
        w8_4AxeLocks = Math.max(0, w8_4AxeLocks - 1);
        w8_4ActiveCrystalIdx = (w8_4ActiveCrystalIdx + 1) % 3;
        w8_4BreakTimer = 4.5;
        w8_4AssistFxTimer = 2.4;
        w8_4AssistX = 7460;
        bossRef.w84ElemShield = false;
        bossRef.stunTimer = Math.max(bossRef.stunTimer || 0, 3.6);
        bossAttacks = [];
        playSfx('ult');
        shakeTime = Math.max(shakeTime, 0.52);
        flashAlpha = Math.max(flashAlpha, 0.65);
        shockwaves.push({ x: bossRef.x, y: bossRef.y - bossRef.h * 0.5, r: 22, maxR: 380, alpha: 0.95, color: '#fde047' });
        spawnParticles(bossRef.x, bossRef.y - bossRef.h * 0.5, '#fde047', 30, true);
        if (actor) actor.energy = Math.min(100, (actor.energy || 0) + 25);
        damageEnemy(bossRef, 8, '🧹🌟 萁・彗星旋風星光雨 -8！', actor || players[0]);
        if (w8_4AxeLocks <= 0) {
          showToast('🧹🌟 3 顆星光水晶全數解封！金色斧頭鎖鏈已徹底粉碎，快衝過吊橋斬斧救出「萁」！', 3800);
        } else {
          showToast(`🧹🌟 主角 14「萁」騎掃帚降臨支援！轟碎元素結界並解開 1 道鎖鏈（剩餘 ${w8_4AxeLocks} 道）！`, 3400);
        }
        return;
      }

      // 🧱 Stage 31 (8-3) 方案 B：頂中俊志主任腳下的雙層紅磚 → 直接把主任震飛翻肚摔落地面並破盾暈眩！
      if (currentStage === 31 && blk.w83BossBrick && bossRef && !bossRef.dead && !bossRef.dying && bossRef.w83SteelSuit && w8_3BreakTimer <= 0) {
        const bCx = blk.x + blk.w * 0.5;
        if (Math.abs(bossRef.x - bCx) < 92 && Math.abs(bossRef.y - blk.y) < 34) {
          w8_3BreakTimer = 4.0;
          bossRef.w83SteelSuit = false;
          bossRef.stunTimer = 4.0;
          bossRef.vy = -420;
          bossRef.vx = (bossRef.x < bCx ? -1 : 1) * 180;
          bossRef.onGround = false;
          playSfx('ult');
          shakeTime = Math.max(shakeTime, 0.42);
          flashAlpha = Math.max(flashAlpha, 0.55);
          shockwaves.push({ x: bossRef.x, y: blk.y, r: 18, maxR: 280, alpha: 0.95, color: '#fb923c' });
          spawnParticles(bossRef.x, blk.y - 10, '#fde047', 24, true);
          if (actor) actor.energy = Math.min(100, (actor.energy || 0) + 20);
          damageEnemy(bossRef, 6, '🧱💥 頂磚震落破盾 -6！', actor || players[0]);
          showToast('🧱💥 經典頂磚震落成功！俊志主任鋼鐵護盾碎裂暈眩 4 秒，快全力爆打！', 3000);
          return;
        }
      }

      for (const e of enemies) {
        if (!e.dead && !e.dying && Math.abs(e.x - (blk.x + blk.w / 2)) < 46 && Math.abs(e.y - blk.y) < 16) {
          damageEnemy(e, 1, '💥 震飛！', actor);
        }
      }

      if (blk.type === 'hiddenCoin') {
        if (!blk.revealed) {
          blk.revealed = true;
          blk.used = true;
          coinCount += 3;
          score += 250;
          if (actor) actor.energy = Math.min(100, actor.energy + 8);
          playSfx('powerup');
          spawnParticles(blk.x + blk.w / 2, blk.y - 10, '#facc15', 18, true);
          addFloatText(blk.x + blk.w / 2, blk.y - 16, '✨ 隱藏金幣磚！+3 金幣 & +250', '#fde047');
          if (onlineCoop.inMatch && blk._syncIdx !== undefined) {
            broadcastCoopAction('blkHit', { idx: blk._syncIdx, used: true, revealed: true });
          }
          updateHud();
        }
        return;
      }

      if (blk.bossMazeRune) {
        if (w4_4IllusionLocks <= 0) {
          playSfx('coin');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🪓 幻影已破！快去右側斬斷真斧頭！', '#fde047');
          return;
        }
        if (!blk.runeTrue) {
          playSfx('wrong');
          shakeTime = 0.25;
          spawnParticles(blk.x + blk.w / 2, blk.y + blk.h / 2, '#a855f7', 16, true);
          if (actor) {
            actor.vy = 260;
            actor.vx = -actor.facing * 200;
          }
          addFloatText(blk.x + blk.w / 2, blk.y - 18, '😈 哈哈！這是紫色假幻影磚！找翠綠發光磚！', '#e879f9');
          shuffleW44Runes(blk.runeIdx);
          return;
        }
        playSfx('coin');
        openQuiz('bossMazeRune', blk, actor);
        return;
      }

      if (blk.bossRadar) {
        if (!blk.radarActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '📡 請頂另一座正在發光的雷達反擊磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossRadar', blk, actor);
        return;
      }

      if (blk.bossSpringSlam) {
        if (!blk.slamActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '⚡ 請踩大彈簧去頂另一座發光的閃電扣殺磚！', '#fde047');
          return;
        }
        playSfx('coin');
        openQuiz('bossSpringSlam', blk, actor);
        return;
      }

      if (blk.bossSkyBeacon) {
        if (!blk.beaconActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '✈️ 請搭移動踏板去頂另一座發光的空襲信標磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossSkyBeacon', blk, actor);
        return;
      }

      if (blk.bossClockReverse) {
        if (!blk.clockActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '⏱️ 請搭移動踏板去頂另一座發光的齒輪逆轉磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossClockReverse', blk, actor);
        return;
      }

      if (blk.bossBell71) {
        if (!blk.bellActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🎺 請跳上高台去頂另一座發光的下課鐘磚！', '#4ade80');
          return;
        }
        playSfx('coin');
        openQuiz('bossBell71', blk, actor);
        return;
      }

      if (blk.bossSonar72) {
        if (!blk.sonarActive) {
          playSfx('swim');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🫧 請踩藍泡泡去頂另一座發光的深海聲納磚！', '#38bdf8');
          return;
        }
        playSfx('coin');
        openQuiz('bossSonar72', blk, actor);
        return;
      }

      if (blk.bossNet73) {
        if (!blk.netActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🎣 請去頂另一座發光的黃金漁網燈塔磚，或直接踩黃金飛魚扣殺！', '#fde047');
          return;
        }
        playSfx('coin');
        openQuiz('bossNet73', blk, actor);
        return;
      }

      if (blk.bossCompass74) {
        if (!blk.compassActive) {
          playSfx('pipe');
          const nextNames = ['1️⃣ 下層藍羅盤', '2️⃣ 中層綠羅盤', '3️⃣ 上層金羅盤'];
          addFloatText(blk.x + blk.w / 2, blk.y - 14, `🧭 順序未到！請先去頂【${nextNames[w7_4CompassStep % 3]}】！`, '#e9d5ff');
          return;
        }
        playSfx('coin');
        openQuiz('bossCompass74', blk, actor);
        return;
      }

      if (blk.bossMirrorLight) {
        if (!blk.mirrorActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '💡 請跳上高台去頂另一座發光的反光鏡磚！', '#fde047');
          return;
        }
        playSfx('coin');
        openQuiz('bossMirrorLight', blk, actor);
        return;
      }

      if (blk.bossValve) {
        if (!blk.valveActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🔧 請跳上水管去頂另一座發光的加壓閥門磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossValve', blk, actor);
        return;
      }

      if (blk.bossCoil) {
        if (!blk.coilActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '⚡ 請踩大彈簧或高台去頂另一座發光的避雷充能磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossCoil', blk, actor);
        return;
      }

      if (blk.bossAnvil) {
        if (!blk.anvilActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🧲 請閃躲鐵鎚去頂另一座發光的磁力鐵砧磚！', '#fdba74');
          return;
        }
        playSfx('coin');
        openQuiz('bossAnvil', blk, actor);
        return;
      }

      if (blk.bossWindFan) {
        if (!blk.fanActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🌪️ 請頂另一朵巨菇上方正在發光的風扇磚！', '#fde047');
          return;
        }
        playSfx('coin');
        openQuiz('bossWindFan', blk, actor);
        return;
      }

      if (blk.bossWarpJam) {
        if (!blk.jamActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🌀 請頂另一側正在發光的傳送門干擾磚！', '#c084fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossWarpJam', blk, actor);
        return;
      }

      if (blk.bossLightning) {
        if (!blk.lightActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '⚡ 請頂正在發光的避雷答題磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossLightning', blk, actor);
        return;
      }

      if (blk.bossFrostSwitch) {
        if (!blk.frostActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '❄️ 請頂正在發光的冰霜滅火磚！', '#7dd3fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossFrostSwitch', blk, actor);
        return;
      }

      if (blk.bossWeightQuiz) {
        if (!w3_3TrialActive || !blk.weightActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, w3_3TrialActive ? '⚖️ 請頂另一側正在發光的黃金砝碼磚！' : '⚖️ 魔王發動天平審判時才會亮起！', '#fde047');
          return;
        }
        playSfx('coin');
        openQuiz('bossWeightQuiz', blk, actor);
        return;
      }

      if (blk.bossStarCharge) {
        if (!blk.starReady) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, `⏳ 星光充能中（剩 ${Math.ceil(w3_2StarCooldown)} 秒）`, '#94a3b8');
          return;
        }
        playSfx('coin');
        openQuiz('bossStarCharge', blk, actor);
        return;
      }

      if (blk.bossRevealStar) {
        if (!w3_1ClonePhase || !blk.revealActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, w3_1ClonePhase ? '⏳ 請頂正在發光的星光顯影磚！' : '✨ 魔王發動影分身時才會亮起！', '#c084fc');
          return;
        }
        playSfx('coin');
        openQuiz('bossRevealStar', blk, actor);
        return;
      }

      if (blk.bossSealKey) {
        if (w2_4AxeLocks <= 0) {
          playSfx('coin');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '🔓 封印已全開！快衝向金色斧頭！', '#fde047');
          return;
        }
        if (!blk.sealActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '⏳ 請頂正在發光的金鑰磚！', '#94a3b8');
          return;
        }
        playSfx('coin');
        openQuiz('bossSealKey', blk, actor);
        return;
      }

      if (blk.bossCannon) {
        if (!blk.cannonActive) {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 14, '⏳ 這座砲台冷卻中，請頂發光的那座！', '#94a3b8');
          return;
        }
        playSfx('coin');
        openQuiz('bossCannon', blk, actor);
        return;
      }

      if (blk.type === 'qblock' && !blk.used) {
        playSfx('coin');
        if (blk.vineTrigger && (currentStage === 5 || currentStage === 9 || currentStage === 22) && !w2VineActive) {
          w2VineActive = true;
          blk.used = true;
          score += 250;
          spawnParticles(blk.x + blk.w / 2, blk.y - 12, '#4ade80', 18, true);
          addFloatText(blk.x + blk.w / 2, blk.y - 24, '🌿 魔豆藤蔓長出來了！按 ↑ 爬上雲端天堂！', '#86efac');
          showToast('🌿 神奇魔豆藤蔓直衝天際！靠近按 ↑ 就能爬上 2-1 天空雲端金幣天堂！', 3400);
          if (onlineCoop.inMatch && blk._syncIdx !== undefined) {
            broadcastCoopAction('blkHit', { idx: blk._syncIdx, used: true, vine: true });
          }
          updateHud();
          return;
        }
        openQuiz('qblock', blk, actor);
        return;
      }

      if (blk.type === 'brick' && blk.multiCoins > 0) {
        blk.multiCoins--;
        coinCount++;
        score += 100;
        if (actor) actor.energy = Math.min(100, actor.energy + 2);
        playSfx('coin');
        spawnParticles(blk.x + blk.w / 2, blk.y - 10, '#facc15', 10, true);
        addFloatText(blk.x + blk.w / 2, blk.y - 16, blk.multiCoins > 0 ? `🪙 連噴金幣！(剩 ${blk.multiCoins})` : '🪙 10 連金幣全拿完！', '#fde047');
        if (blk.multiCoins <= 0) {
          blk.used = true;
          blk.type = 'qblock';
        }
        updateHud();
        return;
      }

      if (blk.type === 'brick') {
        if (actor && (actor.powerState >= 1 || actor.spTimer > 0)) {
          blk.broken = true;
          score += 50;
          actor.energy = Math.min(100, actor.energy + 2);
          playSfx('brick');
          spawnParticles(blk.x + blk.w / 2, blk.y + blk.h / 2, '#b45309', 14, true);
          addFloatText(blk.x + blk.w / 2, blk.y - 10, '+50 碎磚！', '#fdba74');
          if (onlineCoop.inMatch && blk._syncIdx !== undefined) {
            broadcastCoopAction('blkHit', { idx: blk._syncIdx, broken: true });
          }
          updateHud();
        } else {
          playSfx('stomp');
          addFloatText(blk.x + blk.w / 2, blk.y - 10, '吃向日葵長大才能撞碎！', '#fde047');
        }
      }
    }

