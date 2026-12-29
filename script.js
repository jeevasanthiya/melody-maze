/**
 * Melody Maze - Futuristic Musical Universe & HTML5 Canvas Architecture
 * Modular setup: Config, State, Particles, Sound Waves, Input, Screen Management, Loop.
 */

const CONFIG = {
  WIDTH: 800,
  HEIGHT: 600,
  GRID_SIZE: 40,
  PLAYER_SPEED: 250,
  PLAYER_RADIUS: 13,
  PARTICLE_COUNT: 28,
  COLORS: {
    MIDNIGHT_TOP: "#050612",
    MIDNIGHT_BOTTOM: "#0d102b",
    PATHWAY: "rgba(157, 78, 221, 0.22)",
    PATHWAY_GLOW: "rgba(157, 78, 221, 0.55)",
    ELECTRIC_BLUE: "#00e5ff",
    VIBRANT_PINK: "#ff2a85",
    NEON_PURPLE: "#9d4edd",
  },
};

const SCREENS = {
  MENU: "menu",
  LEVELS: "levels",
  HOWTO: "howto",
  SETTINGS: "settings",
  CREDITS: "credits",
  PLAYING: "playing",
  PAUSED: "paused",
  GAMEOVER: "gameover",
};

const LEVELS = [
  {
    id: 1,
    title: "Neon Prelude",
    difficulty: "Easy",
    badgeClass: "badge-easy",
    description: "4/4 steady pulse — navigate outer corridors and collect harmonic notes.",
    route: ["up", "right", "down", "right"],
    melody: [
      { note: "C4", freq: 261.63, duration: 0.28, gap: 0.34, wave: "sine" },
      { note: "E4", freq: 329.63, duration: 0.28, gap: 0.34, wave: "sine" },
      { note: "G4", freq: 392.0, duration: 0.28, gap: 0.34, wave: "sine" },
      { note: "C5", freq: 523.25, duration: 0.45, gap: 0.5, wave: "sine" },
    ],
  },
  {
    id: 2,
    title: "Synthwave Labyrinth",
    difficulty: "Medium",
    badgeClass: "badge-medium",
    description: "Syncopated bassline — weave through shifting purple pathways.",
    route: ["right", "up", "left", "up", "right"],
    melody: [
      { note: "A3", freq: 220.0, duration: 0.22, gap: 0.26, wave: "triangle" },
      { note: "C4", freq: 261.63, duration: 0.36, gap: 0.42, wave: "triangle" },
      { note: "E4", freq: 329.63, duration: 0.2, gap: 0.24, wave: "triangle" },
      { note: "G4", freq: 392.0, duration: 0.34, gap: 0.38, wave: "triangle" },
      { note: "E4", freq: 329.63, duration: 0.42, gap: 0.46, wave: "triangle" },
    ],
  },
  {
    id: 3,
    title: "Hypernova Finale",
    difficulty: "Hard",
    badgeClass: "badge-hard",
    description: "140 BPM 8-note polyrhythm — master 8-way corridors and combined hazards.",
    route: ["up", "upLeft", "left", "downLeft", "down", "downRight", "right", "upRight"],
    melody: [
      { note: "D4", freq: 293.66, duration: 0.16, gap: 0.2, wave: "sawtooth" },
      { note: "F4", freq: 349.23, duration: 0.16, gap: 0.2, wave: "sawtooth" },
      { note: "A4", freq: 440.0, duration: 0.22, gap: 0.26, wave: "sawtooth" },
      { note: "C5", freq: 523.25, duration: 0.16, gap: 0.2, wave: "sawtooth" },
      { note: "A4", freq: 440.0, duration: 0.16, gap: 0.2, wave: "sawtooth" },
      { note: "F4", freq: 349.23, duration: 0.16, gap: 0.2, wave: "sawtooth" },
      { note: "C5", freq: 523.25, duration: 0.2, gap: 0.24, wave: "sawtooth" },
      { note: "D5", freq: 587.33, duration: 0.42, gap: 0.46, wave: "sawtooth" },
    ],
  },
];

// Web Audio API Synthesizer
const audioEngine = {
  ctx: null,
  isPlaying: false,
  beatPulse: 0,
  timeoutIds: [],

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  getVolume() {
    const muted = document.getElementById("setting-mute")?.checked ?? false;
    if (muted) return 0;
    const sfxEnabled = document.getElementById("setting-sfx")?.checked ?? true;
    if (!sfxEnabled) return 0;
    const slider = document.getElementById("setting-volume");
    return slider ? Number(slider.value) / 100 : 0.8;
  },

  playTone(freq, duration, wave = "sine", startOffset = 0, layered = true) {
    this.init();
    if (!this.ctx) return;

    const volume = this.getVolume();
    if (volume <= 0) return;

    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);

    // Subtle harmonic overtone layer for richer synth tone
    if (layered) {
      const overtone = this.ctx.createOscillator();
      const overGain = this.ctx.createGain();
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.001, now);
      overGain.gain.linearRampToValueAtTime(0.06 * volume, now + 0.02);
      overGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.85);
      overtone.connect(overGain);
      overGain.connect(this.ctx.destination);
      overtone.start(now);
      overtone.stop(now + duration + 0.02);
    }
  },

  stopMelody() {
    this.timeoutIds.forEach((id) => clearTimeout(id));
    this.timeoutIds = [];
    this.isPlaying = false;
    document.getElementById("btn-replay-melody")?.classList.remove("playing");
  },

  playMelody(levelId) {
    const level = LEVELS.find((l) => l.id === levelId);
    if (!level) return;

    this.stopMelody();
    this.init();
    this.isPlaying = true;

    const btn = document.getElementById("btn-replay-melody");
    btn?.classList.add("playing");

    let offset = 0;
    level.melody.forEach((step) => {
      this.playTone(step.freq, step.duration, step.wave, offset);
      const beatId = setTimeout(() => {
        this.beatPulse = 1;
      }, offset * 1000);
      this.timeoutIds.push(beatId);
      offset += step.gap;
    });

    const endId = setTimeout(() => {
      this.isPlaying = false;
      btn?.classList.remove("playing");
    }, offset * 1000);
    this.timeoutIds.push(endId);
  },
};

