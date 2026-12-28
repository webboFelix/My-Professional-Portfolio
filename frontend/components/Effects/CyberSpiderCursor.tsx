"use client";

import { useEffect, useRef } from "react";

interface CyberSpiderCursorProps {
  size?: number;
  glowIntensity?: number;
  movementSpeed?: number;
}

interface Point {
  x: number;
  y: number;
}

interface TrailParticle extends Point {
  life: number;
}

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "option",
  "label",
  "summary",
  "[role='button']",
  "[role='link']",
  "[role='menuitem']",
  "[role='menuitemcheckbox']",
  "[role='menuitemradio']",
  "[role='option']",
  "[role='slider']",
  "[role='spinbutton']",
  "[role='combobox']",
  "[role='searchbox']",
  "[role='textbox']",
  "[role='tab']",
  "[role='switch']",
  "[role='checkbox']",
  "[role='radio']",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function CyberSpiderCursor({
  size = 92,
  glowIntensity = 1,
  movementSpeed = 0.16,
}: CyberSpiderCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderingContext = canvas.getContext("2d");
    if (!renderingContext) return;
    const context: CanvasRenderingContext2D = renderingContext;

    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const particles: TrailParticle[] = [];
    const target: Point = { x: 0, y: 0 };
    const current: Point = { x: 0, y: 0 };
    const spider = new Image();
    const normalizedSize = clamp(size, 48, 180);
    const glow = clamp(glowIntensity, 0, 2);
    const followSpeed = clamp(movementSpeed, 0.03, 0.4);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = 1;
    let frameId = 0;
    let previousFrameTime = 0;
    let previousX = 0;
    let previousY = 0;
    let angle = 0;
    let active = false;
    let disposed = false;

    const isSupported = () =>
      finePointer.matches &&
      !reducedMotion.matches &&
      window.innerWidth >= 768;

    const clearCanvas = () => {
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);
    };

    const scheduleFrame = () => {
      if (!frameId && !disposed) {
        frameId = window.requestAnimationFrame(render);
      }
    };

    const deactivate = (clearTrail = false) => {
      active = false;
      document.body.classList.remove("cyber-spider-cursor-active");

      if (clearTrail) {
        particles.length = 0;
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
        clearCanvas();
      } else if (particles.length) {
        scheduleFrame();
      }
    };

    const drawLeg = (
      side: number,
      row: number,
      phase: number,
      scale: number,
    ) => {
      const stride = Math.sin(phase) * normalizedSize * 0.035;
      const lift = Math.max(0, Math.cos(phase)) * normalizedSize * 0.045;
      const baseY = (row - 1.5) * normalizedSize * 0.062;
      const kneeX =
        side * (0.13 + row * 0.012) * normalizedSize +
        stride * side * 0.45;
      const kneeY =
        baseY - (1.5 - row) * normalizedSize * 0.045 - lift * 0.3;
      const footX =
        side * (0.29 + row * 0.013) * normalizedSize - stride * side;
      const footY =
        baseY + (row - 1.5) * normalizedSize * 0.1 + lift;

      context.beginPath();
      context.moveTo(side * normalizedSize * 0.055, baseY * 0.55);
      context.lineTo(kneeX, kneeY);
      context.lineTo(footX, footY);
      context.lineCap = "round";
      context.lineJoin = "round";
      context.shadowColor = "rgba(0, 225, 255, 0.9)";
      context.shadowBlur = 7 * glow;
      context.strokeStyle = `rgba(0, 210, 255, ${0.17 * glow})`;
      context.lineWidth = 6 * scale;
      context.stroke();

      context.shadowBlur = 0;
      context.strokeStyle = "#173b49";
      context.lineWidth = 3.2 * scale;
      context.stroke();
      context.strokeStyle = "#58eaff";
      context.lineWidth = 1.15 * scale;
      context.stroke();

      context.beginPath();
      context.arc(kneeX, kneeY, 2.5 * scale, 0, Math.PI * 2);
      context.fillStyle = "#8df5ff";
      context.shadowColor = "#00dfff";
      context.shadowBlur = 5 * glow;
      context.fill();
      context.shadowBlur = 0;
    };

    const drawSpider = (time: number, velocityX: number, velocityY: number) => {
      const velocity = Math.hypot(velocityX, velocityY);
      if (velocity > 0.35) {
        const desiredAngle = Math.atan2(velocityY, velocityX) - Math.PI / 2;
        const deltaAngle = Math.atan2(
          Math.sin(desiredAngle - angle),
          Math.cos(desiredAngle - angle),
        );
        angle += deltaAngle * 0.18;
      }

      context.save();
      context.translate(current.x, current.y);
      context.rotate(angle);

      const aura = context.createRadialGradient(
        0,
        0,
        1,
        0,
        0,
        normalizedSize * 0.5,
      );
      aura.addColorStop(0, `rgba(0, 210, 255, ${0.12 * glow})`);
      aura.addColorStop(1, "rgba(0, 210, 255, 0)");
      context.fillStyle = aura;
      context.fillRect(
        -normalizedSize * 0.5,
        -normalizedSize * 0.5,
        normalizedSize,
        normalizedSize,
      );

      const legScale = normalizedSize / 92;
      for (let index = 0; index < 8; index += 1) {
        const side = index % 2 === 0 ? -1 : 1;
        const row = Math.floor(index / 2);
        drawLeg(side, row, time * 0.009 + index * 1.43, legScale);
      }

      if (spider.complete && spider.naturalWidth > 0) {
        context.shadowColor = "rgba(0, 225, 255, 0.8)";
        context.shadowBlur = 8 * glow;
        context.drawImage(
          spider,
          -normalizedSize * 0.285,
          -normalizedSize * 0.415,
          normalizedSize * 0.57,
          normalizedSize * 0.83,
        );
      }

      context.restore();
    };

    function render(time: number) {
      frameId = 0;
      if (disposed) return;

      const elapsed =
        previousFrameTime === 0
          ? 1
          : clamp((time - previousFrameTime) / (1000 / 60), 0.5, 2);
      previousFrameTime = time;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      if (active) {
        const follow = 1 - Math.pow(1 - followSpeed, elapsed);
        current.x += (target.x - current.x) * follow;
        current.y += (target.y - current.y) * follow;

        const velocityX = current.x - previousX;
        const velocityY = current.y - previousY;
        const distance = Math.hypot(velocityX, velocityY);
        if (distance > 0.6) {
          particles.push({ x: previousX, y: previousY, life: 1 });
          if (particles.length > 18) particles.shift();
        }
        drawSpider(time, velocityX, velocityY);
        previousX = current.x;
        previousY = current.y;
      }

      for (const particle of particles) {
        particle.life -= elapsed * 0.045;
      }
      for (let index = particles.length - 1; index >= 0; index -= 1) {
        if (particles[index].life <= 0) particles.splice(index, 1);
      }

      context.save();
      context.shadowColor = "rgba(0, 220, 255, 0.8)";
      context.shadowBlur = 7 * glow;
      for (let index = 0; index < particles.length; index += 1) {
        const particle = particles[index];
        const alpha = particle.life * 0.28 * glow;
        context.beginPath();
        context.arc(
          particle.x,
          particle.y,
          1.2 + particle.life * 1.8,
          0,
          Math.PI * 2,
        );
        context.fillStyle = `rgba(76, 231, 255, ${alpha})`;
        context.fill();

        if (index < particles.length - 1) {
          const next = particles[index + 1];
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(next.x, next.y);
          context.strokeStyle = `rgba(0, 205, 255, ${alpha * 0.24})`;
          context.lineWidth = 1;
          context.stroke();
        }
      }
      context.restore();

      if (active || particles.length) {
        scheduleFrame();
      } else {
        clearCanvas();
        previousFrameTime = 0;
      }
    }

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      if (!isSupported()) deactivate(true);
      else if (active) scheduleFrame();
    };

    const isInteractiveTarget = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest(INTERACTIVE_SELECTOR));

    const onPointerMove = (event: PointerEvent) => {
      if (
        event.pointerType === "touch" ||
        !isSupported() ||
        isInteractiveTarget(event.target) ||
        isInteractiveTarget(document.activeElement)
      ) {
        deactivate();
        return;
      }

      target.x = event.clientX;
      target.y = event.clientY;
      if (!active) {
        current.x = target.x;
        current.y = target.y;
        previousX = current.x;
        previousY = current.y;
        active = true;
        document.body.classList.add("cyber-spider-cursor-active");
      }
      scheduleFrame();
    };

    const onPointerOver = (event: PointerEvent) => {
      if (isInteractiveTarget(event.target)) deactivate();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) deactivate();
    };

    const onEnvironmentChange = () => {
      if (!isSupported()) deactivate(true);
    };

    const onWindowBlur = () => deactivate(true);

    const onFocusIn = (event: FocusEvent) => {
      if (isInteractiveTarget(event.target)) deactivate();
    };

    const onVisibilityChange = () => {
      if (document.hidden) deactivate(true);
    };

    spider.decoding = "async";
    spider.src = "/images/cyber-spider-body.png";
    spider.onload = () => {
      if (active) scheduleFrame();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("resize", resizeCanvas, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("visibilitychange", onVisibilityChange);
    finePointer.addEventListener("change", onEnvironmentChange);
    reducedMotion.addEventListener("change", onEnvironmentChange);
    resizeCanvas();

    return () => {
      disposed = true;
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      finePointer.removeEventListener("change", onEnvironmentChange);
      reducedMotion.removeEventListener("change", onEnvironmentChange);
      document.body.classList.remove("cyber-spider-cursor-active");
    };
  }, [glowIntensity, movementSpeed, size]);

  return (
    <canvas
      ref={canvasRef}
      className="cyber-spider-canvas"
      aria-hidden="true"
    />
  );
}
