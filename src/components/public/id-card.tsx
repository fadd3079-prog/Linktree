"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/*
 * Hanging ID card with a two-strap lanyard.
 *
 * Physics: position-based Verlet integration (Jakobsen method). Each strap is a
 * chain of particles hung from an anchor above the page; both chains share one
 * end particle (the swivel ring). The card is a rigid rod from the ring to its
 * centre of mass, so it swings as a real pendulum around the ring.
 *
 * Rendering: one requestAnimationFrame loop writes the SVG strap paths, metal
 * hardware, and card transform in the same frame, so the straps, ring, clip,
 * and card can never drift apart. The loop sleeps once everything is at rest.
 */

type Vec = { x: number; y: number };
type Particle = Vec & { px: number; py: number; inv: number; g: number };

/** Header-local coordinates: origin at the header's top centre, y grows down. */
const RING_Y = 92;
const CLIP_DROP = 22;
const CARD_TOP = RING_Y + CLIP_DROP;
const ANCHOR_X = 60;
const ANCHOR_Y = -110;
const SEGMENTS = 12;
const SEG_LEN = Math.hypot(ANCHOR_X, RING_Y - ANCHOR_Y) / SEGMENTS;

const STRAP_W = 12;
const CAP_DEPTH = 13;
const STRAP_GAP = 4.5;
const CARD_RATIO = 816 / 1280;

const STEP = 1 / 120;
const ITERATIONS = 10;
const GRAVITY = 4200;
const STRAP_DAMPING = 0.985;
const BODY_DAMPING = 0.976;
const MAX_STRETCH = 0.22;
const MAX_SWING = (55 * Math.PI) / 180;
const REST_ROPE_LEN = SEG_LEN * SEGMENTS;
const MAX_ROPE_LEN = REST_ROPE_LEN * (1 + MAX_STRETCH);
const MIN_PIVOT_Y = RING_Y - 72;

const STRAP_TEXT = "FADD GRAPHICS  •  ".repeat(6);
const CARD_RADIUS_STYLE = { borderRadius: "4.84% / 7.6%" } as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function rubberBand(value: number, limit: number) {
  return limit * Math.tanh(value / limit);
}

function restRope(side: -1 | 1): Vec[] {
  const points: Vec[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    points.push({ x: side * ANCHOR_X * (1 - t), y: ANCHOR_Y + (RING_Y - ANCHOR_Y) * t });
  }
  return points;
}

/** Catmull-Rom spline through the points, emitted as cubic Bezier segments. */
function smoothPath(points: Vec[]) {
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Strap paths end side by side inside the crimp cap, which is aligned with
 * the bisector of both straps. The right path runs bottom-up so its printed
 * text continues around the loop like a real lanyard.
 */
function strapGeometry(left: Vec[], right: Vec[]) {
  const ring = left[SEGMENTS];
  const a = left[SEGMENTS - 1];
  const b = right[SEGMENTS - 1];
  let dx = (a.x + b.x) / 2 - ring.x;
  let dy = (a.y + b.y) / 2 - ring.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) {
    dx = 0;
    dy = -1;
  } else {
    dx /= len;
    dy /= len;
  }
  const nx = -dy;
  const ny = dx;
  const baseX = ring.x + dx * CAP_DEPTH;
  const baseY = ring.y + dy * CAP_DEPTH;
  const leftPoints = left.slice(0, SEGMENTS - 1);
  leftPoints.push({ x: baseX - nx * STRAP_GAP, y: baseY - ny * STRAP_GAP });
  const rightPoints = right.slice(0, SEGMENTS - 1);
  rightPoints.push({ x: baseX + nx * STRAP_GAP, y: baseY + ny * STRAP_GAP });
  rightPoints.reverse();
  return {
    left: smoothPath(leftPoints),
    right: smoothPath(rightPoints),
    capDeg: (Math.atan2(dx, -dy) * 180) / Math.PI,
  };
}

const REST_GEOMETRY = strapGeometry(restRope(-1), restRope(1));
const REST_HARDWARE = `translate(0 ${RING_Y})`;