const NOTE_SYMBOLS = ["♪", "♫", "♩", "♬", "✦"];

const gameState = {
  screen: SCREENS.MENU,
  level: 1,
  unlockedLevel: 1,
  completedLevels: new Set(),
  score: 0,
  stepIndex: 0,
  attempts: 0,
  correctAttempts: 0,
  levelStartTime: 0,
  completionTime: 0,
  newlyUnlockedLevel: null,
  hazardTimer: 2.2,
  hazardPulse: null, // { x, y, timer }
  hazards: [],
  invulnTimer: 0,
  screenFlash: null, // { color, alpha }
  transitionAlpha: 0,
  symphonyCore: {
    active: false,
    round: 0,
    mistakesLeft: 3,
    rounds: [
      { note: "D5", freq: 587.33, wave: "sawtooth" },
      { note: "F5", freq: 698.46, wave: "sawtooth" },
      { note: "A5", freq: 880.0, wave: "sawtooth" },
    ],
  },
  feedback: null, // { text, color, timer }
  victory: null, // { timer, bursts }
  branches: [],
  time: 0,
  lastTime: 0,
  animationFrameId: null,
  keys: {
    up: false,
    down: false,
    left: false,
    right: false,
  },
  player: {
    x: CONFIG.WIDTH / 2,
    y: CONFIG.HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: 0,
    trail: [],
  },
  particles: [],
};

const dom = {
  canvas: null,
  ctx: null,
  hudLevel: null,
  hudScore: null,
  finalScore: null,
  screens: {},
};

/**
 * Cache DOM elements and 2D rendering context.
 */
function cacheDOM() {
  dom.canvas = document.getElementById("gameCanvas");
  dom.ctx = dom.canvas.getContext("2d");
  dom.hudLevel = document.getElementById("hud-level");
  dom.hudScore = document.getElementById("hud-score");
  dom.finalScore = document.getElementById("final-score");

  dom.screens = {
    [SCREENS.MENU]: document.getElementById("screen-menu"),
    [SCREENS.LEVELS]: document.getElementById("screen-levels"),
    [SCREENS.HOWTO]: document.getElementById("screen-howto"),
    [SCREENS.SETTINGS]: document.getElementById("screen-settings"),
    [SCREENS.CREDITS]: document.getElementById("screen-credits"),
    [SCREENS.PLAYING]: null,
    [SCREENS.PAUSED]: document.getElementById("screen-paused"),
    [SCREENS.GAMEOVER]: document.getElementById("screen-gameover"),
  };
}

/**
 * Create floating musical particles for the universe backdrop.
 */
function initParticles() {
  const palette = [
    CONFIG.COLORS.ELECTRIC_BLUE,
    CONFIG.COLORS.VIBRANT_PINK,
    CONFIG.COLORS.NEON_PURPLE,
  ];

  gameState.particles = Array.from({ length: CONFIG.PARTICLE_COUNT }, () => ({
    x: Math.random() * CONFIG.WIDTH,
    y: Math.random() * CONFIG.HEIGHT,
    vx: (Math.random() - 0.5) * 18,
    vy: -12 - Math.random() * 22,
    size: 10 + Math.random() * 10,
    alpha: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    symbol: NOTE_SYMBOLS[Math.floor(Math.random() * NOTE_SYMBOLS.length)],
    color: palette[Math.floor(Math.random() * palette.length)],
  }));
}

/**
 * Transition between game screens and update UI overlays.
 * @param {string} nextScreen
 */
function setScreen(nextScreen) {
  gameState.screen = nextScreen;

  Object.entries(dom.screens).forEach(([key, el]) => {
    if (!el) return;
    el.classList.toggle("hidden", key !== nextScreen);
  });

  if (nextScreen === SCREENS.LEVELS) {
    renderLevelCards();
  }

  if (nextScreen === SCREENS.GAMEOVER && dom.finalScore) {
    dom.finalScore.textContent = String(gameState.score).padStart(4, "0");
    const accuracy =
      gameState.attempts > 0
        ? Math.round((gameState.correctAttempts / gameState.attempts) * 100)
        : 100;
    const stars = accuracy >= 90 ? 3 : accuracy >= 65 ? 2 : 1;

    const starsEl = document.getElementById("victory-stars");
    const accEl = document.getElementById("victory-accuracy");
    const timeEl = document.getElementById("victory-time");
    const unlockEl = document.getElementById("unlock-notice");
    const continueBtn = document.getElementById("btn-continue");

    if (starsEl) starsEl.textContent = "★ ".repeat(stars).trim() + " ☆".repeat(3 - stars);
    if (accEl) accEl.textContent = `${accuracy}%`;
    if (timeEl) timeEl.textContent = `${gameState.completionTime.toFixed(1)}s`;

    if (unlockEl) {
      if (gameState.newlyUnlockedLevel) {
        const nextLvl = LEVELS.find((l) => l.id === gameState.newlyUnlockedLevel);
        unlockEl.textContent = `♪ Stage 0${gameState.newlyUnlockedLevel}: ${nextLvl?.title ?? ""} Unlocked!`;
        unlockEl.classList.remove("hidden");
      } else {
        unlockEl.classList.add("hidden");
      }
    }

    if (continueBtn) {
      continueBtn.textContent = gameState.level < LEVELS.length ? "Continue" : "Stages";
    }
  }
}

