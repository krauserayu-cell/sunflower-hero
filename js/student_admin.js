/* js/student_admin.js — 學生登入、星等排位、錯題本與特訓營、老師後台與商城衣櫃 */
'use strict';

    /* ================================================================
       SECTION 11B: 班級學習紀錄、常錯題本與 Google 試算表雲端同步
       ================================================================ */
    const REC_STORAGE_KEY = 'tsps_sunflower_mario_records_v1';
    const CLOUD_SHEET_URL = DEFAULT_CLOUD_URL;
    let recActiveTab = 'board';

    let cloudWrongStats = [];
    let cloudWrongStudentsPool = [];
    let cloudWrongLoading = false;
    let mergedWrongListCache = [];
    let activeReviewIdx = 0;
    let reviewHideNames = false;
    let activeReviewData = null;

    function loadRecords() {
      try {
        const raw = localStorage.getItem(REC_STORAGE_KEY);
        if (!raw) return { entries: [], wrongMap: {}, quizStatsMap: {} };
        const parsed = JSON.parse(raw);
        return {
          entries: Array.isArray(parsed.entries) ? parsed.entries : [],
          wrongMap: parsed.wrongMap && typeof parsed.wrongMap === 'object' ? parsed.wrongMap : {},
          quizStatsMap: parsed.quizStatsMap && typeof parsed.quizStatsMap === 'object' ? parsed.quizStatsMap : {}
        };
      } catch (e) {
        return { entries: [], wrongMap: {}, quizStatsMap: {} };
      }
    }

    function recordQuizHistoryToLocalStats(quizHistory, stuName, stuAccount) {
      if (!Array.isArray(quizHistory) || !quizHistory.length) return;
      const store = loadRecords();
      if (!store.quizStatsMap) store.quizStatsMap = {};
      if (!store.wrongMap) store.wrongMap = {};
      const cleanName = String(stuName || stuAccount || '訪客').trim();
      const cleanAcc = (stuAccount && stuAccount !== 'guest') ? String(stuAccount).trim() : '';

      for (const h of quizHistory) {
        const qText = String(h.q || '').trim();
        if (!qText) continue;
        if (!store.quizStatsMap[qText]) {
          store.quizStatsMap[qText] = {
            q: qText,
            a: String(h.correctAns || ''),
            subject: String(h.subject || ''),
            totalCount: 0,
            wrongCount: 0,
            wrongStudents: {},
            pickedWrongs: {}
          };
        }
        const st = store.quizStatsMap[qText];
        st.totalCount = Number(st.totalCount || 0) + 1;
        if (!st.a && h.correctAns) st.a = String(h.correctAns);
        if (!st.subject && h.subject) st.subject = String(h.subject);

        if (!h.isCorrect) {
          st.wrongCount = Number(st.wrongCount || 0) + 1;
          const sk = cleanAcc ? cleanAcc.toLowerCase() : ('name:' + cleanName);
          if (!st.wrongStudents) st.wrongStudents = {};
          if (!st.wrongStudents[sk]) {
            st.wrongStudents[sk] = { account: cleanAcc, name: cleanName, count: 0 };
          }
          st.wrongStudents[sk].count++;
          const picked = String(h.pickedAns || '').trim();
          if (picked && picked !== st.a && !picked.includes('超時')) {
            if (!st.pickedWrongs) st.pickedWrongs = {};
            st.pickedWrongs[picked] = (st.pickedWrongs[picked] || 0) + 1;
          }

          if (!store.wrongMap[qText]) {
            store.wrongMap[qText] = { q: qText, a: st.a, count: 0, students: [] };
          }
          store.wrongMap[qText].count++;
          if (cleanName && !store.wrongMap[qText].students.includes(cleanName)) {
            store.wrongMap[qText].students.push(cleanName);
          }
        }
      }
      saveRecordsStore(store);
    }

    function getMergedWrongStatsList() {
      // 若雲端已有全班彙整資料，優先以雲端資料為主並補入本機尚未同步的紀錄
      if (Array.isArray(cloudWrongStats) && cloudWrongStats.length > 0) {
        mergedWrongListCache = cloudWrongStats.slice();
        return mergedWrongListCache;
      }
      const store = loadRecords();
      const map = {};

      // 先讀新版 quizStatsMap（含總作答數與精準錯誤率）
      Object.values(store.quizStatsMap || {}).forEach((st) => {
        if (!st || !st.q || Number(st.wrongCount || 0) <= 0) return;
        const total = Math.max(Number(st.totalCount || 0), Number(st.wrongCount || 0));
        const wrong = Number(st.wrongCount || 0);
        const wStus = Object.values(st.wrongStudents || {}).sort((a, b) => b.count - a.count);
        const pWrongs = Object.keys(st.pickedWrongs || {}).sort((a, b) => (st.pickedWrongs[b] || 0) - (st.pickedWrongs[a] || 0));
        map[st.q] = {
          q: st.q,
          a: st.a || '',
          subject: st.subject || '',
          totalCount: total,
          wrongCount: wrong,
          errorRate: total > 0 ? Math.round((wrong / total) * 100) : 100,
          wrongStudents: wStus,
          pickedWrongs: pWrongs
        };
      });

      // 相容舊版 wrongMap
      Object.values(store.wrongMap || {}).forEach((w) => {
        if (!w || !w.q || map[w.q]) return;
        const cnt = Math.max(1, Number(w.count || 1));
        map[w.q] = {
          q: w.q,
          a: w.a || '',
          subject: '',
          totalCount: cnt,
          wrongCount: cnt,
          errorRate: 100,
          wrongStudents: (w.students || []).map((nm) => ({ account: '', name: nm, count: 1 })),
          pickedWrongs: []
        };
      });

      const list = Object.values(map);
      list.sort((a, b) => {
        if (b.errorRate !== a.errorRate) return b.errorRate - a.errorRate;
        if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
        return b.totalCount - a.totalCount;
      });
      mergedWrongListCache = list;
      return list;
    }

    async function fetchCloudWrongStats(silent = false) {
      cloudWrongLoading = true;
      if (recActiveTab === 'wrong' && document.getElementById('recModal').style.display === 'flex') {
        renderRecordModal('wrong');
      }
      const res = await cloudStudentApi({ action: 'wrongStats' }, 8000);
      cloudWrongLoading = false;
      if (res && res.ok && Array.isArray(res.wrongStats)) {
        cloudWrongStats = res.wrongStats;
        if (Array.isArray(res.students)) {
          cloudWrongStudentsPool = res.students;
          classLeaderboard = normalizeAndSortLeaderboard(res.students);
        }
        if (!silent) showToast(`☁️ 已同步全班錯題排行榜（共 ${cloudWrongStats.length} 題）！`, 2200);
      } else if (!silent) {
        showToast('ℹ️ 目前顯示本機錯題紀錄（請部署新版 Code_AppsScript_v15.js 以啟用雲端全班錯誤率同步）', 3200);
      }
      if (recActiveTab === 'wrong' && document.getElementById('recModal').style.display === 'flex') {
        renderRecordModal('wrong');
      }
    }

    function getAllKnownStudentsForAward() {
      const byKey = new Map();
      const sources = [
        ...(Array.isArray(cloudWrongStudentsPool) ? cloudWrongStudentsPool : []),
        ...(Array.isArray(classLeaderboard) ? classLeaderboard : []),
        ...Object.values(loadLocalStudentDb() || {})
      ];
      for (const s of sources) {
        if (!s || (!s.account && !s.name)) continue;
        if (s.account === 'guest') continue;
        const key = (s.account ? String(s.account).toLowerCase() : ('name:' + String(s.name)));
        if (!byKey.has(key)) {
          byKey.set(key, {
            account: String(s.account || ''),
            name: String(s.name || s.account || ''),
            seat: String(s.seat || ''),
            bankCoins: Number(s.bankCoins || 0)
          });
        }
      }
      if (currentStudent && currentStudent.account && currentStudent.account !== 'guest') {
        const ck = String(currentStudent.account).toLowerCase();
        byKey.set(ck, {
          account: currentStudent.account,
          name: currentStudent.name,
          seat: currentStudent.seat || '',
          bankCoins: Number(currentStudent.bankCoins || 0)
        });
      }
      return Array.from(byKey.values()).sort((a, b) => String(a.seat || a.account).localeCompare(String(b.seat || b.account), 'zh-Hant'));
    }

    function findWrongDistractorForQuestion(qText, correctAns, pickedWrongs) {
      try {
        const pool = getQuizPool('all');
        const found = pool.find((it) => it && it.q === qText);
        if (found && found.wrong && found.wrong !== correctAns) return found.wrong;
      } catch (e) {}
      if (Array.isArray(pickedWrongs) && pickedWrongs.length > 0 && pickedWrongs[0] !== correctAns) {
        return pickedWrongs[0];
      }
      return '以上皆非（請同學說出正確想法）';
    }

    function openClassReviewModal(idx) {
      const list = getMergedWrongStatsList();
      if (!list.length) return;
      activeReviewIdx = Math.max(0, Math.min(list.length - 1, idx));
      renderClassReviewModal();
      document.getElementById('classReviewModal').style.display = 'flex';
    }

    function closeClassReviewModal() {
      document.getElementById('classReviewModal').style.display = 'none';
    }

    function renderClassReviewModal() {
      const list = getMergedWrongStatsList();
      const item = list[activeReviewIdx];
      if (!item) return;

      const distractor = findWrongDistractorForQuestion(item.q, item.a, item.pickedWrongs);
      const swap = Math.random() < 0.5;
      activeReviewData = {
        item,
        a: swap ? distractor : item.a,
        b: swap ? item.a : distractor,
        ansIdx: swap ? 1 : 0,
        answered: false
      };

      const errBadge = document.getElementById('reviewErrBadge');
      if (errBadge) {
        errBadge.className = 'err-rate-badge ' + (item.errorRate >= 60 ? '' : (item.errorRate >= 35 ? 'mid' : 'low'));
        errBadge.textContent = `🔥 錯誤率 ${item.errorRate}%（錯 ${item.wrongCount} / 共 ${item.totalCount} 次）`;
      }
      const cntMeta = document.getElementById('reviewCountMeta');
      if (cntMeta) cntMeta.textContent = `第 ${activeReviewIdx + 1} / ${list.length} 題`;

      const namesWrap = document.getElementById('reviewWrongNamesWrap');
      if (namesWrap) {
        if (reviewHideNames) {
          namesWrap.innerHTML = '<span style="color:#94a3b8;">🙈 已隱藏答錯名單（點擊右上角可顯示）</span>';
        } else {
          const stus = item.wrongStudents || [];
          namesWrap.innerHTML = stus.length
            ? '<span style="font-weight:800;color:#fca5a5;">答錯同學：</span>' + stus.map((s) => `<span class="wrong-stu-chip">${escapeHtml(s.name)}${s.count > 1 ? ` ×${s.count}` : ''}</span>`).join('')
            : '<span style="color:#94a3b8;">（尚無具名紀錄）</span>';
        }
      }

      document.getElementById('reviewQText').textContent = item.q;
      document.getElementById('reviewTextA').textContent = activeReviewData.a;
      document.getElementById('reviewTextB').textContent = activeReviewData.b;

      const optA = document.getElementById('reviewOptA');
      const optB = document.getElementById('reviewOptB');
      optA.className = 'review-opt-btn';
      optB.className = 'review-opt-btn';
      const fb = document.getElementById('reviewFeedback');
      fb.className = 'review-feedback';
      fb.textContent = '';

      const rewardPanel = document.getElementById('reviewRewardPanel');
      if (rewardPanel) rewardPanel.classList.remove('highlight');
      const rewardStatus = document.getElementById('reviewRewardStatus');
      if (rewardStatus) rewardStatus.textContent = '';

      updateRewardLockUI();

      // 優先列出「這題答錯的同學」快速消錯＋加 10 金幣按鈕（需老師密碼驗證）
      const quickList = document.getElementById('reviewQuickAwardList');
      const stus = item.wrongStudents || [];
      if (quickList) {
        if (stus.length > 0) {
          quickList.innerHTML = stus.map((s, si) => `
            <button type="button" class="btn-award-coin btn-remediate-coin" data-award-idx="${si}">
              ✨ 幫 ${escapeHtml(s.name)} 消錯 +10 幣
            </button>
          `).join('');
          quickList.querySelectorAll('.btn-award-coin').forEach((btn) => {
            btn.addEventListener('click', () => {
              const target = stus[Number(btn.dataset.awardIdx)];
              if (!target) return;
              requestTeacherAuth('✨ 此為老師專用「消錯補救＋加金幣」功能，請用鍵盤輸入老師密碼解鎖：', async () => {
                btn.disabled = true;
                const res = await remediateStudentWrong(target.account, target.name, item.q, 10, true);
                btn.disabled = false;
                if (res && res.ok) {
                  btn.classList.add('awarded');
                  btn.textContent = `✅ ${target.name} 已消錯 +10 幣（${res.accuracy}%）`;
                }
              });
            });
          });
        } else {
          quickList.innerHTML = '<span style="font-size:12.5px;color:#cbd5e1;">（請從下方班級名單選擇答對的同學消錯或加金幣！）</span>';
        }
      }

      // 填入全班學生下拉選單
      const sel = document.getElementById('selReviewAwardStudent');
      if (sel) {
        const allStu = getAllKnownStudentsForAward();
        if (allStu.length > 0) {
          sel.innerHTML = allStu.map((s) => {
            const seatStr = s.seat ? `${s.seat}號 ` : '';
            return `<option value="${escapeHtml(s.account)}||${escapeHtml(s.name)}">${escapeHtml(seatStr + s.name)}（💰${s.bankCoins}幣）</option>`;
          }).join('');
        } else {
          sel.innerHTML = '<option value="">尚無班級學生名單（請先同步或登入）</option>';
        }
      }

      document.getElementById('btnReviewPrev').disabled = activeReviewIdx <= 0;
      document.getElementById('btnReviewNext').disabled = activeReviewIdx >= list.length - 1;
    }

    function resolveClassReviewChoice(choiceIdx) {
      if (!activeReviewData) return;
      const optA = document.getElementById('reviewOptA');
      const optB = document.getElementById('reviewOptB');
      const fb = document.getElementById('reviewFeedback');
      const rewardPanel = document.getElementById('reviewRewardPanel');
      optA.className = 'review-opt-btn';
      optB.className = 'review-opt-btn';

      const correctBtn = activeReviewData.ansIdx === 0 ? optA : optB;
      const pickedBtn = choiceIdx === 0 ? optA : optB;
      const isOk = choiceIdx === activeReviewData.ansIdx;

      correctBtn.classList.add('opt-correct');
      if (!isOk && choiceIdx !== -1) pickedBtn.classList.add('opt-wrong');

      if (isOk) {
        playSfx('powerup');
        fb.className = 'review-feedback ok';
        fb.textContent = `🎉 太棒了！全班答對！正確答案就是【${activeReviewData.item.a}】！快點下方按鈕幫答對的同學加 10 金幣吧！🪙`;
        if (rewardPanel) rewardPanel.classList.add('highlight');
      } else if (choiceIdx === -1) {
        playSfx('coin');
        fb.className = 'review-feedback ok';
        fb.textContent = `💡 正確答案揭曉：【${activeReviewData.item.a}】！答對的同學可以請老師按下方加 10 金幣喔！`;
        if (rewardPanel) rewardPanel.classList.add('highlight');
      } else {
        playSfx('wrong');
        fb.className = 'review-feedback bad';
        fb.textContent = `❌ 差一點點！正確答案是【${activeReviewData.item.a}】，再和全班一起討論一下為什麼吧！`;
      }
    }

    function updateRewardLockUI() {
      const btn = document.getElementById('btnToggleRewardLock');
      if (!btn) return;
      const hasPin = !!(teacherSettings.pin || '').trim();
      if (!hasPin || teacherUnlocked) {
        btn.style.borderColor = '#4ade80';
        btn.style.color = '#86efac';
        btn.textContent = hasPin ? '🔓 老師已解鎖（點此上鎖）' : '🔓 免密碼模式';
      } else {
        btn.style.borderColor = '#facc15';
        btn.style.color = '#fde047';
        btn.textContent = '🔒 老師未解鎖（點此輸入密碼）';
      }
    }

    async function awardReviewCoins(account, name, delta = 10) {
      const stEl = document.getElementById('reviewRewardStatus');
      if (stEl) { stEl.style.color = '#fde047'; stEl.textContent = `⏳ 正在幫【${name || account}】加上 ${delta} 金幣...`; }
      playSfx('coin');

      // 1. 優先呼叫雲端 Apps Script 寫入「學生帳號」持有金幣
      let cloudNewCoins = null;
      const res = await cloudStudentApi({
        action: 'awardCoins',
        account: account || '',
        name: name || '',
        delta: delta,
        reason: '全班錯題檢討答對獎勵'
      }, 7500);

      if (res && res.ok) {
        cloudNewCoins = Number(res.bankCoins || 0);
        if (Array.isArray(res.leaderboard)) {
          classLeaderboard = normalizeAndSortLeaderboard(res.leaderboard);
          cloudWrongStudentsPool = res.leaderboard;
        }
      }

      // 2. 同步更新本機學生資料庫與目前登入的學生狀態
      const db = loadLocalStudentDb();
      const accKey = account ? String(account).toLowerCase() : '';
      let finalCoins = cloudNewCoins;
      if (accKey && db[accKey]) {
        db[accKey].bankCoins = cloudNewCoins !== null ? cloudNewCoins : (Number(db[accKey].bankCoins || 0) + delta);
        finalCoins = db[accKey].bankCoins;
        saveLocalStudentDb(db);
      } else if (name) {
        const matched = Object.values(db).find((s) => s && s.name === name);
        if (matched) {
          matched.bankCoins = cloudNewCoins !== null ? cloudNewCoins : (Number(matched.bankCoins || 0) + delta);
          finalCoins = matched.bankCoins;
          saveLocalStudentDb(db);
        }
      }

      if (currentStudent && ((accKey && String(currentStudent.account || '').toLowerCase() === accKey) || (name && currentStudent.name === name))) {
        currentStudent.bankCoins = finalCoins !== null ? finalCoins : (Number(currentStudent.bankCoins || 0) + delta);
        saveStudentSession(currentStudent);
        renderStudentUI();
      }

      const coinHint = finalCoins !== null ? `（目前錢包：💰 ${finalCoins} 幣）` : '';
      if (res && res.ok) {
        if (stEl) { stEl.style.color = '#4ade80'; stEl.textContent = `✅ 已同步雲端！幫【${name || account}】+${delta} 金幣 ${coinHint}`; }
        showToast(`🪙 已幫【${name || account}】加上 ${delta} 個金幣！${coinHint}`, 2800);
        // 更新下拉選單顯示的最新金幣餘額
        const sel = document.getElementById('selReviewAwardStudent');
        if (sel) {
          const prevVal = sel.value;
          const allStu = getAllKnownStudentsForAward();
          sel.innerHTML = allStu.map((s) => {
            const seatStr = s.seat ? `${s.seat}號 ` : '';
            return `<option value="${escapeHtml(s.account)}||${escapeHtml(s.name)}">${escapeHtml(seatStr + s.name)}（💰${s.bankCoins}幣）</option>`;
          }).join('');
          if (prevVal) sel.value = prevVal;
        }
        return true;
      } else {
        if (stEl) { stEl.style.color = '#fb923c'; stEl.textContent = `⚠️ 本機已幫【${name || account}】+${delta} 幣（雲端未連線，請確認已部署 Code_AppsScript_v16.js）`; }
        showToast(`🪙 已於本機幫【${name || account}】+${delta} 金幣！（雲端同步需更新 Apps Script）`, 3200);
        return true;
      }
    }

    /* ================================================================
       錯題補救核心引擎（個人錯題特訓營 ＋ 老師大屏一鍵消錯）
       ================================================================ */
    function decrementLocalWrongRecord(qText, account, name) {
      if (!qText) return;
      try {
        const store = loadRecords();
        const st = store.quizStatsMap && store.quizStatsMap[qText];
        if (st && Number(st.wrongCount || 0) > 0) {
          st.wrongCount = Math.max(0, Number(st.wrongCount || 0) - 1);
          const accKey = account ? String(account).toLowerCase() : '';
          const nameKey = name ? ('name:' + String(name)) : '';
          if (st.wrongStudents) {
            const targetKey = (accKey && st.wrongStudents[accKey]) ? accKey : ((nameKey && st.wrongStudents[nameKey]) ? nameKey : '');
            if (targetKey && st.wrongStudents[targetKey]) {
              st.wrongStudents[targetKey].count = Math.max(0, Number(st.wrongStudents[targetKey].count || 1) - 1);
              if (st.wrongStudents[targetKey].count <= 0) delete st.wrongStudents[targetKey];
            }
          }
          saveRecordsStore(store);
        }
      } catch (e) {}
    }

    async function remediateStudentWrong(account, name, questionText, coinDelta = 2, fromTeacherReview = false) {
      const stEl = fromTeacherReview ? document.getElementById('reviewRewardStatus') : null;
      if (stEl) {
        stEl.style.color = '#fde047';
        stEl.textContent = `⏳ 正在幫【${name || account}】消除錯題並 +${coinDelta} 金幣...`;
      }
      playSfx('powerup');

      const accKey = account ? String(account).toLowerCase() : '';
      let res = null;
      if (accKey && accKey !== 'guest') {
        res = await cloudStudentApi({
          action: 'remediateWrong',
          account: account || '',
          name: name || '',
          question: questionText || '',
          coinDelta: coinDelta
        }, 8000);
      }

      let updatedStu = (res && res.ok && res.student) ? res.student : null;
      if (res && res.ok && Array.isArray(res.leaderboard)) {
        classLeaderboard = normalizeAndSortLeaderboard(res.leaderboard);
        cloudWrongStudentsPool = res.leaderboard;
        renderMiniRankTicker();
      }

      // 同步更新本機學生資料庫
      const db = loadLocalStudentDb();
      let localTarget = (accKey && db[accKey]) ? db[accKey] : (name ? Object.values(db).find((s) => s && s.name === name) : null);
      if (updatedStu) {
        const key = String(updatedStu.account || accKey || '').toLowerCase();
        if (key && key !== 'guest') {
          db[key] = { ...(db[key] || {}), ...updatedStu };
          saveLocalStudentDb(db);
          localTarget = db[key];
        }
      } else if (localTarget) {
        const tot = Math.max(0, Number(localTarget.totalQ || 0));
        const cor = Math.max(0, Number(localTarget.correctQ || 0));
        localTarget.correctQ = tot > 0 ? Math.min(tot, cor + 1) : cor;
        localTarget.accuracy = tot > 0 ? Math.round((localTarget.correctQ / tot) * 100) : 100;
        localTarget.bankCoins = Number(localTarget.bankCoins || 0) + coinDelta;
        localTarget.tier = calcStudentTier(localTarget.totalStars || 0, localTarget.unlockedStage || 1, localTarget.stageStars || {}, localTarget.accuracy, localTarget.correctQ || 0);
        saveLocalStudentDb(db);
      }

      // 若對象就是目前登入的學生，立即更新 Session 與大廳顯示
      let finalAcc = updatedStu ? updatedStu.accuracy : (localTarget ? localTarget.accuracy : null);
      let finalTier = updatedStu ? updatedStu.tier : (localTarget ? localTarget.tier : '');
      let finalCoins = updatedStu ? updatedStu.bankCoins : (localTarget ? localTarget.bankCoins : null);

      if (currentStudent && ((accKey && String(currentStudent.account || '').toLowerCase() === accKey) || (!accKey && name && currentStudent.name === name))) {
        if (updatedStu) {
          currentStudent = { ...currentStudent, ...updatedStu };
        } else {
          const tot = Math.max(0, Number(currentStudent.totalQ || 0));
          const cor = Math.max(0, Number(currentStudent.correctQ || 0));
          currentStudent.correctQ = tot > 0 ? Math.min(tot, cor + 1) : cor;
          currentStudent.accuracy = tot > 0 ? Math.round((currentStudent.correctQ / tot) * 100) : 100;
          currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + coinDelta;
          currentStudent.tier = calcStudentTier(currentStudent.totalStars || 0, currentStudent.unlockedStage || 1, currentStudent.stageStars || {}, currentStudent.accuracy, currentStudent.correctQ || 0);
        }
        finalAcc = currentStudent.accuracy;
        finalTier = currentStudent.tier;
        finalCoins = currentStudent.bankCoins;
        saveStudentSession(currentStudent);
        renderStudentUI();
      }

      decrementLocalWrongRecord(questionText, account, name);

      if (fromTeacherReview) {
        const accHint = finalAcc !== null ? `｜正確率升至 ${finalAcc}%` : '';
        const coinHint = finalCoins !== null ? `｜💰 ${finalCoins} 幣` : '';
        if (res && res.ok) {
          if (stEl) {
            stEl.style.color = '#4ade80';
            stEl.textContent = `✅ 雲端已消錯！幫【${name || account}】消除 1 題錯題並 +${coinDelta} 幣${accHint}${coinHint}`;
          }
          showToast(`✨ 已幫【${name || account}】訂正消錯並 +${coinDelta} 金幣！${accHint}`, 3200);
          // 同步更新下拉選單的餘額
          const sel = document.getElementById('selReviewAwardStudent');
          if (sel) {
            const prevVal = sel.value;
            const allStu = getAllKnownStudentsForAward();
            sel.innerHTML = allStu.map((s) => {
              const seatStr = s.seat ? `${s.seat}號 ` : '';
              return `<option value="${escapeHtml(s.account)}||${escapeHtml(s.name)}">${escapeHtml(seatStr + s.name)}（💰${s.bankCoins}幣）</option>`;
            }).join('');
            if (prevVal) sel.value = prevVal;
          }
        } else {
          if (stEl) {
            stEl.style.color = '#fb923c';
            stEl.textContent = `⚠️ 本機已幫【${name || account}】消錯 +${coinDelta} 幣（請部署 Code_AppsScript_v16.js 啟用雲端消錯）`;
          }
          showToast(`✨ 本機已消錯 +${coinDelta} 金幣！（雲端同步需部署 v16）`, 3200);
        }
      }

      return {
        ok: true,
        cloudSynced: !!(res && res.ok),
        accuracy: finalAcc !== null ? finalAcc : (currentStudent ? currentStudent.accuracy : 100),
        tier: finalTier,
        bankCoins: finalCoins
      };
    }

    /* ---------------- 個人錯題特訓營（Bootcamp）互動控制 ---------------- */
    let bootcampQueue = [];
    let bootcampCurrent = null;
    let bootcampSavedCount = 0;
    let bootcampLocked = false;

    function updateBootcampHeaderUI() {
      const nmEl = document.getElementById('bcStudentName');
      const accEl = document.getElementById('bcAccuracy');
      const tierEl = document.getElementById('bcTierBadge');
      const remEl = document.getElementById('bcRemainCount');
      const savEl = document.getElementById('bcSavedCount');
      if (nmEl) nmEl.textContent = currentStudent ? currentStudent.name : '訪客冒險家';
      const accVal = currentStudent ? Number(currentStudent.accuracy || 0) : 0;
      if (accEl) accEl.textContent = accVal + '%';
      if (tierEl && currentStudent) {
        const tInfo = getStudentTierInfo(currentStudent.totalStars || 0, currentStudent.unlockedStage || 1, currentStudent.stageStars || {}, accVal, currentStudent.correctQ || 0);
        tierEl.textContent = tInfo.name;
        tierEl.className = 'stu-tier-pill tier-' + tInfo.level;
      }
      if (remEl) remEl.textContent = String(bootcampQueue.length);
      if (savEl) savEl.textContent = String(bootcampSavedCount);
    }

    function getLocalMyWrongsList() {
      const store = loadRecords();
      const accKey = (currentStudent && currentStudent.account && currentStudent.account !== 'guest')
        ? String(currentStudent.account).toLowerCase() : '';
      const nameKey = currentStudent && currentStudent.name ? ('name:' + currentStudent.name) : '';
      const list = [];
      Object.values(store.quizStatsMap || {}).forEach((st) => {
        if (!st || !st.q || !st.a || Number(st.wrongCount || 0) <= 0) return;
        const wMap = st.wrongStudents || {};
        const matched = (accKey && wMap[accKey] && wMap[accKey].count > 0)
          || (nameKey && wMap[nameKey] && wMap[nameKey].count > 0)
          || (!accKey && (!currentStudent || currentStudent.account === 'guest'));
        if (matched) {
          const cnt = (accKey && wMap[accKey]) ? wMap[accKey].count : ((nameKey && wMap[nameKey]) ? wMap[nameKey].count : st.wrongCount);
          const pWrongs = Object.keys(st.pickedWrongs || {});
          list.push({ q: st.q, a: st.a, subject: st.subject || '', wrongCount: Math.max(1, Number(cnt || 1)), pickedWrongs: pWrongs });
        }
      });
      return list.sort((a, b) => b.wrongCount - a.wrongCount);
    }

    async function openBootcampModal() {
      const modal = document.getElementById('bootcampModal');
      if (!modal) return;
      bootcampQueue = [];
      bootcampCurrent = null;
      bootcampSavedCount = 0;
      bootcampLocked = false;

      document.getElementById('bootcampLoadingView').style.display = 'flex';
      document.getElementById('bootcampEmptyView').style.display = 'none';
      document.getElementById('bootcampQuizView').style.display = 'none';
      updateBootcampHeaderUI();
      modal.style.display = 'flex';

      let list = [];
      if (currentStudent && currentStudent.account && currentStudent.account !== 'guest') {
        const res = await cloudStudentApi({
          action: 'getMyWrongs',
          account: currentStudent.account,
          name: currentStudent.name
        }, 8000);
        if (res && res.ok) {
          if (res.student) {
            currentStudent = { ...currentStudent, ...res.student };
            saveStudentSession(currentStudent);
            renderStudentUI();
          }
          if (Array.isArray(res.myWrongs)) {
            list = res.myWrongs;
          }
        } else {
          list = getLocalMyWrongsList();
        }
      } else {
        list = getLocalMyWrongsList();
      }

      bootcampQueue = list.slice();
      document.getElementById('bootcampLoadingView').style.display = 'none';
      updateBootcampHeaderUI();

      if (bootcampQueue.length === 0) {
        const emptyTitle = document.getElementById('bcEmptyTitle');
        const emptyDesc = document.getElementById('bcEmptyDesc');
        if (emptyTitle) emptyTitle.textContent = '🎉 太強了！目前沒有待訂正的錯題！';
        if (emptyDesc) emptyDesc.textContent = '你目前所有答錯的題目都已經訂正完畢（或還沒有錯題紀錄）！去闖關挑戰更高星等吧！';
        document.getElementById('bootcampEmptyView').style.display = 'flex';
      } else {
        document.getElementById('bootcampQuizView').style.display = 'flex';
        renderBootcampQuestion();
      }
    }

    function closeBootcampModal() {
      const modal = document.getElementById('bootcampModal');
      if (modal) modal.style.display = 'none';
      renderStudentUI();
    }

    function renderBootcampQuestion() {
      updateBootcampHeaderUI();
      if (!bootcampQueue.length) {
        document.getElementById('bootcampQuizView').style.display = 'none';
        const emptyTitle = document.getElementById('bcEmptyTitle');
        const emptyDesc = document.getElementById('bcEmptyDesc');
        if (emptyTitle) emptyTitle.textContent = `🏆 恭喜完訓！本次共救回 ${bootcampSavedCount} 題錯題！`;
        if (emptyDesc) emptyDesc.textContent = `你目前的答對率已提升至 ${currentStudent ? currentStudent.accuracy : 100}%，排位也同步更新完成！繼續保持這股氣勢去闖關吧！`;
        document.getElementById('bootcampEmptyView').style.display = 'flex';
        playSfx('win');
        return;
      }

      const item = bootcampQueue[0];
      const distractor = findWrongDistractorForQuestion(item.q, item.a, item.pickedWrongs);
      const swap = Math.random() < 0.5;
      bootcampCurrent = {
        item,
        a: swap ? distractor : item.a,
        b: swap ? item.a : distractor,
        ansIdx: swap ? 1 : 0
      };
      bootcampLocked = false;

      document.getElementById('bootcampQText').textContent = item.q;
      document.getElementById('bootcampTextA').textContent = bootcampCurrent.a;
      document.getElementById('bootcampTextB').textContent = bootcampCurrent.b;
      document.getElementById('bootcampOptA').className = 'review-opt-btn';
      document.getElementById('bootcampOptB').className = 'review-opt-btn';
      const fb = document.getElementById('bootcampFeedback');
      fb.className = 'review-feedback';
      fb.textContent = '';
      document.getElementById('btnBootcampNext').style.display = 'none';
    }

    async function answerBootcampQuestion(choiceIdx) {
      if (!bootcampCurrent || bootcampLocked) return;
      bootcampLocked = true;

      const optA = document.getElementById('bootcampOptA');
      const optB = document.getElementById('bootcampOptB');
      const fb = document.getElementById('bootcampFeedback');
      const nextBtn = document.getElementById('btnBootcampNext');

      const correctBtn = bootcampCurrent.ansIdx === 0 ? optA : optB;
      const pickedBtn = choiceIdx === 0 ? optA : optB;
      const isOk = choiceIdx === bootcampCurrent.ansIdx;

      correctBtn.classList.add('opt-correct');
      if (!isOk) pickedBtn.classList.add('opt-wrong');

      const item = bootcampCurrent.item;
      if (isOk) {
        const prevAcc = currentStudent ? Number(currentStudent.accuracy || 0) : 0;
        const prevTier = currentStudent ? String(currentStudent.tier || '') : '';
        fb.className = 'review-feedback ok';
        fb.textContent = '⏳ 訂正答對！正在同步消除錯題並計算最新答對率...';

        const res = await remediateStudentWrong(
          currentStudent ? currentStudent.account : 'guest',
          currentStudent ? currentStudent.name : '訪客',
          item.q,
          2,
          false
        );

        bootcampSavedCount++;
      try {
        const _wBc = getStudentWardrobe();
        _wBc.stats.bootcampSaved = Number(_wBc.stats.bootcampSaved || 0) + 1;
        saveStudentWardrobe(_wBc);
      } catch (e) {}
        bootcampQueue.shift();
        if (item.wrongCount > 1) {
          // 若同一題以前錯過多次，減 1 次後排到隊伍最後讓學生能繼續救回
          bootcampQueue.push({ ...item, wrongCount: item.wrongCount - 1 });
        }
        updateBootcampHeaderUI();

        const newAcc = res ? res.accuracy : prevAcc;
        const accDeltaStr = newAcc > prevAcc ? `${prevAcc}% ➡ ${newAcc}% 📈` : `${newAcc}%`;
        const tierUpStr = (res && res.tier && prevTier && res.tier !== prevTier) ? ` 🎉 恭喜晉升【${res.tier}】！` : '';
        fb.textContent = `🎉 訂正過關！已消除 1 筆錯題（正確率 ${accDeltaStr}）＋獲得 🪙 2 鼓勵金幣！${tierUpStr}`;
        if (nextBtn) {
          nextBtn.textContent = bootcampQueue.length > 0 ? '下一題特訓 ➡' : '🏆 查看完訓成果';
          nextBtn.style.display = 'inline-block';
        }
      } else {
        playSfx('wrong');
        bootcampQueue.shift();
        bootcampQueue.push(item); // 排到最後面再練一次
        fb.className = 'review-feedback bad';
        fb.textContent = `❌ 差一點點！正確答案是【${item.a}】，記起來後等等再挑戰一次把它消掉！`;
        if (nextBtn) {
          nextBtn.textContent = '先練習下一題 ➡';
          nextBtn.style.display = 'inline-block';
        }
      }
    }

    function bindBootcampEvents() {
      const btnOpen = document.getElementById('btnOpenBootcamp');
      const chipAcc = document.getElementById('stuAccuracyChip');
      const btnClose = document.getElementById('btnCloseBootcamp');
      const btnDone = document.getElementById('btnBootcampDoneClose');
      const optA = document.getElementById('bootcampOptA');
      const optB = document.getElementById('bootcampOptB');
      const btnNext = document.getElementById('btnBootcampNext');

      if (btnOpen) btnOpen.addEventListener('click', openBootcampModal);
      if (chipAcc) chipAcc.addEventListener('click', openBootcampModal);
      if (btnClose) btnClose.addEventListener('click', closeBootcampModal);
      if (btnDone) btnDone.addEventListener('click', closeBootcampModal);
      if (optA) optA.addEventListener('click', () => answerBootcampQuestion(0));
      if (optB) optB.addEventListener('click', () => answerBootcampQuestion(1));
      if (btnNext) btnNext.addEventListener('click', renderBootcampQuestion);
    }

    function saveRecordsStore(store) {
      try {
        localStorage.setItem(REC_STORAGE_KEY, JSON.stringify(store));
      } catch (e) {}
    }

    async function syncRecordsToSheet(batchRecords) {
      const targetUrl = (teacherSettings.cloudUrl || CLOUD_SHEET_URL || '').trim();
      if (!targetUrl || !batchRecords || !batchRecords.length) return { ok: false, reason: 'no_url' };
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
      try {
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ source: 'tsps_sunflower_mario', records: batchRecords }),
          signal: controller ? controller.signal : undefined
        });
        if (timer) clearTimeout(timer);
        if (!res.ok) return { ok: false, reason: 'http_' + res.status };
        const data = await res.json().catch(() => ({}));
        if (data && data.ok === false) return { ok: false, reason: data.error || 'gas_error' };
        return { ok: true };
      } catch (err) {
        if (timer) clearTimeout(timer);
        return { ok: false, reason: (err && err.name === 'AbortError') ? 'timeout' : 'network' };
      }
    }

    async function saveCurrentChallengeRecord() {
      const stEl = document.getElementById('saveStatus');
      if (!lastRunSummary) {
        if (stEl) stEl.textContent = '目前沒有可儲存的挑戰紀錄。';
        return;
      }
      const inp = document.getElementById('stuNameInput');
      const rawName = inp && inp.value ? inp.value.trim() : '';
      const labelName = rawName || lastRunSummary.heroName;
      const store = loadRecords();
      const nowStr = new Date().toLocaleString('zh-TW', { hour12: false });

      const entry = {
        id: Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        time: nowStr,
        name: labelName,
        heroName: lastRunSummary.heroName,
        mode: lastRunSummary.mode,
        quizMode: lastRunSummary.quizMode,
        sec: lastRunSummary.sec,
        finished: lastRunSummary.finished,
        pts: lastRunSummary.pts,
        kos: lastRunSummary.kos,
        totalQ: lastRunSummary.totalQ,
        correctQ: lastRunSummary.correctQ,
        wrongQ: lastRunSummary.wrongQ,
        acc: lastRunSummary.acc,
        wrongs: lastRunSummary.wrongs
      };

      store.entries.unshift(entry);
      for (const w of (entry.wrongs || [])) {
        if (!store.wrongMap[w.q]) {
          store.wrongMap[w.q] = { q: w.q, a: w.a, count: 0, students: [] };
        }
        store.wrongMap[w.q].count++;
        if (labelName && !store.wrongMap[w.q].students.includes(labelName)) {
          store.wrongMap[w.q].students.push(labelName);
        }
      }
      if (store.entries.length > 200) store.entries.length = 200;
      saveRecordsStore(store);

      if (stEl) {
        stEl.style.color = '#b45309';
        stEl.textContent = '✅ 本機已儲存，正在同步寫入 Google 試算表…';
      }
      playSfx('powerup');

      const cloudRes = await syncRecordsToSheet([entry]);
      if (stEl) {
        if (cloudRes.ok) {
          stEl.style.color = '#15803d';
          stEl.textContent = '✅ 本機與 Google 試算表皆已同步儲存！';
        } else {
          stEl.style.color = '#c2410c';
          stEl.textContent = '✅ 本機已儲存（雲端試算表連線逾時或離線）';
        }
      }
    }

    function renderRecordModal(tabName) {
      if (tabName) recActiveTab = tabName;
      document.getElementById('tabBoard').classList.toggle('active', recActiveTab === 'board');
      document.getElementById('tabWrong').classList.toggle('active', recActiveTab === 'wrong');
      document.getElementById('tabLogs').classList.toggle('active', recActiveTab === 'logs');

      const store = loadRecords();
      const body = document.getElementById('recBody');
      if (!body) return;

      if (recActiveTab === 'board') {
        if (!store.entries.length) {
          body.innerHTML = '<div style="padding:24px;text-align:center;color:#94a3b8;">目前還沒有學生挑戰紀錄，破關後輸入姓名即可儲存！</div>';
          return;
        }
        const sorted = store.entries.slice().sort((a, b) => {
          if (a.finished !== b.finished) return a.finished ? -1 : 1;
          if (b.acc !== a.acc) return b.acc - a.acc;
          if (b.pts !== a.pts) return b.pts - a.pts;
          return a.sec - b.sec;
        });
        const rows = sorted.slice(0, 30).map((e, idx) => {
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : String(idx + 1);
          const qTxt = e.totalQ > 0 ? `${e.acc}% (${e.correctQ}/${e.totalQ})` : '無作答';
          return `<tr>
            <td><b>${medal}</b></td>
            <td><b>${e.name}</b><br><small style="color:#94a3b8;">${e.heroName}・${e.mode}</small></td>
            <td>${qTxt}</td>
            <td>${e.sec}s${e.finished ? '' : '<br><small style="color:#fb7185;">未通關</small>'}</td>
            <td style="color:#fde047;font-weight:900;">${e.pts} 分</td>
          </tr>`;
        }).join('');
        body.innerHTML = `<div style="margin-bottom:8px;color:#86efac;font-size:13px;">排序：通關優先 → 答對率 → 得分 → 秒數（共 ${store.entries.length} 筆）</div>
          <table class="rec-table"><thead><tr><th>名次</th><th>學生</th><th>答對率</th><th>耗時</th><th>得分</th></tr></thead><tbody>${rows}</tbody></table>`;
      } else if (recActiveTab === 'wrong') {
        const list = getMergedWrongStatsList();
        const syncStatusTxt = cloudWrongLoading
          ? '⏳ 正在讀取雲端全班錯題統計...'
          : (cloudWrongStats.length > 0 ? `☁️ 已連線雲端全班統計（共 ${list.length} 題，依錯誤率由高到低排序）` : `💻 本機錯題統計（共 ${list.length} 題，依錯誤率由高到低排序）`);
        const toolbarHtml = `
          <div class="wrong-toolbar">
            <span>${syncStatusTxt}</span>
            <button type="button" class="t-pill" id="btnSyncCloudWrong" style="border-color:#38bdf8;color:#7dd3fc;">🔄 同步雲端全班錯題</button>
          </div>
        `;
        if (!list.length) {
          body.innerHTML = toolbarHtml + '<div style="padding:24px;text-align:center;color:#86efac;">太棒了！目前沒有錯題紀錄 🎉</div>';
          const btnSync = document.getElementById('btnSyncCloudWrong');
          if (btnSync) btnSync.addEventListener('click', () => fetchCloudWrongStats(false));
          return;
        }
        body.innerHTML = toolbarHtml + list.map((w, i) => {
          const badgeCls = w.errorRate >= 60 ? '' : (w.errorRate >= 35 ? 'mid' : 'low');
          const stuChips = (w.wrongStudents || []).map((s) =>
            `<span class="wrong-stu-chip">${escapeHtml(s.name)}${s.count > 1 ? ` ×${s.count}` : ''}</span>`
          ).join('') || '<span style="color:#94a3b8;">未具名</span>';
          return `
            <div class="wrong-item clickable-wrong" data-wrong-idx="${i}" title="點擊開啟全班大屏檢討與加金幣">
              <div class="wrong-top-row">
                <span class="err-rate-badge ${badgeCls}">#${i + 1} 錯誤率 ${w.errorRate}%（錯 ${w.wrongCount} / 共 ${w.totalCount} 次）</span>
                <button type="button" class="btn-review-open">📺 點擊全班檢討</button>
              </div>
              <div class="wq" style="font-size:16px;">${escapeHtml(w.q)}</div>
              <div class="wa">✔ 正確答案：${escapeHtml(w.a)}</div>
              <div class="wrong-stu-chips"><span>答錯同學：</span>${stuChips}</div>
            </div>
          `;
        }).join('');

        const btnSync = document.getElementById('btnSyncCloudWrong');
        if (btnSync) btnSync.addEventListener('click', () => fetchCloudWrongStats(false));
        body.querySelectorAll('.clickable-wrong').forEach((card) => {
          card.addEventListener('click', () => {
            openClassReviewModal(Number(card.dataset.wrongIdx || 0));
          });
        });
      } else {
        if (!store.entries.length) {
          body.innerHTML = '<div style="padding:24px;text-align:center;color:#94a3b8;">目前尚無歷史紀錄明細。</div>';
          return;
        }
        body.innerHTML = store.entries.slice(0, 40).map((e) => {
          const wList = (e.wrongs || []).map((x) => `${x.q}（選錯：${x.picked}／正解：${x.a}）`).join('；');
          return `<div class="wrong-item" style="border-left-color:#38bdf8;">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong style="color:#7dd3fc;">${e.name}（${e.heroName}）</strong>
              <span style="font-size:12px;color:#94a3b8;">${e.time}</span>
            </div>
            <div>耗時：<b>${e.sec}s</b>　答對率：<b>${e.acc}%</b>（${e.correctQ}/${e.totalQ}）　得分：<b>${e.pts}</b></div>
            ${wList ? `<div class="wn">本局錯題：${wList}</div>` : '<div style="font-size:12px;color:#86efac;">本局全對或未作答</div>'}
          </div>`;
        }).join('');
      }
    }

    function exportRecordsCsv() {
      const store = loadRecords();
      if (!store.entries.length) {
        alert('目前沒有可匯出的紀錄。');
        return;
      }
      const rows = [['時間', '學生姓名', '英雄', '模式', '題庫', '耗時(秒)', '通關', '答對數', '總題數', '答對率(%)', '總得分', '金幣', '錯題明細']];
      for (const e of store.entries) {
        const wStr = (e.wrongs || []).map((x) => `${x.q}[錯:${x.picked}/對:${x.a}]`).join(' | ');
        rows.push([e.time, e.name, e.heroName, e.mode, e.quizMode, e.sec, e.finished ? '是' : '否', e.correctQ, e.totalQ, e.acc, e.pts, e.kos, wStr]);
      }
      const CRLF = String.fromCharCode(13, 10);
      const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join(CRLF);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `向日葵英雄冒險紀錄_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function openRecModal(tabName) {
      const targetTab = tabName || recActiveTab;
      renderRecordModal(targetTab);
      document.getElementById('recModal').style.display = 'flex';
      if (targetTab === 'wrong') fetchCloudWrongStats(true);
    }

    function closeRecModal() {
      document.getElementById('recModal').style.display = 'none';
    }

    /* ================================================================
       SECTION 11C: 老師後台介面互動、自訂題庫與跳關控制
       ================================================================ */
    function renderCustomQuestionsList() {
      const list = Array.isArray(teacherSettings.customQuestions) ? teacherSettings.customQuestions : [];
      const lbl = document.getElementById('customQCountLabel');
      const box = document.getElementById('customQList');
      if (lbl) lbl.textContent = `目前自訂題庫：${list.length} 題`;
      if (!box) return;
      if (!list.length) {
        box.innerHTML = '<div style="padding:12px;text-align:center;color:#94a3b8;font-size:13px;">尚未新增自訂題目，可在上方輸入單題或批次貼上匯入。</div>';
        return;
      }
      box.innerHTML = list.map((item, idx) => `
        <div class="custom-q-item">
          <div style="flex:1;min-width:0;">
            <div style="color:#fde047;font-weight:900;">#${idx + 1} ${item.q}</div>
            <div style="color:#86efac;font-size:12px;">✔ 正解：${item.a}　<span style="color:#fca5a5;">✘ 干擾：${item.b}</span></div>
          </div>
          <button type="button" class="t-pill" data-del-cq="${idx}" style="background:#991b1b;color:#fff;border-color:#fca5a5;">刪除</button>
        </div>
      `).join('');

      box.querySelectorAll('[data-del-cq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.delCq);
          teacherSettings.customQuestions.splice(i, 1);
          saveTeacherSettings();
          renderCustomQuestionsList();
        });
      });
    }

    function syncTeacherModalUI() {
      // 1. 跳關卡片
      document.querySelectorAll('#jumpPresetGrid .jump-card').forEach((card) => {
        card.classList.toggle('selected', card.dataset.preset === teacherSettings.spawnPreset);
      });
      // 2. 跳關裝備
      document.querySelectorAll('#grpJumpGear .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === teacherSettings.jumpGear);
      });
      // 3. 題庫模式
      document.querySelectorAll('#teacherQuizModeGroup .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.qmode === teacherSettings.quizMode);
      });
      // 4. 綜合混入自訂題
      document.querySelectorAll('#grpMixCustom .t-pill').forEach((btn) => {
        btn.classList.toggle('active', (btn.dataset.val === '1') === !!teacherSettings.mixCustomInAll);
      });
      // 5. 遊戲參數
      document.querySelectorAll('#grpTimeLimit .t-pill').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.val) === Number(teacherSettings.timeLimit));
      });
      document.querySelectorAll('#grpQuizEnabled .t-pill').forEach((btn) => {
        btn.classList.toggle('active', (btn.dataset.val === '1') === !!teacherSettings.quizEnabled);
      });
      const bqmVal = teacherSettings.bossQuizMode || 'action';
      document.querySelectorAll('#grpBossQuizMode .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === bqmVal);
      });
      document.querySelectorAll('#grpStartPower .t-pill').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.val) === Number(teacherSettings.startPower));
      });
      const dmVal = teacherSettings.difficultyMode || 'standard';
      document.querySelectorAll('#grpDifficultyMode .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === dmVal);
      });
      document.querySelectorAll('#grpBossHpMult .t-pill').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.val) === Number(teacherSettings.bossHpMult));
      });
      const htVal = (teacherSettings.hideTouch === 'auto' || teacherSettings.hideTouch === undefined)
        ? 'auto'
        : (teacherSettings.hideTouch ? '1' : '0');
      document.querySelectorAll('#grpHideTouch .t-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === htVal);
      });

      if (typeof applyLobbyChatModeUI === 'function') applyLobbyChatModeUI();

      const pinInp = document.getElementById('inpTeacherPin');
      if (pinInp) pinInp.value = teacherSettings.pin ?? '';
      const urlInp = document.getElementById('inpCloudUrl');
      if (urlInp) urlInp.value = teacherSettings.cloudUrl || DEFAULT_CLOUD_URL;

      renderCustomQuestionsList();
    }

    function openTeacherModalDirect() {
      syncTeacherModalUI();
      document.getElementById('teacherModal').style.display = 'flex';
    }

    let pendingTeacherAuthCallback = null;

    function requestTeacherAuth(descText, onSuccess) {
      const requiredPin = (teacherSettings.pin || '').trim();
      if (!requiredPin || teacherUnlocked) {
        teacherUnlocked = true;
        updateRewardLockUI();
        if (typeof onSuccess === 'function') onSuccess();
        return;
      }
      pendingTeacherAuthCallback = typeof onSuccess === 'function' ? onSuccess : null;
      const descEl = document.getElementById('pinModalDesc');
      if (descEl) descEl.textContent = descText || '請用鍵盤輸入老師專用密碼並按 Enter';
      const errEl = document.getElementById('pinErrorMsg');
      if (errEl) errEl.textContent = '';
      const inp = document.getElementById('pinKeyboardInput');
      if (inp) inp.value = '';
      document.getElementById('teacherPinModal').style.display = 'flex';
      if (inp) setTimeout(() => inp.focus(), 40);
    }

    function requestOpenTeacherBackend(defaultTab = 'jump') {
      const openTab = () => {
        document.querySelectorAll('.t-tab').forEach((t) => t.classList.toggle('active', t.dataset.ttab === defaultTab));
        document.querySelectorAll('.t-pane').forEach((p) => p.classList.toggle('active', p.id === 'tPane_' + defaultTab));
        openTeacherModalDirect();
      };
      requestTeacherAuth('⚙️ 請用鍵盤輸入老師專用密碼以開啟後台設定：', openTab);
    }


    function renderTeacherBalancePane() {
      const cfg = (typeof balanceConfig !== 'undefined' && balanceConfig) ? balanceConfig : DEFAULT_BALANCE_CONFIG;
      const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
      setV('inpBalShopMult', cfg.shopPriceMult);
      setV('inpBalCosMult', cfg.cosmeticPriceMult);
      setV('inpBalStarMult', cfg.rankStarMult);
      setV('inpBalCorMult', cfg.rankCorrectMult);
      setV('inpBalMisMult', cfg.missionMult ?? 1.0);
      setV('inpBalKingAcc', cfg.kingMinAcc);
      setV('inpBalKingStars', cfg.kingMinStars);
      setV('inpBalKingCor', cfg.kingMinCorrect);
      updateTeacherBalancePreview();
    }

    function readTeacherBalanceInputs() {
      const getN = (id, def) => {
        const el = document.getElementById(id);
        const n = el ? Number(el.value) : NaN;
        return Number.isFinite(n) ? n : def;
      };
      return normalizeBalanceConfig({
        shopPriceMult: getN('inpBalShopMult', 1.0),
        cosmeticPriceMult: getN('inpBalCosMult', 1.0),
        rankStarMult: getN('inpBalStarMult', 1.0),
        rankCorrectMult: getN('inpBalCorMult', 1.0),
        missionMult: getN('inpBalMisMult', 1.0),
        kingMinAcc: getN('inpBalKingAcc', 97),
        kingMinStars: getN('inpBalKingStars', 215),
        kingMinCorrect: getN('inpBalKingCor', 1000)
      });
    }

    function updateTeacherBalancePreview() {
      const box = document.getElementById('teacherBalancePreview');
      if (!box) return;
      const tmp = readTeacherBalanceInputs();
      const sMin = Math.max(5, Math.round((40 * tmp.shopPriceMult) / 5) * 5);
      const sMax = Math.max(5, Math.round((150 * tmp.shopPriceMult) / 5) * 5);
      const cMin = Math.max(10, Math.round((120 * tmp.cosmeticPriceMult) / 10) * 10);
      const cMax = Math.max(10, Math.round((680 * tmp.cosmeticPriceMult) / 10) * 10);
      const gmStars = Math.min(MAX_STAGE * 5, Math.round(180 * tmp.rankStarMult));
      const gmCor = Math.round(750 * tmp.rankCorrectMult);
      const msStars = Math.min(MAX_STAGE * 5, Math.round(145 * tmp.rankStarMult));
      const msCor = Math.round(550 * tmp.rankCorrectMult);
      box.innerHTML = `📊 <b>目前套用預覽：</b><br>
        • 🛍️ 開場道具價格區間：<b>${sMin} ～ ${sMax} 幣</b> ｜ 👕 永久衣櫃價格區間：<b>${cMin} ～ ${cMax} 幣</b><br>
        • 👑 傳說王者：<b>${tmp.kingMinAcc}%+ / ${tmp.kingMinStars}★+ / ${tmp.kingMinCorrect}題+</b> ｜ 🔥 璀璨宗師：<b>95%+ / ${gmStars}★+ / ${gmCor}題+</b> ｜ 🌟 榮耀大師：<b>92%+ / ${msStars}★+ / ${msCor}題+</b><br>
        • 🎯 成就任務門檻（倍率 <b>${tmp.missionMult}x</b>）：博士帽 <b>${Math.round(260 * tmp.missionMult)}題</b> ｜ 星芒光翼 <b>${Math.min(MAX_STAGE * 5, Math.round(85 * tmp.missionMult))}★</b> ｜ 黃金聖衣 <b>${Math.round(950 * tmp.missionMult)}題</b>`;
    }

    function bindTeacherBackendEvents() {
      document.getElementById('btnOpenTeacher').addEventListener('click', () => requestOpenTeacherBackend('jump'));

      // 鍵盤密碼驗證
      function verifyPin() {
        const inp = document.getElementById('pinKeyboardInput');
        const errEl = document.getElementById('pinErrorMsg');
        const entered = inp ? String(inp.value || '').trim() : '';
        const requiredPin = (teacherSettings.pin || '').trim();
        if (entered === requiredPin) {
          teacherUnlocked = true;
          document.getElementById('teacherPinModal').style.display = 'none';
          if (errEl) errEl.textContent = '';
          playSfx('powerup');
          updateRewardLockUI();
          const cb = pendingTeacherAuthCallback;
          pendingTeacherAuthCallback = null;
          if (typeof cb === 'function') cb();
        } else {
          playSfx('wrong');
          if (errEl) errEl.textContent = '❌ 密碼錯誤，請重新用鍵盤輸入！';
          if (inp) { inp.value = ''; inp.focus(); }
          showToast('❌ 老師密碼錯誤，請重新輸入！', 1800);
        }
      }

      const pinInp = document.getElementById('pinKeyboardInput');
      if (pinInp) {
        pinInp.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            verifyPin();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            pendingTeacherAuthCallback = null;
            document.getElementById('teacherPinModal').style.display = 'none';
          }
        });
      }

      document.getElementById('btnPinSubmit').addEventListener('click', verifyPin);
      document.getElementById('btnPinCancel').addEventListener('click', () => {
        pendingTeacherAuthCallback = null;
        document.getElementById('teacherPinModal').style.display = 'none';
      });

      // 後台分頁切換
      document.querySelectorAll('.t-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          const target = tab.dataset.ttab;
          document.querySelectorAll('.t-tab').forEach((t) => t.classList.toggle('active', t === tab));
          document.querySelectorAll('.t-pane').forEach((p) => p.classList.toggle('active', p.id === 'tPane_' + target));
          if (target === 'gift') loadTeacherGiftStudentList();
          if (target === 'party' && typeof renderTeacherPartySchedulePane === 'function') renderTeacherPartySchedulePane();
          if (target === 'balance' && typeof renderTeacherBalancePane === 'function') renderTeacherBalancePane();
        });
      });

      const TEACHER_GIFT_PACKS = {
        phoenix: {
          title: '🔥 彩虹鳳凰・絕版 SSR 榮譽 4 件套',
          items: ['hat_phoenix', 'back_phoenix', 'aura_phoenix', 'style_phoenix'],
          equipped: { hat: 'hat_phoenix', back: 'back_phoenix', aura: 'aura_phoenix', style: 'style_phoenix' }
        },
        gold: {
          title: '🏆 黃金傳說神裝 4 件組',
          items: ['hat_crown', 'back_starwing', 'aura_thunder', 'style_gold'],
          equipped: { hat: 'hat_crown', back: 'back_starwing', aura: 'aura_thunder', style: 'style_gold' }
        },
        xmas: {
          title: '🎄 聖誕奇蹟限定 4 件全套',
          items: ['hat_santa', 'back_xmas', 'aura_xmas', 'style_xmas'],
          equipped: { hat: 'hat_santa', back: 'back_xmas', aura: 'aura_xmas', style: 'style_xmas' }
        }
      };

      async function loadTeacherGiftStudentList(forceRefresh = false) {
        const listEl = document.getElementById('teacherGiftStudentList');
        const lblEl = document.getElementById('giftStuCountLabel');
        if (!listEl) return;
        listEl.innerHTML = '<div style="color:#fde047;font-size:13px;">⏳ 正在讀取全班學生名單...</div>';
        let stuList = Array.isArray(classLeaderboard) && classLeaderboard.length ? classLeaderboard : [];
        if (forceRefresh || stuList.length === 0) {
          const res = await cloudStudentApi({ action: 'leaderboard' }, 7000);
          if (res && res.ok && Array.isArray(res.leaderboard)) {
            classLeaderboard = normalizeAndSortLeaderboard(res.leaderboard);
            stuList = classLeaderboard;
          }
        }
        const sorted = stuList.slice().sort((a, b) => Number(a.seat || 999) - Number(b.seat || 999));
        if (!sorted.length) {
          listEl.innerHTML = '<div style="color:#fb7185;font-size:13px;">⚠️ 尚未讀取到班級學生名單，請確認試算表連線或先點「重新載入」。</div>';
          return;
        }
        // 同步填充「調整解鎖關卡」下拉選單（1-1 ~ 14-1）
        const selTargetSt = document.getElementById('selTeacherTargetStage');
        if (selTargetSt && selTargetSt.options.length < STAGE_META.length) {
          selTargetSt.innerHTML = STAGE_META.map((m) =>
            `<option value="${m.num}">${m.icon} ${m.code} ${m.name}（第 ${m.num} 關）</option>`
          ).join('');
        }
        // 若 Firebase 已連線，順便讀取各生最新的老師調關紀錄，讓名單顯示最精準的解鎖關卡
        let fbWardrobes = null;
        try {
          if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
          if (onlineCoop.db) {
            const wSnap = await onlineCoop.db.ref('wardrobes').once('value');
            fbWardrobes = wSnap.val() || null;
          }
        } catch (e) {}

        if (lblEl) lblEl.textContent = `📋 勾選要管理的學生（共 ${sorted.length} 位，可單選或多選）：`;
        listEl.innerHTML = sorted.map((s) => {
          const seatTag = s.seat ? `${s.seat}號 ` : '';
          let curUnl = Math.max(1, Math.min(MAX_STAGE, Number(s.unlockedStage || 1)));
          if (fbWardrobes && s.account) {
            const wEntry = fbWardrobes[sanitizeFirebaseKey(s.account)];
            if (wEntry && wEntry.stageLockOverride && Number(wEntry.stageLockOverride.targetStage) >= 1) {
              curUnl = Math.max(1, Math.min(MAX_STAGE, Number(wEntry.stageLockOverride.targetStage)));
            }
          }
          const stCode = (STAGE_META[curUnl - 1] && STAGE_META[curUnl - 1].code) ? STAGE_META[curUnl - 1].code : `第${curUnl}關`;
          return `<label style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;background:#1e293b;border:2px solid #475569;border-radius:11px;cursor:pointer;font-size:12.5px;font-weight:800;color:#f8fafc;">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
              <input type="checkbox" class="gift-stu-chk" value="${escapeHtml(s.account)}" data-name="${escapeHtml(s.name)}" style="width:17px;height:17px;accent-color:#f59e0b;flex-shrink:0;" />
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(seatTag + s.name)}</span>
            </span>
            <span style="font-size:11px;color:#fde047;background:rgba(15,23,42,0.8);padding:2px 6px;border-radius:6px;flex-shrink:0;">${escapeHtml(stCode)}</span>
          </label>`;
        }).join('');
      }

      const btnGiftRefresh = document.getElementById('btnGiftRefreshList');
      if (btnGiftRefresh) btnGiftRefresh.addEventListener('click', () => loadTeacherGiftStudentList(true));
      const btnGiftAll = document.getElementById('btnGiftSelectAll');
      if (btnGiftAll) btnGiftAll.addEventListener('click', () => {
        document.querySelectorAll('.gift-stu-chk').forEach((c) => { c.checked = true; });
      });
      const btnGiftClear = document.getElementById('btnGiftClearAll');
      if (btnGiftClear) btnGiftClear.addEventListener('click', () => {
        document.querySelectorAll('.gift-stu-chk').forEach((c) => { c.checked = false; });
      });

      const btnSendGift = document.getElementById('btnSendTeacherGift');
      if (btnSendGift) {
        btnSendGift.addEventListener('click', async () => {
          const checked = Array.from(document.querySelectorAll('.gift-stu-chk:checked'));
          const stEl = document.getElementById('teacherGiftStatus');
          if (!checked.length) {
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '⚠️ 請先勾選至少 1 位要獎勵的學生！'; }
            return;
          }
          const packKey = (document.getElementById('selTeacherGiftPack') || {}).value || 'phoenix';
          const pack = TEACHER_GIFT_PACKS[packKey] || TEACHER_GIFT_PACKS.phoenix;
          const note = ((document.getElementById('inpTeacherGiftNote') || {}).value || '老師獎勵你認真寫功課，表現超棒！').trim();
          const autoEquip = !!((document.getElementById('chkGiftAutoEquip') || {}).checked);

          if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
          if (!onlineCoop.db) {
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ Firebase 雲端衣櫃尚未連線，請確認網路後再試！'; }
            return;
          }

          btnSendGift.disabled = true;
          if (stEl) { stEl.style.color = '#fde047'; stEl.textContent = `⏳ 正在頒發【${pack.title}】給 ${checked.length} 位學生...`; }
          let okCnt = 0;
          let lastErr = '';
          for (const chk of checked) {
            const acc = chk.value;
            const fbKey = sanitizeFirebaseKey(acc);
            try {
              const ref = onlineCoop.db.ref('wardrobes/' + fbKey);
              const snap = await ref.once('value');
              const cur = normalizeWardrobeObj(snap.val() || {});
              cur.owned = Array.from(new Set([...cur.owned, ...pack.items]));
              if (autoEquip) {
                cur.equipped = { ...cur.equipped, ...pack.equipped };
              }
              cur.updatedAt = Date.now();
              const payload = {
                ...cur,
                pendingGift: { title: pack.title, note: note, sentAt: Date.now() }
              };
              await ref.set(payload);
              if (currentStudent && String(currentStudent.account || '').trim().toLowerCase() === String(acc).trim().toLowerCase()) {
                saveStudentWardrobe(cur, currentStudent, true);
              }
              okCnt++;
            } catch (e) {
              console.error('[TeacherGift] Failed for', acc, e);
              lastErr = (e && (e.code || e.message)) ? String(e.code || e.message) : String(e);
            }
          }
          btnSendGift.disabled = false;
          if (okCnt > 0) {
            if (stEl) {
              stEl.style.color = '#4ade80';
              stEl.textContent = `✅ 已成功頒發【${pack.title}】給 ${okCnt} / ${checked.length} 位同學！學生登入即可收到驚喜並穿戴！`;
            }
            playSfx('win');
            showToast(`🎁 成功頒發傳說套裝給 ${okCnt} 位認真寫功課的同學！`, 3600);
          } else {
            const isPerm = /permission_denied|permission/i.test(lastErr);
            const hint = isPerm
              ? 'Firebase 權限被拒（請至 Firebase Console → Realtime Database → 規則，開放 wardrobes 讀寫）'
              : (lastErr || '未知錯誤，請按 F12 查看 Console');
            if (stEl) {
              stEl.style.color = '#fb7185';
              stEl.textContent = `❌ 頒發失敗（0 / ${checked.length}）：${hint}`;
            }
            playSfx('wrong');
            showToast(`❌ 頒發失敗！${isPerm ? '請檢查 Firebase 資料庫規則權限' : hint}`, 4500);
          }
        });
      }

      // 物價與排位平衡微調事件
      ['inpBalShopMult', 'inpBalCosMult', 'inpBalStarMult', 'inpBalCorMult', 'inpBalMisMult', 'inpBalKingAcc', 'inpBalKingStars', 'inpBalKingCor'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', updateTeacherBalancePreview);
      });
      const btnResetBal = document.getElementById('btnResetBalanceDefaults');
      if (btnResetBal) {
        btnResetBal.addEventListener('click', () => {
          saveBalanceConfigLocal(DEFAULT_BALANCE_CONFIG);
          renderTeacherBalancePane();
          const stEl = document.getElementById('teacherBalanceStatus');
          if (stEl) { stEl.style.color = '#fde047'; stEl.textContent = 'ℹ️ 已恢復高門檻預設值，請按右側「儲存並同步給全班」生效！'; }
        });
      }
      const btnSaveBal = document.getElementById('btnSaveBalanceConfig');
      if (btnSaveBal) {
        btnSaveBal.addEventListener('click', async () => {
          const stEl = document.getElementById('teacherBalanceStatus');
          const cfg = readTeacherBalanceInputs();
          if (stEl) { stEl.style.color = '#fde047'; stEl.textContent = '⏳ 正在同步物價與排位設定至雲端...'; }
          const res = await pushBalanceConfigToCloud(cfg);
          renderStudentUI();
          if (typeof renderClassRankModalBody === 'function') renderClassRankModalBody();
          if (res.ok) {
            if (stEl) { stEl.style.color = '#4ade80'; stEl.textContent = '✅ 已同步雲端！全班平板的商城物價與排位標準已即時更新！'; }
            playSfx('win');
            showToast('⚖️ 物價與排位平衡設定已同步給全班！', 3000);
          } else {
            if (stEl) { stEl.style.color = '#fb923c'; stEl.textContent = `⚠️ 本機已套用（雲端同步失敗：${res.error}）`; }
          }
        });
      }

      // 跳關卡片選擇
      document.querySelectorAll('#jumpPresetGrid .jump-card').forEach((card) => {
        card.addEventListener('click', () => {
          teacherSettings.spawnPreset = card.dataset.preset || 's1_start';
          saveTeacherSettings();
          syncTeacherModalUI();
        });
      });

      // 立即跳關開戰按鈕
      document.getElementById('btnJumpStartNow').addEventListener('click', () => {
        saveTeacherSettings();
        document.getElementById('teacherModal').style.display = 'none';
        unlockAudio();
        resetGame(false);
      });

      // 選項群組通用綁定 helper
      function bindPillGroup(groupId, onSelect) {
        const grp = document.getElementById(groupId);
        if (!grp) return;
        grp.querySelectorAll('.t-pill').forEach((btn) => {
          btn.addEventListener('click', () => {
            grp.querySelectorAll('.t-pill').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            onSelect(btn);
            saveTeacherSettings();
          });
        });
      }

      bindPillGroup('grpJumpGear', (b) => { teacherSettings.jumpGear = b.dataset.val; });
      bindPillGroup('teacherQuizModeGroup', (b) => { teacherSettings.quizMode = b.dataset.qmode; });
      bindPillGroup('grpMixCustom', (b) => { teacherSettings.mixCustomInAll = (b.dataset.val === '1'); });
      bindPillGroup('grpTimeLimit', (b) => { teacherSettings.timeLimit = Number(b.dataset.val); });
      bindPillGroup('grpQuizEnabled', (b) => { teacherSettings.quizEnabled = (b.dataset.val === '1'); });
      bindPillGroup('grpBossQuizMode', (b) => { teacherSettings.bossQuizMode = b.dataset.val; });
      bindPillGroup('grpStartPower', (b) => { teacherSettings.startPower = Number(b.dataset.val); });
      bindPillGroup('grpDifficultyMode', (b) => { teacherSettings.difficultyMode = b.dataset.val; });
      bindPillGroup('grpBossHpMult', (b) => { teacherSettings.bossHpMult = Number(b.dataset.val); });
      bindPillGroup('grpHideTouch', (b) => {
        teacherSettings.hideTouch = b.dataset.val === 'auto' ? 'auto' : (b.dataset.val === '1');
      });

      // 💬 老師後台：大廳聊天室三段開關（即時寫入 Firebase 同步全班）＋ 一鍵清空訊息
      const grpChatMode = document.getElementById('grpLobbyChatMode');
      if (grpChatMode) {
        grpChatMode.querySelectorAll('.t-pill').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.dataset.val || 'open';
            if (typeof setLobbyChatModeCloud === 'function') {
              setLobbyChatModeCloud(mode);
            }
          });
        });
      }
      const btnClearChat = document.getElementById('btnClearLobbyChat');
      if (btnClearChat) {
        btnClearChat.addEventListener('click', () => {
          if (!confirm('確定要一鍵清空大廳聊天室目前顯示的所有訊息嗎？\n（後台 Google 試算表已記錄的歷史訊息不會被刪除）')) return;
          if (typeof clearLobbyChatMessagesCloud === 'function') {
            clearLobbyChatMessagesCloud();
          }
        });
      }
      const grpFilterAct = document.getElementById('grpLobbyFilterAction');
      if (grpFilterAct) {
        grpFilterAct.querySelectorAll('.t-pill').forEach((btn) => {
          btn.addEventListener('click', () => {
            const act = btn.dataset.val === 'mask' ? 'mask' : 'block';
            const bwInp = document.getElementById('inpLobbyBadWords');
            const rawTxt = bwInp ? bwInp.value : '';
            if (typeof saveLobbyChatFilterCloud === 'function') {
              saveLobbyChatFilterCloud(rawTxt, act);
            }
          });
        });
      }
      const btnSaveBadWords = document.getElementById('btnSaveLobbyBadWords');
      if (btnSaveBadWords) {
        btnSaveBadWords.addEventListener('click', () => {
          const bwInp = document.getElementById('inpLobbyBadWords');
          if (typeof saveLobbyChatFilterCloud === 'function') {
            saveLobbyChatFilterCloud(bwInp ? bwInp.value : '');
          }
        });
      }
      const btnResetBadWords = document.getElementById('btnResetLobbyBadWords');
      if (btnResetBadWords) {
        btnResetBadWords.addEventListener('click', () => {
          const bwInp = document.getElementById('inpLobbyBadWords');
          const defStr = (typeof DEFAULT_LOBBY_BAD_WORDS !== 'undefined') ? DEFAULT_LOBBY_BAD_WORDS.join('、') : '';
          if (bwInp) bwInp.value = defStr;
          if (typeof saveLobbyChatFilterCloud === 'function') {
            saveLobbyChatFilterCloud(defStr, 'block');
          }
        });
      }

      // 單題新增自訂題目
      document.getElementById('btnAddCustomQ').addEventListener('click', () => {
        const q = document.getElementById('cqQuestion').value.trim();
        const a = document.getElementById('cqCorrect').value.trim();
        const b = document.getElementById('cqWrong').value.trim();
        if (!q || !a || !b) {
          showToast('⚠️ 請完整填寫「題目」、「正確答案」與「錯誤選項」！');
          return;
        }
        teacherSettings.customQuestions.unshift({ q, a, b });
        document.getElementById('cqQuestion').value = '';
        document.getElementById('cqCorrect').value = '';
        document.getElementById('cqWrong').value = '';
        saveTeacherSettings();
        renderCustomQuestionsList();
        playSfx('coin');
        showToast('✅ 已新增 1 題自訂題目！');
      });

      // 批次貼上匯入題目
      document.getElementById('btnBatchImportQ').addEventListener('click', () => {
        const raw = document.getElementById('cqBatchInput').value.trim();
        if (!raw) {
          showToast('⚠️ 請先貼上要匯入的題目內容！');
          return;
        }
        const lines = raw.split(String.fromCharCode(10)).map((l) => l.trim()).filter(Boolean);
        let added = 0;
        for (const line of lines) {
          const parts = line.replaceAll('｜', '|').replaceAll(String.fromCharCode(9), '|').split('|').map((s) => s.trim());
          if (parts.length >= 3 && parts[0] && parts[1] && parts[2]) {
            teacherSettings.customQuestions.push({ q: parts[0], a: parts[1], b: parts[2] });
            added++;
          }
        }
        if (added > 0) {
          document.getElementById('cqBatchInput').value = '';
          saveTeacherSettings();
          renderCustomQuestionsList();
          playSfx('powerup');
          showToast(`✅ 成功批次匯入 ${added} 題自訂題目！`);
        } else {
          showToast('⚠️ 格式不符，請確認每行皆用「 | 」分隔題目、正解與錯解！');
        }
      });

      // 清空自訂題目
      document.getElementById('btnClearCustomQ').addEventListener('click', () => {
        if (!teacherSettings.customQuestions.length) return;
        if (confirm('確定要清空所有老師自訂題目嗎？')) {
          teacherSettings.customQuestions = [];
          saveTeacherSettings();
          renderCustomQuestionsList();
        }
      });

      // 匯出為 questions.js 檔案
      document.getElementById('btnExportQuestionsJs').addEventListener('click', () => {
        const list = teacherSettings.customQuestions || [];
        if (!list.length) {
          showToast('⚠️ 目前沒有自訂題目可匯出！');
          return;
        }
        const NL = String.fromCharCode(10);
        const content = '// 向日葵英雄：校園大冒險 - 老師匯出題庫' + NL + 'window.QUIZ_BANK = {' + NL + '  math: '
          + JSON.stringify(list, null, 2)
          + ',' + NL + '  chinese: []' + NL + '};' + NL;
        const blob = new Blob([content], { type: 'application/javascript;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'questions.js';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });

      // 儲存並關閉後台
      function commitAndCloseTeacher() {
        const pinVal = document.getElementById('inpTeacherPin').value.trim();
        const urlVal = document.getElementById('inpCloudUrl').value.trim();
        teacherSettings.pin = pinVal;
        teacherSettings.cloudUrl = urlVal || DEFAULT_CLOUD_URL;
        saveTeacherSettings();
        document.getElementById('teacherModal').style.display = 'none';
        showToast('✅ 老師後台設定已儲存並套用！');
      }

      document.getElementById('btnCloseTeacher').addEventListener('click', commitAndCloseTeacher);
      const btnTeacherTestExp = document.getElementById('btnTeacherTestExp');
      if (btnTeacherTestExp) {
        btnTeacherTestExp.addEventListener('click', () => {
          if (typeof grantStudentExp !== 'function') return;
          const res = grantStudentExp(300, { forceCloud: true });
          if (res && !res.leveledUp) {
            showToast(`⚡ 測試加點成功！+300 EXP（目前 Lv.${res.newLevel}：${res.info.curExp}/${res.info.nextExp} EXP，${res.info.pct}%）`, 2600);
          }
        });
      }
      const stuDiaChip = document.getElementById('stuDiamondChip');
      if (stuDiaChip) {
        stuDiaChip.addEventListener('click', () => {
          const sm = document.getElementById('shopModal');
          if (sm) sm.style.display = 'flex';
          if (typeof switchShopTab === 'function') switchShopTab('weapons');
        });
      }
      const btnTeacherTestDiamond = document.getElementById('btnTeacherTestDiamond');
      if (btnTeacherTestDiamond) {
        btnTeacherTestDiamond.addEventListener('click', () => {
          if (typeof grantStudentDiamonds !== 'function') return;
          const bal = grantStudentDiamonds(5);
          playSfx('coin');
          showToast(`💎 測試發放成功！+5 向日葵鑽石（目前共 ${bal} 鑽，可至商城購買派對神兵！）`, 2600);
        });
      }
      const btnSendDiamonds = document.getElementById('btnSendTeacherDiamonds');
      if (btnSendDiamonds) {
        btnSendDiamonds.addEventListener('click', async () => {
          const checked = Array.from(document.querySelectorAll('.gift-stu-chk:checked'));
          const stEl = document.getElementById('teacherGiftStatus');
          if (!checked.length) {
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '⚠️ 請先勾選至少 1 位要發放鑽石的學生！'; }
            return;
          }
          const amt = Math.max(1, Number((document.getElementById('selTeacherDiamondAmt') || {}).value || 3));
          const note = ((document.getElementById('inpTeacherGiftNote') || {}).value || '老師獎勵你認真寫功課，表現超棒！').trim();
          if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
          if (!onlineCoop.db) {
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ Firebase 雲端尚未連線，請確認網路後再試！'; }
            return;
          }
          btnSendDiamonds.disabled = true;
          if (stEl) { stEl.style.color = '#7dd3fc'; stEl.textContent = `⏳ 正在發放 💎 +${amt} 鑽石給 ${checked.length} 位學生...`; }
          let okCnt = 0;
          let lastErr = '';
          for (const chk of checked) {
            const acc = chk.value;
            const fbKey = sanitizeFirebaseKey(acc);
            try {
              const ref = onlineCoop.db.ref('wardrobes/' + fbKey);
              const snap = await ref.once('value');
              const cur = normalizeWardrobeObj(snap.val() || {});
              cur.diamonds = Math.max(0, Math.floor(Number(cur.diamonds || 0))) + amt;
              cur.updatedAt = Date.now();
              await ref.set({
                ...cur,
                pendingGift: {
                  title: `💎 老師親頒：向日葵鑽石 × ${amt} 顆！`,
                  note: note + '（快去商城【⚔️ 派對神兵】逛逛吧！）',
                  sentAt: Date.now()
                }
              });
              if (currentStudent && String(currentStudent.account || '').toLowerCase() === String(acc).toLowerCase()) {
                const lKey = getStudentWardrobeKey(currentStudent);
                const stObj = loadWardrobeStore();
                stObj[lKey] = cur;
                saveWardrobeStore(stObj);
                renderStudentUI();
              }
              okCnt++;
            } catch (err) {
              lastErr = (err && err.message) ? err.message : String(err || '');
            }
          }
          btnSendDiamonds.disabled = false;
          if (okCnt > 0) {
            playSfx('powerup');
            if (stEl) { stEl.style.color = '#7dd3fc'; stEl.textContent = `✅ 已成功發放 💎 +${amt} 鑽石給 ${okCnt} 位學生！`; }
            showToast(`💎 已成功發放 +${amt} 鑽石給 ${okCnt} 位學生！`, 3000);
          } else {
            playSfx('wrong');
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = `❌ 發放失敗：${lastErr || '請確認 Firebase 權限設定'}`; }
          }
        });
      }
      const btnApplyStageLock = document.getElementById('btnApplyTeacherStageLock');
      if (btnApplyStageLock) {
        btnApplyStageLock.addEventListener('click', async () => {
          const checked = Array.from(document.querySelectorAll('.gift-stu-chk:checked'));
          const stEl = document.getElementById('teacherGiftStatus');
          if (!checked.length) {
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '⚠️ 請先勾選至少 1 位要調整關卡進度的學生！'; }
            return;
          }
          const targetSt = Math.max(1, Math.min(MAX_STAGE, Number((document.getElementById('selTeacherTargetStage') || {}).value || 1)));
          const stMeta = STAGE_META[targetSt - 1] || STAGE_META[0];
          const stLabel = stMeta ? `${stMeta.code} ${stMeta.name}（第 ${targetSt} 關）` : `第 ${targetSt} 關`;

          if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
          if (!onlineCoop.db) {
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = '❌ Firebase 雲端尚未連線，請確認網路後再試！'; }
            return;
          }

          btnApplyStageLock.disabled = true;
          if (stEl) { stEl.style.color = '#fde047'; stEl.textContent = `⏳ 正在將 ${checked.length} 位學生的解鎖關卡調整為【${stLabel}】...`; }
          const nowTs = Date.now();
          let okCnt = 0;
          let lastErr = '';

          for (const chk of checked) {
            const acc = chk.value;
            const fbKey = sanitizeFirebaseKey(acc);
            try {
              const ref = onlineCoop.db.ref('wardrobes/' + fbKey);
              const snap = await ref.once('value');
              const cur = normalizeWardrobeObj(snap.val() || {});
              cur.stageLockOverride = { targetStage: targetSt, updatedAt: nowTs };
              cur.updatedAt = nowTs;
              await ref.set(cur);

              // 若後端 Apps Script 有支援 setUnlockedStage，亦同步寫入試算表（無支援則靜默略過）
              cloudStudentApi({ action: 'setUnlockedStage', account: acc, unlockedStage: targetSt }, 5000).catch(() => {});

              // 同步更新排行榜快取與本機登入者狀態
              if (Array.isArray(classLeaderboard)) {
                const hit = classLeaderboard.find((x) => x && String(x.account || '').toLowerCase() === String(acc).toLowerCase());
                if (hit) hit.unlockedStage = targetSt;
              }
              if (currentStudent && String(currentStudent.account || '').toLowerCase() === String(acc).toLowerCase()) {
                currentStudent.unlockedStage = targetSt;
                currentStudent._notifiedStageOverrideAt = nowTs;
                saveStudentWardrobe(cur, currentStudent, true);
                saveStudentSession(currentStudent);
              }
              okCnt++;
            } catch (err) {
              lastErr = (err && err.message) ? err.message : String(err || '');
            }
          }

          btnApplyStageLock.disabled = false;
          if (okCnt > 0) {
            playSfx('powerup');
            if (stEl) {
              stEl.style.color = '#4ade80';
              stEl.textContent = `✅ 已將 ${okCnt} 位學生的解鎖進度調整為【${stLabel}】！學生重新整理或登入後立即生效！`;
            }
            showToast(`🔒 已將 ${okCnt} 位學生的解鎖關卡調整為【${stLabel}】！`, 3400);
            loadTeacherGiftStudentList(false);
          } else {
            playSfx('wrong');
            if (stEl) { stEl.style.color = '#fb7185'; stEl.textContent = `❌ 調整失敗：${lastErr || '請確認 Firebase 權限設定'}`; }
          }
        });
      }
      const btnTeacherTestExp3000 = document.getElementById('btnTeacherTestExp3000');
      if (btnTeacherTestExp3000) {
        btnTeacherTestExp3000.addEventListener('click', () => {
          if (typeof grantStudentExp !== 'function') return;
          const res = grantStudentExp(3000, { forceCloud: true });
          if (res && !res.leveledUp) {
            showToast(`🌟 測試加點成功！+3000 EXP（目前 Lv.${res.newLevel}：${res.info.curExp}/${res.info.nextExp} EXP）`, 2600);
          }
        });
      }

      // 🏛️ 第二階段：轉職殿堂彈窗控制與渲染
      window.renderJobHallModal = function renderJobHallModal() {
        const strip = document.getElementById('jobHallStatusStrip');
        const grid = document.getElementById('jobHallBranchGrid');
        if (!strip || !grid || typeof getStudentRpgProgress !== 'function') return;
        const rp = getStudentRpgProgress();
        const curJob = rp.jobDef || RPG_JOBS.novice;
        const bal = Math.max(0, Number((currentStudent && currentStudent.bankCoins) || 0));
        const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));

        strip.innerHTML = `
          <span style="font-weight:900;color:#fde047;">⚡ 目前等級：Lv.${rp.level}（${rp.isMax ? 'MAX' : `${rp.curExp}/${rp.nextExp} EXP`}）</span>
          <span style="color:#bae6fd;font-weight:800;">🏛️ 目前職業：<b>${rp.jobName}</b>（被動：${curJob.passiveName}）</span>
          <span style="color:#86efac;font-weight:800;">💰 金幣餘額：${bal} 幣</span>
          <span style="margin-left:auto;font-size:12px;color:#cbd5e1;">💡 首次轉職與同流派進階<b>免費</b>；更換不同流派需 <b>${isVip ? '0（老師全解鎖）' : RPG_JOB_SWITCH_COST} 金幣</b>（保留等級）</span>
        `;

        grid.innerHTML = RPG_JOB_BRANCHES.map((br) => {
          const jobsInBranch = Object.values(RPG_JOBS)
            .filter((j) => j.branch === br.key)
            .sort((a, b) => a.tier - b.tier);
          const isMyBranch = curJob.branch === br.key;

          const cardsHtml = jobsInBranch.map((j) => {
            const isCur = curJob.id === j.id;
            const lvMet = rp.level >= j.reqLv;
            const isSwitch = (curJob.branch !== 'novice' && curJob.branch !== j.branch);
            const cost = (isSwitch && !isVip) ? RPG_JOB_SWITCH_COST : 0;
            const canAfford = bal >= cost;
            const statParts = [];
            if (j.hp) statParts.push(`❤️+${j.hp}`);
            if (j.atk) statParts.push(`⚔️+${j.atk}`);
            if (j.def) statParts.push(`🛡️+${j.def}`);
            if (j.crit) statParts.push(`💥+${j.crit}%`);
            if (j.spd) statParts.push(`⚡速+${j.spd}`);
            if (j.jump) statParts.push(`🦘跳+${j.jump}`);
            if (j.regen) statParts.push(`💚回血+${j.regen}/5s`);
            if (j.allPct) statParts.push(`🏆全+${j.allPct}%`);

            let btnLabel = '';
            let disabled = false;
            if (isCur) {
              btnLabel = '✅ 目前職業';
              disabled = true;
            } else if (!lvMet) {
              btnLabel = `🔒 需達 Lv.${j.reqLv}`;
              disabled = true;
            } else if (cost > 0 && !canAfford) {
              btnLabel = `🔒 換流派需 ${cost} 幣`;
              disabled = true;
            } else if (cost > 0) {
              btnLabel = `🪙 花費 ${cost} 幣轉職`;
            } else {
              btnLabel = `✨ 免費進階 ${j.tier} 轉！`;
            }

            return `<div class="job-tier-card ${isCur ? 'current' : (!lvMet ? 'locked' : '')}">
              <div class="job-tier-top">
                <span>${j.icon} ${j.name}</span>
                <span class="job-req-pill">${j.tier}轉・Lv.${j.reqLv}</span>
              </div>
              <div class="job-stats-line">${statParts.join(' ')}</div>
              <div class="job-passive-line"><b>【${j.passiveName}】</b>${j.passiveDesc}</div>
              <button type="button" class="job-pick-btn ${isCur ? 'is-current' : ''}" data-job-id="${j.id}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
            </div>`;
          }).join('');

          return `<div class="job-branch-col ${isMyBranch ? 'active-branch' : ''}">
            <div class="job-branch-title" style="color:${br.color};">
              <span>${br.title}</span>
              <span style="font-size:11px;color:#94a3b8;font-weight:700;">${br.subtitle}</span>
            </div>
            ${cardsHtml}
          </div>`;
        }).join('');

        grid.querySelectorAll('.job-pick-btn[data-job-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const jid = btn.dataset.jobId;
            if (!jid || typeof advanceStudentJob !== 'function') return;
            const res = advanceStudentJob(jid);
            if (!res.ok && res.msg) {
              showToast(res.msg, 2400);
            }
            window.renderJobHallModal();
          });
        });
      };

      window.openJobHallModal = function openJobHallModal() {
        const m = document.getElementById('jobHallModal');
        if (!m) return;
        window.renderJobHallModal();
        m.style.display = 'flex';
      };

      const btnOpenJobHall = document.getElementById('btnOpenJobHall');
      if (btnOpenJobHall) btnOpenJobHall.addEventListener('click', () => window.openJobHallModal());
      const btnCloseJobHall = document.getElementById('btnCloseJobHall');
      if (btnCloseJobHall) {
        btnCloseJobHall.addEventListener('click', () => {
          const m = document.getElementById('jobHallModal');
          if (m) m.style.display = 'none';
        });
      }
      const jobHallModalEl = document.getElementById('jobHallModal');
      if (jobHallModalEl) {
        jobHallModalEl.addEventListener('click', (e) => {
          if (e.target === jobHallModalEl) jobHallModalEl.style.display = 'none';
        });
      }

      document.getElementById('btnSaveTeacherClose').addEventListener('click', commitAndCloseTeacher);
      document.getElementById('btnSaveAndLockTeacher').addEventListener('click', () => {
        commitAndCloseTeacher();
        teacherUnlocked = false;
        showToast('🔒 設定已儲存，老師後台已重新上鎖！');
      });

      // 恢復預設值
      document.getElementById('btnResetTeacherDefaults').addEventListener('click', () => {
        if (confirm('確定要將所有老師後台設定（含密碼與跳關）恢復為預設值嗎？（不會刪除自訂題目與成績）')) {
          const keepCustom = teacherSettings.customQuestions || [];
          localStorage.removeItem(TEACHER_STORAGE_KEY);
          teacherSettings = loadTeacherSettings();
          teacherSettings.customQuestions = keepCustom;
          saveTeacherSettings();
          syncTeacherModalUI();
          showToast('🔄 已恢復預設設定！');
        }
      });
    }


    /* ================================================================
       SECTION 11B: 學生專屬帳號登入、跳關解鎖、五星評比與班級排位系統
       ================================================================ */
    const STUDENT_SESSION_KEY = 'tsps_sunflower_student_session_v1';
    const STUDENT_LOCAL_DB_KEY = 'tsps_sunflower_local_students_v1';

    function escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\x22/g, '&quot;')
        .replace(/\x27/g, '&#39;');
    }

    const STAGE_META = [
      { num: 1, code: '1-1', name: '操場', preset: 's1_start', icon: '🏫' },
      { num: 2, code: '1-2', name: '秘道', preset: 's2_start', icon: '🚇' },
      { num: 3, code: '1-3', name: '樹頂', preset: 's3_start', icon: '🌲' },
      { num: 4, code: '1-4', name: '城堡', preset: 's4_start', icon: '🏰' },
      { num: 5, code: '2-1', name: '魔豆', preset: 'w2_1_start', icon: '🌱' },
      { num: 6, code: '2-2', name: '深海', preset: 'w2_2_start', icon: '🌊' },
      { num: 7, code: '2-3', name: '飛魚橋', preset: 'w2_3_start', icon: '🐟' },
      { num: 8, code: '2-4', name: '烈焰堡', preset: 'w2_4_start', icon: '🔥' },
      { num: 9, code: '3-1', name: '星夜林', preset: 'w3_1_start', icon: '🌙' },
      { num: 10, code: '3-2', name: '星夜奔', preset: 'w3_2_start', icon: '⚡' },
      { num: 11, code: '3-3', name: '天平樹', preset: 'w3_3_start', icon: '⚖️' },
      { num: 12, code: '3-4', name: '火棒堡', preset: 'w3_4_start', icon: '🔥' },
      { num: 13, code: '4-1', name: '雲刺龜', preset: 'w4_1_start', icon: '☁️' },
      { num: 14, code: '4-2', name: '黑甲道', preset: 'w4_2_start', icon: '🌀' },
      { num: 15, code: '4-3', name: '巨菇台', preset: 'w4_3_start', icon: '🍄' },
      { num: 16, code: '4-4', name: '迷宮堡', preset: 'w4_4_start', icon: '🔮' },
      { num: 17, code: '5-1', name: '砲彈雪', preset: 'w5_1_start', icon: '💣' },
      { num: 18, code: '5-2', name: '彈簧鎚', preset: 'w5_2_start', icon: '🦘' },
      { num: 19, code: '5-3', name: '空襲樹', preset: 'w5_3_start', icon: '✈️' },
      { num: 20, code: '5-4', name: '鐘擺堡', preset: 'w5_4_start', icon: '🔥' },
      { num: 21, code: '6-1', name: '星夜巡', preset: 'w6_1_start', icon: '🔦' },
      { num: 22, code: '6-2', name: '水管夜', preset: 'w6_2_start', icon: '🟢' },
      { num: 23, code: '6-3', name: '雪樹夜', preset: 'w6_3_start', icon: '❄️' },
      { num: 24, code: '6-4', name: '鐵鎚堡', preset: 'w6_4_start', icon: '🔨' },
      { num: 25, code: '7-1', name: '砲彈城', preset: 'w7_1_start', icon: '🚦' },
      { num: 26, code: '7-2', name: '深海泡', preset: 'w7_2_start', icon: '🫧' },
      { num: 27, code: '7-3', name: '飛魚潮', preset: 'w7_3_start', icon: '🎣' },
      { num: 28, code: '7-4', name: '迷宮堡', preset: 'w7_4_start', icon: '🧭' },
      { num: 29, code: '8-1', name: '極速長城', preset: 'w8_1_start', icon: '🚦' },
      { num: 30, code: '8-2', name: '雲端砲塔', preset: 'w8_2_start', icon: '🏐' },
      { num: 31, code: '8-3', name: '鐵鎚城牆', preset: 'w8_3_start', icon: '🔨' },
      { num: 32, code: '8-4', name: '終極迷宮堡', preset: 'w8_4_start', icon: '🌟' },
      { num: 33, code: '9-1', name: '奇幻深海', preset: 'w9_1_start', icon: '🌊' },
      { num: 34, code: '9-2', name: '珊瑚長橋', preset: 'w9_2_start', icon: '🪞' },
      { num: 35, code: '9-3', name: '藍天城堡', preset: 'w9_3_start', icon: '🏰' },
      { num: 36, code: '9-4', name: '暗黑熔岩堡', preset: 'w9_4_start', icon: '🌋' },
      { num: 37, code: '10-1', name: '叢林突擊', preset: 'w10_1_start', icon: '🌴' },
      { num: 38, code: '10-2', name: '基地內部', preset: 'w10_2_start', icon: '🤖' },
      { num: 39, code: '10-3', name: '飛瀑懸崖', preset: 'w10_3_start', icon: '🌊' },
      { num: 40, code: '10-4', name: '異星巢穴', preset: 'w10_4_start', icon: '👾' },
      { num: 41, code: '11-1', name: '冰原突擊', preset: 'w11_1_start', icon: '❄️' },
      { num: 42, code: '11-2', name: '極地能源核心廠', preset: 'w11_2_start', icon: '🔥' },
      { num: 43, code: '11-3', name: '兵工機庫', preset: 'w11_3_start', icon: '🚃' },
      { num: 44, code: '11-4', name: '最終巢穴', preset: 'w11_4_start', icon: '🧬' },
      { num: 45, code: '12-1', name: '叢林遺跡', preset: 'w12_1_start', icon: '🌿' },
      { num: 46, code: '12-2', name: '遺跡河道', preset: 'w12_2_start', icon: '🌉' },
      { num: 47, code: '12-3', name: '遺跡核心', preset: 'w12_3_start', icon: '📖' },
      { num: 48, code: '12-4', name: '遺跡崩塌逃亡戰', preset: 'w12_4_start', icon: '🌋' },
      { num: 49, code: '13-1', name: '隕石帶突圍戰', preset: 'w13_1_start', icon: '🌌' },
      { num: 50, code: '13-2', name: '無重力廊道', preset: 'w13_2_start', icon: '⚡' },
      { num: 51, code: '13-3', name: '幾何能源核心', preset: 'w13_3_start', icon: '📐' },
      { num: 52, code: '13-4', name: '零作業終極艦橋', preset: 'w13_4_start', icon: '🚀' },
      { num: 53, code: '14-1', name: '雲海魔導島', preset: 'w14_1_start', icon: '🐉' }
    ];

    let currentStudent = null;
    let classLeaderboard = [];

    function formatPlayDuration(sec) {
      const s = Math.max(0, Math.round(Number(sec) || 0));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      if (h > 0) return `${h}時${m}分${r}秒`;
      return `${m}分${r}秒`;
    }

    function sumStudentStars(starsObj) {
      let sum = 0;
      if (!starsObj || typeof starsObj !== 'object') return 0;
      for (let i = 1; i <= MAX_STAGE; i++) {
        sum += Math.max(0, Math.min(5, Number(starsObj[String(i)] || 0)));
      }
      return sum;
    }

    const RANK_TIERS = [
      { level: 9, name: '👑 傳說王者',   minAcc: 97, minStars: 215, minCorrect: 1000, requireFinalClear: true },
      { level: 8, name: '🔥 璀璨宗師',   minAcc: 95, minStars: 180, minCorrect: 750 },
      { level: 7, name: '🌟 榮耀大師',   minAcc: 92, minStars: 145, minCorrect: 550 },
      { level: 6, name: '💎 璀璨鑽石',   minAcc: 88, minStars: 112, minCorrect: 380 },
      { level: 5, name: '💠 榮譽鉑金',   minAcc: 84, minStars: 82,  minCorrect: 240 },
      { level: 4, name: '🥇 黃金英雄',   minAcc: 78, minStars: 55,  minCorrect: 130 },
      { level: 3, name: '🥈 白銀勇者',   minAcc: 70, minStars: 32,  minCorrect: 65 },
      { level: 2, name: '🥉 青銅戰士',   minAcc: 58, minStars: 15,  minCorrect: 25 },
      { level: 1, name: '🛡️ 鐵牌新秀',   minAcc: 0,  minStars: 3,   minCorrect: 5 },
      { level: 0, name: '🌱 向日葵見習生', minAcc: 0, minStars: 0,   minCorrect: 0 }
    ];

    function getEffectiveRankTiers() {
      const cfg = (typeof balanceConfig !== 'undefined' && balanceConfig) ? balanceConfig : {};
      const stMult = Number(cfg.rankStarMult || 1.0);
      const corMult = Number(cfg.rankCorrectMult || 1.0);
      const maxSt = MAX_STAGE * 5;
      return RANK_TIERS.map((t) => {
        if (t.level === 0) return { ...t };
        if (t.level === 9) {
          return {
            ...t,
            minAcc: Number(cfg.kingMinAcc || t.minAcc),
            minStars: Math.min(maxSt, Math.max(1, Number(cfg.kingMinStars || t.minStars))),
            minCorrect: Math.max(1, Number(cfg.kingMinCorrect || t.minCorrect))
          };
        }
        return {
          ...t,
          minStars: Math.min(maxSt, Math.max(1, Math.round(t.minStars * stMult))),
          minCorrect: Math.max(1, Math.round(t.minCorrect * corMult))
        };
      });
    }

    function renderRankLegendGrid() {
      const box = document.getElementById('rankLegendGrid');
      if (!box) return;
      const tiers = getEffectiveRankTiers();
      const chips = tiers.map((t) => {
        if (t.level === 0) return `<span class="rank-legend-chip">${t.name} (0★)</span>`;
        if (t.level === 1) return `<span class="rank-legend-chip">${t.name} (${t.minStars}★+ / ${t.minCorrect}題+)</span>`;
        const finalCode = (typeof STAGE_META !== 'undefined' && STAGE_META[MAX_STAGE - 1]) ? STAGE_META[MAX_STAGE - 1].code : '13-1';
        const fin = t.requireFinalClear ? ` / 過${finalCode}` : '';
        return `<span class="rank-legend-chip">${t.name} (${t.minAcc}%+ / ${t.minStars}★+ / ${t.minCorrect}題+${fin})</span>`;
      }).join('');
      box.innerHTML = `<span style="font-weight:900;color:#fde047;">排位標準（🎯 正確率 × ⭐ 總星數 × ✅ 累積答對題數，滿星 ${MAX_STAGE * 5}★）：</span>${chips}`;
    }

    function getStudentTierInfo(totalStars, unlockedStage, starsObj, accuracyVal = 0, correctQVal = 0) {
      const stars = Math.max(0, Number(totalStars || 0));
      const acc = Math.max(0, Math.min(100, Number(accuracyVal || 0)));
      const cor = Math.max(0, Number(correctQVal || 0));
      const clearedFinal = !!(starsObj && Number(starsObj[String(MAX_STAGE)] || 0) > 0);
      const tiers = getEffectiveRankTiers();
      for (const t of tiers) {
        const starOk = stars >= t.minStars;
        const corOk = cor >= (t.minCorrect || 0);
        const finalOk = !t.requireFinalClear || clearedFinal;
        if (acc >= t.minAcc && starOk && corOk && finalOk) return t;
      }
      return tiers[tiers.length - 1];
    }

    function calcStudentTier(totalStars, unlockedStage, starsObj, accuracyVal = 0, correctQVal = 0) {
      return getStudentTierInfo(totalStars, unlockedStage, starsObj, accuracyVal, correctQVal).name;
    }

    function formatShortPlayTime(raw) {
      if (!raw || raw === '尚未遊玩') return '尚未遊玩';
      const str = String(raw).trim();
      if (/^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}/.test(str)) return str;
      const d = new Date(str);
      if (!isNaN(d.getTime())) {
        const pad = (n) => (n < 10 ? '0' + n : String(n));
        return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
      return str;
    }

    function calculateStageStars(isWin, scoreVal, coinsVal, timeLeftVal, qStats) {
      if (!isWin) return { stars: 0, reasons: [] };
      let stars = 1;
      const reasons = ['✅ 成功通關 (+1★)'];
      const totalQ = qStats ? Number(qStats.total || 0) : 0;
      const correctQ = qStats ? Number(qStats.correct || 0) : 0;
      const wrongQ = qStats ? Number(qStats.wrong || 0) : 0;
      const acc = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;

      if (correctQ >= 2 && acc >= 85) {
        stars++;
        reasons.push(`✅ 答對 ${correctQ} 題且正確率 ${acc}% (+1★)`);
      } else {
        reasons.push(`⬜ 至少答對 2 題且正確率 85%+ 可再得 1★ (目前 ${correctQ} 題 / ${acc}%)`);
      }

      if (scoreVal >= 3000) {
        stars++;
        reasons.push('✅ 得分達 3000 分 (+1★)');
      } else {
        reasons.push('⬜ 得分達 3000 分可再得 1★');
      }

      if (coinsVal >= 18 && timeLeftVal >= 90) {
        stars++;
        reasons.push('✅ 收集 18 金幣且剩餘 90 秒以上 (+1★)');
      } else {
        reasons.push(`⬜ 收集 18 金幣且剩 90 秒以上可再得 1★ (目前 ${coinsVal} 幣 / ${Math.floor(timeLeftVal)} 秒)`);
      }

      if (totalQ >= 3 && wrongQ === 0 && scoreVal >= 4000) {
        stars++;
        reasons.push('🌟 零錯題學霸神操作 (+1★)');
      } else {
        reasons.push('⬜ 作答滿 3 題零錯題且達 4000 分可拿滿 5★');
      }
      return { stars: Math.max(1, Math.min(5, stars)), reasons };
    }

    function renderEndStarBox(isWin, starRes, stageNum) {
      const box = document.getElementById('endStarBox');
      if (!box) return;
      if (!isWin) {
        box.style.display = 'none';
        return;
      }
      box.style.display = 'block';
      const row = document.getElementById('endStarsRow');
      if (row) {
        row.innerHTML = Array.from({ length: 5 }, (_, i) =>
          `<span class="star-icon ${i < starRes.stars ? 'lit' : ''}">★</span>`
        ).join('');
      }
      const gradeNames = {
        1: '⭐ 1 星通關・再接再厲！',
        2: '⭐⭐ 2 星通關・表現不錯！',
        3: '⭐⭐⭐ 3 星通關・向日葵勇者！',
        4: '⭐⭐⭐⭐ 4 星通關・超級優秀！',
        5: '🌟🌟🌟🌟🌟 5 星滿分・傳說向日葵英雄！'
      };
      const gEl = document.getElementById('endStarGrade');
      const rEl = document.getElementById('endStarReasons');
      const uEl = document.getElementById('endUnlockBanner');
      if (gEl) gEl.textContent = gradeNames[starRes.stars] || '過關評比';
      if (rEl) rEl.innerHTML = starRes.reasons.join(' ｜ ');

      if (uEl) {
        const nextMeta = STAGE_META.find((m) => m.num === stageNum + 1);
        const prevUnlocked = currentStudent ? Number(currentStudent.unlockedStage || 1) : 1;
        if (stageNum === 40) {
          uEl.style.display = 'block';
          const alreadyHadHero15 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['40'] || 0) > 0);
          const nextHint = (nextMeta && stageNum + 1 > prevUnlocked) ? `並解鎖【${nextMeta.icon} ${nextMeta.code} ${nextMeta.name}】！` : '快回選角畫面試玩！';
          uEl.textContent = alreadyHadHero15
            ? `🔥 10-4 異星巢穴制霸！「第一滴血－豪哥」已加入向日葵戰隊！${(nextMeta && stageNum + 1 > prevUnlocked) ? `同時解鎖【${nextMeta.icon} ${nextMeta.code}】！` : ''}`
            : `🎉 10-4 通關成功！已正式解鎖隱藏第 15 位新英雄【🚀 豪哥（第一滴血）】！${nextHint}`;
        } else if (nextMeta && stageNum + 1 > prevUnlocked) {
          uEl.style.display = 'block';
          uEl.textContent = `🔓 恭喜解鎖下一關跳關功能：【${nextMeta.icon} ${nextMeta.code} ${nextMeta.name}】！`;
        } else if (stageNum === 32) {
          uEl.style.display = 'block';
          const alreadyHadHero14 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['32'] || 0) > 0);
          uEl.textContent = alreadyHadHero14
            ? '👑 8-4 終極迷宮堡制霸！魔法少女「萁」已加入向日葵戰隊！'
            : '🎉 大結局解救成功！已正式解鎖隱藏第 14 位新英雄【🧹 萁（魔法少女）】！快回選角畫面試玩！';
        } else if (stageNum === 28) {
          uEl.style.display = 'block';
          const alreadyHadHero13 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['28'] || 0) > 0);
          uEl.textContent = alreadyHadHero13
            ? '👑 7-4 迷宮熔岩堡制霸！田徑飛毛腿「宸」已加入向日葵戰隊！'
            : '🎉 解救成功！已正式解鎖隱藏第 13 位新英雄【⚡ 宸（田徑飛毛腿）】！快回選角畫面試玩！';
        } else if (stageNum === 24) {
          uEl.style.display = 'block';
          const alreadyHadHero12 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['24'] || 0) > 0);
          uEl.textContent = alreadyHadHero12
            ? '👑 6-4 烈焰鐵鎚堡制霸！排球王牌「翊」已加入向日葵戰隊！'
            : '🎉 解救成功！已正式解鎖隱藏第 12 位新英雄【🏐 翊（排球王牌）】！快回選角畫面試玩！';
        } else if (stageNum === 20) {
          uEl.style.display = 'block';
          const alreadyHadHero11 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['20'] || 0) > 0);
          uEl.textContent = alreadyHadHero11
            ? '👑 5-4 烈焰鐘擺城堡制霸！城堡公主「卉」已加入向日葵戰隊！'
            : '🎉 解救成功！已正式解鎖隱藏第 11 位新英雄【👑 卉（城堡公主）】！快回選角畫面試玩！';
        } else if (stageNum === 16) {
          uEl.style.display = 'block';
          const alreadyHadHero10 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['16'] || 0) > 0);
          uEl.textContent = alreadyHadHero10
            ? '👑 4-4 迷宮城堡制霸！蘑菇女孩「芳」已加入向日葵戰隊！'
            : '🎉 解救成功！已正式解鎖隱藏第 10 位新英雄【🔮 芳（蘑菇女孩）】！快回選角畫面試玩！';
        } else if (stageNum === 12) {
          uEl.style.display = 'block';
          const alreadyHadHero9 = !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars['12'] || 0) > 0);
          uEl.textContent = alreadyHadHero9
            ? '👑 3-4 雙火棒熔岩堡制霸！蘑菇女孩「煊」已加入向日葵戰隊！'
            : '🎉 解救成功！已正式解鎖隱藏第 9 位新英雄【🍄 煊（蘑菇女孩）】！快回選角畫面試玩！';
        } else {
          uEl.style.display = 'none';
        }
      }
    }

    function loadLocalStudentDb() {
      try {
        const raw = localStorage.getItem(STUDENT_LOCAL_DB_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return (parsed && typeof parsed === 'object') ? parsed : {};
      } catch (e) {
        return {};
      }
    }

    function saveLocalStudentDb(db) {
      try { localStorage.setItem(STUDENT_LOCAL_DB_KEY, JSON.stringify(db)); } catch (e) {}
    }

    function enforceStudentStageLock(stu = currentStudent) {
      if (teacherUnlocked || (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu))) return;
      if (typeof onlineCoop !== 'undefined' && onlineCoop && onlineCoop.inMatch) return;
      const unlocked = stu ? Math.max(1, Math.min(MAX_STAGE, Number(stu.unlockedStage || 1))) : 1;
      const presetSt = (typeof resolveStageFromPreset === 'function')
        ? resolveStageFromPreset(teacherSettings.spawnPreset || 's1_start')
        : Number(currentStage || 1);
      const isMidOrBossPreset = /_(mid|boss)$/.test(String(teacherSettings.spawnPreset || ''));
      if (presetSt > unlocked || Number(currentStage || 1) > unlocked || isMidOrBossPreset) {
        const safeSt = Math.min(unlocked, Math.max(1, Number(currentStage || 1) > unlocked ? unlocked : Number(currentStage || 1)));
        currentStage = safeSt;
        const safeMeta = (typeof STAGE_META !== 'undefined' && STAGE_META[safeSt - 1]) ? STAGE_META[safeSt - 1] : null;
        teacherSettings.spawnPreset = (safeMeta && safeMeta.preset) ? safeMeta.preset : (STAGE_START_PRESETS[safeSt] || 's1_start');
        saveTeacherSettings();
      }
    }

    function saveStudentSession(stu) {
      currentStudent = stu;
      try {
        if (stu) localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(stu));
        else localStorage.removeItem(STUDENT_SESSION_KEY);
      } catch (e) {}
      if (stu && stu.account && stu.account !== 'guest' && !isVipDemoAccount(stu)) {
        const db = loadLocalStudentDb();
        db[stu.account.toLowerCase()] = stu;
        saveLocalStudentDb(db);
      }
      enforceStudentStageLock(stu);
      renderStudentUI();
    }

    async function cloudStudentApi(payload, timeoutMs = 8000) {
      const targetUrl = (teacherSettings.cloudUrl || CLOUD_SHEET_URL || '').trim();
      if (!targetUrl) return { ok: false, error: '尚未設定 Google 試算表網址' };
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        });
        const text = await res.text();
        try {
          return JSON.parse(text);
        } catch (parseErr) {
          return { ok: false, error: '雲端回傳格式非新版學生 API（請確認已部署最新版 Code_AppsScript.js）' };
        }
      } catch (err) {
        return { ok: false, error: err && err.name === 'AbortError' ? '連線逾時，請稍後再試' : '無法連線至 Google 試算表' };
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    function normalizeAndSortLeaderboard(rawList) {
      const list = (rawList || []).map((s) => {
        const stars = s.stageStars ? Math.max(Number(s.totalStars || 0), sumStudentStars(s.stageStars)) : Number(s.totalStars || 0);
        const totalQ = Number(s.totalQ || 0);
        const correctQ = Number(s.correctQ || 0);
        const acc = s.accuracy !== undefined ? Number(s.accuracy || 0) : (totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0);
        const tInfo = getStudentTierInfo(stars, s.unlockedStage || 1, s.stageStars || {}, acc, correctQ);
        return {
          ...s,
          totalStars: stars,
          correctQ,
          accuracy: acc,
          tier: tInfo.name,
          tierLevel: tInfo.level,
          totalPlayText: s.totalPlayText || formatPlayDuration(s.totalPlaySec || 0)
        };
      });
      list.sort((a, b) => {
        if (b.tierLevel !== a.tierLevel) return b.tierLevel - a.tierLevel;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        if ((b.correctQ || 0) !== (a.correctQ || 0)) return (b.correctQ || 0) - (a.correctQ || 0);
        if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
        return (b.bestScore || 0) - (a.bestScore || 0);
      });
      list.forEach((it, idx) => { it.rank = idx + 1; });
      return list;
    }

    function buildLocalFallbackLeaderboard() {
      const db = loadLocalStudentDb();
      const raw = Object.values(db).filter((s) => s && s.account && s.account !== 'guest');
      return normalizeAndSortLeaderboard(raw);
    }

    async function fetchClassLeaderboard() {
      const res = await cloudStudentApi({ action: 'leaderboard' }, 6500);
      if (res && res.ok && Array.isArray(res.leaderboard)) {
        classLeaderboard = normalizeAndSortLeaderboard(res.leaderboard);
      } else if (!classLeaderboard.length) {
        classLeaderboard = buildLocalFallbackLeaderboard();
      }
      renderMiniRankTicker();
      if (document.getElementById('classRankModal').style.display === 'flex') {
        renderClassRankModalBody();
      }
    }

    function renderMiniRankTicker() {
      const ticker = document.getElementById('miniRankTicker');
      if (!ticker) return;
      if (!classLeaderboard.length) {
        ticker.innerHTML = '<span class="mini-rank-item">🏅 班級排位榜尚無紀錄</span>';
        return;
      }
      const medals = ['🥇', '🥈', '🥉'];
      const top3 = classLeaderboard.slice(0, 3);
      ticker.innerHTML = top3.map((it, idx) => {
        const isMe = currentStudent && it.account && it.account.toLowerCase() === String(currentStudent.account || '').toLowerCase();
        return `<span class="mini-rank-item ${isMe ? 'me' : ''}">${medals[idx] || ('#' + it.rank)} ${escapeHtml(it.name)} 🎯${it.accuracy || 0}% ⭐${it.totalStars}</span>`;
      }).join('');
    }

    let selectedLobbyChapter = 1;
    const CHAPTER_META = [
      { id: 1, title: '第一章', range: [1, 4] },
      { id: 2, title: '第二章', range: [5, 8] },
      { id: 3, title: '第三章', range: [9, 12] },
      { id: 4, title: '第四章', range: [13, 16] },
      { id: 5, title: '第五章', range: [17, 20] },
      { id: 6, title: '第六章', range: [21, 24] },
      { id: 7, title: '第七章', range: [25, 28] },
      { id: 8, title: '第八章', range: [29, 32] },
      { id: 9, title: '第九章', range: [33, 36] },
      { id: 10, title: '第十章', range: [37, 40] },
      { id: 11, title: '第十一章', range: [41, 44] },
      { id: 12, title: '第十二章', range: [45, 48] },
      { id: 13, title: '第十三章', range: [49, 52] },
      { id: 14, title: '第十四章', range: [53, 53] }
    ];

    function renderStudentStageBar(syncChapterToStage = false) {
      const bar = document.getElementById('studentStageBar');
      const chTabs = document.getElementById('chapterTabs');
      if (!bar) return;
      const unlocked = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
      const starsObj = (currentStudent && currentStudent.stageStars) ? currentStudent.stageStars : {};

      if (syncChapterToStage) {
        selectedLobbyChapter = Math.max(1, Math.min(MAX_CHAPTER, Math.ceil(currentStage / 4)));
      }

      if (chTabs) {
        chTabs.innerHTML = CHAPTER_META.map((ch) => {
          const [sMin, sMax] = ch.range;
          const chLocked = !teacherUnlocked && sMin > unlocked;
          let chStars = 0;
          for (let n = sMin; n <= sMax; n++) chStars += Math.max(0, Math.min(5, Number(starsObj[String(n)] || 0)));
          const isChActive = selectedLobbyChapter === ch.id;
          return `<button type="button" class="chapter-tab-btn ${isChActive ? 'active' : ''} ${chLocked ? 'locked-ch' : ''}" data-chapter="${ch.id}">
            <span class="chapter-tab-title">${chLocked ? '🔒 ' : ''}${ch.title}</span>
            <span class="chapter-tab-sub">${sMin === sMax ? `${ch.id}-1` : `${ch.id}-1~${ch.id}-${sMax - sMin + 1}`} ・ ⭐${chStars}/${(sMax - sMin + 1) * 5}</span>
          </button>`;
        }).join('');

        chTabs.querySelectorAll('.chapter-tab-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedLobbyChapter = Number(btn.dataset.chapter || 1);
            playSelectSfx();
            renderStudentStageBar(false);
          });
        });
      }

      const curCh = CHAPTER_META[selectedLobbyChapter - 1] || CHAPTER_META[0];
      const [sMin, sMax] = curCh.range;
      const list = STAGE_META.filter((m) => m.num >= sMin && m.num <= sMax);

      bar.innerHTML = list.map((m) => {
        const isLocked = !teacherUnlocked && m.num > unlocked;
        const isActive = currentStage === m.num;
        const stCount = Math.max(0, Math.min(5, Number(starsObj[String(m.num)] || 0)));
        const starsHtml = isLocked ? '☆☆☆☆☆' : ('★'.repeat(stCount) + '☆'.repeat(5 - stCount));
        const statusTxt = isLocked
          ? '🔒 通關前一關解鎖'
          : (isActive ? '✅ 目前已選擇' : (stCount > 0 ? '▶ 再次挑戰衝五星' : '▶ 點擊選擇挑戰'));
        return `<button type="button" class="stage-card-btn ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}" data-stage-num="${m.num}">
          <div class="stage-card-left">
            <span class="stage-card-code">${m.code} ${m.name}</span>
            <span class="stage-card-stars">${starsHtml}</span>
            <span class="stage-card-status">${statusTxt}</span>
          </div>
          <span class="stage-card-icon">${m.icon}</span>
        </button>`;
      }).join('');

      bar.querySelectorAll('.stage-card-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const num = Number(btn.dataset.stageNum || 1);
          const curUnlocked = currentStudent ? Math.max(1, Math.min(MAX_STAGE, Number(currentStudent.unlockedStage || 1))) : 1;
          if (!teacherUnlocked && num > curUnlocked) {
            showToast(`🔒 請先通關第 ${num - 1} 關，就能自動解鎖【${STAGE_META[num - 1].code} ${STAGE_META[num - 1].name}】！`, 2600);
            playSfx('wrong');
            return;
          }
          currentStage = num;
          teacherSettings.spawnPreset = STAGE_META[num - 1].preset;
          saveTeacherSettings();
          playSelectSfx();
          renderStudentStageBar(false);
          updateLobbySummary();
          showToast(`🚀 已選擇【${STAGE_META[num - 1].icon} ${STAGE_META[num - 1].code} ${STAGE_META[num - 1].name}】！`, 1800);
        });
      });
      updateLobbySummary();
    }

    function renderStudentUI() {
      const nameEl = document.getElementById('stuWelcomeName');
      const tierEl = document.getElementById('stuTierBadge');
      const lvEl = document.getElementById('stuRpgLevel');
      const lvChip = document.getElementById('stuLevelChip');
      if (lvEl && typeof getStudentRpgProgress === 'function') {
        const rp = getStudentRpgProgress();
        lvEl.textContent = `Lv.${rp.level}`;
        if (lvChip) {
          lvChip.title = `${rp.jobName}｜Lv.${rp.level}（${rp.curExp}/${rp.nextExp} EXP，${rp.pct}%）｜${rp.nextMilestone}`;
        }
        const jBadge = document.getElementById('jobHallReadyBadge');
        if (jBadge) {
          jBadge.style.display = rp.canAdvanceJob ? 'inline-block' : 'none';
        }
      }
      const accEl = document.getElementById('stuAccuracy');
      const corEl = document.getElementById('stuCorrectQ');
      const starsEl = document.getElementById('stuTotalStars');
      const diaEl = document.getElementById('stuDiamonds');
      if (diaEl && typeof getStudentDiamonds === 'function') {
        diaEl.textContent = String(getStudentDiamonds());
      }
      const bankEl = document.getElementById('stuBankCoins');
      const eqCntEl = document.getElementById('stuEquippedCount');
      const timeEl = document.getElementById('stuTotalTime');
      const lastEl = document.getElementById('stuLastPlay');
      const stuNameInp = document.getElementById('stuNameInput');

      if (!currentStudent) {
        if (nameEl) nameEl.textContent = '🎒 尚未登入';
        if (tierEl) { tierEl.textContent = '🌱 向日葵見習生'; tierEl.className = 'stu-tier-pill tier-0'; }
        if (accEl) accEl.textContent = '0%';
        if (corEl) corEl.textContent = '0';
        if (starsEl) starsEl.textContent = '0';
        if (bankEl) bankEl.textContent = '0';
        if (eqCntEl) eqCntEl.textContent = '';
        if (timeEl) timeEl.textContent = '0分0秒';
        if (lastEl) lastEl.textContent = '尚未遊玩';
      } else {
        const tStars = sumStudentStars(currentStudent.stageStars);
        const totalQ = Number(currentStudent.totalQ || 0);
        const correctQ = Number(currentStudent.correctQ || 0);
        const stuAcc = currentStudent.accuracy !== undefined ? Number(currentStudent.accuracy || 0) : (totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0);
        const tInfo = getStudentTierInfo(tStars, currentStudent.unlockedStage || 1, currentStudent.stageStars || {}, stuAcc, correctQ);
        const rankStr = currentStudent.rank ? ` (#${currentStudent.rank})` : '';
        if (nameEl) nameEl.textContent = `🎒 ${currentStudent.name}${rankStr}`;
        if (tierEl) { tierEl.textContent = tInfo.name; tierEl.className = `stu-tier-pill tier-${tInfo.level}`; }
        if (accEl) accEl.textContent = `${stuAcc}%`;
        if (corEl) corEl.textContent = String(correctQ);
        if (starsEl) starsEl.textContent = String(tStars);
        if (bankEl) bankEl.textContent = String(Number(currentStudent.bankCoins || 0));
        const eqLen = Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems.length : 0;
        if (eqCntEl) eqCntEl.textContent = eqLen > 0 ? `(已裝${eqLen})` : '';
        if (timeEl) timeEl.textContent = formatPlayDuration(currentStudent.totalPlaySec || 0);
        if (lastEl) lastEl.textContent = formatShortPlayTime(currentStudent.lastPlayedAt);
        if (stuNameInp && currentStudent.account !== 'guest') {
          stuNameInp.value = currentStudent.name;
        }
      }
      const mBadge = document.getElementById('lobbyMissionBadge');
      if (mBadge) {
        const claimCnt = countClaimableMissions();
        mBadge.style.display = claimCnt > 0 ? 'inline-block' : 'none';
        mBadge.textContent = claimCnt > 0 ? `🎁${claimCnt}` : '';
      }
      updateWardrobeShortcutBadges();
      renderStudentStageBar();
      renderMiniRankTicker();
      renderHeroCards();
      if (typeof syncLobbyPresenceNow === 'function') syncLobbyPresenceNow();
    }

    function openStudentLoginModal() {
      const modal = document.getElementById('studentLoginModal');
      const msg = document.getElementById('stuLoginMsg');
      if (msg) msg.textContent = '';
      if (modal) modal.style.display = 'flex';
      const accInp = document.getElementById('inpStuAccount');
      if (accInp && currentStudent && currentStudent.account !== 'guest') {
        accInp.value = currentStudent.account;
      }
    }

    async function handleStudentLoginSubmit() {
      const accInp = document.getElementById('inpStuAccount');
      const pwdInp = document.getElementById('inpStuPassword');
      const msgEl = document.getElementById('stuLoginMsg');
      const btn = document.getElementById('btnStuLoginSubmit');
      const account = (accInp ? accInp.value : '').trim();
      const password = (pwdInp ? pwdInp.value : '').trim();

      if (!account || !password) {
        if (msgEl) { msgEl.style.color = '#dc2626'; msgEl.textContent = '⚠️ 請輸入帳號與密碼！'; }
        return;
      }

      // 老師專屬全解鎖帳號快速本機登入（不需連試算表、不污染全班排行榜）
      if (account.toLowerCase() === VIP_DEMO_ACCOUNT.account && password === VIP_DEMO_ACCOUNT.password) {
        const vipStu = buildVipDemoStudent(isVipDemoAccount(currentStudent) ? currentStudent : null);
        saveStudentSession(vipStu);
        document.getElementById('studentLoginModal').style.display = 'none';
        if (pwdInp) pwdInp.value = '';
        playSfx('powerup');
        showToast(`👑 老師專屬全解鎖帳號登入成功！全套裝、全開場道具、全 ${HEROES.length} 英雄與全 ${MAX_STAGE} 關已全數解鎖！`, 4200);
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = '⏳ 正在驗證帳號並讀取進度...'; }
      if (msgEl) { msgEl.style.color = '#0284c7'; msgEl.textContent = '連線至 Google 試算表驗證中...'; }

      try {
        const res = await cloudStudentApi({ action: 'login', account, password }, 8500);
        if (btn) { btn.disabled = false; btn.textContent = '🚀 登入並讀取雲端進度'; }

        if (res && res.ok && res.student) {
          if (Array.isArray(res.leaderboard)) classLeaderboard = normalizeAndSortLeaderboard(res.leaderboard);
          if (res.student.wardrobe && typeof res.student.wardrobe === 'object') {
            const mergedGas = mergeWardrobeData(getStudentWardrobe(res.student), res.student.wardrobe);
            saveStudentWardrobe(mergedGas, res.student, true);
          }
          if (!isVipDemoAccount(res.student)) {
            teacherUnlocked = false;
            if (typeof updateRewardLockUI === 'function') updateRewardLockUI();
          }
          saveStudentSession(res.student);
          if (typeof syncStageUnlockCosmetics === 'function') syncStageUnlockCosmetics(res.student, true);
          pullWardrobeFromCloud(res.student);
          if (typeof pullPartyScheduleFromCloud === 'function') pullPartyScheduleFromCloud();
          if (typeof pullBalanceConfigFromCloud === 'function') pullBalanceConfigFromCloud();
          document.getElementById('studentLoginModal').style.display = 'none';
          if (pwdInp) pwdInp.value = '';
          playSelectSfx();
          showToast(`🎉 歡迎回來，${res.student.name}！已解鎖至第 ${res.student.unlockedStage} 關（⭐${res.student.totalStars}）`, 3200);
          return;
        }

        if (msgEl) {
          msgEl.style.color = '#fb7185';
          msgEl.textContent = '❌ ' + (res && res.error ? res.error : '登入失敗，請檢查帳號密碼或老師後台網址');
        }
      } catch (err) {
        if (btn) { btn.disabled = false; btn.textContent = '🚀 登入並讀取雲端進度'; }
        if (msgEl) {
          msgEl.style.color = '#fb7185';
          msgEl.textContent = '❌ 登入處理發生錯誤：' + (err && err.message ? err.message : String(err));
        }
      }
    }

    async function autoRecordStudentRun(summary) {
      if (!summary) return;
      const nowStr = new Date().toLocaleString('zh-TW', { hour12: false });
      const stageNum = Number(summary.stage || currentStage || 1);
      const stars = Number(summary.stars || 0);
      const elapsedSec = Math.max(1, Math.round(Number(summary.sec || 0)));

      if (!currentStudent) {
        currentStudent = {
          account: 'guest',
          name: '訪客英雄',
          unlockedStage: 1,
          stageStars: {},
          totalStars: 0,
          bankCoins: 0,
          equippedItems: [],
          bestScore: 0,
          totalPlaySec: 0,
          lastPlayedAt: '尚未遊玩'
        };
      }

      const prevStars = Number((currentStudent.stageStars && currentStudent.stageStars[String(stageNum)]) || 0);
      if (!currentStudent.stageStars) currentStudent.stageStars = {};
      const coinsEarned = summary.finished ? Math.max(0, Number(summary.earnedBankCoins ?? summary.kos ?? 0)) : 0;
      if (summary.finished) {
        if (onlineCoop.inMatch) {
          try {
            const _wCoop = getStudentWardrobe(currentStudent);
            _wCoop.stats.coopWins = Number(_wCoop.stats.coopWins || 0) + 1;
            saveStudentWardrobe(_wCoop, currentStudent);
          } catch (e) {}
        }
        currentStudent.stageStars[String(stageNum)] = Math.max(prevStars, stars);
        currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + coinsEarned;
        // 🔒 嚴格一關接一關解鎖：只有通過「自己目前進度內的關卡」才會解鎖下一關，避免連線組隊搭便車一次跳解全部關卡！
        const prevUnlockedSt = Math.max(1, Number(currentStudent.unlockedStage || 1));
        if (stageNum <= prevUnlockedSt && stageNum < MAX_STAGE) {
          currentStudent.unlockedStage = Math.max(prevUnlockedSt, stageNum + 1);
        }
      }
      currentStudent.totalStars = sumStudentStars(currentStudent.stageStars);
      currentStudent.totalQ = Number(currentStudent.totalQ || 0) + Number(summary.totalQ || 0);
      currentStudent.correctQ = Number(currentStudent.correctQ || 0) + Number(summary.correctQ || 0);
      currentStudent.accuracy = currentStudent.totalQ > 0 ? Math.round((currentStudent.correctQ / currentStudent.totalQ) * 100) : Number(currentStudent.accuracy || 0);
      currentStudent.bestScore = Math.max(Number(currentStudent.bestScore || 0), Number(summary.pts || 0));
      currentStudent.totalPlaySec = Number(currentStudent.totalPlaySec || 0) + elapsedSec;
      currentStudent.lastPlayedAt = nowStr;
      currentStudent.tier = calcStudentTier(currentStudent.totalStars, currentStudent.unlockedStage, currentStudent.stageStars, currentStudent.accuracy, currentStudent.correctQ);
      saveStudentSession(currentStudent);
      if (summary.finished && typeof syncStageUnlockCosmetics === 'function') syncStageUnlockCosmetics(currentStudent, false);
      try {
        const wRun = getStudentWardrobe(currentStudent);
        const hMatchedIdx = HEROES.findIndex((h) => h && h.name === summary.heroName);
        const useIdx = hMatchedIdx >= 0 ? hMatchedIdx : (typeof selectedHeroIdx === 'number' ? selectedHeroIdx : 0);
        const useHero = HEROES[useIdx] || HEROES[0];
        wRun.lastHeroIdx = useIdx;
        wRun.lastHeroKey = useHero.key;
        wRun.lastHeroName = useHero.name;
        if (summary.finished && wRun.stageLockOverride && Number(currentStudent.unlockedStage || 1) > Number(wRun.stageLockOverride.targetStage || 1)) {
          wRun.stageLockOverride = { targetStage: Number(currentStudent.unlockedStage), updatedAt: Date.now() };
        }
        saveStudentWardrobe(wRun, currentStudent);
      } catch (e) {}
      recordQuizHistoryToLocalStats(summary.quizHistory || [], currentStudent.name, currentStudent.account);

      if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
        const stEl = document.getElementById('saveStatus');
        if (stEl) { stEl.style.color = '#0284c7'; stEl.textContent = '☁️ 正在自動同步遊玩紀錄與答題明細至 Google 試算表...'; }
        const res = await cloudStudentApi({
          action: 'saveRun',
          account: currentStudent.account,
          name: currentStudent.name,
          stage: stageNum,
          heroName: summary.heroName,
          mode: summary.mode,
          finished: !!summary.finished,
          stars: stars,
          pts: summary.pts,
          coins: summary.kos,
          bankCoinsEarned: coinsEarned,
          equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : [],
          elapsedSec: elapsedSec,
          totalQ: summary.totalQ,
          correctQ: summary.correctQ,
          wrongQ: summary.wrongQ,
          quizHistory: summary.quizHistory || []
        }, 9000);

        if (res && res.ok) {
          if (res.student) {
            try {
              const curW = getStudentWardrobe(res.student);
              if (curW && curW.stageLockOverride && Number(curW.stageLockOverride.targetStage) >= 1) {
                res.student.unlockedStage = Math.max(1, Math.min(MAX_STAGE, Number(curW.stageLockOverride.targetStage)));
                res.student._notifiedStageOverrideAt = Number(curW.stageLockOverride.updatedAt || 0);
              }
            } catch (e) {}
            saveStudentSession(res.student);
          }
          if (Array.isArray(res.leaderboard)) {
            classLeaderboard = normalizeAndSortLeaderboard(res.leaderboard);
            renderMiniRankTicker();
          }
          if (stEl) { stEl.style.color = '#15803d'; stEl.textContent = `✅ 已自動記錄至雲端！累計遊玩 ${formatPlayDuration(currentStudent.totalPlaySec)}｜總星數 ⭐${currentStudent.totalStars}`; }
        } else if (stEl) {
          stEl.style.color = '#b45309';
          stEl.textContent = '⚠️ 已儲存於本機（雲端暫未連線，請確認老師後台已部署新版 Code_AppsScript.js）';
        }
      }
    }


    const rankTop3Profiles = {};
    let rankPodiumRafId = 0;

    function resolveRankStudentHero(stuItem, prof) {
      if (prof && prof.lastHeroKey) {
        const byKey = HEROES.find((h) => h.key === prof.lastHeroKey);
        if (byKey) return { hero: byKey, isRecorded: true };
      }
      if (prof && typeof prof.lastHeroIdx === 'number' && prof.lastHeroIdx >= 0 && HEROES[prof.lastHeroIdx]) {
        return { hero: HEROES[prof.lastHeroIdx], isRecorded: true };
      }
      if (currentStudent && stuItem && String(currentStudent.account || '').toLowerCase() === String(stuItem.account || '').toLowerCase()) {
        return { hero: HEROES[selectedHeroIdx] || HEROES[0], isRecorded: true };
      }
      const seed = Number(stuItem && stuItem.seat ? stuItem.seat : 0) || String((stuItem && stuItem.account) || '').length;
      return { hero: HEROES[seed % HEROES.length] || HEROES[0], isRecorded: false };
    }

    function buildRankRpgBadgeHtml(stu, prof) {
      const accKey = String((stu && stu.account) || '').trim().toLowerCase();
      const useProf = prof || rankTop3Profiles[accKey] ||
        (currentStudent && String(currentStudent.account || '').trim().toLowerCase() === accKey ? getStudentWardrobe(currentStudent) : null);
      const expVal = useProf ? Number(useProf.rpgExp || 0) : 0;
      const jobId = (useProf && useProf.rpgJobId) ? useProf.rpgJobId : 'novice';
      const lvInfo = (typeof getRpgLevelInfo === 'function') ? getRpgLevelInfo(expVal) : { level: 1 };
      const jDef = (typeof getRpgJobDef === 'function') ? getRpgJobDef(jobId) : { icon: '🌱', name: '見習英雄', tier: 0 };
      const tierCls = jDef.tier >= 3 ? 'tier-3' : (jDef.tier === 2 ? 'tier-2' : '');
      return `<span class="rank-rpg-pill ${tierCls}" title="等級 Lv.${lvInfo.level}｜${escapeHtml(jDef.name)}">⚡ Lv.${lvInfo.level} ${escapeHtml(jDef.icon + ' ' + jDef.name)}</span>`;
    }

    async function fetchAllRankProfiles(sortedList, top3) {
      if (!Array.isArray(sortedList) || !sortedList.length) return;
      try {
        if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
        if (!onlineCoop.db) return;

        // 先逐一並行讀取全班衣櫃與等級／職業資料（與既有 Firebase 規則完全相容）
        const top3AccSet = new Set((top3 || []).map((s) => String((s && s.account) || '').trim().toLowerCase()));
        await Promise.all(sortedList.map(async (stu) => {
          if (!stu || !stu.account) return;
          const accKey = String(stu.account).trim().toLowerCase();
          try {
            const fbKey = sanitizeFirebaseKey(stu.account);
            const snap = await onlineCoop.db.ref('wardrobes/' + fbKey).once('value');
            const val = snap.val();
            if (val && typeof val === 'object') {
              const norm = normalizeWardrobeObj(val);
              rankTop3Profiles[accKey] = norm;
              if (top3AccSet.has(accKey)) {
                Object.values(norm.equipped || {}).forEach((cid) => {
                  if (cid && typeof getCosmeticOptionalSprite === 'function') getCosmeticOptionalSprite(cid);
                });
              }
            }
          } catch (e) {}
        }));
        renderRankTop3Podium(top3);
        renderClassRankTableOnly(sortedList);
      } catch (e) {}
    }

    function stopRankPodiumLoop() {
      if (rankPodiumRafId) {
        cancelAnimationFrame(rankPodiumRafId);
        rankPodiumRafId = 0;
      }
    }

    function startRankPodiumLoop(top3) {
      stopRankPodiumLoop();
      const modal = document.getElementById('classRankModal');
      if (!modal || modal.style.display !== 'flex') return;
      const tick = (ts) => {
        const m = document.getElementById('classRankModal');
        if (!m || m.style.display !== 'flex') {
          rankPodiumRafId = 0;
          return;
        }
        const nowSec = (ts || performance.now()) * 0.001;
        const canvases = document.querySelectorAll('#rankTop3Podium .rank-podium-canvas');
        canvases.forEach((cv) => {
          const rankNum = Number(cv.dataset.rankNum || 1);
          const accKey = cv.dataset.accKey || '';
          const stu = top3[rankNum - 1];
          if (!stu) return;
          const prof = rankTop3Profiles[accKey] || (currentStudent && String(currentStudent.account || '').toLowerCase() === accKey ? getStudentWardrobe(currentStudent) : null);
          const { hero } = resolveRankStudentHero(stu, prof);
          const cos = (prof && prof.equipped) ? prof.equipped : {};
          const tCtx = cv.getContext('2d');
          if (tCtx && typeof drawRankPodiumHero === 'function') {
            drawRankPodiumHero(tCtx, cv.width, cv.height, hero, cos, nowSec, rankNum);
          }
        });
        rankPodiumRafId = requestAnimationFrame(tick);
      };
      rankPodiumRafId = requestAnimationFrame(tick);
    }

    function renderRankTop3Podium(top3) {
      const wrap = document.getElementById('rankTop3Podium');
      if (!wrap) return;
      if (!Array.isArray(top3) || top3.length === 0) {
        wrap.style.display = 'none';
        stopRankPodiumLoop();
        return;
      }
      wrap.style.display = 'grid';

      // 頒獎台視覺順序：左(第2名)｜中(第1名冠軍)｜右(第3名)
      const visualOrder = top3.length >= 3 ? [1, 0, 2] : top3.map((_, idx) => idx);
      const medalLabels = ['🥇 第 1 名・冠軍王座', '🥈 第 2 名・亞軍', '🥉 第 3 名・季軍'];

      wrap.innerHTML = visualOrder.map((rankIdx) => {
        const stu = top3[rankIdx];
        if (!stu) return '';
        const rankNum = rankIdx + 1;
        const accKey = String(stu.account || '').trim().toLowerCase();
        const prof = rankTop3Profiles[accKey] || (currentStudent && String(currentStudent.account || '').toLowerCase() === accKey ? getStudentWardrobe(currentStudent) : null);
        const { hero, isRecorded } = resolveRankStudentHero(stu, prof);
        const eq = (prof && prof.equipped) ? prof.equipped : {};
        const cosChips = ['hat', 'back', 'aura', 'style']
          .map((sl) => eq[sl] && COSMETIC_BY_ID[eq[sl]] ? `<span class="rank-podium-cos-chip">${COSMETIC_BY_ID[eq[sl]].icon} ${escapeHtml(COSMETIC_BY_ID[eq[sl]].name.replace(/^彩虹鳳凰・/, ''))}</span>` : '')
          .filter(Boolean)
          .join('');

        return `<div class="rank-podium-card rank-${rankNum}">
          <div class="rank-podium-medal">${medalLabels[rankIdx] || ('#' + rankNum)}</div>
          <canvas class="rank-podium-canvas" data-rank-num="${rankNum}" data-acc-key="${escapeHtml(accKey)}" width="176" height="176"></canvas>
          <div class="rank-podium-name">${escapeHtml(stu.name)}</div>
          <span class="stu-tier-pill tier-${stu.tierLevel || 0}" style="font-size:11px;">${escapeHtml(stu.tier || '🌱 向日葵見習生')}</span>
          <div>${buildRankRpgBadgeHtml(stu, prof)}</div>
          <div class="rank-podium-hero-tag">${hero.icon} ${isRecorded ? '最後出戰' : '展示英雄'}：${escapeHtml(hero.name)}</div>
          <div class="rank-podium-cos-row">${cosChips || '<span style="font-size:11px;color:#64748b;">尚未穿戴特殊造型</span>'}</div>
          <div class="rank-podium-stats">🎯 ${stu.accuracy || 0}% ｜ ⭐ ${stu.totalStars || 0}</div>
        </div>`;
      }).join('');

      startRankPodiumLoop(top3);
    }

    function renderClassRankModalBody() {
      renderRankLegendGrid();
      const body = document.getElementById('classRankBody');
      if (!body) return;
      const list = classLeaderboard.length ? classLeaderboard : buildLocalFallbackLeaderboard();
      if (!list.length) {
        body.innerHTML = '<div style="text-align:center;padding:30px;color:#94a3b8;">目前還沒有同學的過關排位紀錄，快登入挑戰第 1 關搶下榜首吧！</div>';
        return;
      }
      const sortedList = normalizeAndSortLeaderboard(list);
      const top3 = sortedList.slice(0, 3);
      renderRankTop3Podium(top3);
      renderClassRankTableOnly(sortedList);
      fetchAllRankProfiles(sortedList, top3);
    }

    function renderClassRankTableOnly(sortedList) {
      const body = document.getElementById('classRankBody');
      if (!body || !Array.isArray(sortedList) || !sortedList.length) return;
      const medals = ['🥇', '🥈', '🥉'];
      const rowsHtml = sortedList.map((it, idx) => {
        const isMe = currentStudent && it.account && it.account.toLowerCase() === String(currentStudent.account || '').toLowerCase();
        const stMeta = STAGE_META[(it.unlockedStage || 1) - 1] || STAGE_META[0];
        const accColor = it.accuracy >= 90 ? '#4ade80' : (it.accuracy >= 75 ? '#fde047' : '#fb7185');
        return `<tr class="${isMe ? 'rank-row-me' : ''}">
          <td style="font-weight:900;color:#fde047;">${medals[idx] || ('#' + (it.rank || idx + 1))}</td>
          <td style="font-weight:900;white-space:nowrap;">${escapeHtml(it.name)}${isMe ? ' <span style="color:#38bdf8;font-size:11px;">(我)</span>' : ''}</td>
          <td><span class="stu-tier-pill tier-${it.tierLevel || 0}" style="font-size:11.5px;">${escapeHtml(it.tier || '🌱 向日葵見習生')}</span></td>
          <td style="white-space:nowrap;">${buildRankRpgBadgeHtml(it)}</td>
          <td style="font-weight:900;color:${accColor};white-space:nowrap;">🎯 ${it.accuracy || 0}%</td>
          <td style="font-weight:900;color:#6ee7b7;white-space:nowrap;">✅ ${it.correctQ || 0} 題</td>
          <td style="font-weight:900;color:#facc15;white-space:nowrap;">⭐ ${it.totalStars || 0} / ${MAX_STAGE * 5}</td>
          <td style="white-space:nowrap;">${stMeta.icon} ${stMeta.code}</td>
          <td style="font-weight:900;color:#86efac;">${it.bestScore || 0}</td>
          <td style="font-size:12px;color:#cbd5e1;white-space:nowrap;">${escapeHtml(it.totalPlayText || formatPlayDuration(it.totalPlaySec || 0))}</td>
          <td style="font-size:11.5px;color:#94a3b8;white-space:nowrap;">${escapeHtml(formatShortPlayTime(it.lastPlayedAt))}</td>
        </tr>`;
      }).join('');

      body.innerHTML = `<table class="rec-table">
        <thead>
          <tr>
            <th>名次</th><th>同學姓名</th><th>排位段位</th><th>等級／職業</th><th>正確率</th><th>答對題數</th><th>總星數</th><th>已解鎖</th><th>最高分</th><th>累計時間</th><th>上次遊玩</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>`;
      const rankCard = document.querySelector('#classRankModal .rank-card');
      if (rankCard && rankCard.scrollTop > 0 && !rankCard.dataset.userScrolled) {
        rankCard.scrollTop = 0;
      }
    }



    function renderPartyWeaponsPane() {
      const grid = document.getElementById('partyWeaponGrid');
      const strip = document.getElementById('partyWeaponEquippedStrip');
      const diaWallet = document.getElementById('shopWalletDiamonds');
      const coinWallet = document.getElementById('shopWalletCoins');
      if (!grid || typeof PARTY_WEAPONS === 'undefined') return;
      const w = getStudentWardrobe();
      const diaBal = getStudentDiamonds();
      const eqWpn = getEquippedPartyWeapon();
      const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
      if (diaWallet) diaWallet.textContent = String(diaBal);
      if (coinWallet && currentStudent) coinWallet.textContent = String(Math.max(0, Number(currentStudent.bankCoins || 0)));

      if (strip) {
        strip.innerHTML = eqWpn
          ? `<span style="color:#fef08a;font-weight:900;">⚔️ 目前裝備神兵：${eqWpn.icon} ${escapeHtml(eqWpn.name)}</span><span style="color:#bae6fd;font-size:12px;">已於「派對大魔王」與「雙人 PK 擂台」自動啟用！</span>`
          : `<span style="color:#94a3b8;font-weight:800;">⚔️ 目前裝備神兵：尚未裝備（使用 💎 向日葵鑽石即可永久解鎖！）</span>`;
      }

      grid.innerHTML = PARTY_WEAPONS.map((wpn) => {
        const isOwned = isVip || (w.ownedWeapons || []).includes(wpn.id);
        const isEq = w.equippedWeapon === wpn.id;
        const canAfford = diaBal >= wpn.price;
        let btnText = '';
        let disabled = false;
        if (isEq) {
          btnText = '✅ 已裝備（點擊卸下）';
        } else if (isOwned) {
          btnText = '⚔️ 立即裝備';
        } else if (canAfford) {
          btnText = `💎 ${wpn.price} 鑽購買並裝備`;
        } else {
          btnText = `🔒 尚缺 ${wpn.price - diaBal} 鑽`;
          disabled = true;
        }
        return `<div class="shop-item-card ${isEq ? 'equipped' : ''}" style="border-color:${isEq ? '#38bdf8' : 'rgba(148,163,184,0.35)'};">
          <div class="shop-item-ico">${wpn.icon}</div>
          <div class="shop-item-name" style="color:${wpn.color};">${escapeHtml(wpn.name)}</div>
          <div class="shop-item-desc" style="text-align:left;font-size:11.5px;line-height:1.45;">
            <div style="color:#fde047;">👹 <b>派對大魔王：</b>${escapeHtml(wpn.bossDesc)}</div>
            <div style="color:#7dd3fc;margin-top:3px;">🥊 <b>雙人 PK：</b>${escapeHtml(wpn.pkDesc)}</div>
          </div>
          <div class="shop-item-price" style="color:#7dd3fc;">${isOwned ? '✨ 已永久擁有' : `💎 ${wpn.price} 向日葵鑽石`}</div>
          <button type="button" class="shop-buy-btn ${isEq ? 'equipped' : ''}" data-wpn-id="${wpn.id}" ${disabled ? 'disabled' : ''}>${btnText}</button>
        </div>`;
      }).join('');

      grid.querySelectorAll('.shop-buy-btn[data-wpn-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const wid = btn.dataset.wpnId;
          if (!wid || typeof buyOrEquipPartyWeapon !== 'function') return;
          const res = buyOrEquipPartyWeapon(wid);
          if (!res.ok && res.msg) showToast(res.msg, 2600);
          renderPartyWeaponsPane();
        });
      });
    }

    function renderCh10ArmorsPane() {
      const grid = document.getElementById('ch10ArmorGrid');
      const strip = document.getElementById('ch10ArmorEquippedStrip');
      const lockBanner = document.getElementById('ch10ArmorLockBanner');
      const diaWallet = document.getElementById('shopWalletDiamonds');
      const coinWallet = document.getElementById('shopWalletCoins');
      if (!grid || typeof CH10_ARMORS === 'undefined') return;

      if (!currentStudent) {
        currentStudent = {
          account: 'guest', name: '訪客英雄', unlockedStage: 1, stageStars: {},
          totalStars: 0, bankCoins: 0, equippedItems: [], bestScore: 0, totalPlaySec: 0, lastPlayedAt: '尚未遊玩'
        };
      }

      const w = getStudentWardrobe();
      const diaBal = getStudentDiamonds();
      const coinBal = Math.max(0, Math.floor(Number(currentStudent.bankCoins || 0)));
      const eqArmor = (typeof getEquippedCh10Armor === 'function') ? getEquippedCh10Armor() : null;
      const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(currentStudent));
      const unlockedCh10 = (typeof isCh10ArmorShopUnlocked === 'function') ? isCh10ArmorShopUnlocked(currentStudent) : false;

      if (diaWallet) diaWallet.textContent = String(diaBal);
      if (coinWallet) coinWallet.textContent = String(coinBal);

      if (lockBanner) {
        if (!unlockedCh10) {
          const curSt = Math.max(1, Number(currentStudent.unlockedStage || 1));
          lockBanner.style.display = 'block';
          lockBanner.innerHTML = `🔒 尚未解鎖購買權限：需先通關 <b>9-4</b>、解鎖 <b>第 10 章（10-1，第 37 關）</b> 後才會開放購買！（目前進度：第 ${curSt} 關）`;
        } else {
          lockBanner.style.display = 'none';
        }
      }

      if (strip) {
        strip.innerHTML = eqArmor
          ? `<span style="color:${eqArmor.color};font-weight:900;">🛡️ 目前穿戴防具：${eqArmor.icon} ${escapeHtml(eqArmor.name)}（${eqArmor.rarityLabel}）</span><span style="color:#fef08a;font-size:12px;">槍戰減傷 -${eqArmor.dmgReducePct}%${eqArmor.invulnBonus > 0 ? `・無敵+${eqArmor.invulnBonus}s` : ''}${eqArmor.startShield ? '・開場護盾' : ''}</span>`
          : `<span style="color:#94a3b8;font-weight:800;">🛡️ 目前穿戴防具：尚未裝備（解鎖第 10 章後可用 🪙金幣＋💎鑽石 永久鍛造！）</span>`;
      }

      grid.innerHTML = CH10_ARMORS.map((ar) => {
        const isOwned = isVip || (w.ownedArmors || []).includes(ar.id);
        const isEq = w.equippedArmor === ar.id && (isOwned || isVip);
        const lackCoins = Math.max(0, ar.coinPrice - coinBal);
        const lackDia = Math.max(0, ar.diamondPrice - diaBal);
        const canAfford = lackCoins === 0 && lackDia === 0;

        let btnText = '';
        let disabled = false;
        if (!unlockedCh10) {
          btnText = '🔒 通關 9-4 解鎖第 10 章開放';
          disabled = true;
        } else if (isEq) {
          btnText = '✅ 已裝備（點擊卸下）';
        } else if (isOwned) {
          btnText = '🛡️ 立即裝備';
        } else if (canAfford) {
          btnText = `🛡️ 🪙${ar.coinPrice}＋💎${ar.diamondPrice} 購買並裝備`;
        } else {
          const miss = [];
          if (lackCoins > 0) miss.push(`🪙${lackCoins}`);
          if (lackDia > 0) miss.push(`💎${lackDia}`);
          btnText = `🔒 尚缺 ${miss.join(' ')}`;
          disabled = true;
        }

        const badgeBg = ar.rarity === 'SSR' ? 'linear-gradient(90deg,#ca8a04,#eab308)' : (ar.rarity === 'SR' ? 'linear-gradient(90deg,#0284c7,#38bdf8)' : 'linear-gradient(90deg,#15803d,#22c55e)');
        return `<div class="shop-item-card ${isEq ? 'equipped' : ''}" style="border-color:${isEq ? ar.color : ar.borderColor};opacity:${unlockedCh10 ? '1' : '0.78'};">
          <div style="display:flex;justify-content:center;margin-bottom:4px;">
            <span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:900;color:#0f172a;background:${badgeBg};">${ar.rarityLabel}</span>
          </div>
          <div class="shop-item-ico" style="display:flex;align-items:center;justify-content:center;height:84px;margin:4px 0;">
            ${ar.imgSrc
              ? `<img src="${ar.imgSrc}" alt="${escapeHtml(ar.name)}" style="width:78px;height:78px;object-fit:contain;filter:drop-shadow(0 0 8px ${ar.glowColor || ar.color});" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';"><span style="display:none;font-size:36px;">${ar.icon}</span>`
              : ar.icon}
          </div>
          <div class="shop-item-name" style="color:${ar.color};">${escapeHtml(ar.name)}</div>
          <div class="shop-item-desc" style="text-align:left;font-size:11.5px;line-height:1.45;">
            <div style="color:#fde047;">🛡️ <b>減傷效果：</b>${escapeHtml(ar.desc)}</div>
            <div style="color:#7dd3fc;margin-top:3px;">✨ <b>防具特性：</b>${escapeHtml(ar.perkDesc)}</div>
          </div>
          <div class="shop-item-price" style="color:#fef08a;">${isOwned ? '✨ 已永久擁有' : `🪙 ${ar.coinPrice} 金幣 ＋ 💎 ${ar.diamondPrice} 鑽石`}</div>
          <button type="button" class="shop-buy-btn ${isEq ? 'equipped' : ''}" data-armor-id="${ar.id}" ${disabled ? 'disabled' : ''}>${btnText}</button>
        </div>`;
      }).join('');

      grid.querySelectorAll('.shop-buy-btn[data-armor-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const aid = btn.dataset.armorId;
          if (!aid || typeof buyOrEquipCh10Armor !== 'function') return;
          const res = buyOrEquipCh10Armor(aid);
          if (!res.ok && res.msg) showToast(res.msg, 2800);
          renderCh10ArmorsPane();
        });
      });
    }

    function renderShopModal() {
      const grid = document.getElementById('shopGrid');
      const walletEl = document.getElementById('shopWalletCoins');
      const eqEl = document.getElementById('shopEquippedSummary');
      if (!grid) return;

      if (!currentStudent) {
        currentStudent = {
          account: 'guest', name: '訪客英雄', unlockedStage: 1, stageStars: {},
          totalStars: 0, bankCoins: 0, equippedItems: [], bestScore: 0, totalPlaySec: 0, lastPlayedAt: '尚未遊玩'
        };
      }
      if (!Array.isArray(currentStudent.equippedItems)) currentStudent.equippedItems = [];
      const coinsBal = Math.max(0, Number(currentStudent.bankCoins || 0));
      const eqList = currentStudent.equippedItems;

      if (walletEl) walletEl.textContent = String(coinsBal);
      const diaWalletEl = document.getElementById('shopWalletDiamonds');
      if (diaWalletEl && typeof getStudentDiamonds === 'function') diaWalletEl.textContent = String(getStudentDiamonds());
      if (eqEl) {
        if (eqList.length === 0) {
          eqEl.innerHTML = '🎒 下局已裝備：無' + (isVipDemoAccount(currentStudent)
            ? ` <button type="button" id="btnVipEquipAllShop" style="margin-left:8px;padding:3px 10px;border-radius:999px;border:1.5px solid #fde047;background:#7e22ce;color:#fef08a;font-size:12px;font-weight:900;cursor:pointer;">⚡ 一鍵全裝開場道具</button>`
            : '');
        } else {
          const names = eqList.map((id) => {
            const d = SHOP_ITEMS.find((x) => x.id === id);
            return d ? `${d.icon}${d.name}` : id;
          });
          eqEl.innerHTML = `🎒 下局已裝備：${names.join('、')}` + (isVipDemoAccount(currentStudent) && eqList.length < SHOP_ITEMS.length
            ? ` <button type="button" id="btnVipEquipAllShop" style="margin-left:8px;padding:3px 10px;border-radius:999px;border:1.5px solid #fde047;background:#7e22ce;color:#fef08a;font-size:12px;font-weight:900;cursor:pointer;">⚡ 一鍵全裝</button>`
            : '');
        }
        const vipBtn = document.getElementById('btnVipEquipAllShop');
        if (vipBtn) {
          vipBtn.addEventListener('click', () => {
            currentStudent.equippedItems = SHOP_ITEMS.map((x) => x.id);
            currentStudent.bankCoins = Math.max(99999, Number(currentStudent.bankCoins || 0));
            saveStudentSession(currentStudent);
            playSfx('powerup');
            showToast('⚡ 已一鍵裝備全部 8 種開場道具！', 2200);
            renderShopModal();
          });
        }
      }

      grid.innerHTML = SHOP_ITEMS.map((item) => {
        const dynPrice = (typeof getShopItemPrice === 'function') ? getShopItemPrice(item) : item.price;
        const isEq = eqList.includes(item.id);
        const canAfford = coinsBal >= dynPrice;
        const btnText = isEq ? '✅ 已裝備（點此退還）' : (canAfford ? `💰 ${dynPrice} 幣購買` : `🔒 尚缺 ${dynPrice - coinsBal} 幣`);
        return `<div class="shop-item-card ${isEq ? 'equipped' : ''}">
          <div class="shop-item-ico">${item.icon}</div>
          <div class="shop-item-name">${item.name}</div>
          <div class="shop-item-desc">${item.desc}</div>
          <div class="shop-item-price">🪙 ${dynPrice} 金幣</div>
          <button type="button" class="shop-buy-btn ${isEq ? 'equipped' : ''}" data-shop-id="${item.id}" ${(!isEq && !canAfford) ? 'disabled' : ''}>${btnText}</button>
        </div>`;
      }).join('');

      grid.querySelectorAll('.shop-buy-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.shopId;
          const item = SHOP_ITEMS.find((x) => x.id === id);
          if (!item || !currentStudent) return;
          const dynPrice = (typeof getShopItemPrice === 'function') ? getShopItemPrice(item) : item.price;
          if (!Array.isArray(currentStudent.equippedItems)) currentStudent.equippedItems = [];
          const idx = currentStudent.equippedItems.indexOf(id);
          if (idx >= 0) {
            currentStudent.equippedItems.splice(idx, 1);
            currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + dynPrice;
            playSfx('coin');
            showToast(`↩️ 已取消裝備「${item.name}」，退還 ${dynPrice} 金幣！`, 2000);
          } else {
            if (Number(currentStudent.bankCoins || 0) < dynPrice) return;
            currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) - dynPrice;
            currentStudent.equippedItems.push(id);
            playSfx('powerup');
            showToast(`🛍️ 購買成功！「${item.name}」將於下局開場自動啟用！`, 2400);
          }
          saveStudentSession(currentStudent);
          renderShopModal();
          if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
            cloudStudentApi({
              action: 'shopSync',
              account: currentStudent.account,
              bankCoins: Number(currentStudent.bankCoins || 0),
              equippedItems: currentStudent.equippedItems
            }, 6000).catch(() => {});
          }
        });
      });
    }


    function switchShopTab(tabName) {
      activeShopTab = tabName || 'consumables';
      document.querySelectorAll('#shopTabsBar .shop-tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.shoptab === activeShopTab);
      });
      const pMap = {
        consumables: document.getElementById('shopPaneConsumables'),
        wardrobe: document.getElementById('shopPaneWardrobe'),
        weapons: document.getElementById('shopPaneWeapons'),
        armors: document.getElementById('shopPaneArmors'),
        missions: document.getElementById('shopPaneMissions')
      };
      Object.entries(pMap).forEach(([k, el]) => {
        if (el) el.classList.toggle('active', k === activeShopTab);
      });
      const diaWallet = document.getElementById('shopWalletDiamonds');
      if (diaWallet && typeof getStudentDiamonds === 'function') {
        diaWallet.textContent = String(getStudentDiamonds());
      }
      if (activeShopTab === 'wardrobe') renderWardrobePane();
      else if (activeShopTab === 'weapons') renderPartyWeaponsPane();
      else if (activeShopTab === 'armors') renderCh10ArmorsPane();
      else if (activeShopTab === 'missions') renderMissionsPane();
      else renderShopModal();
    }

    function updateMissionBadgeUI() {
      const cnt = countClaimableMissions();
      const tabDot = document.getElementById('missionUnclaimedBadge');
      if (tabDot) {
        tabDot.style.display = cnt > 0 ? 'inline-block' : 'none';
        tabDot.textContent = String(cnt);
      }
      const lobBadge = document.getElementById('lobbyMissionBadge');
      if (lobBadge) {
        lobBadge.style.display = cnt > 0 ? 'inline-block' : 'none';
        lobBadge.textContent = cnt > 0 ? `🎁${cnt}` : '';
      }
    }

    function renderWardrobePane() {
      const grid = document.getElementById('wardrobeGrid');
      const strip = document.getElementById('wardrobeOutfitStrip');
      const walletEl = document.getElementById('shopWalletCoins');
      if (!grid) return;

      if (!currentStudent) {
        currentStudent = {
          account: 'guest', name: '訪客英雄', unlockedStage: 1, stageStars: {},
          totalStars: 0, bankCoins: 0, equippedItems: [], bestScore: 0, totalPlaySec: 0, lastPlayedAt: '尚未遊玩'
        };
      }
      if (typeof syncStageUnlockCosmetics === 'function') syncStageUnlockCosmetics(currentStudent, true);
      const w = getStudentWardrobe();
      const coinsBal = Math.max(0, Number(currentStudent.bankCoins || 0));
      if (walletEl) walletEl.textContent = String(coinsBal);
      const diaWalletEl = document.getElementById('shopWalletDiamonds');
      if (diaWalletEl && typeof getStudentDiamonds === 'function') diaWalletEl.textContent = String(getStudentDiamonds());

      if (strip) {
        const parts = [];
        ['hat', 'back', 'aura', 'style'].forEach((sl) => {
          const cid = w.equipped[sl];
          if (cid) {
            const it = COSMETIC_BY_ID[cid];
            if (it) parts.push(`<span class="outfit-chip">${it.icon} ${it.name}</span>`);
          }
        });
        const syncTag = isVipDemoAccount(currentStudent)
          ? `<span style="margin-left:auto;font-size:11px;font-weight:900;color:#fde047;">👑 老師專屬全解鎖（不影響班級榜）</span>`
          : ((currentStudent && currentStudent.account && currentStudent.account !== 'guest')
            ? `<span style="margin-left:auto;font-size:11px;font-weight:800;color:#38bdf8;">☁️ 跨裝置雲端存檔已啟用</span>`
            : `<span style="margin-left:auto;font-size:11px;font-weight:800;color:#94a3b8;">💾 訪客模式（登入帳號可跨平板同步）</span>`);
        const totalCb = getCosmeticBonuses(w.equipped);
        const sumParts = [];
        if (totalCb.hp) sumParts.push(`❤️+${totalCb.hp}`);
        if (totalCb.atk) sumParts.push(`⚔️+${totalCb.atk}`);
        if (totalCb.def) sumParts.push(`🛡️+${totalCb.def}`);
        if (totalCb.crit) sumParts.push(`💥+${totalCb.crit}%`);
        if (totalCb.spd) sumParts.push(`⚡+${totalCb.spd}`);
        if (totalCb.jump) sumParts.push(`🦘+${totalCb.jump}`);
        if (totalCb.allPct) sumParts.push(`🏆全+${totalCb.allPct}%`);
        const xmasResHtml = totalCb.xmasCount >= 4
          ? `<span style="color:#fef08a;font-weight:900;background:linear-gradient(90deg,#dc2626,#16a34a);border:1.5px solid #fde047;border-radius:999px;padding:2px 9px;">🌟 聖誕奇蹟(4/4全套共鳴)</span>`
          : (totalCb.xmasCount >= 2
            ? `<span style="color:#fecaca;font-weight:900;background:rgba(220,38,38,0.32);border:1.5px solid #f87171;border-radius:999px;padding:2px 9px;">🎄 聖誕祝福(${totalCb.xmasCount}/4共鳴)</span>`
            : (totalCb.xmasCount === 1
              ? `<span style="color:#fda4af;font-weight:800;background:rgba(127,29,29,0.35);border:1px dashed #f87171;border-radius:999px;padding:2px 9px;">🎄 聖誕套裝(1/4・再穿1件觸發共鳴)</span>`
              : ''));
        const sumHtml = sumParts.length
          ? `<span style="color:#4ade80;font-weight:900;background:rgba(22,163,74,0.2);border:1px solid rgba(74,222,128,0.5);border-radius:999px;padding:2px 8px;">戰力加成：${sumParts.join(' ')}</span>`
          : '';
        strip.innerHTML = (parts.length
          ? `<span style="font-weight:900;color:#86efac;">👗 目前穿搭：</span>${parts.join('')}${xmasResHtml}${sumHtml}`
          : `<span style="color:#94a3b8;">👗 目前穿搭：尚未穿戴任何造型</span>`) + syncTag;
      }

      const list = activeWardrobeSlot === 'all'
        ? COSMETIC_ITEMS
        : (activeWardrobeSlot === 'xmas'
          ? COSMETIC_ITEMS.filter((it) => it.setId === 'xmas')
          : (activeWardrobeSlot === 'phoenix'
            ? COSMETIC_ITEMS.filter((it) => it.setId === 'phoenix')
            : COSMETIC_ITEMS.filter((it) => it.slot === activeWardrobeSlot)));

      grid.innerHTML = list.map((it) => {
        const dynPrice = (typeof getCosmeticPrice === 'function') ? getCosmeticPrice(it) : it.price;
        const isOwned = w.owned.includes(it.id);
        const isWearing = w.equipped[it.slot] === it.id;
        const canAfford = coinsBal >= dynPrice;
        let btnHtml = '';
        if (isWearing) {
          btnHtml = `<button type="button" class="shop-buy-btn equipped" data-cos-action="unequip" data-cos-id="${it.id}">✅ 穿戴中（點此卸下）</button>`;
        } else if (isOwned) {
          btnHtml = `<button type="button" class="shop-buy-btn" style="background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;" data-cos-action="equip" data-cos-id="${it.id}">👕 立即穿戴</button>`;
        } else if (it.source === 'teacher') {
          btnHtml = `<button type="button" class="shop-buy-btn" disabled style="background:linear-gradient(90deg,#9a3412,#7e22ce);color:#fde047;opacity:0.88;">🎁 認真寫功課・老師親頒</button>`;
        } else if (it.source === 'stage') {
          const stM = STAGE_META[(it.unlockStage || 1) - 1];
          const stLabel = stM ? `${stM.code} ${stM.name}` : `第${it.unlockStage}關`;
          btnHtml = `<button type="button" class="shop-buy-btn" disabled style="background:#334155;color:#cbd5e1;">🔒 通關 ${stLabel} 自動解鎖</button>`;
        } else if (it.source === 'mission') {
          btnHtml = `<button type="button" class="shop-buy-btn" style="background:linear-gradient(180deg,#a855f7,#7e22ce);color:#fff;" data-cos-action="gotoMission" data-cos-id="${it.id}">🎯 前往成就任務解鎖</button>`;
        } else {
          btnHtml = `<button type="button" class="shop-buy-btn" data-cos-action="buy" data-cos-id="${it.id}" ${!canAfford ? 'disabled' : ''}>${canAfford ? `💰 ${dynPrice} 幣永久購買` : `🔒 尚缺 ${dynPrice - coinsBal} 幣`}</button>`;
        }
        const priceLine = isOwned
          ? `<div class="shop-item-price" style="color:#4ade80;">✨ 已永久擁有</div>`
          : (it.source === 'teacher'
            ? `<div class="shop-item-price" style="color:#fde047;">🔥 老師親頒絕版 SSR</div>`
            : (it.source === 'stage'
              ? `<div class="shop-item-price" style="color:#86efac;">🚩 過關免費自動解鎖</div>`
              : (it.source === 'mission'
                ? `<div class="shop-item-price" style="color:#e9d5ff;">🎯 成就任務限定</div>`
                : `<div class="shop-item-price">🪙 ${dynPrice} 金幣</div>`)));

        return `<div class="cosmetic-card rarity-${it.rarity} ${isWearing ? 'wearing' : ''}">
          <span class="rarity-tag ${it.rarity}">${COSMETIC_RARITY_LABELS[it.rarity] || it.rarity}</span>
          <span class="slot-mini-tag">${COSMETIC_SLOT_LABELS[it.slot] || ''}</span>
          <div class="shop-item-ico" style="margin-top:14px;">${it.icon}</div>
          <div class="shop-item-name">${it.name}</div>
          ${formatCosmeticBonusTagsHtml(it)}
          <div class="shop-item-desc">${it.desc}</div>
          ${priceLine}
          ${btnHtml}
        </div>`;
      }).join('');

      grid.querySelectorAll('[data-cos-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.cosAction;
          const id = btn.dataset.cosId;
          const it = COSMETIC_BY_ID[id];
          if (!it) return;
          if (act === 'gotoMission') {
            switchShopTab('missions');
            return;
          }
          const curW = getStudentWardrobe();
          if (act === 'buy') {
            const dynPrice = (typeof getCosmeticPrice === 'function') ? getCosmeticPrice(it) : it.price;
            if (Number(currentStudent.bankCoins || 0) < dynPrice) return;
            currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) - dynPrice;
            if (!curW.owned.includes(it.id)) curW.owned.push(it.id);
            curW.equipped[it.slot] = it.id;
            saveStudentWardrobe(curW);
            saveStudentSession(currentStudent);
            playSfx('powerup');
            showToast(`👕 購買成功並已穿戴「${it.icon} ${it.name}」！`, 2400);
            if (currentStudent.account && currentStudent.account !== 'guest' && !isVipDemoAccount(currentStudent)) {
              cloudStudentApi({
                action: 'shopSync',
                account: currentStudent.account,
                bankCoins: Number(currentStudent.bankCoins || 0),
                equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : [],
                wardrobe: curW
              }, 6000).catch(() => {});
            }
          } else if (act === 'equip') {
            if (!curW.owned.includes(it.id)) return;
            curW.equipped[it.slot] = it.id;
            saveStudentWardrobe(curW);
            playSfx('coin');
            showToast(`✨ 已穿戴「${it.icon} ${it.name}」，進入關卡立刻亮相！`, 2000);
          } else if (act === 'unequip') {
            if (curW.equipped[it.slot] === it.id) curW.equipped[it.slot] = '';
            saveStudentWardrobe(curW);
            playSfx('shell');
            showToast(`↩️ 已卸下「${it.name}」`, 1600);
          }
          renderWardrobePane();
        });
      });
    }

    function renderMissionsPane() {
      const box = document.getElementById('missionList');
      const walletEl = document.getElementById('shopWalletCoins');
      if (!box) return;
      const w = getStudentWardrobe();
      const ctxInfo = getMissionEvalContext();
      if (walletEl && currentStudent) walletEl.textContent = String(Math.max(0, Number(currentStudent.bankCoins || 0)));

      box.innerHTML = COSMETIC_MISSIONS.map((m) => {
        const prog = m.getProgress(ctxInfo);
        const pct = Math.min(100, Math.round((prog.cur / Math.max(1, prog.max)) * 100));
        const isClaimed = w.claimedMissions.includes(m.id);
        const isDone = prog.cur >= prog.max;
        const cosItem = m.rewardCosmeticId ? COSMETIC_BY_ID[m.rewardCosmeticId] : null;
        const rewardParts = [];
        if (cosItem) rewardParts.push(`${cosItem.icon} ${cosItem.name} (${cosItem.rarity})`);
        if (m.rewardCoins > 0) rewardParts.push(`🪙 +${m.rewardCoins} 幣`);
        const progTxt = prog.label || `${prog.cur} / ${prog.max}`;

        const btnHtml = isClaimed
          ? `<button type="button" class="mission-claim-btn claimed" disabled>✅ 已領取</button>`
          : (isDone
            ? `<button type="button" class="mission-claim-btn" data-claim-mission="${m.id}">🎁 領取獎勵！</button>`
            : `<button type="button" class="mission-claim-btn" disabled>⏳ 進行中 (${pct}%)</button>`);

        return `<div class="mission-card ${isClaimed ? 'claimed' : (isDone ? 'claimable' : '')}">
          <div class="mission-info">
            <div class="mission-title">${m.title}</div>
            <div class="mission-desc">${m.desc}</div>
            <div class="mission-prog-wrap">
              <div class="mission-prog-track"><div class="mission-prog-fill" style="width:${pct}%;"></div></div>
              <span>${progTxt}</span>
            </div>
          </div>
          <div class="mission-reward-box">
            <div class="mission-reward-lbl">🎁 ${rewardParts.join(' ＋ ')}</div>
            ${btnHtml}
          </div>
        </div>`;
      }).join('');

      box.querySelectorAll('[data-claim-mission]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mid = btn.dataset.claimMission;
          const m = COSMETIC_MISSIONS.find((x) => x.id === mid);
          if (!m) return;
          const curW = getStudentWardrobe();
          if (curW.claimedMissions.includes(mid)) return;
          const prog = m.getProgress(getMissionEvalContext());
          if (prog.cur < prog.max) return;

          curW.claimedMissions.push(mid);
          let rewardMsg = '';
          if (m.rewardCosmeticId) {
            const cos = COSMETIC_BY_ID[m.rewardCosmeticId];
            if (cos) {
              if (!curW.owned.includes(cos.id)) curW.owned.push(cos.id);
              curW.equipped[cos.slot] = cos.id; // 領取即自動試穿！
              rewardMsg += `獲得並穿戴【${cos.icon} ${cos.name}】`;
            }
          }
          if (!currentStudent) {
            currentStudent = {
              account: 'guest', name: '訪客英雄', unlockedStage: 1, stageStars: {},
              totalStars: 0, bankCoins: 0, equippedItems: [], bestScore: 0, totalPlaySec: 0, lastPlayedAt: '尚未遊玩'
            };
          }
          if (m.rewardCoins > 0) {
            currentStudent.bankCoins = Number(currentStudent.bankCoins || 0) + m.rewardCoins;
            rewardMsg += `${rewardMsg ? ' ＋ ' : ''}🪙 +${m.rewardCoins} 金幣`;
          }
          saveStudentWardrobe(curW);
          saveStudentSession(currentStudent);
          if (currentStudent.account && currentStudent.account !== 'guest') {
            cloudStudentApi({
              action: 'shopSync',
              account: currentStudent.account,
              bankCoins: Number(currentStudent.bankCoins || 0),
              equippedItems: Array.isArray(currentStudent.equippedItems) ? currentStudent.equippedItems : [],
              wardrobe: curW
            }, 6000).catch(() => {});
          }
          playSfx('win');
          showToast(`🎉 成就達成！${rewardMsg}！`, 3400);
          updateMissionBadgeUI();
          renderMissionsPane();
        });
      });
    }

    function openShopModal(defaultTab = 'consumables') {
      const modal = document.getElementById('shopModal');
      if (modal) modal.style.display = 'flex';
      updateMissionBadgeUI();
      switchShopTab(defaultTab);
    }

    function openClassRankModal() {
      const modal = document.getElementById('classRankModal');
      if (modal) modal.style.display = 'flex';
      renderClassRankModalBody();
      fetchClassLeaderboard();
    }

    function initStudentSystemAfterLoad() {
      try {
        const saved = localStorage.getItem(STUDENT_SESSION_KEY);
        if (saved) {
          currentStudent = JSON.parse(saved);
        }
      } catch (e) { currentStudent = null; }
      enforceStudentStageLock(currentStudent);
      renderStudentUI();
      fetchClassLeaderboard();
      if (typeof pullBalanceConfigFromCloud === 'function') pullBalanceConfigFromCloud();
      if (!currentStudent) {
        openStudentLoginModal();
      } else if (isVipDemoAccount(currentStudent)) {
        currentStudent = buildVipDemoStudent(currentStudent);
        saveStudentSession(currentStudent);
      } else if (currentStudent.account && currentStudent.account !== 'guest') {
        pullWardrobeFromCloud(currentStudent);
      }
    }

    function bindStudentAccountEvents() {
      const btnLogin = document.getElementById('btnStuLoginSubmit');
      const btnGuest = document.getElementById('btnStuGuestMode');
      const btnSwitch = document.getElementById('btnSwitchStudent');
      const btnShop = document.getElementById('btnOpenShop');
      const btnCloseReview = document.getElementById('btnCloseClassReview');
      if (btnCloseReview) btnCloseReview.addEventListener('click', closeClassReviewModal);
      const btnRevPrev = document.getElementById('btnReviewPrev');
      if (btnRevPrev) btnRevPrev.addEventListener('click', () => { if (activeReviewIdx > 0) { activeReviewIdx--; renderClassReviewModal(); } });
      const btnRevNext = document.getElementById('btnReviewNext');
      if (btnRevNext) btnRevNext.addEventListener('click', () => { const l = getMergedWrongStatsList(); if (activeReviewIdx < l.length - 1) { activeReviewIdx++; renderClassReviewModal(); } });
      const btnRevA = document.getElementById('reviewOptA');
      if (btnRevA) btnRevA.addEventListener('click', () => resolveClassReviewChoice(0));
      const btnRevB = document.getElementById('reviewOptB');
      if (btnRevB) btnRevB.addEventListener('click', () => resolveClassReviewChoice(1));
      const btnRevReveal = document.getElementById('btnReviewRevealAns');
      if (btnRevReveal) btnRevReveal.addEventListener('click', () => resolveClassReviewChoice(-1));
      const btnToggleNames = document.getElementById('btnToggleReviewNames');
      if (btnToggleNames) btnToggleNames.addEventListener('click', () => { reviewHideNames = !reviewHideNames; renderClassReviewModal(); });
      const btnToggleRewardLock = document.getElementById('btnToggleRewardLock');
      if (btnToggleRewardLock) {
        btnToggleRewardLock.addEventListener('click', () => {
          const hasPin = !!(teacherSettings.pin || '').trim();
          if (!hasPin) { showToast('ℹ️ 目前老師後台未設定密碼', 2000); return; }
          if (teacherUnlocked) {
            teacherUnlocked = false;
            updateRewardLockUI();
            renderStudentStageBar(false);
            renderHeroCards();
            showToast('🔒 已重新鎖定老師權限！學生無法自行加金幣。', 2200);
          } else {
            requestTeacherAuth('🔐 請用鍵盤輸入老師密碼以解鎖「加金幣」功能：', () => {
              updateRewardLockUI();
              showToast('🔓 老師權限已解鎖！現在可以直接幫答對的同學加金幣囉！', 2200);
            });
          }
        });
      }

      const btnRemediateSel = document.getElementById('btnRemediateSelectedStudent');
      if (btnRemediateSel) {
        btnRemediateSel.addEventListener('click', () => {
          const sel = document.getElementById('selReviewAwardStudent');
          if (!sel || !sel.value) { showToast('請先選擇要消錯加幣的學生喔！', 2200); return; }
          const [acc, nm] = sel.value.split('||');
          const qText = (activeReviewData && activeReviewData.item) ? activeReviewData.item.q : '';
          requestTeacherAuth('✨ 此為老師專用「訂正消錯＋加 10 金幣」功能，請用鍵盤輸入老師密碼解鎖：', async () => {
            btnRemediateSel.disabled = true;
            await remediateStudentWrong(acc, nm, qText, 10, true);
            btnRemediateSel.disabled = false;
          });
        });
      }

      const btnAwardSel = document.getElementById('btnAwardSelectedStudent');
      if (btnAwardSel) {
        btnAwardSel.addEventListener('click', () => {
          const sel = document.getElementById('selReviewAwardStudent');
          if (!sel || !sel.value) { showToast('請先選擇要加金幣的學生喔！', 2200); return; }
          const [acc, nm] = sel.value.split('||');
          requestTeacherAuth('🪙 此為老師專用加金幣功能，請用鍵盤輸入老師密碼解鎖：', async () => {
            btnAwardSel.disabled = true;
            await awardReviewCoins(acc, nm, 10);
            btnAwardSel.disabled = false;
          });
        });
      }

      const btnCloseShop = document.getElementById('btnCloseShop');
      const walletChip = document.getElementById('stuWalletChip');
      if (btnShop) btnShop.addEventListener('click', () => openShopModal('consumables'));
      const btnLobbyQuickW = document.getElementById('btnLobbyQuickWardrobe');
      if (btnLobbyQuickW) {
        btnLobbyQuickW.addEventListener('click', () => {
          playSelectSfx();
          openShopModal('wardrobe');
        });
      }
      const btnCoopQuickW = document.getElementById('btnCoopQuickWardrobe');
      if (btnCoopQuickW) {
        btnCoopQuickW.addEventListener('click', () => {
          playSelectSfx();
          openShopModal('wardrobe');
        });
      }
      document.querySelectorAll('#shopTabsBar .shop-tab-btn').forEach((tb) => {
        tb.addEventListener('click', () => switchShopTab(tb.dataset.shoptab));
      });
      document.querySelectorAll('#wardrobeSlotPills .wardrobe-slot-btn').forEach((sb) => {
        sb.addEventListener('click', () => {
          activeWardrobeSlot = sb.dataset.slot || 'all';
          document.querySelectorAll('#wardrobeSlotPills .wardrobe-slot-btn').forEach((x) => {
            x.classList.toggle('active', x.dataset.slot === activeWardrobeSlot);
          });
          renderWardrobePane();
        });
      });
      const btnUnequipAll = document.getElementById('btnUnequipAllCosmetics');
      if (btnUnequipAll) {
        btnUnequipAll.addEventListener('click', () => {
          const curW = getStudentWardrobe();
          curW.equipped = { hat: '', back: '', aura: '', style: '' };
          saveStudentWardrobe(curW);
          playSfx('shell');
          showToast('🧹 已卸下所有造型', 1800);
          renderWardrobePane();
        });
      }
      if (walletChip) walletChip.addEventListener('click', openShopModal);
      if (btnCloseShop) btnCloseShop.addEventListener('click', () => {
        document.getElementById('shopModal').style.display = 'none';
        if (typeof renderHeroShowcase === 'function') renderHeroShowcase();
      });

      const lobbyTabs = document.querySelectorAll('.lobby-tab-btn');
      lobbyTabs.forEach((tBtn) => {
        tBtn.addEventListener('click', () => {
          const target = tBtn.dataset.ltab;
          lobbyTabs.forEach((b) => b.classList.toggle('active', b === tBtn));
          const pStage = document.getElementById('lobbyPaneStage');
          const pHero = document.getElementById('lobbyPaneHero');
          if (pStage) pStage.classList.toggle('active', target === 'stage');
          if (pHero) pHero.classList.toggle('active', target === 'hero');
          playSelectSfx();
        });
      });

      const btnRank = document.getElementById('btnOpenClassRank');
      const btnCloseRank = document.getElementById('btnCloseClassRank');
      const btnRefreshRank = document.getElementById('btnRefreshClassRank');
      const ticker = document.getElementById('miniRankTicker');
      const pwdInp = document.getElementById('inpStuPassword');
      const accInp = document.getElementById('inpStuAccount');
      const btnTogglePwd = document.getElementById('btnToggleStuPwd');
      if (btnTogglePwd && pwdInp) {
        btnTogglePwd.addEventListener('click', () => {
          const showing = pwdInp.type === 'text';
          pwdInp.type = showing ? 'password' : 'text';
          btnTogglePwd.textContent = showing ? '👁️' : '🙈';
        });
      }

      if (btnLogin) btnLogin.addEventListener('click', handleStudentLoginSubmit);
      [accInp, pwdInp].forEach((el) => {
        if (el) {
          el.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') handleStudentLoginSubmit();
          });
        }
      });

      if (btnGuest) {
        btnGuest.addEventListener('click', () => {
          teacherUnlocked = false;
          if (typeof updateRewardLockUI === 'function') updateRewardLockUI();
          if (typeof pullPartyScheduleFromCloud === 'function') pullPartyScheduleFromCloud();
          if (typeof pullBalanceConfigFromCloud === 'function') pullBalanceConfigFromCloud();
          saveStudentSession({
            account: 'guest',
            name: '訪客冒險家',
            unlockedStage: 1,
            stageStars: {},
            totalStars: 0,
            bestScore: 0,
            totalPlaySec: 0,
            lastPlayedAt: '本次試玩'
          });
          document.getElementById('studentLoginModal').style.display = 'none';
          playSelectSfx();
          showToast('👀 以訪客身分試玩！過關進度會暫存在這台裝置喔！', 2400);
        });
      }

      if (btnSwitch) btnSwitch.addEventListener('click', openStudentLoginModal);
      if (btnRank) btnRank.addEventListener('click', openClassRankModal);
      if (ticker) ticker.addEventListener('click', openClassRankModal);
      if (btnCloseRank) btnCloseRank.addEventListener('click', () => {
        stopRankPodiumLoop();
        document.getElementById('classRankModal').style.display = 'none';
      });
      if (btnRefreshRank) btnRefreshRank.addEventListener('click', () => {
        showToast('🔄 正在更新最新班級排位榜...', 1400);
        fetchClassLeaderboard();
      });
    }


