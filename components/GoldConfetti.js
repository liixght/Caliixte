"use client";

// Self-contained canvas particle physics modeled on the small, bounded subset
// used by canvas-confetti. Gold only, no workers, globals, or third-party code.
// Source inspiration: canvas-confetti by Kiril Vatev, ISC License.

import { useEffect, useRef } from "react";

const GOLD_COLORS = ["#FFF1A6", "#D4AF37", "#B88A20", "#F6D365", "#8A7040"];

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function createParticle(originX, originY, particleIndex) {
  const angleDegrees = randomBetween(48, 132);
  const spreadRadians = 82 * (Math.PI / 180);
  const radAngle = angleDegrees * (Math.PI / 180);
  const color = GOLD_COLORS[particleIndex % GOLD_COLORS.length];

  return {
    x: originX,
    y: originY,
    wobble: Math.random() * 10,
    wobbleSpeed: Math.min(0.11, Math.random() * 0.1 + 0.05),
    velocity: randomBetween(14, 44),
    angle2D: -radAngle + (0.5 * spreadRadians - Math.random() * spreadRadians),
    tiltAngle: randomBetween(0.25, 0.75) * Math.PI,
    color,
    shape: particleIndex % 3 === 0 ? "circle" : "square",
    tick: 0,
    totalTicks: Math.floor(randomBetween(150, 210)),
    decay: randomBetween(0.89, 0.93),
    drift: randomBetween(-0.45, 0.45),
    random: Math.random() + 2,
    tiltSin: 0,
    tiltCos: 0,
    wobbleX: 0,
    wobbleY: 0,
    gravity: 3 * randomBetween(0.82, 1.08),
    ovalScalar: 0.6,
    scalar: randomBetween(0.75, 1.12),
  };
}

function updateParticle(context, particle) {
  particle.x += Math.cos(particle.angle2D) * particle.velocity + particle.drift;
  particle.y += Math.sin(particle.angle2D) * particle.velocity + particle.gravity;
  particle.velocity *= particle.decay;

  particle.wobble += particle.wobbleSpeed;
  particle.wobbleX = particle.x + 10 * particle.scalar * Math.cos(particle.wobble);
  particle.wobbleY = particle.y + 10 * particle.scalar * Math.sin(particle.wobble);
  particle.tiltAngle += 0.1;
  particle.tiltSin = Math.sin(particle.tiltAngle);
  particle.tiltCos = Math.cos(particle.tiltAngle);
  particle.random = Math.random() + 2;

  const progress = particle.tick / particle.totalTicks;
  const x1 = particle.x + particle.random * particle.tiltCos;
  const y1 = particle.y + particle.random * particle.tiltSin;
  const x2 = particle.wobbleX + particle.random * particle.tiltCos;
  const y2 = particle.wobbleY + particle.random * particle.tiltSin;

  context.fillStyle = particle.color;
  context.globalAlpha = Math.max(0, 1 - progress);
  context.beginPath();

  if (particle.shape === "circle") {
    const radiusX = Math.abs(x2 - x1) * particle.ovalScalar;
    const radiusY = Math.abs(y2 - y1) * particle.ovalScalar;
    context.ellipse(
      particle.x,
      particle.y,
      radiusX,
      radiusY,
      Math.PI / 10 * particle.wobble,
      0,
      Math.PI * 2,
    );
  } else {
    context.moveTo(Math.floor(particle.x), Math.floor(particle.y));
    context.lineTo(Math.floor(particle.wobbleX), Math.floor(y1));
    context.lineTo(Math.floor(x2), Math.floor(y2));
    context.lineTo(Math.floor(x1), Math.floor(particle.wobbleY));
  }

  context.closePath();
  context.fill();
  context.globalAlpha = 1;

  particle.tick += 1;
  return particle.tick < particle.totalTicks;
}

export default function GoldConfetti() {
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;

    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("data-gold-confetti", "true");
    canvas.className = "pointer-events-none fixed inset-0 z-[62] h-full w-full";
    document.body.appendChild(canvas);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resize();

    const context = canvas.getContext("2d");
    if (!context) {
      canvas.remove();
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const originX = rect.width * 0.5;
    const originY = rect.height * 0.37;
    let particles = Array.from({ length: 86 }, (_, index) =>
      createParticle(originX, originY, index),
    );

    let frameId = null;
    const animate = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      particles = particles.filter((particle) =>
        updateParticle(context, particle),
      );

      if (particles.length > 0) {
        frameId = requestAnimationFrame(animate);
      } else {
        canvas.remove();
      }
    };

    frameId = requestAnimationFrame(animate);
    window.addEventListener("resize", resize);

    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      canvas.remove();
    };
  }, []);

  return null;
}
