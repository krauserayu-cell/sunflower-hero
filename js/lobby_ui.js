/* js/lobby_ui.js — 選角大廳介面、2.5D/3D 展示台與鍵盤/觸控輸入綁定 */
'use strict';

    /* ================================================================
       SECTION 11: 選角介面與輸入事件綁定
       ================================================================ */
    function renderStageSelectorUI() {
      const meta = (typeof STAGE_META !== 'undefined' && STAGE_META[currentStage - 1]) ? STAGE_META[currentStage - 1] : null;
      teacherSettings.spawnPreset = (meta && meta.preset) ? meta.preset : 's1_start';
      saveTeacherSettings();
    }

    function updateModeSelectorUI() {
      const btn1 = document.getElementById('btnMode1P');
      const btn2 = document.getElementById('btnMode2P');
      const slotGroup = document.getElementById('pickSlotGroup');
      const btnPickP1 = document.getElementById('btnPickP1');
      const btnPickP2 = document.getElementById('btnPickP2');

      btn1.classList.toggle('active', gameMode === 1);
      btn2.classList.toggle('active', gameMode === 2);
      btn2.classList.toggle('coop', gameMode === 2);
      slotGroup.style.display = gameMode === 2 ? 'flex' : 'none';

      btnPickP1.textContent = `🔵 1P：${HEROES[selectedHeroIdx].name}`;
      btnPickP2.textContent = `🩷 2P：${HEROES[selectedHeroIdx2].name}`;
      btnPickP1.className = 'pick-slot-btn' + (activePickSlot === 0 ? ' active-p1' : '');
      btnPickP2.className = 'pick-slot-btn' + (activePickSlot === 1 ? ' active-p2' : '');
    }

    function buildPortraitSlotHTML(h, isP2, slotLabel) {
      if (!isHeroUnlocked(h)) {
        return `
          <div class="hero-portrait-slot ${isP2 ? 'p2-slot' : ''}">
            <div class="showcase-aura" style="background:#a855f7;"></div>
            <div class="mystery-silhouette">
              <div style="font-size:66px;line-height:1;">🔒</div>
              <div style="font-size:44px;font-weight:900;color:#fde047;line-height:1;">？</div>
            </div>
            <div class="portrait-name-plate" style="border-color:#a855f7;">
              <div class="p-badge-line" style="color:#e9d5ff;">🔒 尚未解鎖</div>
              <div class="p-big-name" style="color:#e9d5ff;">神祕角色</div>
            </div>
          </div>
        `;
      }
      const standImg = (spriteCache.fullBody && spriteCache.fullBody[h.key])
        || (spriteCache.stands && spriteCache.stands[h.key])
        || spriteCache.avatars[h.key];
      const artHtml = standImg
        ? `<img class="showcase-art-img" src="${standImg.src}" alt="${h.name}">`
        : `<div style="font-size:170px;line-height:1;filter:drop-shadow(0 12px 24px rgba(0,0,0,0.8));">${h.icon}</div>`;
      return `
        <div class="hero-portrait-slot ${isP2 ? 'p2-slot' : ''}">
          <div class="showcase-aura" style="background:${h.color};"></div>
          ${artHtml}
          <div class="portrait-name-plate">
            <div class="p-badge-line">${slotLabel}</div>
            <div class="p-big-name">${h.name}</div>
          </div>
        </div>
      `;
    }

    function buildStatPanelHTML(h, isP2, slotLabel) {
      if (!isHeroUnlocked(h)) {
        const lockBar = 'linear-gradient(90deg,#6b21a8,#a855f7)';
        return `
          <div class="showcase-hud-panel ${isP2 ? 'p2-panel' : ''}" style="border-color:#a855f7;">
            <div>
              <div class="panel-top-header">
                <span class="panel-hero-title" style="color:#e9d5ff;">🔒 神祕角色（？）</span>
                <span class="panel-hero-role" style="color:#f472b6;">能力值尚未揭曉</span>
              </div>
              <div class="stat-bars-list">
                <div class="s-bar-row">
                  <span class="s-bar-lbl">⚡ 移動速度</span>
                  <div class="s-bar-track"><div class="s-bar-fill" style="width:16%;background:${lockBar};"></div></div>
                  <span class="s-bar-val">?</span>
                </div>
                <div class="s-bar-row">
                  <span class="s-bar-lbl">🦘 跳躍制空</span>
                  <div class="s-bar-track"><div class="s-bar-fill" style="width:16%;background:${lockBar};"></div></div>
                  <span class="s-bar-val">?</span>
                </div>
                <div class="s-bar-row">
                  <span class="s-bar-lbl">💥 攻擊威力</span>
                  <div class="s-bar-track"><div class="s-bar-fill" style="width:16%;background:${lockBar};"></div></div>
                  <span class="s-bar-val">?</span>
                </div>
                <div class="s-bar-row">
                  <span class="s-bar-lbl">🌟 絕招爆發</span>
                  <div class="s-bar-track"><div class="s-bar-fill" style="width:16%;background:${lockBar};"></div></div>
                  <span class="s-bar-val">?</span>
                </div>
              </div>
              <div class="showcase-ult-box" style="background:rgba(168,85,247,0.18);border-left-color:#a855f7;">
                <div class="showcase-ult-name" style="color:#e9d5ff;">🔒 隱藏大招：？？？</div>
                <div class="showcase-ult-desc">${h.unlockHint || '通過第 12 關（3-4）解救神祕角色即可解鎖！'}</div>
              </div>
            </div>
            <div class="showcase-quote" style="color:#f9a8d4;">「？？？（等待英雄前來城堡深處解救…）」</div>
          </div>
        `;
      }
      const st = h.stats || { speed: 80, jump: 80, power: 80, ult: 85 };
      const barCol = isP2 ? 'linear-gradient(90deg,#f472b6,#fde047)' : 'linear-gradient(90deg,#38bdf8,#fde047)';
      return `
        <div class="showcase-hud-panel ${isP2 ? 'p2-panel' : ''}">
          <div>
            <div class="panel-top-header">
              <span class="panel-hero-title">${slotLabel ? slotLabel + '・' : ''}${h.name}</span>
              <span class="panel-hero-role">${h.roleTitle || h.skill}</span>
            </div>
            <div class="stat-bars-list">
              <div class="s-bar-row">
                <span class="s-bar-lbl">⚡ 移動速度</span>
                <div class="s-bar-track"><div class="s-bar-fill" style="width:${st.speed}%;background:${barCol};"></div></div>
                <span class="s-bar-val">${st.speed}</span>
              </div>
              <div class="s-bar-row">
                <span class="s-bar-lbl">🦘 跳躍制空</span>
                <div class="s-bar-track"><div class="s-bar-fill" style="width:${st.jump}%;background:${barCol};"></div></div>
                <span class="s-bar-val">${st.jump}</span>
              </div>
              <div class="s-bar-row">
                <span class="s-bar-lbl">💥 攻擊威力</span>
                <div class="s-bar-track"><div class="s-bar-fill" style="width:${st.power}%;background:${barCol};"></div></div>
                <span class="s-bar-val">${st.power}</span>
              </div>
              <div class="s-bar-row">
                <span class="s-bar-lbl">🌟 絕招爆發</span>
                <div class="s-bar-track"><div class="s-bar-fill" style="width:${st.ult}%;background:${barCol};"></div></div>
                <span class="s-bar-val">${st.ult}</span>
              </div>
            </div>
            <div class="showcase-ult-box">
              <div class="showcase-ult-name">🔥 大招：${h.ultName}</div>
              <div class="showcase-ult-desc">${h.ultDesc || h.talent}</div>
            </div>
          </div>
          <div class="showcase-quote">${h.quote}</div>
        </div>
      `;
    }

    function buildLobbyHeroCardHTML(h, isP2 = false) {
      if (!isHeroUnlocked(h)) {
        return `
          <div class="lobby-hero-visual">
            <div class="lobby-hero-aura" style="background:#a855f7;"></div>
            <div class="mystery-silhouette" style="width:136px;height:136px;">
              <div style="font-size:46px;">❓</div>
              <div style="font-size:12px;font-weight:900;color:#e9d5ff;">神祕角色</div>
            </div>
          </div>
          <div class="lobby-hero-info-card" style="border-color:rgba(168,85,247,0.55);">
            <div class="lobby-hero-head">
              <span class="lobby-hero-title" style="color:#e9d5ff;">🔒 神祕角色</span>
              <span class="lobby-hero-role" style="color:#f472b6;">尚未解鎖</span>
            </div>
            <div class="lobby-hero-ult" style="border-left-color:#a855f7;background:rgba(168,85,247,0.16);">
              <b>🔓 解鎖條件：</b>${h.unlockHint || '通過第 12 關（3-4）即可解鎖！'}
            </div>
          </div>
        `;
      }
      const eq = getStudentWardrobe().equipped;
      const rpg = getPlayerCombatStats(h.key, eq);
      const bHp = rpg.bonusHp > 0 ? `<span class="lobby-rpg-bonus">+${rpg.bonusHp}</span>` : '';
      const bAtk = rpg.bonusAtk > 0 ? `<span class="lobby-rpg-bonus">+${rpg.bonusAtk}</span>` : '';
      const bDef = rpg.bonusDef > 0 ? `<span class="lobby-rpg-bonus">+${rpg.bonusDef}</span>` : '';
      const bCrit = rpg.bonusCrit > 0 ? `<span class="lobby-rpg-bonus">+${rpg.bonusCrit}%</span>` : '';
      const passiveHtml = rpg.passives.length
        ? `<div class="cos-stat-badges" style="margin:0 0 6px;">${rpg.passives.map((t) => `<span class="cos-stat-tag passive">${t}</span>`).join('')}</div>`
        : '';
      const rp = (typeof getStudentRpgProgress === 'function') ? getStudentRpgProgress() : null;
      const expBarHtml = rp ? `
          <div class="lobby-exp-box clickable" onclick="if(typeof openJobHallModal==='function')openJobHallModal();" title="點擊開啟【🏛️ 轉職殿堂】查看或進階職業">
            <div class="lobby-exp-head">
              <span class="lobby-exp-lv">⚡ Lv.${rp.level} <span class="lobby-exp-job-tag">${rp.jobName}</span>${rp.canAdvanceJob ? '<span class="lobby-exp-ready-pill">✨ 可轉職！</span>' : ''}</span>
              <span class="lobby-exp-val">${rp.isMax ? 'MAX' : `${rp.curExp} / ${rp.nextExp} EXP (${rp.pct}%)`}</span>
            </div>
            <div class="lobby-exp-track"><div class="lobby-exp-fill" style="width:${rp.pct}%;"></div></div>
            <div class="lobby-exp-sub">
              <span class="lobby-exp-bonus">成長總加成：❤️+${rp.bonuses.hp} ⚔️+${rp.bonuses.atk} 🛡️+${rp.bonuses.def}${rp.bonuses.crit > 0 ? ` 💥+${rp.bonuses.crit}%` : ''}</span>
              <span>${rp.canAdvanceJob ? '👉 點擊進階轉職' : `🏛️ ${rp.nextMilestone}`}</span>
            </div>
          </div>` : '';
      return `
        <div class="lobby-hero-visual">
          <div class="lobby-hero-aura" style="background:${h.color};"></div>
          ${buildLobbyHeroStageHTML(h, eq, isP2)}
        </div>
        <div class="lobby-hero-info-card">
          <div class="lobby-hero-head">
            <span class="lobby-hero-title">${h.icon} ${h.name}</span>
            <span class="lobby-hero-role">${h.roleTitle || h.skill}</span>
          </div>
          ${expBarHtml}
          <div class="lobby-rpg-grid">
            <div class="lobby-rpg-cell"><span class="lobby-rpg-lbl">❤️ 生命</span><span class="lobby-rpg-val">${rpg.baseHp}${bHp}</span></div>
            <div class="lobby-rpg-cell"><span class="lobby-rpg-lbl">⚔️ 攻擊</span><span class="lobby-rpg-val">${rpg.baseAtk}${bAtk}</span></div>
            <div class="lobby-rpg-cell"><span class="lobby-rpg-lbl">🛡️ 防禦</span><span class="lobby-rpg-val">${rpg.baseDef}${bDef}</span></div>
            <div class="lobby-rpg-cell"><span class="lobby-rpg-lbl">💥 暴擊</span><span class="lobby-rpg-val">${rpg.baseCrit}%${bCrit}</span></div>
          </div>
          ${passiveHtml}
          <div class="lobby-hero-ult"><b>🔥 ${h.ultName}：</b>${h.talent || h.ultDesc}</div>
        </div>
      `;
    }

    function updateLobbySummary() {
      const stMeta = STAGE_META[Math.max(0, Math.min(STAGE_META.length - 1, currentStage - 1))] || STAGE_META[0];
      const h1 = HEROES[selectedHeroIdx] || HEROES[0];
      const h2 = HEROES[selectedHeroIdx2] || HEROES[1];
      const tabSt = document.getElementById('tabStageBadge');
      const tabHr = document.getElementById('tabHeroBadge');
      const sumEl = document.getElementById('lobbySelectionSummary');
      if (tabSt) tabSt.textContent = stMeta.code;
      if (tabHr) tabHr.textContent = gameMode === 2 ? `${h1.name}＋${h2.name}` : h1.name;
      if (sumEl) {
        const heroTxt = gameMode === 2 ? `🔵 ${h1.name} ＋ 🩷 ${h2.name}` : `${h1.icon} ${h1.name}`;
        sumEl.innerHTML = `<span class="sum-stage">${stMeta.icon} ${stMeta.code} ${stMeta.name}</span><span class="sum-dot">•</span><span class="sum-hero">${heroTxt}</span>`;
      }
    }

    function buildLobbyCosmeticChipsHTML(eq) {
      if (!eq || typeof eq !== 'object') return '';
      const pills = [];
      ['hat', 'back', 'aura', 'style'].forEach((sl) => {
        const cid = eq[sl];
        if (!cid) return;
        const it = COSMETIC_BY_ID[cid];
        if (it) pills.push(`<span class="lobby-cos-pill">${it.icon} ${escapeHtml(it.name)}</span>`);
      });
      if (typeof getEquippedPartyWeapon === 'function') {
        const wpn = getEquippedPartyWeapon();
        if (wpn) {
          pills.push(`<span class="lobby-cos-pill" style="border-color:rgba(56,189,248,0.75);color:#bae6fd;background:rgba(14,165,233,0.22);">${wpn.icon} ${escapeHtml(wpn.name)}</span>`);
        }
      }
      return pills.length ? `<div class="lobby-cos-chip-row">${pills.join('')}</div>` : '';
    }

    function buildLobbyHeroStageHTML(hero, eq, mirror = false) {
      const img = (spriteCache.fullBody && spriteCache.fullBody[hero.key]) || spriteCache.avatars[hero.key];
      const safeEq = (eq && typeof eq === 'object') ? eq : {};
      const hatItem = safeEq.hat ? COSMETIC_BY_ID[safeEq.hat] : null;
      const backItem = safeEq.back ? COSMETIC_BY_ID[safeEq.back] : null;
      const auraItem = safeEq.aura ? COSMETIC_BY_ID[safeEq.aura] : null;
      const styleId = safeEq.style || '';
      const styleCls = styleId === 'style_cyber' ? 'style-cyber' : (styleId === 'style_prism' ? 'style-prism' : (styleId === 'style_gold' ? 'style-gold' : (styleId === 'style_xmas' ? 'style-xmas' : '')));

      let auraRingHtml = '';
      if (auraItem) {
        const ringBg = auraItem.id === 'aura_xmas'
          ? 'radial-gradient(circle, rgba(254,240,138,0.32), rgba(239,68,68,0.24), rgba(34,197,94,0.2), transparent 74%)'
          : (auraItem.id === 'aura_rainbow'
            ? 'radial-gradient(circle, rgba(250,204,21,0.22), rgba(56,189,248,0.18), transparent 72%)'
            : (auraItem.id === 'aura_sakura'
              ? 'radial-gradient(circle, rgba(244,114,182,0.28), transparent 72%)'
              : (auraItem.id === 'aura_thunder'
                ? 'radial-gradient(circle, rgba(56,189,248,0.32), transparent 72%)'
                : 'radial-gradient(circle, rgba(125,211,252,0.24), transparent 72%)')));
        auraRingHtml = `<div class="lobby-cos-aura-ring" style="background:${ringBg};"></div>`;
      }

      const backHtml = backItem
        ? `<img class="lobby-cos-back ${mirror ? 'mirrored' : ''}" decoding="async" src="img/cosmetics/${backItem.id}.png" alt="${escapeHtml(backItem.name)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';"><div class="lobby-cos-back-badge" style="display:none;">${backItem.icon}</div>`
        : '';

      const hatHtml = hatItem
        ? `<img class="lobby-cos-hat" decoding="async" src="img/cosmetics/${hatItem.id}.png" alt="${escapeHtml(hatItem.name)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';"><div class="lobby-cos-hat-badge" style="display:none;">${hatItem.icon}</div>`
        : '';

      const heroImgHtml = img
        ? `<img class="lobby-hero-img" decoding="async" src="${img.src}" alt="${escapeHtml(hero.name)}" style="${mirror ? 'transform:scaleX(-1);' : ''}">`
        : `<div style="font-size:86px;position:relative;z-index:2;">${hero.icon}</div>`;

      const cosJson = escapeHtml(JSON.stringify(safeEq));
      return `<div class="lobby-hero-stage-box ${styleCls}" data-hero-key="${escapeHtml(hero.key)}" data-hero-color="${escapeHtml(hero.color || '#facc15')}" data-mirror="${mirror ? '1' : '0'}" data-cosmetics="${cosJson}">
        <div class="lobby-3d-hint-badge">🔄 2.5D 拖曳旋轉</div>
        <div class="lobby-3d-pedestal"></div>
        <div class="lobby-stage-3d-rig">
          ${auraRingHtml}
          ${backHtml}
          ${heroImgHtml}
          ${hatHtml}
        </div>
        <canvas class="lobby-3d-orbit-canvas"></canvas>
        <div class="lobby-3d-webgl-layer"></div>
      </div>`;
    }

    function renderHeroShowcase() {
      const layer = document.getElementById('showcaseLayer');
      if (!layer) return;
      updateLobbySummary();
      if (previewLockedHeroIdx !== null && HEROES[previewLockedHeroIdx] && !isHeroUnlocked(HEROES[previewLockedHeroIdx])) {
        layer.innerHTML = buildLobbyHeroCardHTML(HEROES[previewLockedHeroIdx], false);
        return;
      }
      const eq = getStudentWardrobe().equipped;
      const chipsHtml = buildLobbyCosmeticChipsHTML(eq);
      if (gameMode === 2) {
        const h1 = HEROES[selectedHeroIdx] || HEROES[0];
        const h2 = HEROES[selectedHeroIdx2] || HEROES[1];
        layer.innerHTML = `
          <div class="lobby-hero-visual dual">
            <div class="lobby-hero-aura" style="background:linear-gradient(90deg,${h1.color},${h2.color});"></div>
            ${buildLobbyHeroStageHTML(h1, eq, false)}
            ${buildLobbyHeroStageHTML(h2, eq, true)}
          </div>
          <div class="lobby-hero-info-card">
            <div class="lobby-hero-head">
              <span class="lobby-hero-title">🔵 ${h1.name} × 🩷 ${h2.name}</span>
              <span class="lobby-hero-role">雙人協力出擊</span>
            </div>
            ${chipsHtml}
            <div class="lobby-hero-ult" style="margin-bottom:5px;"><b>🔵 1P：</b>${h1.ultName}（${h1.talent}）</div>
            <div class="lobby-hero-ult" style="border-left-color:#f472b6;background:rgba(244,114,182,0.12);"><b>🩷 2P：</b>${h2.ultName}（${h2.talent}）</div>
          </div>
        `;
      } else {
        const h1 = HEROES[selectedHeroIdx] || HEROES[0];
        const baseHtml = buildLobbyHeroCardHTML(h1, false);
        if (chipsHtml) {
          layer.innerHTML = baseHtml.replace(
            '<div class="lobby-hero-info-card">',
            `<div class="lobby-hero-info-card">${chipsHtml}`
          );
        } else {
          layer.innerHTML = baseHtml;
        }
      }
      mountLobbyHybrid3DShowcases();
    }

    /* ================================================================
       混合架構大廳展示引擎：2.5D 立體景深展示台 ＋ 真 3D (Three.js + .glb) 自動無縫升級
       ================================================================ */
    const lobby3DState = {
      controllers: [],
      rafId: null,
      glbProbeCache: {}, // { hero1: true | false }
      threePromise: null
    };

    function disposeLobbyHybrid3DShowcases() {
      if (lobby3DState.rafId) {
        cancelAnimationFrame(lobby3DState.rafId);
        lobby3DState.rafId = null;
      }
      for (const ctrl of lobby3DState.controllers) {
        ctrl.disposed = true;
        try {
          if (ctrl.onWindowMove) window.removeEventListener('pointermove', ctrl.onWindowMove);
          if (ctrl.onWindowUp) window.removeEventListener('pointerup', ctrl.onWindowUp);
          if (ctrl.onWindowUp) window.removeEventListener('pointercancel', ctrl.onWindowUp);
          if (ctrl.threeScene) {
            ctrl.threeScene.traverse((obj) => {
              if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
              if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach((m) => { if (m && typeof m.dispose === 'function') m.dispose(); });
              }
            });
          }
          if (ctrl.threeRenderer) {
            ctrl.threeRenderer.dispose();
            if (ctrl.threeRenderer.domElement && ctrl.threeRenderer.domElement.parentNode) {
              ctrl.threeRenderer.domElement.parentNode.removeChild(ctrl.threeRenderer.domElement);
            }
          }
        } catch (e) {}
      }
      lobby3DState.controllers = [];
    }

    async function probeHeroGlbExists(heroKey) {
      if (!heroKey || location.protocol === 'file:') return false;
      if (lobby3DState.glbProbeCache[heroKey] !== undefined) {
        return lobby3DState.glbProbeCache[heroKey];
      }
      try {
        const res = await fetch(`models/${heroKey}.glb`, { method: 'HEAD', cache: 'no-cache' });
        const ok = !!res.ok;
        lobby3DState.glbProbeCache[heroKey] = ok;
        return ok;
      } catch (e) {
        lobby3DState.glbProbeCache[heroKey] = false;
        return false;
      }
    }

    function loadThreeModulesLazy() {
      if (!lobby3DState.threePromise) {
        lobby3DState.threePromise = (async () => {
          const THREE = await import('https://esm.sh/three@0.160.0');
          const { GLTFLoader } = await import('https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
          return { THREE, GLTFLoader };
        })();
      }
      return lobby3DState.threePromise;
    }

    function buildThreeCosmeticAttachments(THREE, cosmetics, heroColorHex) {
      const group = new THREE.Group();
      const eq = (cosmetics && typeof cosmetics === 'object') ? cosmetics : {};

      // 1. 頭飾 3D 配件（錨定於角色頭頂 y ≈ 1.02）
      if (eq.hat === 'hat_crown') {
        const crownG = new THREE.Group();
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22, emissive: 0x78350f, emissiveIntensity: 0.25 });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 12, 1, true), goldMat);
        crownG.add(band);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), goldMat);
          spike.position.set(Math.cos(a) * 0.22, 0.13, Math.sin(a) * 0.22);
          crownG.add(spike);
        }
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, metalness: 0.2, roughness: 0.1 }));
        gem.position.set(0, 0.02, 0.23);
        crownG.add(gem);
        crownG.position.set(0, 1.02, 0);
        group.add(crownG);
      } else if (eq.hat === 'hat_santa') {
        const santaG = new THREE.Group();
        const brim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
        brim.rotation.x = Math.PI / 2;
        santaG.add(brim);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }));
        cone.position.set(0.04, 0.22, -0.03);
        cone.rotation.z = -0.26;
        santaG.add(cone);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));
        pom.position.set(0.15, 0.43, -0.05);
        santaG.add(pom);
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 }));
        bell.position.set(0, 0.06, 0.25);
        santaG.add(bell);
        santaG.position.set(0, 1.0, 0);
        group.add(santaG);
      } else if (eq.hat) {
        const colorMap = { hat_sunflower: 0xfacc15, hat_headband: 0xef4444, hat_bunny: 0xf472b6, hat_grad: 0x1e293b };
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.05, 10, 20),
          new THREE.MeshStandardMaterial({ color: colorMap[eq.hat] || 0xfacc15, metalness: 0.3, roughness: 0.4 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 1.02, 0);
        group.add(ring);
      }

      // 2. 背飾 3D 配件（錨定於角色背後 z ≈ -0.32）
      if (eq.back === 'back_starwing' || eq.back === 'back_rainbow') {
        const wingCol = eq.back === 'back_starwing' ? 0xfde047 : 0x38bdf8;
        const wingMat = new THREE.MeshStandardMaterial({
          color: wingCol, emissive: wingCol, emissiveIntensity: 0.4,
          transparent: true, opacity: 0.82, side: THREE.DoubleSide
        });
        [-1, 1].forEach((side) => {
          const wMesh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.82, 4), wingMat);
          wMesh.position.set(side * 0.46, 0.34, -0.32);
          wMesh.rotation.z = side * -1.05;
          wMesh.rotation.y = side * 0.32;
          group.add(wMesh);
        });
      } else if (eq.back === 'back_xmas' || eq.back === 'back_cape') {
        const cape = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.85, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
        );
        cape.position.set(0, 0.16, -0.34);
        cape.rotation.x = 0.18;
        group.add(cape);
        if (eq.back === 'back_xmas') {
          const gift = new THREE.Mesh(
            new THREE.BoxGeometry(0.26, 0.26, 0.26),
            new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x14532d, emissiveIntensity: 0.35 })
          );
          gift.position.set(0, 0.22, -0.44);
          group.add(gift);
        }
      } else if (eq.back === 'back_bag') {
        const bag = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.44, 0.22),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
        );
        bag.position.set(0, 0.2, -0.35);
        group.add(bag);
      }

      // 3. 3D 底座光環與戰衣極光外環
      const styleColors = {
        style_cyber: 0x38bdf8,
        style_prism: 0xc084fc,
        style_gold: 0xfacc15,
        style_xmas: 0xef4444
      };
      const ringCol = styleColors[eq.style] || new THREE.Color(heroColorHex || '#facc15').getHex();
      const baseRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.032, 12, 48),
        new THREE.MeshStandardMaterial({ color: ringCol, emissive: ringCol, emissiveIntensity: 0.85 })
      );
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = -0.88;
      group.add(baseRing);

      if (eq.style) {
        const haloRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.84, 0.022, 10, 48),
          new THREE.MeshStandardMaterial({ color: eq.style === 'style_xmas' ? 0x4ade80 : ringCol, emissive: eq.style === 'style_xmas' ? 0x22c55e : ringCol, emissiveIntensity: 0.9 })
        );
        haloRing.rotation.x = Math.PI / 2.25;
        haloRing.position.y = 0.08;
        haloRing.userData.spinZ = 1.4;
        group.add(haloRing);
      }

      // 4. 3D 環繞氣場星塵（隨 3D 人物旋轉）
      if (eq.aura || eq.style) {
        const pCount = 26;
        const pos = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
          const a = (i / pCount) * Math.PI * 2;
          const r = 0.72 + (i % 3) * 0.14;
          pos[i * 3] = Math.cos(a) * r;
          pos[i * 3 + 1] = -0.7 + ((i * 0.37) % 1.75);
          pos[i * 3 + 2] = Math.sin(a) * r;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const auraCols = {
          aura_xmas: 0xffffff,
          aura_thunder: 0x38bdf8,
          aura_sakura: 0xf9a8d4,
          aura_rainbow: 0xfde047,
          aura_bubble: 0x7dd3fc
        };
        const pMat = new THREE.PointsMaterial({
          color: auraCols[eq.aura] || ringCol,
          size: 0.09,
          transparent: true,
          opacity: 0.92
        });
        const pts = new THREE.Points(pGeo, pMat);
        pts.userData.orbitY = 0.9;
        group.add(pts);
      }

      return group;
    }

    async function upgradeStageBoxToTrue3D(ctrl) {
      const exists = await probeHeroGlbExists(ctrl.heroKey);
      if (!exists || ctrl.disposed) return;
      try {
        const { THREE, GLTFLoader } = await loadThreeModulesLazy();
        if (ctrl.disposed) return;
        const container = ctrl.box.querySelector('.lobby-3d-webgl-layer');
        if (!container) return;

        const w = Math.max(160, ctrl.box.clientWidth || 220);
        const h = Math.max(180, ctrl.box.clientHeight || 240);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
        camera.position.set(0, 0.25, 4.1);

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        scene.add(new THREE.AmbientLight(0xffffff, 1.35));
        const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
        keyLight.position.set(2.4, 3.6, 3.2);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
        rimLight.position.set(-2.6, 1.8, -2.5);
        scene.add(rimLight);

        const root = new THREE.Group();
        scene.add(root);

        const loader = new GLTFLoader();
        loader.load(`models/${ctrl.heroKey}.glb`, (gltf) => {
          if (ctrl.disposed) { renderer.dispose(); return; }
          const model = gltf.scene;
          const bbox = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          bbox.getSize(size);
          bbox.getCenter(center);
          const scale = 1.9 / Math.max(0.01, size.y);
          model.scale.setScalar(scale);
          model.position.set(-center.x * scale, -center.y * scale - 0.04, -center.z * scale);
          root.add(model);

          const cosGroup = buildThreeCosmeticAttachments(THREE, ctrl.cosmetics, ctrl.heroColor);
          root.add(cosGroup);

          ctrl.isTrue3D = true;
          ctrl.threeScene = scene;
          ctrl.threeCamera = camera;
          ctrl.threeRenderer = renderer;
          ctrl.threeRoot = root;
          ctrl.threeCosGroup = cosGroup;
          ctrl.box.classList.add('is-true-3d');
          const badge = ctrl.box.querySelector('.lobby-3d-hint-badge');
          if (badge) badge.textContent = '🌐 360° 真 3D 旋轉';
        }, undefined, () => {
          renderer.dispose();
        });
      } catch (e) {}
    }

    function mountLobbyHybrid3DShowcases() {
      disposeLobbyHybrid3DShowcases();
      const boxes = document.querySelectorAll('#showcaseLayer .lobby-hero-stage-box[data-hero-key]');
      if (!boxes.length) return;

      boxes.forEach((box) => {
        const heroKey = box.dataset.heroKey || 'hero1';
        const heroColor = box.dataset.heroColor || '#facc15';
        let cosmetics = {};
        try { cosmetics = JSON.parse(box.dataset.cosmetics || '{}'); } catch (e) {}
        const rig = box.querySelector('.lobby-stage-3d-rig');
        const orbitCanvas = box.querySelector('.lobby-3d-orbit-canvas');
        const orbitCtx = orbitCanvas ? orbitCanvas.getContext('2d') : null;

        // 建立 3D 軌道粒子（依照氣場／戰衣自動配色）
        const pPalette = (() => {
          if (cosmetics.aura === 'aura_xmas' || cosmetics.style === 'style_xmas') return ['#ffffff', '#fde047', '#ef4444', '#4ade80'];
          if (cosmetics.aura === 'aura_thunder') return ['#38bdf8', '#fde047', '#ffffff'];
          if (cosmetics.aura === 'aura_sakura') return ['#f9a8d4', '#fbcfe8', '#ffffff'];
          if (cosmetics.aura === 'aura_rainbow' || cosmetics.style === 'style_prism') return ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
          if (cosmetics.style === 'style_gold') return ['#fef08a', '#facc15', '#f59e0b'];
          if (cosmetics.style === 'style_cyber' || cosmetics.aura === 'aura_bubble') return ['#38bdf8', '#7dd3fc', '#e0f2fe'];
          return [heroColor, '#fde047', '#ffffff'];
        })();

        const orbitParticles = Array.from({ length: 14 }, (_, i) => ({
          angle: (i / 14) * Math.PI * 2,
          speed: 0.75 + (i % 4) * 0.24,
          yFrac: 0.16 + ((i * 0.19) % 0.72),
          rxScale: 0.36 + (i % 3) * 0.08,
          size: 2.6 + (i % 3) * 1.4,
          color: pPalette[i % pPalette.length]
        }));

        const ctrl = {
          box, rig, orbitCanvas, orbitCtx, heroKey, heroColor, cosmetics,
          orbitParticles,
          rotY: 0, rotX: 0, targetRotY: 0, targetRotX: 0,
          autoPhase: Math.random() * Math.PI * 2,
          dragging: false, lastX: 0, lastY: 0,
          isTrue3D: false, disposed: false
        };

        box.addEventListener('dblclick', () => {
          ctrl.targetRotY = 0;
          ctrl.targetRotX = 0;
        });

        box.addEventListener('pointerdown', (ev) => {
          ctrl.dragging = true;
          ctrl.lastX = ev.clientX;
          ctrl.lastY = ev.clientY;
          box.classList.add('dragging');
          if (box.setPointerCapture) {
            try { box.setPointerCapture(ev.pointerId); } catch (e) {}
          }
        });

        ctrl.onWindowMove = (ev) => {
          if (!ctrl.dragging) return;
          const dx = ev.clientX - ctrl.lastX;
          const dy = ev.clientY - ctrl.lastY;
          ctrl.lastX = ev.clientX;
          ctrl.lastY = ev.clientY;
          if (ctrl.isTrue3D) {
            ctrl.targetRotY += dx * 0.014;
            ctrl.targetRotX = Math.max(-0.42, Math.min(0.42, ctrl.targetRotX + dy * 0.008));
          } else {
            ctrl.targetRotY = Math.max(-36, Math.min(36, ctrl.targetRotY + dx * 0.42));
            ctrl.targetRotX = Math.max(-14, Math.min(14, ctrl.targetRotX - dy * 0.22));
          }
        };

        ctrl.onWindowUp = () => {
          if (!ctrl.dragging) return;
          ctrl.dragging = false;
          box.classList.remove('dragging');
        };

        window.addEventListener('pointermove', ctrl.onWindowMove);
        window.addEventListener('pointerup', ctrl.onWindowUp);
        window.addEventListener('pointercancel', ctrl.onWindowUp);

        lobby3DState.controllers.push(ctrl);
        // 偵測是否存在 models/{heroKey}.glb，若有則自動升級為真 360° Three.js 3D 模型！
        upgradeStageBoxToTrue3D(ctrl);
      });

      let prevTs = performance.now();
      function tickLobby3D(ts) {
        const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000));
        prevTs = ts;
        const overlay = document.getElementById('startOverlay');
        const isVisible = overlay && overlay.style.display !== 'none' && gameState === 'menu';

        if (isVisible) {
          for (const ctrl of lobby3DState.controllers) {
            ctrl.autoPhase += dt * 1.15;
            if (ctrl.isTrue3D && ctrl.threeRenderer && ctrl.threeRoot) {
              if (!ctrl.dragging) {
                ctrl.targetRotY += dt * 0.62;
                ctrl.targetRotX += (0 - ctrl.targetRotX) * Math.min(1, dt * 4);
              }
              ctrl.rotY += (ctrl.targetRotY - ctrl.rotY) * Math.min(1, dt * 10);
              ctrl.rotX += (ctrl.targetRotX - ctrl.rotX) * Math.min(1, dt * 10);
              ctrl.threeRoot.rotation.y = ctrl.rotY;
              ctrl.threeRoot.rotation.x = ctrl.rotX;
              if (ctrl.threeCosGroup) {
                ctrl.threeCosGroup.children.forEach((ch) => {
                  if (ch.userData.spinZ) ch.rotation.z += dt * ch.userData.spinZ;
                  if (ch.userData.orbitY) ch.rotation.y += dt * ch.userData.orbitY;
                });
              }
              ctrl.threeRenderer.render(ctrl.threeScene, ctrl.threeCamera);
              continue;
            }

            // 2.5D 立體景深展示台：自動微幅 3D 展示擺動或跟隨手指拖曳
            if (!ctrl.dragging) {
              const idleY = Math.sin(ctrl.autoPhase) * 14;
              const idleX = Math.cos(ctrl.autoPhase * 0.7) * 4;
              ctrl.targetRotY += (idleY - ctrl.targetRotY) * Math.min(1, dt * 2.4);
              ctrl.targetRotX += (idleX - ctrl.targetRotX) * Math.min(1, dt * 2.4);
            }
            ctrl.rotY += (ctrl.targetRotY - ctrl.rotY) * Math.min(1, dt * 11);
            ctrl.rotX += (ctrl.targetRotX - ctrl.rotX) * Math.min(1, dt * 11);
            if (ctrl.rig) {
              ctrl.rig.style.transform = `rotateY(${ctrl.rotY.toFixed(2)}deg) rotateX(${ctrl.rotX.toFixed(2)}deg)`;
            }

            // 2.5D 3D軌道環繞粒子繪製（支援 Retina HiDPI，根據 Z 軸深度調整大小與透明度）
            if (ctrl.orbitCanvas && ctrl.orbitCtx) {
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const cw = Math.max(120, Math.round(ctrl.orbitCanvas.clientWidth || 200));
              const ch = Math.max(120, Math.round(ctrl.orbitCanvas.clientHeight || 220));
              const bw = Math.round(cw * dpr);
              const bh = Math.round(ch * dpr);
              if (ctrl.orbitCanvas.width !== bw || ctrl.orbitCanvas.height !== bh) {
                ctrl.orbitCanvas.width = bw;
                ctrl.orbitCanvas.height = bh;
              }
              const octx = ctrl.orbitCtx;
              octx.setTransform(dpr, 0, 0, dpr, 0, 0);
              octx.clearRect(0, 0, cw, ch);
              const cx = cw * 0.5;
              const tiltShift = (ctrl.rotY / 36) * 14;
              for (const pt of ctrl.orbitParticles) {
                pt.angle += dt * pt.speed;
                const depth = Math.sin(pt.angle); // -1 (背後) .. +1 (正面)
                const px = cx + Math.cos(pt.angle) * (cw * pt.rxScale) + tiltShift * depth;
                const py = ch * pt.yFrac + Math.sin(pt.angle * 2) * 5;
                const r = pt.size * (0.72 + (depth + 1) * 0.34);
                const alpha = 0.22 + (depth + 1) * 0.38;
                octx.save();
                octx.globalAlpha = Math.min(0.95, alpha);
                octx.fillStyle = pt.color;
                octx.beginPath();
                octx.arc(px, py, r, 0, Math.PI * 2);
                octx.fill();
                octx.restore();
              }
            }
          }
        }
        lobby3DState.rafId = requestAnimationFrame(tickLobby3D);
      }
      lobby3DState.rafId = requestAnimationFrame(tickLobby3D);
    }

    function renderHeroCards() {
      ensureSelectedHeroesUnlocked();
      const grid = document.getElementById('heroGrid');
      if (!grid) return;
      grid.innerHTML = '';
      HEROES.forEach((h, idx) => {
        const unlocked = isHeroUnlocked(h);
        const card = document.createElement('button');
        card.type = 'button';

        if (!unlocked) {
          card.className = 'hero-card locked-hero' + (previewLockedHeroIdx === idx ? ' previewing' : '');
          card.innerHTML = `
            <div class="hero-pick-badges"><span class="p-tag" style="background:#7e22ce;">🔒</span></div>
            <div class="hero-avatar">❓</div>
            <div class="hero-name">神祕角色</div>
          `;
          card.addEventListener('click', () => {
            previewLockedHeroIdx = idx;
            playSfx('wrong');
            showToast(`🔒 ${h.unlockHint || '通過第 12 關（3-4）解救蘑菇女孩「煊」後即可解鎖！'}`, 3200);
            renderHeroCards();
            unlockAudio();
          });
          grid.appendChild(card);
          return;
        }

        const isP1 = idx === selectedHeroIdx && previewLockedHeroIdx === null;
        const isP2 = gameMode === 2 && idx === selectedHeroIdx2 && previewLockedHeroIdx === null;
        let cls = 'hero-card';
        if (gameMode === 1 && isP1) cls += ' selected';
        else if (isP1 && isP2) cls += ' selected-both';
        else if (isP1) cls += ' selected-p1';
        else if (isP2) cls += ' selected-p2';
        card.className = cls;

        const av = spriteCache.avatars[h.key];
        const avHtml = av ? `<img src="${av.src}" alt="${h.name} 大頭照">` : h.icon;
        let badgesHtml = '';
        if (gameMode === 2 && (isP1 || isP2)) {
          badgesHtml = `<div class="hero-pick-badges">
            ${isP1 ? '<span class="p-tag p1">1P</span>' : ''}
            ${isP2 ? '<span class="p-tag p2">2P</span>' : ''}
          </div>`;
        }
        card.innerHTML = `
          ${badgesHtml}
          <div class="hero-avatar" style="background:${h.color};">${avHtml}</div>
          <div class="hero-name">${h.name}</div>
        `;
        card.addEventListener('click', () => {
          previewLockedHeroIdx = null;
          if (gameMode === 1) {
            selectedHeroIdx = idx;
          } else if (activePickSlot === 0) {
            selectedHeroIdx = idx;
            activePickSlot = 1;
          } else {
            selectedHeroIdx2 = idx;
            activePickSlot = 0;
          }
          playSelectSfx();
          updateModeSelectorUI();
          renderHeroCards();
          unlockAudio();
        });
        grid.appendChild(card);
      });
      updateModeSelectorUI();
      renderHeroShowcase();
    }

    function bindEvents() {
      document.getElementById('loadingOverlay').addEventListener('pointerdown', unlockAudio);

      // 手機防連點縮放與雙指縮放（解決 iOS 連按兩次跳躍導致畫面放大偏移）
      let lastTouchEndTime = 0;
      document.addEventListener('touchend', (e) => {
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        const now = Date.now();
        if (now - lastTouchEndTime <= 350) {
          e.preventDefault();
        }
        lastTouchEndTime = now;
      }, { passive: false });

      ['gesturestart', 'gesturechange', 'gestureend'].forEach((evt) => {
        document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
      });
      document.addEventListener('dblclick', (e) => {
        const tag = e.target && e.target.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') e.preventDefault();
      }, { passive: false });

      // 手機全域互動解鎖背景音樂（任一次點擊或觸控都會喚醒被 iOS 暫停的 BGM）
      window.addEventListener('touchstart', unlockAudio, { passive: true });
      window.addEventListener('pointerdown', unlockAudio, { passive: true });

      document.getElementById('btnMode1P').addEventListener('click', () => {
        gameMode = 1;
        activePickSlot = 0;
        renderHeroCards();
      });
      document.getElementById('btnMode2P').addEventListener('click', () => {
        gameMode = 2;
        activePickSlot = 0;
        renderHeroCards();
      });
      document.getElementById('btnRandomHero').addEventListener('click', () => {
        previewLockedHeroIdx = null;
        const pool = HEROES.map((_, i) => i).filter((i) => isHeroUnlocked(HEROES[i]));
        if (pool.length === 0) return;
        selectedHeroIdx = pool[Math.floor(Math.random() * pool.length)];
        if (gameMode === 2 && pool.length > 1) {
          const others = pool.filter((i) => i !== selectedHeroIdx);
          selectedHeroIdx2 = others[Math.floor(Math.random() * others.length)];
        }
        playSelectSfx();
        updateModeSelectorUI();
        renderHeroCards();
        unlockAudio();
      });

      document.getElementById('btnPickP1').addEventListener('click', () => {
        activePickSlot = 0;
        updateModeSelectorUI();
      });
      document.getElementById('btnPickP2').addEventListener('click', () => {
        activePickSlot = 1;
        updateModeSelectorUI();
      });

      const fileInput = document.getElementById('localSuperInput');
      document.getElementById('btnLoadLocalSuper').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          const targetKey = document.getElementById('selAssetTarget').value || 'hero1';
          const actionKey = document.getElementById('selAssetAction').value || 'super';
          if (!spriteCache[actionKey]) spriteCache[actionKey] = {};
          const cols = actionKey === 'crouch' ? 2 : 4;
          spriteCache[actionKey][targetKey] = analyzeSpriteSheet(img, cols);
          if (targetKey === 'small9') {
            spriteCache.bullet = analyzeEqualCellSheet(img, 4, {
              baseBottomRatio: 0.74, bodyHeightRatio: 0.48, bodyCenterXRatio: 0.42
            });
          } else if (targetKey === 'small10') {
            spriteCache.blaster = analyzeEqualCellSheet(img, 4, {
              baseBottomRatio: 0.96, bodyHeightRatio: 0.86, bodyCenterXRatio: 0.50
            });
          }
          document.getElementById('localSuperStatus').textContent = `✅ 已套用本機 1×${cols} 圖片至 [${targetKey} - ${actionKey}]！`;
        };
        img.src = url;
      });

      bindTeacherBackendEvents();

      document.getElementById('btnStartGame').addEventListener('click', () => {
        if (previewLockedHeroIdx !== null && HEROES[previewLockedHeroIdx] && !isHeroUnlocked(HEROES[previewLockedHeroIdx])) {
          playSfx('wrong');
          showToast(`🔒 ${HEROES[previewLockedHeroIdx].unlockHint || '神祕角色尚未解鎖！'}`, 3400);
          return;
        }
        onlineCoop.inMatch = false;
        onlineCoop.roster = [];
        ensureSelectedHeroesUnlocked();
        unlockAudio();
        resetGame();
      });
      document.getElementById('btnNextStage').addEventListener('click', startStage2);
      document.getElementById('btnReviveCheckpoint').addEventListener('click', reviveFromCheckpoint);
      document.getElementById('btnRetry').addEventListener('click', () => {
        if (gameState !== 'win') clearCarriedStageItems();
        if (onlineCoop.inMatch) {
          if (!onlineCoop.isHost) {
            showToast('⏳ 請等待房主（1P）發起全隊重新挑戰！', 2200);
            return;
          }
          hostStartOnlineCoopStage(currentStage);
          return;
        }
        resetGame(false);
      });
      document.getElementById('btnBackSelect').addEventListener('click', () => {
        if (gameState !== 'win') clearCarriedStageItems();
        const wasCoopHost = onlineCoop.inMatch && onlineCoop.isHost && onlineCoop.roomRef;
        const wasCoopMember = onlineCoop.inMatch && !onlineCoop.isHost;
        if (wasCoopHost) {
          const nextUnl = currentStudent ? Math.min(MAX_STAGE, Math.max(1, Number(currentStudent.unlockedStage || 1))) : currentStage;
          const lobbySt = (gameState === 'win' && currentStage < MAX_STAGE) ? Math.min(MAX_STAGE, currentStage + 1) : currentStage;
          onlineCoop.roomRef.update({
            status: 'waiting',
            stage: Math.min(lobbySt, teacherUnlocked ? MAX_STAGE : Math.max(nextUnl, lobbySt)),
            live: null,
            actions: null,
            bossState: null
          }).catch(() => {});
          returnToOnlineCoopWaitingRoom();
          return;
        }
        if (wasCoopMember) {
          leaveCoopRoom(false);
        } else if (onlineCoop.inMatch) {
          stopOnlineCoopMatchSync();
          onlineCoop.inMatch = false;
        }
        stopGameOverMusic();
        stopSuccessMusic();
        pauseBgm();
        gameState = 'menu';
        document.getElementById('endModal').style.display = 'none';
        document.getElementById('hud').style.display = 'none';
        document.getElementById('bossHpWrap').style.display = 'none';
        document.getElementById('touchControls').style.display = 'none';
        document.getElementById('touchControls2P').style.display = 'none';
        document.getElementById('btnPause').textContent = '❚❚';
        document.getElementById('startOverlay').style.display = 'flex';
        if (typeof enforceStudentStageLock === 'function') enforceStudentStageLock(currentStudent);
        renderHeroShowcase();
        renderStudentUI();
        fetchClassLeaderboard();
        if (typeof updateCoopVoiceUI === 'function') updateCoopVoiceUI();
        playMenuMusic();
      });

      document.getElementById('btnMute').addEventListener('click', () => {
        isMuted = !isMuted;
        document.getElementById('btnMute').textContent = isMuted ? '🔇' : '🔊';
        if (isMuted) {
          stopAllVoiceAudios();
          stopMenuMusic();
          pauseBgm();
          stopGameOverMusic();
          stopSuccessMusic();
        } else {
          playBgm();
        }
      });

      document.getElementById('btnPause').addEventListener('click', () => {
        if (gameState === 'playing') {
          gameState = 'paused';
          pauseBgm();
          document.getElementById('btnPause').textContent = '▶';
          showToast('⏸️ 遊戲已暫停');
        } else if (gameState === 'paused') {
          gameState = 'playing';
          playBgm();
          document.getElementById('btnPause').textContent = '❚❚';
        }
      });

      document.getElementById('quizOptA').addEventListener('click', () => answerQuiz(0));
      document.getElementById('quizOptB').addEventListener('click', () => answerQuiz(1));

      // 🔧 防卡鍵總清除器：視窗失焦、切換分頁、彈窗或異常中斷時一律清空方向鍵與虛擬搖桿，徹底根治「一直往左卡死」Bug！
      const _joyForceResetters = [];
      function clearAllLocalInputs() {
        if (Array.isArray(playerKeys)) {
          for (const pk of playerKeys) {
            if (pk) pk.left = pk.right = pk.up = pk.down = pk.attack = false;
          }
        }
        if (Array.isArray(joyInputs)) {
          for (const ji of joyInputs) {
            if (ji) { ji.active = false; ji.x = 0; ji.y = 0; ji.upTriggered = false; }
          }
        }
        for (const fn of _joyForceResetters) {
          try { fn(); } catch (_) {}
        }
      }
      window.addEventListener('blur', clearAllLocalInputs);
      window.addEventListener('contextmenu', clearAllLocalInputs);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearAllLocalInputs();
      });

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        const k = (e.key || '').toLowerCase();
        const code = e.code || '';
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) ||
            ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }
        if (gameState === 'quiz' || (onlineCoop.inMatch && activeQuiz)) {
          if (k === '1' || k === 'a' || code === 'Digit1' || code === 'KeyA') answerQuiz(0);
          else if (k === '2' || k === 'b' || code === 'Digit2' || code === 'KeyB') answerQuiz(1);
          return;
        }

        // 本地主角鍵盤控制（同時比對 e.code 與 e.key，避免中文輸入法／Shift 切換導致放開鍵漏判而卡死！）
        const localSlot = gameMode === 2 ? 0 : getLocalControlSlot();
        const localP = gameMode === 2 ? players[0] : getLocalPlayer();
        const isLeft  = (k === 'a' || code === 'KeyA' || (gameMode === 1 && (k === 'arrowleft'  || code === 'ArrowLeft')));
        const isRight = (k === 'd' || code === 'KeyD' || (gameMode === 1 && (k === 'arrowright' || code === 'ArrowRight')));
        const isDown  = (k === 's' || code === 'KeyS' || (gameMode === 1 && (k === 'arrowdown'  || code === 'ArrowDown')));
        const isUp    = (k === 'w' || code === 'KeyW' || k === ' ' || code === 'Space' || (gameMode === 1 && (k === 'arrowup' || code === 'ArrowUp')));

        if (isLeft)  playerKeys[localSlot].left = true;
        if (isRight) playerKeys[localSlot].right = true;
        if (isDown)  playerKeys[localSlot].down = true;
        if (isUp) {
          if (!playerKeys[localSlot].up) doJump(localP);
          playerKeys[localSlot].up = true;
        }
        if (k === 'f' || code === 'KeyF' || k === 'z' || code === 'KeyZ' || (gameMode === 1 && (k === 'j' || code === 'KeyJ'))) {
          playerKeys[localSlot].attack = true;
          const isCh13Space = (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53);
          if (isCh13Space || !(typeof isContraStage === 'function' && isContraStage())) {
            if (!e.repeat || !isCh13Space) doAttack(localP);
          }
        }
        if (k === 'g' || code === 'KeyG' || k === 'x' || code === 'KeyX' || (gameMode === 1 && (k === 'k' || code === 'KeyK'))) doUltimate(localP);
        if (k === 'e' || code === 'KeyE' || k === 'c' || code === 'KeyC') { if (typeof doThrowGrenade === 'function') doThrowGrenade(localP); }

        // 2P 鍵盤控制（雙人模式限定）
        if (gameMode === 2 && players[1]) {
          if (k === 'arrowleft'  || code === 'ArrowLeft')  playerKeys[1].left = true;
          if (k === 'arrowright' || code === 'ArrowRight') playerKeys[1].right = true;
          if (k === 'arrowdown'  || code === 'ArrowDown')  playerKeys[1].down = true;
          if (k === 'arrowup'    || code === 'ArrowUp') {
            if (!playerKeys[1].up) doJump(players[1]);
            playerKeys[1].up = true;
          }
          if (k === 'enter' || k === 'l' || code === 'KeyL' || k === '/') {
            playerKeys[1].attack = true;
            doAttack(players[1]);
          }
          if (code === 'ShiftRight' || k === ';' || k === '.') doUltimate(players[1]);
          if (k === 'o' || code === 'KeyO' || k === ',') { if (typeof doThrowGrenade === 'function') doThrowGrenade(players[1]); }
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        const k = (e.key || '').toLowerCase();
        const code = e.code || '';
        const localSlotUp = gameMode === 2 ? 0 : getLocalControlSlot();
        const localPUp = gameMode === 2 ? players[0] : getLocalPlayer();
        if (k === 'a' || code === 'KeyA' || (gameMode === 1 && (k === 'arrowleft'  || code === 'ArrowLeft')))  playerKeys[localSlotUp].left = false;
        if (k === 'd' || code === 'KeyD' || (gameMode === 1 && (k === 'arrowright' || code === 'ArrowRight'))) playerKeys[localSlotUp].right = false;
        if (k === 's' || code === 'KeyS' || (gameMode === 1 && (k === 'arrowdown'  || code === 'ArrowDown')))  playerKeys[localSlotUp].down = false;
        if (k === 'w' || code === 'KeyW' || k === ' ' || code === 'Space' || (gameMode === 1 && (k === 'arrowup' || code === 'ArrowUp'))) {
          playerKeys[localSlotUp].up = false;
          releaseJump(localPUp);
        }
        if (k === 'f' || code === 'KeyF' || k === 'z' || code === 'KeyZ' || (gameMode === 1 && (k === 'j' || code === 'KeyJ'))) {
          playerKeys[localSlotUp].attack = false;
        }

        if (gameMode === 2) {
          if (k === 'arrowleft'  || code === 'ArrowLeft')  playerKeys[1].left = false;
          if (k === 'arrowright' || code === 'ArrowRight') playerKeys[1].right = false;
          if (k === 'arrowdown'  || code === 'ArrowDown')  playerKeys[1].down = false;
          if (k === 'arrowup'    || code === 'ArrowUp') {
            playerKeys[1].up = false;
            releaseJump(players[1]);
          }
          if (k === 'enter' || k === 'l' || code === 'KeyL' || k === '/') {
            playerKeys[1].attack = false;
          }
        }
      });

      function bindJoystick(baseId, knobId, slotOrLocal) {
        const joyBase = document.getElementById(baseId);
        const joyKnob = document.getElementById(knobId);
        if (!joyBase || !joyKnob) return;
        let joyPointerId = null;
        const resolveSlot = () => (slotOrLocal === 'local' ? getLocalControlSlot() : slotOrLocal);

        function updateJoy(clientX, clientY) {
          const s = resolveSlot();
          const rect = joyBase.getBoundingClientRect();
          if (!rect.width) return;
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const maxR = Math.max(12, rect.width * 0.36);
          let dx = clientX - cx;
          let dy = clientY - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
          }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          joyInputs[s].x = dx / maxR;
          joyInputs[s].y = dy / maxR;
          if (joyInputs[s].y < -0.58) {
            if (!joyInputs[s].upTriggered) {
              joyInputs[s].upTriggered = true;
              doJump(players[s]);
            }
          } else {
            joyInputs[s].upTriggered = false;
          }
        }

        function forceResetJoy() {
          const s = resolveSlot();
          joyPointerId = null;
          joyBase.classList.remove('active');
          joyKnob.classList.add('returning');
          joyKnob.style.transform = 'translate(0px, 0px)';
          if (joyInputs[s]) {
            joyInputs[s].active = false;
            joyInputs[s].x = 0;
            joyInputs[s].y = 0;
            joyInputs[s].upTriggered = false;
          }
        }
        _joyForceResetters.push(forceResetJoy);

        joyBase.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const s = resolveSlot();
          joyPointerId = e.pointerId;
          try { joyBase.setPointerCapture(e.pointerId); } catch (_) {}
          joyBase.classList.add('active');
          joyKnob.classList.remove('returning');
          joyInputs[s].active = true;
          updateJoy(e.clientX, e.clientY);
        });

        joyBase.addEventListener('pointermove', (e) => {
          if (e.pointerId !== joyPointerId) return;
          e.preventDefault();
          updateJoy(e.clientX, e.clientY);
        });

        function resetJoy(e) {
          if (joyPointerId === null) return;
          if (e && e.pointerId !== undefined && e.pointerId !== joyPointerId) return;
          forceResetJoy();
        }
        joyBase.addEventListener('pointerup', resetJoy);
        joyBase.addEventListener('pointercancel', resetJoy);
        joyBase.addEventListener('lostpointercapture', forceResetJoy);
        window.addEventListener('pointerup', resetJoy);
        window.addEventListener('pointercancel', resetJoy);
      }

      bindJoystick('joystickBase', 'joystickKnob', 'local');
      bindJoystick('joystickBaseP1', 'joystickKnobP1', 0);
      bindJoystick('joystickBaseP2', 'joystickKnobP2', 1);

      function bindActionBtn(id, fn, onUp = null) {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('touchstart', (e) => {
          e.preventDefault();
        }, { passive: false });
        el.addEventListener('touchend', (e) => {
          e.preventDefault();
        }, { passive: false });
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          unlockAudio();
          el.classList.add('active');
          fn();
        });
        const endFn = (e) => {
          if (e && e.cancelable) e.preventDefault();
          el.classList.remove('active');
          if (onUp) onUp();
        };
        el.addEventListener('pointerup', endFn);
        el.addEventListener('pointercancel', endFn);
      }

      bindActionBtn('btnJump', () => doJump(getLocalPlayer()), () => releaseJump(getLocalPlayer()));
      bindActionBtn('btnAtk', () => {
        const s = getLocalControlSlot();
        if (playerKeys[s]) playerKeys[s].attack = true;
        if ((currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) || !(typeof isContraStage === 'function' && isContraStage())) doAttack(getLocalPlayer());
      }, () => {
        const s = getLocalControlSlot();
        if (playerKeys[s]) playerKeys[s].attack = false;
      });
      bindActionBtn('btnSp', () => doUltimate(getLocalPlayer()));
      bindActionBtn('btnBomb', () => { if (typeof doThrowGrenade === 'function') doThrowGrenade(getLocalPlayer()); });

      bindActionBtn('btnJumpP1', () => doJump(players[0]), () => releaseJump(players[0]));
      bindActionBtn('btnAtkP1', () => {
        if (playerKeys[0]) playerKeys[0].attack = true;
        if ((currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53) || !(typeof isContraStage === 'function' && isContraStage())) doAttack(players[0]);
      }, () => {
        if (playerKeys[0]) playerKeys[0].attack = false;
      });
      bindActionBtn('btnSpP1', () => doUltimate(players[0]));
      bindActionBtn('btnBombP1', () => { if (typeof doThrowGrenade === 'function') doThrowGrenade(players[0]); });

      bindActionBtn('btnJumpP2', () => doJump(players[1]), () => releaseJump(players[1]));
      bindActionBtn('btnAtkP2', () => {
        if (playerKeys[1]) playerKeys[1].attack = true;
        doAttack(players[1]);
      }, () => {
        if (playerKeys[1]) playerKeys[1].attack = false;
      });
      bindActionBtn('btnSpP2', () => doUltimate(players[1]));
      bindActionBtn('btnBombP2', () => { if (typeof doThrowGrenade === 'function') doThrowGrenade(players[1]); });

      // 排行榜與常錯題本事件綁定
      document.getElementById('btnOpenRecStart').addEventListener('click', () => openRecModal('wrong'));
      document.getElementById('btnOpenRecEnd').addEventListener('click', () => openRecModal('board'));
      document.getElementById('btnCloseRec').addEventListener('click', closeRecModal);
      document.getElementById('tabBoard').addEventListener('click', () => renderRecordModal('board'));
      document.getElementById('tabWrong').addEventListener('click', () => { renderRecordModal('wrong'); fetchCloudWrongStats(true); });
      document.getElementById('tabLogs').addEventListener('click', () => renderRecordModal('logs'));
      document.getElementById('btnSaveRec').addEventListener('click', saveCurrentChallengeRecord);
      document.getElementById('btnExportCsv').addEventListener('click', exportRecordsCsv);
      document.getElementById('btnClearRec').addEventListener('click', () => {
        if (confirm('確定要清空本機所有的學生學習紀錄與排行榜嗎？')) {
          localStorage.removeItem(REC_STORAGE_KEY);
          renderRecordModal(recActiveTab);
        }
      });
      const stuInp = document.getElementById('stuNameInput');
      if (stuInp) {
        stuInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            saveCurrentChallengeRecord();
          }
        });
      }
    }

