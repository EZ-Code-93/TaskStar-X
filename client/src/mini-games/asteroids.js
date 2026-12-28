const WIDTH = 760;
const HEIGHT = 480;
const SHIP_RADIUS = 13;
const TURN_SPEED = 3.8; // rad/s
const THRUST = 260;
const DRAG = 0.992;
const BULLET_SPEED = 520;
const BULLET_LIFE = 1.05;
const FIRE_COOLDOWN = 0.2;
const INVULN_DURATION = 2.2;

const ASTEROID_TIERS = {
  3: { radius: 42, speed: 62, points: 20 },
  2: { radius: 24, speed: 98, points: 50 },
  1: { radius: 13, speed: 142, points: 100 },
};

function wrap(value, max) {
  if (value < 0) return value + max;
  if (value >= max) return value - max;
  return value;
}

function buildPolygon(radius, sides = 10) {
  const vertices = [];
  for (let i = 0; i < sides; i += 1) {
    const angle = (i / sides) * Math.PI * 2;
    const jitter = 0.72 + Math.random() * 0.44;
    vertices.push({
      x: Math.cos(angle) * radius * jitter,
      y: Math.sin(angle) * radius * jitter,
    });
  }
  return vertices;
}

function spawnAsteroid(tier = 3, x = null, y = null, safeCenter = null) {
  const spec = ASTEROID_TIERS[tier];
  let spawnX = x;
  let spawnY = y;

  if (spawnX === null || spawnY === null) {
    do {
      spawnX = Math.random() * WIDTH;
      spawnY = Math.random() * HEIGHT;
    } while (
      safeCenter &&
      Math.hypot(spawnX - safeCenter.x, spawnY - safeCenter.y) < 150
    );
  }

  const angle = Math.random() * Math.PI * 2;
  const speed = spec.speed * (0.85 + Math.random() * 0.35);

  return {
    tier,
    x: spawnX,
    y: spawnY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: spec.radius,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 1.6,
    vertices: buildPolygon(spec.radius, tier === 3 ? 11 : 9),
  };
}

function createShip() {
  return {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    invulnTimer: INVULN_DURATION,
  };
}