/**
 * Render the 3 interactive level cards in the level selection grid.
 */
function renderLevelCards() {
  const grid = document.getElementById("level-grid");
  if (!grid) return;

  grid.innerHTML = "";

  LEVELS.forEach((lvl) => {
    const isCompleted = gameState.completedLevels.has(lvl.id);
    const isUnlocked = lvl.id <= gameState.unlockedLevel;

    const card = document.createElement("article");
    card.className = `level-card ${isUnlocked ? "unlocked" : "locked"} ${isCompleted ? "completed" : ""}`;

    const statusText = isCompleted ? "✓ Completed" : isUnlocked ? "▶ Unlocked" : "🔒 Locked";
    const statusClass = isCompleted ? "status-completed" : isUnlocked ? "status-unlocked" : "status-locked";
    const stageIcon = lvl.id === 1 ? "♪" : lvl.id === 2 ? "♫" : "✦";

    card.innerHTML = `
      <div class="level-card-header">
        <span class="level-num">${stageIcon} Stage 0${lvl.id}</span>
        <span class="level-badge ${lvl.badgeClass}">${lvl.difficulty}</span>
      </div>
      <h3 class="level-title">${lvl.title}</h3>
      <p class="level-desc">${lvl.description}</p>
      <div class="level-footer">
        <span class="level-status ${statusClass}">${statusText}</span>
        <button class="btn btn-primary btn-play-level" type="button" ${isUnlocked ? "" : "disabled"}>
          ${isUnlocked ? "Play" : "Locked"}
        </button>
      </div>
    `;

    if (isUnlocked) {
      card.querySelector(".btn-play-level")?.addEventListener("click", () => {
        startLevel(lvl.id);
      });
    }

    grid.appendChild(card);
  });
}

/**
 * Start a specific level.
 * @param {number} levelId
 */
function startLevel(levelId) {
  resetGame();
  gameState.level = levelId;
  gameState.transitionAlpha = 1;
  setupBranches();
  setupHazards();
  updateHUD();
  setScreen(SCREENS.PLAYING);
  audioEngine.playMelody(levelId);
}

/**
 * Initialize rhythmic moving obstacles for Level 2+.
 */
function setupHazards() {
  if (gameState.level < 2) {
    gameState.hazards = [];
    return;
  }
  const count = gameState.level === 2 ? 2 : 3;
  gameState.hazards = Array.from({ length: count }, (_, i) => ({
    angle: (Math.PI * 2 * i) / count,
    orbitRadius: 105,
    speed: gameState.level === 2 ? 1.35 : 1.85,
    radius: 12,
    x: CONFIG.WIDTH / 2,
    y: CONFIG.HEIGHT / 2,
  }));
}

/**
 * Mark a level as completed and unlock the next stage.
 * @param {number} levelId
 */
function completeLevel(levelId) {
  gameState.completedLevels.add(levelId);
  gameState.completionTime = Math.max(0.1, gameState.time - gameState.levelStartTime);
  if (levelId >= gameState.unlockedLevel && levelId < LEVELS.length) {
    gameState.unlockedLevel = levelId + 1;
    gameState.newlyUnlockedLevel = levelId + 1;
  }
}

const BRANCH_ANCHORS = {
  up: { x: CONFIG.WIDTH / 2, y: 105, label: "UP" },
  down: { x: CONFIG.WIDTH / 2, y: CONFIG.HEIGHT - 105, label: "DOWN" },
  left: { x: 155, y: CONFIG.HEIGHT / 2, label: "LEFT" },
  right: { x: CONFIG.WIDTH - 155, y: CONFIG.HEIGHT / 2, label: "RIGHT" },
  upLeft: { x: 205, y: 145, label: "NW" },
  upRight: { x: CONFIG.WIDTH - 205, y: 145, label: "NE" },
  downLeft: { x: 205, y: CONFIG.HEIGHT - 145, label: "SW" },
  downRight: { x: CONFIG.WIDTH - 205, y: CONFIG.HEIGHT - 145, label: "SE" },
};

/**
 * Build branching path portals for the current decision point.
 * Level 1: 4 cardinal paths | Level 2: 6 paths | Level 3: 8 paths.
 */
function setupBranches() {
  const level = LEVELS.find((l) => l.id === gameState.level);
  if (!level) return;

  const targetDir = level.route[gameState.stepIndex];
  const targetNote = level.melody[gameState.stepIndex];
  const decoyNotes = ["F#3", "Bb3", "D#4", "G#4", "B3", "F4", "C#4", "G3"];
  const activeDirs =
    gameState.level >= 3
      ? ["up", "down", "left", "right", "upLeft", "upRight", "downLeft", "downRight"]
      : gameState.level === 2
        ? ["up", "down", "left", "right", "upLeft", "upRight"]
        : ["up", "down", "left", "right"];

  gameState.branches = activeDirs.map((dir, idx) => {
    const pos = BRANCH_ANCHORS[dir];
    const isCorrect = dir === targetDir;
    return {
      dir,
      x: pos.x,
      y: pos.y,
      radius: 26,
      isCorrect,
      noteLabel: isCorrect ? targetNote.note : decoyNotes[idx % decoyNotes.length],
    };
  });
}

