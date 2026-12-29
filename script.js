/**
 * Melody Maze - Core HTML5 Canvas Architecture
 * Modular setup: Config, State, Input, Screen Management, Update & Render Loop.
 */

const CONFIG = {
  WIDTH: 800,
  HEIGHT: 600,
  GRID_SIZE: 40,
  PLAYER_SPEED: 240, // pixels per second
  PLAYER_RADIUS: 14,
  COLORS: {
    BACKGROUND: "#090b12",
    GRID: "rgba(255, 255, 255, 0.05)",
    PLAYER: "#00cec9",
    PLAYER_GLOW: "rgba(0, 206, 201, 0.35)",
  },
};

const SCREENS = {
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  GAMEOVER: "gameover",
};

const gameState = {
  screen: SCREENS.MENU,
  level: 1,
  score: 0,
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
  },
};

// DOM References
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
    [SCREENS.PLAYING]: null,
    [SCREENS.PAUSED]: document.getElementById("screen-paused"),
    [SCREENS.GAMEOVER]: document.getElementById("screen-gameover"),
  };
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

  if (nextScreen === SCREENS.GAMEOVER && dom.finalScore) {
    dom.finalScore.textContent = String(gameState.score);
  }
}

/**
 * Reset game state for a fresh run.
 */
function resetGame() {
  gameState.level = 1;
  gameState.score = 0;
  gameState.player.x = CONFIG.WIDTH / 2;
  gameState.player.y = CONFIG.HEIGHT / 2;
  updateHUD();
}

/**
 * Sync HUD elements with current gameState.
 */
function updateHUD() {
  if (dom.hudLevel) dom.hudLevel.textContent = String(gameState.level);
  if (dom.hudScore) dom.hudScore.textContent = String(gameState.score);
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
    resetGame();
    setScreen(SCREENS.PLAYING);
  });

  document.getElementById("btn-resume")?.addEventListener("click", () => {
    setScreen(SCREENS.PLAYING);
  });

  document.getElementById("btn-restart")?.addEventListener("click", () => {
    resetGame();
    setScreen(SCREENS.PLAYING);
  });

  document.getElementById("btn-menu-from-pause")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });

  document.getElementById("btn-menu-from-gameover")?.addEventListener("click", () => {
    setScreen(SCREENS.MENU);
  });
}

/**
 * Update game logic for the current frame.
 * @param {number} dt - Delta time in seconds.
 */
function update(dt) {
  if (gameState.screen !== SCREENS.PLAYING) return;

  let dx = 0;
  let dy = 0;

  if (gameState.keys.up) dy -= 1;
  if (gameState.keys.down) dy += 1;
  if (gameState.keys.left) dx -= 1;
  if (gameState.keys.right) dx += 1;

  // Normalize diagonal movement
  if (dx !== 0 && dy !== 0) {
    const invSqrt2 = 1 / Math.SQRT2;
    dx *= invSqrt2;
    dy *= invSqrt2;
  }

  const speed = CONFIG.PLAYER_SPEED * dt;
  const r = CONFIG.PLAYER_RADIUS;

  gameState.player.x = Math.max(r, Math.min(CONFIG.WIDTH - r, gameState.player.x + dx * speed));
  gameState.player.y = Math.max(r, Math.min(CONFIG.HEIGHT - r, gameState.player.y + dy * speed));
}

/**
 * Render background grid and game entities onto the canvas.
 */
function render() {
  const { ctx } = dom;
  if (!ctx) return;

  // Clear canvas
  ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Draw subtle background grid
  ctx.strokeStyle = CONFIG.COLORS.GRID;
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

  // Draw player
  const { x, y } = gameState.player;
  ctx.save();
  ctx.shadowColor = CONFIG.COLORS.PLAYER_GLOW;
  ctx.shadowBlur = 16;
  ctx.fillStyle = CONFIG.COLORS.PLAYER;
  ctx.beginPath();
  ctx.arc(x, y, CONFIG.PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
  bindEvents();
  updateHUD();
  setScreen(SCREENS.MENU);
  gameState.animationFrameId = requestAnimationFrame(gameLoop);
}

document.addEventListener("DOMContentLoaded", init);
