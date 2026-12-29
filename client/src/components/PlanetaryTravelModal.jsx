import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "../styles/PlanetaryTravelModal.module.css";

// --- Jump Timing (milliseconds) ---
// The whole jump lasts JUMP_DURATION. It only runs longer if the server is slow to respond.
const JUMP_DURATION = 3000;
const STRETCH_START = 400; // Stars begin stretching into lines
const STRETCH_END = 1200; // Full lightspeed
const FLASH_DURATION = 180; // Fade to white on arrival
const REVEAL_DURATION = 320; // White fades away to show the new planet
const ARRIVAL_START = JUMP_DURATION - FLASH_DURATION - REVEAL_DURATION;

// --- Starfield ---
const STAR_COUNT = 700;
const STAR_COLORS = ["#ffffff", "#ffffff", "#dcebff", "#a9ccff"];
const CRUISE_SPEED = 0.05;
const LIGHT_SPEED = 1.5;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// x and y are the star's direction from the center. z is its distance: 1 is far away, 0 is the viewer.
function createStar(z = 1) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.04 + Math.random() * 0.6;
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
    z,
    color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
  };
}

// 0 = normal star field, 1 = full lightspeed
function getWarp(elapsed) {
  const progress = clamp((elapsed - STRETCH_START) / (STRETCH_END - STRETCH_START), 0, 1);
  return progress ** 3;
}

function drawFrame(ctx, width, height, stars, warp, dt) {
  const centerX = width / 2;
  const centerY = height / 2;
  const scale = Math.max(width, height) * 0.5;
  const speed = CRUISE_SPEED + warp * LIGHT_SPEED;

  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, width, height);

  // Blue-white glow that grows from the center
  if (warp > 0) {
    const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, scale * 0.9);
    glow.addColorStop(0, `rgba(205, 228, 255, ${0.75 * warp})`);
    glow.addColorStop(0.15, `rgba(90, 145, 255, ${0.35 * warp})`);
    glow.addColorStop(1, "rgba(20, 40, 120, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.lineCap = "round";
  for (const star of stars) {
    star.z -= speed * dt;
    if (star.z <= 0.02) Object.assign(star, createStar(0.7 + Math.random() * 0.3));

    // The line runs from where the star is now back toward the center
    const tailZ = star.z + 0.003 + warp * 0.35;
    const headX = centerX + (star.x / star.z) * scale;
    const headY = centerY + (star.y / star.z) * scale;
    const tailX = centerX + (star.x / tailZ) * scale;
    const tailY = centerY + (star.y / tailZ) * scale;

    ctx.strokeStyle = star.color;
    ctx.globalAlpha = clamp(1.15 - star.z, 0.15, 1);
    ctx.lineWidth = 0.8 + (1 - star.z) * 2.2;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Full-screen lightspeed jump.
// ready: true once the server has confirmed the jump
// onArrive: runs while the screen is white, so the new planet can be opened behind it
// onComplete: runs when the jump has finished and this modal can close
export default function PlanetaryTravelModal({ ready, onArrive, onComplete }) {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const flashRef = useRef(null);
  const latest = useRef({ ready, onArrive, onComplete });

  // Keep the latest props available to the running animation
  useEffect(() => {
    latest.current = { ready, onArrive, onComplete };
  }, [ready, onArrive, onComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    // People who ask their device for less motion get slow stars instead of a jump
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stars = Array.from({ length: STAR_COUNT }, () => createStar(0.05 + Math.random() * 0.95));

    let rafId = null;
    let startTime = null;
    let lastTime = null;
    let arrivalTime = null;
    let hasArrived = false;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function loop(now) {
      startTime ??= now;
      const dt = Math.min((now - (lastTime ?? now)) / 1000, 0.05);
      lastTime = now;
      const elapsed = now - startTime;

      drawFrame(ctx, window.innerWidth, window.innerHeight, stars, reduceMotion ? 0 : getWarp(elapsed), dt);

      // Stay at lightspeed until the time is up and the server has answered
      if (arrivalTime === null && elapsed >= ARRIVAL_START && latest.current.ready) {
        arrivalTime = now;
      }

      if (arrivalTime !== null) {
        const sinceArrival = now - arrivalTime;
        flashRef.current.style.opacity = clamp(sinceArrival / FLASH_DURATION, 0, 1);

        if (sinceArrival >= FLASH_DURATION) {
          if (!hasArrived) {
            hasArrived = true;
            latest.current.onArrive();
          }
          const reveal = (sinceArrival - FLASH_DURATION) / REVEAL_DURATION;
          overlayRef.current.style.opacity = clamp(1 - reveal, 0, 1);
          if (reveal >= 1) {
            latest.current.onComplete();
            return;
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Rendered straight into <body> so it covers the whole screen, header included
  return createPortal(
    <div ref={overlayRef} className={styles.overlay} role="alert" aria-label="Hyperdrive engaged">
      <canvas ref={canvasRef} className={styles.canvas} />
      <p className={styles.status}>Hyperdrive Engaged</p>
      <div ref={flashRef} className={styles.flash} />
    </div>,
    document.body
  );
}