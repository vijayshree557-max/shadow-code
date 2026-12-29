(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const canvasContainer = canvas.parentElement;
  const levelDisplay = document.getElementById("level-display");
  const movesDisplay = document.getElementById("moves-display");
  const scoreDisplay = document.getElementById("score-display");
  const timerStat = document.getElementById("timer-stat");
  const timerDisplay = document.getElementById("timer-display");
  const statusDisplay = document.getElementById("status-display");
  const levelTitle = document.getElementById("level-title");
  const levelDesc = document.getElementById("level-desc");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMsg = document.getElementById("overlay-msg");
  const mainMenu = document.getElementById("main-menu");
  const gameView = document.getElementById("game-view");
  const menuPlayBtn = document.getElementById("menu-play-btn");
  const menuInstructionsBtn = document.getElementById("menu-instructions-btn");
  const menuInstructionsBox = document.getElementById("menu-instructions-box");
  const menuLevelButtons = Array.from(document.querySelectorAll(".menu-level-btn"));
  const menuBtn = document.getElementById("menu-btn");
  const muteBtn = document.getElementById("mute-btn");

  const overlayBtn = document.getElementById("overlay-btn");
  const restartBtn = document.getElementById("restart-btn");
  const helpBtn = document.getElementById("help-btn");
  const helpPanel = document.getElementById("help-panel");
  const matchButtons = Array.from(document.querySelectorAll(".match-btn"));
  const matchFeedback = document.getElementById("match-feedback");
  const levelButtons = Array.from(document.querySelectorAll(".level-btn"));
  const dpadButtons = Array.from(document.querySelectorAll(".dpad-btn"));

  const LEVELS = window.SHADOW_LEVELS || [];

  const state = {
    levelIndex: 0,
    unlockedLevel: LEVELS.length - 1,
    grid: [],
    rows: 8,
    cols: 8,
    player: { x: 1, y: 1 },
    visualPlayer: { x: 1, y: 1 },
    history: [],
    shadow: null,
    visualShadow: null,
    moves: 0,
    score: 0,
    timeLeft: null,
    matchedThisLevel: false,
    phase: 0, // Used in Level 3
    exitUnlocked: false,
    gameOver: false,
    won: false
  };

  function loadLevel(index) {
    const level = LEVELS[index];
    if (!level) return;

    state.levelIndex = index;
    state.grid = level.grid.map((row) => row.split(""));
    state.rows = state.grid.length;
    state.cols = state.grid[0].length;
    state.moves = 0;
    state.matchedThisLevel = false;
    state.history = [];
    state.shadow = null;
    state.phase = 0;
    state.lasersDisabled = false;
    state.timeLeft = index === 1 ? 60 : null;
    if (state.timeLeft !== null) {
      timerStat.classList.remove("hidden");
      timerDisplay.textContent = `${state.timeLeft}s`;
    } else {
      timerStat.classList.add("hidden");
    }
    state.gameOver = false;
    state.won = false;
    state.exitUnlocked = level.mechanic !== "echo";

    for (let y = 0; y < state.rows; y++) {
      for (let x = 0; x < state.cols; x++) {
        if (state.grid[y][x] === "S") {
          state.player = { x, y };
          state.visualPlayer = { x, y };
          state.visualShadow = null;
        }
      }
    }

    state.history.push({ x: state.player.x, y: state.player.y });

    levelDisplay.textContent = `${index + 1} / ${LEVELS.length}`;
    movesDisplay.textContent = "0";
    setStatus("ACTIVE", "status-active");
    levelTitle.textContent = level.title;
    levelDesc.textContent = level.description;

    document.body.classList.toggle("theme-level-2", index === 1);
    document.body.classList.toggle("theme-level-3", index === 2);
    updateLevelButtons();

    muteBtn.addEventListener("click", () => {
    if (!window.ShadowAudio) return;
    const isMuted = window.ShadowAudio.toggleMute();
    muteBtn.textContent = isMuted ? "Sound: Off" : "Sound: On";
  });

  matchButtons.forEach((btn) => {
      btn.classList.remove("correct", "incorrect");
    });
    matchFeedback.className = "match-feedback hidden";
    matchFeedback.textContent = "";

    hideOverlay();
    if (canvasContainer) {
      canvasContainer.classList.add("transitioning");
      setTimeout(() => canvasContainer.classList.remove("transitioning"), 180);
    }
    render();
  }

  function updateLevelButtons() {
    levelButtons.forEach((btn, i) => {
      btn.classList.toggle("active", i === state.levelIndex);
      btn.disabled = i > state.unlockedLevel;
    });
    menuLevelButtons.forEach((btn, i) => {
      btn.disabled = i > state.unlockedLevel;
    });
  }
  function setStatus(text, className) {
    statusDisplay.textContent = text;
    statusDisplay.className = `value ${className}`;
  }

  function addScore(points) {
    state.score += points;
    scoreDisplay.textContent = String(state.score);
  }

  function showOverlay(title, msg, btnText, onClick) {
    overlayTitle.textContent = title;
    overlayMsg.textContent = msg;
    overlayBtn.textContent = btnText;
    overlayBtn.onclick = onClick;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function isSolid(x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) return true;
    if (y < 0 || y >= state.rows || x < 0 || x >= state.cols) return true;
    const tile = state.grid[y][x];
    if (tile === "#" || tile === "H" || tile === "V") return true;
    if (tile === "A" && state.phase === 0) return true;
    if (tile === "B" && state.phase === 1) return true;
    return false;
  }

  function getActiveLasers() {
    const level = LEVELS[state.levelIndex];
    if (level.mechanic !== "lasers" || state.lasersDisabled) return [];
    const isFiring = state.moves > 0 && state.moves % level.laserPeriod === 0;
    if (!isFiring) return [];

    const beams = [];
    for (let y = 0; y < state.rows; y++) {
      for (let x = 0; x < state.cols; x++) {
        const tile = state.grid[y][x];
        if (tile === "H") {
          for (let lx = x + 1; lx < state.cols; lx++) {
            if (state.grid[y][lx] === "#") break;
            beams.push({ x: lx, y });
          }
          for (let lx = x - 1; lx >= 0; lx--) {
            if (state.grid[y][lx] === "#") break;
            beams.push({ x: lx, y });
          }
        } else if (tile === "V") {
          for (let ly = y + 1; ly < state.rows; ly++) {
            if (state.grid[ly][x] === "#") break;
            beams.push({ x, y: ly });
          }
          for (let ly = y - 1; ly >= 0; ly--) {
            if (state.grid[ly][x] === "#") break;
            beams.push({ x, y: ly });
          }
        }
      }
    }
    return beams;
  }

  function movePlayer(dx, dy) {
    if (state.gameOver || state.won) return;

    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    if (isSolid(nx, ny)) return;

    state.player = { x: nx, y: ny };
    state.moves += 1;
    movesDisplay.textContent = String(state.moves);
    state.history.push({ x: nx, y: ny });

    const level = LEVELS[state.levelIndex];

    // Mechanic 1: Echo Shadow
    if (level.mechanic === "echo") {
      const delay = level.echoDelay;
      if (state.history.length > delay) {
        const candidate = state.history[state.history.length - 1 - delay];
        if (!isSolid(candidate.x, candidate.y)) {
          state.shadow = candidate;
        }
      }
      updateEchoPlates();
    }

    // Mechanic 2: Lasers
    if (level.mechanic === "lasers") {
      const tile = state.grid[ny][nx];
      if (tile === "K" && !state.lasersDisabled) {
        state.lasersDisabled = true;
        addScore(50);
        setStatus("LASERS OFF (+50)", "status-clear");
      }
      const cloaked = tile === "C";
      const beams = getActiveLasers();
      const hit = !cloaked && beams.some((b) => b.x === nx && b.y === ny);
      if (hit) {
        state.gameOver = true;
        setStatus("DETECTED", "status-alert");
        render();
        showOverlay(
          "Detected!",
          "A security laser caught you in the open.",
          "Retry Level",
          () => loadLevel(state.levelIndex)
        );
        return;
      }
    }

    // Mechanic 3: Phase Shift
    if (level.mechanic === "phase" && state.grid[ny][nx] === "T") {
      state.phase = state.phase === 0 ? 1 : 0;
      addScore(25);
    }

    // Check Exit
    if (state.grid[ny][nx] === "E") {
      if (state.exitUnlocked) {
        state.won = true;
        addScore(150);
        if (state.levelIndex + 1 > state.unlockedLevel && state.levelIndex + 1 < LEVELS.length) {
          state.unlockedLevel = state.levelIndex + 1;
          document.body.classList.toggle("theme-level-2", index === 1);
    document.body.classList.toggle("theme-level-3", index === 2);
    updateLevelButtons();
        }
        setStatus("CLEARED", "status-clear");
        if (window.ShadowAudio) window.ShadowAudio.playWin();
        render();
        const isLast = state.levelIndex === LEVELS.length - 1;
        showOverlay(
          isLast ? "All Levels Cleared!" : `Level ${state.levelIndex + 1} Complete!`,
          isLast
            ? `You mastered Shadow Code! Final Score: ${state.score} (${state.moves} moves).`
            : `Score: ${state.score} | Moves: ${state.moves}. Level ${state.levelIndex + 2} is now unlocked!`,
          isLast ? "Play Again" : "Next Level",
          () => loadLevel(isLast ? 0 : state.levelIndex + 1)
        );
        return;
      } else {
        setStatus("LOCKED", "status-alert");
      }
    }

    render();
  }

  function updateEchoPlates() {
    let plates = [];
    for (let y = 0; y < state.rows; y++) {
      for (let x = 0; x < state.cols; x++) {
        if (state.grid[y][x] === "P") plates.push({ x, y });
      }
    }
    const allPressed = plates.every(
      (p) =>
        (state.player.x === p.x && state.player.y === p.y) ||
        (state.shadow && state.shadow.x === p.x && state.shadow.y === p.y)
    );
    if (allPressed && !state.exitUnlocked) {
      state.exitUnlocked = true;
      addScore(50);
      setStatus("UNLOCKED (+50)", "status-clear");
    }
  }

  function render(logicalWidth = 480, logicalHeight = 480, elapsed = 0) {
    const size = logicalWidth / state.cols;
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2);

    const activeLasers = getActiveLasers();

    for (let y = 0; y < state.rows; y++) {
      for (let x = 0; x < state.cols; x++) {
        const tile = state.grid[y][x];
        const px = x * size;
        const py = y * size;

        // Base floor
        ctx.fillStyle = (x + y) % 2 === 0 ? "#0e121d" : "#111624";
        ctx.fillRect(px, py, size, size);

        if (tile === "#") {
          ctx.fillStyle = "#1e263d";
          ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
        } else if (tile === "P") {
          ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
          ctx.fillRect(px + 4, py + 4, size - 8, size - 8);
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 6, py + 6, size - 12, size - 12);
        } else if (tile === "C") {
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(px + 3, py + 3, size - 6, size - 6);
          ctx.strokeStyle = `rgba(148, 163, 184, ${0.4 + 0.4 * pulse})`;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 3, py + 3, size - 6, size - 6);
          // Gentle moving shadow shimmer
          const driftX = Math.sin(elapsed * 2 + x) * 3;
          const driftY = Math.cos(elapsed * 2 + y) * 3;
          ctx.fillStyle = "rgba(124, 92, 255, 0.25)";
          ctx.beginPath();
          ctx.arc(px + size / 2 + driftX, py + size / 2 + driftY, size * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === "H" || tile === "V") {
          ctx.fillStyle = "#4c1d2e";
          ctx.fillRect(px + 4, py + 4, size - 8, size - 8);
          ctx.fillStyle = "#f43f5e";
          ctx.beginPath();
          ctx.arc(px + size / 2, py + size / 2, size * 0.18, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === "T" || tile === "K") {
          ctx.fillStyle = "rgba(245, 158, 11, 0.25)";
          ctx.beginPath();
          ctx.arc(px + size / 2, py + size / 2, size * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (tile === "A") {
          const solid = state.phase === 0;
          ctx.fillStyle = solid ? `rgba(124, 92, 255, ${0.75 + 0.2 * pulse})` : "rgba(124, 92, 255, 0.18)";
          const cx = px + size / 2;
          const cy = py + size / 2;
          const r = size * (solid ? 0.34 + 0.03 * pulse : 0.32);
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.fill();
        } else if (tile === "B") {
          const solid = state.phase === 1;
          ctx.fillStyle = solid ? `rgba(34, 211, 238, ${0.7 + 0.2 * pulse})` : "rgba(34, 211, 238, 0.18)";
          const cx = px + size / 2;
          const cy = py + size / 2;
          const r = size * (solid ? 0.32 + 0.03 * pulse : 0.3);
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy + r * 0.85);
          ctx.lineTo(cx - r, cy + r * 0.85);
          ctx.closePath();
          ctx.fill();
        } else if (tile === "E") {
          ctx.fillStyle = state.exitUnlocked
            ? "rgba(16, 185, 129, 0.3)"
            : "rgba(100, 116, 139, 0.25)";
          ctx.fillRect(px + 4, py + 4, size - 8, size - 8);
          ctx.strokeStyle = state.exitUnlocked ? "#10b981" : "#64748b";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(px + 6, py + 6, size - 12, size - 12);
        }
      }
    }

    // Draw active laser beams
    if (activeLasers.length > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${0.35 + 0.25 * pulse})`;
      activeLasers.forEach((b) => {
        ctx.fillRect(b.x * size + 4, b.y * size + 4, size - 8, size - 8);
      });
    }

    // Draw Shadow Echo
    if (state.shadow) {
      const vs = state.visualShadow || state.shadow;
      const sx = vs.x * size + size / 2;
      const sy = vs.y * size + size / 2;
      ctx.fillStyle = "rgba(124, 92, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(sx, sy, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Player
    const px = state.visualPlayer.x * size + size / 2;
    const py = state.visualPlayer.y * size + size / 2;
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(px, py, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Highlight selected shadow object
    if (state.selectedTile) {
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        state.selectedTile.x * size + 2,
        state.selectedTile.y * size + 2,
        size - 4,
        size - 4
      );
    }
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "arrowup" || key === "w") {
      e.preventDefault();
      movePlayer(0, -1);
    } else if (key === "arrowdown" || key === "s") {
      e.preventDefault();
      movePlayer(0, 1);
    } else if (key === "arrowleft" || key === "a") {
      e.preventDefault();
      movePlayer(-1, 0);
    } else if (key === "arrowright" || key === "d") {
      e.preventDefault();
      movePlayer(1, 0);
    } else if (key === "r") {
      loadLevel(state.levelIndex);
    }
  });

  function startGameAtLevel(index) {
    mainMenu.classList.add("hidden");
    gameView.classList.remove("hidden");
    loadLevel(index);
  }

  function showMainMenu() {
    gameView.classList.add("hidden");
    mainMenu.classList.remove("hidden");
  }

  // Main Menu Controls
  menuPlayBtn.addEventListener("click", () => {
    if (window.ShadowAudio) window.ShadowAudio.startMusic();
    startGameAtLevel(0);
  });
  menuInstructionsBtn.addEventListener("click", () => {
    menuInstructionsBox.classList.toggle("hidden");
  });
  menuLevelButtons.forEach((btn) => {
    btn.addEventListener("click", () => startGameAtLevel(Number(btn.dataset.level)));
  });
  menuBtn.addEventListener("click", showMainMenu);

  // UI Controls
  restartBtn.addEventListener("click", () => loadLevel(state.levelIndex));
  helpBtn.addEventListener("click", () => {
    helpPanel.classList.toggle("hidden");
  });

  muteBtn.addEventListener("click", () => {
    if (!window.ShadowAudio) return;
    const isMuted = window.ShadowAudio.toggleMute();
    muteBtn.textContent = isMuted ? "Sound: Off" : "Sound: On";
  });

  matchButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.match;
      const expected = LEVELS[state.levelIndex].mechanic;
      matchButtons.forEach((b) => b.classList.remove("correct", "incorrect"));

      if (choice === expected) {
        btn.classList.add("correct");
        if (window.ShadowAudio) window.ShadowAudio.playMatch(true);
        if (!state.matchedThisLevel) {
          state.matchedThisLevel = true;
          addScore(100);
          matchFeedback.textContent = "Correct Match! +100 pts";
        } else {
          matchFeedback.textContent = "Correct Match! Shadow object aligned.";
        }
        matchFeedback.className = "match-feedback correct";
      } else {
        btn.classList.add("incorrect");
        if (window.ShadowAudio) window.ShadowAudio.playMatch(false);
        matchFeedback.textContent = "Incorrect Match — try another shadow object.";
        matchFeedback.className = "match-feedback incorrect";
      }
    });
  });

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.level);
      loadLevel(idx);
    });
  });

  dpadButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const dir = btn.dataset.dir;
      if (dir === "up") movePlayer(0, -1);
      if (dir === "down") movePlayer(0, 1);
      if (dir === "left") movePlayer(-1, 0);
      if (dir === "right") movePlayer(1, 0);
    });
  });

  // Mouse & Touch Canvas Controls (tap adjacent to move, tap object to inspect, or swipe)
  let pointerStart = null;

  function getGridCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * state.cols);
    const y = Math.floor(((clientY - rect.top) / rect.height) * state.rows);
    return { x, y };
  }

  function inspectTile(x, y) {
    if (y < 0 || y >= state.rows || x < 0 || x >= state.cols) return;
    state.selectedTile = { x, y };
    const tile = state.grid[y][x];
    const labels = {
      P: "Pressure Plate: Hold both plates to unlock the Exit.",
      C: "Shadow Cloak: Hides you from pulsing lasers.",
      H: "Laser Emitter: Fires horizontally every 2nd move.",
      V: "Laser Emitter: Fires vertically every 2nd move.",
      T: "Phase Switch: Toggles Violet (A) and Cyan (B) walls.",
      A: "Phase Wall A: Passable when switched.",
      B: "Phase Wall B: Passable when switched.",
      E: "Exit Core: Reach this tile to clear the level."
    };
    if (state.shadow && state.shadow.x === x && state.shadow.y === y) {
      levelDesc.textContent = "Shadow Echo: Follows your path 2 moves behind.";
    } else if (labels[tile]) {
      levelDesc.textContent = labels[tile];
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    pointerStart = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!pointerStart) return;
    const dxPx = e.clientX - pointerStart.x;
    const dyPx = e.clientY - pointerStart.y;
    pointerStart = null;

    // Swipe detection
    if (Math.hypot(dxPx, dyPx) > 24) {
      if (Math.abs(dxPx) > Math.abs(dyPx)) {
        movePlayer(dxPx > 0 ? 1 : -1, 0);
      } else {
        movePlayer(0, dyPx > 0 ? 1 : -1);
      }
      return;
    }

    // Tap/click: move if adjacent, otherwise select/inspect shadow object
    const { x, y } = getGridCoords(e.clientX, e.clientY);
    const mdx = x - state.player.x;
    const mdy = y - state.player.y;
    if (Math.abs(mdx) + Math.abs(mdy) === 1) {
      state.selectedTile = null;
      movePlayer(mdx, mdy);
    } else {
      inspectTile(x, y);
    }
  });

  // Smooth Engine Loop
  const engine = new window.ShadowEngine(
    canvas,
    (dt) => {
      const speed = Math.min(1, dt * 16);
      state.visualPlayer.x = window.ShadowEngine.lerp(state.visualPlayer.x, state.player.x, speed);
      state.visualPlayer.y = window.ShadowEngine.lerp(state.visualPlayer.y, state.player.y, speed);

      if (state.timeLeft !== null && !state.gameOver && !state.won && !gameView.classList.contains("hidden")) {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        timerDisplay.textContent = `${Math.ceil(state.timeLeft)}s`;
        if (state.timeLeft <= 0) {
          state.gameOver = true;
          setStatus("TIME UP", "status-alert");
          showOverlay(
            "Time's Up!",
            "Take your time and try Level 2 again.",
            "Retry Level",
            () => loadLevel(state.levelIndex)
          );
        }
      }

      if (state.shadow) {
        if (!state.visualShadow) {
          state.visualShadow = { x: state.shadow.x, y: state.shadow.y };
        } else {
          state.visualShadow.x = window.ShadowEngine.lerp(state.visualShadow.x, state.shadow.x, speed);
          state.visualShadow.y = window.ShadowEngine.lerp(state.visualShadow.y, state.shadow.y, speed);
        }
      }
    },
    (_ctx, w, h, elapsed) => {
      render(w, h, elapsed);
    }
  );

  // Start Game
  loadLevel(0);
  engine.start();
})();