export function mountAsteroidsGame(canvas, { onHudUpdate, onWaveCleared, onRestart } = {}) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  const keys = new Set();
  let rafId = null;
  let lastTime = performance.now();
  let fireTimer = 0;

  let state = createInitialState();

  function createInitialState() {
    const ship = createShip();
    return {
      mode: "playing", // "playing" | "gameover"
      score: 0,
      lives: 3,
      wave: 1,
      ship,
      bullets: [],
      particles: [],
      asteroids: spawnWave(1, ship),
    };
  }

  function spawnWave(waveNumber, ship) {
    const count = Math.min(3 + waveNumber, 9);
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push(spawnAsteroid(3, null, null, ship));
    }
    return list;
  }

  function emitHud() {
    if (!onHudUpdate) return;
    onHudUpdate({
      score: state.score,
      lives: state.lives,
      wave: state.wave,
      mode: state.mode,
    });
  }

  function spawnBurst(x, y, count = 10) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.35,
      });
    }
  }

  function fireBullet() {
    const noseX = state.ship.x + Math.cos(state.ship.angle) * (SHIP_RADIUS + 4);
    const noseY = state.ship.y + Math.sin(state.ship.angle) * (SHIP_RADIUS + 4);
    state.bullets.push({
      x: noseX,
      y: noseY,
      vx: Math.cos(state.ship.angle) * BULLET_SPEED + state.ship.vx * 0.25,
      vy: Math.sin(state.ship.angle) * BULLET_SPEED + state.ship.vy * 0.25,
      life: BULLET_LIFE,
    });
    fireTimer = FIRE_COOLDOWN;
  }

  function restart() {
    state = createInitialState();
    fireTimer = 0;
    if (onRestart) onRestart();
    emitHud();
  }

  function handleKeyDown(e) {
    // Leave browser shortcuts such as Ctrl/Cmd + R alone
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const code = e.code;
    if (
      [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Space",
        "KeyW",
        "KeyA",
        "KeyD",
        "KeyR",
      ].includes(code)
    ) {
      e.preventDefault();
    }
    if (code === "KeyR" && !e.repeat) {
      restart();
      return;
    }
    keys.add(code);
  }

  function handleKeyUp(e) {
    keys.delete(e.code);
  }

  function update(dt) {
    if (state.mode !== "playing") return;

    const { ship } = state;
    const turningLeft = keys.has("ArrowLeft") || keys.has("KeyA");
    const turningRight = keys.has("ArrowRight") || keys.has("KeyD");
    const thrusting = keys.has("ArrowUp") || keys.has("KeyW");
    const firing = keys.has("Space");

    if (turningLeft) ship.angle -= TURN_SPEED * dt;
    if (turningRight) ship.angle += TURN_SPEED * dt;

    if (thrusting) {
      ship.vx += Math.cos(ship.angle) * THRUST * dt;
      ship.vy += Math.sin(ship.angle) * THRUST * dt;
    }

    const damping = Math.pow(DRAG, dt * 60);
    ship.vx *= damping;
    ship.vy *= damping;
    ship.x = wrap(ship.x + ship.vx * dt, WIDTH);
    ship.y = wrap(ship.y + ship.vy * dt, HEIGHT);

    if (ship.invulnTimer > 0) {
      ship.invulnTimer = Math.max(0, ship.invulnTimer - dt);
    }

    fireTimer = Math.max(0, fireTimer - dt);
    if (firing && fireTimer === 0) {
      fireBullet();
    }

    state.bullets = state.bullets.filter((b) => {
      b.x = wrap(b.x + b.vx * dt, WIDTH);
      b.y = wrap(b.y + b.vy * dt, HEIGHT);
      b.life -= dt;
      return b.life > 0;
    });

    for (const ast of state.asteroids) {
      ast.x = wrap(ast.x + ast.vx * dt, WIDTH);
      ast.y = wrap(ast.y + ast.vy * dt, HEIGHT);
      ast.rotation += ast.spin * dt;
    }

    state.particles = state.particles.filter((p) => {
      p.x = wrap(p.x + p.vx * dt, WIDTH);
      p.y = wrap(p.y + p.vy * dt, HEIGHT);
      p.life -= dt;
      return p.life > 0;
    });

    // Bullet vs. asteroid collisions
    const nextAsteroids = [];
    const hitBullets = new Set();

    for (const ast of state.asteroids) {
      let destroyed = false;
      for (let i = 0; i < state.bullets.length; i += 1) {
        if (hitBullets.has(i)) continue;
        const b = state.bullets[i];
        if (Math.hypot(b.x - ast.x, b.y - ast.y) <= ast.radius) {
          hitBullets.add(i);
          destroyed = true;
          state.score += ASTEROID_TIERS[ast.tier].points;
          spawnBurst(ast.x, ast.y, 12);
          if (ast.tier > 1) {
            nextAsteroids.push(spawnAsteroid(ast.tier - 1, ast.x, ast.y));
            nextAsteroids.push(spawnAsteroid(ast.tier - 1, ast.x, ast.y));
          }
          emitHud();
          break;
        }
      }
      if (!destroyed) nextAsteroids.push(ast);
    }

    state.bullets = state.bullets.filter((_, idx) => !hitBullets.has(idx));
    state.asteroids = nextAsteroids;

    // Ship vs. asteroid collision
    if (ship.invulnTimer === 0) {
      const crashed = state.asteroids.some(
        (ast) => Math.hypot(ship.x - ast.x, ship.y - ast.y) < ast.radius + SHIP_RADIUS - 3
      );
      if (crashed) {
        spawnBurst(ship.x, ship.y, 18);
        state.lives -= 1;
        if (state.lives <= 0) {
          state.mode = "gameover";
        } else {
          state.ship = createShip();
        }
        emitHud();
      }
    }

    // Advance wave when sector clears
    if (state.asteroids.length === 0) {
      const clearedWave = state.wave;
      state.wave += 1;
      state.asteroids = spawnWave(state.wave, state.ship);
      if (onWaveCleared) onWaveCleared(clearedWave);
      emitHud();
    }
  }

  function render() {
    ctx.fillStyle = "#08110c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle CRT scanlines
    ctx.fillStyle = "rgba(104, 255, 168, 0.035)";
    for (let y = 0; y < HEIGHT; y += 4) {
      ctx.fillRect(0, y, WIDTH, 1);
    }

    ctx.strokeStyle = "#6bffa9";
    ctx.fillStyle = "#6bffa9";
    ctx.lineWidth = 1.75;

    // Asteroids
    for (const ast of state.asteroids) {
      ctx.save();
      ctx.translate(ast.x, ast.y);
      ctx.rotate(ast.rotation);
      ctx.beginPath();
      ast.vertices.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Ship (blinks during spawn invulnerability)
    const { ship } = state;
    const blinkVisible =
      ship.invulnTimer === 0 || Math.floor(ship.invulnTimer * 10) % 2 === 0;
    if (state.mode === "playing" && blinkVisible) {
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.angle);
      ctx.beginPath();
      ctx.moveTo(SHIP_RADIUS + 4, 0);
      ctx.lineTo(-SHIP_RADIUS, -SHIP_RADIUS * 0.72);
      ctx.lineTo(-SHIP_RADIUS * 0.6, 0);
      ctx.lineTo(-SHIP_RADIUS, SHIP_RADIUS * 0.72);
      ctx.closePath();
      ctx.stroke();

      if (keys.has("ArrowUp") || keys.has("KeyW")) {
        ctx.strokeStyle = "#ffb84d";
        ctx.beginPath();
        ctx.moveTo(-SHIP_RADIUS * 0.7, -4);
        ctx.lineTo(-SHIP_RADIUS - 8 - Math.random() * 5, 0);
        ctx.lineTo(-SHIP_RADIUS * 0.7, 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Bullets
    for (const b of state.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Debris sparks
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 1.4);
      ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;

    if (state.mode === "gameover") {
      ctx.fillStyle = "#ffb84d";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SIGNAL LOST — PRESS R OR RELAUNCH", WIDTH / 2, HEIGHT / 2);
    }
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp);
  emitHud();
  rafId = requestAnimationFrame(loop);

  return {
    restart,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    },
  };
}