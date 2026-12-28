const CELL = 20;
const COLS = 38;
const ROWS = 24;
const WIDTH = COLS * CELL; // 760
const HEIGHT = ROWS * CELL; // 480

const PLAYER_ROWS = 5; // The ship can only fly in the bottom rows
const PLAYER_TOP_ROW = ROWS - PLAYER_ROWS;

const SHIP_RADIUS = 9;
const SHIP_SPEED = 330; // px/s when using the keyboard
const INVULN_DURATION = 2.2;
const STARTING_LIVES = 3;

const BULLET_SPEED = 640;
const FIRE_COOLDOWN = 0.16;
const MAX_STEP = 8; // Longest distance a bullet moves between collision checks

const CENTIPEDES_PER_WAVE = 3; // Destroy this many to clear a wave and earn fuel
const CENTIPEDE_LENGTH = 12;
const SEGMENT_RADIUS = 9;
const BASE_STEP_TIME = 0.12; // Seconds the centipede takes to cross one cell on wave 1
const STEP_TIME_PER_WAVE = 0.008;
const MIN_STEP_TIME = 0.055;
const MAX_SCOUTS = 5; // Extra single-segment heads that join from wave 2

const STARTING_CRYSTALS = 34;
const MIN_CRYSTALS = 24; // Topped up to this between centipedes
const MAX_CRYSTALS = 60; // Trimmed to this between centipedes
const CRYSTAL_HITS = 3;

const DRONE_RADIUS = 11;
const DRONE_SPEED = 115;

const POINTS = { segment: 10, head: 100, crystal: 1, drone: 300 };

const COLORS = {
  ship: "#a4ffd0",
  bullet: "#ffffff",
  head: "#ff6b5e",
  segment: "#6bffa9",
  crystal: "#ffb84d",
  drone: "#c792ff",
};

