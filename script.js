/* ==========================================================================
   MINDTRACE // Landing Page & Puzzle Game Engine
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Synthesized Cyberpunk Micro-SFX (Web Audio API) ---------- */
  const AudioEngine = (() => {
    let ctx = null;
    let enabled = true;

    function ensureContext() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.04) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isEnabled: () => enabled,
      toggle() {
        enabled = !enabled;
        if (enabled) {
          playTone(440, 880, 0.09, 'triangle', 0.035);
        }
        return enabled;
      },
      hover() {
        playTone(520, 760, 0.06, 'sine', 0.022);
      },
      activate() {
        playTone(280, 560, 0.14, 'triangle', 0.045);
        setTimeout(() => playTone(560, 1040, 0.18, 'sine', 0.035), 55);
      },
      dismiss() {
        playTone(460, 220, 0.1, 'sine', 0.03);
      },
      success() {
        playTone(520, 780, 0.12, 'triangle', 0.045);
        setTimeout(() => playTone(780, 1170, 0.16, 'sine', 0.04), 70);
      },
      error() {
        playTone(240, 140, 0.2, 'sawtooth', 0.035);
      },
      achievement() {
        playTone(587, 880, 0.12, 'triangle', 0.045);
        setTimeout(() => playTone(880, 1318, 0.2, 'sine', 0.045), 90);
      },
    };
  })();

  /* ---------- Animated Neural Trace Canvas Background ---------- */
  function initNeuralCanvas() {
    const canvas = document.getElementById('neural-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const COLORS = ['#00f0ff', '#a855f7', '#ff2a85'];
    const mouse = { x: null, y: null, radius: 170 };
    let width = 0;
    let height = 0;
    let nodes = [];
    let rafId = null;

    function createNodes() {
      const area = width * height;
      const count = Math.min(85, Math.max(32, Math.floor(area / 19000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        radius: Math.random() * 1.8 + 1.1,
        color: COLORS[i % COLORS.length],
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createNodes();
    }

    function drawFrame(time) {
      ctx.clearRect(0, 0, width, height);
      const maxDist = Math.min(165, Math.max(115, width * 0.13));

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];

        if (!prefersReducedMotion) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;

          if (mouse.x !== null && mouse.y !== null) {
            const dx = mouse.x - n.x;
            const dy = mouse.y - n.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < mouse.radius) {
              const pull = (1 - dist / mouse.radius) * 0.015;
              n.x += dx * pull;
              n.y += dy * pull;
            }
          }
        }

        for (let j = i + 1; j < nodes.length; j += 1) {
          const m = nodes[j];
          const dx = m.x - n.x;
          const dy = m.y - n.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.28;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle =
              (i + j) % 3 === 0
                ? `rgba(0, 240, 255, ${alpha})`
                : (i + j) % 3 === 1
                  ? `rgba(168, 85, 247, ${alpha})`
                  : `rgba(255, 42, 133, ${alpha * 0.85})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        const pulse = prefersReducedMotion ? 1 : 0.85 + 0.25 * Math.sin(time * 0.002 + n.phase);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * pulse, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.shadowColor = n.color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (mouse.x !== null && mouse.y !== null) {
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          const dist = Math.hypot(mouse.x - n.x, mouse.y - n.y);
          if (dist < mouse.radius) {
            const alpha = (1 - dist / mouse.radius) * 0.35;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
    }

    function animate(time) {
      drawFrame(time);
      rafId = window.requestAnimationFrame(animate);
    }

    window.addEventListener('mousemove', (event) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
      mouse.x = null;
      mouse.y = null;
    });

    window.addEventListener('resize', () => {
      resize();
      if (prefersReducedMotion) drawFrame(0);
    });

    resize();
    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }

  /* ---------- HUD Live Clock & Cursor Telemetry ---------- */
  function initTelemetry() {
    const clockEl = document.getElementById('hud-clock');
    const coordsEl = document.getElementById('hud-coords');

    function updateClock() {
      if (!clockEl) return;
      const now = new Date();
      const pad = (val) => String(val).padStart(2, '0');
      const formatted = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;
      clockEl.textContent = formatted;
    }

    updateClock();
    setInterval(updateClock, 1000);

    if (coordsEl) {
      window.addEventListener('mousemove', (event) => {
        const x = event.clientX.toFixed(1).padStart(5, '0');
        const y = event.clientY.toFixed(1).padStart(5, '0');
        coordsEl.textContent = `X: ${x} // Y: ${y}`;
      }, { passive: true });
    }
  }

  /* ---------- Puzzle Data by Difficulty & Level ---------- */
  const PUZZLE_SETS = {
    easy: {
      1: [
        {
          tier: 'EASY // LEVEL 01',
          sequence: [2, 6, 12, 20, 30],
          options: [36, 40, 42, 44],
          answer: 42,
          timeLimit: 30,
          explanation: 'Differences increase by +2 at each step (+4, +6, +8, +10, +12).',
        },
        {
          tier: 'EASY // LEVEL 01',
          sequence: [5, 10, 20, 35, 55],
          options: [70, 75, 80, 85],
          answer: 80,
          timeLimit: 30,
          explanation: 'Differences increase by +5 at each step (+5, +10, +15, +20, +25).',
        },
        {
          tier: 'EASY // LEVEL 01',
          sequence: [4, 9, 16, 25, 36],
          options: [45, 47, 49, 52],
          answer: 49,
          timeLimit: 30,
          explanation: 'Consecutive perfect squares (2², 3², 4², 5², 6², 7² = 49).',
        },
      ],
      2: [
        {
          tier: 'EASY // LEVEL 02',
          sequence: [3, 6, 12, 24, 48],
          options: [72, 84, 96, 108],
          answer: 96,
          timeLimit: 30,
          explanation: 'Each node doubles the previous value (48 × 2 = 96).',
        },
        {
          tier: 'EASY // LEVEL 02',
          sequence: [10, 14, 22, 34, 50],
          options: [66, 68, 70, 74],
          answer: 70,
          timeLimit: 30,
          explanation: 'Differences increase by +4 at each step (+4, +8, +12, +16, +20).',
        },
        {
          tier: 'EASY // LEVEL 02',
          sequence: [7, 14, 28, 56, 112],
          options: [168, 210, 224, 240],
          answer: 224,
          timeLimit: 30,
          explanation: 'Each node doubles the previous value (112 × 2 = 224).',
        },
      ],
      3: [
        {
          tier: 'EASY // LEVEL 03',
          sequence: [1, 4, 9, 16, 25],
          options: [30, 34, 36, 42],
          answer: 36,
          timeLimit: 30,
          explanation: 'Consecutive perfect squares (1², 2², 3², 4², 5², 6² = 36).',
        },
        {
          tier: 'EASY // LEVEL 03',
          sequence: [6, 11, 21, 36, 56],
          options: [76, 81, 86, 91],
          answer: 81,
          timeLimit: 30,
          explanation: 'Differences increase by +5 at each step (+5, +10, +15, +20, +25).',
        },
        {
          tier: 'EASY // LEVEL 03',
          sequence: [2, 8, 18, 32, 50],
          options: [68, 70, 72, 76],
          answer: 72,
          timeLimit: 30,
          explanation: 'Differences increase by +4 (+6, +10, +14, +18, +22 → 50 + 22 = 72).',
        },
      ],
    },
    medium: {
      1: [
        {
          tier: 'MEDIUM // LEVEL 01',
          sequence: [3, 7, 15, 31, 63],
          options: [95, 125, 127, 129],
          answer: 127,
          timeLimit: 30,
          explanation: 'Each node doubles the previous value and adds 1 (63 × 2 + 1 = 127).',
        },
        {
          tier: 'MEDIUM // LEVEL 01',
          sequence: [1, 8, 27, 64, 125],
          options: [196, 216, 225, 243],
          answer: 216,
          timeLimit: 30,
          explanation: 'Consecutive perfect cubes (1³, 2³, 3³, 4³, 5³, 6³ = 216).',
        },
        {
          tier: 'MEDIUM // LEVEL 01',
          sequence: [1, 4, 13, 40, 121],
          options: [242, 363, 364, 484],
          answer: 364,
          timeLimit: 35,
          explanation: 'Each node triples the previous value and adds 1 (121 × 3 + 1 = 364).',
        },
      ],
      2: [
        {
          tier: 'MEDIUM // LEVEL 02',
          sequence: [2, 6, 14, 30, 62],
          options: [94, 124, 126, 128],
          answer: 126,
          timeLimit: 30,
          explanation: 'Each node doubles the previous value and adds 2 (62 × 2 + 2 = 126).',
        },
        {
          tier: 'MEDIUM // LEVEL 02',
          sequence: [1, 3, 6, 10, 15],
          options: [19, 20, 21, 24],
          answer: 21,
          timeLimit: 30,
          explanation: 'Triangular progression (+2, +3, +4, +5, +6 → 15 + 6 = 21).',
        },
        {
          tier: 'MEDIUM // LEVEL 02',
          sequence: [4, 9, 19, 39, 79],
          options: [119, 157, 159, 161],
          answer: 159,
          timeLimit: 35,
          explanation: 'Each node doubles the previous value and adds 1 (79 × 2 + 1 = 159).',
        },
      ],
      3: [
        {
          tier: 'MEDIUM // LEVEL 03',
          sequence: [2, 5, 10, 17, 26],
          options: [35, 37, 39, 41],
          answer: 37,
          timeLimit: 30,
          explanation: 'Each term follows n² + 1 (1²+1, 2²+1, ..., 6²+1 = 37).',
        },
        {
          tier: 'MEDIUM // LEVEL 03',
          sequence: [3, 5, 8, 13, 21],
          options: [29, 32, 34, 36],
          answer: 34,
          timeLimit: 30,
          explanation: 'Each node is the sum of the previous two nodes (13 + 21 = 34).',
        },
        {
          tier: 'MEDIUM // LEVEL 03',
          sequence: [5, 12, 26, 54, 110],
          options: [216, 220, 222, 226],
          answer: 222,
          timeLimit: 35,
          explanation: 'Each node doubles the previous value and adds 2 (110 × 2 + 2 = 222).',
        },
      ],
    },
    hard: {
      1: [
        {
          tier: 'HARD // LEVEL 01',
          sequence: [2, 4, 12, 48, 240],
          options: [720, 960, 1200, 1440],
          answer: 1440,
          timeLimit: 30,
          explanation: 'The multiplier increases by +1 each step (×2, ×3, ×4, ×5, ×6 = 1440).',
        },
        {
          tier: 'HARD // LEVEL 01',
          sequence: [2, 6, 15, 31, 56],
          options: [81, 88, 92, 98],
          answer: 92,
          timeLimit: 35,
          explanation: 'Differences are consecutive squares (+4, +9, +16, +25, +36 → 56 + 36 = 92).',
        },
        {
          tier: 'HARD // LEVEL 01',
          sequence: [2, 10, 30, 68, 130],
          options: [196, 216, 222, 240],
          answer: 222,
          timeLimit: 35,
          explanation: 'Each term follows n³ + n (1³+1, 2³+2, ..., 6³+6 = 222).',
        },
      ],
      2: [
        {
          tier: 'HARD // LEVEL 02',
          sequence: [1, 2, 6, 24, 120],
          options: [600, 720, 840, 960],
          answer: 720,
          timeLimit: 30,
          explanation: 'Factorial progression: 1!, 2!, 3!, 4!, 5!, 6! = 720.',
        },
        {
          tier: 'HARD // LEVEL 02',
          sequence: [0, 6, 24, 60, 120],
          options: [180, 196, 210, 240],
          answer: 210,
          timeLimit: 35,
          explanation: 'Each term follows n³ − n (1³−1, 2³−2, ..., 6³−6 = 210).',
        },
        {
          tier: 'HARD // LEVEL 02',
          sequence: [1, 3, 4, 7, 11, 18],
          options: [25, 27, 29, 31],
          answer: 29,
          timeLimit: 35,
          explanation: 'Lucas sequence: each node equals the sum of the two prior nodes (11 + 18 = 29).',
        },
      ],
      3: [
        {
          tier: 'HARD // LEVEL 03',
          sequence: [4, 6, 12, 14, 28, 30],
          options: [32, 45, 58, 60],
          answer: 60,
          timeLimit: 30,
          explanation: 'Alternating operations (+2, ×2, +2, ×2, +2, ×2 → 30 × 2 = 60).',
        },
        {
          tier: 'HARD // LEVEL 03',
          sequence: [2, 12, 36, 80, 150],
          options: [220, 240, 252, 264],
          answer: 252,
          timeLimit: 35,
          explanation: 'Each term follows n² + n³ (6² + 6³ = 36 + 216 = 252).',
        },
        {
          tier: 'HARD // LEVEL 03',
          sequence: [3, 5, 11, 29, 83],
          options: [167, 243, 245, 249],
          answer: 245,
          timeLimit: 35,
          explanation: 'Differences triple at each step (+2, +6, +18, +54, +162 → 83 + 162 = 245).',
        },
      ],
    },
  };

  /* ---------- Progression Constants: Ranks, XP & Achievements ---------- */
  const STORAGE_KEY = 'mindtrace_progress_v1';

  const BASE_XP = {
    easy: 25,
    medium: 40,
    hard: 60,
  };

  const RANKS = [
    { level: 1, title: 'INITIATE', minXP: 0 },
    { level: 2, title: 'DECODER', minXP: 100 },
    { level: 3, title: 'CIPHER', minXP: 250 },
    { level: 4, title: 'ARCHITECT', minXP: 500 },
    { level: 5, title: 'OVERMIND', minXP: 900 },
  ];

  const ACHIEVEMENTS = [
    {
      id: 'first_solve',
      title: 'FIRST TRACE',
      desc: 'Solve your first neural puzzle.',
      icon: '<svg viewBox="0 0 24 24" fill="none"><path d="M13 2L4 14H12L11 22L20 10H12L13 2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    },
    {
      id: 'streak_5',
      title: 'SYNAPTIC SURGE',
      desc: 'Reach 5 correct answers in a row.',
      icon: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3C13.5 7 17 8.5 17 13A5 5 0 1 1 7 13C7 10.5 8.5 8.5 10 7C10.2 9 11.2 9.8 12 10.2C11.5 7.5 11.7 5 12 3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    },
    {
      id: 'level_complete',
      title: 'SECTOR BREACHED',
      desc: 'Complete a full puzzle level.',
      icon: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2L19 5V11C19 16 16 20 12 22C8 20 5 16 5 11V5L12 2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12L11 14L15 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>',
    },
    {
      id: 'xp_milestone',
      title: 'NEURAL OVERDRIVE',
      desc: 'Reach 250 Total XP.',
      icon: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2L14.8 8.2L21.5 9L16.5 13.6L17.9 20.3L12 16.9L6.1 20.3L7.5 13.6L2.5 9L9.2 8.2L12 2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    },
  ];

  function createDefaultProgress() {
    return {
      totalXP: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalSolved: 0,
      unlockedLevels: { easy: 1, medium: 1, hard: 1 },
      completedLevels: { easy: [], medium: [], hard: [] },
      achievements: [],
    };
  }

  function loadProgress() {
    const defaults = createDefaultProgress();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);

      return {
        totalXP: Number(parsed.totalXP) || 0,
        currentStreak: Number(parsed.currentStreak) || 0,
        bestStreak: Number(parsed.bestStreak) || 0,
        totalSolved: Number(parsed.totalSolved) || 0,
        unlockedLevels: {
          easy: Math.min(3, Math.max(1, Number(parsed.unlockedLevels?.easy) || 1)),
          medium: Math.min(3, Math.max(1, Number(parsed.unlockedLevels?.medium) || 1)),
          hard: Math.min(3, Math.max(1, Number(parsed.unlockedLevels?.hard) || 1)),
        },
        completedLevels: {
          easy: Array.isArray(parsed.completedLevels?.easy) ? parsed.completedLevels.easy : [],
          medium: Array.isArray(parsed.completedLevels?.medium) ? parsed.completedLevels.medium : [],
          hard: Array.isArray(parsed.completedLevels?.hard) ? parsed.completedLevels.hard : [],
        },
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      };
    } catch {
      return defaults;
    }
  }

  function saveProgress(progress) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function getRankInfo(totalXP) {
    let current = RANKS[0];
    let next = RANKS[1];

    for (let i = 0; i < RANKS.length; i += 1) {
      if (totalXP >= RANKS[i].minXP) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }

    if (!next) {
      return {
        shortCode: `RNK 0${current.level}`,
        fullTitle: `LVL 0${current.level} // ${current.title}`,
        percent: 100,
        progressText: 'MAX CLEARANCE ACHIEVED',
      };
    }

    const span = next.minXP - current.minXP;
    const gained = totalXP - current.minXP;
    const percent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

    return {
      shortCode: `RNK 0${current.level}`,
      fullTitle: `LVL 0${current.level} // ${current.title}`,
      percent,
      progressText: `${totalXP} / ${next.minXP} XP TO ${next.title}`,
    };
  }

  /* ---------- Interactive Controls & Puzzle Game Engine ---------- */
  function initGameEngine() {
    const landingScreen = document.getElementById('landing-screen');
    const gameScreen = document.getElementById('game-screen');
    const resultsScreen = document.getElementById('results-screen');

    const diffButtons = document.querySelectorAll('.diff-btn');
    const levelGridEl = document.getElementById('level-grid');
    const startBtn = document.getElementById('start-btn');
    const abortBtn = document.getElementById('abort-btn');
    const nextBtn = document.getElementById('next-btn');
    const nextBtnLabel = document.getElementById('next-btn-label');
    const nextLevelBtn = document.getElementById('next-level-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const homeBtn = document.getElementById('home-btn');

    const audioToggle = document.getElementById('audio-toggle');
    const audioLabel = document.getElementById('audio-label');
    const cards = document.querySelectorAll('.telemetry-card');

    const hudRankEl = document.getElementById('hud-rank');
    const hudXpEl = document.getElementById('hud-xp');
    const profileRankEl = document.getElementById('profile-rank');
    const profileXpEl = document.getElementById('profile-xp');
    const profileStreakEl = document.getElementById('profile-streak');
    const xpProgressLabelEl = document.getElementById('xp-progress-label');
    const xpProgressPctEl = document.getElementById('xp-progress-pct');
    const xpBarFillEl = document.getElementById('xp-bar-fill');
    const achievementsCountEl = document.getElementById('achievements-count');
    const achievementsGridEl = document.getElementById('achievements-grid');

    const levelEl = document.getElementById('game-level');
    const timerEl = document.getElementById('game-timer');
    const scoreEl = document.getElementById('game-score');
    const streakEl = document.getElementById('game-streak');
    const progressFillEl = document.getElementById('level-progress-fill');
    const difficultyEl = document.getElementById('puzzle-difficulty');
    const counterEl = document.getElementById('puzzle-counter');
    const sequenceRowEl = document.getElementById('sequence-row');
    const optionsGridEl = document.getElementById('options-grid');
    const feedbackBoxEl = document.getElementById('feedback-box');
    const feedbackStatusEl = document.getElementById('feedback-status');
    const feedbackDetailEl = document.getElementById('feedback-detail');

    const finalScoreEl = document.getElementById('final-score');
    const finalSolvedEl = document.getElementById('final-solved');
    const finalXpEl = document.getElementById('final-xp');
    const finalAccuracyEl = document.getElementById('final-accuracy');
    const resultsUnlockBannerEl = document.getElementById('results-unlock-banner');
    const resultsRankLabelEl = document.getElementById('results-rank-label');
    const resultsTotalXpEl = document.getElementById('results-total-xp');
    const resultsXpFillEl = document.getElementById('results-xp-fill');
    const resultsRankEl = document.getElementById('results-rank');
    const resultsSummaryEl = document.getElementById('results-summary');
    const resultsBreakdownEl = document.getElementById('results-breakdown');

    const toastEl = document.getElementById('achievement-toast');
    const toastIconEl = document.getElementById('toast-icon');
    const toastTitleEl = document.getElementById('toast-title');
    const toastDescEl = document.getElementById('toast-desc');

    const progress = loadProgress();
    let selectedDifficulty = 'easy';
    let selectedLevel = 1;
    let currentPuzzles = PUZZLE_SETS[selectedDifficulty][selectedLevel];
    let currentIndex = 0;
    let score = 0;
    let runXP = 0;
    let timeLeft = 0;
    let timerId = null;
    let hasAnswered = false;
    let resultsHistory = [];
    let activeScreen = landingScreen;
    let targetNodeEl = null;

    const toastQueue = [];
    let isShowingToast = false;

    if (audioToggle && audioLabel) {
      audioToggle.addEventListener('click', () => {
        const active = AudioEngine.toggle();
        audioToggle.setAttribute('aria-pressed', String(active));
        audioLabel.textContent = active ? 'SFX: ON' : 'SFX: OFF';
      });
    }

    cards.forEach((card) => {
      card.addEventListener('mouseenter', () => AudioEngine.hover());
    });

    if (startBtn) {
      startBtn.addEventListener('mouseenter', () => AudioEngine.hover());
    }

    /* Achievement Toast Queue */
    function processToastQueue() {
      if (isShowingToast || toastQueue.length === 0 || !toastEl) return;

      isShowingToast = true;
      const badge = toastQueue.shift();

      if (toastIconEl) toastIconEl.innerHTML = badge.icon;
      if (toastTitleEl) toastTitleEl.textContent = badge.title;
      if (toastDescEl) toastDescEl.textContent = badge.desc;

      toastEl.hidden = false;
      AudioEngine.achievement();
      window.requestAnimationFrame(() => {
        toastEl.classList.add('is-visible');
      });

      window.setTimeout(() => {
        toastEl.classList.remove('is-visible');
        window.setTimeout(() => {
          toastEl.hidden = true;
          isShowingToast = false;
          processToastQueue();
        }, 320);
      }, 3000);
    }

    function unlockAchievement(id) {
      if (progress.achievements.includes(id)) return false;
      const badge = ACHIEVEMENTS.find((item) => item.id === id);
      if (!badge) return false;

      progress.achievements.push(id);
      saveProgress(progress);
      toastQueue.push(badge);
      processToastQueue();
      renderProgressionHub();
      return true;
    }

    function checkAchievements(levelCompletedNow = false) {
      if (progress.totalSolved >= 1) unlockAchievement('first_solve');
      if (progress.bestStreak >= 5) unlockAchievement('streak_5');
      if (levelCompletedNow) unlockAchievement('level_complete');
      if (progress.totalXP >= 250) unlockAchievement('xp_milestone');
    }

    /* Render XP Bar, Streak, Levels & Badges */
    function renderProgressionHub() {
      const rank = getRankInfo(progress.totalXP);

      if (hudRankEl) hudRankEl.textContent = rank.shortCode;
      if (hudXpEl) hudXpEl.textContent = `${progress.totalXP} XP`;
      if (profileRankEl) profileRankEl.textContent = rank.fullTitle;
      if (profileXpEl) profileXpEl.textContent = `${progress.totalXP} XP`;
      if (profileStreakEl) {
        profileStreakEl.textContent = `${progress.currentStreak}x / ${progress.bestStreak}x`;
      }
      if (xpProgressLabelEl) xpProgressLabelEl.textContent = rank.progressText;
      if (xpProgressPctEl) xpProgressPctEl.textContent = `${rank.percent}%`;
      if (xpBarFillEl) xpBarFillEl.style.width = `${rank.percent}%`;

      if (achievementsCountEl) {
        achievementsCountEl.textContent = `${progress.achievements.length} / ${ACHIEVEMENTS.length} UNLOCKED`;
      }

      if (achievementsGridEl) {
        achievementsGridEl.innerHTML = '';
        ACHIEVEMENTS.forEach((badge) => {
          const unlocked = progress.achievements.includes(badge.id);
          const card = document.createElement('article');
          card.className = `achievement-badge ${unlocked ? 'is-unlocked' : 'is-locked'}`;
          card.innerHTML = `
            <div class="badge-top">
              <div class="badge-icon" aria-hidden="true">${badge.icon}</div>
              <span class="badge-status">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
            </div>
            <h3 class="badge-name">${badge.title}</h3>
            <p class="badge-desc">${badge.desc}</p>
          `;
          achievementsGridEl.appendChild(card);
        });
      }
    }

    function renderLevelSelector() {
      if (!levelGridEl) return;
      const unlockedMax = progress.unlockedLevels[selectedDifficulty] || 1;
      const completedList = progress.completedLevels[selectedDifficulty] || [];

      if (selectedLevel > unlockedMax) {
        selectedLevel = unlockedMax;
      }

      levelGridEl.innerHTML = '';
      const lockSvg =
        '<svg class="level-lock-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M8 11V7A4 4 0 0 1 16 7V11" stroke="currentColor" stroke-width="1.8"/></svg>';

      [1, 2, 3].forEach((lvlNum) => {
        const isUnlocked = lvlNum <= unlockedMax;
        const isCompleted = completedList.includes(lvlNum);
        const isSelected = isUnlocked && lvlNum === selectedLevel;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'level-btn';
        if (isUnlocked) btn.classList.add('is-unlocked');
        else btn.classList.add('is-locked');
        if (isSelected) btn.classList.add('is-selected');
        btn.disabled = !isUnlocked;
        btn.dataset.level = String(lvlNum);
        btn.setAttribute('aria-pressed', String(isSelected));

        const stateClass = !isUnlocked
          ? 'state-locked'
          : isCompleted
            ? 'state-completed'
            : 'state-unlocked';
        const stateText = !isUnlocked ? 'LOCKED' : isCompleted ? 'CLEARED' : 'UNLOCKED';
        const subText = !isUnlocked
          ? `${lockSvg}<span>Complete Level 0${lvlNum - 1}</span>`
          : `<span>3 Neural Puzzles</span>`;

        btn.innerHTML = `
          <div class="level-btn-top">
            <span class="level-btn-title">LEVEL 0${lvlNum}</span>
            <span class="level-btn-state ${stateClass}">${stateText}</span>
          </div>
          <div class="level-btn-sub">${subText}</div>
        `;

        if (isUnlocked) {
          btn.addEventListener('mouseenter', () => AudioEngine.hover());
          btn.addEventListener('click', () => {
            AudioEngine.activate();
            selectedLevel = lvlNum;
            renderLevelSelector();
          });
        }

        levelGridEl.appendChild(btn);
      });
    }

    function selectDifficulty(levelKey) {
      if (!PUZZLE_SETS[levelKey]) return;
      selectedDifficulty = levelKey;

      diffButtons.forEach((btn) => {
        const isMatch = btn.dataset.difficulty === levelKey;
        btn.classList.toggle('is-selected', isMatch);
        btn.setAttribute('aria-pressed', String(isMatch));
      });

      const maxUnlocked = progress.unlockedLevels[levelKey] || 1;
      if (selectedLevel > maxUnlocked) {
        selectedLevel = maxUnlocked;
      }

      renderLevelSelector();
    }

    diffButtons.forEach((btn) => {
      btn.addEventListener('mouseenter', () => AudioEngine.hover());
      btn.addEventListener('click', () => {
        AudioEngine.activate();
        selectDifficulty(btn.dataset.difficulty);
      });
    });

    function switchScreen(nextScreen) {
      if (!nextScreen || nextScreen === activeScreen) return;

      const previousScreen = activeScreen;
      activeScreen = nextScreen;

      if (previousScreen) {
        previousScreen.classList.remove('is-active');
      }

      const transitionDelay = prefersReducedMotion ? 0 : 240;

      window.setTimeout(() => {
        if (previousScreen) {
          previousScreen.hidden = true;
        }
        nextScreen.hidden = false;
        window.requestAnimationFrame(() => {
          nextScreen.classList.add('is-active');
        });
      }, transitionDelay);
    }

    function stopTimer() {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    function updateTimerDisplay() {
      if (!timerEl) return;
      const padded = String(timeLeft).padStart(2, '0');
      timerEl.textContent = `${padded}s`;
      timerEl.classList.toggle('is-urgent', timeLeft <= 10);
    }

    function updateScoreDisplay() {
      if (!scoreEl) return;
      scoreEl.textContent = String(score).padStart(4, '0');
    }

    function updateStreakDisplay() {
      if (!streakEl) return;
      streakEl.textContent = `${progress.currentStreak}x`;
      streakEl.classList.toggle('is-hot', progress.currentStreak >= 2);
    }

    function startTimer(seconds) {
      stopTimer();
      timeLeft = seconds;
      updateTimerDisplay();

      timerId = window.setInterval(() => {
        timeLeft -= 1;
        updateTimerDisplay();

        if (timeLeft <= 0) {
          stopTimer();
          handleTimeout();
        }
      }, 1000);
    }

    function renderSequence(numbers) {
      if (!sequenceRowEl) return;
      sequenceRowEl.innerHTML = '';

      numbers.forEach((num) => {
        const node = document.createElement('div');
        node.className = 'seq-node';
        node.textContent = String(num);
        sequenceRowEl.appendChild(node);

        const link = document.createElement('span');
        link.className = 'seq-link';
        link.setAttribute('aria-hidden', 'true');
        sequenceRowEl.appendChild(link);
      });

      targetNodeEl = document.createElement('div');
      targetNodeEl.className = 'seq-node is-target';
      targetNodeEl.textContent = '?';
      sequenceRowEl.appendChild(targetNodeEl);
    }

    function renderOptions(puzzle) {
      if (!optionsGridEl) return;
      optionsGridEl.innerHTML = '';
      const keys = ['A', 'B', 'C', 'D'];

      puzzle.options.forEach((optionValue, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.dataset.value = String(optionValue);

        const keySpan = document.createElement('span');
        keySpan.className = 'option-key';
        keySpan.textContent = `[OPT_${keys[idx]}]`;

        const valSpan = document.createElement('span');
        valSpan.className = 'option-val';
        valSpan.textContent = String(optionValue);

        btn.appendChild(keySpan);
        btn.appendChild(valSpan);

        btn.addEventListener('mouseenter', () => {
          if (!hasAnswered) AudioEngine.hover();
        });
        btn.addEventListener('click', () => handleAnswer(optionValue, btn));

        optionsGridEl.appendChild(btn);
      });
    }

    function showFeedback(isSuccess, statusText, detailText) {
      if (!feedbackBoxEl || !feedbackStatusEl || !feedbackDetailEl) return;
      feedbackBoxEl.classList.remove('is-success', 'is-error');
      feedbackBoxEl.classList.add(isSuccess ? 'is-success' : 'is-error');
      feedbackStatusEl.textContent = statusText;
      feedbackDetailEl.textContent = detailText;
      feedbackBoxEl.hidden = false;
    }

    function lockOptions(correctValue, chosenValue) {
      if (!optionsGridEl) return;
      const buttons = optionsGridEl.querySelectorAll('.option-btn');

      buttons.forEach((btn) => {
        btn.disabled = true;
        const val = Number(btn.dataset.value);

        if (val === correctValue) {
          btn.classList.add('is-correct');
        } else if (val === chosenValue) {
          btn.classList.add('is-wrong');
        } else {
          btn.classList.add('is-dimmed');
        }
      });
    }

    function handleAnswer(selectedValue, clickedButton) {
      if (hasAnswered) return;
      hasAnswered = true;
      stopTimer();

      const puzzle = currentPuzzles[currentIndex];
      const isCorrect = selectedValue === puzzle.answer;

      lockOptions(puzzle.answer, selectedValue);

      if (targetNodeEl) {
        targetNodeEl.textContent = String(puzzle.answer);
        targetNodeEl.classList.remove('is-target');
        targetNodeEl.classList.add(isCorrect ? 'is-solved' : 'is-missed');
      }

      if (isCorrect) {
        const basePoints = 100;
        const timeBonus = timeLeft * 5;
        const earned = basePoints + timeBonus;
        score += earned;
        updateScoreDisplay();

        progress.currentStreak += 1;
        progress.bestStreak = Math.max(progress.bestStreak, progress.currentStreak);
        progress.totalSolved += 1;

        const baseXP = BASE_XP[selectedDifficulty] || 25;
        const streakBonusXP = Math.min(progress.currentStreak - 1, 5) * 10;
        const earnedXP = baseXP + streakBonusXP;
        progress.totalXP += earnedXP;
        runXP += earnedXP;

        saveProgress(progress);
        updateStreakDisplay();
        renderProgressionHub();
        checkAchievements(false);

        AudioEngine.success();
        const xpNote = streakBonusXP > 0
          ? `+${earnedXP} XP (+${streakBonusXP} STREAK)`
          : `+${earnedXP} XP`;
        showFeedback(
          true,
          `SIGNAL VERIFIED // +${earned} PTS // ${xpNote}`,
          puzzle.explanation
        );
      } else {
        progress.currentStreak = 0;
        saveProgress(progress);
        updateStreakDisplay();
        renderProgressionHub();

        AudioEngine.error();
        if (clickedButton) clickedButton.blur();
        showFeedback(
          false,
          `DECRYPTION MISMATCH // STREAK RESET // NODE: ${puzzle.answer}`,
          puzzle.explanation
        );
      }

      resultsHistory.push({
        label: `NODE 0${currentIndex + 1}`,
        correct: isCorrect,
        timedOut: false,
        answer: puzzle.answer,
      });

      if (nextBtn) {
        nextBtn.disabled = false;
        nextBtn.focus();
      }
    }

    function handleTimeout() {
      if (hasAnswered) return;
      hasAnswered = true;

      const puzzle = currentPuzzles[currentIndex];
      lockOptions(puzzle.answer, null);

      if (targetNodeEl) {
        targetNodeEl.textContent = String(puzzle.answer);
        targetNodeEl.classList.remove('is-target');
        targetNodeEl.classList.add('is-missed');
      }

      progress.currentStreak = 0;
      saveProgress(progress);
      updateStreakDisplay();
      renderProgressionHub();

      AudioEngine.error();
      showFeedback(
        false,
        `TIME EXPIRED // STREAK RESET // NODE: ${puzzle.answer}`,
        puzzle.explanation
      );

      resultsHistory.push({
        label: `NODE 0${currentIndex + 1}`,
        correct: false,
        timedOut: true,
        answer: puzzle.answer,
      });

      if (nextBtn) {
        nextBtn.disabled = false;
        nextBtn.focus();
      }
    }

    function loadPuzzle(index) {
      const puzzle = currentPuzzles[index];
      if (!puzzle) return;

      hasAnswered = false;

      if (levelEl) levelEl.textContent = `LEVEL 0${selectedLevel}`;
      if (difficultyEl) difficultyEl.textContent = puzzle.tier;
      if (counterEl) counterEl.textContent = `PUZZLE ${index + 1} OF ${currentPuzzles.length}`;
      if (progressFillEl) {
        progressFillEl.style.width = `${((index + 1) / currentPuzzles.length) * 100}%`;
      }

      if (feedbackBoxEl) feedbackBoxEl.hidden = true;
      if (nextBtn) nextBtn.disabled = true;
      if (nextBtnLabel) {
        nextBtnLabel.textContent = index === currentPuzzles.length - 1 ? 'VIEW RESULTS' : 'NEXT PUZZLE';
      }

      updateStreakDisplay();
      renderSequence(puzzle.sequence);
      renderOptions(puzzle);
      startTimer(puzzle.timeLimit);
    }

    function showResults() {
      stopTimer();
      const totalPuzzles = currentPuzzles.length;
      const solvedCount = resultsHistory.filter((item) => item.correct).length;
      const accuracy = Math.round((solvedCount / totalPuzzles) * 100);
      const diffLabel = selectedDifficulty.toUpperCase();

      let unlockedNewLevel = false;
      const levelPassed = solvedCount >= 1;

      if (levelPassed) {
        const completed = progress.completedLevels[selectedDifficulty];
        if (!completed.includes(selectedLevel)) {
          completed.push(selectedLevel);
        }
        if (selectedLevel < 3 && progress.unlockedLevels[selectedDifficulty] < selectedLevel + 1) {
          progress.unlockedLevels[selectedDifficulty] = selectedLevel + 1;
          unlockedNewLevel = true;
        }
        saveProgress(progress);
        checkAchievements(true);
      }

      renderLevelSelector();
      renderProgressionHub();

      let rank = 'SYSTEM REBOOT';
      let summary = `${diffLabel} Level 0${selectedLevel} unstable. Solve at least 1 puzzle to unlock the next sector.`;

      if (solvedCount === totalPuzzles) {
        rank = 'NEURAL ARCHITECT';
        summary = `Flawless cognitive sync across ${diffLabel} Level 0${selectedLevel}. Maximum grid clearance achieved.`;
      } else if (solvedCount === 2) {
        rank = 'GRID OPERATIVE';
        summary = `Strong ${diffLabel} Level 0${selectedLevel} decryption performance. Sector cleared.`;
      } else if (solvedCount === 1) {
        rank = 'SIGNAL RUNNER';
        summary = `${diffLabel} Level 0${selectedLevel} cleared. Keep building your streak for bonus XP.`;
      }

      const rankInfo = getRankInfo(progress.totalXP);
      if (finalScoreEl) finalScoreEl.textContent = String(score).padStart(4, '0');
      if (finalSolvedEl) finalSolvedEl.textContent = `${solvedCount} / ${totalPuzzles}`;
      if (finalXpEl) finalXpEl.textContent = `+${runXP} XP`;
      if (finalAccuracyEl) finalAccuracyEl.textContent = `${accuracy}%`;
      if (resultsRankEl) resultsRankEl.textContent = rank;
      if (resultsSummaryEl) resultsSummaryEl.textContent = summary;

      if (resultsRankLabelEl) resultsRankLabelEl.textContent = rankInfo.fullTitle;
      if (resultsTotalXpEl) resultsTotalXpEl.textContent = `${progress.totalXP} XP TOTAL`;
      if (resultsXpFillEl) resultsXpFillEl.style.width = `${rankInfo.percent}%`;

      if (resultsUnlockBannerEl) {
        if (unlockedNewLevel) {
          resultsUnlockBannerEl.textContent = `NEW SECTOR UNLOCKED // ${diffLabel} LEVEL 0${selectedLevel + 1} ONLINE`;
          resultsUnlockBannerEl.hidden = false;
        } else if (levelPassed && selectedLevel === 3) {
          resultsUnlockBannerEl.textContent = `ALL ${diffLabel} LEVELS CLEARED // FULL PROTOCOL MASTERY`;
          resultsUnlockBannerEl.hidden = false;
        } else {
          resultsUnlockBannerEl.hidden = true;
        }
      }

      if (nextLevelBtn) {
        const canAdvance = selectedLevel < 3 && progress.unlockedLevels[selectedDifficulty] >= selectedLevel + 1;
        nextLevelBtn.hidden = !canAdvance;
      }

      if (resultsBreakdownEl) {
        resultsBreakdownEl.innerHTML = '';
        resultsHistory.forEach((entry) => {
          const row = document.createElement('div');
          row.className = 'breakdown-row';

          const left = document.createElement('span');
          left.textContent = `${entry.label} // TARGET NODE: ${entry.answer}`;

          const right = document.createElement('span');
          right.className = `breakdown-status ${entry.correct ? 'is-pass' : 'is-fail'}`;
          right.textContent = entry.correct
            ? 'VERIFIED'
            : entry.timedOut
              ? 'TIMED OUT'
              : 'MISMATCH';

          row.appendChild(left);
          row.appendChild(right);
          resultsBreakdownEl.appendChild(row);
        });
      }

      AudioEngine.activate();
      switchScreen(resultsScreen);
    }

    function startGame() {
      currentPuzzles = PUZZLE_SETS[selectedDifficulty][selectedLevel];
      currentIndex = 0;
      score = 0;
      runXP = 0;
      resultsHistory = [];
      updateScoreDisplay();
      updateStreakDisplay();
      AudioEngine.activate();
      loadPuzzle(0);
      switchScreen(gameScreen);
    }

    function returnHome() {
      stopTimer();
      AudioEngine.dismiss();
      renderLevelSelector();
      renderProgressionHub();
      switchScreen(landingScreen);
    }

    if (startBtn) startBtn.addEventListener('click', startGame);
    if (abortBtn) abortBtn.addEventListener('click', returnHome);
    if (playAgainBtn) playAgainBtn.addEventListener('click', startGame);
    if (homeBtn) homeBtn.addEventListener('click', returnHome);

    if (nextLevelBtn) {
      nextLevelBtn.addEventListener('click', () => {
        if (selectedLevel < 3 && progress.unlockedLevels[selectedDifficulty] >= selectedLevel + 1) {
          selectedLevel += 1;
          renderLevelSelector();
          startGame();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (!hasAnswered) return;
        AudioEngine.activate();
        currentIndex += 1;

        if (currentIndex < currentPuzzles.length) {
          loadPuzzle(currentIndex);
        } else {
          showResults();
        }
      });
    }

    window.addEventListener('keydown', (event) => {
      if (
        event.key === 'Enter' &&
        activeScreen === landingScreen &&
        document.activeElement === document.body
      ) {
        startGame();
      }
    });

    /* Initial UI Render from localStorage */
    renderLevelSelector();
    renderProgressionHub();
  }

  /* ---------- Boot Sequence ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initNeuralCanvas();
    initTelemetry();
    initGameEngine();
  });
})();