/**
 * Reset game state for a fresh run.
 */
function resetGame() {
  gameState.level = 1;
  gameState.score = 0;
  gameState.stepIndex = 0;
  gameState.attempts = 0;
  gameState.correctAttempts = 0;
  gameState.levelStartTime = gameState.time;
  gameState.completionTime = 0;
  gameState.newlyUnlockedLevel = null;
  gameState.invulnTimer = 0;
  gameState.hazards = [];
  gameState.symphonyCore.active = false;
  gameState.symphonyCore.round = 0;
  gameState.symphonyCore.mistakesLeft = 3;
  gameState.feedback = null;
  gameState.victory = null;
  gameState.player.x = CONFIG.WIDTH / 2;
  gameState.player.y = CONFIG.HEIGHT / 2;
  gameState.player.vx = 0;
  gameState.player.vy = 0;
  gameState.player.angle = 0;
  gameState.player.trail = [];
  updateHUD();
}

/**
 * Sync HUD elements with current gameState.
 */
function updateHUD() {
  if (dom.hudLevel) dom.hudLevel.textContent = String(gameState.level).padStart(2, "0");
  if (dom.hudScore) dom.hudScore.textContent = String(gameState.score).padStart(4, "0");

  const level = LEVELS.find((l) => l.id === gameState.level);
  const progressEl = document.getElementById("hud-progress");
  const timeEl = document.getElementById("hud-time");
  const starsEl = document.getElementById("hud-stars");
  const mistakesEl = document.getElementById("hud-mistakes");

  if (progressEl && level) {
    progressEl.textContent = gameState.symphonyCore.active
      ? `Core ${gameState.symphonyCore.round}/${gameState.symphonyCore.rounds.length}`
      : `${gameState.stepIndex}/${level.route.length}`;
  }

  if (timeEl) {
    const elapsed =
      gameState.screen === SCREENS.PLAYING
        ? Math.max(0, gameState.time - gameState.levelStartTime)
        : gameState.completionTime;
    timeEl.textContent = `${elapsed.toFixed(1)}s`;
  }

  const mistakes = Math.max(0, gameState.attempts - gameState.correctAttempts);
  if (mistakesEl) mistakesEl.textContent = String(mistakes);

  if (starsEl) {
    const acc =
      gameState.attempts > 0
        ? Math.round((gameState.correctAttempts / gameState.attempts) * 100)
        : 100;
    const stars = acc >= 90 ? 3 : acc >= 65 ? 2 : 1;
    starsEl.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
  }
}

/**
 * Handle keyboard press/release events.
 * @param {KeyboardEvent} event
 * @param {boolean} isPressed
 */
function handleKey(event, isPressed) {
  const key = event.key.toLowerCase();

  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }

  switch (key) {
    case "arrowup":
    case "w":
      gameState.keys.up = isPressed;
      break;
    case "arrowdown":
    case "s":
      gameState.keys.down = isPressed;
      break;
    case "arrowleft":
    case "a":
      gameState.keys.left = isPressed;
      break;
    case "arrowright":
    case "d":
      gameState.keys.right = isPressed;
      break;
    case "p":
    case "escape":
      if (isPressed) togglePause();
      break;
    default:
      break;
  }
}

/**
 * Toggle between playing and paused screens.
 */
function togglePause() {
  if (gameState.screen === SCREENS.PLAYING) {
    audioEngine.stopMelody();
    setScreen(SCREENS.PAUSED);
  } else if (gameState.screen === SCREENS.PAUSED) {
    setScreen(SCREENS.PLAYING);
  }
}

/**
 * Bind UI button clicks and keyboard listeners.
 */
function bindEvents() {
  window.addEventListener("keydown", (e) => handleKey(e, true));
  window.addEventListener("keyup", (e) => handleKey(e, false));

  document.getElementById("btn-start")?.addEventListener("click", () => {
    setScreen(SCREENS.LEVELS);
  });

  document.getElementById("btn-back-levels")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-howto")?.addEventListener("click", () => {
    setScreen(SCREENS.HOWTO);
  });

  document.getElementById("btn-settings")?.addEventListener("click", () => {
    setScreen(SCREENS.SETTINGS);
  });

  document.getElementById("btn-credits")?.addEventListener("click", () => {
    setScreen(SCREENS.CREDITS);
  });

  document.getElementById("btn-back-howto")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-back-settings")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-back-credits")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-resume")?.addEventListener("click", () => {
    setScreen(SCREENS.PLAYING);
  });

  document.getElementById("btn-restart-from-pause")?.addEventListener("click", () => {
    startLevel(gameState.level);
  });

  document.getElementById("btn-continue")?.addEventListener("click", () => {
    if (gameState.level < LEVELS.length) {
      startLevel(gameState.level + 1);
    } else {
      setScreen(SCREENS.LEVELS);
    }
  });

  document.getElementById("btn-restart")?.addEventListener("click", () => {
    startLevel(gameState.level);
  });

  document.getElementById("btn-menu-from-pause")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-menu-from-gameover")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-replay-melody")?.addEventListener("click", () => {
    audioEngine.playMelody(gameState.level);
  });
}

