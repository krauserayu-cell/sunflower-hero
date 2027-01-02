/* js/config_assets.js — 畫布常數、13英雄與專屬武器設定、敵人、題庫、音效與精靈圖預載 */
    'use strict';

    /* ================================================================
       SECTION 1: 畫布與核心關卡常數
       ================================================================ */
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const VIEW_W = 1280;
    const VIEW_H = 720;
    const GROUND_Y = 584;
    const BLOCK_SIZE = 48;
    const LEVEL_TIME_LIMIT = 300;
    const DEFAULT_STAGE_BOUNDS = {
      LEVEL_WIDTH: 9640,
      BOSS_ARENA_X: 7600,
      BOSS_TRIGGER_X: 7640,
      BOSS_ARENA_CAM_X: 7420,
      BOSS_ARENA_MIN_X: 7455,
      BOSS_ARENA_MAX_X: 8410,
      FLAG_X: 8960,
      CASTLE_X: 9280
    };
    const STAGE_10_1_OFFSET = 3040; // 10-1～11-1 全槍戰關卡獨立拉長 1.4 倍（7600 * 1.4 = 10640，位移 +3040px）
    const EXTENDED_14X_STAGES = new Set([37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52]);
    let LEVEL_WIDTH = DEFAULT_STAGE_BOUNDS.LEVEL_WIDTH;
    let BOSS_ARENA_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_X;
    let BOSS_TRIGGER_X = DEFAULT_STAGE_BOUNDS.BOSS_TRIGGER_X;
    let BOSS_ARENA_CAM_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_CAM_X;
    let BOSS_ARENA_MIN_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_MIN_X;
    let BOSS_ARENA_MAX_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_MAX_X;
    let FLAG_X = DEFAULT_STAGE_BOUNDS.FLAG_X;
    let CASTLE_X = DEFAULT_STAGE_BOUNDS.CASTLE_X;

    function applyStageWorldBounds(stageNum = currentStage) {
      const off = EXTENDED_14X_STAGES.has(Number(stageNum)) ? STAGE_10_1_OFFSET : 0;
      LEVEL_WIDTH = DEFAULT_STAGE_BOUNDS.LEVEL_WIDTH + off;
      BOSS_ARENA_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_X + off;
      BOSS_TRIGGER_X = DEFAULT_STAGE_BOUNDS.BOSS_TRIGGER_X + off;
      BOSS_ARENA_CAM_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_CAM_X + off;
      BOSS_ARENA_MIN_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_MIN_X + off;
      BOSS_ARENA_MAX_X = DEFAULT_STAGE_BOUNDS.BOSS_ARENA_MAX_X + off;
      FLAG_X = DEFAULT_STAGE_BOUNDS.FLAG_X + off;
      CASTLE_X = DEFAULT_STAGE_BOUNDS.CASTLE_X + off;
    }
    const GRAVITY = 1750;
    const MAX_STAGE = 53;
    const MAX_CHAPTER = 14;
    function isContraStage(st = currentStage) { return st >= 37 && st <= 53; }
    const BOSS_VISUAL_SCALE = 1.48; // 大魔王霸氣視覺放大倍率（統一控制全關卡大魔王體型）
    const BOSS_ANIM_MULT = { run: 1.18, jump: 1.24, atkr: 1.26, super: 1.38, ko: 1.18 };
    const CASTLE_STAGE_SET = new Set([4, 8, 12, 16, 20, 24, 28, 32, 36]);
    function isCastleStage(st = currentStage) { return CASTLE_STAGE_SET.has(st); }

    const STAGE_START_PRESETS = {
      1: 's1_start', 2: 's2_start', 3: 's3_start', 4: 's4_start',
      5: 'w2_1_start', 6: 'w2_2_start', 7: 'w2_3_start', 8: 'w2_4_start',
      9: 'w3_1_start', 10: 'w3_2_start', 11: 'w3_3_start', 12: 'w3_4_start',
      13: 'w4_1_start', 14: 'w4_2_start', 15: 'w4_3_start', 16: 'w4_4_start',
      17: 'w5_1_start', 18: 'w5_2_start', 19: 'w5_3_start', 20: 'w5_4_start',
      21: 'w6_1_start', 22: 'w6_2_start', 23: 'w6_3_start', 24: 'w6_4_start',
      25: 'w7_1_start', 26: 'w7_2_start', 27: 'w7_3_start', 28: 'w7_4_start',
      29: 'w8_1_start', 30: 'w8_2_start', 31: 'w8_3_start', 32: 'w8_4_start',
      33: 'w9_1_start', 34: 'w9_2_start', 35: 'w9_3_start', 36: 'w9_4_start',
      37: 'w10_1_start', 38: 'w10_2_start', 39: 'w10_3_start', 40: 'w10_4_start',
      41: 'w11_1_start', 42: 'w11_2_start', 43: 'w11_3_start', 44: 'w11_4_start',
      45: 'w12_1_start', 46: 'w12_2_start', 47: 'w12_3_start', 48: 'w12_4_start',
      49: 'w13_1_start', 50: 'w13_2_start', 51: 'w13_3_start', 52: 'w13_4_start',
      53: 'w14_1_start'
    };

    const STAGE_HUD_META = {
      1:  ['🏫 第1關', '#fde047'], 2:  ['🚇 第2關', '#38bdf8'], 3:  ['🌲 第3關', '#4ade80'], 4:  ['🏰 第4關', '#fb7185'],
      5:  ['🌱 2-1關', '#86efac'], 6:  ['🌊 2-2關', '#38bdf8'], 7:  ['🐟 2-3關', '#facc15'], 8:  ['🔥 2-4關', '#fb7185'],
      9:  ['🌙 3-1關', '#c084fc'], 10: ['⚡ 3-2關', '#facc15'], 11: ['⚖️ 3-3關', '#fde047'], 12: ['🔥 3-4關', '#38bdf8'],
      13: ['☁️ 4-1關', '#7dd3fc'], 14: ['🌀 4-2關', '#c084fc'], 15: ['🍄 4-3關', '#fb923c'], 16: ['🔮 4-4關', '#e879f9'],
      17: ['💣 5-1關', '#38bdf8'], 18: ['🦘 5-2關', '#fde047'], 19: ['✈️ 5-3關', '#7dd3fc'], 20: ['🔥 5-4關', '#fb7185'],
      21: ['🔦 6-1關', '#fde047'], 22: ['🟢 6-2關', '#4ade80'], 23: ['❄️ 6-3關', '#e2e8f0'], 24: ['🔨 6-4關', '#f97316'],
      25: ['🚦 7-1關', '#4ade80'], 26: ['🫧 7-2關', '#38bdf8'], 27: ['🎣 7-3關', '#facc15'], 28: ['🧭 7-4關', '#c084fc'],
      29: ['🚦 8-1關', '#fb923c'], 30: ['🏐 8-2關', '#facc15'], 31: ['🔨 8-3關', '#ef4444'], 32: ['🌟 8-4關', '#fde047'],
      33: ['🌊 9-1關', '#38bdf8'], 34: ['🪞 9-2關', '#f472b6'], 35: ['🏰 9-3關', '#60a5fa'], 36: ['🌋 9-4關', '#fb7185'],
      37: ['🌴 10-1關', '#22c55e'], 38: ['🤖 10-2關', '#38bdf8'], 39: ['🌊 10-3關', '#818cf8'], 40: ['👾 10-4關', '#ec4899'],
      41: ['❄️ 11-1關', '#38bdf8'], 42: ['🔥 11-2關', '#fb923c'], 43: ['🚃 11-3關', '#38bdf8'], 44: ['🧬 11-4關', '#e879f9'],
      45: ['🌿 12-1關', '#22c55e'], 46: ['🌉 12-2關', '#f97316'], 47: ['📖 12-3關', '#e11d48'], 48: ['🌋 12-4關', '#f97316'],
      49: ['🌌 13-1關', '#38bdf8'], 50: ['⚡ 13-2關', '#c084fc'], 51: ['📐 13-3關', '#facc15'], 52: ['🚀 13-4關', '#ef4444'],
      53: ['🐉 14-1關', '#38bdf8']
    };

    // 四大東勢國小去背校園地標（路徑皆於 /img/，進關時智慧配對不重複起終點）
    const CAMPUS_LANDMARKS = {
      stage:    { key: 'stage',    name: '升旗台',     paths: ['img/my_stage.png', '/img/my_stage.png'],       startH: 215, endH: 250, sink: 4,  uncropH: 0.67, uncropB: 0.84, walkOffset: 125 },
      elephant: { key: 'elephant', name: '大象溜滑梯', paths: ['img/my_elephant.png', '/img/my_elephant.png'], startH: 196, endH: 222, sink: 6,  uncropH: 0.62, uncropB: 0.82, walkOffset: 118 },
      pavilion: { key: 'pavilion', name: '校園涼亭',   paths: ['img/my_pavilion.png', '/img/my_pavilion.png'], startH: 224, endH: 258, sink: 6,  uncropH: 0.84, uncropB: 0.93, walkOffset: 112 },
      gym:      { key: 'gym',      name: '活動中心',   paths: ['img/my_gym.png', '/img/my_gym.png', 'img/my_gym.jpg', '/img/my_gym.jpg'], startH: 205, endH: 242, sink: 4, uncropH: 0.72, uncropB: 0.88, walkOffset: 168 }
    };
    const LANDMARK_KEYS = Object.keys(CAMPUS_LANDMARKS);
    let currentLandmarks = { start: 'elephant', end: 'gym' };

    function pickStageLandmarks(stageNum = currentStage) {
      const loaded = LANDMARK_KEYS.filter((k) => spriteCache.landmarks && spriteCache.landmarks[k]);
      const pool = loaded.length ? loaded : LANDMARK_KEYS;
      const pickFrom = (prefs, excludeKey = null) => {
        const filtered = prefs.filter((k) => pool.includes(k) && k !== excludeKey);
        if (filtered.length) return filtered[Math.floor(Math.random() * filtered.length)];
        const fallback = pool.filter((k) => k !== excludeKey);
        return fallback.length ? fallback[Math.floor(Math.random() * fallback.length)] : pool[0];
      };
      // 依關卡氛圍智慧挑選出發地標（遊戲開頭）與壓軸地標（遊戲結尾），且保證起終點不重複
      let startPrefs = ['elephant', 'pavilion', 'stage'];
      let endPrefs = ['gym', 'stage', 'pavilion'];
      if (stageNum === 1) {
        // 第 1 關校園操場：從大象溜滑梯或升旗台出發，衝向活動中心或升旗台
        startPrefs = ['elephant', 'pavilion', 'stage'];
        endPrefs = ['gym', 'stage'];
      } else if (stageNum === 3 || stageNum === 11 || stageNum === 15 || stageNum === 19) {
        // 樹梢／巨菇高空關：涼亭與大象溜滑梯最搭自然景觀
        startPrefs = ['pavilion', 'elephant'];
        endPrefs = ['gym', 'stage', 'pavilion'];
      } else if (stageNum === 9 || stageNum === 10 || stageNum === 17 || stageNum === 18 || stageNum === 21 || stageNum === 22 || stageNum === 23) {
        // 星夜／雪原關：涼亭、活動中心與升旗台在夜空下最有氛圍
        startPrefs = ['pavilion', 'stage', 'elephant'];
        endPrefs = ['gym', 'stage', 'pavilion'];
      } else {
        // 其他戶外關卡：四種場景均衡輪替
        startPrefs = ['elephant', 'pavilion', 'stage', 'gym'];
        endPrefs = ['gym', 'stage', 'pavilion', 'elephant'];
      }
      const startKey = pickFrom(startPrefs);
      const endKey = pickFrom(endPrefs, startKey);
      currentLandmarks = { start: startKey, end: endKey };
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vv = window.visualViewport;
      const wrapW = vv ? vv.width : window.innerWidth;
      const wrapH = vv ? vv.height : window.innerHeight;
      const aspect = VIEW_W / VIEW_H;
      let drawW = wrapW;
      let drawH = wrapW / aspect;
      if (drawH > wrapH) {
        drawH = wrapH;
        drawW = wrapH * aspect;
      }
      canvas.style.width = Math.floor(drawW) + 'px';
      canvas.style.height = Math.floor(drawH) + 'px';
      canvas.width = Math.floor(VIEW_W * dpr);
      canvas.height = Math.floor(VIEW_H * dpr);
    }
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 180));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', resizeCanvas);
    }

    async function toggleFullscreenLandscape() {
      const docEl = document.documentElement;
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const canNativeFs = !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
      if (!canNativeFs) {
        alert('📱 iPhone 系統安全限制說明：\n\niPhone 的 Safari／Chrome 瀏覽器不允許網頁按鈕直接隱藏網址列。\n\n✨ 達成 100% 真全螢幕的方法：\n1. 點擊瀏覽器「分享 ⬆️」按鈕\n2. 選擇「加入主畫面」\n3. 之後從手機桌面的「向日葵英雄」圖示開啟，就會自動變成無網址列全螢幕 App！');
        return;
      }
      try {
        if (!isFs) {
          if (docEl.requestFullscreen) await docEl.requestFullscreen();
          else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
          if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
          }
          showToast('⛶ 已進入全螢幕橫向模式！', 2000);
        } else {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        }
      } catch (e) {
        alert('📱 iPhone 瀏覽器不支援網頁直接全螢幕，請點「分享 ⬆️」→「加入主畫面」，從桌面開啟即可無網址列全螢幕遊玩！');
      }
      setTimeout(resizeCanvas, 200);
    }

    /* ================================================================
       SECTION 2: 8 位向日葵班主角、敵人與題庫資料
       ================================================================ */
    const HEROES = [
      {
        key: 'hero1', name: '小睿睿', roleTitle: '天空制空型・披風飛俠',
        skill: '紅色披風', ultName: '飛天俯衝・流星衝擊',
        talent: '三段跳＋空中長按緩降滑翔',
        ultDesc: '召喚流星火雨轟炸全場敵人，並展開 8 秒巨人無敵衝刺！',
        speed: 360, jumpVy: -710, doubleJumpVy: -640, maxJumps: 3, ultDuration: 8.0,
        stats: { speed: 82, jump: 98, power: 84, ult: 88 },
        avatar: 'img/hero1.png', fullBody: 'img/hero1_full.png', icon: '🦸', color: '#0284c7',
        quote: '「向日葵班大亂鬥，看我的——飛天俯衝！🌻」'
      },
      {
        key: 'hero2', name: '小晴', roleTitle: '遠程火力型・魔法槍戰警',
        skill: '六芒星魔法硬幣', ultName: '小睿睿浮游機甲・魔法硬幣風暴',
        talent: '火焰升級跳彈魔法硬幣（第3發巨幣暴擊＋擊殺掉幣）',
        ultDesc: '轟出巨型貫穿六芒星硬幣清除彈幕，召喚雙台小睿睿浮游機甲連射魔法硬幣 10 秒並發動終結巨幣！',
        speed: 345, jumpVy: -675, doubleJumpVy: -610, maxJumps: 2, ultDuration: 7.5,
        stats: { speed: 78, jump: 80, power: 95, ult: 94 },
        avatar: 'img/hero2.png', fullBody: 'img/hero2_full.png', icon: '🕶️', color: '#ef4444',
        quote: '「墨鏡戴好囉！魔法槍召喚術，全體注意！✨」'
      },
      {
        key: 'hero3', name: '呈呈', roleTitle: '全能磁力型・優雅貴公子',
        skill: '笑臉攻擊', ultName: '愛情玫瑰花・魅力風暴',
        talent: '超大範圍向日葵磁鐵（280px）＋能量加速累積',
        ultDesc: '釋放全屏玫瑰花風暴擊退敵人，場上敵人化作金幣雨並補滿能量！',
        speed: 355, jumpVy: -685, doubleJumpVy: -620, maxJumps: 2, ultDuration: 7.5,
        stats: { speed: 85, jump: 84, power: 80, ult: 92 },
        avatar: 'img/hero3.png', fullBody: 'img/hero3_full.png', icon: '🌹', color: '#ec4899',
        quote: '「優雅登場！愛情玫瑰花風暴，華麗綻放！🌹」'
      },
      {
        key: 'hero4', name: '喬喬', roleTitle: '貫穿重砲型・靈感繪師',
        skill: '七彩繪筆光束', ultName: '萬色調色盤・靈感大爆發',
        talent: '火焰升級為高速貫穿七彩繪筆光束',
        ultDesc: '揮灑絢麗顏料引爆靈感衝擊波，震飛 520px 內所有敵人（對魔王造成 4 點重擊傷害）！',
        speed: 335, jumpVy: -665, doubleJumpVy: -600, maxJumps: 2, ultDuration: 7.5,
        stats: { speed: 74, jump: 76, power: 98, ult: 96 },
        avatar: 'img/hero4.png', fullBody: 'img/hero4_full.png', icon: '🖌️', color: '#eab308',
        quote: '「畫筆在手，靈感全開！接招吧——萬色調色盤・靈感大爆發！🎨✨」'
      },
      {
        key: 'hero5', name: '佑佑', roleTitle: '極速衝鋒型・陀螺戰神',
        skill: '屁屁攻擊', ultName: '超音速戰鬥陀螺',
        talent: '全場最快移動速度（390）＋碰撞無敵碎磚',
        ultDesc: '以 510 極速狂飆 8.5 秒，所經之處紅棕磚塊全數震碎變金幣！',
        speed: 390, jumpVy: -690, doubleJumpVy: -625, maxJumps: 2, ultDuration: 8.5,
        stats: { speed: 99, jump: 86, power: 88, ult: 90 },
        avatar: 'img/hero5.png', fullBody: 'img/hero5_full.png', icon: '🌀', color: '#84cc16',
        quote: '「三、二、一，發射！無敵戰鬥陀螺全場橫掃！🌀」'
      },
      {
        key: 'hero6', name: '神筆小馨馨', roleTitle: '地形創造型・奇蹟畫師',
        skill: '水彩筆浪花', ultName: '畫龍點睛・彩虹天橋',
        talent: '二段跳更高（-650）＋絕招持續鋪設彩虹橋',
        ultDesc: '揮灑神筆在腳下自動鋪出長達 9 秒的彩虹天橋，深淵大洞如履平地！',
        speed: 345, jumpVy: -685, doubleJumpVy: -650, maxJumps: 2, ultDuration: 9.0,
        stats: { speed: 80, jump: 90, power: 82, ult: 95 },
        avatar: 'img/hero6.png', fullBody: 'img/hero6_full.png', icon: '🎨', color: '#f97316',
        quote: '「彩筆揮灑奇蹟！畫龍點睛，一筆定勝負！🎨」'
      },
      {
        key: 'hero7', name: '蔡捷捷', roleTitle: '控場節奏型・舞池巨星',
        skill: '炫舞音浪', ultName: '星光迪斯可・全場定身',
        talent: '大招音浪震暈全屏敵人 4.5 秒並全隊加速',
        ultDesc: '華麗舞步震暈畫面內所有怪物與魔王 4.5 秒，全隊進入高速狂熱！',
        speed: 365, jumpVy: -680, doubleJumpVy: -620, maxJumps: 2, ultDuration: 8.0,
        stats: { speed: 88, jump: 82, power: 82, ult: 94 },
        avatar: 'img/hero7.png', fullBody: 'img/hero7_full.png', icon: '🎵', color: '#a855f7',
        quote: '「節奏催落去！星光迪斯可風暴，全場嗨起來！🎶」'
      },
      {
        key: 'hero8', name: '榕妹妹', roleTitle: '守護輔助型・萌熊甜心',
        skill: '萌熊甩尾舞', ultName: '熊抱舞力全開・聖盾守護',
        talent: '開局自帶藍色護盾＋二段跳輕盈高躍',
        ultDesc: '為全體隊友補滿藍色護盾並展開 4 秒無敵金身，雙人合作最強後盾！',
        speed: 340, jumpVy: -695, doubleJumpVy: -635, maxJumps: 2, ultDuration: 8.0,
        stats: { speed: 78, jump: 92, power: 80, ult: 96 },
        avatar: 'img/hero8.png', fullBody: 'img/hero8_full.png', icon: '🐻', color: '#f43f5e',
        quote: '「萌熊舞力全開！大家一起跳起來吧！🐻💗」'
      },
      {
        key: 'hero9', name: '煊', roleTitle: '星光蘑菇型・秘境守護者',
        skill: '粉紅蘑菇衝擊', ultName: '煊光蘑菇大爆發',
        talent: '輕盈高跳＋大招釋放星光蘑菇彈幕並全隊補護盾',
        ultDesc: '釋放 6 枚星光蘑菇能量波橫掃全場敵人（對魔王重擊），並為全隊補上護盾＋展開 8.5 秒閃耀無敵！',
        speed: 368, jumpVy: -705, doubleJumpVy: -645, maxJumps: 2, ultDuration: 8.5,
        stats: { speed: 88, jump: 94, power: 92, ult: 98 },
        avatar: 'img/hero9.png', fullBody: 'img/hero9_full.png', icon: '🍄', color: '#f472b6',
        quote: '「粉紅蘑菇能量全開！看我的——煊光蘑菇大爆發！✨🍄」',
        unlockStage: 12,
        unlockHint: '通過第 12 關（3-4）解救蘑菇女孩「煊」即可解鎖！'
      },
      {
        key: 'hero10', name: '芳', roleTitle: '紫韻魔法型・幻境少女',
        skill: '紫星蘑菇彈', ultName: '紫韻星辰・蘑菇幻境爆發',
        talent: '三段輕盈高跳＋大招釋放紫星蘑菇流星並震暈敵人',
        ultDesc: '召喚紫韻星辰蘑菇幻境爆發，發射 6 枚紫金星光蘑菇彈幕橫掃全場、震暈敵人 3 秒並為全隊補護盾＋展開 8.5 秒幻境無敵！',
        speed: 372, jumpVy: -708, doubleJumpVy: -648, maxJumps: 3, ultDuration: 8.5,
        stats: { speed: 90, jump: 96, power: 94, ult: 99 },
        avatar: 'img/hero10.png', fullBody: 'img/hero10_full.png', icon: '🔮', color: '#c084fc',
        quote: '「星光蘑菇聽我號令！閃耀吧，紫韻奇蹟大爆發！🔮🍄」',
        unlockStage: 16,
        unlockHint: '通過第 16 關（4-4）解救蘑菇女孩「芳」即可解鎖！'
      },
      {
        key: 'hero11', name: '卉', roleTitle: '星冠王國型・城堡公主',
        skill: '薔薇星冠光波', ultName: '薔薇星冠・皇家聖光審判',
        talent: '三段優雅高跳＋大招召喚8道薔薇星光劍雨並將彈幕化為金幣',
        ultDesc: '高舉星冠召喚 8 道粉金薔薇星光劍雨橫掃全場、震暈敵人 3.5 秒並將魔王彈幕化為金幣雨，同時全隊補護盾＋展開 9 秒皇家聖光無敵！',
        speed: 375, jumpVy: -712, doubleJumpVy: -652, maxJumps: 3, ultDuration: 9.0,
        stats: { speed: 92, jump: 97, power: 96, ult: 100 },
        avatar: 'img/hero11.png', fullBody: 'img/hero11_full.png', icon: '👑', color: '#f472b6',
        quote: '「以星冠與薔薇之名，綻放吧！皇家聖光審判——全場臣服！👑✨」',
        unlockStage: 20,
        unlockHint: '通過第 20 關（5-4）解救城堡公主「卉」即可解鎖！'
      },
      {
        key: 'hero12', name: '翊', roleTitle: '排球王牌型・蒼穹扣殺手',
        skill: '烈焰排球扣殺', ultName: '蒼穹飛翼・雷霆流星殺球',
        talent: '三段跳＋火焰花發射高速彈地火焰排球（連彈6次）',
        ultDesc: '展開青金飛翼轟出 6 顆雷霆烈焰排球流星橫掃全場、震暈敵人 3.5 秒並將彈幕化為金幣雨，同時全隊補護盾＋展開 9 秒蒼穹無敵！',
        speed: 378, jumpVy: -718, doubleJumpVy: -658, maxJumps: 3, ultDuration: 9.0,
        stats: { speed: 94, jump: 99, power: 98, ult: 100 },
        avatar: 'img/hero12.png', fullBody: 'img/hero12_full.png', icon: '🏐', color: '#0ea5e9',
        quote: '「乘風展翊，突破天際！接招吧——蒼穹飛翼・雷霆流星殺球！🏐⚡」',
        unlockStage: 24,
        unlockHint: '通過第 24 關（6-4）解救排球王牌「翊」即可解鎖！'
      },
      {
        key: 'hero13', name: '宸', roleTitle: '極速雷霆型・田徑飛毛腿',
        skill: '蒼雷閃電拳', ultName: '超音速・蒼雷疾走',
        talent: '全場最快衝刺（408）＋火焰擲出遠程橢圓迴旋「蒼雷接力棒」（去回雙段貫穿）',
        ultDesc: '突破音障釋放 3 支超巨大化橢圓迴旋蒼雷巨棒（清彈幕＋雙段雷爆）、震暈敵人 3.5 秒，同時展開 9 秒 540 極速雷電無敵衝刺（全隊補護盾＋接力棒同步巨大化）！',
        speed: 408, jumpVy: -720, doubleJumpVy: -660, maxJumps: 3, ultDuration: 9.0,
        stats: { speed: 100, jump: 96, power: 95, ult: 100 },
        avatar: 'img/hero13.png', fullBody: 'img/hero13_full.png', icon: '⚡', color: '#2563eb',
        quote: '「起跑線就是我的主場！突破極限吧——超音速・蒼雷疾走！💙⚡」',
        unlockStage: 28,
        unlockHint: '通過第 28 關（7-4）解救田徑男孩「宸」即可解鎖！'
      },
      {
        key: 'hero14', name: '萁', roleTitle: '星光魔導型・魔法少女',
        skill: '星光掃帚衝擊', ultName: '萁星閃耀・彗星旋風大掃除',
        talent: '騎乘魔法掃帚輕盈三段飛躍＋遠程發射「星光魔法掃帚」貫穿星塵衝擊波',
        ultDesc: '召喚璀璨星光魔法陣與彗星旋風大掃除！全螢幕星光雨轟炸敵人、清除所有敵方彈幕並震暈 3.5 秒，全隊補護盾並展開 9 秒彗星無敵飛行！',
        speed: 376, jumpVy: -730, doubleJumpVy: -670, maxJumps: 3, ultDuration: 9.0,
        stats: { speed: 94, jump: 100, power: 96, ult: 100 },
        avatar: 'img/hero14.png', fullBody: 'img/hero14_full.png', icon: '🧹', color: '#f59e0b',
        unlockStage: 32,
        unlockHint: '通過第 32 關（8-4）解救魔法少女「萁」即可解鎖！'
      },
      {
        key: 'hero15', name: '豪哥', roleTitle: '重裝爆破型・第一滴血',
        skill: '烈焰 RPG 火箭砲', ultName: '第一滴血・煉獄火神轟炸',
        talent: '重裝戰術三段跳＋火焰發射「烈焰 RPG 火箭彈」（高速貫穿破盾＋強力擊退）',
        ultDesc: '扛起 RPG 展開煉獄火神轟炸！齊射 3 枚超巨型破盾烈焰火箭＋6 枚高空燃燒彈雨、清空所有敵方彈幕並震暈 3.5 秒，全隊補護盾並展開 9 秒紅頭帶狂戰無敵！',
        speed: 368, jumpVy: -720, doubleJumpVy: -655, maxJumps: 3, ultDuration: 9.0,
        stats: { speed: 92, jump: 95, power: 100, ult: 100 },
        avatar: 'img/hero15.png', fullBody: 'img/hero15_full.png', icon: '🚀', color: '#dc2626',
        quote: '「他們先動手的！紅頭帶一綁，全場清空——第一滴血・煉獄火神轟炸！！🔥🚀」',
        unlockStage: 40,
        unlockHint: '通過第 40 關（10-4）即可解鎖隱藏第 15 位英雄「第一滴血－豪哥」！'
      }
    ];

    /* ================================================================
       13 位主角火焰花專屬武器統一設定表（1×4 去背精靈圖）
       ================================================================ */
    const HERO_WEAPONS = {
      hero1:  { name: '向日葵太陽能光輪', file: 'hero1_weapon.png',  icon: '🌻', mode: 'arcBomb',    speed: 455, vy: -340, mult: 1.18, r: 22, cd: 0.34, pierce: false, aoeRadius: 128, color: '#facc15', label: '🌻 太陽能光輪！' },
      hero2:  { name: '六芒星魔法硬幣',   file: 'hero2_weapon.png',  fallback: 'hero2_coin.png', icon: '🪙', mode: 'magicCoin', cd: 0.25, color: '#facc15' },
      hero3:  { name: '魅惑紅玫瑰飛鏢',   file: 'hero3_weapon.png',  icon: '🌹', mode: 'sineWave',   speed: 545, vy: 0,    mult: 1.08, r: 20, cd: 0.28, pierce: false, waveAmp: 56, waveFreq: 11, charmSec: 2.0, bonusSp: 5, color: '#f43f5e', label: '🌹 魅惑紅玫瑰！' },
      hero4:  { name: '彩虹重砲蠟筆火箭', file: 'hero4_weapon.png',  icon: '🖍️', mode: 'heavyBreak', speed: 740, vy: 0,    mult: 1.35, r: 24, cd: 0.35, pierce: true,  breakShield: true, knockback: 28, color: '#ec4899', label: '🖍️ 彩虹重砲破盾！' },
      hero5:  { name: '翡翠綠能智慧光盾', file: 'hero5_weapon.png',  icon: '⌚', mode: 'boomerang',  speed: 580, vy: 0,    mult: 1.12, r: 24, cd: 0.36, pierce: true,  blockBullets: true, maxDist: 430, catchSp: 8, color: '#22c55e', label: '⌚ 翡翠智慧光盾！' },
      hero6:  { name: '畫龍點睛・星彩墨龍', file: 'hero6_weapon.png', icon: '🐉', mode: 'homing',    speed: 505, vy: 0,    mult: 1.18, r: 24, cd: 0.32, pierce: true,  turnRate: 5.5, color: '#38bdf8', label: '🐉 星彩墨龍！' },
      hero7:  { name: '紫電重低音聲波環', file: 'hero7_weapon.png',  icon: '🎵', mode: 'expandWave', speed: 470, vy: 0,    mult: 1.15, r: 22, cd: 0.34, pierce: true,  maxScale: 1.9, stunSec: 0.5, knockback: 34, color: '#a855f7', label: '🎵 重低音聲波！' },
      hero8:  { name: '聖盾萌熊愛心環',   file: 'hero8_weapon.png',  icon: '💖', mode: 'shieldWall', speed: 250, vy: 0,    mult: 0.95, r: 28, cd: 0.40, pierce: true,  blockBullets: true, tickSec: 0.45, life: 2.8, color: '#f472b6', label: '💖 萌熊愛心聖盾！' },
      hero9:  { name: '雙辮星菇連環球',   file: 'hero9_weapon.png',  icon: '✌️', mode: 'dualHelix',  speed: 560, vy: 0,    mult: 0.86, r: 17, cd: 0.26, pierce: false, waveAmp: 38, waveFreq: 14, color: '#fb7185', label: '✌️ 雙辮星菇連擊！' },
      hero10: { name: '薰衣草幻紫迴旋菇', file: 'hero10_weapon.png', icon: '💜', mode: 'boomerang',  speed: 565, vy: 0,    mult: 1.12, r: 23, cd: 0.34, pierce: true,  maxDist: 450, petalTrail: true, color: '#c084fc', label: '💜 幻紫迴旋菇！' },
      hero11: { name: '皇家星鑽公主冠冕', file: 'hero11_weapon.png', icon: '👑', mode: 'hoverBoom',  speed: 580, vy: 0,    mult: 1.16, r: 26, cd: 0.36, pierce: true,  maxDist: 420, hoverSec: 0.5, tickSec: 0.22, color: '#facc15', label: '👑 皇家星鑽冠冕！' },
      hero12: { name: '火焰排球',         file: 'hero12_weapon.png', fallback: 'hero12_ball.png', icon: '🏐', mode: 'volleyball', cd: 0.28, color: '#f97316' },
      hero13: { name: '蒼雷接力棒',       file: 'hero13_weapon.png', icon: '⚡', mode: 'relayBaton', cd: 0.30, color: '#38bdf8' },
      hero14: { name: '星光魔法掃帚',     file: 'hero14_weapon.png', icon: '🧹', mode: 'magicBroom', cd: 0.28, speed: 680, r: 24, pierce: true, blockBullets: true, life: 2.2, color: '#facc15', label: '🧹🌟 星光魔法掃帚！' },
      hero15: { name: '烈焰 RPG 火箭彈',  file: 'hero15_weapon.png', icon: '🚀', mode: 'heavyBreak', speed: 780, vy: 0,    mult: 1.42, r: 24, cd: 0.34, pierce: true,  breakShield: true, knockback: 34, color: '#ef4444', label: '🚀🔥 烈焰 RPG 火箭彈！' }
    };

    const ENEMY_DEFS = {
      small1:      { name: '蘑菇怪',   tier: 'small', hp: 1,  w: 44, h: 44, speed: 95,  score: 100, sheetKey: 'small1',      color: '#92400e', kind: 'goomba' },
      small2:      { name: '綠殼烏龜', tier: 'small', hp: 1,  w: 46, h: 58, speed: 100, score: 120, sheetKey: 'small2',      color: '#16a34a', kind: 'koopa' },
      small5:      { name: '紅殼烏龜', tier: 'small', hp: 1,  w: 46, h: 58, speed: 102, score: 150, sheetKey: 'small5',      color: '#dc2626', kind: 'koopa', smartTurn: true },
      small4:      { name: '飛天龜',   tier: 'small', hp: 1,  w: 84, h: 96, speed: 92,  score: 160, sheetKey: 'small4',      color: '#22c55e', kind: 'paratroopa' },
      monster1:    { name: '作業小怪', tier: 'small', hp: 1,  w: 48, h: 58, speed: 105, score: 120, sheetKey: 'monster1',    color: '#6366f1', kind: 'normal' },
      monster2:    { name: '搗蛋鬼',   tier: 'mid',   hp: 3,  w: 62, h: 74, speed: 112, score: 350, sheetKey: 'monster2',    color: '#ea580c', kind: 'normal' },
      monster3:    { name: '懶惰鬼',   tier: 'mid',   hp: 3,  w: 64, h: 74, speed: 90,  score: 350, sheetKey: 'monster3',    color: '#7c3aed', kind: 'normal' },
      monster4:    { name: '裝甲戰士', tier: 'mid',   hp: 3,  w: 64, h: 78, speed: 128, score: 420, sheetKey: 'monster4',    color: '#0284c7', kind: 'normal' },
      bigmonster1: { name: '魔鬼教頭', tier: 'boss',  hp: 10, w: 132, h: 154, speed: 138, score: 1500, sheetKey: 'bigmonster1', color: '#dc2626', kind: 'boss' },
      giantboss1:  { name: '巨大化・魔鬼教頭', tier: 'boss', hp: 30, w: 154, h: 180, speed: 152, score: 5000, sheetKey: 'bigmonster1', color: '#b91c1c', kind: 'boss' },
      finalboss1:  { name: '終極・熔岩魔鬼教頭', tier: 'boss', hp: 40, w: 164, h: 190, speed: 158, score: 8000, sheetKey: 'bigmonster1', color: '#991b1b', kind: 'boss' },
      w2boss1:     { name: '2-1 教務長・教鞭魔神', tier: 'boss', hp: 24, w: 140, h: 164, speed: 156, score: 6500, sheetKey: 'bigmonster1', color: '#b91c1c', kind: 'boss' },
      blooper:     { name: '粉紅深海魷魚', tier: 'small', hp: 1, w: 50, h: 58, speed: 122, score: 200, sheetKey: 'flyfish3', color: '#f472b6', kind: 'blooper' },
      cheepRed:    { name: '紅飛天泡泡魚', tier: 'small', hp: 1, w: 50, h: 44, speed: 124, score: 150, sheetKey: 'flyfish',  color: '#ef4444', kind: 'cheep', fishVariant: 'red' },
      cheepGray:   { name: '綠泡泡魚',     tier: 'small', hp: 1, w: 50, h: 44, speed: 88,  score: 180, sheetKey: 'flyfish1', color: '#22c55e', kind: 'cheep', fishVariant: 'green' },
      cheepGold:   { name: '黃金泡泡魚',   tier: 'small', hp: 1, w: 54, h: 48, speed: 142, score: 350, sheetKey: 'flyfish2', color: '#facc15', kind: 'cheep', fishVariant: 'gold', goldenFish: true },
      w2_2boss1:   { name: '2-2 深海霸主・魔鬼教頭', tier: 'boss', hp: 28, w: 148, h: 172, speed: 158, score: 7500, sheetKey: 'bigmonster1', color: '#0369a1', kind: 'boss' },
      cheepFly:    { name: '飛天紅泡泡魚', tier: 'small', hp: 1, w: 54, h: 48, speed: 170, score: 200, sheetKey: 'flyfish',  color: '#ef4444', kind: 'cheepFly' },
      w2_3boss1:   { name: '2-3 飛魚霸主・金鐘魔鬼教頭', tier: 'boss', hp: 24, w: 146, h: 170, speed: 145, score: 8500, sheetKey: 'bigmonster1', color: '#eab308', kind: 'boss' },
      w2_4boss1:   { name: '2-4 烈焰暴君・封印魔鬼教頭', tier: 'boss', hp: 36, w: 158, h: 184, speed: 158, score: 10000, sheetKey: 'bigmonster1', color: '#dc2626', kind: 'boss' },
      hammerBro:   { name: '鐵鎚兄弟', tier: 'small', hp: 1, w: 50, h: 66, speed: 72, score: 500, sheetKey: 'bro1', color: '#15803d', kind: 'hammerBro' },
      shadowClone: { name: '影分身・魔鬼教頭', tier: 'mid', hp: 99, w: 132, h: 154, speed: 90, score: 300, sheetKey: 'bigmonster1', color: '#a855f7', kind: 'shadowClone' },
      w3_1boss1:   { name: '3-1 鐵鎚魔鬼教頭・影分身大師', tier: 'boss', hp: 30, w: 148, h: 172, speed: 155, score: 11000, sheetKey: 'bigmonster1', color: '#7e22ce', kind: 'boss' },
      w3_2boss1:   { name: '3-2 鐵甲戰車・魔鬼教頭', tier: 'boss', hp: 32, w: 154, h: 176, speed: 165, score: 12000, sheetKey: 'bigmonster1', color: '#f59e0b', kind: 'boss' },
      w3_3boss1:   { name: '3-3 天平裁判・魔鬼教頭', tier: 'boss', hp: 32, w: 152, h: 174, speed: 158, score: 13000, sheetKey: 'bigmonster1', color: '#eab308', kind: 'boss' },
      w3_4boss1:   { name: '3-4 烈焰大帝・雙火棒魔鬼教頭', tier: 'boss', hp: 38, w: 162, h: 188, speed: 160, score: 15000, sheetKey: 'bigmonster1', color: '#dc2626', kind: 'boss' },
      lakitu:      { name: '雲上刺龜', tier: 'small', hp: 1, w: 62, h: 72, speed: 220, score: 500, sheetKey: 'small7', color: '#22c55e', kind: 'lakitu' },
      spinyEgg:    { name: '刺刺蛋',   tier: 'small', hp: 1, w: 34, h: 36, speed: 0,   score: 100, sheetKey: null, color: '#ef4444', kind: 'spinyEgg', spiky: true },
      spiny:       { name: '刺刺龜',   tier: 'small', hp: 1, w: 48, h: 42, speed: 96,  score: 200, sheetKey: 'small6', color: '#dc2626', kind: 'spiny', spiky: true },
      w4_1boss1:   { name: '4-1 雲端司令・魔鬼教頭', tier: 'boss', hp: 34, w: 150, h: 174, speed: 172, score: 16000, sheetKey: 'bigmonster1', color: '#38bdf8', kind: 'boss' },
      buzzy:       { name: '防炎黑甲蟲', tier: 'small', hp: 1, w: 48, h: 42, speed: 94, score: 200, sheetKey: 'small8', color: '#1e293b', kind: 'koopa', fireproof: true, buzzy: true },
      w4_2boss1:   { name: '4-2 時空傳送・黑甲魔鬼教頭', tier: 'boss', hp: 36, w: 154, h: 178, speed: 162, score: 17000, sheetKey: 'bigmonster1', color: '#8b5cf6', kind: 'boss' },
      w4_3boss1:   { name: '4-3 巨菇大法師・魔鬼教頭', tier: 'boss', hp: 36, w: 154, h: 178, speed: 164, score: 18000, sheetKey: 'bigmonster1', color: '#f97316', kind: 'boss' },
      w4_4boss1:   { name: '4-4 迷宮幻術師・魔鬼教頭', tier: 'boss', hp: 40, w: 164, h: 190, speed: 166, score: 20000, sheetKey: 'bigmonster1', color: '#a855f7', kind: 'boss' },
      w5_1boss1:   { name: '5-1 砲彈司令・鐵甲魔鬼教頭', tier: 'boss', hp: 36, w: 156, h: 180, speed: 158, score: 22000, sheetKey: 'bigmonster1', color: '#0ea5e9', kind: 'boss' },
      w5_2boss1:   { name: '5-2 鐵鎚彈跳王・魔鬼教頭', tier: 'boss', hp: 38, w: 158, h: 182, speed: 162, score: 25000, sheetKey: 'bigmonster1', color: '#f59e0b', kind: 'boss' },
      w5_3boss1:   { name: '5-3 空襲總司令・魔鬼教頭', tier: 'boss', hp: 40, w: 156, h: 180, speed: 168, score: 28000, sheetKey: 'bigmonster1', color: '#0284c7', kind: 'boss' },
      w5_4boss1:   { name: '5-4 烈焰鐘擺大帝・魔鬼教頭', tier: 'boss', hp: 42, w: 164, h: 190, speed: 164, score: 32000, sheetKey: 'bigmonster1', color: '#dc2626', kind: 'boss' },
      w6_1boss2:   { name: '6-1 暗夜巡堂・俊志主任', tier: 'boss', hp: 42, w: 158, h: 184, speed: 168, score: 35000, sheetKey: 'bigmonster2', color: '#f59e0b', kind: 'boss' },
      w6_2boss2:   { name: '6-2 水管奇襲・俊志主任', tier: 'boss', hp: 44, w: 158, h: 184, speed: 170, score: 38000, sheetKey: 'bigmonster2', color: '#22c55e', kind: 'boss' },
      w6_3boss2:   { name: '6-3 雷霆彈跳・俊志主任', tier: 'boss', hp: 45, w: 160, h: 186, speed: 172, score: 42000, sheetKey: 'bigmonster2', color: '#38bdf8', kind: 'boss' },
      w6_4boss2:   { name: '6-4 烈焰鐵鎚・俊志主任', tier: 'boss', hp: 46, w: 164, h: 190, speed: 168, score: 48000, sheetKey: 'bigmonster2', color: '#f97316', kind: 'boss' },
      w7_1boss2:   { name: '7-1 司令總指揮・俊志主任', tier: 'boss', hp: 46, w: 160, h: 186, speed: 170, score: 52000, sheetKey: 'bigmonster2', color: '#22c55e', kind: 'boss' },
      w7_2boss2:   { name: '7-2 深海氣泡大師・俊志主任', tier: 'boss', hp: 48, w: 160, h: 186, speed: 168, score: 56000, sheetKey: 'bigmonster2', color: '#0ea5e9', kind: 'boss' },
      w7_3boss2:   { name: '7-3 飛魚總教練・俊志主任', tier: 'boss', hp: 50, w: 162, h: 188, speed: 172, score: 62000, sheetKey: 'bigmonster2', color: '#eab308', kind: 'boss' },
      w7_4boss2:   { name: '7-4 迷宮大魔導・俊志主任', tier: 'boss', hp: 52, w: 164, h: 190, speed: 174, score: 70000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w8_1boss2:   { name: '8-1 體能總教官・俊志主任', tier: 'boss', hp: 56, w: 164, h: 190, speed: 178, score: 75000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w8_2boss2:   { name: '8-2 雲端空投教官・俊志主任', tier: 'boss', hp: 58, w: 164, h: 190, speed: 180, score: 80000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w8_3boss2:   { name: '8-3 鐵鎚總教官・俊志主任', tier: 'boss', hp: 62, w: 164, h: 190, speed: 184, score: 85000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w8_4boss2:   { name: '8-4 終極元素魔王・俊志主任', tier: 'boss', hp: 68, w: 164, h: 190, speed: 188, score: 100000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w9_1boss2:   { name: '9-1 夢幻水壓教官・俊志主任', tier: 'boss', hp: 70, w: 164, h: 190, speed: 186, score: 110000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w9_2boss2:   { name: '9-2 珊瑚雷射教官・俊志主任', tier: 'boss', hp: 74, w: 164, h: 190, speed: 188, score: 120000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w9_3boss2:   { name: '9-3 藍天城樓教官・俊志主任', tier: 'boss', hp: 76, w: 164, h: 190, speed: 186, score: 130000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w9_4boss2:   { name: '9-4 暗黑熔岩教官・俊志主任', tier: 'boss', hp: 80, w: 164, h: 190, speed: 192, score: 150000, sheetKey: 'bigmonster2', color: '#a855f7', kind: 'boss' },
      w10_1boss:   { name: '10-1 叢林要塞・防禦牆核心', tier: 'boss', hp: 145, w: 120, h: 160, speed: 0, score: 160000, sheetKey: null, color: '#ef4444', kind: 'contraWallBoss' },
      w10_2boss:   { name: '10-2 基地主控核心・雙重雷射系統', tier: 'boss', hp: 180, w: 130, h: 140, speed: 0, score: 185000, sheetKey: null, color: '#38bdf8', kind: 'contraBaseCore' },
      w10_3boss:   { name: '10-3 異星機械魔像・烈焰雙爪核心', tier: 'boss', hp: 230, w: 160, h: 210, speed: 0, score: 220000, sheetKey: null, color: '#c084fc', kind: 'contraWaterfallBoss' },
      w10_4boss:   { name: '10-4 異星機械心臟・雙魔王最終防線', tier: 'boss', hp: 280, w: 170, h: 190, speed: 0, score: 280000, sheetKey: null, color: '#ec4899', kind: 'contraAlienHeart' },
      w11_1tank:   { name: '11-1 雪地裝甲坦克（管橋中魔王）', tier: 'mid', hp: 110, w: 200, h: 120, speed: 85, score: 60000, sheetKey: null, color: '#38bdf8', kind: 'contraSnowTank' },
      w11_1boss:   { name: '11-1 浮空幽浮母艦・極光猩紅電漿核心', tier: 'boss', hp: 310, w: 230, h: 135, speed: 125, score: 320000, sheetKey: null, color: '#38bdf8', kind: 'contraUfoBoss' },
      w11_2boss:   { name: '11-2 巨型重裝火焰機甲・熔核噴射核心', tier: 'boss', hp: 350, w: 290, h: 305, speed: 95, score: 360000, sheetKey: null, color: '#fb923c', kind: 'contraFlameMecha' },
      w11_3boss:   { name: '11-3 機庫裝甲核心閘門・雙管重砲系統', tier: 'boss', hp: 380, w: 315, h: 328, speed: 0, score: 420000, sheetKey: null, color: '#38bdf8', kind: 'contraHangarGate' },
      w11_4boss:   { name: '11-4 異形母巢終極心臟・雙魔王最終核心', tier: 'boss', hp: 460, w: 330, h: 350, speed: 0, score: 550000, sheetKey: null, color: '#e879f9', kind: 'contraHiveHeart' },
      w12_1boss:   { name: '12-1 遺跡重裝叢林坦克・四階段裝甲核心', tier: 'boss', hp: 480, w: 290, h: 215, speed: 55, score: 600000, sheetKey: null, color: '#22c55e', kind: 'contra_jungle_tank' },
      w12_2boss:   { name: '12-2 遺跡重裝武裝直升機・四階段空襲核心', tier: 'boss', hp: 520, w: 300, h: 170, speed: 95, score: 680000, sheetKey: null, color: '#f97316', kind: 'contra_river_heli' },
      w12_3boss:   { name: '12-3 國語課本大魔王・破封印合書芯最終核心', tier: 'boss', hp: 580, w: 310, h: 250, speed: 80, score: 820000, sheetKey: null, color: '#e11d48', kind: 'contra_mandarin_book' },
      w12_4boss:   { name: '12-4 遺跡巨型鑽頭追擊裝甲車・最終突圍戰', tier: 'boss', hp: 640, w: 300, h: 185, speed: 120, score: 1000000, sheetKey: null, color: '#f97316', kind: 'contra_drill_pursuer' },
      w13_1boss:   { name: '13-1 軌道攔截衛星・雙子砲台', tier: 'boss', hp: 700, w: 260, h: 250, speed: 110, score: 1200000, sheetKey: null, color: '#38bdf8', kind: 'space_orbital_sat' },
      w13_2boss:   { name: '13-2 零重力防衛核心・磁暴雙臂機甲', tier: 'boss', hp: 920, w: 280, h: 270, speed: 125, score: 1600000, sheetKey: null, color: '#c084fc', kind: 'space_magneto_mecha' },
      w13_3boss:   { name: '13-3 幾何能源總核・圓心角魔方矩陣', tier: 'boss', hp: 1120, w: 290, h: 290, speed: 135, score: 2200000, sheetKey: null, color: '#facc15', kind: 'space_geo_core' },
      w13_4boss:   { name: '13-4 零作業終極艦橋・雙魔合體星際母艦', tier: 'boss', hp: 1680, w: 320, h: 320, speed: 150, score: 3500000, sheetKey: null, color: '#ef4444', kind: 'space_final_ship' },
      w14_1boss:   { name: '14-1 時空裂縫守門龍・魔導機械巨龍', tier: 'boss', hp: 1850, w: 320, h: 300, speed: 155, score: 4200000, sheetKey: null, color: '#38bdf8', kind: 'magitech_dragon' }
    };

    const DEFAULT_QUESTIONS = [
      { q: '計算：25 × 4 等於多少？', a: '100', b: '120', ans: 0 },
      { q: '一個三角形的三個內角加起來是幾度？', a: '180 度', b: '360 度', ans: 0 },
      { q: '長方形面積 ＝ ？', a: '長 × 寬', b: '（長 ＋ 寬）× 2', ans: 0 },
      { q: '三角形面積 ＝ ？', a: '底 × 高', b: '底 × 高 ÷ 2', ans: 1 },
      { q: '梯形面積 ＝ ？', a: '（上底＋下底）× 高 ÷ 2', b: '（上底＋下底）× 高', ans: 0 },
      { q: '長方形長 12 公分、寬 5 公分，面積是多少？', a: '60 平方公分', b: '34 平方公分', ans: 0 },
      { q: '哪一個詞語寫法正確？', a: '向日葵', b: '向日癸', ans: 0 },
      { q: '哪一個詞語寫法正確？', a: '恍然大悟', b: '慌然大悟', ans: 0 },
      { q: '2 小時 30 分鐘一共是幾分鐘？', a: '150 分鐘', b: '130 分鐘', ans: 0 },
      { q: '計算：0.8 × 5 等於多少？', a: '4', b: '40', ans: 0 }
    ];

    let selectedQuizMode = 'all'; // 'all' | 'math' | 'chinese'
    let quizDeck = [];

    function normalizeQuizItem(item, subject, isQuizBankFormat) {
      if (!item) return null;
      const qText = item.q || item.question;
      if (!qText) return null;
      if (isQuizBankFormat && item.a !== undefined && item.b !== undefined) {
        return { q: String(qText), correct: String(item.a), wrong: String(item.b), subject: subject || 'general' };
      }
      if (item.a !== undefined && item.b !== undefined) {
        const ansIdx = Number(item.ans || 0);
        return {
          q: String(qText),
          correct: String(ansIdx === 1 ? item.b : item.a),
          wrong: String(ansIdx === 1 ? item.a : item.b),
          subject: subject || 'general'
        };
      }
      if (Array.isArray(item.options) && item.options.length >= 2) {
        const ansIdx = Number(item.answer ?? item.ans ?? 0);
        return {
          q: String(qText),
          correct: String(ansIdx === 1 ? item.options[1] : item.options[0]),
          wrong: String(ansIdx === 1 ? item.options[0] : item.options[1]),
          subject: subject || 'general'
        };
      }
      return null;
    }

    function getQuizBankCounts() {
      const customCnt = Array.isArray(teacherSettings.customQuestions) ? teacherSettings.customQuestions.length : 0;
      const bank = window.QUIZ_BANK;
      if (bank && typeof bank === 'object') {
        const mathCount = Array.isArray(bank.math) ? bank.math.length : 0;
        const chineseCount = Array.isArray(bank.chinese) ? bank.chinese.length : 0;
        const otherCount = Object.keys(bank)
          .filter((k) => k !== 'math' && k !== 'chinese' && Array.isArray(bank[k]))
          .reduce((sum, k) => sum + bank[k].length, 0);
        return {
          hasExternal: (mathCount + chineseCount + otherCount) > 0,
          source: 'QUIZ_BANK',
          math: mathCount,
          chinese: chineseCount,
          custom: customCnt,
          total: mathCount + chineseCount + otherCount + customCnt
        };
      }
      const ext = window.QUESTIONS || (typeof QUESTIONS !== 'undefined' ? QUESTIONS : null);
      if (Array.isArray(ext) && ext.length > 0) {
        return { hasExternal: true, source: 'QUESTIONS', math: 0, chinese: 0, custom: customCnt, total: ext.length + customCnt };
      }
      return { hasExternal: false, source: 'DEFAULT', math: 0, chinese: 0, custom: customCnt, total: DEFAULT_QUESTIONS.length + customCnt };
    }

    function getCustomNormalizedList() {
      const arr = Array.isArray(teacherSettings.customQuestions) ? teacherSettings.customQuestions : [];
      return arr.map((it) => normalizeQuizItem(it, 'custom', true)).filter(Boolean);
    }

    function getQuizPool(mode = selectedQuizMode) {
      if (mode === 'custom') {
        const customList = getCustomNormalizedList();
        if (customList.length > 0) return customList;
      }
      if (mode === 'wrong') {
        try {
          const store = loadRecords();
          const allBase = getQuizPool('all');
          const baseMap = new Map(allBase.map((item) => [item.q, item]));
          const wrongList = [];
          Object.values(store.wrongMap || {}).forEach((w) => {
            if (baseMap.has(w.q)) {
              wrongList.push(baseMap.get(w.q));
            } else if (w.q && w.a) {
              wrongList.push({ q: String(w.q), correct: String(w.a), wrong: '以上皆非', subject: 'wrong' });
            }
          });
          if (wrongList.length > 0) return wrongList;
        } catch (e) {}
      }
      try {
        const bank = window.QUIZ_BANK;
        if (bank && typeof bank === 'object') {
          const list = [];
          const mathArr = Array.isArray(bank.math) ? bank.math : [];
          const chiArr = Array.isArray(bank.chinese) ? bank.chinese : [];
          if (mode === 'math') {
            mathArr.forEach((it) => list.push(normalizeQuizItem(it, 'math', true)));
          } else if (mode === 'chinese') {
            chiArr.forEach((it) => list.push(normalizeQuizItem(it, 'chinese', true)));
          } else {
            mathArr.forEach((it) => list.push(normalizeQuizItem(it, 'math', true)));
            chiArr.forEach((it) => list.push(normalizeQuizItem(it, 'chinese', true)));
            Object.keys(bank).forEach((k) => {
              if (k !== 'math' && k !== 'chinese' && Array.isArray(bank[k])) {
                bank[k].forEach((it) => list.push(normalizeQuizItem(it, k, true)));
              }
            });
            if (teacherSettings.mixCustomInAll) {
              getCustomNormalizedList().forEach((it) => list.push(it));
            }
          }
          const valid = list.filter(Boolean);
          if (valid.length > 0) return valid;
        }
        const ext = window.QUESTIONS || (typeof QUESTIONS !== 'undefined' ? QUESTIONS : null);
        if (Array.isArray(ext) && ext.length > 0) {
          const valid = ext.map((it) => normalizeQuizItem(it, 'general', false)).filter(Boolean);
          if (mode !== 'math' && mode !== 'chinese' && teacherSettings.mixCustomInAll) {
            getCustomNormalizedList().forEach((it) => valid.push(it));
          }
          if (valid.length > 0) return valid;
        }
      } catch (e) {}
      const fallback = DEFAULT_QUESTIONS.map((it) => normalizeQuizItem(it, 'math', false)).filter(Boolean);
      if (teacherSettings.mixCustomInAll) {
        getCustomNormalizedList().forEach((it) => fallback.push(it));
      }
      return fallback;
    }

    function drawNextQuestion() {
      if (quizDeck.length === 0) {
        quizDeck = getQuizPool(selectedQuizMode).slice();
        for (let i = quizDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [quizDeck[i], quizDeck[j]] = [quizDeck[j], quizDeck[i]];
        }
      }
      const picked = quizDeck.pop();
      const swap = Math.random() < 0.5;
      return {
        q: picked.q,
        a: swap ? picked.wrong : picked.correct,
        b: swap ? picked.correct : picked.wrong,
        ans: swap ? 1 : 0,
        subject: picked.subject
      };
    }

    function updateQuizBankUI() {
      const statusEl = document.getElementById('quizBankStatus');
      if (!statusEl) return;
      const info = getQuizBankCounts();
      const customNote = info.custom > 0 ? ` ＋ 自訂 ${info.custom} 題` : '';
      if (info.hasExternal && info.source === 'QUIZ_BANK') {
        statusEl.style.color = '#86efac';
        statusEl.textContent = `✅ 題庫：數學 ${info.math} ＋ 國語 ${info.chinese}${customNote}（共 ${info.total} 題）`;
      } else if (info.hasExternal) {
        statusEl.style.color = '#86efac';
        statusEl.textContent = `✅ 外部題庫${customNote}（共 ${info.total} 題）`;
      } else {
        statusEl.style.color = '#fcd34d';
        statusEl.textContent = `ℹ️ 示範題庫${customNote}（共 ${info.total} 題）`;
      }
    }

    /* ================================================================
       SECTION 3: Minecraft 像素方塊材質與精靈圖解析系統
       ================================================================ */
    const blockTextures = {};
    const spriteCache = {
      bg: null,
      stage: null,
      landmarks: {},
      trees: null,
      hills: null,
      pipe: null,
      eatflower: null,
      coin: null,
      shell: null,
      bullet: null,
      blaster: null,
      hero9Full: null,
      hero10Full: null,
      hero11Full: null,
      hero12Full: null,
      hero13Full: null,
      hero14Full: null,
      hero12Ball: null,
      hero13Weapon: null,
      hero14Weapon: null,
      hero2Coin: null,
      hero2Robot: null,
      weapons: {},
      wing: null,
      bamboo: null,
      sunflower: null,
      fireflower: null,
      star: null,
      clouds: [],
      avatars: {},
      stand: {},
      run: {},
      jump: {},
      super: {},
      atkr: {},
      ko: {},
      crouch: {},
      swim: {}
    };

    function initBlockTextures() {
      function makeTex(drawFn) {
        const c = document.createElement('canvas');
        c.width = 16;
        c.height = 16;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        drawFn(g);
        return c;
      }

      blockTextures.grass = makeTex((g) => {
        g.fillStyle = '#7c4a22';
        g.fillRect(0, 0, 16, 16);
        const dirtDots = [
          [2, 7, '#5c3415'], [5, 10, '#5c3415'], [11, 8, '#5c3415'], [13, 13, '#5c3415'],
          [3, 13, '#9a6131'], [8, 11, '#9a6131'], [14, 9, '#9a6131'], [7, 14, '#5c3415'],
          [1, 11, '#4a290f'], [10, 14, '#9a6131']
        ];
        dirtDots.forEach(([x, y, col]) => { g.fillStyle = col; g.fillRect(x, y, 2, 2); });
        g.fillStyle = '#22c55e';
        g.fillRect(0, 0, 16, 4);
        g.fillStyle = '#4ade80';
        g.fillRect(0, 0, 16, 2);
        [1, 3, 2, 4, 2, 1, 3, 2].forEach((h, i) => {
          g.fillStyle = i % 2 === 0 ? '#16a34a' : '#22c55e';
          g.fillRect(i * 2, 3, 2, h);
        });
      });

      blockTextures.brick = makeTex((g) => {
        g.fillStyle = '#3b1408';
        g.fillRect(0, 0, 16, 16);
        const bricks = [
          [1, 1, 6, 4], [8, 1, 7, 4],
          [0, 6, 3, 4], [4, 6, 7, 4], [12, 6, 4, 4],
          [1, 11, 6, 4], [8, 11, 7, 4]
        ];
        bricks.forEach(([x, y, w, h]) => {
          g.fillStyle = '#b45309';
          g.fillRect(x, y, w, h);
          g.fillStyle = '#d97706';
          g.fillRect(x, y, w, 1);
          g.fillStyle = '#7c2d12';
          g.fillRect(x, y + h - 1, w, 1);
        });
      });

      blockTextures.qblock = makeTex((g) => {
        g.fillStyle = '#f59e0b';
        g.fillRect(0, 0, 16, 16);
        g.fillStyle = '#fde047';
        g.fillRect(1, 1, 14, 14);
        g.fillStyle = '#f59e0b';
        g.fillRect(2, 2, 12, 12);
        g.fillStyle = '#78350f';
        [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
        const qPixels = [
          [5, 4], [6, 3], [7, 3], [8, 3], [9, 3], [10, 4], [10, 5], [10, 6],
          [9, 7], [8, 8], [7, 8], [7, 9], [7, 11], [8, 11]
        ];
        g.fillStyle = '#fef08a';
        qPixels.forEach(([x, y]) => g.fillRect(x + 1, y + 1, 1, 1));
        g.fillStyle = '#451a03';
        qPixels.forEach(([x, y]) => g.fillRect(x, y, 1, 1));
      });

      blockTextures.used = makeTex((g) => {
        g.fillStyle = '#475569';
        g.fillRect(0, 0, 16, 16);
        g.fillStyle = '#94a3b8';
        g.fillRect(1, 1, 14, 14);
        g.fillStyle = '#64748b';
        g.fillRect(2, 2, 12, 12);
        g.fillStyle = '#1e293b';
        [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
      });

      blockTextures.stone = makeTex((g) => {
        g.fillStyle = '#334155';
        g.fillRect(0, 0, 16, 16);
        g.fillStyle = '#cbd5e1';
        g.fillRect(1, 1, 14, 2);
        g.fillRect(1, 1, 2, 14);
        g.fillStyle = '#94a3b8';
        g.fillRect(3, 3, 11, 11);
        g.fillStyle = '#475569';
        g.fillRect(1, 14, 14, 1);
        g.fillRect(14, 1, 1, 14);
      });

      // 第2關地下洞穴：冰藍地磚與地下藍磚
      blockTextures.ugGround = makeTex((g) => {
        g.fillStyle = '#0c4a6e';
        g.fillRect(0, 0, 16, 16);
        g.fillStyle = '#38bdf8';
        g.fillRect(0, 0, 16, 3);
        g.fillStyle = '#7dd3fc';
        g.fillRect(0, 0, 16, 1);
        g.fillStyle = '#0369a1';
        g.fillRect(2, 5, 5, 4);
        g.fillRect(9, 6, 5, 4);
        g.fillRect(1, 11, 6, 4);
        g.fillRect(9, 11, 6, 4);
      });

      blockTextures.coralStone = makeTex((g) => {
        g.fillStyle = '#052e16';
        g.fillRect(0, 0, 16, 16);
        const bumps = [
          [1, 1, 6, 6], [8, 1, 7, 5],
          [1, 8, 5, 7], [7, 7, 8, 8]
        ];
        bumps.forEach(([x, y, w, h]) => {
          g.fillStyle = '#16a34a';
          g.fillRect(x, y, w, h);
          g.fillStyle = '#4ade80';
          g.fillRect(x, y, w - 1, 2);
          g.fillRect(x, y, 2, h - 1);
          g.fillStyle = '#bbf7d0';
          g.fillRect(x + 1, y + 1, 2, 1);
          g.fillStyle = '#15803d';
          g.fillRect(x + 1, y + h - 1, w - 1, 1);
          g.fillRect(x + w - 1, y + 1, 1, h - 1);
        });
      });

      blockTextures.ugBrick = makeTex((g) => {
        g.fillStyle = '#082f49';
        g.fillRect(0, 0, 16, 16);
        const bricks = [
          [1, 1, 6, 4], [8, 1, 7, 4],
          [0, 6, 3, 4], [4, 6, 7, 4], [12, 6, 4, 4],
          [1, 11, 6, 4], [8, 11, 7, 4]
        ];
        bricks.forEach(([x, y, w, h]) => {
          g.fillStyle = '#0284c7';
          g.fillRect(x, y, w, h);
          g.fillStyle = '#38bdf8';
          g.fillRect(x, y, w, 1);
          g.fillStyle = '#075985';
          g.fillRect(x, y + h - 1, w, 1);
        });
      });
    }

    function loadImagePaths(paths, timeoutMs = 15000) {
      return new Promise((resolve) => {
        let idx = 0;
        function tryNext() {
          if (idx >= paths.length) { resolve(null); return; }
          const img = new Image();
          let settled = false;
          const timer = setTimeout(() => {
            if (!settled) { settled = true; idx++; tryNext(); }
          }, timeoutMs);
          img.onload = () => {
            if (settled) return;
            settled = true; clearTimeout(timer); resolve(img);
          };
          img.onerror = () => {
            if (settled) return;
            settled = true; clearTimeout(timer); idx++; tryNext();
          };
          img.src = paths[idx];
        }
        tryNext();
      });
    }

    function analyzeSpriteSheet(img, cols = 4) {
      const cellW = Math.floor(img.width / cols);
      const cellH = img.height;
      const frames = [];
      let data = null;
      try {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        data = g.getImageData(0, 0, img.width, img.height).data;
      } catch (e) {
        data = null;
      }

      for (let i = 0; i < cols; i++) {
        const startX = i * cellW;
        if (!data) {
          frames.push({ sx: startX, sy: 0, sw: cellW, sh: cellH, coreH: cellH, coreBottom: cellH, cropped: false });
          continue;
        }
        let minX = cellW, maxX = -1, minY = cellH, maxY = -1;
        let coreMinY = cellH, coreMaxY = -1;
        for (let y = 0; y < cellH; y++) {
          const rowOff = y * img.width;
          for (let x = 0; x < cellW; x++) {
            const a = data[(rowOff + startX + x) * 4 + 3];
            if (a > 12) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              if (a > 180) {
                if (y < coreMinY) coreMinY = y;
                if (y > coreMaxY) coreMaxY = y;
              }
            }
          }
        }
        if (maxX < minX || maxY < minY) {
          frames.push({ sx: startX, sy: 0, sw: cellW, sh: cellH, coreH: cellH, coreBottom: cellH, cropped: false });
        } else {
          const sw = maxX - minX + 1;
          const sh = maxY - minY + 1;
          const hasCore = coreMaxY >= coreMinY;
          frames.push({
            sx: startX + minX, sy: minY, sw, sh,
            coreH: hasCore ? (coreMaxY - coreMinY + 1) : sh,
            coreBottom: hasCore ? (coreMaxY - minY + 1) : sh,
            cropped: true
          });
        }
      }
      let maxFrameH = 1;
      for (let i = 0; i < frames.length; i++) {
        if (frames[i].sh > maxFrameH) maxFrameH = frames[i].sh;
      }
      return { img, frames, maxFrameH };
    }

    // 針對等寬 1×4 精靈圖（如砲彈刺客 small9、黑鐵砲台 small10）保留原格比例並偵測第 0 格本體邊界，避免開火火光／煙霧造成跳動
    function analyzeEqualCellSheet(img, cols = 4, fallback = {}) {
      const cellW = Math.floor(img.width / cols);
      const cellH = img.height;
      const meta = {
        img,
        cols,
        cellW,
        cellH,
        baseBottomRatio: fallback.baseBottomRatio ?? 0.96,
        bodyHeightRatio: fallback.bodyHeightRatio ?? 0.86,
        bodyCenterXRatio: fallback.bodyCenterXRatio ?? 0.5
      };
      try {
        const c = document.createElement('canvas');
        c.width = cellW;
        c.height = cellH;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, cellW, cellH, 0, 0, cellW, cellH);
        const data = g.getImageData(0, 0, cellW, cellH).data;
        let minX = cellW, maxX = -1, minY = cellH, maxY = -1;
        for (let y = 0; y < cellH; y++) {
          for (let x = 0; x < cellW; x++) {
            if (data[(y * cellW + x) * 4 + 3] > 24) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        // 僅當存在透明去背邊界時才覆寫（若不小心存成不透明圖則沿用 fallback）
        if (maxY >= minY && maxX >= minX && (maxY - minY + 1) < cellH * 0.995) {
          meta.baseBottomRatio = (maxY + 1) / cellH;
          meta.bodyHeightRatio = (maxY - minY + 1) / cellH;
          meta.bodyCenterXRatio = ((minX + maxX) * 0.5) / cellW;
        }
      } catch (e) {
        // file:// 或跨網域無法讀取像素時，自動採用 fallback 比例
      }
      return meta;
    }

    // 針對非等寬排列的 1×4 去背精靈圖（如樹木、山坡）自動偵測獨立物件邊界，避免切到隔壁圖案
    function analyzeAutoSplitSheet(img, fallbackNormBoxes) {
      const w = img.width;
      const h = img.height;
      let frames = [];
      try {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const data = g.getImageData(0, 0, w, h).data;
        const colHas = new Uint8Array(w);
        for (let x = 0; x < w; x++) {
          for (let y = 0; y < h; y++) {
            if (data[(y * w + x) * 4 + 3] > 15) { colHas[x] = 1; break; }
          }
        }
        const segs = [];
        let inSeg = false, sX = 0;
        for (let x = 0; x < w; x++) {
          if (colHas[x] && !inSeg) { inSeg = true; sX = x; }
          else if (!colHas[x] && inSeg) { inSeg = false; if (x - sX >= 4) segs.push([sX, x - 1]); }
        }
        if (inSeg && w - sX >= 4) segs.push([sX, w - 1]);

        if (segs.length === fallbackNormBoxes.length) {
          for (const [x0, x1] of segs) {
            let minY = h, maxY = -1;
            for (let y = 0; y < h; y++) {
              const rowOff = y * w;
              for (let x = x0; x <= x1; x++) {
                if (data[(rowOff + x) * 4 + 3] > 15) {
                  if (y < minY) minY = y;
                  if (y > maxY) maxY = y;
                  break;
                }
              }
            }
            if (maxY >= minY) {
              const sw = x1 - x0 + 1;
              const sh = maxY - minY + 1;
              frames.push({ sx: x0, sy: minY, sw, sh, coreH: sh, coreBottom: sh, cropped: true });
            }
          }
        }
      } catch (e) {
        frames = [];
      }

      if (frames.length !== fallbackNormBoxes.length) {
        frames = fallbackNormBoxes.map(([nx0, ny0, nx1, ny1]) => {
          const sx = Math.floor(nx0 * w);
          const sy = Math.floor(ny0 * h);
          const sw = Math.max(1, Math.ceil(nx1 * w) - sx);
          const sh = Math.max(1, Math.ceil(ny1 * h) - sy);
          return { sx, sy, sw, sh, coreH: sh, coreBottom: sh, cropped: true };
        });
      }
      const maxFrameH = Math.max(1, ...frames.map((f) => f.sh));
      return { img, frames, maxFrameH };
    }

    const TREE_NORM_BOXES = [
      [0.00270, 0.00889, 0.26991, 0.87556],
      [0.27530, 0.00889, 0.48178, 0.99111],
      [0.48718, 0.00889, 0.72065, 0.91111],
      [0.72605, 0.00889, 0.99730, 0.83111]
    ];

    const HILL_NORM_BOXES = [
      [0.02759, 0.16602, 0.16553, 0.89648],
      [0.19873, 0.49805, 0.48560, 0.89648],
      [0.52637, 0.29590, 0.72339, 0.89648],
      [0.77637, 0.11035, 0.97241, 0.89648]
    ];

    // 純水管 1×4 精靈圖（極矮／矮／中／高）預設裁切比例（供本機 file:// 模式使用）
    const PIPE_NORM_BOXES = [
      [0.064, 0.595, 0.186, 0.965],
      [0.314, 0.405, 0.436, 0.965],
      [0.564, 0.220, 0.686, 0.965],
      [0.814, 0.035, 0.936, 0.965]
    ];

    function pickPipeFrameIndex(pipeH, totalFrames) {
      if (totalFrames <= 1) return 0;
      if (pipeH <= 88) return 0;
      if (pipeH <= 104) return Math.min(1, totalFrames - 1);
      if (pipeH <= 120) return Math.min(2, totalFrames - 1);
      return Math.min(3, totalFrames - 1);
    }

    /* ================================================================
       SECTION 4: 音樂與合成音效系統
       ================================================================ */
    let audioCtx = null;
    let menuAudio = null, menuLoaded = false;
    let selectAudio = null, selectLoaded = false;
    let bgmAudio = null, bgmLoaded = false;
    const stageBgmAudios = { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null, 8: null, 9: null, 10: null, 11: null, 12: null, 13: null, 14: null, 15: null, 16: null, 17: null, 18: null, 19: null, 20: null, 21: null, 22: null, 23: null, 24: null, 25: null, 26: null, 27: null, 28: null };
    function resolveStageFromPreset(preset) {
      if (!preset) return 1;
      if (preset.startsWith('w7_4') || preset.startsWith('s28')) return 28;
      if (preset.startsWith('w8_1') || preset.startsWith('s29')) return 29;
      if (preset.startsWith('w8_2') || preset.startsWith('s30')) return 30;
      if (preset.startsWith('w8_3') || preset.startsWith('s31')) return 31;
      if (preset.startsWith('w8_4') || preset.startsWith('s32')) return 32;
      if (preset.startsWith('w9_1') || preset.startsWith('s33')) return 33;
      if (preset.startsWith('w9_2') || preset.startsWith('s34')) return 34;
      if (preset.startsWith('w9_3') || preset.startsWith('s35')) return 35;
      if (preset.startsWith('w9_4') || preset.startsWith('s36')) return 36;
      if (preset.startsWith('w10_1') || preset.startsWith('s37')) return 37;
      if (preset.startsWith('w10_2') || preset.startsWith('s38')) return 38;
      if (preset.startsWith('w10_3') || preset.startsWith('s39')) return 39;
      if (preset.startsWith('w13_4') || preset.startsWith('s52')) return 52;
      if (preset.startsWith('w14_1') || preset.startsWith('s53')) return 53;
      if (preset.startsWith('w13_3') || preset.startsWith('s51')) return 51;
      if (preset.startsWith('w13_2') || preset.startsWith('s50')) return 50;
      if (preset.startsWith('w13_1') || preset.startsWith('s49')) return 49;
      if (preset.startsWith('w12_4') || preset.startsWith('s48')) return 48;
      if (preset.startsWith('w12_3') || preset.startsWith('s47')) return 47;
      if (preset.startsWith('w12_2') || preset.startsWith('s46')) return 46;
      if (preset.startsWith('w12_1') || preset.startsWith('s45')) return 45;
      if (preset.startsWith('w11_4') || preset.startsWith('s44')) return 44;
      if (preset.startsWith('w11_3') || preset.startsWith('s43')) return 43;
      if (preset.startsWith('w11_2') || preset.startsWith('s42')) return 42;
      if (preset.startsWith('w11_1') || preset.startsWith('s41')) return 41;
      if (preset.startsWith('w10_4') || preset.startsWith('s40')) return 40;
      if (preset.startsWith('w7_3') || preset.startsWith('s27')) return 27;
      if (preset.startsWith('w7_2') || preset.startsWith('s26')) return 26;
      if (preset.startsWith('w7_1') || preset.startsWith('s25')) return 25;
      if (preset.startsWith('w6_4') || preset.startsWith('s24')) return 24;
      if (preset.startsWith('w6_3') || preset.startsWith('s23')) return 23;
      if (preset.startsWith('w6_2') || preset.startsWith('s22')) return 22;
      if (preset.startsWith('w6_1') || preset.startsWith('s21')) return 21;
      if (preset.startsWith('w5_4') || preset.startsWith('s20')) return 20;
      if (preset.startsWith('w5_3') || preset.startsWith('s19')) return 19;
      if (preset.startsWith('w5_2') || preset.startsWith('s18')) return 18;
      if (preset.startsWith('w5_1') || preset.startsWith('s17')) return 17;
      if (preset.startsWith('w4_4') || preset.startsWith('s16')) return 16;
      if (preset.startsWith('w4_3') || preset.startsWith('s15')) return 15;
      if (preset.startsWith('w4_2') || preset.startsWith('s14')) return 14;
      if (preset.startsWith('w4_1') || preset.startsWith('s13')) return 13;
      if (preset.startsWith('w3_4') || preset.startsWith('s12')) return 12;
      if (preset.startsWith('w3_3') || preset.startsWith('s11')) return 11;
      if (preset.startsWith('w3_2') || preset.startsWith('s10')) return 10;
      if (preset.startsWith('w3_1') || preset.startsWith('s9')) return 9;
      if (preset.startsWith('w2_4') || preset.startsWith('s8')) return 8;
      if (preset.startsWith('w2_3') || preset.startsWith('s7')) return 7;
      if (preset.startsWith('w2_2') || preset.startsWith('s6')) return 6;
      if (preset.startsWith('w2_1') || preset.startsWith('s5')) return 5;
      if (preset.startsWith('s4')) return 4;
      if (preset.startsWith('s3')) return 3;
      if (preset.startsWith('s2')) return 2;
      return 1;
    }
    let activeStageBgm = null;
    let gameoverAudio = null, gameoverLoaded = false;
    let successAudio = null, successLoaded = false;
    let jumpAudio = null, jumpLoaded = false;
    let findAudio = null, findLoaded = false;
    let stepAudio = null, stepLoaded = false;
    let flagAudio = null, flagLoaded = false;
    let coinAudio = null, coinLoaded = false;
    let growthAudio = null, growthLoaded = false;
    let starAudio = null, starLoaded = false;
    let starMusicPlaying = false;
    const heroUltAudios = {};
    let currentUltAudio = null;
    let isMuted = false;

    function stopHeroUltAudio() {
      if (currentUltAudio) {
        try {
          currentUltAudio.pause();
          currentUltAudio.currentTime = 0;
        } catch (e) {}
        currentUltAudio = null;
      }
    }

    function playHeroUltAudio(heroKey) {
      stopHeroUltAudio();
      if (isMuted || !heroKey) return;
      const cached = heroUltAudios[heroKey];
      if (cached) {
        try {
          cached.currentTime = 0;
          cached.volume = 0.9;
          currentUltAudio = cached;
          cached.play().catch(() => {});
          return;
        } catch (e) {}
      }
      try {
        const a = new Audio(`./mp3/ult_${heroKey}.mp3`);
        a.volume = 0.9;
        currentUltAudio = a;
        a.play().catch(() => {});
      } catch (e) {}
    }

    const BOSS_AUDIO_CONFIG = {
      bigmonster1: {
        label: '大魔王1（思進老師）',
        in:    ['mp3/big1_in.mp3', '/mp3/big1_in.mp3'],
        super: ['mp3/big1_super.mp3', 'mp3/big1_super.mp4', '/mp3/big1_super.mp3', '/mp3/big1_super.mp4']
      },
      bigmonster2: {
        label: '大魔王2（俊志主任）',
        in:    ['mp3/big2_in.mp3', '/mp3/big2_in.mp3'],
        super: ['mp3/big2_super.mp3', 'mp3/big2_super.mp4', '/mp3/big2_super.mp3', '/mp3/big2_super.mp4']
      }
    };
    const bossAudios = {
      bigmonster1: { in: null, super: null },
      bigmonster2: { in: null, super: null }
    };
    let currentBossAudio = null;

    function stopBossAudio() {
      if (currentBossAudio) {
        try {
          currentBossAudio.pause();
          currentBossAudio.currentTime = 0;
        } catch (e) {}
        currentBossAudio = null;
      }
    }

    function stopAllVoiceAudios() {
      stopHeroUltAudio();
      stopBossAudio();
    }

    function playBossAudio(kind = 'in', boss = bossRef) {
      stopBossAudio();
      if (isMuted) return;
      ensureAudioCtx();
      const bKey = (boss && boss.def && boss.def.sheetKey === 'bigmonster2') ? 'bigmonster2' : 'bigmonster1';
      const cfg = BOSS_AUDIO_CONFIG[bKey] || BOSS_AUDIO_CONFIG.bigmonster1;
      const paths = (cfg && cfg[kind]) ? cfg[kind] : [];
      const cached = bossAudios[bKey] && bossAudios[bKey][kind];

      const onAudioEnded = () => {
        if (currentBossAudio && (currentBossAudio.ended || currentBossAudio.paused)) {
          currentBossAudio = null;
          updateBgmVolume();
        }
      };

      const tryPlayPaths = (idx = 0) => {
        if (idx >= paths.length) {
          currentBossAudio = null;
          playSfx('bossWarn');
          updateBgmVolume();
          return;
        }
        try {
          const a = new Audio(paths[idx]);
          a.volume = 0.9;
          a.setAttribute('playsinline', '');
          currentBossAudio = a;
          let failed = false;
          const fallbackNext = () => {
            if (failed) return;
            failed = true;
            if (currentBossAudio === a) currentBossAudio = null;
            tryPlayPaths(idx + 1);
          };
          a.addEventListener('error', fallbackNext, { once: true });
          a.addEventListener('ended', onAudioEnded, { once: true });
          const p = a.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              bossAudios[bKey][kind] = a;
              updateBgmVolume();
            }).catch(fallbackNext);
          } else {
            updateBgmVolume();
          }
        } catch (e) {
          tryPlayPaths(idx + 1);
        }
      };

      if (cached && !cached._broken) {
        try {
          cached.currentTime = 0;
          cached.volume = 0.9;
          currentBossAudio = cached;
          cached.onended = onAudioEnded;
          const p = cached.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              cached._broken = true;
              bossAudios[bKey][kind] = null;
              tryPlayPaths(0);
            });
          }
          updateBgmVolume();
          return;
        } catch (e) {
          bossAudios[bKey][kind] = null;
        }
      }
      tryPlayPaths(0);
    }
    let synthBgmTimer = null;
    let synthStep = 0;

    let hasUserAudioGesture = false;

    function ensureAudioCtx(fromGesture = false) {
      if (fromGesture) hasUserAudioGesture = true;
      if (!hasUserAudioGesture) return;
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      } catch (e) {}
    }

    const IS_MOBILE_BROWSER = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    function preloadAudioFile(paths, loop = false, timeoutMs = 3000) {
      return new Promise((resolve) => {
        if (!paths || !paths.length) { resolve(null); return; }
        // iOS / 手機瀏覽器在玩家點擊前會封鎖預載，canplaythrough 不會觸發；直接建立 Audio 實例待互動解鎖播放，並大幅加快手機載入速度
        if (IS_MOBILE_BROWSER) {
          const audio = new Audio();
          audio.preload = 'metadata';
          audio.loop = loop;
          audio.setAttribute('playsinline', '');
          audio.src = paths[0];
          resolve(audio);
          return;
        }
        let idx = 0;
        function tryNext() {
          if (idx >= paths.length) { resolve(null); return; }
          const audio = new Audio();
          audio.preload = 'auto';
          audio.loop = loop;
          let settled = false;
          const timer = setTimeout(() => {
            // 逾時但未發生載入錯誤時，仍保留該 Audio 實例，避免慢網速或省流量模式被誤判為無音效
            if (!settled) { settled = true; resolve(audio); }
          }, timeoutMs);
          const onReady = () => { if (!settled) { settled = true; clearTimeout(timer); resolve(audio); } };
          const onFail = () => { if (!settled) { settled = true; clearTimeout(timer); idx++; tryNext(); } };
          audio.addEventListener('canplaythrough', onReady, { once: true });
          audio.addEventListener('loadeddata', onReady, { once: true });
          audio.addEventListener('error', onFail, { once: true });
          audio.src = paths[idx];
          try { audio.load(); } catch (e) {}
        }
        tryNext();
      });
    }

    function startSynthBgm() {
      if (isMuted || synthBgmTimer || getStageBgmAudio(currentStage)) return;
      ensureAudioCtx();
      if (!audioCtx) return;
      const melody = [523, 659, 784, 659, 587, 740, 880, 740, 523, 659, 784, 1046, 880, 784, 659, 587];
      synthBgmTimer = setInterval(() => {
        if (isMuted || !audioCtx || audioCtx.state !== 'running') return;
        if (gameState !== 'playing' && gameState !== 'menu') return;
        try {
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(melody[synthStep % melody.length], now);
          const vol = (gameState === 'cutin' || gameState === 'quiz') ? 0.015 : 0.04;
          gain.gain.setValueAtTime(vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(now); osc.stop(now + 0.17);
          synthStep++;
        } catch (e) {}
      }, 220);
    }

    function stopSynthBgm() {
      if (synthBgmTimer) { clearInterval(synthBgmTimer); synthBgmTimer = null; }
    }

    function playMenuMusic() {
      stopAllVoiceAudios();
      pauseBgm();
      stopGameOverMusic();
      stopSuccessMusic();
      if (isMuted) return;
      ensureAudioCtx();
      if (menuAudio && menuLoaded) {
        try {
          menuAudio.volume = (typeof coopVoice !== 'undefined' && coopVoice.joined) ? 0.16 : 0.5;
          if (menuAudio.paused) {
            menuAudio.play().catch(() => {});
          }
        } catch (e) {}
      }
    }

    function stopMenuMusic() {
      if (menuAudio) {
        try { menuAudio.pause(); menuAudio.currentTime = 0; } catch (e) {}
      }
    }

    function playSelectSfx() {
      if (isMuted) return;
      ensureAudioCtx();
      if (selectAudio && selectLoaded) {
        try {
          const clone = selectAudio.cloneNode();
          clone.volume = 0.85;
          clone.play().catch(() => {
            try { selectAudio.currentTime = 0; selectAudio.volume = 0.85; selectAudio.play().catch(() => {}); } catch (err) {}
          });
          return;
        } catch (e) {}
      }
      playSfx('coin');
    }

    const STAGE_BGM_PATHS = {
      1: 'mp3/1-1.mp3', 2: 'mp3/1-2.mp3', 3: 'mp3/1-3.mp3', 4: 'mp3/1-4.mp3',
      5: 'mp3/2-1.mp3', 6: 'mp3/2-2.mp3', 7: 'mp3/2-3.mp3', 8: 'mp3/2-4.mp3',
      9: 'mp3/3-1.mp3', 10: 'mp3/3-2.mp3', 11: 'mp3/3-3.mp3', 12: 'mp3/3-4.mp3',
      13: 'mp3/4-1.mp3', 14: 'mp3/4-2.mp3', 15: 'mp3/4-3.mp3', 16: 'mp3/4-4.mp3',
      17: 'mp3/5-1.mp3', 18: 'mp3/5-2.mp3', 19: 'mp3/5-3.mp3', 20: 'mp3/5-4.mp3',
      21: 'mp3/6-1.mp3', 22: 'mp3/6-2.mp3', 23: 'mp3/6-3.mp3', 24: 'mp3/6-4.mp3',
      25: 'mp3/7-1.mp3', 26: 'mp3/7-2.mp3', 27: 'mp3/7-3.mp3', 28: 'mp3/7-4.mp3',
      37: 'mp3/stage10_1.mp3', 38: 'mp3/stage10_2.mp3', 39: 'mp3/stage10_3.mp3', 40: 'mp3/stage10_4.mp3',
      41: 'mp3/stage10_1.mp3', // ❄️ 11-1 先沿用 stage10_1.mp3；做好 mp3/stage11_1.mp3 後改此檔名即可切換
      42: 'mp3/stage10_2.mp3', // 🔥 11-2 先沿用 stage10_2.mp3；做好 mp3/stage11_2.mp3 後改此檔名即可切換
      43: 'mp3/stage10_3.mp3', // 🚃 11-3 先沿用 stage10_3.mp3；做好 mp3/stage11_3.mp3 後改此檔名即可切換
      44: 'mp3/stage10_4.mp3',
      45: 'mp3/stage12-1.mp3',
      46: 'mp3/stage12-2.mp3',
      47: 'mp3/stage12-3.mp3', // 📖 12-3 遺跡核心決戰專屬音樂
      48: 'mp3/stage12-4.mp3', // 🌋 12-4 遺跡崩塌逃亡戰專屬音樂
      49: 'mp3/stage13-1.mp3', // 🌌 13-1 隕石帶突圍戰專屬音樂
      50: 'mp3/stage13-2.mp3', // ⚡ 13-2 無重力太空廊道專屬音樂
      51: 'mp3/stage13-3.mp3', // 📐 13-3 幾何能源核心室專屬音樂
      52: 'mp3/stage13-4.mp3', // 🚀 13-4 零作業要塞・終極艦橋專屬音樂（缺檔自動回退 Web Audio）
      53: 'mp3/stage13-1.mp3', // 🐉 14-1 沿用 13-1 專屬音樂
      54: 'mp3/stage13-2.mp3', // ⚙️ 14-2 沿用 13-2 專屬音樂
      55: 'mp3/stage13-3.mp3', // 🔮 14-3 沿用 13-3 專屬音樂
      56: 'mp3/stage13-4.mp3'  // 👑 14-4 沿用 13-4 專屬音樂
    };
    const stageBgmFailed = {};

    function getStageBgmAudio(stageNum = currentStage) {
      if (stageBgmAudios[stageNum]) return stageBgmAudios[stageNum];
      const path = STAGE_BGM_PATHS[stageNum];
      if (path && !stageBgmFailed[stageNum]) {
        const a = new Audio(path);
        a.preload = 'auto';
        a.loop = true;
        a.setAttribute('playsinline', '');
        a.addEventListener('error', () => {
          stageBgmFailed[stageNum] = true;
          stageBgmAudios[stageNum] = null;
          if (activeStageBgm === a) {
            activeStageBgm = null;
            if (!isMuted && gameState === 'playing') playBgm(false);
          }
        }, { once: true });
        stageBgmAudios[stageNum] = a;
        return a;
      }
      return bgmLoaded ? bgmAudio : null;
    }

    function stopAllStageBgms(resetTime = false) {
      Object.values(stageBgmAudios).forEach((a) => {
        if (!a) return;
        try {
          a.pause();
          if (resetTime) a.currentTime = 0;
        } catch (e) {}
      });
      if (bgmAudio) {
        try {
          bgmAudio.pause();
          if (resetTime) bgmAudio.currentTime = 0;
        } catch (e) {}
      }
    }

    function hasAnyStarPlayer() {
      return Array.isArray(players) && players.some((p) => p && !p.koPlaying && p.starTimer > 0);
    }

    function playStarMusic() {
      if (isMuted) return;
      ensureAudioCtx();
      if (starAudio && starLoaded) {
        stopAllStageBgms(false);
        stopSynthBgm();
        try {
          if (!starMusicPlaying || starAudio.paused) {
            starAudio.currentTime = 0;
          }
          starAudio.volume = 0.62;
          starMusicPlaying = true;
          starAudio.play().catch(() => {});
        } catch (e) {}
      }
    }

    function stopStarMusic(resetTime = true) {
      starMusicPlaying = false;
      if (starAudio) {
        try {
          starAudio.pause();
          if (resetTime) starAudio.currentTime = 0;
        } catch (e) {}
      }
    }

    function updateBgmVolume() {
      const bossVoiceActive = !!(currentBossAudio && !currentBossAudio.paused && !currentBossAudio.ended);
      const voiceActive = !!(typeof coopVoice !== 'undefined' && coopVoice.joined);
      const isDucking = (gameState === 'cutin' || gameState === 'quiz' || gameState === 'bossIntro' || gameState === 'bossCutin' || bossVoiceActive);
      if (menuAudio && !menuAudio.paused) {
        menuAudio.volume = isMuted ? 0 : (voiceActive ? 0.16 : 0.5);
      }
      if (starAudio && starMusicPlaying) {
        starAudio.volume = isMuted ? 0 : (voiceActive ? (isDucking ? 0.12 : 0.24) : (isDucking ? 0.2 : 0.62));
      }
      const target = activeStageBgm || getStageBgmAudio(currentStage);
      if (!target) return;
      if (isMuted) { target.volume = 0; return; }
      target.volume = voiceActive ? (isDucking ? 0.1 : 0.18) : (isDucking ? 0.16 : 0.45);
    }

    function playBgm(restart = false) {
      if (isMuted) return;
      if (gameState === 'menu') {
        playMenuMusic();
        return;
      }
      stopMenuMusic();
      if (gameState === 'flag' || gameState === 'castleEnd' || gameState === 'win' || gameState === 'gameover') return;
      if (player && player.koPlaying) return;
      ensureAudioCtx();

      // 🥊 Stage 106 雙人 PK 擂台：強制鎖定播放 mp3/pk/bgm_1~3.mp3，絕不讓一般關卡 bg.mp3 蓋掉！
      if (typeof isPkArenaStage === 'function' && isPkArenaStage()) {
        stopAllStageBgms(false);
        stopStarMusic(false);
        stopSynthBgm();
        if (typeof ensurePkBgmPlaying === 'function') ensurePkBgmPlaying(restart);
        return;
      }

      if (hasAnyStarPlayer() && starAudio && starLoaded) {
        playStarMusic();
        return;
      }
      const target = getStageBgmAudio(currentStage);
      if (target) {
        stopSynthBgm();
        // 若切換了關卡音樂，先停掉其他關卡的音軌
        if (activeStageBgm && activeStageBgm !== target) {
          try { activeStageBgm.pause(); activeStageBgm.currentTime = 0; } catch (e) {}
        }
        activeStageBgm = target;
        if (restart) {
          try { target.currentTime = 0; } catch (e) {}
        }
        updateBgmVolume();
        target.play().catch(() => {});
      } else {
        startSynthBgm();
      }
    }

    function pauseBgm(resetTime = false) {
      stopAllStageBgms(resetTime);
      stopStarMusic(resetTime);
      stopSynthBgm();
      if (typeof stopPkBgm === 'function') stopPkBgm();
      if (typeof window.stopW94HelpBgm === 'function') window.stopW94HelpBgm();
      if (resetTime) stopAllVoiceAudios();
    }

    function stopGameOverMusic() {
      if (gameoverAudio) { try { gameoverAudio.pause(); gameoverAudio.currentTime = 0; } catch (e) {} }
    }

    function stopSuccessMusic() {
      if (successAudio) { try { successAudio.pause(); successAudio.currentTime = 0; } catch (e) {} }
    }

    function playGameOverMusic() {
      stopAllVoiceAudios();
      pauseBgm();
      stopSuccessMusic();
      if (isMuted) return;
      ensureAudioCtx();
      if (gameoverAudio && gameoverLoaded) {
        try {
          gameoverAudio.currentTime = 0;
          gameoverAudio.volume = 0.65;
          gameoverAudio.play().catch(() => {});
          return;
        } catch (e) {}
      }
      if (!audioCtx) return;
      try {
        const notes = [440, 415, 392, 349, 330, 261];
        const now = audioCtx.currentTime;
        notes.forEach((f, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sawtooth';
          const t0 = now + idx * 0.14;
          osc.frequency.setValueAtTime(f, t0);
          gain.gain.setValueAtTime(0.09, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(t0); osc.stop(t0 + 0.22);
        });
      } catch (e) {}
    }

    function playSuccessMusic() {
      stopAllVoiceAudios();
      pauseBgm();
      stopGameOverMusic();
      if (isMuted) return;
      ensureAudioCtx();
      if (successAudio && successLoaded) {
        try {
          successAudio.currentTime = 0;
          successAudio.volume = 0.68;
          successAudio.play().catch(() => {});
          return;
        } catch (e) {}
      }
      playSfx('win');
    }

    function unlockAudio() {
      ensureAudioCtx(true);
      if (typeof resumeCoopVoiceAudios === 'function') resumeCoopVoiceAudios();
      if (isMuted) return;
      if (gameState === 'menu') {
        playMenuMusic();
      } else if (gameState === 'playing' && !(player && player.koPlaying)) {
        const target = activeStageBgm || getStageBgmAudio(currentStage);
        if (!target || target.paused) {
          playBgm();
        }
      }
    }

    function playAudioClip(audioObj, vol = 0.72) {
      try {
        if (!audioObj._pool) audioObj._pool = [audioObj];
        let ch = audioObj._pool.find((a) => a.paused || a.ended);
        if (!ch && audioObj._pool.length < 4) {
          ch = audioObj.cloneNode();
          audioObj._pool.push(ch);
        }
        if (!ch) ch = audioObj._pool[0];
        ch.currentTime = 0;
        ch.volume = vol;
        ch.play().catch(() => {});
        return true;
      } catch (e) {
        return false;
      }
    }

    function playSfx(type) {
      if (isMuted) return;
      // 🌌 第 13 章太空戰機（13-1 / 13-2）自由飛行模式：停用地面跳躍音效，避免往上飛時誤播 jump.mp3
      if (type === 'jump' && typeof currentStage !== 'undefined' && (currentStage === 49 || currentStage === 50 || currentStage === 51 || currentStage === 52 || currentStage === 53)) return;
      if (type === 'jump' && jumpAudio && jumpLoaded && playAudioClip(jumpAudio, 0.68)) return;
      if (type === 'find' && findAudio && findLoaded && playAudioClip(findAudio, 0.75)) return;
      if (type === 'stomp' && stepAudio && stepLoaded && playAudioClip(stepAudio, 0.78)) return;
      if (type === 'flag' && flagAudio && flagLoaded && playAudioClip(flagAudio, 0.8)) return;
      if (type === 'coin' && coinAudio && coinLoaded && playAudioClip(coinAudio, 0.7)) return;
      if (type === 'growth' && growthAudio && growthLoaded && playAudioClip(growthAudio, 0.78)) return;
      ensureAudioCtx();
      if (!audioCtx) return;
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === 'jump') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(280, now);
          osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.start(now); osc.stop(now + 0.17);
        } else if (type === 'coin') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(988, now);
          osc.frequency.setValueAtTime(1319, now + 0.06);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now); osc.stop(now + 0.23);
        } else if (type === 'stomp') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(95, now + 0.13);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.start(now); osc.stop(now + 0.16);
        } else if (type === 'brick') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(65, now + 0.16);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now); osc.stop(now + 0.19);
        } else if (type === 'fireball') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(760, now);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.12);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now); osc.stop(now + 0.15);
        } else if (type === 'shell') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(720, now + 0.09);
          gain.gain.setValueAtTime(0.13, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.start(now); osc.stop(now + 0.12);
        } else if (type === 'powerup') {
          osc.type = 'triangle';
          [523, 659, 784, 1046].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.065));
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
          osc.start(now); osc.stop(now + 0.36);
        } else if (type === 'shrink') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now); osc.stop(now + 0.32);
        } else if (type === 'wrong') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.setValueAtTime(175, now + 0.12);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now); osc.stop(now + 0.32);
        } else if (type === 'ult') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(980, now + 0.42);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
          osc.start(now); osc.stop(now + 0.52);
        } else if (type === 'bossWarn') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.linearRampToValueAtTime(420, now + 0.22);
          osc.frequency.linearRampToValueAtTime(140, now + 0.44);
          osc.frequency.linearRampToValueAtTime(460, now + 0.68);
          gain.gain.setValueAtTime(0.17, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
          osc.start(now); osc.stop(now + 0.74);
        } else if (type === 'win') {
          osc.type = 'triangle';
          [523, 659, 784, 1046].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.09));
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          osc.start(now); osc.stop(now + 0.56);
        } else if (type === 'flag') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(330, now + 0.65);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
          osc.start(now); osc.stop(now + 0.72);
        } else if (type === 'firework') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(620, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
          gain.gain.setValueAtTime(0.13, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.start(now); osc.stop(now + 0.25);
        } else if (type === 'spring') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (type === 'checkpoint') {
          osc.type = 'triangle';
          [587, 784, 988, 1175].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.07));
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.start(now); osc.stop(now + 0.4);
        } else if (type === 'pipe') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(480, now);
          osc.frequency.linearRampToValueAtTime(220, now + 0.16);
          osc.frequency.linearRampToValueAtTime(140, now + 0.3);
          gain.gain.setValueAtTime(0.13, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.start(now); osc.stop(now + 0.34);
        } else if (type === 'swim') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(260, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.1);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now); osc.stop(now + 0.13);
        } else if (type === 'bamboo') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(195, now);
          osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
          osc.frequency.exponentialRampToValueAtTime(185, now + 0.11);
          gain.gain.setValueAtTime(0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now); osc.stop(now + 0.125);
        }
      } catch (e) {}
    }

    // 小晴魔法硬幣專屬金屬「叮！」漸升音階（Do → Mi → Sol → 高音 Do）
    function playCoinPingSfx(step = 0) {
      if (isMuted) return;
      ensureAudioCtx();
      if (!audioCtx) return;
      try {
        const notes = [1046.5, 1318.5, 1568.0, 2093.0];
        const freq = notes[Math.min(notes.length - 1, Math.max(0, step))];
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.035);
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      } catch (e) {}
    }

    /* ================================================================
       SECTION 5: 完整資源預載系統（追蹤 0% → 100% 進度條）
       ================================================================ */
    async function preloadAllAssets() {
      const tasks = [];
      let completed = 0;
      const titleEl = document.getElementById('loadingTitle');
      const fillEl = document.getElementById('loadingFill');
      const detailEl = document.getElementById('loadingDetail');

      function updateProgress(label) {
        completed++;
        const pct = Math.min(100, Math.round((completed / Math.max(1, tasks.length)) * 100));
        if (titleEl) titleEl.textContent = `向日葵班集結中 ${pct}%`;
        if (fillEl) fillEl.style.width = pct + '%';
        if (detailEl && label) detailEl.textContent = label;
      }

      // 限制同時載入數量（避免在雲端硬碟 G: 或本機一次開啟百張大圖導致逾時漏圖）
      async function runWithConcurrency(taskFns, limit = 6) {
        let nextIdx = 0;
        const workers = Array.from({ length: Math.min(limit, taskFns.length) }, async () => {
          while (nextIdx < taskFns.length) {
            const idx = nextIdx++;
            try {
              await taskFns[idx]();
            } catch (e) {}
          }
        });
        await Promise.all(workers);
      }

      // 1. 共同素材與雲朵（依專案路徑優先讀取 img/sheets/）
      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/coin.png']);
        if (img) {
          const cols = (img.width / Math.max(1, img.height)) >= 2.2 ? 4 : 1;
          spriteCache.coin = analyzeSpriteSheet(img, cols);
        }
        updateProgress('載入向日葵金幣...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/small3.png']);
        if (img) spriteCache.shell = analyzeSpriteSheet(img, 1);
        updateProgress('載入烏龜殼...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/hero9_full.png', '/img/hero9_full.png']);
        if (img) spriteCache.hero9Full = analyzeSpriteSheet(img, 1);
        updateProgress('載入 3-4 蘑菇女孩...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/hero10_full.png', '/img/hero10_full.png']);
        if (img) spriteCache.hero10Full = analyzeSpriteSheet(img, 1);
        updateProgress('載入 4-4 蘑菇女孩－芳...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/hero11_full.png', '/img/hero11_full.png']);
        if (img) spriteCache.hero11Full = analyzeSpriteSheet(img, 1);
        updateProgress('載入 5-4 城堡公主－卉...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/hero12_full.png', '/img/hero12_full.png']);
        if (img) spriteCache.hero12Full = analyzeSpriteSheet(img, 1);
        updateProgress('載入 6-4 排球王牌－翊...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/hero13_full.png', '/img/hero13_full.png']);
        if (img) spriteCache.hero13Full = analyzeSpriteSheet(img, 1);
        updateProgress('載入 7-4 田徑飛毛腿－宸...');
      });
      tasks.push(async () => {
        const img14 = await loadImagePaths(['img/hero14_full.png', '/img/hero14_full.png']);
        if (img14) spriteCache.hero14Full = analyzeSpriteSheet(img14, 1);
        updateProgress('載入 8-4 魔法少女－萁...');
      });

      // 統一預載 13 位主角專屬武器 1×4 去背精靈圖（含舊檔名自動相容與保底）
      HEROES.forEach((h) => {
        const wCfg = HERO_WEAPONS[h.key];
        if (!wCfg) return;
        tasks.push(async () => {
          const paths = [`img/sheets/${wCfg.file}`, `/img/sheets/${wCfg.file}`];
          if (wCfg.fallback) paths.push(`img/sheets/${wCfg.fallback}`, `/img/sheets/${wCfg.fallback}`);
          const img = await loadImagePaths(paths);
          if (img) {
            const ratio = img.width / Math.max(1, img.height);
            const cols = ratio >= 2.2 ? 4 : (ratio >= 1.5 ? 2 : 1);
            const parsed = analyzeSpriteSheet(img, cols);
            spriteCache.weapons[h.key] = parsed;
            if (h.key === 'hero2') spriteCache.hero2Coin = parsed;
            if (h.key === 'hero12') spriteCache.hero12Ball = parsed;
            if (h.key === 'hero13') spriteCache.hero13Weapon = parsed;
            if (h.key === 'hero14') spriteCache.hero14Weapon = parsed;
          }
          updateProgress(`載入 ${h.name} 專屬武器：${wCfg.name}...`);
        });
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/wing.png', '/img/sheets/wing.png']);
        if (img) {
          const cols = (img.width / Math.max(1, img.height)) >= 2.2 ? 4 : 1;
          spriteCache.wing = analyzeSpriteSheet(img, cols);
        }
        updateProgress('載入魔法翅膀 1×4 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/bamboo.png', '/img/sheets/bamboo.png']);
        if (img) {
          const cols = (img.width / Math.max(1, img.height)) >= 2.2 ? 4 : 1;
          spriteCache.bamboo = analyzeSpriteSheet(img, cols);
        }
        updateProgress('載入竹蜻蜓 1×4 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/tools_sunflower.png', '/img/sheets/tools_sunflower.png']);
        if (img) {
          spriteCache.sunflower = analyzeSpriteSheet(img, 2);
        }
        updateProgress('載入向日葵道具 1×2 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/tools_fireflower.png', '/img/sheets/tools_fireflower.png']);
        if (img) {
          spriteCache.fireflower = analyzeSpriteSheet(img, 2);
        }
        updateProgress('載入火焰花道具 1×2 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths([
          'img/sheets/star.png', 'img/sheets/tools_star.png'
        ]);
        if (img) {
          const cols = (img.width / Math.max(1, img.height)) >= 1.5 ? 2 : 1;
          spriteCache.star = analyzeSpriteSheet(img, cols);
        }
        updateProgress('載入無敵星星道具 1×2 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/hero2_robot.png', '/img/sheets/hero2_robot.png']);
        if (img) {
          const cols = (img.width / Math.max(1, img.height)) >= 2.2 ? 4 : 1;
          spriteCache.hero2Robot = analyzeSpriteSheet(img, cols);
        }
        updateProgress('載入小睿睿浮游機甲 1×4 精靈圖...');
      });

      ['cloud_1.png', 'cloud_2.png'].forEach((cname, cIdx) => {
        tasks.push(async () => {
          const img = await loadImagePaths([
            `img/sheets/${cname}`,
            `img/${cname}`
          ]);
          if (img) {
            const cols = (img.width / Math.max(1, img.height)) >= 2.2 ? 4 : 1;
            spriteCache.clouds.push(analyzeSpriteSheet(img, cols));
          }
          updateProgress(`載入天空表情雲朵 ${cIdx + 1}...`);
        });
      });

      // 2. 8 位向日葵英雄：大頭照、全身立繪與 6 種精靈圖（crouch 1×2，其餘 1×4）
      HEROES.forEach((h) => {
        tasks.push(async () => {
          const av = await loadImagePaths([h.avatar]);
          if (av) spriteCache.avatars[h.key] = av;
          const stand = await loadImagePaths([h.fullBody, h.avatar]);
          if (stand) {
            spriteCache.stands = spriteCache.stands || {};
            spriteCache.stands[h.key] = stand;
            spriteCache.fullBody = spriteCache.fullBody || {};
            spriteCache.fullBody[h.key] = stand;
          }
          updateProgress(`集結 ${h.name} 立繪與頭像...`);
        });
        ['stand', 'run', 'jump', 'super', 'atkr', 'ko', 'crouch', 'swim'].forEach((action) => {
          tasks.push(async () => {
            const img = await loadImagePaths([`img/sheets/${h.key}_${action}.png`, `/img/sheets/${h.key}_${action}.png`]);
            const cols = action === 'crouch' ? 2 : 4;
            if (img) spriteCache[action][h.key] = analyzeSpriteSheet(img, cols);
            updateProgress(`準備 ${h.name} 動作圖...`);
          });
        });
      });

      // 3. 敵人精靈圖（依實際檔名對應：small1/2/4 無 KO 圖）
      const BOSS_SHEET_KEYS = ['bigmonster1', 'bigmonster2'];
      const BOSS_SHEET_ACTIONS = ['run', 'jump', 'atkr', 'super', 'ko'];

      const enemySheetEntries = [
        { key: 'small1',   runPaths: ['img/sheets/small1.png'],       koPaths: null },
        { key: 'small2',   runPaths: ['img/sheets/small2.png'],       koPaths: null },
        { key: 'small4',   runPaths: ['img/sheets/small4.png'],       koPaths: null },
        { key: 'monster1', runPaths: ['img/sheets/monster1_run.png'], koPaths: ['img/sheets/monster1_ko.png'] },
        { key: 'monster2', runPaths: ['img/sheets/monster2_run.png'], koPaths: ['img/sheets/monster2_ko.png'] },
        { key: 'monster3', runPaths: ['img/sheets/monster3_run.png'], koPaths: ['img/sheets/monster3_ko.png'] },
        { key: 'monster4', runPaths: ['img/sheets/monster4_run.png'], koPaths: ['img/sheets/monster4_ko.png'] },
        { key: 'flyfish',  runPaths: ['img/sheets/flyfish.png', '/img/sheets/flyfish.png'],   koPaths: null },
        { key: 'flyfish1', runPaths: ['img/sheets/flyfish1.png', '/img/sheets/flyfish1.png'], koPaths: null },
        { key: 'flyfish2', runPaths: ['img/sheets/flyfish2.png', '/img/sheets/flyfish2.png'], koPaths: null },
        { key: 'flyfish3', runPaths: ['img/sheets/flyfish3.png', '/img/sheets/flyfish3.png'], koPaths: null },
        { key: 'bro1',     runPaths: ['img/sheets/bro1.png', '/img/sheets/bro1.png'], koPaths: null },
        { key: 'small5',   runPaths: ['img/sheets/small5.png', '/img/sheets/small5.png'], koPaths: null },
        { key: 'small6',   runPaths: ['img/sheets/small6.png', '/img/sheets/small6.png'], koPaths: null },
        { key: 'small7',   runPaths: ['img/sheets/small7.png', '/img/sheets/small7.png'], koPaths: null },
        { key: 'small8',   runPaths: ['img/sheets/small8.png', '/img/sheets/small8.png'], koPaths: null },
        { key: 'small9',   runPaths: ['img/sheets/small9.png', '/img/sheets/small9.png'], koPaths: null },
        { key: 'small10',  runPaths: ['img/sheets/small10.png', '/img/sheets/small10.png'], koPaths: null }
      ];

      enemySheetEntries.forEach((item) => {
        tasks.push(async () => {
          const img = await loadImagePaths(item.runPaths);
          if (img) {
            spriteCache.run[item.key] = analyzeSpriteSheet(img, 4);
            if (item.key === 'small9') {
              spriteCache.bullet = analyzeEqualCellSheet(img, 4, {
                baseBottomRatio: 0.74, bodyHeightRatio: 0.48, bodyCenterXRatio: 0.42
              });
            } else if (item.key === 'small10') {
              spriteCache.blaster = analyzeEqualCellSheet(img, 4, {
                baseBottomRatio: 0.96, bodyHeightRatio: 0.86, bodyCenterXRatio: 0.50
              });
            }
          }
          updateProgress('載入敵人走路精靈圖...');
        });
        if (item.koPaths) {
          tasks.push(async () => {
            const koImg = await loadImagePaths(item.koPaths);
            if (koImg) spriteCache.ko[item.key] = analyzeSpriteSheet(koImg, 4);
            updateProgress('載入敵人倒地精靈圖...');
          });
        }
      });

      // 大魔王 1×4 全 5 動作精靈圖統一預載（思進老師 bigmonster1 ／ 俊志主任 bigmonster2）
      BOSS_SHEET_KEYS.forEach((bKey) => {
        const bLabel = bKey === 'bigmonster2' ? '俊志主任' : '思進老師';
        BOSS_SHEET_ACTIONS.forEach((act) => {
          tasks.push(async () => {
            const fname = `${bKey}_${act}.png`;
            const img = await loadImagePaths([`img/sheets/${fname}`, `/img/sheets/${fname}`]);
            if (img) spriteCache[act][bKey] = analyzeSpriteSheet(img, 4);
            updateProgress(`準備 ${bLabel}（${act}）動作圖...`);
          });
        });
      });

      // 4. 東勢國小四大去背校園地標（升旗台、大象溜滑梯、校園涼亭、活動中心）
      LANDMARK_KEYS.forEach((lk) => {
        const cfg = CAMPUS_LANDMARKS[lk];
        tasks.push(async () => {
          const img = await loadImagePaths(cfg.paths);
          if (img) {
            const parsed = analyzeSpriteSheet(img, 1);
            spriteCache.landmarks[lk] = parsed;
            if (lk === 'stage') spriteCache.stage = parsed;
          }
          updateProgress(`載入校園地標：${cfg.name}...`);
        });
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/prop_trees.png']);
        if (img) spriteCache.trees = analyzeAutoSplitSheet(img, TREE_NORM_BOXES);
        updateProgress('載入校園樹木 1×4 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/mom.png']);
        if (img) spriteCache.hills = analyzeAutoSplitSheet(img, HILL_NORM_BOXES);
        updateProgress('載入背景山坡 1×4 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/rob.png']);
        if (img) {
          const is1x4 = (img.width / Math.max(1, img.height)) >= 2.2;
          spriteCache.pipe = is1x4 ? analyzeAutoSplitSheet(img, PIPE_NORM_BOXES) : analyzeSpriteSheet(img, 1);
        }
        updateProgress('載入綠色水管 1×4 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/sheets/eatflower.png']);
        if (img) {
          spriteCache.eatflower = {
            img,
            cellW: Math.floor(img.width / 4),
            cellH: img.height,
            cols: 4
          };
        }
        updateProgress('載入水管食人花 1×4 精靈圖...');
      });

      tasks.push(async () => {
        const img = await loadImagePaths(['img/bg1.jpg'], 3000);
        if (img) spriteCache.bg = img;
        updateProgress('載入校園背景...');
      });

      // 5. 系統音樂、動作音效與大魔王專屬登場／大招音樂（資料驅動批次預載；各關卡 BGM 維持按需載入）
      const CORE_AUDIO_MANIFEST = [
        { paths: ['mp3/menu.mp3'],                 loop: true,  label: '載入選角介面音樂...',   assign: (a) => { menuAudio = a; menuLoaded = true; } },
        { paths: ['mp3/select.mp3'],               loop: false, label: '載入選角確認音效...',   assign: (a) => { selectAudio = a; selectLoaded = true; } },
        { paths: ['mp3/bg.mp3'],                   loop: true,  label: '載入備援背景音樂...',   assign: (a) => { bgmAudio = a; bgmLoaded = true; } },
        { paths: ['mp3/gameover.mp3'],             loop: false, label: '載入結束音效...',       assign: (a) => { gameoverAudio = a; gameoverLoaded = true; } },
        { paths: ['mp3/success.mp3'],              loop: false, label: '載入過關音樂...',       assign: (a) => { successAudio = a; successLoaded = true; } },
        { paths: ['mp3/jump.mp3'],                 loop: false, label: '載入跳躍音效...',       assign: (a) => { jumpAudio = a; jumpLoaded = true; } },
        { paths: ['mp3/find.mp3', '/mp3/find.mp3'],     loop: false, label: '載入問號道具音效...', assign: (a) => { findAudio = a; findLoaded = true; } },
        { paths: ['mp3/step.mp3', '/mp3/step.mp3'],     loop: false, label: '載入踩敵音效...',     assign: (a) => { stepAudio = a; stepLoaded = true; } },
        { paths: ['mp3/flag.mp3', '/mp3/flag.mp3'],     loop: false, label: '載入拉國旗音效...',   assign: (a) => { flagAudio = a; flagLoaded = true; } },
        { paths: ['mp3/coin.mp3', '/mp3/coin.mp3'],     loop: false, label: '載入金幣音效...',     assign: (a) => { coinAudio = a; coinLoaded = true; } },
        { paths: ['mp3/growth.mp3', '/mp3/growth.mp3'], loop: false, label: '載入成長道具音效...', assign: (a) => { growthAudio = a; growthLoaded = true; } },
        { paths: ['mp3/star.mp3', '/mp3/star.mp3'],     loop: true,  label: '載入無敵星星音樂...', assign: (a) => { starAudio = a; starLoaded = true; } }
      ];
      CORE_AUDIO_MANIFEST.forEach((item) => {
        tasks.push(async () => {
          const a = await preloadAudioFile(item.paths, item.loop);
          if (a) item.assign(a);
          updateProgress(item.label);
        });
      });

      // 大魔王 1（思進老師）與大魔王 2（俊志主任）專屬登場／大招音樂預載（同時相容 .mp3 與 .mp4）
      Object.keys(BOSS_AUDIO_CONFIG).forEach((bKey) => {
        const cfg = BOSS_AUDIO_CONFIG[bKey];
        ['in', 'super'].forEach((kind) => {
          tasks.push(async () => {
            const a = await preloadAudioFile(cfg[kind], false, 2400);
            if (a) bossAudios[bKey][kind] = a;
            updateProgress(`載入 ${cfg.label}${kind === 'in' ? '登場' : '大招'}音樂...`);
          });
        });
      });

      HEROES.forEach((h) => {
        tasks.push(async () => {
          const a = await preloadAudioFile([`mp3/ult_${h.key}.mp3`], false, 1800);
          if (a) heroUltAudios[h.key] = a;
          updateProgress(`載入 ${h.name} 大招語音...`);
        });
      });

      await runWithConcurrency(tasks, 6);

      if (typeof preloadOpeningAudio === 'function') preloadOpeningAudio();

      if (titleEl) titleEl.textContent = '向日葵班集結中 100%';
      if (fillEl) fillEl.style.width = '100%';
      if (detailEl) detailEl.textContent = '集結完成！準備出發！';

      renderHeroCards();

      const overlay = document.getElementById('loadingOverlay');
      const needOpeningGate = (
        typeof shouldPlayOpeningCinematic === 'function' &&
        shouldPlayOpeningCinematic() &&
        typeof playOpeningCinematic === 'function' &&
        overlay
      );

      if (needOpeningGate) {
        if (titleEl) titleEl.textContent = '🌻 向日葵班集結完畢！100%';
        if (detailEl) detailEl.textContent = '點擊下方按鈕，同步啟動 14 英雄開場動畫與主題曲！';
        const hintEl = document.getElementById('loadingHint');
        if (hintEl) hintEl.style.display = 'none';

        // 注入動態發光按鈕樣式（免修改 index.html）
        if (!document.getElementById('loadingLaunchBtnStyle')) {
          const st = document.createElement('style');
          st.id = 'loadingLaunchBtnStyle';
          st.textContent = `
            @keyframes sfLaunchPulse {
              0%, 100% { transform: scale(1); box-shadow: 0 0 22px rgba(250, 204, 21, 0.72), 0 8px 24px rgba(0, 0, 0, 0.45); }
              50% { transform: scale(1.06); box-shadow: 0 0 36px rgba(253, 224, 71, 0.96), 0 12px 28px rgba(0, 0, 0, 0.5); }
            }
            #btnLoadingLaunchOpening {
              margin-top: 22px;
              padding: 15px 38px;
              border-radius: 999px;
              border: 3px solid #ffffff;
              background: linear-gradient(135deg, #facc15 0%, #f97316 100%);
              color: #0f172a;
              font-size: 22px;
              font-weight: 900;
              letter-spacing: 1px;
              cursor: pointer;
              animation: sfLaunchPulse 1.5s infinite ease-in-out;
              transition: filter 0.15s ease;
              font-family: "Microsoft JhengHei", sans-serif;
            }
            #btnLoadingLaunchOpening:hover { filter: brightness(1.08); }
            #btnLoadingLaunchOpening:active { transform: scale(0.96); }
            #btnLoadingDirectLobby {
              margin-top: 12px;
              padding: 6px 16px;
              border-radius: 999px;
              border: 1px solid rgba(148, 163, 184, 0.45);
              background: rgba(15, 23, 42, 0.65);
              color: #cbd5e1;
              font-size: 13px;
              font-weight: 700;
              cursor: pointer;
              font-family: "Microsoft JhengHei", sans-serif;
            }
            #btnLoadingDirectLobby:hover { color: #ffffff; border-color: #94a3b8; }
          `;
          document.head.appendChild(st);
        }

        const oldBtn = document.getElementById('btnLoadingLaunchOpening');
        if (oldBtn) oldBtn.remove();
        const oldDirect = document.getElementById('btnLoadingDirectLobby');
        if (oldDirect) oldDirect.remove();

        const launchBtn = document.createElement('button');
        launchBtn.type = 'button';
        launchBtn.id = 'btnLoadingLaunchOpening';
        launchBtn.textContent = '🚀 集結完成！點我出發';
        overlay.appendChild(launchBtn);

        const directBtn = document.createElement('button');
        directBtn.type = 'button';
        directBtn.id = 'btnLoadingDirectLobby';
        directBtn.textContent = '⏭️ 略過動畫，直接進入大廳';
        overlay.appendChild(directBtn);

        let launched = false;
        const enterGame = (withOpening) => {
          if (launched) return;
          launched = true;
          // 必須在使用者點擊同步事件內解鎖音效與啟動 opening.mp3，確保跨裝置 100% 有聲對拍！
          if (typeof unlockAudio === 'function') unlockAudio();
          document.getElementById('startOverlay').style.display = 'flex';
          initStudentSystemAfterLoad();

          if (withOpening) {
            playOpeningCinematic(true);
            overlay.style.display = 'none';
          } else {
            try { sessionStorage.setItem('tsps_sunflower_opening_seen_v2', '1'); } catch (e) {}
            overlay.classList.add('fade-out');
            setTimeout(() => { overlay.style.display = 'none'; }, 420);
            playMenuMusic();
          }
        };

        launchBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          enterGame(true);
        });
        directBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          enterGame(false);
        });
      } else {
        setTimeout(() => {
          if (overlay) {
            overlay.classList.add('fade-out');
            setTimeout(() => { overlay.style.display = 'none'; }, 460);
          }
          document.getElementById('startOverlay').style.display = 'flex';
          initStudentSystemAfterLoad();
          playMenuMusic();
        }, 280);
      }
    }

    /* ================================================================
       SECTION 5B: 老師後台設定與持久化管理
       ================================================================ */
    const TEACHER_STORAGE_KEY = 'tsps_sunflower_teacher_settings_v1';
    const DEFAULT_CLOUD_URL = 'https://script.google.com/macros/s/AKfycbxJddEdwXIwnM7iMoDATMi-3XiSoyqgGFvtmattY5BQFuVPn_3FbV7asdMgWQhHlBYOEQ/exec';

    function loadTeacherSettings() {
      const defaults = {
        pin: '8888',
        pinMigrated8888: true,
        spawnPreset: 's1_start', // s1_start | s1_mid | s1_boss | s2_start | s2_mid | s2_boss
        jumpGear: 'auto',         // auto | fire | none
        quizMode: 'all',          // all | math | chinese | custom | wrong
        mixCustomInAll: true,
        customQuestions: [],
        timeLimit: 300,
        quizEnabled: true,
        bossQuizMode: 'action',   // 'action' (魔王房0答題+大招免答題) | 'classic'
        startPower: 0,            // 0 | 1 | 2
        difficultyMode: 'standard', // 'easy' | 'standard' | 'demon'
        bossHpMult: 1,            // 0.5 | 1 | 1.5
        hideTouch: 'auto',        // 'auto' | false | true
        cloudUrl: DEFAULT_CLOUD_URL
      };
      try {
        const raw = localStorage.getItem(TEACHER_STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        const merged = { ...defaults, ...parsed, customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [] };
        if (!parsed.pinMigrated8888 && (!parsed.pin || parsed.pin === '1234')) {
          merged.pin = '8888';
          merged.pinMigrated8888 = true;
        }
        return merged;
      } catch (e) {
        return defaults;
      }
    }

    let teacherSettings = loadTeacherSettings();
    selectedQuizMode = teacherSettings.quizMode || 'all';
    let teacherUnlocked = false;
    let pinEntryBuffer = '';

    function isBossActionMode() {
      return !teacherSettings.quizEnabled || (teacherSettings.bossQuizMode || 'action') === 'action';
    }

    function saveTeacherSettings() {
      try {
        localStorage.setItem(TEACHER_STORAGE_KEY, JSON.stringify(teacherSettings));
      } catch (e) {}
      selectedQuizMode = teacherSettings.quizMode || 'all';
      quizDeck = [];
      currentStage = resolveStageFromPreset(teacherSettings.spawnPreset);
      updateMainStatusStrip();
      updateQuizBankUI();
    }

    function updateMainStatusStrip() {
      const presetNames = {
        s1_start: '🏫 第1關：起點',
        s1_mid: '🚩 第1關：中段存檔旗',
        s1_boss: '👹 第1關：魔鬼教頭',
        s2_start: '🚇 第2關：地下秘道',
        s2_mid: '🚩 第2關：地下中段',
        s2_boss: '👑 第2關：巨大教頭',
        s3_start: '🌲 第3關：樹頂高空',
        s3_mid: '🚩 第3關：樹梢中段',
        s3_boss: '⚔️ 第3關：30血大亂鬥',
        s4_start: '🏰 第4關：魔王城堡',
        s4_mid: '🚩 第4關：火棒迴廊',
        s4_boss: '🌋 第4關：熔岩橋最終對決',
        w2_1_start: '🌱 第5關（2-1）：經典起點',
        w2_1_mid: '🚩 第5關（2-1）：魔豆高台中段',
        w2_1_boss: '⚡ 第5關（2-1）：魔鬼教頭最終對決',
        w2_2_start: '🌊 第6關（2-2）：深海珊瑚起點',
        w2_2_mid: '🚩 第6關（2-2）：深海漩渦中段',
        w2_2_boss: '🐙 第6關（2-2）：深海魔鬼教頭決戰',
        w2_3_start: '🐟 第7關（2-3）：飛魚大橋起點',
        w2_3_mid: '🚩 第7關（2-3）：飛魚長橋中段',
        w2_3_boss: '🎯 第7關（2-3）：黃金砲台破防戰',
        w2_4_start: '🔥 第8關（2-4）：烈焰城堡起點',
        w2_4_mid: '🚩 第8關（2-4）：電梯迴廊中段',
        w2_4_boss: '🔐 第8關（2-4）：三鎖封印斬斧戰',
        w3_1_start: '🌙 第9關（3-1）：星夜雪林起點',
        w3_1_mid: '🚩 第9關（3-1）：鐵鎚高台中段',
        w3_1_boss: '🌟 第9關（3-1）：影分身點名戰',
        w3_2_start: '⚡ 第10關（3-2）：星夜狂奔起點',
        w3_2_mid: '🚩 第10關（3-2）：星夜衝刺中段',
        w3_2_boss: '🐢 第10關（3-2）：龜殼保齡球衝鋒戰',
        w3_3_start: '⚖️ 第11關（3-3）：天平樹梢起點',
        w3_3_mid: '🚩 第11關（3-3）：天平樹梢中段',
        w3_3_boss: '⚖️ 第11關（3-3）：天平砝碼反擊戰',
        w3_4_start: '🔥 第12關（3-4）：雙火棒熔岩堡起點',
        w3_4_mid: '🚩 第12關（3-4）：雙火棒門廊中段',
        w3_4_boss: '❄️ 第12關（3-4）：冰霜滅火斬斧戰',
        w4_1_start: '☁️ 第13關（4-1）：雲端刺龜草原起點',
        w4_1_mid: '🚩 第13關（4-1）：雙層遮雨棚中段',
        w4_1_boss: '⚡ 第13關（4-1）：氣象雷雲空襲戰',
        w4_2_start: '🌀 第14關（4-2）：地下秘道起點',
        w4_2_mid: '🚩 第14關（4-2）：水管黑甲蟲中段',
        w4_2_boss: '🌀 第14關（4-2）：時空傳送門戰神',
        w4_3_start: '🍄 第15關（4-3）：巨菇天平起點',
        w4_3_mid: '🚩 第15關（4-3）：連環天平中段',
        w4_3_boss: '🍄 第15關（4-3）：巨菇孢子風暴戰',
        w4_4_start: '🏰 第16關（4-4）：迷宮城堡起點',
        w4_4_mid: '🚩 第16關（4-4）：三層火棒迷宮中段',
        w4_4_boss: '🔮 第16關（4-4）：迷宮幻影斬斧戰',
        w5_1_start: '💣 第17關（5-1）：砲彈雪原起點',
        w5_1_mid: '🚩 第17關（5-1）：砲彈高牆中段',
        w5_1_boss: '📡 第17關（5-1）：砲彈反擊雷達戰',
        w5_2_start: '🦘 第18關（5-2）：彈簧鐵鎚雪原起點',
        w5_2_mid: '🚩 第18關（5-2）：雙層鐵鎚陣中段',
        w5_2_boss: '🔨 第18關（5-2）：彈簧鐵鎚扣殺戰',
        w5_3_start: '✈️ 第19關（5-3）：砲彈樹頂高空起點',
        w5_3_mid: '🚩 第19關（5-3）：雙橫向踏板中段',
        w5_3_boss: '✈️ 第19關（5-3）：空戰氣流接力戰',
        w5_4_start: '🔥 第20關（5-4）：烈焰鐘擺城堡起點',
        w5_4_mid: '🚩 第20關（5-4）：火棒金幣室中段',
        w5_4_boss: '⏱️ 第20關（5-4）：烈焰時鐘逆轉戰',
        w6_1_start: '🔦 第21關（6-1）：星夜刺龜高台起點',
        w6_1_mid: '🚩 第21關（6-1）：星夜高台中段',
        w6_1_boss: '🔦 第21關（6-1）：俊志主任星夜巡堂戰',
        w6_2_start: '🟢 第22關（6-2）：星夜水管迷宮起點',
        w6_2_mid: '🚩 第22關（6-2）：魔豆水管中段',
        w6_2_boss: '💦 第22關（6-2）：俊志主任水管奇襲戰',
        w6_3_start: '❄️ 第23關（6-3）：星夜灰白高空起點',
        w6_3_mid: '🚩 第23關（6-3）：星夜砲彈高台中段',
        w6_3_boss: '⚡ 第23關（6-3）：俊志主任雷霆彈跳戰',
        w6_4_start: '🔨 第24關（6-4）：烈焰鐵鎚堡起點',
        w6_4_mid: '🚩 第24關（6-4）：交錯火棒殿中段',
        w6_4_boss: '🧲 第24關（6-4）：俊志主任鐵鎚反彈斬斧戰',
        w7_1_start: '🚦 第25關（7-1）：砲彈鐵鎚城起點',
        w7_1_mid: '🚩 第25關（7-1）：大彈簧鐵鎚中段',
        w7_1_boss: '🚦 第25關（7-1）：俊志主任紅綠燈砲彈節拍戰',
        w7_2_start: '🫧 第26關（7-2）：深海珊瑚海起點',
        w7_2_mid: '🚩 第26關（7-2）：深海漩渦中段',
        w7_2_boss: '🫧 第26關（7-2）：俊志主任深海氣泡聲納戰',
        w7_3_start: '🎣 第27關（7-3）：飛魚狂潮大橋起點',
        w7_3_mid: '🚩 第27關（7-3）：飛魚長橋中段',
        w7_3_boss: '🎣 第27關（7-3）：俊志主任黃金漁網飛魚扣殺戰',
        w7_4_start: '🧭 第28關（7-4）：迷宮熔岩堡起點',
        w7_4_mid: '🚩 第28關（7-4）：第二迷宮中段',
        w7_4_boss: '🧭 第28關（7-4）：俊志主任迷宮羅盤熔岩戰',
      w8_1_start: '🚦 第29關（8-1）：極速長城起點',
      w8_1_mid: '🚩 第29關（8-1）：無敵星衝刺中段',
      w8_1_boss: '🚦 第29關（8-1）：俊志主任口哨紅綠燈攻防戰',
      w8_2_start: '🏐 第30關（8-2）：雲端砲塔起點',
      w8_2_mid: '🚩 第30關（8-2）：黑鐵砲塔中段',
      w8_2_boss: '🏐 第30關（8-2）：俊志主任大彈簧排球殺球戰',
      w8_3_start: '🔨 第31關（8-3）：鐵鎚城牆起點',
      w8_3_mid: '🚩 第31關（8-3）：城牆鐵鎚中段',
      w8_3_boss: '⚾ 第31關（8-3）：俊志主任全壘打＋頂磚震落戰',
      w8_4_start: '🌟 第32關（8-4）：終極迷宮堡起點',
      w8_4_mid: '🚩 第32關（8-4）：水下火棒密道中段',
      w8_4_boss: '🌟 第32關（8-4）：星光解封＋水火雙重奏最終戰',
      w9_1_start: '🌊 第33關（9-1）：奇幻深海起點',
      w9_1_mid: '🚩 第33關（9-1）：倒掛水管中段',
      w9_1_boss: '💦 第33關（9-1）：主任上下倒掛水管反向沖飛戰',
      w9_2_start: '🪸 第34關（9-2）：珊瑚長橋起點',
      w9_2_mid: '🚩 第34關（9-2）：珊瑚長橋中段',
      w9_2_boss: '🪞 第34關（9-2）：主任水晶鏡面折射雷射破陣戰',
      w9_3_start: '🏰 第35關（9-3）：藍天城堡起點',
      w9_3_mid: '🚩 第35關（9-3）：藍天城牆中段',
      w9_3_boss: '🏀 第35關（9-3）：主任城堡跳板空中灌籃破城戰',
      w9_4_start: '🌋 第36關（9-4）：暗黑熔岩要塞起點',
      w9_4_mid: '🚩 第36關（9-4）：熔岩要塞中段',
      w9_4_boss: '❄️ 第36關（9-4）：主任極凍洩洪閘門冰封大決戰',
      w10_1_start: '🌴 第37關（10-1）：叢林突擊起點（魂斗羅模式）',
      w10_1_mid: '🚩 第37關（10-1）：第二爆破鐵橋中段',
      w10_1_boss: '🏰 第37關（10-1）：要塞防禦牆大魔王決戰',
      w10_2_start: '🤖 第38關（10-2）：基地內部起點（雷射防線）',
      w10_2_mid: '🚩 第38關（10-2）：基地中段核心區',
      w10_2_boss: '🧠 第38關（10-2）：基地主控核心大魔王決戰',
      w10_3_start: '🌊 第39關（10-3）：飛瀑懸崖起點（落石＋爆破吊橋）',
      w10_3_mid: '🚩 第39關（10-3）：飛瀑懸崖中段高台',
      w10_3_boss: '🗿 第39關（10-3）：異星機械魔像大魔王決戰',
      w10_4_start: '👾 第40關（10-4）：異星機械巢穴起點',
      w10_4_mid: '🚩 第40關（10-4）：異星巢穴中段防線',
      w10_4_boss: '🫀 第40關（10-4）：異星機械心臟＆搶救小武老師決戰',
      w11_1_start: '❄️ 第41關（11-1）：冰原突擊起點（極光雪夜）',
      w11_1_mid: '🛡️ 第41關（11-1）：雪地裝甲坦克管橋防線',
      w11_1_boss: '🛸 第41關（11-1）：浮空幽浮母艦大魔王決戰',
      w11_2_start: '🔥 第42關（11-2）：極地能源核心廠起點（火焰噴嘴＋高壓雷射）',
      w11_2_mid: '⚡ 第42關（11-2）：高壓雷射防線中段存檔點',
      w11_2_boss: '🤖 第42關（11-2）：巨型重裝火焰機甲大魔王決戰',
      w11_3_start: '🚃 第43關（11-3）：冰原要塞・兵工機庫起點（礦車＋機械爪＋防爆門）',
      w11_3_mid: '🦾 第43關（11-3）：礦車防線中段存檔點',
      w11_3_boss: '🚪 第43關（11-3）：機庫裝甲核心閘門大魔王決戰',
      w11_4_start: '🧬 第44關（11-4）：異形巢穴・最終母巢核心起點（孢子囊＋毒霧＋異形眼球）',
      w11_4_mid: '🧪 第44關（11-4）：深層異形卵室中段存檔點',
      w11_4_boss: '🫀 第44關（11-4）：異形母巢終極心臟大魔王最終決戰',
      w12_1_start: '🌿 第45關（12-1）：叢林遺跡起點（油桶連鎖爆炸＋UP強化箱＋三種雜兵）',
      w12_1_mid: '🛡️ 第45關（12-1）：叢林遺跡中段存檔點（盾牌兵破防＋空降傘兵）',
      w12_1_boss: '🚜 第45關（12-1）：遺跡重裝叢林坦克最終決戰',
      w12_2_start: '🌉 第46關（12-2）：遺跡河道起點（手榴彈＋人質解救＋裝甲車＋鐵橋突圍）',
      w12_2_mid: '🚜 第46關（12-2）：鐵橋中段存檔點（駕駛裝甲車＋吉普車小Boss）',
      w12_2_boss: '🚁 第46關（12-2）：遺跡重裝武裝直升機最終決戰',
      w12_3_start: '📖 第47關（12-3）：遺跡核心起點（青銅升降台＋暴走習作頁＋墨砲兵＋印章重裝兵）',
      w12_3_mid: '🖋️ 第47關（12-3）：遺跡核心中段存檔點（墨漬干擾＋印章重裝兵防線）',
      w12_3_boss: '📕 第47關（12-3）：國語課本大魔王【破封印・合書芯】最終決戰',
      w12_4_start: '🌋 第48關（12-4）：遺跡崩塌逃亡戰（全員戰車衝刺＋巨型鑽頭車追擊）',
      w12_4_boss: '🔥 第48關（12-4）：遺跡崩塌逃亡戰・終極決戰衝刺',
      w13_1_start: '🌌 第49關（13-1）：星際隕石帶突圍戰（360° 向日葵星際戰機射擊）',
      w13_1_boss: '🛰️ 第49關（13-1）：軌道攔截衛星・雙子砲台最終決戰',
      w13_2_start: '⚡ 第50關（13-2）：無重力太空廊道（硬核高難度・極性護盾＋狹窄閘門）',
      w13_2_boss: '🤖 第50關（13-2）：零重力防衛核心・磁暴雙臂機甲最終決戰',
      w13_3_start: '📐 第51關（13-3）：幾何能源核心室（扇形雷射缺口＋稜鏡砲塔＋答題神裝）',
      w13_3_boss: '💠 第51關（13-3）：幾何能源總核・圓心角魔方矩陣最終決戰',
      w13_4_start: '🚀 第52關（13-4）：零作業要塞・終極艦橋（最高難度地獄級突圍＋最終大魔王）',
      w13_4_boss: '☠️ 第52關（13-4）：零作業終極艦橋・雙魔合體星際母艦（四階段最終決戰）',
      w14_1_start: '🐉 第53關（14-1）：時空裂縫・雲海魔導島（⚔️ 光劍彈反 × ⏳ 擦彈子彈時間）',
      w14_1_boss: '🐲 第53關（14-1）：時空裂縫守門龍・魔導機械巨龍（3次彈反破盾決戰）'
      };
      const quizNames = {
        all: '🎲 綜合（數學＋國語）',
        math: '📐 數學面積',
        chinese: '📖 國語生字',
        custom: '⭐ 老師自訂題庫',
        wrong: '🎯 錯題特訓模式'
      };
      const powerNames = { 0: '小小形態', 1: '🌻 變大形態', 2: '🔥 火焰形態' };

      const cStage = document.getElementById('chipStage');
      const cQuiz = document.getElementById('chipQuiz');
      const cTime = document.getElementById('chipTime');
      const cPower = document.getElementById('chipPower');
      if (cStage) cStage.textContent = presetNames[teacherSettings.spawnPreset] || '🏫 第1關：起點';
      if (cQuiz) cQuiz.textContent = teacherSettings.quizEnabled ? (quizNames[teacherSettings.quizMode] || '🎲 綜合') : '🚫 純動作免答題';
      if (cTime) cTime.textContent = teacherSettings.timeLimit >= 9999 ? '不限時' : `${teacherSettings.timeLimit} 秒`;
      if (cPower) cPower.textContent = powerNames[teacherSettings.startPower] || '小小形態';
    }

    /* ================================================================
       SECTION 6: 遊戲狀態、輸入與關卡建置
       ================================================================ */
    let gameMode = 1; // 1: 單人冒險, 2: 雙人合作（教室大屏）
    let selectedHeroIdx = 0; // P1
    let selectedHeroIdx2 = 1; // P2
    let activePickSlot = 0; // 0: 選擇 1P, 1: 選擇 2P
    let previewLockedHeroIdx = null; // 點選未解鎖神祕角色時僅供預覽「？」面板

    // 老師專屬全解鎖體驗帳號（免解任務、全套裝、全道具、全英雄、全24關，且不寫入班級排行榜與試算表）
    const VIP_DEMO_ACCOUNT = {
      account: 'teacher',
      password: 'tsps8888',
      name: '👑 顏老師（全神裝）'
    };

    function isVipDemoAccount(stu = currentStudent) {
      return !!(stu && (stu.isVipDemo || String(stu.account || '').trim().toLowerCase() === VIP_DEMO_ACCOUNT.account));
    }

    function buildVipDemoStudent(prevStu = null) {
      const allStars = {};
      for (let s = 1; s <= MAX_STAGE; s++) allStars[String(s)] = 5;
      const allCosmeticIds = COSMETIC_ITEMS.map((it) => it.id);
      const allMissionIds = COSMETIC_MISSIONS.map((m) => m.id);
      const prevW = getStudentWardrobe({ account: VIP_DEMO_ACCOUNT.account });
      const defaultEq = {
        hat: prevW.equipped.hat || 'hat_santa',
        back: prevW.equipped.back || 'back_xmas',
        aura: prevW.equipped.aura || 'aura_xmas',
        style: prevW.equipped.style || 'style_xmas'
      };
      const vipStu = {
        account: VIP_DEMO_ACCOUNT.account,
        name: VIP_DEMO_ACCOUNT.name,
        isVipDemo: true,
        unlockedStage: MAX_STAGE,
        stageStars: allStars,
        totalStars: MAX_STAGE * 5,
        bankCoins: Math.max(99999, Number((prevStu && prevStu.bankCoins) || 99999)),
        equippedItems: (prevStu && Array.isArray(prevStu.equippedItems)) ? prevStu.equippedItems : SHOP_ITEMS.map((x) => x.id),
        bestScore: Number((prevStu && prevStu.bestScore) || 99999),
        totalPlaySec: Number((prevStu && prevStu.totalPlaySec) || 0),
        totalQ: Math.max(500, Number((prevStu && prevStu.totalQ) || 500)),
        correctQ: Math.max(500, Number((prevStu && prevStu.correctQ) || 500)),
        accuracy: 100,
        lastPlayedAt: (prevStu && prevStu.lastPlayedAt) || '全神裝就緒',
        tier: '👑 傳說王者'
      };
      saveStudentWardrobe({
        owned: allCosmeticIds,
        equipped: defaultEq,
        claimedMissions: allMissionIds,
        stats: { bootcampSaved: 99, coopWins: 99 },
        updatedAt: Date.now()
      }, vipStu, true);
      return vipStu;
    }

    function isHeroUnlocked(h) {
      if (!h || !h.unlockStage) return true;
      if (teacherUnlocked || isVipDemoAccount(currentStudent)) return true;
      const stKey = String(h.unlockStage);
      return !!(currentStudent && currentStudent.stageStars && Number(currentStudent.stageStars[stKey] || 0) > 0);
    }

    function ensureSelectedHeroesUnlocked() {
      if (!isHeroUnlocked(HEROES[selectedHeroIdx])) selectedHeroIdx = 0;
      if (!isHeroUnlocked(HEROES[selectedHeroIdx2])) selectedHeroIdx2 = (selectedHeroIdx === 1 ? 0 : 1);
      if (previewLockedHeroIdx !== null && isHeroUnlocked(HEROES[previewLockedHeroIdx])) {
        previewLockedHeroIdx = null;
      }
    }
    let gameState = 'menu'; // menu | playing | paused | cutin | bossIntro | bossCutin | quiz | flag | gameover | win
    let players = [];
    let player = null; // 相容參照 players[0]
    let camX = 0;
    let score = 0;
    let coinCount = 0;
    let timeLeft = LEVEL_TIME_LIMIT;
    let shakeTime = 0;
    let flashAlpha = 0;
    let hitStopTimer = 0;
    let quizStreak = 0;
    let quizLocked = false;
    let quizResolveTimer = null;
    let runQuizStats = { total: 0, correct: 0, wrong: 0, wrongs: [], history: [] };
    let lastRunSummary = null;
    let activeRunBuffs = { magnet: false, doubleCoin: false };
    const MAX_FIRE_SHOTS = 3;
    const FIRE_SHOT_LIFETIME = 3.0;
    let carriedStageItems = null; // 過關後保存之道具裝備（下一關開局延續；中途退出或死亡自動清空）

    function countActiveFireShots(p) {
      if (!p) return 0;
      let cnt = 0;
      for (let i = 0; i < projectiles.length; i++) {
        const pr = projectiles[i];
        if (pr && pr.fromFireFlower && pr.owner === p) cnt++;
      }
      return cnt;
    }

    function formatCarriedItemLabels(slotData) {
      if (!slotData) return [];
      const labels = [];
      if (slotData.powerState >= 2) labels.push('🔥 火焰花');
      else if (slotData.powerState === 1) labels.push('🌻 變大向日葵');
      if (slotData.hasShield) labels.push('🛡️ 護盾');
      if (slotData.hasBamboo) labels.push('🚁 竹蜻蜓');
      else if (slotData.hasWings) labels.push('🪽 魔法翅膀');
      return labels;
    }

    function saveCarriedStageItems() {
      const slots = players.map((p) => ({
        peerUid: p.peerUid || '',
        powerState: p.koPlaying ? 0 : (p.powerState || 0),
        hasShield: !p.koPlaying && !!p.hasShield,
        hasWings: !p.koPlaying && !!p.hasWings && !p.hasBamboo,
        hasBamboo: !p.koPlaying && !!p.hasBamboo,
        energy: p.koPlaying ? 0 : Math.min(100, Number(p.energy || 0))
      }));
      carriedStageItems = { active: true, fromStage: currentStage, slots };
      const lp = getLocalPlayer() || players[0];
      const lpSlot = lp ? slots[lp.slot] : slots[0];
      return formatCarriedItemLabels(lpSlot);
    }

    function clearCarriedStageItems() {
      carriedStageItems = null;
    }
    let ultQuizCountdown = null;

    const SHOP_ITEMS = [
      { id: 'big',        icon: '🌻', name: '開場變大向日葵', price: 40,  desc: '開場直接變身「變大形態」，多 1 次容錯且可直接頂碎磚塊！' },
      { id: 'shield',     icon: '🛡️', name: '聖盾防護罩',     price: 55,  desc: '開場自帶「藍色護盾」，完美抵擋一次怪物或陷阱傷害！' },
      { id: 'time',       icon: '⏱️', name: '時光沙漏 +60秒', price: 50,  desc: '本局關卡倒數時間額外增加 +60 秒，從容解題闖關！' },
      { id: 'magnet',     icon: '🧲', name: '超級吸金磁鐵',   price: 65,  desc: '本局全程開啟大範圍自動吸金幣效果（260px，呈呈加碼 360px）！' },
      { id: 'fire',       icon: '🔥', name: '烈焰火球花',     price: 90,  desc: '開場直接解鎖「火焰形態」，開局就能遠程噴火球／雷射！' },
      { id: 'battery',    icon: '⚡', name: '滿格絕招電池',   price: 110, desc: '開場直接將絕招能量充滿至 100%，隨時準備觸發覺醒大招！' },
      { id: 'star',       icon: '⭐', name: '開場無敵星星',   price: 130, desc: '開場立即獲得 10 秒無敵星衝刺（含專屬音樂），一路撞怪狂飆！' },
      { id: 'doubleCoin', icon: '🪙', name: '雙倍金幣加倍券', price: 150, desc: '本局成功過關結算時，獲得的金幣數量 × 2 倍存入錢包！' }
    ];

    /* ================================================================
       紙娃娃造型衣櫃（4 槽位 × 4 稀有度）＆ 成就任務資料
       ================================================================ */
    const WARDROBE_STORAGE_KEY = 'tsps_sunflower_wardrobe_v1';
    const COSMETIC_SLOT_LABELS = { hat: '🎩頭飾', back: '🦸背飾', aura: '🌟氣場', style: '👑光效' };
    const COSMETIC_RARITY_LABELS = { N: 'N 普通', R: 'R 稀有', SR: 'SR 史詩', SSR: 'SSR 傳說' };

    const COSMETIC_ITEMS = [
      // 🎩 頭飾（錨定於主角頭頂，戴竹蜻蜓時自動暫時讓位）
      { id: 'hat_sprout',    slot: 'hat', rarity: 'N',   source: 'stage',   unlockStage: 1,  price: 0,   icon: '🌱', name: '幸運小嫩芽',     desc: '【過關 1-1 解鎖】剛踏上校園冒險的可愛小嫩芽，跑起來會微微晃動！',   bonus: { hp: 10, spd: 8 } },
      { id: 'hat_cat',       slot: 'hat', rarity: 'N',   source: 'stage',   unlockStage: 4,  price: 0,   icon: '🐱', name: '俏皮小貓耳',     desc: '【過關 1-4 解鎖】通關第一章城堡獎勵！軟萌貓耳讓跑跳更輕盈！',       bonus: { atk: 2, spd: 12 } },
      { id: 'hat_frog',      slot: 'hat', rarity: 'N',   source: 'stage',   unlockStage: 6,  price: 0,   icon: '🐸', name: '呆萌青蛙帽',     desc: '【過關 2-2 解鎖】通關深海關卡獎勵！圓滾滾青蛙大眼陪你高高跳！',     bonus: { hp: 15, jump: 22 } },
      { id: 'hat_starclip',  slot: 'hat', rarity: 'N',   source: 'stage',   unlockStage: 9,  price: 0,   icon: '⭐', name: '閃亮星星髮夾',   desc: '【過關 3-1 解鎖】通關星夜林獎勵！閃耀金色小星星帶來滿滿好運！',     bonus: { def: 3, crit: 3 } },
      { id: 'hat_sunflower', slot: 'hat', rarity: 'N',   source: 'shop',    price: 120,  icon: '🌻', name: '向日葵花環',     desc: '頭頂綻放三朵陽光小向日葵，五乙向日葵班必備！',         bonus: { hp: 15, def: 2 } },
      { id: 'hat_headband',  slot: 'hat', rarity: 'N',   source: 'shop',    price: 150,  icon: '🎀', name: '熱血勝利頭帶',   desc: '紅白熱血頭帶隨風飄揚，奔跑氣勢瞬間加倍！',             bonus: { atk: 2, spd: 14 } },
      { id: 'hat_bunny',     slot: 'hat', rarity: 'R',   source: 'shop',    price: 380, icon: '🐰', name: '萌萌粉紅兔耳',   desc: '跳躍時會跟著擺動的可愛兔耳朵頭飾！',                   bonus: { hp: 20, jump: 36, crit: 4 } },
      { id: 'hat_grad',      slot: 'hat', rarity: 'SR',  source: 'mission', price: 0,   icon: '🎓', name: '學霸博士帽',     desc: '【史詩任務限定】戴上金穗博士帽，答題額外充能絕招！',   bonus: { hp: 30, def: 6, quizEnergy: 20 }, passiveLabel: '🎓答題能量+20%' },
      { id: 'hat_crown',     slot: 'hat', rarity: 'SSR', source: 'mission', price: 0,   icon: '👑', name: '傳說王者金冠',   desc: '【傳說試煉限定】鑲嵌藍紅寶石的閃耀王者皇冠，全班焦點！', bonus: { hp: 60, atk: 8, def: 10, crit: 8 } },

      // 🦸 背飾（繪製於主角背後，吃魔法翅膀時自動暫時讓位）
      { id: 'back_leaf',     slot: 'back', rarity: 'N',  source: 'stage',   unlockStage: 2,  price: 0,   icon: '🍃', name: '森林小斗篷',     desc: '【過關 1-2 解鎖】通關地下秘道獎勵！清新草綠小斗篷，輕快又可愛！',   bonus: { def: 2, spd: 8 } },
      { id: 'back_shell',    slot: 'back', rarity: 'N',  source: 'stage',   unlockStage: 5,  price: 0,   icon: '🐢', name: '可愛小龜殼',     desc: '【過關 2-1 解鎖】通關魔豆關卡獎勵！堅固的綠色小龜殼幫你加防禦！',   bonus: { hp: 20, def: 4 } },
      { id: 'back_pencil',   slot: 'back', rarity: 'N',  source: 'stage',   unlockStage: 12, price: 0,   icon: '✏️', name: '巨無霸鉛筆',     desc: '【過關 3-4 解鎖】通關第三章城堡獎勵！向日葵班學霸專屬大鉛筆！',     bonus: { atk: 4, def: 2 } },
      { id: 'back_cloud',    slot: 'back', rarity: 'N',  source: 'stage',   unlockStage: 13, price: 0,   icon: '☁️', name: '棉花糖雲朵',     desc: '【過關 4-1 解鎖】通關雲刺龜關卡獎勵！軟綿綿浮空雲朵讓跳躍更輕盈！', bonus: { hp: 18, jump: 26 } },
      { id: 'back_bag',      slot: 'back', rarity: 'N',  source: 'shop',    price: 180,  icon: '🎒', name: '校園小書包',     desc: '揹著可愛黃色小書包上學去，充滿校園冒險感！',           bonus: { hp: 20, def: 2 } },
      { id: 'back_cape',     slot: 'back', rarity: 'R',  source: 'shop',    price: 480, icon: '🦸', name: '英雄紅披風',     desc: '奔跑與跳躍時在身後翻飛的經典英雄披風！',               bonus: { atk: 5, def: 3, spd: 16 } },
      { id: 'back_rainbow',  slot: 'back', rarity: 'R',  source: 'shop',    price: 680, icon: '🌈', name: '彩虹能量翼',     desc: '七彩半透明能量羽翼，跳躍高度大幅強化！',               bonus: { atk: 6, jump: 42, crit: 4 } },
      { id: 'back_starwing', slot: 'back', rarity: 'SR', source: 'mission', price: 0,   icon: '⭐', name: '友誼星芒光翼',   desc: '【史詩任務限定】閃耀金藍星光的雙翼背飾，高躍強攻！',   bonus: { hp: 25, atk: 10, jump: 55 }, passiveLabel: '🦘星芒高躍' },

      // 🌟 氣場與足跡特效（純 Canvas 粒子，零圖檔超流暢）
      { id: 'aura_bubble',   slot: 'aura', rarity: 'N',  source: 'shop',    price: 140,  icon: '🫧', name: '夢幻泡泡足跡',   desc: '奔跑與跳躍時身後飄出七彩透明小泡泡！',                 bonus: { hp: 12, spd: 12 } },
      { id: 'aura_sakura',   slot: 'aura', rarity: 'R',  source: 'shop',    price: 420, icon: '🌸', name: '櫻花花瓣飄落',   desc: '每踏出一步都伴隨浪漫粉紅櫻花瓣飛舞！',                 bonus: { hp: 15, atk: 4, crit: 6 } },
      { id: 'aura_rainbow',  slot: 'aura', rarity: 'R',  source: 'shop',    price: 600, icon: '🌈', name: '彩虹星塵拖尾',   desc: '身後拉出絢麗七彩星塵軌跡，疾速奔馳！',                 bonus: { atk: 5, spd: 22, crit: 8 } },
      { id: 'aura_thunder',  slot: 'aura', rarity: 'SR', source: 'mission', price: 0,   icon: '⚡', name: '雷霆學霸氣場',   desc: '【史詩任務限定】全身環繞青金閃電火花，暴擊率暴衝！',   bonus: { atk: 8, crit: 15, spd: 18 }, passiveLabel: '⚡雷霆暴擊' },

      // 👑 戰衣光效造型（即時發光外環與神裝氣場）
      { id: 'style_cyber',   slot: 'style', rarity: 'R',   source: 'shop',    price: 560, icon: '💠', name: '賽博霓虹光衣', desc: '為主角披上青藍科技霓虹光邊與脈動護環！',               bonus: { hp: 25, atk: 5, def: 5, crit: 5 } },
      { id: 'style_prism',   slot: 'style', rarity: 'SR',  source: 'mission', price: 0,   icon: '🔮', name: '幻彩星光戰衣', desc: '【任務限定】周身流轉七彩幻光，答題與戰力雙升級！',     bonus: { hp: 40, atk: 7, def: 7, crit: 10, quizEnergy: 15 }, passiveLabel: '🔮答題能量+15%' },
      { id: 'style_gold',    slot: 'style', rarity: 'SSR', source: 'mission', price: 0,   icon: '🏆', name: '黃金聖光戰衣', desc: '【任務限定】傳說級黃金聖光！全能力+15%且每5秒回血！',  bonus: { hp: 50, atk: 10, def: 10, crit: 12, allPct: 15, regen: 6 }, passiveLabel: '🏆全能力+15%・每5秒回血' },

      // 🎄 聖誕節主題限定神裝套裝（穿戴 2 件／4 件觸發額外【聖誕奇蹟】套裝共鳴！）
      { id: 'hat_santa',     slot: 'hat',   rarity: 'R',   source: 'shop',    price: 520, icon: '🎅', name: '聖誕星辰紅帽',   setId: 'xmas', desc: '【🎄聖誕套裝】紅白絨毛聖誕帽配金鈴鐺！穿滿2/4件聖誕裝觸發套裝共鳴！', bonus: { hp: 25, atk: 4, def: 4, crit: 5 }, passiveLabel: '🎄聖誕套裝(1/4)' },
      { id: 'aura_xmas',     slot: 'aura',  rarity: 'R',   source: 'shop',    price: 650, icon: '❄️', name: '聖誕雪花鈴鐺氣場', setId: 'xmas', desc: '【🎄聖誕套裝】漫天雪花與紅金星塵環繞身旁，冬日奔馳超夢幻！',           bonus: { atk: 5, spd: 20, crit: 8 }, passiveLabel: '❄️雪花星塵・套裝' },
      { id: 'back_xmas',     slot: 'back',  rarity: 'SR',  source: 'mission', price: 0,   icon: '🎁', name: '聖誕雪橇禮袋披風', setId: 'xmas', desc: '【🎄聖誕任務限定】雪白毛領聖誕大披風＋閃耀禮物盒，答題充能再加速！',     bonus: { hp: 35, atk: 8, def: 6, jump: 48, quizEnergy: 15 }, passiveLabel: '🎁答題能量+15%・套裝' },
      { id: 'style_xmas',    slot: 'style', rarity: 'SSR', source: 'mission', price: 0,   icon: '🎄', name: '聖誕極光聖樹戰衣', setId: 'xmas', desc: '【🎄聖誕傳說試煉】紅綠金極光光環＋環繞聖誕星！全能力+12%且每5秒回血！', bonus: { hp: 55, atk: 11, def: 10, crit: 12, allPct: 12, regen: 5 }, passiveLabel: '🎄極光全+12%・每5秒回血' },

      // 🔥 老師親頒・絕版 SSR 榮譽 4 件套【彩虹鳳凰】（商城買不到、任務拿不到，專頒給認真寫功課的模範生！）
      { id: 'hat_phoenix',   slot: 'hat',   rarity: 'SSR', source: 'teacher', price: 0,   icon: '👑', name: '彩虹鳳凰・烈焰羽冠', setId: 'phoenix', desc: '【🔥老師親頒絕版 SSR】鑲嵌七彩鳳凰寶石的烈焰王冠，認真寫功課的最高榮耀！', bonus: { hp: 65, atk: 9, def: 10, crit: 10 }, passiveLabel: '🔥鳳凰套裝(1/4)' },
      { id: 'back_phoenix',  slot: 'back',  rarity: 'SSR', source: 'teacher', price: 0,   icon: '🔥', name: '彩虹鳳凰・熾羽雙翼', setId: 'phoenix', desc: '【🔥老師親頒絕版 SSR】展翼綻放七彩涅槃聖焰的鳳凰雙翼，高躍強攻全場焦點！', bonus: { hp: 50, atk: 12, def: 8, jump: 60, quizEnergy: 20 }, passiveLabel: '🔥答題能量+20%・高躍' },
      { id: 'aura_phoenix',  slot: 'aura',  rarity: 'SSR', source: 'teacher', price: 0,   icon: '🌈', name: '彩虹鳳凰・涅槃火羽', setId: 'phoenix', desc: '【🔥老師親頒絕版 SSR】周身飛舞彩虹聖焰與金紅鳳凰火羽，疾速暴擊所向披靡！', bonus: { atk: 10, crit: 16, spd: 26 }, passiveLabel: '🌈鳳凰暴擊・疾速' },
      { id: 'style_phoenix', slot: 'style', rarity: 'SSR', source: 'teacher', price: 0,   icon: '🦅', name: '彩虹鳳凰・涅槃聖衣', setId: 'phoenix', desc: '【🔥老師親頒絕版 SSR】腳下展開七彩鳳凰涅槃法陣！全能力+16%且每5秒回血！', bonus: { hp: 65, atk: 12, def: 12, crit: 14, allPct: 16, regen: 7 }, passiveLabel: '🦅全能力+16%・每5秒回血' }
    ];
    const COSMETIC_BY_ID = Object.fromEntries(COSMETIC_ITEMS.map((x) => [x.id, x]));

    function scaleMissionVal(baseVal, maxCap = 99999, minVal = 1) {
      const mult = (typeof balanceConfig !== 'undefined' && balanceConfig && Number(balanceConfig.missionMult))
        ? Number(balanceConfig.missionMult) : 1.0;
      return Math.max(minVal, Math.min(maxCap, Math.round(baseVal * mult)));
    }

    const COSMETIC_MISSIONS = [
      {
        id: 'm_xmas_cape', title: '🎄 【聖誕限定】雪夜送禮特派員',
        desc: '雙項達成：全關卡累積 45★ ＋ 累積答對 150 題（解鎖 SR 聖誕披風！）',
        rewardCoins: 80, rewardCosmeticId: 'back_xmas',
        getProgress: (ctx) => {
          const reqSt = scaleMissionVal(45, MAX_STAGE * 5, 10);
          const reqQ = scaleMissionVal(150, 3000, 30);
          const ok = ctx.totalStars >= reqSt && ctx.correctQ >= reqQ;
          const p1 = Math.min(1, ctx.totalStars / reqSt) * 50;
          const p2 = Math.min(1, ctx.correctQ / reqQ) * 50;
          return { cur: ok ? 100 : Math.min(99, Math.round(p1 + p2)), max: 100, label: `⭐ ${ctx.totalStars}/${reqSt}★｜✅ ${ctx.correctQ}/${reqQ}題` };
        }
      },
      {
        id: 'm_xmas_aurora', title: '🌟 【SSR 聖誕傳說試煉】極光聖樹守護者',
        desc: '四項全達成：通關第 20 關（5-4）＋ 累積 95★ ＋ 正確率 92%+ ＋ 累積答對 450 題',
        rewardCoins: 150, rewardCosmeticId: 'style_xmas',
        getProgress: (ctx) => {
          const reqStage = Math.min(MAX_STAGE, 20);
          const reqSt = scaleMissionVal(95, MAX_STAGE * 5, 30);
          const reqQ = scaleMissionVal(450, 3000, 100);
          const ok = ctx.clearedMaxStage >= reqStage && ctx.totalStars >= reqSt && ctx.accuracy >= 92 && ctx.correctQ >= reqQ;
          const p1 = Math.min(1, ctx.clearedMaxStage / reqStage) * 25;
          const p2 = Math.min(1, ctx.totalStars / reqSt) * 25;
          const p3 = Math.min(1, ctx.accuracy / 92) * 25;
          const p4 = Math.min(1, ctx.correctQ / reqQ) * 25;
          return {
            cur: ok ? 100 : Math.min(99, Math.round(p1 + p2 + p3 + p4)),
            max: 100,
            label: `🚩 ${ctx.clearedMaxStage}/${reqStage}關｜⭐ ${ctx.totalStars}/${reqSt}★｜🎯 ${ctx.accuracy}%/92%｜✅ ${ctx.correctQ}/${reqQ}題`
          };
        }
      },
      {
        id: 'm_first_win', title: '🌱 初出茅廬', desc: '成功通關任意 1 個關卡',
        rewardCoins: 25, rewardCosmeticId: null,
        getProgress: (ctx) => ({ cur: Math.min(1, ctx.clearedCount), max: 1 })
      },
      {
        id: 'm_five_star', title: '⭐ 五星完美挑戰', desc: '在 6 個不同關卡拿到滿星 5★ 評價',
        rewardCoins: 60, rewardCosmeticId: null,
        getProgress: (ctx) => {
          const req5 = scaleMissionVal(6, MAX_STAGE, 2);
          return { cur: Math.min(req5, ctx.fiveStarCount), max: req5, label: `⭐ 5★關卡 ${ctx.fiveStarCount}/${req5}` };
        }
      },
      {
        id: 'm_stage8', title: '🔮 第四章制霸（4-4 突破）',
        desc: '同時達成：通過第 16 關（4-4）＋ 全關卡累積 65 顆星星',
        rewardCoins: 90, rewardCosmeticId: 'style_prism',
        getProgress: (ctx) => {
          const reqStage = Math.min(MAX_STAGE, 16);
          const reqSt = scaleMissionVal(65, MAX_STAGE * 5, 20);
          const ok = ctx.clearedMaxStage >= reqStage && ctx.totalStars >= reqSt;
          const scoreP = Math.round((Math.min(reqStage, ctx.clearedMaxStage) / reqStage) * 50 + (Math.min(reqSt, ctx.totalStars) / reqSt) * 50);
          return { cur: ok ? 100 : Math.min(99, scoreP), max: 100, label: `🚩 第${ctx.clearedMaxStage}/${reqStage}關｜⭐ ${ctx.totalStars}/${reqSt}★` };
        }
      },
      {
        id: 'm_bootcamp', title: '🎓 錯題救星・學霸之路',
        desc: '於「錯題特訓營」累積救回 25 題（或累積答對 260 題）',
        rewardCoins: 80, rewardCosmeticId: 'hat_grad',
        getProgress: (ctx) => {
          const reqSave = scaleMissionVal(25, 200, 8);
          const reqQ = scaleMissionVal(260, 3000, 60);
          if (ctx.correctQ >= reqQ) return { cur: reqSave, max: reqSave, label: `✅ 累積答對 ${ctx.correctQ}/${reqQ}題` };
          return { cur: Math.min(reqSave, ctx.bootcampSaved), max: reqSave, label: `🎯 救回 ${ctx.bootcampSaved}/${reqSave}題｜答對 ${ctx.correctQ}/${reqQ}題` };
        }
      },
      {
        id: 'm_accuracy', title: '⚡ 學霸之證（極致精準）',
        desc: '累積作答滿 180 題且總正確率達 92% 以上',
        rewardCoins: 90, rewardCosmeticId: 'aura_thunder',
        getProgress: (ctx) => {
          const reqQ = scaleMissionVal(180, 3000, 40);
          const ok = ctx.totalQ >= reqQ && ctx.accuracy >= 92;
          const pctP = Math.round((Math.min(reqQ, ctx.totalQ) / reqQ) * 50 + (Math.min(92, ctx.accuracy) / 92) * 50);
          return { cur: ok ? 100 : Math.min(99, pctP), max: 100, label: `📝 ${ctx.totalQ}/${reqQ}題｜🎯 ${ctx.accuracy}%/92%` };
        }
      },
      {
        id: 'm_stars20', title: '⭐ 星光友誼冒險家',
        desc: '全關卡累積 85 顆星星（或 2~4 人連線組隊通關 12 次）',
        rewardCoins: 100, rewardCosmeticId: 'back_starwing',
        getProgress: (ctx) => {
          const reqSt = scaleMissionVal(85, MAX_STAGE * 5, 25);
          const reqCoop = scaleMissionVal(12, 60, 4);
          if (ctx.coopWins >= reqCoop) return { cur: reqSt, max: reqSt, label: `🌐 連線通關 ${ctx.coopWins}/${reqCoop}` };
          return { cur: Math.min(reqSt, ctx.totalStars), max: reqSt, label: `⭐ ${ctx.totalStars}/${reqSt}★｜🌐 連線 ${ctx.coopWins}/${reqCoop}` };
        }
      },
      {
        id: 'm_stars45', title: '👑 【SSR 傳說試煉】王者金冠',
        desc: '四項全達成：通關 6-4（第24關）＋ 累積 110★ ＋ 正確率 94%+ ＋ 累積答對 650 題',
        rewardCoins: 180, rewardCosmeticId: 'hat_crown',
        getProgress: (ctx) => {
          const reqStage = Math.min(MAX_STAGE, 24);
          const reqSt = scaleMissionVal(110, MAX_STAGE * 5, 40);
          const reqQ = scaleMissionVal(650, 3000, 150);
          const ok = ctx.clearedMaxStage >= reqStage && ctx.totalStars >= reqSt && ctx.accuracy >= 94 && ctx.correctQ >= reqQ;
          const p1 = Math.min(1, ctx.clearedMaxStage / reqStage) * 25;
          const p2 = Math.min(1, ctx.totalStars / reqSt) * 25;
          const p3 = Math.min(1, ctx.accuracy / 94) * 25;
          const p4 = Math.min(1, ctx.correctQ / reqQ) * 25;
          return {
            cur: ok ? 100 : Math.min(99, Math.round(p1 + p2 + p3 + p4)),
            max: 100,
            label: `🚩 ${ctx.clearedMaxStage}/${reqStage}關｜⭐ ${ctx.totalStars}/${reqSt}★｜🎯 ${ctx.accuracy}%/94%｜✅ ${ctx.correctQ}/${reqQ}題`
          };
        }
      },
      {
        id: 'm_legend', title: '🏆 【SSR 終極傳說】黃金聖光戰衣',
        desc: '五項全達成：擊敗 7-4 迷宮魔王（第28關）＋ 125★ ＋ 正確率 96%+ ＋ 15 關滿 5★ ＋ 累積答對 950 題',
        rewardCoins: 250, rewardCosmeticId: 'style_gold',
        getProgress: (ctx) => {
          const reqStage = MAX_STAGE;
          const reqSt = scaleMissionVal(125, MAX_STAGE * 5, 50);
          const req5 = scaleMissionVal(15, MAX_STAGE, 5);
          const reqQ = scaleMissionVal(950, 4000, 200);
          const ok = ctx.clearedMaxStage >= reqStage && ctx.totalStars >= reqSt && ctx.accuracy >= 96 && ctx.fiveStarCount >= req5 && ctx.correctQ >= reqQ;
          const p1 = Math.min(1, ctx.clearedMaxStage / reqStage) * 20;
          const p2 = Math.min(1, ctx.totalStars / reqSt) * 20;
          const p3 = Math.min(1, ctx.accuracy / 96) * 20;
          const p4 = Math.min(1, ctx.fiveStarCount / req5) * 20;
          const p5 = Math.min(1, ctx.correctQ / reqQ) * 20;
          return {
            cur: ok ? 100 : Math.min(99, Math.round(p1 + p2 + p3 + p4 + p5)),
            max: 100,
            label: `🚩 ${ctx.clearedMaxStage}/${reqStage}關｜⭐ ${ctx.totalStars}/${reqSt}★｜🎯 ${ctx.accuracy}%/96%｜🌟 5★×${ctx.fiveStarCount}/${req5}｜✅ ${ctx.correctQ}/${reqQ}題`
          };
        }
      }
    ];

    let activeShopTab = 'consumables';
    let activeWardrobeSlot = 'all';
    const cosmeticSpriteCache = {};

    function getCosmeticOptionalSprite(id) {
      if (!id) return null;
      // 氣場（aura_*）與戰衣光效（style_*）皆為純程式粒子／光環特效，無須讀取外部 PNG 避免主控台出現 404 紅字
      if (id.startsWith('aura_') || id.startsWith('style_')) {
        cosmeticSpriteCache[id] = false;
        return false;
      }
      if (cosmeticSpriteCache[id] !== undefined) return cosmeticSpriteCache[id];
      cosmeticSpriteCache[id] = null; // 標記為載入中，避免重複請求
      const img = new Image();
      img.onload = () => {
        try {
          const parsed = analyzeSpriteSheet(img, 1);
          if (parsed && parsed.frames && parsed.frames[0] && parsed.frames[0].cropped) {
            img._trimBox = parsed.frames[0];
          }
        } catch (e) {}
        cosmeticSpriteCache[id] = img;
      };
      img.onerror = () => { cosmeticSpriteCache[id] = false; };
      img.src = `img/cosmetics/${id}.png`;
      return null;
    }

    function loadWardrobeStore() {
      try {
        const raw = localStorage.getItem(WARDROBE_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return (parsed && typeof parsed === 'object') ? parsed : {};
      } catch (e) {
        return {};
      }
    }

    function saveWardrobeStore(store) {
      try { localStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
    }

    function getStudentWardrobeKey(stu = currentStudent) {
      return (stu && stu.account) ? String(stu.account).trim().toLowerCase() : 'guest';
    }

    function sanitizeFirebaseKey(raw) {
      return String(raw || 'guest').trim().toLowerCase().replace(/[.#$\[\]\/\s]/g, '_') || 'guest';
    }

    function normalizeWardrobeObj(raw) {
      const r = (raw && typeof raw === 'object') ? raw : {};
      const owned = Array.isArray(r.owned) ? Array.from(new Set(r.owned.filter(Boolean).map(String))) : [];
      const eq = (r.equipped && typeof r.equipped === 'object') ? r.equipped : {};
      const claimed = Array.isArray(r.claimedMissions) ? Array.from(new Set(r.claimedMissions.filter(Boolean).map(String))) : [];
      const st = (r.stats && typeof r.stats === 'object') ? r.stats : {};
      return {
        owned,
        equipped: {
          hat: String(eq.hat || ''),
          back: String(eq.back || ''),
          aura: String(eq.aura || ''),
          style: String(eq.style || '')
        },
        claimedMissions: claimed,
        stats: {
          bootcampSaved: Math.max(0, Number(st.bootcampSaved || 0)),
          coopWins: Math.max(0, Number(st.coopWins || 0))
        },
        lastHeroIdx: (r.lastHeroIdx !== undefined && r.lastHeroIdx !== null && r.lastHeroIdx !== '' && Number.isFinite(Number(r.lastHeroIdx))) ? Number(r.lastHeroIdx) : -1,
        lastHeroKey: String(r.lastHeroKey || ''),
        lastHeroName: String(r.lastHeroName || ''),
        rpgExp: Math.max(0, Math.floor(Number(r.rpgExp || 0))),
        rpgJobId: String(r.rpgJobId || 'novice'),
        diamonds: Math.max(0, Math.floor(Number(r.diamonds || 0))),
        ownedWeapons: Array.isArray(r.ownedWeapons) ? Array.from(new Set(r.ownedWeapons.filter(Boolean).map(String))) : [],
        equippedWeapon: String(r.equippedWeapon || ''),
        ownedArmors: Array.isArray(r.ownedArmors) ? Array.from(new Set(r.ownedArmors.filter(Boolean).map(String))) : [],
        equippedArmor: String(r.equippedArmor || ''),
        stageLockOverride: (r.stageLockOverride && typeof r.stageLockOverride === 'object' && Number(r.stageLockOverride.targetStage) >= 1)
          ? {
              targetStage: Math.max(1, Math.min(MAX_STAGE, Math.floor(Number(r.stageLockOverride.targetStage)))),
              updatedAt: Number(r.stageLockOverride.updatedAt || 0)
            }
          : null,
        updatedAt: Number(r.updatedAt || 0)
      };
    }

    function mergeWardrobeData(localRaw, cloudRaw) {
      const loc = normalizeWardrobeObj(localRaw);
      const cld = normalizeWardrobeObj(cloudRaw);
      const owned = Array.from(new Set([...loc.owned, ...cld.owned]));
      const claimedMissions = Array.from(new Set([...loc.claimedMissions, ...cld.claimedMissions]));
      const stats = {
        bootcampSaved: Math.max(loc.stats.bootcampSaved, cld.stats.bootcampSaved),
        coopWins: Math.max(loc.stats.coopWins, cld.stats.coopWins)
      };
      const useCloudEq = cld.updatedAt >= loc.updatedAt && (cld.updatedAt > 0 || Object.values(cld.equipped).some(Boolean));
      const baseEq = useCloudEq ? cld.equipped : loc.equipped;
      const equipped = {
        hat: owned.includes(baseEq.hat) ? baseEq.hat : '',
        back: owned.includes(baseEq.back) ? baseEq.back : '',
        aura: owned.includes(baseEq.aura) ? baseEq.aura : '',
        style: owned.includes(baseEq.style) ? baseEq.style : ''
      };
      const pickCloudHero = cld.lastHeroKey && (cld.updatedAt >= loc.updatedAt || !loc.lastHeroKey);
      return {
        owned,
        equipped,
        claimedMissions,
        stats,
        lastHeroIdx: pickCloudHero ? cld.lastHeroIdx : (loc.lastHeroKey ? loc.lastHeroIdx : cld.lastHeroIdx),
        lastHeroKey: pickCloudHero ? cld.lastHeroKey : (loc.lastHeroKey || cld.lastHeroKey || ''),
        lastHeroName: pickCloudHero ? cld.lastHeroName : (loc.lastHeroName || cld.lastHeroName || ''),
        rpgExp: Math.max(loc.rpgExp || 0, cld.rpgExp || 0),
        rpgJobId: (cld.updatedAt >= loc.updatedAt && cld.rpgJobId && cld.rpgJobId !== 'novice') ? cld.rpgJobId : (loc.rpgJobId || cld.rpgJobId || 'novice'),
        diamonds: (cld.updatedAt >= loc.updatedAt) ? Math.max(0, cld.diamonds || 0) : Math.max(0, loc.diamonds || 0),
        ownedWeapons: Array.from(new Set([...(loc.ownedWeapons || []), ...(cld.ownedWeapons || [])])),
        equippedWeapon: (() => {
          const mergedW = Array.from(new Set([...(loc.ownedWeapons || []), ...(cld.ownedWeapons || [])]));
          const cand = (cld.updatedAt >= loc.updatedAt && cld.equippedWeapon) ? cld.equippedWeapon : (loc.equippedWeapon || cld.equippedWeapon || '');
          return mergedW.includes(cand) ? cand : '';
        })(),
        ownedArmors: Array.from(new Set([...(loc.ownedArmors || []), ...(cld.ownedArmors || [])])),
        equippedArmor: (() => {
          const mergedA = Array.from(new Set([...(loc.ownedArmors || []), ...(cld.ownedArmors || [])]));
          const candA = (cld.updatedAt >= loc.updatedAt && cld.equippedArmor) ? cld.equippedArmor : (loc.equippedArmor || cld.equippedArmor || '');
          return mergedA.includes(candA) ? candA : '';
        })(),
        stageLockOverride: (() => {
          const lOv = loc.stageLockOverride;
          const cOv = cld.stageLockOverride;
          if (lOv && cOv) return (cOv.updatedAt >= lOv.updatedAt) ? cOv : lOv;
          return cOv || lOv || null;
        })(),
        updatedAt: Math.max(loc.updatedAt, cld.updatedAt, Date.now())
      };
    }

    function formatCosmeticIconsHtml(cosObj) {
      if (!cosObj || typeof cosObj !== 'object') return '';
      const icons = [];
      ['hat', 'back', 'aura', 'style'].forEach((sl) => {
        const cid = cosObj[sl];
        if (!cid) return;
        const def = COSMETIC_BY_ID[cid];
        if (def) icons.push(`<span title="${def.name}">${def.icon}</span>`);
      });
      return icons.length
        ? `<div style="display:flex;align-items:center;justify-content:center;gap:4px;font-size:14px;background:rgba(15,23,42,0.75);border:1px solid #475569;border-radius:999px;padding:1px 8px;">${icons.join('')}</div>`
        : '';
    }

    function getStudentWardrobe(stu = currentStudent) {
      const key = getStudentWardrobeKey(stu);
      const store = loadWardrobeStore();
      return normalizeWardrobeObj(store[key] || {});
    }

    let wardrobeCloudSynced = false;

    function updateWardrobeShortcutBadges() {
      const w = getStudentWardrobe();
      const eqIcons = [];
      ['hat', 'back', 'aura', 'style'].forEach((sl) => {
        const cid = w.equipped[sl];
        if (!cid) return;
        const def = COSMETIC_BY_ID[cid];
        if (def) eqIcons.push(def.icon);
      });
      const badgeTxt = eqIcons.length ? eqIcons.join('') : '未穿';
      const lobB = document.getElementById('tabWardrobeBadge');
      if (lobB) lobB.textContent = badgeTxt;
      const coopB = document.getElementById('coopWardrobeBadge');
      if (coopB) coopB.textContent = badgeTxt;
    }

    function pushWardrobeToCloud(wardrobe, stu = currentStudent) {
      const activeHeroObj = (typeof selectedHeroIdx === 'number' && HEROES[selectedHeroIdx]) ? HEROES[selectedHeroIdx] : null;
      const cleanW = normalizeWardrobeObj({
        ...wardrobe,
        lastHeroIdx: (wardrobe && wardrobe.lastHeroKey) ? wardrobe.lastHeroIdx : (activeHeroObj ? selectedHeroIdx : -1),
        lastHeroKey: (wardrobe && wardrobe.lastHeroKey) ? wardrobe.lastHeroKey : (activeHeroObj ? activeHeroObj.key : ''),
        lastHeroName: (wardrobe && wardrobe.lastHeroName) ? wardrobe.lastHeroName : (activeHeroObj ? activeHeroObj.name : ''),
        updatedAt: Date.now()
      });
      // 無論正式帳號或訪客，只要在連線待機室內換裝、升級或轉職就立刻同步給全隊看！
      if (onlineCoop.active && onlineCoop.memberRef) {
        const rpSync = (typeof getRpgLevelInfo === 'function' && typeof getRpgJobDef === 'function')
          ? (() => {
              const li = getRpgLevelInfo(cleanW.rpgExp || 0);
              const jd = getRpgJobDef(cleanW.rpgJobId || 'novice');
              return { rpgLevel: li.level, rpgJobId: jd.id, rpgJobName: `${jd.icon} ${jd.name}`, rpgJobIcon: jd.icon };
            })()
          : {};
        onlineCoop.memberRef.update({ cosmetics: cleanW.equipped, armorId: cleanW.equippedArmor || '', ...rpSync }).catch(() => {});
      }
      if (!stu || !stu.account || stu.account === 'guest' || isVipDemoAccount(stu)) return;
      try {
        if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
        if (onlineCoop.db) {
          const fbKey = sanitizeFirebaseKey(stu.account);
          onlineCoop.db.ref('wardrobes/' + fbKey).set(cleanW).then(() => {
            wardrobeCloudSynced = true;
          }).catch(() => {});
        }
      } catch (e) {}
    }

    async function pullWardrobeFromCloud(stu = currentStudent) {
      if (!stu || !stu.account || stu.account === 'guest' || isVipDemoAccount(stu)) return;
      try {
        if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
        if (!onlineCoop.db) return;
        const fbKey = sanitizeFirebaseKey(stu.account);
        const snap = await onlineCoop.db.ref('wardrobes/' + fbKey).once('value');
        const cloudVal = snap.val();
        const localVal = getStudentWardrobe(stu);
        if (cloudVal && typeof cloudVal === 'object') {
          const merged = mergeWardrobeData(localVal, cloudVal);
          saveStudentWardrobe(merged, stu, true);
          wardrobeCloudSynced = true;
          // 🔒 若老師後台曾調整此學生的解鎖關卡進度，立即從雲端強制同步並套用！
          if (merged.stageLockOverride && merged.stageLockOverride.targetStage >= 1) {
            const ov = merged.stageLockOverride;
            const targetSt = Math.max(1, Math.min(MAX_STAGE, Number(ov.targetStage || 1)));
            const changed = Number(stu.unlockedStage || 1) !== targetSt;
            const isNewNotify = ov.updatedAt > Number(stu._notifiedStageOverrideAt || 0);
            if (changed || isNewNotify) {
              stu.unlockedStage = targetSt;
              stu._notifiedStageOverrideAt = ov.updatedAt;
              if (typeof saveStudentSession === 'function') saveStudentSession(stu);
              if (isNewNotify && typeof showToast === 'function') {
                const stMeta = (typeof STAGE_META !== 'undefined' && STAGE_META[targetSt - 1]) ? STAGE_META[targetSt - 1] : null;
                const stLabel = stMeta ? `${stMeta.code} ${stMeta.name}` : `第 ${targetSt} 關`;
                showToast(`🔒 老師已將你的關卡進度調整為【${stLabel}】！`, 3600);
              }
            }
          }
          if (cloudVal.pendingGift && cloudVal.pendingGift.title) {
            const gInfo = cloudVal.pendingGift;
            onlineCoop.db.ref('wardrobes/' + fbKey + '/pendingGift').remove().catch(() => {});
            setTimeout(() => {
              if (typeof playSfx === 'function') playSfx('win');
              if (typeof showToast === 'function') {
                showToast(`🎁 老師親頒驚喜！獲得【${gInfo.title}】！`, 5000);
              }
              try {
                alert(`🎉 恭喜 ${stu.name || stu.account}！\n\n💌 ${gInfo.note || '老師獎勵你認真寫功課，表現超棒！'}\n\n🎁 你已獲得老師親頒傳說套裝：【${gInfo.title}】\n✨ 已自動放入你的「👕 造型衣櫃」，快穿上炫耀去闖關吧！`);
              } catch (e) {}
            }, 600);
          }
          if (merged.owned.length > (Array.isArray(cloudVal.owned) ? cloudVal.owned.length : 0) ||
              merged.claimedMissions.length > (Array.isArray(cloudVal.claimedMissions) ? cloudVal.claimedMissions.length : 0)) {
            onlineCoop.db.ref('wardrobes/' + fbKey).set(merged).catch(() => {});
          }
          if (typeof updateMissionBadgeUI === 'function') updateMissionBadgeUI();
          const shopModalEl = document.getElementById('shopModal');
          if (shopModalEl && shopModalEl.style.display === 'flex') {
            if (activeShopTab === 'wardrobe') renderWardrobePane();
            else if (activeShopTab === 'missions') renderMissionsPane();
          }
        } else if (localVal.owned.length > 0 || localVal.claimedMissions.length > 0) {
          pushWardrobeToCloud(localVal, stu);
        }
      } catch (e) {}
    }

    function saveStudentWardrobe(wardrobe, stu = currentStudent, skipCloudPush = false) {
      const key = getStudentWardrobeKey(stu);
      const normalized = normalizeWardrobeObj({ ...wardrobe, updatedAt: Date.now() });
      const store = loadWardrobeStore();
      store[key] = normalized;
      saveWardrobeStore(store);
      if (stu) {
        stu.ownedCosmetics = normalized.owned.slice();
        stu.equippedCosmetics = { ...normalized.equipped };
      }
      updateWardrobeShortcutBadges();
      if (typeof renderHeroShowcase === 'function') renderHeroShowcase();
      if (!skipCloudPush) {
        pushWardrobeToCloud(normalized, stu);
      }
    }

    function getMissionEvalContext() {
      const stu = currentStudent || {};
      const stStars = (stu.stageStars && typeof stu.stageStars === 'object') ? stu.stageStars : {};
      const vals = Object.entries(stStars);
      let clearedCount = 0, fiveStarCount = 0, clearedMaxStage = 0;
      for (const [k, v] of vals) {
        const st = Number(k);
        const sv = Number(v || 0);
        if (sv > 0) {
          clearedCount++;
          if (st > clearedMaxStage) clearedMaxStage = st;
        }
        if (sv >= 5) fiveStarCount++;
      }
      const totalStars = sumStudentStars(stStars);
      const totalQ = Number(stu.totalQ || 0);
      const correctQ = Number(stu.correctQ || 0);
      const accuracy = stu.accuracy !== undefined ? Number(stu.accuracy || 0) : (totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0);
      const w = getStudentWardrobe(stu);
      return {
        clearedCount,
        fiveStarCount,
        clearedMaxStage,
        totalStars,
        totalQ,
        correctQ,
        accuracy,
        bootcampSaved: Number(w.stats.bootcampSaved || 0),
        coopWins: Number(w.stats.coopWins || 0)
      };
    }

    function countClaimableMissions() {
      const w = getStudentWardrobe();
      const ctxInfo = getMissionEvalContext();
      let cnt = 0;
      for (const m of COSMETIC_MISSIONS) {
        if (w.claimedMissions.includes(m.id)) continue;
        const p = m.getProgress(ctxInfo);
        if (p.cur >= p.max) cnt++;
      }
      return cnt;
    }
    let rainbowBridges = [];
    let miniBots = [];
    let checkpoints = [];
    let activeCheckpoint = null;
    let movingPlatforms = [];
    let springs = [];
    let currentStage = 1; // 1: 校園操場, 2: 地下秘道（World 1-2）
    let inUndergroundSection = false;
    let inUnderwaterSection = false;
    let w2_2Corals = [];
    let waterBubbles = [];
    let w2_2BossSummonTimer = 0;
    let w2_3FishTimer = 0;
    let w2_3BossFishTimer = 0;
    let w2_3ShieldBreakTimer = 0;
    let w2_3ActiveCannonIdx = 1;
    let w2_3CannonBlocks = [];
    let lavaJumpers = [];
    let w2_4AxeLocks = 0;
    let w2_4SealBlocks = [];
    let w2_4FreezeTimer = 0;
    let w3_1RevealBlocks = [];
    let w3_1ClonePhase = false;
    let w3_1CloneTriggers = [];
    let w3_2StarBlock = null;
    let w3_2StarCooldown = 0;
    let w3_2KoopaDropTimer = 0;
    let w3_2ChargeTimer = 0;
    let w3_2ChargeWindup = 0;
    let w3_2Charging = 0;
    let w3_2ChargeDir = -1;
    let balanceLifts = [];
    let w3_3BossScale = null;
    let w3_3WeightBlocks = [];
    let w3_3TrialActive = false;
    let w3_3BossSide = 1; // 0: left pan, 1: right pan
    let w3_3TrialTriggers = [];
    let w3_3RedKoopaTimer = 0;
    let w3_4FireWallLocks = 0;
    let w3_4FrostBlocks = [];
    let w3_4FrostTimer = 0;
    let w4_1LakituRespawn = 0;
    let w4_1LightningBlocks = [];
    let w4_1GroundedTimer = 0;
    let w4_1BossDropTimer = 0;
    let w4_1LightningFx = { timer: 0, x: 0 };
    let w4_2WarpPipes = [];
    let w4_2JamBlocks = [];
    let w4_2WarpTimer = 0;
    let w4_2WarnTimer = 0;
    let w4_2TargetPipeIdx = 1;
    let w4_2ArmorBreakTimer = 0;
    let w4_3FanBlocks = [];
    let w4_3GoldMushroomTimer = 0;
    let w4_3SporeTimer = 0;
    let w4_3WindFxTimer = 0;
    let w4_4IllusionLocks = 0;
    let w4_4RuneBlocks = [];
    let w4_4SwapTimer = 0;
    let w4_4Maze1Loops = 0;
    let w4_4Maze2Loops = 0;
    let billBlasters = [];
    let bulletBills = [];
    let w5_1RadarBlocks = [];
    let w5_1ArmorBreakTimer = 0;
    let w5_1RadarFxTimer = 0;
    let w5_2SlamBlocks = [];
    let w5_2SlamTimer = 0;
    let w5_2SlamFxTimer = 0;
    let w5_2BossHammerCd = 0;
    let w5_2BossDeckTimer = 0;
    let w5_3SkyBillTimer = 0;
    let w5_3BeaconBlocks = [];
    let w5_3WindBreakTimer = 0;
    let w5_3BeaconFxTimer = 0;
    let w5_3BossBillTimer = 0;
    let w5_4ClockBlocks = [];
    let w5_4ReverseTimer = 0;
    let w5_4OverdriveTimer = 0;
    let w5_4AxeLocks = 0;
    let w5_4ClockHitCd = 0;
    let w6_1MirrorBlocks = [];
    let w6_1SpotlightTimer = 0;
    let w6_1ScanAngle = 0;
    let w6_1ScanPenaltyCd = 0;
    let w6_1FreezePraiseCd = 0;
    let w6_1SpinyTimer = 0;
    let w6_1DawnFxTimer = 0;
    let w6_2BossPipes = [];
    let w6_2ValveBlocks = [];
    let w6_2FlushTimer = 0;
    let w6_2GeyserFxTimer = 0;
    let w6_2PopTimer = 0;
    let w6_2WarnTimer = 0;
    let w6_2ActivePipeIdx = 2;
    let w6_3SkyBillTimer = 0;
    let w6_3BossBillTimer = 0;
    let w6_3CoilBlocks = [];
    let w6_3OverloadTimer = 0;
    let w6_3BoltFx = { timer: 0, x: 7930 };
    let w6_3SlamTimer = 0;
    let w6_3BossAirSlam = false;
    let w6_4AnvilBlocks = [];
    let w6_4MagnetTimer = 0;
    let w6_4AxeLocks = 0;
    let w6_4HammerCd = 0;
    let w6_4AnvilFx = { timer: 0, x: 7930 };
    let w7_1BellBlocks = [];
    let w7_1LightState = 'green'; // 'green' | 'yellow' | 'red'
    let w7_1LightTimer = 0;
    let w7_1LightWarn = 0;
    let w7_1BreakTimer = 0;
    let w7_1BellFxTimer = 0;
    let w7_1RedPenaltyCd = 0;
    let w7_1RedPraiseCd = 0;
    let w7_1HammerCd = 0;
    let w7_2SonarBlocks = [];
    let w7_2TideDir = -1;
    let w7_2TideTimer = 0;
    let w7_2BubbleCd = 0;
    let w7_2BreakTimer = 0;
    let w7_2SonarFxTimer = 0;
    let w7_2MinionCd = 0;
    let w7_3NetBlocks = [];
    let w7_3FishTimer = 0;
    let w7_3BossFishTimer = 0;
    let w7_3GoldFishTimer = 0;
    let w7_3BreakTimer = 0;
    let w7_3NetFxTimer = 0;
    let w7_3WaveCd = 0;
    let w7_4CompassBlocks = [];
    let w7_4AxeLocks = 0;
    let w7_4CompassStep = 0;
    let w7_4BreakTimer = 0;
    let w7_4CompassFxTimer = 0;
    let w7_4GeyserCd = 0;
    let w7_4Geysers = [];
    let w7_4HammerCd = 0;
    let w7_4Maze1Loops = 0;
    let w7_4Maze2Loops = 0;
    let w8_1LightState = 'green';   // 'green' | 'yellow' | 'red'
    let w8_1LightTimer = 6.0;
    let w8_1RedViolated = false;
    let w8_1ViolationCd = 0;
    let w8_1RedScanFlash = 0;
    let w8_1HammerCd = 2.0;
    let w8_1WaveCd = 3.2;
    let w8_2CloudMode = true;
    let w8_2GroundTimer = 0;
    let w8_2DropCd = 1.8;
    let w8_2DropCount = 0;
    let w8_2Balls = [];
    let w8_2SpikeFxTimer = 0;
    let w8_3BreakTimer = 0;
    let w8_3HammerCd = 1.6;
    let w8_3ThrowCount = 0;
    let w8_3TierJumpCd = 3.2;
    let w8_3BossTier = 1; // 1 = 下層紅磚, 2 = 上層紅磚
    let w8_3GoldHammers = [];
    let w8_3HomerunFxTimer = 0;
    let w8_4Crystals = [];
    let w8_4AxeLocks = 3;
    let w8_4ActiveCrystalIdx = 0;
    let w8_4BreakTimer = 0;
    let w8_4FloodMode = false;
    let w8_4FloodTimer = 8.0;
    let w8_4AssistFxTimer = 0;
    let w8_4AssistX = 7600;
    let w8_4BossAtkCd = 1.6;
    let w8_4MazeLoops = 0;
    let w9_1TopPipes = [];
    let w9_1BotPipes = [];
    let w9_1BossPipeIdx = 0;
    let w9_1BossOnTop = true;
    let w9_1WarpTimer = 3.8;
    let w9_1BreakTimer = 0;
    let w9_1CurrentDir = 0;
    let w9_1CurrentTimer = 4.0;
    let w9_1JetFx = null;
    let w9_1AtkCd = 1.5;
    let w9_2Phase = 'idle';        // 'idle' | 'charge' | 'fire' | 'reflected'
    let w9_2PhaseTimer = 2.0;
    let w9_2LaserLane = 0;         // 0 = 上航道 (y=215), 1 = 下航道 (y=395)
    let w9_2MirrorActive = false;
    let w9_2MirrorX = 7680;
    let w9_2MirrorY = 215;
    let w9_2BreakTimer = 0;
    let w9_2ReflectFxTimer = 0;
    let w9_2OrbCd = 1.8;
    let w9_3BreakTimer = 0;
    let w9_3OrbActive = false;
    let w9_3OrbX = 8160;
    let w9_3OrbY = 155;
    let w9_3OrbCd = 1.5;
    let w9_3DunkFxTimer = 0;
    let w9_3DunkX = 8160;
    let w9_3AtkCd = 1.55;
    let w9_4TideState = 'calm';    // 'calm' | 'rising' | 'frozen'
    let w9_4TideTimer = 2.8;
    let w9_4LavaY = 640;           // 漲潮熔岩液面 Y（越低代表漲得越高）
    let w9_4FreezeTimer = 0;       // 極凍冰封倒數（4.6s）
    let w9_4CryoFxTimer = 0;       // 急凍水柱全場閃冰特效
    let w9_4GateActive = false;
    let w9_4GateSide = 0;          // 0=左高台(7650), 1=右高台(8180)
    let w9_4GateX = 7650;
    let w9_4GateY = 265;
    let w9_4AtkCd = 1.45;
    let contraState = {
      active: false,
      weapon: 'N',      // 'N'標準 | 'M'機槍 | 'S'五向散彈 | 'L'貫穿雷射
      rapid: false,     // 'R' 射速加倍
      capsules: [],
      pickups: [],
      turrets: [],
      bridges: [],
      wallBoss: null,
      securityGates: [],
      shockFloors: [],
      baseCoreBoss: null,
      boulderSpawners: [],
      boulders: [],
      waterfallBoss: null,
      alienPods: [],
      alienHeartBoss: null,
      cutscene104: null,
      wallCleared: false,
      clearTimer: 0
    };
    let ceilingBlocks = [];
    let piranhaPlants = [];
    let elevators = [];
    let exitPipe = null;
    let secretRoofWarp = null;
    let bossPhase2 = false;
    let bossReviveUsed = false;
    let contraRoadReviveUsed = false;
    let contraRoadReviveFails = 0;
    const CONTRA_ROAD_REVIVE_MAX_FAILS = 3;      // 第 10 章起路上答題復活：最多答錯 3 次
    const CONTRA_ROAD_REVIVE_PENALTY_PCT = 15;   // 每答錯 1 次復活血量比例遞減 15%
    let bossSummonCd = 0;
    let bossUltsRemaining = 1;
    let bossUltNextHp = 6;
    let activeBossUltType = 1;
    let bossSupply20Spawned = false;
    let bossSupply10Spawned = false;
    let bonusRoom = { active: false, timer: 0, coins: [], qblock: null, returnX: 0, returnY: 0, pipeRef: null };
    let bossRef = null;

    // 特殊道具全場限量（長大向日葵 2 次、火焰花 1 次）
    let sunflowerSpawnsLeft = 2;
    let fireFlowerSpawnsLeft = 1;

    // 關卡陣列
    let pits = [];
    let platforms = [];
    let blocks = [];
    let pipes = [];
    let stairs = [];
    let coins = [];
    let enemies = [];
    let powerups = [];
    let projectiles = [];
    let bossAttacks = [];
    let shockwaves = [];
    let particles = [];
    let floatTexts = [];

    // 主角大招特寫
    const cutIn = { active: false, timer: 0, duration: 1.45, petals: [], actor: null };

    // 大魔王競技場鎖定與終極大招狀態
    let bossArenaLocked = false;
    let bossIntroDone = false;
    let bossIntroTimer = 0;
    let bossFightTimer = 0;
    let bossUltUsed = false;
    const bossCutIn = { active: false, timer: 0, duration: 1.9 };

    // 問答狀態
    let activeQuiz = null; // { q, a, b, ans, subject, source, blockRef, actor }

    // 終點拉國旗通關動畫狀態
    const flagAnim = {
      active: false,
      phase: 'slide', // slide | walk | fireworks
      flagY: 165,
      timer: 0,
      fwTimer: 0
    };

    // 20 人槽位配色與初始位置（主線 2~4 人組隊、派對小遊戲最高支援 20 人全班大亂鬥）
    const PLAYER_SLOT_META = (() => {
      const palette = [
        { color: '#0284c7', icon: '🔵' }, { color: '#db2777', icon: '🩷' },
        { color: '#16a34a', icon: '🟢' }, { color: '#d97706', icon: '🟡' },
        { color: '#7c3aed', icon: '🟣' }, { color: '#ea580c', icon: '🟠' },
        { color: '#0d9488', icon: '🩵' }, { color: '#e11d48', icon: '🔴' },
        { color: '#4f46e5', icon: '🔷' }, { color: '#65a30d', icon: '🍏' }
      ];
      const baseSpawn = [165, 125, 85, 45];
      return Array.from({ length: 20 }, (_, i) => {
        const pal = palette[i % palette.length];
        return {
          label: `${i + 1}P`,
          color: pal.color,
          icon: pal.icon,
          spawnX: i < 4 ? baseSpawn[i] : (60 + ((i - 4) % 8) * 32)
        };
      });
    })();

    // 20 人鍵盤與搖桿輸入槽位（避免第 5~20 位玩家操作時索引越界）
    const playerKeys = Array.from({ length: 20 }, () => ({ left: false, right: false, up: false, down: false, attack: false }));
    const joyInputs = Array.from({ length: 20 }, () => ({ active: false, x: 0, y: 0, upTriggered: false }));

    let toastTimer = null;
    function showToast(msg, duration = 2600) {
      const box = document.getElementById('toastBox');
      if (!box) return;
      box.textContent = msg;
      box.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => box.classList.remove('show'), duration);
    }


    /* ================================================================
       動作 RPG 戰鬥核心：12 英雄與全敵人 HP / ATK / DEF / 暴擊數值系統
       ================================================================ */
    const HERO_RPG_BASE = {
      hero1:  { hp: 110, atk: 18, def: 6,  crit: 12 },
      hero2:  { hp: 100, atk: 21, def: 5,  crit: 16 },
      hero3:  { hp: 110, atk: 17, def: 7,  crit: 14 },
      hero4:  { hp: 95,  atk: 23, def: 5,  crit: 18 },
      hero5:  { hp: 105, atk: 19, def: 6,  crit: 15 },
      hero6:  { hp: 105, atk: 18, def: 7,  crit: 12 },
      hero7:  { hp: 105, atk: 18, def: 6,  crit: 15 },
      hero8:  { hp: 130, atk: 16, def: 10, crit: 10 },
      hero9:  { hp: 115, atk: 21, def: 8,  crit: 15 },
      hero10: { hp: 115, atk: 22, def: 8,  crit: 16 },
      hero11: { hp: 120, atk: 23, def: 9,  crit: 18 },
      hero12: { hp: 120, atk: 24, def: 9,  crit: 20 },
      hero13: { hp: 118, atk: 24, def: 9,  crit: 22 },
      hero14: { hp: 120, atk: 25, def: 9,  crit: 24 },
      hero15: { hp: 130, atk: 27, def: 10, crit: 25 }
    };

    let meleeSlashes = [];

    function getHeroBaseRpgStats(heroOrKey) {
      const key = typeof heroOrKey === 'string' ? heroOrKey : (heroOrKey && heroOrKey.key ? heroOrKey.key : 'hero1');
      return HERO_RPG_BASE[key] || { hp: 105, atk: 18, def: 6, crit: 12 };
    }

    function getCosmeticBonuses(cosObj) {
      const sum = { hp: 0, atk: 0, def: 0, crit: 0, spd: 0, jump: 0, quizEnergy: 0, allPct: 0, regen: 0, xmasCount: 0, phoenixCount: 0, passives: [] };
      if (!cosObj || typeof cosObj !== 'object') return sum;
      ['hat', 'back', 'aura', 'style'].forEach((sl) => {
        const cid = cosObj[sl];
        if (!cid) return;
        const it = COSMETIC_BY_ID[cid];
        if (!it || !it.bonus) return;
        const b = it.bonus;
        if (b.hp) sum.hp += b.hp;
        if (b.atk) sum.atk += b.atk;
        if (b.def) sum.def += b.def;
        if (b.crit) sum.crit += b.crit;
        if (b.spd) sum.spd += b.spd;
        if (b.jump) sum.jump += b.jump;
        if (b.quizEnergy) sum.quizEnergy += b.quizEnergy;
        if (b.allPct) sum.allPct += b.allPct;
        if (b.regen) sum.regen += b.regen;
        if (it.setId === 'xmas') sum.xmasCount++;
        if (it.setId === 'phoenix') sum.phoenixCount++;
        if (it.passiveLabel) sum.passives.push(it.passiveLabel);
      });
      // 🎄 聖誕套裝共鳴（2件祝福 / 4件聖誕奇蹟全套）
      if (sum.xmasCount >= 2) {
        sum.hp += 25;
        sum.atk += 5;
        sum.def += 5;
        sum.passives.push('🎄聖誕共鳴2件');
      }
      if (sum.xmasCount >= 4) {
        sum.hp += 35;
        sum.atk += 7;
        sum.def += 5;
        sum.crit += 10;
        sum.spd += 20;
        sum.passives.push('🌟聖誕奇蹟4件全套');
      }
      // 🔥 彩虹鳳凰絕版套裝共鳴（2件烈焰祝福 / 4件彩虹鳳凰涅槃全套）
      if (sum.phoenixCount >= 2) {
        sum.hp += 35;
        sum.atk += 8;
        sum.def += 6;
        sum.passives.push('🔥鳳凰共鳴2件');
      }
      if (sum.phoenixCount >= 4) {
        sum.hp += 50;
        sum.atk += 12;
        sum.def += 8;
        sum.crit += 14;
        sum.spd += 24;
        sum.passives.push('🦅彩虹鳳凰涅槃4件全套');
      }
      return sum;
    }

    function formatCosmeticBonusTagsHtml(it) {
      if (!it || !it.bonus) return '';
      const b = it.bonus;
      const tags = [];
      if (b.hp) tags.push(`<span class="cos-stat-tag">❤️+${b.hp}</span>`);
      if (b.atk) tags.push(`<span class="cos-stat-tag">⚔️+${b.atk}</span>`);
      if (b.def) tags.push(`<span class="cos-stat-tag">🛡️+${b.def}</span>`);
      if (b.crit) tags.push(`<span class="cos-stat-tag">💥+${b.crit}%</span>`);
      if (b.spd) tags.push(`<span class="cos-stat-tag">⚡+${b.spd}</span>`);
      if (b.jump) tags.push(`<span class="cos-stat-tag">🦘+${b.jump}</span>`);
      if (it.passiveLabel) tags.push(`<span class="cos-stat-tag passive">${it.passiveLabel}</span>`);
      return tags.length ? `<div class="cos-stat-badges">${tags.join('')}</div>` : '';
    }


    /* ================================================================
       第一階段：主角 RPG 經驗值（EXP）與升級系統（Lv.1 ~ Lv.50，耐玩成長曲線＋本機／雲端自動同步）
       ================================================================ */
    const RPG_MAX_LEVEL = 50;
    let _lastExpCloudSyncTs = 0;

    function getRpgExpForLevel(lv) {
      const l = Math.max(1, Math.floor(Number(lv) || 1));
      // 慢節奏耐玩曲線：Lv.1→2 需 150 EXP、Lv.5→6 需 805 EXP、Lv.10→11 需 2,117 EXP
      return Math.round(150 + (l - 1) * 85 + Math.pow(l - 1, 1.65) * 32);
    }

    function getRpgLevelInfo(totalExp = 0) {
      const safeExp = Math.max(0, Math.floor(Number(totalExp) || 0));
      let lv = 1;
      let rem = safeExp;
      while (lv < RPG_MAX_LEVEL) {
        const need = getRpgExpForLevel(lv);
        if (rem >= need) {
          rem -= need;
          lv++;
        } else {
          break;
        }
      }
      const isMax = lv >= RPG_MAX_LEVEL;
      const nextExp = isMax ? getRpgExpForLevel(RPG_MAX_LEVEL - 1) : getRpgExpForLevel(lv);
      const curExp = isMax ? nextExp : rem;
      const pct = isMax ? 100 : Math.max(0, Math.min(100, Math.round((curExp / Math.max(1, nextExp)) * 100)));
      const jobTier = lv >= 40 ? 3 : (lv >= 25 ? 2 : (lv >= 10 ? 1 : 0));
      const nextMilestone = lv < 10 ? `Lv.10 解鎖 1 轉` : (lv < 25 ? `Lv.25 解鎖 2 轉` : (lv < 40 ? `Lv.40 解鎖 3 轉` : `🌟 已達傳說三轉資格`));
      return {
        level: lv,
        totalExp: safeExp,
        curExp,
        nextExp,
        pct,
        isMax,
        jobTier,
        nextMilestone
      };
    }

    function getRpgLevelBonuses(level = 1, isPkFairMode = false) {
      const lvDiff = Math.max(0, Math.floor(Number(level) || 1) - 1);
      const scale = isPkFairMode ? 0.2 : 1.0; // 雙人 PK 壓縮等級差距至 20%，維持公平競技！
      return {
        hp: Math.round(lvDiff * 10 * scale),
        atk: Math.round(lvDiff * 1.4 * scale),
        def: Math.round(lvDiff * 0.9 * scale),
        crit: Math.min(20, Math.floor((lvDiff / 3) * scale))
      };
    }


    /* ================================================================
       第二階段：轉職殿堂（四大職業流派 × 3 階段轉職：Lv.10 / Lv.25 / Lv.40 與專屬被動技能）
       ================================================================ */
    const RPG_JOB_SWITCH_COST = 500;
    const RPG_JOB_BRANCHES = [
      { key: 'berserker', title: '⚔️ 狂戰系', color: '#f87171', subtitle: '極致暴擊・吸血強攻' },
      { key: 'paladin',   title: '🛡️ 騎士系', color: '#60a5fa', subtitle: '厚血防禦・聖光回血' },
      { key: 'mage',      title: '🔮 魔導系', color: '#c084fc', subtitle: '雙發連射・高速集氣' },
      { key: 'ranger',    title: '⚡ 遊俠系', color: '#4ade80', subtitle: '極速跳躍・幻影閃避' }
    ];

    const RPG_JOBS = {
      novice: {
        id: 'novice', branch: 'novice', tier: 0, reqLv: 1,
        icon: '🌱', name: '見習英雄',
        hp: 0, atk: 0, def: 0, crit: 0, spd: 0, jump: 0, regen: 0, allPct: 0, quizEnergy: 0,
        critMult: 1.55, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 0,
        passiveName: '向日葵初心',
        passiveDesc: '達到 Lv.10 即可免費進入四大流派 1 轉！'
      },
      // ⚔️ 狂戰系
      berserker: {
        id: 'berserker', branch: 'berserker', tier: 1, reqLv: 10,
        icon: '⚔️', name: '狂戰勇者',
        hp: 30, atk: 14, def: 2, crit: 8, spd: 0, jump: 0, regen: 0, allPct: 0, quizEnergy: 0,
        critMult: 1.85, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 0,
        passiveName: '狂戰血性',
        passiveDesc: '暴擊傷害倍率提升至 1.85 倍（一般為 1.55 倍）。'
      },
      flame_warlord: {
        id: 'flame_warlord', branch: 'berserker', tier: 2, reqLv: 25,
        icon: '🔥', name: '烈焰戰神',
        hp: 70, atk: 32, def: 5, crit: 14, spd: 12, jump: 0, regen: 0, allPct: 0, quizEnergy: 0,
        critMult: 2.00, critHeal: 8, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 0,
        passiveName: '烈焰嗜血',
        passiveDesc: '暴擊傷害 2.0 倍，且每次暴擊立刻回復 8 點生命！'
      },
      war_god: {
        id: 'war_god', branch: 'berserker', tier: 3, reqLv: 40,
        icon: '👑', name: '太陽戰神',
        hp: 130, atk: 58, def: 10, crit: 20, spd: 20, jump: 0, regen: 0, allPct: 8, quizEnergy: 10,
        critMult: 2.15, critHeal: 14, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 0,
        passiveName: '戰神降臨',
        passiveDesc: '暴擊傷害 2.15 倍＋暴擊吸血 14 點＋全能力再 +8%！'
      },
      // 🛡️ 騎士系
      paladin: {
        id: 'paladin', branch: 'paladin', tier: 1, reqLv: 10,
        icon: '🛡️', name: '聖光騎士',
        hp: 80, atk: 5, def: 12, crit: 0, spd: 0, jump: 0, regen: 4, allPct: 0, quizEnergy: 0,
        critMult: 1.55, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 0,
        passiveName: '聖光庇佑',
        passiveDesc: '戰鬥中每 5 秒自動回復 4 點生命值。'
      },
      temple_guardian: {
        id: 'temple_guardian', branch: 'paladin', tier: 2, reqLv: 25,
        icon: '⚜️', name: '聖殿守護者',
        hp: 180, atk: 12, def: 26, crit: 0, spd: 0, jump: 0, regen: 9, allPct: 0, quizEnergy: 0,
        critMult: 1.55, critHeal: 0, dmgReducePct: 15, dodgePct: 0, doubleShotPct: 0,
        passiveName: '聖殿神盾',
        passiveDesc: '每 5 秒回血 9 點，且受到怪物傷害直接減免 15%！'
      },
      solar_paladin: {
        id: 'solar_paladin', branch: 'paladin', tier: 3, reqLv: 40,
        icon: '☀️', name: '太陽聖騎士',
        hp: 320, atk: 24, def: 45, crit: 5, spd: 0, jump: 0, regen: 16, allPct: 8, quizEnergy: 0,
        critMult: 1.55, critHeal: 0, dmgReducePct: 22, dodgePct: 0, doubleShotPct: 0,
        passiveName: '不滅聖光',
        passiveDesc: '每 5 秒回血 16 點＋受傷減免 22%＋全能力再 +8%！'
      },
      // 🔮 魔導系
      mage: {
        id: 'mage', branch: 'mage', tier: 1, reqLv: 10,
        icon: '🔮', name: '星光魔導',
        hp: 25, atk: 11, def: 4, crit: 6, spd: 0, jump: 0, regen: 0, allPct: 0, quizEnergy: 15,
        critMult: 1.55, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 15,
        passiveName: '星光魔力',
        passiveDesc: '答題與打怪集氣加速＋火焰花遠程 15% 機率雙發連射！'
      },
      galaxy_archmage: {
        id: 'galaxy_archmage', branch: 'mage', tier: 2, reqLv: 25,
        icon: '🌟', name: '銀河大魔導',
        hp: 60, atk: 26, def: 9, crit: 11, spd: 0, jump: 0, regen: 0, allPct: 0, quizEnergy: 25,
        critMult: 1.65, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 30,
        passiveName: '星河連發',
        passiveDesc: '高速集氣＋火焰花遠程攻擊 30% 機率觸發雙發連射！'
      },
      astral_sage: {
        id: 'astral_sage', branch: 'mage', tier: 3, reqLv: 40,
        icon: '🌌', name: '太陽星辰賢者',
        hp: 110, atk: 46, def: 16, crit: 16, spd: 0, jump: 0, regen: 0, allPct: 8, quizEnergy: 35,
        critMult: 1.75, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 45,
        passiveName: '星辰奧義',
        passiveDesc: '火焰花遠程 45% 機率雙發連射＋超高速集氣＋全能力 +8%！'
      },
      // ⚡ 遊俠系
      ranger: {
        id: 'ranger', branch: 'ranger', tier: 1, reqLv: 10,
        icon: '⚡', name: '疾風遊俠',
        hp: 35, atk: 9, def: 4, crit: 7, spd: 42, jump: 42, regen: 0, allPct: 0, quizEnergy: 0,
        critMult: 1.55, critHeal: 0, dmgReducePct: 0, dodgePct: 10, doubleShotPct: 0,
        passiveName: '疾風步伐',
        passiveDesc: '移動速度與跳躍力大幅強化＋受擊 10% 機率閃避無傷！'
      },
      sonic_shadow: {
        id: 'sonic_shadow', branch: 'ranger', tier: 2, reqLv: 25,
        icon: '🌪️', name: '音速影武者',
        hp: 75, atk: 22, def: 9, crit: 13, spd: 68, jump: 65, regen: 0, allPct: 0, quizEnergy: 0,
        critMult: 1.65, critHeal: 0, dmgReducePct: 0, dodgePct: 18, doubleShotPct: 0,
        passiveName: '幻影閃避',
        passiveDesc: '極速奔跑跳躍＋受擊時 18% 機率幻影閃避完全無傷！'
      },
      solar_wind: {
        id: 'solar_wind', branch: 'ranger', tier: 3, reqLv: 40,
        icon: '🦅', name: '太陽追風聖者',
        hp: 130, atk: 40, def: 16, crit: 18, spd: 92, jump: 85, regen: 0, allPct: 8, quizEnergy: 0,
        critMult: 1.75, critHeal: 0, dmgReducePct: 0, dodgePct: 26, doubleShotPct: 0,
        passiveName: '風神領域',
        passiveDesc: '受擊 26% 機率風神閃避無傷＋極限跑跳＋全能力 +8%！'
      }
    };

    function getRpgJobDef(jobId = 'novice') {
      return RPG_JOBS[jobId] || RPG_JOBS.novice;
    }

    function getRpgJobBonuses(jobId = 'novice', isPkFairMode = false) {
      const j = getRpgJobDef(jobId);
      const s = isPkFairMode ? 0.25 : 1.0; // PK 擂台一樣維持公平壓縮，保留流派特色不秒殺
      return {
        hp: Math.round((j.hp || 0) * s),
        atk: Math.round((j.atk || 0) * s),
        def: Math.round((j.def || 0) * s),
        crit: Math.round((j.crit || 0) * s),
        spd: Math.round((j.spd || 0) * (isPkFairMode ? 0.45 : 1.0)),
        jump: Math.round((j.jump || 0) * (isPkFairMode ? 0.45 : 1.0)),
        regen: isPkFairMode ? 0 : (j.regen || 0),
        allPct: isPkFairMode ? 0 : (j.allPct || 0),
        quizEnergy: j.quizEnergy || 0,
        critMult: isPkFairMode ? 1.55 : (j.critMult || 1.55),
        critHeal: isPkFairMode ? 0 : (j.critHeal || 0),
        dmgReducePct: isPkFairMode ? 0 : (j.dmgReducePct || 0),
        dodgePct: isPkFairMode ? 0 : (j.dodgePct || 0),
        doubleShotPct: isPkFairMode ? 0 : (j.doubleShotPct || 0)
      };
    }

    function advanceStudentJob(targetJobId, stu = currentStudent) {
      const target = RPG_JOBS[targetJobId];
      if (!target || target.tier === 0) return { ok: false, msg: '無效的職業目標。' };
      const w = getStudentWardrobe(stu);
      const lvInfo = getRpgLevelInfo(w.rpgExp || 0);
      const curJob = getRpgJobDef(w.rpgJobId || 'novice');

      if (lvInfo.level < target.reqLv) {
        return { ok: false, msg: `需要達到 Lv.${target.reqLv} 才能轉職為「${target.icon} ${target.name}」！` };
      }
      if (curJob.id === target.id) {
        return { ok: false, msg: `你目前已經是「${target.icon} ${target.name}」囉！` };
      }

      // 首次轉職或同流派往上進階免費；切換不同職業流派收取 500 金幣（VIP 體驗帳號免費）
      const isBranchSwitch = (curJob.branch !== 'novice' && curJob.branch !== target.branch);
      const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu));
      const cost = (isBranchSwitch && !isVip) ? RPG_JOB_SWITCH_COST : 0;

      if (cost > 0) {
        const bal = Math.max(0, Number((stu && stu.bankCoins) || 0));
        if (bal < cost) {
          return { ok: false, msg: `切換職業流派需要 ${cost} 金幣，目前餘額不足（剩餘 ${bal} 幣）！` };
        }
        if (stu) {
          stu.bankCoins = bal - cost;
          if (typeof saveStudentSession === 'function') saveStudentSession(stu);
        }
      }

      const key = getStudentWardrobeKey(stu);
      const normalized = normalizeWardrobeObj({ ...w, rpgJobId: target.id, updatedAt: Date.now() });
      const store = loadWardrobeStore();
      store[key] = normalized;
      saveWardrobeStore(store);
      pushWardrobeToCloud(normalized, stu);

      if (typeof playSfx === 'function') playSfx('ult');
      if (typeof renderStudentUI === 'function') renderStudentUI();
      if (typeof renderHeroShowcase === 'function') renderHeroShowcase();
      if (typeof showToast === 'function') {
        const costTxt = cost > 0 ? `（消耗 ${cost} 金幣轉換流派）` : '（免費進階！）';
        showToast(`🏛️ 轉職成功！恭喜成為【${target.icon} ${target.name}】，專屬被動「${target.passiveName}」已啟動！${costTxt}`, 3600);
      }
      return { ok: true, job: target, cost };
    }


    /* ================================================================
       💎 向日葵鑽石（特殊貨幣）與「⚔️ 派對專屬神兵」系統
       ================================================================ */
    const PARTY_WEAPONS = [
      {
        id: 'wpn_sun_sword',
        icon: '🗡️',
        name: '太陽神光劍',
        price: 5,
        color: '#facc15',
        bossDesc: '派對大魔王（Stage 105）所有傷害 +20%',
        pkDesc: '雙人 PK 擂台普攻／波動拳／昇龍拳傷害 +8%（附金色光粒）',
        pinataDmgMult: 1.20,
        pinataInitEnergy: 0,
        pinataAoeShield: false,
        pkDmgMult: 1.08,
        pkDefMult: 1.0,
        pkHadouCdBonus: 0,
        pkEnergyMult: 1.0,
        pkWinCoinBonus: 0
      },
      {
        id: 'wpn_aegis_shield',
        icon: '🛡️',
        name: '霸王免傷盾',
        price: 6,
        color: '#38bdf8',
        bossDesc: '派對大魔王每場免費完美抵擋 1 次「紅圈怒氣爆震」不扣血不炸飛！',
        pkDesc: '雙人 PK 擂台受擊傷害減免 8%',
        pinataDmgMult: 1.0,
        pinataInitEnergy: 0,
        pinataAoeShield: true,
        pkDmgMult: 1.0,
        pkDefMult: 0.92,
        pkHadouCdBonus: 0,
        pkEnergyMult: 1.0,
        pkWinCoinBonus: 0
      },
      {
        id: 'wpn_thunder_staff',
        icon: '⚡',
        name: '雷霆蓄能杖',
        price: 6,
        color: '#c084fc',
        bossDesc: '派對大魔王開場直接自帶 +40% 絕招能量，搶先轟出大招！',
        pkDesc: '雙人 PK 擂台波動拳冷卻縮短 0.1 秒、集氣效率 +12%',
        pinataDmgMult: 1.0,
        pinataInitEnergy: 40,
        pinataAoeShield: false,
        pkDmgMult: 1.0,
        pkDefMult: 1.0,
        pkHadouCdBonus: 0.10,
        pkEnergyMult: 1.12,
        pkWinCoinBonus: 0
      },
      {
        id: 'wpn_star_ring',
        icon: '👑',
        name: '冠軍星辰戒',
        price: 10,
        color: '#fb7185',
        bossDesc: '派對大魔王傷害 +12% 且開場自帶 +20% 能量！',
        pkDesc: '雙人 PK 傷害 +5%・減傷 5%・每贏 1 回合額外贈送 +15 金幣！',
        pinataDmgMult: 1.12,
        pinataInitEnergy: 20,
        pinataAoeShield: false,
        pkDmgMult: 1.05,
        pkDefMult: 0.95,
        pkHadouCdBonus: 0,
        pkEnergyMult: 1.0,
        pkWinCoinBonus: 15
      }
    ];
    const PARTY_WEAPON_BY_ID = Object.fromEntries(PARTY_WEAPONS.map((w) => [w.id, w]));

    function getStudentDiamonds(stu = currentStudent) {
      const w = getStudentWardrobe(stu);
      const base = Math.max(0, Math.floor(Number(w.diamonds || 0)));
      if (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu)) {
        return Math.max(99, base);
      }
      return base;
    }

    function getEquippedPartyWeapon(stu = currentStudent) {
      const w = getStudentWardrobe(stu);
      const wid = w.equippedWeapon || '';
      if (!wid || !PARTY_WEAPON_BY_ID[wid]) return null;
      return PARTY_WEAPON_BY_ID[wid];
    }

    function grantStudentDiamonds(amount, opts = {}) {
      const add = Math.max(0, Math.floor(Number(amount) || 0));
      if (add <= 0) return 0;
      const stu = opts.stu || currentStudent;
      const w = getStudentWardrobe(stu);
      const newBal = Math.max(0, Math.floor(Number(w.diamonds || 0))) + add;
      const key = getStudentWardrobeKey(stu);
      const normalized = normalizeWardrobeObj({ ...w, diamonds: newBal, updatedAt: Date.now() });
      const store = loadWardrobeStore();
      store[key] = normalized;
      saveWardrobeStore(store);
      pushWardrobeToCloud(normalized, stu);
      if (typeof renderStudentUI === 'function') renderStudentUI();
      if (typeof renderPartyWeaponsPane === 'function') renderPartyWeaponsPane();
      if (typeof renderCh10ArmorsPane === 'function') renderCh10ArmorsPane();
      return newBal;
    }

    function buyOrEquipPartyWeapon(wpnId, stu = currentStudent) {
      const wpn = PARTY_WEAPON_BY_ID[wpnId];
      if (!wpn) return { ok: false, msg: '找不到這把派對神兵！' };
      const w = getStudentWardrobe(stu);
      const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu));
      const owned = Array.isArray(w.ownedWeapons) ? w.ownedWeapons.slice() : [];
      let diamonds = Math.max(0, Math.floor(Number(w.diamonds || 0)));
      let equippedWeapon = w.equippedWeapon || '';
      let msg = '';

      if (owned.includes(wpnId) || isVip) {
        if (!owned.includes(wpnId)) owned.push(wpnId);
        if (equippedWeapon === wpnId) {
          equippedWeapon = '';
          msg = `已卸下【${wpn.icon} ${wpn.name}】`;
        } else {
          equippedWeapon = wpnId;
          msg = `⚔️ 已裝備【${wpn.icon} ${wpn.name}】，將在派對大魔王與雙人 PK 生效！`;
        }
      } else {
        if (diamonds < wpn.price) {
          return { ok: false, msg: `💎 鑽石不足！需要 ${wpn.price} 鑽（目前 ${diamonds} 鑽），快認真交作業賺鑽石！` };
        }
        diamonds -= wpn.price;
        owned.push(wpnId);
        equippedWeapon = wpnId;
        msg = `🎉 購買並裝備【${wpn.icon} ${wpn.name}】成功！（花費 💎 ${wpn.price} 鑽）`;
      }

      const key = getStudentWardrobeKey(stu);
      const normalized = normalizeWardrobeObj({
        ...w,
        diamonds,
        ownedWeapons: owned,
        equippedWeapon,
        updatedAt: Date.now()
      });
      const store = loadWardrobeStore();
      store[key] = normalized;
      saveWardrobeStore(store);
      pushWardrobeToCloud(normalized, stu);
      if (typeof playSfx === 'function') playSfx('powerup');
      if (typeof renderStudentUI === 'function') renderStudentUI();
      if (typeof renderHeroShowcase === 'function') renderHeroShowcase();
      if (typeof showToast === 'function') showToast(msg, 2800);
      return { ok: true, msg, weapon: wpn };
    }

    /* ================================================================
       第 10 章以上專屬戰術防具系統（普通 / 高級 / 傳說，需解鎖第 10 章＋金幣＆鑽石雙貨幣）
       ================================================================ */
    const CH10_ARMOR_UNLOCK_STAGE = 37; // 10-1（第 37 關）開放購買權限
    const CH10_ARMORS = [
      {
        id: 'armor_jungle_vest',
        rarity: 'N',
        rarityLabel: 'N 普通',
        icon: '🛡️',
        imgSrc: 'img/armor_jungle_vest.png',
        name: '叢林防彈背心',
        coinPrice: 400,
        diamondPrice: 2,
        dmgReducePct: 18,
        invulnBonus: 0,
        startShield: false,
        color: '#4ade80',
        borderColor: 'rgba(74, 222, 128, 0.65)',
        glowColor: 'rgba(74, 222, 128, 0.72)',
        desc: '第 10 章槍戰關卡所受傷害降低 18%，有效緩衝砲台與伏兵彈幕！',
        perkDesc: '基礎防彈減傷（對高破甲槍戰傷害直接生效）'
      },
      {
        id: 'armor_alloy_suit',
        rarity: 'SR',
        rarityLabel: 'SR 高級',
        icon: '💠',
        imgSrc: 'img/armor_alloy_suit.png',
        name: '合金戰術動力甲',
        coinPrice: 900,
        diamondPrice: 5,
        dmgReducePct: 32,
        invulnBonus: 0.25,
        startShield: false,
        color: '#38bdf8',
        borderColor: 'rgba(56, 189, 248, 0.75)',
        glowColor: 'rgba(56, 189, 248, 0.82)',
        desc: '第 10 章槍戰關卡所受傷害大幅降低 32%，硬扛雷射與彈幕更有餘裕！',
        perkDesc: '受擊後無敵保護時間額外 +0.25 秒，避免連續吃彈！'
      },
      {
        id: 'armor_holy_aegis',
        rarity: 'SSR',
        rarityLabel: 'SSR 傳說',
        icon: '👑',
        imgSrc: 'img/armor_holy_aegis.png',
        name: '聖光極地神盾裝甲',
        coinPrice: 1800,
        diamondPrice: 10,
        dmgReducePct: 48,
        invulnBonus: 0.40,
        startShield: true,
        color: '#fde047',
        borderColor: 'rgba(250, 204, 21, 0.88)',
        glowColor: 'rgba(250, 204, 21, 0.90)',
        desc: '傳說級極地神盾！第 10 章起槍戰關卡所受傷害劇減 48%！',
        perkDesc: '受擊無敵 +0.40 秒 ＋ 每場槍戰關卡開場免費自帶 1 層能量護盾！'
      }
    ];
    const CH10_ARMOR_BY_ID = Object.fromEntries(CH10_ARMORS.map((a) => [a.id, a]));

    function isCh10ArmorShopUnlocked(stu = currentStudent) {
      if (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu)) return true;
      const unlocked = stu ? Math.max(1, Number(stu.unlockedStage || 1)) : 1;
      return unlocked >= CH10_ARMOR_UNLOCK_STAGE;
    }

    function getEquippedCh10Armor(stu = currentStudent) {
      const w = getStudentWardrobe(stu);
      const aid = w.equippedArmor || '';
      if (!aid || !CH10_ARMOR_BY_ID[aid]) return null;
      const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu));
      if (!isVip && !(w.ownedArmors || []).includes(aid)) return null;
      return CH10_ARMOR_BY_ID[aid];
    }

    function buyOrEquipCh10Armor(armorId, stu = currentStudent) {
      const armor = CH10_ARMOR_BY_ID[armorId];
      if (!armor) return { ok: false, msg: '找不到這套戰術防具！' };
      if (!stu) {
        return { ok: false, msg: '請先登入學生帳號再購買裝備！' };
      }
      if (!isCh10ArmorShopUnlocked(stu)) {
        return { ok: false, msg: '🔒 需先通關 9-4、解鎖第 10 章（10-1）後才會開放購買第 10 章專屬防具！' };
      }
      const w = getStudentWardrobe(stu);
      const isVip = (typeof isVipDemoAccount === 'function' && isVipDemoAccount(stu));
      const owned = Array.isArray(w.ownedArmors) ? w.ownedArmors.slice() : [];
      let diamonds = Math.max(0, Math.floor(Number(w.diamonds || 0)));
      let bankCoins = Math.max(0, Math.floor(Number(stu.bankCoins || 0)));
      let equippedArmor = w.equippedArmor || '';
      let msg = '';
      let coinsChanged = false;

      if (owned.includes(armorId) || isVip) {
        if (!owned.includes(armorId)) owned.push(armorId);
        if (equippedArmor === armorId) {
          equippedArmor = '';
          msg = `已卸下【${armor.icon} ${armor.name}】`;
        } else {
          equippedArmor = armorId;
          msg = `🛡️ 已裝備【${armor.icon} ${armor.name}】，將於第 10 章起所有槍戰關卡生效（減傷 -${armor.dmgReducePct}%）！`;
        }
      } else {
        const lackCoins = Math.max(0, armor.coinPrice - bankCoins);
        const lackDia = Math.max(0, armor.diamondPrice - diamonds);
        if (lackCoins > 0 || lackDia > 0) {
          const lacks = [];
          if (lackCoins > 0) lacks.push(`🪙 ${lackCoins} 金幣`);
          if (lackDia > 0) lacks.push(`💎 ${lackDia} 鑽石`);
          return { ok: false, msg: `資源不足！還差 ${lacks.join('、')} 才能購買【${armor.name}】！` };
        }
        bankCoins -= armor.coinPrice;
        diamonds -= armor.diamondPrice;
        stu.bankCoins = bankCoins;
        coinsChanged = true;
        owned.push(armorId);
        equippedArmor = armorId;
        msg = `🎉 購買並裝備【${armor.icon} ${armor.name}】成功！（花費 🪙 ${armor.coinPrice} ＋ 💎 ${armor.diamondPrice}）`;
      }

      const key = getStudentWardrobeKey(stu);
      const normalized = normalizeWardrobeObj({
        ...w,
        diamonds,
        ownedArmors: owned,
        equippedArmor,
        updatedAt: Date.now()
      });
      const store = loadWardrobeStore();
      store[key] = normalized;
      saveWardrobeStore(store);
      pushWardrobeToCloud(normalized, stu);

      if (coinsChanged) {
        if (typeof saveStudentSession === 'function') saveStudentSession(stu);
        if (stu.account && stu.account !== 'guest' && !isVip && typeof cloudStudentApi === 'function') {
          cloudStudentApi({
            action: 'shopSync',
            account: stu.account,
            bankCoins: Number(stu.bankCoins || 0),
            equippedItems: Array.isArray(stu.equippedItems) ? stu.equippedItems : []
          }, 6000).catch(() => {});
        }
      }

      if (typeof playSfx === 'function') playSfx('powerup');
      if (typeof renderStudentUI === 'function') renderStudentUI();
      if (typeof renderHeroShowcase === 'function') renderHeroShowcase();
      if (typeof showToast === 'function') showToast(msg, 3000);
      return { ok: true, msg, armor };
    }

    function getLocalRpgSyncPayload(stu = currentStudent) {
      const rp = getStudentRpgProgress(stu);
      return {
        rpgLevel: rp.level || 1,
        rpgJobId: rp.jobId || 'novice',
        rpgJobName: rp.jobName || '🌱 見習英雄',
        rpgJobIcon: (rp.jobDef && rp.jobDef.icon) || '🌱'
      };
    }

    function getStudentRpgProgress(stu = currentStudent) {
      const w = getStudentWardrobe(stu);
      const info = getRpgLevelInfo(w.rpgExp || 0);
      const lvB = getRpgLevelBonuses(info.level, false);
      const jobDef = getRpgJobDef(w.rpgJobId || 'novice');
      const jobB = getRpgJobBonuses(jobDef.id, false);
      const canAdvanceJob = info.jobTier > jobDef.tier;
      return {
        ...info,
        jobId: jobDef.id,
        jobDef,
        jobName: `${jobDef.icon} ${jobDef.name}`,
        canAdvanceJob,
        jobBonuses: jobB,
        bonuses: {
          hp: lvB.hp + jobB.hp,
          atk: lvB.atk + jobB.atk,
          def: lvB.def + jobB.def,
          crit: lvB.crit + jobB.crit
        }
      };
    }

    function grantStudentExp(amount, opts = {}) {
      const add = Math.max(0, Math.floor(Number(amount) || 0));
      if (add <= 0) return null;
      const stu = opts.stu || currentStudent;
      const w = getStudentWardrobe(stu);
      const oldExp = Math.max(0, Math.floor(Number(w.rpgExp || 0)));
      const oldInfo = getRpgLevelInfo(oldExp);
      const newExp = oldExp + add;
      const newInfo = getRpgLevelInfo(newExp);
      const leveledUp = newInfo.level > oldInfo.level;

      // 節流雲端同步：升級或測試加點時立刻同步，平常打怪每 2.5 秒同步一次避免洗 Firebase
      const nowMs = Date.now();
      const shouldPushCloud = leveledUp || (nowMs - _lastExpCloudSyncTs > 2500) || !!opts.forceCloud;
      if (shouldPushCloud) _lastExpCloudSyncTs = nowMs;

      const key = getStudentWardrobeKey(stu);
      const normalized = normalizeWardrobeObj({ ...w, rpgExp: newExp, updatedAt: nowMs });
      const store = loadWardrobeStore();
      store[key] = normalized;
      saveWardrobeStore(store);
      if (shouldPushCloud) pushWardrobeToCloud(normalized, stu);

      if (typeof renderStudentUI === 'function') renderStudentUI();
      if (typeof renderHeroShowcase === 'function' && (typeof gameState === 'undefined' || gameState === 'menu')) {
        renderHeroShowcase();
      }

      if (leveledUp) {
        const actor = opts.player || (typeof getLocalPlayer === 'function' ? getLocalPlayer() : (Array.isArray(players) ? players[0] : null));
        if (actor && typeof getPlayerCombatStats === 'function') {
          const stNow = getPlayerCombatStats(actor);
          actor.maxHp = stNow.maxHp;
          actor.hp = stNow.maxHp; // 升級瞬間回滿血！
          actor.invulnTimer = Math.max(actor.invulnTimer || 0, 1.8);
          if (typeof gameState !== 'undefined' && gameState === 'playing') {
            if (typeof spawnParticles === 'function') {
              spawnParticles(actor.x, actor.y - 54, '#fde047', 26, true);
              spawnParticles(actor.x, actor.y - 54, '#38bdf8', 18, true);
            }
            if (typeof shockwaves !== 'undefined' && Array.isArray(shockwaves)) {
              shockwaves.push({ x: actor.x, y: actor.y - 44, r: 18, maxR: 220, alpha: 0.95, color: '#fde047' });
            }
            if (typeof addFloatText === 'function') {
              addFloatText(actor.x, actor.y - 108, `🎉 LEVEL UP! Lv.${newInfo.level} 全能力提升！`, '#fde047');
            }
          }
        }
        if (typeof playSfx === 'function') playSfx('ult');
        if (typeof updateHud === 'function') updateHud();
        if (typeof showToast === 'function') {
          const milestoneTxt = (newInfo.level === 10 || newInfo.level === 25 || newInfo.level === 40)
            ? `（已達 Lv.${newInfo.level} 轉職門檻！）`
            : '';
          showToast(`🎉 恭喜升級！目前 Lv.${newInfo.level}，生命／攻擊／防禦全面提升並瞬間回滿血！${milestoneTxt}`, 3400);
        }
      }
      return { added: add, oldLevel: oldInfo.level, newLevel: newInfo.level, leveledUp, info: newInfo };
    }

    function getPlayerCombatStats(p, overrideCosmetics = null) {
      const heroKey = typeof p === 'string' ? p : (p && p.hero ? p.hero.key : (p && p.key ? p.key : 'hero1'));
      const base = getHeroBaseRpgStats(heroKey);
      const isPlayerObj = !!(p && typeof p === 'object' && p.hero);
      const cosObj = overrideCosmetics || (isPlayerObj && p.cosmetics ? p.cosmetics : null);
      const cb = getCosmeticBonuses(cosObj);

      const ps = isPlayerObj ? Number(p.powerState || 0) : 0;
      const sunBuff = (isPlayerObj && p.sunflowerBuffTimer > 0) ? 1 : 0;
      const giantBuff = (isPlayerObj && p.spTimer > 0) ? 1 : 0;
      const pctMult = 1 + (cb.allPct || 0) / 100;

      // ⚡ 套用主角 RPG 等級＋轉職加成（遠端隊友不重複套用本地等級；雙人 PK 維持公平壓縮）
      const applyLocalLv = !(isPlayerObj && p.isRemote);
      const isPkFair = (typeof isPkArenaStage === 'function' && isPkArenaStage());
      const lvInfo = applyLocalLv ? getStudentRpgProgress() : null;
      const lvB = lvInfo ? getRpgLevelBonuses(lvInfo.level, isPkFair) : { hp: 0, atk: 0, def: 0, crit: 0 };
      const jobB = lvInfo ? getRpgJobBonuses(lvInfo.jobId, isPkFair) : { hp: 0, atk: 0, def: 0, crit: 0, spd: 0, jump: 0, regen: 0, allPct: 0, quizEnergy: 0, critMult: 1.55, critHeal: 0, dmgReducePct: 0, dodgePct: 0, doubleShotPct: 0 };
      const totalPctMult = 1 + ((cb.allPct || 0) + (jobB.allPct || 0)) / 100;

      const rawHp = base.hp + cb.hp + lvB.hp + jobB.hp;
      const rawAtk = base.atk + cb.atk + lvB.atk + jobB.atk + (ps >= 1 ? 4 : 0) + (ps >= 2 ? 4 : 0) + (sunBuff ? 5 : 0) + (giantBuff ? 12 : 0);
      const rawDef = base.def + cb.def + lvB.def + jobB.def + (ps >= 1 ? 3 : 0) + (sunBuff ? 4 : 0) + (giantBuff ? 8 : 0);

      const schAtkMult = isPlayerObj && p.scholarAtkPct ? (1 + p.scholarAtkPct / 100) : 1;
      const schDefMult = isPlayerObj && p.scholarDefPct ? (1 + p.scholarDefPct / 100) : 1;
      const maxHp = Math.round(rawHp * totalPctMult);
      const atk = Math.round(rawAtk * totalPctMult * schAtkMult);
      const def = Math.round(rawDef * totalPctMult * schDefMult);
      const crit = Math.min(85, Math.round(base.crit + cb.crit + lvB.crit + jobB.crit + (ps >= 2 ? 5 : 0) + (giantBuff ? 15 : 0)));

      const mergedPassives = Array.isArray(cb.passives) ? cb.passives.slice() : [];
      if (lvInfo && lvInfo.jobDef && lvInfo.jobDef.tier > 0) {
        mergedPassives.unshift(`${lvInfo.jobDef.icon} ${lvInfo.jobDef.passiveName}`);
      }

      return {
        maxHp, atk, def, crit,
        baseHp: base.hp, baseAtk: base.atk, baseDef: base.def, baseCrit: base.crit,
        bonusHp: maxHp - base.hp,
        bonusAtk: atk - base.atk,
        bonusDef: def - base.def,
        bonusCrit: crit - base.crit,
        spdBonus: (cb.spd || 0) + (jobB.spd || 0),
        jumpBonus: (cb.jump || 0) + (jobB.jump || 0),
        quizEnergy: (cb.quizEnergy || 0) + (jobB.quizEnergy || 0),
        regen: (cb.regen || 0) + (jobB.regen || 0),
        critMult: jobB.critMult || 1.55,
        critHeal: jobB.critHeal || 0,
        dmgReducePct: jobB.dmgReducePct || 0,
        dodgePct: jobB.dodgePct || 0,
        doubleShotPct: jobB.doubleShotPct || 0,
        passives: mergedPassives
      };
    }

    function getDifficultyConfig() {
      const mode = (teacherSettings && teacherSettings.difficultyMode) || 'standard';
      if (mode === 'easy') {
        return {
          mode: 'easy', label: '🌱輕鬆',
          bossHitCap: 0.28, burstMit: 1.0,
          enableFlashStep: false, flashStepCd: 99,
          enableHighLow: false, enableRangedShield: false, enableShadowMine: false,
          enableMidCounter: false, enableMidOrb: false, enableSmallDash: false,
          enableFrontShield: false, enableSmallLob: false,
          hpScale: 1.0, defScale: 1.0, atkScale: 0.92
        };
      }
      if (mode === 'demon') {
        return {
          mode: 'demon', label: '🔥魔鬼',
          bossHitCap: 0.08, burstMit: 0.42,
          enableFlashStep: true, flashStepCd: 3.9,
          enableHighLow: true, enableRangedShield: true, enableShadowMine: true,
          enableMidCounter: true, enableMidOrb: true, enableSmallDash: true,
          enableFrontShield: true, enableSmallLob: true,
          hpScale: 1.38, defScale: 1.25, atkScale: 1.18
        };
      }
      return {
        mode: 'standard', label: '⚔️標準',
        bossHitCap: 0.10, burstMit: 0.50,
        enableFlashStep: true, flashStepCd: 5.4,
        enableHighLow: true, enableRangedShield: false, enableShadowMine: false,
        enableMidCounter: true, enableMidOrb: true, enableSmallDash: true,
        enableFrontShield: false, enableSmallLob: false,
        hpScale: 1.15, defScale: 1.10, atkScale: 1.0
      };
    }

    function getTeamPowerScale() {
      const pList = Array.isArray(players) && players.length ? players : [];
      if (!pList.length) return { hpMult: 1, defMult: 1 };
      let avgGearRatio = 0;
      for (const pl of pList) {
        const st = getPlayerCombatStats(pl);
        const gearBonus = Math.max(0, (st.bonusAtk || 0) / Math.max(1, st.baseAtk || 18));
        avgGearRatio += Math.min(1.2, gearBonus);
      }
      avgGearRatio /= pList.length;
      const coopExtra = Math.max(0, pList.length - 1) * 0.28;
      return {
        hpMult: 1 + avgGearRatio * 0.48 + coopExtra,
        defMult: 1 + avgGearRatio * 0.22
      };
    }

    function ensureEnemyRpgStats(e) {
      if (!e) return { rpgMaxHp: 20, atk: 14, def: 2, speedMult: 1 };
      if (!e._rpgInit) {
        const st = Math.max(1, Math.min(MAX_STAGE, Number(currentStage || 1)));
        const chapter = Math.max(1, Math.min(MAX_CHAPTER, Math.ceil(st / 4)));
        const tier = (e.def && e.def.tier) || 'small';
        const baseMax = Math.max(1, Number(e.maxHp || (e.def && e.def.hp) || 1));
        const dCfg = getDifficultyConfig();
        const tScale = dCfg.mode === 'easy' ? { hpMult: 1, defMult: 1 } : getTeamPowerScale();
        const CH10_12_BOSS_RPG = {
          w10_1boss: { hp: 2400,  def: 18 },
          w10_2boss: { hp: 3000,  def: 22 },
          w10_3boss: { hp: 3800,  def: 26 },
          w10_4boss: { hp: 4800,  def: 30 },
          w11_1boss: { hp: 5600,  def: 34 },
          w11_2boss: { hp: 6500,  def: 38 },
          w11_3boss: { hp: 7500,  def: 42 },
          w11_4boss: { hp: 9000,  def: 46 },
          w12_1boss: { hp: 10500, def: 50 },
          w12_2boss: { hp: 12500, def: 54 },
          w12_3boss: { hp: 15000, def: 58 },
          w12_4boss: { hp: 18000, def: 62 },
          w13_1boss: { hp: 21000, def: 66 },
          w13_2boss: { hp: 28000, def: 72 },
          w13_3boss: { hp: 35000, def: 78 },
          w13_4boss: { hp: 42000, def: 82 },
      w14_1boss: { hp: 45000, def: 85 }
        };
        if (tier === 'boss') {
          const isCastleBoss = isCastleStage(st);
          const ch10Spec = CH10_12_BOSS_RPG[e.typeKey];
          if (chapter >= 10 && ch10Spec) {
            const pCount = (Array.isArray(players) && players.length) ? players.length : 1;
            const coopMult = 1 + Math.max(0, pCount - 1) * 0.35;
            e.rpgMaxHp = Math.round(ch10Spec.hp * dCfg.hpScale * coopMult);
            e.baseAtk = Math.round((22 + (st - 1) * 2.2 + (isCastleBoss ? 4 : 0)) * dCfg.atkScale);
            e.atk = e.baseAtk;
            e.defVal = Math.round(ch10Spec.def * dCfg.defScale);
            e.speedMult = (1 + (st - 1) * 0.015 + (isCastleBoss ? 0.05 : 0)) * (dCfg.mode === 'demon' ? 1.08 : 1);
            e.isCh10PlusStatBoss = true;
          } else {
            const stageHpMult = 1 + (st - 1) * 0.085 + (isCastleBoss ? 0.18 : 0);
            e.rpgMaxHp = Math.round(baseMax * 10 * stageHpMult * dCfg.hpScale * tScale.hpMult);
            e.baseAtk = Math.round((22 + (st - 1) * 2.2 + (isCastleBoss ? 4 : 0)) * dCfg.atkScale);
            e.atk = e.baseAtk;
            e.defVal = Math.round((6 + (st - 1) * 1.0 + (isCastleBoss ? 2 : 0)) * dCfg.defScale * tScale.defMult);
            e.speedMult = (1 + (st - 1) * 0.015 + (isCastleBoss ? 0.05 : 0)) * (dCfg.mode === 'demon' ? 1.08 : 1);
          }
        } else if (tier === 'mid') {
          e.rpgMaxHp = Math.round(Math.max(baseMax * 14, 52 + chapter * 10) * dCfg.hpScale * (1 + (tScale.hpMult - 1) * 0.65));
          e.baseAtk = Math.round((16 + chapter * 3) * dCfg.atkScale);
          e.atk = e.baseAtk;
          e.defVal = Math.round((4 + chapter * 1.5) * dCfg.defScale);
          e.speedMult = 1;
          if (e.typeKey === 'monster4' && dCfg.mode !== 'easy') e.hasFrontShield = true;
        } else {
          e.rpgMaxHp = Math.round((16 + chapter * 4) * (dCfg.mode === 'demon' ? 1.25 : 1));
          e.baseAtk = Math.round((11 + chapter * 2) * dCfg.atkScale);
          e.atk = e.baseAtk;
          e.defVal = Math.round((1 + chapter) * dCfg.defScale);
          e.speedMult = 1;
          if (dCfg.enableFrontShield && (e.typeKey === 'monster1' || e.typeKey === 'small2' || e.typeKey === 'small5')) {
            e.hasFrontShield = true;
          }
        }
        const curRatio = Math.max(0, Math.min(1, Number(e.hp || baseMax) / baseMax));
        e.rpgHp = Math.max(1, Math.round(e.rpgMaxHp * curRatio));
        e._rpgInit = true;
      }
      const isBossBerserk = !!(bossPhase2 && e.def && e.def.tier === 'boss');
      const dynamicAtk = isBossBerserk ? Math.round((e.baseAtk || e.atk || 24) * 1.3) : (e.baseAtk || e.atk || 14);
      e.atk = dynamicAtk;
      return { rpgMaxHp: e.rpgMaxHp, atk: dynamicAtk, def: e.defVal, speedMult: e.speedMult || 1 };
    }

    function calcRpgDamage(rawAtk, targetDef, critRate = 0, critMult = 1.55) {
      const variance = 0.92 + Math.random() * 0.16;
      const isCrit = critRate > 0 && (Math.random() * 100 < critRate);
      const defFactor = 100 / (100 + Math.max(0, Number(targetDef) || 0));
      const baseDmg = Math.max(4, Math.round(rawAtk * defFactor * variance));
      const mult = (typeof critMult === 'number' && critMult > 1) ? critMult : 1.55;
      const dmg = isCrit ? Math.max(6, Math.round(baseDmg * mult)) : baseDmg;
      return { dmg, isCrit };
    }

    function calcContraPropRpgHit(pr, objDef = 10) {
      const owner = (pr && pr.owner) || (Array.isArray(players) ? players[0] : null);
      const st = (typeof getPlayerCombatStats === 'function' && owner)
        ? getPlayerCombatStats(owner)
        : { atk: 20, crit: 12, critMult: 1.55 };
      const weaponMult = (pr && pr.dmgMult)
        || (pr && pr.contraKind === 'L' ? 1.65
          : (pr && pr.contraKind === 'M' ? 1.25
            : (pr && pr.contraKind === 'F' ? 1.35 : 1.0)));
      const rawAtk = Math.round(st.atk * weaponMult);
      const { dmg, isCrit } = calcRpgDamage(rawAtk, objDef, st.crit, st.critMult || 1.55);
      const hpLoss = Math.max(0.55, dmg / 16);
      return { hpLoss, rpgDmg: dmg, isCrit };
    }

    function healPlayer(p, amount, label = '') {
      if (!p || p.koPlaying) return 0;
      const stats = getPlayerCombatStats(p);
      p.maxHp = stats.maxHp;
      const before = Number(p.hp ?? stats.maxHp);
      p.hp = Math.min(stats.maxHp, before + Math.max(1, Math.round(amount)));
      const gained = Math.round(p.hp - before);
      if (gained > 0) {
        addFloatText(p.x, p.y - getPlayerDims(p).h - 22, label || `💚 +${gained} HP`, '#4ade80');
      }
      return gained;
    }

    function createPlayer(slot = 0, heroIdx = 0, displayName = '') {
      const meta = PLAYER_SLOT_META[slot] || PLAYER_SLOT_META[0];
      const hero = HEROES[heroIdx] || HEROES[0];
      const rpgBase = getHeroBaseRpgStats(hero.key);
      return {
        hp: rpgBase.hp,
        maxHp: rpgBase.hp,
        meleeCooldown: 0,
        sunflowerBuffTimer: 0,
        headbuttCd: 0,
        scholarAtkPct: 0,
        scholarDefPct: 0,
        slot,
        label: meta.label,
        displayName: displayName || '',
        badgeColor: meta.color,
        isRemote: false,
        peerUid: '',
        hero,
        x: meta.spawnX,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: true,
        maxJumps: hero.maxJumps || (hero.key === 'hero1' ? 3 : 2),
        jumpsLeft: hero.maxJumps || (hero.key === 'hero1' ? 3 : 2),
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        isHoldingJump: false,
        stompCombo: 0,
        allyBounceCd: 0,
        dropTimer: 0,
        crouching: false,
        crouchLerp: 0,
        crouchAnimTime: 0,
        swimAnimTime: 0,
        swimStrokeTimer: 0,
        powerState: 0, // 0: 小小, 1: 變大, 2: 火焰
        hasShield: hero.key === 'hero8',
        hasWings: false,
        wingDropUsed: false,
        wingAnimTime: 0,
        wingFlapTimer: 0,
        wingHoldCd: 0,
        hasBamboo: false,
        bambooDropUsed: false,
        bambooFuel: 100,
        bambooAnimTime: 0,
        bambooFlying: false,
        bambooSfxCd: 0,
        visualScale: SCALE_SMALL,
        targetScale: SCALE_SMALL,
        invulnTimer: 0,
        starTimer: 0,
        stompGraceTimer: 0,
        energy: 0,
        ultCooldown: 0,
        spTimer: 0,
        ultBurstTimer: 0,
        ultBurstDuration: 0.72,
        afterimages: [],
        afterimageCd: 0,
        auraParticleCd: 0,
        _captureAfterimage: false,
        atkAnimTimer: 0,
        fireCooldown: 0,
        coinShotCounter: 0,
        coinBonusEarned: 0,
        coinBossHits: 0,
        carryingShell: null,
        runTime: 0,
        inBubble: false,
        bubbleTimer: 0,
        quizShield: false,
        koPlaying: false,
        koTimer: 0,
        koReason: ''
      };
    }

    function getAlivePlayers() {
      return players.filter((p) => p && !p.koPlaying && !p.inBubble);
    }

    function emitCosmeticAuraParticles(p, dt) {
      if (!p || !p.cosmetics || !p.cosmetics.aura || p.koPlaying || p.inBubble || p.spTimer > 0) return;
      if (p.isRemote && typeof isMassPartyPerfMode === 'function' && isMassPartyPerfMode()) return;
      p.cosAuraCd = (p.cosAuraCd || 0) - dt;
      const moving = Math.abs(p.vx) > 35 || !p.onGround;
      const auraId = p.cosmetics.aura;
      if (p.cosAuraCd > 0 || (!moving && auraId !== 'aura_thunder' && auraId !== 'aura_xmas' && auraId !== 'aura_phoenix')) return;
      p.cosAuraCd = IS_MOBILE_BROWSER ? 0.14 : 0.085;
      if (particles.length >= (IS_MOBILE_BROWSER ? 130 : 220)) return;
      const dCos = getPlayerDims(p);
      if (auraId === 'aura_bubble') {
        particles.push({
          x: p.x - p.facing * 12 + (Math.random() - 0.5) * 20,
          y: p.y - 10 - Math.random() * 24,
          vx: -p.vx * 0.12 + (Math.random() - 0.5) * 24,
          vy: -70 - Math.random() * 55,
          size: 5 + Math.random() * 4,
          color: Math.random() < 0.5 ? '#7dd3fc' : '#f0abfc',
          life: 0.45, maxLife: 0.45
        });
      } else if (auraId === 'aura_sakura') {
        particles.push({
          x: p.x + (Math.random() - 0.5) * dCos.w * 0.9,
          y: p.y - dCos.h * (0.25 + Math.random() * 0.65),
          vx: -p.facing * (35 + Math.random() * 35),
          vy: -30 - Math.random() * 40,
          size: 5 + Math.random() * 3,
          color: Math.random() < 0.5 ? '#f9a8d4' : '#fbcfe8',
          life: 0.55, maxLife: 0.55
        });
      } else if (auraId === 'aura_rainbow') {
        const rCols = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
        particles.push({
          x: p.x - p.facing * 16,
          y: p.y - dCos.h * (0.2 + Math.random() * 0.5),
          vx: -p.vx * 0.15,
          vy: -20 + (Math.random() - 0.5) * 35,
          size: 6,
          color: rCols[Math.floor(Math.random() * rCols.length)],
          life: 0.36, maxLife: 0.36
        });
      } else if (auraId === 'aura_thunder') {
        particles.push({
          x: p.x + (Math.random() - 0.5) * dCos.w * 1.1,
          y: p.y - Math.random() * dCos.h * 0.9,
          vx: (Math.random() - 0.5) * 80,
          vy: -85 - Math.random() * 75,
          size: 4 + Math.random() * 3,
          color: Math.random() < 0.5 ? '#38bdf8' : '#fde047',
          life: 0.28, maxLife: 0.28
        });
      } else if (auraId === 'aura_xmas') {
        const xCols = ['#ffffff', '#ffffff', '#fde047', '#ef4444', '#4ade80'];
        const col = xCols[Math.floor(Math.random() * xCols.length)];
        const isSnow = col === '#ffffff';
        particles.push({
          x: p.x + (Math.random() - 0.5) * dCos.w * 1.35,
          y: p.y - dCos.h * (0.2 + Math.random() * 0.95),
          vx: -p.vx * 0.1 + (Math.random() - 0.5) * 42,
          vy: isSnow ? (18 + Math.random() * 36) : (-45 - Math.random() * 45),
          size: isSnow ? (4.5 + Math.random() * 3.5) : (4 + Math.random() * 2.5),
          color: col,
          life: isSnow ? 0.72 : 0.44,
          maxLife: isSnow ? 0.72 : 0.44
        });
      } else if (auraId === 'aura_phoenix') {
        const pCols = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#38bdf8', '#c084fc', '#fde047'];
        const col = pCols[Math.floor(Math.random() * pCols.length)];
        particles.push({
          x: p.x + (Math.random() - 0.5) * dCos.w * 1.4,
          y: p.y - dCos.h * (0.15 + Math.random() * 0.9),
          vx: -p.vx * 0.14 + (Math.random() - 0.5) * 55,
          vy: -65 - Math.random() * 70,
          size: 5 + Math.random() * 4.5,
          color: col,
          life: 0.52,
          maxLife: 0.52
        });
      }
    }

    function getLocalPlayer() {
      if (onlineCoop && onlineCoop.inMatch && players.length > 0) {
        return players.find((p) => p && !p.isRemote) || players[0];
      }
      return players[0] || null;
    }

    function getLocalControlSlot() {
      const lp = getLocalPlayer();
      return lp ? lp.slot : 0;
    }

    function getNearestAlivePlayer(x) {
      const alive = getAlivePlayers();
      if (alive.length === 0) return players[0] || null;
      let best = alive[0];
      let bestDist = Math.abs(alive[0].x - x);
      for (let i = 1; i < alive.length; i++) {
        const d = Math.abs(alive[i].x - x);
        if (d < bestDist) { bestDist = d; best = alive[i]; }
      }
      return best;
    }

    // ★ 正常尺寸倍率常數：
    // 1) 調整 SCALE_SMALL = 1.20、SCALE_BIG = 1.42，讓變大後仍能順暢從磚塊底下走過（磚塊底約 y=454，地面 y=584，可用高度約 130px）
    // 2) 搭配腳底貼地補償（FOOT_GROUND_SINK），消除 1x4 去背精靈圖底部透明邊緣造成的「浮空感」
    const SCALE_SMALL = 1.40;
    const SCALE_BIG = 1.60;
    const FOOT_GROUND_SINK = 12; // 視覺腳底往下貼緊草地與跑道（px in 1280x720）

    function getPlayerDims(p = player, ignoreCrouch = false) {
      if (!p) return { w: 53, h: 95 };
      const giantMult = p.spTimer > 0 ? 1.55 : 1;
      const pkScaleMult = (typeof isPkArenaStage === 'function' && isPkArenaStage()) ? 1.62 : 1;
      const sc = p.visualScale * giantMult * pkScaleMult;
      const baseW = Math.round(38 * sc);
      const baseH = Math.round(68 * sc);
      if (!ignoreCrouch && p.crouching && p.spTimer <= 0) {
        return { w: Math.round(baseW * 1.12), h: Math.round(baseH * 0.48) };
      }
      return { w: baseW, h: baseH };
    }

    function isOverPit(x) {
      // 第 4 關熔岩吊橋完好時，橋面範圍視為實心可站立地面
      if (castleBridge && castleBridge.intact && !castleBridge.collapsing && x >= castleBridge.x - 6 && x <= castleBridge.x + castleBridge.w + 6) {
        return false;
      }
      for (const pit of pits) {
        if (x > pit.x1 + 10 && x < pit.x2 - 10) return true;
      }
      return false;
    }



    /* ================================================================
       ⚖️ 市場物價與排位平衡設定（支援老師後台微調 ＋ Firebase 即時同步全班）
       ================================================================ */
    const BALANCE_CONFIG_STORAGE_KEY = 'tsps_sunflower_balance_config_v2_s49';
    const DEFAULT_BALANCE_CONFIG = {
      shopPriceMult: 1.0,
      cosmeticPriceMult: 1.0,
      rankStarMult: 1.0,
      rankCorrectMult: 1.0,
      missionMult: 1.0,
      kingMinAcc: 97,
      kingMinStars: 215,
      kingMinCorrect: 1000,
      updatedAt: 0
    };

    function normalizeBalanceConfig(raw) {
      const r = (raw && typeof raw === 'object') ? raw : {};
      const clamp = (v, lo, hi, def) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
      };
      return {
        shopPriceMult: Math.round(clamp(r.shopPriceMult, 0.5, 3.0, DEFAULT_BALANCE_CONFIG.shopPriceMult) * 100) / 100,
        cosmeticPriceMult: Math.round(clamp(r.cosmeticPriceMult, 0.5, 3.0, DEFAULT_BALANCE_CONFIG.cosmeticPriceMult) * 100) / 100,
        rankStarMult: Math.round(clamp(r.rankStarMult, 0.6, 1.4, DEFAULT_BALANCE_CONFIG.rankStarMult) * 100) / 100,
        rankCorrectMult: Math.round(clamp(r.rankCorrectMult, 0.5, 2.5, DEFAULT_BALANCE_CONFIG.rankCorrectMult) * 100) / 100,
        missionMult: Math.round(clamp(r.missionMult, 0.5, 2.0, DEFAULT_BALANCE_CONFIG.missionMult) * 100) / 100,
        kingMinAcc: Math.round(clamp(r.kingMinAcc, 85, 100, DEFAULT_BALANCE_CONFIG.kingMinAcc)),
        kingMinStars: Math.round(clamp(r.kingMinStars, 50, MAX_STAGE * 5, DEFAULT_BALANCE_CONFIG.kingMinStars)),
        kingMinCorrect: Math.round(clamp(r.kingMinCorrect, 200, 3000, DEFAULT_BALANCE_CONFIG.kingMinCorrect)),
        updatedAt: Number(r.updatedAt || 0)
      };
    }

    function loadBalanceConfigLocal() {
      try {
        const raw = localStorage.getItem(BALANCE_CONFIG_STORAGE_KEY);
        return normalizeBalanceConfig(raw ? JSON.parse(raw) : DEFAULT_BALANCE_CONFIG);
      } catch (e) {
        return normalizeBalanceConfig(DEFAULT_BALANCE_CONFIG);
      }
    }

    let balanceConfig = loadBalanceConfigLocal();

    function saveBalanceConfigLocal(cfg) {
      balanceConfig = normalizeBalanceConfig(cfg || balanceConfig);
      try {
        localStorage.setItem(BALANCE_CONFIG_STORAGE_KEY, JSON.stringify(balanceConfig));
      } catch (e) {}
    }

    function getShopItemPrice(item) {
      const base = Number((item && item.price) || 0);
      if (base <= 0) return 0;
      const mult = Number((balanceConfig && balanceConfig.shopPriceMult) || 1.0);
      return Math.max(5, Math.round((base * mult) / 5) * 5);
    }

    function getCosmeticPrice(item) {
      const base = Number((item && item.price) || 0);
      if (base <= 0) return 0;
      const mult = Number((balanceConfig && balanceConfig.cosmeticPriceMult) || 1.0);
      return Math.max(10, Math.round((base * mult) / 10) * 10);
    }

    function applyCloudBalanceConfigVal(val) {
      if (!val || typeof val !== 'object') return;
      saveBalanceConfigLocal(val);
      if (typeof renderStudentUI === 'function') renderStudentUI();
      if (typeof renderClassRankModalBody === 'function' && document.getElementById('classRankModal') && document.getElementById('classRankModal').style.display === 'flex') {
        renderClassRankModalBody();
      }
      if (document.getElementById('shopModal') && document.getElementById('shopModal').style.display === 'flex') {
        if (typeof activeShopTab !== 'undefined' && activeShopTab === 'wardrobe' && typeof renderWardrobePane === 'function') renderWardrobePane();
        else if (typeof renderShopModal === 'function') renderShopModal();
      }
      if (typeof renderTeacherBalancePane === 'function' && document.getElementById('tPane_balance') && document.getElementById('tPane_balance').classList.contains('active')) {
        renderTeacherBalancePane();
      }
    }

    let balanceConfigWatching = false;
    function watchBalanceConfigFromCloud() {
      if (balanceConfigWatching) return;
      try {
        if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
        if (!onlineCoop.db) return;
        balanceConfigWatching = true;
        onlineCoop.db.ref('wardrobes/_balance_config').on('value', (snap) => {
          applyCloudBalanceConfigVal(snap.val());
        });
      } catch (e) {
        balanceConfigWatching = false;
      }
    }

    async function pullBalanceConfigFromCloud() {
      try {
        if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
        if (!onlineCoop.db) return;
        watchBalanceConfigFromCloud();
        const snap = await onlineCoop.db.ref('wardrobes/_balance_config').once('value');
        applyCloudBalanceConfigVal(snap.val());
      } catch (e) {}
    }

    async function pushBalanceConfigToCloud(cfg) {
      const clean = normalizeBalanceConfig({ ...(cfg || balanceConfig), updatedAt: Date.now() });
      saveBalanceConfigLocal(clean);
      try {
        if (!onlineCoop.ready && typeof initFirebaseCoop === 'function') initFirebaseCoop();
        if (!onlineCoop.db) return { ok: false, error: 'Firebase 尚未連線' };
        await onlineCoop.db.ref('wardrobes/_balance_config').set(clean);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: String((e && e.message) || e) };
      }
    }


    /* 過關自動解鎖可愛普通頭飾／背飾（登入、衣櫃開啟、過關時自動同步） */
    function syncStageUnlockCosmetics(stu = currentStudent, silent = false) {
      if (!stu) return [];
      const w = getStudentWardrobe(stu);
      const stStars = (stu.stageStars && typeof stu.stageStars === 'object') ? stu.stageStars : {};
      const unlockedSt = Number(stu.unlockedStage || 1);
      const newlyUnlocked = [];
      for (const it of COSMETIC_ITEMS) {
        if (!it || it.source !== 'stage' || !it.unlockStage) continue;
        if (w.owned.includes(it.id)) continue;
        const cleared = (Number(stStars[String(it.unlockStage)] || 0) > 0) || (unlockedSt > it.unlockStage);
        if (cleared) {
          w.owned.push(it.id);
          newlyUnlocked.push(it);
        }
      }
      if (newlyUnlocked.length > 0) {
        saveStudentWardrobe(w, stu, false);
        if (!silent && typeof showToast === 'function') {
          const names = newlyUnlocked.map((x) => `${x.icon}${x.name}`).join('、');
          showToast(`🎁 過關自動解鎖可愛造型：【${names}】！快去「👕 造型衣櫃」試穿！`, 4200);
        }
      }
      return newlyUnlocked;
    }


    /* 🥊 Stage 106 格鬥擂台專屬 1×4 精靈圖按需載入（未放圖檔時自動無縫退回原動作與向量氣功波） */
    const pkOptionalSheetCache = {};

    function getPkOptionalSheet(cacheKey, relPaths, frameCount = 4) {
      if (!cacheKey || !relPaths) return null;
      if (pkOptionalSheetCache[cacheKey] !== undefined) return pkOptionalSheetCache[cacheKey];
      pkOptionalSheetCache[cacheKey] = null; // 載入中
      const list = Array.isArray(relPaths) ? relPaths.filter(Boolean) : [relPaths];
      const tryLoad = (idx) => {
        if (idx >= list.length) {
          pkOptionalSheetCache[cacheKey] = false;
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const parsed = (typeof analyzeSpriteSheet === 'function')
              ? analyzeSpriteSheet(img, frameCount)
              : null;
            if (parsed && parsed.frames && parsed.frames.length) {
              pkOptionalSheetCache[cacheKey] = parsed;
            } else {
              const fw = img.naturalWidth / Math.max(1, frameCount);
              const fh = img.naturalHeight;
              const frames = Array.from({ length: frameCount }, (_, i) => ({
                sx: Math.round(i * fw), sy: 0, sw: Math.round(fw), sh: fh
              }));
              pkOptionalSheetCache[cacheKey] = { img, frames };
            }
          } catch (e) {
            tryLoad(idx + 1);
          }
        };
        img.onerror = () => tryLoad(idx + 1);
        img.src = list[idx];
      };
      tryLoad(0);
      return null;
    }

    function getPkHeroPoseSheet(heroKey, moveType = 'hadou') {
      if (!heroKey) return null;
      if (moveType === 'hadou' || moveType === 'hadouken') {
        // 優先讀取主角波動拳動作圖 img/sheets/hero1_hadouken.png ~ hero13_hadouken.png
        return getPkOptionalSheet(
          `pose_${heroKey}_hadouken`,
          [
            `img/sheets/${heroKey}_hadouken.png`,
            `/img/sheets/${heroKey}_hadouken.png`,
            `img/sheets/${heroKey}_hadou.png`,
            `/img/sheets/${heroKey}_hadou.png`
          ],
          4
        );
      }
      return getPkOptionalSheet(
        `pose_${heroKey}_${moveType}`,
        [`img/sheets/${heroKey}_${moveType}.png`, `/img/sheets/${heroKey}_${moveType}.png`],
        4
      );
    }

    function getPkProjectileSheet() {
      // 固定讀取波動拳氣功波精靈圖 img/sheets/pk_hadouken.png（不再誤抓角色動作圖！）
      return getPkOptionalSheet(
        'proj_pk_hadouken',
        ['img/sheets/pk_hadouken.png', '/img/sheets/pk_hadouken.png'],
        4
      );
    }
