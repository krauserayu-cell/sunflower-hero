/* js/main.js — 主動畫迴圈 (requestAnimationFrame) 與遊戲啟動入口 */
'use strict';

    /* ================================================================
       SECTION 12: 主動畫迴圈與啟動入口
       ================================================================ */
    let lastTs = 0;
    function gameLoop(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (gameState === 'menu') {
        // 大廳選角畫面完全覆蓋畫布時跳過背景繪製，大幅節省平板電量與 GPU 資源
        requestAnimationFrame(gameLoop);
        return;
      }
      if (gameState !== 'paused') {
        update(dt);
      }
      render(ts / 1000);
      requestAnimationFrame(gameLoop);
    }

    window.onload = function () {
      resizeCanvas();
      initBlockTextures();
      updateMainStatusStrip();
      updateQuizBankUI();
      bindEvents();
      bindStudentAccountEvents();
      initFirebaseCoop();
      bindOnlineCoopEvents();
      bindBootcampEvents();
      ['btnFsStart', 'btnFsHud', 'btnRotateFullscreen'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', toggleFullscreenLandscape);
      });
      const btnDismissRotate = document.getElementById('btnDismissRotate');
      if (btnDismissRotate) {
        btnDismissRotate.addEventListener('click', () => {
          document.body.classList.add('allow-portrait');
          setTimeout(resizeCanvas, 100);
        });
      }
      buildLevel();
      requestAnimationFrame(gameLoop);
      preloadAllAssets();
      const firstInteractUnlock = () => {
        unlockAudio();
        window.removeEventListener('pointerdown', firstInteractUnlock);
        window.removeEventListener('keydown', firstInteractUnlock);
      };
      window.addEventListener('pointerdown', firstInteractUnlock, { passive: true });
      window.addEventListener('keydown', firstInteractUnlock, { passive: true });
    };