/**
 * Update floating musical particles.
 * @param {number} dt
 */
function updateParticles(dt) {
  for (const p of gameState.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.phase += dt * 2.2;

    if (p.y < -20) {
      p.y = CONFIG.HEIGHT + 20;
      p.x = Math.random() * CONFIG.WIDTH;
    }
    if (p.x < -20) p.x = CONFIG.WIDTH + 20;
    if (p.x > CONFIG.WIDTH + 20) p.x = -20;
  }
}

/**
 * Update game logic for the current frame.
 * @param {number} dt - Delta time in seconds.
 */
function update(dt) {
  gameState.time += dt;
  audioEngine.beatPulse = Math.max(0, audioEngine.beatPulse - dt * 3.2);
  gameState.transitionAlpha = Math.max(0, gameState.transitionAlpha - dt * 2.2);
  if (gameState.screenFlash) {
    gameState.screenFlash.alpha -= dt * 2.5;
    if (gameState.screenFlash.alpha <= 0) gameState.screenFlash = null;
  }
  updateParticles(dt);

  if (gameState.screen !== SCREENS.PLAYING) return;
  updateHUD();

  let dx = 0;
  let dy = 0;

  if (gameState.keys.up) dy -= 1;
  if (gameState.keys.down) dy += 1;
  if (gameState.keys.left) dx -= 1;
  if (gameState.keys.right) dx += 1;

  if (dx !== 0 && dy !== 0) {
    const invSqrt2 = 1 / Math.SQRT2;
    dx *= invSqrt2;
    dy *= invSqrt2;
  }

  const p = gameState.player;
  const targetVx = dx * CONFIG.PLAYER_SPEED;
  const targetVy = dy * CONFIG.PLAYER_SPEED;
  const smoothing = 1 - Math.exp(-18 * dt);

  p.vx += (targetVx - p.vx) * smoothing;
  p.vy += (targetVy - p.vy) * smoothing;

  if (Math.hypot(p.vx, p.vy) > 8) {
    p.angle = Math.atan2(p.vy, p.vx);
    p.trail.push({ x: p.x, y: p.y, alpha: 0.55 });
    if (p.trail.length > 10) p.trail.shift();
  }

  for (let i = p.trail.length - 1; i >= 0; i--) {
    p.trail[i].alpha -= dt * 2.4;
    if (p.trail[i].alpha <= 0) p.trail.splice(i, 1);
  }

  const r = CONFIG.PLAYER_RADIUS;
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  if (p.x < r) {
    p.x = r;
    p.vx = 0;
  } else if (p.x > CONFIG.WIDTH - r) {
    p.x = CONFIG.WIDTH - r;
    p.vx = 0;
  }

  if (p.y < r) {
    p.y = r;
    p.vy = 0;
  } else if (p.y > CONFIG.HEIGHT - r) {
    p.y = CONFIG.HEIGHT - r;
    p.vy = 0;
  }

  if (gameState.feedback) {
    gameState.feedback.timer -= dt;
    if (gameState.feedback.timer <= 0) gameState.feedback = null;
  }

  // Level 2+ competing environmental hazard sounds & visual distractions
  if (gameState.level >= 2 && !audioEngine.isPlaying && !gameState.victory) {
    gameState.hazardTimer -= dt;
    if (gameState.hazardTimer <= 0) {
      gameState.hazardTimer = gameState.level === 2 ? 2.4 : 1.7;
      const decoys = gameState.branches.filter((b) => !b.isCorrect);
      if (decoys.length > 0) {
        const pick = decoys[Math.floor(Math.random() * decoys.length)];
        const distractionFreqs = [185.0, 233.08, 311.13, 415.3];
        const freq = distractionFreqs[Math.floor(Math.random() * distractionFreqs.length)];
        // Quieter background distraction so target melody remains recognizable
        audioEngine.playTone(freq, 0.16, "triangle", 0);
        gameState.hazardPulse = { x: pick.x, y: pick.y, timer: 0.7 };
      }
    }
  }

  if (gameState.hazardPulse) {
    gameState.hazardPulse.timer -= dt;
    if (gameState.hazardPulse.timer <= 0) gameState.hazardPulse = null;
  }

  if (gameState.invulnTimer > 0) {
    gameState.invulnTimer -= dt;
  }

  // Update orbiting rhythm hazards
  for (const h of gameState.hazards) {
    h.angle += h.speed * dt;
    h.x = CONFIG.WIDTH / 2 + Math.cos(h.angle) * h.orbitRadius;
    h.y = CONFIG.HEIGHT / 2 + Math.sin(h.angle) * h.orbitRadius;

    if (gameState.invulnTimer <= 0) {
      const dist = Math.hypot(p.x - h.x, p.y - h.y);
      if (dist < h.radius + CONFIG.PLAYER_RADIUS) {
        gameState.invulnTimer = 1.0;
        gameState.score = Math.max(0, gameState.score - 15);
        audioEngine.playTone(150, 0.2, "sawtooth", 0);
        gameState.feedback = {
          text: "⚡ RHYTHM HAZARD -15",
          color: CONFIG.COLORS.VIBRANT_PINK,
          timer: 1.0,
        };
        updateHUD();
      }
    }
  }

  if (gameState.victory) {
    gameState.victory.timer -= dt;
    for (const b of gameState.victory.bursts) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    if (gameState.victory.timer <= 0) {
      gameState.victory = null;
      setScreen(SCREENS.GAMEOVER);
    }
    return;
  }

  checkBranchCollision();
}

