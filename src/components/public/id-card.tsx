"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

/** Rounded corner ratio measured from public/idCard.webp (62px / 1280px, 62px / 816px). */
const CARD_RADIUS_STYLE = { borderRadius: "4.84% / 7.6%" } as const;

/**
 * Interactive landscape ID card header with viewport-anchored lanyard,
 * subtle 3D pointer tilt, diagonal glossy sweep, and holographic sheen.
 * Uses only lightweight WebP/AVIF via next/image (never the 1 MB source SVG).
 */
export function IdCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const sx = useSpring(rawX, SPRING);
  const sy = useSpring(rawY, SPRING);

  const rotateX = useTransform(sy, [0, 1], [7.5, -7.5]);
  const rotateY = useTransform(sx, [0, 1], [-9.5, 9.5]);
  const shadowX = useTransform(sx, [0, 1], [14, -14]);
  const shadowY = useTransform(sy, [0, 1], [18, 28]);

  const cardShadow = useMotionTemplate`${shadowX}px ${shadowY}px 44px -12px var(--lt-id-shadow), 0 8px 20px -8px var(--lt-id-shadow-tight)`;
  const glossX = useTransform(sx, [0, 1], [-65, 115]);
  const glossY = useTransform(sy, [0, 1], [-20, 20]);
  const glossBackground = useMotionTemplate`linear-gradient(118deg, transparent ${glossX}%, rgba(255,255,255,0.06) calc(${glossX}% + 12%), rgba(255,255,255,0.28) calc(${glossX}% + 22%), rgba(255,255,255,0.08) calc(${glossX}% + 32%), transparent calc(${glossX}% + 44%))`;

  const holoX = useTransform(sx, [0, 1], [0, 100]);
  const holoY = useTransform(sy, [0, 1], [0, 100]);
  const holoBackground = useMotionTemplate`radial-gradient(360px circle at ${holoX}% ${holoY}%, rgba(56,189,248,0.22), rgba(129,140,248,0.16) 36%, rgba(244,114,182,0.14) 58%, transparent 78%)`;
  const rimBackground = useMotionTemplate`radial-gradient(280px circle at ${holoX}% ${glossY}%, rgba(255,255,255,0.34), transparent 72%)`;

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce || event.pointerType !== "mouse" || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    rawX.set(nx);
    rawY.set(ny);
  }

  function handlePointerEnter(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce || event.pointerType !== "mouse") return;
    setHovered(true);
  }

  function handlePointerLeave() {
    setHovered(false);
    rawX.set(0.5);
    rawY.set(0.5);
  }

  const interactiveGloss = hovered && !reduce;

  return (
    <div className="flex w-full max-w-[480px] flex-col items-center">
      {/* Lanyard strap + brushed-metal swivel clip anchored flush to top edge */}
      <m.div
        aria-hidden="true"
        initial={reduce ? false : { y: -10 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.42, ease: EASE }}
        className="pointer-events-none relative z-20 flex flex-col items-center select-none"
      >
        {/* Woven strap rising cleanly from top of viewport */}
        <div
          className="relative h-14 w-[24px] overflow-hidden shadow-[0_6px_16px_-4px_rgba(0,0,0,0.45)] sm:h-16 sm:w-[26px]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 5px), linear-gradient(90deg, #171920 0%, #2b2f3a 50%, #171920 100%)",
          }}
        >
          {/* Subtle woven edge stitching */}
          <div className="absolute inset-y-0 left-[3px] w-px bg-white/10" />
          <div className="absolute inset-y-0 right-[3px] w-px bg-white/10" />
          {/* Faint bottom ambient fade where strap meets metal buckle */}
          <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/45 to-transparent" />
        </div>

        {/* Folded strap crimp / buckle collar */}
        <div className="-mt-[2px] flex h-[10px] w-[32px] items-center justify-center rounded-[3px] border border-white/25 bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-600 shadow-[0_2px_6px_rgba(0,0,0,0.38)] sm:w-[34px]">
          <div className="h-[1px] w-5 bg-white/50" />
        </div>

        {/* Swivel metal ring */}
        <div className="-mt-[1px] h-[11px] w-[14px] rounded-full border-[2.5px] border-zinc-300/95 bg-transparent shadow-[0_2px_5px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(0,0,0,0.45)]" />

        {/* Badge clip jaw overlapping top center edge of the card */}
        <div className="-mt-[3px] flex h-[22px] w-[36px] flex-col items-center justify-between rounded-[6px] border border-white/30 bg-gradient-to-b from-zinc-100 via-zinc-400 to-zinc-700 py-[4px] shadow-[0_6px_14px_-2px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-[38px]">
          <div className="h-[3px] w-4 rounded-full bg-zinc-900/55 shadow-[inset_0_1px_1px_rgba(0,0,0,0.7)]" />
          <div className="h-[2px] w-6 rounded-full bg-white/45" />
        </div>
      </m.div>

      {/* 3D tilt stage */}
      <div className="relative z-10 -mt-[9px] w-full" style={{ perspective: 1050 }}>
        <m.div
          ref={cardRef}
          onPointerMove={handlePointerMove}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          initial={reduce ? false : { y: -8, rotate: -0.9 }}
          animate={{ y: 0, rotate: 0 }}
          whileTap={reduce ? undefined : { scale: 0.99 }}
          transition={{ duration: 0.48, ease: EASE }}
          style={
            reduce
              ? {
                  ...CARD_RADIUS_STYLE,
                  boxShadow: "0 20px 44px -12px var(--lt-id-shadow), 0 8px 20px -8px var(--lt-id-shadow-tight)",
                }
              : {
                  ...CARD_RADIUS_STYLE,
                  rotateX,
                  rotateY,
                  boxShadow: cardShadow,
                  scale: interactiveGloss ? 1.014 : 1,
                  transformStyle: "preserve-3d",
                  transformOrigin: "50% 0%",
                  willChange: "transform",
                }
          }
          className="relative aspect-[1280/816] w-full cursor-default transition-[scale] duration-200 ease-out"
        >
          {/* Card image clipped cleanly to measured corner radius */}
          <div
            style={CARD_RADIUS_STYLE}
            className="relative h-full w-full overflow-hidden"
          >
            <Image
              src="/idCard.webp"
              alt="Mufaddhol — @fadd.fadhol, Fadd Graphics ID card"
              width={1280}
              height={816}
              priority
              fetchPriority="high"
              sizes="(max-width: 512px) calc(100vw - 32px), 480px"
              draggable={false}
              className="block h-full w-full select-none object-cover"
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

            {/* Holographic iridescent sheen following pointer */}
            <m.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-300"
              style={{
                background: holoBackground,
                opacity: interactiveGloss ? 0.95 : 0,
              }}
            />

            {/* Sweeping diagonal glossy reflection */}
            <m.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-300"
              style={{
                background: glossBackground,
                opacity: interactiveGloss ? 1 : 0,
              }}
            />

            {/* Crisp specular highlight along tilted card surface */}
            <m.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                background: rimBackground,
                opacity: interactiveGloss ? 0.55 : 0,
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
    </div>
  );
}
