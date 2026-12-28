const COLS = 30;
const ROWS = 20;
const CELL = 24;
const WIDTH = COLS * CELL; // 720
const HEIGHT = ROWS * CELL; // 480
const PICKUPS_PER_STAGE = 5;

const DIRECTIONS = {
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

export function mountSnakeGame(canvas, { onHudUpdate, onWaveCleared, onRestart } = {}) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  let rafId = null;
  let lastTime = performance.now();
  let accumulator = 0;
  let state = createInitialState();

  function createInitialState() {
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);
    const snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];
    return {
      mode: "playing", // "playing" | "gameover"
      score: 0,
      pickups: 0,
      stage: 1,
      snake,
      dir: { x: 1, y: 0 },
      inputQueue: [],
      food: spawnFood(snake),
    };
  }

  function spawnFood(snake) {
    const occupied = new Set(snake.map((seg) => `${seg.x},${seg.y}`));
    const open = [];
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (!occupied.has(`${x},${y}`)) {
          open.push({ x, y });
        }
      }
    }
    if (open.length === 0) return { x: 0, y: 0 };
    return open[Math.floor(Math.random() * open.length)];
  }

  function stepIntervalSeconds() {
    return Math.max(0.065, 0.145 - (state.stage - 1) * 0.01);
  }

  function emitHud() {
    if (!onHudUpdate) return;
    onHudUpdate({
      score: state.score,
      stage: state.stage,
      length: state.snake.length,
      mode: state.mode,
    });
  }

  function restart() {
    state = createInitialState();
    accumulator = 0;
    if (onRestart) onRestart();
    emitHud();
  }

  function handleKeyDown(e) {
    // Leave browser shortcuts such as Ctrl/Cmd + R alone
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const code = e.code;
    if (code in DIRECTIONS || code === "KeyR") {
      e.preventDefault();
    }
    if (code === "KeyR" && !e.repeat) {
      restart();
      return;
    }

    const nextDir = DIRECTIONS[code];
    if (!nextDir || state.mode !== "playing") return;

    const lastQueued =
      state.inputQueue.length > 0
        ? state.inputQueue[state.inputQueue.length - 1]
        : state.dir;

    const isOpposite = lastQueued.x + nextDir.x === 0 && lastQueued.y + nextDir.y === 0;
    const isSame = lastQueued.x === nextDir.x && lastQueued.y === nextDir.y;
    if (!isOpposite && !isSame && state.inputQueue.length < 3) {
      state.inputQueue.push(nextDir);
    }
  }

  function step() {
    if (state.mode !== "playing") return;

    if (state.inputQueue.length > 0) {
      state.dir = state.inputQueue.shift();
    }

    const head = state.snake[0];
    const nextHead = {
      x: head.x + state.dir.x,
      y: head.y + state.dir.y,
    };

    const hitWall =
      nextHead.x < 0 || nextHead.x >= COLS || nextHead.y < 0 || nextHead.y >= ROWS;
    const ateFood = nextHead.x === state.food.x && nextHead.y === state.food.y;
    const bodyToCheck = ateFood ? state.snake : state.snake.slice(0, -1);
    const hitSelf = bodyToCheck.some(
      (seg) => seg.x === nextHead.x && seg.y === nextHead.y
    );

    if (hitWall || hitSelf) {
      state.mode = "gameover";
      emitHud();
      return;
    }

    state.snake.unshift(nextHead);

    if (ateFood) {
      state.score += 10;
      state.pickups += 1;

      if (state.pickups % PICKUPS_PER_STAGE === 0) {
        const clearedStage = state.stage;
        state.stage += 1;
        if (onWaveCleared) onWaveCleared(clearedStage);
      }

      state.food = spawnFood(state.snake);
      emitHud();
    } else {
      state.snake.pop();
    }
  }

  function render() {
    ctx.fillStyle = "#08110c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle CRT grid
    ctx.strokeStyle = "rgba(104, 255, 168, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= WIDTH; x += CELL) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= HEIGHT; y += CELL) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    // Energy cell pickup
    const fx = state.food.x * CELL + CELL / 2;
    const fy = state.food.y * CELL + CELL / 2;
    ctx.fillStyle = "#ffb84d";
    ctx.beginPath();
    ctx.arc(fx, fy, CELL * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Snake segments
    state.snake.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? "#a4ffd0" : "#6bffa9";
      ctx.fillRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4);
    });

    if (state.mode === "gameover") {
      ctx.fillStyle = "rgba(8, 17, 12, 0.72)";
      ctx.fillRect(0, HEIGHT / 2 - 34, WIDTH, 68);
      ctx.fillStyle = "#ffb84d";
      ctx.font = "bold 22px monospace";
      ctx.textAlign = "center";
      ctx.fillText("CONDUIT SEVERED — PRESS R OR RELAUNCH", WIDTH / 2, HEIGHT / 2 + 8);
    }
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (state.mode === "playing") {
      accumulator += dt;
      const interval = stepIntervalSeconds();
      while (accumulator >= interval) {
        step();
        accumulator -= interval;
      }
    }

    render();
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  emitHud();
  rafId = requestAnimationFrame(loop);

  return {
    restart,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
    },
  };
}