/**
 * Trigger a celebratory victory animation before showing the completion screen.
 */
function triggerVictory() {
  const palette = [
    CONFIG.COLORS.ELECTRIC_BLUE,
    CONFIG.COLORS.VIBRANT_PINK,
    CONFIG.COLORS.NEON_PURPLE,
  ];
  const bursts = Array.from({ length: 24 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 24;
    const speed = 90 + Math.random() * 140;
    return {
      x: CONFIG.WIDTH / 2,
      y: CONFIG.HEIGHT / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      symbol: NOTE_SYMBOLS[i % NOTE_SYMBOLS.length],
      color: palette[i % palette.length],
    };
  });

  gameState.victory = { timer: 1.8, bursts };
  audioEngine.playMelody(gameState.level);
}

/**
 * Setup 4-way Symphony Core branches for the current finale round.
 */
function setupSymphonyCoreBranches() {
  const core = gameState.symphonyCore;
  const target = core.rounds[core.round];
  const dirs = ["up", "right", "down", "left"];
  const targetDir = dirs[core.round % dirs.length];
  const decoys = ["C#5", "G#4", "Eb5", "Bb4"];

  gameState.branches = dirs.map((dir, idx) => {
    const pos = BRANCH_ANCHORS[dir];
    const isCorrect = dir === targetDir;
    return {
      dir,
      x: pos.x,
      y: pos.y,
      radius: 28,
      isCorrect,
      noteLabel: isCorrect ? target.note : decoys[idx % decoys.length],
    };
  });

  audioEngine.playTone(target.freq, 0.38, target.wave, 0.1);
}
function checkBranchCollision() {
  const p = gameState.player;
  const level = LEVELS.find((l) => l.id === gameState.level);
  if (!level) return;

  for (const branch of gameState.branches) {
    const dist = Math.hypot(p.x - branch.x, p.y - branch.y);
    if (dist < branch.radius + CONFIG.PLAYER_RADIUS * 0.5) {
      // Return orb to center for next decision
      p.x = CONFIG.WIDTH / 2;
      p.y = CONFIG.HEIGHT / 2;
      p.vx = 0;
      p.vy = 0;
      p.trail = [];

      if (branch.isCorrect) {
        gameState.attempts += 1;
        gameState.correctAttempts += 1;
        gameState.screenFlash = { color: "rgba(0, 229, 255, 0.18)", alpha: 1 };
        if (gameState.symphonyCore.active) {
          const core = gameState.symphonyCore;
          const target = core.rounds[core.round];
          audioEngine.playTone(target.freq, 0.3, target.wave, 0);
          gameState.score += 150;
          core.round += 1;
          gameState.feedback = {
            text: `✦ CORE ${core.round}/${core.rounds.length} HARMONIZED +150`,
            color: CONFIG.COLORS.ELECTRIC_BLUE,
            timer: 1.2,
          };

          if (core.round >= core.rounds.length) {
            core.active = false;
            completeLevel(3);
            updateHUD();
            triggerVictory();
            return;
          }
          setupSymphonyCoreBranches();
        } else {
          const note = level.melody[gameState.stepIndex];
          audioEngine.playTone(note.freq, note.duration, note.wave, 0);
          gameState.score += 100;
          gameState.stepIndex += 1;
          gameState.feedback = {
            text: gameState.level === 1 ? `♪ Nice! ${note.note} (+100)` : `✓ ${note.note} HARMONY +100`,
            color: CONFIG.COLORS.ELECTRIC_BLUE,
            timer: 1.1,
          };

          if (gameState.stepIndex >= level.route.length) {
            if (gameState.level === 3) {
              gameState.symphonyCore.active = true;
              gameState.symphonyCore.round = 0;
              gameState.symphonyCore.mistakesLeft = 3;
              setupSymphonyCoreBranches();
              gameState.feedback = {
                text: "✦ SYMPHONY CORE UNLOCKED! 3 ROUNDS",
                color: CONFIG.COLORS.ELECTRIC_BLUE,
                timer: 1.6,
              };
              updateHUD();
              return;
            }
            completeLevel(gameState.level);
            updateHUD();
            triggerVictory();
            return;
          }
          setupBranches();
        }
      } else {
        gameState.attempts += 1;
        gameState.screenFlash = { color: "rgba(255, 42, 133, 0.18)", alpha: 1 };
        audioEngine.playTone(110, 0.25, "sawtooth", 0);
        if (gameState.symphonyCore.active) {
          gameState.symphonyCore.mistakesLeft -= 1;
          gameState.feedback = {
            text: `✗ CORE MISTAKE (${gameState.symphonyCore.mistakesLeft} LEFT)`,
            color: CONFIG.COLORS.VIBRANT_PINK,
            timer: 1.2,
          };
          if (gameState.symphonyCore.mistakesLeft <= 0) {
            gameState.symphonyCore.active = false;
            setScreen(SCREENS.GAMEOVER);
            return;
          }
        } else {
          if (gameState.level > 1) {
            gameState.score = Math.max(0, gameState.score - 25);
          }
          gameState.feedback = {
            text: gameState.level === 1 ? "Almost! Listen again & follow the glow" : "✗ DISSONANCE -25",
            color: CONFIG.COLORS.VIBRANT_PINK,
            timer: 1.2,
          };
        }
      }
      updateHUD();
      break;
    }
  }
}

/**
 * Render deep midnight gradient and atmospheric lighting.
 * @param {CanvasRenderingContext2D} ctx
 */