const GAME_KEYS = [
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "KeyW", "KeyA", "KeyS", "KeyD", "Space", "KeyR",
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function cellCenter(cell) {
  return cell * CELL + CELL / 2;
}

function cellKey(col, row) {
  return `${col},${row}`;
}

function createShip() {
  return { x: WIDTH / 2, y: HEIGHT - CELL, invulnTimer: INVULN_DURATION };
}

// Crystals are stored in a Map of "col,row" -> { col, row, hits }
// Adds crystals in random empty cells above the ship's area until there are `count`
function growCrystals(crystals, count) {
  while (crystals.size < count) {
    const col = Math.floor(Math.random() * COLS);
    const row = 1 + Math.floor(Math.random() * (PLAYER_TOP_ROW - 1));
    const key = cellKey(col, row);
    if (!crystals.has(key)) crystals.set(key, { col, row, hits: CRYSTAL_HITS });
  }
  return crystals;
}

// A chain is a line of segments, head first. It waits off-screen and enters along the top row.
// dir: 1 = right, -1 = left. drop: 1 = working down the screen, -1 = working back up.
function createChain(length, dir, offset = 0) {
  const segments = [];
  for (let i = 0; i < length; i += 1) {
    const col = dir > 0 ? -1 - offset - i : COLS + offset + i;
    segments.push({ col, row: 0, prevCol: col, prevRow: 0 });
  }
  return { segments, dir, drop: 1 };
}

// Builds one centipede, plus its scouts on later waves. Each one enters from alternating sides.
function spawnCentipede(wave, centipedesLeft) {
  const chains = [createChain(CENTIPEDE_LENGTH, centipedesLeft % 2 === 1 ? 1 : -1)];
  const scouts = Math.min(wave - 1, MAX_SCOUTS);
  for (let i = 0; i < scouts; i += 1) {
    chains.push(createChain(1, i % 2 === 0 ? -1 : 1, 16 + i * 6));
  }
  return chains;
}

function nextDroneDelay() {
  return 7 + Math.random() * 7;
}

export function mountCentipedeGame(canvas, { onHudUpdate, onWaveCleared, onRestart } = {}) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  const keys = new Set();
  let pointerFiring = false;
  let rafId = null;
  let lastTime = performance.now();
  let state = createInitialState();

  function createInitialState() {
    return {
      mode: "playing", // "playing" | "gameover"
      score: 0,
      lives: STARTING_LIVES,
      wave: 1,
      ship: createShip(),
      fireTimer: 0,
      bullets: [],
      crystals: growCrystals(new Map(), STARTING_CRYSTALS),
      centipedesLeft: CENTIPEDES_PER_WAVE,
      chains: spawnCentipede(1, CENTIPEDES_PER_WAVE),
      stepTimer: 0,
      drone: null,
      droneTimer: nextDroneDelay(),
      particles: [],
    };
  }

  function stepTime() {
    return Math.max(MIN_STEP_TIME, BASE_STEP_TIME - (state.wave - 1) * STEP_TIME_PER_WAVE);
  }

  function emitHud() {
    if (!onHudUpdate) return;
    onHudUpdate({
      score: state.score,
      lives: state.lives,
      wave: state.wave,
      centipedesLeft: state.centipedesLeft,
      mode: state.mode,
    });
  }

  function restart() {
    state = createInitialState();
    if (onRestart) onRestart();
    emitHud();
  }

  function moveShipTo(x, y) {
    state.ship.x = clamp(x, SHIP_RADIUS, WIDTH - SHIP_RADIUS);
    state.ship.y = clamp(y, PLAYER_TOP_ROW * CELL + SHIP_RADIUS, HEIGHT - SHIP_RADIUS);
  }

  function spawnBurst(x, y, color, count = 8) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 120;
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
    if (GAME_KEYS.includes(code)) e.preventDefault();
    if (code === "KeyR" && !e.repeat) {
      restart();
      return;
    }
    keys.add(code);
  }

  function handleKeyUp(e) {
    keys.delete(e.code);
  }

  // Stops the ship moving or firing on its own if the window loses focus
  function handleBlur() {
    keys.clear();
    pointerFiring = false;
  }

  function handlePointerMove(e) {
    if (state.mode !== "playing") return;
    // The canvas can be displayed smaller than its real size, so convert to game coordinates
    const rect = canvas.getBoundingClientRect();
    moveShipTo(
      ((e.clientX - rect.left) / rect.width) * WIDTH,
      ((e.clientY - rect.top) / rect.height) * HEIGHT
    );
  }

  function handlePointerDown(e) {
    handlePointerMove(e);
    pointerFiring = true;
  }

  function handlePointerUp() {
    pointerFiring = false;
  }

  // --- Centipede Movement ---
  // Moves a chain one cell. The head picks the next cell and each segment follows the one ahead.
  function stepChain(chain) {
    const head = chain.segments[0];
    let col = head.col + chain.dir;
    let row = head.row;

    const hitWall = chain.dir > 0 ? col >= COLS : col < 0;
    if (hitWall || state.crystals.has(cellKey(col, row))) {
      // Blocked: change row and turn around
      col = head.col;
      if (row >= ROWS - 1) chain.drop = -1;
      else if (chain.drop < 0 && row <= PLAYER_TOP_ROW) chain.drop = 1;
      row += chain.drop;
      chain.dir *= -1;
      state.crystals.delete(cellKey(col, row)); // Crush any crystal in the way
    }

    let next = { col, row };
    for (const segment of chain.segments) {
      const current = { col: segment.col, row: segment.row };
      segment.prevCol = segment.col;
      segment.prevRow = segment.row;
      segment.col = next.col;
      segment.row = next.row;
      next = current;
    }
  }

  // Slides segments smoothly between cells instead of jumping
  function segmentPosition(segment) {
    const progress = clamp(state.stepTimer / stepTime(), 0, 1);
    return {
      x: cellCenter(segment.prevCol + (segment.col - segment.prevCol) * progress),
      y: cellCenter(segment.prevRow + (segment.row - segment.prevRow) * progress),
    };
  }

  // Turns the hit segment into a crystal and splits the chain in two around it
  function destroySegment(chain, index) {
    const { segments } = chain;
    const hit = segments[index];
    const { x, y } = segmentPosition(hit);
    const isHead = index === 0;

    state.score += isHead ? POINTS.head : POINTS.segment;
    spawnBurst(x, y, isHead ? COLORS.head : COLORS.segment);

    const col = clamp(Math.floor(x / CELL), 0, COLS - 1);
    const row = clamp(Math.floor(y / CELL), 0, ROWS - 1);
    if (row > 0) {
      state.crystals.set(cellKey(col, row), { col, row, hits: CRYSTAL_HITS });
    }

    const pieces = [];
    const front = segments.slice(0, index);
    const back = segments.slice(index + 1);
    if (front.length > 0) pieces.push({ ...chain, segments: front });
    if (back.length > 0) {
      // The new head keeps going the way it was already moving
      const lastMove = back[0].col - back[0].prevCol;
      pieces.push({ ...chain, segments: back, dir: lastMove !== 0 ? lastMove : chain.dir });
    }
    state.chains = state.chains.flatMap((other) => (other === chain ? pieces : [other]));
  }

  // --- Drone ---
  // Zigzags through the ship's area and eats crystals, so staying still isn't safe
  function updateDrone(dt) {
    if (!state.drone) {
      state.droneTimer -= dt;
      if (state.droneTimer > 0) return;
      const fromLeft = Math.random() < 0.5;
      state.drone = {
        x: fromLeft ? -DRONE_RADIUS : WIDTH + DRONE_RADIUS,
        y: HEIGHT - PLAYER_ROWS * CELL,
        vx: (fromLeft ? 1 : -1) * DRONE_SPEED * 0.7,
        vy: DRONE_SPEED,
      };
      return;
    }

    const { drone } = state;
    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
    if (drone.y > HEIGHT - DRONE_RADIUS) drone.vy = -DRONE_SPEED;
    if (drone.y < (PLAYER_TOP_ROW - 2) * CELL) drone.vy = DRONE_SPEED;
    state.crystals.delete(cellKey(Math.floor(drone.x / CELL), Math.floor(drone.y / CELL)));

    if (drone.x < -DRONE_RADIUS * 2 || drone.x > WIDTH + DRONE_RADIUS * 2) removeDrone();
  }

  function removeDrone() {
    state.drone = null;
    state.droneTimer = nextDroneDelay();
  }

  // --- Collisions ---
  // Returns true if the bullet hit something and should disappear
  function bulletHit(bullet) {
    const { drone } = state;
    if (drone && Math.hypot(bullet.x - drone.x, bullet.y - drone.y) < DRONE_RADIUS + 3) {
      state.score += POINTS.drone;
      spawnBurst(drone.x, drone.y, COLORS.drone, 14);
      removeDrone();
      emitHud();
      return true;
    }

    for (const chain of state.chains) {
      const index = chain.segments.findIndex((segment) => {
        const { x, y } = segmentPosition(segment);
        return Math.hypot(bullet.x - x, bullet.y - y) < SEGMENT_RADIUS + 2;
      });
      if (index !== -1) {
        destroySegment(chain, index);
        emitHud();
        return true;
      }
    }

    const key = cellKey(Math.floor(bullet.x / CELL), Math.floor(bullet.y / CELL));
    const crystal = state.crystals.get(key);
    if (crystal) {
      crystal.hits -= 1;
      if (crystal.hits <= 0) {
        state.crystals.delete(key);
        state.score += POINTS.crystal;
        spawnBurst(cellCenter(crystal.col), cellCenter(crystal.row), COLORS.crystal, 5);
        emitHud();
      }
      return true;
    }
    return false;
  }

  function updateBullets(dt) {
    const steps = Math.max(1, Math.ceil((BULLET_SPEED * dt) / MAX_STEP));
    const distance = (BULLET_SPEED * dt) / steps;
    state.bullets = state.bullets.filter((bullet) => {
      for (let i = 0; i < steps; i += 1) {
        bullet.y -= distance;
        if (bullet.y < 0 || bulletHit(bullet)) return false;
      }
      return true;
    });
  }

  function shipHit() {
    const { ship, drone } = state;
    if (ship.invulnTimer > 0) return false;
    if (drone && Math.hypot(ship.x - drone.x, ship.y - drone.y) < DRONE_RADIUS + SHIP_RADIUS - 3) {
      return true;
    }
    return state.chains.some((chain) =>
      chain.segments.some((segment) => {
        const { x, y } = segmentPosition(segment);
        return Math.hypot(ship.x - x, ship.y - y) < SEGMENT_RADIUS + SHIP_RADIUS - 3;
      })
    );
  }

  function loseShip() {
    spawnBurst(state.ship.x, state.ship.y, COLORS.ship, 20);
    state.lives -= 1;
    state.bullets = [];
    removeDrone();
    if (state.lives <= 0) state.mode = "gameover";
    else state.ship = createShip();
    emitHud();
  }

  // Runs when every segment on screen is gone. The last centipede of a wave clears the wave.
  function centipedeDestroyed() {
    state.centipedesLeft -= 1;
    if (state.centipedesLeft === 0) {
      const clearedWave = state.wave;
      state.wave += 1;
      state.centipedesLeft = CENTIPEDES_PER_WAVE;
      if (onWaveCleared) onWaveCleared(clearedWave);
    }
    state.chains = spawnCentipede(state.wave, state.centipedesLeft);
    state.stepTimer = 0;

    // Keep the crystal field balanced, trimming the oldest first
    for (const key of state.crystals.keys()) {
      if (state.crystals.size <= MAX_CRYSTALS) break;
      state.crystals.delete(key);
    }
    growCrystals(state.crystals, MIN_CRYSTALS);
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

    if (state.mode !== "playing") return;

    // Ship movement
    const { ship } = state;
    const moveX =
      (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
      (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    const moveY =
      (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0) -
      (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0);
    if (moveX !== 0 || moveY !== 0) {
      const distance = (SHIP_SPEED * dt) / Math.hypot(moveX, moveY);
      moveShipTo(ship.x + moveX * distance, ship.y + moveY * distance);
    }
    ship.invulnTimer = Math.max(0, ship.invulnTimer - dt);

    // Firing
    state.fireTimer = Math.max(0, state.fireTimer - dt);
    if ((keys.has("Space") || pointerFiring) && state.fireTimer === 0) {
      state.bullets.push({ x: ship.x, y: ship.y - SHIP_RADIUS });
      state.fireTimer = FIRE_COOLDOWN;
    }

    // Centipede
    state.stepTimer += dt;
    while (state.stepTimer >= stepTime()) {
      state.stepTimer -= stepTime();
      state.chains.forEach(stepChain);
    }

    updateDrone(dt);
    updateBullets(dt);

    if (shipHit()) {
      loseShip();
      return;
    }
    if (state.chains.length === 0) centipedeDestroyed();
  }

  function drawCircle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCrystal(crystal) {
    // Crystals shrink as they take damage
    const size = 4 + crystal.hits * 1.6;
    const x = cellCenter(crystal.col);
    const y = cellCenter(crystal.row);
    ctx.fillStyle = COLORS.crystal;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.75, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size * 0.75, y);
    ctx.closePath();
    ctx.fill();
  }

  function drawChain(chain) {
    // Tail first, so the head is drawn on top
    for (let i = chain.segments.length - 1; i >= 0; i -= 1) {
      const { x, y } = segmentPosition(chain.segments[i]);
      drawCircle(x, y, SEGMENT_RADIUS, i === 0 ? COLORS.head : COLORS.segment);
      if (i === 0) {
        drawCircle(x + chain.dir * 3, y - 3, 2, "#08110c");
        drawCircle(x + chain.dir * 3, y + 3, 2, "#08110c");
      }
    }
  }

  function drawShip() {
    const { ship } = state;
    const visible = ship.invulnTimer === 0 || Math.floor(ship.invulnTimer * 10) % 2 === 0;
    if (state.mode !== "playing" || !visible) return;
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y - SHIP_RADIUS - 2);
    ctx.lineTo(ship.x + SHIP_RADIUS, ship.y + SHIP_RADIUS);
    ctx.lineTo(ship.x, ship.y + SHIP_RADIUS * 0.45);
    ctx.lineTo(ship.x - SHIP_RADIUS, ship.y + SHIP_RADIUS);
    ctx.closePath();
    ctx.fill();
  }

  function drawDrone() {
    const { drone } = state;
    if (!drone) return;
    ctx.fillStyle = COLORS.drone;
    ctx.fillRect(drone.x - DRONE_RADIUS, drone.y - 3, DRONE_RADIUS * 2, 6);
    drawCircle(drone.x, drone.y, 7, COLORS.drone);
    drawCircle(drone.x, drone.y, 3, "#08110c");
  }

  function render() {
    ctx.fillStyle = "#08110c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle CRT scanlines
    ctx.fillStyle = "rgba(104, 255, 168, 0.035)";
    for (let y = 0; y < HEIGHT; y += 4) {
      ctx.fillRect(0, y, WIDTH, 1);
    }

    // Line marking the top of the ship's area
    ctx.fillStyle = "rgba(104, 255, 168, 0.18)";
    ctx.fillRect(0, PLAYER_TOP_ROW * CELL, WIDTH, 1);

    state.crystals.forEach(drawCrystal);
    state.chains.forEach(drawChain);
    drawDrone();

    ctx.fillStyle = COLORS.bullet;
    for (const bullet of state.bullets) {
      ctx.fillRect(bullet.x - 1.5, bullet.y - 5, 3, 10);
    }

    drawShip();

    // Debris sparks
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life * 2, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    }
    ctx.globalAlpha = 1;

    if (state.mode === "gameover") {
      ctx.fillStyle = "rgba(8, 17, 12, 0.72)";
      ctx.fillRect(0, HEIGHT / 2 - 34, WIDTH, 68);
      ctx.fillStyle = "#ffb84d";
      ctx.font = "bold 22px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SECTOR OVERRUN — PRESS R OR RELAUNCH", WIDTH / 2, HEIGHT / 2 + 8);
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
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerUp);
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
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerdown", handlePointerDown);
    },
  };
}