export function IdCard() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const strapLeftRef = useRef<SVGPathElement>(null);
  const strapRightRef = useRef<SVGPathElement>(null);
  const capRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGGElement>(null);
  const clipRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const nodes = {
      container: containerRef.current,
      rig: rigRef.current,
      card: cardRef.current,
      strapLeft: strapLeftRef.current,
      strapRight: strapRightRef.current,
      cap: capRef.current,
      ring: ringRef.current,
      clip: clipRef.current,
    };
    if (Object.values(nodes).some((node) => !node)) return;
    const container = nodes.container as HTMLDivElement;
    const rig = nodes.rig as HTMLDivElement;
    const card = nodes.card as HTMLDivElement;
    const strapLeft = nodes.strapLeft as SVGPathElement;
    const strapRight = nodes.strapRight as SVGPathElement;
    const cap = nodes.cap as SVGGElement;
    const ring = nodes.ring as SVGGElement;
    const clip = nodes.clip as SVGGElement;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      card.style.cursor = "default";
      card.style.touchAction = "auto";
      return;
    }

    let width = container.clientWidth;
    let cardH = width * CARD_RATIO;
    let rodLen = CLIP_DROP + cardH / 2;

    const makeParticle = (p: Vec, inv: number, g: number): Particle => ({
      x: p.x,
      y: p.y,
      px: p.x,
      py: p.y,
      inv,
      g,
    });

    const pivot = makeParticle({ x: 0, y: RING_Y }, 0.35, 1);
    const body = makeParticle({ x: 0, y: RING_Y + rodLen }, 0.25, 1);
    const buildRope = (side: -1 | 1) =>
      restRope(side).map((p, i) =>
        i === SEGMENTS ? pivot : makeParticle(p, i === 0 ? 0 : 1, 0.4),
      );
    const left = buildRope(-1);
    const right = buildRope(1);
    const moving: Particle[] = [
      ...left.slice(1, SEGMENTS),
      ...right.slice(1, SEGMENTS),
      pivot,
      body,
    ];

    let stretch = 0;
    let press: {
      id: number;
      pointerType: string;
      startX: number;
      startY: number;
      u: number;
      v: number;
      active: boolean;
    } | null = null;
    let drag: {
      id: number;
      u: number;
      v: number;
      tx: number;
      ty: number;
      vx: number;
      vy: number;
      lastX: number;
      lastY: number;
      lastT: number;
      samples: Array<{ x: number; y: number; t: number }>;
    } | null = null;

    const hover = { active: false, hx: 50, hy: 50 };
    const view = { hx: 50, hy: 50, tiltX: 0, tiltY: 0, sheen: 0, lift: 0 };

    let raf = 0;
    let last = 0;
    let acc = 0;
    let calmFrames = 0;

    function satisfy(a: Particle, b: Particle, len: number) {
      const w = a.inv + b.inv;
      if (!w) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1e-6;
      const k = (dist - len) / (dist * w);
      a.x += dx * k * a.inv;
      a.y += dy * k * a.inv;
      b.x -= dx * k * b.inv;
      b.y -= dy * k * b.inv;
    }

    /** Fabric resists sharp folds: keep particles two links apart from collapsing. */
    function resistBend(a: Particle, c: Particle, minLen: number) {
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const dist = Math.hypot(dx, dy) || 1e-6;
      if (dist >= minLen) return;
      const w = a.inv + c.inv;
      if (!w) return;
      const k = ((dist - minLen) / (dist * w)) * 0.25;
      a.x += dx * k * a.inv;
      a.y += dy * k * a.inv;
      c.x -= dx * k * c.inv;
      c.y -= dy * k * c.inv;
    }

    /** Long-range tether: the ring can never sit farther from an anchor than the full strap length. */
    function tether(anchor: Particle, len: number) {
      const dx = pivot.x - anchor.x;
      const dy = pivot.y - anchor.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= len) return;
      const k = len / dist;
      pivot.x = anchor.x + dx * k;
      pivot.y = anchor.y + dy * k;
    }

    function cardFrame() {
      const ax = body.x - pivot.x;
      const ay = body.y - pivot.y;
      const len = Math.hypot(ax, ay) || 1;
      const nx = ax / len;
      const ny = ay / len;
      return { ax, ay, nx, ny, px: ny, py: -nx };
    }

    /**
     * Clamp a desired ring position (px, py) onto the reachable lanyard workspace:
     * 1:1 inside natural rope length; progressive elastic fabric stretch past taut.
     */
    function clampRingToLanyard(x: number, y: number): Vec {
      let rx = x;
      let ry = Math.max(MIN_PIVOT_Y, y);
      for (const anchor of [left[0], right[0]]) {
        const dx = rx - anchor.x;
        const dy = ry - anchor.y;
        const dist = Math.hypot(dx, dy) || 1e-6;
        if (dist > REST_ROPE_LEN) {
          const excess = dist - REST_ROPE_LEN;
          const allowed = REST_ROPE_LEN + (MAX_ROPE_LEN - REST_ROPE_LEN) * Math.tanh(excess / 130);
          const k = allowed / dist;
          rx = anchor.x + dx * k;
          ry = anchor.y + dy * k;
        }
      }
      return { x: rx, y: Math.max(MIN_PIVOT_Y, ry) };
    }

    /**
     * Direct 1:1 rigid-body pull on the pinched point (u, v):
     * Computes exact target ring position so the grabbed spot follows the finger
     * seamlessly inside slack, then progressively stretches past taut while the
     * card rotates naturally around the swivel ring.
     */
    function solveDragPose() {
      if (!drag) return;
      const f = cardFrame();
      // Rotate card smoothly around pivot toward the finger ray.
      const rx = f.nx * drag.v + f.px * drag.u;
      const ry = f.ny * drag.v + f.py * drag.u;
      const tx = drag.tx - pivot.x;
      const ty = drag.ty - pivot.y;
      const rLen = Math.hypot(rx, ry);
      const tLen = Math.hypot(tx, ty);
      let nextAx = f.ax;
      let nextAy = f.ay;
      if (rLen > 8 && tLen > 8) {
        const angle = Math.atan2(rx * ty - ry * tx, rx * tx + ry * ty) * 0.55;
        const cs = Math.cos(angle);
        const sn = Math.sin(angle);
        nextAx = f.ax * cs - f.ay * sn;
        nextAy = f.ax * sn + f.ay * cs;
        // Clamp swivel angle so the card cannot flip upside down.
        const phi = Math.atan2(-nextAx, nextAy);
        if (Math.abs(phi) > MAX_SWING) {
          const lim = Math.sign(phi) * MAX_SWING;
          nextAx = -Math.sin(lim) * rodLen;
          nextAy = Math.cos(lim) * rodLen;
        }
      }
      const nx = nextAx / rodLen;
      const ny = nextAy / rodLen;
      const px = ny;
      const py = -nx;

      // Desired pivot places pinched local point (u, v) directly under the finger.
      const desiredPivotX = drag.tx - (nx * drag.v + px * drag.u);
      const desiredPivotY = drag.ty - (ny * drag.v + py * drag.u);
      const clampedPivot = clampRingToLanyard(desiredPivotX, desiredPivotY);

      // Follow target smoothly with high responsiveness (no lag, no tether fight).
      const prevPx = pivot.x;
      const prevPy = pivot.y;
      pivot.x += (clampedPivot.x - pivot.x) * 0.45;
      pivot.y += (clampedPivot.y - pivot.y) * 0.45;
      // Preserve clean instantaneous velocity for visual tilt/sheen only.
      pivot.px = prevPx;
      pivot.py = prevPy;

      const prevBx = body.x;
      const prevBy = body.y;
      body.x = pivot.x + nextAx;
      body.y = pivot.y + nextAy;
      body.px = prevBx;
      body.py = prevBy;
    }

    function step() {
      const h2 = STEP * STEP;
      if (drag) {
        // 1) Update rope particles with gentle gravity (no card drag fight).
        for (const rope of [left, right]) {
          for (let i = 1; i < SEGMENTS; i++) {
            const p = rope[i];
            const vx = clamp((p.x - p.px) * STRAP_DAMPING, -36, 36);
            const vy = clamp((p.y - p.py) * STRAP_DAMPING, -36, 36);
            p.px = p.x;
            p.py = p.y;
            p.x += vx;
            p.y += vy + GRAVITY * 0.3 * h2;
          }
        }
        // 2) Solve card directly from finger pose inside reachable lanyard arc.
        solveDragPose();

        // 3) Derive true current strap length from pivot distance (zero artificial droop).
        const maxAnchorDist = Math.max(
          Math.hypot(pivot.x - left[0].x, pivot.y - left[0].y),
          Math.hypot(pivot.x - right[0].x, pivot.y - right[0].y),
        );
        stretch = clamp(maxAnchorDist / REST_ROPE_LEN - 1, 0, MAX_STRETCH);
        const seg = SEG_LEN * (1 + stretch);

        // 4) Solve rope particles with pivot temporarily pinned (inv = 0).
        const savedPivotInv = pivot.inv;
        pivot.inv = 0;
        for (let it = 0; it < ITERATIONS; it++) {
          for (const rope of it % 2 ? [right, left] : [left, right]) {
            for (let i = 0; i < SEGMENTS; i++) satisfy(rope[i], rope[i + 1], seg);
            for (let i = 0; i < SEGMENTS - 1; i++) resistBend(rope[i], rope[i + 2], seg * 1.85);
            // Straps physically hang above the crimp cap, never looping over the card face.
            for (let i = 1; i < SEGMENTS; i++) {
              if (rope[i].y > pivot.y - 4) rope[i].y = pivot.y - 4;
            }
          }
        }
        pivot.inv = savedPivotInv;
        return;
      }

      // Free pendulum + coupled Verlet rope physics after release.
      for (const p of moving) {
        const damp = p === body ? BODY_DAMPING : STRAP_DAMPING;
        const vx = clamp((p.x - p.px) * damp, -24, 24);
        const vy = clamp((p.y - p.py) * damp, -24, 24);
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + GRAVITY * p.g * h2;
      }
      stretch *= 0.88;
      const seg = SEG_LEN * (1 + stretch);
      for (let it = 0; it < ITERATIONS; it++) {
        for (const rope of it % 2 ? [right, left] : [left, right]) {
          for (let i = 0; i < SEGMENTS; i++) satisfy(rope[i], rope[i + 1], seg);
          for (let i = 0; i < SEGMENTS - 1; i++) resistBend(rope[i], rope[i + 2], seg * 1.85);
        }
        satisfy(pivot, body, rodLen);
        tether(left[0], seg * SEGMENTS);
        tether(right[0], seg * SEGMENTS);
      }
      if (pivot.y < MIN_PIVOT_Y) {
        pivot.y = MIN_PIVOT_Y;
        satisfy(pivot, body, rodLen);
      }
      // Keep free strap particles above the ring so slack straps bow outward cleanly.
      for (const rope of [left, right]) {
        for (let i = 1; i < SEGMENTS; i++) {
          if (rope[i].y > pivot.y - 4) rope[i].y = pivot.y - 4;
        }
      }
      // A swivel clip cannot flip the card over its ring.
      const ax = body.x - pivot.x;
      const ay = body.y - pivot.y;
      const phi = Math.atan2(-ax, ay);
      if (Math.abs(phi) > MAX_SWING) {
        const limit = Math.sign(phi) * MAX_SWING;
        const len = Math.hypot(ax, ay);
        body.x = pivot.x - Math.sin(limit) * len;
        body.y = pivot.y + Math.cos(limit) * len;
      }
    }

    function snapToRest() {
      const restL = restRope(-1);
      const restR = restRope(1);
      for (let i = 0; i <= SEGMENTS; i++) {
        Object.assign(left[i], { x: restL[i].x, y: restL[i].y, px: restL[i].x, py: restL[i].y });
        Object.assign(right[i], { x: restR[i].x, y: restR[i].y, px: restR[i].x, py: restR[i].y });
      }
      Object.assign(body, { x: 0, y: RING_Y + rodLen, px: 0, py: RING_Y + rodLen });
      stretch = 0;
    }

    function updateView(dt: number) {
      const f = cardFrame();
      const phiDeg = (Math.atan2(-f.ax, f.ay) * 180) / Math.PI;
      const swingVel = body.x - body.px - (pivot.x - pivot.px);
      const dragVelX = drag ? clamp(drag.vx / 180, -10, 10) : 0;
      const dragVelY = drag ? clamp(drag.vy / 220, -6, 6) : 0;
      const hoverOn = hover.active && !drag;
      const targetHx = hoverOn || drag ? hover.hx : 50;
      const targetHy = hoverOn || drag ? hover.hy : 50;
      const targets = {
        hx: targetHx,
        hy: targetHy,
        tiltX:
          (0.5 - targetHy / 100) * (hoverOn ? 15 : 8) -
          clamp((pivot.y - RING_Y) * 0.06, -5, 6) +
          dragVelY,
        tiltY:
          (targetHx / 100 - 0.5) * (hoverOn ? 19 : 10) +
          clamp(swingVel * 1.6, -10, 10) +
          dragVelX,
        sheen: Math.max(
          hoverOn ? 1 : 0,
          drag ? 1 : 0,
          Math.min(1, Math.abs(swingVel) * 0.45),
        ),
        lift: drag ? 1 : hoverOn ? 0.55 : 0,
      };
      const a = 1 - Math.exp(-dt * (drag ? 18 : 12));
      let settled = true;
      for (const key of Object.keys(targets) as (keyof typeof targets)[]) {
        view[key] += (targets[key] - view[key]) * a;
        if (Math.abs(targets[key] - view[key]) > 0.01) settled = false;
        else view[key] = targets[key];
      }
      return { phiDeg, settled };
    }

    function render(phiDeg: number) {
      rig.style.transform = `translate3d(${pivot.x.toFixed(2)}px, ${(pivot.y - RING_Y).toFixed(2)}px, 0) rotate(${phiDeg.toFixed(3)}deg)`;

      const geometry = strapGeometry(left, right);
      strapLeft.setAttribute("d", geometry.left);
      strapRight.setAttribute("d", geometry.right);
      const at = `translate(${pivot.x.toFixed(2)} ${pivot.y.toFixed(2)})`;
      cap.setAttribute("transform", `${at} rotate(${geometry.capDeg.toFixed(2)})`);
      ring.setAttribute("transform", at);
      clip.setAttribute("transform", `${at} rotate(${phiDeg.toFixed(3)})`);

      const scale = 1 + view.lift * 0.018;
      card.style.transform = `rotateX(${view.tiltX.toFixed(2)}deg) rotateY(${view.tiltY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      const hx = view.hx + phiDeg * 1.4;
      card.style.setProperty("--idc-hx", hx.toFixed(2));
      card.style.setProperty("--idc-hy", view.hy.toFixed(2));
      card.style.setProperty("--idc-gx", (-65 + view.hx * 1.8 + phiDeg * 2.4).toFixed(2));
      card.style.setProperty("--idc-sheen", view.sheen.toFixed(3));
      card.style.setProperty("--idc-sx", ((0.5 - view.hx / 100) * 24 - pivot.x * 0.12 - phiDeg * 0.6).toFixed(2));
      card.style.setProperty("--idc-sy", (18 + (view.hy / 100) * 10 + Math.max(0, pivot.y - RING_Y) * 0.15).toFixed(2));
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      let steps = 0;
      while (acc >= STEP && steps < 6) {
        step();
        acc -= STEP;
        steps++;
      }
      if (steps === 6) acc = 0;

      const { phiDeg, settled } = updateView(dt);
      const motion =
        Math.abs(pivot.x - pivot.px) + Math.abs(pivot.y - pivot.py) +
        Math.abs(body.x - body.px) + Math.abs(body.y - body.py);
      const offset =
        Math.abs(pivot.x) + Math.abs(pivot.y - RING_Y) +
        Math.abs(body.x) + Math.abs(body.y - (RING_Y + rodLen));

      calmFrames = !drag && settled && motion < 0.08 && stretch < 0.004 ? calmFrames + 1 : 0;
      if (calmFrames > 14 && offset < 2.5) {
        calmFrames = 0;
        snapToRest();
        render(0);
        raf = 0;
        return;
      }
      render(phiDeg);
      raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (raf) return;
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(frame);
    }

    function toLocal(event: PointerEvent) {
      const rect = container.getBoundingClientRect();
      return { x: event.clientX - (rect.left + rect.width / 2), y: event.clientY - rect.top };
    }

    function cardCoords(point: Vec) {
      const f = cardFrame();
      const rx = point.x - pivot.x;
      const ry = point.y - pivot.y;
      return { u: rx * f.px + ry * f.py, v: rx * f.nx + ry * f.ny };
    }

    function trackHover(point: Vec) {
      const { u, v } = cardCoords(point);
      hover.hx = clamp(50 + (u / width) * 100, 0, 100);
      hover.hy = clamp(((v - CLIP_DROP) / cardH) * 100, 0, 100);
    }

    function recordDragSample(d: NonNullable<typeof drag>, point: Vec, now: number) {
      d.samples.push({ x: point.x, y: point.y, t: now });
      // Keep only the last 85ms of touch/pointer motion for crisp throw velocity.
      while (d.samples.length > 2 && now - d.samples[0].t > 85) {
        d.samples.shift();
      }
      if (d.samples.length >= 2) {
        const first = d.samples[0];
        const lastSample = d.samples[d.samples.length - 1];
        const dt = (lastSample.t - first.t) / 1000;
        if (dt > 0.004) {
          d.vx = clamp((lastSample.x - first.x) / dt, -2200, 2200);
          d.vy = clamp((lastSample.y - first.y) / dt, -2200, 2200);
        }
      }
      d.lastX = point.x;
      d.lastY = point.y;
      d.lastT = now;
    }

    function softClampTarget(point: Vec): Vec {
      const dx = point.x;
      const dy = point.y - RING_Y;
      const maxX = Math.max(width * 0.58, 220);
      const maxDown = 260;
      const maxUp = 150;
      const clampedX = Math.abs(dx) <= maxX ? dx : Math.sign(dx) * (maxX + rubberBand(Math.abs(dx) - maxX, 70));
      const clampedDy =
        dy >= 0
          ? dy <= maxDown
            ? dy
            : maxDown + rubberBand(dy - maxDown, 65)
          : dy >= -maxUp
            ? dy
            : -maxUp - rubberBand(-dy - maxUp, 45);
      return { x: clampedX, y: RING_Y + clampedDy };
    }

    function onPointerDown(event: PointerEvent) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (press || drag) return;
      if (event.pointerType === "mouse") event.preventDefault();
      card.setPointerCapture(event.pointerId);
      const point = toLocal(event);
      const { u, v } = cardCoords(point);
      press = {
        id: event.pointerId,
        pointerType: event.pointerType,
        startX: point.x,
        startY: point.y,
        u,
        v,
        active: false,
      };
      trackHover(point);
    }

    function onPointerMove(event: PointerEvent) {
      const coalesced = event.getCoalescedEvents?.();
      const latest = coalesced && coalesced.length > 0 ? coalesced[coalesced.length - 1] : event;
      const point = toLocal(latest);
      const now = performance.now();

      if (press && press.id === event.pointerId && !press.active) {
        const dx0 = point.x - press.startX;
        const dy0 = point.y - press.startY;
        const slop = press.pointerType === "mouse" ? 2 : 3.5;
        if (Math.hypot(dx0, dy0) < slop) return;

        // Keep exact pinched card coordinate (u, v) glued 1:1 under finger with zero jump.
        press.active = true;
        const target = softClampTarget(point);
        drag = {
          id: event.pointerId,
          u: press.u,
          v: press.v,
          tx: target.x,
          ty: target.y,
          vx: 0,
          vy: 0,
          lastX: point.x,
          lastY: point.y,
          lastT: now,
          samples: [
            { x: press.startX, y: press.startY, t: now - 12 },
            { x: point.x, y: point.y, t: now },
          ],
        };
        card.style.cursor = "grabbing";
        container.style.zIndex = "40";
        trackHover(point);
        wake();
        return;
      }

      if (drag && drag.id === event.pointerId) {
        const target = softClampTarget(point);
        drag.tx = target.x;
        drag.ty = target.y;
        recordDragSample(drag, point, now);
        trackHover(point);
        wake();
        return;
      }
      if (event.pointerType === "mouse" && !press) {
        trackHover(point);
        wake();
      }
    }

    function onPointerUp(event: PointerEvent) {
      if (press && press.id === event.pointerId) press = null;
      if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
      if (!drag || drag.id !== event.pointerId) return;

      const released = drag;
      const staleMs = performance.now() - released.lastT;
      // Decay throw momentum cleanly if user paused their finger before lifting.
      const momentumScale = staleMs > 95 ? 0 : clamp(1 - staleMs / 95, 0, 1);
      const releaseVx = released.vx * momentumScale;
      const releaseVy = released.vy * momentumScale;

      if (Math.hypot(releaseVx, releaseVy) > 55) {
        const stepDx = clamp(releaseVx * STEP * 0.78, -14, 14);
        const stepDy = clamp(releaseVy * STEP * 0.55, -10, 10);
        pivot.px = pivot.x - stepDx * 0.45;
        pivot.py = pivot.y - stepDy * 0.35;

        // Add physical rotational kick based on where on the card the user threw it from.
        const f = cardFrame();
        const rvx = f.nx * released.v + f.px * released.u;
        const rvy = f.ny * released.v + f.py * released.u;
        const leverRatio = clamp(Math.hypot(rvx, rvy) / (rodLen * 1.4), 0.25, 1.15);
        const torque = (rvx * stepDy - rvy * stepDx) / Math.max(rodLen * rodLen, 1);
        const angStepX = -f.ay * torque * leverRatio * 1.4;
        const angStepY = f.ax * torque * leverRatio * 1.4;

        body.px = body.x - clamp(stepDx * 0.65 + angStepX, -18, 18);
        body.py = body.y - clamp(stepDy * 0.45 + angStepY, -12, 12);
      } else {
        // Released from rest/pause: clear residual drag velocities so it drops cleanly.
        pivot.px = pivot.x;
        pivot.py = pivot.y;
        body.px = body.x;
        body.py = body.y;
      }

      drag = null;
      card.style.cursor = "";
      container.style.zIndex = "";
      if (event.pointerType !== "mouse") hover.active = false;
      wake();
    }

    function onTouchMove(event: TouchEvent) {
      if ((press || drag) && event.touches.length === 1) {
        event.preventDefault();
      }
    }

    function onPointerEnter(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      hover.active = true;
      trackHover(toLocal(event));
      wake();
    }

    function onPointerLeave() {
      if (drag) return;
      hover.active = false;
      wake();
    }

    const resize = new ResizeObserver(() => {
      width = container.clientWidth;
      cardH = width * CARD_RATIO;
      rodLen = CLIP_DROP + cardH / 2;
      if (!raf) {
        snapToRest();
        render(0);
      }
    });
    resize.observe(container);

    card.addEventListener("pointerdown", onPointerDown);
    card.addEventListener("pointermove", onPointerMove);
    card.addEventListener("pointerup", onPointerUp);
    card.addEventListener("pointercancel", onPointerUp);
    card.addEventListener("lostpointercapture", onPointerUp);
    card.addEventListener("pointerenter", onPointerEnter);
    card.addEventListener("pointerleave", onPointerLeave);
    card.addEventListener("touchmove", onTouchMove, { passive: false });

    // Arrival: the card has just been hung, so it settles with a short swing.
    body.px = body.x - 2.2;
    wake();

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      card.removeEventListener("pointerdown", onPointerDown);
      card.removeEventListener("pointermove", onPointerMove);
      card.removeEventListener("pointerup", onPointerUp);
      card.removeEventListener("pointercancel", onPointerUp);
      card.removeEventListener("lostpointercapture", onPointerUp);
      card.removeEventListener("pointerenter", onPointerEnter);
      card.removeEventListener("pointerleave", onPointerLeave);
      card.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <div ref={containerRef} className="pointer-events-none relative z-20 w-full max-w-[480px] select-none">
      <div aria-hidden="true" style={{ height: CARD_TOP }} />

      <div
        ref={rigRef}
        className="pointer-events-none relative w-full will-change-transform"
        style={{ transformOrigin: `50% -${CLIP_DROP}px` }}
      >
        <div style={{ perspective: 1050 }}>
          <div
            ref={cardRef}
            style={{ ...CARD_RADIUS_STYLE, transformOrigin: "50% 0%" }}
            className="idc-card pointer-events-auto relative aspect-[1280/816] w-full cursor-grab touch-none will-change-transform"
          >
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
                className="pointer-events-none block h-full w-full object-cover select-none [-webkit-touch-callout:none]"
              />
              <div aria-hidden="true" className="idc-laminate pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="idc-holo pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="idc-gloss pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="idc-rim pointer-events-none absolute inset-0" />
              <div
                aria-hidden="true"
                style={CARD_RADIUS_STYLE}
                className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_0_0_1px_rgba(255,255,255,0.10)]"
              />
            </div>
          </div>
        </div>
      </div>

      <svg
        aria-hidden="true"
        width="1"
        height="1"
        className="pointer-events-none absolute top-0 left-1/2 z-30 overflow-visible"
      >
        <defs>
          <path id="idc-strap-l" ref={strapLeftRef} d={REST_GEOMETRY.left} />
          <path id="idc-strap-r" ref={strapRightRef} d={REST_GEOMETRY.right} />
          <linearGradient id="idc-metal-h" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8b8d96" />
            <stop offset="0.35" stopColor="#e7e8ec" />
            <stop offset="0.5" stopColor="#ffffff" />
            <stop offset="0.72" stopColor="#b7b9c1" />
            <stop offset="1" stopColor="#6c6e77" />
          </linearGradient>
          <linearGradient id="idc-metal-v" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5f5f7" />
            <stop offset="0.45" stopColor="#c6c8ce" />
            <stop offset="1" stopColor="#85878f" />
          </linearGradient>
        </defs>

        {/* Soft cast shadow of both straps */}
        <g fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth={STRAP_W + 1} transform="translate(1.5 3)">
          <use href="#idc-strap-l" />
          <use href="#idc-strap-r" />
        </g>

        {(["l", "r"] as const).map((side) => (
          <g key={side} fill="none">
            <use href={`#idc-strap-${side}`} stroke="#191b22" strokeWidth={STRAP_W} />
            {/* Edge stitching: dashed stroke partly covered by the inner body */}
            <use
              href={`#idc-strap-${side}`}
              stroke="rgba(255,255,255,0.34)"
              strokeWidth={STRAP_W - 1.8}
              strokeDasharray="2.4 1.6"
            />
            <use href={`#idc-strap-${side}`} stroke="#191b22" strokeWidth={STRAP_W - 3.4} />
            {/* Woven ribs across the strap, following its curve */}
            <use
              href={`#idc-strap-${side}`}
              stroke="rgba(255,255,255,0.07)"
              strokeWidth={STRAP_W - 3.4}
              strokeDasharray="1 1.4"
            />
            <text
              fill="rgba(255,255,255,0.5)"
              fontSize={5.6}
              fontWeight={700}
              letterSpacing={1.2}
              dominantBaseline="central"
            >
              <textPath href={`#idc-strap-${side}`} startOffset={side === "l" ? 96 : 4}>
                {STRAP_TEXT}
              </textPath>
            </text>
          </g>
        ))}

        {/* Clip: tab through the ring and clamp gripping the card's top edge (rotates with card) */}
        <g ref={clipRef} transform={REST_HARDWARE}>
          <rect x={-16} y={CLIP_DROP - 6} width={32} height={15} rx={3.5} fill="rgba(0,0,0,0.32)" transform="translate(1.2 2.4)" />
          <rect x={-5} y={-1} width={10} height={CLIP_DROP + 2} rx={2.6} fill="url(#idc-metal-h)" stroke="rgba(0,0,0,0.3)" strokeWidth={0.5} />
          <circle cx={0} cy={3.4} r={2} fill="#0b0c10" />
          <rect x={-16} y={CLIP_DROP - 6} width={32} height={15} rx={3.5} fill="url(#idc-metal-v)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.6} />
          <rect x={-13.5} y={CLIP_DROP - 4.6} width={27} height={1.1} rx={0.55} fill="rgba(255,255,255,0.75)" />
          <rect x={-14} y={CLIP_DROP + 0.4} width={28} height={0.9} fill="rgba(0,0,0,0.35)" />
          <circle cx={-10} cy={CLIP_DROP + 4.6} r={1.3} fill="rgba(0,0,0,0.38)" />
          <circle cx={10} cy={CLIP_DROP + 4.6} r={1.3} fill="rgba(0,0,0,0.38)" />
        </g>

        {/* Swivel ring: the shared pivot linking straps and clip */}
        <g ref={ringRef} transform={REST_HARDWARE} fill="none">
          <circle r={4.6} stroke="rgba(0,0,0,0.35)" strokeWidth={3} />
          <circle r={4.6} stroke="url(#idc-metal-v)" strokeWidth={2.1} />
        </g>

        {/* Crimp cap: both strap ends folded into one metal end (aligned to strap bisector) */}
        <g ref={capRef} transform={REST_HARDWARE}>
          <rect x={-3.2} y={-9} width={6.4} height={6} rx={1.6} fill="url(#idc-metal-h)" stroke="rgba(0,0,0,0.3)" strokeWidth={0.5} />
          <rect x={-12} y={-23} width={24} height={15} rx={3} fill="url(#idc-metal-h)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.6} />
          <rect x={-10} y={-21.5} width={20} height={1.2} rx={0.6} fill="rgba(255,255,255,0.7)" />
          <rect x={-10} y={-16.2} width={20} height={1} fill="rgba(0,0,0,0.18)" />
          <rect x={-10} y={-12.6} width={20} height={1} fill="rgba(0,0,0,0.25)" />
        </g>
      </svg>
    </div>
  );
}
