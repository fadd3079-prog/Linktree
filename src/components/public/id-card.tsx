"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  animate,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

const TILT_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

/** Rest distance (px) from top viewport strap anchor to swivel ring center. */
const STRAP_REST = 66;
/** Rubber-band drag limits (px). */
const MAX_X_DESKTOP = 145;
const MAX_Y_DOWN = 145;
const MAX_Y_UP = 28;

/** Rounded corner ratio measured from public/idCard.webp (62px / 1280px, 62px / 816px). */
const CARD_RADIUS_STYLE = { borderRadius: "4.84% / 7.6%" } as const;

function rubberBand(value: number, limit: number): number {
  return limit * Math.tanh(value / limit);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Interactive landscape ID card header hanging from a viewport-anchored lanyard.
 * Uses pure MotionValue pointer/spring kinematics (0 extra bundle weight):
 * - Draggable with mouse and touch; swings back with damped pendulum physics.
 * - Strap pivots and stretches dynamically to stay locked to the swivel ring.
 * - 3D hover tilt, glossy sweep, and holographic sheen blend smoothly with drag.
 * - Serves only lightweight WebP/AVIF via next/image (never the 1 MB source SVG).
 */
export function IdCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Drag displacement from resting position (in px) and pendulum swing (deg)
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const swing = useMotionValue(0);

  // Pointer-relative glossy/tilt coordinates (0..1)
  const rawHoverX = useMotionValue(0.5);
  const rawHoverY = useMotionValue(0.5);
  const hoverX = useSpring(rawHoverX, TILT_SPRING);
  const hoverY = useSpring(rawHoverY, TILT_SPRING);
  const sheenIntensity = useMotionValue(0);

  const animsRef = useRef<Array<{ stop: () => void }>>([]);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    lastClientX: number;
    lastClientY: number;
    lastTime: number;
    vx: number;
    vy: number;
    maxX: number;
  } | null>(null);

  function stopAnimations() {
    for (const ctrl of animsRef.current) ctrl.stop();
    animsRef.current = [];
  }

  // Gentle arrival swing (never fades opacity to 0 so LCP paints instantly)
  useEffect(() => {
    if (reduce) return;
    swing.set(-2.6);
    y.set(-6);
    const sAnim = animate(swing, 0, {
      type: "spring",
      stiffness: 115,
      damping: 8,
      mass: 1.05,
    });
    const yAnim = animate(y, 0, {
      type: "spring",
      stiffness: 190,
      damping: 14,
      mass: 0.9,
    });
    animsRef.current = [sAnim, yAnim];
    return () => stopAnimations();
  }, [reduce, swing, y]);

  // Exact strap trigonometry from fixed top anchor (0, 0) to swivel ring (x, STRAP_REST + y)
  const strapRotate = useTransform([x, y], ([lx, ly]) => {
    const dx = lx as number;
    const dy = Math.max(22, STRAP_REST + (ly as number));
    return -(Math.atan2(dx, dy) * 180) / Math.PI;
  });

  const strapHeight = useTransform([x, y], ([lx, ly]) => {
    const dx = lx as number;
    const dy = Math.max(22, STRAP_REST + (ly as number));
    // Extra 24px top bleed prevents a triangular corner gap at the viewport edge when rotated
    return Math.hypot(dx, dy) + 24;
  });

  const strapScaleX = useTransform([x, y], ([lx, ly]) => {
    const dx = lx as number;
    const dy = Math.max(22, STRAP_REST + (ly as number));
    const ratio = Math.hypot(dx, dy) / STRAP_REST;
    // Slight woven-fabric thinning when pulled taut, slight thickening if compressed
    return clamp(1 / Math.sqrt(Math.max(ratio, 0.72)), 0.91, 1.04);
  });

  // Card total rotation combines pendulum swing with strap angle for realistic weight
  const cardRotateZ = useTransform([strapRotate, swing], ([sr, sw]) => {
    return (sr as number) * 0.48 + (sw as number);
  });

  // Swivel clip counter-rotates slightly so metal jaw stays visually aligned to strap
  const clipRotate = useTransform([strapRotate, cardRotateZ], ([sr, cr]) => {
    return ((sr as number) - (cr as number)) * 0.42;
  });

  // 3D tilt merges pointer hover and physical drag/swing angles
  const rotateX = useTransform([hoverY, y], ([hy, ly]) => {
    const fromHover = (0.5 - (hy as number)) * 15;
    const fromDrag = clamp(-((ly as number) / 145) * 8, -8, 4);
    return fromHover + fromDrag;
  });
  const rotateY = useTransform([hoverX, x, swing], ([hx, lx, sw]) => {
    const fromHover = ((hx as number) - 0.5) * 19;
    const fromDrag = clamp(((lx as number) / 145) * 9 + (sw as number) * 0.5, -12, 12);
    return fromHover + fromDrag;
  });

  // Dynamic shadow shifts with both tilt and physical displacement
  const shadowX = useTransform([hoverX, x], ([hx, lx]) => {
    return (0.5 - (hx as number)) * 24 - (lx as number) * 0.14;
  });
  const shadowY = useTransform([hoverY, y], ([hy, ly]) => {
    return 18 + (hy as number) * 10 + Math.max(0, (ly as number) * 0.16);
  });
  const shadowBlur = useTransform(y, (ly) => clamp(44 + ly * 0.18, 34, 68));
  const cardShadow = useMotionTemplate`${shadowX}px ${shadowY}px ${shadowBlur}px -12px var(--lt-id-shadow), 0 8px 20px -8px var(--lt-id-shadow-tight)`;

  // Combined glossy sheen coordinate reacts to both cursor hover and physical motion
  const glossX = useTransform([hoverX, x, swing], ([hx, lx, sw]) => {
    return -65 + (hx as number) * 180 + (lx as number) * 0.42 + (sw as number) * 2.4;
  });
  const holoX = useTransform([hoverX, x, swing], ([hx, lx, sw]) => {
    return clamp((hx as number) * 100 + (lx as number) * 0.28 + (sw as number) * 1.4, -10, 110);
  });
  const holoY = useTransform([hoverY, y], ([hy, ly]) => {
    return clamp((hy as number) * 100 + (ly as number) * 0.25, -10, 110);
  });
  const rimY = useTransform([hoverY, y], ([hy, ly]) => {
    return -20 + (hy as number) * 40 + (ly as number) * 0.12;
  });

  const glossBackground = useMotionTemplate`linear-gradient(118deg, transparent ${glossX}%, rgba(255,255,255,0.06) calc(${glossX}% + 12%), rgba(255,255,255,0.30) calc(${glossX}% + 22%), rgba(255,255,255,0.08) calc(${glossX}% + 32%), transparent calc(${glossX}% + 44%))`;
  const holoBackground = useMotionTemplate`radial-gradient(360px circle at ${holoX}% ${holoY}%, rgba(56,189,248,0.22), rgba(129,140,248,0.16) 36%, rgba(244,114,182,0.14) 58%, transparent 78%)`;
  const rimBackground = useMotionTemplate`radial-gradient(280px circle at ${holoX}% ${rimY}%, rgba(255,255,255,0.34), transparent 72%)`;

  // Smooth sheen visibility driven by hover, active drag, and release swing
  const holoOpacity = useTransform(
    [sheenIntensity, swing],
    ([si, sw]) => clamp((si as number) + Math.abs(sw as number) * 0.06, 0, 0.95),
  );
  const glossOpacity = useTransform(
    [sheenIntensity, swing],
    ([si, sw]) => clamp((si as number) + Math.abs(sw as number) * 0.08, 0, 1),
  );
  const rimOpacity = useTransform(
    [sheenIntensity, swing],
    ([si, sw]) => clamp(((si as number) + Math.abs(sw as number) * 0.04) * 0.55, 0, 0.55),
  );

  function updateHoverCoords(event: React.PointerEvent<HTMLDivElement>) {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    rawHoverX.set(clamp((event.clientX - rect.left) / rect.width, 0, 1));
    rawHoverY.set(clamp((event.clientY - rect.top) / rect.height, 0, 1));
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    // Only primary mouse button or touch/pen
    if (event.pointerType === "mouse" && event.button !== 0) return;

    stopAnimations();
    event.currentTarget.setPointerCapture(event.pointerId);

    const maxX = Math.min(MAX_X_DESKTOP, Math.max(76, window.innerWidth * 0.24));
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: x.get(),
      startY: y.get(),
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      lastTime: performance.now(),
      vx: 0,
      vy: 0,
      maxX,
    };

    setDragging(true);
    updateHoverCoords(event);
    animate(sheenIntensity, 1, { duration: 0.16 });
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce) return;

    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastTime);
      const instVx = ((event.clientX - drag.lastClientX) / dt) * 1000;
      const instVy = ((event.clientY - drag.lastClientY) / dt) * 1000;

      // Low-pass filtered velocity for smooth inertia and release momentum
      drag.vx = drag.vx * 0.55 + clamp(instVx, -1800, 1800) * 0.45;
      drag.vy = drag.vy * 0.55 + clamp(instVy, -1800, 1800) * 0.45;
      drag.lastClientX = event.clientX;
      drag.lastClientY = event.clientY;
      drag.lastTime = now;

      const rawDx = drag.startX + (event.clientX - drag.startClientX);
      const rawDy = drag.startY + (event.clientY - drag.startClientY);
      const nextX = rubberBand(rawDx, drag.maxX);
      const nextY = rawDy >= 0 ? rubberBand(rawDy, MAX_Y_DOWN) : rubberBand(rawDy, MAX_Y_UP);

      x.set(nextX);
      y.set(nextY);
      // Slight inertial lag swings bottom of card opposite the horizontal pull velocity
      swing.set(clamp(-drag.vx * 0.011, -14, 14));
      updateHoverCoords(event);
      return;
    }

    if (event.pointerType === "mouse") {
      updateHoverCoords(event);
    }
  }

  function finishDrag(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const { vx, vy } = drag;
    dragRef.current = null;
    setDragging(false);

    // Damped spring return with real release velocity carry-over
    const xAnim = animate(x, 0, {
      type: "spring",
      stiffness: 195,
      damping: 11.5,
      mass: 0.9,
      velocity: vx * 0.72,
    });
    const yAnim = animate(y, 0, {
      type: "spring",
      stiffness: 220,
      damping: 14,
      mass: 0.85,
      velocity: vy * 0.65,
    });
    const sAnim = animate(swing, 0, {
      type: "spring",
      stiffness: 125,
      damping: 7.2,
      mass: 1.15,
      velocity: clamp(-vx * 0.14, -140, 140),
    });
    animsRef.current = [xAnim, yAnim, sAnim];

    if (event.pointerType !== "mouse" || !hovered) {
      rawHoverX.set(0.5);
      rawHoverY.set(0.5);
      animate(sheenIntensity, 0, { duration: 0.35 });
    }
  }

  function handlePointerEnter(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce || event.pointerType !== "mouse") return;
    setHovered(true);
    animate(sheenIntensity, 1, { duration: 0.22 });
  }

  function handlePointerLeave(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current) return;
    setHovered(false);
    if (event.pointerType === "mouse") {
      rawHoverX.set(0.5);
      rawHoverY.set(0.5);
    }
    animate(sheenIntensity, 0, { duration: 0.32 });
  }

  const cardElevated = dragging || hovered;

  return (
    <div
      className={`relative flex w-full max-w-[480px] flex-col items-center ${dragging ? "z-40" : "z-20"}`}
    >
      {/* Reserves exact layout height so dragging never causes CLS */}
      <div aria-hidden="true" className="pointer-events-none h-[82px] w-full" />

      {/* Top-anchored woven lanyard strap that dynamically tilts & stretches to the swivel ring */}
      {reduce ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center select-none"
        >
          <div
            className="relative h-[66px] w-[24px] overflow-hidden shadow-[0_6px_16px_-4px_rgba(0,0,0,0.45)] sm:w-[26px]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 5px), linear-gradient(90deg, #171920 0%, #2b2f3a 50%, #171920 100%)",
            }}
          >
            <div className="absolute inset-y-0 left-[3px] w-px bg-white/10" />
            <div className="absolute inset-y-0 right-[3px] w-px bg-white/10" />
            <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/45 to-transparent" />
          </div>
          <div className="-mt-[6px] flex h-[10px] w-[32px] items-center justify-center rounded-[3px] border border-white/25 bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-600 shadow-[0_2px_6px_rgba(0,0,0,0.38)] sm:w-[34px]">
            <div className="h-[1px] w-5 bg-white/50" />
          </div>
        </div>
      ) : (
        <m.div
          aria-hidden="true"
          style={{
            transformOrigin: "50% 24px",
            rotate: strapRotate,
            scaleX: strapScaleX,
          }}
          className="pointer-events-none absolute -top-[24px] left-1/2 z-20 -ml-[12px] flex w-[24px] flex-col items-center select-none sm:-ml-[13px] sm:w-[26px]"
        >
          <m.div
            className="relative w-full overflow-hidden shadow-[0_6px_16px_-4px_rgba(0,0,0,0.45)]"
            style={{
              height: strapHeight,
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 5px), linear-gradient(90deg, #171920 0%, #2b2f3a 50%, #171920 100%)",
            }}
          >
            <div className="absolute inset-y-0 left-[3px] w-px bg-white/10" />
            <div className="absolute inset-y-0 right-[3px] w-px bg-white/10" />
            <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/45 to-transparent" />
          </m.div>
          {/* Buckle crimp collar moves straight with strap tip */}
          <div className="-mt-[6px] flex h-[10px] w-[32px] shrink-0 items-center justify-center rounded-[3px] border border-white/25 bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-600 shadow-[0_2px_6px_rgba(0,0,0,0.38)] sm:w-[34px]">
            <div className="h-[1px] w-5 bg-white/50" />
          </div>
        </m.div>
      )}

      {/* Movable Card + Swivel Clip Rig (pivots from exact swivel ring center at -16px above card) */}
      <m.div
        style={
          reduce
            ? undefined
            : {
                x,
                y,
                rotate: cardRotateZ,
                transformOrigin: "50% -16px",
                willChange: "transform",
              }
        }
        className="relative z-20 -mt-0 w-full"
      >
        {/* Swivel metal ring + badge clip jaw anchored directly to card top center */}
        <m.div
          aria-hidden="true"
          style={reduce ? undefined : { rotate: clipRotate, transformOrigin: "50% 5px" }}
          className="pointer-events-none absolute -top-[21px] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center select-none"
        >
          <div className="h-[11px] w-[14px] rounded-full border-[2.5px] border-zinc-300/95 bg-transparent shadow-[0_2px_5px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(0,0,0,0.45)]" />
          <div className="-mt-[3px] flex h-[22px] w-[36px] flex-col items-center justify-between rounded-[6px] border border-white/30 bg-gradient-to-b from-zinc-100 via-zinc-400 to-zinc-700 py-[4px] shadow-[0_6px_14px_-2px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-[38px]">
            <div className="h-[3px] w-4 rounded-full bg-zinc-900/55 shadow-[inset_0_1px_1px_rgba(0,0,0,0.7)]" />
            <div className="h-[2px] w-6 rounded-full bg-white/45" />
          </div>
        </m.div>

        {/* 3D tilt stage */}
        <div className="relative z-10 w-full" style={{ perspective: 1050 }}>
          <m.div
            ref={cardRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            style={
              reduce
                ? {
                    ...CARD_RADIUS_STYLE,
                    boxShadow:
                      "0 20px 44px -12px var(--lt-id-shadow), 0 8px 20px -8px var(--lt-id-shadow-tight)",
                  }
                : {
                    ...CARD_RADIUS_STYLE,
                    rotateX,
                    rotateY,
                    boxShadow: cardShadow,
                    scale: dragging ? 1.022 : cardElevated ? 1.012 : 1,
                    transformStyle: "preserve-3d",
                    transformOrigin: "50% 0%",
                    touchAction: "none",
                    willChange: "transform",
                  }
            }
            className={`relative aspect-[1280/816] w-full select-none transition-[scale] duration-200 ease-out ${
              reduce ? "cursor-default" : dragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* Card image clipped cleanly to measured corner radius */}
            <div style={CARD_RADIUS_STYLE} className="relative h-full w-full overflow-hidden">
              <Image
                src="/idCard.webp"
                alt="Mufaddhol — @fadd.fadhol, Fadd Graphics ID card"
                width={1280}
                height={816}
                priority
                fetchPriority="high"
                sizes="(max-width: 512px) calc(100vw - 32px), 480px"
                draggable={false}
                className="pointer-events-none block h-full w-full select-none object-cover"
              />

              {/* Subtle static top-edge laminate sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(165deg, rgba(255,255,255,0.09) 0%, transparent 32%, rgba(0,0,0,0.16) 100%)",
                }}
              />

              {/* Holographic iridescent sheen following pointer & drag swing */}
              <m.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-screen"
                style={{
                  background: holoBackground,
                  opacity: reduce ? 0 : holoOpacity,
                }}
              />

              {/* Sweeping diagonal glossy reflection */}
              <m.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                style={{
                  background: glossBackground,
                  opacity: reduce ? 0 : glossOpacity,
                }}
              />

              {/* Crisp specular highlight along tilted card surface */}
              <m.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: rimBackground,
                  opacity: reduce ? 0 : rimOpacity,
                }}
              />

              {/* Subtle punch-slot cutout shadow where metal clip clamps */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[6px] left-1/2 h-[7px] w-[26px] -translate-x-1/2 rounded-full bg-black/45 shadow-[inset_0_1px_2px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.18)]"
              />

              {/* Laminated rim highlight */}
              <div
                aria-hidden="true"
                style={CARD_RADIUS_STYLE}
                className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_0_0_1px_rgba(255,255,255,0.10)]"
              />
            </div>
          </m.div>
        </div>
      </m.div>
    </div>
  );
}
