const WIDTH = 760;
const HEIGHT = 480;

const PADDLE_WIDTH = 104;
const PADDLE_HEIGHT = 12;
const PADDLE_Y = HEIGHT - 34;
const PADDLE_SPEED = 560; // px/s when using the keyboard

const BALL_RADIUS = 6;
const BASE_BALL_SPEED = 320; // px/s on level 1
const SPEED_PER_LEVEL = 20;
const MAX_BALL_SPEED = 520;
const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60 degrees off the paddle's edge
const MIN_VERTICAL_RATIO = 0.25; // Stops the ball from drifting sideways forever
const MAX_STEP = 3; // Longest distance the ball moves between collision checks

const STARTING_LIVES = 3;

const BRICK_COLS = 12;
const BRICK_GAP = 4;
const BRICK_HEIGHT = 20;
const BRICK_TOP = 48;
const BRICK_SIDE = 22;
const BRICK_WIDTH = (WIDTH - BRICK_SIDE * 2 - BRICK_GAP * (BRICK_COLS - 1)) / BRICK_COLS;

// Colors by hits remaining
const BRICK_COLORS = { 1: "#6bffa9", 2: "#ffb84d", 3: "#ff6b5e" };

// Each string is a row of 12 bricks. Numbers are hits needed to break; "." is empty space.
// After the last layout they repeat from the start, with the ball still getting faster.
const LEVEL_LAYOUTS = [
  [
    "111111111111",
    "111111111111",
    "111111111111",
  ],
  [
    "222222222222",
    "1.1.1.1.1.1.",
    ".1.1.1.1.1.1",
    "111111111111",
  ],
  [
    ".....22.....",
    "....2112....",
    "...211112...",
    "..21111112..",
    ".2111111112.",
  ],
  [
    "22..2222..22",
    "11..1111..11",
    "11..1111..11",
    "11..1111..11",
    "22..2222..22",
  ],
  [
    "333333333333",
    "2..........2",
    "2.11111111.2",
    "2.11111111.2",
    "2..........2",
    "222222222222",
  ],
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function buildBricks(level) {
  const layout = LEVEL_LAYOUTS[(level - 1) % LEVEL_LAYOUTS.length];
  const bricks = [];
  layout.forEach((row, rowIndex) => {
    [...row].forEach((cell, colIndex) => {
      const hits = Number(cell);
      if (!hits) return;
      bricks.push({
        x: BRICK_SIDE + colIndex * (BRICK_WIDTH + BRICK_GAP),
        y: BRICK_TOP + rowIndex * (BRICK_HEIGHT + BRICK_GAP),
        hits,
        points: hits * 10,
      });
    });
  });
  return bricks;
}

export function mountBrickBreakerGame(canvas, { onHudUpdate, onWaveCleared, onRestart } = {}) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  const keys = new Set();
  let rafId = null;
  let lastTime = performance.now();
  let state = createInitialState();

  function createInitialState() {
    const paddleX = WIDTH / 2;
    return {
      mode: "ready", // "ready" (ball on paddle) | "playing" | "gameover"
      score: 0,
      lives: STARTING_LIVES,
      level: 1,
      paddleX, // Center of the paddle
      ball: createBall(paddleX),
      bricks: buildBricks(1),
      particles: [],
    };
  }

  function createBall(paddleX) {
    return { x: paddleX, y: PADDLE_Y - BALL_RADIUS - 1, vx: 0, vy: 0 };
  }

  function ballSpeed() {
    return Math.min(BASE_BALL_SPEED + (state.level - 1) * SPEED_PER_LEVEL, MAX_BALL_SPEED);
  }

  function emitHud() {
    if (!onHudUpdate) return;
    onHudUpdate({
      score: state.score,
      lives: state.lives,
      level: state.level,
      mode: state.mode,
    });
  }

  function restart() {
    state = createInitialState();
    if (onRestart) onRestart();
    emitHud();
  }

  function launchBall() {
    if (state.mode !== "ready") return;
    const angle = (Math.random() - 0.5) * (Math.PI / 4);
    state.ball.vx = Math.sin(angle) * ballSpeed();
    state.ball.vy = -Math.cos(angle) * ballSpeed();
    state.mode = "playing";
    emitHud();
  }

  // Puts the ball back on the paddle, ready to launch
  function resetBall() {
    state.ball = createBall(state.paddleX);
    state.mode = "ready";
  }

  function movePaddleTo(x) {
    state.paddleX = clamp(x, PADDLE_WIDTH / 2, WIDTH - PADDLE_WIDTH / 2);
  }

  function spawnBurst(x, y, color) {
    for (let i = 0; i < 8; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 110;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.25 + Math.random() * 0.3,
        color,
      });
    }
  }

  // --- Input ---
  function handleKeyDown(e) {
    // Leave browser shortcuts such as Ctrl/Cmd + R alone
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const { code } = e;
    if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "KeyR"].includes(code)) {
      e.preventDefault();
    }
    if (code === "KeyR" && !e.repeat) {
      restart();
      return;
    }
    if (code === "Space" && !e.repeat) launchBall();
    keys.add(code);
  }

  function handleKeyUp(e) {
    keys.delete(e.code);
  }

  // Stops the paddle sliding if the window loses focus while a key is held
  function handleBlur() {
    keys.clear();
  }

  function handlePointerMove(e) {
    // The canvas can be displayed smaller than its real size, so convert to game coordinates
    const rect = canvas.getBoundingClientRect();
    movePaddleTo(((e.clientX - rect.left) / rect.width) * WIDTH);
  }

  function handlePointerDown(e) {
    handlePointerMove(e);
    launchBall();
  }

  // --- Collisions ---
  // Keeps the ball at a steady speed and never too close to horizontal
  function normalizeBall() {
    const { ball } = state;
    const speed = ballSpeed();
    const minVy = speed * MIN_VERTICAL_RATIO;
    if (Math.abs(ball.vy) < minVy) {
      ball.vy = ball.vy < 0 ? -minVy : minVy;
      ball.vx = (ball.vx < 0 ? -1 : 1) * Math.sqrt(speed ** 2 - minVy ** 2);
    }
  }

  function hitWalls() {
    const { ball } = state;
    if (ball.x < BALL_RADIUS) {
      ball.x = BALL_RADIUS;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x > WIDTH - BALL_RADIUS) {
      ball.x = WIDTH - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y < BALL_RADIUS) {
      ball.y = BALL_RADIUS;
      ball.vy = Math.abs(ball.vy);
    }
  }

  // The further from the paddle's center the ball lands, the sharper it bounces
  function hitPaddle() {
    const { ball } = state;
    const reach = PADDLE_WIDTH / 2 + BALL_RADIUS;
    const touching =
      ball.vy > 0 &&
      ball.y + BALL_RADIUS >= PADDLE_Y &&
      ball.y - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT &&
      Math.abs(ball.x - state.paddleX) <= reach;
    if (!touching) return;

    const angle = clamp((ball.x - state.paddleX) / reach, -1, 1) * MAX_BOUNCE_ANGLE;
    ball.vx = Math.sin(angle) * ballSpeed();
    ball.vy = -Math.cos(angle) * ballSpeed();
    ball.y = PADDLE_Y - BALL_RADIUS;
  }

  function hitBricks() {
    const { ball } = state;

    // Find the closest brick the ball is touching
    let target = null;
    let closest = BALL_RADIUS;
    for (const brick of state.bricks) {
      const nearestX = clamp(ball.x, brick.x, brick.x + BRICK_WIDTH);
      const nearestY = clamp(ball.y, brick.y, brick.y + BRICK_HEIGHT);
      const distance = Math.hypot(ball.x - nearestX, ball.y - nearestY);
      if (distance < closest) {
        closest = distance;
        target = brick;
      }
    }
    if (!target) return;

    // Bounce off whichever side the ball has entered the least
    const offsetX = ball.x - (target.x + BRICK_WIDTH / 2);
    const offsetY = ball.y - (target.y + BRICK_HEIGHT / 2);
    const overlapX = BRICK_WIDTH / 2 + BALL_RADIUS - Math.abs(offsetX);
    const overlapY = BRICK_HEIGHT / 2 + BALL_RADIUS - Math.abs(offsetY);
    if (overlapX < overlapY) {
      const side = offsetX < 0 ? -1 : 1;
      ball.x += side * overlapX;
      ball.vx = side * Math.abs(ball.vx);
    } else {
      const side = offsetY < 0 ? -1 : 1;
      ball.y += side * overlapY;
      ball.vy = side * Math.abs(ball.vy);
    }

    const color = BRICK_COLORS[target.hits];
    target.hits -= 1;
    if (target.hits <= 0) {
      state.bricks = state.bricks.filter((brick) => brick !== target);
      state.score += target.points;
      spawnBurst(target.x + BRICK_WIDTH / 2, target.y + BRICK_HEIGHT / 2, color);
      emitHud();
    }
  }

  function loseBall() {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.mode = "gameover";
    } else {
      resetBall();
    }
    emitHud();
  }

  function clearLevel() {
    const clearedLevel = state.level;
    state.level += 1;
    state.bricks = buildBricks(state.level);
    resetBall();
    if (onWaveCleared) onWaveCleared(clearedLevel);
    emitHud();
  }

  // --- Game Loop ---
  function update(dt) {
    state.particles = state.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });

    if (state.mode === "gameover") return;

    const left = keys.has("ArrowLeft") || keys.has("KeyA");
    const right = keys.has("ArrowRight") || keys.has("KeyD");
    if (left !== right) {
      movePaddleTo(state.paddleX + (left ? -1 : 1) * PADDLE_SPEED * dt);
    }

    if (state.mode === "ready") {
      state.ball.x = state.paddleX;
      return;
    }

    // Move in small steps so a fast ball can't skip through a brick
    const steps = Math.max(1, Math.ceil((ballSpeed() * dt) / MAX_STEP));
    const stepTime = dt / steps;
    for (let i = 0; i < steps; i += 1) {
      state.ball.x += state.ball.vx * stepTime;
      state.ball.y += state.ball.vy * stepTime;

      hitWalls();
      hitPaddle();
      hitBricks();
      normalizeBall();

      if (state.bricks.length === 0) {
        clearLevel();
        return;
      }
      if (state.ball.y > HEIGHT + BALL_RADIUS) {
        loseBall();
        return;
      }
    }
  }

  function drawMessage(text) {
    ctx.fillStyle = "rgba(8, 17, 12, 0.72)";
    ctx.fillRect(0, HEIGHT / 2 + 26, WIDTH, 60);
    ctx.fillStyle = "#ffb84d";
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, WIDTH / 2, HEIGHT / 2 + 64);
  }

  function render() {
    ctx.fillStyle = "#08110c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle CRT scanlines
    ctx.fillStyle = "rgba(104, 255, 168, 0.035)";
    for (let y = 0; y < HEIGHT; y += 4) {
      ctx.fillRect(0, y, WIDTH, 1);
    }

    // Bricks
    for (const brick of state.bricks) {
      ctx.fillStyle = BRICK_COLORS[brick.hits];
      ctx.fillRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT);
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(brick.x, brick.y, BRICK_WIDTH, 3);
    }

    // Paddle
    ctx.fillStyle = "#a4ffd0";
    ctx.fillRect(state.paddleX - PADDLE_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);

    // Ball
    if (state.mode !== "gameover") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(state.ball.x, state.ball.y, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }

    // Debris sparks
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life * 2, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    }
    ctx.globalAlpha = 1;

    if (state.mode === "ready") {
      drawMessage(`LEVEL ${state.level} — PRESS SPACE OR CLICK TO LAUNCH`);
    } else if (state.mode === "gameover") {
      drawMessage("HULL BREACHED — PRESS R OR RELAUNCH");
    }
  }

  function loop(now) {
    const dt = clamp((now - lastTime) / 1000, 0, 0.05);
    lastTime = now;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleBlur);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerdown", handlePointerDown);
  emitHud();
  rafId = requestAnimationFrame(loop);

  return {
    restart,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerdown", handlePointerDown);
    },
  };
}