function renderAtmosphere(ctx) {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
  bgGrad.addColorStop(0, CONFIG.COLORS.MIDNIGHT_TOP);
  bgGrad.addColorStop(1, CONFIG.COLORS.MIDNIGHT_BOTTOM);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Subtle ambient neon glows
  const purpleGlow = ctx.createRadialGradient(160, 140, 10, 160, 140, 280);
  purpleGlow.addColorStop(0, "rgba(157, 78, 221, 0.16)");
  purpleGlow.addColorStop(1, "transparent");
  ctx.fillStyle = purpleGlow;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  const pinkGlow = ctx.createRadialGradient(640, 460, 10, 640, 460, 260);
  pinkGlow.addColorStop(0, "rgba(255, 42, 133, 0.12)");
  pinkGlow.addColorStop(1, "transparent");
  ctx.fillStyle = pinkGlow;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Level 3 dramatic Hypernova center aura
  if (gameState.level === 3) {
    const nova = ctx.createRadialGradient(
      CONFIG.WIDTH / 2,
      CONFIG.HEIGHT / 2,
      20,
      CONFIG.WIDTH / 2,
      CONFIG.HEIGHT / 2,
      320
    );
    nova.addColorStop(0, `rgba(255, 42, 133, ${0.14 + audioEngine.beatPulse * 0.12})`);
    nova.addColorStop(0.55, "rgba(157, 78, 221, 0.08)");
    nova.addColorStop(1, "transparent");
    ctx.fillStyle = nova;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
  }
}

/**
 * Render glowing purple maze pathways.
 * @param {CanvasRenderingContext2D} ctx
 */
