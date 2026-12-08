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

  /* ---------- Puzzle Data (Increasing Difficulty) ---------- */
  const PUZZLES = [
    {
      level: 'LEVEL 01',
      tier: 'TIER 01 // STANDARD',
      sequence: [2, 6, 12, 20, 30],
      options: [36, 40, 42, 44],
      answer: 42,
      timeLimit: 30,
      explanation: 'Differences increase by +2 at each step (+4, +6, +8, +10, +12).',
    },
    {
      level: 'LEVEL 02',
      tier: 'TIER 02 // ELEVATED',
      sequence: [3, 7, 15, 31, 63],
      options: [95, 125, 127, 129],
      answer: 127,
      timeLimit: 30,
      explanation: 'Each node doubles the previous value and adds 1 (63 × 2 + 1 = 127).',
    },
    {
      level: 'LEVEL 03',
      tier: 'TIER 03 // CRITICAL',
      sequence: [1, 4, 13, 40, 121],
      options: [242, 363, 364, 484],
      answer: 364,
      timeLimit: 35,
      explanation: 'Each node triples the previous value and adds 1 (121 × 3 + 1 = 364).',
    },
  ];

  /* ---------- Interactive Controls & Puzzle Game Engine ---------- */
  function initGameEngine() {
    const landingScreen = document.getElementById('landing-screen');
    const gameScreen = document.getElementById('game-screen');
    const resultsScreen = document.getElementById('results-screen');

    const startBtn = document.getElementById('start-btn');
    const abortBtn = document.getElementById('abort-btn');
    const nextBtn = document.getElementById('next-btn');
    const nextBtnLabel = document.getElementById('next-btn-label');
    const playAgainBtn = document.getElementById('play-again-btn');
    const homeBtn = document.getElementById('home-btn');

    const audioToggle = document.getElementById('audio-toggle');
    const audioLabel = document.getElementById('audio-label');
    const cards = document.querySelectorAll('.telemetry-card');

    const levelEl = document.getElementById('game-level');
    const timerEl = document.getElementById('game-timer');
    const scoreEl = document.getElementById('game-score');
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
    const finalAccuracyEl = document.getElementById('final-accuracy');
    const resultsRankEl = document.getElementById('results-rank');
    const resultsSummaryEl = document.getElementById('results-summary');
    const resultsBreakdownEl = document.getElementById('results-breakdown');

    let currentIndex = 0;
    let score = 0;
    let timeLeft = 0;
    let timerId = null;
    let hasAnswered = false;
    let resultsHistory = [];
    let activeScreen = landingScreen;
    let targetNodeEl = null;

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

      const puzzle = PUZZLES[currentIndex];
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

        AudioEngine.success();
        showFeedback(
          true,
          `SIGNAL VERIFIED // +${earned} PTS (BASE ${basePoints} + ${timeBonus} TIME BONUS)`,
          puzzle.explanation
        );
      } else {
        AudioEngine.error();
        if (clickedButton) clickedButton.blur();
        showFeedback(
          false,
          `DECRYPTION MISMATCH // CORRECT NODE: ${puzzle.answer}`,
          puzzle.explanation
        );
      }

      resultsHistory.push({
        level: puzzle.level,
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

      const puzzle = PUZZLES[currentIndex];
      lockOptions(puzzle.answer, null);

      if (targetNodeEl) {
        targetNodeEl.textContent = String(puzzle.answer);
        targetNodeEl.classList.remove('is-target');
        targetNodeEl.classList.add('is-missed');
      }

      AudioEngine.error();
      showFeedback(
        false,
        `TIME EXPIRED // CORRECT NODE: ${puzzle.answer} (+0 PTS)`,
        puzzle.explanation
      );

      resultsHistory.push({
        level: puzzle.level,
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
      const puzzle = PUZZLES[index];
      if (!puzzle) return;

      hasAnswered = false;

      if (levelEl) levelEl.textContent = puzzle.level;
      if (difficultyEl) difficultyEl.textContent = puzzle.tier;
      if (counterEl) counterEl.textContent = `PUZZLE ${index + 1} OF ${PUZZLES.length}`;
      if (progressFillEl) {
        progressFillEl.style.width = `${((index + 1) / PUZZLES.length) * 100}%`;
      }

      if (feedbackBoxEl) feedbackBoxEl.hidden = true;
      if (nextBtn) nextBtn.disabled = true;
      if (nextBtnLabel) {
        nextBtnLabel.textContent = index === PUZZLES.length - 1 ? 'VIEW RESULTS' : 'NEXT PUZZLE';
      }

      renderSequence(puzzle.sequence);
      renderOptions(puzzle);
      startTimer(puzzle.timeLimit);
    }

    function showResults() {
      stopTimer();
      const solvedCount = resultsHistory.filter((item) => item.correct).length;
      const accuracy = Math.round((solvedCount / PUZZLES.length) * 100);

      let rank = 'SYSTEM REBOOT';
      let summary = 'Signal link unstable. Recalibrate your pattern recognition and run the trace again.';

      if (solvedCount === 3) {
        rank = 'NEURAL ARCHITECT';
        summary = 'Flawless cognitive sync across all three cipher tiers. Maximum grid clearance achieved.';
      } else if (solvedCount === 2) {
        rank = 'GRID OPERATIVE';
        summary = 'Strong neural decryption performance. One sequence node escaped full synchronization.';
      } else if (solvedCount === 1) {
        rank = 'SIGNAL RUNNER';
        summary = 'Partial trace established. Continue training to master high-tier sequence encryption.';
      }

      if (finalScoreEl) finalScoreEl.textContent = String(score).padStart(4, '0');
      if (finalSolvedEl) finalSolvedEl.textContent = `${solvedCount} / ${PUZZLES.length}`;
      if (finalAccuracyEl) finalAccuracyEl.textContent = `${accuracy}%`;
      if (resultsRankEl) resultsRankEl.textContent = rank;
      if (resultsSummaryEl) resultsSummaryEl.textContent = summary;

      if (resultsBreakdownEl) {
        resultsBreakdownEl.innerHTML = '';
        resultsHistory.forEach((entry) => {
          const row = document.createElement('div');
          row.className = 'breakdown-row';

          const left = document.createElement('span');
          left.textContent = `${entry.level} // TARGET NODE: ${entry.answer}`;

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
      currentIndex = 0;
      score = 0;
      resultsHistory = [];
      updateScoreDisplay();
      AudioEngine.activate();
      loadPuzzle(0);
      switchScreen(gameScreen);
    }

    function returnHome() {
      stopTimer();
      AudioEngine.dismiss();
      switchScreen(landingScreen);
    }

    if (startBtn) startBtn.addEventListener('click', startGame);
    if (abortBtn) abortBtn.addEventListener('click', returnHome);
    if (playAgainBtn) playAgainBtn.addEventListener('click', startGame);
    if (homeBtn) homeBtn.addEventListener('click', returnHome);

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (!hasAnswered) return;
        AudioEngine.activate();
        currentIndex += 1;

        if (currentIndex < PUZZLES.length) {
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
  }

  /* ---------- Boot Sequence ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initNeuralCanvas();
    initTelemetry();
    initGameEngine();
  });
})();