function renderPathways(ctx) {
  ctx.save();
  ctx.strokeStyle = CONFIG.COLORS.PATHWAY;
  ctx.shadowColor = CONFIG.COLORS.PATHWAY_GLOW;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 1;

  ctx.beginPath();
  for (let x = 0; x <= CONFIG.WIDTH; x += CONFIG.GRID_SIZE) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CONFIG.HEIGHT);
  }
  for (let y = 0; y <= CONFIG.HEIGHT; y += CONFIG.GRID_SIZE) {
    ctx.moveTo(0, y);
    ctx.lineTo(CONFIG.WIDTH, y);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Render animated harmonic sound waves across the stage.
 * @param {CanvasRenderingContext2D} ctx
 */
function renderSoundWaves(ctx) {
  const pulseBoost = 1 + audioEngine.beatPulse * 1.35;
  const waves = [
    { amp: 22 * pulseBoost, freq: 0.012, speed: 2.0, color: "rgba(0, 229, 255, 0.25)", yOffset: CONFIG.HEIGHT * 0.5 },
    { amp: 16 * pulseBoost, freq: 0.018, speed: -1.6, color: "rgba(157, 78, 221, 0.28)", yOffset: CONFIG.HEIGHT * 0.52 },
    { amp: 12 * pulseBoost, freq: 0.024, speed: 2.8, color: "rgba(255, 42, 133, 0.22)", yOffset: CONFIG.HEIGHT * 0.48 },
  ];

  ctx.save();
  for (const w of waves) {
    ctx.beginPath();
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 2;
    for (let x = 0; x <= CONFIG.WIDTH; x += 8) {
      const y = w.yOffset + Math.sin(x * w.freq + gameState.time * w.speed) * w.amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Render floating musical particles.
 * @param {CanvasRenderingContext2D} ctx
 */
function renderParticles(ctx) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const p of gameState.particles) {
    const pulse = 0.7 + 0.3 * Math.sin(p.phase);
    ctx.globalAlpha = p.alpha * pulse;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.font = `${Math.round(p.size)}px system-ui, sans-serif`;
    ctx.fillText(p.symbol, p.x, p.y);
  }
  ctx.restore();
}

/**
 * Render the player orb with motion trail, directional indicator, and musical core.
 * @param {CanvasRenderingContext2D} ctx
 */
function renderPlayer(ctx) {
  const { x, y, vx, vy, angle, trail } = gameState.player;
  const speedRatio = Math.min(1, Math.hypot(vx, vy) / CONFIG.PLAYER_SPEED);
  const pulse = 1 + 0.08 * Math.sin(gameState.time * 5);

  ctx.save();

  // Motion trail
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const ratio = (i + 1) / trail.length;
    ctx.globalAlpha = t.alpha * 0.6;
    ctx.fillStyle = CONFIG.COLORS.NEON_PURPLE;
    ctx.beginPath();
    ctx.arc(t.x, t.y, CONFIG.PLAYER_RADIUS * 0.65 * ratio, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Outer pink/purple aura
  ctx.strokeStyle = CONFIG.COLORS.VIBRANT_PINK;
  ctx.lineWidth = 2;
  ctx.shadowColor = CONFIG.COLORS.VIBRANT_PINK;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(x, y, (CONFIG.PLAYER_RADIUS + 5) * pulse, 0, Math.PI * 2);
  ctx.stroke();

  // Directional harmonic arc when moving
  if (speedRatio > 0.08) {
    ctx.strokeStyle = CONFIG.COLORS.ELECTRIC_BLUE;
    ctx.lineWidth = 3;
    ctx.shadowColor = CONFIG.COLORS.ELECTRIC_BLUE;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.PLAYER_RADIUS + 9, angle - 0.6, angle + 0.6);
    ctx.stroke();
  }

  // Inner electric blue core
  ctx.fillStyle = CONFIG.COLORS.ELECTRIC_BLUE;
  ctx.shadowColor = CONFIG.COLORS.ELECTRIC_BLUE;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(x, y, CONFIG.PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // Musical note emblem inside the orb
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#050612";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♪", x, y + 1);

  ctx.restore();
}

/**
 * Render branching path corridors and musical portals.
 * @param {CanvasRenderingContext2D} ctx
 */
function renderBranches(ctx) {
  if (gameState.screen !== SCREENS.PLAYING) return;

  const cx = CONFIG.WIDTH / 2;
  const cy = CONFIG.HEIGHT / 2;

  ctx.save();
  for (const b of gameState.branches) {
    // Glowing corridor line from center to portal
    ctx.strokeStyle = "rgba(157, 78, 221, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Portal ring
    ctx.fillStyle = "rgba(13, 16, 43, 0.9)";
    ctx.strokeStyle = CONFIG.COLORS.NEON_PURPLE;
    ctx.shadowColor = CONFIG.COLORS.NEON_PURPLE;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Level 1 tutorial visual guidance on the matching portal
    if (gameState.level === 1 && b.isCorrect) {
      const guidePulse = 1 + 0.14 * Math.sin(gameState.time * 5);
      ctx.strokeStyle = CONFIG.COLORS.ELECTRIC_BLUE;
      ctx.shadowColor = CONFIG.COLORS.ELECTRIC_BLUE;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, (b.radius + 8) * guidePulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Note label
    ctx.shadowBlur = 0;
    ctx.fillStyle = CONFIG.COLORS.ELECTRIC_BLUE;
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.noteLabel, b.x, b.y);
  }

  // Environmental hazard distraction pulse (Level 2+)
  if (gameState.hazardPulse) {
    const hp = gameState.hazardPulse;
    const progress = 1 - hp.timer / 0.7;
    ctx.strokeStyle = CONFIG.COLORS.VIBRANT_PINK;
    ctx.lineWidth = 2;
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.beginPath();
    ctx.arc(hp.x, hp.y, 26 + progress * 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Orbiting rhythm hazards (Level 2+)
  for (const h of gameState.hazards) {
    ctx.fillStyle = CONFIG.COLORS.VIBRANT_PINK;
    ctx.shadowColor = CONFIG.COLORS.VIBRANT_PINK;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Level 1 tutorial hint
  if (gameState.level === 1 && !gameState.victory) {
    const level = LEVELS[0];
    ctx.fillStyle = "rgba(244, 246, 255, 0.78)";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `Tutorial (${gameState.stepIndex + 1}/${level.route.length}): Steer toward the pulsing note`,
      cx,
      CONFIG.HEIGHT - 24
    );
  }

  // Symphony Core HUD banner
  if (gameState.symphonyCore.active) {
    const core = gameState.symphonyCore;
    ctx.fillStyle = CONFIG.COLORS.ELECTRIC_BLUE;
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `SYMPHONY CORE — ROUND ${core.round + 1}/${core.rounds.length}  |  LIVES: ${"♥".repeat(core.mistakesLeft)}`,
      cx,
      CONFIG.HEIGHT - 24
    );
  }

  // Victory burst animation
  if (gameState.victory) {
    const progress = 1 - gameState.victory.timer / 1.8;
    ctx.strokeStyle = CONFIG.COLORS.ELECTRIC_BLUE;
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.beginPath();
    ctx.arc(cx, cy, 40 + progress * 220, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = "bold 20px system-ui, sans-serif";
    for (const p of gameState.victory.bursts) {
      ctx.fillStyle = p.color;
      ctx.fillText(p.symbol, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  // Feedback banner
  if (gameState.feedback) {
    ctx.globalAlpha = Math.min(1, gameState.feedback.timer * 1.5);
    ctx.fillStyle = gameState.feedback.color;
    ctx.shadowColor = gameState.feedback.color;
    ctx.shadowBlur = 14;
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(gameState.feedback.text, cx, 46);
  }
  ctx.restore();
}

/**
 * Render the complete futuristic musical universe.
 */
function render() {
  const { ctx } = dom;
  if (!ctx) return;

  renderAtmosphere(ctx);
  renderPathways(ctx);
  renderSoundWaves(ctx);
  renderParticles(ctx);
  renderBranches(ctx);
  renderPlayer(ctx);

  if (gameState.screenFlash) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, gameState.screenFlash.alpha);
    ctx.fillStyle = gameState.screenFlash.color;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    ctx.restore();
  }

  if (gameState.transitionAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = gameState.transitionAlpha;
    ctx.fillStyle = CONFIG.COLORS.MIDNIGHT_TOP;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    ctx.restore();
  }
}

/**
 * Main requestAnimationFrame loop.
 * @param {number} timestamp
 */
function gameLoop(timestamp) {
  if (!gameState.lastTime) {
    gameState.lastTime = timestamp;
  }
  const dt = Math.min((timestamp - gameState.lastTime) / 1000, 0.1);
  gameState.lastTime = timestamp;

  update(dt);
  render();

  gameState.animationFrameId = requestAnimationFrame(gameLoop);
}

/**
 * Initialize the Melody Maze application.
 */
function init() {
  cacheDOM();
  initParticles();
  bindEvents();
  updateHUD();
  setScreen(SCREENS.MENU);
  gameState.animationFrameId = requestAnimationFrame(gameLoop);
}

document.addEventListener("DOMContentLoaded", init);
